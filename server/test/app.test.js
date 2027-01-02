import assert from "node:assert/strict";
import test from "node:test";

import { createApp } from "../src/app.js";

async function withServer(databaseReady, callback) {
  const app = createApp({
    databaseReady,
    sessionSecret: "test-session-secret",
  });
  const server = app.listen(0);

  await new Promise((resolve) => server.once("listening", resolve));

  try {
    const address = server.address();
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("health endpoint reports API liveness", async () => {
  await withServer(
    () => false,
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/health`);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.status, "ok");
      assert.equal(body.database, "disconnected");
    },
  );
});

test("ready endpoint returns 503 until the database is ready", async () => {
  await withServer(
    () => false,
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/ready`);
      assert.equal(response.status, 503);
    },
  );
});

test("ready endpoint returns 200 when the database is ready", async () => {
  await withServer(
    () => true,
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/v1/ready`);
      assert.equal(response.status, 200);
    },
  );
});
