# ResumeFit wave 6 redesign record

Status: built and verified locally. Committed locally, not pushed; the
coordinator pushes. No pull request, per Siva's standing rule for his own
projects.

## Direction

Wave 5 built the print shop; wave 6 deepens it instead of inventing a new
look. The landing page finally gets its hero, and the proof figures read
like proof figures.

- Product: A workbench that tailors one resume to one job posting, then
  hands back a clean one-page document.
- Character: measured, plain, unhurried.
- World: A print shop counter in daylight, proof paper, black ink, one
  thread red, a ruler that measures real progress, a parchment arch on the
  landing page like a shop sign in a window.
- Moments: The resume proof itself, centred like a fresh proof on the
  press, on the download screen; the score ring drawing in thread red on
  the fit screen; and now the landing arch, one framed parchment
  illustration with the headline rising word at a time out of a mask.
- Signature: The ruler strip under the masthead, ticked every 8px and
  numbered at each of the six steps; and the single red stitch mark on
  each suggested change.

Unslop credit: this redesign follows unslop by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), CC BY 4.0, kept at
https://github.com/heydamir/unslop. No other design skill was used.

## Audit summary (unslop signs.md, wave-5 AFTER screenshots at 1440, 390 and 768)

Light slop, polish mode. Wave 5 is clean and deliberate; the audit found
polish items and two missing pieces, not a redesign.

- Landing (upload): still a bare door, no hero and no footer at all.
  Headline "Tailor your resume to the job" is plain and specific. The
  waiting job-description cell is mostly empty paper. A dead band of empty
  paper sits under the privacy note at 1440. No arch, no parchment scene,
  no footer chrome anywhere in the app.
- Analysis: the dead band under the short evidence desk that wave 5
  accepted is still there at 1440. The proof figures do not read as proof
  figures yet: the ring number 58 is the only bold figure, while the four
  breakdown percents (71, 40, 52, 60 percent) sit at 14px weight 500,
  right aligned, with their weight lines in muted small text under the
  label, and the 6px meters are thin red rules. The "Confirm skill"
  buttons repeat down the rail, one per skill.
- Diff: the 0-change empty state is still a near void, an empty sheet
  holding two lines with a large empty paper field below it and a short
  rail. The heading "0 suggested changes" states a count of nothing.
- Export: the proof itself is exact and strong, education reads once,
  ATS checklist reads "All formatting checks passed. PDF length: 1 page."
  The checklist numbers ("1232 characters extracted", "16 of 29 JD
  keywords", "55 percent") sit as muted inline detail text, not as bold
  tabular figures. The Download rail is good; the ATS section is the one
  that needs the card language.
- Spacing: almost everything is on the 4px grid. No stray mt-[13px]
  style values found in globals.css. The landing top margin is
  clamp(32px, 7vw, 88px), intake desk margin 32px, rail padding 24px,
  rail section gaps 24px, all consistent.
- Color: palette unchanged from wave 5, paper #FBF8F1, ink #211E1A,
  thread red #9B2C2C, muted #6E675C, hairline #E6DFD2, ruler #F1EAD9.
  No hue gradients, no glows, no color blobs, no emoji. Ruler-tick
  repeating gradient waiver and cream-paper waiver both still hold with
  the wave-5 reasons.
- Icons: lucide only, 18px at 1.5 stroke set once by :where(svg.lucide),
  with the documented 14px step check in the ruler. page.tsx repeats
  h-[18px] w-[18px] on the Accept, Reject, Edit and Download icons,
  redundant with the global rule but consistent.
- Copy: plain human words, no exclamation marks, no hype, no greeting
  headline. "Groq" in the privacy note stays, it names where the data
  goes. No footer copy exists to audit.
- Type: one family, Source Serif 4, weights 400 and 600 only. Tabular
  numerals are used on scores and counts, but the breakdown figures are
  small; the samuelbushii card language (bold tabular numerals,
  restrained color, generous white space) is the fix for the analysis and
  export figures, not a new typeface.
- Layout: six-step ruler, masthead, stage grid all hold. Weakest screens
  remain analysis (dead band) and diff empty state (void). No landing
  hero layout exists yet.
- Details: nested radii hold (sheets 12, controls 4, skeleton lines 2px,
  stitch mark a circle). The red stitch mark is the signature and is
  present in code.
- Visuals: no generated images, and none are needed except the one arch
  illustration on the landing hero, which is to be built in code
  (SVG/CSS), not generated. The resume proof stays the visual everywhere
  else.
- Motion: one easing curve everywhere, cubic-bezier(0.22, 1, 0.36, 1),
  in the CSS --ease-out token and in the framer variants in page.tsx.
  Stage settle 300ms, stagger 50ms, ring and count up 400ms, meter fill
  300ms, press 150ms at scale 0.96. No transition-all, no looping
  motion, nothing animates width, height, top, left or margins. Reduced
  motion stays tiered.
- Easing check: the curve was checked against the public easing
  references (easeOutQuint, cubic-bezier(0.22, 1, 0.36, 1), per
  easings.net and the cubic-bezier editors). Verdict: keep it exactly.
  It is the standard ease-out quint, fast away and soft landing, and no
  editor shows a better feel for this print shop. Exactly one curve
  stays.

## What changed per pass

1. Spacing: 4px grid kept. The landing hero has its own rhythm
   (headline to arch to desk, 32px gaps, desk 32px below the hero). The
   analysis dead band is balanced by stretching the evidence desk to the
   rail and resting the seniority line at the desk foot, so the sheet
   ends level with the rail instead of leaving empty paper below it. The
   diff empty sheet keeps its 24px padding and gains a second quiet line
   so it reads as a finished sheet.
2. Color: palette unchanged. Sepia editorial footer only on landing
   chrome: sepia ground #F2E9D6, ink text, muted second line, hairline
   top rule, no new accent. No new color in the app UI.
3. Icons: no change, 18px at 1.5 stroke everywhere. The global rule now
   sets the size as well as the stroke, so the redundant h-[18px]
   w-[18px] classes are removed from the Accept, Reject, Edit, Download
   and ATS icons in page.tsx. The 14px step check in the ruler keeps its
   own rule and still renders at 14px.
4. Copy: plain human words, no new claims, no exclamation marks, no
   hype. Footer copy states what ResumeFit does and where data stays:
   "ResumeFit tailors your resume to one job posting at a time. Your
   resume and the posting stay on this machine. If you enable Groq,
   ResumeFit sends it resume and job text." The diff empty state keeps
   its plain wording and adds one true line: "The preview shows the
   resume as it will download."
5. Type: no new family. Card language on the figures: breakdown percents
   are now bold tabular numerals at 30px in ink, labels at 13px muted,
   weight lines kept as quiet 12px captions, meters full width below.
   ATS counts read the same way: the first count in each checklist
   detail (1,232 characters, 5 of 5 headings, 1 page, 16 of 29 keywords)
   is a bold tabular figure at 30px with the rest of the line as its
   13px muted caption; lines with no count keep their plain detail text.
   Weights stay 400 to 600.
6. Layout: landing hero above the intake desk, asymmetric split,
   headline left on calm parchment, one framed arch illustration right,
   the visual column wider than half. Sepia footer under the landing
   stage only, bleeding to the workspace edges. Section order and every
   flow step stay.
7. Details: nested radii hold for the new arch frame (outer 16, inner
   12, 8px of paper between them, never below 4). The stitch mark and
   ruler stay untouched.
8. Visuals: the arch is one illustration built in code (inline SVG, no
   text baked in): a tall gothic arch frame on parchment, a small print
   shop scene inside (counter, fresh proof sheet, red thread, steel
   ruler, a sprig of pink cosmos at the edge), edges blended into the
   parchment ground. The resume proof stays the visual everywhere else.
   No generated images, no paid images.
9. Motion: one easing curve, cubic-bezier(0.22, 1, 0.36, 1), kept
   exactly. The headline rises word at a time out of a mask, 400ms
   entrance, 50ms stagger, six words, one entrance on load. The arch
   floats gently and settles into stillness in 500ms, no loop. Reduced
   motion: words appear at once, arch still, per the existing tiered
   reduced-motion rules.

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
| --sepia | #F2E9D6 | Sepia footer ground, landing chrome only |

One family: Source Serif 4, weights 400, 400 italic, 600, 600 italic.
Display clamp 2.75 to 5rem at 600, hero headline in the split
clamp(2.5rem, 4.6vw, 4rem) at 600, stage title clamp 2.25 to 3.75rem
at 600, section 1.25rem at 600, body 1rem at 400, control 0.875rem at
600, caption 0.8125rem at 500. Card figures 1.875rem at 600, tabular.

Contrast, measured on the rendered pairs (wave-5 pairs re-measured in
this run, unchanged; sepia pairs measured new):

- Ink #211E1A on paper #FBF8F1: 15.65
- Muted #6E675C on paper #FBF8F1: 5.27
- Accent #9B2C2C on paper #FBF8F1: 7.10
- Paper #FBF8F1 on accent #9B2C2C: 7.10
- Ink #211E1A on ruler #F1EAD9: 13.84
- Muted #6E675C on ruler #F1EAD9: 4.66
- Accent #9B2C2C on ruler #F1EAD9: 6.28
- Paper #FBF8F1 on accent deep #7F2424: 9.08
- Ink #211E1A on sepia #F2E9D6: 13.75
- Muted #6E675C on sepia #F2E9D6: 4.63
- Accent #9B2C2C on sepia #F2E9D6: 6.24

Every pair passes 4.5 to 1. The first sepia candidate (#EFE6CF) measured
muted at 4.49, just under the bar, so the ground was lightened to
#F2E9D6 before shipping. The arch illustration carries no text, so no
text pair is claimed inside it.

## Motion timings

One easing curve: cubic-bezier(0.22, 1, 0.36, 1). Press 150ms at
scale 0.96. Stage settle 300ms, rise 8px. Meter fill 300ms. Score ring
draw and count up 400ms. Stagger 50ms on the diff list and the ATS
list. Headline word rise 400ms per word, 50ms stagger, six words.
Arch settle 500ms, rise 12px, once. Reduced motion stays tiered: the
stage settles as a 150ms opacity fade, the meter lands full at once,
the skeleton fades in, the ring and count land at their final values,
the headline words appear at once and the arch stays still.

## Tests and gates

- Baseline (wave-5 head 4d2134bb, before any change): vitest 64 passed,
  9 files; typecheck clean; lint clean; build clean. Re-run in this
  session to confirm, first full run green, no flake.
- After the polish: vitest 64 passed, 9 files; typecheck clean; lint
  clean; build clean.
- The rewriter truthfulness rule from 7f537599 still holds: the sample
  run keeps "Worked on the payments API at FinEdge" word for word.
- The 1-page preview was re-verified the way wave 5 did, with the
  walkthrough and the tweaked sample resume: the education line reads
  "Bachelor of Technology in Computer Science" once at 1440, 390 and
  768, and the ATS checklist reads "All formatting checks passed. PDF
  length: 1 page." at all three widths. The check was read off the
  export screenshots themselves: the walkthrough script's console lines
  were lost when its hung process was killed after the run, but the
  screenshots show the ATS line and the preview education line at every
  width, and the script only reaches the export shot after the ATS text
  appears.

## Screenshots

All under docs/redesign/wave6/screenshots/, local only, never pushed.
22 in total: the wave-5 AFTER set of 18 (upload, review, jd, analysis,
diff, export at 1440, 390 and 768) plus the diff-accept state at all
three widths, the same walkthrough with the tweaked sample resume, plus
one extra shot of the diff 0-change empty state at 1440
(after-diff-empty-1440.png), captured with the original sample resume
because the tweaked resume produces one real change. The landing hero
is on the upload screen, shot at all three widths.

## Checklist (unslop)

- Direction written and every pass follows it: yes.
- Every spacing value on the 4px scale, equal things equal sizes: yes.
- Icons, labels and numbers each in one aligned column: yes, icons
  unified at 18px and 1.5 stroke set once in CSS, with the documented
  14px step check.
- One tinted neutral ramp, three text roles, one accent with enough
  contrast: yes, plus the sepia footer ground measured above.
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
  between them.
- Table row states read apart: not applicable, no tables in the UI.
- Buttons share the control radius: yes, 4px.
- A hero has a real visual or a product preview with at least one
  moment: yes, the arch on the landing hero, the resume proof on the
  download screen, the score ring on the fit screen.
- The first screen is composed as a whole with no dead empty band: yes,
  the hero fills the landing and the desk follows it; the analysis desk
  now ends level with its rail.
- No looping or bouncy motion, one easing curve, no animated layout
  properties: yes.
- Template check: swap "ResumeFit" for another product and the screen
  stops making sense, because the proof sheet, the ruler, the stitch
  mark and now the print shop arch belong to this workbench.

## What was not verified

- The Impeccable live scan from wave 4 was not re-run in wave 6: the
  wave-6 changes are CSS, copy and one SVG illustration, and the two
  wave-4 findings (cream palette, ruler ticks) are re-audited and waived
  here with the same reasons.
- The built CSS was not re-checked for the wave-3 palette in this run;
  the palette tokens are unchanged from wave 4, which verified the built
  CSS contains #fbf8f1 and zero #232e30.
- Test flakiness, recorded honestly: wave 5 saw Playwright PDF protocol
  errors ("page.pdf: Protocol error (IO.read): Read failed") on two
  earlier full vitest runs under parallel load. This run saw no flake:
  the baseline full run and two post-change full runs all passed 64 of
  64 first time.
- The screenshot walkthrough script hung after writing all 21 shots
  (it never printed its final lines or exited, so it was killed by
  hand). The shots themselves are complete and verified; the hang is in
  the script's teardown, not the app.

## Suggestions, not changes

Bigger ideas the audit surfaced that stay out of this wave: a small
printed proof of the tailored resume could sit in the empty half of the
upload screen's job description cell once a resume is read, instead of
the waiting note; and the analysis rail could lose its repeated
"Confirm skill" buttons to a single quieter pattern. Both would change
content or controls, so they are suggestions for Siva, not changes.

## Hero image prompt (code-built, not generated; kept for reference only)

A print shop counter in morning daylight, a fresh one-page resume proof
centred on cream paper, a red thread and a steel ruler beside it, a
small sprig of pink cosmos flowers at the edge of the counter, soft
natural light, editorial photograph, muted cream and ink palette with
one thread red accent, calm empty space in the upper half for a
headline, no text, no letters, no logos, no UI, 16:9. This is the
wave-5 recorded prompt, reused for the arch scene drawn in code.
