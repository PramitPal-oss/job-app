import { Router, type RequestHandler } from "express";
import type { Redis } from "ioredis";
import multer from "multer";
import { AppError } from "../../common/errors/app-error";
import { hitLimit } from "../../common/security/rate-limit";
import { userId } from "../auth/auth.middleware";
import { consentSchema, itemIdSchema, markDoneSchema } from "./cv-review.schema";
import type { CvReviewService } from "./cv-review.service";

export function cvReviewRoutes(auth: RequestHandler, service: CvReviewService, redis: Redis, maxBytes: number) {
  // Memory storage: the CV never touches the disk.
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxBytes, files: 1, fields: 5 } });
  const uploadLimit: RequestHandler = async (req, _res, next) => {
    await hitLimit(redis, `cv:${userId(req)}`, 30, 3600);
    next();
  };

  return Router()
    .get("/cv-review", auth, async (req, res) => {
      res.json(await service.get(userId(req)));
    })
    .post("/cv-review", auth, uploadLimit, upload.single("file"), async (req, res) => {
      consentSchema.parse(req.body);
      if (!req.file) throw new AppError(400, "FILE_REQUIRED", "Choose a PDF or DOCX file");
      res.status(201).json(await service.review(userId(req), req.file.buffer, req.file.mimetype));
    })
    .put("/cv-review/items/:id", auth, async (req, res) => {
      await service.markDone(userId(req), itemIdSchema.parse(req.params).id, markDoneSchema.parse(req.body).done);
      res.status(204).end();
    })
    .delete("/cv-review", auth, async (req, res) => {
      await service.remove(userId(req));
      res.status(204).end();
    });
}
