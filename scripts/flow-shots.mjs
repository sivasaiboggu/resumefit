// Wave 8 rework: drive the whole workbench in the browser and capture
// every app screen at 1440, plus the fixed hero at 390 and 768.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const OUT = "docs/redesign/wave8/screenshots";
const BASE = "http://localhost:3101/";

const browser = await chromium.launch();
try {
  // Build a small text PDF from the fixture resume, like the smoke test.
  const fixtureDir = path.join(process.cwd(), "tests", "fixtures");
  const resumeText = fs.readFileSync(path.join(fixtureDir, "sample-resume.txt"), "utf-8");
  const jdText = fs.readFileSync(path.join(fixtureDir, "sample-jd.md"), "utf-8");
  const maker = await browser.newPage();
  await maker.setContent("<pre style='white-space: pre-wrap; font: 12px Arial, sans-serif'></pre>");
  await maker.locator("pre").evaluate((el, content) => { el.textContent = content; }, resumeText);
  const pdfPath = ".scratch/flow-resume.pdf";
  await maker.pdf({ path: pdfPath });
  await maker.close();
  console.log("pdf built");

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);

  // Upload.
  await page.setInputFiles("input[type=file]", pdfPath);
  await page.waitForSelector("text=Review your resume", { timeout: 30000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT}/rework-after-review-1440.png`, fullPage: true });
  console.log("shot review");

  // Paste the job description.
  await page.getByRole("button", { name: "Paste job description" }).click();
  await page.waitForTimeout(800);
  await page.locator("#job-description").fill(jdText);
  await page.screenshot({ path: `${OUT}/rework-after-jd-1440.png`, fullPage: true });
  console.log("shot jd");

  // Analyse.
  await page.getByRole("button", { name: "See how it fits" }).click();
  await page.waitForSelector("text=Compare your resume with the job", { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/rework-after-analysis-1440.png`, fullPage: true });
  console.log("shot analysis");

  // Suggested wording (in-process rewrite, no Redis).
  await page.getByRole("button", { name: "See suggested wording" }).click();
  await page.waitForSelector("text=Suggested wording", { timeout: 90000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/rework-after-diff-1440.png`, fullPage: true });
  console.log("shot diff");

  // Accept the first change, then preview.
  const accept = page.getByRole("button", { name: "Accept", exact: true }).first();
  if (await accept.count()) {
    await accept.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/rework-after-diff-accepted-1440.png`, fullPage: true });
    console.log("shot diff accepted");
  } else {
    console.log("no changes to accept");
  }
  await page.getByRole("button", { name: "Preview resume" }).click();
  await page.waitForSelector("text=Preview your tailored resume", { timeout: 30000 });
  await page.waitForSelector("text=All formatting checks passed.", { timeout: 60000 }).catch(() => console.log("ats text not found, continuing"));
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${OUT}/rework-after-export-1440.png`, fullPage: true });
  console.log("shot export");

  console.log("console errors:", errors.length ? errors : "none");
  await page.close();

  // Hero re-check at 390 and 768 after the thread fix.
  for (const [w, h] of [[390, 844], [768, 1024]]) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.goto(BASE, { waitUntil: "networkidle" });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/rework-after-hero-${w}.png` });
    console.log("shot hero", w);
    await p.close();
  }
} finally {
  await browser.close();
}
console.log("flow shots done");
