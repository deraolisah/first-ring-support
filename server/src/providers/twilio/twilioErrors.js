export class TwilioProviderError extends Error {
  constructor(code, status = 502) {
    super("The phone provider could not complete the request.");
    this.name = "TwilioProviderError";
    this.code = code;
    this.status = status;
  }
}
