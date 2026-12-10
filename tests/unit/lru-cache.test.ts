import { describe, expect, it } from "vitest";
import { parseOps, runLab } from "@/components/viz/lru-cache/LRULab";
import { lruCode } from "@/content/code/lru-cache";
import { CODE_PREFIX, lruCtx, LRU_STEPS, RUNS, START } from "@/content/visual/lru-cache";
import { bucketOf, modelLRU, type Op } from "@/lib/algorithms/lru-cache/lru";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("LRU cache", () => {
  it("matches a reference model on random scripts (results, order, map, size)", () => {
    const rand = rng(3);
    for (let t = 0; t < 300; t++) {
      const cap = 1 + Math.floor(rand() * 4);
      const ops: Op[] = Array.from({ length: 1 + Math.floor(rand() * 10) }, () => {
        const key = "ABCDE"[Math.floor(rand() * 5)];
        return rand() < 0.5
          ? { kind: "get", key }
          : { kind: "put", key, val: Math.floor(rand() * 100) };
      });
      const lab = runLab(cap, ops);
      const ref = modelLRU(cap, [], ops);
      const results = ops.flatMap((op, i) => (op.kind === "get" ? [lab.runs[i].after.result] : []));
      expect(results).toEqual(ref.results);
      const s = lab.after;
      const keys = s.order.map((id) => s.nodes.find((n) => n.id === id)!.key);
      expect(keys).toEqual(ref.recentFirst);
      expect(Object.keys(s.map).sort()).toEqual([...keys].sort());
      expect(s.order.length).toBeLessThanOrEqual(cap);
      for (const id of s.order) expect(s.map[s.nodes.find((n) => n.id === id)!.key]).toBe(id);
    }
  });

  it("pointer writes: hit get 6, miss 0, put into a full cache 6, update 6", () => {
    expect(RUNS.get.trace.at(-1)!.counters!.writes).toBe(6);
    expect(RUNS.miss.trace.at(-1)!.counters!.writes).toBe(0);
    expect(RUNS.put.trace.at(-1)!.counters!.writes).toBe(6);
    expect(RUNS.update.trace.at(-1)!.counters!.writes).toBe(6);
    for (const r of Object.values(RUNS)) expect(r.trace.at(-1)!.counters!.lookups).toBe(1);
  });

  it("story: R M K → K R M → evict M → X K R → miss M → R X K with R = 9", () => {
    const keys = (s: typeof START) => s.order.map((id) => s.nodes.find((n) => n.id === id)!.key);
    expect(keys(START)).toEqual(["R", "M", "K"]);
    expect(keys(RUNS.get.after)).toEqual(["K", "R", "M"]);
    expect(RUNS.get.after.result).toBe(1);
    expect(keys(RUNS.put.after)).toEqual(["X", "K", "R"]);
    expect(RUNS.put.trace.find((t) => t.line === "evict")!.state.gone).toBe("nM");
    expect(RUNS.miss.after.result).toBe(-1);
    expect(keys(RUNS.update.after)).toEqual(["R", "X", "K"]);
    expect(RUNS.update.after.nodes.find((n) => n.key === "R")!.val).toBe(9);
    // the story keys land in different buckets
    expect(new Set(["K", "M", "R", "X"].map(bucketOf)).size).toBe(4);
  });

  it("lab helpers", () => {
    expect(parseOps("put A 1; get A")).toEqual({
      ok: true,
      value: [
        { kind: "put", key: "A", val: 1 },
        { kind: "get", key: "A" },
      ],
    });
    expect(parseOps("put(b, 7)")).toEqual({ ok: true, value: [{ kind: "put", key: "B", val: 7 }] });
    expect(parseOps("get A 3").ok).toBe(false);
    expect(parseOps("put A").ok).toBe(false);
    expect(parseOps("del A").ok).toBe(false);
    expect(parseOps("").ok).toBe(false);
  });
});

describe("LRU Cache story", () => {
  it("text is complete for every step", () => {
    LRU_STEPS.forEach((step, k) => {
      const ctx = lruCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line (story and lab) exists in all four languages", () => {
    const lines: [string, string][] = [];
    for (const [name, r] of Object.entries(RUNS))
      for (const t of r.trace)
        lines.push([name === "get" || name === "miss" ? "lg" : "lp", t.line!]);
    LRU_STEPS.forEach((s, k) => lines.push([CODE_PREFIX[s.kind], lruCtx(k).line]));
    const lab = runLab(
      2,
      (parseOps("put A 1; put B 2; get A; put C 3; get B; put A 5") as { ok: true; value: Op[] })
        .value,
    );
    lab.runs.forEach((r, i) => {
      const p = i === 2 || i === 4 ? "lg" : "lp";
      for (const t of r.trace) lines.push([p, t.line!]);
    });
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(lruCode[lang]!);
      for (const p of ["lc", "lg", "lp"]) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, l] of lines) expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });
});
