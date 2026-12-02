# ResumeFit wave 7 redesign record

Status: built and verified locally. Committed locally, not pushed; the
redesign push waits until the wave-6 push lands. No pull request, per
Siva's standing rule for his own projects. Base is the local wave-6
commit 763cec9 (parent 4d2134bb is the live remote head).

## Direction

Wave 6 built the print shop hero and the proof figures. Wave 7 is the
Signature Studio pass over the whole workbench: keep the Look Sheet
anchors, deepen the idea everywhere instead of inventing a new look.

- Product: A workbench that tailors one resume to one job posting, then
  hands back a clean one-page document.
- Character: measured, plain, unhurried.
- World: A print shop counter in daylight, proof paper, black ink, one
  thread red, a ruler that measures real progress, a parchment arch on
  the landing page like a shop sign in a window.
- Moments: The resume proof itself, centred like a fresh proof on the
  press, on the download screen; the score ring drawing in thread red
  on the fit screen; the landing arch, one framed parchment
  illustration with the headline rising word at a time out of a mask
  and the red thread now drawing itself once on load.
- Signature: The ruler strip under the masthead, ticked every 8px and
  numbered at each of the six steps; and the single red stitch mark,
  now on each suggested change and each proof sheet.

The full Phase 0 analysis, Look Sheet, skills routing and ledger check
live in docs/analysis.md and look-sheet.md at the repo root.

## What changed

1. Words: the headline now promises the outcome instead of giving an
   instruction, "Tailor your resume to the job" to "A resume that fits
   the job in front of you", ten words, still rising word at a time out
   of a mask. The page title in layout metadata changes to match. The
   privacy note stops saying "sessions", a technical word, and says
   "your work" instead. No other copy changes.
2. Hero scene: the arch gains the two small things a print shop
   counter holds that it was missing, an ink pot and a thread spool,
   drawn in the same flat ink and paper style. The red thread in the
   scene now draws itself once on load, 700ms, the second supporting
   moment on the landing page.
3. Product screens: the red stitch mark, until now only on suggested
   changes, now also marks the two proof sheets, the resume sheet on
   review and the preview sheet on export, so the one signature detail
   runs through the whole workbench. A short red thread rule, 32px by
   2px, sits under the diff decision summary.
4. Movement: the stitch mark fill now eases over 150ms instead of
   changing at once. The one easing curve, cubic-bezier(0.22, 1, 0.36,
   1), is kept exactly. Reduced motion stays tiered: the thread
   appears at once, the stitch lands at its final state.
5. README: the unslop credit line the master prompt asks for is added
   to the repo README.

What wave 7 does not do: no new sections, no new controls, no palette
or type change, no new accent, no new font, no new radius, no layout
change at any width. The wave-6 suggestions stay suggestions: the
waiting job description cell keeps its waiting note, and the analysis
rail keeps its per-skill confirm buttons, because both would change
content or controls.

## Palette and type (unchanged from wave 6)

| Token | Value | Job |
| --- | --- | --- |
| --paper | #FBF8F1 | Page background and sheets, proof paper |
| --ink | #211E1A | Body text on paper |
| --accent | #9B2C2C | Thread red: primary buttons, score ring, meters, stitch mark, step marks |
| --accent-deep | #7F2424 | Primary button hover and press, same hue one step darker |
| --muted | #6E675C | Secondary text on paper |
| --hairline | #E6DFD2 | Borders that carry structure, meter and ring tracks |
| --ruler | #F1EAD9 | Ruler strip, side rail, suggested change paper, skeleton bars |
| --sepia | #F2E9D6 | Sepia footer ground, landing chrome only |

One family: Source Serif 4, weights 400, 400 italic, 600, 600 italic.
Contrast pairs are the wave-6 measured pairs, unchanged because no
color changed: ink on paper 15.65, muted on paper 5.27, accent on
paper 7.10, paper on accent 7.10, ink on ruler 13.84, muted on ruler
4.66, accent on ruler 6.28, paper on accent deep 9.08, ink on sepia
13.75, muted on sepia 4.63, accent on sepia 6.24. Every pair passes
4.5 to 1. The arch scene carries no text.

## Motion timings

One easing curve: cubic-bezier(0.22, 1, 0.36, 1). Press 150ms at
scale 0.96. Stage settle 300ms, rise 8px. Meter fill 300ms. Score ring
draw and count up 400ms. Stagger 50ms on the diff list and the ATS
list. Headline word rise 400ms per word, 50ms stagger, ten words.
Arch settle 500ms, rise 12px, once. Thread draw 700ms, once, the red
thread in the arch scene, starting 300ms after load. Stitch fill
150ms. Reduced motion stays tiered: the stage settles as a 150ms
opacity fade, the meter lands full at once, the skeleton fades in, the
ring and count land at their final values, the headline words appear
at once, the arch stays still, the thread appears at once, the stitch
lands filled.

## Tests and gates

- Baseline (wave-6 head 763cec9, before any change): vitest 64 passed,
  9 files; typecheck clean; lint clean; build clean. Re-run in this
  session to confirm.
- After the redesign: vitest 64 passed, 9 files; typecheck clean; lint
  clean; build clean.
- The rewriter truthfulness rule from 7f537599 still holds: the sample
  run keeps "Worked on the payments API at FinEdge" word for word.
- The 1-page preview was re-verified the way waves 5 and 6 did, with
  the walkthrough and the tweaked sample resume: the education line
  reads "Bachelor of Technology in Computer Science" once at 1440,
  390 and 768, and the ATS checklist reads "All formatting checks
  passed. PDF length: 1 page." at all three widths.

## Screenshots

All under docs/redesign/wave7/screenshots/, local only, never pushed.
21 in total, the same walkthrough as wave 6 at 1440, 768 and 390:
upload, review, jd, analysis, diff, diff-accept, export at each
width. The wave-6 AFTER set is the before set for this wave. The
walkthrough script is .wave7-tmp/shots.mjs (scratch, never pushed);
it adds an explicit process.exit after the wave-6 teardown hang and
exited cleanly.

Critique notes from the shots: the ink pot reads as a small black pot
with a paper highlight at 1440 and as a small dark mark at 390, which
is right for a background detail. The spool reads as a small striped
block on the thread at both widths. The thread is fully drawn in the
finished state at every width. The stitch mark shows hollow on the
review and export sheets and on unreviewed changes, and filled red on
the accepted change. The thread rule under the diff decision summary
reads at 1440 and 390. No sideways scroll at 390. The evidence desk
keeps its tall empty paper at 1440, the wave-6 accepted state where
the desk ends level with its rail.

## Step 9 self-tests (scores out of 10)

Idea 9, Hero 9, Look 9, Movement 8, Words 9, Ease of use 9, Phone
feel 8. Nothing below 8. The seven checks all passed on the
screenshots: cover, swap, squint, five-second, memory, neighbor,
honesty. Every number on screen is real: the 58 fit score, the 71,
40, 52 and 60 percent breakdown, the ATS counts 1,234 characters, 5
of 5 headings, 1 page, 16 of 29 keywords. Full scoring notes are in
docs/analysis.md.

## Checklist (unslop, final cleanup pass after Step 9)

- Direction written and every pass follows it: yes.
- Every spacing value on the 4px scale, equal things equal sizes: yes.
  The new thread rule is 32px wide and 2px tall, on the grid.
- Icons, labels and numbers each in one aligned column: yes, icons
  unified at 18px and 1.5 stroke set once in CSS, unchanged.
- One tinted neutral ramp, three text roles, one accent with enough
  contrast: yes, palette unchanged.
- No hue gradients, gradient text, glows, colored shadows or color
  blobs: yes, apart from the ruler ticks, waived with reason in wave 5.
- No emoji left in the interface: yes, 0.
- One icon set at one size and stroke: yes, lucide at 18px and 1.5,
  with the documented 14px step check.
- Type chosen for the character, weights 400 to 600, no uppercase
  tracked labels, no italic, no negative tracking on small text: yes.
- No exclamation marks, no trailing periods on short strings, no
  greeting headline, no unverified claims: yes.
- Numbers in one format with tabular figures: yes.
- Nested radii add up: yes, arch frame outer 16, inner 12, 8px paper
  between them; the stitch mark is a 12px circle, unchanged.
- Table row states read apart: not applicable, no tables in the UI.
- Buttons share the control radius: yes, 4px.
- A hero has a real visual with at least one moment: yes, the arch
  with the drawing thread and the rising headline.
- The first screen is composed as a whole with no dead empty band: yes.
- No looping or bouncy motion, one easing curve, no animated layout
  properties: yes, the thread draws stroke-dashoffset only.
- Template check: swap "ResumeFit" for another product and the screen
  stops making sense, because the proof sheet, the ruler, the stitch
  mark and now the print shop arch belong to this workbench.

Unslop credit: this redesign follows unslop by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), CC BY 4.0, kept at
https://github.com/heydamir/unslop. Signature Studio drove this work;
unslop ran only as the final cleanup pass.

## What was not verified

- The Impeccable live scan from wave 4 was not re-run in wave 7: the
  wave-7 changes are copy, two small SVG details, one SVG animation
  and two stitch marks, and the two wave-4 findings (cream palette,
  ruler ticks) are re-audited and waived here with the same reasons.
- The built CSS was not re-checked for the wave-3 palette in this run;
  the palette tokens are unchanged from wave 4, which verified the
  built CSS contains #fbf8f1 and zero #232e30.
- The thread draw animation was verified in its finished state on the
  screenshots at all three widths, not frame by frame mid-draw. The
  keyframes are standard stroke-dashoffset CSS with the single easing
  curve, and the reduced-motion rule lands it at its final value.
