/**
 * A hash table with one slot per bucket, executed for real and recorded.
 * The hash is the polynomial 31·h + code in 32-bit arithmetic, the same value
 * Java's String.hashCode returns. What to do when two keys need the same bucket
 * is the next lesson: here the table only detects it and refuses the second key.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export const BUCKETS = 8;

export interface Entry {
  key: string;
  value: number;
}
export type HTOp =
  { kind: "put"; key: string; value: number } | { kind: "get" | "remove"; key: string };

export interface HTState {
  slots: (Entry | null)[];
  /** request being served and its place in the sequence */
  op?: HTOp;
  n?: number;
  /** hash so far, over the first `read` letters */
  h?: number;
  read?: number;
  /** remainder: the bucket the key belongs to */
  bucket?: number;
  /** the bucket has been opened; what was found there */
  look?: "empty" | "same" | "other";
  stored?: boolean;
  hit?: boolean;
  miss?: boolean;
  clash?: boolean;
  removed?: Entry;
  /** plain list instead of a table: position being compared */
  list?: { at?: number; found?: boolean };
}

export interface HTRun {
  trace: Trace<HTState>;
  before: HTState;
  after: HTState;
}

export const hashStep = (h: number, ch: string) => (Math.imul(31, h) + ch.charCodeAt(0)) | 0;
export const hash = (key: string) => key.split("").reduce(hashStep, 0);
export const floorMod = (a: number, m: number) => ((a % m) + m) % m;
export const bucketOf = (key: string, m = BUCKETS) => floorMod(hash(key), m);

export const opText = (op: HTOp) =>
  op.kind === "put" ? `put("${op.key}", ${op.value})` : `${op.kind}("${op.key}")`;

const emptySlots = (m: number): (Entry | null)[] => Array.from({ length: m }, () => null);

/**
 * Run `ops` one after the other. Counters restart with each request: letters
 * read, buckets opened (look), keys compared (cmp). `spell` lists the requests
 * whose hash is recorded letter by letter. Lines: hs-init|loop|ret, bk-mod,
 * pt-look|cmp|clash|set, gt-look|cmp|hit|none, rm-look|cmp|set.
 */
export function traceTable(
  ops: HTOp[],
  { m = BUCKETS, spell = [] as number[], slots = emptySlots(m) } = {},
): HTRun {
  const rec = new TraceRecorder<HTState>(["letters", "look", "cmp"]);
  const before: HTState = { slots };
  let cur = slots;
  let s: HTState = before;
  const push = (line: string, message: string) => rec.push({ state: s, line, message });

  ops.forEach((op, n) => {
    for (const c of ["letters", "look", "cmp"]) rec.counters[c] = 0;
    const { key } = op;
    let h = 0;
    if (spell.includes(n)) {
      s = { slots: cur, op, n, h, read: 0 };
      push("hs-init", `${opText(op)}: ξεκινάμε με h = 0.`);
      key.split("").forEach((ch, i) => {
        const prev = h;
        h = hashStep(h, ch);
        rec.count("letters");
        s = { slots: cur, op, n, h, read: i + 1 };
        push(
          "hs-loop",
          `Γράμμα «${ch}», κωδικός ${ch.charCodeAt(0)}: 31 · ${prev} + ${ch.charCodeAt(0)} → ${h}.`,
        );
      });
    } else {
      h = hash(key);
      rec.count("letters", key.length);
    }
    s = { slots: cur, op, n, h, read: key.length };
    push("hs-ret", `${opText(op)}: το hash του «${key}» είναι ${h}.`);

    const b = floorMod(h, m);
    const base = { slots: cur, op, n, h, read: key.length, bucket: b };
    s = base;
    push("bk-mod", `${h} mod ${m} = ${b}: το «${key}» ανήκει στον κάδο ${b}.`);

    const e = cur[b];
    const look = !e ? ("empty" as const) : e.key === key ? ("same" as const) : ("other" as const);
    const p = op.kind === "put" ? "pt" : op.kind === "get" ? "gt" : "rm";
    rec.count("look");
    s = { ...base, look };
    push(
      `${p}-look`,
      e
        ? `Ανοίγουμε τον κάδο ${b}: έχει μέσα το «${e.key}».`
        : `Ανοίγουμε τον κάδο ${b}: είναι άδειος.`,
    );
    if (e) {
      rec.count("cmp");
      push(
        `${p}-cmp`,
        look === "same"
          ? `Σύγκριση κλειδιών: «${e.key}» = «${key}». Είναι αυτό.`
          : `Σύγκριση κλειδιών: «${e.key}» ≠ «${key}». Ίδιος κάδος, άλλο κλειδί.`,
      );
    }
    if (op.kind === "put") {
      if (look === "other") {
        s = { ...base, look, clash: true };
        push(
          "pt-clash",
          `Σύγκρουση: ο κάδος ${b} είναι πιασμένος, και το «${key}» δεν έχει πού να μπει.`,
        );
        return;
      }
      cur = cur.map((x, k) => (k === b ? { key, value: op.value } : x));
      s = { ...base, slots: cur, look, stored: true };
      push(
        "pt-set",
        look === "same"
          ? `Το «${key}» υπήρχε ήδη: η τιμή γίνεται ${op.value} από ${e!.value}.`
          : `Το «${key}» μπαίνει στον κάδο ${b}, με τιμή ${op.value}.`,
      );
    } else if (op.kind === "get") {
      if (look === "same") {
        s = { ...base, look, hit: true };
        push("gt-hit", `Βρέθηκε με μία ματιά: ${opText(op)} = ${e!.value}.`);
      } else {
        s = { ...base, look, miss: true };
        push(
          "gt-none",
          `Το «${key}» δεν υπάρχει: ο κάδος ${b} είναι ο μόνος όπου θα μπορούσε να είναι.`,
        );
      }
    } else if (look === "same") {
      cur = cur.map((x, k) => (k === b ? null : x));
      s = { ...base, slots: cur, look, removed: e! };
      push(
        "rm-set",
        `Το «${key}» διαγράφηκε: ο κάδος ${b} άδειασε, και κανένας άλλος δεν μετακινήθηκε.`,
      );
    } else {
      s = { ...base, look, miss: true };
      push("rm-none", `Το «${key}» δεν υπάρχει, άρα δεν αλλάζει τίποτα.`);
    }
  });
  return { trace: rec.steps, before, after: s };
}

/** The same search in a plain list of entries. Lines: ls-cmp, ls-hit, ls-none. Counter: cmp. */
export function traceListFind(entries: Entry[], key: string, m = BUCKETS): HTRun {
  const rec = new TraceRecorder<HTState>(["cmp"]);
  const slots = Array.from({ length: m }, (_, k) => entries[k] ?? null);
  const op: HTOp = { kind: "get", key };
  const before: HTState = { slots, op, list: {} };
  let s = before;
  for (let at = 0; at < entries.length; at++) {
    const same = entries[at].key === key;
    rec.count("cmp");
    s = { slots, op, list: { at } };
    rec.push({
      state: s,
      line: "ls-cmp",
      message: `Θέση ${at}: «${entries[at].key}» ${same ? "=" : "≠"} «${key}».${same ? "" : " Πάμε στην επόμενη."}`,
    });
    if (same) {
      s = { slots, op, list: { at, found: true } };
      rec.push({
        state: s,
        line: "ls-hit",
        message: `Βρέθηκε στη θέση ${at}, μετά από ${at + 1} συγκρίσεις.`,
      });
      return { trace: rec.steps, before, after: s };
    }
  }
  s = { slots, op, list: {}, miss: true };
  rec.push({ state: s, line: "ls-none", message: `Τέλος της λίστας: το «${key}» δεν υπάρχει.` });
  return { trace: rec.steps, before, after: s };
}

/** Four ways to turn a key into a number. Same key, same number: all four are valid, not all are good. */
export const HASHES = {
  length: { name: "μήκος λέξης", short: "πλήθος γραμμάτων", of: (k: string) => k.length },
  first: { name: "πρώτο γράμμα", short: "κωδικός του πρώτου", of: (k: string) => k.charCodeAt(0) },
  sum: {
    name: "άθροισμα",
    short: "άθροισμα κωδικών",
    of: (k: string) => k.split("").reduce((a, c) => a + c.charCodeAt(0), 0),
  },
  poly: { name: "πολυώνυμο", short: "31 · h + κωδικός", of: hash },
} as const;
export type HashName = keyof typeof HASHES;

/** which keys land in each bucket */
export function distribute(keys: string[], fn: HashName, m = BUCKETS): string[][] {
  const out: string[][] = Array.from({ length: m }, () => []);
  for (const k of keys) out[floorMod(HASHES[fn].of(k), m)].push(k);
  return out;
}

/** shape of a distribution: buckets in use, fullest bucket, mean keys compared to find a stored key */
export function spread(buckets: string[][]) {
  const n = buckets.reduce((a, b) => a + b.length, 0);
  return {
    used: buckets.filter((b) => b.length).length,
    max: Math.max(...buckets.map((b) => b.length)),
    mean: n ? buckets.reduce((a, b) => a + (b.length * (b.length + 1)) / 2, 0) / n : 0,
  };
}
