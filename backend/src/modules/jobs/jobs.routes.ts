import { Router, type RequestHandler } from "express";
import type { jobsController } from "./jobs.controller";

/** Mount after trackingRoutes: "/jobs/applied" must win over "/jobs/:id". */
export function jobsRoutes(auth: RequestHandler, controller: ReturnType<typeof jobsController>) {
  return Router()
    .get("/jobs", auth, controller.list)
    .post("/jobs/refresh", auth, controller.refresh)
    .get("/jobs/counts", auth, controller.counts)
    .get("/jobs/facets", auth, controller.facets)
    .get("/jobs/:id", auth, controller.get);
}
