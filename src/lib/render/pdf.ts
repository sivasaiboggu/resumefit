import { chromium } from "playwright";
import { resumeToHtml } from "./html";
import type { Resume } from "../resume/schema";

/**
 * PDF rendering through Playwright (Chromium, already installed on
 * this machine). The HTML uses system fonts only and makes no external
 * requests, so rendering works offline. Output is real selectable text,
 * A4, with 1 page the target for under 10 years of experience.
 */

export async function renderResumePdf(resume: Resume): Promise<Buffer> {
  const html = resumeToHtml(resume);
  const browser = await chromium.launch({
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: false,
      margin: { top: "0", bottom: "0", left: "0", right: "0" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
