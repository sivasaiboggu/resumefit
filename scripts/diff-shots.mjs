// Wave 8 rework: diff screen with real changes. A scratch variant of the
// fixture resume whose bullets trigger the rule-based rewriter ("Made",
// "Created"), so the diff list, decision trio and stitch column can be
// seen. Nothing here is committed; the PDF lives in .scratch.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const OUT = "docs/redesign/wave8/screenshots";
const BASE = "http://localhost:3101/";

const browser = await chromium.launch();
try {
  const fixtureDir = path.join(process.cwd(), "tests", "fixtures");
  const resumeText = fs
    .readFileSync(path.join(fixtureDir, "sample-resume.txt"), "utf-8")
    .replace("Built a RAG chatbot", "Made a RAG chatbot")
    .replace("Worked on the payments API", "Created refund endpoints for the payments API");
  const jdText = fs.readFileSync(path.join(fixtureDir, "sample-jd.md"), "utf-8");
  const maker = await browser.newPage();
  await maker.setContent("<pre style='white-space: pre-wrap; font: 12px Arial, sans-serif'></pre>");
  await maker.locator("pre").evaluate((el, content) => { el.textContent = content; }, resumeText);
  const pdfPath = ".scratch/flow-resume-variant.pdf";
  await maker.pdf({ path: pdfPath });
  await maker.close();

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await page.setInputFiles("input[type=file]", pdfPath);
  await page.waitForSelector("text=Review your resume", { timeout: 30000 });
  await page.getByRole("button", { name: "Paste job description" }).click();
  await page.waitForTimeout(800);
  await page.locator("#job-description").fill(jdText);
  await page.getByRole("button", { name: "See how it fits" }).click();
  await page.waitForSelector("text=Compare your resume with the job", { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "See suggested wording" }).click();
  await page.waitForSelector("text=Suggested wording", { timeout: 90000 });
  await page.waitForTimeout(1500);
  const count = await page.getByRole("button", { name: "Accept", exact: true }).count();
  console.log("accept buttons:", count);
  await page.screenshot({ path: `${OUT}/rework-after-diff-changes-1440.png`, fullPage: true });
  console.log("shot diff with changes");
  if (count > 0) {
    await page.getByRole("button", { name: "Accept", exact: true }).first().click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/rework-after-diff-accepted-1440.png`, fullPage: true });
    console.log("shot diff accepted");
  }
  await page.getByRole("button", { name: "Preview resume" }).click();
  await page.waitForSelector("text=Preview your tailored resume", { timeout: 30000 });
  await page.waitForSelector("text=All formatting checks passed.", { timeout: 60000 }).catch(() => console.log("ats text not found, continuing"));
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${OUT}/rework-after-export-1440.png`, fullPage: true });
  console.log("shot export");
  console.log("console errors:", errors.length ? errors : "none");
  await page.close();
} finally {
  await browser.close();
}
console.log("diff shots done");
