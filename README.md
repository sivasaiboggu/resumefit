# ResumeFit

A production-grade SaaS that tailors a resume to a job description — truthfully.

Upload a resume (PDF/DOCX) and paste a job description. ResumeFit parses the
resume into structured data, analyses the JD, scores the match with an
explainable breakdown, rewrites bullets using only facts already in the resume,
and lets you accept or reject every change in a diff view before exporting an
ATS-safe PDF and DOCX.

## The one rule

Never invent anything. The rewriter may only reword, reorder, and emphasise
facts present in the source resume. Skills the JD asks for that the resume
doesn't have are reported as gaps, and are added only if the user explicitly
confirms them.

## Flow

Upload → Review parsed data → Paste JD → Analysis (match breakdown) →
Diff review (accept / reject / edit each bullet) → Preview → Export

## Stack

Next.js (App Router) + TypeScript strict, Tailwind + shadcn/ui, Motion,
Postgres (Drizzle ORM), Redis + BullMQ, S3/R2, Playwright (PDF rendering),
`docx` (Word export), Vercel AI SDK with structured outputs.

## Milestones

1. Repo scaffold, CI, design tokens, app shell, auth, DB schema.
2. Upload + parsing + review screen.
3. JD analysis + match report.
4. Rewrite engine + validator + diff review UI.
5. Rendering (PDF/DOCX) + ATS checker + export.
6. Landing page, onboarding, settings, privacy controls, polish, animations.
7. Hardening: security review, rate limits, error handling, observability, load test, docs, deploy config.

Work is done in gated milestones — see `AGENTS.md` for the full brief. The
build runs in Codex; each milestone stops for review before the next starts.

## Decisions

(Kept current by Codex as milestones land — trade-offs and why, here.)
