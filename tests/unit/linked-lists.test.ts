import { describe, expect, it } from "vitest";
import { labHeap, parseValues } from "@/components/viz/linked-lists/ListLab";
import { llIdleLine } from "@/components/viz/linked-lists/ListWorkspace";
import { listCode } from "@/content/code/linked-lists";
import { CODE_PREFIX, llCtx, LL_STEPS, RUNS, START } from "@/content/visual/linked-lists";
import {
  arrayModel,
  makeList,
  order,
  traceDeleteAfter,
  traceGet,
  traceInsertAfter,
  tracePushFront,
  valuesOf,
} from "@/lib/algorithms/linked-lists/list";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("singly linked list", () => {
  it("operations match an array model on random lists", () => {
    const rand = rng(3);
    for (let t = 0; t < 300; t++) {
      const n = 1 + Math.floor(rand() * 6);
      const vals = Array.from({ length: n }, (_, i) => i * 10 + Math.floor(rand() * 9));
      const heap = labHeap(n);
      const list = makeList(vals, heap.addrs);
      const i = Math.floor(rand() * n);
      const at = order(list)[i];
      const ref = arrayModel(vals);
      expect(valuesOf(traceInsertAfter(list, at, 99, heap.free).after)).toEqual(
        ref.insertAfter(i, 99),
      );
      expect(valuesOf(traceDeleteAfter(list, at).after)).toEqual(ref.deleteAfter(i));
      expect(valuesOf(tracePushFront(list, 99, heap.free).after)).toEqual(ref.pushFront(99));
      const g = traceGet(list, i);
      expect(g.trace.at(-1)!.counters!.hops).toBe(i);
      expect(g.trace.at(-1)!.state.cur).toBe(at);
    }
  });

  it("insertion writes node.next before prev.next, and the rest of the list is never lost", () => {
    const steps = RUNS.insert.trace;
    expect(steps.map((s) => s.line)).toEqual(["create", "link-next", "link-prev"]);
    expect(steps[1].state.wrote).toEqual({ from: "n31", to: "n23" });
    expect(steps[2].state.wrote).toEqual({ from: "n15", to: "n31" });
    for (const s of steps) expect(valuesOf(s.state).slice(-2)).toEqual([23, 42]);
  });

  it("the bypassed node keeps its pointer but is unreachable; push_front needs 2 writes", () => {
    const del = RUNS.del.trace[0].state;
    expect(order(del)).not.toContain("n15");
    expect(del.nodes.find((n) => n.id === "n15")!.next).toBe("n31");
    expect(RUNS.front.trace.at(-1)!.counters!.writes).toBe(2);
    expect(valuesOf(RUNS.front.after)).toEqual([4, 8, 31, 23, 42]);
  });

  it("nodes never change address", () => {
    const addr = new Map(START.nodes.map((n) => [n.id, n.addr]));
    for (const run of Object.values(RUNS))
      for (const s of run.trace)
        for (const n of s.state.nodes) if (addr.has(n.id)) expect(n.addr).toBe(addr.get(n.id));
  });

  it("lab helpers", () => {
    expect(parseValues("8, 15, 23")).toEqual({ ok: true, value: [8, 15, 23] });
    expect(parseValues("1, 1").ok).toBe(false);
    expect(parseValues("1, 2, 3, 4, 5, 6, 7").ok).toBe(false);
    for (let n = 1; n <= 6; n++) {
      const h = labHeap(n);
      const all = [...h.addrs, h.free, ...h.layout.other];
      expect(new Set(all).size).toBe(all.length);
    }
  });
});

describe("Singly Linked Lists story", () => {
  it("text is complete for every step", () => {
    LL_STEPS.forEach((step, k) => {
      const v = step.view(llCtx(k));
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
    });
  });

  it("every trace line and idle line exists in all four languages", () => {
    const runs: [string, string[]][] = [
      ["gt", RUNS.get.trace.map((s) => s.line!)],
      ["in", RUNS.insert.trace.map((s) => s.line!)],
      ["dl", RUNS.del.trace.map((s) => s.line!)],
      ["pf", RUNS.front.trace.map((s) => s.line!)],
    ];
    LL_STEPS.forEach((s, k) =>
      runs.push([CODE_PREFIX[s.kind], [llIdleLine(s.kind, llCtx(k).idle)]]),
    );
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(listCode[lang]!);
      for (const p of new Set(Object.values(CODE_PREFIX))) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, lines] of runs)
        for (const l of new Set(lines))
          expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });
});
