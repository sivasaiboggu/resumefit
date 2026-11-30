/**
 * Text normalisation for resume extraction.
 *
 * PDF extractors often return headings with letters spaced out
 * ("S o f t w a r e  E n g i n e e r") and contact lines split across
 * items. These helpers repair that before any parsing runs, so the
 * parser works on clean lines.
 */

/** Collapse single-letter spacing: "S o f t w a r e" -> "Software". */
export function collapseSpacedLetters(text: string): string {
  return text.replace(/(?:\b[A-Za-z](?: [A-Za-z]){2,}\b)/g, (m) => m.replace(/ /g, ""));
}

/** Join lines that were split mid-phrase by the extractor, keeping real breaks. */
export function normalizeResumeText(raw: string): string {
  let text = raw.replace(/\r\n?/g, "\n");
  text = collapseSpacedLetters(text);
  // Join a line ending in a lowercase letter or comma with the next line
  // when the next line starts lowercase (a wrapped sentence).
  const lines = text.split("\n").map((l) => l.trim());
  const out: string[] = [];
  for (const line of lines) {
    const prev = out[out.length - 1];
    if (
      prev &&
      line &&
      /[a-z,;:]$/.test(prev) &&
      /^[a-z(]/.test(line) &&
      !/^(and|or|but)\b/i.test(line)
    ) {
      out[out.length - 1] = `${prev} ${line}`;
    } else {
      out.push(line);
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const MONTHS =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";

/** Normalise a date fragment to "Mon YYYY" or "Present". */
export function normalizeDate(raw: string): string {
  const s = raw.trim();
  if (/^present$/i.test(s) || /^current$/i.test(s)) return "Present";
  const m = s.match(new RegExp(`^(${MONTHS})\\s+(\\d{4})$`, "i"));
  if (m) {
    const mon = m[1].slice(0, 3);
    return `${mon[0].toUpperCase()}${mon.slice(1).toLowerCase()} ${m[2]}`;
  }
  const y = s.match(/^(\d{4})$/);
  if (y) return y[1];
  return s;
}

/** Split a "Start – End" range. Returns [start, end]. */
export function splitDateRange(raw: string): [string, string] {
  const parts = raw.split(/\s*[–—-]\s*/);
  if (parts.length >= 2) return [normalizeDate(parts[0]), normalizeDate(parts[parts.length - 1])];
  return [normalizeDate(raw), ""];
}

/** Find a date range inside a line, e.g. "Aug 2026 – Present". */
export function findDateRange(line: string): { start: string; end: string } | null {
  const re = new RegExp(
    `(${MONTHS}\\s+\\d{4}|\\d{4})\\s*[–—-]\\s*(${MONTHS}\\s+\\d{4}|\\d{4}|Present|Current)`,
    "i",
  );
  const m = line.match(re);
  if (!m) return null;
  return { start: normalizeDate(m[1]), end: normalizeDate(m[2]) };
}

/** Extract an email address from text. */
export function findEmail(text: string): string | undefined {
  const m = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  return m?.[0];
}

/** Extract a plausible phone number from one of the resume's header lines. */
export function findPhone(header: string): string | undefined {
  const withoutYearRanges = header.replace(/\b(?:19|20)\d{2}[ \t]*[-\u2013\u2014][ \t]*(?:19|20)\d{2}\b/g, "|");
  const candidates = withoutYearRanges.matchAll(
    /(?<![\w@./+-])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,5}\)[ .-]?)?\d+(?:[ .-]\d+)*(?![\w@/+-]|\.\w)/g,
  );
  for (const [candidate] of candidates) {
    const digits = candidate.replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 15) return candidate;
  }
  return undefined;
}
