import { loadSession, saveSession } from "./store";
import { analyzeJd } from "./jd/analyze";
import { scoreResume } from "./score/score";
import { rewriteResume } from "./rewrite/llmRewriter";
import { providerFromEnv } from "./llm/groq";
import type { JobResult, TailorJobData } from "./jobs/queue";

/**
 * The tailor pipeline for one session: analyse the JD, score the
 * match, rewrite with the configured engine, validate every change.
 * This is the function the job queue runs, in-process or in a worker.
 */
export async function runTailorJob(data: TailorJobData, recordFailure = true): Promise<JobResult> {
  const session = loadSession(data.sessionId);
  if (!session || !session.jdText) {
    return { status: "failed", error: "Session or job description not found." };
  }
  if (session.rewriteJobId !== data.jobId) {
    return { status: "failed", error: "A newer analysis replaced this job." };
  }
  try {
    const jd = analyzeJd(session.jdText);
    const score = scoreResume(session.resume, jd);
    const outcome = await rewriteResume(session.resume, jd, session.jdText, providerFromEnv(), session.confirmedSkills ?? []);
    const current = loadSession(data.sessionId);
    if (!current || current.rewriteJobId !== data.jobId || current.jdText !== session.jdText) {
      return { status: "failed", error: "A newer analysis replaced this job." };
    }
    current.jd = jd;
    current.score = score;
    current.rewrite = outcome;
    delete current.rewriteError;
    // The rewrite reorders bullets and skills to lead with job-matched
    // work. That reordered resume is the working copy from here on:
    // decisions and exports must use it, or the reorder is lost.
    current.resume = outcome.resume;
    saveSession(current);
    return { status: "done" };
  } catch (err) {
    const error = err instanceof Error ? err.message : "Tailor job failed.";
    if (recordFailure) {
      const current = loadSession(data.sessionId);
      if (current && current.rewriteJobId === data.jobId && current.jdText === session.jdText) {
        current.rewriteError = error;
        saveSession(current);
      }
    }
    return { status: "failed", error };
  }
}
