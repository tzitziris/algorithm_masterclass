import { describe, expect, it } from "vitest";
import { hashTablesCode } from "@/content/code/hash-tables";
import {
  BIG_STATS,
  FNS,
  HT_STEPS,
  htCtx,
  OPS,
  PILES,
  prefixOf,
  RUNS,
  STOCK,
  WORDS,
} from "@/content/visual/hash-tables";
import {
  BUCKETS,
  bucketOf,
  distribute,
  floorMod,
  hash,
  HASHES,
  spread,
  traceListFind,
  traceTable,
  type HashName,
  type HTOp,
} from "@/lib/algorithms/hash-tables/table";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("hash function and bucket", () => {
  it("equals Java's String.hashCode, overflow and Greek letters included", () => {
    expect(hash("")).toBe(0);
    expect(hash("fig")).toBe(101380);
    expect(hash("Aa")).toBe(2112);
    expect(hash("BB")).toBe(2112);
    // documented by the polynomial definition, computed exactly and wrapped to 32 bits
    for (const w of ["butter", "τσάι", "zzzzzzzz", "user999"]) {
      let h = BigInt(0);
      for (let i = 0; i < w.length; i++) h = h * BigInt(31) + BigInt(w.charCodeAt(i));
      expect(hash(w), w).toBe(Number(BigInt.asIntN(32, h)));
    }
    expect(hash("butter")).toBe(-1377688064);
  });

  it("the bucket is always in range, also for negative hashes", () => {
    expect(floorMod(-7, 8)).toBe(1);
    for (const w of ["butter", "cheese", "potato", ...WORDS])
      for (const m of [5, 7, 8]) {
        expect(bucketOf(w, m)).toBeGreaterThanOrEqual(0);
        expect(bucketOf(w, m)).toBeLessThan(m);
      }
  });
});

describe("table operations", () => {
  it("agrees with a Map on random requests, refusing only keys whose bucket is taken", () => {
    const rand = rng(28);
    const keys = ["fig", "tea", "jam", "egg", "oat", "ham", "cod", "rice", "milk", "leek"];
    for (let t = 0; t < 200; t++) {
      const ops: HTOp[] = Array.from({ length: 12 }, () => {
        const key = keys[Math.floor(rand() * keys.length)];
        const kind = (["put", "put", "get", "remove"] as const)[Math.floor(rand() * 4)];
        return kind === "put" ? { kind, key, value: Math.floor(rand() * 100) } : { kind, key };
      });
      const run = traceTable(ops);
      const model = new Map<string, number>();
      ops.forEach((op, n) => {
        const { state: s, counters } = run.trace.findLast((f) => f.state.n === n)!;
        const taken = [...model.keys()].some(
          (k) => k !== op.key && bucketOf(k) === bucketOf(op.key),
        );
        if (op.kind === "put") {
          expect(!!s.clash).toBe(taken);
          if (!taken) model.set(op.key, op.value);
        } else {
          expect(!!s.miss).toBe(!model.has(op.key));
          if (op.kind === "get") expect(!!s.hit).toBe(model.has(op.key));
          else model.delete(op.key);
        }
        const stored = s.slots.flatMap((e, k) => {
          if (e) expect(bucketOf(e.key)).toBe(k);
          return e ? [[e.key, e.value] as const] : [];
        });
        expect(new Map(stored)).toEqual(model);
        expect(counters).toMatchObject({ look: 1, letters: op.key.length });
        expect(counters!.cmp).toBeLessThanOrEqual(1);
      });
    }
  });

  it("a list needs as many comparisons as the position, or all of them for a miss", () => {
    STOCK.forEach((e, k) =>
      expect(traceListFind(STOCK, e.key).trace.at(-1)!.counters!.cmp).toBe(k + 1),
    );
    const miss = traceListFind(STOCK, "oat");
    expect(miss.trace.at(-1)!.counters!.cmp).toBe(STOCK.length);
    expect(miss.after.miss).toBe(true);
  });

  it("distributions keep every key and measure what they say", () => {
    for (const fn of Object.keys(HASHES) as HashName[]) {
      const b = distribute(WORDS, fn, 7);
      expect(b.flat().sort()).toEqual([...WORDS].sort());
    }
    expect(spread([["a", "b"], [], ["c"]])).toEqual({ used: 2, max: 2, mean: 4 / 3 });
  });
});

describe("Hash Tables story", () => {
  it("has the buckets and results the texts mention", () => {
    expect(STOCK.map((e) => bucketOf(e.key))).toEqual([4, 0, 6, 5]);
    expect([bucketOf("oat"), bucketOf("ham")]).toEqual([2, 4]);
    expect(RUNS.list.trace.at(-1)!.counters!.cmp).toBe(4);
    const ends = OPS.map((_, n) => RUNS.main.trace.findLast((t) => t.state.n === n)!.line);
    expect(ends).toEqual([
      ...Array(4).fill("pt-set"),
      "gt-hit",
      "gt-none",
      "gt-none",
      "pt-set",
      "rm-set",
      "pt-clash",
    ]);
    expect(RUNS.main.after.slots.filter(Boolean)).toHaveLength(3);
    expect(new Set(WORDS).size).toBe(24);
    expect([PILES.length.max, PILES.sum.max, PILES.poly.max]).toEqual([12, 9, 4]);
    expect([PILES.length.used, PILES.poly.used]).toEqual([2, BUCKETS]);
    const by = Object.fromEntries(BIG_STATS.map((s) => [s.fn, [s.used, s.max]]));
    expect(by).toMatchObject({ sum: [55, 70], poly: [414, 6] });
  });

  it("the slices of the main run follow each other and cover it", () => {
    const slices = HT_STEPS.filter((s) => s.from !== undefined);
    expect(slices).toHaveLength(7);
    expect(slices[0].from).toBe(0);
    slices.slice(1).forEach((s, k) => expect(s.from).toBe(slices[k].to));
    expect(slices.at(-1)!.to).toBe(RUNS.main.trace.length - 1);
  });

  it("text is complete for every step", () => {
    HT_STEPS.forEach((step, k) => {
      const ctx = htCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set(["rm-none", "ls-none", ...FNS.map((f) => f.line)]);
    for (const r of Object.values(RUNS)) for (const s of r.trace) lines.add(s.line!);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(hashTablesCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
