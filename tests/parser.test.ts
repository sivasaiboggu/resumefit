import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { Document, Packer, Paragraph } from "docx";
import { chromium } from "playwright";
import path from "node:path";
import { parseResumeText } from "../src/lib/parse/parseResume";
import { extractTextFromPdf, extractTextFromDocx } from "../src/lib/parse/extractText";

const text = fs.readFileSync(path.join(__dirname, "fixtures/sample-resume.txt"), "utf-8");

describe("parseResumeText (synthetic fixture)", () => {
  const resume = parseResumeText(text);

  it("finds the name and contact details", () => {
    expect(resume.basics.name).toBe("PRIYA NAIR");
    expect(resume.basics.email).toBe("priya.nair@example.com");
    expect(resume.basics.phone).toContain("9876543210");
    expect(resume.basics.linkedin).toContain("linkedin.com/in/priya-nair");
  });

  it("finds education with degree and score", () => {
    expect(resume.education).toHaveLength(1);
    expect(resume.education[0].institution).toMatch(/National Institute of Technology/);
    expect(resume.education[0].studyType).toMatch(/Bachelor of Technology/);
    expect(resume.education[0].score).toMatch(/8\.4/);
    expect(resume.education[0].courses).toContain("Data Structures");
  });

  it("finds experience with dates and position", () => {
    expect(resume.experience).toHaveLength(1);
    expect(resume.experience[0].company).toBe("FinEdge");
    expect(resume.experience[0].position).toBe("Software Developer Intern");
    expect(resume.experience[0].startDate).toBe("Jun 2026");
    expect(resume.experience[0].endDate).toBe("Present");
  });

  it("finds projects with technologies", () => {
    expect(resume.projects.map((p) => p.name)).toEqual(["CampusBot", "Portfolio Site"]);
    expect(resume.projects[0].technologies).toContain("FastAPI");
    expect(resume.projects[0].technologies).toContain("RAG");
  });

  it("finds skills", () => {
    expect(resume.skills).toContain("Python");
    expect(resume.skills).toContain("FastAPI");
  });

  it("assigns the RAG bullet to the CampusBot project", () => {
    const bot = resume.projects.find((p) => p.name === "CampusBot");
    expect(bot?.highlights.some((h) => h.includes("RAG chatbot"))).toBe(true);
  });
});

describe("resume document extraction", () => {
  it("parses text extracted from a PDF", async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      await page.setContent("<pre style='white-space: pre-wrap; font: 12px Arial, sans-serif'></pre>");
      await page.locator("pre").evaluate((element, content) => { element.textContent = content; }, text);
      const extracted = await extractTextFromPdf(await page.pdf());
      const resume = parseResumeText(extracted.text);
      expect(resume.basics.name).toBe("PRIYA NAIR");
      expect(resume.experience[0].startDate).toBe("Jun 2026");
      expect(resume.projects.map((project) => project.name)).toEqual(["CampusBot", "Portfolio Site"]);
    } finally {
      await browser.close();
    }
  }, 60_000);

  it("parses text extracted from a DOCX", async () => {
    const document = new Document({
      sections: [{ children: text.split("\n").map((line) => new Paragraph(line)) }],
    });
    const extracted = await extractTextFromDocx(await Packer.toBuffer(document));
    const resume = parseResumeText(extracted.text);
    expect(resume.basics.name).toBe("PRIYA NAIR");
    expect(resume.education[0].institution).toContain("National Institute of Technology");
    expect(resume.skills).toContain("Python");
  });
});
