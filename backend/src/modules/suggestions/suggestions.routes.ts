import { Router, type RequestHandler } from "express";
import type { DataSource } from "typeorm";
import { userId } from "../auth/auth.middleware";
import { titleQuerySchema } from "./suggestions.schema";
import { suggestTitles } from "./titles";

export function suggestionsRoutes(auth: RequestHandler, db: DataSource) {
  return Router().get("/suggestions/titles", auth, async (req, res) => {
    const { q } = titleQuerySchema.parse(req.query);
    // Only titles from this user's own results; costs no search or AI quota.
    const rows: { title: string }[] = await db.query(
      `SELECT j.title FROM jobs j WHERE EXISTS (SELECT 1 FROM job_scores s WHERE s.job_id = j.id AND s.user_id = $1) LIMIT 2000`,
      [userId(req)],
    );
    res.json({ titles: suggestTitles(q, rows.map((r) => r.title)) });
  });
}
