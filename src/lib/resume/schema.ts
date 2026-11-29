import { z } from "zod";

/**
 * Resume schema, JSON Resume compatible (jsonresume.org).
 * This is the single source of truth for resume data in ResumeFit.
 * Every stage of the pipeline (parse, rewrite, render) speaks this shape.
 */

export const ContactSchema = z.object({
  name: z.string().min(1),
  title: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  linkedin: z.string().optional(),
  github: z.string().optional(),
  website: z.string().optional(),
});

export const ExperienceItemSchema = z.object({
  company: z.string().min(1),
  position: z.string().min(1),
  location: z.string().optional(),
  startDate: z.string().optional(), // "Aug 2026" or "2023"
  endDate: z.string().optional(), // "Present" or "Oct 2025"
  summary: z.string().optional(),
  highlights: z.array(z.string()).default([]),
});

export const EducationItemSchema = z.object({
  institution: z.string().min(1),
  area: z.string().optional(), // field of study
  studyType: z.string().optional(), // "Bachelor of Technology"
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  score: z.string().optional(), // "CGPA: 7.73"
  courses: z.array(z.string()).default([]),
  highlights: z.array(z.string()).default([]), // exam scores, papers, honours
});

export const ProjectItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  url: z.string().optional(),
  highlights: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
});

export const ResumeSchema = z.object({
  basics: ContactSchema,
  summary: z.string().optional(),
  experience: z.array(ExperienceItemSchema).default([]),
  education: z.array(EducationItemSchema).default([]),
  projects: z.array(ProjectItemSchema).default([]),
  skills: z.array(z.string()).default([]),
});

export type Resume = z.infer<typeof ResumeSchema>;
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type EducationItem = z.infer<typeof EducationItemSchema>;
export type ProjectItem = z.infer<typeof ProjectItemSchema>;

/** A single proposed bullet change, produced by the rewriter. */
export const ChangeSchema = z.object({
  id: z.string(),
  section: z.enum(["summary", "experience", "projects", "skills"]),
  /** Stable key into the source, e.g. "experience:0:highlight:2". */
  sourceKey: z.string(),
  original: z.string(),
  revised: z.string(),
  reason: z.string(),
});

export type Change = z.infer<typeof ChangeSchema>;

export const DecisionSchema = z.object({
  changeId: z.string(),
  decision: z.enum(["accept", "reject"]),
  editedText: z.string().optional(),
});

export type Decision = z.infer<typeof DecisionSchema>;
