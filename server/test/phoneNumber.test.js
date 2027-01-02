import assert from "node:assert/strict";
import test from "node:test";

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import session from "express-session";

import { createApp } from "../src/app.js";
import { Agent, Business, KnowledgeBase, Membership, PhoneConnectionRequest, PhoneNumber, User } from "../src/models/index.js";
import { VapiProviderError } from "../src/providers/vapi/vapiErrors.js";

let mongoServer;
let server;
let baseUrl;
let twilioAdapter;
let vapiAdapter;
let twilioPurchases;
let vapiImports;
let failNextVapiImport;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  await mongoose.connect(mongoServer.getUri());
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await Promise.all([User.syncIndexes(), Business.syncIndexes(), Membership.syncIndexes(), Agent.syncIndexes(), KnowledgeBase.syncIndexes(), PhoneNumber.syncIndexes(), PhoneConnectionRequest.syncIndexes()]);
  twilioPurchases = 0;
  vapiImports = 0;
  failNextVapiImport = false;
  twilioAdapter = {
    searchUsLocalNumbers: async () => [
      { number: "+13125550101", locality: "Chicago", region: "IL", capabilities: { voice: true, sms: true, mms: false } },
      { number: "+13125550102", locality: "Chicago", region: "IL", capabilities: { voice: false, sms: true, mms: false } },
    ],
    purchaseNumber: async (number) => { twilioPurchases += 1; return { sid: "PN00000000000000000000000000000001", number }; },
  };
  vapiAdapter = {
    createAssistant: async () => ({ id: "assistant-vapi-1" }),
    updateAssistant: async () => ({ id: "assistant-vapi-1" }),
    importTwilioPhoneNumber: async ({ number, accountSid, authToken, assistantId }) => {
      vapiImports += 1;
      if (failNextVapiImport) {
        failNextVapiImport = false;
        throw new VapiProviderError("VAPI_UNAVAILABLE", 502);
      }
      assert.equal(number, "+13125550101");
      assert.equal(accountSid, "ACtest");
      assert.equal(authToken, "server-secret");
      assert.equal(assistantId, "assistant-vapi-1");
      return { id: "phone-vapi-1", status: "active" };
    },
    getPhoneNumber: async () => ({ id: "phone-vapi-1", status: "active" }),
  };
  const app = createApp({
    databaseReady: () => true,
    sessionSecret: "test-session-secret",
    sessionStore: new session.MemoryStore(),
    twilioAdapter,
    twilioAccountSid: "ACtest",
    twilioAuthToken: "server-secret",
    vapiAdapter,
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.afterEach(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test.after(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test("searches provider voice inventory and purchases/imports once for the tenant", async () => {
  let state = await register("phone-owner@example.com", "StrongPass1", "Alex", "Morgan");
  let response = await request("/businesses", { name: "Morgan Services" }, state);
  state = updateState(state, response);
  response = await request("/agents", { name: "Morgan Receptionist" }, state);
  state = updateState(state, response);
  const agentId = response.body.data.agent._id;
  response = await request(`/agents/${agentId}`, {
    configuration: {
      identity: { name: "Morgan", language: "English", greeting: "Thanks for calling.", disclosure: "AI receptionist.", style: "friendly" },
      businessContext: { description: "Home services." },
    },
  }, state, "PATCH");
  state = updateState(state, response);
  response = await request(`/agents/${agentId}/sync`, {}, state);
  state = updateState(state, response);

  response = await request("/phone-numbers/available?areaCode=312", undefined, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.numbers.length, 1);
  const candidateId = response.body.data.numbers[0]._id;
  assert.equal(response.body.data.numbers[0].number, "+13125550101");
  state = updateState(state, response);

  failNextVapiImport = true;
  response = await request("/phone-numbers/purchase", { phoneNumberId: candidateId, agentId }, state);
  assert.equal(response.status, 502);
  assert.equal(twilioPurchases, 1);
  assert.equal(vapiImports, 1);

  response = await request("/phone-numbers", undefined, state);
  const partiallyConnected = response.body.data.phoneNumbers[0];
  assert.equal(partiallyConnected.status, "error");
  assert.equal(partiallyConnected.twilioIncomingSid, "PN00000000000000000000000000000001");
  state = updateState(state, response);

  response = await request(`/phone-numbers/${partiallyConnected._id}/import-retry`, {}, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.phoneNumber.status, "active");
  assert.equal(response.body.data.phoneNumber.twilioIncomingSid, "PN00000000000000000000000000000001");
  assert.equal(response.body.data.phoneNumber.vapiPhoneNumberId, "phone-vapi-1");
  assert.equal(twilioPurchases, 1);
  assert.equal(vapiImports, 2);
  const agent = await Agent.findById(agentId);
  assert.equal(agent.routingReady, true);
  assert.equal(agent.provider.phoneNumberId, "phone-vapi-1");

  response = await request("/phone-numbers/forwarding", {
    sourceNumber: "3125550199",
    targetPhoneNumberId: partiallyConnected._id,
    carrierName: "Example carrier",
  }, state);
  assert.equal(response.status, 201);
  const connectionRequestId = response.body.data.connectionRequest._id;
  state = updateState(state, response);

  response = await request(`/phone-numbers/forwarding/${connectionRequestId}/checklist`, {
    checklist: { carrierInstructionsReviewed: true, forwardingEnabled: true },
  }, state, "PATCH");
  assert.equal(response.status, 200);
  state = updateState(state, response);

  response = await request(`/phone-numbers/forwarding/${connectionRequestId}/test-report`, {
    outcome: "heard_receptionist",
  }, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.connectionRequest.status, "test_reported");
  assert.notEqual(response.body.data.connectionRequest.status, "verified");
  state = updateState(state, response);

  response = await request("/phone-numbers/forwarding", undefined, state);
  assert.equal(response.body.data.requests.length, 1);
  assert.equal(response.body.data.requests[0].sourceNumber, "+13125550199");
  assert.equal(response.body.data.requests[0].testReport.outcome, "heard_receptionist");

  let otherState = await register("other-phone-owner@example.com", "StrongPass2", "Taylor", "Smith");
  response = await request("/businesses", { name: "Other Services" }, otherState);
  otherState = updateState(otherState, response);
  response = await request(`/phone-numbers/forwarding/${connectionRequestId}/checklist`, {
    checklist: { carrierInstructionsReviewed: false },
  }, otherState, "PATCH");
  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, "FORWARDING_SETUP_NOT_FOUND");

  response = await request("/phone-numbers/purchase", { phoneNumberId: candidateId, agentId }, state);
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, "NUMBER_NOT_AVAILABLE");
  assert.equal(twilioPurchases, 1);
});

async function register(email, password, firstName, lastName) {
  const state = await getCsrf();
  const response = await request("/auth/register", { email, password, firstName, lastName }, state);
  assert.equal(response.status, 201);
  return updateState(state, response);
}

async function getCsrf() {
  const response = await fetch(`${baseUrl}/api/v1/auth/csrf`);
  const body = await response.json();
  return { cookie: response.headers.get("set-cookie").split(";")[0], csrfToken: body.data.csrfToken };
}

async function request(path, body, state, method = body === undefined ? "GET" : "POST") {
  const headers = { Cookie: state.cookie };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers["X-CSRF-Token"] = state.csrfToken;
  }
  const response = await fetch(`${baseUrl}/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: response.status, body: await response.json(), cookie: response.headers.get("set-cookie")?.split(";")[0] };
}

function updateState(state, response) {
  return { cookie: response.cookie || state.cookie, csrfToken: response.body.data?.csrfToken || state.csrfToken };
}
