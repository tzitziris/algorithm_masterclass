import { describe, expect, it } from "vitest";
import { parseDValues, runDOp } from "@/components/viz/doubly-linked-lists/DListLab";
import { labHeap } from "@/components/viz/linked-lists/ListLab";
import { dlistCode } from "@/content/code/doubly-linked-lists";
import { CODE_PREFIX, dlCtx, DL_STEPS, RUNS, START } from "@/content/visual/doubly-linked-lists";
import {
  arrayModel,
  backward,
  consistent,
  forward,
  makeDList,
  valuesBack,
  valuesFwd,
} from "@/lib/algorithms/doubly-linked-lists/dlist";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("doubly linked list", () => {
  it("operations match an array model and leave the list consistent", () => {
    const rand = rng(7);
    for (let t = 0; t < 300; t++) {
      const n = 1 + Math.floor(rand() * 5);
      const vals = Array.from({ length: n }, (_, i) => i * 10 + Math.floor(rand() * 9));
      const heap = labHeap(n);
      const list = makeDList(vals, heap.addrs);
      const k = Math.floor(rand() * n);
      const ref = arrayModel(vals);
      const run = (op: Parameters<typeof runDOp>[1]) => runDOp(list, op, k, 99, heap.free);
      const cases: [Parameters<typeof runDOp>[1], number[]][] = [
        ["remove", ref.remove(k)],
        ["insert", ref.insertAfter(k, 99)],
        ["push", ref.pushBack(99)],
        ["pop", ref.popBack()],
        ["back", vals],
      ];
      for (const [op, want] of cases) {
        const r = run(op);
        expect(valuesFwd(r.after), `${op} ${vals} k=${k}`).toEqual(want);
        expect(consistent(r.after), `${op} consistent`).toBe(true);
        expect(r.after.head === null).toBe(r.after.tail === null);
      }
      const back = run("back");
      expect(back.trace.at(-1)!.state.visited!.map((id) => list.nodes.find((x) => x.id === id)!.v)).toEqual(
        ref.back(),
      );
      expect(back.trace.at(-1)!.counters!.hops).toBe(n);
    }
  });

  it("write counts: remove 2, push_back 3, pop_back 2, insert in the middle 4", () => {
    expect(RUNS.remove.trace.at(-1)!.counters!.writes).toBe(2);
    expect(RUNS.push.trace.at(-1)!.counters!.writes).toBe(3);
    expect(RUNS.pop.trace.at(-1)!.counters!.writes).toBe(2);
    expect(RUNS.insert.trace.at(-1)!.counters!.writes).toBe(4);
    expect(RUNS.insert.trace.map((s) => s.line)).toEqual([
      "create",
      "set-prev",
      "set-next",
      "fix-back",
      "fix-fwd",
    ]);
  });

  it("between the two writes of remove, the readings disagree; after, they agree", () => {
    const [mid, end] = RUNS.remove.trace.map((s) => s.state);
    expect(valuesFwd(mid)).toEqual([5, 26, 40]);
    expect(valuesBack(mid)).toEqual([40, 26, 18, 5]);
    expect(consistent(mid)).toBe(false);
    expect(consistent(end)).toBe(true);
    expect(backward(end)).not.toContain("n18");
    // inserting: after fix-back the new node is visible only backwards
    const fixBack = RUNS.insert.trace[3].state;
    expect(forward(fixBack)).not.toContain("n31");
    expect(backward(fixBack)).toContain("n31");
  });

  it("nodes never change address", () => {
    const addr = new Map(START.nodes.map((n) => [n.id, n.addr]));
    for (const run of Object.values(RUNS))
      for (const s of run.trace)
        for (const n of s.state.nodes) if (addr.has(n.id)) expect(n.addr).toBe(addr.get(n.id));
  });

  it("story chain stays within four nodes (so the scene stays readable)", () => {
    for (const run of Object.values(RUNS))
      for (const s of run.trace) expect(forward(s.state).length).toBeLessThanOrEqual(4);
  });

  it("lab helpers", () => {
    expect(parseDValues("5, 18, 26")).toEqual({ ok: true, value: [5, 18, 26] });
    expect(parseDValues("1, 1").ok).toBe(false);
    expect(parseDValues("1, 2, 3, 4, 5, 6").ok).toBe(false);
    expect(parseDValues("").ok).toBe(false);
  });
});

describe("Doubly Linked Lists story", () => {
  it("text is complete for every step", () => {
    DL_STEPS.forEach((step, k) => {
      const ctx = dlCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and idle line exists in all four languages", () => {
    const runs: [string, string[]][] = [
      ["wb", RUNS.back.trace.map((s) => s.line!)],
      ["rm", RUNS.remove.trace.map((s) => s.line!)],
      ["pb", RUNS.push.trace.map((s) => s.line!)],
      ["po", RUNS.pop.trace.map((s) => s.line!)],
      ["ia", RUNS.insert.trace.map((s) => s.line!)],
      // edge-case lines used by the lab
      ["rm", ["head", "tail"]],
      ["pb", ["head"]],
      ["po", ["head"]],
      ["ia", ["tail"]],
    ];
    DL_STEPS.forEach((s, k) => runs.push([CODE_PREFIX[s.kind], [dlCtx(k).line]]));
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(dlistCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, lines] of runs)
        for (const l of new Set(lines))
          expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });

  it("lab edge cases use only lines that exist in the code", () => {
    const { labels } = parseMarkers(dlistCode.java!);
    const prefix = { back: "wb", remove: "rm", insert: "ia", push: "pb", pop: "po" } as const;
    for (const n of [1, 2, 3])
      for (const op of Object.keys(prefix) as (keyof typeof prefix)[])
        for (let k = 0; k < n; k++) {
          const h = labHeap(n);
          const list = makeDList(
            Array.from({ length: n }, (_, i) => i + 1),
            h.addrs,
          );
          for (const s of runDOp(list, op, k, 50, h.free).trace)
            expect(labels[`${prefix[op]}-${s.line}`], `${op} n=${n} k=${k} ${s.line}`).toBeDefined();
        }
  });
});
