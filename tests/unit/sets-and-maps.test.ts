import { describe, expect, it } from "vitest";
import { setsMapsCode } from "@/content/code/sets-and-maps";
import {
  ARRIVALS,
  COSTS,
  FLOOR,
  NUMS,
  ORDERS,
  prefixOf,
  RUNS,
  SM_STEPS,
  smCtx,
  TARGET,
  TIERS,
  VISITS,
} from "@/content/visual/sets-and-maps";
import { randomKeys } from "@/lib/algorithms/collision-handling/collisions";
import { bucketOf } from "@/lib/algorithms/hash-tables/table";
import {
  compareKeys,
  entries,
  home,
  letters,
  tableOf,
  traceAsk,
  traceCommon,
  traceCount,
  traceFloor,
  traceGroup,
  traceOrders,
  tracePair,
  traceUnique,
  type SMState,
} from "@/lib/algorithms/sets-and-maps/keyed";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

/** repeatable rows of short words with many repeats */
const rows = Array.from({ length: 30 }, (_, seed) => {
  const pool = randomKeys(6, seed + 1);
  return Array.from({ length: 14 }, (_, i) => pool[(i * i + seed * i + (i >> 1)) % 6]);
});
const asObject = (s: SMState) => Object.fromEntries(entries(s.table).map((e) => [e.key, e.value]));

describe("loops over a set", () => {
  it("unique keeps the first of each, in order, with every key in its bucket", () => {
    for (const items of rows) {
      const { after, trace } = traceUnique(items);
      expect(after.out).toEqual([...new Set(items)]);
      after.table.forEach((c, b) => c.forEach((e) => expect(bucketOf(e.key)).toBe(b)));
      expect(trace.at(-1)!.counters!.look).toBe(items.length);
      // the list cost is what indexOf over the kept items would compare
      const seen: string[] = [];
      let cmp = 0;
      for (const x of items) {
        const at = seen.indexOf(x);
        cmp += at < 0 ? seen.length : at + 1;
        if (at < 0) seen.push(x);
      }
      expect(trace.at(-1)!.counters!.list).toBe(cmp);
    }
  });

  it("contains and common agree with the built-in set", () => {
    for (let i = 1; i < rows.length; i++) {
      const a = new Set(rows[i - 1].slice(0, 5));
      const b = [...new Set([...rows[i].slice(0, 4), ...rows[i - 1].slice(3, 8)])];
      expect(traceCommon([...a], b).after.out).toEqual(b.filter((x) => a.has(x)));
      const asked = traceAsk(tableOf([...a]), b).after;
      expect(asked.input.map((x) => x.status === "hit")).toEqual(b.map((x) => a.has(x)));
    }
  });
});

describe("loops over a map", () => {
  it("count agrees with a plain tally and never moves a key", () => {
    for (const items of rows) {
      const { after, trace } = traceCount(items);
      const tally: Record<string, number> = {};
      for (const x of items) tally[x] = (tally[x] ?? 0) + 1;
      expect(asObject(after)).toEqual(tally);
      for (const { state: s } of trace)
        s.table.forEach((c, b) => c.forEach((e) => expect(home(e.key, "count")).toBe(b)));
    }
  });

  it("group puts exactly the anagrams together", () => {
    const words = ["eat", "ad", "bc", "tea", "da", "cb", "ate", "x"];
    const groups = entries(traceGroup(words).after.table).map((e) => e.value as string[]);
    expect(groups.flat().sort()).toEqual([...words].sort());
    for (const g of groups) expect(new Set(g.map(letters)).size).toBe(1);
    expect(groups).toHaveLength(4);
  });

  it("pair finds a pair exactly when one exists, and never uses one number twice", () => {
    for (let seed = 0; seed < 60; seed++) {
      const nums = Array.from({ length: 7 }, (_, i) => (seed * 7 + i * i * 5 + i * seed) % 23);
      const target = (seed * 5) % 44;
      const exists = nums.some((x, i) => nums.some((y, j) => j > i && x + y === target));
      const { out } = tracePair(nums, target).after;
      expect(out.length).toBe(exists ? 2 : 0);
      if (exists) {
        const [j, i] = out.map(Number);
        expect(j).toBeLessThan(i);
        expect(nums[i] + nums[j]).toBe(target);
      }
    }
    expect(tracePair([5, 3], 10).after.out).toEqual([]);
    expect(tracePair([5, 5], 10).after.out).toEqual(["0", "1"]);
    // the number that is missing may be negative
    expect(tracePair([9, 1], 3).after.out).toEqual([]);
  });
});

describe("order", () => {
  it("the three kinds hold the same keys, each in its own order", () => {
    for (const items of rows) {
      const { after } = traceOrders(items);
      const first = [...new Set(items)];
      expect(after.linked).toEqual(first);
      expect(after.sorted).toEqual([...first].sort(compareKeys));
      expect(
        entries(after.table)
          .map((e) => e.key)
          .sort(),
      ).toEqual([...first].sort());
    }
  });

  it("floor is the largest key not above q, and drops half each time", () => {
    const keys = TIERS.map((t) => t.from);
    for (let q = 0; q <= 600; q++) {
      const { after, trace } = traceFloor(keys, q);
      const want = keys.filter((k) => k <= q).at(-1);
      expect(after.best < 0 ? undefined : keys[after.best]).toBe(want);
      expect(trace.at(-1)!.counters!.cmp).toBeLessThanOrEqual(3);
    }
  });
});

describe("Sets & Maps story", () => {
  it("matches the numbers in the texts", () => {
    expect(RUNS.unique.after.out).toEqual(["GR", "FR", "CY", "DE"]);
    expect(RUNS.unique.trace.at(-1)!.counters).toEqual({ look: 8, list: 13 });
    expect(RUNS.common.after.out).toEqual(["FR", "DE", "GR"]);
    expect(RUNS.get.after.out).toEqual(["GR → 2", "SE → null"]);
    expect(asObject(RUNS.count.after)).toEqual({ GR: 3, FR: 2, CY: 2, DE: 1 });
    expect(RUNS.pair.after.out).toEqual(["0", "3"]);
    expect(NUMS[0] + NUMS[3]).toBe(TARGET);
    expect(asObject(RUNS.group.after)).toEqual({
      aet: ["eat", "tea", "ate"],
      now: ["now", "own"],
      act: ["act", "cat"],
    });
    const { table, linked, sorted } = ORDERS.after;
    const orders = [entries(table).map((e) => e.key), linked, sorted].map(String);
    expect(new Set(orders).size).toBe(3);
    expect(linked).toEqual(ARRIVALS);
    expect(TIERS[FLOOR.after.best]).toEqual({ from: 50, off: 12 });
    expect(COSTS.hash).toBeGreaterThan(1);
    expect(COSTS.hash).toBeLessThan(1.5);
    expect(COSTS.sorted).toBeGreaterThan(9);
    expect(COSTS.sorted).toBeLessThan(10.1);
  });

  it("step «update» is the sixth visit, 2 → 3", () => {
    const step = SM_STEPS.find((s) => s.id === "update")!;
    expect(step.play.micro.map((m) => m.line)).toEqual(["ct-next", "ct-look", "ct-more"]);
    expect(VISITS[5]).toBe("GR");
    expect(step.play.micro.at(-1)!.message).toContain("γίνεται 3 από 2");
  });

  it("story tables have no chains, so every value stands alone on its bucket", () => {
    for (const r of Object.values(RUNS))
      expect(Math.max(...r.after.table.map((c) => c.length))).toBe(1);
  });

  it("text is complete for every step", () => {
    SM_STEPS.forEach((step, k) => {
      const ctx = smCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.play.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(["or-same", "pr-none", "fl-drop", "fl-take"]);
    for (const r of Object.values(RUNS)) for (const t of r.trace) lines.add(t.line!);
    for (const t of [...ORDERS.trace, ...FLOOR.trace]) lines.add(t.line!);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(setsMapsCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
