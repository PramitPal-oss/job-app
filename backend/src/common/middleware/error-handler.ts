import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/app-error";

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "Route not found"));
};

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ");
    return new AppError(400, "VALIDATION_ERROR", message);
  }
  // body-parser errors carry a `type` field
  const type = (err as { type?: string } | null)?.type;
  if (type === "entity.parse.failed") return new AppError(400, "INVALID_JSON", "Body is not valid JSON");
  if (type === "entity.too.large") return new AppError(413, "PAYLOAD_TOO_LARGE", "Body is too large");
  if ((err as { name?: string } | null)?.name === "MulterError") {
    return (err as { code?: string }).code === "LIMIT_FILE_SIZE"
      ? new AppError(413, "FILE_TOO_LARGE", "The file is too large")
      : new AppError(400, "INVALID_UPLOAD", "Send exactly one file in the 'file' field");
  }
  return new AppError(500, "INTERNAL_ERROR", "Something went wrong");
}

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const appError = toAppError(err);
  // Log only unexpected errors in full; clients never see internals.
  if (appError.status >= 500) req.log.error({ err }, "request failed");
  const { status, code, message, retryAfter } = appError;
  if (retryAfter !== undefined) res.setHeader("Retry-After", String(retryAfter));
  res.status(status).json({ error: { code, message, retryAfter } });
};
