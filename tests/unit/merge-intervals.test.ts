import { describe, expect, it } from "vitest";
import { parseIntervals } from "@/components/viz/merge-intervals/IntervalsLab";
import { intervalsCode } from "@/content/code/merge-intervals";
import {
  BOOKINGS,
  CODE_PREFIX,
  miCtx,
  MI_STEPS,
  STORY_TRACE,
} from "@/content/visual/merge-intervals";
import {
  mergeBrute,
  roomsBrute,
  traceMerge,
  traceRooms,
  type Interval,
} from "@/lib/algorithms/merge-intervals/intervals";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}
const randomIntervals = (rand: () => number): Interval[] =>
  Array.from({ length: 1 + Math.floor(rand() * 8) }, (_, k) => {
    const s = Math.floor(rand() * 20);
    return { id: String.fromCharCode(65 + k), s, e: s + Math.floor(rand() * 6) };
  });

describe("merge intervals", () => {
  it("matches the brute-force merge on random inputs", () => {
    const rand = rng(12);
    for (let t = 0; t < 400; t++) {
      const items = randomIntervals(rand);
      const got = traceMerge(items).merged.map(({ s, e }) => ({ s, e }));
      expect(got).toEqual(mergeBrute(items));
      // result is sorted and pairwise separated
      for (let i = 1; i < got.length; i++) expect(got[i].s).toBeGreaterThan(got[i - 1].e);
    }
  });

  it("story: sort, start, overlap, gap, touch, gap, done → [1,6], [8,12], [15,18]", () => {
    expect(STORY_TRACE.map((s) => s.line)).toEqual([
      "sort",
      "start",
      "overlap",
      "gap",
      "overlap",
      "gap",
      "done",
    ]);
    expect(traceMerge(BOOKINGS).merged.map(({ s, e }) => [s, e])).toEqual([
      [1, 6],
      [8, 12],
      [15, 18],
    ]);
    expect(STORY_TRACE[0].state.items.map((i) => i.id)).toEqual(["B", "D", "A", "E", "C"]);
  });

  it("an interval inside the run does not shrink it", () => {
    const r = traceMerge([
      { id: "A", s: 1, e: 10 },
      { id: "B", s: 2, e: 3 },
      { id: "C", s: 4, e: 5 },
    ]);
    expect(r.merged.map(({ s, e }) => [s, e])).toEqual([[1, 10]]);
  });

  it("rooms = maximum overlap with half-open meetings (ends before starts)", () => {
    const rand = rng(31);
    for (let t = 0; t < 400; t++) {
      const items = randomIntervals(rand).map((i) => ({ ...i, e: i.e + 1 }));
      expect(traceRooms(items).rooms).toBe(roomsBrute(items));
    }
    expect(traceRooms(BOOKINGS).rooms).toBe(2);
  });

  it("lab parser accepts 'a-b' lists and rejects bad input", () => {
    const ok = parseIntervals("5-8, 1-4");
    expect(ok.ok && ok.value.map((i) => [i.id, i.s, i.e])).toEqual([
      ["A", 5, 8],
      ["B", 1, 4],
    ]);
    expect(parseIntervals("4-1").ok).toBe(false);
    expect(parseIntervals("x").ok).toBe(false);
  });
});

describe("Merge Intervals story", () => {
  it("steps 2–7 cover the story trace exactly", () => {
    const covered = MI_STEPS.filter((s) => s.span).flatMap((s) =>
      Array.from({ length: s.span![1] - s.span![0] + 1 }, (_, i) => s.span![0] + i),
    );
    expect(covered).toEqual(STORY_TRACE.map((_, i) => i));
  });

  it("text is complete for every step", () => {
    MI_STEPS.forEach((step, k) => {
      const v = step.view(miCtx(k));
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
    });
  });

  it("every trace line exists in all four languages of the code panel", () => {
    const runs: [string, string[]][] = [
      ["mg", traceMerge(BOOKINGS).trace.map((s) => s.line!)],
      ["rm", traceRooms(BOOKINGS).trace.map((s) => s.line!)],
    ];
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(intervalsCode[lang]!);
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
