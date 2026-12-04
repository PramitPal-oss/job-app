import { z } from "zod";

const bool = (fallback: boolean) =>
  z.enum(["true", "false"]).default(fallback ? "true" : "false").transform((v) => v === "true");
const int = (fallback: number, min = 1) => z.coerce.number().int().min(min).default(fallback);
const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().min(1).optional());
const secret = z.string().min(32, "must be at least 32 characters");

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    FRONTEND_ORIGIN: z
      .url({ protocol: /^https?$/ })
      .refine((v) => URL.canParse(v) && new URL(v).origin === v, "must be an origin only (no path or trailing slash)"),
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    REDIS_URL: z.url({ protocol: /^rediss?$/ }),
    /** Number of reverse proxies in front of the app. Wrong values let clients fake their IP. */
    TRUST_PROXY: int(0, 0),

    OTP_HMAC_SECRET: secret,
    JWT_SECRET: secret,

    SMTP_HOST: z.string().min(1),
    SMTP_PORT: int(1025),
    SMTP_SECURE: bool(false),
    SMTP_USER: optional,
    SMTP_PASS: optional,
    MAIL_FROM: z.string().min(3),

    // Required in production. In development the matching features report "unavailable".
    GEMINI_API_KEY: optional,
    GEMINI_MODEL: z.string().min(1),
    GEMINI_EMBEDDING_MODEL: z.string().min(1),
    GEMINI_DAILY_LIMIT: int(50, 0),
    GEMINI_EMBEDDING_DAILY_LIMIT: int(100, 0),
    AI_SCORE_TOP_N: int(30, 0),
    /** Keep below the model's per-minute limit (see AI Studio > Rate limit). */
    /** Per person per day, for the buttons that use AI. Leave room in GEMINI_DAILY_LIMIT for job scoring. */
    AI_CV_DAILY_LIMIT: int(5, 0),
    AI_SUMMARY_DAILY_LIMIT: int(5, 0),
    AI_TITLES_DAILY_LIMIT: int(3, 0),
    AI_CV_REVIEW_DAILY_LIMIT: int(2, 0),
    AI_COOLDOWN_SECONDS: int(30, 0),
    AI_REQUESTS_PER_MINUTE: int(10),
    /** How long to wait after Google says "slow down". */
    AI_BUSY_WAIT_SECONDS: int(60, 0),
    EMBEDDINGS_ENABLED: bool(false),

    JSEARCH_API_KEY: optional,
    JSEARCH_BASE_URL: z.url().default("https://api.openwebninja.com/jsearch"),
    JSEARCH_COUNTRY: z.string().length(2).default("in"),
    JSEARCH_MONTHLY_LIMIT: int(200, 0),
    JSEARCH_PAGES_PER_QUERY: int(1),
    /** Searches per refresh. Each is billed; refreshes rotate through all title and city pairs. */
    JSEARCH_MAX_QUERIES: int(3),

    CV_MAX_BYTES: int(5 * 1024 * 1024),
    REFRESH_COOLDOWN_SECONDS: int(900),
    RUN_WORKER: bool(true),
    /** Cron expression (UTC) for the daily refresh. */
    DAILY_REFRESH_CRON: z.string().default("30 1 * * *"),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== "production") return;
    for (const key of ["GEMINI_API_KEY", "JSEARCH_API_KEY"] as const) {
      if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: "is required in production" });
    }
  });

export type Env = z.infer<typeof schema>;

/** Throws on bad config. Error text names the variables, never their values (they may be secrets). */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${problems.join("\n")}`);
  }
  return result.data;
}
