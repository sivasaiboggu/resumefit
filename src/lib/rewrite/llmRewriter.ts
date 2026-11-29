import { z } from "zod";
import type { Change, Resume } from "../resume/schema";
import type { JdAnalysis } from "../jd/analyze";
import type { LlmProvider } from "../llm";
import { REWRITE_PROMPT, REWRITE_RETRY_PROMPT } from "./prompts";
import { validateChanges } from "../validate/validator";
import { ruleRewrite, reorderResumeForJd, listBullets } from "./ruleRewriter";

/**
 * LLM rewrite path. The model proposes one revised bullet at a time;
 * every proposal passes through the validator (hard gate). Rejected
 * proposals are fed back to the model once, with the exact violations
 * listed; after that, rejected changes are dropped, never forced in.
 * When no provider is configured, or the LLM path fails outright, the
 * deterministic rule-based rewriter runs instead.
 */

const LlmChangesSchema = z.object({
  changes: z.array(
    z.object({
      sourceKey: z.string(),
      revised: z.string().min(1),
      reason: z.string().optional(),
    }),
  ),
});

export interface RewriteOutcome {
  changes: Change[];
  rejected: Array<{ change: Change; violations: string[] }>;
  reorderNotes: string[];
  engine: "llm" | "rule-based";
  llmAttempts: number;
  /** The resume with JD-matched bullets and skills reordered first. */
  resume: Resume;
}

function toChanges(
  proposals: Array<{ sourceKey: string; revised: string; reason?: string }>,
  resume: Resume,
): Change[] {
  const byKey = new Map(listBullets(resume).map((b) => [b.key, b]));
  const out: Change[] = [];
  const seen = new Set<string>();
  for (const p of proposals) {
    const original = byKey.get(p.sourceKey);
    if (!original) continue; // Unknown source key: ignore, never invent.
    const revised = p.revised.trim();
    if (!revised || revised === original.text.trim() || seen.has(p.sourceKey)) continue;
    seen.add(p.sourceKey);
    out.push({
      id: `change-${out.length}`,
      section: original.section,
      sourceKey: p.sourceKey,
      original: original.text,
      revised,
      reason: p.reason ?? "Reworded for this job description.",
    });
  }
  return out;
}

function parseProposals(raw: string): Array<{ sourceKey: string; revised: string; reason?: string }> {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const parsed = LlmChangesSchema.safeParse(JSON.parse(cleaned));
  if (!parsed.success) throw new Error("LLM reply was not valid change JSON.");
  return parsed.data.changes;
}

export async function rewriteResume(
  resume: Resume,
  jd: JdAnalysis,
  jdText: string,
  llm: LlmProvider | null,
  confirmedSkills: string[] = [],
): Promise<RewriteOutcome> {
  const { resume: reordered, notes } = reorderResumeForJd(resume, jd);
  if (!llm) {
    const rule = ruleRewrite(reordered, jd);
    const validated = validateChanges(rule.changes, reordered, confirmedSkills);
    return {
      changes: validated.passed,
      rejected: validated.failed,
      reorderNotes: notes,
      engine: "rule-based",
      llmAttempts: 0,
      resume: reordered,
    };
  }

  const resumeJson = JSON.stringify(reordered);
  const bulletsJson = JSON.stringify(listBullets(reordered));
  let attempts = 0;
  let feedback = "";
  let lastFailed: Array<{ change: Change; violations: string[] }> = [];

  while (attempts < 2) {
    attempts++;
    try {
      const prompt =
        attempts === 1
          ? { system: REWRITE_PROMPT.system, user: REWRITE_PROMPT.user(resumeJson, bulletsJson, jdText) }
          : { system: REWRITE_RETRY_PROMPT.system, user: REWRITE_RETRY_PROMPT.user(resumeJson, bulletsJson, jdText, feedback) };
      const raw = await llm.complete({
        ...prompt,
        temperature: 0.1,
        maxTokens: 4096,
        jsonMode: true,
      });
      const changes = toChanges(parseProposals(raw), reordered);
      const validated = validateChanges(changes, reordered, confirmedSkills);
      lastFailed = validated.failed;
      if (validated.failed.length === 0) {
        return { changes: validated.passed, rejected: [], reorderNotes: notes, engine: "llm", llmAttempts: attempts, resume: reordered };
      }
      feedback = validated.failed
        .map((f) => `- "${f.change.revised}": ${f.violations.join(" ")}`)
        .join("\n");
      if (attempts === 2) {
        return {
          changes: validated.passed,
          rejected: validated.failed,
          reorderNotes: notes,
          engine: "llm",
          llmAttempts: attempts,
          resume: reordered,
        };
      }
    } catch {
      break; // LLM error: fall through to the rule-based rewriter.
    }
  }

  const rule = ruleRewrite(reordered, jd);
  const validated = validateChanges(rule.changes, reordered, confirmedSkills);
  return {
    changes: validated.passed,
    rejected: [...lastFailed, ...validated.failed],
    reorderNotes: notes,
    engine: "rule-based",
    llmAttempts: attempts,
    resume: reordered,
  };
}
