import { describe, expect, it } from "vitest";
import { labHeap } from "@/components/viz/linked-lists/ListLab";
import { parseRevValues, runRevOp, type RevOp } from "@/components/viz/reversing-a-list/RevLab";
import { reverseCode } from "@/content/code/reversing-a-list";
import { CODE_PREFIX, revCtx, REV_STEPS, RUNS, START } from "@/content/visual/reversing-a-list";
import {
  makeRevList,
  traceReverse,
  traceReverseBetween,
  traceReverseBroken,
  valuesFrom,
  walkFrom,
} from "@/lib/algorithms/reversing-a-list/reverse";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const listOf = (n: number) => {
  const h = labHeap(n);
  return makeRevList(
    Array.from({ length: n }, (_, i) => i * 4 + 1),
    h.addrs,
  );
};

describe("reversing a list", () => {
  it("reverse matches the array reverse, with n + 1 writes, and nodes keep their address", () => {
    for (let n = 1; n <= 6; n++) {
      const list = listOf(n);
      const vals = valuesFrom(list, list.head);
      const run = traceReverse(list);
      expect(valuesFrom(run.after, run.after.head)).toEqual([...vals].reverse());
      expect(run.trace.at(-1)!.counters!.writes).toBe(n + 1);
      expect(run.after.nodes.map((x) => x.addr)).toEqual(list.nodes.map((x) => x.addr));
    }
  });

  it("invariant: at every step, prev's piece reversed + cur's piece untouched cover the list", () => {
    const list = listOf(5);
    const vals = valuesFrom(list, list.head);
    for (const s of traceReverse(list).trace) {
      if (s.line === "head" || s.line === "turn") continue;
      const done = valuesFrom(s.state, s.state.prev);
      const todo = valuesFrom(s.state, s.state.cur);
      expect([...done].reverse().concat(todo)).toEqual(vals);
    }
  });

  it("the bug keeps only the first node and loses the rest", () => {
    for (let n = 2; n <= 6; n++) {
      const run = traceReverseBroken(listOf(n));
      expect(valuesFrom(run.after, run.after.head)).toEqual([1]);
      expect(run.after.lost!.length).toBe(n - 1);
    }
    expect(RUNS.broken.trace.map((s) => s.line)).toEqual(["init", "turn", "advance", "head"]);
  });

  it("reverse between l..r matches the array model for every range", () => {
    for (let n = 1; n <= 6; n++)
      for (let l = 0; l < n; l++)
        for (let r = l; r < n; r++) {
          const list = listOf(n);
          const vals = valuesFrom(list, list.head);
          const want = [
            ...vals.slice(0, l),
            ...vals.slice(l, r + 1).reverse(),
            ...vals.slice(r + 1),
          ];
          const run = traceReverseBetween(list, l, r);
          expect(valuesFrom(run.after, run.after.head), `${n} ${l}..${r}`).toEqual(want);
          expect(walkFrom(run.after, run.after.head).length).toBe(n);
          expect(run.trace.at(-1)!.counters!.writes).toBe(r - l + 2);
        }
  });

  it("story: 6 → 14 → 23 → 31 becomes 31 → 23 → 14 → 6 in 5 writes; slices join up", () => {
    expect(valuesFrom(RUNS.reverse.after, RUNS.reverse.after.head)).toEqual([31, 23, 14, 6]);
    expect(RUNS.reverse.trace.at(-1)!.counters!.writes).toBe(5);
    expect(RUNS.reverse.trace.length).toBe(14);
    REV_STEPS.forEach((step, k) => {
      const next = REV_STEPS[k + 1];
      if (next?.from !== undefined && step.to !== undefined) expect(next.from).toBe(step.to);
    });
    const last = REV_STEPS.filter((s) => s.kind === "reverse").at(-1)!;
    expect(last.to).toBe(RUNS.reverse.trace.length - 1);
    expect(START.nodes.map((x) => x.v)).toEqual([6, 14, 23, 31]);
  });

  it("lab helpers", () => {
    expect(parseRevValues("6, 14, 23")).toEqual({ ok: true, value: [6, 14, 23] });
    expect(parseRevValues("1, 1").ok).toBe(false);
    expect(parseRevValues("1,2,3,4,5,6,7").ok).toBe(false);
    expect(parseRevValues("").ok).toBe(false);
  });
});

describe("Reversing a List story", () => {
  it("text is complete for every step", () => {
    REV_STEPS.forEach((step, k) => {
      const ctx = revCtx(k);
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
      ["rv", RUNS.reverse.trace.map((s) => s.line!)],
      ["rb", RUNS.broken.trace.map((s) => s.line!)],
      ["rr", traceReverseBetween(listOf(4), 1, 2).trace.map((s) => s.line!)],
    ];
    REV_STEPS.forEach((s, k) => runs.push([CODE_PREFIX[s.kind], [revCtx(k).line]]));
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(reverseCode[lang]!);
      for (const p of ["rv", "rb", "rr"]) {
        expect(labels[`${p}-begin`], `${lang} ${p}-begin`).toBeDefined();
        expect(labels[`${p}-end`], `${lang} ${p}-end`).toBeDefined();
      }
      for (const [p, lines] of runs)
        for (const l of new Set(lines))
          expect(labels[`${p}-${l}`], `${lang} ${p}-${l}`).toBeDefined();
    }
  });

  it("lab runs use only lines that exist in the code", () => {
    const { labels } = parseMarkers(reverseCode.java!);
    const prefix: Record<RevOp, string> = { reverse: "rv", broken: "rb", between: "rr" };
    for (let n = 1; n <= 4; n++)
      for (const op of Object.keys(prefix) as RevOp[])
        for (const s of runRevOp(listOf(n), op, 0, n - 1).trace)
          expect(labels[`${prefix[op]}-${s.line}`], `${op} n=${n} ${s.line}`).toBeDefined();
  });
});
