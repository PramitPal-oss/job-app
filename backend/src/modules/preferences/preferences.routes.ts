import { Router, type RequestHandler } from "express";
import type { preferencesController } from "./preferences.controller";

export function preferencesRoutes(auth: RequestHandler, controller: ReturnType<typeof preferencesController>) {
  return Router().get("/preferences", auth, controller.get).put("/preferences", auth, controller.replace);
}
