import type { Redis } from "ioredis";
import { AppError } from "../../common/errors/app-error";
import { dayPeriod } from "../search/quota.service";
import { AiBusyError, AiLimitError } from "./ai.errors";
import type { AiService } from "./ai.service";

/** The buttons a person can press that spend an AI request. Background job scoring has its own cap. */
export const AI_FEATURES = ["cv", "summary", "titles", "review"] as const;
export type AiFeature = (typeof AI_FEATURES)[number];

export type AllowanceOptions = { limits: Record<AiFeature, number>; cooldownSeconds: number };

const LABEL: Record<AiFeature, string> = { cv: "CV reading", summary: "AI summary writing", titles: "AI title suggestions", review: "CV reviews" };
const LOCK_SECONDS = 120;

/** Same day boundary as the usage counters (UTC). */
export function secondsUntilReset(now = new Date()) {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.ceil((next - now.getTime()) / 1000);
}

export class AiAllowance {
  constructor(
    private readonly redis: Redis,
    private readonly ai: AiService,
    private readonly options: AllowanceOptions,
  ) {}

  private keys(userId: string, feature: AiFeature) {
    return {
      used: `ai-use:${feature}:${dayPeriod()}:${userId}`,
      lock: `ai-lock:${feature}:${userId}`,
      cooldown: `ai-wait:${feature}:${userId}`,
    };
  }

  /**
   * Runs one AI action if the person may: not already running, not just used, and under today's limit.
   * The use is counted before the call (parallel clicks can't slip through) and returned if Google
   * never accepted the request.
   */
  async run<T>(userId: string, feature: AiFeature, action: () => Promise<T>, { refundFailures = false } = {}): Promise<T> {
    const { used, lock, cooldown } = this.keys(userId, feature);
    const wait = await this.redis.ttl(cooldown);
    if (wait > 0) throw new AppError(429, "AI_COOLDOWN", "Wait a moment before using AI again.", wait);
    if (!(await this.redis.set(lock, "1", "EX", LOCK_SECONDS, "NX"))) {
      throw new AppError(429, "AI_IN_PROGRESS", "This is already running.", 10);
    }
    try {
      const count = await this.redis.incr(used);
      await this.redis.expire(used, 2 * 86_400);
      if (count > this.options.limits[feature]) {
        await this.redis.decr(used);
        throw new AppError(429, "AI_FEATURE_LIMIT", `You've used today's ${LABEL[feature]}.`, secondsUntilReset());
      }
      try {
        const result = await action();
        await this.cool(cooldown);
        return result;
      } catch (err) {
        const neverAccepted = err instanceof AiLimitError || err instanceof AiBusyError;
        if (neverAccepted || refundFailures) await this.redis.decr(used);
        if (!neverAccepted) await this.cool(cooldown);
        throw err;
      }
    } finally {
      await this.redis.del(lock);
    }
  }

  private async cool(key: string) {
    if (this.options.cooldownSeconds > 0) await this.redis.set(key, "1", "EX", this.options.cooldownSeconds);
  }

  /** What the screen needs to show how many uses are left and when more arrive. */
  async status(userId: string) {
    const features = Object.fromEntries(
      await Promise.all(
        AI_FEATURES.map(async (feature) => {
          const { used, cooldown } = this.keys(userId, feature);
          const limit = this.options.limits[feature];
          const count = Math.min(limit, Number(await this.redis.get(used)) || 0);
          return [feature, { used: count, limit, cooldown: Math.max(0, await this.redis.ttl(cooldown)) }] as const;
        }),
      ),
    ) as Record<AiFeature, { used: number; limit: number; cooldown: number }>;
    return { resetsIn: secondsUntilReset(), appLimitReached: await this.ai.limitReached(), features };
  }
}
