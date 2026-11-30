import { NextResponse } from "next/server";
import { isSessionId } from "@/lib/sessionId";
import { loadSession, saveSession, applyDecisions } from "@/lib/store";
import { validateChanges } from "@/lib/validate/validator";
import { DecisionSchema } from "@/lib/resume/schema";
import { z } from "zod";
import { db, ensureDb } from "@/lib/db";
import { tailorJobs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const BodySchema = z.object({
  sessionId: z.string(),
  decisions: z.array(DecisionSchema),
  confirmedSkills: z.array(z.string()).optional(),
});

/**
 * POST /api/apply — apply the user's accept/reject/edit decisions and
 * build the final resume. Any edited text the user typed is validated
 * the same way as a rewrite: a user edit that adds a skill they have
 * not confirmed is reported back, not silently kept.
 */
export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid decisions payload." }, { status: 400 });
  }
  const { sessionId, decisions, confirmedSkills } = parsed.data;
  if (!isSessionId(sessionId)) return NextResponse.json({ error: "Nothing to apply yet. Rewrite first." }, { status: 400 });
  const session = loadSession(sessionId);
  if (!session || !session.rewrite) {
    return NextResponse.json({ error: "Nothing to apply yet. Rewrite first." }, { status: 400 });
  }
  const confirmed = confirmedSkills ?? session.confirmedSkills ?? [];
  const byId = new Map(decisions.map((decision) => [decision.changeId, decision]));
  const accepted = session.rewrite.changes.flatMap((change) => {
    const decision = byId.get(change.id);
    if (decision?.decision !== "accept") return [];
    return [{ ...change, revised: decision.editedText?.trim() || change.revised }];
  });
  const validation = validateChanges(accepted, session.resume, confirmed);
  if (validation.failed.length > 0) {
    return NextResponse.json(
      {
        error: "An accepted change did not pass validation.",
        violations: validation.failed.flatMap(({ change, violations }) =>
          violations.map((reason) => `Change ${change.id} ("${change.original}"): ${reason}`),
        ),
      },
      { status: 422 },
    );
  }
  const finalResume = applyDecisions(session.resume, session.rewrite.changes, decisions);
  // A skill the user explicitly confirmed is theirs to claim: add it to
  // the skills list. Nothing else is ever added to the resume.
  for (const skill of confirmed) {
    if (!finalResume.skills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
      finalResume.skills.push(skill);
    }
  }
  session.finalResume = finalResume;
  if (confirmedSkills) session.confirmedSkills = confirmedSkills;
  saveSession(session);
  try {
    await ensureDb();
    await db.update(tailorJobs).set({ status: "exported", updatedAt: new Date() }).where(eq(tailorJobs.id, session.id));
  } catch {
    // Non-fatal.
  }
  return NextResponse.json({ finalResume });
}
