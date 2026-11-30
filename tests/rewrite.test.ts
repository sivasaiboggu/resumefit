import { expect, it, vi } from "vitest";
import { analyzeJd } from "../src/lib/jd/analyze";
import { GroqProvider } from "../src/lib/llm/groq";
import { rewriteResume } from "../src/lib/rewrite/llmRewriter";
import type { Resume } from "../src/lib/resume/schema";

const resume: Resume = {
  basics: { name: "Riley Patel" },
  education: [],
  projects: [],
  skills: ["Python"],
  experience: [{
    company: "Example Research",
    position: "Developer",
    highlights: ["Worked on a Python service that returns search results."],
  }],
};
const posting = "We are hiring a developer with Python experience to maintain a search service.";
const jd = analyzeJd(posting);

it("retains one proposal per source bullet and skips blank rewrites", async () => {
  const sourceKey = "experience:0:highlight:0";
  const complete = vi.fn().mockResolvedValue(JSON.stringify({ changes: [
    { sourceKey, revised: "   " },
    { sourceKey, revised: "Built a Python service that returns search results." },
    { sourceKey, revised: "Maintained a Python service that returns search results." },
  ] }));
  const result = await rewriteResume(resume, jd, posting, { name: "test", complete });
  expect(result.changes.map((change) => change.revised)).toEqual([
    "Built a Python service that returns search results.",
  ]);
});

it("falls back after an incomplete JSON response", async () => {
  const complete = vi.fn().mockResolvedValue('{"changes": [');
  const result = await rewriteResume(resume, jd, posting, { name: "test", complete });
  expect(result.engine).toBe("rule-based");
  expect(complete).toHaveBeenCalledOnce();
});

it("reports Groq rate limiting without reading provider response data", async () => {
  const response = new Response("provider response body", { status: 429 });
  const readBody = vi.spyOn(response, "text");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
  try {
    const provider = new GroqProvider("test-key");
    await expect(provider.complete({ system: "test", user: "test" })).rejects.toMatchObject({
      message: "Groq request failed (429)",
      status: 429,
    });
    expect(readBody).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("keeps a GPT version while canonicalising a standalone GPT token", async () => {
  const source = { ...resume, experience: [{
    ...resume.experience[0], highlights: ["Worked on a GPT-4 service that uses GPT to return search results."],
  }] };
  const posting = "Requirements\nExperience with LLMs";
  const result = await rewriteResume(source, analyzeJd(posting), posting, null);
  expect(result.changes[0]?.revised).toContain("GPT-4 service that uses LLM");
});
