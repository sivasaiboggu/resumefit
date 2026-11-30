import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession, saveSession } from "@/lib/store";
import { enqueueTailorJob, queueBackend, registerRunner } from "@/lib/jobs/queue";
import { runTailorJob } from "@/lib/pipeline";
import { db, ensureDb } from "@/lib/db";
import { tailorJobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

registerRunner(runTailorJob);

/**
 * POST /api/rewrite — { sessionId }
 * Runs the tailor job through the queue. With no Redis configured the
 * in-process executor runs it now and the outcome is returned. With
 * Redis, the job is queued for the worker and the client polls the
 * session until the rewrite appears.
 */
export async function POST(req: Request) {
  const body = (await req.json()) as { sessionId?: string };
  if (!body.sessionId) return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  if (!isSessionId(body.sessionId)) return NextResponse.json({ error: "Analyse a job description first." }, { status: 400 });
  const session = loadSession(body.sessionId);
  if (!session || !session.jdText) {
    return NextResponse.json({ error: "Analyse a job description first." }, { status: 400 });
  }
  const jobId = randomUUID();
  delete session.rewrite;
  delete session.rewriteError;
  session.rewriteJobId = jobId;
  saveSession(session);
  const result = await enqueueTailorJob({ sessionId: session.id, jobId });
  if (result.status === "failed") {
    return NextResponse.json({ error: result.error ?? "Rewrite failed." }, { status: 500 });
  }
  if (queueBackend() === "bullmq") {
    return NextResponse.json({ status: "queued", backend: "bullmq" }, { status: 202 });
  }
  const updated = loadSession(session.id);
  if (!updated?.rewrite) {
    return NextResponse.json({ error: "Rewrite produced no result." }, { status: 500 });
  }
  try {
    await ensureDb();
    await db
      .update(tailorJobs)
      .set({ status: "rewritten", engine: updated.rewrite.engine, updatedAt: new Date() })
      .where(eq(tailorJobs.id, session.id));
  } catch {
    // Non-fatal.
  }
  return NextResponse.json({
    status: "done",
    backend: "in-process",
    rewrite: updated.rewrite,
    score: updated.score,
    jd: updated.jd,
  });
}
