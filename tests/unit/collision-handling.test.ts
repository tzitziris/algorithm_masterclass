import { describe, expect, it } from "vitest";
import { collisionCode } from "@/content/code/collision-handling";
import {
  CH_STEPS,
  chCtx,
  CHAIN_OPS,
  COSTS,
  LOADS,
  prefixOf,
  PROBE_OPS,
  RUNS,
} from "@/content/visual/collision-handling";
import {
  loadProfile,
  longestRun,
  randomKeys,
  TOMB,
  traceChain,
  traceProbe,
  type ProbeState,
} from "@/lib/algorithms/collision-handling/collisions";
import { BUCKETS, bucketOf, type HTOp } from "@/lib/algorithms/hash-tables/table";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const KEYS = ["fig", "ham", "pea", "gin", "pie", "tea", "cod", "egg", "nut", "jam", "rye", "leek"];
function* sequences(count: number, length: number): Generator<HTOp[]> {
  const rand = rng(29);
  for (let t = 0; t < count; t++)
    yield Array.from({ length }, () => {
      const key = KEYS[Math.floor(rand() * KEYS.length)];
      const kind = (["put", "put", "get", "remove"] as const)[Math.floor(rand() * 4)];
      return kind === "put" ? { kind, key, value: Math.floor(rand() * 90) } : { kind, key };
    });
}

describe("separate chaining", () => {
  it("behaves like a Map, with every key in the chain of its bucket", () => {
    for (const ops of sequences(200, 20)) {
      const run = traceChain(ops);
      const model = new Map<string, number>();
      ops.forEach((op, n) => {
        const had = model.has(op.key);
        const { state: s, counters } = run.trace.findLast((f) => f.state.n === n)!;
        if (op.kind === "put") model.set(op.key, op.value);
        else {
          expect(!!s.miss).toBe(!had);
          if (op.kind === "remove") model.delete(op.key);
        }
        s.chains.forEach((c, b) => c.forEach((e) => expect(bucketOf(e.key)).toBe(b)));
        const all = s.chains.flat();
        expect(new Map(all.map((e) => [e.key, e.value]))).toEqual(model);
        expect(all).toHaveLength(model.size);
        expect(counters!.look).toBe(counters!.cmp);
      });
    }
  });
});

describe("linear probing", () => {
  it("behaves like a Map until the table is full, tombstones included", () => {
    let full = 0;
    let reused = 0;
    for (const ops of sequences(300, 24)) {
      const run = traceProbe(ops);
      const model = new Map<string, number>();
      ops.forEach((op, n) => {
        const had = model.has(op.key);
        const frames = run.trace.filter((f) => f.state.n === n);
        const s: ProbeState = frames.at(-1)!.state;
        if (op.kind === "put") {
          expect(!!s.full).toBe(!had && model.size === BUCKETS);
          if (s.full) full++;
          else model.set(op.key, op.value);
          if (s.stored && frames.some((f) => f.line === "pp-tomb") && !had) reused++;
        } else {
          expect(!!s.miss).toBe(!had);
          expect(s.lost).toBeUndefined();
          if (op.kind === "remove") model.delete(op.key);
        }
        const held = s.slots.flatMap((x) => (x && x !== TOMB ? [[x.key, x.value] as const] : []));
        expect(held).toHaveLength(model.size);
        expect(new Map(held)).toEqual(model);
        // the path: consecutive buckets from home, each once, as many as were counted
        const home = bucketOf(op.key);
        expect(s.trail).toEqual(s.trail.map((_, k) => (home + k) % BUCKETS));
        expect(frames.at(-1)!.counters!.look).toBe(s.trail.length);
        // nothing between a key and its bucket is empty
        s.slots.forEach((x, k) => {
          if (!x || x === TOMB) return;
          for (let j = bucketOf(x.key); j !== k; j = (j + 1) % BUCKETS)
            expect(s.slots[j]).not.toBeNull();
        });
      });
    }
    expect(full).toBeGreaterThan(0);
    expect(reused).toBeGreaterThan(0);
  });

  it("emptying the bucket on removal loses a key that is still there", () => {
    const { after, trace } = RUNS.trap;
    expect(after.miss).toBe(true);
    expect(after.lost).toBe(7);
    expect((after.slots[7] as { key: string }).key).toBe("pea");
    expect(trace.at(-1)!.line).toBe("pg-none");
  });
});

describe("load", () => {
  it("profile matches a search really executed from every bucket", () => {
    for (let seed = 1; seed <= 20; seed++)
      for (const n of [1, 5, 8, 12, 15]) {
        const p = loadProfile(randomKeys(n, seed), 16);
        expect(p.chain.reduce((a, b) => a + b, 0)).toBe(n);
        expect(p.taken.filter(Boolean)).toHaveLength(n);
        p.probe.forEach((cost, b) => {
          let looks = 1;
          for (let i = b; p.taken[i]; i = (i + 1) % 16) looks++;
          expect(cost).toBe(looks);
        });
        expect(longestRun(p.taken)).toBe(Math.max(...p.probe) - 1);
      }
  });

  it("supports the numbers in the texts", () => {
    expect(LOADS.map((l) => [l.percent, l.chainMax, l.probeMax])).toEqual([
      [25, 1, 3],
      [50, 2, 6],
      [75, 2, 12],
      [91, 3, 29],
    ]);
    const [, half, three, nine] = COSTS;
    expect(half.probeMiss).toBeGreaterThan(2.3);
    expect(half.probeMiss).toBeLessThan(2.8);
    expect(three.probeMiss).toBeGreaterThan(7.5);
    expect(three.probeMiss).toBeLessThan(9.5);
    expect(nine.probeMiss).toBeGreaterThan(32);
    expect(nine.probeMiss).toBeLessThan(48);
    for (const c of COSTS) expect(c.chainMiss).toBeCloseTo(c.load, 2);
  });
});

describe("Collision Handling story", () => {
  it("tells what the runs do", () => {
    const keyed = (x: ProbeState["slots"][number]) => (x === TOMB ? "✕" : (x?.key ?? ""));
    expect(RUNS.chain.after.chains[4].map((e) => e.key)).toEqual(["fig", "pea"]);
    expect(RUNS.probe.after.slots.map(keyed)).toEqual([
      "tea",
      "gin",
      "",
      "",
      "fig",
      "egg",
      "rye",
      "pea",
    ]);
    const looks = (n: number) => RUNS.probe.trace.findLast((t) => t.state.n === n)!.counters!.look;
    expect(PROBE_OPS.map((_, n) => looks(n))).toEqual([3, 3, 4, 4, 6, 3, 4, 5]);
    expect(RUNS.chain.trace.findLast((t) => t.state.n === 2)!.counters!.cmp).toBe(3);
    for (const op of [...CHAIN_OPS]) expect(bucketOf(op.key)).toBe(4);
  });

  it("slices of each run follow each other and cover it", () => {
    for (const run of ["chain", "probe"] as const) {
      const slices = CH_STEPS.filter((s) => s.run === run && s.from !== undefined);
      expect(slices[0].from).toBe(0);
      slices.slice(1).forEach((s, k) => expect(s.from).toBe(slices[k].to));
      expect(slices.at(-1)!.to).toBe(RUNS[run].trace.length - 1);
    }
  });

  it("text is complete for every step", () => {
    CH_STEPS.forEach((step, k) => {
      const ctx = chCtx(k);
      const v = step.view(ctx);
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text, ctx.note]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
      for (const m of ctx.micro) expect(m.message, step.id).not.toMatch(/NaN|undefined/);
    });
  });

  it("every trace line and its function range exist in all four languages", () => {
    const lines = new Set<string>();
    for (const ops of sequences(150, 24)) {
      for (const t of traceChain(ops).trace) lines.add(t.line!);
      for (const t of traceProbe(ops).trace) lines.add(t.line!);
      for (const t of traceProbe(ops, undefined, { naive: true }).trace) lines.add(t.line!);
    }
    expect(lines.size).toBe(4 + 4 + 4 + 7 + 4 + 4 + 4);
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(collisionCode[lang]!);
      for (const l of lines)
        for (const x of [l, `${prefixOf(l)}-begin`, `${prefixOf(l)}-end`])
          expect(labels[x], `${lang} ${x}`).toBeDefined();
    }
  });
});
