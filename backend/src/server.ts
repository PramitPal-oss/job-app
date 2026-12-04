import { createApp } from "./app";
import { parseEnv, type Env } from "./common/config/env";
import { createDataSource } from "./common/db/data-source";
import { createLogger } from "./common/logger/logger";
import { createMailer } from "./common/mail/mailer";
import { createRedis } from "./common/redis/redis";
import { createServices, type Infrastructure } from "./container";
import { createGeminiClient } from "./modules/ai/ai.client";
import { createJSearchProvider } from "./modules/jobs/providers/jsearch.provider";
import { createRefreshQueue, createRefreshWorker } from "./modules/jobs/queue";

function loadEnv(): Env {
  try {
    return parseEnv(process.env);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}

async function main() {
  const env = loadEnv();
  const logger = createLogger(env.LOG_LEVEL);
  const db = createDataSource(env.DATABASE_URL);
  const redis = createRedis(env.REDIS_URL, logger);

  // Fail fast: if a dependency is unreachable or the schema is behind, crash with a clear log.
  await db.initialize();
  await redis.connect();
  if (await db.showMigrations()) throw new Error("Pending migrations: run `npm run migration:run` first");

  const queue = createRefreshQueue(env.REDIS_URL);
  const infra: Infrastructure = {
    env,
    logger,
    db,
    redis,
    queue,
    mailer: createMailer(env),
    aiClient: createGeminiClient(env),
    jobProviders: [createJSearchProvider(env)],
  };
  const services = createServices(infra);

  const worker = env.RUN_WORKER
    ? createRefreshWorker(
        env.REDIS_URL,
        {
          refresh: (userId) => services.refresh.run(userId),
          async daily() {
            await services.tokens.deleteExpired();
            const users: { id: string }[] = await db.query(
              `SELECT user_id AS id FROM profiles WHERE confirmed_at IS NOT NULL ORDER BY user_id`,
            );
            for (const user of users) await queue.enqueue(user.id);
          },
        },
        logger,
      )
    : null;
  if (worker) await queue.scheduleDaily(env.DAILY_REFRESH_CRON);
  if (!env.GEMINI_API_KEY) logger.warn("GEMINI_API_KEY is not set: AI features are unavailable");
  if (!env.JSEARCH_API_KEY) logger.warn("JSEARCH_API_KEY is not set: job search is unavailable");

  const server = createApp(infra, services).listen(env.PORT, (error?: Error) => {
    if (error) {
      logger.fatal({ err: error }, "could not listen");
      process.exit(1);
    }
    logger.info({ port: env.PORT }, "api listening");
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, "shutting down");
    setTimeout(() => process.exit(1), 10_000).unref();
    // Stop taking requests, finish the in-flight ones, then close connections.
    server.close(async () => {
      await Promise.allSettled([worker?.close(), queue.close()]);
      await Promise.allSettled([db.destroy(), redis.quit()]);
      process.exit(0);
    });
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("Startup failed:", err);
  process.exit(1);
});
