import type { Redis } from "ioredis";
import type { DataSource } from "typeorm";
import type { Env } from "./common/config/env";
import type { Logger } from "./common/logger/logger";
import type { Mailer } from "./common/mail/mailer";
import type { AiClient } from "./modules/ai/ai.client";
import { AiAllowance } from "./modules/ai/ai-allowance";
import { AiService } from "./modules/ai/ai.service";
import { OtpService } from "./modules/auth/otp.service";
import { TokenService } from "./modules/auth/token.service";
import { CvReviewService } from "./modules/cv-review/cv-review.service";
import { DashboardService } from "./modules/dashboard/dashboard.service";
import { FetchService } from "./modules/jobs/fetch.service";
import { IngestService } from "./modules/jobs/ingest.service";
import { JobsService } from "./modules/jobs/jobs.service";
import type { JobProvider } from "./modules/jobs/providers/job-provider";
import type { RefreshQueue } from "./modules/jobs/queue";
import { RefreshService } from "./modules/jobs/refresh.service";
import { ScoringService } from "./modules/jobs/scoring.service";
import { PreferencesService } from "./modules/preferences/preferences.service";
import { ProfileService } from "./modules/profile/profile.service";
import { QuotaService } from "./modules/search/quota.service";
import { SuggestionsService } from "./modules/suggestions/suggestions.service";
import { TrackingService } from "./modules/tracking/tracking.service";
import { UsersService } from "./modules/users/users.service";

/** Everything that touches the outside world, so tests can swap it. */
export type Infrastructure = {
  env: Env;
  logger: Logger;
  db: DataSource;
  redis: Redis;
  mailer: Mailer;
  aiClient: AiClient;
  jobProviders: JobProvider[];
  queue: RefreshQueue;
};

export function createServices({ env, logger, db, redis, mailer, aiClient, jobProviders, queue }: Infrastructure) {
  const quota = new QuotaService(db);
  const ai = new AiService(aiClient, quota, redis, { generate: env.GEMINI_DAILY_LIMIT, embed: env.GEMINI_EMBEDDING_DAILY_LIMIT }, logger);
  const scoring = new ScoringService(db, ai, {
    topN: env.AI_SCORE_TOP_N,
    embeddings: env.EMBEDDINGS_ENABLED,
    gapMs: Math.ceil(60_000 / env.AI_REQUESTS_PER_MINUTE),
    busyWaitMs: env.AI_BUSY_WAIT_SECONDS * 1000,
  });
  const fetcher = new FetchService(db, jobProviders, quota, redis, new IngestService(db), logger, {
    monthlyLimit: env.JSEARCH_MONTHLY_LIMIT,
    pagesPerQuery: env.JSEARCH_PAGES_PER_QUERY,
    maxQueries: env.JSEARCH_MAX_QUERIES,
  });
  const jobs = new JobsService(db, redis, fetcher, ai);
  const allowance = new AiAllowance(redis, ai, {
    limits: { cv: env.AI_CV_DAILY_LIMIT, summary: env.AI_SUMMARY_DAILY_LIMIT, titles: env.AI_TITLES_DAILY_LIMIT, review: env.AI_CV_REVIEW_DAILY_LIMIT },
    cooldownSeconds: env.AI_COOLDOWN_SECONDS,
  });
  return {
    otp: new OtpService(redis, mailer, env.OTP_HMAC_SECRET),
    tokens: new TokenService(db, env.JWT_SECRET),
    users: new UsersService(db),
    profiles: new ProfileService(db, ai, scoring, allowance),
    preferences: new PreferencesService(db, scoring),
    jobs,
    suggestions: new SuggestionsService(db, redis, ai, allowance),
    allowance,
    refresh: new RefreshService(db, redis, fetcher, scoring, queue, env.REFRESH_COOLDOWN_SECONDS),
    tracking: new TrackingService(db, jobs),
    dashboard: new DashboardService(db, fetcher),
    cvReview: new CvReviewService(db, ai, allowance),
  };
}

export type Services = ReturnType<typeof createServices>;
