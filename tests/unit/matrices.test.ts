import { describe, expect, it } from "vitest";
import { labMatrix, parseMatrixInput } from "@/components/viz/matrices/MatrixLab";
import { mxIdleLine } from "@/components/viz/matrices/MatricesWorkspace";
import { matrixCode } from "@/content/code/matrices";
import { C, CODE_PREFIX, M, mxCtx, MX_STEPS, R, RUNS } from "@/content/visual/matrices";
import {
  addressOf,
  flatIndex,
  rotateRef,
  traceNeighbours,
  traceRotate,
  traceWalk,
} from "@/lib/algorithms/matrices/matrix";
import { parseMarkers } from "@/lib/code/markers";
import { CODE_LANGS } from "@/lib/storage/schema";

describe("2D arrays", () => {
  it("row-major index and address", () => {
    expect(flatIndex(1, 3, 5)).toBe(8);
    expect(addressOf(8)).toBe(232);
    // every cell gets a distinct index 0 … R·C − 1
    const ks = new Set(M.flatMap((row, r) => row.map((_, c) => flatIndex(r, c, C))));
    expect([...ks].sort((a, b) => a - b)).toEqual(Array.from({ length: R * C }, (_, i) => i));
  });

  it("walks visit every cell once; row walk strides are +1, column walk strides are +C or a wrap", () => {
    const rows = RUNS.rows.trace.filter((s) => s.line === "visit");
    const cols = RUNS.cols.trace.filter((s) => s.line === "visit");
    expect(new Set(rows.map((s) => s.state.cur)).size).toBe(R * C);
    expect(new Set(cols.map((s) => s.state.cur)).size).toBe(R * C);
    rows.slice(1).forEach((s) => expect(s.state.stride!.to - s.state.stride!.from).toBe(1));
    cols.slice(1).forEach((s) => {
      const d = s.state.stride!.to - s.state.stride!.from;
      expect([C, -((R - 1) * C - 1)]).toContain(d);
    });
  });

  it("cache model: 4 loads by rows, 15 by columns for the story matrix", () => {
    expect(RUNS.rows.trace.at(-1)!.counters!.loads).toBe(4);
    expect(RUNS.cols.trace.at(-1)!.counters!.loads).toBe(15);
    for (let rr = 1; rr <= 5; rr++)
      for (let cc = 1; cc <= 7; cc++) {
        const m = labMatrix(rr, cc);
        const a = traceWalk(m, "rows").trace.at(-1)!.counters!.loads;
        const b = traceWalk(m, "cols").trace.at(-1)!.counters!.loads;
        expect(a).toBe(Math.ceil((rr * cc) / 4));
        expect(b).toBeGreaterThanOrEqual(a);
      }
  });

  it("neighbours: 4 inside, 2 in a corner, 3 on an edge", () => {
    const count = (r: number, c: number) =>
      traceNeighbours(M, r, c)
        .trace.at(-1)!
        .state.probes!.filter((p) => p.ok).length;
    expect(count(1, 2)).toBe(4);
    expect(count(0, 4)).toBe(2);
    expect(count(0, 2)).toBe(3);
    const out = RUNS.edge.trace.at(-1)!.state.probes!.filter((p) => !p.ok);
    expect(out.map((p) => [p.r, p.c])).toEqual([
      [-1, 4],
      [0, 5],
    ]);
  });

  it("rotation by transpose + reverse equals the reference on many sizes", () => {
    for (let rr = 1; rr <= 5; rr++)
      for (let cc = 1; cc <= 7; cc++) {
        const m = labMatrix(rr, cc);
        expect(traceRotate(m).result).toEqual(rotateRef(m));
      }
    expect(
      rotateRef([
        [1, 2, 3],
        [4, 5, 6],
      ]),
    ).toEqual([
      [4, 1],
      [5, 2],
      [6, 3],
    ]);
    const last = RUNS.rotate.trace.at(-1)!.state;
    expect([last.rows, last.cols]).toEqual([C, R]);
  });

  it("lab input validation", () => {
    expect(parseMatrixInput(4, 6, 0, 5).ok).toBe(true);
    expect(parseMatrixInput(6, 6, 0, 0).ok).toBe(false);
    expect(parseMatrixInput(3, 3, 3, 0).ok).toBe(false);
    expect(parseMatrixInput(3, 3, 1.5, 0).ok).toBe(false);
  });
});

describe("2D Arrays story", () => {
  it("text is complete for every step", () => {
    MX_STEPS.forEach((step, k) => {
      const v = step.view(mxCtx(k));
      const all = [v.title, ...v.body, v.what, v.why, v.observe, v.callout?.text]
        .filter(Boolean)
        .join(" ");
      expect(all, step.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
    });
  });

  it("every trace line and idle line exists in all four languages", () => {
    const runs: [string, string[]][] = [
      ["ac", RUNS.access.trace.map((s) => s.line!)],
      ["rw", RUNS.rows.trace.map((s) => s.line!)],
      ["cl", RUNS.cols.trace.map((s) => s.line!)],
      ["nb", [...RUNS.nb.trace, ...RUNS.edge.trace].map((s) => s.line!)],
      ["rt", RUNS.rotate.trace.map((s) => s.line!)],
    ];
    MX_STEPS.forEach((s, k) =>
      runs.push([CODE_PREFIX[s.kind], [mxIdleLine(s.kind, mxCtx(k).idle)]]),
    );
    for (const lang of CODE_LANGS) {
      const { labels } = parseMarkers(matrixCode[lang]!);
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
