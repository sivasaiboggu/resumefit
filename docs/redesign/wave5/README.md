# ResumeFit wave 5 redesign record

Status: built and verified locally. Committed locally, not pushed; the
coordinator pushes. No pull request, per Siva's standing rule for his own
projects.

## Direction

Derived from the product itself, not from a trend. Wave 4 already built
the print shop; wave 5 deepens it instead of inventing a new look.

- Product: A workbench that tailors one resume to one job posting, then
  hands back a clean one-page document.
- Character: measured, plain, unhurried.
- World: A print shop counter in daylight: proof paper, black ink, one
  thread red, a ruler that measures real progress.
- Moments: The resume proof itself, centred like a fresh proof on the
  press, on the download screen; the score ring drawing in thread red on
  the fit screen.
- Signature: The ruler strip under the masthead, ticked every 8px and
  numbered at each of the six steps; and the single red stitch mark on
  each suggested change.

Unslop credit: this redesign follows unslop by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), CC BY 4.0, kept at
https://github.com/heydamir/unslop. No other design skill was used.

## Audit summary (unslop signs.md, before screenshots at 1440, 390 and 768)

Light slop. Wave 4 left a clean, deliberate print shop; the audit found
polish items, not a redesign, so this wave ran in polish mode: fix what
the audit found, keep the palette, type, layout and visual.

- Surfaces and color: no purple-blue gradients, no glows, no color blobs,
  no emoji. One accent (thread red #9B2C2C) on the primary action, the
  score ring and the meters. Chrome is quiet.
- Ruler ticks are a repeating-linear-gradient. Waiver KEPT with reason:
  the ticks are a measuring tool, numbered at each of the six real
  workflow steps, not decoration. The craft floor reserves repeating
  gradients for measuring tools, and the ruler is one.
- Cream paper #FBF8F1 waiver KEPT with reason: the brief pins it as
  proof paper, a deliberate material choice, not the safe warm off white
  reached for by reflex.
- Type: one family (Source Serif 4), weights 400, 500 and 600 in use.
  The 700 weight was imported and used nowhere in the UI. Italic lived
  only in an unused .margin-note class.
- Icons: lucide only, but in five sizes (14, 17, 18, 20, 26) and two
  strokes (CSS set stroke-width 2 on button icons, 1.5 on privacy and
  notice icons, lucide default 2 elsewhere).
- Spacing: mostly on the 8px grid. Two real defects: the review intro
  broke the file name mid-word because .workspace set overflow-wrap
  anywhere; and the diff screen with 0 changes showed "0 accepted,
  0 rejected", which is noise when there is nothing to count.
- Copy: plain human words, no exclamation marks, no hype, no greeting
  headline. "Groq" in the privacy note reviewed and kept: it names where
  the data goes, which the user needs to know. "ATS checklist" kept with
  the wave 4 reason.
- Components: one primary and one secondary button style, radii 4 for
  controls and 12 for sheets with the documented exceptions (2px skeleton
  lines, the round stitch mark). The field border in muted grey read
  heavy next to the hairlines.
- Layout: the hero is strong, the resume proof is the hero on the
  download screen, mobile stacks cleanly at 390 with no overflow and no
  text under 11px. Weakest screens: the analysis rail ran long as one
  unbroken panel, and the diff empty state was a bare line on an empty
  page.
- Motion: three easing curves in play, not one: CSS --ease-out
  cubic-bezier(0.23, 1, 0.32, 1), framer "easeOut" on the ring and the
  ATS list, and an unused --ease-in-out token. Stagger was 100ms, above
  the token 40 to 60ms. Stage settle was 250ms, below the token 300 to
  500ms for entrances. No transition-all, no hover scale on cards, press
  scale 0.96 on buttons only.
- Pre-existing logic defect, not slop: the education line repeated the
  degree in the review sheet and in the preview ("Bachelor of Technology
  in Computer Science in Bachelor of Technology in Computer Science",
  confirmed 2 occurrences in the rendered preview at 1440, 390 and 768).
  Fixed by the fold-in below, not by the redesign.

## What changed per pass

1. Spacing: .workspace overflow-wrap changed from anywhere to
   break-word, so a long file name moves to the next line whole instead
   of splitting mid-word. Every other spacing value was already on the
   4px grid; nothing else moved.
2. Color: palette unchanged. Paper #FBF8F1, ink #211E1A, thread red
   #9B2C2C, muted #6E675C, hairline #E6DFD2, ruler #F1EAD9, accent deep
   #7F2424. Both waivers above kept with reasons.
3. Icons: one size and one stroke. Every lucide icon is now 18px with a
   1.5 stroke, set once by `:where(svg.lucide) { stroke-width: 1.5; }`
   in globals.css; the old stroke-width 2 rule on button icons and the
   1.5 rules on privacy and notice icons are gone. The one exception is
   the 14px check that replaces a step number in the ruler: a digit-sized
   mark, not an icon in a row.
4. Copy: the "accepted, rejected" counts are hidden when there are no
   suggested changes. No other string changed.
5. Type: the unused latin-700.css import is removed from layout.tsx, so
   the UI now loads only weights 400 and 600 (plus their italics). The
   unused .margin-note italic class is removed from globals.css. No
   italic remains anywhere in the interface.
6. Layout: rails that hold several sections (fit, suggested wording,
   download) are now `.rail-sections`: a grid with 24px gaps and a
   hairline between sections, 24px of paper on each side of it, so the
   long rail reads as stacked proofs instead of one unbroken panel. The
   review rail is untouched. The diff empty state is now a bordered proof
   sheet (.empty-sheet) holding the message, instead of a bare line on
   an empty page. Section order and content are unchanged everywhere.
7. Details: the field border changed from solid muted to
   color-mix(in srgb, var(--ink) 28%, transparent), a quiet control edge
   next to the hairlines. Nested radii rechecked: sheets 12 with padding
   8 or more hold controls at 4, skeleton lines 2px, stitch mark a
   circle; the math holds.
8. Visuals: no generated images. The moments are the resume proof
   preview and the score ring, both built in code. No empty slots, no
   image prompts.
9. Motion: one easing curve everywhere, cubic-bezier(0.22, 1, 0.36, 1):
   the CSS --ease-out token, the framer change and ATS variants, and the
   score ring transition all use it; the unused --ease-in-out token is
   removed. Stage settle 250ms to 300ms (token entrance range 300 to
   500ms). Stagger 100ms to 50ms on the diff list and the ATS list
   (token 40 to 60ms). Ring draw and count up stay 400ms, meter fill
   300ms, press 150ms at scale 0.96. No transition-all, no looping
   motion, nothing animates width, height, top, left or margins.

## Fold-in: stop repeating the degree in the education line

Separate commit 10c97b0, cherry-picked from the unpushed wave-4
follow-up fix (commit e00897d in the wave-4 workdir, applied with
git am so the original message and author are kept). The parser copied
the whole degree into both the level and the field, so the preview
showed "Bachelor of Technology in Computer Science" twice. The fix
splits the degree on the word "in", with a BTech comma fallback, and
adds the regression test "does not repeat the degree in the education
line" in tests/parser.test.ts.

End-to-end verification: the walkthrough uploads the sample resume and
reads the education line out of the rendered preview iframe. Before the
fix it read "Bachelor of Technology in Computer Science in Bachelor of
Technology in Computer Science" (2 occurrences of the degree) at 1440,
390 and 768. After the fix it reads "Bachelor of Technology in
Computer Science" once (1 occurrence) at all three widths, and the
review sheet shows "Bachelor of Technology, Computer Science, 2023,
2027, CGPA: 8.4".

## Palette and type

| Token | Value | Job |
| --- | --- | --- |
| --paper | #FBF8F1 | Page background and sheets, proof paper |
| --ink | #211E1A | Body text on paper |
| --accent | #9B2C2C | Thread red: primary buttons, score ring, meters, stitch mark, step marks |
| --accent-deep | #7F2424 | Primary button hover and press, same hue one step darker |
| --muted | #6E675C | Secondary text on paper |
| --hairline | #E6DFD2 | Borders that carry structure, meter and ring tracks |
| --ruler | #F1EAD9 | Ruler strip, side rail, suggested change paper, skeleton bars |

One family: Source Serif 4, weights 400, 400 italic, 600, 600 italic.
Display clamp 2.75 to 5rem at 600, stage title clamp 2.25 to 3.75rem at
600, section 1.25rem at 600, body 1rem at 400, control 0.875rem at 600,
caption 0.8125rem at 500.

Contrast, measured on the rendered pairs (wave 4 numbers, palette
unchanged in wave 5, so the pairs are the same):

- Ink #211E1A on paper #FBF8F1: 15.65
- Muted #6E675C on paper #FBF8F1: 5.27
- Accent #9B2C2C on paper #FBF8F1: 7.10
- Paper #FBF8F1 on accent #9B2C2C: 7.10
- Ink #211E1A on ruler #F1EAD9: 13.84
- Muted #6E675C on ruler #F1EAD9: 4.66
- Accent #9B2C2C on ruler #F1EAD9: 6.28
- Paper #FBF8F1 on accent deep #7F2424: 9.08

Every pair passes 4.5 to 1. The field border change (ink at 28% over
paper) is a border, not text, so no text pair changes.

## Motion timings

One easing curve: cubic-bezier(0.22, 1, 0.36, 1). Press 150ms at
scale 0.96. Stage settle 300ms, rise 8px. Meter fill 300ms. Score ring
draw and count up 400ms. Stagger 50ms on the diff list and the ATS
list. Reduced motion stays tiered: the stage settle becomes a 150ms
opacity fade, the meter lands full at once, the skeleton fades in, the
ring and count land at their final values.

## Tests and gates

- Baseline (wave-4 head f8e9f5a1, before any change): vitest 63 passed,
  9 files; typecheck clean; lint clean; build clean.
- After the fold-in and the redesign: vitest 64 passed, 9 files (the
  extra test is the fold-in regression test); typecheck clean; lint
  clean; build clean.
- The rewriter truthfulness rule from 7f537599 still holds: the sample
  run keeps "Worked on the payments API at FinEdge" word for word.

## Screenshots

All under docs/redesign/wave5/screenshots/, local only, never pushed.
57 in total: 18 before, 18 after, and 21 after-change (the
after-change run adds the diff-accept state at all three widths).
Every screen at 1440 and 390, plus 768 where the layout changes
(review, analysis, diff and export), full walkthrough with the
sample resume and job description from tests/fixtures/. The
walkthrough uses a tweaked copy of the sample resume whose project
highlight starts "Created a RAG chatbot", so the rule rewriter
produces one real change on the diff screen ("Created a RAG chatbot"
to "Built a RAG chatbot") and the accept state is shot too.

Before: before-upload, before-review, before-jd, before-analysis,
before-diff, before-export at 1440, 390 and 768 (jd and upload at 768
were shot for completeness; the layout changes at 768 are on review,
analysis, diff and export).
After: the same set, same walkthrough, same tweaked resume.

The before run confirmed the degree duplication in the rendered preview
at all three widths. The after run confirms the degree appears once and
the ATS checklist still reads "All formatting checks passed. PDF
length: 1 page." at 1440, 390 and 768, so the preview stays exactly one
page at every width.

## Checklist (unslop)

- Direction written and every pass follows it: yes.
- Every spacing value on the 4px scale, equal things equal sizes: yes.
- Icons, labels and numbers each in one aligned column: yes, icons
  unified at 18px and 1.5 stroke.
- One tinted neutral ramp, three text roles, one accent with enough
  contrast: yes.
- No hue gradients, gradient text, glows, colored shadows or color
  blobs: yes, apart from the ruler ticks, waived with reason above.
- No emoji left in the interface: yes, 0.
- One icon set at one size and stroke: yes, lucide at 18px and 1.5,
  with the documented 14px step check.
- Type chosen for the character, weights 400 to 600, no uppercase
  tracked labels, no italic, no negative tracking on small text: yes.
- No exclamation marks, no trailing periods on short strings, no
  greeting headline, no unverified claims: yes.
- Numbers in one format with tabular figures: yes.
- Nested radii add up: yes.
- Table row states read apart: not applicable, no tables in the UI.
- Buttons share the control radius: yes, 4px.
- A hero has a real visual or a product preview with at least one
  moment: yes, the resume proof on the download screen and the score
  ring on the fit screen.
- The first screen is composed as a whole with no dead empty band: yes.
- No looping or bouncy motion, one easing curve, no animated layout
  properties: yes.
- Template check: swap "ResumeFit" for another product and the screen
  stops making sense, because the proof sheet, the ruler and the stitch
  mark belong to this workbench. The analysis screen still leaves paper
  under the short evidence desk while the rail runs long; that is empty
  proof paper next to the decision rail, and it is accepted rather than
  filled with decoration.

## Scrolltide direction (1 Dec 2026, assessed, not forced)

Siva shared the scrolltide.co hero templates and asked for that
language. Assessment, recorded plainly: the print shop already
speaks the botanical template's language, cream editorial paper,
large serif display type, thread red, quiet chrome, so there was
nothing to add without redoing finished work. Two parts do not fit
what is built. A scenic photographic hero background has no slot in
this workbench: the first screen is the upload desk, and the resume
proof itself is the visual. And a red italic script accent would
break the unslop type rule that keeps italic out of the interface,
the rule this wave applied when it removed the last italic class.
Unslop stays the authority, so no scrolltide change was made and no
empty slot was left on the page, because the app has no hero image
slot.

If a landing hero is ever built for ResumeFit, the scene to generate
is: a print shop counter in morning daylight, a fresh one-page
resume proof centred on cream paper, a red thread and a steel ruler
beside it, a small sprig of pink cosmos flowers at the edge of the
counter, soft natural light, editorial photograph, muted cream and
ink palette with one thread red accent, calm empty space in the
upper half for a headline, no text, no letters, no logos, no UI,
16:9. Any image service that can generate a photo-style hero can
make it; save it as docs/redesign/wave5/hero-print-shop.webp.

## What was not verified

- The Impeccable live scan from wave 4 was not re-run in wave 5: the
  wave-5 changes are CSS and copy only, and the two wave-4 findings
  (cream palette, ruler ticks) are re-audited and waived here with the
  same reasons. If the coordinator wants a fresh live scan, it needs a
  running server and the no-sandbox Chrome wrapper from the wave-4
  record.
- The built CSS was not re-checked for the wave-3 palette in this run;
  the palette tokens are unchanged from wave 4, which verified the built
  CSS contains #fbf8f1 and zero #232e30.
- Test flakiness, recorded honestly: the full vitest suite passed
  64 of 64 on the final run, but two earlier full runs in the same
  session failed 1 and then 5 tests, all with the same Playwright
  error, "page.pdf: Protocol error (IO.read): Read failed", in the
  PDF tests in tests/parser.test.ts and tests/render.test.ts. The
  same two files pass 22 of 22 in isolation, and the failures touch
  only Chromium PDF generation under parallel load, not the changed
  CSS or copy. It is environmental flakiness, not a code failure,
  but a future run may need a retry.

## Suggestions, not changes

Bigger ideas the audit surfaced that stay out of this wave: a small
printed proof of the tailored resume could sit in the empty half of the
upload screen's job description cell once a resume is read, instead of
the waiting note; and the analysis screen could gain a second evidence
block (for example, the seniority comparison as its own proof) to fill
the paper under the desk. Both would add content, so they are
suggestions for Siva, not changes.
