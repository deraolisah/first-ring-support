export class BusinessError extends Error {
  constructor(code, message, status = 400, details = []) {
    super(message);
    this.name = "BusinessError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
