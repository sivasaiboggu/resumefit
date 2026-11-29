# ResumeFit

A SaaS that tailors a resume to a job description, truthfully.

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

## Run it (under 5 minutes)

```bash
npm install
cp .env.example .env   # optional: set GROQ_API_KEY for the LLM rewrite path
npm run dev            # http://localhost:3000
```

Tests and the end to end smoke test:

```bash
npm test               # Vitest unit tests
npx tsc --noEmit       # TypeScript
npm run lint           # ESLint
npx playwright install chromium  # required for PDF export and PDF tests
npm run build && npm run start
```

With `REDIS_URL` set, start the worker too: `npm run worker`. Without it,
jobs run in-process (see Decisions).

## Stack (v1, as built)

Next.js 16 (App Router) + TypeScript strict, Tailwind 4, GSAP,
Drizzle ORM, BullMQ with an in-process fallback, Playwright (PDF rendering),
`docx` (Word export), pdfjs-dist + mammoth (parsing), Zod (schemas),
Vitest (tests). Groq `openai/gpt-oss-20b` is the default LLM, behind a
provider-agnostic interface in `src/lib/llm/`.

## How the score works

The match score is deterministic. There is no model call and no hidden
weighting.

```
score = 0.45 * required-skill coverage
      + 0.25 * preferred-skill coverage
      + 0.20 * keyword coverage
      + 0.10 * seniority match
```

Each part is 0 to 100 and is shown in the breakdown. Required and preferred
skills come from the JD analysis (section aware, with a synonym map in
`src/lib/jd/skills.ts`). Seniority is 100 for an exact band match, 60 for one
band away, 30 otherwise; a JD with no stated seniority scores 100 there.

## Decisions

- **SQLite at runtime.** Local dev uses a SQLite file
  at `data/resumefit.db` through Drizzle (`drizzle-orm/libsql`), so the app
  runs today with no hosted database. The production schema lives alongside
  it in `src/lib/db/schema.pg.ts`. The app has no Postgres runtime wiring. The database only holds job metadata (status,
  score, engine). Resume payloads live as JSON files under `data/sessions/`.
- **In-process queue fallback.** The tailor job goes through one queue
  interface (`src/lib/jobs/queue.ts`). With `REDIS_URL` set it uses BullMQ
  and a worker (`npm run worker`, `scripts/worker.ts`). Without it, the same
  job runs in-process, in the request, and returns the result directly.
  The pipeline stages take seconds, so the in-process path is the honest
  default for local use.
- **No auth in v1.** This is a single-user local app. There is no login, no
  multi-user data, and no hosted storage. Session files are saved under `data/`. With Groq enabled, extracted
  resume text and structured resume and job details are sent to Groq. Auth.js, per-user accounts, and signed URLs are v2 work.
- **Deterministic rewriter fallback.** The app takes its key from
  `GROQ_API_KEY` and never commits or logs one. When no key is set, or the
  LLM call fails or returns malformed JSON, the pipeline uses
  the deterministic rule-based rewriter (`src/lib/rewrite/ruleRewriter.ts`):
  stronger opening verbs from a fixed map, the JD's own term for a skill
  already in the bullet, and reordering so JD-matched bullets and skills
  come first. The validator checks the resulting proposals.
- **Groq is the default LLM, with a caveat.** The provider interface
  defaults to Groq `openai/gpt-oss-20b` at 4096 max tokens, because gpt-oss
  spends tokens on reasoning first and smaller budgets return empty
  completions. Even at 4096 the model is flaky on long JSON, and free-tier
  quotas can lead to rate limiting. The adapter has a 90-second timeout.
  The fixed prompt was verified live on 29 Nov 2026: the model returned
  valid change JSON with correct source keys, and two proposals passed
  validation. Validation failures get one retry with feedback. After two
  validation failures, the pipeline keeps only the passing proposals from
  the second response. Request errors and malformed JSON go directly to
  the rule-based fallback. The review screen shows the engine used.
- **Rule-based parsing first, LLM extraction second.** The parser is
  deterministic and key-free (section headings, date ranges, skill lists).
  When a key is set, the app also tries LLM structured extraction into the
  Zod schema, but uses it only if it validates and keeps the same name.
  Either way the user reviews the parsed data before anything else happens.
- **The validator is a hard gate, not a suggestion.** Every proposed change
  (LLM, rule-based, or the user's own edit) is checked against the source
  data. Checks cover recognized numeric values and dates against the
  original bullet, known skills and degree terms, and minimum word overlap.
  This is a heuristic check. Review each suggestion for changes in meaning.
- **Local file storage in v1.** Sessions live in `data/sessions/`. S3/R2
  signed URLs, encryption at rest, and auto-delete are v2 work.
- **PDF rendering uses system fonts only.** The template uses Liberation
  Sans/Serif and makes no external requests, so Playwright renders offline
  and the PDF text stays selectable. The template targets 1 page for under
  10 years of experience; 2 pages is the hard limit the ATS check enforces.

## What v1 does not do (v2)

Auth.js login. S3/R2 file storage. Sentry and PostHog. Rate limiting beyond
the 5 MB file cap and basic input size checks. SSE progress streaming (the
rewrite is fast enough that the UI polls the session only on the BullMQ
path). Onboarding and settings. Golden-file tests (10 resumes
x 3 JDs), Playwright end to end tests, axe checks, and Lighthouse gates.
A virus-scan hook and file-type sniffing beyond the PDF/DOCX magic bytes.

## Milestones (status, 29 Nov 2026)

1. Repo scaffold, design tokens, app shell, DB schema. Done (auth deferred
   to v2, see Decisions).
2. Upload + parsing + review screen. Done.
3. JD analysis + match report. Done.
4. Rewrite engine + validator + diff review UI. Done.
5. Rendering (PDF/DOCX) + ATS checker + export. Done.
6. Landing page, workflow polish, and reduced-motion-aware GSAP transitions.
   Onboarding, settings, and privacy controls remain planned.
7. Hardening: security review, rate limits, error handling, observability,
   load test, docs, deploy config. Partly done (input limits, validator,
   secrets scan); the rest is v2.

The full brief lives in `AGENTS.md`. The Codex milestone route is dead; v1
was built directly, and this README is kept current by hand.

The original `npm run smoke` script requires a developer-local PDF that
is absent from the repository. Run the Vitest suite for the checked-in fixtures.
