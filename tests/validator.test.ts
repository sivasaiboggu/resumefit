import { describe, expect, it } from "vitest";
import { validateChange, validateChanges } from "../src/lib/validate/validator";
import { ruleRewrite, reorderResumeForJd } from "../src/lib/rewrite/ruleRewriter";
import { applyDecisions } from "../src/lib/store";
import { analyzeJd } from "../src/lib/jd/analyze";
import type { Change, Resume } from "../src/lib/resume/schema";

const RESUME: Resume = {
  basics: { name: "Test Person", email: "test@example.com" },
  summary: "Python developer building backends.",
  experience: [
    {
      company: "Acme",
      position: "Software Developer Intern",
      startDate: "Jun 2026",
      endDate: "Present",
      highlights: [
        "Worked on a FastAPI service that serves search results from PostgreSQL.",
        "Built a RAG chatbot with LangChain that answers questions from documents.",
      ],
    },
  ],
  education: [
    {
      institution: "Test University",
      area: "Computer Science",
      studyType: "Bachelor of Technology",
      startDate: "2023",
      endDate: "2027",
      score: "CGPA: 8.0",
      courses: ["Data Structures"],
      highlights: [],
    },
  ],
  projects: [
    {
      name: "SearchBot",
      technologies: ["Python", "FastAPI", "RAG"],
      highlights: ["Worked on ranking that improved results for 500 students."],
    },
  ],
  skills: ["Python", "FastAPI", "PostgreSQL", "LangChain", "RAG"],
};

const JD_TEXT = `
Requirements
- Strong Python skills and experience with FastAPI
- Experience with RAG pipelines and LangChain
Nice to have
- Experience with React
`;

describe("validator", () => {
  const base: Change = {
    id: "c1",
    section: "experience",
    sourceKey: "experience:0:highlight:0",
    original: RESUME.experience[0].highlights[0],
    revised: "Built a FastAPI service that serves search results from PostgreSQL.",
    reason: "test",
  };

  it("passes an honest rewording", () => {
    expect(validateChange(base, RESUME)).toEqual([]);
  });

  it("rejects a rewrite that adds Go", () => {
    const bad = { ...base, revised: "Built a FastAPI service in Go that serves search results from PostgreSQL." };
    const violations = validateChange(bad, RESUME);
    expect(violations.some((v) => v.toLowerCase().includes("go"))).toBe(true);
  });

  it("rejects a rewrite that adds Java", () => {
    const bad = { ...base, revised: "Rewrote the Java backend as a FastAPI service that serves search results." };
    const violations = validateChange(bad, RESUME);
    expect(violations.some((v) => v.toLowerCase().includes("java"))).toBe(true);
  });

  it("rejects a rewrite that adds a fake metric", () => {
    const bad = { ...base, revised: "Built a FastAPI service that serves search results 40% faster from PostgreSQL." };
    const violations = validateChange(bad, RESUME);
    expect(violations.some((v) => v.includes("40%"))).toBe(true);
  });

  it("rejects a rewrite that adds a fake date", () => {
    const bad = { ...base, revised: "Built a FastAPI service since Jan 2024 that serves search results from PostgreSQL." };
    const violations = validateChange(bad, RESUME);
    expect(violations.some((v) => v.toLowerCase().includes("jan 2024"))).toBe(true);
  });

  it("rejects a rewrite that adds a degree", () => {
    const bad = { ...base, revised: "Built a FastAPI service as part of my Master degree work on search results." };
    const violations = validateChange(bad, RESUME);
    expect(violations.some((v) => v.toLowerCase().includes("master"))).toBe(true);
  });

  it("rejects a wholesale replacement of the bullet", () => {
    const bad = { ...base, revised: "Led a team of engineers shipping cloud infrastructure for millions of users." };
    expect(validateChange(bad, RESUME).length).toBeGreaterThan(0);
  });

  it("allows a user-confirmed skill", () => {
    const withSkill = {
      ...base,
      revised: "Built a FastAPI service with a Redis cache that serves search results from PostgreSQL.",
    };
    expect(validateChange(withSkill, RESUME)).toHaveLength(1);
    expect(validateChange(withSkill, RESUME, ["Redis"])).toEqual([]);
  });

  it("keeps numbers that are already in the source", () => {
    const change: Change = {
      id: "c2",
      section: "projects",
      sourceKey: "projects:0:highlight:0",
      original: RESUME.projects[0].highlights[0],
      revised: "Built ranking that improved results for 500 students.",
      reason: "test",
    };
    expect(validateChange(change, RESUME)).toEqual([]);
  });
});

describe("ruleRewrite", () => {
  const jd = analyzeJd(JD_TEXT);

  it("strengthens weak verbs without inventing anything", () => {
    const { changes } = ruleRewrite(RESUME, jd);
    const validated = validateChanges(changes, RESUME);
    expect(validated.failed).toEqual([]);
    expect(validated.passed.length).toBeGreaterThan(0);
    const verbChange = validated.passed.find((c) => c.original.startsWith("Worked on"));
    expect(verbChange?.revised.startsWith("Built")).toBe(true);
  });

  it("reorders skills so the job's skills come first", () => {
    const { resume } = reorderResumeForJd(
      { ...RESUME, skills: ["C++", "Python", "FastAPI", "SQL"] },
      jd,
    );
    expect(resume.skills[0]).toBe("Python");
  });
});

describe("applyDecisions", () => {
  it("applies accepted changes and leaves rejected ones alone", () => {
    const changes: Change[] = [
      {
        id: "a",
        section: "experience",
        sourceKey: "experience:0:highlight:0",
        original: RESUME.experience[0].highlights[0],
        revised: "Built a FastAPI service that serves search results from PostgreSQL.",
        reason: "test",
      },
      {
        id: "b",
        section: "experience",
        sourceKey: "experience:0:highlight:1",
        original: RESUME.experience[0].highlights[1],
        revised: "Built a RAG chatbot with LangChain for document questions.",
        reason: "test",
      },
    ];
    const out = applyDecisions(RESUME, changes, [
      { changeId: "a", decision: "accept" },
      { changeId: "b", decision: "reject" },
    ]);
    expect(out.experience[0].highlights[0]).toBe("Built a FastAPI service that serves search results from PostgreSQL.");
    expect(out.experience[0].highlights[1]).toBe(RESUME.experience[0].highlights[1]);
    // The source resume is untouched.
    expect(RESUME.experience[0].highlights[0]).toContain("Worked on");
  });
});

it("does not let a rewrite borrow a metric or date from another entry", () => {
  const original = RESUME.experience[0].highlights[0];
  const change: Change = {
    id: "borrowed-facts",
    section: "experience",
    sourceKey: "experience:0:highlight:0",
    original,
    revised: `${original} Served 500 students since Jun 2026.`,
    reason: "test",
  };
  expect(validateChange(change, RESUME)).toEqual(expect.arrayContaining([
    expect.stringContaining("500"),
    expect.stringContaining("jun 2026"),
  ]));
});

it("allows ordinary verbs containing degree words", () => {
  const original = "Learned TypeScript while building search tools.";
  const resume = { ...RESUME, skills: [...RESUME.skills, "TypeScript"] };
  expect(validateChange({
    id: "degree-word", section: "experience", sourceKey: "experience:0:highlight:0",
    original, revised: "Mastered TypeScript while building search tools.", reason: "test",
  }, resume)).toEqual([]);
});
