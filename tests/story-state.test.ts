import { describe, expect, it } from "vitest";
import { chapterOpacity, storyState } from "@/lib/scroll/story-state";

describe("scroll story state", () => {
  it("starts flat with no thread and chapter 0", () => {
    const s = storyState(0);
    expect(s.chapter).toBe(0);
    expect(s.curl).toBe(0);
    expect(s.thread).toBe(0);
    expect(s.stitch).toBe(0);
  });

  it("curls and draws the thread through chapter 1", () => {
    const s = storyState(0.5);
    expect(s.chapter).toBe(1);
    expect(s.curl).toBeGreaterThan(0.5);
    expect(s.thread).toBeGreaterThan(0.3);
    expect(s.thread).toBeLessThan(1);
    expect(s.stitch).toBe(0);
    expect(storyState(0.7).thread).toBe(1);
  });

  it("settles flat with the thread done and stitches in chapter 2", () => {
    const s = storyState(1);
    expect(s.chapter).toBe(2);
    expect(s.curl).toBe(0);
    expect(s.thread).toBe(1);
    expect(s.stitch).toBe(1);
  });

  it("moves through chapters in order and never leaves 0 to 1", () => {
    for (let i = 0; i <= 20; i++) {
      const s = storyState(i / 20);
      expect([0, 1, 2]).toContain(s.chapter);
      for (const v of [s.curl, s.tilt, s.thread, s.stitch, s.camera, s.under]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it("flies the camera in and parts the posting sheet through chapter 1", () => {
    expect(storyState(0).camera).toBe(0);
    expect(storyState(0).under).toBe(0);
    expect(storyState(0.5).camera).toBeGreaterThan(0.5);
    expect(storyState(0.5).under).toBeGreaterThan(0.5);
    const end = storyState(1);
    expect(end.camera).toBeCloseTo(0.4, 5);
    expect(end.under).toBeCloseTo(0.55, 5);
  });

  it("shows one chapter at a time", () => {
    expect(chapterOpacity(0.1, 0)).toBeGreaterThan(0.9);
    expect(chapterOpacity(0.1, 1)).toBe(0);
    expect(chapterOpacity(0.5, 1)).toBeGreaterThan(0.9);
    expect(chapterOpacity(0.5, 0)).toBe(0);
    expect(chapterOpacity(0.9, 2)).toBeGreaterThan(0.9);
  });
});
