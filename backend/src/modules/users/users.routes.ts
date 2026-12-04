import { Router, type RequestHandler } from "express";
import { userId } from "../auth/auth.middleware";
import type { UsersService } from "./users.service";

export function usersRoutes(auth: RequestHandler, users: UsersService) {
  return Router().get("/me", auth, async (req, res) => {
    res.json({ user: await users.me(userId(req)) });
  });
}
