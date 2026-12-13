/**
 * A chained hash table that grows, executed for real and recorded. Before a put
 * would push the load factor over the limit, the table doubles and every key is
 * hashed again: its bucket depends on the number of buckets. Also recorded: the
 * tempting copy that keeps the old positions, and a growth spread over the
 * following requests, one old bucket at a time.
 */
import { bucketOf, hash } from "@/lib/algorithms/hash-tables/table";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export const LIMIT = 0.75;
export type Buckets = string[][];
export interface RSOp {
  kind: "put" | "get";
  key: string;
}

export interface RSState {
  /** the table in use, or the one being emptied while `fresh` exists */
  table: Buckets;
  fresh?: Buckets;
  /** every key in order of arrival (drawing order, and who is still waiting) */
  order: string[];
  op?: RSOp;
  n?: number;
  /** the key of a put that has not been stored yet */
  waiting?: boolean;
  /** the put would push the load factor over the limit */
  over?: boolean;
  /** key moved in this step, with its old and new bucket */
  move?: { key: string; from: number; to: number };
  /** bucket being examined */
  look?: { in: "table" | "fresh"; bucket: number; found?: boolean };
  stored?: boolean;
  hit?: boolean;
  miss?: boolean;
  /** the key exists, but not where the search looked */
  lost?: number;
}

export interface RSRun {
  trace: Trace<RSState>;
  before: RSState;
  after: RSState;
}

export const empty = (m: number): Buckets => Array.from({ length: m }, () => []);
export const sizeOf = (t: Buckets) => t.reduce((a, b) => a + b.length, 0);
const add = (t: Buckets, b: number, key: string) => t.map((c, k) => (k === b ? [...c, key] : c));
const drop = (t: Buckets, key: string) =>
  t.map((c) => (c.includes(key) ? c.filter((x) => x !== key) : c));
export const opName = (op: RSOp) => `${op.kind}("${op.key}")`;
const modText = (key: string, m: number) => `${hash(key)} mod ${m} = ${bucketOf(key, m)}`;
const load = (n: number, m: number) =>
  (n / m).toLocaleString("el-GR", { maximumFractionDigits: 2 });

export interface GrowOptions {
  table?: Buckets;
  order?: string[];
  /** never = fixed size; copy = keep the old positions (wrong) */
  grow?: "rehash" | "copy" | "never";
}

/**
 * Counter: moves (keys moved by growing). Lines: pt-check|grow|store|same,
 * gr-new|move|done, gw-copy, gt-home|cmp|hit|none.
 */
export function traceTable(
  ops: RSOp[],
  { table = empty(4), order = table.flat(), grow = "rehash" }: GrowOptions = {},
): RSRun {
  const rec = new TraceRecorder<RSState>(["moves"]);
  const before: RSState = { table, order };
  let t = table;
  let seen = order;
  let s = before;
  const push = (line: string, message: string) => rec.push({ state: s, line, message });

  ops.forEach((op, n) => {
    const { key } = op;
    if (op.kind === "get") {
      const b = bucketOf(key, t.length);
      const base = { table: t, order: seen, op, n };
      s = { ...base, look: { in: "table", bucket: b } };
      push("gt-home", `${opName(op)}: ${modText(key, t.length)}.`);
      if (t[b].includes(key)) {
        s = { ...base, look: { in: "table", bucket: b, found: true }, hit: true };
        push("gt-hit", `Το «${key}» είναι στον κάδο ${b}.`);
        return;
      }
      const real = t.findIndex((c) => c.includes(key));
      s = {
        ...base,
        look: { in: "table", bucket: b },
        miss: true,
        lost: real >= 0 ? real : undefined,
      };
      push(
        "gt-none",
        real >= 0
          ? `Ο κάδος ${b} δεν έχει το «${key}». Απάντηση: «δεν υπάρχει». **Λάθος**: είναι ακόμη στον κάδο ${real}.`
          : `Ο κάδος ${b} δεν έχει το «${key}»: δεν υπάρχει στον πίνακα.`,
      );
      return;
    }

    if (t[bucketOf(key, t.length)].includes(key)) {
      const b = bucketOf(key, t.length);
      s = { table: t, order: seen, op, n, look: { in: "table", bucket: b, found: true } };
      push("pt-same", `Το «${key}» υπάρχει ήδη στον κάδο ${b}: αλλάζει μόνο η τιμή του.`);
      return;
    }
    const size = sizeOf(t);
    if (!seen.includes(key)) seen = [...seen, key];
    if (grow !== "never") {
      const over = size + 1 > LIMIT * t.length;
      s = { table: t, order: seen, op, n, waiting: true, over };
      push(
        "pt-check",
        `${opName(op)}: με αυτό θα γίνουν ${size + 1} κλειδιά σε ${t.length} κάδους, ${load(size + 1, t.length)}. ${over ? `Πάνω από το ${load(LIMIT, 1)}: ο πίνακας μεγαλώνει πρώτα.` : "Μέσα στο όριο."}`,
      );
      if (over) {
        const m = t.length * 2;
        const base = { order: seen, op, n, waiting: true };
        if (grow === "copy") {
          t = [...t, ...empty(t.length)];
          s = { ...base, table: t };
          push(
            "gw-copy",
            `Ο πίνακας έγινε ${m} κάδων, και κάθε κλειδί έμεινε στη θέση που είχε με ${m / 2}.`,
          );
        } else {
          let old = t;
          let fresh = empty(m);
          s = { ...base, table: old, fresh };
          push(
            "gr-new",
            `Νέος πίνακας με ${m} κάδους, όλοι άδειοι. Ο παλιός μένει ως έχει για λίγο.`,
          );
          old.forEach((chain, from) =>
            chain.forEach((k) => {
              const to = bucketOf(k, m);
              old = drop(old, k);
              fresh = add(fresh, to, k);
              rec.count("moves");
              s = { ...base, table: old, fresh, move: { key: k, from, to } };
              push(
                "gr-move",
                `«${k}»: ${modText(k, m)}. ${from === to ? `Μένει στον ${to}.` : `Από τον ${from} στον ${to}, δηλαδή ${from} + ${m / 2}.`}`,
              );
            }),
          );
          t = fresh;
          s = { ...base, table: t };
          push(
            "gr-done",
            `Ο παλιός πίνακας αφήνεται. Τώρα ${size} κλειδιά σε ${m} κάδους, ${load(size, m)}.`,
          );
        }
      }
    }
    const b = bucketOf(key, t.length);
    const met = t[b];
    t = add(t, b, key);
    s = {
      table: t,
      order: seen,
      op,
      n,
      stored: true,
      look: { in: "table", bucket: b, found: true },
    };
    push(
      "pt-store",
      `«${key}»: ${modText(key, t.length)}. ${met.length ? `Μπαίνει στην αλυσίδα, πάνω από το «${met[met.length - 1]}».` : "Ο κάδος ήταν άδειος."}`,
    );
  });
  return { trace: rec.steps, before, after: s };
}

/**
 * The same growth without the long pause: the new table is allocated by a put
 * that stores only its own key, and every later request first moves one old
 * bucket. While both tables live, a search asks the old one and then the new.
 * Counter: moves, per request. Lines: sp-new|store, st-move|done,
 * sg-old|new|hit|none.
 */
export function traceSlowGrowth(table: Buckets, first: string, gets: string[]): RSRun {
  const rec = new TraceRecorder<RSState>(["moves"]);
  const m = table.length * 2;
  const order = [...table.flat(), first];
  const before: RSState = { table, order: table.flat() };
  let old: Buckets | undefined = table;
  let fresh = empty(m);
  let s: RSState = { table, fresh, order, op: { kind: "put", key: first }, n: 0, waiting: true };
  const push = (line: string, message: string) => rec.push({ state: s, line, message });
  const tables = () => (old ? { table: old, fresh } : { table: fresh });

  push(
    "sp-new",
    `put("${first}"): νέος πίνακας με ${m} κάδους. Κανένα κλειδί δεν μετακινείται ακόμη.`,
  );
  const b0 = bucketOf(first, m);
  fresh = add(fresh, b0, first);
  s = {
    ...tables(),
    order,
    op: { kind: "put", key: first },
    n: 0,
    stored: true,
    look: { in: "fresh", bucket: b0, found: true },
  };
  push(
    "sp-store",
    `Το «${first}» μπαίνει κατευθείαν στον νέο: ${modText(first, m)}. Η εισαγωγή τελείωσε.`,
  );

  gets.forEach((key, i) => {
    rec.counters.moves = 0;
    const op: RSOp = { kind: "get", key };
    const base = { order, op, n: i + 1 };
    if (old) {
      const from = old.findIndex((c) => c.length > 0);
      for (const k of old[from] ?? []) {
        const to = bucketOf(k, m);
        old = drop(old, k);
        fresh = add(fresh, to, k);
        rec.count("moves");
        s = { ...base, ...tables(), move: { key: k, from, to } };
        push(
          "st-move",
          `Πριν από το ${opName(op)}, μεταφέρουμε τον κάδο ${from}: το «${k}» πάει στον ${to}.`,
        );
      }
      if (sizeOf(old) === 0) {
        old = undefined;
        s = { ...base, ...tables() };
        push("st-done", "Ο παλιός πίνακας άδειασε και αφήνεται. Η μεταφορά τελείωσε.");
      }
    }
    if (old) {
      const b = bucketOf(key, old.length);
      const found = old[b].includes(key);
      s = { ...base, ...tables(), look: { in: "table", bucket: b, found }, hit: found };
      push(
        found ? "sg-hit" : "sg-old",
        found
          ? `${opName(op)}: στον παλιό πίνακα, κάδος ${b}. Βρέθηκε.`
          : `${opName(op)}: στον παλιό πίνακα, ο κάδος ${b} δεν το έχει. Ίσως έχει ήδη μεταφερθεί.`,
      );
      if (found) return;
    }
    const b = bucketOf(key, m);
    const found = fresh[b].includes(key);
    s = {
      ...base,
      ...tables(),
      look: { in: old ? "fresh" : "table", bucket: b, found },
      hit: found,
      miss: !found,
    };
    push(
      found ? "sg-new" : "sg-none",
      found
        ? `Στον νέο πίνακα, κάδος ${b}: το «${key}» βρέθηκε.`
        : `Ούτε ο κάδος ${b} του νέου πίνακα έχει το «${key}»: δεν υπάρχει.`,
    );
  });
  return { trace: rec.steps, before, after: s };
}

export type Policy = "double" | "plus4";

/** Keys moved by each of `puts` insertions into a table that starts with 4 buckets. */
export function movesPerPut(puts: number, policy: Policy): number[] {
  let m = 4;
  return Array.from({ length: puts }, (_, size) => {
    if (size + 1 <= LIMIT * m) return 0;
    m = policy === "double" ? m * 2 : m + 4;
    return size;
  });
}
export const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** last `bits` binary digits of a hash (negative hashes in two's complement) */
export const lowBits = (key: string, bits: number) =>
  (hash(key) & (2 ** bits - 1)).toString(2).padStart(bits, "0");
