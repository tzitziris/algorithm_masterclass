/**
 * KMP lesson, executed for real and recorded. The search itself is
 * `traceKmp` (shared with Pattern Matching); here we add the construction of
 * the fallback table as "the pattern searched inside itself": the pattern is
 * the text, and the sled carries the prefix p[0..len] at alignment k − len.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";
import {
  prefixTable,
  traceKmp,
  type Attempt,
  type MatchState,
  type Verdict,
} from "@/lib/algorithms/pattern-matching/matching";

export { prefixTable, traceKmp };

export interface LpsRun {
  trace: Trace<MatchState>;
  table: number[];
}

/** Builds lps[k] = longest proper prefix of p[0..k] that is also its suffix, recording every comparison. */
export function traceLps(p: string): LpsRun {
  const m = p.length;
  const table: (number | null)[] = Array.from({ length: m }, (_, k) => (k === 0 ? 0 : null));
  const r = new TraceRecorder<MatchState>(["comparisons"]);
  const snap = (
    k: number,
    len: number,
    verdict: Verdict,
    attempt: Partial<Attempt>,
    extra: Partial<MatchState> = {},
  ): MatchState => ({
    text: p,
    pattern: p.slice(0, Math.min(m, len + 1)),
    at: Math.min(k, m - 1) - len,
    j: null,
    attempts: [{ at: Math.min(k, m - 1) - len, cells: [], known: len, ...attempt }],
    verdict,
    found: null,
    table: [...table],
    ...extra,
  });
  if (m === 0) return { trace: [], table: [] };
  r.push({
    state: snap(1, 0, "start", {}, { tableAt: 0 }),
    line: "init",
    message:
      m > 1
        ? `lps[0] = 0: ένα γράμμα δεν έχει γνήσια αρχή που να είναι και τέλος. Τώρα k = 1 και len = 0: σύγκρινε p[1] με p[0].`
        : "Μοτίβο ενός γράμματος: lps = [0].",
    vars: { k: 1, len: 0 },
  });
  let len = 0;
  for (let k = 1; k < m;) {
    r.count("comparisons");
    if (p[k] === p[len]) {
      const before = len;
      len++;
      table[k] = len;
      r.push({
        state: snap(
          k,
          before,
          "match",
          { cells: [{ j: before, ok: true }] },
          { j: before, tableAt: k },
        ),
        line: "match",
        message: `p[${k}] = ${p[k]} = p[${before}]: το κοινό κομμάτι μεγαλώνει. **lps[${k}] = ${len}** («${p.slice(0, len)}» είναι και αρχή και τέλος του «${p.slice(0, k + 1)}»).`,
        vars: { k, len },
      });
      k++;
    } else if (len > 0) {
      r.push({
        state: snap(k, len, "miss", { cells: [{ j: len, ok: false }] }, { j: len }),
        line: "miss",
        message: `p[${k}] = ${p[k]} ≠ ${p[len]} = p[${len}]: το «${p.slice(0, len)}» δεν συνεχίζει με ${p[k]}.`,
        vars: { k, len },
      });
      const from = k - len;
      const used = len - 1;
      len = table[len - 1]!;
      r.push({
        state: snap(k, len, "fall", {}, { from, tableAt: used }),
        line: "fall",
        message: `Πτώση: len = lps[${used}] = **${len}**. Δοκίμασε το αμέσως μικρότερο κομμάτι που είναι και αρχή και τέλος${len > 0 ? ` («${p.slice(0, len)}»)` : ""}. Το k δεν αλλάζει.`,
        vars: { k, len },
      });
    } else {
      table[k] = 0;
      r.push({
        state: snap(k, 0, "zero", { cells: [{ j: 0, ok: false }] }, { j: 0, tableAt: k }),
        line: "zero",
        message: `p[${k}] = ${p[k]} ≠ ${p[0]} = p[0] και len = 0: καμία αρχή δεν τελειώνει εδώ. **lps[${k}] = 0**.`,
        vars: { k, len },
      });
      k++;
    }
  }
  const done = table.map((v) => v ?? 0);
  r.push({
    state: {
      text: p,
      pattern: p,
      at: 0,
      j: null,
      attempts: [],
      verdict: "done",
      found: null,
      table: [...done],
    },
    line: "done",
    message: `Ο πίνακας είναι έτοιμος: lps = [${done.join(", ")}], με ${r.counters.comparisons} συγκρίσεις.`,
  });
  return { trace: r.steps, table: done };
}

/** Brute-force reference for lps: try every border length from the longest down. */
export function lpsBrute(p: string): number[] {
  return Array.from(p, (_, k) => {
    const s = p.slice(0, k + 1);
    for (let L = k; L > 0; L--) if (s.slice(0, L) === s.slice(k + 1 - L)) return L;
    return 0;
  });
}
