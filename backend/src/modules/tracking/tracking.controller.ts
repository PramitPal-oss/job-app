import type { Request, Response } from "express";
import { userId } from "../auth/auth.middleware";
import { jobIdSchema } from "../jobs/jobs.schema";
import type { UserJobStatus } from "./entities/user-job.entity";
import type { TrackingService } from "./tracking.service";

export function trackingController(tracking: TrackingService) {
  const mark = (status: UserJobStatus) => async (req: Request, res: Response) => {
    await tracking.mark(userId(req), jobIdSchema.parse(req.params).id, status);
    res.status(204).end();
  };
  const list = (status: UserJobStatus) => async (req: Request, res: Response) => {
    res.json({ items: await tracking.list(userId(req), status) });
  };
  return {
    markApplied: mark("applied"),
    markDismissed: mark("dismissed"),
    listApplied: list("applied"),
    listDismissed: list("dismissed"),
    async clear(req: Request, res: Response) {
      await tracking.clear(userId(req), jobIdSchema.parse(req.params).id);
      res.status(204).end();
    },
  };
}
