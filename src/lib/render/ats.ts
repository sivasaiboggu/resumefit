import { hasKeyword } from "../textMatch";
import { extractTextFromPdf } from "../parse/extractText";
import { findSkillsInText } from "../jd/analyze";
import type { JdAnalysis } from "../jd/analyze";

/**
 * ATS check. Re-extracts the text from the generated PDF and verifies
 * what an applicant tracking system would actually see: headings in
 * the standard order, extractable text (no garbled characters), page
 * count, and JD keyword coverage. Results are a checklist, not a
 * single opaque verdict.
 */

export interface AtsCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface AtsReport {
  pages: number;
  items: AtsCheckItem[];
  passed: boolean;
}

const EXPECTED_HEADINGS = [
  "Professional Summary",
  "Experience",
  "Projects",
  "Education",
  "Skills",
];

export async function checkAts(pdf: Buffer, jd?: JdAnalysis): Promise<AtsReport> {
  const { text, pages } = await extractTextFromPdf(pdf);
  const items: AtsCheckItem[] = [];

  const hasText = text.trim().length > 200;
  items.push({
    label: "Text is extractable (real text, not an image)",
    passed: hasText,
    detail: hasText ? `${text.trim().length} characters extracted.` : "Almost no text could be extracted.",
  });

  const garbled = text.includes("�") || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text);
  items.push({
    label: "No garbled characters",
    passed: !garbled,
    detail: garbled ? "Replacement or control characters found in the extracted text." : "Clean text throughout.",
  });

  const lines = text.split("\n").map((line) => line.trim().toLowerCase());
  const headings = EXPECTED_HEADINGS.map((heading) => ({
    heading,
    line: lines.indexOf(heading.toLowerCase()),
  })).filter(({ line }) => line >= 0);
  const foundHeadings = headings.map(({ heading }) => heading);
  const inOrder = headings.every(({ line }, i) => i === 0 || line > headings[i - 1].line);
  items.push({
    label: "Standard headings in order",
    passed: foundHeadings.length >= 4 && inOrder,
    detail: `Found ${foundHeadings.length} of ${EXPECTED_HEADINGS.length}: ${foundHeadings.join(", ") || "none"}.`,
  });

  items.push({
    label: pages <= 2 ? "Page count within limit (1-2 pages)" : "Page count within limit (1-2 pages)",
    passed: pages >= 1 && pages <= 2,
    detail: `${pages} ${pages === 1 ? "page" : "pages"}. Resumes under 10 years of experience should fit on 1 page; 2 is the hard limit here.`,
  });

  const passed = items.every((item) => item.passed);
  if (jd) {
    const covered = jd.keywords.filter((keyword) => hasKeyword(text, keyword));
    const pct = jd.keywords.length === 0 ? 100 : Math.round((covered.length / jd.keywords.length) * 100);
    items.push({
      label: "Job description keywords present",
      passed: pct >= 50,
      detail: `${covered.length} of ${jd.keywords.length} JD keywords appear in the PDF (${pct}%).`,
    });
    const pdfSkills = new Set(findSkillsInText(text));
    if (pdfSkills.has("PostgreSQL") || pdfSkills.has("MongoDB")) pdfSkills.add("SQL");
    const missingSkills = jd.requiredSkills.filter((s) => !pdfSkills.has(s));
    items.push({
      label: "Required JD skills present",
      passed: missingSkills.length === 0,
      detail:
        missingSkills.length === 0
          ? "Every required skill from the JD appears in the PDF."
          : `Missing from the PDF: ${missingSkills.join(", ")}. These are gaps, not errors; add them only if you can honestly claim them.`,
    });
  }

  return { pages, items, passed };
}
