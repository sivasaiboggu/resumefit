import fs from "node:fs";
import { expect, it, vi } from "vitest";
import { loadSession, newSessionId } from "../src/lib/store";

it("returns early for malformed IDs and looks up generated IDs", () => {
  const exists = vi.spyOn(fs, "existsSync").mockReturnValue(false);
  try {
    expect(loadSession("invalid-session-id")).toBeNull();
    expect(exists).not.toHaveBeenCalled();
    const id = newSessionId();
    expect(loadSession(id)).toBeNull();
    expect(exists).toHaveBeenCalledWith(expect.stringContaining(id));
  } finally {
    exists.mockRestore();
  }
});
