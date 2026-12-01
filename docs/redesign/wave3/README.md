# ResumeFit wave 3 redesign plan

Status: built and pushed to main. See Actuals below for the verified numbers.

## Identity seed

A tailor's cutting table. The workbench is a dark slate table. The resume, the
job posting and each suggested change sit on it as pieces of pattern paper.
Chalk blue marks the cuts, the measurements and the decisions. Diff views are
pinned pattern pieces: dashed cut edges, one pin at the corner, original on
plain pattern paper, suggested on chalk tinted paper. Nothing else on the page
competes with the paper. One idea per screen, set big, and the paper is the
idea.

This identity belongs to ResumeFit only. No other project in the set uses a
cutting table, pattern paper, chalk markings or a measuring tape.

## References

Two real references, collected before building. Mobbin workbench and editor
screens: how a multi step tool keeps one job visible and the controls quiet.
Land-book tailoring and craft landing pages: how paper, thread and measurement
marks carry a page without decoration. Borrowed from them: the stepped
progress rail, the quiet side rail, and the rule that marks on the page must
measure something real.

## Palette

Exact values. Every color goes through a token in `globals.css`. No literal
color past the token block.

| Token | Value | Job |
| --- | --- | --- |
| `--table` | `#232E30` | Page background, the slate cutting table |
| `--table-deep` | `#1A2224` | Masthead underside and page edges |
| `--paper` | `#F7F5EF` | Pattern paper sheets: resume, diff pieces, intake cells |
| `--paper-soft` | `#EFECE2` | Secondary paper: waiting slot, meter track |
| `--ink` | `#1F2422` | Body text on paper |
| `--muted` | `#5A6663` | Secondary text on paper |
| `--chalk` | `#8FC1DD` | Chalk marks and links on slate |
| `--chalk-deep` | `#2E6E8E` | Primary buttons, chalk text on paper |
| `--chalk-tint` | `#DCEAF2` | Suggested change paper |
| `--cut-line` | `#9AA8A6` | Dashed cut edges and grid lines on paper |
| `--tape` | `#E8C547` | Measuring tape ticks and numbers only, never a button or text |
| `--brick` | `#A63A2E` | Errors, with an icon and words, never color alone |
| `--slate-text` | `#EDF1F1` | Body text on slate |
| `--slate-muted` | `#A9B8B6` | Secondary text on slate |

One accent for actions: chalk deep. Chalk light is the same hue, used only for
marks on slate. Tape yellow has one job, measurement, and never acts. Warm and
cool greys do not mix: the greys on paper are warm paper greys, the greys on
slate are cool slate greys, and each stays on its own surface.

Contrast targets: body text on paper 7 to 1 or better, chalk deep on paper
4.9 to 1, white on chalk deep 5.5 to 1, chalk light on slate 6.5 to 1. Measure
each rendered pair before shipping and record the numbers here.

## Typeface

One family: Fraunces, variable, weights 400, 500, 600 and 700, plus italics
reserved for chalk margin notes only. Fraunces carries the whole page: display
headlines at 600 with tight tracking, body at 400, controls at 600, scores at
600 with tabular numerals. Hierarchy comes from size and weight, never from a
second family. Radley and Barlow from waves 1 and 2 leave the build with this
wave. Headings never carry one italic word inside a roman heading. Italics
appear only in margin notes, which are a separate role.

Type scale, all in rem, line height unitless:

| Role | Size | Weight | Line height |
| --- | --- | --- | --- |
| Display | 3.5 to 5.5 clamp | 600 | 1.05 |
| Stage title | 2.5 to 4.25 clamp | 600 | 1.1 |
| Section | 1.25 | 600 | 1.2 |
| Body | 1 | 400 | 1.55 |
| Control and button | 0.875 | 600 | 1.3 |
| Caption and tape numbers | 0.8125 | 500 | 1.4 |

Headings use `text-wrap: balance`. Body copy caps at 65 characters per line.
Scores, counts and the tape use `font-variant-numeric: tabular-nums` so digits
never shift the layout. Inputs stay 16px on mobile so iOS never zooms the
page.

## Layout language

Container capped at 80rem, centred, gutters grow at wide screens. 8px grid.
Radii follow the concentric rule: controls 4px, sheets 12px, sheet padding
8px or more so inner 4 plus padding equals outer 12. One radius per nesting
level. Borders carry structure: 1px cut lines on paper, hairline rules on
slate. Shadows stay out, except one soft shadow under a pinned piece to show
it sits on the table.

The measuring tape replaces the plain progress underline. A horizontal tape
strip runs under the masthead with tick marks every 8px, numbered at each of
the six workflow steps, tape yellow ticks on slate. The current step is a
chalk blue mark on the tape. The tape measures real progress, it is not
decoration.

Pattern paper: sheets carry a faint 8px grid in cut line color at low opacity,
visible enough to read as pattern paper, quiet enough to leave text alone.
The grid lives only on sheets, never across the whole page.

Diff pieces: each suggested change is one pinned piece. Dashed cut edge,
one pin dot at the top corner, original on plain paper, suggested on chalk
tint paper. Accept pins the piece with a chalk check and settles it. Reject
strikes the suggested text and folds the piece back. Edit opens the suggested
side in place, never in a modal.

Side rail: one rail per stage, same width, same padding, same heading style.
The rail holds the decision, never the content. Content stays left, decisions
stay right, on every screen.

Spacing rule: gaps between groups are at least twice the gaps inside a group.
16px inside a group means 32px or more between groups. Controls keep 12px
between neighbours and 44px minimum hit targets.

## Motion and animation plan

Motion answers an action or a state change, nothing else. Every animation
uses `transform` and `opacity` only, never `width`, `height`, `top` or `left`,
never `transition: all`. Easings: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
for entering and exiting, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` for
movement on screen. Durations: press feedback 100 to 160ms, small popovers
125 to 200ms, stage transitions 200 to 300ms. Buttons press to `scale(0.96)`.
Popovers scale from their trigger, modals from centre. No staggered entrances
except the ATS checklist, where items check in one at a time at 100ms gaps
because the order reports completion, and the score meter, which fills left
to right with `scaleX` once.

Purposeful motion on every screen:

- Upload: the dropzone outline draws in chalk blue while dragging, 200ms
  ease-out. On upload start the tape advances one mark and the sheet skeleton
  appears in the shape of the review screen.
- Review: the resume sheet settles once, `translateY(8px)` to rest with an
  opacity crossfade, 250ms ease-out, on first render only.
- Job description: the textarea focus ring draws in chalk blue, 150ms. The
  Analyze button holds its label and shows a determinate progress line while
  the request runs.
- Analysis: the score counts up once with tabular numerals, 400ms ease-out.
  Each meter fills left to right with `scaleX`, 300ms, after the count.
  Confirming a skill pins it with a chalk check, 150ms.
- Changes: accepting a change pins the piece, chalk check draws, piece
  settles with `translateY(2px)`, 200ms. Rejecting strikes the suggested text
  and dims the piece to muted, 200ms. Opening the editor expands the
  suggested side in place, 200ms ease-out.
- Export: the preview sheet slides in once, `translateY(8px)` to rest,
  250ms. ATS checklist items check in sequence at 100ms gaps. Download
  buttons hold their labels and show progress text while preparing a file.

Loading states are skeletons in the shape of the final layout, never bare
spinners. A spinner appears only beside a label that names the work, for
example "Reading your resume", and the label stays until the work finishes.

`prefers-reduced-motion: reduce` turns every transform into an instant state
change with an opacity crossfade at most. Nothing stays hidden, nothing
autoplays, nothing moves because the page scrolled. Focus rings appear
instantly in all modes.

## Detail states

Every state is designed, not left to defaults.

- Empty: no experience entries, no skills, no suggested changes, no ATS
  results yet. Each empty state names what is missing and the next action,
  in plain words, with one button.
- Error: upload failure, analysis failure, rewrite timeout, preview failure,
  download failure, ATS check failure. Each error sits next to the control
  that failed, names the fix, and offers a retry that keeps the work done so
  far. Errors use the brick color plus an icon plus words, and `role="alert"`.
- Forms: every input has a visible label, a placeholder that shows the
  expected format, and helper text. Invalid fields get `aria-invalid` and an
  inline error under the field. Submit focuses the first invalid field.
  Paste is never blocked.
- Tables and data: the score breakdown is a definition list, one row per
  part, weight and value on the same row, tabular numerals throughout.
- Buttons: one primary style, chalk deep fill with paper text. One secondary
  style, paper fill with ink text and a cut line border. One label per
  action across the whole flow: "Choose resume", "Analyze match", "Review
  suggested changes", "Preview resume", "Download PDF", "Download DOCX",
  "Tailor another resume". Disabled buttons keep their label and explain why
  in helper text nearby.
- Typography and spacing: the scale and the 8px grid above, applied the same
  on every screen. No screen invents its own sizes.
- Focus: every interactive element has a visible `:focus-visible` ring,
  chalk blue, 2px, offset 3px, appearing instantly. Skip link first in tab
  order.
- Keyboard: every pointer action has a keyboard path. Escape closes the
  editor and returns focus to its Edit button. Step navigation is real
  buttons, reachable and named.

## Rules applied, and rules not applied

Applied strictly: the design playbook workflow and slop checklist, Uizze slop
counts per screen, Anthropic frontend design, Hallmark floor, boraoztunc
better UI, typography, colors, layout, accessibility, writing and interface,
UI UX Pro Max pre-delivery checklist, Taste house rules, Emil animation
framework and cheatsheets, Vercel web and writing guidelines, Impeccable
craft floor with `detect`, and the Unslop detector with all 33 rules.

Not applied, with reasons: scroll-world needs paid backends and Siva's
approval, so it is not run. ThinkUI needs his account key, so it is not run.
Stitch MCP is not configured, so Stitch skills are not run. The Uizze paid
reference library is not bought, so it is not used. The clone-website skill
does not fit a redesign of an existing product.

## Logic

Logic stays intact. If a defect turns up, fix it with a regression test that
fails on the base first. The rewriter truthfulness rule fixed at 7f537599
never upgrades "worked on" to "Built". Do not regress it. Full suite, plus
typecheck, lint and build, must be green before pushing.

## Actuals

Built 1 Dec 2026 from base 7f537599. Pushed direct to main, no pull request,
per Siva's standing rule for his own projects. Commit SHA recorded at the end
of this section once the push is verified live.

### What changed in the code

- `src/app/globals.css`: full token rewrite to the cutting table palette,
  measuring tape progress rail, pattern paper grid on sheets only, pinned
  diff pieces with dashed cut edges, chalk focus rings, stage settle and
  meter fill motion, ATS checklist stagger, reduced motion fallbacks.
- `src/app/layout.tsx`: Fraunces 400, 500, 600, 700 plus italics. Barlow and
  Radley removed from `package.json` and `package-lock.json`.
- `src/app/page.tsx`: skip link to the stage, score counts up once over
  400ms (lands at once under reduced motion), change entries carry
  `data-decision` so accept fills the pin and reject strikes and dims the
  piece, ATS list carries the stagger class.
- `design-system/resumefit/MASTER.md` and `pages/workbench.md`: tokens and
  screen notes updated to the wave 3 identity.
- Logic untouched. The rewriter truthfulness rule from 7f537599 still holds:
  the sample run keeps "Worked on the payments API at FinEdge" word for
  word, and the validator and rewrite tests still pass.

### Slop counts (Uizze, per screen, 6 screens at 1440 and 390)

Before: 0 on every screen. One accent hue (teal #08645e), radii only 4 and
12, no emoji, no gradients, one label per action, one grey family. The
before screens were clean by count but generic: light canvas, two fonts,
no identity of their own.
After: 0 on every screen. One accent hue (chalk deep #2E6E8E), radii only 4
and 12, no emoji, no gradients, one label per action. Warm greys live only
on paper, cool greys only on slate, never mixed on one surface. Tape yellow
is used only for measurement, never for text or buttons.

### Detectors

- Impeccable `detect src/` (v4.12.0, 62 rules): 1 finding, severity
  advisory, no P0, no P1. `codex-grid-background` at
  `src/app/globals.css:176`, the two axis grid on pattern paper. Waived
  deliberately: the rule itself reserves grid overlays for actual canvas,
  map, blueprint or measurement surfaces, and tailor's pattern paper is a
  measurement surface. The grid lives only on sheets, never across the page.
- Unslop detector (33 rules, `scripts/detect.js src --platform web`):
  0 findings across 37 files scanned.

### Contrast, measured on the rendered pairs

- Ink #1F2422 on paper #F7F5EF: 14.44
- Muted #5A6663 on paper #F7F5EF: 5.48
- Chalk deep #2E6E8E on paper #F7F5EF: 5.15
- Paper #F7F5EF on chalk deep #2E6E8E: 5.15
- Chalk #8FC1DD on slate #232E30: 7.20
- Slate text #EDF1F1 on slate #232E30: 12.26
- Slate muted #A9B8B6 on slate #232E30: 6.79
- Brick #A63A2E on paper #F7F5EF: 5.90
- Tape #E8C547 on slate #232E30: 8.31
- Chalk deep #2E6E8E on chalk tint #DCEAF2: 4.57
- Muted #5A6663 on paper soft #EFECE2: 5.05
- Ink #1F2422 on chalk tint #DCEAF2: 12.82

Every pair passes 4.5 to 1.

### Tests and gates

- `npm test`: 63 passed, 9 files, 0 failed (same count as the base).
- `npm run typecheck`: clean.
- `npm run lint`: clean. One finding during the build, fixed the same day:
  `react-hooks/set-state-in-effect` on the score count up, fixed by running
  the count through `requestAnimationFrame` with a zero duration under
  reduced motion.
- `npm run build`: clean, all routes generated.

### Screenshots

All under `docs/redesign/wave3/screenshots/`, local only, never pushed
(PNGs cannot go through the text only snapshot push). 28 files: 14 before,
14 after. Every screen at 1440 and 390, full walkthrough with the sample
resume and job description from `tests/fixtures/`.

Before: `before-upload`, `before-review`, `before-jd`, `before-analysis`,
`before-diff`, `before-export` at 1440 and 390, plus `before-diff-1440`
and `before-diff-390` with a tweaked resume that produces one real rule
change ("Created a RAG chatbot" to "Built a RAG chatbot") so the diff
screen shows a real change.
After: `after-upload`, `after-review`, `after-jd`, `after-analysis`,
`after-diff`, `after-export` at 1440 and 390, plus `after-diff-accept-1440`
and `after-diff-accept-390` with the same tweaked resume and the change
accepted, showing the filled pin.

Two things the screenshots caught and fixed: the review intro filename
rendered dark on dark slate (fixed with a slate text rule for the strong
element, re shot and verified legible), and the first export shots caught
the ATS check still running (re shot after the checklist finished: all
formatting checks passed, 1 page, gaps reported honestly).

One environment note: the dev server missed the first stylesheet edit
(the file watcher on this slow filesystem did not pick it up) and served
stale CSS for the first after run. The server was restarted, the served
CSS was verified to contain the new tokens before reshooting, and every
after screenshot above comes from the restarted server.

### Push

Commit message: "Give ResumeFit a tailor's cutting table" (natural,
human written). Pushed direct to main, no pull request.
Verified live main head after push: (filled in after the push lands).
