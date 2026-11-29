"use client";

import { useCallback, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Pencil,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import type { Resume } from "@/lib/resume/schema";
import type { JdAnalysis } from "@/lib/jd/analyze";
import type { ScoreBreakdown } from "@/lib/score/score";
import type { RewriteOutcome } from "@/lib/rewrite/llmRewriter";
import type { AtsReport } from "@/lib/render/ats";

type Step = "upload" | "review" | "jd" | "diff" | "export";

const STEPS: Array<{ id: Step; label: string }> = [
  { id: "upload", label: "Upload" },
  { id: "review", label: "Review" },
  { id: "jd", label: "Job description" },
  { id: "diff", label: "Diff review" },
  { id: "export", label: "Export" },
];

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Request failed.");
  return data as T;
}

export default function Home() {
  const [step, setStep] = useState<Step>("upload");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [resume, setResume] = useState<Resume | null>(null);
  const [jdText, setJdText] = useState("");
  const [jd, setJd] = useState<JdAnalysis | null>(null);
  const [score, setScore] = useState<ScoreBreakdown | null>(null);
  const [rewrite, setRewrite] = useState<RewriteOutcome | null>(null);
  const [decisions, setDecisions] = useState<Record<string, { decision: "accept" | "reject" }>>({});
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [confirmedSkills, setConfirmedSkills] = useState<string[]>([]);
  const [ats, setAts] = useState<AtsReport | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const loadPreview = useCallback(async (id: string) => {
    const res = await fetch(`/api/preview?sessionId=${id}`);
    if (res.ok) setPreviewHtml(await res.text());
  }, []);

  async function handleUpload(file: File) {
    setError(null);
    setBusy("Reading your resume…");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");
      setSessionId(data.sessionId);
      setResume(data.resume);
      setFileName(file.name);
      setStep("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleAnalyze() {
    if (!sessionId) return;
    setError(null);
    setBusy("Analysing the job description…");
    try {
      const data = await postJson<{ jd: JdAnalysis; score: ScoreBreakdown }>("/api/analyze", {
        sessionId,
        jdText,
        confirmedSkills,
      });
      setJd(data.jd);
      setScore(data.score);
      setBusy("Rewriting bullets…");
      const rw = await postJson<{ status: string; rewrite?: RewriteOutcome; score?: ScoreBreakdown; jd?: JdAnalysis }>(
        "/api/rewrite",
        { sessionId },
      );
      if (rw.status === "queued") {
        // BullMQ path: poll until the rewrite lands.
        for (let i = 0; i < 30; i++) {
          await new Promise((r) => setTimeout(r, 2000));
          const s = await fetch(`/api/session/${sessionId}`).then((r) => r.json());
          if (s.rewrite) {
            setRewrite(s.rewrite);
            setScore(s.score);
            setJd(s.jd);
            break;
          }
        }
      } else if (rw.rewrite) {
        setRewrite(rw.rewrite);
      }
      setDecisions({});
      setStep("diff");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleApply() {
    if (!sessionId || !rewrite) return;
    setError(null);
    setBusy("Applying your decisions…");
    try {
      const list = rewrite.changes.map((c) => ({
        changeId: c.id,
        decision: decisions[c.id]?.decision ?? "reject",
        editedText: editing[c.id],
      }));
      const data = await postJson<{ finalResume: Resume }>("/api/apply", {
        sessionId,
        decisions: list,
        confirmedSkills,
      });
      setResume(data.finalResume);
      await loadPreview(sessionId);
      setStep("export");
      setBusy("Running the ATS check…");
      const res = await fetch(`/api/ats?sessionId=${sessionId}`);
      if (res.ok) setAts(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply decisions.");
    } finally {
      setBusy(null);
    }
  }

  const acceptedCount = rewrite?.changes.filter((c) => decisions[c.id]?.decision === "accept").length ?? 0;
  const rejectedCount = rewrite?.changes.filter((c) => decisions[c.id]?.decision === "reject").length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <header className="flex items-center justify-between border-b border-neutral-200 py-5">
        <div className="flex items-baseline gap-3">
          <span className="text-xl font-bold tracking-tight">ResumeFit</span>
          <span className="hidden text-sm text-neutral-500 sm:inline">Tailor your resume to the job. Truthfully.</span>
        </div>
        <span className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-medium text-neutral-600">
          v1 · single-user local app
        </span>
      </header>

      <nav className="mt-6 flex gap-1 overflow-x-auto" aria-label="Progress">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => i <= stepIndex && setStep(s.id)}
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm ${
              i === stepIndex
                ? "bg-neutral-900 font-medium text-white"
                : i < stepIndex
                  ? "text-neutral-700 hover:bg-neutral-100"
                  : "text-neutral-400"
            }`}
          >
            <span className="tabular-nums">{i + 1}</span> {s.label}
          </button>
        ))}
      </nav>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto" aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {busy && (
        <div className="mt-6 flex items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          {busy}
        </div>
      )}

      {step === "upload" && (
        <main className="mt-10 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight">Start with your resume.</h1>
          <p className="mt-3 text-neutral-600">
            Upload the resume you already have. ResumeFit reads it, then rewrites it for one job at a
            time — using only facts already in it. Nothing you upload leaves this machine in v1.
          </p>
          <div
            className="mt-8 cursor-pointer rounded-xl border border-dashed border-neutral-300 px-6 py-14 text-center hover:border-neutral-500"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleUpload(f);
            }}
          >
            <Upload className="mx-auto h-8 w-8 text-neutral-400" />
            <p className="mt-4 font-medium">Drop your resume here, or click to choose a file</p>
            <p className="mt-1 text-sm text-neutral-500">PDF or DOCX, up to 5 MB. Text-based files only; scanned images cannot be read.</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
            }}
          />
          <p className="mt-6 text-sm text-neutral-500">
            The one rule: ResumeFit never invents employers, titles, dates, metrics, degrees, or skills.
            Skills the job asks for that your resume does not have are reported as gaps — added only if
            you confirm them.
          </p>
        </main>
      )}

      {step === "review" && resume && (
        <main className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Check what was read.</h1>
            <p className="mt-3 text-neutral-600">
              This is what ResumeFit understood from <span className="font-medium text-neutral-900">{fileName}</span>.
              Fix anything wrong here — every later step uses this version.
            </p>
            <div className="mt-8 space-y-6">
              <section className="rounded-xl border border-neutral-200 p-5">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Basics</h2>
                <p className="mt-2 text-lg font-semibold">{resume.basics.name}</p>
                <p className="text-neutral-600">{resume.basics.title}</p>
                <p className="mt-1 text-sm text-neutral-600">
                  {[resume.basics.location, resume.basics.email, resume.basics.phone].filter(Boolean).join(" · ")}
                </p>
              </section>
              {resume.summary && (
                <section className="rounded-xl border border-neutral-200 p-5">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Summary</h2>
                  <p className="mt-2 text-sm leading-relaxed">{resume.summary}</p>
                </section>
              )}
              <section className="rounded-xl border border-neutral-200 p-5">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                  Experience · {resume.experience.length}
                </h2>
                {resume.experience.map((e, i) => (
                  <div key={i} className="mt-3 border-t border-neutral-100 pt-3 first:border-0 first:pt-0">
                    <p className="font-medium">
                      {e.position} — {e.company}
                      <span className="float-right text-sm font-normal text-neutral-500">
                        {e.startDate} – {e.endDate}
                      </span>
                    </p>
                    {e.highlights.length > 0 && (
                      <ul className="mt-1 list-disc pl-5 text-sm text-neutral-600">
                        {e.highlights.slice(0, 3).map((h, j) => (
                          <li key={j}>{h}</li>
                        ))}
                        {e.highlights.length > 3 && <li>…and {e.highlights.length - 3} more</li>}
                      </ul>
                    )}
                  </div>
                ))}
              </section>
              <section className="rounded-xl border border-neutral-200 p-5">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                  Projects · {resume.projects.length}
                </h2>
                {resume.projects.map((p, i) => (
                  <div key={i} className="mt-3 border-t border-neutral-100 pt-3 first:border-0 first:pt-0">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-sm text-neutral-600">{p.technologies.join(", ")}</p>
                    <p className="text-sm text-neutral-500">{p.highlights.length} bullet{p.highlights.length === 1 ? "" : "s"}</p>
                  </div>
                ))}
              </section>
              <section className="rounded-xl border border-neutral-200 p-5">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                  Skills · {resume.skills.length}
                </h2>
                <p className="mt-2 flex flex-wrap gap-2">
                  {resume.skills.map((s) => (
                    <span key={s} className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium">
                      {s}
                    </span>
                  ))}
                </p>
              </section>
            </div>
          </div>
          <aside className="h-fit rounded-xl border border-neutral-200 p-5 lg:sticky lg:top-6">
            <h2 className="font-semibold">Looks right?</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Parsing is automatic and not perfect. If a project or a date is wrong, fix the source file
              and re-upload — the review step exists so a bad parse never reaches the rewrite.
            </p>
            <button
              onClick={() => setStep("jd")}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Continue to the job description <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => setStep("upload")}
              className="mt-2 w-full rounded-lg border border-neutral-200 px-4 py-2.5 text-sm font-medium hover:bg-neutral-50"
            >
              Upload a different file
            </button>
          </aside>
        </main>
      )}

      {step === "jd" && (
        <main className="mt-10 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight">Paste the job description.</h1>
          <p className="mt-3 text-neutral-600">
            The full posting, as written. ResumeFit pulls out the required and preferred skills, the
            seniority, and the keywords — then scores your resume against them.
          </p>
          <textarea
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            rows={16}
            placeholder="Paste the job description here…"
            className="mt-6 w-full rounded-xl border border-neutral-300 p-4 text-sm leading-relaxed"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={handleAnalyze}
              disabled={jdText.trim().length < 50 || !!busy}
              className="flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-40"
            >
              Analyse and rewrite <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => setStep("review")}
              className="rounded-lg border border-neutral-200 px-5 py-2.5 text-sm font-medium hover:bg-neutral-50"
            >
              Back
            </button>
          </div>
          {jdText.trim().length < 50 && (
            <p className="mt-3 text-sm text-neutral-500">Paste at least a few lines of the posting to continue.</p>
          )}
        </main>
      )}

      {step === "diff" && score && jd && rewrite && (
        <main className="mt-10 grid gap-8 lg:grid-cols-[380px_1fr]">
          <div className="space-y-6">
            <section className="rounded-xl border border-neutral-200 p-5">
              <div className="flex items-end gap-3">
                <span className="text-5xl font-bold tabular-nums">{score.total}</span>
                <span className="pb-1 text-sm text-neutral-500">/ 100 match</span>
              </div>
              <p className="mt-2 text-sm text-neutral-600">Deterministic score. No model call, no hidden weighting.</p>
              <dl className="mt-4 space-y-3 text-sm">
                {[
                  ["Required skills", score.requiredSkillCoverage, "45% weight"],
                  ["Preferred skills", score.preferredSkillCoverage, "25% weight"],
                  ["Keyword coverage", score.keywordCoverage, "20% weight"],
                  ["Seniority match", score.seniorityMatch, "10% weight"],
                ].map(([label, value, weight]) => (
                  <div key={label}>
                    <div className="flex justify-between">
                      <dt className="text-neutral-700">{label}</dt>
                      <dd className="tabular-nums font-medium">
                        {value}% <span className="font-normal text-neutral-400">· {weight}</span>
                      </dd>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-neutral-100">
                      <div className="h-1.5 rounded-full bg-green-700" style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-neutral-500">
                Your experience reads as {score.resumeSeniority} level; the posting asks for{" "}
                {jd.seniority ?? "no stated seniority"}.
              </p>
            </section>

            {score.missingRequired.length > 0 && (
              <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                <h2 className="font-semibold text-amber-900">Gaps — skills the job wants that your resume does not have</h2>
                <ul className="mt-2 space-y-1.5 text-sm text-amber-900">
                  {score.missingRequired.map((s) => (
                    <li key={s} className="flex items-start justify-between gap-2">
                      <span>{s}</span>
                      <button
                        onClick={() =>
                          setConfirmedSkills((prev) =>
                            prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                          )
                        }
                        className="shrink-0 rounded-full border border-amber-300 px-2 py-0.5 text-xs font-medium"
                      >
                        {confirmedSkills.includes(s) ? "Confirmed — I have this" : "I have this skill"}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-amber-800">
                  A confirmed skill can appear in the tailored resume. Nothing is added without your say-so.
                </p>
              </section>
            )}

            {rewrite.rejected.length > 0 && (
              <section className="rounded-xl border border-red-200 bg-red-50 p-5">
                <h2 className="font-semibold text-red-900">Rejected by the validator — {rewrite.rejected.length}</h2>
                <ul className="mt-2 space-y-2 text-sm text-red-900">
                  {rewrite.rejected.map((r, i) => (
                    <li key={i}>
                      <span className="line-through opacity-70">{r.change.revised}</span>
                      <span className="block text-xs">{r.violations.join(" ")}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className="text-sm text-neutral-500">
              Rewritten with the {rewrite.engine === "llm" ? "LLM" : "deterministic rule-based"} engine
              {rewrite.engine === "rule-based" ? " (no API key set)" : ""}.
              {rewrite.reorderNotes.map((n) => ` ${n}`).join("")}
            </p>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {rewrite.changes.length} proposed {rewrite.changes.length === 1 ? "change" : "changes"}
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              Accept, reject, or edit each one. Nothing is final until you apply.
              {acceptedCount > 0 || rejectedCount > 0 ? ` ${acceptedCount} accepted, ${rejectedCount} rejected so far.` : ""}
            </p>
            <div className="mt-6 space-y-4">
              {rewrite.changes.length === 0 && (
                <p className="rounded-xl border border-neutral-200 p-5 text-sm text-neutral-600">
                  No bullet needed rewriting for this job. Your resume already says what the posting asks for,
                  in its own words.
                </p>
              )}
              {rewrite.changes.map((c) => {
                const d = decisions[c.id];
                const isEditing = editing[c.id] !== undefined;
                return (
                  <article key={c.id} className="rounded-xl border border-neutral-200 p-5">
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                      {c.section} · {c.reason}
                    </p>
                    <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium text-neutral-500">Before</p>
                        <p className="mt-1 leading-relaxed text-neutral-600">{c.original}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-neutral-500">After</p>
                        {isEditing ? (
                          <textarea
                            value={editing[c.id]}
                            onChange={(e) => setEditing((prev) => ({ ...prev, [c.id]: e.target.value }))}
                            rows={3}
                            className="mt-1 w-full rounded-lg border border-neutral-300 p-2 text-sm"
                          />
                        ) : (
                          <p className="mt-1 leading-relaxed">{c.revised}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => setDecisions((prev) => ({ ...prev, [c.id]: { decision: "accept" } }))}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                          d?.decision === "accept" ? "bg-green-700 text-white" : "border border-neutral-300 hover:bg-neutral-50"
                        }`}
                      >
                        <Check className="h-4 w-4" /> Accept
                      </button>
                      <button
                        onClick={() => setDecisions((prev) => ({ ...prev, [c.id]: { decision: "reject" } }))}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                          d?.decision === "reject" ? "bg-neutral-900 text-white" : "border border-neutral-300 hover:bg-neutral-50"
                        }`}
                      >
                        <X className="h-4 w-4" /> Reject
                      </button>
                      <button
                        onClick={() =>
                          setEditing((prev) => {
                            const next = { ...prev };
                            if (next[c.id] !== undefined) delete next[c.id];
                            else next[c.id] = c.revised;
                            return next;
                          })
                        }
                        className="flex items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
                      >
                        <Pencil className="h-4 w-4" /> {isEditing ? "Done editing" : "Edit"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={handleApply}
                disabled={!!busy}
                className="flex items-center gap-2 rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-40"
              >
                Apply {acceptedCount} accepted {acceptedCount === 1 ? "change" : "changes"} <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setStep("jd")}
                className="rounded-lg border border-neutral-200 px-5 py-2.5 text-sm font-medium hover:bg-neutral-50"
              >
                Back
              </button>
            </div>
          </div>
        </main>
      )}

      {step === "export" && resume && sessionId && (
        <main className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Your tailored resume.</h1>
            <p className="mt-3 text-neutral-600">This is the exact document the PDF and DOCX are built from.</p>
            <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
              <iframe title="Resume preview" srcDoc={previewHtml} className="h-[820px] w-full" sandbox="" />
            </div>
          </div>
          <aside className="h-fit space-y-6 lg:sticky lg:top-6">
            <section className="rounded-xl border border-neutral-200 p-5">
              <h2 className="font-semibold">Export</h2>
              <div className="mt-4 space-y-2">
                <a
                  href={`/api/export/pdf?sessionId=${sessionId}`}
                  className="flex items-center justify-center gap-2 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </a>
                <a
                  href={`/api/export/docx?sessionId=${sessionId}`}
                  className="flex items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-medium hover:bg-neutral-50"
                >
                  <FileText className="h-4 w-4" /> Download DOCX
                </a>
              </div>
            </section>
            <section className="rounded-xl border border-neutral-200 p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-4 w-4" /> ATS check
              </h2>
              {ats ? (
                <>
                  <p className="mt-2 text-sm text-neutral-600">
                    {ats.passed ? "All checks passed." : "Some checks need attention."} Checked against the PDF
                    that was just generated ({ats.pages} {ats.pages === 1 ? "page" : "pages"}).
                  </p>
                  <ul className="mt-4 space-y-3 text-sm">
                    {ats.items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        {item.passed ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        )}
                        <span>
                          <span className="font-medium">{item.label}</span>
                          <span className="block text-neutral-600">{item.detail}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-2 flex items-center gap-2 text-sm text-neutral-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Running the check…
                </p>
              )}
            </section>
            <button
              onClick={() => {
                setStep("upload");
                setResume(null);
                setSessionId(null);
                setJd(null);
                setScore(null);
                setRewrite(null);
                setJdText("");
                setAts(null);
                setPreviewHtml("");
                setDecisions({});
                setConfirmedSkills([]);
              }}
              className="w-full rounded-lg border border-neutral-200 px-4 py-2.5 text-sm font-medium hover:bg-neutral-50"
            >
              Tailor another resume
            </button>
            <details className="rounded-xl border border-neutral-200 p-5 text-sm text-neutral-600">
              <summary className="cursor-pointer font-medium text-neutral-900">How the score was worked out</summary>
              <p className="mt-2 leading-relaxed">
                Score = 0.45 × required-skill coverage + 0.25 × preferred-skill coverage + 0.20 × keyword
                coverage + 0.10 × seniority match. Each part is 0–100 and shown in the breakdown. The
                rewriter may only reword, reorder, and emphasise facts already in your resume; the
                validator rejects any new number, date, skill, or degree.
              </p>
            </details>
          </aside>
        </main>
      )}

      <footer className="mt-16 border-t border-neutral-200 pt-6 text-sm text-neutral-500">
        <p>
          ResumeFit v1. Single-user local app, no account, no file storage beyond this machine. Files
          live in <code className="rounded bg-neutral-100 px-1">data/sessions/</code>. The score formula,
          the validator rules, and the v1 trade-offs are in the README.
        </p>
      </footer>
    </div>
  );
}
