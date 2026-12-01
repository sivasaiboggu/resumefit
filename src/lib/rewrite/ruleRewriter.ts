import type { Change, Resume } from "../resume/schema";
import { findSkillsInText } from "../jd/analyze";
import type { JdAnalysis } from "../jd/analyze";

/**
 * Deterministic rule-based rewriter. Runs when no LLM key is set, and
 * is the fallback when the LLM path fails. It does real tailoring
 * without inventing anything, because every edit is a transformation
 * of words already in the source bullet:
 *
 * 1. Verb strengthening: a fixed, meaning-preserving map replaces weak
 *    leading verbs with verbs that say the same thing. A verb that does
 *    not claim authorship or completion is never upgraded to one that
 *    does, so "worked on" stays "worked on".
 * 2. Term canonicalisation: when the bullet names a skill by a synonym
 *    ("Google Gemini") and the JD uses the canonical form ("Gemini"),
 *    the bullet uses the JD's term. The synonym map is the authority.
 * 3. Reordering: bullets and skills that demonstrate the JD's required
 *    skills move first within their section. No text changes, just order.
 *
 * It never adds a skill, number, date, employer, or metric.
 */

const VERB_MAP: Array<[RegExp, string]> = [
  [/^helped (with|build|develop)\b/i, "Contributed to"],
  [/^made\b/i, "Built"],
  [/^created\b/i, "Built"],
  [/^involved in\b/i, "Contributed to"],
];

/** Swap a synonym surface form for the JD's canonical skill name. */
function canonicaliseTerms(text: string, jdSkills: string[]): string {
  let out = text;
  // "Google Gemini" -> "Gemini" when the JD says Gemini.
  if (jdSkills.includes("Gemini") && /google gemini/i.test(out)) {
    out = out.replace(/Google Gemini/gi, "Gemini");
  }
  if (jdSkills.includes("LLMs")) {
    out = out.replace(/\bGPT\b(?![- ]?\d)/g, "LLM");
  }
  return out;
}

function strengthenVerbs(text: string): string {
  let out = text;
  for (const [re, replacement] of VERB_MAP) {
    if (re.test(out)) {
      out = out.replace(re, replacement);
      break;
    }
  }
  return out;
}

export interface RewriteResult {
  changes: Change[];
  /** How many bullets were moved up by reordering, per section. */
  reorderNotes: string[];
}

/** All bullets in the resume, with stable keys. */
export function listBullets(resume: Resume): Array<{ key: string; section: Change["section"]; text: string }> {
  const out: Array<{ key: string; section: Change["section"]; text: string }> = [];
  resume.experience.forEach((exp, ei) => {
    exp.highlights.forEach((h, hi) =>
      out.push({ key: `experience:${ei}:highlight:${hi}`, section: "experience", text: h }),
    );
  });
  resume.projects.forEach((proj, pi) => {
    proj.highlights.forEach((h, hi) =>
      out.push({ key: `projects:${pi}:highlight:${hi}`, section: "projects", text: h }),
    );
  });
  return out;
}

function rewriteBullet(text: string, jdSkills: string[]): { revised: string; reasons: string[] } {
  const reasons: string[] = [];
  let revised = text;
  const afterVerbs = strengthenVerbs(revised);
  if (afterVerbs !== revised) {
    reasons.push("Stronger opening verb, same meaning.");
    revised = afterVerbs;
  }
  const afterTerms = canonicaliseTerms(revised, jdSkills);
  if (afterTerms !== revised) {
    reasons.push("Uses the job description's term for a skill already in the bullet.");
    revised = afterTerms;
  }
  return { revised, reasons };
}

export function ruleRewrite(resume: Resume, jd: JdAnalysis): RewriteResult {
  const jdSkills = [...jd.requiredSkills, ...jd.preferredSkills];
  const changes: Change[] = [];
  const reorderNotes: string[] = [];
  let n = 0;

  for (const bullet of listBullets(resume)) {
    const { revised, reasons } = rewriteBullet(bullet.text, jdSkills);
    if (revised !== bullet.text) {
      changes.push({
        id: `change-${n++}`,
        section: bullet.section,
        sourceKey: bullet.key,
        original: bullet.text,
        revised,
        reason: reasons.join(" "),
      });
    }
  }

  return { changes, reorderNotes };
}

/**
 * Reorder a resume copy: skills and bullets that demonstrate the JD's
 * required skills move first within their own section. Pure reorder,
 * no text changes.
 */
export function reorderResumeForJd(resume: Resume, jd: JdAnalysis): { resume: Resume; notes: string[] } {
  const copy: Resume = JSON.parse(JSON.stringify(resume));
  const notes: string[] = [];
  const bulletScore = (h: string) =>
    findSkillsInText(h).filter((s) => jd.requiredSkills.includes(s)).length;

  const reorderHighlights = (highlights: string[]): { list: string[]; moved: boolean } => {
    const scored = highlights.map((h, i) => ({ h, i, score: bulletScore(h) }));
    const sorted = [...scored].sort((a, b) => b.score - a.score || a.i - b.i);
    return { list: sorted.map((s) => s.h), moved: sorted.some((s, i) => s.i !== i) };
  };

  let expMoved = 0;
  copy.experience.forEach((exp) => {
    const r = reorderHighlights(exp.highlights);
    exp.highlights = r.list;
    if (r.moved) expMoved++;
  });
  let projMoved = 0;
  copy.projects.forEach((proj) => {
    const r = reorderHighlights(proj.highlights);
    proj.highlights = r.list;
    if (r.moved) projMoved++;
  });
  if (expMoved > 0) notes.push(`${expMoved} experience ${expMoved === 1 ? "entry" : "entries"} reordered to lead with job-matched work.`);
  if (projMoved > 0) notes.push(`${projMoved} project ${projMoved === 1 ? "entry" : "entries"} reordered to lead with job-matched work.`);

  // Skills: JD-matched skills first, original relative order kept.
  const matched = copy.skills.filter((s) => findSkillsInText(s).some((f) => jd.requiredSkills.includes(f) || jd.preferredSkills.includes(f)));
  const rest = copy.skills.filter((s) => !matched.includes(s));
  if (matched.length > 0 && matched.length < copy.skills.length) {
    copy.skills = [...matched, ...rest];
    notes.push("Skills reordered so the job's skills come first.");
  }
  return { resume: copy, notes };
}
