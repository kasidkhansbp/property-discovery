// EPC and Land Registry store most addresses in capitals. For display, turn
// "FLAT 2, 12A HIGH STREET" into "Flat 2, 12A High Street". Text that already
// has lower case in it is left alone. Never use it on postcodes.

const SMALL_WORDS = new Set([
  "and", "by", "cum", "in", "le", "of", "on", "super", "the", "under", "upon",
]);
const KEEP_CAPITALS = new Set(["HM", "NHS", "RAF", "UK"]);

export function addressCase(text: string): string {
  if (/[a-z]/.test(text)) return text;
  return text.replace(/[A-Z0-9']+/g, (word, at: number) => {
    // House and flat numbers: 12A, B7. Ordinals read better lower: 1st.
    if (/\d/.test(word)) return /^\d+(ST|ND|RD|TH)$/.test(word) ? word.toLowerCase() : word;
    if (KEEP_CAPITALS.has(word)) return word;
    const lower = word.toLowerCase();
    // "Stoke-on-Trent", "Isle of Dogs"; but "The Green" at the start, or after
    // a comma or a house number.
    const before = text.slice(0, at);
    const startsName = /(^|[,(/])\s*$/.test(before) || /\d[A-Z]?\s+$/.test(before);
    if (SMALL_WORDS.has(lower) && !startsName) return lower;
    // O'Brien, but St John's.
    return lower.replace(/^(o'[a-z]|'?[a-z])/, (start) => start.toUpperCase());
  });
}
