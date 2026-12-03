/**
 * Line markers let one execution trace drive the "active line" in every language.
 *
 * In source snippets a line may end with a marker comment:
 *   Java / TS:   `if (a[i] == target) { //@compare`
 *   Python:      `if a[i] == target:  #@compare`
 *   Pseudocode:  `if A[i] = target then  //@compare`
 *
 * Trace steps reference the semantic label ("compare"), never a raw line number,
 * so the four implementations can differ in length and still stay in sync.
 * Several labels may share a line: `//@init,loop`.
 */
export interface MarkedCode {
  /** Code with all markers removed (and trailing whitespace trimmed). */
  code: string;
  /** label -> 1-based line number in `code`. */
  labels: Record<string, number>;
}

const MARKER = /\s*(?:\/\/|#)@([\w-]+(?:,[\w-]+)*)\s*$/;

export function parseMarkers(source: string): MarkedCode {
  const labels: Record<string, number> = {};
  const lines = source
    .replace(/\r\n/g, "\n")
    .replace(/^\n+|\s+$/g, "")
    .split("\n");
  const out = lines.map((line, i) => {
    const m = line.match(MARKER);
    if (!m) return line.replace(/\s+$/, "");
    for (const label of m[1].split(",")) {
      if (label in labels) throw new Error(`Duplicate code marker "@${label}" (line ${i + 1})`);
      labels[label] = i + 1;
    }
    return line.slice(0, m.index).replace(/\s+$/, "");
  });
  return { code: out.join("\n"), labels };
}
