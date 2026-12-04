import type { Redis } from "ioredis";
import type { DataSource } from "typeorm";
import { AppError } from "../../common/errors/app-error";
import { Profile } from "../profile/entities/profile.entity";
import type { FetchService } from "./fetch.service";
import type { RefreshQueue } from "./queue";
import type { ScoringService } from "./scoring.service";

export const statusKeys = (userId: string) => ({
  lastUpdated: `jobs:updated:${userId}`,
  failed: `jobs:failed:${userId}`,
  cooldown: `jobs:cooldown:${userId}`,
  running: `jobs:running:${userId}`,
});

export async function requireConfirmedProfile(db: DataSource, userId: string) {
  const profile = await db.getRepository(Profile).findOneBy({ userId });
  if (!profile?.confirmedAt) throw new AppError(409, "PROFILE_NOT_CONFIRMED", "Confirm your profile first");
  return profile;
}

const secondsToNextMonth = () => {
  const now = new Date();
  return Math.ceil((Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1) - now.getTime()) / 1000);
};

export class RefreshService {
  constructor(
    private readonly db: DataSource,
    private readonly redis: Redis,
    private readonly fetcher: FetchService,
    private readonly scoring: ScoringService,
    private readonly queue: RefreshQueue,
    private readonly cooldownSeconds: number,
  ) {}

  /** Manual refresh: check the rules now, do the slow work in the queue. */
  async request(userId: string) {
    await requireConfirmedProfile(this.db, userId);
    const { used, limit } = await this.fetcher.usage();
    if (used >= limit) {
      throw new AppError(429, "SEARCH_LIMIT_REACHED", "The job search limit is reached. Saved jobs still work.", secondsToNextMonth());
    }
    const { cooldown } = statusKeys(userId);
    if (!(await this.redis.set(cooldown, "1", "EX", this.cooldownSeconds, "NX"))) {
      throw new AppError(429, "REFRESH_COOLDOWN", "Jobs were refreshed recently", Math.max(await this.redis.ttl(cooldown), 1));
    }
    const { running } = statusKeys(userId);
    // The TTL is a safety net in case a worker dies mid-search.
    await this.redis.set(running, "1", "EX", 180);
    try {
      await this.queue.enqueue(userId);
    } catch (err) {
      await this.redis.del(cooldown, running);
      throw err;
    }
    return { retryAfter: this.cooldownSeconds };
  }

  /** What the worker runs: fetch, basic score, then AI score. */
  async run(userId: string) {
    const keys = statusKeys(userId);
    let fetched;
    try {
      await requireConfirmedProfile(this.db, userId);
      fetched = await this.fetcher.run(userId);
      await this.scoring.rescoreBasic(userId);
    } catch (err) {
      await this.redis.del(keys.running);
      throw err;
    }
    if (fetched.failed) await this.redis.set(keys.failed, "1");
    else await this.redis.del(keys.failed);
    // Only a real search moves "last updated".
    if (fetched.requests > 0 && !fetched.failed) await this.redis.set(keys.lastUpdated, new Date().toISOString());
    // New jobs are visible now; AI scores arrive afterwards.
    await this.redis.del(keys.running);
    const aiScored = await this.scoring.scoreWithAi(userId);
    return { ...fetched, aiScored };
  }
}
