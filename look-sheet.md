# ResumeFit Look Sheet, Wave 11

Signature Studio Step 3, rewritten for Wave 11. This sheet governs
everything after it. If a specialist skill disagrees with it, this sheet
wins. Wave 8's print shop is the old look and the anti-reference: proof
paper, thread red and the gothic arch are gone.

## Signature Idea

This product feels like a tailor's cutting table with a fitted sheet on
it, so everything looks and moves like linen, ink, chalk and one
measuring tape.

## Color

One background, one text color, one main accent, taken from objects in
the product's world, never from a palette generator.

| Token | Value | Job |
| --- | --- | --- |
| --paper | #F6F1E4 | Page background, linen |
| --cloth | #FBF8EE | Sheets, fitted cloth |
| --ink | #23201A | Body text on linen |
| --accent | #1F4D3A | Tailor green: primary buttons, score ring, meters, chalk line, step marks |
| --accent-deep | #16382B | Primary button hover and press, footer band, fitting band |
| --muted | #6B6455 | Secondary text on linen |
| --hairline | #E3DCC8 | Borders that carry structure, meter and ring tracks |
| --tape | #EFE7CE | Tape strip, side rail, suggested change cloth, skeleton bars |
| --brass | #A97E2F | Tape end cap and pin heads only, never body text |

No violet, lavender or purple-to-blue glows. No rainbow gradients.
Every text pair passes 4.5 to 1 (accent on paper 8.5 to 1, muted on
paper 5.2 to 1, linen on accent-deep 11.4 to 1, computed from the token
values; brass on paper is 3.3 to 1, which is why brass never carries
text).

## Type

Two families: Boska for display, Satoshi for the interface, both
self-hosted as woff2 in public/fonts so the page renders the same on
this machine and on a real network. Headlines large and confident,
body comfortable, never wider than about 65 characters per line.

- Display clamp 2.75 to 5rem at 500
- Hero headline clamp(2.5rem, 4.6vw, 4rem) at 500
- Stage title clamp 2.25 to 3.75rem at 500
- Section 1.25rem at 600
- Body 1rem at 400
- Control 0.875rem at 600
- Caption 0.8125rem at 500
- Card figures 1.875rem at 500, tabular numerals

## Shape

One corner style for the whole project: sharp 2px everywhere, the
tailor's cut. One line style: 1px hairlines carry the structure, no
shadows. One icon set: lucide at 18px and 1.5 stroke, with the
documented 14px step check in the tape. Texture: linen, used in the
sheets and the tape strip only.

## Space

Airy and slow. 4px grid throughout. Landing hero rhythm: headline to
table scene to desk, 32px gaps. Rail padding 24px, rail section gaps
24px.

## Movement personality

Measured and unhurried. Exactly one personality.

- One easing curve everywhere: cubic-bezier(0.22, 1, 0.36, 1).
- Page load: hero arrives staged, headline, then support line, then
  scene.
- Press 150ms at scale 0.96. Stage settle 300ms, rise 8px. Meter fill
  300ms. Score ring draw and count up 400ms. Stagger 50ms.
- Move only position and fade, never width, height, top, left or
  margins, except the chalk line draw which moves stroke-dashoffset
  only.
- Nothing loops. Nothing bounces.
- Reduced motion is tiered, not nuked: short opacity fades, everything
  lands at its final value at once.

## The Signature Moment

The measuring tape on the landing hero: a tailor's cutting table built
in code below the headline (fitted resume sheet with chalk marks and
pins, the job posting beside it, a numbered tape across the table with
a brass end, a pin cushion). The headline rises word at a time out of
a mask, and the green chalk line draws itself once on load and settles.
At most one smaller supporting moment per page: the score ring drawing
in tailor green on the fit screen, the resume sheet itself on the
download screen, the green pin mark on each suggested change and each
fitted sheet. The About page carries the one real photograph: a tailor
measuring a mannequin, by Michael Burrows on Pexels, credited in the
footer.

## Navigation

The six-step measuring tape under the masthead: ticked every 8px,
numbered at each of the six steps, the current step underlined in
tailor green.

## Words

Plain human words, no technical or AI words on the page. Headlines
promise an outcome. Buttons start with a verb that says what happens.
No invented numbers, awards or customer counts. Error messages say
what happened and how to fix it. Empty screens point to the next step.
