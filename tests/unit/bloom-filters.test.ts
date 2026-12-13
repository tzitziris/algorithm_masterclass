import { describe, expect, it } from "vitest";
import { bloomCode } from "@/content/code/bloom-filters";
import {
  BF_STEPS,
  bfCtx,
  BUDGETS,
  FILL,
  lowest,
  NAMES,
  prefixOf,
  RATES,
  RUNS,
  SIZE,
} from "@/content/visual/bloom-filters";
import {
  bestK,
  bitsFor,
  bitsOf,
  emptyFilter,
  filterWith,
  measuredRate,
  settersOf,
  theoryRate,
  traceFilter,
  type BFOp,
} from "@/lib/algorithms/bloom-filters/bloom";
import { randomKeys } from "@/lib/algorithms/collision-handling/collisions";
import { hash } from "@/lib/algorithms/hash-tables/table";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const ops = (kind: BFOp["kind"], keys: string[]): BFOp[] => keys.map((key) => ({ kind, key }));
const bitText = (bits: boolean[]) => bits.map((x) => (x ? 1 : 0)).join("");

describe("bloom filter", () => {
  it("bits stay inside the filter and the first one is hashCode mod m", () => {
    for (const key of [...randomKeys(200, 3), "", "Ελένη"])
      for (const size of [
        { m: 12, k: 4 },
        { m: 1000, k: 16 },
      ]) {
        const at = bitsOf(key, size);
        expect(at).toHaveLength(size.k);
        for (const b of at) expect(b >= 0 && b < size.m && Number.isInteger(b)).toBe(true);
        expect(at[0]).toBe(((hash(key) % size.m) + size.m) % size.m);
      }
  });

  it("never says no to a stored key, and the store corrects every wrong maybe", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const size = { m: 8 + seed * 3, k: 1 + (seed % 4) };
      const keys = randomKeys(24, seed);
      const stored = keys.slice(0, 8);
      const filled = traceFilter(ops("add", stored), emptyFilter(size)).after;
      expect(bitText(filled.bits)).toBe(bitText(filterWith(stored, size).bits));
      const run = traceFilter(ops("ask", keys), filled);
      run.after.requests.forEach((r, i) => {
        if (i < 8) expect(r.status).toBe("hit");
        else {
          const all = bitsOf(r.key, size).every((b) => filled.bits[b]);
          expect(r.status).toBe(all ? "wasted" : "stopped");
        }
      });
      const trips = run.after.requests.filter((r) => r.status !== "stopped").length;
      expect(run.trace.at(-1)!.counters!.trips).toBe(trips);
      expect(run.trace.some((t) => t.state.wrong === "negative")).toBe(false);
    }
  });

  it("the wrong removal can lose a stored key", () => {
    expect(RUNS.remove.after.wrong).toBe("negative");
    expect(RUNS.remove.after.db).toEqual(["maria", "eleni"]);
    // every key that lost a bit is now denied
    const cleared = traceFilter(ops("remove", ["nikos"]), filterWith(NAMES, SIZE)).after;
    for (const key of cleared.db) {
      const { verdict } = traceFilter(ops("check", [key]), cleared).after;
      const hurt = bitsOf(key, SIZE).some((b) => bitsOf("nikos", SIZE).includes(b));
      expect(verdict).toBe(hurt ? "no" : "maybe");
    }
  });

  it("counted rates follow the estimate", () => {
    for (const [n, m, k] of [
      [100, 800, 1],
      [100, 800, 4],
      [200, 2000, 7],
      [400, 2000, 3],
      [400, 4000, 2],
    ]) {
      const want = theoryRate(n, { m, k });
      expect(Math.abs(measuredRate(n, { m, k }) - want)).toBeLessThan(0.15 * want + 0.003);
    }
    expect(bestK(8)).toBe(6);
    expect(bestK(10)).toBe(7);
    expect(bitsFor(0.01)).toBeCloseTo(9.585, 2);
  });
});

describe("Bloom Filters story", () => {
  it("matches the numbers in the texts", () => {
    expect(NAMES.map((x) => bitsOf(x, SIZE))).toEqual([
      [6, 3],
      [8, 7],
      [9, 8],
    ]);
    expect(bitText(RUNS.shared.after.bits)).toBe("000100111100");
    expect(RUNS.shared.trace.at(-1)!.state.shared).toBe(true);
    expect(RUNS.direct.trace.at(-1)!.counters!.trips).toBe(3);
    expect(RUNS.no.trace.at(-1)!.counters).toEqual({ bits: 3, trips: 0 });
    expect(RUNS.false.after.wrong).toBe("positive");
    expect(settersOf(NAMES, 8, SIZE)).toEqual(["nikos", "eleni"]);
    const served = RUNS.service.after.requests.map((r) => r.status);
    expect(served.filter((x) => x === "stopped")).toHaveLength(6);
    expect(served.filter((x) => x === "hit")).toHaveLength(1);
    expect(served.filter((x) => x === "wasted")).toHaveLength(1);
  });

  it("the charts show what the texts claim", () => {
    const { small, large, byHash8, byHash12 } = RATES;
    expect(small).toHaveLength(FILL.keys);
    expect(small.at(-1)!).toBeGreaterThan(3 * large.at(-1)!);
    small.forEach((x, i) => expect(x).toBeGreaterThanOrEqual(large[i]));
    // 8 bits per key: best near the estimate, clearly worse at both ends
    expect(lowest(byHash8) + 1).toBeGreaterThanOrEqual(4);
    expect(lowest(byHash8) + 1).toBeLessThanOrEqual(7);
    expect(byHash8[15]).toBeGreaterThan(3 * Math.min(...byHash8));
    byHash12.forEach((x, i) => expect(x).toBeLessThan(byHash8[i]));
    expect(BUDGETS.map((b) => b.k)).toEqual([3, 6, 7, 10]);
    const ten = BUDGETS.find((b) => b.perKey === 10)!;
    expect(ten.rate).toBeLessThan(0.013);
    expect(ten.mb).toBe(1.25);
  });

  it("text is complete for every step", () => {
    BF_STEPS.forEach((step, k) => {
      const ctx = bfCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(BF_STEPS.map((_, k) => bfCtx(k).line));
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    expect(lines.size).toBe(2 + 4 + 4 + 4 + 2 + 1);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(bloomCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
