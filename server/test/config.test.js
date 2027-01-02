import assert from "node:assert/strict";
import test from "node:test";

import { validateEnvironment } from "../src/config/env.js";

test("validateEnvironment requires MONGODB_URI", () => {
  assert.throws(
    () => validateEnvironment({}),
    /Missing required environment variables: MONGODB_URI, SESSION_SECRET/,
  );
});

test("validateEnvironment applies safe development defaults", () => {
  assert.deepEqual(
    validateEnvironment({
      MONGODB_URI: "mongodb://localhost:27017/first-ring-support",
      SESSION_SECRET: "test-session-secret",
    }),
    {
      clientUrl: "http://localhost:3300",
      mongoUri: "mongodb://localhost:27017/first-ring-support",
      nodeEnv: "development",
      port: 5555,
      sessionSecret: "test-session-secret",
      vapiApiKey: "",
      vapiTestPhoneNumberId: "",
      twilioAccountSid: "",
      twilioAuthToken: "",
      twilioAddressSid: "",
      twilioBundleSid: "",
    },
  );
});

test("validateEnvironment rejects invalid ports", () => {
  assert.throws(
    () =>
      validateEnvironment({
        MONGODB_URI: "mongodb://localhost:27017/first-ring-support",
        SESSION_SECRET: "test-session-secret",
        PORT: "not-a-port",
      }),
    /PORT must be an integer/,
  );
});
