import { describe, expect, it } from "vitest";
import { recursionCode } from "@/content/code/recursion";
import { CODE_PREFIX, N_RANGE, RECURSION_STEPS, recursionCtx } from "@/content/visual/recursion";
import {
  CAPACITY,
  factorial,
  fibCalls,
  fibonacci,
  layoutTree,
  traceBroken,
  traceFactorial,
  traceFib,
  traceLoop,
} from "@/lib/algorithms/recursion/calls";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];

describe("recursion traces", () => {
  it("factorial: result, n calls, depth n, LIFO returns", () => {
    for (let n = 1; n <= 9; n++) {
      const { trace } = traceFactorial(n);
      const end = last(trace);
      expect(end.state.result ?? (n === 1 ? 1 : undefined)).toBe(factorial(n));
      expect(end.counters).toMatchObject({ calls: n, maxDepth: n });
      // frames are only ever pushed/popped at the top: each snapshot is a prefix chain fact(n), fact(n-1), …
      for (const s of trace) s.state.frames.forEach((f, i) => expect(f.arg).toBe(n - i));
    }
  });

  it("factorial milestones are ordered and land on the documented moments", () => {
    const { trace, at } = traceFactorial(4);
    const order = [at.first, at.piled, at.base, at.firstReturn, at.unwound, at.result];
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThanOrEqual(order[i - 1]);
    expect(trace[at.first].state.frames).toHaveLength(1);
    expect(trace[at.piled].state.frames.map((f) => f.arg)).toEqual([4, 3, 2]);
    expect(trace[at.base].line).toBe("base");
    expect(trace[at.base].state.frames).toHaveLength(4);
    expect(trace[at.firstReturn].state.frames.at(-1)).toMatchObject({ arg: 2, ret: 2 });
    expect(trace[at.unwound].state.frames.at(-1)).toMatchObject({ arg: 3, ret: 6 });
    expect(trace[at.result].state.result).toBe(24);
    for (let n = 2; n <= 7; n++) {
      const t = traceFactorial(n);
      expect(Object.values(t.at).every((i) => i >= 0 && i < t.trace.length)).toBe(true);
    }
  });

  it("without a base case the stack overflows just past its capacity", () => {
    const t = traceBroken(4);
    const end = last(t);
    expect(end.state.overflow).toBe(true);
    expect(end.state.frames).toHaveLength(CAPACITY + 1);
    expect(end.state.frames.map((f) => f.arg)).toEqual([4, 3, 2, 1, 0, -1, -2]);
    expect(end.counters?.returns).toBe(0);
  });

  it("the loop uses one frame and the same result", () => {
    for (let n = 2; n <= 7; n++) {
      const t = traceLoop(n);
      expect(last(t).state.result).toBe(factorial(n));
      expect(t.every((s) => s.state.frames.length === 1)).toBe(true);
      expect(last(t).counters).toMatchObject({ maxDepth: 1, iterations: n - 1 });
    }
  });

  it("fibonacci: value, 2·fib(n+1) − 1 calls, depth n, repeats = calls − distinct", () => {
    for (let n = 2; n <= 7; n++) {
      const t = traceFib(n);
      const end = last(t);
      expect(end.state.result).toBe(fibonacci(n));
      expect(end.counters?.calls).toBe(fibCalls(n));
      expect(end.counters?.maxDepth).toBe(n);
      expect(end.counters?.repeats).toBe(fibCalls(n) - (n + 1));
      expect(end.state.tree!.nodes).toHaveLength(fibCalls(n));
    }
  });

  it("memoization collapses the tree to at most 2n − 1 calls", () => {
    for (let n = 2; n <= 7; n++) {
      const end = last(traceFib(n, true));
      expect(end.state.result).toBe(fibonacci(n));
      expect(end.counters!.calls).toBeLessThanOrEqual(2 * n - 1);
      // fib(k) for k = n−2 … 2 is answered from the memo on its second call (k < 2 are base cases)
      expect(end.state.tree!.memoHits!.length).toBe(Math.max(0, n - 3));
    }
  });

  it("the tree path is always the call stack", () => {
    for (const s of traceFib(5)) {
      const tree = s.state.tree!;
      expect(tree.path.map((id) => tree.nodes[id].k)).toEqual(s.state.frames.map((f) => f.arg));
    }
  });

  it("tree layout: leaves are spaced 1 apart, parents centred over children", () => {
    const nodes = last(traceFib(4)).state.tree!.nodes;
    const x = layoutTree(nodes);
    const leaves = nodes.filter((n) => !nodes.some((m) => m.parent === n.id));
    expect(leaves.map((l) => x[l.id]).sort((a, b) => a - b)).toEqual(leaves.map((_, i) => i));
    for (const n of nodes) {
      const ch = nodes.filter((m) => m.parent === n.id);
      if (ch.length === 2) expect(x[n.id]).toBeCloseTo((x[ch[0].id] + x[ch[1].id]) / 2);
    }
  });
});

describe("Recursion visual story", () => {
  it("text is complete for every step and every n the learner can pick", () => {
    RECURSION_STEPS.forEach((step, k) => {
      const { min, max } = N_RANGE[step.kind];
      for (let n = min; n <= max; n++) {
        const v = step.view(recursionCtx(k, n));
        const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
          .filter(Boolean)
          .join(" ");
        expect(all, `${step.id} n=${n}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
      }
    });
  });

  it("fact steps replay consecutive slices of one execution", () => {
    const steps = RECURSION_STEPS.map((s, k) => ({ s, ctx: recursionCtx(k, 5) })).filter(
      (x) => x.s.kind === "fact",
    );
    const joined = steps.flatMap((x) => x.ctx.micro);
    expect(joined).toEqual(traceFactorial(5).trace.slice(0, joined.length));
    for (const { ctx } of steps) expect(last(ctx.micro).state).toEqual(ctx.idle);
  });

  it("quotes the trace's numbers", () => {
    const result = RECURSION_STEPS.findIndex((s) => s.id === "result");
    expect(RECURSION_STEPS[result].view(recursionCtx(result, 6)).body[0]).toContain("**720**");
    const tree = RECURSION_STEPS.findIndex((s) => s.id === "tree");
    expect(RECURSION_STEPS[tree].view(recursionCtx(tree, 6)).body[0]).toContain(
      `**${fibCalls(6)}**`,
    );
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const traces = {
      fact: traceFactorial(4).trace,
      broken: traceBroken(3),
      loop: traceLoop(4),
      fib: traceFib(4),
    };
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(recursionCode[lang]!);
      for (const [kind, trace] of Object.entries(traces)) {
        const p = CODE_PREFIX[kind as keyof typeof CODE_PREFIX];
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
        for (const s of trace)
          expect(labels[`${p}-${s.line}`], `${lang} ${p}-${s.line}`).toBeDefined();
      }
    }
  });
});
