export class RequestError extends Error {
  constructor(message: string, readonly statusCode: 400 | 404 = 400) {
    super(message);
  }
}
