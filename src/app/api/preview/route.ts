import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession } from "@/lib/store";
import { resumeToHtml } from "@/lib/render/html";

export const dynamic = "force-dynamic";

/** GET /api/preview?sessionId=... — the resume as HTML, for the live preview pane. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("sessionId");
  if (!id) return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  if (!isSessionId(id)) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const session = loadSession(id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const resume = session.finalResume ?? session.resume;
  try {
    return new NextResponse(resumeToHtml(resume), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Preview render failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
