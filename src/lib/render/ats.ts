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

  const foundHeadings = EXPECTED_HEADINGS.filter((h) =>
    text.toLowerCase().includes(h.toLowerCase()),
  );
  const inOrder =
    foundHeadings.length > 0 &&
    foundHeadings.every((h, i) => {
      if (i === 0) return true;
      return (
        text.toLowerCase().indexOf(h.toLowerCase()) >
        text.toLowerCase().indexOf(foundHeadings[i - 1].toLowerCase())
      );
    });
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

  if (jd) {
    const low = text.toLowerCase();
    const covered = jd.keywords.filter((k) => {
      if (low.includes(k.toLowerCase())) return true;
      return k.toLowerCase().endsWith("s") && low.includes(k.toLowerCase().slice(0, -1));
    });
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

  return { pages, items, passed: items.every((i) => i.passed) };
}
