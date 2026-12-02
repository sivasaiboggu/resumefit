import { chromium } from "playwright";
const width = Number(process.argv[2] ?? 1440);
const height = Number(process.argv[3] ?? 900);
const prefix = process.argv[4] ?? "scroll";
const offsets = process.argv[5] ? process.argv[5].split(",").map(Number) : [0, 800, 1600];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width, height } });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://localhost:3101/", { waitUntil: "networkidle" });
await page.waitForTimeout(3000);
const top = await page.evaluate(() => {
  const el = document.querySelector(".scroll-story");
  return el ? el.getBoundingClientRect().top + window.scrollY : -1;
});
console.log("story top:", top);
const names = ["ch0", "ch1", "ch2"];
for (let i = 0; i < offsets.length; i++) {
  const name = names[i];
  const dy = offsets[i];
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top + dy);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `docs/redesign/wave8/screenshots/${prefix}-${name}-${width}.png` });
  console.log("shot", name);
}
console.log("console errors:", errors.length ? errors : "none");
await browser.close();
