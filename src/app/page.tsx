"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { gsap } from "gsap";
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
  if (!res.ok) throw new Error([data.error ?? "Request failed.", ...(data.violations ?? [])].join(" "));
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
  const [openEditor, setOpenEditor] = useState<string | null>(null);
  const [confirmedSkills, setConfirmedSkills] = useState<string[]>([]);
  const [ats, setAts] = useState<AtsReport | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const stageRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef<Step>("upload");

  useEffect(() => {
    if (previousStep.current !== step) {
      stageRef.current?.querySelector<HTMLElement>("h1")?.focus();
      previousStep.current = step;
    }
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const stage = stageRef.current;
      if (!stage) return;
      gsap.from(stage, { opacity: 0, y: 8, duration: 0.24, ease: "power2.out" });
      const items = stage.querySelectorAll("[data-stagger]");
      if (items.length) gsap.from(items, { opacity: 0, y: 4, duration: 0.2, stagger: { amount: 0.1 }, ease: "power2.out" });
      const bars = stage.querySelectorAll("[data-score-bar]");
      if (bars.length) gsap.from(bars, { scaleX: 0, duration: 0.3, transformOrigin: "left center", ease: "power2.out" });
    }, stageRef);
    return () => motion.revert();
  }, [step]);

  async function loadAts(id: string) {
    const res = await fetch(`/api/ats?sessionId=${id}`);
    if (!res.ok) throw new Error("Could not run the ATS check. Try again.");
    setAts(await res.json());
  }

  async function handleUpload(file: File) {
    if (busy) return;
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
      setJdText("");
      setConfirmedSkills([]);
      setDecisions({});
      setEditing({});
      setOpenEditor(null);
      setAts(null);
      setPreviewHtml("");
      setStep("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleAnalyze() {
    if (!sessionId || busy) return;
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
      let outcome = rw.rewrite;
      if (rw.status === "queued") {
        // BullMQ path: poll until the rewrite lands.
        for (let i = 0; i < 30; i++) {
          await new Promise((r) => setTimeout(r, 2000));
          const res = await fetch(`/api/session/${sessionId}`);
          if (!res.ok) throw new Error("Could not check rewrite progress.");
          const s = await res.json();
          if (s.rewrite) {
            outcome = s.rewrite;
            setScore(s.score);
            setJd(s.jd);
            break;
          }
        }
      }
      if (!outcome) throw new Error("The rewrite is still unavailable. Try again in a moment.");
      setRewrite(outcome);
      setDecisions({});
      setEditing({});
      setOpenEditor(null);
      setStep("diff");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleApply() {
    if (!sessionId || !rewrite || busy) return;
    setError(null);
    setBusy("Applying your decisions…");
    setOpenEditor(null);
    try {
      const list = rewrite.changes.map((c) => ({
        changeId: c.id,
        decision: decisions[c.id]?.decision ?? "reject",
        editedText: editing[c.id],
      }));
      await postJson<{ finalResume: Resume }>("/api/apply", {
        sessionId,
        decisions: list,
        confirmedSkills,
      });
      const preview = await fetch(`/api/preview?sessionId=${sessionId}`);
      if (!preview.ok) throw new Error("Could not load the resume preview.");
      setPreviewHtml(await preview.text());
      setAts(null);
      setStep("export");
      setBusy("Running the ATS check…");
      await loadAts(sessionId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply decisions.");
    } finally {
      setBusy(null);
    }
  }

  const acceptedCount = rewrite?.changes.filter((c) => decisions[c.id]?.decision === "accept").length ?? 0;
  const rejectedCount = rewrite?.changes.filter((c) => decisions[c.id]?.decision === "reject").length ?? 0;

  return (
    <div className="workspace mx-auto max-w-6xl px-4 pb-12 sm:px-8">
      <header className="flex items-center justify-between border-b border-line py-5">
        <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <span className="brand-mark"><FileText size={17} aria-hidden="true" /></span>
          ResumeFit
        </div>
        {step !== "upload" && <span className="text-xs font-medium text-muted">Step {stepIndex + 1} of {STEPS.length}</span>}
      </header>

      {step !== "upload" && (
        <nav className="progress" aria-label="Progress">
          <ol>
            {STEPS.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={step === item.id ? "step" : undefined}
                  disabled={index >= stepIndex || !!busy}
                  onClick={() => setStep(item.id)}
                >
                  <span className="step-dot" aria-hidden="true">
                    {index < stepIndex ? <Check size={12} /> : index + 1}
                  </span>
                  {item.label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-line bg-neutral-50 px-4 py-3 text-sm text-ink" role="alert">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-auto" aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {busy && (
        <div className="mt-6 flex items-center gap-3 rounded-lg border border-line bg-neutral-50 px-4 py-3 text-sm text-neutral-700" role="status">
          <span className="status-dot" aria-hidden="true" />
          {busy}
        </div>
      )}

      <div ref={stageRef} className="stage" aria-busy={!!busy}>
        {step === "upload" && (
          <main className="landing">
            <div className="landing-copy">
              <h1 tabIndex={-1}>Tailor your resume<br className="hidden sm:block" /> to the job.</h1>
              <p>See where your experience matches the posting, review suggested changes, and download a resume you can send.</p>
              <ul className="landing-flow">
                <li data-stagger><FileText size={17} aria-hidden="true" /> Review the details read from your resume</li>
                <li data-stagger><Pencil size={17} aria-hidden="true" /> Approve or edit each suggested rewrite</li>
                <li data-stagger><Download size={17} aria-hidden="true" /> Export a PDF or Word document</li>
              </ul>
            </div>
            <section className="upload-panel" aria-labelledby="upload-title">
              <h2 id="upload-title">Upload your resume</h2>
              <p>Choose a text-based PDF or DOCX up to 5 MB.</p>
              <div className="dropzone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
                event.preventDefault();
                const file = event.dataTransfer.files[0];
                if (file) void handleUpload(file);
              }}>
                <span className="upload-mark"><Upload size={22} aria-hidden="true" /></span>
                <p>Drag and drop your file here</p>
                <button type="button" disabled={!!busy} onClick={() => fileRef.current?.click()} className="primary-button">
                  Choose file <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void handleUpload(file);
                }}
              />
              <p className="privacy-note"><ShieldCheck size={17} aria-hidden="true" /><span>Sessions are saved locally. If Groq is configured, resume text and job details are sent to Groq for processing.</span></p>
            </section>
          </main>
        )}

        {step === "review" && resume && (
          <main className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <h1 tabIndex={-1} className="text-3xl font-bold tracking-tight">Check what was read.</h1>
              <p className="mt-3 text-neutral-600">
                Review the details read from <span className="font-medium text-neutral-900">{fileName}</span>.
                These details are the source for your tailored resume.
              </p>
              <div className="mt-8 space-y-6">
                <section className="rounded-xl border border-neutral-200 p-5">
                  <h2 className="text-sm font-semibold text-neutral-600">Basics</h2>
                  <p className="mt-2 text-lg font-semibold">{resume.basics.name}</p>
                  <p className="text-neutral-600">{resume.basics.title}</p>
                  <p className="mt-1 text-sm text-neutral-600">
                    {[resume.basics.location, resume.basics.email, resume.basics.phone].filter(Boolean).join(" · ")}
                  </p>
                </section>
                {resume.summary && (
                  <section className="rounded-xl border border-neutral-200 p-5">
                    <h2 className="text-sm font-semibold text-neutral-600">Summary</h2>
                    <p className="mt-2 text-sm leading-relaxed">{resume.summary}</p>
                  </section>
                )}
                <section className="rounded-xl border border-neutral-200 p-5">
                  <h2 className="text-sm font-semibold text-neutral-600">
                    Experience · {resume.experience.length}
                  </h2>
                  {resume.experience.map((e, i) => (
                    <div key={i} className="mt-3 border-t border-neutral-100 pt-3 first:border-0 first:pt-0">
                      <p className="font-medium">
                        {e.position} — {e.company}
                        <span className="block text-sm font-normal text-neutral-500">
                          {e.startDate} – {e.endDate}
                        </span>
                      </p>
                      {e.highlights.length > 0 && (
                        <ul className="mt-1 list-disc pl-5 text-sm text-neutral-600">
                          {e.highlights.map((h, j) => (
                            <li key={j}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </section>
                <section className="rounded-xl border border-neutral-200 p-5">
                  <h2 className="text-sm font-semibold text-neutral-600">
                    Projects · {resume.projects.length}
                  </h2>
                  {resume.projects.map((p, i) => (
                    <div key={i} className="mt-3 border-t border-neutral-100 pt-3 first:border-0 first:pt-0">
                      <p className="font-medium">{p.name}</p>
                      <p className="text-sm text-neutral-600">{p.technologies.join(", ")}</p>
                      {p.description && <p className="text-sm text-neutral-600">{p.description}</p>}
                      <ul className="list-disc pl-5 text-sm text-neutral-600">
                        {p.highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                      </ul>
                    </div>
                  ))}
                </section>
                {resume.education.length > 0 && (
                  <section className="rounded-xl border border-line p-5">
                    <h2 className="text-sm font-semibold">Education</h2>
                    {resume.education.map((entry, index) => (
                      <div key={index} className="mt-3 border-t border-line pt-3 text-sm">
                        <p className="font-medium">{entry.institution}</p>
                        <p className="text-muted">{[entry.studyType, entry.area, entry.startDate, entry.endDate, entry.score].filter(Boolean).join(" · ")}</p>
                        {entry.courses.length > 0 && <p className="text-muted">{entry.courses.join(", ")}</p>}
                        <ul className="list-disc pl-5 text-neutral-600">
                          {entry.highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                        </ul>
                      </div>
                    ))}
                  </section>
                )}
                <section className="rounded-xl border border-neutral-200 p-5">
                  <h2 className="text-sm font-semibold text-neutral-600">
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
                If a detail is missing or incorrect, update the source document and upload it again.
              </p>
              <button
                disabled={!!busy}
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
          <main className="mx-auto mt-10 max-w-3xl rounded-2xl border border-line p-5 sm:p-8">
            <h1 tabIndex={-1} className="text-3xl font-bold tracking-tight">Paste the job description.</h1>
            <p className="mt-3 text-neutral-600">
              The full posting, as written. ResumeFit pulls out the required and preferred skills, the
              seniority, and the keywords — then scores your resume against them.
            </p>
            <label htmlFor="job-description" className="mt-6 block text-sm font-semibold">Job posting</label>
            <textarea
              id="job-description"
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={12}
              placeholder="Paste the job description here…"
              className="mt-2 w-full rounded-xl border border-neutral-300 p-4 text-sm leading-relaxed"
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
                disabled={!!busy}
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
          <main className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <aside className="space-y-5 lg:col-start-2 lg:row-start-1" aria-label="Match analysis">
              <section className="rounded-xl border border-neutral-200 p-5">
                <h2 className="font-semibold">Match score</h2>
                <div className="mt-3 flex items-end gap-3">
                  <span className="text-5xl font-bold tabular-nums">{score.total}</span>
                  <span className="pb-1 text-sm text-neutral-500">/ 100 match</span>
                </div>

                <dl className="mt-4 space-y-3 text-sm">
                  {[
                    ["Required skills", score.requiredSkillCoverage, "45% weight"],
                    ["Preferred skills", score.preferredSkillCoverage, "25% weight"],
                    ["Keyword coverage", score.keywordCoverage, "20% weight"],
                    ["Seniority match", score.seniorityMatch, "10% weight"],
                  ].map(([label, value, weight]) => (
                    <div key={label} className="grid grid-cols-[1fr_auto] gap-x-2">
                        <dt className="text-neutral-700">{label}</dt>
                        <dd className="tabular-nums font-medium">
                          {value}% <span className="font-normal text-neutral-500">· {weight}</span>
                        </dd>
                      <div className="col-span-2 mt-1 h-1.5 rounded-full bg-neutral-100" aria-hidden="true">
                        <div data-score-bar className="h-1.5 rounded-full bg-accent" style={{ width: `${value}%` }} />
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
                <section className="rounded-xl border border-line bg-neutral-50 p-5">
                  <h2 className="font-semibold text-ink">Required skills to confirm</h2>
                  <ul className="mt-2 space-y-1.5 text-sm text-ink">
                    {score.missingRequired.map((s) => (
                      <li key={s} className="flex items-start justify-between gap-2">
                        <span>{s}</span>
                        <button
                          aria-pressed={confirmedSkills.includes(s)}
                          onClick={() =>
                            setConfirmedSkills((prev) =>
                              prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                            )
                          }
                          className="shrink-0 rounded-full border border-neutral-300 px-2 py-0.5 text-xs font-medium"
                        >
                          {confirmedSkills.includes(s) ? "Confirmed — I have this" : "I have this skill"}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-muted">
                    A confirmed skill can appear in the tailored resume. Nothing is added without your say-so.
                  </p>
                </section>
              )}

              {rewrite.rejected.length > 0 && (
                <section className="rounded-xl border border-line bg-neutral-50 p-5">
                  <h2 className="font-semibold text-ink">Filtered by the validator · {rewrite.rejected.length}</h2>
                  <ul className="mt-2 space-y-2 text-sm text-ink">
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
                Rewritten with the {rewrite.engine === "llm" ? "LLM" : "deterministic rule-based"} engine.
                {rewrite.reorderNotes.map((n) => ` ${n}`).join("")}
              </p>
            </aside>

            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
              <h1 tabIndex={-1} className="text-2xl font-bold tracking-tight">
                {rewrite.changes.length} proposed {rewrite.changes.length === 1 ? "change" : "changes"}
              </h1>
              <p className="mt-2 text-sm text-neutral-600">
                Accept, reject, or edit each one. Unreviewed changes keep their original wording.
                {acceptedCount > 0 || rejectedCount > 0 ? ` ${acceptedCount} accepted, ${rejectedCount} rejected so far.` : ""}
              </p>
              <div className="mt-6 space-y-4">
                {rewrite.changes.length === 0 && (
                  <p className="rounded-xl border border-neutral-200 p-5 text-sm text-neutral-600">
                    There are no suggested bullet changes. You can continue to preview and export.
                  </p>
                )}
                {rewrite.changes.map((c) => {
                  const d = decisions[c.id];
                  const isEditing = openEditor === c.id;
                  return (
                    <article data-stagger key={c.id} className="rounded-xl border border-neutral-200 p-5">
                      <p className="text-xs font-medium text-neutral-600">
                        {c.section} · {c.reason}
                      </p>
                      <div className="diff-columns mt-3 grid gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-medium text-neutral-700">Before</p>
                          <p className="mt-1 leading-relaxed text-neutral-600">{c.original}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-neutral-700">After</p>
                          {isEditing ? (
                            <textarea
                              aria-label="Revised bullet"
                              value={editing[c.id] ?? c.revised}
                              onChange={(e) => setEditing((prev) => ({ ...prev, [c.id]: e.target.value }))}
                              rows={3}
                              className="mt-1 w-full rounded-lg border border-neutral-300 p-2 text-sm"
                            />
                          ) : (
                            <p className="mt-1 leading-relaxed">{editing[c.id] ?? c.revised}</p>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          aria-pressed={d?.decision === "accept"}
                          onClick={() => setDecisions((prev) => ({ ...prev, [c.id]: { decision: "accept" } }))}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                            d?.decision === "accept" ? "bg-accent text-white" : "border border-neutral-300 hover:bg-neutral-50"
                          }`}
                        >
                          <Check className="h-4 w-4" /> Accept
                        </button>
                        <button
                          aria-pressed={d?.decision === "reject"}
                          onClick={() => setDecisions((prev) => ({ ...prev, [c.id]: { decision: "reject" } }))}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${
                            d?.decision === "reject" ? "bg-neutral-900 text-white" : "border border-neutral-300 hover:bg-neutral-50"
                          }`}
                        >
                          <X className="h-4 w-4" /> Reject
                        </button>
                        <button
                          onClick={() => setOpenEditor(isEditing ? null : c.id)}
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
                  disabled={!!busy}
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
          <main className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              <h1 tabIndex={-1} className="text-3xl font-bold tracking-tight">Your tailored resume.</h1>
              <p className="mt-3 text-neutral-600">Preview the content, download your files, and check how the PDF reads.</p>
              <div className="mt-6 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
                <iframe title="Resume preview" srcDoc={previewHtml} className="h-[min(75vh,820px)] min-h-96 w-full" sandbox="" />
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
                        <li data-stagger key={i} className="flex items-start gap-2">
                          {item.passed ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                          ) : (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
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
                  <div className="mt-3 text-sm text-muted">
                    {busy ? "Checking the PDF…" : (
                      <button className="secondary-button" onClick={async () => {
                        setError(null);
                        setBusy("Running the ATS check…");
                        try {
                          await loadAts(sessionId);
                        } catch (error) {
                          setError(error instanceof Error ? error.message : "Could not run the ATS check.");
                        } finally {
                          setBusy(null);
                        }
                      }}>Retry ATS check</button>
                    )}
                  </div>
                )}
              </section>
              <button
                disabled={!!busy}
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
                  setEditing({});
                  setOpenEditor(null);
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

      </div>

      <footer className="mt-14 flex flex-wrap justify-between gap-2 border-t border-line pt-5 text-sm text-muted">
        <span>ResumeFit</span>
        <span>Single-user workspace</span>
      </footer>
    </div>
  );
}
