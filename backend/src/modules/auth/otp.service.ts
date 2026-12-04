import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { Redis } from "ioredis";
import { AppError } from "../../common/errors/app-error";
import type { Mailer } from "../../common/mail/mailer";
import { hitLimit } from "../../common/security/rate-limit";

export const OTP_TTL_SECONDS = 300;
export const OTP_MAX_ATTEMPTS = 5;
export const RESEND_WAIT_SECONDS = 60;
export const SEND_LIMIT_PER_EMAIL = 5; // per hour
export const SEND_LIMIT_PER_IP = 20; // per hour
export const VERIFY_LIMIT_PER_IP = 50; // per hour

// Counts the attempt and returns the stored hash in one step, so parallel guesses can't skip the count.
const TAKE_ATTEMPT = `
if redis.call('EXISTS', KEYS[1]) == 0 then return nil end
local attempts = redis.call('HINCRBY', KEYS[1], 'attempts', 1)
return { redis.call('HGET', KEYS[1], 'hash'), attempts }`;

export class OtpService {
  constructor(
    private readonly redis: Redis,
    private readonly mailer: Mailer,
    private readonly secret: string,
  ) {}

  // Redis keys hold a digest of the email, not the address itself.
  private id(email: string) {
    return createHash("sha256").update(email).digest("hex");
  }

  // Binding the email in means a code for one address can't be replayed against another.
  private hash(email: string, code: string) {
    return createHmac("sha256", this.secret).update(`${email}:${code}`).digest();
  }

  /** Behaves identically for new and existing accounts: it never looks at the users table. */
  async request(email: string, ip: string) {
    const id = this.id(email);
    await hitLimit(this.redis, `otp-send-ip:${ip}`, SEND_LIMIT_PER_IP, 3600);

    const cooldownKey = `otp-cooldown:${id}`;
    if (!(await this.redis.set(cooldownKey, "1", "EX", RESEND_WAIT_SECONDS, "NX"))) {
      const ttl = await this.redis.ttl(cooldownKey);
      throw new AppError(429, "RESEND_TOO_SOON", "Wait before asking for another code", Math.max(ttl, 1));
    }
    await hitLimit(this.redis, `otp-send-email:${id}`, SEND_LIMIT_PER_EMAIL, 3600);

    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const key = `otp:${id}`;
    await this.redis
      .multi()
      .del(key)
      .hset(key, { hash: this.hash(email, code).toString("hex"), attempts: 0 })
      .expire(key, OTP_TTL_SECONDS)
      .exec();

    try {
      await this.mailer.sendOtp(email, code);
    } catch {
      await this.redis.del(key, cooldownKey);
      throw new AppError(503, "EMAIL_FAILED", "We couldn't send the email. Try again.");
    }
  }

  async verify(email: string, code: string, ip: string) {
    await hitLimit(this.redis, `otp-verify-ip:${ip}`, VERIFY_LIMIT_PER_IP, 3600);
    const key = `otp:${this.id(email)}`;
    const taken = (await this.redis.eval(TAKE_ATTEMPT, 1, key)) as [string, number] | null;
    if (!taken) throw new AppError(400, "OTP_EXPIRED", "This code has expired. Request a new one.");

    const [stored, attempts] = taken;
    const tooMany = new AppError(429, "TOO_MANY_ATTEMPTS", "Too many attempts. Request a new code.");
    if (attempts > OTP_MAX_ATTEMPTS) throw tooMany;

    if (!timingSafeEqual(Buffer.from(stored, "hex"), this.hash(email, code))) {
      if (attempts === OTP_MAX_ATTEMPTS) throw tooMany;
      throw new AppError(400, "OTP_INVALID", "That code isn't right");
    }
    // Single use: of two parallel correct requests only the one that deletes the key wins.
    if ((await this.redis.del(key)) !== 1) {
      throw new AppError(400, "OTP_EXPIRED", "This code has expired. Request a new one.");
    }
  }
}
