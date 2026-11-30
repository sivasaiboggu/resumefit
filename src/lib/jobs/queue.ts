/**
 * Job queue. BullMQ + Redis when REDIS_URL is set; otherwise an
 * in-process executor with the same interface. The pipeline stages
 * are fast (seconds), so the in-process path is the honest default
 * for local use, and the BullMQ path is there for production.
 *
 * The two paths share one job type: a tailor job takes a session id,
 * runs analyse -> rewrite -> validate, and stores the result back in
 * the session. Callers never need to know which backend ran.
 */

import { Queue } from "bullmq";

export type TailorJobData = {
  sessionId: string;
  jobId?: string;
};

export type JobResult = {
  status: "done" | "failed";
  error?: string;
};

export type JobRunner = (data: TailorJobData) => Promise<JobResult>;

let bullQueue: Queue<TailorJobData> | null = null;
let runner: JobRunner | null = null;

export function queueBackend(): "bullmq" | "in-process" {
  return process.env.REDIS_URL ? "bullmq" : "in-process";
}

/** Register the function that actually runs a tailor job. */
export function registerRunner(fn: JobRunner): void {
  runner = fn;
}

export async function enqueueTailorJob(data: TailorJobData): Promise<JobResult> {
  if (process.env.REDIS_URL) {
    if (!bullQueue) {
      const { default: IORedis } = await import("ioredis");
      const connection = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
      bullQueue = new Queue<TailorJobData>("tailor", { connection });
    }
    await bullQueue.add("tailor", data, { attempts: 2, removeOnComplete: true });
    return { status: "done" };
  }
  // In-process fallback: same interface, runs now, in this process.
  if (!runner) throw new Error("No tailor job runner registered.");
  return runner(data);
}
