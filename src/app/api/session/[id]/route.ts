import { NextResponse } from "next/server";
import { loadSession } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /api/session/[id] — the session, for polling after a queued job. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = loadSession(id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  return NextResponse.json(session);
}
