# Wave 8 notes: ResumeFit

Method: the video method (`~/workspace/projects/design-skills-2026-11-29/video-method.md`),
the six prompts in order, in the repo's own Next.js stack. Base commit
`24a4b78c`. Siva's go-ahead: 15:03 IST, 2 Dec 2026.

## What changed

1. **Taste art direction (Prompt 2).** Business classified as software
   (a resume SaaS). The print-shop look from the Look Sheet stands, so
   the pass is small: the landing top margin tightens so the hero fills
   the first screen, a red thread divider now carries the eye from the
   hero to the intake desk, and the waiting job-description cell reads as
   a ruled sheet waiting for the posting.
2. **Proof Lines generative hero (Prompt 3).** A seeded generative sheet
   behind the hero: ruled ink lines drift across the paper and one red
   thread weaves through them low. Philosophy in
   `proof-lines-philosophy.md`. Generator
   `src/lib/generative/proof-lines.ts` (seeded mulberry32 plus value
   noise, dependency-free Canvas 2D, no p5.js: the app is Next.js and the
   canvas draws with plain Canvas 2D). Component
   `src/components/ProofLinesCanvas.tsx`. Chosen seed **42**, speed 0.25,
   line count 56 desktop. Live controls (seed, speed, line count, thread
   color) at `/art/proof-lines`, not linked from the workbench.
3. **Proof sheet scroll story (Prompt 4).** A pinned Three.js + GSAP
   ScrollTrigger section below the intake desk: "How a resume becomes a
   fit". One paper proof sheet breathes slowly and morphs across three
   chapters (flat, tilt and curl while the red thread draws, settle flat
   with stitch marks), text in sync. Component
   `src/components/ProofSheetScroll.tsx`, pure state mapping
   `src/lib/scroll/story-state.ts`. The sheet never spins.
4. **Stack and fixes (Prompt 5).** Fewer lines on phones (half under
   640px) and both canvases pause off-screen and when the tab is hidden;
   no 3D spin anywhere calm; reduced motion is tiered (both canvases
   print one still frame, the story stacks all chapters in order, the
   sheet rests as the finished still); every section checked at 1440,
   768 and 390.
5. **Brand skill (Prompt 6).** `~/.agents/skills/resumefit-brand/`
   (SKILL.md plus `references/proof-lines.md` and
   `references/scroll-story.md`). Tested by building the About page
   (`src/app/about/page.tsx`) from the skill alone.

## Kept

- The headline "A resume that fits the job in front of you" (10 words).
- The red thread that draws itself once (700ms) in the arch.
- Palette, type, spacing, motion, and the six-step ruler from the Look Sheet.

## Fixes found while verifying

- The hero lines were first too dense and the seed-42 thread crossed the
  support line. Lines were calmed (fewer, paler, pulled back toward
  their own height) and the thread was pinned to the bottom band of the
  sheet (88 to 94 percent of height) by design.
- The pinned section landed off-screen: `<main class="landing">` kept an
  identity-matrix transform forever because `stage-settle` had a
  `from`-only keyframe with fill mode `both`, making it a containing
  block for fixed descendants. Fixed by changing the fill to `backwards`
  (and keeping an explicit `to { transform: none }` keyframe). Scroll
  triggers are also created 450ms after mount, after the entrance settles.
  This is a genuine fix for the whole app, not just this section.
- The sheet first rendered gray under standard material lighting. It is
  now unlit (`MeshBasicMaterial`) so the paper keeps its true color.
- The thread curve first stuck out past the sheet edges, so mid-draw it
  floated in air. Narrowed onto the sheet.

## Rework (2 Dec 2026, 17:05 redirect, fresh run)

Siva: use only the four skills kept recently, change the UI completely,
best and perfect, push the commits. Starting head `9aee236` (the round-1
wave-8 commit above). Baseline tests at that head: 75 pass / 11 files,
confirmed green before any change.

## What changed in the rework

1. **Taste art direction (Prompt 2).** Business classified as software
   (a resume SaaS). The print-shop palette and type stay, the
   composition changes completely: the headline spans the full width at
   up to 5rem with "fits" in italic thread red, over a full-bleed Proof
   Lines sheet with no wash; the tall arch becomes a wide framed
   counter panorama below the headline; the intake desk becomes the
   counter, with large serif step numerals 1 and 2; the ruler gains a
   red progress thread that fills as the work advances; the masthead
   gains an About link.
2. **Proof Lines (Prompt 3).** Seed **42 kept**. The thread band changed
   from a percentage (88 to 94 percent) to anchored to the bottom of
   the sheet (30 to 40px above the bottom edge, small weave), because
   the percentage band crossed the support line on narrow screens once
   the hero went full width. The hero band now carries 64 to 96px of
   bottom padding below the copy for the thread to live in. New test:
   the thread stays in the bottom band of the sheet.
3. **Scroll story, Scrolltide treatment (Prompt 4).** One scroll moment:
   "scrolling flies the camera down the counter as the proof sheet
   parts from the posting sheet beneath it and the red thread draws its
   route across both". New state in `story-state.ts`: `camera` (dolly
   in through chapter 1, eased back in chapter 2) and `under` (a second
   sheet, the posting in ruler tint, slides out from beneath the proof
   sheet in chapter 1 and rests behind it in chapter 2). A thin red
   route thread across the top of the section fills with scroll
   progress, and the story hands off to the sepia footer with a solid
   sepia apron, no seam. Checked at chapters 0/1/2 on desktop (1440)
   and phone (390).
4. **App screens (Prompt 5, the complete change).** Review: red margin
   rule on the sheet. Job description: the field is a ruled sheet with
   a red margin line. Analysis: the fit card leads the main column
   (ring, big number, breakdown as a ledger), skills to confirm follow
   in a ruler-tint card, the two documents rest in the rail with the
   seniority line and the next action. Suggested wording: each change is
   a proof sheet with a red stitch column, original and suggested
   either side of a vertical red thread rule, one segmented trio
   (Accept, Reject, Edit) per change. Export: the preview sheet rests
   on a sepia counter band, the download card carries a red top rule,
   the ATS checklist reads as a ledger. About: large red serif step
   numerals, from the updated brand skill.
5. **Brand skill (Prompt 6).** `~/.agents/skills/resumefit-brand/`
   updated to the new complete design (SKILL.md plus
   `references/proof-lines.md` and `references/scroll-story.md`, and a
   new Workbench screens section). Tested with the About page, which
   the new numerals and type scale carry without a JSX change.

## Fixes found while verifying

- The generative thread crossed the support line at 768 and 390 once
  the hero went full width. Fixed by anchoring the thread to the bottom
  of the sheet and giving the hero band bottom padding for it to live
  in. Verified at 390, 768 and 1440, and in the explorer.
- The scroll story's thread ends poke a few pixels past the sheet edges
  in the settled frame, because the thread sits in front of the sheet
  and perspective widens it. It reads as thread draped over the sheet
  edge, so it stays.
- Two `next start` processes were alive at once during verification;
  killed both and restarted one fresh server so no stale chunks could
  be served.

## Verification

- Vitest: 77 passed, 11 files (75 at the starting head, plus 1 test for
  the camera/parting state and 1 for the thread band).
- TypeScript `tsc --noEmit`: clean. ESLint on the changed sources: clean.
- Production build (`next build`): green. Routes: `/`, `/about`,
  `/art/proof-lines`, plus the existing API routes.
- Browser (Playwright Chromium, local production server): no console
  errors anywhere. Full workbench driven end to end with the fixture
  resume and JD (upload, review, JD, analysis with a real 58 score,
  suggested wording with a real rule-based change, accept, preview,
  ATS check passed, 1 page). Hero at 1440/768/390, scroll story at
  chapters 0/1/2 on desktop and phone, reduced motion (two stills 2s
  apart pixel-identical), About at 1440/390, explorer at 1440.
- Full-page captures show the pin spacer as blank space. That is the
  pin working as designed; the pinned experience is proven by the
  viewport chapter shots, not the full-page capture.

## Verification (round 1)

- Vitest: 75 passed, 11 files (was 64 passed, 9 files; 11 new tests for
  the generator and the scroll state mapping).
- TypeScript `tsc --noEmit`: clean. ESLint on the changed sources: clean.
- Production build (`next build`): green. Routes: `/`, `/about`,
  `/art/proof-lines`, plus the existing API routes.
- Browser (headless Chromium, local production server, SwiftShader WebGL):
  no console errors on the landing at any width. Hero at 1440/768/390,
  scroll story at chapters 1/2/3 on desktop and mobile, reduced motion
  (both canvases pixel-identical over 2s, all chapters stacked), About at
  1440/390, explorer at 1440.
- Full-page captures show the pin spacer as blank space. That is the
  pin working as designed; the pinned experience is proven by the
  viewport chapter shots, not the full-page capture.
- Em-dash scan over every changed file: 0 hits. Secret scan over every
  changed file: 0 real hits (only the `js-tokens` package name inside
  `package-lock.json`).

## Files

- `src/app/page.tsx`, `src/app/globals.css` (hero, thread divider, story
  and About styles, stage-settle fill fix)
- `src/components/ProofLinesCanvas.tsx`, `src/components/ProofSheetScroll.tsx`
- `src/lib/generative/proof-lines.ts`, `src/lib/scroll/story-state.ts`
- `src/app/art/proof-lines/page.tsx`, `src/app/about/page.tsx`
- `tests/proof-lines.test.ts`, `tests/story-state.test.ts`
- `scripts/shots.mjs`, `scripts/shots-url.mjs`, `scripts/scroll-shots.mjs`
  (local screenshot helpers, kept for the next round)
- `scripts/flow-shots.mjs`, `scripts/diff-shots.mjs`,
  `scripts/verify-shots.mjs` (rework: drive the workbench end to end in
  the browser and capture every app screen, the diff with real changes,
  reduced motion, About and the explorer)
- `docs/redesign/wave8/screenshots/` (baseline, hero, explorer, scroll
  chapters, reduced motion, final, plus `rework-before-*` and
  `rework-after-*` for this round)
- `docs/redesign/wave8/proof-lines-philosophy.md`
- `docs/redesign/wave8/rework-plan.md` (rework plan, written before the
  first edit)
- `package.json`, `package-lock.json` (added `three`, `gsap`,
  `@types/three` as a dev dependency)

## Caveats

- The Taste Skill's own gate scripts (`gate.mjs`, `consistency.mjs`) were
  not run: they are built for static pages and a Claude Code hook
  environment, and this round follows the video's six prompts in the
  Next.js stack instead. Verification above is the Playwright evidence
  in `docs/redesign/wave8/screenshots/`.
- The dev server's CSS hot reload missed two edits during the round (the
  explorer rules, then the scroll-story rules). Both were caught by
  probing the served stylesheet and fixed by restarting the server. Final
  verification ran against the production build, not the dev server.
- The generative art uses plain Canvas 2D rather than p5.js: the skill's
  viewer template assumes a single HTML artifact, but this round works in
  the repo's own stack, and the generator stays a small dependency-free
  module that unit tests can run without a browser.
- Nothing was pushed to GitHub. The commit below is local only.
