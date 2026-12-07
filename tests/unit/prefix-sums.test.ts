import { describe, expect, it } from "vitest";
import { prefixCode } from "@/content/code/prefix-sums";
import {
  CODE_PREFIX,
  K_MAX,
  psCtx,
  PS_STEPS,
  ROW,
  TOTALS,
  UPDATE,
} from "@/content/visual/prefix-sums";
import {
  countKBrute,
  prefixTotals,
  rangeSum,
  traceBuild,
  traceCountK,
  traceNaiveSum,
  traceQuery,
  traceUpdate,
} from "@/lib/algorithms/prefix-sums/prefix";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

describe("prefix sums", () => {
  it("every range sum equals adding the stretch (randomized, with negatives)", () => {
    const rand = rng(21);
    for (let t = 0; t < 200; t++) {
      const a = Array.from(
        { length: 1 + Math.floor(rand() * 12) },
        () => Math.floor(rand() * 21) - 7,
      );
      const totals = prefixTotals(a);
      for (let i = 0; i < a.length; i++)
        for (let j = i; j < a.length; j++)
          expect(rangeSum(totals, i, j)).toBe(a.slice(i, j + 1).reduce((x, y) => x + y, 0));
    }
  });

  it("build writes one total per cell; the naive sum adds one per cell of the stretch", () => {
    const b = traceBuild(ROW);
    expect(last(b).state.totals).toEqual([3, 4, 8, 9, 14, 23]);
    expect(last(b).counters!.adds).toBe(ROW.length);
    const nv = traceNaiveSum(ROW, 1, 4);
    expect(last(nv).counters!.adds).toBe(4);
    expect(last(nv).state.formula).toBe("1 + 4 + 1 + 5 = 11");
  });

  it("queries: 14 − 3 = 11, 23 − 8 = 15, and from the start 9 − 0", () => {
    expect(last(traceQuery(ROW, 1, 4)).state.formula).toContain("14 − 3 = 11");
    expect(last(traceQuery(ROW, 3, 5)).state.formula).toContain("23 − 8 = 15");
    const s = last(traceQuery(ROW, 0, 3));
    expect(s.line).toBe("from-start");
    expect(rangeSum(TOTALS, 0, 3)).toBe(9);
  });

  it("an update repairs exactly the totals from the changed cell on", () => {
    const t = traceUpdate(ROW, 2, 6);
    const end = last(t);
    expect(end.counters!.fixes).toBe(ROW.length - 2);
    const fixed: number[] = [...ROW];
    fixed[2] = 6;
    expect(end.state.totals).toEqual(prefixTotals(fixed));
  });

  it("count of stretches with sum k matches brute force (randomized, with negatives)", () => {
    const rand = rng(4);
    for (let t = 0; t < 300; t++) {
      const a = Array.from({ length: Math.floor(rand() * 11) }, () => Math.floor(rand() * 9) - 3);
      const k = Math.floor(rand() * 9) - 2;
      expect(traceCountK(a, k).count).toBe(countKBrute(a, k));
    }
    expect(traceCountK(ROW, 5).count).toBe(3);
  });
});

describe("Prefix Sums story", () => {
  it("text is complete for every step, every range and every k", () => {
    PS_STEPS.forEach((step, s) => {
      const ranges: [number, number][] =
        step.kind === "any"
          ? ROW.flatMap((_, i) => ROW.slice(i).map((__, d) => [i, i + d] as [number, number]))
          : [[3, 5]];
      const ks = step.kind === "count" ? Array.from({ length: K_MAX }, (_, k) => k + 1) : [5];
      for (const r of ranges)
        for (const k of ks) {
          const v = step.view(psCtx(s, r, k));
          const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
            .filter(Boolean)
            .join(" ");
          expect(all, `${step.id} r=${r} k=${k}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
        }
    });
  });

  it("quotes the numbers the traces produced", () => {
    const any = PS_STEPS.findIndex((s) => s.kind === "any");
    expect(PS_STEPS[any].view(psCtx(any, [3, 5])).body[1]).toContain("**15**");
    const up = PS_STEPS.findIndex((s) => s.kind === "update");
    expect(psCtx(up).counters.fixes).toBe(ROW.length - UPDATE.at);
    const cnt = PS_STEPS.findIndex((s) => s.kind === "count");
    expect(psCtx(cnt, undefined, 5).count).toBe(3);
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const runs: [string, string[]][] = [
      [
        "ps",
        [
          ...traceNaiveSum(ROW, 1, 4),
          ...traceBuild(ROW),
          ...traceQuery(ROW, 1, 4),
          ...traceQuery(ROW, 0, 3),
        ].map((s) => s.line!),
      ],
      ["pu", traceUpdate(ROW, 2, 6).map((s) => s.line!)],
      ["pk", [...traceCountK(ROW, 5).trace, ...traceCountK(ROW, 2).trace].map((s) => s.line!)],
    ];
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(prefixCode[lang]!);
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
