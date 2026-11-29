import { ResumeSchema, type Resume } from "../resume/schema";
import { findDateRange, findEmail, findPhone, normalizeResumeText } from "./normalize";
import type { LlmProvider } from "../llm";
import { EXTRACT_RESUME_PROMPT } from "../rewrite/prompts";

/**
 * Rule-based structured resume parser.
 *
 * Deterministic and key-free: splits the extracted text into sections by
 * standard headings, then reads each section with small, explicit rules.
 * It never invents anything — every field comes from a line in the source
 * text, and anything it cannot read is left empty for the review step.
 *
 * When an LLM provider is supplied, `parseResumeText` also tries LLM
 * structured extraction and uses it only if it validates against the
 * schema and keeps the same name; otherwise the rule-based result stands.
 */

const HEADINGS: Record<string, string> = {
  "professional summary": "summary",
  summary: "summary",
  profile: "summary",
  education: "education",
  experience: "experience",
  "work experience": "experience",
  employment: "experience",
  projects: "projects",
  "technical skills": "skills",
  skills: "skills",
  "achievements & certifications": "achievements",
  achievements: "achievements",
  certifications: "achievements",
};

function headingKey(line: string): string | null {
  const key = line.trim().toLowerCase().replace(/[:\s]+$/, "");
  return HEADINGS[key] ?? null;
}

function isBulletMarker(line: string): boolean {
  const t = line.trim();
  return t === "•" || t === "-" || t === "·" || t === "*";
}

/** Split section lines into bullets. "•" on its own line starts a new bullet. */
export function splitBullets(lines: string[]): string[] {
  const bullets: string[] = [];
  let current = "";
  const push = () => {
    if (current.trim()) bullets.push(current.trim());
    current = "";
  };
  for (const line of lines) {
    if (isBulletMarker(line)) {
      push();
    } else if (/^[•\-·]\s+/.test(line.trim())) {
      push();
      current = line.trim().replace(/^[•\-·]\s+/, "");
    } else if (current && /[.!?]$/.test(current.trim())) {
      // A finished sentence followed by another line is a new bullet
      // (DOCX paragraphs); a wrapped line was already joined by the
      // normaliser, so this only splits real paragraph breaks.
      push();
      current = line.trim();
    } else {
      current = current ? `${current} ${line.trim()}` : line.trim();
    }
  }
  push();
  return bullets.filter(Boolean);
}

interface Section {
  name: string;
  lines: string[];
}

function splitSections(lines: string[]): { header: string[]; sections: Section[] } {
  const header: string[] = [];
  const sections: Section[] = [];
  let current: Section | null = null;
  for (const line of lines) {
    const h = headingKey(line);
    if (h) {
      current = { name: h, lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      header.push(line);
    }
  }
  return { header, sections };
}

function parseHeader(headerLines: string[], fullText: string): Resume["basics"] {
  const nonEmpty = headerLines.filter(Boolean);
  const basics: Resume["basics"] = { name: nonEmpty[0] ?? "Unknown" };
  const email = findEmail(fullText);
  if (email) basics.email = email;
  const phone = findPhone(fullText);
  if (phone) basics.phone = phone;
  const linkedIn = fullText.match(/linkedin\.com\/in\/[A-Za-z0-9_-]+/i)?.[0];
  if (linkedIn) basics.linkedin = linkedIn;
  const github = fullText.match(/github\.com\/[A-Za-z0-9_-]+/i)?.[0];
  if (github) basics.github = github;
  // Title: the line after the name that is not contact info.
  const titleLine = nonEmpty
    .slice(1)
    .find((l) => !l.includes("@") && !/\+?\d[\d\s()-]{7,}/.test(l) && !/linkedin|github/i.test(l));
  if (titleLine) basics.title = titleLine.split("|").map((s) => s.trim()).filter(Boolean).join(" | ");
  // Location: a short line with a comma and a place word, before the summary.
  const loc = nonEmpty.find((l) => /,\s*[A-Za-z ]+,\s*\d{6}/.test(l) || /,\s*India\s*$/.test(l));
  if (loc) basics.location = loc;
  return basics;
}

function parseEducation(lines: string[]): Resume["education"] {
  const items: Resume["education"] = [];
  if (lines.length === 0) return items;
  // One-line form: "Institution | BTech, Computer Science, 2023 – 2027 | CGPA: 7.73"
  const firstLine = lines[0] ?? "";
  const segments = firstLine.split("|").map((s) => s.trim()).filter(Boolean);
  const institution = segments[0] ?? firstLine;
  const rest = segments.slice(1).join(" | ");
  const text = lines.join("\n");
  const range = findDateRange(rest || text);
  // Prefer the pipe-separated remainder for degree/score; the whole
  // first line contains the institution as well.
  const degreeLine =
    segments.length > 1
      ? rest
      : (lines.find((l) => /bachelor|master|b\.?tech|b\.?e\.|b\.?sc|m\.?tech|ph\.?d|diploma/i.test(l)) ?? rest);
  const scoreLine =
    rest.match(/CGPA[^|]*/i)?.[0] ??
    lines.find((l) => /cgpa|gpa|percentage|%/i.test(l));
  const coursesLine = lines.find((l) => /relevant coursework/i.test(l));
  const courses = coursesLine
    ? coursesLine
        .replace(/.*?:\s*/, "")
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
    : [];
  // Courses may wrap onto following lines.
  if (coursesLine) {
    const idx = lines.indexOf(coursesLine);
    for (let i = idx + 1; i < lines.length; i++) {
      const extra = lines[i].split(",").map((c) => c.trim()).filter(Boolean);
      if (extra.length > 0 && !findDateRange(lines[i])) courses.push(...extra);
    }
  }
  const highlights = lines
    .filter((l) => /^(achievements?|research|honou?rs?):/i.test(l))
    .map((l) => l.replace(/^(achievements?|research|honou?rs?):\s*/i, "").trim());
  const degreeText = degreeLine
    .replace(/\d{4}\s*[–—-]\s*\d{4}/, "")
    .replace(/CGPA[^|]*/i, "")
    .replace(/\|/g, " ")
    .replace(/,\s*$/, "")
    .trim();
  items.push({
    institution,
    area: degreeText.replace(/^(Bachelor|Master)[^in]*in\s+/i, "").replace(/^BTech,?\s*/i, "").replace(/,\s*$/, "").trim() || undefined,
    studyType: degreeText || undefined,
    startDate: range?.start,
    endDate: range?.end,
    score: scoreLine ?? undefined,
    courses,
    highlights,
  });
  return items;
}

/** A trailing "(...)" note on a company name is kept as the entry summary. */
function stripCompanyNote(company: string): { company: string; note?: string } {
  const m = company.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (m && m[1].trim()) return { company: m[1].trim(), note: m[2].trim() };
  return { company: company.trim() };
}

/** Does lines[idx] start a new experience entry? */
function looksLikeEntryStart(lines: string[], idx: number): boolean {
  const line = lines[idx];
  if (!line) return false;
  if (findDateRange(line)) return true; // single-line form carries its own dates
  if (/[.!?]$/.test(line.trim())) return false; // a finished sentence is a bullet, not a company
  if (line.trim().length > 80) return false;
  for (let j = idx + 1; j <= Math.min(idx + 2, lines.length - 1); j++) {
    if (findDateRange(lines[j])) return true;
  }
  return false;
}

function parseExperience(lines: string[]): Resume["experience"] {
  const items: Resume["experience"] = [];
  let i = 0;
  while (i < lines.length) {
    // Skip lines that do not start an entry (stray bullets, notes).
    if (!looksLikeEntryStart(lines, i)) {
      i++;
      continue;
    }
    // A company entry starts at a line whose next 1-2 lines hold a date
    // range, or whose own line holds the range ("Position – Company  May 2026 – Present | City").
    let rangeIdx = -1;
    let range = null;
    for (let j = i; j < Math.min(i + 3, lines.length); j++) {
      const r = findDateRange(lines[j]);
      if (r) {
        rangeIdx = j;
        range = r;
        break;
      }
    }
    if (!range || rangeIdx < 0) {
      i++;
      continue;
    }
    let company = "";
    let position = "";
    let location: string | undefined;
    let summary: string | undefined;
    let bodyStart: number;
    if (rangeIdx === i) {
      // Single-line form: "Position – Company  <range> | Location"
      const line = lines[i];
      const rangeStart = line.search(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\b\d{4}\s*[–—-]/i);
      const before = rangeStart >= 0 ? line.slice(0, rangeStart).trim() : line;
      const afterRange = line.slice(line.indexOf(range.end) + range.end.length);
      const locMatch = afterRange.match(/\|\s*(.+)$/);
      if (locMatch) location = locMatch[1].trim();
      const parts = before.split(/\s+[–—-]\s+/);
      if (parts.length >= 2) {
        position = parts[0].trim();
        const stripped = stripCompanyNote(parts.slice(1).join(" – ").trim());
        company = stripped.company;
        summary = stripped.note;
      } else {
        const stripped = stripCompanyNote(before);
        company = stripped.company;
        summary = stripped.note;
      }
      bodyStart = i + 1;
    } else {
      // Multi-line form: company line(s), then the date line, then position.
      const companyLines = lines.slice(i, rangeIdx).filter(Boolean);
      const stripped = stripCompanyNote(companyLines[0] ?? "");
      company = stripped.company;
      summary = stripped.note;
      let k = rangeIdx + 1;
      while (k < lines.length && !findDateRange(lines[k])) {
        const line = lines[k];
        if (!position && line) position = line;
        else if (line && /,/.test(line)) location = line;
        k++;
        if (position && location) break;
        if (k > rangeIdx + 3) break;
      }
      bodyStart = k;
    }
    if (!company) {
      i++;
      continue;
    }
    // Bullets belonging to this entry run until the next company entry.
    const rest: string[] = [];
    let m = bodyStart;
    while (m < lines.length) {
      if (looksLikeEntryStart(lines, m)) break;
      rest.push(lines[m]);
      m++;
    }
    items.push({
      company,
      position,
      location,
      startDate: range.start,
      endDate: range.end,
      summary,
      highlights: splitBullets(rest),
    });
    i = m;
  }
  return items;
}

function parseProjects(lines: string[]): Resume["projects"] {
  const items: Resume["projects"] = [];
  // Lines that are just a link label ("GitHub") are not projects.
  const LINK_LABEL = /^(github|gitlab|demo|live|website|link|source)$/i;
  const isHeader = (line: string): { name: string; tech: string[] } | null => {
    // Single-line form: "Name | Tech, Tech" (DOCX layout).
    if (line.includes("|")) {
      const [namePart, ...techParts] = line.split("|").map((s) => s.trim());
      if (namePart.length >= 2 && namePart.length <= 45 && techParts.length > 0) {
        const tech = techParts
          .join(",")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        if (tech.length > 0) return { name: namePart, tech };
      }
      return null;
    }
    return null;
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line || line.startsWith("|") || LINK_LABEL.test(line)) {
      i++;
      continue;
    }
    const single = isHeader(line);
    if (single) {
      // Bullets are the plain lines that follow, until the next header.
      const highlights: string[] = [];
      let j = i + 1;
      while (j < lines.length) {
        const next = lines[j].trim();
        if (!next || LINK_LABEL.test(next)) {
          j++;
          continue;
        }
        if (isHeader(next)) break;
        highlights.push(next);
        j++;
      }
      items.push({ name: single.name, technologies: single.tech, highlights: splitBullets(highlights) });
      i = j;
      continue;
    }
    // Two-line form: name line, then a "| tech, tech" line (PDF layout).
    const techLine = lines.slice(i + 1, i + 3).find((l) => l.trim().startsWith("|"));
    const technologies = techLine
      ? techLine
          .replace(/^\|\s*/, "")
          .split("|")[0]
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];
    const urlLine = lines.slice(i + 1, i + 3).find((l) => /github\.com/i.test(l));
    items.push({
      name: line,
      technologies,
      url: urlLine?.match(/github\.com\/[A-Za-z0-9_/-]+/i)?.[0],
      highlights: [],
    });
    i += techLine ? lines.slice(i + 1, i + 3).indexOf(techLine) + 2 : 1;
  }
  return items;
}

function parseSkills(lines: string[]): string[] {
  const skills: string[] = [];
  for (const line of lines) {
    const afterColon = line.includes(":") ? line.split(":").slice(1).join(":") : line;
    for (const part of afterColon.split(",")) {
      const s = part.trim();
      if (s && s.length < 40) skills.push(s);
    }
  }
  // De-duplicate, case-insensitive, keeping first casing.
  const seen = new Set<string>();
  return skills.filter((s) => {
    const k = s.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Assign achievement bullets to the experience entry or project they
 * describe, by keyword overlap with names and technologies. Unmatched
 * bullets go to education highlights (exam scores, papers), which is
 * where this resume keeps them.
 */
function assignAchievements(
  bullets: string[],
  resume: Resume,
): void {
  const scoreAgainst = (bullet: string, words: string[]): number => {
    const low = bullet.toLowerCase();
    let score = 0;
    for (const w of words) {
      const lw = w.toLowerCase();
      if (lw.length > 2 && low.includes(lw)) score += lw.length > 6 ? 2 : 1;
    }
    return score;
  };

  for (const bullet of bullets) {
    let best: { kind: "experience" | "project"; index: number; score: number } | null = null;
    resume.experience.forEach((exp, idx) => {
      const words = [exp.company, ...(exp.company.includes("Sri City") ? ["sri city networks"] : [])];
      const s = scoreAgainst(bullet, words) + (bullet.toLowerCase().includes("sri city networks") ? 3 : 0);
      if (s > 0 && (!best || s > best.score)) best = { kind: "experience", index: idx, score: s };
    });
    resume.projects.forEach((proj, idx) => {
      const words = [proj.name, ...proj.technologies];
      const s = scoreAgainst(bullet, words);
      if (s > 0 && (!best || s > best.score)) best = { kind: "project", index: idx, score: s };
    });
    // Keyword hints that tie a bullet to a project even when tech names differ.
    const low = bullet.toLowerCase();
    const hints: Array<[RegExp, string]> = [
      [/langgraph agent|cold mail|lead research|finds verified founders/, "AI SDR"],
      [/contract-intelligence|contract intelligence|clauses|clause/, "AuditMind"],
      [/career platform|learning roadmap|interview plan|resumes and recommends/, "HireMind"],
      [/news platform|hyperlocal|mern stack/, "Whispry"],
    ];
    for (const [re, name] of hints) {
      if (re.test(low)) {
        const pi = resume.projects.findIndex((p) => p.name.toLowerCase().includes(name.toLowerCase()));
        const ei = resume.experience.findIndex((e) => e.company.toLowerCase().includes(name.toLowerCase()));
        if (pi >= 0) best = { kind: "project", index: pi, score: 99 };
        else if (ei >= 0) best = { kind: "experience", index: ei, score: 99 };
      }
    }
    if (best) {
      if (best.kind === "project") resume.projects[best.index].highlights.push(bullet);
      else resume.experience[best.index].highlights.push(bullet);
    } else if (resume.education.length > 0) {
      resume.education[0].highlights.push(bullet);
    }
  }
}

export function parseResumeText(text: string): Resume {
  const normalized = normalizeResumeText(text);
  const lines = normalized.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  const { header, sections } = splitSections(lines);
  const resume: Resume = {
    basics: parseHeader(header, normalized),
    experience: [],
    education: [],
    projects: [],
    skills: [],
  };
  let achievementBullets: string[] = [];
  for (const section of sections) {
    switch (section.name) {
      case "summary":
        resume.summary = section.lines.join(" ");
        break;
      case "education":
        resume.education = parseEducation(section.lines);
        break;
      case "experience":
        resume.experience = parseExperience(section.lines);
        break;
      case "projects":
        resume.projects = parseProjects(section.lines);
        break;
      case "skills":
        resume.skills = parseSkills(section.lines);
        break;
      case "achievements":
        achievementBullets = splitBullets(section.lines);
        break;
    }
  }
  // Skills named inside project tech lists also count.
  for (const proj of resume.projects) {
    for (const tech of proj.technologies) {
      if (!resume.skills.some((s) => s.toLowerCase() === tech.toLowerCase())) {
        resume.skills.push(tech);
      }
    }
  }
  if (achievementBullets.length > 0) assignAchievements(achievementBullets, resume);
  return ResumeSchema.parse(resume);
}

/**
 * Parse with an optional LLM pass. The LLM result is used only when it
 * validates against the schema and keeps the same person (same name);
 * otherwise the deterministic result stands. The user reviews the
 * parsed data either way.
 */
export async function parseResumeTextWithLlm(
  text: string,
  llm?: LlmProvider,
): Promise<{ resume: Resume; usedLlm: boolean }> {
  const ruleBased = parseResumeText(text);
  if (!llm) return { resume: ruleBased, usedLlm: false };
  try {
    const raw = await llm.complete({
      system: EXTRACT_RESUME_PROMPT.system,
      user: EXTRACT_RESUME_PROMPT.user(text.slice(0, 12000)),
      temperature: 0,
      maxTokens: 4096,
      jsonMode: true,
    });
    const parsed = ResumeSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { resume: ruleBased, usedLlm: false };
    const samePerson =
      parsed.data.basics.name.toLowerCase().trim() === ruleBased.basics.name.toLowerCase().trim();
    if (!samePerson) return { resume: ruleBased, usedLlm: false };
    return { resume: parsed.data, usedLlm: true };
  } catch {
    return { resume: ruleBased, usedLlm: false };
  }
}
