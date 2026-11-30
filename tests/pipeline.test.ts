import { expect, it, vi } from "vitest";
import { runTailorJob } from "../src/lib/pipeline";
import { loadSession, saveSession, type Session } from "../src/lib/store";
import { rewriteResume } from "../src/lib/rewrite/llmRewriter";

vi.mock("../src/lib/store");
vi.mock("../src/lib/rewrite/llmRewriter");

it("records a terminal job failure for the polling endpoint", async () => {
  const session: Session = {
    id: "e662d346-4713-48ff-9451-b303614f8b78",
    fileName: "resume.pdf",
    createdAt: "2026-01-01",
    jdText: "Experience with Python required.",
    resume: { basics: { name: "Riley Patel" }, skills: [], projects: [], experience: [], education: [] },
  };
  vi.mocked(loadSession).mockReturnValue(session);
  vi.mocked(rewriteResume).mockRejectedValue(new Error("Could not generate suggestions."));
  expect(await runTailorJob({ sessionId: session.id })).toMatchObject({ status: "failed" });
  expect(saveSession).toHaveBeenCalledWith(expect.objectContaining({
    rewriteError: "Could not generate suggestions.",
  }));
});

it("leaves the current analysis alone when an older job fails", async () => {
  vi.clearAllMocks();
  const resume = { basics: { name: "Riley Patel" }, skills: [], projects: [], experience: [], education: [] };
  const session: Session = {
    id: "e662d346-4713-48ff-9451-b303614f8b78",
    fileName: "resume.pdf",
    createdAt: "2026-01-01",
    jdText: "Experience with Python required.",
    resume,
    rewriteJobId: "old-job",
  };
  vi.mocked(loadSession)
    .mockReturnValueOnce(session)
    .mockReturnValue({ ...session, rewriteJobId: "new-job" });
  vi.mocked(rewriteResume).mockRejectedValue(new Error("Could not generate suggestions."));
  expect(await runTailorJob({ sessionId: session.id, jobId: "old-job" })).toMatchObject({ status: "failed" });
  expect(saveSession).not.toHaveBeenCalled();
});
