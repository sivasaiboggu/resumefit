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

it("does not look up an ID with the wrong UUID version", () => {
  const exists = vi.spyOn(fs, "existsSync").mockReturnValue(false);
  try {
    expect(loadSession("a1234567-abcd-1abc-8abc-123456789012")).toBeNull();
    expect(exists).not.toHaveBeenCalled();
  } finally {
    exists.mockRestore();
  }
});
