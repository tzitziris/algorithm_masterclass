/**
 * Immutable binary trees shared by the Trees section, and their layout on a
 * grid of columns and levels. A node keeps its id for life, so a scene can
 * follow it when its place in the tree changes.
 */
export interface TNode {
  id: string;
  value: string;
  left: string | null;
  right: string | null;
}
export type Side = "left" | "right";
export interface Tree {
  root: string | null;
  nodes: Record<string, TNode>;
}
export const EMPTY: Tree = { root: null, nodes: {} };

/**
 * Tree from its slots: the children of slot i are 2i + 1 and 2i + 2, null is a
 * missing node. Slots under a missing node are ignored. Ids are the values,
 * which must be distinct.
 */
export function fromSlots(slots: (string | null)[]): Tree {
  const nodes: Record<string, TNode> = {};
  const build = (i: number): string | null => {
    const value = slots[i];
    if (value === null || value === undefined) return null;
    nodes[value] = { id: value, value, left: null, right: null };
    nodes[value] = { id: value, value, left: build(2 * i + 1), right: build(2 * i + 2) };
    return value;
  };
  return { root: build(0), nodes };
}
export type Slots = (string | null)[];
export const slotParent = (i: number) => (i - 1) >> 1;
/** slots without slot `i` and everything that hangs from it */
export const withoutSlot = (slots: Slots, i: number): Slots =>
  slots.map((x, k) => {
    for (let a = k; a >= i; a = slotParent(a)) if (a === i) return null;
    return x;
  });

/** one child per node, always on the same side: a list in disguise */
export function chain(values: string[], side: Side = "left"): Tree {
  const nodes: Record<string, TNode> = {};
  values.forEach((value, i) => {
    const next = values[i + 1] ?? null;
    nodes[value] = {
      id: value,
      value,
      left: side === "left" ? next : null,
      right: side === "right" ? next : null,
    };
  });
  return { root: values[0] ?? null, nodes };
}
/** `tree` with a new leaf under `parent`, or as the root when there is no parent */
export function attach(tree: Tree, parent: string | null, side: Side, value: string): Tree {
  const node: TNode = { id: value, value, left: null, right: null };
  if (parent === null) return { root: value, nodes: { [value]: node } };
  return {
    root: tree.root,
    nodes: { ...tree.nodes, [value]: node, [parent]: { ...tree.nodes[parent], [side]: value } },
  };
}

export const childrenOf = (t: Tree, id: string) =>
  [t.nodes[id].left, t.nodes[id].right].filter((x): x is string => x !== null);
/** ids level by level, left to right */
export function levels(t: Tree, from: string | null = t.root): string[][] {
  const out: string[][] = [];
  let level = from === null ? [] : [from];
  while (level.length) {
    out.push(level);
    level = level.flatMap((id) => childrenOf(t, id));
  }
  return out;
}
/** ids of a subtree */
export const under = (t: Tree, id: string | null) => levels(t, id).flat();
/** longest way down, counted in edges; −1 for the empty tree */
export const heightOf = (t: Tree, id: string | null = t.root) => levels(t, id).length - 1;
export const isLeaf = (t: Tree, id: string) => childrenOf(t, id).length === 0;
export const leavesOf = (t: Tree, id: string | null = t.root) =>
  under(t, id).filter((x) => isLeaf(t, x));

/* ---------- shapes ---------- */

/** every node has zero or two children */
export const isFull = (t: Tree) =>
  Object.keys(t.nodes).every((id) => childrenOf(t, id).length !== 1);
/** every level full, except perhaps the last, which is filled from the left */
export function isComplete(t: Tree): boolean {
  let gap = false;
  for (const level of levels(t))
    for (const id of level)
      for (const child of [t.nodes[id].left, t.nodes[id].right]) {
        if (child === null) gap = true;
        else if (gap) return false;
      }
  return true;
}
export const isPerfect = (t: Tree) => Object.keys(t.nodes).length === 2 ** (heightOf(t) + 1) - 1;
/** at every node the two heights differ by at most one */
export const isBalanced = (t: Tree) =>
  Object.values(t.nodes).every((n) => Math.abs(heightOf(t, n.left) - heightOf(t, n.right)) <= 1);

/* ---------- layout ---------- */

export interface Place {
  col: number;
  depth: number;
}
export interface Layout {
  cols: number;
  rows: number;
  at: Record<string, Place>;
}
/** Places of a perfect tree of height `h`: a node keeps its place when others come or go. */
export function slotLayout(t: Tree, h = heightOf(t)): Layout {
  const at: Record<string, Place> = {};
  const walk = (id: string | null, depth: number, pos: number) => {
    if (id === null) return;
    at[id] = { col: slotCol(h, depth, pos), depth };
    walk(t.nodes[id].left, depth + 1, 2 * pos);
    walk(t.nodes[id].right, depth + 1, 2 * pos + 1);
  };
  walk(t.root, 0, 0);
  return { cols: 2 ** (h + 1) - 1, rows: h + 1, at };
}
/** column of position `pos` of a level, in a perfect tree of height `h` */
export const slotCol = (h: number, depth: number, pos: number) =>
  (2 * pos + 1) * 2 ** (h - depth) - 1;

/** One column per node, in left–node–right order: fits trees of any shape. */
export function inorderLayout(t: Tree): Layout {
  const at: Record<string, Place> = {};
  let col = 0;
  const walk = (id: string | null, depth: number) => {
    if (id === null) return;
    walk(t.nodes[id].left, depth + 1);
    at[id] = { col: col++, depth };
    walk(t.nodes[id].right, depth + 1);
  };
  walk(t.root, 0);
  return { cols: col, rows: heightOf(t) + 1, at };
}
