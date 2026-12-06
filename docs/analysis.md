# ResumeFit wave 7 redesign analysis

Status: built and verified locally. Committed locally, not pushed; the
redesign push waits until the wave-6 push lands. No pull request, per
Siva's standing rule for his own projects. Base is the local wave-6
commit 763cec9 (parent 4d2134bb is the live remote head).

## Phase 0. Analyse

- What it does: a workbench that tailors one resume to one job posting.
  Upload a resume, review what was read, paste the posting, see how it
  fits, accept or reject suggested wording one change at a time, then
  download a clean one-page PDF or DOCX with an ATS checklist.
- Who uses it: job seekers, mostly final-year students and recent
  graduates, tailoring a resume to one posting at a time.
- What they feel before: nervous and rushed, worried the resume will be
  skipped by a reader or a machine.
- What they want to feel after: calm and sure, knowing the resume fits
  and nothing in it was invented.
- Project type: a tool with a small landing surface, the workbench is
  the product.
- Stack: Next.js App Router, TypeScript strict, Tailwind 4, Framer
  Motion, Vitest, Playwright for rendering and screenshots.
- Tone: measured, plain, unhurried.
- Physical world: a small print shop counter in daylight. Proof paper,
  black ink, one thread red, a steel ruler that measures real progress,
  a parchment arch on the landing page like a shop sign in a window.
- Pages and screens, in order: upload (landing with hero and intake
  desk), review (resume sheet and confirm rail), job description
  (paste form), analysis (evidence desk and fit rail with the score
  ring), diff (suggested wording list and source rail), export (resume
  proof preview and download rail with ATS checklist).
- Features, content and section order stay unchanged in this wave.
  Wave 7 deepens the look, it does not add or move anything.

## Signature Studio Steps 1 to 4

### Step 2. Signature Idea (kept as written)

This product feels like a small print shop with fresh proof sheets on
the counter, so everything looks and moves like proof paper, ink and
one red thread.

Three ideas were weighed in earlier waves; the print shop is the one
that survives the swap test, because the proof sheet, the ruler and the
stitch mark belong to this workbench and to nothing else.

### Step 3. Look Sheet

Written in look-sheet.md at the repo root, from the anchors in the
resumefit prompt and the design ledger. Paper #FBF8F1, ink #211E1A,
thread red #9B2C2C, muted #6E675C, ruler #F1EAD9, sepia #F2E9D6.
Source Serif 4 only, weights 400 and 600, plus italics. Control 4px,
sheet 12px. Movement: Calm and precise. Signature Moment: the framed
gothic arch on the landing hero, a print shop scene inside, with the
headline rising word at a time out of a mask.

### Step 4. Ledger check (verified against ~/workspace/design-ledger.md)

The resumefit row already sits in the ledger and the anchors match it
exactly, so nothing changes. Distinctness holds: the red family is
shared with ai-sdr, followthrough and AuditMind, but each differs on
font, corners, movement and hero. Resumefit shares Calm and precise
with atlas, voice and leo, but differs from all three on accent,
headline font, corners and hero. Resumefit shares the framed arch hero
layout with AuditMind, but the scene (print shop counter vs open case
file), font (Source Serif 4 vs Newsreader and Libre Franklin), corners
(4 and 12 vs 8 and 12) and movement (Calm and precise vs Dramatic and
cinematic) all differ. No pair matches on 2 or more of the five checked
fields. The ledger row is unchanged by this wave.

## Phase 1. Skills routed

Driver: Signature Studio, Steps 1 to 10, in order. The Look Sheet
wins every disagreement.

- interface-design, better-ui, better-typography, better-layout: the
  product screens, which are the bulk of this tool. Used as guidance
  for the proof figures and the rails, never to override the Look Sheet.
- motion-design: the thread draw in the arch scene, one new movement
  in the single Calm and precise personality.
- hallmark: a gate only, for the editorial proof-sheet character.
- impeccable: a gate only, run before the commit.
- unslop: ONLY the final cleanup pass after Step 9, and it must not
  change the Signature Idea. Credit to Damir Sokolovsky with a link to
  github.com/heydamir/unslop in the repo README.

No paid or unconfigured tools. No generated images. No stock photos:
the arch scene is built in code, and the resume proof stays the visual
everywhere else.

## Phase 2. Images

None. The Look Sheet calls for a drawn scene, not a photograph, and
the wave-6 arch is built in code. No asset files are added, so there
is no binary that would need a real git push from Siva's machine.

## What wave 7 changes (deepen, do not replace)

Wave 6 built the hero arch and the proof figures. Wave 7 finishes the
Signature Studio pass over the whole workbench:

1. Words: the headline now promises the outcome instead of giving an
   instruction. "Tailor your resume to the job" becomes "A resume that
   fits the job in front of you", ten words, still rising word at a
   time out of a mask. The page title in layout metadata changes to
   match. The privacy note and the footer stop saying "sessions", a
   technical word, and say "your work" instead. No other copy changes.
2. Hero scene: the arch gains the two small things a print shop
   counter holds that it was missing, an ink pot and a thread spool,
   drawn in the same flat ink and paper style. The red thread in the
   scene now draws itself once on load, 700ms, the second supporting
   moment on the landing page.
3. Product screens: the red stitch mark, until now only on suggested
   changes, now also marks the two proof sheets, the resume sheet on
   review and the preview sheet on export, so the one signature detail
   runs through the whole workbench. A short red thread rule sits under
   the diff decision summary. Nothing else moves.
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

## Motion timings (one curve, kept exactly)

One easing curve: cubic-bezier(0.22, 1, 0.36, 1). Press 150ms at
scale 0.96. Stage settle 300ms, rise 8px. Meter fill 300ms. Score ring
draw and count up 400ms. Stagger 50ms on the diff list and the ATS
list. Headline word rise 400ms per word, 50ms stagger, ten words.
Arch settle 500ms, rise 12px, once. Thread draw 700ms, once, the red
thread in the arch scene. Stitch fill 150ms. Reduced motion stays
tiered: the stage settles as a 150ms opacity fade, the meter lands
full at once, the skeleton fades in, the ring and count land at their
final values, the headline words appear at once, the arch stays still,
the thread appears at once, the stitch lands filled.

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
  passed. PDF length: 1 page." at all three widths. The walkthrough
  script exited cleanly this time (an explicit process.exit was added
  after the wave-6 teardown hang).

## Screenshots

All under docs/redesign/wave7/screenshots/, local only, never pushed.
The wave-6 AFTER set is the before set for this wave. The wave-7 set
is the same walkthrough at 1440, 768 and 390: upload, review, jd,
analysis, diff, diff-accept, export at each width, 21 shots.

## Step 9 self-tests (scores out of 10)

Scored after the screenshots were critiqued. Anything below 8 was
fixed before the commit; nothing scored below 8 in the final pass.

- Idea: 9. The print shop survives the cover test and the swap test:
  hide the name and the proof sheet, ruler and stitch mark still say
  print shop, and no other product could wear them.
- Hero: 9. The arch scene is now a fuller counter with the thread
  drawing once on load; the headline promises the outcome.
- Look: 9. One family, one accent, one radius scale, proof figures
  read as figures on every screen.
- Movement: 8. One personality, one curve, two moments on the landing
  page and quiet feedback everywhere else. Nothing loops.
- Words: 9. Plain human words throughout; "sessions" is gone from the
  page copy; "Groq" stays because it names where the data goes.
- Ease of use: 9. The six-step ruler, the one primary button per
  screen and the 44px targets are unchanged.
- Phone feel: 8. The hero stacks, the arch caps at 20rem, the desk
  and the diff columns go single column, no sideways scroll at 390.

Seven checks from Step 9, all passed on the screenshots: cover (the
proof sheet, ruler and stitch mark name the world with the logo
hidden), swap (no other product could wear the arch, the ruler and the
stitch), squint (one clear thing per screen: headline and arch, score
ring, resume proof), five-second (headline plus "Choose resume" says
what this is and what to do), memory (the arch with the drawing
thread), neighbor (unlike grok, atlas, HireMind and the other eight on
font, accent, corners and hero), honesty (every number on screen is
real: the 58 fit score, the 71, 40, 52 and 60 percent breakdown, the
ATS counts 1,234 characters, 5 of 5 headings, 1 page, 16 of 29
keywords).

## Unslop final cleanup pass (after Step 9)

- Direction written and every pass follows it: yes.
- Every spacing value on the 4px scale, equal things equal sizes: yes.
  The new thread rule is 32px wide and 2px tall, on the grid.
- Icons, labels and numbers each in one aligned column: yes, lucide
  at 18px and 1.5 stroke, unchanged.
- One tinted neutral ramp, three text roles, one accent with enough
  contrast: yes, palette unchanged.
- No hue gradients, gradient text, glows, colored shadows or color
  blobs: yes, apart from the ruler ticks, waived with reason in wave 5.
- No emoji left in the interface: yes, 0.
- One icon set at one size and stroke: yes.
- Type chosen for the character, weights 400 to 600, no uppercase
  tracked labels, no italic, no negative tracking on small text: yes.
- No exclamation marks, no trailing periods on short strings, no
  greeting headline, no unverified claims: yes.
- Numbers in one format with tabular figures: yes.
- Nested radii add up: yes, arch frame outer 16, inner 12, 8px paper
  between them; the stitch mark is a 12px circle, unchanged.
- Buttons share the control radius: yes, 4px.
- A hero has a real visual with at least one moment: yes, the arch
  with the drawing thread and the rising headline.
- The first screen is composed as a whole with no dead empty band: yes.
- No looping or bouncy motion, one easing curve, no animated layout
  properties: yes, the thread draws stroke-dashoffset only.
- Template check: swap "ResumeFit" for another product and the screen
  stops making sense, because the proof sheet, the ruler, the stitch
  mark and the print shop arch belong to this workbench.

Unslop credit: this redesign follows unslop by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), CC BY 4.0, kept at
https://github.com/heydamir/unslop. No other design skill drove this
work; Signature Studio drove it.

## Wave 11 (5 Dec 2026): the tailor's cutting table

The print shop is retired. The new world is the tailor's table, because
the product tailors a resume the way a tailor fits a suit. Linen
#F6F1E4, cloth #FBF8EE, ink #23201A, tailor green #1F4D3A with deep
#16382B, muted #6B6455, hairline #E3DCC8, tape #EFE7CE, brass #A97E2F
for the tape end and pin heads only. Boska for display, Satoshi for the
interface, both self-hosted in public/fonts. Sharp 2px corners
everywhere. The hero is a cutting table built in code: a fitted resume
sheet with chalk marks and pins, the posting beside it, a numbered
measuring tape with a brass end across the table, a pin cushion, and a
green chalk line that draws itself once on load. The six-step tape
under the masthead replaces the ruler. The footer is a deep green band.
The About page carries the one real photograph, a tailor measuring a
mannequin by Michael Burrows on Pexels, credited in the footer. The
generative hero lines and the scroll film keep their shape and take the
new colors. Contrast computed from the tokens: accent on paper 8.5 to
1, muted on paper 5.2 to 1, linen on accent-deep 11.4 to 1; brass on
paper is 3.3 to 1, so brass never carries text. Method: Taste Skill
plus Scrolltide AI Studio, per the video method, with Impeccable
detect as the closing audit (0 findings on the changed UI files).
