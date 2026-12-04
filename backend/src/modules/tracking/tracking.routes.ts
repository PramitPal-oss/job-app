import { Router, type RequestHandler } from "express";
import type { trackingController } from "./tracking.controller";

export function trackingRoutes(auth: RequestHandler, controller: ReturnType<typeof trackingController>) {
  return Router()
    .get("/jobs/applied", auth, controller.listApplied)
    .get("/jobs/dismissed", auth, controller.listDismissed)
    .post("/jobs/:id/applied", auth, controller.markApplied)
    .post("/jobs/:id/dismissed", auth, controller.markDismissed)
    .delete("/jobs/:id/status", auth, controller.clear);
}
