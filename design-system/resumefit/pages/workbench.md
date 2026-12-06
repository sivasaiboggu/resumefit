# Workbench screens

| Surface | Layout and state |
|---|---|
| Upload | Resume and posting share a split surface. Drag feedback and parsing status stay with the file picker. A skeleton sheet in the shape of the review screen appears while a resume is read. |
| Parsed resume | Read the parsed document with continuation and replacement controls beside it. |
| Job posting | Keep the source filename and summary beside the field. Analysis errors and progress appear beside the field. |
| Match analysis | Show the two inputs beside the score. The score sits inside a tailor green ring that draws in as the number counts up once over 400 ms. One line under the ring says what would raise the number. Keep skill confirmation and suggestion generation with the score. |
| Change review | Align original and suggested wording inside each change. Suggested changes fade in one at a time, 100 ms apart, through Framer Motion variants. Each change carries one green pin mark at the top right corner; accepting fills it, rejecting strikes the suggested text and dims the piece. Put the decision controls beneath the pair. Keep the source reference to the side. |
| Preview, export and ATS | Align the document preview and export panel. The preview stays exactly one page at every width. Announce download and ATS results independently. Distinguish coverage gaps from formatting failures. ATS checklist items check in one at a time, 100 ms apart, through Framer Motion variants. |

At 55 rem or below, rails follow their main content in document order. At 40 rem or below, paired documents and bullets stack. The step strip wraps into two rows.

Wave 11: the step strip is a measuring tape, tick marks every 8px on a tape tint strip, numbered at each of the six steps, current step marked in tailor green. Each suggested change is a fitted sheet: hairline border, original on plain cloth, suggested on tape tint. The score is a tailor green ring with the number inside. Sheets are flat: hairline borders carry the structure, no shadows. Motion answers an action only: press 150ms, stage transitions 200 to 300ms, transform and opacity only, reduced-motion fallbacks throughout, with Framer Motion variants for the two staggered sequences and the ring draw.
