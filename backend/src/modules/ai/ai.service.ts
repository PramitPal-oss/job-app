import type { Redis } from "ioredis";
import { z } from "zod";
import type { Logger } from "../../common/logger/logger";
import { dayPeriod, type QuotaService } from "../search/quota.service";
import type { AiClient } from "./ai.client";
import { AiLimitError, AiUnavailableError } from "./ai.errors";
import { issueSummary, repair } from "./repair";

const LIMIT_KEYWORDS = new Set(["$schema", "maxItems", "minItems", "maxLength", "minLength", "maximum", "minimum"]);

/**
 * Gemini rejects schemas with many nested limits ("too many states"). It gets the shape only;
 * the limits are still enforced when Zod validates the reply.
 */
export function shapeOnly(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(shapeOnly);
  if (!node || typeof node !== "object") return node;
  return Object.fromEntries(Object.entries(node).filter(([key]) => !LIMIT_KEYWORDS.has(key)).map(([key, value]) => [key, shapeOnly(value)]));
}

export type AiLimits = { generate: number; embed: number };

/** Adds the daily quota and output validation around the raw client. */
export class AiService {
  constructor(
    private readonly client: AiClient,
    private readonly quota: QuotaService,
    private readonly redis: Redis,
    readonly limits: AiLimits,
    private readonly logger?: Logger,
  ) {}

  private flag() {
    return `ai-limit:${dayPeriod()}`;
  }

  async usage() {
    return { used: await this.quota.used("gemini", dayPeriod()), limit: this.limits.generate };
  }

  async limitReached() {
    const { used, limit } = await this.usage();
    return used >= limit || (await this.redis.exists(this.flag())) === 1;
  }

  async generate<T extends z.ZodType>(userId: string, schema: T, system: string, prompt: string): Promise<z.output<T>> {
    if (await this.redis.exists(this.flag())) throw new AiLimitError();
    if (!(await this.quota.tryConsume(userId, "gemini", dayPeriod(), this.limits.generate))) throw new AiLimitError();

    let raw: unknown;
    try {
      raw = await this.client.generateJson({ system, prompt, schema: shapeOnly(z.toJSONSchema(schema, { io: "input" })) });
    } catch (err) {
      // Google's own limit can be lower than ours: remember it for the rest of the day.
      if (err instanceof AiLimitError) await this.redis.set(this.flag(), "1", "EX", 86_400);
      this.logger?.warn({ reason: err instanceof AiUnavailableError ? err.reason : (err as Error).name }, "AI request failed");
      throw err;
    }
    const parsed = repair(schema, raw);
    if (!parsed.success) {
      this.logger?.warn({ fields: issueSummary(parsed.error.issues) }, "AI reply did not match the expected shape");
      throw new AiUnavailableError();
    }
    return parsed.data;
  }

  async embed(userId: string, text: string) {
    if (!(await this.quota.tryConsume(userId, "gemini-embed", dayPeriod(), this.limits.embed))) throw new AiLimitError();
    return this.client.embed(text.slice(0, 8000));
  }
}
