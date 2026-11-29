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
export async function runTailorJob(data: TailorJobData): Promise<JobResult> {
  const session = loadSession(data.sessionId);
  if (!session || !session.jdText) {
    return { status: "failed", error: "Session or job description not found." };
  }
  try {
    const jd = analyzeJd(session.jdText);
    const score = scoreResume(session.resume, jd);
    const outcome = await rewriteResume(session.resume, jd, session.jdText, providerFromEnv(), session.confirmedSkills ?? []);
    session.jd = jd;
    session.score = score;
    session.rewrite = outcome;
    // The rewrite reorders bullets and skills to lead with job-matched
    // work. That reordered resume is the working copy from here on:
    // decisions and exports must use it, or the reorder is lost.
    session.resume = outcome.resume;
    saveSession(session);
    return { status: "done" };
  } catch (err) {
    return { status: "failed", error: err instanceof Error ? err.message : "Tailor job failed." };
  }
}
