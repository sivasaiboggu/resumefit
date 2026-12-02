# ResumeFit

Compare your resume with a job description, review suggested edits, and export
an ATS-safe PDF or DOCX. ResumeFit bases its suggestions on your source resume.
Confirm a missing skill only if you have it.

## Tailor a resume

1. Upload a text-based PDF or DOCX up to 5 MB.
2. Review the details ResumeFit read. If anything needs correcting, update the
   original file and upload it again.
3. Paste the job description and review the match score and skill gaps.
4. Accept, reject, or edit each suggestion. Unreviewed suggestions keep their
   original wording.
5. Preview the resume, review the ATS checklist, and download a PDF or DOCX.

## Run locally

```bash
npm ci
npx playwright install chromium
npm run dev
```

Open [ResumeFit](http://localhost:3000). To enable Groq, copy `.env.example`
to `.env` and set `GROQ_API_KEY`. To use BullMQ, set `REDIS_URL` and run
`npm run worker` in another terminal. The default queue runs in the app
process.

ResumeFit stores sessions under `data/sessions/` on the machine running the
app. With Groq enabled, ResumeFit sends extracted resume text, structured
resume data, and job details to Groq. This version supports one local user.

## Verify your changes

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Install Playwright Chromium before running the PDF tests or using PDF export.
Use `npm run start` to serve the production build. Run `npm run smoke` to
exercise the pipeline using the checked-in fixtures and in-memory exports.

## How ResumeFit calculates the score

ResumeFit calculates the match without a model call. Each component ranges
from 0 to 100.

```text
score = 0.45 * required-skill coverage
      + 0.25 * preferred-skill coverage
      + 0.20 * keyword coverage
      + 0.10 * seniority match
```

The job description analyzer uses sections and the synonym map in
`src/lib/jd/skills.ts` to identify required and preferred skills. Seniority
scores 100 for a matching band, 60 for one band away, and 30 otherwise. If the
posting omits seniority, that component scores 100.

## Decisions

- **Parse before rewriting.** pdfjs-dist reads PDFs and Mammoth reads DOCX
  files. The parser uses section headings, date ranges, and skill lists.
  With Groq enabled, ResumeFit also attempts structured extraction and uses
  its result if it passes the Zod schema and keeps the same name.
- **Keep suggestions tied to the source.** The validator checks proposed and
  accepted edits for known skills and degree terms, numeric values, dates,
  and minimum word overlap. Check each suggestion for changes in meaning.
- **Fall back to rewrite rules.** Groq uses `openai/gpt-oss-20b` with a
  4,096-token budget and a 90-second timeout. If validation fails, ResumeFit
  retries once with feedback and keeps the passing suggestions from the
  second response. When the key is absent, a request fails, or the response
  contains malformed JSON, the built-in rules can strengthen an opening
  verb, use an equivalent skill term from the posting, or surface relevant
  material. The review screen shows which method ran.
- **Keep local setup self-contained.** Drizzle stores job metadata in
  `data/resumefit.db`. Session JSON holds the resume data. The Postgres
  schema in `src/lib/db/schema.pg.ts` is reserved for future runtime wiring.
  The in-process queue returns the rewrite in the request. The BullMQ path
  uses a worker and the app polls for the result.
- **Generate selectable export text.** Playwright renders the single-column PDF
  with local system fonts, and `docx` generates the Word file. The PDF
  template targets one page for under 10 years of experience. The ATS check
  enforces a two-page maximum and checks the text it extracts from the PDF.
- **Keep motion optional.** The Next.js interface uses Tailwind and CSS for button feedback.
  Stages change immediately. Reduced motion disables button press effects.

## Project status

The upload, review, analysis, diff, preview, and export flow is implemented.
Hosted storage, authentication, encryption at rest, signed URLs,
auto-delete, onboarding, settings, and operational monitoring remain
planned. The current app enforces the upload limit and checks file
signatures. Rate limiting, virus scanning, streaming progress, golden-file
coverage, and automated browser accessibility gates remain planned.

See [AGENTS.md](AGENTS.md) for the original project brief.

The interface follows unslop by Damir Sokolovsky
([@heydamir](https://x.com/heydamir)), CC BY 4.0, kept at
https://github.com/heydamir/unslop. The design itself is driven by
Signature Studio, with unslop as the final cleanup pass only.
