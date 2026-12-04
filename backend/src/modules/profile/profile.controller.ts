import type { Request, Response } from "express";
import { AppError } from "../../common/errors/app-error";
import { userId } from "../auth/auth.middleware";
import { profileInputSchema } from "./profile.schema";
import type { ProfileService } from "./profile.service";

export function profileController(profiles: ProfileService) {
  return {
    async uploadCv(req: Request, res: Response) {
      if (!req.file) throw new AppError(400, "INVALID_UPLOAD", "Send the file in the 'file' field");
      res.status(201).json(await profiles.uploadCv(userId(req), req.file.buffer, req.file.mimetype));
    },
    async get(req: Request, res: Response) {
      res.json({ profile: await profiles.get(userId(req)) });
    },
    async update(req: Request, res: Response) {
      res.json({ profile: await profiles.update(userId(req), profileInputSchema.parse(req.body)) });
    },
    async summaryOptions(req: Request, res: Response) {
      res.json({ options: await profiles.summaryOptions(userId(req)) });
    },
    async confirm(req: Request, res: Response) {
      res.json({ profile: await profiles.confirm(userId(req)) });
    },
    async deleteCv(req: Request, res: Response) {
      res.json({ profile: await profiles.deleteCv(userId(req)) });
    },
    async deleteAll(req: Request, res: Response) {
      await profiles.deleteAll(userId(req));
      res.status(204).end();
    },
  };
}
