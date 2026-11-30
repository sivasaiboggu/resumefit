import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/session/[id] — the session, for polling after a queued job. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!isSessionId(id)) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  const session = loadSession(id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  if (session.rewriteError) return NextResponse.json({ error: session.rewriteError }, { status: 500 });
  delete session.rewriteJobId;
  return NextResponse.json(session);
}
