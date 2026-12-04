import type { RequestHandler } from "express";
import type { Redis } from "ioredis";
import { AppError } from "../errors/app-error";

// INCR and EXPIRE must happen together, or a crash could leave a counter that never expires.
const HIT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return { n, redis.call('TTL', KEYS[1]) }`;

/** Fixed-window limiter. Throws 429 once `limit` is exceeded. */
export async function hitLimit(redis: Redis, key: string, limit: number, windowSeconds: number) {
  const [count, ttl] = (await redis.eval(HIT, 1, `rl:${key}`, windowSeconds)) as [number, number];
  if (count > limit) {
    throw new AppError(429, "RATE_LIMITED", "Too many requests. Try again later.", Math.max(ttl, 1));
  }
}

export function ipRateLimit(redis: Redis, limit: number, windowSeconds: number): RequestHandler {
  return async (req, _res, next) => {
    await hitLimit(redis, `ip:${req.ip}`, limit, windowSeconds);
    next();
  };
}
