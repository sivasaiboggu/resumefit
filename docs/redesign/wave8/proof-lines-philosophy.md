# Proof Lines: an algorithmic philosophy for ResumeFit

## The movement

**Proof Lines.** A proofreader's desk, remembered by a machine: ruled lines
drift across fresh paper like guides left by a careful hand, and one red
thread weaves through them, never in a hurry, never twice the same way.

## The philosophy

A proof sheet is not blank. Before any word is written, the paper already
carries order: faint ruled lines that tell the hand where to go, and the
single red thread the binder uses to hold the sheets together. Proof Lines
treats those two marks as a living system. Hundreds of thin ink lines flow
from the left edge to the right, each one following a slow field of noise,
the way a pen follows the grain of the paper. The lines never shout. They
stay pale, the color of pencil and hairline rules, so the words on the page
always win.

Through that quiet field runs the thread. It is the only line in thread red,
and it behaves differently from the rest: it bends, it loops, it crosses
lines it has already passed, the way a real thread does when it is pulled
through paper. The thread is the signature of the shop. Everything else on
the page is order; the thread is the hand that made it.

The system is seeded, so the same seed always prints the same sheet. A
proofreader keeps the same plate and pulls a new print from it; here the
seed is the plate. Change the seed and the lines settle differently, the
thread finds a new path, but the desk is the same desk. Nothing in the
system is random for its own sake. Every parameter is a real choice a
printer would make: how many lines, how fast the ink settles, how heavy
the thread.

Time moves the field slowly, the way light moves across a counter through
the morning. The lines drift, they do not dance. When nobody is looking,
when the sheet scrolls out of view, the work stops, because a press that
runs with no paper in it is only wearing itself out. On a small screen the
press runs fewer lines, because a small sheet needs fewer rules. And when
the visitor asks for stillness, the sheet is printed once and left to dry.

The craft is in the restraint. A lesser algorithm would fill the page with
color and motion until the headline could not be read. This one is built
the way a master printer builds a plate: countless small decisions about
weight, spacing and fade, refined until the result looks inevitable, until
the page feels as though it could not have been printed any other way.
The headline stays perfectly readable, because the art is the paper, not
the words.

## The conceptual seed

The quiet reference inside the algorithm is the binder's thread itself.
In bookbinding, a single thread passes through every signature and holds
the book together; pull it and the book falls apart. Here the thread
passes through every line of the field and holds the composition together.
Someone who has bound a book will feel it. Everyone else will only feel
that the page holds together.

## Parameters

- **seed**: the plate. Same seed, same sheet, every time.
- **speed**: how fast the ink settles, a slow drift from 0 to 1.
- **line count**: how many ruled lines the press pulls, fewer on small sheets.
- **thread color**: thread red by default; ink or muted for quieter sheets.

## Chosen seed

Seed **42** is embedded in the hero. It was chosen by eye from the
explorer. The thread runs in the bottom band of the sheet by design, so
no seed can put it through the headline; the seed decides the exact path
the thread takes inside that band, and the exact fall of the ruled lines.
