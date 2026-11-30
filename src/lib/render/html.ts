import type { Resume } from "../resume/schema";

/**
 * ATS-safe resume HTML. Single column, standard headings, standard
 * fonts, no tables, no text boxes, no images, no icons. Rendered to
 * PDF with Playwright and shown as the live preview.
 *
 * Fonts are system Liberation Sans/Serif at render time: no webfonts,
 * no external requests during PDF rendering.
 */

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function dateRange(start?: string, end?: string): string {
  if (start && end) return `${start} – ${end}`;
  return start ?? end ?? "";
}

export function resumeToHtml(resume: Resume): string {
  const b = resume.basics;
  const { experience: roles = [], education: schools = [], projects: work = [], skills = [] } = resume;
  const contact = [b.location, b.phone, b.email, b.linkedin, b.github].filter(Boolean).join("  |  ");

  const experience = roles
    .map(
      ({ highlights = [], ...e }) => `
      <section class="entry">
        <div class="entry-head"><span class="entry-title">${esc(e.company)}</span><span class="entry-date">${esc(dateRange(e.startDate, e.endDate))}</span></div>
        <div class="entry-sub"><span>${esc(e.position)}</span>${e.location ? `<span class="entry-loc">${esc(e.location)}</span>` : ""}</div>
        ${highlights.length ? `<ul>${highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      </section>`,
    )
    .join("");

  const education = schools
    .map(
      ({ highlights = [], courses = [], ...e }) => `
      <section class="entry">
        <div class="entry-head"><span class="entry-title">${esc(e.institution)}</span><span class="entry-date">${esc(dateRange(e.startDate, e.endDate))}</span></div>
        <div class="entry-sub"><span>${esc([e.studyType, e.area].filter(Boolean).join(" in "))}</span>${e.score ? `<span class="entry-loc">${esc(e.score)}</span>` : ""}</div>
        ${courses.length ? `<p class="courses">Relevant coursework: ${esc(courses.join(", "))}</p>` : ""}
        ${highlights.length ? `<ul>${highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      </section>`,
    )
    .join("");

  const projects = work
    .map(
      ({ highlights = [], technologies = [], ...p }) => `
      <section class="entry">
        <div class="entry-head"><span class="entry-title">${esc(p.name)}</span>${technologies.length ? `<span class="entry-date">${esc(technologies.join(", "))}</span>` : ""}</div>
        ${p.description ? `<p>${esc(p.description)}</p>` : ""}
        ${highlights.length ? `<ul>${highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      </section>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: "Liberation Sans", Arial, sans-serif; font-size: 9.5pt; line-height: 1.3; color: #111; padding: 24pt 32pt; }
  h1 { font-family: "Liberation Serif", Georgia, serif; font-size: 18pt; letter-spacing: 0.5pt; text-align: center; margin-bottom: 1pt; }
  .title { text-align: center; font-size: 10pt; color: #333; margin-bottom: 1pt; }
  .contact { text-align: center; font-size: 9pt; color: #333; margin-bottom: 8pt; }
  h2 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: 0.8pt; border-bottom: 1pt solid #111; padding-bottom: 1pt; margin: 8pt 0 3pt; }
  p { margin-bottom: 3pt; }
  .entry { margin-bottom: 5pt; }
  .entry-head { display: flex; justify-content: space-between; }
  .entry-title { font-weight: 700; }
  .entry-date { font-size: 9pt; color: #333; white-space: nowrap; }
  .entry-sub { display: flex; justify-content: space-between; font-style: italic; margin-bottom: 1pt; }
  .entry-loc { font-size: 9pt; color: #333; }
  ul { margin: 1pt 0 3pt 13pt; }
  li { margin-bottom: 1pt; }
  .courses { font-size: 9pt; color: #333; }
  .skills-line { margin-bottom: 3pt; }
  @media screen and (max-width: 480px) {
    body { padding: 16pt; overflow-wrap: anywhere; }
    .entry-head, .entry-sub { display: block; }
    .entry-date, .entry-loc { display: block; white-space: normal; }
  }
</style>
</head>
<body>
  <h1>${esc(b.name.toUpperCase())}</h1>
  ${b.title ? `<p class="title">${esc(b.title)}</p>` : ""}
  ${contact ? `<p class="contact">${esc(contact)}</p>` : ""}
  ${resume.summary ? `<h2>Professional Summary</h2><p>${esc(resume.summary)}</p>` : ""}
  ${roles.length ? `<h2>Experience</h2>${experience}` : ""}
  ${work.length ? `<h2>Projects</h2>${projects}` : ""}
  ${schools.length ? `<h2>Education</h2>${education}` : ""}
  ${skills.length ? `<h2>Skills</h2><p class="skills-line">${esc(skills.join(", "))}</p>` : ""}
</body>
</html>`;
}
