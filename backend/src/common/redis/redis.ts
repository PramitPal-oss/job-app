import { Redis } from "ioredis";
import type { Logger } from "../logger/logger";

export function createRedis(url: string, logger: Logger) {
  // Fail a command quickly when Redis is down instead of queueing it forever.
  const redis = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1 });
  redis.on("error", (err) => logger.error({ err }, "redis error"));
  return redis;
}
