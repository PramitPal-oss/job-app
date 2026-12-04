/** An expected failure whose code and message are safe to show to the client. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Seconds the client should wait, for 429 responses. */
    readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}
