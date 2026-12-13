/**
 * Two ways to keep keys that hash to the same bucket, executed for real and
 * recorded: separate chaining (every bucket heads a linked list) and open
 * addressing with linear probing (one entry per bucket, try the next one).
 * Hash and bucket are those of the previous lesson.
 */
import {
  BUCKETS,
  bucketOf,
  floorMod,
  hash,
  opText,
  type Entry,
  type HTOp,
} from "@/lib/algorithms/hash-tables/table";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/** mark left by a deletion under open addressing: "someone was here, keep going" */
export const TOMB = "tomb" as const;
export type Slot = Entry | typeof TOMB | null;

interface Common {
  op?: HTOp;
  /** place of the request in the sequence */
  n?: number;
  home?: number;
  look?: "empty" | "tomb" | "same" | "other";
  stored?: boolean;
  hit?: boolean;
  miss?: boolean;
  removed?: Entry;
}
export interface ChainState extends Common {
  mode: "chain";
  chains: Entry[][];
  /** node of the home chain being compared (or written) */
  pos?: number;
}
export interface ProbeState extends Common {
  mode: "probe";
  slots: Slot[];
  /** bucket the request stands at, and every bucket examined so far, in order */
  at?: number;
  trail: number[];
  /** first reusable bucket met so far */
  free?: number;
  full?: boolean;
  /** the search stopped too early: bucket where the key really is */
  lost?: number;
}
export type CHState = ChainState | ProbeState;

export interface CHRun<S extends CHState = CHState> {
  trace: Trace<S>;
  before: S;
  after: S;
}

const homeText = (op: HTOp, m: number) =>
  `${opText(op)}: ${hash(op.key)} mod ${m} = ${bucketOf(op.key, m)}.`;

/**
 * Separate chaining. Counters restart with each request: look (nodes visited),
 * cmp. Lines: cp-home|cmp|same|add, cg-home|cmp|hit|none, cr-home|cmp|cut|none.
 */
export function traceChain(
  ops: HTOp[],
  chains: Entry[][] = Array.from({ length: BUCKETS }, () => []),
): CHRun<ChainState> {
  const m = chains.length;
  const rec = new TraceRecorder<ChainState>(["look", "cmp"]);
  const before: ChainState = { mode: "chain", chains };
  let cur = chains;
  let s = before;
  const push = (line: string, message: string) => rec.push({ state: s, line, message });
  const replace = (b: number, chain: Entry[]) => cur.map((c, k) => (k === b ? chain : c));

  ops.forEach((op, n) => {
    rec.counters.look = rec.counters.cmp = 0;
    const b = bucketOf(op.key, m);
    const chain = cur[b];
    const p = op.kind === "put" ? "cp" : op.kind === "get" ? "cg" : "cr";
    const base = { mode: "chain" as const, chains: cur, op, n, home: b };
    s = base;
    push(
      `${p}-home`,
      `${homeText(op, m)} ${chain.length ? `Η αλυσίδα του κάδου ${b} έχει ${chain.length === 1 ? "έναν κόμβο" : `${chain.length} κόμβους`}.` : `Ο κάδος ${b} είναι άδειος.`}`,
    );
    for (let pos = 0; pos < chain.length; pos++) {
      const e = chain[pos];
      const same = e.key === op.key;
      rec.count("look");
      rec.count("cmp");
      s = { ...base, pos, look: same ? "same" : "other" };
      push(
        `${p}-cmp`,
        same
          ? `«${e.key}» = «${op.key}». Βρέθηκε, στον ${pos + 1}ο κόμβο.`
          : `«${e.key}» ≠ «${op.key}». ${pos + 1 < chain.length ? "Ακολουθούμε τον δείκτη." : "Η αλυσίδα τελείωσε."}`,
      );
      if (!same) continue;
      if (op.kind === "put") {
        cur = replace(
          b,
          chain.map((x, k) => (k === pos ? { key: op.key, value: op.value } : x)),
        );
        s = { ...base, chains: cur, pos, look: "same", stored: true };
        push("cp-same", `Το «${op.key}» υπάρχει ήδη: η τιμή του γίνεται ${op.value}.`);
      } else if (op.kind === "get") {
        s = { ...s, hit: true };
        push("cg-hit", `${opText(op)} = ${e.value}.`);
      } else {
        cur = replace(
          b,
          chain.filter((_, k) => k !== pos),
        );
        s = { ...base, chains: cur, pos, removed: e };
        push(
          "cr-cut",
          pos === 0
            ? `Ο κάδος ${b} δείχνει πια στον επόμενο κόμβο. Το «${op.key}» βγήκε.`
            : `Ο δείκτης του «${chain[pos - 1].key}» παρακάμπτει το «${op.key}». Τίποτα άλλο δεν αλλάζει.`,
        );
      }
      return;
    }
    if (op.kind === "put") {
      cur = replace(b, [...chain, { key: op.key, value: op.value }]);
      s = { ...base, chains: cur, pos: chain.length, stored: true };
      push(
        "cp-add",
        chain.length
          ? `Το «${op.key}» μπαίνει στο τέλος της αλυσίδας, μετά το «${chain[chain.length - 1].key}».`
          : `Το «${op.key}» γίνεται ο πρώτος κόμβος του κάδου ${b}.`,
      );
    } else {
      s = { ...base, miss: true };
      push(`${p}-none`, `Το «${op.key}» δεν υπάρχει στον κάδο ${b}, άρα ούτε στον πίνακα.`);
    }
  });
  return { trace: rec.steps, before, after: s };
}

/**
 * Linear probing. Counters restart with each request: look (buckets examined),
 * cmp. `naive` empties a bucket on removal instead of leaving a mark. Lines:
 * pp-home|next|tomb|empty|same|set|full, pg-home|next|hit|none,
 * pr-home|next|set|none, nr-home|next|set|none.
 */
export function traceProbe(
  ops: HTOp[],
  slots: Slot[] = Array.from({ length: BUCKETS }, () => null),
  { naive = false } = {},
): CHRun<ProbeState> {
  const m = slots.length;
  const rec = new TraceRecorder<ProbeState>(["look", "cmp"]);
  const before: ProbeState = { mode: "probe", slots, trail: [] };
  let cur = slots;
  let s = before;
  const push = (line: string, message: string) => rec.push({ state: s, line, message });
  const replace = (i: number, x: Slot) => cur.map((y, k) => (k === i ? x : y));

  ops.forEach((op, n) => {
    rec.counters.look = rec.counters.cmp = 0;
    const home = bucketOf(op.key, m);
    const p = op.kind === "put" ? "pp" : op.kind === "get" ? "pg" : naive ? "nr" : "pr";
    const trail: number[] = [];
    let free: number | undefined;
    const base = () => ({
      mode: "probe" as const,
      slots: cur,
      op,
      n,
      home,
      trail: [...trail],
      free,
    });
    s = { ...base(), at: home };
    push(`${p}-home`, `${homeText(op, m)} Ξεκινάμε από τον κάδο ${home}.`);

    const giveUp = (at: number, ended: string) => {
      if (op.kind === "put") return;
      const real = cur.findIndex((x) => x && x !== TOMB && x.key === op.key);
      s = { ...base(), at, look: s.look, miss: true, lost: real >= 0 ? real : undefined };
      push(
        `${p}-none`,
        real >= 0
          ? `${ended} Απάντηση: «δεν υπάρχει». **Λάθος**: το «${op.key}» είναι στον κάδο ${real}.`
          : `${ended} Το «${op.key}» δεν υπάρχει.`,
      );
    };

    let i = home;
    let ended = false;
    for (let step = 0; step < m && !ended; step++) {
      const x = cur[i];
      const next = (i + 1) % m;
      rec.count("look");
      trail.push(i);
      if (x === null) {
        ended = true;
        if (op.kind === "put") {
          free ??= i;
          s = { ...base(), at: i, look: "empty" };
          push(
            "pp-empty",
            `Ο κάδος ${i} είναι άδειος: το «${op.key}» σίγουρα δεν υπάρχει πιο πέρα.`,
          );
        } else {
          s = { ...base(), at: i, look: "empty" };
          giveUp(i, `Ο κάδος ${i} είναι άδειος, άρα σταματάμε.`);
          return;
        }
        break;
      }
      if (x === TOMB) {
        if (op.kind === "put") free ??= i;
        s = { ...base(), at: i, look: "tomb" };
        push(
          op.kind === "put" ? "pp-tomb" : `${p}-next`,
          op.kind === "put"
            ? `Ο κάδος ${i} έχει ταφόπλακα: τον θυμόμαστε ως ελεύθερο, και συνεχίζουμε μήπως το κλειδί υπάρχει πιο πέρα.`
            : `Ο κάδος ${i} έχει ταφόπλακα: κάποιος ήταν εδώ, συνεχίζουμε στον ${next}.`,
        );
      } else {
        rec.count("cmp");
        const same = x.key === op.key;
        s = { ...base(), at: i, look: same ? "same" : "other" };
        if (same && op.kind === "put") {
          cur = replace(i, { key: op.key, value: op.value });
          s = { ...base(), at: i, look: "same", stored: true };
          push(
            "pp-same",
            `Το «${op.key}» υπάρχει ήδη στον κάδο ${i}: η τιμή του γίνεται ${op.value}.`,
          );
          return;
        }
        if (same && op.kind === "get") {
          s = { ...s, hit: true };
          push("pg-hit", `Κάδος ${i}: βρέθηκε. ${opText(op)} = ${x.value}.`);
          return;
        }
        if (same) {
          cur = replace(i, naive ? null : TOMB);
          s = { ...base(), at: i, removed: x };
          push(
            `${p}-set`,
            naive
              ? `Το «${op.key}» διαγράφεται, και ο κάδος ${i} μένει εντελώς άδειος.`
              : `Το «${op.key}» διαγράφεται, και στον κάδο ${i} μένει μια ταφόπλακα.`,
          );
          return;
        }
        push(
          `${p}-next`,
          `Κάδος ${i}: «${x.key}» ≠ «${op.key}». ${step + 1 < m ? `Πάμε στον ${next}${next === 0 ? ", από την αρχή του πίνακα" : ""}.` : "Γυρίσαμε όλον τον πίνακα."}`,
        );
      }
      i = next;
    }
    if (op.kind !== "put") return giveUp(trail[trail.length - 1], "Κοιτάξαμε όλους τους κάδους.");
    if (free === undefined) {
      s = { ...base(), at: trail[trail.length - 1], full: true };
      push("pp-full", `Δεν υπάρχει ελεύθερος κάδος: το «${op.key}» δεν χωρά.`);
      return;
    }
    cur = replace(free, { key: op.key, value: op.value });
    s = { ...base(), at: free, stored: true };
    push(
      "pp-set",
      free === home
        ? `Το «${op.key}» μπαίνει στον δικό του κάδο, τον ${free}.`
        : `Το «${op.key}» μπαίνει στον κάδο ${free}, αντί για τον ${home}.`,
    );
  });
  return { trace: rec.steps, before, after: s };
}

/* ---------- how full, how far ---------- */

/** reproducible random keys of five letters */
export function randomKeys(n: number, seed: number): string[] {
  let s = (seed * 7919 + 13) % 2147483647;
  const next = () => (s = (s * 16807) % 2147483647);
  for (let i = 0; i < 8; i++) next();
  const out = new Set<string>();
  while (out.size < n)
    out.add(Array.from({ length: 5 }, () => String.fromCharCode(97 + (next() % 26))).join(""));
  return [...out];
}

export interface LoadProfile {
  /** nodes visited by an unsuccessful search that starts at each bucket */
  chain: number[];
  /** buckets examined by an unsuccessful search that starts at each bucket */
  probe: number[];
  taken: boolean[];
  /** mean over the stored keys of a successful search */
  chainHit: number;
  probeHit: number;
}

/** The same keys in m buckets both ways, with the cost of a search from every bucket. */
export function loadProfile(keys: string[], m: number): LoadProfile {
  if (keys.length >= m) throw new Error("linear probing needs at least one empty bucket");
  const chain = Array<number>(m).fill(0);
  const taken = Array<boolean>(m).fill(false);
  let ch = 0;
  let pr = 0;
  for (const k of keys) {
    const b = floorMod(hash(k), m);
    ch += ++chain[b];
    let i = b;
    let looks = 1;
    while (taken[i]) {
      i = (i + 1) % m;
      looks++;
    }
    taken[i] = true;
    pr += looks;
  }
  const probe = Array<number>(m).fill(1);
  // two passes backwards, so a run that wraps around the end is counted whole
  for (let k = 2 * m - 1; k >= 0; k--) probe[k % m] = taken[k % m] ? probe[(k + 1) % m] + 1 : 1;
  const n = Math.max(1, keys.length);
  return { chain, probe, taken, chainHit: ch / n, probeHit: pr / n };
}

/** longest run of taken buckets, around the end included */
export function longestRun(taken: boolean[]): number {
  let best = 0;
  let run = 0;
  for (let k = 0; k < 2 * taken.length; k++) {
    run = taken[k % taken.length] ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return Math.min(best, taken.length);
}

/** Mean cost of a search at a given load, over several sets of random keys. */
export function meanCosts(load: number, m: number, sets: number) {
  const sum = { chainHit: 0, probeHit: 0, chainMiss: 0, probeMiss: 0 };
  for (let t = 0; t < sets; t++) {
    const p = loadProfile(randomKeys(Math.round(load * m), 100 + t), m);
    sum.chainHit += p.chainHit / sets;
    sum.probeHit += p.probeHit / sets;
    sum.chainMiss += p.chain.reduce((a, b) => a + b, 0) / m / sets;
    sum.probeMiss += p.probe.reduce((a, b) => a + b, 0) / m / sets;
  }
  return sum;
}
