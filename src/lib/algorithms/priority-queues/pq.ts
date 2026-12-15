/**
 * Priority queues: entries with a name, a priority and an arrival number, kept
 * in a binary min-heap. The smallest priority comes out first; with `fair`,
 * equal priorities come out in order of arrival. Push, pop, change of priority
 * through a map of places, the lazy way (a new entry, the old one skipped), and
 * events taken in order of time.
 */
import { slotCol, type Layout } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface Entry {
  /** stays with the entry while it moves */
  id: string;
  name: string;
  pri: number;
  /** order of arrival, from 1 */
  seq: number;
  /** an older entry of a name whose priority changed: skipped when it comes out */
  stale?: boolean;
}
export const parentOf = (i: number) => (i - 1) >> 1;
export const leftOf = (i: number) => 2 * i + 1;
export const depthOf = (i: number) => Math.floor(Math.log2(i + 1));
export const levelsFor = (n: number) => (n <= 0 ? 0 : depthOf(n - 1) + 1);
/** must a come out before b? */
export const first = (a: Entry, b: Entry, fair: boolean) =>
  a.pri < b.pri || (fair && a.pri === b.pri && a.seq < b.seq);
export const label = (e: Entry) => `${e.name}${e.pri}`;

export function pqLayout(entries: readonly Entry[], places: number): Layout {
  const h = Math.max(0, levelsFor(places) - 1);
  const at: Layout["at"] = {};
  entries.forEach((e, i) => {
    const d = depthOf(i);
    at[e.id] = { depth: d, col: slotCol(h, d, i - (2 ** d - 1)) };
  });
  return { cols: 2 ** (h + 1) - 1, rows: h + 1, at };
}

/* ---------- plain queue, for checks and counts ---------- */

/** A queue on an array with a map of places, counting comparisons and moves. */
export function plainQueue(fair = true) {
  const a: Entry[] = [];
  const where = new Map<string, number>();
  let work = 0;
  const swap = (i: number, j: number) => {
    [a[i], a[j]] = [a[j], a[i]];
    where.set(a[i].name, i);
    where.set(a[j].name, j);
    work++;
  };
  const up = (i: number) => {
    while (i > 0) {
      work++;
      if (!first(a[i], a[parentOf(i)], fair)) break;
      swap(i, parentOf(i));
      i = parentOf(i);
    }
    return i;
  };
  const down = (i: number) => {
    while (leftOf(i) < a.length) {
      let c = leftOf(i);
      if (c + 1 < a.length) {
        work++;
        if (first(a[c + 1], a[c], fair)) c++;
      }
      work++;
      if (!first(a[c], a[i], fair)) break;
      swap(i, c);
      i = c;
    }
  };
  return {
    a,
    get work() {
      return work;
    },
    push(e: Entry) {
      a.push(e);
      where.set(e.name, a.length - 1);
      work++;
      up(a.length - 1);
    },
    pop(): Entry | undefined {
      if (!a.length) return undefined;
      const top = a[0];
      const last = a.pop()!;
      where.delete(top.name);
      work++;
      if (a.length) {
        a[0] = last;
        where.set(last.name, 0);
        down(0);
      }
      return top;
    },
    change(name: string, pri: number) {
      const i = where.get(name);
      if (i === undefined) return;
      work++;
      a[i] = { ...a[i], pri };
      if (up(i) === i) down(i);
    },
  };
}

/**
 * Steps per operation, on average, for 100 operations (push, pop and change of
 * priority in turn) on queues of n = step, 2·step, … entries: an unsorted
 * list, a sorted list, and a heap with a map of places.
 */
export function mixedCosts(points: number, step: number, ops = 99) {
  return Array.from({ length: points }, (_, k) => {
    const n = (k + 1) * step;
    let s = 20261215 + 13 * k;
    const rnd = (m: number) => {
      s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
      return (s >> 8) % m;
    };
    let seq = 0;
    const make = (): Entry => ({ id: `e${seq}`, name: `e${seq}`, pri: rnd(1000), seq: ++seq });
    const start = Array.from({ length: n }, make);
    const heap = plainQueue();
    for (const e of start) heap.push(e);
    const base = heap.work;
    // the sorted list keeps the most urgent at the end
    const sorted = [...start].sort((x, y) => y.pri - x.pri || y.seq - x.seq);
    const unsorted = [...start];
    let [ws, wu] = [0, 0];
    const place = (e: Entry) => {
      let j = sorted.length;
      while (j > 0 && first(sorted[j - 1], e, true)) j--;
      ws += sorted.length - j + 1;
      sorted.splice(j, 0, e);
    };
    for (let q = 0; q < ops; q++) {
      if (q % 3 === 0) {
        const e = make();
        heap.push(e);
        unsorted.push(e);
        wu += 1;
        place(e);
      } else if (q % 3 === 1) {
        heap.pop();
        sorted.pop();
        ws += 1;
        let m = 0;
        for (let i = 1; i < unsorted.length; i++) if (first(unsorted[i], unsorted[m], true)) m = i;
        wu += unsorted.length;
        unsorted.splice(m, 1);
      } else {
        const victim = unsorted[rnd(unsorted.length)];
        const pri = rnd(1000);
        heap.change(victim.name, pri);
        // unsorted: change in place, but first find it
        const ui = unsorted.indexOf(victim);
        wu += ui + 1;
        unsorted[ui] = { ...victim, pri };
        // sorted: find, take out, put back in its new place
        const si = sorted.findIndex((e) => e.name === victim.name);
        ws += sorted.length - si;
        sorted.splice(si, 1);
        place({ ...victim, pri });
      }
    }
    return {
      n,
      unsorted: Math.round(wu / ops),
      sorted: Math.round(ws / ops),
      heap: Math.round((heap.work - base) / ops),
    };
  });
}

/* ---------- traces ---------- */

export interface PQState {
  entries: Entry[];
  /** places drawn, so that the tree keeps its levels during a run */
  places: number;
  fair: boolean;
  /** waiting, in order of arrival */
  waiting: Entry[];
  served: Entry[];
  current?: number;
  other?: number;
  path: number[];
  /** the root that was taken, for a moment */
  hole?: boolean;
  /** an entry that was just thrown away */
  dropped?: Entry;
  /** a name whose place was looked up in the map */
  looked?: string;
  /** the clock of a simulation */
  now?: number;
  say?: string;
}
export interface PQRun {
  trace: Trace<PQState>;
  after: PQState;
}
const HOLE_ID = "hole";
export const isHole = (e: Entry) => e.id === HOLE_ID;

export function recorder(more: Partial<PQState> & { entries: Entry[] }) {
  const rec = new TraceRecorder<PQState>(["compares", "swaps"]);
  let s: PQState = {
    places: more.entries.length,
    fair: false,
    waiting: [],
    served: [],
    path: [],
    ...more,
  };
  return {
    get s() {
      return s;
    },
    compare: () => rec.count("compares"),
    swapped: () => rec.count("swaps"),
    push(line: string, message: string, next: Partial<PQState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): PQRun => ({ trace: rec.steps, after: s }),
  };
}
type Rec = ReturnType<typeof recorder>;
export const still = (more: Partial<PQState> & { entries: Entry[] }) => recorder(more).s;

const swapped = (entries: Entry[], i: number, j: number) => {
  const out = [...entries];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};
const who = (e: Entry) => `${e.name} (${e.pri})`;
const why = (a: Entry, b: Entry, fair: boolean) =>
  a.pri < b.pri
    ? `${a.pri} < ${b.pri}`
    : fair && a.pri === b.pri && a.seq < b.seq
      ? `ίδια προτεραιότητα, αλλά ο ${a.name} ήρθε πρώτος`
      : `${a.pri} = ${b.pri}`;

function siftUp(r: Rec, i: number): number {
  while (i > 0) {
    const p = parentOf(i);
    const [x, y] = [r.s.entries[i], r.s.entries[p]];
    r.compare();
    if (!first(x, y, r.s.fair)) {
      r.push(
        "up-stop",
        `${who(x)} δεν προηγείται του ${who(y)}${x.pri === y.pri && !r.s.fair ? ": ίδια προτεραιότητα, και χωρίς δεύτερο κριτήριο δεν ανεβαίνει" : ""}. Σταματά εδώ.`,
        { current: i, other: p, path: [...r.s.path, i], say: "σταματά" },
      );
      return i;
    }
    r.push("up-cmp", `${who(x)} πριν από ${who(y)}: ${why(x, y, r.s.fair)}. Ανεβαίνει.`, {
      current: i,
      other: p,
      path: [...r.s.path, i],
      say: why(x, y, r.s.fair).length < 12 ? why(x, y, r.s.fair) : "προηγείται",
    });
    r.swapped();
    r.push("up-swap", `${x.name} και ${y.name} αλλάζουν θέση.`, {
      entries: swapped(r.s.entries, i, p),
      current: p,
      other: i,
    });
    i = p;
  }
  r.push("up-stop", `${r.s.entries[0].name} είναι τώρα πρώτος στη σειρά.`, {
    current: 0,
    other: undefined,
    say: "επόμενος",
  });
  return 0;
}

function siftDown(r: Rec, i: number): number {
  const n = () => r.s.entries.length;
  for (;;) {
    if (leftOf(i) >= n()) {
      r.push("dn-leaf", `${r.s.entries[i].name} δεν έχει παιδιά. Σταματά.`, {
        current: i,
        other: undefined,
      });
      return i;
    }
    let c = leftOf(i);
    if (c + 1 < n()) {
      r.compare();
      if (first(r.s.entries[c + 1], r.s.entries[c], r.s.fair)) c++;
    }
    const [x, y] = [r.s.entries[i], r.s.entries[c]];
    r.compare();
    if (!first(y, x, r.s.fair)) {
      r.push(
        "dn-stop",
        `Το πιο επείγον παιδί είναι ${who(y)}, και δεν προηγείται του ${who(x)}. Σταματά.`,
        { current: i, other: c, path: [...r.s.path, i] },
      );
      return i;
    }
    r.push("dn-pick", `Το πιο επείγον παιδί είναι ${who(y)}: ${why(y, x, r.s.fair)}. Ανεβαίνει.`, {
      current: i,
      other: c,
      path: [...r.s.path, i],
    });
    r.swapped();
    r.push("dn-swap", `${y.name} και ${x.name} αλλάζουν θέση.`, {
      entries: swapped(r.s.entries, i, c),
      current: c,
      other: i,
    });
    i = c;
  }
}

/** Lines: pu-add, up-*. */
function pushOne(r: Rec, e: Entry, arrives = true) {
  const i = r.s.entries.length;
  r.push(
    "pu-add",
    i === 0
      ? `Φτάνει ${who(e)}. Η ουρά είναι άδεια: γίνεται πρώτος.`
      : `Φτάνει ${who(e)} και μπαίνει στην επόμενη ελεύθερη θέση, κάτω από ${r.s.entries[parentOf(i)].name}.`,
    {
      entries: [...r.s.entries, e],
      waiting: arrives ? [...r.s.waiting, e] : r.s.waiting,
      places: Math.max(r.s.places, i + 1),
      current: i,
      other: undefined,
      path: [i],
    },
  );
  if (i > 0) siftUp(r, i);
}
/** Lines: po-take, po-last, dn-*, po-done. Returns what came out. */
function popOne(r: Rec): Entry | undefined {
  const top = r.s.entries[0];
  if (!top) return undefined;
  const rest = r.s.entries.slice(1);
  r.push(
    top.stale ? "lz-skip" : "po-take",
    top.stale
      ? `Βγαίνει ${who(top)}, μια **παλιά** εγγραφή: ο ${top.name} έχει νεότερη προτεραιότητα. Την πετάμε.`
      : `pop(): βγαίνει ο πρώτος της ουράς, ${who(top)}.`,
    {
      entries: rest.length ? [{ ...top, id: HOLE_ID }, ...rest] : [],
      hole: rest.length > 0,
      current: 0,
      other: undefined,
      path: [],
      ...(top.stale
        ? { dropped: top }
        : {
            served: [...r.s.served, top],
            waiting: r.s.waiting.filter((w) => w.name !== top.name),
          }),
    },
  );
  if (rest.length) {
    const last = rest[rest.length - 1];
    r.push("po-last", `Η θέση του γεμίζει με τον τελευταίο, ${who(last)}, που μετά κατεβαίνει.`, {
      entries: [last, ...rest.slice(0, -1)],
      hole: false,
      current: 0,
    });
    siftDown(r, 0);
  }
  return top;
}

const queueOf = (
  entries: readonly Entry[],
  waiting: readonly Entry[],
  fair: boolean,
  more: Partial<PQState> = {},
) => recorder({ entries: [...entries], waiting: [...waiting], fair, ...more });

/** Arrivals one after the other. */
export function tracePush(base: PQState, arrivals: readonly Entry[]): PQRun {
  const r = queueOf(base.entries, base.waiting, base.fair, {
    served: base.served,
    places: base.entries.length + arrivals.length,
  });
  for (const e of arrivals) pushOne(r, e);
  r.push("pu-done", `Πρώτος στη σειρά: ${who(r.s.entries[0])}.`, {
    current: undefined,
    other: undefined,
  });
  return r.end();
}

/** `times` pops in a row; stale entries are thrown away and do not count. */
export function tracePop(base: PQState, times = 1): PQRun {
  const r = queueOf(base.entries, base.waiting, base.fair, { served: base.served });
  for (let k = 0; k < times && r.s.entries.length;) {
    const top = popOne(r);
    if (top && !top.stale) k++;
  }
  r.push(
    "po-done",
    `Εξυπηρετήθηκαν: ${r.s.served.map((e) => e.name).join(", ")}.${r.s.entries.length ? ` Επόμενος: ${who(r.s.entries[0])}.` : " Η ουρά άδειασε."}`,
    { current: undefined, other: undefined },
  );
  return r.end();
}

/** New priority through the map of places, then up or down. Lines: ch-find, ch-set, up-*, dn-*. */
export function traceChange(base: PQState, name: string, pri: number): PQRun {
  const r = queueOf(base.entries, base.waiting, base.fair, { served: base.served });
  const i = r.s.entries.findIndex((e) => e.name === name && !e.stale);
  const old = r.s.entries[i];
  r.push("ch-find", `Ο χάρτης θέσεων λέει πού είναι ο ${name}: θέση ${i}. Χωρίς αναζήτηση.`, {
    current: i,
    looked: name,
    path: [i],
  });
  const now = { ...old, pri };
  r.push(
    "ch-set",
    `Η προτεραιότητά του γίνεται ${pri} από ${old.pri}. ${pri < old.pri ? "Είναι πιο επείγον: μπορεί να χρειαστεί να ανέβει." : "Είναι λιγότερο επείγον: μπορεί να χρειαστεί να κατέβει."}`,
    {
      entries: r.s.entries.map((e, k) => (k === i ? now : e)),
      waiting: r.s.waiting.map((e) => (e.name === name ? now : e)),
      say: `${old.pri} → ${pri}`,
    },
  );
  if (pri < old.pri) siftUp(r, i);
  else siftDown(r, i);
  r.push("ch-set", `Πρώτος στη σειρά: ${who(r.s.entries[0])}.`, {
    current: undefined,
    other: undefined,
    looked: undefined,
  });
  return r.end();
}

/** No map: push a new entry, and mark the old one as stale. Lines: lz-push, pu-add, up-*. */
export function traceLazyChange(base: PQState, name: string, pri: number, id: string): PQRun {
  const r = queueOf(base.entries, base.waiting, base.fair, {
    served: base.served,
    places: base.entries.length + 1,
  });
  const old = r.s.entries.find((e) => e.name === name && !e.stale)!;
  r.push(
    "lz-push",
    `Χωρίς χάρτη θέσεων δεν ξέρουμε πού είναι ο ${name}. Δεν τον ψάχνουμε: η παλιά εγγραφή μένει και σημειώνεται ως παλιά.`,
    {
      entries: r.s.entries.map((e) => (e.id === old.id ? { ...e, stale: true } : e)),
      current: r.s.entries.indexOf(old),
      say: "παλιά",
    },
  );
  const fresh: Entry = { ...old, id, pri };
  pushOne(r, fresh, false);
  const waiting = base.waiting.map((e) => (e.name === name ? fresh : e));
  r.push(
    "pu-done",
    `Ο ${name} υπάρχει τώρα δύο φορές: ${pri} και ${old.pri}. Η ουρά έχει ${r.s.entries.length} εγγραφές για ${waiting.length} ανθρώπους.`,
    { current: undefined, other: undefined, waiting },
  );
  return r.end();
}

export interface Event {
  name: string;
  time: number;
  /** a new event this one causes, `delay` later */
  then?: { name: string; delay: number };
}
/**
 * Events in order of time: take the earliest, move the clock there, and put in
 * any event it causes. Lines: ev-next, po-*, dn-*, ev-new, pu-add, up-*.
 */
export function traceEvents(events: readonly Event[]): PQRun {
  const plan = new Map<string, Event>();
  const entries = events.map((ev, k) => {
    plan.set(ev.name, ev);
    return { id: `ev${k}`, name: ev.name, pri: ev.time, seq: k + 1 } satisfies Entry;
  });
  const h = plainQueue(true);
  for (const e of entries) h.push(e);
  const r = recorder({ entries: [...h.a], waiting: [...entries], fair: true, places: 7, now: 0 });
  let seq = entries.length;
  const rules = new Map(events.filter((e) => e.then).map((e) => [e.name, e.then!]));
  while (r.s.entries.length) {
    const top = r.s.entries[0];
    r.push(
      "ev-next",
      `Το νωρίτερο γεγονός είναι το ${top.name}, τη στιγμή ${top.pri}. Το ρολόι πηγαίνει εκεί.`,
      {
        now: top.pri,
        current: 0,
        say: `t = ${top.pri}`,
      },
    );
    popOne(r);
    const then = rules.get(top.name);
    if (then) {
      seq++;
      const ev: Entry = { id: `ev${seq}`, name: then.name, pri: top.pri + then.delay, seq };
      plan.set(ev.name, { name: ev.name, time: ev.pri });
      r.push(
        "ev-new",
        `Το ${top.name} προκαλεί το ${ev.name}, ${then.delay} μονάδες αργότερα: τη στιγμή ${ev.pri}.`,
        { current: undefined, other: undefined },
      );
      pushOne(r, ev);
    }
  }
  r.push(
    "po-done",
    `Τα γεγονότα έγιναν με σειρά χρόνου: ${r.s.served.map((e) => `${e.name}@${e.pri}`).join(", ")}.`,
    { current: undefined, other: undefined },
  );
  return r.end();
}
