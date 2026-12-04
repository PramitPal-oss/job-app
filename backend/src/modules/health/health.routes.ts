import { Router } from "express";
import { healthController } from "./health.controller";
import type { Checks } from "./health.service";

export function healthRoutes(checks: Checks) {
  return Router().get("/health", healthController(checks));
}
