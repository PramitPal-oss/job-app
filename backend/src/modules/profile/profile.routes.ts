import { Router, type RequestHandler } from "express";
import type { Redis } from "ioredis";
import multer from "multer";
import { hitLimit } from "../../common/security/rate-limit";
import { userId } from "../auth/auth.middleware";
import type { profileController } from "./profile.controller";

export function profileRoutes(
  auth: RequestHandler,
  controller: ReturnType<typeof profileController>,
  redis: Redis,
  maxBytes: number,
) {
  // Memory storage: the CV never touches the disk.
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxBytes, files: 1, fields: 5 } });
  // Protects the file parser; the daily AI allowance is enforced in the service.
  const uploadLimit: RequestHandler = async (req, _res, next) => {
    await hitLimit(redis, `cv:${userId(req)}`, 30, 3600);
    next();
  };

  return Router()
    .post("/profile/summary/ai", auth, controller.summaryOptions)
    .post("/profile/cv", auth, uploadLimit, upload.single("file"), controller.uploadCv)
    .delete("/profile/cv", auth, controller.deleteCv)
    .post("/profile/confirm", auth, controller.confirm)
    .get("/profile", auth, controller.get)
    .put("/profile", auth, controller.update)
    .delete("/profile", auth, controller.deleteAll);
}
