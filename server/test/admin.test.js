import assert from "node:assert/strict";
import test from "node:test";

import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import session from "express-session";

import { createApp } from "../src/app.js";
import { Business, User } from "../src/models/index.js";

let mongoServer;
let server;
let baseUrl;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { launchTimeout: 60_000 },
  });
  await mongoose.connect(mongoServer.getUri());
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await Promise.all([User.syncIndexes(), Business.syncIndexes()]);

  const app = createApp({
    databaseReady: () => true,
    sessionSecret: "test-session-secret",
    sessionStore: new session.MemoryStore(),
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

test("platform admins can read live data and update business status", async () => {
  const passwordHash = await bcrypt.hash("StrongPass1", 12);
  const admin = await User.create({
    email: "admin@example.com",
    passwordHash,
    firstName: "Alex",
    lastName: "Morgan",
    emailVerifiedAt: new Date(),
    platformRole: "platform_super_admin",
  });
  await User.create({
    email: "customer@example.com",
    passwordHash,
    firstName: "Casey",
    lastName: "Taylor",
  });
  const business = await Business.create({
    name: "Morgan Home Services",
    timezone: "America/New_York",
    createdBy: admin._id,
  });

  let state = await login("admin@example.com", "StrongPass1");

  let response = await request("/admin/dashboard", undefined, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.totals.businesses, 1);
  assert.equal(response.body.data.totals.users, 2);

  response = await request("/admin/businesses", undefined, state);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.businesses[0].name, business.name);

  response = await request(
    `/admin/businesses/${business._id}/status`,
    { status: "active" },
    state,
    "PATCH",
  );
  assert.equal(response.status, 200);
  assert.equal(response.body.data.business.status, "active");

  state = await login("customer@example.com", "StrongPass1");
  response = await request("/admin/dashboard", undefined, state);
  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, "FORBIDDEN");
});

async function login(email, password) {
  let state = await getCsrf();
  const response = await request(
    "/auth/login",
    { email, password },
    state,
    "POST",
  );
  assert.equal(response.status, 200);
  return updateState(state, response);
}

async function getCsrf() {
  const response = await fetch(`${baseUrl}/api/v1/auth/csrf`);
  return {
    cookie: response.headers.get("set-cookie")?.split(";")[0],
    csrfToken: await response.json().then(({ data }) => data.csrfToken),
  };
}

async function request(path, body, state, method = "GET") {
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
