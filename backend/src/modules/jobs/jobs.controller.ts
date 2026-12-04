import type { Request, Response } from "express";
import { userId } from "../auth/auth.middleware";
import { jobFiltersSchema, jobIdSchema, listJobsSchema } from "./jobs.schema";
import type { JobsService } from "./jobs.service";
import type { RefreshService } from "./refresh.service";

export function jobsController(jobs: JobsService, refresh: RefreshService) {
  return {
    async list(req: Request, res: Response) {
      res.json(await jobs.list(userId(req), listJobsSchema.parse(req.query)));
    },
    async counts(req: Request, res: Response) {
      res.json(await jobs.counts(userId(req)));
    },
    async facets(req: Request, res: Response) {
      res.json(await jobs.facets(userId(req), jobFiltersSchema.parse(req.query)));
    },
    async get(req: Request, res: Response) {
      res.json({ job: await jobs.get(userId(req), jobIdSchema.parse(req.params).id) });
    },
    async refresh(req: Request, res: Response) {
      const { retryAfter } = await refresh.request(userId(req));
      res.status(202).json({ status: "queued", retryAfter });
    },
  };
}
