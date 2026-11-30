import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";
import { parseResumeText } from "../src/lib/parse/parseResume";
import { extractTextFromPdf } from "../src/lib/parse/extractText";
import { renderResumePdf } from "../src/lib/render/pdf";
import { renderResumeDocx } from "../src/lib/render/docx";
import { checkAts } from "../src/lib/render/ats";
import { analyzeJd } from "../src/lib/jd/analyze";

const RESUME_TEXT = fs.readFileSync(path.join(__dirname, "fixtures/sample-resume.txt"), "utf-8");
const JD = fs.readFileSync(path.join(__dirname, "fixtures/sample-jd.md"), "utf-8");

describe("rendering", () => {
  const resume = parseResumeText(RESUME_TEXT);
  const jd = analyzeJd(JD);

  it("renders a PDF with extractable text on 1-2 pages", async () => {
    const pdf = await renderResumePdf(resume);
    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    const { text, pages } = await extractTextFromPdf(pdf);
    expect(text).toMatch(/PRIYA NAIR/);
    expect(text).toMatch(/CampusBot/);
    expect(text).toMatch(/FinEdge/);
    expect(pages).toBeGreaterThanOrEqual(1);
    expect(pages).toBeLessThanOrEqual(2);
  }, 120_000);

  it("passes the ATS check on the generated PDF", async () => {
    const pdf = await renderResumePdf(resume);
    const report = await checkAts(pdf, jd);
    expect(report.pages).toBeGreaterThanOrEqual(1);
    expect(report.pages).toBeLessThanOrEqual(2);
    const byLabel = new Map(report.items.map((i) => [i.label, i]));
    expect(byLabel.get("Text is extractable (real text, not an image)")?.passed).toBe(true);
    expect(byLabel.get("No garbled characters")?.passed).toBe(true);
    expect(byLabel.get("Standard headings in order")?.passed).toBe(true);
  }, 120_000);

  it("renders a DOCX that opens (document.xml present and readable)", async () => {
    const docx = await renderResumeDocx(resume);
    expect(docx.subarray(0, 2).toString("hex")).toBe("504b"); // PK zip
    const zip = new AdmZip(docx);
    const entry = zip.getEntry("word/document.xml");
    expect(entry).toBeDefined();
    const xml = entry!.getData().toString("utf-8");
    expect(xml).toMatch(/PRIYA NAIR/);
    expect(xml).toMatch(/CampusBot/);
    expect(xml).toMatch(/FinEdge/);
    expect(xml).toMatch(/Python/);
  }, 60_000);
});

const atsResume = parseResumeText(RESUME_TEXT);

it("finds PDF headings on their own lines when the summary starts with Skills include", async () => {
  const pdf = await renderResumePdf({ ...atsResume, summary: "Skills include Python and FastAPI." });
  const report = await checkAts(pdf);
  expect(report.items.find((item) => item.label === "Standard headings in order")).toMatchObject({
    passed: true,
    detail: expect.stringContaining("Found 5 of 5"),
  });
});

it("does not count JavaScript or Google as PDF keyword matches for Java or Go", async () => {
  const pdf = await renderResumePdf({ ...atsResume, summary: "Built tools with JavaScript at Google." });
  const report = await checkAts(pdf, { ...analyzeJd(""), keywords: ["Java", "Go"] });
  expect(report.items.find((item) => item.label === "Job description keywords present")).toMatchObject({
    passed: false,
    detail: expect.stringContaining("0 of 2"),
  });
});

it("reports honest JD gaps without failing an ATS-safe PDF", async () => {
  const pdf = await renderResumePdf(atsResume);
  const report = await checkAts(pdf, analyzeJd("Requirements\n- Kubernetes"));
  expect(report.passed).toBe(true);
  expect(report.items.find((item) => item.label === "Required JD skills present")?.detail).toContain("Kubernetes");
});

it.each(["HTML", "DOCX"])("renders %s when optional arrays are missing", async (format) => {
  const legacy = {
    basics: atsResume.basics,
    experience: [{ company: "Acme", position: "Developer" }],
    projects: [{ name: "CampusBot" }],
    education: [{ institution: "Example College" }],
  } as typeof atsResume;
  if (format === "HTML") {
    const { resumeToHtml } = await import("../src/lib/render/html");
    expect(resumeToHtml(legacy)).toContain("Example College");
  } else {
    const zip = new AdmZip(await renderResumeDocx(legacy));
    expect(zip.readAsText("word/document.xml")).toContain("Example College");
  }
});
