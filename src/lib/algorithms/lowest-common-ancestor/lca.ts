/**
 * The lowest common ancestor of two nodes, found in every way the lesson
 * shows: from the list of ancestors, with two climbing pointers, from the root
 * down, with one recursive walk (plain and safe), and in a search tree.
 * Parents are never stored in the tree: `parentsOf` derives them.
 */
import { fromSlots, levels, under, type Tree } from "@/lib/algorithms/trees/tree";
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export interface LCAState {
  tree: Tree;
  p: string;
  /** may be missing from the tree; empty when the question has only one node */
  q: string;
  current?: string;
  /** open calls, or the nodes walked so far */
  path: string[];
  /** what every finished call returned: a node, or null for "nothing here" */
  returned: Record<string, string | null>;
  /** nodes nobody looked at, because a call stopped above them */
  skipped: string[];
  /** ancestors collected so far, lowest first */
  ancestors?: string[];
  /** where the two climbing pointers stand */
  at?: { p: string; q: string };
  /** both nodes are somewhere under this one */
  inside?: string;
  /** undefined: not known yet, null: there is none */
  answer?: string | null;
  /** p and q seen so far by the safe version */
  found?: number;
  /** text over the current node */
  say?: string;
}
export interface LCARun {
  trace: Trace<LCAState>;
  after: LCAState;
}

export function parentsOf(tree: Tree): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const n of Object.values(tree.nodes))
    for (const child of [n.left, n.right]) if (child) out[child] = n.id;
  return out;
}
/** the node and everything above it, lowest first */
export function ancestorsOf(tree: Tree, id: string): string[] {
  const up = parentsOf(tree);
  const out: string[] = [];
  for (let x: string | undefined = id; x !== undefined; x = up[x]) out.push(x);
  return out;
}
/** The plain definition, to check every trace against. */
export function lcaOf(tree: Tree, p: string, q: string): string | null {
  if (!tree.nodes[p] || !tree.nodes[q]) return null;
  const mine = new Set(ancestorsOf(tree, p));
  return ancestorsOf(tree, q).find((x) => mine.has(x))!;
}

function recorder(tree: Tree, p: string, q: string, counter: string) {
  const rec = new TraceRecorder<LCAState>([counter]);
  let s: LCAState = { tree, p, q, path: [], returned: {}, skipped: [] };
  return {
    get s() {
      return s;
    },
    count: () => rec.count(counter),
    push(line: string, message: string, next: Partial<LCAState>) {
      s = { ...s, say: undefined, ...next };
      rec.push({ state: s, line, message });
    },
    end: (): LCARun => ({ trace: rec.steps, after: s }),
  };
}

/** Climb from a node to the root. Line: an-add. Counter: looked. */
export function traceAncestors(tree: Tree, id: string): LCARun {
  const r = recorder(tree, id, "", "looked");
  const all = ancestorsOf(tree, id);
  all.forEach((x, k) => {
    r.count();
    r.push(
      "an-add",
      k === 0
        ? `Ξεκινάμε από τον ίδιο τον «${x}»: μετρά ως πρόγονος του εαυτού του.`
        : x === tree.root
          ? `Ο «${x}» είναι η ρίζα. Δεν έχει γονιό, τελειώσαμε.`
          : `Ο γονιός του «${all[k - 1]}» είναι ο «${x}».`,
      { current: x, path: all.slice(0, k + 1), ancestors: all.slice(0, k + 1) },
    );
  });
  return r.end();
}

/**
 * Collect the ancestors of p, climb from q to the first one of them. Lines:
 * fc-mark, fc-miss, fc-hit. Counter: looked.
 */
export function traceFirstCommon(tree: Tree, p: string, q: string): LCARun {
  const r = recorder(tree, p, q, "looked");
  const mine = ancestorsOf(tree, p);
  mine.forEach((x, k) => {
    r.count();
    r.push("fc-mark", `Από τον p προς τα πάνω: ο «${x}» μπαίνει στο σύνολο.`, {
      current: x,
      ancestors: mine.slice(0, k + 1),
    });
  });
  const path: string[] = [];
  for (const x of ancestorsOf(tree, q)) {
    r.count();
    path.push(x);
    if (mine.includes(x)) {
      r.push("fc-hit", `Ο «${x}» είναι στο σύνολο: ο πρώτος κοινός, άρα ο χαμηλότερος.`, {
        current: x,
        path: [...path],
        answer: x,
      });
      break;
    }
    r.push("fc-miss", `Από τον q προς τα πάνω: ο «${x}» δεν είναι στο σύνολο.`, {
      current: x,
      path: [...path],
      say: "όχι στο σύνολο",
    });
  }
  return r.end();
}

/**
 * Bring the two pointers to the same depth, then climb together. Lines:
 * cl-depth, cl-liftp, cl-liftq, cl-both, cl-meet. Counter: moves.
 */
export function traceClimb(tree: Tree, p: string, q: string): LCARun {
  const r = recorder(tree, p, q, "moves");
  const up = parentsOf(tree);
  let [a, b] = [p, q];
  let da = ancestorsOf(tree, a).length - 1;
  let db = ancestorsOf(tree, b).length - 1;
  const at = () => ({
    at: { p: a, q: b },
    path: [...new Set([...r.s.path, a, b])],
  });
  r.push(
    "cl-depth",
    da === db
      ? `Και οι δύο έχουν βάθος ${da}: είναι ήδη στο ίδιο ράφι.`
      : `Βάθος του p: ${da}. Βάθος του q: ${db}. Δεν είναι στο ίδιο ράφι.`,
    at(),
  );
  for (; da > db; da--) {
    a = up[a]!;
    r.count();
    r.push("cl-liftp", `Ο p είναι πιο βαθιά, άρα ανεβαίνει μόνος του στον «${a}».`, at());
  }
  for (; db > da; db--) {
    b = up[b]!;
    r.count();
    r.push("cl-liftq", `Ο q είναι πιο βαθιά, άρα ανεβαίνει μόνος του στον «${b}».`, at());
  }
  while (a !== b) {
    a = up[a]!;
    b = up[b]!;
    r.count();
    r.count();
    r.push(
      "cl-both",
      a === b
        ? `Ανεβαίνουν μαζί, και φτάνουν στον ίδιο κόμβο, τον «${a}».`
        : `Ίδιο βάθος αλλά διαφορετικοί κόμβοι: ανεβαίνουν μαζί, στους «${a}» και «${b}».`,
      at(),
    );
  }
  r.push("cl-meet", `Δείχνουν και οι δύο στον «${a}»: αυτή είναι η απάντηση.`, {
    current: a,
    answer: a,
  });
  return r.end();
}

/**
 * From the root down, asking at every node which side the two are on. Lines:
 * tp-left, tp-right, tp-split. Counter: looked (nodes read by the searches).
 */
export function traceDown(tree: Tree, p: string, q: string): LCARun {
  const r = recorder(tree, p, q, "looked");
  const contains = (from: string | null, x: string): boolean => {
    if (from === null) return false;
    r.count();
    const n = tree.nodes[from];
    return from === x || contains(n.left, x) || contains(n.right, x);
  };
  let at = tree.root!;
  const path: string[] = [];
  for (;;) {
    const { left, right }: { left: string | null; right: string | null } = tree.nodes[at];
    path.push(at);
    const next: Partial<LCAState> = { current: at, path: [...path], inside: at };
    if (contains(left, p) && contains(left, q)) {
      r.push("tp-left", `Κάτω από τον «${at}», και οι δύο είναι αριστερά. Κατεβαίνουμε αριστερά.`, {
        ...next,
        say: "και οι δύο αριστερά",
      });
      at = left!;
    } else if (contains(right, p) && contains(right, q)) {
      r.push("tp-right", `Κάτω από τον «${at}», και οι δύο είναι δεξιά. Κατεβαίνουμε δεξιά.`, {
        ...next,
        say: "και οι δύο δεξιά",
      });
      at = right!;
    } else {
      r.push(
        "tp-split",
        at === p || at === q
          ? `Ο «${at}» είναι ο ένας από τους δύο, και ο άλλος βρίσκεται από κάτω του: αυτός είναι η απάντηση.`
          : `Στον «${at}» οι δρόμοι χωρίζουν, ένας σε κάθε πλευρά: αυτός είναι η απάντηση.`,
        { ...next, answer: at },
      );
      return r.end();
    }
  }
}

const name = (x: string | null) => (x === null ? "null" : `«${x}»`);
/**
 * One post-order walk in which every call reports what it found under it.
 * Plain lines: rc-call, rc-hit, rc-both, rc-pass; the plain version stops at p
 * or q. Safe lines: sf-call, sf-hit, sf-both, sf-pass, sf-done; it walks the
 * whole tree and counts what it found. Counter: looked.
 */
export function traceReport(tree: Tree, p: string, q: string, safe = false): LCARun {
  const r = recorder(tree, p, q, "looked");
  const l = (x: string) => `${safe ? "sf" : "rc"}-${x}`;
  const path: string[] = [];
  if (safe) r.s.found = 0;
  const back = (id: string, value: string | null): Partial<LCAState> => ({
    current: id,
    path: [...path],
    returned: { ...r.s.returned, [id]: value },
  });
  const walk = (id: string | null): string | null => {
    if (id === null) return null;
    r.count();
    path.push(id);
    const n = tree.nodes[id];
    const mine = id === p || id === q;
    const which = id === p ? "p" : "q";
    const done = (value: string | null) => {
      path.pop();
      return value;
    };
    if (mine && !safe) {
      const below = under(tree, id).slice(1);
      r.push(
        l("hit"),
        `Βρήκαμε τον ${which}. Επιστρέφει αμέσως τον εαυτό του${below.length ? ", χωρίς να κοιτάξει από κάτω" : ""}.`,
        { ...back(id, id), skipped: [...r.s.skipped, ...below] },
      );
      return done(id);
    }
    const leaf = n.left === null && n.right === null;
    if (!leaf)
      r.push(l("call"), `Φτάνουμε στον «${id}». Ρωτάμε πρώτα τα παιδιά του.`, {
        current: id,
        path: [...path],
        say: "ρωτά τα παιδιά του",
      });
    const a = walk(n.left);
    const b = walk(n.right);
    if (mine) {
      r.push(l("hit"), `Ο «${id}» είναι ο ${which}. Τον μετράμε και επιστρέφει τον εαυτό του.`, {
        ...back(id, id),
        found: r.s.found! + 1,
      });
      return done(id);
    }
    if (a !== null && b !== null) {
      r.push(
        l("both"),
        `Ο «${id}» άκουσε «${a}» από αριστερά και «${b}» από δεξιά: είναι ο κοινός πρόγονος.`,
        { ...back(id, id), answer: id },
      );
      return done(id);
    }
    const value = a ?? b;
    r.push(
      l("pass"),
      leaf
        ? `Ο «${id}» είναι φύλλο και δεν είναι ούτε ο p ούτε ο q. Επιστρέφει null.`
        : value === null
          ? `Κανένα παιδί του «${id}» δεν βρήκε κάτι. Επιστρέφει null.`
          : `Στον «${id}» απάντησε μόνο η ${a !== null ? "αριστερή" : "δεξιά"} πλευρά. Περνά τον «${value}» προς τα πάνω.`,
      back(id, value),
    );
    return done(value);
  };
  const result = walk(tree.root);
  if (safe) {
    const ok = r.s.found === 2;
    r.push(
      "sf-done",
      ok
        ? `Βρέθηκαν και οι δύο, άρα η απάντηση ισχύει: ${name(result)}.`
        : `Βρέθηκε ${r.s.found === 1 ? "μόνο ένας" : "κανένας"} από τους δύο. Δεν υπάρχει κοινός πρόγονος: null.`,
      { current: undefined, path: [], answer: ok ? result : null },
    );
  } else {
    // the last call has returned: its value is what the caller gets
    const last = r.end();
    last.after = { ...last.after, answer: result };
    if (last.trace.length) {
      const end = last.trace[last.trace.length - 1];
      last.trace[last.trace.length - 1] = { ...end, state: last.after };
    }
    return last;
  }
  return r.end();
}

/**
 * In a search tree the values alone say which side a node is on. Lines:
 * bs-left, bs-right, bs-split. Counter: looked.
 */
export function traceSearchTree(tree: Tree, p: string, q: string): LCARun {
  const r = recorder(tree, p, q, "looked");
  const [lo, hi] = [Number(p), Number(q)].sort((a, b) => a - b);
  const path: string[] = [];
  for (let at = tree.root!; ;) {
    r.count();
    path.push(at);
    const v = Number(at);
    const next: Partial<LCAState> = { current: at, path: [...path], inside: at };
    if (hi < v) {
      r.push(
        "bs-left",
        `${lo} και ${hi} είναι μικρότερα από το ${v}: και τα δύο βρίσκονται αριστερά.`,
        {
          ...next,
          say: `${lo}, ${hi} < ${v}`,
        },
      );
      at = tree.nodes[at].left!;
    } else if (lo > v) {
      r.push(
        "bs-right",
        `${lo} και ${hi} είναι μεγαλύτερα από το ${v}: και τα δύο βρίσκονται δεξιά.`,
        {
          ...next,
          say: `${lo}, ${hi} > ${v}`,
        },
      );
      at = tree.nodes[at].right!;
    } else {
      r.push(
        "bs-split",
        lo === v || hi === v
          ? `Το ${v} είναι το ένα από τα δύο, και το άλλο βρίσκεται από κάτω του: εδώ είναι η απάντηση.`
          : `${lo} < ${v} < ${hi}: εδώ χωρίζουν. Αυτή είναι η απάντηση.`,
        { ...next, answer: at },
      );
      return r.end();
    }
  }
}

/** perfect search tree of height h with the values 1, 2, 3, … */
export function searchTree(h: number): Tree {
  const slots: string[] = [];
  const build = (i: number, lo: number, hi: number) => {
    if (lo > hi) return;
    const mid = (lo + hi) / 2;
    slots[i] = String(mid);
    build(2 * i + 1, lo, mid - 1);
    build(2 * i + 2, mid + 1, hi);
  };
  build(0, 1, 2 ** (h + 1) - 1);
  return fromSlots(slots);
}
/** nodes read for the two last leaves of a perfect search tree, by both ways */
export function costs(h: number) {
  const tree = searchTree(h);
  const [p, q] = levels(tree).at(-1)!.slice(-2);
  let walk = 0;
  const report = (id: string | null): boolean => {
    if (id === null) return false;
    walk++;
    if (id === p || id === q) return true;
    const a = report(tree.nodes[id].left);
    const b = report(tree.nodes[id].right);
    return a || b;
  };
  report(tree.root);
  let search = 1;
  for (let at = tree.root!; Number(at) < Number(p); search++) at = tree.nodes[at].right!;
  return { height: h, nodes: Object.keys(tree.nodes).length, walk, search };
}
