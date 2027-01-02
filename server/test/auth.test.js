import assert from "node:assert/strict";
import test from "node:test";

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import session from "express-session";

import { createApp } from "../src/app.js";
import { User } from "../src/models/index.js";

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
  await User.syncIndexes();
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

test("registers, verifies email, and exposes the current user", async () => {
  let state = await getCsrf();
  let response = await request(
    "/auth/register",
    {
      email: "owner@example.com",
      password: "StrongPass1",
      firstName: "Alex",
      lastName: "Morgan",
    },
    state,
  );

  assert.equal(response.status, 201);
  assert.equal(response.body.data.user.email, "owner@example.com");
  assert.equal(response.body.data.user.passwordHash, undefined);
  assert.equal(deliveries.length, 1);
  assert.equal(deliveries[0].type, "verification");
  state = updateState(state, response);

  response = await request(
    "/auth/verify-email",
    { token: deliveries[0].token },
    state,
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.verified, true);
  state = updateState(state, response);

  response = await request("/auth/me", undefined, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.user.emailVerifiedAt !== null, true);
});

test("rejects invalid login and accepts valid login", async () => {
  let state = await getCsrf();
  let response = await request(
    "/auth/register",
    {
      email: "owner@example.com",
      password: "StrongPass1",
      firstName: "Alex",
      lastName: "Morgan",
    },
    state,
  );
  state = updateState(state, response);

  response = await request(
    "/auth/login",
    { email: "owner@example.com", password: "WrongPass1" },
    state,
  );
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, "INVALID_CREDENTIALS");

  response = await request(
    "/auth/login",
    { email: "owner@example.com", password: "StrongPass1" },
    state,
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.user.email, "owner@example.com");
});

test("refreshes a session and logs out the current session", async () => {
  let state = await getCsrf();
  let response = await request(
    "/auth/register",
    {
      email: "owner@example.com",
      password: "StrongPass1",
      firstName: "Alex",
      lastName: "Morgan",
    },
    state,
  );
  state = updateState(state, response);

  response = await request("/auth/refresh", {}, state);
  assert.equal(response.status, 200);
  state = updateState(state, response);

  response = await request("/auth/me", undefined, state);
  assert.equal(response.status, 200);

  response = await request("/auth/logout", {}, state);
  assert.equal(response.status, 200);
  state = updateState(state, response);

  response = await request("/auth/me", undefined, state);
  assert.equal(response.status, 401);
});

test("resets a password and revokes the old session", async () => {
  let state = await getCsrf();
  let response = await request(
    "/auth/register",
    {
      email: "owner@example.com",
      password: "StrongPass1",
      firstName: "Alex",
      lastName: "Morgan",
    },
    state,
  );
  state = updateState(state, response);
  const oldSessionState = { ...state };

  response = await request(
    "/auth/forgot-password",
    { email: "owner@example.com" },
    state,
  );
  assert.equal(response.status, 200);
  assert.equal(deliveries[1].type, "password-reset");
  state = updateState(state, response);

  response = await request(
    "/auth/reset-password",
    {
      token: deliveries[1].token,
      password: "NewStrong2",
    },
    state,
  );
  assert.equal(response.status, 200);
  state = updateState(state, response);

  response = await request("/auth/me", undefined, oldSessionState);
  assert.equal(response.status, 401);

  state = await getCsrf();
  response = await request(
    "/auth/login",
    { email: "owner@example.com", password: "NewStrong2" },
    state,
  );
  assert.equal(response.status, 200);
});

async function getCsrf() {
  const response = await fetch(`${baseUrl}/api/v1/auth/csrf`);
  const body = await response.json();
  return {
    cookie: response.headers.get("set-cookie").split(";")[0],
    csrfToken: body.data.csrfToken,
  };
}

async function request(path, body, state) {
  const method = body === undefined ? "GET" : "POST";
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
