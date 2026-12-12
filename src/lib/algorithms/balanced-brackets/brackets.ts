/**
 * Bracket matching with a stack, executed for real and recorded. The stack
 * keeps the *indices* of the brackets that are still open, so a failure can
 * say where it happened. Characters that are not brackets are read and skipped.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export const CLOSER: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
export const OPENER: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

export type CharKind = "open" | "close" | "other";
export const kindOf = (c: string): CharKind =>
  c in CLOSER ? "open" : c in OPENER ? "close" : "other";

/** ok · wrong: closer of another kind · none: closer with nothing open · left: something never closed */
export type Verdict = "ok" | "wrong" | "none" | "left";

export interface BBState {
  text: string;
  /** index being looked at; −1 before the first read, undefined after the end */
  i?: number;
  /** how many characters have been read */
  read: number;
  /** indices of the open brackets, bottom → top */
  stack: number[];
  /** matched [open, close] index pairs, in the order they closed */
  pairs: [number, number][];
  /** the closer at `close` is being compared with the opener at `open` */
  compare?: { open: number; close: number; ok: boolean };
  /** index that moved in this step */
  hot?: number;
  verdict?: Verdict;
}

export interface BBRun {
  trace: Trace<BBState>;
  before: BBState;
  after: BBState;
  verdict: Verdict;
  /** deepest the stack ever got */
  depth: number;
}

/**
 * Lines: bb-init, bb-read, bb-push, bb-none, bb-check, bb-pop, bb-done.
 * Counters: read, push, pop.
 */
export function traceBrackets(text: string): BBRun {
  const rec = new TraceRecorder<BBState>(["read", "push", "pop"]);
  const before: BBState = { text, read: 0, stack: [], pairs: [] };
  let s = before;
  let depth = 0;
  rec.push({
    state: s,
    line: "bb-init",
    message: "Άδεια στοίβα: ακόμη δεν έχει ανοίξει καμία παρένθεση.",
  });

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const kind = kindOf(c);
    rec.count("read");
    s = { text, i, read: i + 1, stack: s.stack, pairs: s.pairs };
    rec.push({
      state: s,
      line: "bb-read",
      message:
        kind === "open"
          ? `Θέση [${i}]: «${c}». Ανοίγει. Δεν ξέρουμε ακόμη αν θα κλείσει.`
          : kind === "close"
            ? `Θέση [${i}]: «${c}». Κλείνει κάτι. Τι; Θα το πει η κορυφή της στοίβας.`
            : `Θέση [${i}]: «${c}». Δεν είναι παρένθεση, την προσπερνάμε.`,
    });
    if (kind === "open") {
      s = { ...s, stack: [...s.stack, i], hot: i };
      depth = Math.max(depth, s.stack.length);
      rec.count("push");
      rec.push({
        state: s,
        line: "bb-push",
        message: `push «${c}»: περιμένει στην κορυφή το δικό της «${CLOSER[c]}». Ανοιχτές: ${s.stack.length}.`,
      });
    } else if (kind === "close") {
      const open = s.stack.at(-1);
      if (open === undefined) {
        s = { ...s, verdict: "none" };
        rec.push({
          state: s,
          line: "bb-none",
          message: `Η στοίβα είναι άδεια: η «${c}» στη θέση [${i}] δεν έχει τι να κλείσει. Αποτέλεσμα: false.`,
        });
        return { trace: rec.steps, before, after: s, verdict: "none", depth };
      }
      const ok = text[open] === OPENER[c];
      s = {
        ...s,
        compare: { open, close: i, ok },
        ...(ok ? {} : { verdict: "wrong" as const }),
      };
      rec.push({
        state: s,
        line: "bb-check",
        message: ok
          ? `Κορυφή: «${text[open]}» από τη θέση [${open}]. Ίδιο είδος με την «${c}»: ταιριάζουν.`
          : `Κορυφή: «${text[open]}» από τη θέση [${open}]. Η «${c}» δεν την κλείνει: άλλο είδος. Αποτέλεσμα: false.`,
      });
      if (!ok) return { trace: rec.steps, before, after: s, verdict: "wrong", depth };
      s = {
        ...s,
        compare: undefined,
        stack: s.stack.slice(0, -1),
        pairs: [...s.pairs, [open, i]],
        hot: open,
      };
      rec.count("pop");
      rec.push({
        state: s,
        line: "bb-pop",
        message: `pop: το ζευγάρι [${open}]–[${i}] έκλεισε. Ανοιχτές: ${s.stack.length}.`,
      });
    }
  }

  const verdict: Verdict = s.stack.length === 0 ? "ok" : "left";
  s = { text, read: s.read, stack: s.stack, pairs: s.pairs, verdict };
  rec.push({
    state: s,
    line: "bb-done",
    message:
      verdict === "ok"
        ? "Το κείμενο τελείωσε και η στοίβα είναι άδεια: κάθε παρένθεση βρήκε το ταίρι της. Αποτέλεσμα: true."
        : `Το κείμενο τελείωσε, αλλά στη στοίβα ${s.stack.length === 1 ? "έμεινε μία ανοιχτή" : `έμειναν ${s.stack.length} ανοιχτές`}: ${s.stack.map((k) => `«${text[k]}» [${k}]`).join(", ")}. Αποτέλεσμα: false.`,
  });
  return { trace: rec.steps, before, after: s, verdict, depth };
}

/** How many of each bracket the text has: what a plain counter would see. */
export function bracketCounts(text: string): { open: string; opens: number; closes: number }[] {
  return Object.keys(CLOSER)
    .map((open) => ({
      open,
      opens: [...text].filter((c) => c === open).length,
      closes: [...text].filter((c) => c === CLOSER[open]).length,
    }))
    .filter((r) => r.opens + r.closes > 0);
}

/** Reference for tests: erase adjacent pairs until nothing changes. */
export function balancedByErasing(text: string): boolean {
  let t = [...text].filter((c) => kindOf(c) !== "other").join("");
  for (;;) {
    const n = t.replace(/\(\)|\[\]|\{\}/g, "");
    if (n === t) return t === "";
    t = n;
  }
}
