import { describe, expect, it } from "vitest";
import { overviewCode } from "@/content/code/big-o";
import { BIG_O_STEPS, bigOCtx, FOCUS_PREFIX } from "@/content/visual/big-o";
import { lessonHref } from "@/curriculum/curriculum";
import {
  traceBinarySearch,
  traceFirst,
  traceHasDuplicatePair,
  traceSum,
} from "@/lib/algorithms/big-o/counting";
import {
  CLASSES,
  cubeBox,
  doublingFactor,
  opsOf,
  SLAB_H,
  terraceLayout,
  worstCaseInput,
  type ClassKey,
} from "@/lib/algorithms/big-o/terraces";
import { parseMarkers } from "@/lib/code/markers";
import { boundsOf, boxFaces, fitCamera, project, toScreen } from "@/lib/iso/iso";
import { buildSearchIndex } from "@/lib/search/build";
import { CODE_LANGS } from "@/lib/storage/schema";

const last = <T>(xs: T[]) => xs[xs.length - 1];

function traceOf(key: ClassKey, n: number) {
  const { a, target } = worstCaseInput(n);
  return key === "first"
    ? traceFirst(a)
    : key === "binary"
      ? traceBinarySearch(a, target)
      : key === "sum"
        ? traceSum(a)
        : traceHasDuplicatePair(a);
}

describe("isometric projection", () => {
  it("projects the axes as documented", () => {
    expect(project(0, 0, 0)).toEqual({ x: 0, y: 0 });
    const px = project(1, 0, 0);
    expect(px.x).toBeCloseTo(Math.cos(Math.PI / 6));
    expect(px.y).toBeCloseTo(0.5);
    expect(project(0, 1, 0).x).toBeCloseTo(-Math.cos(Math.PI / 6));
    expect(project(0, 0, 1)).toEqual({ x: 0, y: -1 });
  });
  it("box faces are closed quads and the outline is a hexagon", () => {
    const f = boxFaces({ x: 0, y: 0, z: 0, w: 2, d: 1, h: 1 });
    for (const face of [f.top, f.left, f.right]) expect(face.split(" ")).toHaveLength(4);
    expect(f.outline.split(" ")).toHaveLength(6);
  });
  it("fitCamera centres bounds in the padded viewport and respects maxScale", () => {
    const b = { minX: -1, minY: -1, maxX: 1, maxY: 1 };
    const cam = fitCamera(b, 400, 200, { top: 0, right: 0, bottom: 0, left: 0 }, 1000);
    expect(cam.s).toBe(100); // height-limited: 200 / 2
    const c = toScreen(cam, 0, 0, 0);
    expect(c.x).toBeCloseTo(200);
    expect(c.y).toBeCloseTo(100);
    expect(fitCamera(b, 400, 200, { top: 0, right: 0, bottom: 0, left: 0 }, 30).s).toBe(30);
  });
});

describe("Big-O terraces: cubes are real operations", () => {
  it("each slab carries exactly as many cubes as the traced implementation counts (n = 1…32)", () => {
    for (let n = 1; n <= 32; n++) {
      const layout = terraceLayout(n);
      for (const slab of layout.slabs) {
        const t = traceOf(slab.info.key, n);
        const counted = Object.values(last(t).counters ?? {})[0];
        expect(slab.ops, `${slab.info.key} @ n=${n}`).toBe(counted);
        expect(slab.cells).toHaveLength(opsOf(slab.info.key, n));
      }
      expect(layout.strip).toHaveLength(n);
    }
  });
  it("cube k of hasDuplicatePair sits at the (i, j) compared by the k-th trace step", () => {
    const n = 7;
    const pairs = terraceLayout(n).slabs.find((s) => s.info.key === "pairs")!;
    const compares = traceOf("pairs", n).filter((s) => s.line === "compare");
    expect(compares).toHaveLength(pairs.cells.length);
    compares.forEach((s, k) => {
      expect(pairs.cells[k].row).toBe(s.vars!.i);
      expect(pairs.cells[k].col).toBe(s.vars!.j);
      expect(pairs.cells[k].col).toBeGreaterThan(pairs.cells[k].row);
    });
  });
  it("slabs are painted back to front and never overlap along y", () => {
    const { slabs } = terraceLayout(8);
    for (let i = 1; i < slabs.length; i++)
      expect(slabs[i - 1].box.y + slabs[i - 1].box.d).toBeLessThan(slabs[i].box.y);
    expect(slabs.map((s) => s.info.key)).toEqual(["pairs", "sum", "binary", "first"]);
  });
  it("cubes stand on their slab, inside its footprint", () => {
    for (const slab of terraceLayout(6).slabs)
      for (const cell of slab.cells) {
        const b = cubeBox(slab, cell);
        expect(b.z).toBe(SLAB_H);
        expect(b.x).toBeGreaterThanOrEqual(slab.box.x);
        expect(b.x + b.w).toBeLessThanOrEqual(slab.box.x + slab.box.w);
        expect(b.y).toBeGreaterThanOrEqual(slab.box.y);
        expect(b.y + b.d).toBeLessThanOrEqual(slab.box.y + slab.box.d);
      }
  });
  it("doubling n: O(1) ×1, O(log n) +1, O(n) ×2, O(n²) → ×4", () => {
    for (const n of [2, 4, 8, 16]) {
      expect(doublingFactor("first", n)).toBe(1);
      expect(opsOf("binary", 2 * n) - opsOf("binary", n)).toBe(1);
      expect(doublingFactor("sum", n)).toBe(2);
    }
    expect(doublingFactor("pairs", 1024)!).toBeCloseTo(4, 1);
  });
  it("theory g(n) is separate from the real count", () => {
    const g = Object.fromEntries(CLASSES.map((c) => [c.key, c.theory(8)]));
    expect(g).toEqual({ first: 1, binary: 3, sum: 8, pairs: 64 });
    expect(opsOf("binary", 8)).toBe(4);
    expect(opsOf("pairs", 8)).toBe(28);
  });
  it("scene bounds grow with n", () => {
    const area = (n: number) => {
      const b = boundsOf(terraceLayout(n).slabs.map((s) => s.box));
      return (b.maxX - b.minX) * (b.maxY - b.minY);
    };
    expect(area(16)).toBeGreaterThan(area(8));
  });
});

describe("Big-O visual story", () => {
  it("has unique steps whose text is complete for every n the learner can pick", () => {
    expect(new Set(BIG_O_STEPS.map((s) => s.id)).size).toBe(BIG_O_STEPS.length);
    for (const step of BIG_O_STEPS)
      for (let n = 1; n <= 32; n++) {
        const v = step.view(bigOCtx(n));
        const all = [v.title, v.badge, ...v.body, v.what, v.why, v.observe, v.callout?.text]
          .filter(Boolean)
          .join(" ");
        expect(all, `${step.id} @ n=${n}`).not.toMatch(/NaN|undefined|Infinity|\[object/);
        expect(v.body.length).toBeGreaterThan(0);
      }
  });
  it("quotes the same numbers the diagram draws", () => {
    const step = BIG_O_STEPS.find((s) => s.id === "double-again")!;
    const v = step.view(bigOCtx(8));
    expect(v.what).toContain("28");
    expect(v.what).toContain("64");
    const scale = BIG_O_STEPS.find((s) => s.id === "scale")!.view(bigOCtx(16));
    expect(scale.body[0]).toContain(String(opsOf("pairs", 16)));
  });
  it("covers the four classes with a focus step each, in order", () => {
    expect(BIG_O_STEPS.filter((s) => s.focus).map((s) => s.focus)).toEqual([
      "first",
      "binary",
      "sum",
      "pairs",
    ]);
  });
  it("every trace line of a focused class exists in all four languages of the code panel", () => {
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(overviewCode[lang]!);
      for (const key of ["first", "binary", "sum", "pairs"] as ClassKey[]) {
        const prefix = FOCUS_PREFIX[key];
        expect(labels[`${prefix}-begin`], `${lang} ${prefix}-begin`).toBeDefined();
        expect(labels[`${prefix}-end`], `${lang} ${prefix}-end`).toBeGreaterThanOrEqual(
          labels[`${prefix}-begin`],
        );
        for (const n of [0, 1, 5, 8]) {
          for (const step of traceOf(key, n)) {
            if (!step.line) continue;
            expect(
              labels[`${prefix}-${step.line}`],
              `${lang}: ${prefix}-${step.line}`,
            ).toBeDefined();
          }
        }
      }
    }
  });
});

describe("search index covers every study mode", () => {
  const docs = buildSearchIndex();
  it("indexes visual steps and tab headings with resolvable anchors", () => {
    const step = docs.find((d) => d.anchor === "step-5");
    expect(step?.heading).toContain("O(log n)");
    expect(lessonHref("big-o", step!.anchor)).toBe("/learn/big-o/#step-5");
    const space = docs.find((d) => d.anchor === "theory/space-complexity");
    expect(space).toBeDefined();
    expect(docs.some((d) => d.anchor.startsWith("practice/"))).toBe(true);
    expect(docs.some((d) => d.anchor.startsWith("playground/"))).toBe(true);
  });
});
