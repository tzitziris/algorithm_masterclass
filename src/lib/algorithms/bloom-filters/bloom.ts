/**
 * A Bloom filter in front of a slow store. Adding a key sets k bits, asking
 * reads up to k bits, and only a «maybe» reaches the store. Everything is
 * executed for real: bits come from two independent hashes of the key, and the
 * error rates are counted on thousands of absent keys.
 */
import { randomKeys } from "@/lib/algorithms/collision-handling/collisions";
import { floorMod, hash } from "@/lib/algorithms/hash-tables/table";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface FilterSize {
  /** bits */
  m: number;
  /** hash functions */
  k: number;
}
/** FNV-1a over the characters, made odd so that the k steps never collapse */
export const fnv = (key: string) => {
  let h = 0x811c9dc5 | 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  return h | 1;
};
/** the i-th bit of a key: hash + i · fnv, in 32-bit arithmetic as in Java */
const bitOf = (a: number, b: number, i: number, m: number) =>
  floorMod((a + Math.imul(i, b)) | 0, m);
export const bitsOf = (key: string, { m, k }: FilterSize) =>
  Array.from({ length: k }, (_, i) => bitOf(hash(key), fnv(key), i, m));

/** stopped: answered by the filter · hit: the store has it · wasted: the store was asked in vain · added / removed */
export type ReqStatus = "wait" | "now" | "stopped" | "hit" | "wasted" | "added" | "removed";
export interface Request {
  key: string;
  status: ReqStatus;
}
export interface BFState {
  size: FilterSize;
  bits: boolean[];
  /** keys of the store: the truth, which the filter does not know */
  db: string[];
  /** false: there is no filter, every request goes to the store */
  filter: boolean;
  requests: Request[];
  at?: number;
  /** bits computed so far for the current key */
  idx: number[];
  /** the last bit was read as 0 */
  zero?: boolean;
  /** the last bit was already 1 when it was set */
  shared?: boolean;
  verdict?: "no" | "maybe";
  /** the request has reached the store */
  inDb?: boolean;
  /** the answer disagrees with the truth */
  wrong?: "positive" | "negative";
}
/** check: ask only the filter · ask: ask the filter and then, if needed, the store */
export type BFOp = { kind: "add" | "check" | "ask" | "remove"; key: string };
export interface BFRun {
  trace: Trace<BFState>;
  after: BFState;
}
export const emptyFilter = (size: FilterSize, filter = true): BFState => ({
  size,
  bits: Array.from({ length: size.m }, () => false),
  db: [],
  filter,
  requests: [],
  idx: [],
});

/** Names of the stored keys that set a bit. */
export const settersOf = (db: string[], bit: number, size: FilterSize) =>
  db.filter((key) => bitsOf(key, size).includes(bit));

/**
 * Serve `ops` in order. Lines: ad-begin|set, mc-begin|bit|no|maybe,
 * tk-skip|db|hit|none, rm-begin|clear, dr-begin|db|hit|none (no filter).
 * Counters: bits (read while asking), trips (questions to the store).
 */
export function traceFilter(ops: BFOp[], start: BFState): BFRun {
  const rec = new TraceRecorder<BFState>(["bits", "trips"]);
  const { size } = start;
  let s: BFState = {
    ...start,
    requests: ops.map(({ key }) => ({ key, status: "wait" })),
    at: undefined,
    idx: [],
    zero: undefined,
    shared: undefined,
    verdict: undefined,
    inDb: undefined,
    wrong: undefined,
  };
  const push = (line: string, message: string, next: Partial<BFState>) => {
    s = { ...s, ...next };
    rec.push({ state: s, line, message });
  };
  const status = (at: number, to: ReqStatus) =>
    s.requests.map((r, i) => (i === at ? { ...r, status: to } : r));

  ops.forEach(({ kind, key }, at) => {
    const all = bitsOf(key, size);
    const begin = (line: string, message: string, next: Partial<BFState> = {}) =>
      push(line, message, {
        requests: status(at, "now"),
        at,
        idx: [],
        zero: undefined,
        shared: undefined,
        verdict: undefined,
        inDb: undefined,
        wrong: undefined,
        ...next,
      });

    if (kind === "add") {
      const known = s.db.includes(key);
      begin("ad-begin", `Νέο όνομα «${key}». Γράφεται στη βάση, και τώρα μπαίνει στο φίλτρο.`, {
        db: known ? s.db : [...s.db, key],
      });
      all.forEach((b, i) => {
        const shared = s.bits[b];
        push(
          "ad-set",
          `h${i + 1}("${key}") = ${b}: ${shared ? `το bit ${b} ήταν ήδη 1, δεν αλλάζει τίποτα.` : `το bit ${b} γίνεται 1.`}`,
          {
            bits: s.bits.map((x, j) => x || j === b),
            idx: all.slice(0, i + 1),
            shared,
            requests: i === all.length - 1 ? status(at, "added") : s.requests,
          },
        );
      });
      return;
    }

    if (kind === "remove") {
      begin("rm-begin", `Διαγραφή του «${key}» από τη βάση. Ας μηδενίσουμε και τα bit του.`, {
        db: s.db.filter((x) => x !== key),
      });
      all.forEach((b, i) => {
        const others = settersOf(s.db, b, size);
        push(
          "rm-clear",
          `h${i + 1}("${key}") = ${b}: το bit ${b} γίνεται 0.${others.length ? ` Το χρειαζόταν όμως και το «${others[0]}».` : ""}`,
          {
            bits: s.bits.map((x, j) => x && j !== b),
            idx: all.slice(0, i + 1),
            requests: i === all.length - 1 ? status(at, "removed") : s.requests,
          },
        );
      });
      return;
    }

    const there = s.db.includes(key);
    if (s.filter) {
      begin("mc-begin", `Ερώτηση: είναι πιασμένο το «${key}»;`);
      for (let i = 0; i < all.length; i++) {
        const b = all[i];
        rec.count("bits");
        const one = s.bits[b];
        push("mc-bit", `h${i + 1}("${key}") = ${b}: το bit ${b} είναι ${one ? 1 : 0}.`, {
          idx: all.slice(0, i + 1),
          zero: !one,
        });
        if (one) continue;
        push(
          "mc-no",
          there
            ? `Το φίλτρο λέει όχι, και κάνει λάθος: το «${key}» υπάρχει στη βάση.`
            : `Σίγουρα όχι. Αν το «${key}» είχε μπει, το bit ${b} θα ήταν 1.`,
          {
            verdict: "no",
            wrong: there ? "negative" : undefined,
            requests: kind === "check" ? status(at, "stopped") : s.requests,
          },
        );
        if (kind === "ask")
          push("tk-skip", `Απαντάμε «ελεύθερο» χωρίς να ρωτήσουμε τη βάση.`, {
            requests: status(at, "stopped"),
          });
        return;
      }
      push("mc-maybe", `Όλα τα bit του είναι 1: ίσως. Το φίλτρο δεν μπορεί να πει κάτι παραπάνω.`, {
        verdict: "maybe",
      });
      if (kind === "check") return;
    } else begin("dr-begin", `Ερώτηση: είναι πιασμένο το «${key}»;`);

    const p = s.filter ? "tk" : "dr";
    rec.count("trips");
    push(`${p}-db`, `Ρωτάμε τη βάση για το «${key}». Αυτή είναι η αργή πράξη.`, { inDb: true });
    if (there)
      push(`${p}-hit`, `Η βάση το έχει: το «${key}» είναι πιασμένο.`, {
        requests: status(at, "hit"),
      });
    else
      push(
        `${p}-none`,
        s.filter
          ? `Η βάση δεν το έχει. Ψευδώς θετικό: η ερώτηση έγινε άδικα, η απάντηση όμως είναι σωστή.`
          : `Η βάση δεν το έχει: το «${key}» είναι ελεύθερο. Η αργή ερώτηση έγινε άδικα.`,
        { requests: status(at, "wasted"), wrong: s.filter ? "positive" : undefined },
      );
  });
  return { trace: rec.steps, after: s };
}

/** State of a filter that holds `keys`, with nothing in progress. */
export function filterWith(keys: string[], size: FilterSize): BFState {
  return keys.reduce<BFState>((s, key) => {
    const own = bitsOf(key, size);
    return {
      ...s,
      db: s.db.includes(key) ? s.db : [...s.db, key],
      bits: s.bits.map((x, i) => x || own.includes(i)),
    };
  }, emptyFilter(size));
}

/* ---------- error rates ---------- */

const SETS = 4;
const ASKED = 4000;
const MOST = 400;
let pool: { a: Int32Array; b: Int32Array } | undefined;
/** hashes of the sample: SETS groups of keys to add, then the absent keys */
function sample() {
  if (pool) return pool;
  const keys = randomKeys(SETS * MOST + ASKED, 11);
  pool = { a: Int32Array.from(keys, hash), b: Int32Array.from(keys, fnv) };
  return pool;
}

/**
 * Share of absent keys that a filter holding `n` keys calls «maybe», counted
 * on 4.000 absent keys for each of 4 different sets of stored keys (n ≤ 400).
 */
export function measuredRate(n: number, { m, k }: FilterSize): number {
  const { a, b } = sample();
  let maybe = 0;
  for (let t = 0; t < SETS; t++) {
    const bits = new Uint8Array(m);
    for (let j = t * MOST; j < t * MOST + n; j++)
      for (let i = 0; i < k; i++) bits[bitOf(a[j], b[j], i, m)] = 1;
    for (let j = SETS * MOST; j < SETS * MOST + ASKED; j++) {
      let i = 0;
      while (i < k && bits[bitOf(a[j], b[j], i, m)]) i++;
      if (i === k) maybe++;
    }
  }
  return maybe / (SETS * ASKED);
}
/** the textbook estimate (1 − e^(−kn/m))^k */
export const theoryRate = (n: number, { m, k }: FilterSize) => (1 - Math.exp((-k * n) / m)) ** k;
/** hash functions that minimise the estimate, for `perKey` bits per key */
export const bestK = (perKey: number) => Math.max(1, Math.round(perKey * Math.LN2));
/** bits per key needed for an error rate, with the best number of hash functions */
export const bitsFor = (rate: number) => -Math.log(rate) / Math.LN2 ** 2;
