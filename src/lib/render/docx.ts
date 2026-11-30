import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TabStopPosition,
  TabStopType,
  TextRun,
} from "docx";
import type { Resume } from "../resume/schema";

/**
 * DOCX export via the docx library. Same content and order as the PDF:
 * single column, standard headings, no tables, no text boxes, no images.
 */

function heading(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    border: { bottom: { color: "111111", space: 1, style: BorderStyle.SINGLE, size: 6 } },
    spacing: { before: 240, after: 80 },
    children: [new TextRun({ text: text.toUpperCase(), bold: true, size: 22, font: "Calibri" })],
  });
}

function dateRange(start?: string, end?: string): string {
  if (start && end) return `${start} – ${end}`;
  return start ?? end ?? "";
}

function entryHead(left: string, right: string): Paragraph {
  return new Paragraph({
    spacing: { after: 0 },
    tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
    children: [
      new TextRun({ text: left, bold: true, size: 22, font: "Calibri" }),
      new TextRun({ text: `\t${right}`, size: 20, font: "Calibri" }),
    ],
  });
}

export async function renderResumeDocx(resume: Resume): Promise<Buffer> {
  const b = resume.basics;
  const { experience: roles = [], education: schools = [], projects: work = [], skills = [] } = resume;
  const contact = [b.location, b.phone, b.email, b.linkedin, b.github].filter(Boolean).join("  |  ");

  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [new TextRun({ text: b.name.toUpperCase(), bold: true, size: 40, font: "Calibri" })],
    }),
  ];
  if (b.title) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [new TextRun({ text: b.title, size: 22, font: "Calibri" })],
      }),
    );
  }
  if (contact) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 120 },
        children: [new TextRun({ text: contact, size: 20, font: "Calibri" })],
      }),
    );
  }
  if (resume.summary) {
    children.push(heading("Professional Summary"));
    children.push(new Paragraph({ children: [new TextRun({ text: resume.summary, size: 22, font: "Calibri" })] }));
  }
  if (roles.length) {
    children.push(heading("Experience"));
    for (const e of roles) {
      children.push(entryHead(e.company, dateRange(e.startDate, e.endDate)));
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({ text: e.position, italics: true, size: 22, font: "Calibri" }),
            ...(e.location ? [new TextRun({ text: ` — ${e.location}`, italics: true, size: 22, font: "Calibri" })] : []),
          ],
        }),
      );
      for (const h of (e.highlights ?? [])) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: h, size: 22, font: "Calibri" })],
          }),
        );
      }
    }
  }
  if (work.length) {
    children.push(heading("Projects"));
    for (const p of work) {
      children.push(entryHead(p.name, (p.technologies ?? []).join(", ")));
      if (p.description) {
        children.push(new Paragraph({ children: [new TextRun({ text: p.description, size: 22, font: "Calibri" })] }));
      }
      for (const h of (p.highlights ?? [])) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: h, size: 22, font: "Calibri" })],
          }),
        );
      }
    }
  }
  if (schools.length) {
    children.push(heading("Education"));
    for (const e of schools) {
      children.push(entryHead(e.institution, dateRange(e.startDate, e.endDate)));
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: [e.studyType, e.area].filter(Boolean).join(" in "),
              italics: true,
              size: 22,
              font: "Calibri",
            }),
            ...(e.score ? [new TextRun({ text: ` — ${e.score}`, italics: true, size: 22, font: "Calibri" })] : []),
          ],
        }),
      );
      if ((e.courses ?? []).length) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: `Relevant coursework: ${(e.courses ?? []).join(", ")}`, size: 20, font: "Calibri" })],
          }),
        );
      }
      for (const h of (e.highlights ?? [])) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 40 },
            children: [new TextRun({ text: h, size: 22, font: "Calibri" })],
          }),
        );
      }
    }
  }
  if (skills.length) {
    children.push(heading("Skills"));
    children.push(new Paragraph({ children: [new TextRun({ text: skills.join(", "), size: 22, font: "Calibri" })] }));
  }

  const doc = new Document({
    sections: [{ children }],
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22 }, paragraph: { spacing: { line: 276 } } },
      },
    },
  });
  return Buffer.from(await Packer.toBuffer(doc));
}
