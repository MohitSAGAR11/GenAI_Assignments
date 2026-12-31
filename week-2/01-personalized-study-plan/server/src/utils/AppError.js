// An error that already knows which HTTP status it should produce.
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}

export const badRequest = (message) => new AppError(400, message);
export const notFound = (message) => new AppError(404, message);
export const conflict = (message) => new AppError(409, message);
export const badGateway = (message) => new AppError(502, message);
