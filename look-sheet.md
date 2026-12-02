# ResumeFit Look Sheet

Signature Studio Step 3. This sheet governs everything after it. If a
specialist skill disagrees with it, this sheet wins.

## Signature Idea

This product feels like a small print shop with fresh proof sheets on
the counter, so everything looks and moves like proof paper, ink and
one red thread.

## Color

One background, one text color, one main accent, taken from objects in
the product's world, never from a palette generator.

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

No violet, lavender or purple-to-blue glows. No rainbow gradients.
Every text pair passes 4.5 to 1 (measured in docs/analysis.md).

## Type

One family only: Source Serif 4, weights 400 and 600, plus italics.
Headlines large and confident, body comfortable, never wider than
about 65 characters per line.

- Display clamp 2.75 to 5rem at 600
- Hero headline clamp(2.5rem, 4.6vw, 4rem) at 600
- Stage title clamp 2.25 to 3.75rem at 600
- Section 1.25rem at 600
- Body 1rem at 400
- Control 0.875rem at 600
- Caption 0.8125rem at 500
- Card figures 1.875rem at 600, tabular numerals

## Shape

One corner style for the whole project: control 4px, sheet 12px.
Nested radii add up (arch frame outer 16, inner 12, 8px of paper
between them). One line style: 1px hairlines carry the structure, no
shadows. One icon set: lucide at 18px and 1.5 stroke, with the
documented 14px step check in the ruler. Texture: proof paper, used
in the sheets and the sepia footer only.

## Space

Airy and slow. 4px grid throughout. Landing hero rhythm: headline to
arch to desk, 32px gaps. Rail padding 24px, rail section gaps 24px.

## Movement personality

Calm and precise. Exactly one personality.

- One easing curve everywhere: cubic-bezier(0.22, 1, 0.36, 1).
- Page load: hero arrives staged, headline, then support line, then
  scene.
- Press 150ms at scale 0.96. Stage settle 300ms, rise 8px. Meter fill
  300ms. Score ring draw and count up 400ms. Stagger 50ms.
- Move only position and fade, never width, height, top, left or
  margins, except the thread draw which moves stroke-dashoffset only.
- Nothing loops. Nothing bounces.
- Reduced motion is tiered, not nuked: short opacity fades, everything
  lands at its final value at once.

## The Signature Moment

The framed gothic arch on the landing hero: a print shop scene built
in code inside the arch (counter, fresh proof sheet, red thread, steel
ruler, ink pot, thread spool, cosmos sprig). The headline rises word
at a time out of a mask, and the red thread draws itself once on load
and settles. At most one smaller supporting moment per page: the score
ring drawing in thread red on the fit screen, the resume proof itself
on the download screen, the red stitch mark on each suggested change
and each proof sheet.

## Navigation

The six-step ruler under the masthead: ticked every 8px, numbered at
each of the six steps, the current step underlined in thread red.

## Words

Plain human words, no technical or AI words on the page. Headlines
promise an outcome. Buttons start with a verb that says what happens.
No invented numbers, awards or customer counts. Error messages say
what happened and how to fix it. Empty screens point to the next step.
