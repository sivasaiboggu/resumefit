/**
 * BullMQ worker. Run with `npm run worker` when REDIS_URL is set.
 * It processes tailor jobs queued by POST /api/rewrite. Without
 * REDIS_URL the app runs jobs in-process instead, so this worker is
 * only needed for the production deployment.
 */
import { Worker } from "bullmq";
import IORedis from "ioredis";
import { runTailorJob } from "../src/lib/pipeline";
import type { TailorJobData } from "../src/lib/jobs/queue";

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  console.error("REDIS_URL is not set. Nothing to run; the app uses the in-process executor instead.");
  process.exit(1);
}

const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
const worker = new Worker<TailorJobData>(
  "tailor",
  async (job) => {
    const result = await runTailorJob(job.data, job.attemptsMade + 1 >= (job.opts.attempts ?? 1));
    if (result.status === "failed") throw new Error(result.error ?? "Tailor job failed.");
    return result;
  },
  { connection, concurrency: 2 },
);

worker.on("completed", (job) => console.log(`Tailor job ${job.id} done.`));
worker.on("failed", (job, err) => console.error(`Tailor job ${job?.id} failed: ${err.message}`));
console.log("ResumeFit worker running (queue: tailor).");
