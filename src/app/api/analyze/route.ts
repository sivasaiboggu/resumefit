import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession, saveSession } from "@/lib/store";
import { analyzeJd } from "@/lib/jd/analyze";
import { scoreResume } from "@/lib/score/score";
import { db, ensureDb } from "@/lib/db";
import { tailorJobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** POST /api/analyze — { sessionId, jdText, confirmedSkills? } */
export async function POST(req: Request) {
  const body = (await req.json()) as { sessionId?: string; jdText?: string; confirmedSkills?: string[] };
  if (!body.sessionId || !body.jdText || body.jdText.trim().length < 50) {
    return NextResponse.json(
      { error: "Paste the full job description (at least a few lines) to analyse it." },
      { status: 400 },
    );
  }
  if (!isSessionId(body.sessionId)) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const session = loadSession(body.sessionId);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });

  const jd = analyzeJd(body.jdText);
  const score = scoreResume(session.resume, jd);
  delete session.rewrite;
  delete session.rewriteJobId;
  delete session.rewriteError;
  delete session.finalResume;
  session.jdText = body.jdText;
  session.jd = jd;
  session.score = score;
  if (body.confirmedSkills) session.confirmedSkills = body.confirmedSkills;
  saveSession(session);
  try {
    await ensureDb();
    await db.update(tailorJobs).set({ status: "analysed", score: score.total, updatedAt: new Date() }).where(eq(tailorJobs.id, session.id));
  } catch {
    // Non-fatal.
  }
  return NextResponse.json({ jd, score });
}
