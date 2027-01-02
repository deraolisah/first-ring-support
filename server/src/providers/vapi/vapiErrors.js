export class VapiProviderError extends Error {
  constructor(code, status = 502) {
    super("The voice provider could not complete the request.");
    this.name = "VapiProviderError";
    this.code = code;
    this.status = status;
  }
}
