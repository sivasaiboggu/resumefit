import { beforeEach, expect, it, vi } from "vitest";
import { POST as apply } from "../src/app/api/apply/route";
import { GET as preview } from "../src/app/api/preview/route";
import { GET as poll } from "../src/app/api/session/[id]/route";
import { loadSession, saveSession, type Session } from "../src/lib/store";

vi.mock("@/lib/store");
vi.mock("@/lib/db", () => ({ db: {}, ensureDb: vi.fn() }));

const id = "e662d346-4713-48ff-9451-b303614f8b78";
const session: Session = {
  id,
  fileName: "resume.pdf",
  createdAt: "2026-01-01",
  resume: { basics: { name: "Riley Patel" }, skills: [], projects: [], experience: [], education: [] },
};

beforeEach(() => vi.clearAllMocks());

it("rejects a malformed route ID before calling the session store", async () => {
  const request = new Request("http://localhost/api/preview?sessionId=invalid-session-id");
  await preview(request);
  expect(loadSession).not.toHaveBeenCalled();
});

it("returns a JSON error when preview rendering fails", async () => {
  vi.mocked(loadSession).mockReturnValue({ ...session, resume: { ...session.resume, basics: {} as Session["resume"]["basics"] } });
  const response = await preview(new Request(`http://localhost/api/preview?sessionId=${id}`));
  expect(response.status).toBe(500);
  expect(await response.json()).toHaveProperty("error", expect.any(String));
});

it("surfaces a recorded job failure via the existing API error response", async () => {
  vi.mocked(loadSession).mockReturnValue({ ...session, rewriteError: "Could not generate suggestions." });
  const response = await poll(new Request(`http://localhost/api/session/${id}`), { params: Promise.resolve({ id }) });
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Could not generate suggestions." });
});

it("identifies the rejected edit and leaves the user's batch available for correction", async () => {
  const original = "Built a tool to return search results.";
  vi.mocked(loadSession).mockReturnValue({
    ...session,
    rewrite: {
      resume: session.resume, engine: "rule-based", llmAttempts: 0, rejected: [], reorderNotes: [],
      changes: [{
        id: "search-bullet", original, revised: original, reason: "test",
        section: "experience", sourceKey: "experience:0:highlight:0",
      }],
    },
  });
  const request = new Request("http://localhost/api/apply", {
    method: "POST",
    body: JSON.stringify({
      sessionId: id,
      decisions: [{ changeId: "search-bullet", decision: "accept", editedText: `${original} Served 999 customers.` }],
    }),
  });
  const response = await apply(request);
  expect(response.status).toBe(422);
  expect((await response.json()).violations).toEqual([expect.stringContaining("search-bullet")]);
  expect(saveSession).not.toHaveBeenCalled();
});
