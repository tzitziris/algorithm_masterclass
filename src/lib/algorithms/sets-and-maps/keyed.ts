/**
 * Sets and maps at work: one chained table of eight buckets that holds bare
 * keys (set) or a value per key (map), fed by a row of items. Every loop is
 * executed for real and recorded. `look` counts the lookups in the table,
 * `list` the comparisons the same lookups would need in a plain list.
 */
import { BUCKETS, bucketOf, floorMod, hash } from "@/lib/algorithms/hash-tables/table";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/** set: no value · count: how many · pair: position of the number · group: words of the group */
export type Mode = "set" | "count" | "pair" | "group";
export type Value = null | number | string[];
export interface Entry {
  key: string;
  value: Value;
}
export type Table = Entry[][];
/** new: gave a new key · old: its key existed · hit / miss: answer of a question */
export type ItemStatus = "wait" | "now" | "new" | "old" | "hit" | "miss";
export interface Item {
  text: string;
  status: ItemStatus;
}

export interface SMState {
  mode: Mode;
  table: Table;
  input: Item[];
  /** item being served */
  at?: number;
  /** key being looked up, once it is known, and its bucket */
  key?: string;
  bucket?: number;
  found?: boolean;
  /** key whose entry was just created or changed */
  wrote?: string;
  out: string[];
}
export interface SMRun {
  trace: Trace<SMState>;
  before: SMState;
  after: SMState;
}

/** Java's hashCode: a number is its own hash, a text uses 31·h + code */
export const hashOf = (key: string, mode: Mode) => (mode === "pair" ? Number(key) : hash(key));
export const home = (key: string, mode: Mode) =>
  mode === "pair" ? floorMod(Number(key), BUCKETS) : bucketOf(key);
export const modText = (key: string, mode: Mode) =>
  `${hashOf(key, mode)} mod ${BUCKETS} = ${home(key, mode)}`;
export const letters = (word: string) => [...word].sort().join("");
export const emptyTable = (): Table => Array.from({ length: BUCKETS }, () => []);
export const entries = (t: Table) => t.flat();
export const find = (t: Table, key: string) => entries(t).find((e) => e.key === key);
export const tableOf = (keys: string[]): Table =>
  keys.reduce<Table>((t, key) => write(t, "set", key, null), emptyTable());

function write(t: Table, mode: Mode, key: string, value: Value): Table {
  const b = home(key, mode);
  return t.map((c, k) => {
    if (k !== b) return c;
    return c.some((e) => e.key === key)
      ? c.map((e) => (e.key === key ? { key, value } : e))
      : [...c, { key, value }];
  });
}

/** Shared bookkeeping of every loop below. */
function recorder(mode: Mode, items: string[], table: Table) {
  const rec = new TraceRecorder<SMState>(["look", "list"]);
  /** keys in the order they were stored: what a plain list would scan */
  const order = entries(table).map((e) => e.key);
  let s: SMState = {
    mode,
    table,
    input: items.map((text) => ({ text, status: "wait" })),
    out: [],
  };
  const before = s;
  const push = (line: string, message: string, next: Partial<SMState>) => {
    s = { ...s, ...next };
    rec.push({ state: s, line, message });
  };
  return {
    rec,
    push,
    get s() {
      return s;
    },
    /** input row with item `at` marked */
    mark: (at: number, status: ItemStatus) =>
      s.input.map((x, k) => (k === at ? { ...x, status } : x)),
    next(line: string, at: number, message: string) {
      push(line, message, {
        at,
        input: s.input.map((x, k) => (k === at ? { ...x, status: "now" } : x)),
        key: undefined,
        bucket: undefined,
        found: undefined,
        wrote: undefined,
      });
    },
    look(line: string, key: string, message: (found: boolean) => string) {
      const at = order.indexOf(key);
      const found = at >= 0;
      rec.count("look");
      rec.count("list", found ? at + 1 : order.length);
      push(line, message(found), { key, bucket: home(key, mode), found });
      return found;
    },
    store(key: string, value: Value) {
      if (!order.includes(key)) order.push(key);
      return { table: write(s.table, mode, key, value), wrote: key };
    },
    end: (): SMRun => ({ trace: rec.steps, before, after: s }),
  };
}

/** contains / get, one question per item. Lines: hs-look|yes|no for a set, gt-look|hit|none for a map. */
export function traceAsk(table: Table, keys: string[], mode: "set" | "count" = "set"): SMRun {
  const r = recorder(mode, keys, table);
  const set = mode === "set";
  keys.forEach((key, i) => {
    r.next(
      set ? "hs-begin" : "gt-begin",
      i,
      set ? `Ερώτηση: υπάρχει το «${key}»;` : `Ερώτηση: ποια τιμή έχει το «${key}»;`,
    );
    const b = home(key, mode);
    const found = r.look(
      set ? "hs-look" : "gt-look",
      key,
      (f) =>
        `${modText(key, mode)}: ανοίγουμε τον κάδο ${b}. ${f ? `Έχει το «${key}».` : "Δεν είναι εδώ."}`,
    );
    if (found) {
      const v = find(table, key)!.value;
      r.push(
        set ? "hs-yes" : "gt-hit",
        set ? `Ναι, το «${key}» είναι μέσα.` : `get("${key}") = ${v}.`,
        { input: r.mark(i, "hit"), out: [...r.s.out, set ? `${key}: ναι` : `${key} → ${v}`] },
      );
    } else
      r.push(
        set ? "hs-no" : "gt-none",
        set
          ? `Όχι. Δεν χρειάζεται να κοιτάξουμε άλλο κάδο.`
          : `Δεν υπάρχει τέτοιο κλειδί: η απάντηση είναι null, όχι 0.`,
        { input: r.mark(i, "miss"), out: [...r.s.out, set ? `${key}: όχι` : `${key} → null`] },
      );
  });
  return r.end();
}

/** Keep the first of each. Lines: dd-next, dd-look, dd-skip, dd-add. */
export function traceUnique(items: string[]): SMRun {
  const r = recorder("set", items, emptyTable());
  items.forEach((key, i) => {
    r.next("dd-next", i, `Επόμενο: «${key}».`);
    const found = r.look(
      "dd-look",
      key,
      (f) =>
        `${modText(key, "set")}: ${f ? `το «${key}» είναι ήδη μέσα.` : `το «${key}» δεν υπάρχει ακόμη.`}`,
    );
    if (found)
      r.push("dd-skip", `Διπλότυπο, το προσπερνάμε. Το set δεν αλλάζει.`, {
        input: r.mark(i, "old"),
      });
    else
      r.push("dd-add", `Πρώτη φορά: το «${key}» μπαίνει στο set και στο αποτέλεσμα.`, {
        ...r.store(key, null),
        input: r.mark(i, "new"),
        out: [...r.s.out, key],
      });
  });
  return r.end();
}

/** Which items are also in the set `keys`. Lines: cm-next, cm-look, cm-take, cm-drop. */
export function traceCommon(keys: string[], items: string[]): SMRun {
  const r = recorder("set", items, tableOf(keys));
  items.forEach((key, i) => {
    r.next("cm-next", i, `Επόμενο από τη δεύτερη συλλογή: «${key}».`);
    const found = r.look(
      "cm-look",
      key,
      (f) =>
        `${modText(key, "set")}: ${f ? `το «${key}» υπάρχει και στο set.` : `το «${key}» δεν είναι στο set.`}`,
    );
    if (found)
      r.push("cm-take", `Κοινό: το «${key}» μπαίνει στο αποτέλεσμα.`, {
        input: r.mark(i, "hit"),
        out: [...r.s.out, key],
      });
    else r.push("cm-drop", `Δεν είναι κοινό, συνεχίζουμε.`, { input: r.mark(i, "miss") });
  });
  return r.end();
}

/** How many of each. Lines: ct-next, ct-look, ct-more, ct-one. */
export function traceCount(items: string[]): SMRun {
  const r = recorder("count", items, emptyTable());
  items.forEach((key, i) => {
    r.next("ct-next", i, `Επόμενο: «${key}».`);
    const found = r.look(
      "ct-look",
      key,
      (f) =>
        `${modText(key, "count")}: ${f ? `το «${key}» υπάρχει, με τιμή ${find(r.s.table, key)!.value}.` : `το «${key}» δεν υπάρχει ακόμη.`}`,
    );
    if (found) {
      const v = find(r.s.table, key)!.value as number;
      r.push(
        "ct-more",
        `Η τιμή του «${key}» γίνεται ${v + 1} από ${v}. Το κλειδί δεν μετακινείται.`,
        {
          ...r.store(key, v + 1),
          input: r.mark(i, "old"),
        },
      );
    } else
      r.push("ct-one", `Πρώτη φορά: το «${key}» μπαίνει με τιμή 1.`, {
        ...r.store(key, 1),
        input: r.mark(i, "new"),
      });
  });
  return r.end();
}

/** Two numbers with a given sum, in one pass. Lines: pr-next, pr-look, pr-hit, pr-put, pr-none. */
export function tracePair(nums: number[], target: number): SMRun {
  const r = recorder("pair", nums.map(String), emptyTable());
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    r.next("pr-next", i, `Θέση ${i}: ${nums[i]}. Για άθροισμα ${target} λείπει το ${need}.`);
    const found = r.look(
      "pr-look",
      String(need),
      (f) =>
        `Έχουμε δει το ${need}; ${modText(String(need), "pair")}: ${f ? `ναι, στη θέση ${find(r.s.table, String(need))!.value}.` : "όχι."}`,
    );
    if (found) {
      const j = find(r.s.table, String(need))!.value as number;
      const input = r.s.input.map((x, k) =>
        k === i || k === j ? { ...x, status: "hit" as const } : x,
      );
      r.push("pr-hit", `Βρέθηκε: ${need} + ${nums[i]} = ${target}, θέσεις ${j} και ${i}.`, {
        input,
        out: [String(j), String(i)],
      });
      return r.end();
    }
    r.push(
      "pr-put",
      `Κρατάμε το ${nums[i]} με τη θέση του, ${i}, μήπως το χρειαστεί κάποιο επόμενο.`,
      {
        ...r.store(String(nums[i]), i),
        input: r.mark(i, "new"),
        key: undefined,
        bucket: undefined,
        found: undefined,
      },
    );
  }
  r.push("pr-none", `Τέλος: κανένα ζευγάρι δεν δίνει ${target}.`, {
    at: undefined,
    wrote: undefined,
  });
  return r.end();
}

/** Words with the same letters together. Lines: gr-key, gr-look, gr-add, gr-new. */
export function traceGroup(words: string[]): SMRun {
  const r = recorder("group", words, emptyTable());
  words.forEach((w, i) => {
    const key = letters(w);
    r.next(
      "gr-key",
      i,
      `Επόμενη λέξη: «${w}». Με τα γράμματα στη σειρά, το κλειδί της είναι «${key}».`,
    );
    const found = r.look(
      "gr-look",
      key,
      (f) =>
        `${modText(key, "group")}: ${f ? `υπάρχει ήδη ομάδα «${key}».` : `δεν υπάρχει ομάδα «${key}».`}`,
    );
    const list = found ? (find(r.s.table, key)!.value as string[]) : [];
    r.push(
      found ? "gr-add" : "gr-new",
      found
        ? `Η «${w}» μπαίνει στην ομάδα: ${[...list, w].join(", ")}.`
        : `Νέα ομάδα «${key}», με πρώτη λέξη την «${w}».`,
      { ...r.store(key, [...list, w]), input: r.mark(i, found ? "old" : "new") },
    );
  });
  return r.end();
}

/* ---------- iteration order ---------- */

export interface OrderState {
  table: Table;
  /** insertion order, and the same keys sorted */
  linked: string[];
  sorted: string[];
  key?: string;
  again?: boolean;
}
export const compareKeys = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** The same keys stored in three kinds of set. Lines: or-hash, or-link, or-tree, or-same. */
export function traceOrders(keys: string[]): { trace: Trace<OrderState>; after: OrderState } {
  const rec = new TraceRecorder<OrderState>([]);
  let s: OrderState = { table: emptyTable(), linked: [], sorted: [] };
  for (const key of keys) {
    const again = s.linked.includes(key);
    const push = (line: string, message: string, next: Partial<OrderState>) => {
      s = { ...s, ...next, key, again };
      rec.push({ state: s, line, message });
    };
    if (again) {
      push("or-same", `Το «${key}» υπάρχει και στα τρία: δεν αλλάζει τίποτα, ούτε η σειρά.`, {});
      continue;
    }
    push(
      "or-hash",
      `HashSet: το «${key}» πάει στον κάδο ${home(key, "set")}, όπου βγάζει το hash.`,
      {
        table: write(s.table, "set", key, null),
      },
    );
    push("or-link", `LinkedHashSet: το «${key}» μπαίνει και στο τέλος της λίστας.`, {
      linked: [...s.linked, key],
    });
    const at = s.sorted.filter((k) => compareKeys(k, key) < 0).length;
    push("or-tree", `TreeSet: το «${key}» μπαίνει στη θέση ${at} της αλφαβητικής σειράς.`, {
      sorted: [...s.sorted.slice(0, at), key, ...s.sorted.slice(at)],
    });
  }
  return { trace: rec.steps, after: s };
}

/* ---------- nearest key ---------- */

export interface Tier {
  from: number;
  off: number;
}
export interface FloorState {
  q: number;
  lo: number;
  hi: number;
  mid?: number;
  /** best answer so far */
  best: number;
  done?: boolean;
}

/** Largest key ≤ q among sorted keys. Lines: fl-init, fl-take, fl-drop, fl-end. Counter: cmp. */
export function traceFloor(
  keys: number[],
  q: number,
): { trace: Trace<FloorState>; after: FloorState } {
  const rec = new TraceRecorder<FloorState>(["cmp"]);
  let s: FloorState = { q, lo: 0, hi: keys.length - 1, best: -1 };
  const push = (line: string, message: string, next: Partial<FloorState>) => {
    s = { ...s, ...next };
    rec.push({ state: s, line, message });
  };
  push("fl-init", `Ψάχνουμε το μεγαλύτερο κλειδί που δεν ξεπερνά το ${q}. Υποψήφια είναι όλα.`, {});
  while (s.lo <= s.hi) {
    const mid = (s.lo + s.hi) >> 1;
    rec.count("cmp");
    if (keys[mid] <= q)
      push("fl-take", `${keys[mid]} ≤ ${q}: χωρά. Το κρατάμε, και ψάχνουμε για μεγαλύτερο δεξιά.`, {
        mid,
        best: mid,
        lo: mid + 1,
      });
    else
      push("fl-drop", `${keys[mid]} > ${q}: δεν χωρά, ούτε αυτό ούτε όσα είναι δεξιά του.`, {
        mid,
        hi: mid - 1,
      });
  }
  push(
    "fl-end",
    s.best < 0
      ? `Κανένα κλειδί δεν είναι μικρότερο ή ίσο με ${q}: η απάντηση είναι null.`
      : `Δεν έμεινε υποψήφιο: floor(${q}) = ${keys[s.best]}.`,
    { mid: undefined, done: true },
  );
  return { trace: rec.steps, after: s };
}

/** mean comparisons to find each of `n` sorted keys */
export function meanFloorCost(n: number) {
  const keys = Array.from({ length: n }, (_, k) => k);
  let sum = 0;
  for (const q of keys) {
    let lo = 0;
    let hi = n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      sum++;
      if (keys[mid] <= q) lo = mid + 1;
      else hi = mid - 1;
    }
  }
  return sum / n;
}
