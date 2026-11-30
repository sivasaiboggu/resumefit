import { hasKeyword } from "../textMatch";
import type { Resume } from "../resume/schema";
import type { JdAnalysis } from "../jd/analyze";
import { findSkillsInText } from "../jd/analyze";
import { SENIORITY_BANDS, type SeniorityBand } from "../jd/skills";

/**
 * Deterministic match score. The formula is fixed and stated here and
 * in the README; there is no model call and no hidden weighting.
 *
 *   score = 0.45 * requiredSkillCoverage
 *         + 0.25 * preferredSkillCoverage
 *         + 0.20 * keywordCoverage
 *         + 0.10 * seniorityMatch
 *
 * Each part is 0-100. The breakdown is returned with the total so the
 * user can see exactly what the number is made of.
 *
 * - requiredSkillCoverage: share of the JD's required skills present in
 *   the resume (skills list, project tech, experience text).
 * - preferredSkillCoverage: same for preferred skills. When the JD lists
 *   no preferred skills, this part is scored 100 (nothing to miss).
 * - keywordCoverage: share of JD keywords (skill phrases plus frequent
 *   content words) that appear anywhere in the resume text.
 * - seniorityMatch: 100 when the resume's experience band matches the
 *   JD's band, 60 when it is one band away, 30 otherwise. A resume with
 *   no dated experience is treated as "intern" band.
 */

export interface ScoreBreakdown {
  total: number;
  requiredSkillCoverage: number;
  preferredSkillCoverage: number;
  keywordCoverage: number;
  seniorityMatch: number;
  matchedRequired: string[];
  missingRequired: string[];
  matchedPreferred: string[];
  missingPreferred: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  resumeSeniority: SeniorityBand;
}

function resumeText(resume: Resume): string {
  const parts: string[] = [
    resume.summary ?? "",
    ...resume.skills,
    ...resume.experience.flatMap((e) => [e.company, e.position, e.summary ?? "", ...e.highlights]),
    ...resume.projects.flatMap((p) => [p.name, p.description ?? "", ...p.technologies, ...p.highlights]),
    ...resume.education.flatMap((e) => [e.institution, e.area ?? "", e.studyType ?? "", ...e.courses]),
  ];
  return parts.join(" ").toLowerCase();
}

/**
 * The skills the resume demonstrates, via the same taxonomy the JD
 * analysis uses. A resume that says "LLM prompting" demonstrates
 * Prompt Engineering, and one that says "LLM agents" demonstrates
 * LLMs; plain substring matching would miss both.
 */
function resumeSkills(resume: Resume): Set<string> {
  const skills = new Set(findSkillsInText(resumeText(resume)));
  for (const s of resume.skills) {
    for (const f of findSkillsInText(s)) skills.add(f);
  }
  // A named SQL database demonstrates SQL.
  if (skills.has("PostgreSQL") || skills.has("MongoDB")) skills.add("SQL");
  return skills;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function dateMonth(date: string | undefined, end: boolean, now: Date): number {
  if (end && date === "Present") return now.getFullYear() * 12 + now.getMonth() + 1;
  const iso = date?.match(/^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/);
  if (iso) return Number(iso[1]) * 12 + Number(iso[2]) - (end ? 0 : 1);
  const match = date?.trim().match(/^(?:([a-z]+)\s+)?(\d{4})$/i);
  if (!match) return NaN;
  const year = Number(match[2]);
  // Keep the half-year estimate when the end date specifies only a year.
  if (!match[1]) return year * 12 + (end ? 6 : 0);
  const month = MONTHS.indexOf(match[1].slice(0, 3).toLowerCase());
  return month < 0 ? NaN : year * 12 + month + (end ? 1 : 0);
}

/** Estimate the resume's seniority band from dated experience. */
export function resumeSeniority(resume: Resume): SeniorityBand {
  const now = new Date();
  const ranges = resume.experience.map((exp) => ({
    start: dateMonth(exp.startDate, false, now),
    end: dateMonth(exp.endDate, true, now),
  })).filter(({ start, end }) => end > start).sort((a, b) => a.start - b.start);

  let months = 0;
  let coveredUntil = 0;
  for (const { start, end } of ranges) {
    months += Math.max(0, end - Math.max(start, coveredUntil));
    coveredUntil = Math.max(coveredUntil, end);
  }
  const years = months / 12;
  if (years < 1) return "intern";
  if (years < 2) return "entry";
  if (years < 3) return "junior";
  if (years < 5) return "mid";
  if (years < 8) return "senior";
  return "lead";
}

function seniorityScore(resumeBand: SeniorityBand, jdBand: SeniorityBand | null): number {
  if (!jdBand) return 100; // JD states no seniority; nothing to mismatch.
  const diff = Math.abs(SENIORITY_BANDS.indexOf(resumeBand) - SENIORITY_BANDS.indexOf(jdBand));
  if (diff === 0) return 100;
  if (diff === 1) return 60;
  return 30;
}

export function scoreResume(resume: Resume, jd: JdAnalysis): ScoreBreakdown {
  const text = resumeText(resume);
  const skills = resumeSkills(resume);
  const matchedRequired = jd.requiredSkills.filter((s) => skills.has(s));
  const missingRequired = jd.requiredSkills.filter((s) => !skills.has(s));
  const matchedPreferred = jd.preferredSkills.filter((s) => skills.has(s));
  const missingPreferred = jd.preferredSkills.filter((s) => !skills.has(s));
  const matchedKeywords = jd.keywords.filter((k) => hasKeyword(text, k));
  const missingKeywords = jd.keywords.filter((k) => !hasKeyword(text, k));

  const requiredSkillCoverage =
    jd.requiredSkills.length === 0 ? 100 : (matchedRequired.length / jd.requiredSkills.length) * 100;
  const preferredSkillCoverage =
    jd.preferredSkills.length === 0 ? 100 : (matchedPreferred.length / jd.preferredSkills.length) * 100;
  const keywordCoverage =
    jd.keywords.length === 0 ? 100 : (matchedKeywords.length / jd.keywords.length) * 100;

  const band = resumeSeniority(resume);
  const seniorityMatch = seniorityScore(band, jd.seniority);

  const total = Math.round(
    0.45 * requiredSkillCoverage +
      0.25 * preferredSkillCoverage +
      0.2 * keywordCoverage +
      0.1 * seniorityMatch,
  );

  return {
    total: Math.max(0, Math.min(100, total)),
    requiredSkillCoverage: Math.round(requiredSkillCoverage),
    preferredSkillCoverage: Math.round(preferredSkillCoverage),
    keywordCoverage: Math.round(keywordCoverage),
    seniorityMatch: Math.round(seniorityMatch),
    matchedRequired,
    missingRequired,
    matchedPreferred,
    missingPreferred,
    matchedKeywords,
    missingKeywords,
    resumeSeniority: band,
  };
}
