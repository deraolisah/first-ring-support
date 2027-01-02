export class AdminError extends Error {
  constructor(code, message, status, details = []) {
    super(message);
    this.name = "AdminError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
