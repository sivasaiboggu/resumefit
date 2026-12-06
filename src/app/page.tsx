"use client";

import Link from "next/link";
import { useEffect, useRef, useState, Fragment, type CSSProperties } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  FileText,
  Pencil,
  ShieldCheck,
  Upload,
  ClipboardList,
  Scissors,
  GitCompare,
  Info,
  AlignLeft,
  Clock3,
  X,
  XCircle,
} from "lucide-react";
import { motion, MotionConfig, type Variants } from "framer-motion";
import ProofLinesCanvas from "@/components/ProofLinesCanvas";
import ProofSheetScroll from "@/components/ProofSheetScroll";
import type { Resume } from "@/lib/resume/schema";
import type { JdAnalysis } from "@/lib/jd/analyze";
import type { ScoreBreakdown } from "@/lib/score/score";
import type { RewriteOutcome } from "@/lib/rewrite/llmRewriter";
import type { AtsReport } from "@/lib/render/ats";

type Step = "upload" | "review" | "jd" | "analysis" | "diff" | "export";

const formatNumber = new Intl.NumberFormat("en");
const formatPercent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 });

const STEPS: Array<{ id: Step; label: string }> = [
  { id: "upload", label: "Upload" },
  { id: "review", label: "Your resume" },
  { id: "jd", label: "Job description" },
  { id: "analysis", label: "How it fits" },
  { id: "diff", label: "Suggested wording" },
  { id: "export", label: "Download" },
];

// Plain words for the seniority bands the score uses.
const BAND_WORDS: Record<string, string> = {
  intern: "intern level",
  entry: "entry level",
  junior: "junior level",
  mid: "mid level",
  senior: "senior level",
  lead: "lead level",
  staff: "staff level",
};

function bandWord(band: string) {
  return BAND_WORDS[band] ?? band;
}

// One change at a time, 50ms apart, because the order is the reading order.
const changeListVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};
const changeItemVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } },
};

// ATS items check in one at a time, because the order reports completion.
const atsListVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};
const atsItemVariants: Variants = {
  hidden: { opacity: 0, y: 2 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } },
};

// Score ring geometry: 132px ring, 6px stroke.
const RING_CIRCUMFERENCE = 2 * Math.PI * 63;

function isCoverageItem(label: string) {
  return label === "Job description keywords present" || label === "Required JD skills present";
}

// The landing headline, ten words, rising one at a time out of a mask.
const HERO_WORDS = ["A", "resume", "that", "fits", "the", "job", "in", "front", "of", "you"];

// Pull the first count out of an ATS detail line so it can read as a proof
// figure, with the rest of the line as its caption. Lines with no count
// render as plain detail text.
function splitAtsFigure(detail: string): { figure: string; caption: string } | null {
  const match = detail.match(/(\d[\d,]*(?:\s+of\s+\d+)?)/);
  if (!match || match.index === undefined) return null;
  const raw = match[1];
  const figure = /^\d[\d,]*$/.test(raw) ? formatNumber.format(Number(raw.replaceAll(",", ""))) : raw;
  let caption = (detail.slice(0, match.index) + detail.slice(match.index + raw.length)).trim();
  caption = caption.replace(/^Found\s+/i, "").replace(/^[:.]\s*/, "");
  if (!caption) return null;
  return { figure, caption };
}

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
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const editButtonRef = useRef<HTMLButtonElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<"pdf" | "docx" | null>(null);
  const [displayScore, setDisplayScore] = useState(0);

  // The match score counts up once, 400ms, so the number reads as a result arriving.
  // Under reduced motion the count lands on the first frame instead of animating.
  useEffect(() => {
    if (!score) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 0 : 400;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = duration === 0 ? 1 : Math.min((now - start) / duration, 1);
      setDisplayScore(Math.round(score.total * progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const stageRef = useRef<HTMLDivElement>(null);
  const previousStep = useRef<Step>("upload");

  useEffect(() => {
    const url = new URL(window.location.href);
    url.hash = step === "upload" ? "" : step;
    window.history.replaceState(window.history.state, "", url);

    const stage = stageRef.current;
    if (!stage || previousStep.current === step) return;
    previousStep.current = step;

    stage.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    if (openEditor) editorRef.current?.focus();
  }, [openEditor]);

  async function loadAts(id: string) {
    const res = await fetch(`/api/ats?sessionId=${id}`);
    if (!res.ok) throw new Error("ResumeFit couldn’t check the PDF. Retry the ATS check.");
    setAts(await res.json());
  }

  async function handleUpload(file: File) {
    if (busy) return;
    setError(null);
    setBusy("Reading your resume…");
    setStep("upload");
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
      setJd(null);
      setScore(null);
      setRewrite(null);
      setConfirmedSkills([]);
      setDecisions({});
      setEditing({});
      setOpenEditor(null);
      setAts(null);
      setPreviewHtml("");
      setStep("review");
    } catch (e) {
      const message = e instanceof Error ? e.message : "ResumeFit couldn’t read the file.";
      setError(`${message} Choose a text-based PDF or DOCX up to 5 MB and retry.`);
    } finally {
      setBusy(null);
    }
  }

  async function handleAnalyze() {
    if (!sessionId || busy) return;
    setError(null);
    setRewrite(null);
    setScore(null);
    setJd(null);
    setAts(null);
    setPreviewHtml("");
    setBusy("Reading the job posting…");
    try {
      const data = await postJson<{ jd: JdAnalysis; score: ScoreBreakdown }>("/api/analyze", {
        sessionId,
        jdText,
        confirmedSkills,
      });
      setJd(data.jd);
      setScore(data.score);
      setStep("analysis");
    } catch (e) {
      const message = e instanceof Error ? e.message : "ResumeFit couldn’t analyze this posting.";
      setError(`${message} Check the job description and try again.`);
    } finally {
      setBusy(null);
    }
  }

  async function handleRewrite() {
    if (!sessionId || busy) return;
    if (rewrite) {
      setStep("diff");
      return;
    }
    setError(null);
    setBusy("Preparing suggested wording…");
    try {
      const rw = await postJson<{ status: string; rewrite?: RewriteOutcome; score?: ScoreBreakdown; jd?: JdAnalysis }>(
        "/api/rewrite",
        { sessionId },
      );
      let outcome = rw.rewrite;
      if (rw.status === "queued") {
        const timeoutMessage = "Preparing suggestions timed out.";
        const signal = AbortSignal.timeout(60_000);
        for (let i = 0; i < 30; i++) {
          await new Promise((r) => setTimeout(r, 2000));
          const res = await fetch(`/api/session/${sessionId}`, { signal }).catch((err) => {
            if (signal.aborted) throw new Error(timeoutMessage);
            throw err;
          });
          const s = await res.json().catch(() => null);
          if (signal.aborted) throw new Error(timeoutMessage);
          if (!res.ok || !s) throw new Error(s?.error ?? "Could not check rewrite progress.");
          if (s.rewrite) {
            outcome = s.rewrite;
            setScore(s.score);
            setJd(s.jd);
            break;
          }
        }
        if (!outcome) throw new Error(timeoutMessage);
      }
      if (!outcome) throw new Error("ResumeFit couldn’t finish preparing suggestions.");
      setRewrite(outcome);
      setDecisions({});
      setEditing({});
      setOpenEditor(null);
      setStep("diff");
    } catch (e) {
      const message = e instanceof Error ? e.message : "ResumeFit couldn’t prepare suggestions.";
      setError(`${message} Select See suggested wording to retry.`);
    } finally {
      setBusy(null);
    }
  }

  async function handleApply() {
    if (!sessionId || !rewrite || busy) return;
    setError(null);
    setExportError(null);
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
      const message = e instanceof Error ? e.message : "ResumeFit couldn’t load the preview.";
      setError(message.startsWith("An accepted change did not pass validation.")
        ? `${message} Edit or reject the affected change, then try again.`
        : message === "Could not load the resume preview." ? `${message} Select Preview resume to retry.` : message);
    } finally {
      setBusy(null);
    }
  }

  async function downloadResume(event: React.MouseEvent<HTMLAnchorElement>, format: "pdf" | "docx") {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (downloading || !sessionId) return;

    setDownloading(format);
    setExportError(null);
    try {
      const response = await fetch(event.currentTarget.href);
      if (!response.ok) throw new Error();
      const href = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = href;
      const disposition = response.headers.get("Content-Disposition");
      link.download = disposition?.match(/filename="([^"]+)"/)?.[1] ?? `resume.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      const label = format.toUpperCase();
      setExportError(`ResumeFit couldn’t download the ${label}. Select Download ${label} to retry.`);
    } finally {
      setDownloading(null);
    }
  }

  const acceptedCount = rewrite?.changes.filter((c) => decisions[c.id]?.decision === "accept").length ?? 0;
  const rejectedCount = rewrite?.changes.filter((c) => decisions[c.id]?.decision === "reject").length ?? 0;

  const statusNotice = busy && (
    <div className="notice mt-3" role="status">
      <Clock3 size={18} aria-hidden="true" />
      {busy}
    </div>
  );

  const errorNotice = error && (
    <div id="stage-error" className="notice notice-error mt-3" role="alert">
      <XCircle size={18} aria-hidden="true" />
      <span>{error}</span>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="workspace">
      <a className="skip-link" href="#stage">Skip to content</a>
      <header className="masthead">
        <div className="wordmark">
          <span className="brand-mark"><Scissors size={18} aria-hidden="true" /></span>
          ResumeFit
        </div>
        <div className="masthead-right">
          <p>Resume tailoring workbench</p>
          <Link href="/about">About</Link>
        </div>
      </header>

      <nav className="progress" aria-label="Resume workflow">
        <ol>
          {STEPS.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={step === item.id ? "step" : undefined}
                disabled={index >= stepIndex || !!busy || !!downloading}
                onClick={() => { setError(null); setStep(item.id); }}
              >
                <span className="step-number" aria-hidden="true">
                  {index < stepIndex ? <Check size={14} /> : index + 1}
                </span>
                {item.label}
              </button>
            </li>
          ))}
        </ol>
        <span
          className="progress-thread"
          style={{ transform: `scaleX(${stepIndex / (STEPS.length - 1)})` }}
          aria-hidden="true"
        />
      </nav>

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

      <div ref={stageRef} className="stage" id="stage" tabIndex={-1}>
        {step === "upload" && (
          <main className="landing">
            <div className="landing-hero">
              <div className="hero-copy-band">
                <div className="hero-canvas-wrap" aria-hidden="true">
                  <ProofLinesCanvas seed={42} speed={0.25} lineCount={56} threadColor="green" className="hero-canvas" />
                </div>
                <div className="landing-copy">
                  <h1 tabIndex={-1}>
                    {HERO_WORDS.map((word, index) => (
                      <Fragment key={word}>
                        {index > 0 ? " " : null}
                        <span className={`hero-word${word === "fits" ? " hero-word-fit" : ""}`} style={{ "--i": index } as CSSProperties}>
                          <span>{word}</span>
                        </span>
                      </Fragment>
                    ))}
                  </h1>
                  <p>Compare your resume with a job posting before choosing edits.</p>
                </div>
              </div>
              <span className="tape-divider" aria-hidden="true" />
              <figure className="fitting-frame" role="img" aria-label="A tailor's cutting table: a fitted resume sheet pinned with green chalk marks, a measuring tape across the table, and the job posting beside it">
                <svg viewBox="0 0 1200 360" aria-hidden="true">
                  <rect width="1200" height="360" fill="#efe7ce" />
                  <rect x="0" y="0" width="1200" height="240" fill="#f6f1e4" />
                  <rect x="0" y="240" width="1200" height="120" fill="#e7dcc0" />
                  <line x1="0" y1="240" x2="1200" y2="240" stroke="#23201a" strokeWidth="1" />
                  <g transform="rotate(-2 220 170)">
                    <rect x="150" y="100" width="180" height="140" fill="#fbf8ee" stroke="#d8cdb2" />
                    <rect x="130" y="110" width="180" height="140" fill="#f6f1e4" stroke="#d8cdb2" />
                    <rect x="146" y="126" width="90" height="5" fill="#23201a" opacity="0.8" />
                    <rect x="146" y="138" width="24" height="3" fill="#1f4d3a" />
                    <rect x="146" y="150" width="148" height="3" fill="#23201a" opacity="0.45" />
                    <rect x="146" y="162" width="148" height="3" fill="#23201a" opacity="0.45" />
                    <rect x="146" y="174" width="136" height="3" fill="#23201a" opacity="0.45" />
                    <rect x="146" y="186" width="148" height="3" fill="#23201a" opacity="0.45" />
                    <rect x="146" y="198" width="110" height="3" fill="#23201a" opacity="0.45" />
                    <path d="M146 222 l14 -8 M160 222 l-6 -10" fill="none" stroke="#1f4d3a" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="312" cy="116" r="5" fill="#1f4d3a" />
                    <line x1="312" y1="116" x2="318" y2="128" stroke="#23201a" strokeWidth="1.5" />
                    <circle cx="160" cy="226" r="5" fill="#1f4d3a" />
                    <line x1="160" y1="226" x2="154" y2="238" stroke="#23201a" strokeWidth="1.5" />
                  </g>
                  <g transform="rotate(1.5 700 175)">
                    <rect x="620" y="105" width="170" height="140" fill="#fbf8ee" stroke="#d8cdb2" />
                    <rect x="636" y="121" width="80" height="5" fill="#23201a" opacity="0.8" />
                    <rect x="636" y="133" width="24" height="3" fill="#1f4d3a" />
                    <rect x="636" y="145" width="138" height="3" fill="#23201a" opacity="0.45" />
                    <rect x="636" y="157" width="138" height="3" fill="#23201a" opacity="0.45" />
                    <rect x="636" y="169" width="120" height="3" fill="#23201a" opacity="0.45" />
                    <rect x="636" y="181" width="138" height="3" fill="#23201a" opacity="0.45" />
                    <circle cx="772" cy="121" r="5" fill="#1f4d3a" />
                    <line x1="772" y1="121" x2="778" y2="133" stroke="#23201a" strokeWidth="1.5" />
                  </g>
                  <g>
                    <rect x="56" y="196" width="30" height="24" fill="#23201a" />
                    <rect x="64" y="188" width="14" height="8" fill="#23201a" />
                    <rect x="60" y="204" width="22" height="2" fill="#fbf8ee" opacity="0.55" />
                  </g>
                  <g>
                    <rect x="960" y="192" width="34" height="32" fill="#dcd5c2" stroke="#23201a" strokeOpacity="0.35" />
                    <line x1="960" y1="200" x2="994" y2="200" stroke="#1f4d3a" strokeWidth="1.5" />
                    <line x1="960" y1="208" x2="994" y2="208" stroke="#1f4d3a" strokeWidth="1.5" />
                    <line x1="960" y1="216" x2="994" y2="216" stroke="#1f4d3a" strokeWidth="1.5" />
                  </g>
                  <g transform="rotate(-1.5 600 315)">
                    <rect x="120" y="300" width="960" height="30" fill="#fbf8ee" stroke="#23201a" strokeOpacity="0.35" />
                    <rect x="1080" y="300" width="18" height="30" fill="#a97e2f" />
                    {Array.from({ length: 33 }, (_, i) => (
                      <line key={i} x1={132 + i * 29} y1="300" x2={132 + i * 29} y2={i % 5 === 0 ? 318 : 310} stroke="#23201a" strokeOpacity="0.55" strokeWidth="1" />
                    ))}
                    {[0, 10, 20, 30, 40, 50, 60].map((n, i) => (
                      <text key={n} x={132 + i * 145} y="294" fontSize="11" fill="#6b6455" textAnchor="middle" fontFamily="Satoshi, sans-serif">{n}</text>
                    ))}
                  </g>
                  <path className="tape-thread" pathLength={1} d="M24 306 C140 282 260 318 400 296 S640 312 780 292 S1020 306 1176 288" fill="none" stroke="#1f4d3a" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M1112 330 a36 26 0 0 1 72 0 z" fill="#1f4d3a" />
                  <rect x="1108" y="330" width="80" height="8" fill="#16382b" />
                  <line x1="1130" y1="312" x2="1122" y2="292" stroke="#23201a" strokeWidth="1.5" />
                  <circle cx="1121" cy="290" r="4" fill="#a97e2f" />
                  <line x1="1150" y1="306" x2="1150" y2="284" stroke="#23201a" strokeWidth="1.5" />
                  <circle cx="1150" cy="282" r="4" fill="#a97e2f" />
                  <line x1="1168" y1="312" x2="1178" y2="294" stroke="#23201a" strokeWidth="1.5" />
                  <circle cx="1179" cy="292" r="4" fill="#a97e2f" />
                </svg>
              </figure>
            </div>
            <div className="intake-desk">
              <section className="intake-cell" aria-labelledby="upload-title">
                <div className="desk-head">
                  <span className="desk-number" aria-hidden="true">1</span>
                  <div className="pane-heading">
                    <FileText size={18} aria-hidden="true" />
                    <h2 id="upload-title">Your resume</h2>
                  </div>
                </div>
                <div className="dropzone" data-dragging={dragging} onDragOver={(event) => {
                  event.preventDefault();
                  if (!busy) setDragging(true);
                }} onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
                }} onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  const file = event.dataTransfer.files[0];
                  if (file) void handleUpload(file);
                }}>
                  <Upload size={18} aria-hidden="true" />
                  <p>Drop your resume here</p>
                  <p id="upload-help">Text-based PDF or DOCX, up to 5 MB.</p>
                  <button type="button" disabled={!!busy} onClick={() => fileRef.current?.click()} className="primary-button" aria-describedby={error ? "upload-help stage-error" : "upload-help"}>
                    Choose resume
                  </button>
                  {statusNotice}
                  {errorNotice}
                </div>
                <noscript><p className="notice">Enable JavaScript to upload your resume.</p></noscript>
              </section>
              <section className="intake-cell posting-slot" aria-labelledby="posting-title">
                <div className="desk-head">
                  <span className="desk-number" aria-hidden="true">2</span>
                  <div className="pane-heading">
                    <ClipboardList size={18} aria-hidden="true" />
                    <h2 id="posting-title">Job description</h2>
                  </div>
                </div>
                <div className="waiting-source waiting-lines">
                  <AlignLeft size={18} aria-hidden="true" />
                  <p>Paste the job posting after reviewing your resume.</p>
                </div>
              </section>
            </div>
            <p className="privacy-note"><ShieldCheck size={18} aria-hidden="true" /><span>ResumeFit keeps your work on this machine. If you enable Groq, ResumeFit sends it resume and job text.</span></p>
            <ProofSheetScroll />
            <footer className="site-footer">
              <p><strong>ResumeFit</strong> tailors your resume to one job posting at a time.</p>
              <p>Your resume and the posting stay on this machine. If you enable Groq, ResumeFit sends it resume and job text.</p>
            </footer>
            {busy && (
              <div className="skeleton-sheet" aria-hidden="true">
                <div className="skeleton-line skeleton-title" />
                <div className="skeleton-line" />
                <div className="skeleton-line" />
                <div className="skeleton-line" />
                <div className="skeleton-line" />
              </div>
            )}
          </main>
        )}

        {step === "review" && resume && (
          <main className="stage-grid">
            <div>
              <h1 tabIndex={-1} className="stage-title">Review your resume</h1>
              <p className="mt-3 text-muted">
                Check the details ResumeFit read from <strong className="text-ink">{fileName}</strong>.
              </p>
              <div className="resume-sheet proof-sheet mt-6">
                <section>
                  <h2 className="text-xl font-semibold">{resume.basics.name}</h2>
                  <p className="text-muted">{resume.basics.title}</p>
                  <p className="mt-1 text-sm text-muted">
                    {[resume.basics.location, resume.basics.email, resume.basics.phone].filter(Boolean).join(", ")}
                  </p>
                </section>
                {resume.summary && (
                  <section>
                    <h2 className="text-sm font-semibold">Summary</h2>
                    <p className="mt-2 text-sm leading-relaxed">{resume.summary}</p>
                  </section>
                )}
                <section>
                  <h2 className="text-sm font-semibold">Experience</h2>
                  {resume.experience.length === 0 && <p className="mt-2 text-sm text-muted">ResumeFit found no experience entries.</p>}
                  {resume.experience.map((e, i) => (
                    <div key={i} className="mt-4">
                      <p className="font-medium">
                        {[e.position, e.company].filter(Boolean).join(", ")}
                        <span className="block text-sm font-normal text-muted">
                          {[e.startDate, e.endDate].filter(Boolean).join(" to ")}
                        </span>
                      </p>
                      {e.highlights.length > 0 && (
                        <ul className="mt-1 list-disc pl-5 text-sm text-muted">
                          {e.highlights.map((h, j) => (
                            <li key={j}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </section>
                {resume.projects.length > 0 && (
                  <section>
                    <h2 className="text-sm font-semibold">Projects</h2>
                    {resume.projects.map((p, i) => (
                      <div key={i} className="mt-4">
                        <p className="font-medium">{p.name}</p>
                        <p className="text-sm text-muted">{p.technologies.join(", ")}</p>
                        {p.description && <p className="text-sm text-muted">{p.description}</p>}
                        <ul className="list-disc pl-5 text-sm text-muted">
                          {p.highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                        </ul>
                      </div>
                    ))}
                  </section>
                )}
                {resume.education.length > 0 && (
                  <section>
                    <h2 className="text-sm font-semibold">Education</h2>
                    {resume.education.map((entry, index) => (
                      <div key={index} className="mt-4 text-sm">
                        <p className="font-medium">{entry.institution}</p>
                        <p className="text-muted">{[entry.studyType, entry.area, entry.startDate, entry.endDate, entry.score].filter(Boolean).join(", ")}</p>
                        {entry.courses.length > 0 && <p className="text-muted">{entry.courses.join(", ")}</p>}
                        <ul className="list-disc pl-5 text-muted">
                          {entry.highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
                        </ul>
                      </div>
                    ))}
                  </section>
                )}
                <section>
                  <h2 className="text-sm font-semibold">Skills</h2>
                  <p className="mt-2 text-sm">{resume.skills.join(", ") || "ResumeFit found no skills section."}</p>
                </section>
              </div>
            </div>
            <aside className="side-rail">
              <h2 className="font-semibold">Confirm your details</h2>
              <p className="mt-2 text-sm text-muted">
                If anything is missing or incorrect, update your resume and upload it again.
              </p>
              <button
                disabled={!!busy}
                onClick={() => { setError(null); setStep("jd"); }}
                className="primary-button mt-5 w-full"
              >
                Paste job description
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="secondary-button mt-2 w-full"
              >
                Choose resume
              </button>
            </aside>
          </main>
        )}

        {step === "jd" && (
          <main className="form-stage">
            <h1 tabIndex={-1} className="stage-title">Paste the job description</h1>
            <p className="mt-3 text-muted">Paste the full posting so ResumeFit can compare it with your resume.</p>
            <div className="intake-desk mt-6">
              <section className="intake-cell">
                <div className="desk-head">
                  <span className="desk-number" aria-hidden="true">1</span>
                  <h2 className="pane-heading"><FileText size={18} aria-hidden="true" /> Your resume</h2>
                </div>
                <p className="mt-4 font-semibold">{fileName}</p>
                {resume?.summary && <p className="mt-2 text-muted">{resume.summary}</p>}
              </section>
              <section className="intake-cell">
                <div className="desk-head">
                  <span className="desk-number" aria-hidden="true">2</span>
                  <label htmlFor="job-description" className="pane-heading"><ClipboardList size={18} aria-hidden="true" /> Job description</label>
                </div>
                <textarea
                  id="job-description"
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  rows={12}
                  disabled={!!busy}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "job-help stage-error" : "job-help"}
                  className="field ruled-field mt-2 w-full"
                />
                <p id="job-help" className="mt-2 text-sm text-muted">Paste at least 50 characters.</p>

                {statusNotice}
                {errorNotice}
              </section>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={handleAnalyze}
                disabled={jdText.trim().length < 50 || !!busy}
                className="primary-button"
              >
                See how it fits
              </button>
              <button
                disabled={!!busy}
                onClick={() => { setError(null); setStep("review"); }}
                className="secondary-button"
              >
                Back to your resume
              </button>
            </div>
          </main>
        )}

        {step === "analysis" && score && jd && (
          <main className="stage-grid analysis-stage">
            <div className="stage-intro">
              <h1 tabIndex={-1} className="stage-title">Compare your resume with the job</h1>
              <p className="mt-3 text-muted">See what matches and which required skills need your review.</p>
            </div>
            <div className="fit-column">
              <section className="fit-card" aria-labelledby="fit-title">
                <h2 id="fit-title" className="font-semibold">How well this fits the job</h2>
                <div className="mt-3 flex items-center gap-4">
                  <div className="score-ring">
                    <svg viewBox="0 0 132 132" aria-hidden="true">
                      <circle className="score-ring-track" cx="66" cy="66" r="63" />
                      <motion.circle
                        className="score-ring-value"
                        cx="66"
                        cy="66"
                        r="63"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        initial={{ strokeDashoffset: RING_CIRCUMFERENCE }}
                        animate={{ strokeDashoffset: RING_CIRCUMFERENCE * (1 - displayScore / 100) }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </svg>
                    <span className="score-value">{formatNumber.format(displayScore)}</span>
                  </div>
                  <span className="text-sm text-muted">out of 100</span>
                </div>
                <p className="mt-3 text-sm text-muted">
                  {score.missingRequired.length > 0
                    ? "Confirm the skills you have below to raise this number."
                    : "This number rises when more of the posting matches your resume."}
                </p>

                <dl className="fit-ledger mt-4 text-sm">
                  {([
                    ["Required skills", score.requiredSkillCoverage, 45],
                    ["Preferred skills", score.preferredSkillCoverage, 25],
                    ["Words from the posting", score.keywordCoverage, 20],
                    ["Level match", score.seniorityMatch, 10],
                  ] as const).map(([label, value, weight]) => (
                    <div key={label} className="breakdown-row">
                      <dt className="breakdown-label">{label}</dt>
                      <dd className="breakdown-figure">{formatPercent.format(value / 100)}</dd>
                      <dd className="breakdown-weight">{formatPercent.format(weight / 100)} of the total</dd>
                      <dd className="breakdown-meter" aria-hidden="true">
                        <meter className="score-meter" min={0} max={100} value={value} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {score.missingRequired.length > 0 && (
                <section className="confirm-card" aria-labelledby="confirm-title">
                  <h2 id="confirm-title" className="font-semibold text-ink">Skills to confirm</h2>
                  <ul className="mt-2 space-y-1.5 text-sm text-ink">
                    {score.missingRequired.map((s) => (
                      <li key={s} className="flex flex-wrap items-center justify-between gap-2">
                        <span>{s}</span>
                        <button
                          disabled={!!busy}
                          aria-pressed={confirmedSkills.includes(s)}
                          aria-label={`Confirm skill: ${s}`}
                          onClick={() =>
                            setConfirmedSkills((prev) =>
                              prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                            )
                          }
                          className="secondary-button"
                        >
                          Confirm skill
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-sm text-muted">
                    Confirm only skills you have. ResumeFit can include them in your tailored resume.
                  </p>
                </section>
              )}

              {statusNotice}
              {errorNotice}
            </div>
            <aside className="side-rail rail-sections" aria-label="Your documents">
              <section>
                <h2 className="pane-heading"><FileText size={18} aria-hidden="true" /> Resume</h2>
                <p className="mt-4 font-semibold">{fileName}</p>
                <h3 className="mt-6 font-semibold">Skills from your resume</h3>
                <p className="mt-2 text-muted">{resume?.skills.join(", ") || "ResumeFit found no skills section."}</p>
              </section>
              <section>
                <h2 className="pane-heading"><ClipboardList size={18} aria-hidden="true" /> Job description</h2>
                <h3 className="mt-4 font-semibold">Required skills</h3>
                <p className="mt-2 text-muted">{jd.requiredSkills.join(", ") || "ResumeFit found no required skills."}</p>
                <details className="mt-4 text-sm">
                  <summary>Read the job description</summary>
                  <p className="posting-text">{jdText}</p>
                </details>
              </section>
              <section>
                <p className="text-sm text-muted">
                  Your resume reads at {bandWord(score.resumeSeniority)}.{" "}
                  {jd.seniority ? `The posting asks for ${bandWord(jd.seniority)}.` : "The posting gives no level."}
                </p>
              </section>
              <button type="button" disabled={!!busy} onClick={handleRewrite} className="primary-button w-full">See suggested wording</button>
            </aside>
          </main>
        )}

        {step === "diff" && score && jd && rewrite && (
          <main className="stage-grid review-changes">
            <div className="stage-intro">
              <h1 tabIndex={-1} className="stage-title">Suggested wording</h1>
              <p className="mt-3 text-muted">Accept, reject, or edit each suggestion. Unreviewed changes keep their original wording.</p>
            </div>
            <div className="diff-list min-w-0">
              <div className="decision-summary">
                <h2 className="font-semibold">
                  {formatNumber.format(rewrite.changes.length)} suggested {rewrite.changes.length === 1 ? "change" : "changes"}
                </h2>
                {rewrite.changes.length > 0 && (
                  <p className="text-sm text-muted tabular-nums" role="status">
                    {formatNumber.format(acceptedCount)} accepted, {formatNumber.format(rejectedCount)} rejected
                  </p>
                )}
              </div>
              <span className="chalk-rule" aria-hidden="true" />
              {rewrite.changes.length === 0 ? (
                <div className="empty-sheet mt-5">
                  <p className="text-sm text-muted">
                    Nothing to suggest here. Continue to the preview to check your resume.
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    The preview shows the resume as it will download.
                  </p>
                </div>
              ) : (
              <motion.div className="mt-5 space-y-6" variants={changeListVariants} initial="hidden" animate="visible">
                {rewrite.changes.map((c) => {
                  const d = decisions[c.id];
                  const isEditing = openEditor === c.id;
                  return (
                    <motion.article key={c.id} className="change-entry" data-decision={d?.decision} variants={changeItemVariants}>
                      <p className="text-sm font-medium text-muted">
                        {c.section === "experience" ? "Experience" : "Projects"}
                      </p>
                      <p className="mt-1 text-sm text-muted">{c.reason}</p>
                      <div className="diff-columns mt-3 grid text-sm">
                        <div>
                          <p className="text-sm font-medium text-ink">Original</p>
                          <p className="mt-1 leading-relaxed text-muted">{c.original}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-ink">Suggested</p>
                          {isEditing ? (
                            <textarea
                              ref={editorRef}
                              aria-label="Revised bullet"
                              onKeyDown={(event) => {
                                if (event.key === "Escape") {
                                  setOpenEditor(null);
                                  editButtonRef.current?.focus();
                                }
                              }}
                              value={editing[c.id] ?? c.revised}
                              onChange={(e) => setEditing((prev) => ({ ...prev, [c.id]: e.target.value }))}
                              rows={3}
                              className="field mt-1 w-full"
                            />
                          ) : (
                            <p className="mt-1 leading-relaxed">{editing[c.id] ?? c.revised}</p>
                          )}
                        </div>
                      </div>
                      <div className="decision-trio mt-4">
                        <button
                          disabled={!!busy}
                          aria-pressed={d?.decision === "accept"}
                          onClick={() => setDecisions((prev) => ({ ...prev, [c.id]: { decision: "accept" } }))}
                          className="secondary-button"
                        >
                          <Check aria-hidden="true" /> Accept
                        </button>
                        <button
                          disabled={!!busy}
                          aria-pressed={d?.decision === "reject"}
                          onClick={() => setDecisions((prev) => ({ ...prev, [c.id]: { decision: "reject" } }))}
                          className="secondary-button"
                        >
                          <X aria-hidden="true" /> Reject
                        </button>
                        <button
                          disabled={!!busy}
                          onClick={(event) => {
                            editButtonRef.current = event.currentTarget;
                            setOpenEditor(isEditing ? null : c.id);
                          }}
                          className="secondary-button"
                          aria-expanded={isEditing}
                        >
                          <Pencil aria-hidden="true" /> {isEditing ? "Finish editing" : "Edit"}
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </motion.div>
              )}
              {statusNotice}
              {errorNotice}
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={handleApply}
                  disabled={!!busy}
                  className="primary-button"
                >
                  Preview resume
                </button>
                <button
                  disabled={!!busy}
                  onClick={() => { setError(null); setStep("analysis"); }}
                  className="secondary-button"
                >
                  Back to how it fits
                </button>
              </div>
            </div>
            <aside className="side-rail rail-sections" aria-label="Source documents">
              <h2 className="pane-heading"><GitCompare size={18} aria-hidden="true" /> Source documents</h2>
              <p className="text-sm text-muted">{fileName}</p>
              <details className="text-sm">
                <summary>Read the job description</summary>
                <p className="posting-text">{jdText}</p>
              </details>
              {rewrite.rejected.length > 0 && (
                <section>
                  <h2 className="font-semibold text-ink">Suggestions held back ({formatNumber.format(rewrite.rejected.length)})</h2>
                  <ul className="mt-2 space-y-2 text-sm text-ink">
                    {rewrite.rejected.map((r, i) => (
                      <li key={i}>
                        <span className="line-through opacity-70">{r.change.revised}</span>
                        <span className="block text-sm">{r.violations.join(" ")}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <p className="text-sm text-muted">
                {rewrite.engine === "llm" ? "These suggestions were drafted from your resume." : "These suggestions follow ResumeFit's own wording rules."}
                {rewrite.reorderNotes.map((n) => ` ${n}`).join("")}
              </p>
            </aside>

          </main>
        )}

        {step === "export" && resume && sessionId && (
          <main className="stage-grid">
            <div className="stage-intro">
              <h1 tabIndex={-1} className="stage-title">Preview your tailored resume</h1>
              <p className="mt-3 text-muted">Review the document and see how an applicant tracking system (ATS) reads the PDF.</p>
            </div>
            <div className="fitting-band">
              <div className="preview-sheet proof-sheet">
                <iframe title="Resume preview" srcDoc={previewHtml} className="preview-frame" sandbox="" />
              </div>
            </div>
            <aside className="side-rail rail-sections">
              <section className="download-card">
                <h2 className="font-semibold">Download</h2>
                <div className="mt-4 space-y-2">
                  <a
                    href={`/api/export/pdf?sessionId=${sessionId}`}
                    onClick={(event) => void downloadResume(event, "pdf")}
                    aria-disabled={!!downloading}
                    className="primary-button w-full"
                  >
                    <Download aria-hidden="true" /> Download PDF
                  </a>
                  <a
                    href={`/api/export/docx?sessionId=${sessionId}`}
                    onClick={(event) => void downloadResume(event, "docx")}
                    aria-disabled={!!downloading}
                    className="secondary-button w-full"
                  >
                    <FileText aria-hidden="true" /> Download DOCX
                  </a>
                </div>
                {downloading && <p className="notice mt-3" role="status">Preparing your {downloading.toUpperCase()}…</p>}
                {exportError && <p className="notice notice-error mt-3" role="alert">{exportError}</p>}
              </section>
              <section className="ats-ledger">
                <h2 className="flex items-center gap-2 font-semibold">
                  ATS checklist
                </h2>
                {ats ? (
                  <>
                    <p className="mt-2 text-sm text-muted">
                      {ats.passed ? "All formatting checks passed." : "Some formatting checks need attention."} PDF length:{" "}
                      {formatNumber.format(ats.pages)} {ats.pages === 1 ? "page" : "pages"}.
                    </p>
                    <motion.ul className="ats-list mt-4 space-y-4 text-sm" variants={atsListVariants} initial="hidden" animate="visible">
                      {ats.items.map((item) => {
                        const split = splitAtsFigure(item.detail);
                        const verdict = item.passed ? " passed" : isCoverageItem(item.label) ? " gap" : " failed";
                        return (
                        <motion.li key={item.label} className="flex items-start gap-2" variants={atsItemVariants}>
                          {item.passed ? (
                            <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
                          ) : isCoverageItem(item.label) ? (
                            <Info aria-hidden="true" className="mt-0.5 shrink-0 text-ink" />
                          ) : (
                            <XCircle aria-hidden="true" className="mt-0.5 shrink-0 text-ink" />
                          )}
                          <span className="min-w-0">
                            {split ? (
                              <>
                                <span className="ats-label">{item.label}</span>
                                <span className="sr-only">{verdict}</span>
                                <span className="ats-figure">{split.figure}</span>
                                <span className="ats-caption">{split.caption}</span>
                              </>
                            ) : (
                              <>
                                <span className="font-medium">{item.label}</span>
                                <span className="sr-only">{verdict}</span>
                                <span className="block text-muted">{item.detail}</span>
                              </>
                            )}
                          </span>
                        </motion.li>
                        );
                      })}
                    </motion.ul>
                  </>
                ) : (
                  <div className="mt-3 text-sm text-muted">
                    {statusNotice}
                    {errorNotice}
                    {!busy && (
                      <button className="secondary-button mt-3" onClick={async () => {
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
                disabled={!!busy || !!downloading}
                onClick={() => {
                  setError(null);
                  setExportError(null);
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
                className="secondary-button w-full"
              >
                Tailor another resume
              </button>
              <details className="text-sm text-muted">
                <summary className="cursor-pointer font-medium text-ink">See how the number is worked out</summary>
                <p className="mt-2 leading-relaxed">
                  The number comes from four parts. Required skills count for 45, preferred skills for 25, words from the posting for 20, and level for 10. Each part runs from 0 to 100. The fit screen shows each part.
                </p>
              </details>
            </aside>
          </main>
        )}

      </div>
    </div>
    </MotionConfig>
  );
}
