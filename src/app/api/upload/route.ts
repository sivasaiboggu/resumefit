import { NextResponse } from "next/server";
import { extractResumeText, MAX_FILE_BYTES } from "@/lib/parse/extractText";
import { parseResumeTextWithLlm } from "@/lib/parse/parseResume";
import { providerFromEnv } from "@/lib/llm/groq";
import { newSessionId, saveSession, type Session } from "@/lib/store";
import { db, ensureDb } from "@/lib/db";
import { tailorJobs } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

/** POST /api/upload — multipart form with a `file` field (PDF or DOCX). */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Upload a PDF or DOCX as multipart form data." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded. Attach a PDF or DOCX resume." }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File is too large. Maximum size is 5 MB." }, { status: 413 });
  }
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const { text } = await extractResumeText(buf, file.type);
    if (text.trim().length < 100) {
      return NextResponse.json(
        { error: "Could not read any text from this file. It may be a scanned image; try a text-based PDF or DOCX." },
        { status: 422 },
      );
    }
    const { resume, usedLlm } = await parseResumeTextWithLlm(text, providerFromEnv() ?? undefined);
    const session: Session = {
      id: newSessionId(),
      createdAt: new Date().toISOString(),
      fileName: file.name,
      resume,
    };
    saveSession(session);
    try {
      await ensureDb();
      await db.insert(tailorJobs).values({
        id: session.id,
        createdAt: new Date(),
        updatedAt: new Date(),
        status: "parsed",
        fileName: file.name,
      });
    } catch {
      // The session file is the source of truth; a DB failure must not
      // block the upload.
    }
    return NextResponse.json({ sessionId: session.id, resume, usedLlm });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
