/**
 * Pattern Matching lesson, executed for real and recorded:
 *  - naive search: try every start, compare letter by letter, stop at the
 *    first mismatch and slide the pattern one place to the right,
 *  - Rabin–Karp: compare a rolling hash of the window first, letters only on
 *    a hash hit (base-10 hash of letter codes A=1 … Z=26, no modulus),
 *  - the KMP jump (preview of the next lesson): after a mismatch, reuse what
 *    already matched so the text pointer never moves backwards.
 * All three find the FIRST occurrence and share one state shape, so the same
 * scene draws them.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface Cell {
  /** pattern index */
  j: number;
  ok: boolean;
}

/** One alignment of the pattern against the text. */
export interface Attempt {
  /** start index in the text */
  at: number;
  /** comparisons made at this alignment, in order */
  cells: Cell[];
  /** pattern prefix known to match without comparing (KMP jump) */
  known: number;
  /** Rabin–Karp: hash of the window at this alignment */
  hash?: number;
  /** Rabin–Karp: window hash equals the pattern hash */
  hit?: boolean;
}

export type Verdict =
  | "start"
  | "shift"
  | "match"
  | "miss"
  | "found"
  | "none"
  | "skip"
  | "hit"
  | "roll"
  | "jump"
  | "fall"
  | "zero"
  | "done";

export interface MatchState {
  text: string;
  pattern: string;
  /** current alignment (start index of the pattern in the text) */
  at: number;
  /** last pattern index compared at this alignment */
  j: number | null;
  /** every alignment so far; the last one is the current */
  attempts: Attempt[];
  verdict: Verdict;
  found: number | null;
  /** alignment before a shift or jump */
  from?: number;
  /** Rabin–Karp hashes */
  hash?: { window: number; pattern: number };
  /** KMP: the fallback table (null = not computed yet) */
  table?: (number | null)[];
  /** KMP: the table entry just written (build) or just used (search) */
  tableAt?: number;
}

export interface MatchRun {
  trace: Trace<MatchState>;
  /** first occurrence, or -1 */
  index: number;
}

const copyAttempts = (a: Attempt[]) =>
  a.map((x) => ({ ...x, cells: x.cells.map((c) => ({ ...c })) }));

/** Naive search: every start 0 … n − m, letter by letter, stop at the first mismatch. */
export function traceNaive(text: string, pattern: string): MatchRun {
  const n = text.length;
  const m = pattern.length;
  const r = new TraceRecorder<MatchState>(["comparisons"]);
  const attempts: Attempt[] = [];
  const snap = (p: Partial<MatchState> & { at: number; verdict: Verdict }): MatchState => ({
    text,
    pattern,
    j: null,
    attempts: copyAttempts(attempts),
    found: null,
    ...p,
  });
  for (let at = 0; at + m <= n; at++) {
    attempts.push({ at, cells: [], known: 0 });
    const cur = attempts[attempts.length - 1];
    const from = at > 0 ? at - 1 : undefined;
    r.push({
      state: snap({ at, verdict: at === 0 ? "start" : "shift", from }),
      line: "shift",
      message:
        at === 0
          ? `Το μοτίβο «${pattern}» μπαίνει στην αρχή του κειμένου: i = 0. Θα συγκρίνουμε από το πρώτο του γράμμα.`
          : `Μετακίνησε το μοτίβο **μία θέση** δεξιά: i = ${at}. Η σύγκριση ξεκινά ξανά από το πρώτο του γράμμα.`,
      vars: { i: at },
    });
    let j = 0;
    for (; j < m; j++) {
      r.count("comparisons");
      const ok = text[at + j] === pattern[j];
      cur.cells.push({ j, ok });
      if (ok) {
        r.push({
          state: snap({ at, j, verdict: "match", from }),
          line: "match",
          message: `text[${at + j}] = ${text[at + j]} και pattern[${j}] = ${pattern[j]}: ίδια. Συνέχισε στο επόμενο γράμμα.`,
          vars: { i: at, j },
        });
      } else {
        r.push({
          state: snap({ at, j, verdict: "miss", from }),
          line: "miss",
          message: `text[${at + j}] = ${text[at + j]}, αλλά το μοτίβο θέλει ${pattern[j]}: **αποτυχία** στο j = ${j}. Το μοτίβο δεν είναι στη θέση ${at}.`,
          vars: { i: at, j },
        });
        break;
      }
    }
    if (j === m) {
      r.push({
        state: snap({ at, j: m - 1, verdict: "found", found: at, from }),
        line: "found",
        message: `Και τα ${m} γράμματα ταιριάζουν: το «${pattern}» **βρέθηκε στη θέση ${at}** μετά από ${r.counters.comparisons} συγκρίσεις.`,
        vars: { i: at },
      });
      return { trace: r.steps, index: at };
    }
  }
  r.push({
    state: snap({ at: Math.max(0, n - m), verdict: "none" }),
    line: "none",
    message: `Δοκιμάστηκαν όλες οι αρχές 0 … ${Math.max(0, n - m)}: το «${pattern}» **δεν υπάρχει** στο κείμενο (${r.counters.comparisons} συγκρίσεις).`,
  });
  return { trace: r.steps, index: -1 };
}

/** Letter code for the teaching hash: A = 1 … Z = 26. */
export const code = (c: string) => c.toUpperCase().charCodeAt(0) - 64;
export const RK_BASE = 10;

/** Base-10 hash of a string of letter codes (the digits read like the letters for A–I). */
export function rkHash(s: string): number {
  let h = 0;
  for (const c of s) h = h * RK_BASE + code(c);
  return h;
}

/** Rabin–Karp: compare the window hash first; letters only when the hashes agree. */
export function traceRabinKarp(text: string, pattern: string): MatchRun {
  const n = text.length;
  const m = pattern.length;
  const r = new TraceRecorder<MatchState>(["hashes", "comparisons"]);
  const attempts: Attempt[] = [];
  const ph = rkHash(pattern);
  if (m > n || m === 0) {
    r.push({
      state: { text, pattern, at: 0, j: null, attempts: [], verdict: "none", found: null },
      line: "none",
      message: "Το μοτίβο είναι μακρύτερο από το κείμενο: δεν χωρά πουθενά.",
    });
    return { trace: r.steps, index: -1 };
  }
  const top = RK_BASE ** (m - 1);
  let wh = rkHash(text.slice(0, m));
  const snap = (p: Partial<MatchState> & { at: number; verdict: Verdict }): MatchState => ({
    text,
    pattern,
    j: null,
    attempts: copyAttempts(attempts),
    found: null,
    hash: { window: wh, pattern: ph },
    ...p,
  });
  attempts.push({ at: 0, cells: [], known: 0, hash: wh });
  r.push({
    state: snap({ at: 0, verdict: "start" }),
    line: "init",
    message: `Hash του μοτίβου «${pattern}» = **${ph}**, hash του πρώτου παραθύρου «${text.slice(0, m)}» = **${wh}**.`,
    vars: { i: 0, hp: ph, hw: wh },
  });
  for (let at = 0; ; at++) {
    const cur = attempts[attempts.length - 1];
    const from = at > 0 ? at - 1 : undefined;
    r.count("hashes");
    if (wh !== ph) {
      cur.hit = false;
      r.push({
        state: snap({ at, verdict: "skip", from }),
        line: "skip",
        message: `${wh} ≠ ${ph}: τα παράθυρα διαφέρουν σίγουρα. **Καμία** σύγκριση γραμμάτων στη θέση ${at}.`,
        vars: { i: at, hp: ph, hw: wh },
      });
    } else {
      cur.hit = true;
      r.push({
        state: snap({ at, verdict: "hit", from }),
        line: "hit",
        message: `${wh} = ${ph}: ίδιο hash, **πιθανό** ταίριασμα. Έλεγξε τα γράμματα: δύο διαφορετικά παράθυρα μπορεί να έχουν ίδιο hash.`,
        vars: { i: at, hp: ph, hw: wh },
      });
      let j = 0;
      for (; j < m; j++) {
        r.count("comparisons");
        const ok = text[at + j] === pattern[j];
        cur.cells.push({ j, ok });
        r.push({
          state: snap({ at, j, verdict: ok ? "match" : "miss", from }),
          line: "verify",
          message: ok
            ? `Έλεγχος: text[${at + j}] = ${text[at + j]} = pattern[${j}].`
            : `Έλεγχος: text[${at + j}] = ${text[at + j]} ≠ ${pattern[j]}. **Ψευδής συναγερμός**: ίδιο hash, άλλα γράμματα.`,
          vars: { i: at, j },
        });
        if (!ok) break;
      }
      if (j === m) {
        r.push({
          state: snap({ at, j: m - 1, verdict: "found", found: at, from }),
          line: "found",
          message: `Επιβεβαιώθηκε: «${pattern}» στη θέση **${at}**, με ${r.counters.hashes} συγκρίσεις hash και μόνο ${r.counters.comparisons} συγκρίσεις γραμμάτων.`,
          vars: { i: at },
        });
        return { trace: r.steps, index: at };
      }
    }
    if (at + m >= n) break;
    const out = text[at];
    const inc = text[at + m];
    const before = wh;
    wh = (wh - code(out) * top) * RK_BASE + code(inc);
    attempts.push({ at: at + 1, cells: [], known: 0, hash: wh });
    r.push({
      state: snap({ at: at + 1, verdict: "roll", from: at }),
      line: "roll",
      message: `Κύλισε το παράθυρο: βγαίνει το ${out}, μπαίνει το ${inc}. (${before} − ${code(out)}·${top})·10 + ${code(inc)} = **${wh}**, σε O(1).`,
      vars: { i: at + 1, hp: ph, hw: wh },
    });
  }
  r.push({
    state: snap({ at: n - m, verdict: "none" }),
    line: "none",
    message: `Κανένα παράθυρο δεν επιβεβαιώθηκε: το «${pattern}» δεν υπάρχει (${r.counters.hashes} hash, ${r.counters.comparisons} γράμματα).`,
  });
  return { trace: r.steps, index: -1 };
}

/** KMP failure table: lps[k] = length of the longest proper prefix of p[0..k] that is also its suffix. */
export function prefixTable(p: string): number[] {
  const lps = new Array<number>(p.length).fill(0);
  for (let k = 1, len = 0; k < p.length;) {
    if (p[k] === p[len]) lps[k++] = ++len;
    else if (len > 0) len = lps[len - 1];
    else lps[k++] = 0;
  }
  return lps;
}

/** KMP search: the text index i never moves backwards; on a mismatch the pattern jumps by j − lps[j − 1]. */
export function traceKmp(text: string, pattern: string): MatchRun {
  const n = text.length;
  const m = pattern.length;
  const lps = prefixTable(pattern);
  const r = new TraceRecorder<MatchState>(["comparisons"]);
  const attempts: Attempt[] = [{ at: 0, cells: [], known: 0 }];
  const snap = (p: Partial<MatchState> & { at: number; verdict: Verdict }): MatchState => ({
    text,
    pattern,
    j: null,
    attempts: copyAttempts(attempts),
    found: null,
    table: [...lps],
    ...p,
  });
  if (m === 0 || m > n) {
    r.push({
      state: snap({ at: 0, verdict: "none" }),
      line: "none",
      message: "Το μοτίβο δεν χωρά στο κείμενο.",
    });
    return { trace: r.steps, index: -1 };
  }
  r.push({
    state: snap({ at: 0, verdict: "start" }),
    line: "start",
    message: `Ίδια αρχή: i = 0 στο κείμενο, j = 0 στο μοτίβο. Πίνακας «ήδη γνωστών»: [${lps.join(", ")}].`,
    vars: { i: 0, j: 0 },
  });
  let i = 0;
  let j = 0;
  let at = 0;
  let last: number | undefined;
  while (i < n) {
    const cur = attempts[attempts.length - 1];
    r.count("comparisons");
    const ok = text[i] === pattern[j];
    cur.cells.push({ j, ok });
    if (ok) {
      r.push({
        state: snap({ at, j, verdict: "match", from: last }),
        line: "match",
        message: `text[${i}] = ${text[i]} = pattern[${j}]. Και οι δύο δείκτες προχωρούν.`,
        vars: { i, j },
      });
      i++;
      j++;
      if (j === m) {
        r.push({
          state: snap({ at, j: m - 1, verdict: "found", found: at, from: last }),
          line: "found",
          message: `Βρέθηκε στη θέση **${at}** με ${r.counters.comparisons} συγκρίσεις. Ο δείκτης του κειμένου δεν γύρισε ποτέ πίσω.`,
          vars: { i: at },
        });
        return { trace: r.steps, index: at };
      }
      continue;
    }
    r.push({
      state: snap({ at, j, verdict: "miss", from: last }),
      line: "miss",
      message: `text[${i}] = ${text[i]} ≠ pattern[${j}] = ${pattern[j]}: αποτυχία στο j = ${j}.`,
      vars: { i, j },
    });
    const from = at;
    last = from;
    if (j > 0) {
      const matched = pattern.slice(0, j);
      const used = j - 1;
      j = lps[j - 1];
      at = i - j;
      if (at + m > n) break;
      attempts.push({ at, cells: [], known: j });
      r.push({
        state: snap({ at, verdict: "jump", from, tableAt: used }),
        line: "jump",
        message:
          j > 0
            ? `Ήδη ταίριαξαν τα «${matched}»: το «${pattern.slice(0, j)}» στο τέλος τους είναι και αρχή του μοτίβου. Το μοτίβο **πηδά +${at - from}** και συνεχίζει από το j = ${j}, χωρίς να ξαναδιαβάσει το κείμενο.`
            : `Κανένα κομμάτι του «${matched}» δεν είναι αρχή του μοτίβου: το μοτίβο **πηδά +${at - from}**, ακριβώς στη θέση της αποτυχίας.`,
        vars: { i, j },
      });
    } else {
      i++;
      at = i;
      if (at + m > n) break;
      attempts.push({ at, cells: [], known: 0 });
      r.push({
        state: snap({ at, verdict: "shift", from }),
        line: "shift",
        message: `Αποτυχία ήδη στο πρώτο γράμμα: το μοτίβο προχωρά μία θέση, i = ${i}.`,
        vars: { i, j },
      });
    }
  }
  r.push({
    state: snap({ at: Math.min(at, n - m), verdict: "none" }),
    line: "none",
    message: `Το μοτίβο δεν χωρά πια στο υπόλοιπο κείμενο: δεν υπάρχει (${r.counters.comparisons} συγκρίσεις).`,
  });
  return { trace: r.steps, index: -1 };
}

/** Upper bound of the naive search: (n − m + 1) alignments × m letters. */
export const naiveWorst = (n: number, m: number) => Math.max(0, n - m + 1) * m;
