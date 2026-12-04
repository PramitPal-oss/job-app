import { Router, type RequestHandler } from "express";
import { userId } from "../auth/auth.middleware";
import type { DashboardService } from "./dashboard.service";

export function dashboardRoutes(auth: RequestHandler, dashboard: DashboardService) {
  return Router().get("/dashboard", auth, async (req, res) => {
    res.json(await dashboard.get(userId(req)));
  });
}
