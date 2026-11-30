import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession } from "@/lib/store";
import { renderResumePdf } from "@/lib/render/pdf";
import { checkAts } from "@/lib/render/ats";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** GET /api/ats?sessionId=... — render the PDF and run the ATS checklist on it. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("sessionId");
  if (!id) return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  if (!isSessionId(id)) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const session = loadSession(id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const resume = session.finalResume ?? session.resume;
  try {
    const pdf = await renderResumePdf(resume);
    const report = await checkAts(pdf, session.jd);
    return NextResponse.json(report);
  } catch (err) {
    const message = err instanceof Error ? err.message : "ATS check failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
