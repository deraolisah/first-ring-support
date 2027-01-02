import assert from "node:assert/strict";
import test from "node:test";

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import session from "express-session";

import { createApp } from "../src/app.js";
import {
  AuditLog,
  Business,
  Invitation,
  Membership,
  User,
} from "../src/models/index.js";

let mongoServer;
let server;
let baseUrl;
let deliveries;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 60_000 },
  });
  await mongoose.connect(mongoServer.getUri());
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await Promise.all([
    User.syncIndexes(),
    Business.syncIndexes(),
    Membership.syncIndexes(),
    Invitation.syncIndexes(),
    AuditLog.syncIndexes(),
  ]);
  deliveries = [];

  const app = createApp({
    databaseReady: () => true,
    sessionSecret: "test-session-secret",
    sessionStore: new session.MemoryStore(),
    emailAdapter: {
      async sendVerification({ to, token }) {
        deliveries.push({ type: "verification", to, token });
      },
      async sendPasswordReset({ to, token }) {
        deliveries.push({ type: "password-reset", to, token });
      },
      async sendInvitation({ to, token }) {
        deliveries.push({ type: "invitation", to, token });
      },
    },
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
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

test("creates an owner workspace and updates its profile and hours", async () => {
  let state = await register(
    "owner@example.com",
    "StrongPass1",
    "Alex",
    "Morgan",
  );

  let response = await request(
    "/businesses",
    { name: "Morgan Home Services", timezone: "America/Chicago" },
    state,
  );
  assert.equal(response.status, 201);
  assert.equal(response.body.data.business.name, "Morgan Home Services");
  state = updateState(state, response);

  const businessId = response.body.data.business._id;
  const ownerMembership = await Membership.findOne({
    businessId,
    userId: (await User.findOne({ email: "owner@example.com" }))._id,
  });
  assert.equal(ownerMembership.role, "business_owner");

  response = await request(
    "/businesses/current",
    { name: "Morgan Plumbing" },
    state,
    "PATCH",
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.business.name, "Morgan Plumbing");
  state = updateState(state, response);

  response = await request("/auth/refresh", {}, state);
  assert.equal(response.status, 200);
  state = updateState(state, response);

  response = await request("/businesses/current", undefined, state, "GET");
  assert.equal(response.status, 200);
  assert.equal(response.body.data.business.name, "Morgan Plumbing");

  response = await request(
    "/businesses/current/hours",
    {
      hours: [
        {
          day: "monday",
          open: "08:00",
          close: "17:00",
          closed: false,
        },
      ],
    },
    state,
    "PUT",
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.hours[0].day, "monday");
});

test("invites, accepts, and enforces member permissions", async () => {
  let ownerState = await register(
    "owner@example.com",
    "StrongPass1",
    "Alex",
    "Morgan",
  );
  let ownerResponse = await request(
    "/businesses",
    { name: "Morgan Home Services" },
    ownerState,
  );
  ownerState = updateState(ownerState, ownerResponse);

  let memberState = await register(
    "manager@example.com",
    "StrongPass2",
    "Jamie",
    "Lee",
  );

  ownerResponse = await request(
    "/businesses/current/invitations",
    { email: "manager@example.com", role: "manager" },
    ownerState,
  );
  assert.equal(ownerResponse.status, 201);
  ownerState = updateState(ownerState, ownerResponse);
  const invitation = deliveries.find(
    (delivery) => delivery.type === "invitation",
  );

  let memberResponse = await request(
    "/businesses/invitations/accept",
    { token: invitation.token },
    memberState,
  );
  assert.equal(memberResponse.status, 200);
  memberState = updateState(memberState, memberResponse);

  memberResponse = await request(
    "/businesses/current/invitations",
    { email: "other@example.com", role: "staff" },
    memberState,
  );
  assert.equal(memberResponse.status, 403);
  assert.equal(memberResponse.body.error.code, "FORBIDDEN");

  memberResponse = await request(
    "/businesses/current",
    undefined,
    memberState,
    "GET",
  );
  assert.equal(memberResponse.status, 200);
  assert.equal(memberResponse.body.data.membership.role, "manager");

  const auditCount = await AuditLog.countDocuments({
    businessId: ownerResponse.body.data.invitation.businessId,
    action: {
      $in: ["business.created", "member.invited", "member.invitation_accepted"],
    },
  });
  assert.equal(auditCount, 3);
});

test("denies cross-tenant business selection", async () => {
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

  ownerResponse = await request(
    "/businesses/current/select",
    { businessId: otherResponse.body.data.business._id },
    ownerState,
  );
  assert.equal(ownerResponse.status, 403);
  assert.equal(ownerResponse.body.error.code, "BUSINESS_ACCESS_DENIED");

  ownerResponse = await request(
    "/businesses/current",
    undefined,
    ownerState,
    "GET",
  );
  assert.equal(ownerResponse.status, 200);
  assert.equal(ownerResponse.body.data.business.name, "Owner Workspace");
});

test("persists onboarding drafts and blocks activation before test call", async () => {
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

  response = await request(
    "/businesses/current/onboarding/businessProfile",
    {
      businessProfile: {
        name: "Morgan Home Services",
        timezone: "America/Chicago",
        address: { city: "Chicago", state: "IL", country: "US" },
        serviceAreas: ["Chicago"],
      },
    },
    state,
    "PUT",
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.progress.businessProfile, true);
  state = updateState(state, response);

  response = await request(
    "/businesses/current/onboarding/hours",
    {
      hours: {
        operatingHours: [
          {
            day: "monday",
            open: "08:00",
            close: "17:00",
            closed: false,
          },
        ],
        holidays: [{ date: "2026-12-25", reason: "Holiday" }],
      },
    },
    state,
    "PUT",
  );
  assert.equal(response.status, 200);
  state = updateState(state, response);

  response = await request(
    "/businesses/current/onboarding/knowledge",
    {
      knowledge: {
        services: ["Plumbing"],
        faqs: [{ question: "Do you offer emergencies?", answer: "Yes." }],
        policies: [{ name: "Cancellation", content: "Call 24 hours ahead." }],
        prices: [{ service: "Service call", amount: 89, currency: "USD" }],
      },
    },
    state,
    "PUT",
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.progress.knowledge, true);
  state = updateState(state, response);

  response = await request(
    "/businesses/current/onboarding",
    undefined,
    state,
    "GET",
  );
  assert.equal(response.status, 200);
  assert.equal(
    response.body.data.draft.businessProfile.name,
    "Morgan Home Services",
  );
  assert.equal(response.body.data.draft.hours.operatingHours[0].day, "monday");
  assert.equal(response.body.data.draft.hours.holidays[0].date, "2026-12-25");
  assert.equal(response.body.data.draft.knowledge.services[0], "Plumbing");

  response = await request(
    "/businesses/current/onboarding/activate",
    {},
    state,
  );
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, "ONBOARDING_INCOMPLETE");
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
  const headers = {
    Cookie: state.cookie,
  };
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
