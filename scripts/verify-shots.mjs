// Wave 8 rework: reduced-motion stills, About page, and the explorer.
import { chromium } from "playwright";

const OUT = "docs/redesign/wave8/screenshots";
const browser = await chromium.launch();
try {
  // Reduced motion: hero still, story stacked, no console errors.
  const reduced = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  reduced.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  reduced.on("pageerror", (e) => errors.push(String(e)));
  await reduced.goto("http://localhost:3101/", { waitUntil: "networkidle" });
  await reduced.waitForTimeout(2000);
  await reduced.screenshot({ path: `${OUT}/rework-after-reduced-1440.png`, fullPage: true });
  console.log("shot reduced");
  // Pixel-identical check: two stills 2s apart must match.
  const a = await reduced.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 900 } });
  await reduced.waitForTimeout(2000);
  const b = await reduced.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 900 } });
  console.log("reduced still identical:", Buffer.compare(a, b) === 0);
  console.log("console errors:", errors.length ? errors : "none");
  await reduced.close();

  // About page at 1440 and 390.
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const p = await browser.newPage({ viewport: { width: w, height: h } });
    await p.goto("http://localhost:3101/about", { waitUntil: "networkidle" });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/rework-after-about-${w}.png`, fullPage: true });
    console.log("shot about", w);
    await p.close();
  }

  // Explorer still renders with the new thread band.
  const art = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await art.goto("http://localhost:3101/art/proof-lines", { waitUntil: "networkidle" });
  await art.waitForTimeout(1500);
  await art.screenshot({ path: `${OUT}/rework-after-explorer-1440.png` });
  console.log("shot explorer");
  await art.close();
} finally {
  await browser.close();
}
console.log("checks done");
