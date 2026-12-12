import { describe, expect, it } from "vitest";
import { MAX_OPS, parseRingOps } from "@/components/viz/circular-buffer/RingLab";
import { ringCode } from "@/content/code/circular-buffer";
import { prefixOf, RB_STEPS, rbCtx, RUNS } from "@/content/visual/circular-buffer";
import {
  liveCells,
  liveValues,
  makeRing,
  modelRing,
  traceRing,
  type RingOp,
} from "@/lib/algorithms/circular-buffer/ring";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
function randomOps(rand: () => number, n: number): RingOp[] {
  return Array.from({ length: n }, (_, i) => {
    const r = rand();
    if (r < 0.45) return { kind: "dequeue" };
    return { kind: r < 0.75 ? "enqueue" : "put", label: String(i) };
  });
}

describe("circular buffer", () => {
  it("matches a reference model on random scripts (queue, order out, errors)", () => {
    const rand = rng(24);
    for (let t = 0; t < 400; t++) {
      const cap = 1 + Math.floor(rand() * 8);
      const ops = randomOps(rand, 1 + Math.floor(rand() * 30));
      const run = traceRing(makeRing(cap), ops);
      const ref = modelRing(cap, ops);
      expect(liveValues(run.after)).toEqual(ref.queue);
      expect(run.after.out).toEqual(ref.out);
      expect(run.trace.filter((s) => s.state.error)).toHaveLength(ref.errors);
    }
  });

  it("invariants after every operation: tail = (head + size) mod cap, indexes in range, hands only turn forward", () => {
    const rand = rng(7);
    for (let t = 0; t < 200; t++) {
      const cap = 1 + Math.floor(rand() * 8);
      const run = traceRing(makeRing(cap), randomOps(rand, 25));
      let prev = run.before;
      for (const { state: s, line } of run.trace) {
        expect(s.size).toBeGreaterThanOrEqual(0);
        expect(s.size).toBeLessThanOrEqual(cap);
        expect(s.headTurns % cap).toBe(s.head);
        expect(s.tailTurns % cap).toBe(s.tail);
        expect(s.headTurns).toBeGreaterThanOrEqual(prev.headTurns);
        expect(s.tailTurns).toBeGreaterThanOrEqual(prev.tailTurns);
        // between pt-tail and pt-head the overwritten cell is still under head
        if (["en-tail", "dq-head", "pt-head"].includes(line!)) {
          expect(s.tail).toBe((s.head + s.size) % cap);
          expect(new Set(liveCells(s)).size).toBe(s.size);
        }
        // at most one cell is written per step: nothing is ever shifted
        const changed = s.data.filter(
          (v, k) => v !== prev.data[k] && s.writes[k] === prev.writes[k],
        );
        expect(changed).toEqual([]);
        const written =
          s.writes.reduce((a, b) => a + b, 0) - prev.writes.reduce((a, b) => a + b, 0);
        expect(written).toBeLessThanOrEqual(1);
        prev = s;
      }
    }
  });

  it("story: wraps at cell 5, reuses cell 0, full and empty share the same pointers, put drops the oldest", () => {
    expect(RUNS.enqueue.after.tail).toBe(4);
    expect(RUNS.dequeue.after.head).toBe(2);
    expect(RUNS.wrap.after.tail).toBe(0);
    expect(RUNS.wrap.trace.at(-1)!.state.wrapped).toBe(true);
    expect(liveValues(RUNS.reuse.after)).toEqual(["33", "44", "55", "66", "77"]);
    expect(RUNS.reuse.after.data[0]).toBe("77");
    const { head, tail, size } = RUNS.full.after;
    expect([head, tail, size]).toEqual([2, 2, 6]);
    expect(RUNS.full.trace.at(-1)!.line).toBe("en-full");
    expect([RUNS.drain.after.head, RUNS.drain.after.tail, RUNS.drain.after.size]).toEqual([
      2, 2, 0,
    ]);
    expect(RUNS.drain.after.out).toEqual(["11", "22", "33", "44", "55", "66", "77", "88"]);
    expect(liveValues(RUNS.put.after)).toEqual(["44", "55", "66", "77", "88", "99"]);
    expect(RUNS.put.after.lost).toBe("33");
  });

  it("lab input", () => {
    expect(parseRingOps("enq 5; put(7); deq()")).toEqual({
      ok: true,
      value: [{ kind: "enqueue", label: "5" }, { kind: "put", label: "7" }, { kind: "dequeue" }],
    });
    for (const bad of ["", "enq", "put", "deq 3", "pop", "enq 123"])
      expect(parseRingOps(bad).ok, bad).toBe(false);
    expect(
      parseRingOps(
        Array(MAX_OPS + 1)
          .fill("deq")
          .join(";"),
      ).ok,
    ).toBe(false);
  });
});

describe("Circular Buffer story", () => {
  it("text is complete for every step", () => {
    RB_STEPS.forEach((step, k) => {
      const ctx = rbCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set<string>(["dq-empty"]);
    RB_STEPS.forEach((_, k) => {
      const ctx = rbCtx(k);
      lines.add(ctx.line);
      for (const m of ctx.micro) lines.add(m.line!);
    });
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(ringCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
