import assert from "node:assert/strict";
import test from "node:test";

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import session from "express-session";

import { createApp } from "../src/app.js";
import {
  Agent,
  Business,
  KnowledgeBase,
  Membership,
  User,
  VoiceTestCall,
} from "../src/models/index.js";

let mongoServer;
let server;
let baseUrl;
let vapiAdapter;
let vapiCallPollCount;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 60_000 },
  });
  await mongoose.connect(mongoServer.getUri());
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  vapiCallPollCount = 0;
  await Promise.all([
    User.syncIndexes(),
    Business.syncIndexes(),
    Membership.syncIndexes(),
    Agent.syncIndexes(),
    KnowledgeBase.syncIndexes(),
    VoiceTestCall.syncIndexes(),
  ]);

  vapiAdapter = {
    createAssistant: async () => ({ id: "vapi-assistant-1" }),
    updateAssistant: async () => ({ id: "vapi-assistant-1" }),
    createCall: async () => ({ id: "vapi-call-1", status: "scheduled" }),
    getCall: async () => {
      vapiCallPollCount += 1;
      if (vapiCallPollCount === 1) return { id: "vapi-call-1", status: "forwarding" };
      return { id: "vapi-call-1", status: "ended", endedAt: new Date().toISOString(), messages: [{ role: "assistant" }, { role: "user" }] };
    },
  };
  const app = createApp({
    databaseReady: () => true,
    sessionSecret: "test-session-secret",
    sessionStore: new session.MemoryStore(),
    vapiAdapter,
    testPhoneNumberId: "vapi-phone-1",
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test("syncs a receptionist, persists provider test-call outcome, and gates activation", async () => {
  let state = await register("voice@example.com", "StrongPass1", "Alex", "Morgan");
  let response = await request("/businesses", { name: "Morgan Home Services" }, state);
  state = updateState(state, response);
  response = await request("/agents", { name: "Morgan Receptionist" }, state);
  const agentId = response.body.data.agent._id;
  state = updateState(state, response);

  response = await request(`/agents/${agentId}`, {
    configuration: {
      identity: { name: "Morgan", language: "English", greeting: "Thanks for calling.", disclosure: "AI receptionist.", style: "friendly" },
      businessContext: { description: "Residential plumbing." },
    },
  }, state, "PATCH");
  state = updateState(state, response);

  response = await request(`/agents/${agentId}/sync`, {}, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.agent.provider.assistantId, "vapi-assistant-1");
  state = updateState(state, response);

  response = await request(`/agents/${agentId}/test-calls`, { destination: "+15551234567" }, state);
  assert.equal(response.status, 202);
  const testCallId = response.body.data.testCall._id;
  assert.equal(response.body.data.testCall.status, "scheduled");
  state = updateState(state, response);

  response = await request(`/agents/${agentId}/test-calls/${testCallId}`, undefined, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.testCall.status, "forwarding");
  state = updateState(state, response);

  response = await request(`/agents/${agentId}/test-calls/${testCallId}`, undefined, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.testCall.status, "completed");
  assert.equal(response.body.data.testCall.destinationLast4, "4567");
  state = updateState(state, response);

  await Agent.updateOne({ _id: agentId }, { $set: { routingReady: true } });
  response = await request(`/agents/${agentId}/activate`, {}, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.agent.status, "active");
});

test.afterEach(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test.after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test("saves configuration and approved knowledge, then previews grounded instructions", async () => {
  let state = await register(
    "owner@example.com",
    "StrongPass1",
    "Alex",
    "Morgan",
  );
  let response = await request(
    "/businesses",
    { name: "Morgan Home Services" },
    state,
  );
  state = updateState(state, response);

  response = await request("/agents", { name: "Morgan Receptionist" }, state);
  assert.equal(response.status, 201);
  const agentId = response.body.data.agent._id;
  state = updateState(state, response);

  response = await request(
    `/agents/${agentId}`,
    {
      configuration: {
        identity: {
          name: "Morgan",
          language: "English",
          greeting: "Thanks for calling Morgan Home Services.",
          disclosure: "You are speaking with an AI receptionist.",
          style: "professional",
        },
        businessContext: {
          description: "Residential plumbing and heating services.",
          services: ["Plumbing", "Heating"],
          serviceAreas: ["Chicago"],
        },
        requiredFields: ["caller_name", "phone", "service_need"],
        prohibitedActions: ["promise_a_price"],
        escalation: {
          enabled: true,
          destinations: ["dispatch@example.com"],
          fallbackMessage: "A team member will call you back.",
        },
        bookingPolicy: {
          mode: "availability_only",
          requireCallerName: true,
          requirePhone: true,
        },
      },
    },
    state,
    "PATCH",
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.agent.configurationComplete, true);
  assert.equal(response.body.data.agent.status, "configuring");
  state = updateState(state, response);

  response = await request(
    `/agents/${agentId}/knowledge`,
    {
      items: [
        {
          type: "service",
          title: "Leak repair",
          content: "We repair residential leaks.",
          status: "approved",
          source: "Business policy",
        },
        {
          type: "price",
          title: "Service call",
          content: "A service call is $89.",
          status: "draft",
          amountMinor: 8900,
          currency: "USD",
        },
      ],
    },
    state,
    "PUT",
  );
  assert.equal(response.status, 200);
  state = updateState(state, response);

  response = await request(`/agents/${agentId}/preview`, undefined, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.approvedKnowledge.length, 1);
  assert.equal(response.body.data.approvedKnowledge[0].title, "Leak repair");
  assert.match(
    response.body.data.instructions,
    /Use only the approved knowledge/,
  );
  assert.doesNotMatch(response.body.data.instructions, /Service call/);
});

test("blocks activation until routing and test-call state are provider-authorized", async () => {
  let state = await register(
    "owner@example.com",
    "StrongPass1",
    "Alex",
    "Morgan",
  );
  let response = await request(
    "/businesses",
    { name: "Morgan Home Services" },
    state,
  );
  state = updateState(state, response);

  response = await request("/agents", { name: "Morgan Receptionist" }, state);
  const agentId = response.body.data.agent._id;
  state = updateState(state, response);

  response = await request(
    `/agents/${agentId}`,
    {
      configuration: {
        identity: {
          name: "Morgan",
          language: "English",
          greeting: "Thanks for calling.",
          disclosure: "AI receptionist.",
          style: "friendly",
        },
        businessContext: {
          description: "Residential home services.",
        },
      },
    },
    state,
    "PATCH",
  );
  state = updateState(state, response);

  response = await request(`/agents/${agentId}/activate`, {}, state);
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, "ROUTING_NOT_READY");

  const agent = await Agent.findById(agentId);
  assert.equal(agent.status, "configuring");
  assert.equal(agent.routingReady, false);
});

test("denies access to another business agent", async () => {
  let ownerState = await register(
    "owner@example.com",
    "StrongPass1",
    "Alex",
    "Morgan",
  );
  let ownerResponse = await request(
    "/businesses",
    { name: "Owner Workspace" },
    ownerState,
  );
  ownerState = updateState(ownerState, ownerResponse);
  ownerResponse = await request(
    "/agents",
    { name: "Owner Receptionist" },
    ownerState,
  );
  const agentId = ownerResponse.body.data.agent._id;

  let otherState = await register(
    "other@example.com",
    "StrongPass2",
    "Taylor",
    "Smith",
  );
  let otherResponse = await request(
    "/businesses",
    { name: "Other Workspace" },
    otherState,
  );
  otherState = updateState(otherState, otherResponse);

  otherResponse = await request(`/agents/${agentId}`, undefined, otherState);
  assert.equal(otherResponse.status, 404);
  assert.equal(otherResponse.body.error.code, "AGENT_NOT_FOUND");
});

async function register(email, password, firstName, lastName) {
  let state = await getCsrf();
  const response = await request(
    "/auth/register",
    { email, password, firstName, lastName },
    state,
  );
  assert.equal(response.status, 201);
  return updateState(state, response);
}

async function getCsrf() {
  const response = await fetch(`${baseUrl}/api/v1/auth/csrf`);
  const body = await response.json();
  return {
    cookie: response.headers.get("set-cookie").split(";")[0],
    csrfToken: body.data.csrfToken,
  };
}

async function request(
  path,
  body,
  state,
  method = body === undefined ? "GET" : "POST",
) {
  const headers = { Cookie: state.cookie };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers["X-CSRF-Token"] = state.csrfToken;
  }

  const response = await fetch(`${baseUrl}/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  return {
    status: response.status,
    body: await response.json(),
    cookie: response.headers.get("set-cookie")?.split(";")[0],
  };
}

function updateState(state, response) {
  return {
    cookie: response.cookie || state.cookie,
    csrfToken: response.body.data?.csrfToken || state.csrfToken,
  };
}
