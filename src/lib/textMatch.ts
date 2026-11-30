/** Match a literal term with the same boundaries as the skill taxonomy. */
export function termPattern(term: string, allowPlural = false): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9])${escaped}${allowPlural ? "s?" : ""}(?![a-z0-9])`, "i");
}

export function hasKeyword(text: string, keyword: string): boolean {
  if (!keyword) return false;
  if (termPattern(keyword).test(text)) return true;
  return keyword.length > 1 && /s$/i.test(keyword) && termPattern(keyword.slice(0, -1)).test(text);
}
