# Wave 8 rework plan: ResumeFit (2 Dec 2026, 17:05 redirect)

Method: the video method, six prompts in order, four skills ONLY:
Taste (design-taste-frontend), Algorithmic Art, Meng To Three.js + GSAP,
Scrolltide AI Studio. Starting head 9aee236 (round-1 wave-8 commit).
Baseline tests: 75 pass / 11 files, confirmed green before any change.

## Taste classification (prompt 2)

Kind: software (a resume SaaS). Page type software. One section per
screen, hero alone on the first screen, equal edges, the real product UI
(the intake desk) shown as live HTML. Palette stays the print shop's own
(paper/ink/thread red from the Look Sheet); the four skills decide the
composition, not the colours.

## The complete change

### Landing hero (was: headline left, tall arch right)
- Headline now spans the full width, larger (up to 5rem), the word
  "fits" in italic thread red. Same 10 words, same word-rise entrance.
- Proof Lines canvas goes full-bleed behind the whole hero band, no
  paper wash gradient. Seed 42 KEPT (chosen by eye in round 1).
- The tall arch becomes a wide framed counter panorama below the
  headline: one long counter, proof sheets, thread spool, steel ruler,
  ink pot, cosmos sprig, drawn in SVG. The red thread still draws
  itself once, 700ms, now across the counter.
- A full-width red thread rule under the headline leads the eye down.

### Intake desk (was: two plain cells)
- Becomes "the counter": one wide sheet, numbered steps 1 and 2 as
  large serif numerals, dropzone as a big dashed sheet, posting cell as
  a ruled waiting sheet. Same copy, same actions.

### Ruler (was: ticked strip, current step underlined)
- Steps read as a work order. A red thread line under the ruler fills
  with progress (width = step index / 5). Done steps show a red check
  in the number.

### Scroll story, Scrolltide treatment (prompt 4)
- One scroll moment: "scrolling flies the camera down the counter as
  the sheet parts and the thread draws its route".
- Camera moves: dolly in through chapter 1, ease back in chapter 2
  (new `camera` value in story-state).
- Scene parts: a second sheet (the posting, ruler tint) slides out
  from beneath the proof sheet in chapter 1 and settles behind it in
  chapter 2 (new `under` value in story-state).
- Route draws itself: the thread already draws; add a thin red
  progress thread at the top of the pinned stage that fills with
  scroll progress.
- Checkpoints on desktop (1440) and phone (390) at chapters 0/1/2.

### App screens (were: wave-7 layouts with wave-8 polish)
- Review: resume sheet gains a red margin rule; section labels sit in
  the margin on desktop. Rail becomes the next-step card.
- Job description: textarea becomes a ruled sheet with a red margin
  line; resume cell shows the file as a small proof.
- Analysis: the fit card (ring + big number) moves to the main column
  top; the breakdown becomes a ledger with hairline rows and
  right-aligned figures; evidence (resume + posting) moves to the rail
  with the seniority line at its foot.
- Suggested wording: each change becomes a full-width proof sheet with
  a left stitch column; original and suggested sit either side of a
  vertical red thread rule; Accept / Reject / Edit become one
  segmented trio per change.
- Export: preview sheet sits on a sepia counter band; ATS checklist
  becomes a ledger; downloads sit on one counter card.
- About: restyled to the new design (wide headline, red numerals,
  thread divider). Built from the updated brand skill (prompt 6 test).

### Kept, unchanged
- Headline "A resume that fits the job in front of you" (10 words).
- Red thread draws itself once (700ms).
- Every feature, all copy, section order, backend logic, stack.
- Tokens, type, spacing, motion, no em-dashes, plain human words.
- The stage-settle fix (from-only keyframe + fill backwards + explicit
  `to { transform: none }`).
- Reduced-motion tiers: canvases print one still frame, story stacks
  chapters, thread lands drawn.
- Generative generator unchanged (seed 42, speed 0.25, 56 lines).
  Explorer at /art/proof-lines keeps working.

## Files
- src/app/page.tsx (hero, desk, ruler, all app screens)
- src/app/globals.css (new layout classes; tokens untouched)
- src/components/ProofSheetScroll.tsx (camera, second sheet, progress thread)
- src/lib/scroll/story-state.ts + tests/story-state.test.ts (camera, under)
- src/app/about/page.tsx (restyle)
- docs/redesign/wave8/NOTES.md (append rework section)
- ~/.agents/skills/resumefit-brand/ (SKILL.md + references, updated)
- docs/redesign/wave8/screenshots/ (rework-before-* + rework-after-*)

## Gates
- Vitest 75+ pass, tsc clean, eslint clean on changed sources,
  next build green, screenshots 1440/768/390 + scroll checkpoints
  desktop and phone, secret scan 0 hits. Commit direct to main,
  natural message, no push.
