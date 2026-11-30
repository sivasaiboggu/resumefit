import { expect, it, vi } from "vitest";
import { ensureDb } from "../src/lib/db";

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));
vi.mock("@libsql/client", () => ({ createClient: () => ({ execute }) }));
vi.mock("node:fs", () => ({ default: { mkdirSync: vi.fn() } }));

it("makes concurrent callers wait for the same table creation", async () => {
  let finish!: () => void;
  const migration = new Promise<void>((resolve) => { finish = resolve; });
  execute.mockReturnValue(migration);
  const first = ensureDb();
  const second = ensureDb();
  const calls = execute.mock.calls.length;
  const settled = vi.fn();
  void second.then(settled);
  await Promise.resolve();
  expect(settled).not.toHaveBeenCalled();
  finish();
  await Promise.all([first, second]);
  expect(calls).toBe(1);
});
