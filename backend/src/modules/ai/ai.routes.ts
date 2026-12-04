import { Router, type RequestHandler } from "express";
import { userId } from "../auth/auth.middleware";
import type { AiAllowance } from "./ai-allowance";

export function aiRoutes(auth: RequestHandler, allowance: AiAllowance) {
  return Router().get("/ai/limits", auth, async (req, res) => {
    res.json(await allowance.status(userId(req)));
  });
}
