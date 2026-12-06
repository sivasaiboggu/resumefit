// Proof Lines: a seeded generative field for the ResumeFit hero.
// Ruled ink lines drift across the sheet and one green chalk line weaves
// through them. Same seed, same sheet, every time.
//
// No p5.js here: the app is Next.js and the canvas draws with plain
// Canvas 2D, so the generator stays a small dependency-free module
// that unit tests can run without a browser.

export type ThreadColor = "green" | "ink" | "muted";

export const THREAD_COLORS: Record<ThreadColor, string> = {
  green: "#1f4d3a",
  ink: "#23201a",
  muted: "#6b6455",
};

export interface ProofLinesParams {
  seed: number;
  width: number;
  height: number;
  lineCount: number;
}

// Seeded PRNG (mulberry32): small, fast, deterministic.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic 2D value noise from a seeded lattice hash.
function hash2(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  const ux = smooth(fx);
  const uy = smooth(fy);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export interface ProofLine {
  points: Array<{ x: number; y: number }>;
  tone: "ink" | "hairline";
  phase: number;
  amp: number;
}

export interface ProofSheet {
  lines: ProofLine[];
  thread: Array<{ x: number; y: number }>;
}

// Build the sheet for one seed and size. Pure: same inputs, same sheet.
export function generateProofSheet(params: ProofLinesParams): ProofSheet {
  const { seed, width, height, lineCount } = params;
  const rand = mulberry32(seed);
  const step = 14;
  const lines: ProofLine[] = [];

  for (let i = 0; i < lineCount; i++) {
    const startY = rand() * height;
    const tone = rand() < 0.62 ? "hairline" : "ink";
    const phase = rand() * Math.PI * 2;
    const amp = 4 + rand() * 10;
    const points: Array<{ x: number; y: number }> = [];
    let y = startY;
    for (let x = -step; x <= width + step; x += step) {
      const n = valueNoise(x / 260, y / 180, seed + i * 7);
      // Drift a little with the field, then pull back toward the line's
      // own height, so the sheet reads as ruled lines, not scribble.
      y += n * 1.8 + (startY - y) * 0.02;
      y = Math.max(4, Math.min(height - 4, y));
      points.push({ x, y });
    }
    lines.push({ points, tone, phase, amp });
  }

  // The chalk line: one sine-and-noise curve crossing the field low,
  // left to right, the tailor's chalk line across every fitting.
  // It is anchored to the bottom of the sheet, 30 to 40px above the
  // bottom edge with a small weave, so no seed and no sheet height can
  // put it through the headline or the support line above it.
  const thread: Array<{ x: number; y: number }> = [];
  const threadBase = height - 30 - rand() * 10;
  const threadAmp = height * 0.03 + rand() * 6;
  const threadFreq = (Math.PI * 2) / (width * (0.9 + rand() * 0.5));
  const threadPhase = rand() * Math.PI * 2;
  for (let x = -step; x <= width + step; x += step) {
    const n = valueNoise(x / 200, 3.7, seed + 101);
    const y = threadBase + Math.sin(x * threadFreq + threadPhase) * threadAmp + n * 6;
    thread.push({ x, y: Math.max(6, Math.min(height - 6, y)) });
  }

  return { lines, thread };
}

// Gentle vertical breathing for one frame: phase advances with time.
export function breathe(point: { x: number; y: number }, phase: number, amp: number, t: number): number {
  return point.y + Math.sin(point.x * 0.004 + phase + t) * amp * 0.35;
}
