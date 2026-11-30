import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { analyzeJd, findSkillsInText } from "../src/lib/jd/analyze";
import { scoreResume } from "../src/lib/score/score";
import { parseResumeText } from "../src/lib/parse/parseResume";

const JD = fs.readFileSync(path.join(__dirname, "fixtures/sample-jd.md"), "utf-8");
const RESUME_TEXT = fs.readFileSync(path.join(__dirname, "fixtures/sample-resume.txt"), "utf-8");

describe("analyzeJd", () => {
  it("splits required from preferred skills by section", () => {
    const jd = analyzeJd(JD);
    expect(jd.requiredSkills).toContain("Python");
    expect(jd.requiredSkills).toContain("FastAPI");
    expect(jd.requiredSkills).toContain("RAG");
    expect(jd.requiredSkills).toContain("LangChain");
    expect(jd.preferredSkills).toContain("React");
    expect(jd.preferredSkills).toContain("AWS");
    expect(jd.requiredSkills).not.toContain("React");
  });

  it("detects entry seniority and AI domain", () => {
    const jd = analyzeJd(JD);
    expect(jd.seniority).toBe("entry");
    expect(jd.domain).toBe("AI / ML");
  });

  it("finds skills by synonym", () => {
    expect(findSkillsInText("We use golang and postgres daily.")).toContain("Go");
    expect(findSkillsInText("We use golang and postgres daily.")).toContain("PostgreSQL");
    expect(findSkillsInText("Queries in MySQL and SQLite.")).toContain("SQL");
    expect(findSkillsInText("Experience with retrieval-augmented generation.")).toContain("RAG");
  });
});

describe("scoreResume", () => {
  const resume = parseResumeText(RESUME_TEXT);
  const jd = analyzeJd(JD);

  it("scores with an explainable breakdown that adds up", () => {
    const s = scoreResume(resume, jd);
    const expected = Math.round(
      0.45 * s.requiredSkillCoverage +
        0.25 * s.preferredSkillCoverage +
        0.2 * s.keywordCoverage +
        0.1 * s.seniorityMatch,
    );
    expect(s.total).toBe(expected);
    expect(s.total).toBeGreaterThanOrEqual(0);
    expect(s.total).toBeLessThanOrEqual(100);
  });

  it("matches the skills the resume actually has", () => {
    const s = scoreResume(resume, jd);
    expect(s.matchedRequired).toContain("Python");
    expect(s.matchedRequired).toContain("FastAPI");
    expect(s.matchedRequired).toContain("RAG");
    // The fixture resume has no LangGraph and no Redis.
    expect(s.missingRequired).toContain("LangGraph");
    expect(s.missingPreferred).toContain("Redis");
  });

  it("scores a perfect match at 100", () => {
    const perfect = scoreResume(
      {
        ...resume,
        skills: [...new Set([...resume.skills, ...jd.requiredSkills, ...jd.preferredSkills])],
      },
      jd,
    );
    expect(perfect.requiredSkillCoverage).toBe(100);
    expect(perfect.preferredSkillCoverage).toBe(100);
  });

  it("scores an empty resume low", () => {
    const empty = scoreResume(
      { basics: { name: "Nobody" }, experience: [], education: [], projects: [], skills: [] },
      jd,
    );
    expect(empty.total).toBeLessThan(40);
    expect(empty.requiredSkillCoverage).toBe(0);
  });
});

it.each([
  ["Open to a senior year student", "intern"],
  ["We are a leader in education", null],
  ["Senior Software Engineer", "senior"],
  ["Lead Developer", "lead"],
])("detects role seniority in %j", (posting, expected) => {
  expect(analyzeJd(posting).seniority).toBe(expected);
});

it("counts distinct keyword tokens and retains the singular fallback", () => {
  const resume = parseResumeText("PRIYA NAIR\nSummary\nBuilt an LLM tool with JavaScript at Google using C++.");
  const score = scoreResume(resume, { ...analyzeJd(""), keywords: ["Java", "Go", "LLMs", "C++"] });
  expect(score.matchedKeywords).toEqual(["LLMs", "C++"]);
});

it.each([
  ["Jan 2020", "Jan 2023", "Jan 2021", "Jan 2024"],
  ["2020-01", "2023-01", "2021-01", "2024-01"],
  ["2020", "2023", "2021", "2024"],
])("unions concurrent roles from %s to %s and %s to %s", (startDate, endDate, nextStart, nextEnd) => {
  const resume = parseResumeText(RESUME_TEXT);
  const role = { ...resume.experience[0], startDate, endDate };
  const overlapping = { ...role, startDate: nextStart, endDate: nextEnd };
  expect(scoreResume({ ...resume, experience: [role, overlapping] }, analyzeJd("")).resumeSeniority).toBe("mid");
});
