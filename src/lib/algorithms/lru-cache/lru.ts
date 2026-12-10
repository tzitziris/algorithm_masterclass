/**
 * LRU cache = hash map (key → node) + doubly linked list with two sentinels,
 * most recently used right after HEAD, least recently used right before TAIL.
 * Executed for real and recorded: lookup, unhook (2 pointer writes), add at
 * the front (4 writes), eviction, each as its own step.
 */
import { hex } from "@/lib/algorithms/linked-lists/list";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export { hex };

export const HEAD = "HEAD";
export const TAIL = "TAIL";
export const BUCKETS = 8;

export interface LNode {
  id: string;
  key: string;
  val: number;
  addr: number;
}

export interface LRUState {
  cap: number;
  /** nodes that exist (in the list, unhooked, new, or just evicted) */
  nodes: LNode[];
  /** list order between the sentinels, most recent first */
  order: string[];
  /** the map: key → node id */
  map: Record<string, string>;
  /** key asked for in this operation, and whether the map had it */
  ask?: { key: string; hit: boolean };
  /** node taken out of the list (still pointing at its old neighbours) */
  lifted?: { id: string; prev: string; next: string };
  /** node just created, not linked yet */
  fresh?: string;
  /** node just evicted */
  gone?: string;
  /** node whose value was just overwritten */
  updated?: string;
  /** what get returned */
  result?: number;
  /** label of the operation being run */
  op?: string;
}

export interface LRURun {
  trace: Trace<LRUState>;
  after: LRUState;
}

export type Op = { kind: "get"; key: string } | { kind: "put"; key: string; val: number };

export const bucketOf = (key: string) =>
  [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % BUCKETS, 0);

export function makeCache(cap: number, entries: [string, number, number][]): LRUState {
  // entries are listed least recent first, as if put in that order
  const nodes = entries.map(([key, val, addr]) => ({ id: `n${key}`, key, val, addr }));
  return {
    cap,
    nodes,
    order: nodes.map((n) => n.id).reverse(),
    map: Object.fromEntries(nodes.map((n) => [n.key, n.id])),
  };
}

const nodeOf = (s: LRUState, id: string) => s.nodes.find((n) => n.id === id)!;
const keyOf = (s: LRUState, id: string) => (id === HEAD || id === TAIL ? id : nodeOf(s, id).key);
const neighbours = (s: LRUState, id: string) => {
  const i = s.order.indexOf(id);
  return { prev: s.order[i - 1] ?? HEAD, next: s.order[i + 1] ?? TAIL };
};
const clean = (s: LRUState): LRUState => ({
  ...s,
  lifted: undefined,
  fresh: undefined,
  gone: undefined,
  updated: undefined,
});

/** Runs one operation. Lines (get): lookup, miss, unlink, front. (put): lookup, update, unlink, evict, create, front. */
export function traceOp(start: LRUState, op: Op, addr = 0x40): LRURun {
  const label = op.kind === "get" ? `get(${op.key})` : `put(${op.key}, ${op.val})`;
  const rec = new TraceRecorder<LRUState>(["lookups", "writes"]);
  let s: LRUState = { ...clean(start), op: label, ask: undefined, result: undefined };
  // the gone node of an earlier eviction is garbage by now
  s = { ...s, nodes: s.nodes.filter((n) => s.order.includes(n.id)) };
  const id = s.map[op.key];
  const hit = id !== undefined;
  rec.count("lookups");
  s = { ...s, ask: { key: op.key, hit } };
  rec.push({
    state: s,
    line: "lookup",
    message: hit
      ? `map.get("${op.key}"): bucket ${bucketOf(op.key)}, ο κόμβος ${op.key} στη διεύθυνση ${hex(nodeOf(s, id).addr)}. Χωρίς διάσχιση της λίστας.`
      : `map.get("${op.key}"): bucket ${bucketOf(op.key)}, άδειο για αυτό το κλειδί. Το ${op.key} δεν είναι στην cache.`,
  });

  const unlink = (nid: string, line: string, why: string) => {
    const nb = neighbours(s, nid);
    s = { ...s, order: s.order.filter((x) => x !== nid), lifted: { id: nid, ...nb } };
    rec.count("writes", 2);
    rec.push({
      state: s,
      line,
      message: `${why}: ${keyOf(s, nb.prev)}.next = ${keyOf(s, nb.next)} και ${keyOf(s, nb.next)}.prev = ${keyOf(s, nb.prev)}. Δύο εγγραφές, χωρίς ψάξιμο.`,
    });
  };
  const front = (nid: string, extra = "", line = "front") => {
    const first = s.order[0] ?? TAIL;
    s = { ...s, order: [nid, ...s.order], lifted: undefined, fresh: undefined };
    rec.count("writes", 4);
    rec.push({
      state: s,
      line,
      message: `Στην αρχή, ανάμεσα στο HEAD και στον ${keyOf(s, first)}: τέσσερις εγγραφές (node.prev, node.next, HEAD.next, ${keyOf(s, first)}.prev).${extra}`,
    });
  };

  if (op.kind === "get") {
    if (!hit) {
      s = { ...s, result: -1 };
      rec.push({
        state: s,
        line: "miss",
        message: `Αστοχία: η get επιστρέφει −1 και τίποτα δεν μετακινείται.`,
      });
      return { trace: rec.steps, after: s };
    }
    unlink(
      id,
      "unlink",
      `Ο ${op.key} μόλις χρησιμοποιήθηκε, άρα δεν είναι πια ο παλιότερος. Βγαίνει από τη θέση του`,
    );
    s = { ...s, result: nodeOf(s, id).val };
    front(id, ` Η get επιστρέφει ${nodeOf(s, id).val}.`);
    return { trace: rec.steps, after: s };
  }

  if (hit) {
    s = {
      ...s,
      nodes: s.nodes.map((n) => (n.id === id ? { ...n, val: op.val } : n)),
      updated: id,
    };
    rec.push({
      state: s,
      line: "update",
      message: `Το κλειδί υπάρχει: η τιμή του ${op.key} γίνεται ${op.val}. Καμία εκδίωξη, το μέγεθος μένει ${s.order.length}.`,
    });
    unlink(
      id,
      "unlink",
      `Και ως πρόσφατα χρησιμοποιημένο, πηγαίνει μπροστά. Βγαίνει από τη θέση του`,
    );
    s = { ...s, updated: undefined };
    front(id, "", "refront");
    return { trace: rec.steps, after: s };
  }

  if (s.order.length >= s.cap) {
    const lru = s.order[s.order.length - 1];
    const nb = neighbours(s, lru);
    const map = { ...s.map };
    delete map[nodeOf(s, lru).key];
    s = { ...s, order: s.order.filter((x) => x !== lru), gone: lru, map };
    rec.count("writes", 2);
    rec.push({
      state: s,
      line: "evict",
      message: `Γεμάτη (${s.cap} από ${s.cap}). Φεύγει ο λιγότερο πρόσφατος, ο TAIL.prev: ο ${keyOf(s, lru)}. ${keyOf(s, nb.prev)}.next = TAIL, TAIL.prev = ${keyOf(s, nb.prev)}, και το κλειδί ${keyOf(s, lru)} σβήνεται από τον map.`,
    });
  }
  const nid = `n${op.key}`;
  s = {
    ...s,
    nodes: [...s.nodes.filter((n) => n.id !== nid), { id: nid, key: op.key, val: op.val, addr }],
    fresh: nid,
  };
  rec.push({
    state: s,
    line: "create",
    message: `Νέος κόμβος ${op.key} = ${op.val} στη διεύθυνση ${hex(addr)}, ακόμη εκτός λίστας.`,
  });
  s = { ...s, map: { ...s.map, [op.key]: nid } };
  front(nid, ` Και map.put("${op.key}", κόμβος).`);
  return { trace: rec.steps, after: s };
}

/** Runs a sequence of operations, each starting where the previous one left. */
export function traceOps(start: LRUState, ops: Op[], addrs: number[] = []): LRURun[] {
  const runs: LRURun[] = [];
  let s = start;
  let k = 0;
  for (const op of ops) {
    const r = traceOp(s, op, addrs[k] ?? 0x40 + 4 * k);
    if (op.kind === "put" && !s.map[op.key]) k++;
    runs.push(r);
    s = r.after;
  }
  return runs;
}

/** Reference model for tests: a Map keeps insertion order, so delete + set = move to the end. */
export function modelLRU(cap: number, entries: [string, number][], ops: Op[]) {
  const m = new Map<string, number>(entries);
  const out: number[] = [];
  for (const op of ops) {
    if (op.kind === "get") {
      if (!m.has(op.key)) {
        out.push(-1);
        continue;
      }
      const v = m.get(op.key)!;
      m.delete(op.key);
      m.set(op.key, v);
      out.push(v);
    } else {
      if (m.has(op.key)) m.delete(op.key);
      else if (m.size >= cap) m.delete(m.keys().next().value!);
      m.set(op.key, op.val);
    }
  }
  return { results: out, recentFirst: [...m.keys()].reverse() };
}
