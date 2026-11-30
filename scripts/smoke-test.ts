/** Exercise the pipeline with a synthetic source PDF and in-memory exports. */
import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";
import { chromium } from "playwright";
import { extractTextFromPdf } from "../src/lib/parse/extractText";
import { parseResumeText } from "../src/lib/parse/parseResume";
import { analyzeJd } from "../src/lib/jd/analyze";
import { scoreResume } from "../src/lib/score/score";
import { rewriteResume } from "../src/lib/rewrite/llmRewriter";
import { validateChanges } from "../src/lib/validate/validator";
import { applyDecisions } from "../src/lib/store";
import { renderResumePdf } from "../src/lib/render/pdf";
import { renderResumeDocx } from "../src/lib/render/docx";
import { checkAts } from "../src/lib/render/ats";

function assert(cond: boolean, message: string): void {
  if (!cond) {
    console.error(`SMOKE FAIL: ${message}`);
    process.exit(1);
  }
  console.log(`  ok: ${message}`);
}

async function sourcePdf(text: string): Promise<Buffer> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent("<pre style='white-space: pre-wrap; font: 12px Arial, sans-serif'></pre>");
    await page.locator("pre").evaluate((element, content) => { element.textContent = content; }, text);
    return await page.pdf();
  } finally {
    await browser.close();
  }
}

async function main(): Promise<void> {
  const fixtureDir = path.join(process.cwd(), "tests", "fixtures");
  const source = fs.readFileSync(path.join(fixtureDir, "sample-resume.txt"), "utf-8");
  const jdText = fs.readFileSync(path.join(fixtureDir, "sample-jd.md"), "utf-8");

  console.log("1. Parse the sample resume PDF");
  const { text, pages } = await extractTextFromPdf(await sourcePdf(source));
  assert(pages === 1, `source PDF is 1 page (got ${pages})`);
  const resume = parseResumeText(text);
  assert(resume.basics.name === "PRIYA NAIR", "the source name is extracted");
  assert(resume.projects.map((project) => project.name).join("|") === "CampusBot|Portfolio Site", "both projects are extracted");
  const role = resume.experience.find((entry) => entry.company === "FinEdge");
  assert(role?.startDate === "Jun 2026" && role.endDate === "Present", "the role and date range are extracted");

  console.log("2. Analyse JD and score");
  const jd = analyzeJd(jdText);
  assert(jd.requiredSkills.includes("Python"), "JD required skills include Python");
  assert(jd.requiredSkills.includes("FastAPI"), "JD required skills include FastAPI");
  assert(jd.requiredSkills.includes("LangGraph"), "JD required skills include LangGraph");
  const score = scoreResume(resume, jd);
  console.log(`  score: ${score.total}/100 (required ${score.requiredSkillCoverage}%, preferred ${score.preferredSkillCoverage}%, keywords ${score.keywordCoverage}%, seniority ${score.seniorityMatch}%)`);
  assert(score.total >= 0 && score.total <= 100, "score in range 0-100");
  assert(score.missingRequired.includes("LangGraph"), `gaps reported: ${score.missingRequired.join(", ") || "none"}`);

  console.log("3. Rewrite (rule-based, no key) and validate");
  const outcome = await rewriteResume(resume, jd, jdText, null);
  assert(outcome.engine === "rule-based", `engine is rule-based (got ${outcome.engine})`);
  console.log(`  proposed ${outcome.changes.length} changes, rejected ${outcome.rejected.length}`);
  for (const note of outcome.reorderNotes) console.log(`  reorder: ${note}`);
  const validation = validateChanges(outcome.changes, resume);
  assert(validation.failed.length === 0, `all proposed changes pass validation (${validation.failed.length} failed)`);
  // No rewritten bullet may mention a skill the JD asks for that the
  // resume does not have. Those are gaps, not material for the rewrite.
  const missing = [...score.missingRequired, ...score.missingPreferred];
  for (const c of outcome.changes) {
    for (const skill of missing) {
      const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      assert(
        !new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i").test(c.revised),
        `no invented skill "${skill}" in: "${c.revised.slice(0, 80)}"`,
      );
    }
  }

  console.log("4. Apply all accepted changes");
  const decisions = outcome.changes.map((c) => ({ changeId: c.id, decision: "accept" as const }));
  const finalResume = applyDecisions(outcome.resume, outcome.changes, decisions);
  assert(finalResume.basics.name === "PRIYA NAIR", "final resume keeps the name");

  console.log("5. Render PDF and DOCX");
  const pdf = await renderResumePdf(finalResume);
  const extracted = await extractTextFromPdf(pdf);
  assert(extracted.pages >= 1 && extracted.pages <= 2, `tailored PDF is 1-2 pages (got ${extracted.pages})`);
  assert(extracted.text.includes("PRIYA NAIR"), "tailored PDF text contains the name");
  assert(extracted.text.includes("FinEdge"), "tailored PDF text contains FinEdge");
  assert(extracted.text.includes("Jun 2026"), "tailored PDF text contains Jun 2026");
  console.log(`  PDF: ${extracted.pages} page(s), ${extracted.text.trim().length} chars of extractable text`);

  const docx = await renderResumeDocx(finalResume);
  const zip = new AdmZip(docx);
  const xml = zip.getEntry("word/document.xml")?.getData().toString("utf-8") ?? "";
  assert(xml.includes("PRIYA NAIR"), "DOCX document.xml contains the name");
  assert(xml.includes("FinEdge"), "DOCX document.xml contains FinEdge");
  console.log("  DOCX: document.xml verified");

  console.log("6. ATS check on the generated PDF");
  const ats = await checkAts(pdf, jd);
  for (const item of ats.items) {
    const status = item.label.includes("JD skills") || item.label.includes("keywords")
      ? "INFO" : item.passed ? "PASS" : "FAIL";
    console.log(`  ${status}: ${item.label} | ${item.detail}`);
  }
  const extractable = ats.items.find((i) => i.label.startsWith("Text is extractable"))?.passed;
  const headings = ats.items.find((i) => i.label.startsWith("Standard headings"))?.passed;
  const noGarbled = ats.items.find((i) => i.label.startsWith("No garbled"))?.passed;
  const pageCount = ats.items.find((i) => i.label.startsWith("Page count"))?.passed;
  assert(extractable === true, "ATS: text extractable");
  assert(headings === true, "ATS: headings in order");
  assert(noGarbled === true, "ATS: no garbled characters");
  assert(pageCount === true, "ATS: page count within limit");
  assert(ats.passed, "the exported PDF passes the overall ATS check");

  console.log("\nSMOKE PASSED");
  console.log(`  score ${score.total}/100, ${outcome.changes.length} changes proposed, ${decisions.length} accepted, 0 rejected`);
  console.log(`  PDF ${extracted.pages} page(s), DOCX verified`);
}

main().catch((err) => {
  console.error("SMOKE ERROR:", err);
  process.exit(1);
});
