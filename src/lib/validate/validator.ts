import type { Change, Resume } from "../resume/schema";
import { findSkillsInText } from "../jd/analyze";
import { ALL_SKILL_NAMES } from "../jd/skills";

/**
 * Validator: the hard gate between any rewrite and the output.
 *
 * A revised bullet is checked against the source resume. It fails when
 * it contains:
 * - a number (including percentages and counts) not present in the
 *   source resume,
 * - a date (month-year or bare year) not present in the source resume,
 * - a known skill (from the taxonomy) not present in the source resume
 *   and not explicitly confirmed by the user,
 * - a degree word (Bachelor, Master, PhD, BTech, and so on) not present
 *   in the source resume,
 * - so little word overlap with the original bullet that it is a
 *   rewrite rather than a rewording.
 *
 * The check is deterministic and runs on both the rule-based and the
 * LLM rewrite paths. A failed change is dropped and, on the LLM path,
 * the model is retried once with the failures listed as feedback.
 */

export interface Violation {
  changeId: string;
  reason: string;
}

export interface ValidationResult {
  passed: Change[];
  failed: Array<{ change: Change; violations: string[] }>;
}

const DEGREE_WORDS = ["bachelor", "master", "phd", "btech", "b.tech", "b.e.", "mtech", "m.tech", "mba", "doctorate"];

function numbersIn(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/\d[\d,]*\.?\d*\s?%?/g)) {
    out.add(m[0].replace(/,/g, "").replace(/\s/g, "").toLowerCase());
  }
  return out;
}

function datesIn(text: string): Set<string> {
  const out = new Set<string>();
  const months = "(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*";
  for (const m of text.toLowerCase().matchAll(new RegExp(`${months}\\s+\\d{4}`, "g"))) {
    out.add(m[0].replace(/\s+/g, " "));
  }
  for (const m of text.matchAll(/\b(19|20)\d{2}\b/g)) out.add(m[0]);
  return out;
}

function skillsIn(text: string): Set<string> {
  const found = findSkillsInText(text);
  const low = text.toLowerCase();
  const extra = new Set<string>();
  for (const name of ALL_SKILL_NAMES) {
    // Word-boundary match: "JavaScript" must not count as "Java",
    // and "Google" must not count as "Go".
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?<![a-z0-9])${escaped}s?(?![a-z0-9])`, "i").test(low)) extra.add(name);
  }
  return new Set([...found.map((f) => f.toLowerCase()), ...extra]);
}

function sourceFacts(resume: Resume): {
  numbers: Set<string>;
  dates: Set<string>;
  skills: Set<string>;
  degrees: Set<string>;
  text: string;
} {
  const parts: string[] = [
    resume.summary ?? "",
    ...resume.skills,
    ...resume.experience.flatMap((e) => [
      e.company, e.position, e.location ?? "", e.startDate ?? "", e.endDate ?? "", e.summary ?? "", ...e.highlights,
    ]),
    ...resume.projects.flatMap((p) => [p.name, p.description ?? "", ...p.technologies, ...p.highlights]),
    ...resume.education.flatMap((e) => [
      e.institution, e.area ?? "", e.studyType ?? "", e.startDate ?? "", e.endDate ?? "", e.score ?? "", ...e.courses, ...e.highlights,
    ]),
  ];
  const text = parts.join(" ");
  const low = text.toLowerCase();
  return {
    numbers: numbersIn(text),
    dates: datesIn(text),
    skills: skillsIn(text),
    degrees: new Set(DEGREE_WORDS.filter((d) => low.includes(d))),
    text,
  };
}

function wordOverlap(a: string, b: string): number {
  const words = (s: string) =>
    new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2));
  const wa = words(a);
  const wb = words(b);
  if (wa.size === 0) return 0;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared++;
  return shared / wa.size;
}

/** Validate one revised bullet against the source resume. */
export function validateChange(
  change: Change,
  resume: Resume,
  confirmedSkills: string[] = [],
): string[] {
  const facts = sourceFacts(resume);
  const violations: string[] = [];
  const revised = change.revised;

  for (const n of numbersIn(revised)) {
    if (!facts.numbers.has(n)) {
      violations.push(`Adds a number not in the source resume: "${n}".`);
    }
  }
  for (const d of datesIn(revised)) {
    if (!facts.dates.has(d)) {
      violations.push(`Adds a date not in the source resume: "${d}".`);
    }
  }
  const confirmed = new Set(confirmedSkills.map((s) => s.toLowerCase()));
  for (const s of skillsIn(revised)) {
    if (!facts.skills.has(s) && !confirmed.has(s)) {
      violations.push(`Adds a skill not in the source resume: "${s}". Only the user can confirm a new skill.`);
    }
  }
  const low = revised.toLowerCase();
  for (const d of DEGREE_WORDS) {
    if (low.includes(d) && !facts.degrees.has(d)) {
      violations.push(`Adds a degree not in the source resume: "${d}".`);
    }
  }
  const overlap = wordOverlap(change.original, revised);
  if (overlap < 0.4) {
    violations.push(
      `Rewrites the bullet instead of rewording it (only ${Math.round(overlap * 100)}% of the original words remain).`,
    );
  }
  return violations;
}

export function validateChanges(
  changes: Change[],
  resume: Resume,
  confirmedSkills: string[] = [],
): ValidationResult {
  const passed: Change[] = [];
  const failed: Array<{ change: Change; violations: string[] }> = [];
  for (const change of changes) {
    const violations = validateChange(change, resume, confirmedSkills);
    if (violations.length === 0) passed.push(change);
    else failed.push({ change, violations });
  }
  return { passed, failed };
}
