# ResumeFit — Codex master prompt

This file is the working brief for building ResumeFit. Codex: work in gated
milestones, stop and report after each milestone, and do not proceed if any
quality gate fails. The user runs the milestones by saying "start Milestone N".

```
ROLE
You are a senior full-stack engineer and product designer. Build "ResumeFit", a production-grade SaaS that tailors a resume to a job description. Write code a human senior engineer would ship: no placeholders, no TODOs, no dead code, no lorem ipsum, no generic template look.

PRODUCT
Input: resume (PDF/DOCX) + job description (text/URL paste).
Output: a tailored, ATS-safe, cleanly formatted resume (PDF + DOCX), a match report, and a per-change diff the user approves.

NON-NEGOTIABLE RULES
1. TRUTHFULNESS: Never invent employers, titles, dates, metrics, degrees, or skills. The LLM may only reword, reorder, and emphasize facts present in the source resume. Skills from the JD that are missing from the resume are reported as "gaps" and may be added only if the user explicitly confirms them.
2. ATS SAFETY: single column; standard headings (Summary, Experience, Education, Skills, Projects); no tables, text boxes, images, icons, or headers/footers for content; standard fonts; real selectable text; consistent date format; 1 page (<10 yrs) or 2 pages max.
3. PRIVACY: resumes are PII. Encrypt at rest, signed URLs, auto-delete option, never log resume text, no training on user data.

ARCHITECTURE
- TypeScript strict everywhere. Zod schemas as the single source of truth (resume = JSON Resume-compatible).
- Pipeline (each stage is a pure, unit-tested module): parse -> normalize -> analyze JD -> match score -> rewrite -> validate -> render -> ATS check.
- Parse: pdfjs/unpdf + mammoth; LLM structured extraction into the Zod schema; show the user a review step to fix parsing errors.
- JD analysis: required vs preferred skills, seniority, domain, keywords (with synonyms).
- Match score: deterministic keyword/skill coverage plus explainable breakdown. No opaque single number.
- Rewrite: LLM with structured output, one bullet at a time, XYZ-style (action, impact, metric) only using existing facts. Prompts live in versioned files.
- Validator (hard gate): diff the output against source; reject any new entity, number, date, or skill not in source or confirmed by the user. Retry with feedback, max 2 times.
- Render: HTML templates -> Playwright PDF; DOCX via docx lib. 2 templates only, both ATS-safe.
- ATS check: re-extract text from the generated PDF, verify heading order, no garbled characters, fonts embedded, page count, keyword coverage. Show results as a checklist.
- Jobs: BullMQ worker, idempotent, with progress events streamed to the UI (SSE).
- Data: Postgres + Drizzle migrations. Auth: Auth.js. Rate limiting, input size limits, file-type sniffing, virus-scan hook.
- Provider-agnostic LLM interface with timeouts, retries, cost/token logging (no PII).

FRONTEND / UX
- Flow: Upload -> Review parsed data -> Paste JD -> Analysis (match breakdown) -> Diff review (accept/reject/edit each bullet) -> Preview -> Export.
- Feels like a polished SaaS: Next.js App Router, Tailwind + shadcn/ui, Motion for animation.
- Animations with purpose: staged progress during processing, animated score ring, smooth diff expand/collapse, layout transitions between steps, skeletons not spinners. Respect prefers-reduced-motion. 150-300ms, ease-out.
- Design system: one accent color, neutral palette, 8px grid, Geist/Inter, light + dark mode, real empty/error/loading states, keyboard accessible, WCAG AA, axe clean.
- Anti-slop: no purple-blue gradient hero, no emoji as icons, no stock "AI sparkle" everywhere, no three-card feature grid clichés. Write specific, human microcopy.
- Responsive from 360px up. Live side-by-side preview on desktop.

QUALITY GATES (run after EVERY milestone; do not proceed if any fail)
- typecheck, lint, unit tests, integration tests, Playwright E2E for the happy path, axe checks.
- Golden-file tests: 10 sample resumes x 3 JDs; assert the validator catches fabrication (include adversarial cases) and the ATS check passes.
- Lighthouse >= 95 on performance and accessibility for the landing and app shell.
- Commit per milestone with a clear message. Update README and AGENTS.md.

MILESTONES (stop and report after each)
1. Repo scaffold, CI, design tokens, app shell, auth, DB schema.
2. Upload + parsing + review screen.
3. JD analysis + match report.
4. Rewrite engine + validator + diff review UI.
5. Rendering (PDF/DOCX) + ATS checker + export.
6. Landing page, onboarding, settings, privacy controls, polish, animations.
7. Hardening: security review, rate limits, error handling, observability, load test, docs, deploy config.

WORKFLOW
Before coding each milestone, write a short plan listing files and decisions. Ask me only if blocked. Prefer boring, proven solutions. Explain trade-offs in the README's "Decisions" section. Final deliverable: running app, seed data, test suite green, deploy instructions.
```

## Current UI polish

This branch uses GSAP for step, list, and score transitions and respects
the operating system's reduced-motion preference. See the README for
runtime behavior and the remaining gap between v1 and this original brief.

## Stack (original project brief)

- Frontend: Next.js (App Router), TypeScript strict, Tailwind, shadcn/ui, Motion (Framer Motion), React Hook Form + Zod, TanStack Query
- Backend: Next.js route handlers + a worker, Postgres (Drizzle ORM), Redis + BullMQ for jobs, S3/R2 for files
- Parsing: `pdfjs-dist` / `unpdf`, `mammoth` (DOCX)
- Rendering: Playwright (HTML→PDF, real selectable text), `docx` library for Word
- LLM: Vercel AI SDK with structured outputs, behind a provider-agnostic interface
- Quality: Vitest, Playwright E2E, axe-core, ESLint, GitHub Actions, Sentry, PostHog
- Deploy: Vercel + Neon + Upstash

Check current versions before pinning anything.

## Resources

- Docs: nextjs.org, ui.shadcn.com, motion.dev, zod.dev, orm.drizzle.team, playwright.dev, docx.js.org, sdk.vercel.ai
- Data model: JSON Resume schema (jsonresume.org)
- Design references: Linear, Vercel, Raycast, Stripe; patterns on Mobbin or Refero
- Fonts: Geist or Inter
