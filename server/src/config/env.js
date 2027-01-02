import dotenv from "dotenv";

dotenv.config({ quiet: true });

export function validateEnvironment(env = process.env) {
  const missing = ["MONGODB_URI", "SESSION_SECRET"].filter(
    (key) => !env[key]?.trim(),
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
  }

  const port = Number(env.PORT || 5555);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return {
    clientUrl: env.CLIENT_URL?.trim() || "http://localhost:3300",
    mongoUri: env.MONGODB_URI.trim(),
    nodeEnv: env.NODE_ENV?.trim() || "development",
    port,
    sessionSecret: env.SESSION_SECRET.trim(),
    vapiApiKey: env.VAPI_API_KEY?.trim() || "",
    vapiTestPhoneNumberId: env.VAPI_TEST_PHONE_NUMBER_ID?.trim() || "",
    twilioAccountSid: env.TWILIO_ACCOUNT_SID?.trim() || "",
    twilioAuthToken: env.TWILIO_AUTH_TOKEN?.trim() || "",
    twilioAddressSid: env.TWILIO_ADDRESS_SID?.trim() || "",
    twilioBundleSid: env.TWILIO_BUNDLE_SID?.trim() || "",
  };
}

export function loadEnvironment(env = process.env) {
  return validateEnvironment(env);
}
