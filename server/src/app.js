import cors from "cors";
import express from "express";
import morgan from "morgan";

import { createSessionMiddleware } from "./config/session.js";
import { createAuthRoutes } from "./modules/auth/authRoutes.js";
import { createAgentRoutes } from "./modules/agents/agentRoutes.js";
import { createAdminRoutes } from "./modules/admin/adminRoutes.js";
import { createBusinessRoutes } from "./modules/businesses/businessRoutes.js";
import { createDevelopmentEmailAdapter } from "./providers/email/developmentEmailAdapter.js";
import healthRoutes from "./routes/healthRoutes.js";
import { logger } from "./utils/logger.js";
import { createVapiAdapter } from "./providers/vapi/vapiAdapter.js";
import { createTwilioAdapter } from "./providers/twilio/twilioAdapter.js";
import { createPhoneNumberRoutes } from "./modules/phoneNumbers/phoneNumberRoutes.js";

export function createApp({
  clientUrl = "http://localhost:3300",
  databaseReady = () => false,
  sessionSecret = "development-only-session-secret",
  mongoUri,
  isProduction = false,
  sessionStore,
  emailAdapter = createDevelopmentEmailAdapter(),
  vapiAdapter = createVapiAdapter({ apiKey: process.env.VAPI_API_KEY }),
  testPhoneNumberId = process.env.VAPI_TEST_PHONE_NUMBER_ID,
  twilioAdapter = createTwilioAdapter({ accountSid: process.env.TWILIO_ACCOUNT_SID, authToken: process.env.TWILIO_AUTH_TOKEN, addressSid: process.env.TWILIO_ADDRESS_SID, bundleSid: process.env.TWILIO_BUNDLE_SID }),
  twilioAccountSid = process.env.TWILIO_ACCOUNT_SID,
  twilioAuthToken = process.env.TWILIO_AUTH_TOKEN,
} = {}) {
  const app = express();

  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.use(
    createSessionMiddleware({
      sessionSecret,
      mongoUri,
      isProduction,
      store: sessionStore,
    }),
  );

  app.use("/api/v1", healthRoutes({ databaseReady }));
  app.use("/api/v1/auth", createAuthRoutes({ emailAdapter }));
  app.use("/api/v1/agents", createAgentRoutes({ vapiAdapter, testPhoneNumberId }));
  app.use("/api/v1/phone-numbers", createPhoneNumberRoutes({ twilioAdapter, vapiAdapter, twilioAccountSid, twilioAuthToken }));
  app.use("/api/v1/admin", createAdminRoutes());
  app.use("/api/v1/businesses", createBusinessRoutes({ emailAdapter }));

  app.use((req, res) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: `Route not found: ${req.method} ${req.originalUrl}`,
      },
    });
  });

  app.use((error, _req, res, _next) => {
    logger.error("Unhandled request error", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    });
  });

  return app;
}
