import { Router } from "express";
import type { authController } from "./auth.controller";

export function authRoutes(controller: ReturnType<typeof authController>) {
  return Router()
    .post("/auth/request-otp", controller.requestOtp)
    .post("/auth/verify-otp", controller.verifyOtp)
    .post("/auth/refresh", controller.refresh)
    .post("/auth/logout", controller.logout);
}
