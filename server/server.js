import { createApp } from "./src/app.js";
import { connectDatabase } from "./src/config/db.js";
import { loadEnvironment } from "./src/config/env.js";
import { logger } from "./src/utils/logger.js";
import { createVapiAdapter } from "./src/providers/vapi/vapiAdapter.js";
import { createTwilioAdapter } from "./src/providers/twilio/twilioAdapter.js";

try {
  const config = loadEnvironment();
  const app = createApp({
    clientUrl: config.clientUrl,
    databaseReady: () => connectDatabase.isReady(),
    sessionSecret: config.sessionSecret,
    mongoUri: config.mongoUri,
    isProduction: config.nodeEnv === "production",
    vapiAdapter: createVapiAdapter({ apiKey: config.vapiApiKey }),
    testPhoneNumberId: config.vapiTestPhoneNumberId,
    twilioAdapter: createTwilioAdapter({ accountSid: config.twilioAccountSid, authToken: config.twilioAuthToken, addressSid: config.twilioAddressSid, bundleSid: config.twilioBundleSid }),
    twilioAccountSid: config.twilioAccountSid,
    twilioAuthToken: config.twilioAuthToken,
  });

  await connectDatabase(config.mongoUri);
  app.listen(config.port, () => {
    logger.info(`Server listening on http://localhost:${config.port}`, {
      port: config.port,
      environment: config.nodeEnv,
    });
  });
} catch (error) {
  logger.error("Server startup failed", {
    error: error instanceof Error ? error.message : "Unknown error",
  });
  process.exitCode = 1;
}
