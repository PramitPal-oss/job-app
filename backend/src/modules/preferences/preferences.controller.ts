import type { Request, Response } from "express";
import { userId } from "../auth/auth.middleware";
import { preferencesSchema } from "./preferences.schema";
import type { PreferencesService } from "./preferences.service";

export function preferencesController(preferences: PreferencesService, queriesPerRefresh: number) {
  return {
    async get(req: Request, res: Response) {
      res.json({ preferences: await preferences.get(userId(req)), queriesPerRefresh });
    },
    async replace(req: Request, res: Response) {
      res.json({ preferences: await preferences.replace(userId(req), preferencesSchema.parse(req.body)) });
    },
  };
}
