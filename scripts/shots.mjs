// Wave 8 screenshot helper: serves the local dev server and captures
// desktop / tablet / mobile shots of the landing page.
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3101/";
const OUT = process.env.OUT_DIR ?? "docs/redesign/wave8/screenshots";
const PREFIX = process.env.PREFIX ?? "baseline";
const FULL = process.env.FULL_PAGE !== "0";

const shots = [
  { name: `${PREFIX}-1440.png`, width: 1440, height: 900 },
  { name: `${PREFIX}-768.png`, width: 768, height: 1024 },
  { name: `${PREFIX}-390.png`, width: 390, height: 844 },
];

const browser = await chromium.launch();
try {
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${shot.name}`, fullPage: FULL });
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    console.log("shot", shot.name, "done");
    await page.close();
  }
} finally {
  await browser.close();
}
console.log("all shots done");
