import type { Redis } from "ioredis";
import { z } from "zod";
import { dayPeriod, type QuotaService } from "../search/quota.service";
import type { AiClient } from "./ai.client";
import { AiLimitError, AiUnavailableError } from "./ai.errors";

export type AiLimits = { generate: number; embed: number };

/** Adds the daily quota and output validation around the raw client. */
export class AiService {
  constructor(
    private readonly client: AiClient,
    private readonly quota: QuotaService,
    private readonly redis: Redis,
    readonly limits: AiLimits,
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
      const { $schema: _, ...jsonSchema } = z.toJSONSchema(schema, { io: "input" });
      raw = await this.client.generateJson({ system, prompt, schema: jsonSchema });
    } catch (err) {
      // Google's own limit can be lower than ours: remember it for the rest of the day.
      if (err instanceof AiLimitError) await this.redis.set(this.flag(), "1", "EX", 86_400);
      throw err;
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success) throw new AiUnavailableError();
    return parsed.data;
  }

  async embed(userId: string, text: string) {
    if (!(await this.quota.tryConsume(userId, "gemini-embed", dayPeriod(), this.limits.embed))) throw new AiLimitError();
    return this.client.embed(text.slice(0, 8000));
  }
}
