import { DOMAIN_KEYWORDS, SENIORITY_BANDS, SENIORITY_KEYWORDS, skillSurfaceForms, type SeniorityBand } from "./skills";

/**
 * Job description analysis. Pure text matching against the skill
 * taxonomy, so results are reproducible: the same JD always yields
 * the same analysis.
 *
 * Required vs preferred is decided by which section of the JD the skill
 * appears in. Lines under a "Requirements" / "Must have" / "What you
 * need" heading count as required; lines under "Nice to have" /
 * "Preferred" / "Bonus" count as preferred. A skill found in neither
 * kind of section (e.g. in the role intro) counts as required when the
 * sentence around it says "required", "must", or "experience in/with",
 * and preferred otherwise.
 */

export interface JdAnalysis {
  requiredSkills: string[];
  preferredSkills: string[];
  seniority: SeniorityBand | null;
  domain: string | null;
  keywords: string[];
  /** JD sentences that state a hard requirement, kept for the report. */
  requirementLines: string[];
}

const REQUIRED_HEADING = /^(requirements?|must[- ]have|what you('ll)? (need|bring)|qualifications|you have|you will have|essential)/i;
const PREFERRED_HEADING = /^(nice to have|preferred|bonus|good to have|pluses|desirable|it('s| is) a plus)/i;
/**
 * A line is a section heading only when it ends with a colon or matches
 * a known JD section name. A bare content line such as "Experience
 * with React and TypeScript" must never be treated as a heading.
 */
const KNOWN_HEADING = /^(about( the)?( role| company| us)?|requirements?|must[- ]have|nice to have|preferred|bonus|good to have|desirable|qualifications|responsibilities|what we offer|benefits|perks|what you('ll)? (do|bring|need|get)|the role|our stack|tech stack|who you are|who we are|how to apply|experience|skills)$/i;

const STOPWORDS = new Set([
  "the", "and", "for", "with", "you", "will", "our", "are", "have", "has", "that", "this",
  "work", "team", "role", "job", "experience", "years", "year", "strong", "good", "great",
  "ability", "skills", "skill", "knowledge", "understanding", "familiarity", "etc", "including",
  "using", "build", "building", "develop", "development", "design", "working", "engineer",
  "software", "company", "product", "systems", "system", "data", "user", "users", "code",
]);

function splitSections(jd: string): Array<{ heading: string; lines: string[] }> {
  const sections: Array<{ heading: string; lines: string[] }> = [{ heading: "", lines: [] }];
  for (const rawLine of jd.split("\n")) {
    // Strip Markdown heading markers ("## Requirements" -> "Requirements").
    const line = rawLine.trim().replace(/^#{1,6}\s+/, "");
    if (!line) continue;
    if ((line.endsWith(":") || KNOWN_HEADING.test(line)) && line.length < 45) {
      sections.push({ heading: line.replace(/:$/, ""), lines: [] });
    } else {
      sections[sections.length - 1].lines.push(line);
    }
  }
  return sections;
}

/** Find taxonomy skills mentioned in a block of text. */
export function findSkillsInText(text: string): string[] {
  const low = ` ${text.toLowerCase()} `;
  const forms = skillSurfaceForms();
  const found = new Set<string>();
  // Longest surface forms first so "next.js" wins over "js"-style collisions.
  const entries = [...forms.entries()].sort((a, b) => b[0].length - a[0].length);
  for (const [form, canonical] of entries) {
    // Word-boundary aware match; allow plural "s" on single words.
    const escaped = form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?<![a-z0-9])${escaped}s?(?![a-z0-9])`, "i");
    if (re.test(low)) found.add(canonical);
  }
  return [...found];
}

function detectSeniority(jd: string, sections: Array<{ heading: string; lines: string[] }>): SeniorityBand | null {
  // Only the title, the intro, and the requirements carry seniority.
  // Benefits and "about us" sections mention senior people without
  // describing the role ("mentorship from senior engineers").
  const relevant = sections
    .filter((s) => !/offer|benefit|perk|about|why|compensation|salary/i.test(s.heading))
    .map((s) => `${s.heading}\n${s.lines.join("\n")}`)
    .join("\n");
  const low = relevant.toLowerCase();
  // The band whose keyword appears first in the text wins: a posting
  // that opens "entry level role for a final year student" is entry,
  // not intern, even though "student" appears later.
  let best: { band: SeniorityBand; pos: number } | null = null;
  for (const band of SENIORITY_BANDS) {
    for (const keyword of SENIORITY_KEYWORDS[band]) {
      const pos = low.indexOf(keyword);
      if (pos >= 0 && (!best || pos < best.pos)) best = { band, pos };
    }
  }
  return best?.band ?? null;
}

function detectDomain(jd: string): string | null {
  const low = jd.toLowerCase();
  let best: { domain: string; hits: number } | null = null;
  for (const [domain, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    const hits = keywords.filter((k) => low.includes(k)).length;
    if (hits > 0 && (!best || hits > best.hits)) best = { domain, hits };
  }
  return best?.domain ?? null;
}

/** Keyword terms from the JD: skill phrases plus frequent content words. */
function extractKeywords(jd: string, skills: string[]): string[] {
  const words = jd
    .toLowerCase()
    .replace(/[^a-z0-9+#./ -]/g, " ")
    .split(/[\s,;()]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  const frequent = [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([w]) => w);
  const out: string[] = [];
  for (const s of skills) if (!out.includes(s.toLowerCase())) out.push(s.toLowerCase());
  for (const w of frequent) if (!out.includes(w)) out.push(w);
  return out.slice(0, 30);
}

export function analyzeJd(jd: string): JdAnalysis {
  const sections = splitSections(jd);
  const required = new Set<string>();
  const preferred = new Set<string>();
  const requirementLines: string[] = [];

  for (const section of sections) {
    const text = section.lines.join("\n");
    const skills = findSkillsInText(text);
    if (PREFERRED_HEADING.test(section.heading)) {
      skills.forEach((s) => preferred.add(s));
    } else if (REQUIRED_HEADING.test(section.heading)) {
      skills.forEach((s) => required.add(s));
      requirementLines.push(...section.lines);
    } else {
      // No clear heading: sentence-level cues decide. The opening
      // section (role intro) only contributes a skill when the sentence
      // states a requirement; a bare mention ("we build AI agents")
      // is not a requirement.
      const isIntro = section.heading === "";
      for (const line of section.lines) {
        const lineSkills = findSkillsInText(line);
        const low = line.toLowerCase();
        if (/required|must have|must be|need(ed)?|essential|minimum/i.test(low)) {
          lineSkills.forEach((s) => required.add(s));
          requirementLines.push(line);
        } else if (/nice to have|preferred|bonus|plus|familiarity|exposure/i.test(low)) {
          lineSkills.forEach((s) => preferred.add(s));
        } else if (!isIntro) {
          lineSkills.forEach((s) => required.add(s));
        }
      }
    }
  }
  // A skill cannot be both; required wins.
  for (const s of required) preferred.delete(s);

  const allSkills = [...required, ...preferred];
  return {
    requiredSkills: [...required].sort(),
    preferredSkills: [...preferred].sort(),
    seniority: detectSeniority(jd, sections),
    domain: detectDomain(jd),
    keywords: extractKeywords(jd, allSkills),
    requirementLines: requirementLines.slice(0, 12),
  };
}
