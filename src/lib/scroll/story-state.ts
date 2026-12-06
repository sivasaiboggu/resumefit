// Scroll story state: maps one scroll progress value (0 to 1) to the
// fitted sheet's shape and the active chapter. Pure, so the same scroll
// position always rebuilds the same frame, forward or back.
//
// Three chapters:
// 0 "Your resume, read as it is": the sheet lies flat, facing you.
// 1 "Every line held against the posting": the sheet tilts and curls
//   while the green chalk line draws across it, the camera flies in, and a
//   second sheet (the posting) parts out from beneath it.
// 2 "You choose each change": the sheet settles flat again, the chalk
//   line finished, pin marks at its corner, the camera eased back and the
//   posting sheet resting behind.

export interface StoryState {
  chapter: 0 | 1 | 2;
  curl: number;
  tilt: number;
  thread: number;
  stitch: number;
  // Camera dolly: 0 is the wide opening frame, 1 is closest in.
  camera: number;
  // Second sheet parting: 0 is hidden behind the fitted sheet, 1 is
  // fully slid out beside it.
  under: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

// Smooth step between two progress points.
function band(progress: number, from: number, to: number): number {
  const t = clamp01((progress - from) / (to - from));
  return t * t * (3 - 2 * t);
}

export function storyState(progress: number): StoryState {
  const p = clamp01(progress);
  const chapter: 0 | 1 | 2 = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
  // The sheet curls as chapter 1 arrives and relaxes into chapter 2.
  const curl = band(p, 0.3, 0.5) * (1 - band(p, 0.66, 0.9));
  // The sheet turns a little toward the posting, then faces you again.
  const tilt = band(p, 0.3, 0.55) * (1 - band(p, 0.66, 0.9));
  // The thread draws across the sheet through chapter 1.
  const thread = band(p, 0.38, 0.66);
  // Stitch marks appear at the corner in chapter 2.
  const stitch = band(p, 0.7, 0.9);
  // The camera flies in through chapter 1 and eases back in chapter 2,
  // so the sheet grows as the thread draws and settles as it finishes.
  const camera = band(p, 0.25, 0.5) * (1 - band(p, 0.75, 0.95) * 0.6);
  // The posting sheet parts out from beneath the fitted sheet in chapter
  // 1 and rests behind it in chapter 2.
  const under = band(p, 0.3, 0.55) * (1 - band(p, 0.7, 0.9) * 0.45);
  return { chapter, curl, tilt, thread, stitch, camera, under };
}

// Opacity of one chapter's text at a scroll progress: full while its
// chapter is active, fading across the boundaries.
export function chapterOpacity(progress: number, chapter: number): number {
  const p = clamp01(progress);
  const start = chapter / 3;
  const end = (chapter + 1) / 3;
  const fadeIn = band(p, start, start + 0.06);
  const fadeOut = 1 - band(p, end - 0.06, end);
  return chapter === 2 ? fadeIn : fadeIn * fadeOut;
}
