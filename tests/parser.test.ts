import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseResumeText } from "../src/lib/parse/parseResume";
import { extractTextFromPdf, extractTextFromDocx } from "../src/lib/parse/extractText";

const A2_PDF =
  "/home/hatch/workspace/goals/ai-agent-job-search-founder-cold-mails-and-applications/files/sivasai-boggu-ats-resume-elip/Sivasai_Boggu_Resume_Elip_A2.pdf";

describe("parseResumeText (synthetic fixture)", () => {
  const text = fs.readFileSync(path.join(__dirname, "fixtures/sample-resume.txt"), "utf-8");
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

describe("parseResumeText (Siva's real A2 PDF)", () => {
  it("finds his name, 3 projects, and Whispry Aug 2026", async () => {
    const buf = fs.readFileSync(A2_PDF);
    const { text } = await extractTextFromPdf(buf);
    const resume = parseResumeText(text);

    expect(resume.basics.name).toBe("SIVASAI BOGGU");
    expect(resume.basics.email).toBe("sivasaiboggu@gmail.com");
    expect(resume.projects.map((p) => p.name)).toEqual([
      "AI SDR / Lead Research Agent",
      "AuditMind",
      "HireMind AI",
    ]);
    const whispry = resume.experience.find((e) => e.company === "Whispry");
    expect(whispry).toBeDefined();
    expect(whispry?.startDate).toBe("Aug 2026");
    expect(whispry?.endDate).toBe("Present");
    expect(resume.experience.map((e) => e.company)).toEqual(["Whispry", "NULLCLASS", "CORIZO"]);
    expect(resume.education[0].institution).toMatch(/Indian Institute of Information Technology Kottayam/);
    expect(resume.education[0].score).toMatch(/7\.73/);
    expect(resume.skills).toContain("Python");
    expect(resume.skills).toContain("LangGraph");
    // The LangGraph agent bullet belongs to the AI SDR project.
    const sdr = resume.projects[0];
    expect(sdr.highlights.some((h) => h.includes("LangGraph agent"))).toBe(true);
    // The contract-intelligence bullet belongs to AuditMind.
    const audit = resume.projects[1];
    expect(audit.highlights.some((h) => h.includes("contract-intelligence"))).toBe(true);
  }, 60_000);

  it("extracts text from the real DOCX too", async () => {
    const docxPath =
      "/home/hatch/workspace/goals/ai-agent-job-search-founder-cold-mails-and-applications/files/sivasai-boggu-ats-resume-elip/sivasai-boggu-ats-resume-elip.docx";
    const buf = fs.readFileSync(docxPath);
    const { text } = await extractTextFromDocx(buf);
    expect(text).toMatch(/Sivasai Boggu/i);
    const resume = parseResumeText(text);
    expect(resume.basics.name).toMatch(/Sivasai Boggu/i);
  }, 60_000);
});
