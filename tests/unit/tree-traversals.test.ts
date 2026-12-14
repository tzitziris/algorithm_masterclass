import { describe, expect, it } from "vitest";
import { traversalsCode } from "@/content/code/tree-traversals";
import {
  BIG,
  CELLS,
  EXPRESSION,
  layoutOf,
  ORDERS,
  PEAKS,
  prefixOf,
  RUNS,
  TREE,
  TT_STEPS,
  ttCtx,
} from "@/content/visual/tree-traversals";
import {
  infix,
  orderOf,
  peaks,
  traceAround,
  traceDepth,
  traceLoop,
  traceRebuild,
} from "@/lib/algorithms/tree-traversals/walks";
import { chain, fromSlots, heightOf, levels, type Tree } from "@/lib/algorithms/trees/tree";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const LETTERS = "ABCDEFGHIJKLMNO".split("");
const trees: Tree[] = Array.from({ length: 250 }, (_, i) => {
  const bits = ((i * 7919 + 5) % 32768) | 1;
  return fromSlots(LETTERS.map((x, k) => ((bits >> k) & 1 ? x : null)));
});
const row = (run: { after: { rows: { id: string; items: string[] }[] } }, id: string) =>
  run.after.rows.find((r) => r.id === id)!.items;

describe("traversals", () => {
  it("every trace gives the order its definition gives", () => {
    for (const t of trees) {
      for (const o of ["pre", "in", "post"] as const) {
        const run = traceDepth(t, o);
        expect(row(run, "out")).toEqual(orderOf(t, o));
        expect(run.trace.at(-1)!.counters!.peak).toBe(heightOf(t) + 1);
      }
      expect(row(traceLoop(t, "queue"), "out")).toEqual(levels(t).flat());
      // the same loop with a stack is pre-order
      expect(row(traceLoop(t, "stack"), "out")).toEqual(orderOf(t, "pre"));
      const all = traceAround(t, true);
      for (const o of ["pre", "in", "post"] as const) expect(row(all, o)).toEqual(orderOf(t, o));
      expect(all.trace).toHaveLength(3 * Object.keys(t.nodes).length);
    }
  });

  it("the queue never holds more than two neighbouring levels", () => {
    for (const t of trees) {
      const depth = new Map(levels(t).flatMap((l, d) => l.map((id) => [id, d] as const)));
      for (const { state } of traceLoop(t, "queue").trace) {
        const ds = state.rows[0].items.map((id) => depth.get(id)!);
        if (ds.length) expect(Math.max(...ds) - Math.min(...ds)).toBeLessThanOrEqual(1);
        expect(ds).toEqual([...ds].sort((a, b) => a - b));
      }
    }
  });

  it("pre-order and in-order give back the same tree, and impossible pairs are refused", () => {
    for (const t of trees) {
      const run = traceRebuild(orderOf(t, "pre"), orderOf(t, "in"))!;
      expect(run.after.tree).toEqual(t);
    }
    expect(traceRebuild([..."ABC"], [..."CAB"])).toBeUndefined();
    expect(traceRebuild([..."AB"], [..."AC"])).toBeUndefined();
    expect(traceRebuild([..."AA"], [..."AA"])).toBeUndefined();
    // of the six in-orders of three letters, five are possible for a fixed pre-order
    const perms = ["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"];
    const ok = perms.filter((p) => traceRebuild([..."ABC"], [...p]));
    expect(ok).toHaveLength(5);
  });

  it("peaks match the traces on perfect trees, and a chain keeps one node in the queue", () => {
    for (let h = 0; h <= 3; h++) {
      const t = fromSlots(LETTERS.slice(0, 2 ** (h + 1) - 1));
      const p = peaks(h);
      expect(traceLoop(t, "queue").trace.at(-1)!.counters!.peak).toBe(p.queue);
      const st = traceLoop(t, "stack");
      expect(st.trace.at(-1)!.counters!.peak).toBe(p.stack);
    }
    expect(BIG).toEqual({ nodes: 1023, queue: 512, stack: 10 });
    const line = chain(LETTERS);
    expect(traceLoop(line, "queue").trace.at(-1)!.counters!.peak).toBe(1);
    expect(traceDepth(line, "pre").trace.at(-1)!.counters!.peak).toBe(15);
  });
});

describe("Tree Traversals story", () => {
  it("matches the orders and numbers in the texts", () => {
    expect(ORDERS.pre.join("")).toBe("ΑΒΔΕΓΖΗ");
    expect(ORDERS.in.join("")).toBe("ΔΒΕΑΖΓΗ");
    expect(ORDERS.post.join("")).toBe("ΔΕΒΖΗΓΑ");
    expect(ORDERS.level.join("")).toBe("ΑΒΓΔΕΖΗ");
    expect(RUNS.around.trace.at(-1)!.counters!.passes).toBe(21);
    expect(CELLS).toBe(7);
    expect(infix(EXPRESSION)).toBe("(3 + 4) · (7 − 2)");
    expect(RUNS.eval.after.values["·"]).toBe(35);
    expect(RUNS.eval.after.visited.join(" ")).toBe("3 4 + 7 2 − ·");
    expect(RUNS.rebuild.after.tree).toEqual(TREE);
    expect(PEAKS[7]).toEqual({ nodes: 255, queue: 128, stack: 8 });
  });

  it("the in-order output stands under its nodes", () => {
    const { at } = layoutOf(RUNS.in.after);
    const cols = ORDERS.in.map((id) => at[id].col);
    expect(cols).toEqual([...cols].sort((a, b) => a - b));
  });

  it("text is complete for every step", () => {
    TT_STEPS.forEach((step, k) => {
      const ctx = ttCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(TT_STEPS.map((_, k) => ttCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(3 + 1 + 2 + 2 + 3 + 3 + 2 + 2);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(traversalsCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
