import type { RequestHandler } from "express";
import type { HealthResponse } from "./health.schema";
import { runChecks, type Checks } from "./health.service";

export function healthController(checks: Checks): RequestHandler {
  return async (_req, res) => {
    const { healthy, checks: results } = await runChecks(checks);
    res.status(healthy ? 200 : 503).json({ status: healthy ? "ok" : "degraded", checks: results } satisfies HealthResponse);
  };
}
