import { describe, expect, it } from "vitest";
import { arraysCode } from "@/content/code/arrays";
import {
  arrCtx,
  ARR_STEPS,
  CODE_PREFIX,
  contentsAt,
  paramRange,
  targetValue,
} from "@/content/visual/arrays";
import { addrOf, CAPACITY, ops, runOp, START, type ArrOp } from "@/lib/algorithms/arrays/array";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];
const endOf = (values: number[], op: ArrOp) => {
  const r = runOp(values, op);
  return { ...r, c: last(r.trace).counters!, s: last(r.trace).state };
};

describe("array operations", () => {
  it("read is O(1): one read for every index, at base + i × 4", () => {
    for (let i = 0; i < START.length; i++) {
      const r = endOf([...START], { kind: "read", i });
      expect(r.c.reads).toBe(1);
      expect(r.s.result).toBe(START[i]);
      expect(r.trace[0].message).toContain(String(addrOf(i)));
    }
    expect(endOf([...START], { kind: "read", i: 5 }).ok).toBe(false);
  });

  it("insert at i moves size − i values and matches the reference", () => {
    for (let n = 0; n < CAPACITY; n++) {
      const a = Array.from({ length: n }, (_, k) => 10 * (k + 1));
      for (let i = 0; i <= n; i++) {
        const r = endOf(a, { kind: "insert", i, x: 99 });
        expect(r.after).toEqual(ops.insert(a, i, 99));
        expect(r.c.moves).toBe(n - i);
        expect(r.s.size).toBe(n + 1);
        // moves go from the end backwards
        const froms = r.trace
          .filter((s) => s.line === "shift")
          .map((s) => s.state.focus.move!.from);
        expect(froms).toEqual([...froms].sort((x, y) => y - x));
      }
    }
  });

  it("remove at i moves size − 1 − i values and never leaves a hole", () => {
    const a = [4, 8, 15, 16, 23, 42];
    for (let i = 0; i < a.length; i++) {
      const r = endOf(a, { kind: "remove", i });
      expect(r.after).toEqual(ops.remove(a, i));
      expect(r.c.moves).toBe(a.length - 1 - i);
      expect(r.s.result).toBe(a[i]);
      const used = r.s.cells.slice(0, r.s.size);
      expect(used.every((v) => v !== null)).toBe(true);
      expect(r.s.cells.slice(r.s.size).every((v) => v === null)).toBe(true);
    }
  });

  it("search compares until the first match, n comparisons when missing", () => {
    const a = [...START];
    a.forEach((v, k) => {
      const r = endOf(a, { kind: "search", x: v });
      expect(r.s.result).toBe(k);
      expect(r.c.comparisons).toBe(k + 1);
    });
    const miss = endOf(a, { kind: "search", x: 1000 });
    expect(miss.s.result).toBe(-1);
    expect(miss.c.comparisons).toBe(a.length);
  });

  it("append is O(1) while there is room and fails (neighbour memory) when full", () => {
    const r = endOf([1, 2, 3], { kind: "append", x: 4 });
    expect(r.c.moves).toBe(0);
    expect(r.after).toEqual([1, 2, 3, 4]);
    const full = endOf([1, 2, 3, 4, 5, 6, 7], { kind: "append", x: 8 });
    expect(full.ok).toBe(false);
    expect(full.s.focus.overflow).toBe(true);
    expect(full.after).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(endOf([1, 2, 3, 4, 5, 6, 7], { kind: "insert", i: 0, x: 8 }).ok).toBe(false);
  });
});

describe("Arrays story", () => {
  it("contents flow from step to step with the default choices", () => {
    expect(contentsAt(0)).toEqual([7, 12, 19, 25, 31]);
    const ins = ARR_STEPS.findIndex((s) => s.kind === "insert");
    expect(contentsAt(ins + 1)).toEqual([7, 12, 15, 19, 25, 31]);
    const rem = ARR_STEPS.findIndex((s) => s.kind === "remove");
    expect(contentsAt(rem + 1)).toEqual([7, 15, 19, 25, 31]);
    const full = ARR_STEPS.findIndex((s) => s.kind === "full");
    const ctx = arrCtx(full);
    expect(ctx.idle.size).toBe(CAPACITY);
    expect(ctx.idle.focus.overflow).toBe(true);
    expect(ctx.ok).toBe(false);
  });

  it("text is complete for every step and every allowed choice", () => {
    ARR_STEPS.forEach((step, k) => {
      const before = contentsAt(k);
      const [lo, hi] = step.param ? paramRange(step.param.kind, before.length) : [0, 0];
      for (let p = lo; p <= hi; p++) {
        const v = step.view(arrCtx(k, p));
        const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
          .filter(Boolean)
          .join(" ");
        expect(all, `${step.id} p=${p}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
      }
    });
  });

  it("quotes the counts the trace produced", () => {
    const ins = ARR_STEPS.findIndex((s) => s.kind === "insert");
    for (let p = 0; p <= 5; p++) {
      const ctx = arrCtx(ins, p);
      expect(ctx.counters.moves).toBe(5 - p);
      expect(ARR_STEPS[ins].view(ctx).body[1]).toContain(`**${5 - p} `);
    }
    const search = ARR_STEPS.findIndex((s) => s.kind === "search");
    const before = contentsAt(search);
    const miss = arrCtx(search, before.length);
    expect(miss.target).toBe(targetValue(before, before.length));
    expect(miss.found).toBe(-1);
    expect(ARR_STEPS[search].view(miss).body[1]).toContain("δεν υπάρχει");
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const a = [5, 1, 4];
    const runs: { prefix: string; op: ArrOp; values?: number[] }[] = [
      { prefix: "rd", op: { kind: "read", i: 1 } },
      { prefix: "rd", op: { kind: "read", i: 9 } },
      { prefix: "sr", op: { kind: "search", x: 4 } },
      { prefix: "sr", op: { kind: "search", x: 7 } },
      { prefix: "in", op: { kind: "insert", i: 0, x: 2 } },
      { prefix: "in", op: { kind: "insert", i: 9, x: 2 } },
      { prefix: "in", op: { kind: "insert", i: 0, x: 2 }, values: [1, 2, 3, 4, 5, 6, 7] },
      { prefix: "rm", op: { kind: "remove", i: 0 } },
      { prefix: "rm", op: { kind: "remove", i: 9 } },
      { prefix: "ap", op: { kind: "append", x: 2 } },
      { prefix: "ap", op: { kind: "append", x: 2 }, values: [1, 2, 3, 4, 5, 6, 7] },
    ];
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(arraysCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const { prefix, op, values } of runs)
        for (const s of runOp(values ?? a, op).trace)
          expect(labels[`${prefix}-${s.line}`], `${lang} ${prefix}-${s.line}`).toBeDefined();
    }
  });
});
