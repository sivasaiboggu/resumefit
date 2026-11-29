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
