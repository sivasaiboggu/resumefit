import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession } from "@/lib/store";
import { renderResumeDocx } from "@/lib/render/docx";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** GET /api/export/docx?sessionId=... — the tailored resume as DOCX. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("sessionId");
  if (!id) return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  if (!isSessionId(id)) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const session = loadSession(id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const resume = session.finalResume ?? session.resume;
  try {
    const docx = await renderResumeDocx(resume);
    const name = session.fileName.replace(/\.(pdf|docx)$/i, "") || "resume";
    return new NextResponse(docx as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${name}-tailored.docx"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "DOCX render failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
