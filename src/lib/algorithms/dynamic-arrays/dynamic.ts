/**
 * Dynamic Arrays lesson: a list that "grows" on top of fixed arrays. When the
 * block is full, append asks for a new, bigger block somewhere else, copies
 * every item across (keeping its index), points the list at the new block and
 * only then writes. Every append is executed for real and recorded.
 */
import { TraceRecorder, type Trace } from "@/lib/trace/types";

export const CELL_BYTES = 4;
export type Growth = "double" | "half" | "plus1";

export const GROWTH_LABEL: Record<Growth, string> = {
  double: "×2",
  half: "×1.5",
  plus1: "+1",
};

/** Capacity of the next block under a growth policy. */
export function nextCapacity(cap: number, g: Growth): number {
  if (g === "double") return Math.max(1, cap * 2);
  if (g === "half") return Math.max(cap + 1, Math.floor(cap * 1.5));
  return cap + 1;
}

export interface Block {
  /** address of cell 0 */
  base: number;
  cells: (number | null)[];
}

export interface DynFocus {
  /** cell of the live block written by this micro-step */
  write?: number;
  /** item copied old[from] → new[to] in this micro-step */
  copy?: { from: number; to: number };
  /** indexes already copied into the new block */
  copied?: number[];
  /** the live block is full and the value has nowhere to go */
  overflow?: boolean;
  /** a new block was just allocated */
  alloc?: boolean;
  /** the list now points at the new block */
  swap?: boolean;
}

export interface DynState {
  /** the block the list used before the last grow (or the only one) */
  old: Block;
  /** the block allocated by the last grow, if any */
  fresh?: Block;
  /** which block `a` refers to */
  live: "old" | "fresh";
  size: number;
  /** value waiting to be appended */
  pending?: number;
  /** the old block has been let go */
  released?: boolean;
  focus: DynFocus;
}

export const liveBlock = (s: DynState): Block => (s.live === "fresh" ? s.fresh! : s.old);
export const capacityOf = (s: DynState) => liveBlock(s).cells.length;

export interface AppendRun {
  trace: Trace<DynState>;
  final: DynState;
  /** per append: how many items it copied */
  copiesPerAppend: number[];
}

const COUNTERS = ["appends", "writes", "copies", "grows"];

const blockBase = (generation: number) => 100 * (generation + 1);
const addr = (b: Block, i: number) => b.base + i * CELL_BYTES;

/**
 * Appends `xs` one by one to a list that starts with `start` in a block of
 * `capacity` cells (base address 100), growing with policy `growth`.
 */
export function traceAppends(
  start: readonly number[],
  capacity: number,
  xs: readonly number[],
  growth: Growth = "double",
): AppendRun {
  let generation = 0;
  let s: DynState = {
    old: {
      base: blockBase(0),
      cells: Array.from({ length: capacity }, (_, k) => (k < start.length ? start[k] : null)),
    },
    live: "old",
    size: start.length,
    focus: {},
  };
  const r = new TraceRecorder<DynState>(COUNTERS);
  const copiesPerAppend: number[] = [];
  const clone = (b: Block): Block => ({ base: b.base, cells: [...b.cells] });
  const snap = (patch: Partial<DynState>): DynState => {
    const n = { ...s, ...patch };
    s = { ...n, old: clone(n.old), fresh: n.fresh && clone(n.fresh) };
    return s;
  };

  for (const x of xs) {
    let copies = 0;
    const cap = capacityOf(s);
    if (s.size === cap) {
      const cur = liveBlock(s);
      // after an earlier grow, the live block becomes the "old" one
      if (s.live === "fresh") snap({ old: cur, fresh: undefined, live: "old", released: false });
      r.push({
        state: snap({ pending: x, focus: { overflow: true } }),
        line: "full",
        message: `Append ${x}: size = capacity = ${cap}. Δεν υπάρχει κελί ${cap}: το μπλοκ τελειώνει στο ${addr(cur, cap - 1)} και η μνήμη μετά ανήκει σε άλλους.`,
        vars: { x, size: s.size, capacity: cap },
      });
      generation++;
      const newCap = nextCapacity(cap, growth);
      r.count("grows");
      r.push({
        state: snap({
          fresh: { base: blockBase(generation), cells: Array.from({ length: newCap }, () => null) },
          focus: { alloc: true },
        }),
        line: "alloc",
        message: `Νέο μπλοκ ${newCap} κελιών στη διεύθυνση ${blockBase(generation)}, όπου υπάρχει χώρος (${GROWTH_LABEL[growth]}). Είναι ακόμη άδειο.`,
        vars: { x, capacity: newCap },
      });
      const copied: number[] = [];
      for (let k = 0; k < s.size; k++) {
        const fresh = { ...s.fresh!, cells: [...s.fresh!.cells] };
        fresh.cells[k] = s.old.cells[k];
        copied.push(k);
        r.count("copies");
        copies++;
        r.push({
          state: snap({ fresh, focus: { copy: { from: k, to: k }, copied: [...copied] } }),
          line: "copy",
          message: `Αντιγραφή ${s.old.cells[k]}: παλιό[${k}] → νέο[${k}]. Ίδιο index, άλλη διεύθυνση (${addr(s.old, k)} → ${addr(s.fresh!, k)}).`,
          vars: { x, k },
        });
      }
      r.push({
        state: snap({ live: "fresh", released: true, focus: { swap: true, copied: [...copied] } }),
        line: "swap",
        message: `Το \`a\` δείχνει πια στο ${s.fresh!.base}. Το παλιό μπλοκ αφήνεται (θα το μαζέψει ο garbage collector). Για το υπόλοιπο πρόγραμμα είναι η ίδια λίστα.`,
        vars: { x, capacity: newCap },
      });
    }
    const live = liveBlock(s);
    const cells = [...live.cells];
    cells[s.size] = x;
    const i = s.size;
    r.count("appends");
    r.count("writes");
    const patch: Partial<DynState> =
      s.live === "fresh" ? { fresh: { ...live, cells } } : { old: { ...live, cells } };
    r.push({
      state: snap({ ...patch, size: i + 1, pending: undefined, focus: { write: i } }),
      line: "write",
      message:
        copies > 0
          ? `Τώρα υπάρχει κελί ${i}: το **${x}** μπαίνει εκεί. Αυτό το append κόστισε ${copies} αντιγραφές + 1 εγγραφή.`
          : `Το **${x}** μπαίνει στο κελί ${i}. Τίποτα δεν μετακινείται: O(1).${i + 1 === live.cells.length ? " Τώρα ο πίνακας είναι γεμάτος." : ""}`,
      vars: { x, size: i + 1, capacity: live.cells.length },
    });
    copiesPerAppend.push(copies);
  }
  return { trace: r.steps, final: s, copiesPerAppend };
}

export interface CostColumn {
  /** 1-based append number */
  k: number;
  copies: number;
  /** total work of this append: copies + 1 write */
  cost: number;
  /** capacity after this append */
  capacity: number;
}

export interface CostProfile {
  columns: CostColumn[];
  totalCopies: number;
  total: number;
  grows: number;
  average: number;
}

/** Cost of n appends to an empty list with initial capacity `cap0` (pure arithmetic, same rule as the trace). */
export function costProfile(n: number, cap0: number, growth: Growth): CostProfile {
  const columns: CostColumn[] = [];
  let cap = cap0;
  let size = 0;
  let grows = 0;
  for (let k = 1; k <= n; k++) {
    let copies = 0;
    if (size === cap) {
      copies = size;
      cap = nextCapacity(cap, growth);
      grows++;
    }
    size++;
    columns.push({ k, copies, cost: copies + 1, capacity: cap });
  }
  const totalCopies = columns.reduce((a, c) => a + c.copies, 0);
  const total = totalCopies + n;
  return { columns, totalCopies, total, grows, average: n ? total / n : 0 };
}
