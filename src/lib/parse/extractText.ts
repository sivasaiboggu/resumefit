import mammoth from "mammoth";
import { normalizeResumeText } from "./normalize";

/**
 * Raw text extraction from resume files. Pure extraction only:
 * no interpretation happens here, that is the parser's job.
 * Supports PDF (pdfjs) and DOCX (mammoth). Max file size 5 MB.
 */

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export const SUPPORTED_TYPES = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

export function sniffFileType(buf: Buffer): "pdf" | "docx" | null {
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf.subarray(0, 2).toString("hex") === "504b") return "docx"; // PK zip
  return null;
}

export async function extractTextFromPdf(buf: Buffer): Promise<{ text: string; pages: number }> {
  // pdfjs-dist legacy build works in Node without a worker.
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => ("str" in item ? item.str : "")).join("\n");
    text += pageText + "\n";
  }
  return { text: normalizeResumeText(text), pages: doc.numPages };
}

export async function extractTextFromDocx(buf: Buffer): Promise<{ text: string; pages: number }> {
  const result = await mammoth.extractRawText({ buffer: buf });
  return { text: normalizeResumeText(result.value), pages: 1 };
}

export async function extractResumeText(
  buf: Buffer,
  mimeHint?: string,
): Promise<{ text: string; pages: number; kind: "pdf" | "docx" }> {
  if (buf.length > MAX_FILE_BYTES) {
    throw new Error(`File is too large. Maximum size is ${MAX_FILE_BYTES / 1024 / 1024} MB.`);
  }
  const kind = sniffFileType(buf);
  if (!kind) {
    throw new Error(
      `Unsupported file. Upload a PDF or DOCX resume${mimeHint ? ` (got ${mimeHint})` : ""}.`,
    );
  }
  if (kind === "pdf") return { ...(await extractTextFromPdf(buf)), kind };
  return { ...(await extractTextFromDocx(buf)), kind };
}
