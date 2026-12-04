import type { DataSource } from "typeorm";
import { AppError } from "../../common/errors/app-error";
import type { AiAllowance } from "../ai/ai-allowance";
import { AiBusyError, AiLimitError, AiUnavailableError } from "../ai/ai.errors";
import type { AiService } from "../ai/ai.service";
import { extractCvText } from "../profile/cv.parser";
import { Profile } from "../profile/entities/profile.entity";
import { marketSkills } from "../suggestions/market-skills";
import { writeReview } from "./ai-review";
import { basicChecks } from "./basic-checks";
import { PRIORITIES, type ReviewData, type ReviewDto, type ReviewItem } from "./cv-review.schema";
import { CvReview } from "./entities/cv-review.entity";

const view = (row: CvReview): ReviewDto => ({ ...row.data, reviewedAt: row.reviewedAt.toISOString() });

/** Most important first, with stable ids for "mark as done". */
const numbered = (items: Omit<ReviewItem, "id" | "done">[]): ReviewItem[] =>
  [...items]
    .sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority))
    .map((item, i) => ({ ...item, id: `i${i + 1}`, done: false }));

const mentions = (text: string, skill: string) =>
  new RegExp(`(?<![a-z0-9])${skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`).test(text);

export class CvReviewService {
  constructor(
    private readonly db: DataSource,
    private readonly ai: AiService,
    private readonly allowance: AiAllowance,
  ) {}

  private repo() {
    return this.db.getRepository(CvReview);
  }

  async get(userId: string) {
    const row = await this.repo().findOneBy({ userId });
    return { review: row ? view(row) : null };
  }

  /** Reads the CV in memory; only the review is saved. */
  async review(userId: string, buffer: Buffer, mimetype: string) {
    // An unreadable file fails here, before anything is counted.
    const text = await extractCvText(buffer, mimetype, { keepLines: true });
    const basic = basicChecks(text).map((check) => ({ ...check, source: "basic" as const }));
    const skills = await this.missingSkills(userId, text);

    let data: ReviewData;
    try {
      // A failed review is not counted against the person's daily reviews.
      const ai = await this.allowance.run(userId, "review", () => writeReview(this.ai, userId, text), { refundFailures: true });
      data = { kind: "ai", summary: ai.summary, good: ai.good, items: numbered([...basic, ...ai.items]), skills };
    } catch (err) {
      const aiDown = err instanceof AiUnavailableError || err instanceof AiLimitError || err instanceof AiBusyError;
      if (!aiDown) throw err;
      // Never replace a full review with a basic one.
      const current = await this.repo().findOneBy({ userId });
      if (current?.data.kind === "ai") throw err;
      data = { kind: "basic", summary: null, good: [], items: numbered(basic), skills };
    }
    await this.repo().save({ userId, data, reviewedAt: new Date() });
    return this.get(userId);
  }

  async markDone(userId: string, itemId: string, done: boolean) {
    await this.db.transaction(async (m) => {
      const row = await m.findOne(CvReview, { where: { userId }, lock: { mode: "pessimistic_write" } });
      const item = row?.data.items.find((i) => i.id === itemId);
      if (!row || !item) throw new AppError(404, "REVIEW_ITEM_NOT_FOUND", "That suggestion is no longer there");
      item.done = done;
      await m.save(row);
    });
  }

  async remove(userId: string) {
    await this.repo().delete({ userId });
  }

  /** Counted from AI-scored jobs (no extra request), then checked against the CV's own words. */
  private async missingSkills(userId: string, text: string) {
    const rows: { missing: string[] }[] = await this.db.query(
      `SELECT DISTINCT ON (job_id) missing_skills AS missing FROM job_scores WHERE user_id = $1 AND kind = 'ai' AND NOT hidden ORDER BY job_id, profile_version DESC`,
      [userId],
    );
    const profile = await this.db.getRepository(Profile).findOneBy({ userId });
    const lower = text.toLowerCase();
    return marketSkills(rows.map((r) => r.missing), [], 30)
      .filter((s) => !mentions(lower, s.skill) && !profile?.skills.some((own) => own.toLowerCase() === s.skill.toLowerCase()))
      .slice(0, 5)
      .map((s) => ({ label: s.skill, count: s.count }));
  }
}
