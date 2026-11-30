import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { isSessionId } from "./sessionId";
import type { Change, Decision, Resume } from "./resume/schema";
import type { JdAnalysis } from "./jd/analyze";
import type { ScoreBreakdown } from "./score/score";
import type { RewriteOutcome } from "./rewrite/llmRewriter";

/**
 * Session store. v1 keeps each session as one JSON file under
 * data/sessions/ (local storage; S3/R2 is a v2 item). The file holds
 * the parsed resume, the JD, the analysis, the proposed changes, and
 * the final resume after the user accepts or rejects each change.
 * Nothing here is ever logged.
 */

export interface Session {
  id: string;
  createdAt: string;
  fileName: string;
  resume: Resume;
  jdText?: string;
  jd?: JdAnalysis;
  score?: ScoreBreakdown;
  rewrite?: RewriteOutcome;
  rewriteJobId?: string;
  rewriteError?: string;
  finalResume?: Resume;
  confirmedSkills?: string[];
}

const sessionsDir = path.join(process.cwd(), "data", "sessions");

export function newSessionId(): string {
  return randomUUID();
}

function sessionPath(id: string): string {
  if (!isSessionId(id)) throw new Error("Invalid session ID.");
  return path.join(sessionsDir, `${id}.json`);
}

export function saveSession(session: Session): void {
  const file = sessionPath(session.id);
  fs.mkdirSync(sessionsDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(session, null, 2), "utf-8");
}

export function loadSession(id: string): Session | null {
  if (!isSessionId(id)) return null;
  const p = sessionPath(id);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf-8")) as Session;
  } catch {
    return null;
  }
}

/**
 * Apply the user's decisions to the resume. Accepted changes replace
 * the original bullet; an edit replaces it with the user's own text
 * (the user's own words are theirs, not invented by the app, but they
 * still pass through the validator when they arrive); rejected
 * changes leave the original in place.
 */
export function applyDecisions(
  resume: Resume,
  changes: Change[],
  decisions: Decision[],
): Resume {
  const copy: Resume = JSON.parse(JSON.stringify(resume));
  const byId = new Map(decisions.map((d) => [d.changeId, d]));
  for (const change of changes) {
    const decision = byId.get(change.id);
    if (!decision || decision.decision !== "accept") continue;
    const replacement = decision.editedText?.trim() || change.revised;
    setBullet(copy, change.sourceKey, replacement);
  }
  return copy;
}

function setBullet(resume: Resume, key: string, text: string): void {
  const [section, index, kind, hi] = key.split(":");
  if (kind !== "highlight") return;
  const i = parseInt(index, 10);
  const h = parseInt(hi, 10);
  if (section === "experience" && resume.experience[i]) {
    resume.experience[i].highlights[h] = text;
  } else if (section === "projects" && resume.projects[i]) {
    resume.projects[i].highlights[h] = text;
  }
}
