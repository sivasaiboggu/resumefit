import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession } from "@/lib/store";
import { renderResumePdf } from "@/lib/render/pdf";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** GET /api/export/pdf?sessionId=... — the tailored resume as PDF. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("sessionId");
  if (!id) return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  if (!isSessionId(id)) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const session = loadSession(id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const resume = session.finalResume ?? session.resume;
  try {
    const pdf = await renderResumePdf(resume);
    const name = session.fileName.replace(/\.(pdf|docx)$/i, "") || "resume";
    return new NextResponse(pdf as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name}-tailored.pdf"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "PDF render failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
