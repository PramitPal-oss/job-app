import pino, { type DestinationStream } from "pino";

// Redaction is a safety net. The first rule is still: don't log secrets or personal data.
const sensitive = ["email", "code", "otp", "token", "accessToken", "refreshToken", "password"];

export const redactPaths = [
  "req.headers.cookie",
  "req.headers.authorization",
  'req.headers["x-csrf-token"]',
  'res.headers["set-cookie"]',
  // Database errors carry the query parameters, which can be personal data.
  "err.parameters",
  "err.driverError",
  "err.detail",
  ...sensitive,
  ...sensitive.map((key) => `*.${key}`),
];

export function createLogger(level: string, destination?: DestinationStream) {
  return pino({ level, redact: { paths: redactPaths, censor: "[redacted]" } }, destination);
}

export type Logger = ReturnType<typeof createLogger>;
