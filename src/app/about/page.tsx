// About ResumeFit, built from the resumefit-brand skill: linen, ink,
// one tailor green line, Boska and Satoshi, plain human words, no invented
// numbers, nothing the product does not do.
import Image from "next/image";
import Link from "next/link";

const STEPS = [
  { name: "Upload", text: "Drop in your resume. ResumeFit reads it as it is." },
  { name: "Your resume", text: "Check what was read. Fix the file, not the words, if anything is wrong." },
  { name: "Job description", text: "Paste the posting for the job in front of you." },
  { name: "How it fits", text: "See what matches, and which required skills need your review." },
  { name: "Suggested wording", text: "Accept, edit, or leave each suggestion. Nothing changes without you." },
  { name: "Download", text: "Take the tailored resume as a PDF or a Word file, and see how a hiring system reads it." },
];

export default function About() {
  return (
    <div className="workspace">
      <header className="masthead">
        <div className="wordmark">
          <Link href="/">ResumeFit</Link>
        </div>
        <p>Resume tailoring workbench</p>
      </header>
      <main className="landing about-page">
        <h1>About ResumeFit</h1>
        <p className="mt-3 text-muted">
          ResumeFit tailors your resume to one job posting at a time. It compares
          the two, suggests wording that uses only facts already in your resume,
          and hands you a clean file to download.
        </p>
        <span className="tape-divider" aria-hidden="true" />
        <figure className="about-photo">
          <Image src="/tailor.jpg" alt="A tailor measuring a mannequin with a tape in a fashion studio" width={1125} height={750} />
        </figure>
        <section className="mt-6" aria-labelledby="how-title">
          <h2 id="how-title">How it works</h2>
          <ol className="about-steps">
            {STEPS.map((step, index) => (
              <li key={step.name}>
                <span className="step-number" aria-hidden="true">{index + 1}</span>
                <div>
                  <h3>{step.name}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="mt-6" aria-labelledby="promise-title">
          <h2 id="promise-title">What ResumeFit will not do</h2>
          <p className="mt-3 text-muted">
            It will not invent employers, titles, dates, numbers, degrees, or
            skills. Skills from the posting that are missing from your resume are
            shown as gaps, and they go into the tailored resume only if you
            confirm you have them.
          </p>
          <p className="mt-3 text-muted">
            Your resume and the posting stay on this machine. If you enable Groq,
            ResumeFit sends it resume and job text.
          </p>
        </section>
        <p className="mt-6">
          <Link href="/" className="primary-button">Tailor a resume</Link>
        </p>
      </main>
      <footer className="site-footer">
        <p><strong>ResumeFit</strong> tailors your resume to one job posting at a time.</p>
        <p>Photograph: Michael Burrows on Pexels.</p>
      </footer>
    </div>
  );
}
