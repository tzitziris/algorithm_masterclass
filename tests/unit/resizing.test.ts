import { describe, expect, it } from "vitest";
import { resizingCode } from "@/content/code/resizing";
import { LIMITS, MOVES, prefixOf, RS_STEPS, rsCtx, RUNS, TOTALS } from "@/content/visual/resizing";
import { randomKeys } from "@/lib/algorithms/collision-handling/collisions";
import { bucketOf } from "@/lib/algorithms/hash-tables/table";
import {
  LIMIT,
  lowBits,
  movesPerPut,
  sizeOf,
  total,
  traceSlowGrowth,
  traceTable,
  type RSOp,
} from "@/lib/algorithms/resizing/resize";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const puts = (keys: string[]): RSOp[] => keys.map((key) => ({ kind: "put", key }));
const gets = (keys: string[]): RSOp[] => keys.map((key) => ({ kind: "get", key }));

describe("growing with rehash", () => {
  it("keeps every key in its bucket and the load factor within the limit", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const keys = randomKeys(40, seed);
      const run = traceTable(puts([...keys, ...keys.slice(0, 5)]));
      const t = run.after.table;
      expect(t.flat().sort()).toEqual([...keys].sort());
      t.forEach((c, b) => c.forEach((k) => expect(bucketOf(k, t.length)).toBe(b)));
      for (const { state: s, line } of run.trace)
        if (line === "pt-store")
          expect(sizeOf(s.table)).toBeLessThanOrEqual(LIMIT * s.table.length);
      const found = traceTable(gets([...keys, "absent"]), { table: t });
      expect(found.trace.filter((f) => f.state.hit)).toHaveLength(40);
      expect(found.after).toMatchObject({ miss: true, lost: undefined });
    }
  });

  it("every key stays or moves by the old size, no key is lost on the way, and order is kept", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const run = traceTable(puts(randomKeys(30, seed)));
      let last = -1;
      for (const { state: s } of run.trace) {
        if (!s.move) {
          last = -1;
          continue;
        }
        const m = s.table.length;
        expect([s.move.from, s.move.from + m]).toContain(s.move.to);
        expect(s.move.from).toBeGreaterThanOrEqual(last);
        last = s.move.from;
        const held = [...s.table.flat(), ...s.fresh!.flat()];
        expect(new Set(held).size).toBe(held.length);
        expect(held.length).toBe(s.order.length - 1);
      }
      // a stack is drawn in arrival order, so chains must keep that order
      const { table, order } = run.after;
      for (const c of table) expect(c).toEqual(order.filter((k) => c.includes(k)));
    }
  });

  it("the counted moves match the trace for both the story and long runs", () => {
    for (const n of [3, 4, 7, 13, 25, 40]) {
      const run = traceTable(puts(randomKeys(n, 7)));
      expect(run.trace.at(-1)!.counters!.moves).toBe(total(movesPerPut(n, "double")));
    }
    for (const n of [10, 100, 1000, 5000]) {
      expect(total(movesPerPut(n, "double"))).toBeLessThan(2 * n);
      expect(total(movesPerPut(n, "plus4"))).toBeGreaterThan((n * n) / 8);
    }
  });
});

describe("the wrong copy and the fixed table", () => {
  it("loses exactly the keys whose bucket changed", () => {
    for (let seed = 1; seed <= 15; seed++) {
      const keys = randomKeys(4, seed);
      const old = traceTable(puts(keys.slice(0, 3))).after;
      const grown = traceTable(puts([keys[3]]), { ...old, grow: "copy" }).after;
      for (const k of keys.slice(0, 3)) {
        const s = traceTable(gets([k]), { table: grown.table }).after;
        expect(!!s.hit).toBe(bucketOf(k, 4) === bucketOf(k, 8));
        expect(s.lost).toBe(s.hit ? undefined : bucketOf(k, 4));
      }
    }
    // storing a lost key again leaves two copies of it
    const twice = traceTable(puts(["fig"]), { ...RUNS.copy.after, grow: "copy" }).after;
    expect(twice.table.flat().filter((k) => k === "fig")).toHaveLength(2);
    expect(twice.order.filter((k) => k === "fig")).toHaveLength(1);
    expect(RUNS.copy.after).toMatchObject({ miss: true, lost: 0 });
  });

  it("a table that never grows keeps its four buckets", () => {
    expect(RUNS.fixed.after.table.map((c) => c.length)).toEqual([3, 4, 3, 2]);
  });
});

describe("growth spread over requests", () => {
  it("moves at most one old bucket per request, answers correctly meanwhile, and ends", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const keys = randomKeys(7, seed);
      const { table } = traceTable(puts(keys.slice(0, 6))).after;
      const asked = [...keys, "absent", ...keys];
      const run = traceSlowGrowth(table, keys[6], asked);
      asked.forEach((k, i) => {
        const frames = run.trace.filter((f) => f.state.n === i + 1);
        expect(frames.at(-1)!.state.hit, k).toBe(k !== "absent");
        const from = new Set(frames.flatMap((f) => (f.state.move ? [f.state.move.from] : [])));
        expect(from.size).toBeLessThanOrEqual(1);
      });
      expect(run.after.fresh).toBeUndefined();
      expect(run.after.table.flat().sort()).toEqual([...keys].sort());
      run.after.table.forEach((c, b) => c.forEach((k) => expect(bucketOf(k, 16)).toBe(b)));
    }
  });
});

describe("Resizing story", () => {
  it("matches the numbers in the texts", () => {
    expect(RUNS.fill.after.table).toEqual([["fig", "tea"], ["egg"], [], []]);
    const done = RUNS.main.trace.filter((t) => t.line === "gr-done").map((t) => t.state.table);
    expect(done[0].map((c) => c.join(">"))).toEqual(["tea", "", "", "", "fig", "egg", "", ""]);
    const moves = RUNS.main.trace.flatMap((t) =>
      t.state.move && t.state.table.length === 8
        ? [`${t.state.move.key}:${t.state.move.from}-${t.state.move.to}`]
        : [],
    );
    expect(moves).toEqual(["tea:0-0", "fig:4-4", "ham:4-4", "egg:5-5", "nut:5-13", "rye:6-14"]);
    for (const k of ["tea", "fig", "ham", "egg", "nut", "rye"])
      expect(parseInt(lowBits(k, 4), 2)).toBe(bucketOf(k, 16));
    expect(total(MOVES.double)).toBe(45);
    expect(total(MOVES.plus4)).toBe(165);
    const last = TOTALS.at(-1)!;
    expect(last.double).toBeLessThan(13000);
    expect(last.plus4).toBeGreaterThan(16e6);
    for (const l of LIMITS) {
      expect(l.hit).toBeGreaterThan(1 + l.limit / 2 - 0.1);
      expect(l.hit).toBeLessThan(1 + l.limit / 2 + 0.1);
    }
  });

  it("slices of the main run follow each other and cover it", () => {
    const slices = RS_STEPS.filter((s) => s.from !== undefined);
    expect(slices.map((s) => s.id)).toEqual(["limit", "rehash", "room", "split"]);
    expect(slices[0].from).toBe(0);
    slices.slice(1).forEach((s, k) => expect(s.from! - slices[k].to!).toBeLessThanOrEqual(1));
    expect(slices.at(-1)!.to).toBe(RUNS.main.trace.length - 1);
  });

  it("text is complete for every step", () => {
    RS_STEPS.forEach((step, k) => {
      const ctx = rsCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(["pt-same", "pt-grow", "gt-hit"]);
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(4 + 3 + 1 + 3 + 2 + 2 + 4);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(resizingCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
