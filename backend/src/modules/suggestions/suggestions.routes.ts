import { Router, type RequestHandler } from "express";
import { userId } from "../auth/auth.middleware";
import { titleQuerySchema } from "./suggestions.schema";
import type { SuggestionsService } from "./suggestions.service";

export function suggestionsRoutes(auth: RequestHandler, suggestions: SuggestionsService) {
  return Router()
    .get("/suggestions/titles", auth, async (req, res) => {
      res.json({ titles: await suggestions.titles(userId(req), titleQuerySchema.parse(req.query).q) });
    })
    .post("/suggestions/titles/ai", auth, async (req, res) => {
      res.json(await suggestions.aiTitles(userId(req)));
    })
    .get("/suggestions/skills", auth, async (req, res) => {
      res.json(await suggestions.skills(userId(req)));
    });
}
