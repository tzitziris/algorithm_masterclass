import { describe, expect, it } from "vitest";
import { heapCode } from "@/content/code/binary-heaps";
import {
  ADDED,
  BIG,
  CLIMB,
  count,
  COSTS,
  FALLING,
  GONE,
  HEAP_STEPS,
  heapCtx,
  MAX_ADDED,
  prefixOf,
  RUNS,
  SOUGHT,
  START,
} from "@/content/visual/binary-heaps";
import {
  depthOf,
  freshId,
  heapLayout,
  HOLE,
  isHeap,
  itemsOf,
  leftOf,
  levelsFor,
  parentOf,
  plainHeap,
  rightOf,
  traceExtract,
  traceFind,
  traceInsert,
  traceInserts,
  traceRemove,
  traceRule,
  valuesOf,
  type Kind,
} from "@/lib/algorithms/binary-heaps/heap";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** small lists of values, with repeats, the same ones every time */
const lists = Array.from({ length: 40 }, (_, i) =>
  Array.from({ length: 1 + (i % 13) }, (_, k) => ((k * 7 + i * 5) % 11) - 3),
);
const KINDS: Kind[] = ["min", "max"];
const heapOf = (values: number[], kind: Kind) => traceInserts(values, kind).after.items;
const ids = (items: { id: string }[]) => new Set(items.map((x) => x.id));

describe("binary heaps", () => {
  it("places: children 2i + 1 and 2i + 2, parent ⌊(i − 1) / 2⌋, levels of a complete tree", () => {
    for (let i = 0; i < 100; i++) {
      expect(parentOf(leftOf(i))).toBe(i);
      expect(parentOf(rightOf(i))).toBe(i);
      expect(depthOf(leftOf(i))).toBe(depthOf(i) + 1);
    }
    expect([1, 2, 3, 4, 7, 8, 15, 16].map(levelsFor)).toEqual([1, 2, 2, 3, 3, 4, 4, 5]);
    const items = itemsOf([1, 2, 3, 4, 5, 6, 7]);
    const { at } = heapLayout(items, 7);
    items.forEach((x, i) => {
      if (i > 0) expect(at[x.id].depth).toBe(at[items[parentOf(i)].id].depth + 1);
      if (rightOf(i) < 7)
        expect(at[x.id].col).toBe((at[items[leftOf(i)].id].col + at[items[rightOf(i)].id].col) / 2);
    });
  });

  it("push keeps the rule, the values and the ids, with one swap per level climbed", () => {
    for (const values of lists)
      for (const kind of KINDS) {
        let items = heapOf(values.slice(0, -1), kind);
        const x = values[values.length - 1];
        const run = traceInsert(items, kind, x);
        const after = valuesOf(run.after.items);
        expect(isHeap(after, kind)).toBe(true);
        expect([...after].sort()).toEqual([...valuesOf(items), x].sort());
        expect(ids(run.after.items).size).toBe(items.length + 1);
        expect(count(run, "swaps")).toBeLessThanOrEqual(levelsFor(items.length + 1) - 1);
        items = run.after.items;
      }
  });

  it("pop hands back the first and keeps the rule; popping all gives sorted order", () => {
    for (const values of lists)
      for (const kind of KINDS) {
        let items = heapOf(values, kind);
        const out: number[] = [];
        while (items.length) {
          const run = traceExtract(items, kind);
          expect(run.after.answer).toBe(valuesOf(items)[0]);
          out.push(run.after.answer as number);
          items = run.after.items.filter((x) => x.id !== HOLE.id);
          expect(isHeap(valuesOf(items), kind)).toBe(true);
          expect(count(run, "compares")).toBeLessThanOrEqual(2 * levelsFor(items.length + 1));
        }
        expect(out).toEqual([...values].sort((a, b) => (kind === "min" ? a - b : b - a)));
      }
  });

  it("the wrong child breaks the rule when the children differ", () => {
    const run = traceExtract(itemsOf([1, 5, 2, 9, 7, 3, 8]), "min", true);
    expect(run.after.answer).toBe(false);
    expect(run.after.bad).toBeDefined();
    expect(isHeap(valuesOf(run.after.items), "min")).toBe(false);
  });

  it("remove of any value keeps the rule and the other values", () => {
    for (const values of lists)
      for (const kind of KINDS) {
        const items = heapOf(values, kind);
        for (const x of new Set(values)) {
          const run = traceRemove(items, kind, x);
          const after = valuesOf(run.after.items);
          expect(isHeap(after, kind)).toBe(true);
          const want = [...values];
          want.splice(want.indexOf(x), 1);
          expect([...after].sort()).toEqual(want.sort());
        }
        expect(traceRemove(items, kind, 99).after.answer).toBe(false);
      }
  });

  it("search agrees with the array and skips subtrees that start past the value", () => {
    for (const values of lists) {
      const items = heapOf(values, "min");
      for (let x = -4; x <= 8; x++) {
        const run = traceFind(items, "min", x);
        expect(run.after.answer).toBe(values.includes(x));
        for (const i of run.after.skipped) expect(valuesOf(items)[i]).toBeGreaterThan(x);
      }
    }
  });

  it("the rule check finds the first broken edge", () => {
    expect(traceRule(itemsOf([1, 3, 2, 7, 4, 0, 6]), "min").after).toMatchObject({
      answer: false,
      bad: 5,
    });
    expect(traceRule(itemsOf([9, 7, 8, 3, 6, 5, 4]), "max").after.answer).toBe(true);
  });

  it("fresh ids never repeat, and the plain heap agrees with the traces", () => {
    let items = itemsOf([5, 1]);
    for (let k = 0; k < 10; k++) {
      items = traceInsert(items, "min", k).after.items;
      items = traceExtract(items, "min").after.items;
      expect(ids(items).size).toBe(items.length);
    }
    expect(freshId([{ id: "n0", value: 1 }])).toBe("n1");
    const h = plainHeap();
    for (const x of [5, 3, 8, 1, 9, 2]) h.push(x);
    expect([h.pop(), h.pop(), h.pop()]).toEqual([1, 2, 3]);
  });

  it("the costs of the chart", () => {
    expect(COSTS).toHaveLength(30);
    expect(BIG.n).toBe(3000);
    expect(BIG.heap).toBeLessThan(BIG.sorted / 10);
    expect(BIG.unsorted).toBeGreaterThan(BIG.sorted);
  });
});

describe("Binary heaps story", () => {
  it("matches the answers and numbers in the texts", () => {
    expect(RUNS.rule.after.answer).toBe(true);
    expect(count(RUNS.rule, "compares")).toBe(START.length - 1);
    expect(RUNS.loose.after.answer).toBe(true);
    expect(count(RUNS.loose, "compares")).toBe(4);
    expect(RUNS.loose.after.skipped.map((i) => START[i])).toEqual([9]);
    expect(valuesOf(RUNS.insert.after.items)).toEqual([3, 5, ADDED, 9, 7, 12, 8]);
    expect([count(RUNS.insert, "compares"), count(RUNS.insert, "swaps")]).toEqual([2, 1]);
    expect(valuesOf(RUNS.root.after.items)[0]).toBe(CLIMB);
    expect(count(RUNS.root, "swaps")).toBe(3);
    expect(RUNS.extract.after.out).toEqual([3]);
    expect(valuesOf(RUNS.extract.after.items)).toEqual([4, 5, 8, 9, 7, 12]);
    expect(valuesOf(RUNS.wrong.after.items).slice(0, 3)).toEqual([5, 8, 4]);
    expect(RUNS.remove.trace.filter((t) => t.line === "rm-scan")).toHaveLength(4);
    expect(valuesOf(RUNS.remove.after.items)).toEqual([2, 5, 3, 10, 12, 4]);
    expect(RUNS.remove.after.out).toEqual([GONE]);
    expect(valuesOf(RUNS.max.after.items)).toEqual([12, 9, MAX_ADDED, 5, 7, 3, 8]);
    expect(valuesOf(RUNS.order.after.items)).toEqual([1, 4, 2, 7, 5, 6, 3]);
    expect(count(RUNS.order, "swaps")).toBe(10);
    expect(levelsFor(FALLING.length)).toBe(3);
    expect(SOUGHT).toBe(7);
  });

  it("the answers of the practice questions", () => {
    expect(valuesOf(traceInsert(itemsOf([2, 6, 3, 9, 7]), "min", 1).after.items)).toEqual([
      1, 6, 2, 9, 7, 3,
    ]);
    expect(valuesOf(traceExtract(itemsOf([1, 4, 2, 7, 5, 6, 3]), "min").after.items)).toEqual([
      2, 4, 3, 7, 5, 6,
    ]);
    expect([parentOf(10), leftOf(10), rightOf(10)]).toEqual([4, 21, 22]);
    expect(levelsFor(1000) - 1).toBe(9);
    expect(isHeap([1, 2, 3, 4, 5, 6, 7], "min")).toBe(true);
    expect(
      isHeap(START, "min") &&
        !isHeap(
          [...START].sort((a, b) => a - b),
          "max",
        ),
    ).toBe(true);
  });

  it("text is complete for every step", () => {
    HEAP_STEPS.forEach((step, k) => {
      const ctx = heapCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(HEAP_STEPS.map((_, k) => heapCtx(k).line));
    const extra = [
      traceFind(itemsOf(START), "min", 4),
      traceExtract(itemsOf([1, 2]), "min"),
      traceRemove(itemsOf(START), "min", 99),
    ];
    for (const r of [...Object.values(RUNS), ...extra]) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(2 + 4 + 1 + 1 + 3 + 3 + 4 + 3);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(heapCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
