import { TwilioProviderError } from "./twilioErrors.js";

const API_ROOT = "https://api.twilio.com/2010-04-01/Accounts";

export function createTwilioAdapter({ accountSid, authToken, addressSid = "", bundleSid = "", fetchImpl = fetch }) {
  async function request(path, { method = "GET", form } = {}) {
    if (!accountSid || !authToken) throw new TwilioProviderError("TWILIO_NOT_CONFIGURED", 503);
    const headers = {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
    };
    if (form) headers["Content-Type"] = "application/x-www-form-urlencoded";
    let response;
    try {
      response = await fetchImpl(`${API_ROOT}/${accountSid}/${path}`, {
        method,
        headers,
        body: form ? new URLSearchParams(form).toString() : undefined,
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new TwilioProviderError("TWILIO_UNAVAILABLE", 502);
    }
    if (!response.ok) {
      const status = response.status;
      throw new TwilioProviderError(
        status === 401 || status === 403 ? "TWILIO_CREDENTIALS_REJECTED" : status === 429 ? "TWILIO_RATE_LIMITED" : status >= 500 ? "TWILIO_UNAVAILABLE" : "TWILIO_REQUEST_REJECTED",
        status === 429 ? 429 : status >= 500 ? 502 : 400,
      );
    }
    try {
      return await response.json();
    } catch {
      throw new TwilioProviderError("TWILIO_INVALID_RESPONSE", 502);
    }
  }

  return {
    async searchUsLocalNumbers({ areaCode, limit = 20 }) {
      const query = new URLSearchParams({ VoiceEnabled: "true", ExcludeAllAddressRequired: "true", PageSize: String(limit) });
      if (areaCode) query.set("AreaCode", areaCode);
      const result = await request(`AvailablePhoneNumbers/US/Local.json?${query}`);
      return (result.available_phone_numbers || []).map((number) => ({
        number: number.phone_number,
        friendlyName: number.friendly_name,
        locality: number.locality || "",
        region: number.region || "",
        capabilities: {
          voice: Boolean(number.capabilities?.voice),
          sms: Boolean(number.capabilities?.sms),
          mms: Boolean(number.capabilities?.mms),
        },
      }));
    },
    async purchaseNumber(number) {
      const form = { PhoneNumber: number };
      if (addressSid) form.AddressSid = addressSid;
      if (bundleSid) form.BundleSid = bundleSid;
      const result = await request("IncomingPhoneNumbers.json", { method: "POST", form });
      return { sid: result.sid, number: result.phone_number };
    },
  };
}
