/**
 * Deletion from a binary search tree: the three cases, the stand-in from
 * either side, the cut that loses a subtree, the root that changes, and
 * marking instead of removing. A node keeps its id when its value is replaced,
 * exactly as in the code: in the two-children case the node stays and only its
 * value changes.
 */
import { fromOrder, shuffled } from "@/lib/algorithms/binary-search-trees/bst";
import { levels, under, type Side, type Tree } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

/** who takes the place of a node with two children: the next or the previous value */
export type Way = "next" | "prev";

export interface DelState {
  tree: Tree;
  /** the tree before the operation: every node keeps its column */
  base: Tree;
  x?: number;
  current?: string;
  /** nodes on the way */
  path: string[];
  /** node that holds the value to delete */
  target?: string;
  /** node whose value will take its place */
  heir?: string;
  /** node whose value was replaced */
  filled?: string;
  /** child that moved up one shelf */
  lifted?: string;
  /** node that left the tree */
  gone?: string;
  /** nodes that were cut off by mistake */
  lost: string[];
  /** number of children, once counted */
  counts: Record<string, number>;
  /** nodes marked as deleted */
  dead: string[];
  /** where the variable `root` of the caller points */
  handle?: string | null;
  /** what the call returned, when the caller ignored it */
  ignored?: string | null;
  /** value searched after the deletion, and the answer, in a tree with marks */
  asked?: number;
  answer?: boolean;
  missing?: boolean;
  say?: string;
}
export interface DelRun {
  trace: Trace<DelState>;
  after: DelState;
}
export const still = (tree: Tree, more: Partial<DelState> = {}): DelState => ({
  tree,
  base: tree,
  path: [],
  lost: [],
  counts: {},
  dead: [],
  ...more,
});

/* ---------- plain functions ---------- */

const val = (t: Tree, id: string) => Number(t.nodes[id].value);
/** ids from left to right */
export function idsInOrder(t: Tree, from: string | null = t.root): string[] {
  if (from === null) return [];
  const n = t.nodes[from];
  return [...idsInOrder(t, n.left), from, ...idsInOrder(t, n.right)];
}
export const valuesOf = (t: Tree) => idsInOrder(t).map((id) => val(t, id));
export const childCount = (t: Tree, id: string) =>
  Number(t.nodes[id].left !== null) + Number(t.nodes[id].right !== null);
/** the same shape and values, with ids equal to the values again */
export function fresh(t: Tree): Tree {
  const name = (id: string | null) => (id === null ? null : t.nodes[id].value);
  return {
    root: name(t.root),
    nodes: Object.fromEntries(
      under(t, t.root).map((id) => {
        const n = t.nodes[id];
        return [n.value, { id: n.value, value: n.value, left: name(n.left), right: name(n.right) }];
      }),
    ),
  };
}
/** `t` with another pointer in place of the one that leads to `id`; `id` itself leaves */
function splice(t: Tree, id: string, to: string | null): Tree {
  const nodes = Object.fromEntries(
    Object.entries(t.nodes)
      .filter(([k]) => k !== id)
      .map(([k, n]) => [
        k,
        n.left === id ? { ...n, left: to } : n.right === id ? { ...n, right: to } : n,
      ]),
  );
  return { root: t.root === id ? to : t.root, nodes };
}
const withValueAt = (t: Tree, id: string, value: string): Tree => ({
  ...t,
  nodes: { ...t.nodes, [id]: { ...t.nodes[id], value } },
});
/** The tree without x, straight from the definition. */
export function without(t: Tree, x: number, way: Way = "next"): Tree {
  let at = t.root;
  while (at !== null && val(t, at) !== x)
    at = x < val(t, at) ? t.nodes[at].left : t.nodes[at].right;
  if (at === null) return t;
  const { left, right } = t.nodes[at];
  if (left === null || right === null) return splice(t, at, left ?? right);
  const order = idsInOrder(t);
  const heir = order[order.indexOf(at) + (way === "next" ? 1 : -1)];
  const n = t.nodes[heir];
  return splice(withValueAt(t, at, n.value), heir, n.left ?? n.right);
}

/** nodes read to find a value that is still alive, on average */
export function averageLive(t: Tree, dead: ReadonlySet<string> = new Set()): number {
  let sum = 0;
  let count = 0;
  levels(t).forEach((level, depth) =>
    level.forEach((id) => {
      if (dead.has(id)) return;
      sum += depth + 1;
      count++;
    }),
  );
  return count ? sum / count : 0;
}
/** average reads after 0, 1, 2, … deletions: really removed, or only marked */
export function deletionCosts(n: number, samples = 60) {
  const removed = Array.from({ length: n }, () => 0);
  const marked = Array.from({ length: n }, () => 0);
  for (let s = 0; s < samples; s++) {
    const start = fromOrder(shuffled(n, 7 * s + 1));
    const victims = shuffled(n, 7 * s + 4);
    const dead = new Set<string>();
    let t = start;
    for (let k = 0; k < n; k++) {
      removed[k] += averageLive(t) / samples;
      marked[k] += averageLive(start, dead) / samples;
      t = without(t, victims[k]);
      dead.add(String(victims[k]));
    }
  }
  return { removed, marked };
}

/* ---------- traces ---------- */

function recorder(start: DelState) {
  const rec = new TraceRecorder<DelState>(["looked"]);
  let s = start;
  return {
    get s() {
      return s;
    },
    count: () => rec.count("looked"),
    push(line: string, message: string, next: Partial<DelState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): DelRun => ({ trace: rec.steps, after: s }),
  };
}
const list = (xs: (string | number)[]) => xs.join(", ");

/** The mistake: set the parent's pointer to null. Lines: ct-left, ct-right. */
export function traceCut(tree: Tree, x: number): DelRun {
  const r = recorder(still(tree, { x }));
  const id = String(x);
  const parent = Object.values(tree.nodes).find((n) => n.left === id || n.right === id)!;
  const side: Side = parent.left === id ? "left" : "right";
  const lost = under(tree, id).slice(1);
  r.push(
    `ct-${side}`,
    `Θέλουμε να φύγει το ${x}. Κρέμεται από το ${parent.value}, ${side === "left" ? "αριστερά" : "δεξιά"}.`,
    { target: id, path: [parent.id, id] },
  );
  r.push(
    `ct-${side}`,
    `Ο δείκτης του ${parent.value} έγινε null. Μαζί με το ${x} χάθηκαν και τα ${list(idsInOrder(tree, id).filter((y) => y !== id))}.`,
    { tree: splice(tree, id, null), target: undefined, gone: id, path: [parent.id], lost },
  );
  return r.end();
}

/** How many children each node has. Lines: cs-none, cs-one, cs-two. Counter: looked. */
export function traceCases(tree: Tree): DelRun {
  const r = recorder(still(tree));
  for (const id of levels(tree).flat()) {
    const k = childCount(tree, id);
    r.count();
    r.push(
      ["cs-none", "cs-one", "cs-two"][k],
      [
        `Το ${id} δεν έχει παιδιά: φύλλο.`,
        `Το ${id} έχει ένα παιδί.`,
        `Το ${id} έχει δύο παιδιά: η δύσκολη περίπτωση.`,
      ][k],
      {
        current: id,
        counts: { ...r.s.counts, [id]: k },
        say: ["κανένα παιδί", "ένα παιδί", "δύο παιδιά"][k],
      },
    );
  }
  const run = r.end();
  return { ...run, after: { ...run.after, current: undefined, say: undefined } };
}

/**
 * The recursive deletion. Lines: de-none, de-left, de-right, de-noleft,
 * de-noright, de-next, de-min, de-copy, de-again, and with the previous value
 * pd-prev, pd-max, pd-copy, pd-again. Counter: looked.
 */
export function traceDelete(tree: Tree, x: number, way: Way = "next"): DelRun {
  const r = recorder(still(tree, { x }));
  const walk = (id: string | null, value: number, second: boolean): void => {
    const t = r.s.tree;
    if (id === null) {
      r.push("de-none", `Το ${value} δεν υπάρχει στο δέντρο. Δεν αλλάζει τίποτα.`, {
        current: undefined,
        missing: true,
      });
      return;
    }
    r.count();
    const n = t.nodes[id];
    const v = Number(n.value);
    const path = [...r.s.path, id];
    if (value !== v) {
      const side: Side = value < v ? "left" : "right";
      const name = side === "left" ? "αριστερά" : "δεξιά";
      r.push(`de-${side}`, `${value} ${value < v ? "<" : ">"} ${v}: πάμε ${name}.`, {
        current: id,
        path,
        say: `${value} ${value < v ? "<" : ">"} ${v}: ${name}`,
      });
      walk(n[side], value, second);
      return;
    }
    if (n.left === null || n.right === null) {
      const child = n.left ?? n.right;
      const line = n.left === null ? "de-noleft" : "de-noright";
      const up = t.nodes[r.s.path.at(-1) ?? ""]?.value;
      const what = second ? `Ο παλιός κόμβος του ${v}` : `Το ${v}`;
      r.push(
        line,
        child === null
          ? `${what} δεν έχει παιδιά. Η θέση του μένει κενή.`
          : `${what} έχει ένα μόνο παιδί, το ${t.nodes[child].value}.`,
        {
          current: id,
          path,
          target: id,
          say: child === null ? "φύλλο" : "ένα παιδί",
        },
      );
      r.push(
        line,
        child === null
          ? up === undefined
            ? "Ήταν ο μοναδικός κόμβος: το δέντρο έμεινε άδειο."
            : `Ο δείκτης του ${up} έγινε null. Κανείς άλλος δεν επηρεάστηκε.`
          : up === undefined
            ? `Το ${t.nodes[child].value} έγινε η νέα ρίζα, μαζί με ό,τι έχει από κάτω.`
            : `Το ${t.nodes[child].value} ανέβηκε στη θέση του, κάτω από το ${up}, μαζί με ό,τι έχει από κάτω.`,
        {
          tree: splice(t, id, child),
          current: undefined,
          path: r.s.path.filter((y) => y !== id),
          target: undefined,
          heir: undefined,
          gone: id,
          lifted: child ?? undefined,
        },
      );
      return;
    }
    // two children: the node stays, its value is replaced
    const [first, rest, copy, again] =
      way === "next"
        ? ["de-next", "de-min", "de-copy", "de-again"]
        : ["pd-prev", "pd-max", "pd-copy", "pd-again"];
    const inner: Side = way === "next" ? "left" : "right";
    let at = way === "next" ? n.right : n.left;
    r.push(first, `Το ${v} έχει δύο παιδιά. Ο κόμβος θα μείνει, και θα αλλάξει η τιμή του.`, {
      current: undefined,
      path,
      target: id,
      say: undefined,
    });
    for (let line = first; ; line = rest) {
      r.count();
      const more = t.nodes[at][inner];
      r.push(
        line,
        `${line === first ? `Ένα βήμα ${way === "next" ? "δεξιά" : "αριστερά"}` : `Συνεχίζουμε ${inner === "left" ? "αριστερά" : "δεξιά"}`}: ${t.nodes[at].value}.${
          more === null
            ? ` Δεν έχει ${inner === "left" ? "αριστερό" : "δεξί"} παιδί, άρα είναι η ${way === "next" ? "μικρότερη τιμή του δεξιού" : "μεγαλύτερη τιμή του αριστερού"} υποδέντρου.`
            : ""
        }`,
        {
          current: at,
          path: [...r.s.path, at],
          heir: more === null ? at : undefined,
          say: more === null ? undefined : inner === "left" ? "έχει μικρότερο" : "έχει μεγαλύτερο",
        },
      );
      if (more === null) break;
      at = more;
    }
    const next = t.nodes[at].value;
    r.push(copy, `Ο κόμβος του ${v} παίρνει την τιμή ${next}. Για μια στιγμή υπάρχει δύο φορές.`, {
      tree: withValueAt(t, id, next),
      current: undefined,
      filled: id,
      target: undefined,
      path,
    });
    r.push(
      again,
      `Μένει να φύγει ο παλιός κόμβος του ${next}, από το ${way === "next" ? "δεξί" : "αριστερό"} υποδέντρο. Έχει το πολύ ένα παιδί.`,
      {},
    );
    walk(r.s.tree.nodes[id][way === "next" ? "right" : "left"], Number(next), true);
  };
  walk(tree.root, x, false);
  return r.end();
}

/**
 * A root with one child: what the caller sees when it ignores, and when it
 * keeps, what delete returns. Lines: de-noleft, de-noright, rt-lose, rt-keep.
 */
export function traceRoot(tree: Tree): DelRun {
  const root = tree.root!;
  const { left, right } = tree.nodes[root];
  const child = left ?? right;
  const r = recorder(still(tree, { x: Number(root), handle: root }));
  r.count();
  const name = child === null ? "null" : `το ${child}`;
  r.push(
    left === null ? "de-noleft" : "de-noright",
    `Το ${root} είναι η ρίζα και έχει ένα παιδί. Η κλήση επιστρέφει ${name}, τη νέα ρίζα.`,
    { current: root, target: root, say: `επιστρέφει ${child ?? "null"}` },
  );
  r.push(
    "rt-lose",
    `Αν κανείς δεν κρατήσει αυτό που επέστρεψε, η μεταβλητή root δείχνει ακόμη στο ${root}. Δεν διαγράφηκε τίποτα.`,
    { current: undefined, ignored: child },
  );
  r.push("rt-keep", `Με root = delete(root, ${root}), η μεταβλητή δείχνει στη νέα ρίζα: ${name}.`, {
    tree: splice(tree, root, child),
    target: undefined,
    gone: root,
    lifted: child ?? undefined,
    handle: child,
    ignored: undefined,
  });
  return r.end();
}

/**
 * Mark a value as deleted, then search. Lines: lz-find, lz-mark, lz-search,
 * lz-check. Counter: looked.
 */
export function traceMark(
  tree: Tree,
  x: number,
  searches: number[] = [],
  dead: string[] = [],
): DelRun {
  const r = recorder(still(tree, { x, dead }));
  const walk = (value: number, line: string): string | null => {
    const path: string[] = [];
    for (let at = tree.root; at !== null;) {
      const v = val(tree, at);
      r.count();
      path.push(at);
      const side: Side = value < v ? "left" : "right";
      r.push(
        line,
        value === v
          ? `Ο κόμβος του ${value} βρέθηκε.`
          : `Ψάχνουμε το ${value}. ${r.s.dead.includes(at) ? `Το ${v} είναι σημαδεμένο, αλλά δείχνει ακόμη τον δρόμο:` : `Στο ${v}:`} ${side === "left" ? "αριστερά" : "δεξιά"}.`,
        {
          current: at,
          path: [...path],
          asked: line === "lz-search" ? value : undefined,
          answer: undefined,
          say: value === v ? undefined : `${value} ${value < v ? "<" : ">"} ${v}`,
        },
      );
      if (value === v) return at;
      at = tree.nodes[at][side];
    }
    return null;
  };
  const id = walk(x, "lz-find");
  r.push(
    "lz-mark",
    id === null
      ? `Το ${x} δεν υπάρχει, δεν υπάρχει τίποτα να σημαδέψουμε.`
      : `Το ${x} σημαδεύτηκε. Ο κόμβος και οι δείκτες του έμειναν όπως ήταν.`,
    { current: undefined, path: [], dead: id === null ? dead : [...dead, id] },
  );
  for (const value of searches) {
    const at = walk(value, "lz-search");
    const ok = at !== null && !r.s.dead.includes(at);
    r.push(
      "lz-check",
      at === null
        ? `Το ${value} δεν υπάρχει: false.`
        : ok
          ? `Το ${value} δεν είναι σημαδεμένο: true.`
          : `Το ${value} υπάρχει ως κόμβος, αλλά είναι σημαδεμένο: false.`,
      { current: at ?? undefined, answer: ok, say: ok ? "true" : "σημαδεμένο: false" },
    );
  }
  return r.end();
}
