import { describe, expect, it } from "vitest";
import { dynamicCode } from "@/content/code/dynamic-arrays";
import {
  APPENDS,
  CAP0,
  dynCtx,
  DYN_STEPS,
  N_MAX,
  N_MIN,
  START,
  STORY_TRACE,
} from "@/content/visual/dynamic-arrays";
import {
  capacityOf,
  costProfile,
  liveBlock,
  nextCapacity,
  traceAppends,
  type Growth,
} from "@/lib/algorithms/dynamic-arrays/dynamic";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];
const GROWTHS: Growth[] = ["double", "half", "plus1"];

describe("dynamic array trace", () => {
  it("keeps every item at its index across grows (randomized)", () => {
    for (const g of GROWTHS)
      for (let cap = 1; cap <= 4; cap++) {
        const xs = Array.from({ length: 30 }, (_, k) => (k * 7) % 11);
        const r = traceAppends([], cap, xs, g);
        const live = liveBlock(r.final);
        expect(live.cells.slice(0, r.final.size)).toEqual(xs);
        expect(r.final.size).toBeLessThanOrEqual(capacityOf(r.final));
      }
  });

  it("copies exactly `size` items on each grow and matches the cost profile", () => {
    for (const g of GROWTHS)
      for (let cap = 1; cap <= 4; cap++) {
        const n = 25;
        const r = traceAppends(
          [],
          cap,
          Array.from({ length: n }, (_, k) => k),
          g,
        );
        const p = costProfile(n, cap, g);
        expect(r.copiesPerAppend).toEqual(p.columns.map((c) => c.copies));
        const end = last(r.trace).counters!;
        expect(end.copies).toBe(p.totalCopies);
        expect(end.grows).toBe(p.grows);
        expect(end.writes).toBe(n);
      }
  });

  it("grow order: full → alloc → copy × size → swap → write", () => {
    const r = traceAppends([1, 2], 2, [3]);
    expect(r.trace.map((s) => s.line)).toEqual(["full", "alloc", "copy", "copy", "swap", "write"]);
    const swap = r.trace.find((s) => s.line === "swap")!.state;
    expect(swap.live).toBe("fresh");
    expect(swap.released).toBe(true);
    expect(swap.fresh!.base).not.toBe(swap.old.base);
  });

  it("doubling keeps the total under 3n; +1 grows quadratically", () => {
    for (const n of [8, 64, 1000]) {
      const d = costProfile(n, 1, "double");
      expect(d.totalCopies).toBeLessThan(2 * n);
      expect(d.total).toBeLessThan(3 * n);
      expect(costProfile(n, 1, "half").total).toBeLessThan(4 * n);
    }
    const p = costProfile(1000, 1, "plus1");
    expect(p.totalCopies).toBe((999 * 1000) / 2);
    expect(nextCapacity(10, "half")).toBe(15);
    expect(nextCapacity(1, "half")).toBe(2);
  });
});

describe("Dynamic Arrays story", () => {
  it("steps 2–7 are consecutive slices of one execution", () => {
    const sliced = DYN_STEPS.filter((s) => s.slice).flatMap((s) => STORY_TRACE.filter(s.slice!));
    expect(sliced).toEqual(STORY_TRACE);
    const final = last(STORY_TRACE).state;
    expect(liveBlock(final).cells).toEqual([...START, ...APPENDS]);
    expect(capacityOf(final)).toBe(CAP0 * 2);
  });

  it("the diagram state of each step matches its text", () => {
    const copy = DYN_STEPS.findIndex((s) => s.kind === "copy");
    const ctx = dynCtx(copy);
    expect(ctx.counters.copies).toBe(3);
    expect(ctx.micro).toHaveLength(3);
    expect(DYN_STEPS[copy].view(ctx).body[1]).toContain("**3 αντιγραφές**");
    const full = DYN_STEPS.findIndex((s) => s.kind === "full");
    expect(dynCtx(full).idle.focus.overflow).toBe(true);
    expect(dynCtx(full).idle.pending).toBe(APPENDS[1]);
    const swap = DYN_STEPS.findIndex((s) => s.kind === "swap");
    expect(dynCtx(swap).idle.live).toBe("fresh");
  });

  it("text is complete for every step, every n and every growth policy", () => {
    DYN_STEPS.forEach((step, k) => {
      const ns =
        step.kind === "amortized"
          ? Array.from({ length: N_MAX }, (_, i) => i + N_MIN)
          : [undefined];
      for (const n of ns)
        for (const g of step.kind === "amortized" ? GROWTHS : (["double"] as Growth[])) {
          const v = step.view(dynCtx(k, n, g));
          const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
            .filter(Boolean)
            .join(" ");
          expect(all, `${step.id} n=${n} g=${g}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
        }
    });
  });

  it("amortized text quotes the profile", () => {
    const k = DYN_STEPS.findIndex((s) => s.kind === "amortized");
    const ctx = dynCtx(k, 16, "double");
    expect(ctx.profile.total).toBe(16 + 3 + 6 + 12);
    expect(DYN_STEPS[k].view(ctx).body[0]).toContain(`**${ctx.profile.total}**`);
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const lines = new Set(traceAppends([1], 1, [2, 3, 4, 5]).trace.map((s) => s.line));
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(dynamicCode[lang]!);
      expect(labels["dy-begin"]).toBeDefined();
      expect(labels["dy-end"]).toBeDefined();
      for (const l of lines) expect(labels[`dy-${l}`], `${lang} dy-${l}`).toBeDefined();
    }
  });
});
