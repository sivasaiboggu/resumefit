import { describe, expect, it } from "vitest";
import { breathe, generateProofSheet, mulberry32, valueNoise } from "@/lib/generative/proof-lines";

describe("proof lines generator", () => {
  it("prints the same sheet for the same seed", () => {
    const a = generateProofSheet({ seed: 42, width: 800, height: 400, lineCount: 40 });
    const b = generateProofSheet({ seed: 42, width: 800, height: 400, lineCount: 40 });
    expect(a).toEqual(b);
  });

  it("prints a different sheet for a different seed", () => {
    const a = generateProofSheet({ seed: 42, width: 800, height: 400, lineCount: 40 });
    const b = generateProofSheet({ seed: 43, width: 800, height: 400, lineCount: 40 });
    expect(a).not.toEqual(b);
  });

  it("keeps every point inside the sheet", () => {
    const sheet = generateProofSheet({ seed: 7, width: 800, height: 400, lineCount: 60 });
    expect(sheet.lines).toHaveLength(60);
    for (const line of sheet.lines) {
      for (const p of line.points) {
        expect(p.x).toBeGreaterThanOrEqual(-14);
        expect(p.x).toBeLessThanOrEqual(814);
        expect(p.y).toBeGreaterThanOrEqual(4);
        expect(p.y).toBeLessThanOrEqual(396);
      }
    }
    for (const p of sheet.thread) {
      expect(p.y).toBeGreaterThanOrEqual(6);
      expect(p.y).toBeLessThanOrEqual(394);
    }
  });

  it("keeps the thread in the bottom band of the sheet", () => {
    const sheet = generateProofSheet({ seed: 42, width: 800, height: 400, lineCount: 10 });
    for (const p of sheet.thread) {
      expect(p.y).toBeGreaterThanOrEqual(400 - 70);
      expect(p.y).toBeLessThanOrEqual(400 - 6);
    }
  });

  it("draws the thread across the full width", () => {
    const sheet = generateProofSheet({ seed: 42, width: 800, height: 400, lineCount: 10 });
    expect(sheet.thread[0].x).toBeLessThanOrEqual(0);
    expect(sheet.thread[sheet.thread.length - 1].x).toBeGreaterThanOrEqual(800);
  });

  it("gives a deterministic prng and noise field", () => {
    const a = mulberry32(9);
    const b = mulberry32(9);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(valueNoise(1.5, 2.5, 42)).toBe(valueNoise(1.5, 2.5, 42));
    expect(valueNoise(1.5, 2.5, 42)).toBeGreaterThanOrEqual(-1);
    expect(valueNoise(1.5, 2.5, 42)).toBeLessThanOrEqual(1);
  });

  it("breathes gently around the base line", () => {
    const y = breathe({ x: 100, y: 200 }, 0.5, 8, 0.3);
    expect(Math.abs(y - 200)).toBeLessThanOrEqual(8 * 0.35 + 0.001);
  });
});
