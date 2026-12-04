import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import type { Logger } from "../../common/logger/logger";

export interface RefreshQueue {
  enqueue(userId: string): Promise<void>;
}

const NAME = "job-refresh";

// BullMQ needs its own connection with blocking commands never giving up.
const connect = (url: string) => new Redis(url, { maxRetriesPerRequest: null });

export function createRefreshQueue(redisUrl: string, prefix = "bull") {
  const connection = connect(redisUrl);
  const queue = new Queue(NAME, { connection, prefix });
  return {
    queue,
    async enqueue(userId: string) {
      // The fixed id means at most one waiting or running refresh per user.
      // No automatic retries: each attempt would spend search quota again.
      await queue.add("refresh", { userId }, { jobId: `refresh-${userId}`, attempts: 1, removeOnComplete: true, removeOnFail: true });
    },
    scheduleDaily(pattern: string) {
      return queue.upsertJobScheduler("daily", { pattern, tz: "UTC" }, { name: "daily", opts: { removeOnComplete: true, removeOnFail: 20 } });
    },
    async close() {
      await queue.close();
      await connection.quit();
    },
  };
}

export type WorkerHandlers = { refresh(userId: string): Promise<unknown>; daily(): Promise<unknown> };

export function createRefreshWorker(redisUrl: string, handlers: WorkerHandlers, logger: Logger, prefix = "bull") {
  const connection = connect(redisUrl);
  const worker = new Worker(
    NAME,
    async (job) => (job.name === "daily" ? handlers.daily() : handlers.refresh(job.data.userId)),
    { connection, prefix, concurrency: 1 },
  );
  worker.on("failed", (job, err) => logger.error({ err, job: job?.name }, "background job failed"));
  worker.on("error", (err) => logger.error({ err }, "worker error"));
  return {
    worker,
    async close() {
      await worker.close();
      await connection.quit();
    },
  };
}
