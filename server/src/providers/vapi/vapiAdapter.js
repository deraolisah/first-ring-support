import { VapiProviderError } from "./vapiErrors.js";

const API_BASE = "https://api.vapi.ai";

export function createVapiAdapter({ apiKey, fetchImpl = fetch, baseUrl = API_BASE }) {
  async function request(path, { method = "GET", body } = {}) {
    if (!apiKey) throw new VapiProviderError("VAPI_NOT_CONFIGURED", 503);
    let response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new VapiProviderError("VAPI_UNAVAILABLE", 502);
    }
    if (!response.ok) {
      const status = response.status;
      const code = status === 401 || status === 403
        ? "VAPI_CREDENTIALS_REJECTED"
        : status === 429
          ? "VAPI_RATE_LIMITED"
          : status >= 500
            ? "VAPI_UNAVAILABLE"
            : "VAPI_REQUEST_REJECTED";
      throw new VapiProviderError(code, status === 429 ? 429 : status >= 500 ? 502 : 400);
    }
    try {
      return await response.json();
    } catch {
      throw new VapiProviderError("VAPI_INVALID_RESPONSE", 502);
    }
  }

  return {
    createAssistant: (payload) => request("/assistant", { method: "POST", body: payload }),
    updateAssistant: (assistantId, payload) => request(`/assistant/${encodeURIComponent(assistantId)}`, { method: "PATCH", body: payload }),
    createCall: (payload) => request("/call", { method: "POST", body: payload }),
    getCall: (callId) => request(`/call/${encodeURIComponent(callId)}`),
    importTwilioPhoneNumber: ({ number, accountSid, authToken, assistantId, name }) => request("/phone-number", {
      method: "POST",
      body: {
        provider: "twilio",
        number,
        twilioAccountSid: accountSid,
        twilioAuthToken: authToken,
        assistantId,
        name,
        smsEnabled: false,
      },
    }),
    getPhoneNumber: (phoneNumberId) => request(`/phone-number/${encodeURIComponent(phoneNumberId)}`),
  };
}
