/**
 * Binary search trees: the rule, search, insert, in-order, floor, range, two
 * ways to check the rule (a wrong and a right one), and building a tree from
 * an order of arrival. Values are the ids of the nodes. Deletion is not here:
 * it has its own lesson.
 */
import { attach, EMPTY, under, type Side, type Tree } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface BSTState {
  tree: Tree;
  /** tree whose places the scene uses, so that a place can wait for a new node */
  plan: Tree;
  /** the value asked for */
  x?: number;
  range?: [lo: number, hi: number];
  current?: string;
  /** nodes read so far, or the open calls of a recursion */
  path: string[];
  /** ruled out without being read */
  off: string[];
  /** the null pointer the walk ended at */
  empty?: { parent: string; side: Side };
  /** undefined: not known yet, null: there is none */
  answer?: string | null;
  /** node that was just added */
  added?: string;
  /** closest smaller value so far */
  best?: string;
  /** sides of the node under the rule */
  smaller: string[];
  bigger: string[];
  /** values in the order they came out */
  out: string[];
  /** nodes that passed the check */
  ok: string[];
  /** node that breaks the rule, once it is known */
  wrong?: string;
  /** limits that the current node must respect */
  bounds?: [lo: number, hi: number];
  /** what the check returned */
  verdict?: boolean;
  /** shelf of values in front of the tree */
  shelf?: "all" | "out";
  /** text over the current node */
  say?: string;
}
export interface BSTRun {
  trace: Trace<BSTState>;
  after: BSTState;
}

export const still = (tree: Tree, more: Partial<BSTState> = {}): BSTState => ({
  tree,
  plan: tree,
  path: [],
  off: [],
  smaller: [],
  bigger: [],
  out: [],
  ok: [],
  ...more,
});

/* ---------- plain functions, to check every trace against ---------- */

/** ids from left to right */
export function inOrder(tree: Tree, from: string | null = tree.root): string[] {
  if (from === null) return [];
  const n = tree.nodes[from];
  return [...inOrder(tree, n.left), from, ...inOrder(tree, n.right)];
}
export const isSearchTree = (tree: Tree) =>
  inOrder(tree).every((id, k, all) => k === 0 || Number(all[k - 1]) < Number(id));
/** the nodes a search for x reads */
export function pathTo(tree: Tree, x: number): string[] {
  const out: string[] = [];
  for (let at = tree.root; at !== null;) {
    out.push(at);
    const v = Number(at);
    if (x === v) break;
    at = x < v ? tree.nodes[at].left : tree.nodes[at].right;
  }
  return out;
}
/** the tree with x in it */
export function withValue(tree: Tree, x: number): Tree {
  const last = pathTo(tree, x).at(-1);
  if (last === undefined) return attach(EMPTY, null, "left", String(x));
  if (Number(last) === x) return tree;
  return attach(tree, last, x < Number(last) ? "left" : "right", String(x));
}
export const fromOrder = (values: number[]): Tree => values.reduce(withValue, EMPTY);

/** nodes read to find a value, on average over all values of the tree */
export function averageReads(values: number[]): number {
  if (!values.length) return 0;
  const left: number[] = [];
  const right: number[] = [];
  let sum = 1;
  for (let k = 1; k < values.length; k++)
    for (let at = 0, depth = 2; ; depth++) {
      const side = values[k] < values[at] ? left : right;
      if (side[at] === undefined) {
        side[at] = k;
        sum += depth;
        break;
      }
      at = side[at];
    }
  return sum / values.length;
}
/** The same shuffle for the same seed. */
export function shuffled(n: number, seed: number): number[] {
  const out = Array.from({ length: n }, (_, k) => k + 1);
  let s = seed * 2654435761 + 1;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let k = n - 1; k > 0; k--) {
    const j = Math.floor(next() * (k + 1));
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
}
/** average reads for n values: arriving sorted, and over `samples` random orders */
export function arrivalCost(n: number, samples = 40) {
  const sorted = averageReads(Array.from({ length: n }, (_, k) => k + 1));
  let random = 0;
  for (let i = 0; i < samples; i++) random += averageReads(shuffled(n, n * 1000 + i));
  return { n, sorted, random: random / samples };
}

/* ---------- traces ---------- */

const list = (ids: string[]) => ids.join(", ");
const nodes = (n: number) => (n === 1 ? "1 κόμβος" : `${n} κόμβοι`);
const limit = (v: number) =>
  v === Infinity ? "+∞" : v === -Infinity ? "−∞" : String(v).replace("-", "−");
export const boundsText = ([lo, hi]: [number, number]) => `(${limit(lo)}, ${limit(hi)})`;

function recorder(start: BSTState) {
  const rec = new TraceRecorder<BSTState>(["looked"]);
  let s = start;
  return {
    get s() {
      return s;
    },
    count: () => rec.count("looked"),
    get looked() {
      return rec.counters.looked;
    },
    push(line: string, message: string, next: Partial<BSTState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): BSTRun => ({ trace: rec.steps, after: s }),
  };
}

/** The two sides of every inner node, from the leaves up. Line: rl-rule. */
export function traceRule(tree: Tree): BSTRun {
  const r = recorder(still(tree, { shelf: "all" }));
  const walk = (id: string | null) => {
    if (id === null) return;
    const n = tree.nodes[id];
    walk(n.left);
    walk(n.right);
    const smaller = inOrder(tree, n.left);
    const bigger = inOrder(tree, n.right);
    if (!smaller.length && !bigger.length) return;
    r.count();
    const parts = [
      smaller.length ? `αριστερά του ${list(smaller)}, όλα μικρότερα` : "αριστερά του τίποτα",
      bigger.length ? `δεξιά του ${list(bigger)}, όλα μεγαλύτερα` : "δεξιά του τίποτα",
    ];
    r.push("rl-rule", `Στο ${id}: ${parts.join(", ")}.`, {
      current: id,
      smaller,
      bigger,
      ok: [...r.s.ok, id],
    });
  };
  walk(tree.root);
  return r.end();
}

/** Lines: se-hit, se-left, se-right, se-miss. Counter: looked. */
export function traceSearch(tree: Tree, x: number): BSTRun {
  const r = recorder(still(tree, { x, shelf: "all", plan: withValue(tree, x) }));
  let at = tree.root;
  let empty: BSTState["empty"];
  while (at !== null) {
    const n = tree.nodes[at];
    const v = Number(at);
    r.count();
    const path = [...r.s.path, at];
    if (x === v) {
      r.push("se-hit", `Το ${x} βρέθηκε. Διαβάστηκαν ${nodes(r.looked)}.`, {
        current: at,
        path,
        answer: at,
      });
      return r.end();
    }
    const side: Side = x < v ? "left" : "right";
    const gone = inOrder(tree, side === "left" ? n.right : n.left);
    r.push(
      `se-${side}`,
      `${x} ${x < v ? "<" : ">"} ${v}: αν υπάρχει, είναι ${side === "left" ? "αριστερά" : "δεξιά"}.${gone.length ? ` ${gone.length === 1 ? "Αποκλείεται το" : "Αποκλείονται τα"} ${list(gone)}.` : ""}`,
      {
        current: at,
        path,
        off: [...r.s.off, ...gone],
        say: `${x} ${x < v ? "<" : ">"} ${v}: ${side === "left" ? "αριστερά" : "δεξιά"}`,
      },
    );
    empty = { parent: at, side };
    at = n[side];
  }
  r.push(
    "se-miss",
    empty
      ? `Εδώ δεν υπάρχει κόμβος. Ήταν η μόνη θέση όπου θα μπορούσε να βρίσκεται το ${x}, άρα δεν υπάρχει.`
      : "Το δέντρο είναι άδειο.",
    { current: undefined, answer: null, empty },
  );
  return r.end();
}

/** Lines: in-left, in-right, in-new, in-same. Counter: looked. */
export function traceInsert(tree: Tree, x: number): BSTRun {
  const grown = withValue(tree, x);
  const r = recorder(still(tree, { x, shelf: "all", plan: grown }));
  const id = String(x);
  for (const at of pathTo(tree, x)) {
    const v = Number(at);
    r.count();
    const path = [...r.s.path, at];
    if (x === v) {
      r.push("in-same", `Το ${x} υπάρχει ήδη. Δεν αλλάζει τίποτα.`, {
        current: at,
        path,
        answer: at,
      });
      return r.end();
    }
    const side: Side = x < v ? "left" : "right";
    const name = side === "left" ? "αριστερά" : "δεξιά";
    const free = tree.nodes[at][side] === null;
    r.push(
      `in-${side}`,
      `${x} ${x < v ? "<" : ">"} ${v}: πάμε ${name}.${free ? " Εκεί η θέση είναι κενή." : ""}`,
      {
        current: at,
        path,
        say: `${x} ${x < v ? "<" : ">"} ${v}: ${name}`,
        empty: free ? { parent: at, side } : undefined,
      },
    );
  }
  const parent = r.s.empty;
  r.push(
    "in-new",
    parent
      ? `Νέος κόμβος ${x}, ${parent.side === "left" ? "αριστερό" : "δεξί"} παιδί του ${parent.parent}. Άλλαξε ένας μόνο δείκτης.`
      : `Το δέντρο ήταν άδειο: το ${x} γίνεται ρίζα.`,
    { tree: grown, current: undefined, empty: undefined, added: id },
  );
  return r.end();
}

/** Lines: io-add, io-done. Counter: looked. */
export function traceInOrder(tree: Tree): BSTRun {
  const r = recorder(still(tree, { shelf: "out" }));
  const walk = (id: string | null, open: string[]) => {
    if (id === null) return;
    const n = tree.nodes[id];
    r.count();
    walk(n.left, [...open, id]);
    const last = r.s.out.at(-1);
    r.push(
      "io-add",
      last === undefined
        ? `Όσο πιο αριστερά γίνεται: το ${id} είναι το μικρότερο.`
        : `Μετά το ${last} έρχεται το ${id}.`,
      { current: id, path: open, out: [...r.s.out, id] },
    );
    walk(n.right, [...open, id]);
  };
  walk(tree.root, []);
  r.push("io-done", `Βγήκαν και οι ${r.s.out.length} τιμές, από τη μικρότερη στη μεγαλύτερη.`, {
    current: undefined,
    path: [],
  });
  return r.end();
}

/** The biggest value that is not above x. Lines: fl-hit, fl-left, fl-keep, fl-done. */
export function traceFloor(tree: Tree, x: number): BSTRun {
  const r = recorder(still(tree, { x, shelf: "all" }));
  for (const at of pathTo(tree, x)) {
    const n = tree.nodes[at];
    const v = Number(at);
    r.count();
    const path = [...r.s.path, at];
    if (v === x) {
      r.push("fl-hit", `Υπάρχει ακριβώς το ${x}. Πιο κοντά δεν γίνεται.`, {
        current: at,
        path,
        answer: at,
        best: undefined,
      });
      return r.end();
    }
    if (v > x)
      r.push("fl-left", `${v} > ${x}: πολύ μεγάλο, όπως και όλα δεξιά του. Πάμε αριστερά.`, {
        current: at,
        path,
        off: [...r.s.off, ...inOrder(tree, n.right)],
        say: `${v} > ${x}: αριστερά`,
      });
    else
      r.push(
        "fl-keep",
        `${v} < ${x}: ${r.s.best ? "καλύτερος υποψήφιος" : "πρώτος υποψήφιος"}. Κάτι πιο κοντινό μπορεί να βρίσκεται μόνο δεξιά του.`,
        {
          current: at,
          path,
          best: at,
          off: [...r.s.off, ...inOrder(tree, n.left)],
          say: `${v} < ${x}: κράτα το, δεξιά`,
        },
      );
  }
  const { best } = r.s;
  r.push(
    "fl-done",
    best
      ? `Ο δρόμος τελείωσε. Ο τελευταίος υποψήφιος είναι η απάντηση: ${best}.`
      : `Ο δρόμος τελείωσε χωρίς υποψήφιο: καμία τιμή δεν είναι ως ${x}.`,
    { current: undefined, answer: best ?? null },
  );
  return r.end();
}

/** Values from lo to hi. Lines: rg-left, rg-add, rg-right, rg-done. Counter: looked. */
export function traceRange(tree: Tree, lo: number, hi: number): BSTRun {
  const r = recorder(still(tree, { range: [lo, hi], shelf: "out" }));
  const walk = (id: string | null) => {
    if (id === null) return;
    const n = tree.nodes[id];
    const v = Number(id);
    r.count();
    r.push(
      "rg-left",
      v > lo
        ? n.left
          ? `${v} > ${lo}: αριστερά του μπορεί να υπάρχουν τιμές που θέλουμε. Πάμε πρώτα εκεί.`
          : `${v} > ${lo}, αλλά αριστερά του δεν υπάρχει τίποτα.`
        : n.left
          ? `${v} ≤ ${lo}: αριστερά του όλα είναι ακόμη μικρότερα. Δεν πάμε εκεί.`
          : `Διαβάζουμε το ${v}.`,
      {
        current: id,
        path: [...r.s.path, id],
        off: v > lo ? r.s.off : [...r.s.off, ...inOrder(tree, n.left)],
        say: v > lo ? `${v} > ${lo}` : `${v} ≤ ${lo}: όχι αριστερά`,
      },
    );
    if (v > lo) walk(n.left);
    const inside = lo <= v && v <= hi;
    r.push(
      "rg-add",
      inside
        ? `Το ${v} είναι ανάμεσα στο ${lo} και το ${hi}: βγαίνει.`
        : `Το ${v} είναι έξω από το διάστημα: δεν βγαίνει.`,
      {
        current: id,
        out: inside ? [...r.s.out, id] : r.s.out,
        say: inside ? "μέσα" : "έξω",
      },
    );
    if (v < hi) walk(n.right);
    else if (n.right)
      r.push("rg-right", `${v} ≥ ${hi}: δεξιά του όλα είναι μεγαλύτερα. Δεν πάμε εκεί.`, {
        current: id,
        off: [...r.s.off, ...inOrder(tree, n.right)],
        say: `${v} ≥ ${hi}: όχι δεξιά`,
      });
  };
  walk(tree.root);
  r.push(
    "rg-done",
    `${r.s.out.length ? `Βγήκαν σε σειρά: ${list(r.s.out)}.` : "Καμία τιμή στο διάστημα."} Διαβάστηκαν ${r.looked} από τους ${Object.keys(tree.nodes).length} κόμβους.`,
    { current: undefined },
  );
  return r.end();
}

/** first node, in pre-order, that is outside the limits its ancestors set */
export function firstWrong(tree: Tree): string | undefined {
  const walk = (id: string | null, lo: number, hi: number): string | undefined => {
    if (id === null) return undefined;
    const v = Number(id);
    if (v <= lo || v >= hi) return id;
    return walk(tree.nodes[id].left, lo, v) ?? walk(tree.nodes[id].right, v, hi);
  };
  return walk(tree.root, -Infinity, Infinity);
}

/**
 * The check that looks only at the two children: it says yes to trees that
 * break the rule. Lines: nv-left, nv-right, nv-next. Counter: looked.
 */
export function traceNaive(tree: Tree): BSTRun {
  const r = recorder(still(tree));
  const walk = (id: string | null): boolean => {
    if (id === null) return true;
    const { left, right } = tree.nodes[id];
    const v = Number(id);
    r.count();
    const path = [...r.s.path, id];
    const bad =
      left !== null && Number(left) >= v
        ? { line: "nv-left", child: left }
        : right !== null && Number(right) <= v
          ? { line: "nv-right", child: right }
          : undefined;
    if (bad) {
      r.push(
        bad.line,
        `Το παιδί ${bad.child} είναι στη λάθος πλευρά του ${id}. Επιστρέφει false.`,
        { current: id, path, wrong: bad.child, verdict: false },
      );
      return false;
    }
    const text = [left, id, right].filter((y) => y !== null).join(" < ");
    r.push(
      "nv-next",
      left === null && right === null
        ? `Το ${id} δεν έχει παιδιά, άρα δεν έχει τι να ελέγξει.`
        : `${text}: τα παιδιά του ${id} φαίνονται σωστά.`,
      {
        current: id,
        path,
        ok: [...r.s.ok, id],
        say: left === null && right === null ? "χωρίς παιδιά" : text,
      },
    );
    return walk(left) && walk(right);
  };
  if (walk(tree.root)) {
    const wrong = firstWrong(tree);
    r.push(
      "nv-next",
      wrong === undefined
        ? "Κανένας κόμβος δεν διαμαρτυρήθηκε: true. Εδώ η απάντηση είναι σωστή."
        : `Κανένας κόμβος δεν διαμαρτυρήθηκε: true. Κι όμως, το ${wrong} παραβιάζει τον κανόνα.`,
      { current: undefined, verdict: true, wrong },
    );
  }
  return r.end();
}

/** Every call carries the limits of its place. Lines: vb-in, vb-out. Counter: looked. */
export function traceBounds(tree: Tree): BSTRun {
  const r = recorder(still(tree));
  const walk = (id: string | null, lo: number, hi: number): boolean => {
    if (id === null) return true;
    const v = Number(id);
    const bounds: [number, number] = [lo, hi];
    r.count();
    const path = [...r.s.path, id];
    if (v <= lo || v >= hi) {
      r.push(
        "vb-out",
        `Η θέση δέχεται μόνο τιμές στο ${boundsText(bounds)}. Το ${v} είναι έξω: false.`,
        { current: undefined, path, bounds, wrong: id, verdict: false },
      );
      return false;
    }
    r.push("vb-in", `Το ${v} είναι μέσα στο ${boundsText(bounds)}.`, {
      current: id,
      path,
      bounds,
      ok: [...r.s.ok, id],
      say: `όρια ${boundsText(bounds)}`,
    });
    return walk(tree.nodes[id].left, lo, v) && walk(tree.nodes[id].right, v, hi);
  };
  if (walk(tree.root, -Infinity, Infinity))
    r.push("vb-in", "Όλοι οι κόμβοι είναι μέσα στα όριά τους: true.", {
      current: undefined,
      bounds: undefined,
      verdict: true,
    });
  return r.end();
}

/** Insert values one after the other. Line: bd-add. Counter: looked. */
export function traceBuild(values: number[]): BSTRun {
  const plan = fromOrder(values);
  const r = recorder(still(EMPTY, { plan }));
  let tree = EMPTY;
  for (const x of values) {
    const path = pathTo(tree, x);
    path.forEach(r.count);
    const again = path.at(-1) === String(x);
    tree = withValue(tree, x);
    const reads = path.length === 1 ? "Διαβάστηκε 1 κόμβος" : `Διαβάστηκαν ${path.length} κόμβοι`;
    r.push(
      "bd-add",
      path.length === 0
        ? `Πρώτο ήρθε το ${x}: γίνεται ρίζα και δεν θα μετακινηθεί ποτέ.`
        : again
          ? `Το ${x} υπάρχει ήδη. ${reads}.`
          : `Το ${x} μπήκε κάτω από το ${path.at(-1)}. ${reads}.`,
      { tree, path, added: again ? undefined : String(x), current: again ? String(x) : undefined },
    );
  }
  return r.end();
}

/** the tree with the values of two nodes exchanged, shape unchanged */
export function swapValues(tree: Tree, a: string, b: string): Tree {
  const to = (id: string | null) => (id === a ? b : id === b ? a : id);
  return {
    root: to(tree.root),
    nodes: Object.fromEntries(
      under(tree, tree.root).map((id) => {
        const n = tree.nodes[id];
        const me = to(id)!;
        return [me, { id: me, value: me, left: to(n.left), right: to(n.right) }];
      }),
    ),
  };
}
