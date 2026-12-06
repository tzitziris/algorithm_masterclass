"use client";

import { memo, useMemo } from "react";
import { IsoBlock, IsoSocket, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import {
  levelsOf,
  type DCState,
  type RangeNode,
} from "@/lib/algorithms/divide-and-conquer/mergesort";
import {
  boundsOf,
  boxFaces,
  faceTextMatrix,
  fitCamera,
  project,
  toScreen,
  type Box,
  type Camera,
} from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/* ---- geometry ----
 * The tree lies on a floor rotated 45°: breadth runs along world (1, −1)
 * (horizontal on screen) and depth along (1, 1) (straight down on screen),
 * so levels read as rows and children sit right under their parents.
 * Each element is an axis-aligned cube; each range is a rotated pad. */
const R2 = Math.SQRT1_2;
const BL = 1.22; // world length of one breadth unit (element pitch)
const G = 0.62; // extra breadth units between neighbouring leaves
const ROW = 4.1; // world length between depths
const PAD_B = 0.52; // pad overhang along breadth (in breadth units)
const PAD_D = 0.78; // pad half-depth (world)
const PAD_H = 0.2;
const CUBE = 0.74;

/** world (x, y) of breadth coordinate sb (in breadth units) and depth coordinate sd (world). */
const floor = (sb: number, sd: number) => ({ x: (sb * BL + sd) * R2, y: (-sb * BL + sd) * R2 });
const T_RAW: IsoTone = {
  top: "var(--iso-cube-top)",
  left: "var(--iso-cube-left)",
  right: "var(--iso-cube-right)",
  edge: "var(--iso-edge)",
};
const T_SORTED: IsoTone = {
  top: "var(--iso-done-top)",
  left: "var(--iso-done-left)",
  right: "var(--iso-done-right)",
  edge: "var(--iso-edge)",
};
const T_HOT: IsoTone = {
  top: "var(--iso-hot-top)",
  left: "var(--iso-hot-left)",
  right: "var(--iso-hot-right)",
  edge: "var(--iso-edge)",
};
const T_CMP: IsoTone = {
  top: "var(--viz-compare)",
  left: "#b9770b",
  right: "#9c6305",
  edge: "var(--iso-edge)",
};

export interface SplitTreeProps {
  tree: RangeNode[];
  state: DCState;
  /** global min/max of the values (cube heights are proportional to the value) */
  range: [number, number];
  /** draw not-yet-visited ranges as dashed ghosts (shape preview) */
  ghosts?: boolean;
  /** show finish-order badges */
  showOrder?: boolean;
  /** per-depth chips at the right end of each row */
  levelChips?: { depth: number; text: string; tone?: "ink" | "accent" | "muted" }[];
  /** depth to spotlight (others dimmed) */
  focusDepth?: number;
  /** tint the two halves under the root differently (independence) */
  tintHalves?: boolean;
  /** the input is already sorted (binary search): draw every cube as sorted */
  allSorted?: boolean;
  testId?: string;
}

/** x of element slot i: index plus a gap after every leaf boundary. */
function slotLayout(tree: RangeNode[]): number[] {
  const n = tree[0] ? tree[0].hi : 0;
  const leafStart = new Set(
    tree.filter((t) => t.hi - t.lo === 1 || !tree.some((c) => c.parent === t.id)).map((t) => t.lo),
  );
  const xs: number[] = [];
  let gaps = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0 && leafStart.has(i)) gaps++;
    xs.push(i + gaps * G);
  }
  return xs;
}

interface PadGeom {
  /** breadth extent (breadth units) and depth centre (world) */
  b0: number;
  b1: number;
  d: number;
}

const padOf = (t: RangeNode, xs: number[]): PadGeom => ({
  b0: xs[t.lo] - PAD_B,
  b1: xs[t.hi - 1] + PAD_B,
  d: t.depth * ROW,
});

/** Projected polygons of a rotated pad: top and the front face (facing the viewer). */
function padFaces(p: PadGeom) {
  const c = (sb: number, sd: number, z: number) => project(floor(sb, sd).x, floor(sb, sd).y, z);
  const pts = (a: { x: number; y: number }[]) => a.map((q) => `${q.x},${q.y}`).join(" ");
  const tl = c(p.b0, p.d - PAD_D, PAD_H);
  const tr = c(p.b1, p.d - PAD_D, PAD_H);
  const br = c(p.b1, p.d + PAD_D, PAD_H);
  const bl = c(p.b0, p.d + PAD_D, PAD_H);
  const br0 = c(p.b1, p.d + PAD_D, 0);
  const bl0 = c(p.b0, p.d + PAD_D, 0);
  return {
    top: pts([tl, tr, br, bl]),
    front: pts([bl, br, br0, bl0]),
    outline: pts([tl, tr, br, br0, bl0, bl]),
  };
}

/** Axis-aligned cube box centred on element slot `sb` at depth `sd`. */
const cubeAt = (sb: number, sd: number, h: number): Box => {
  const f = floor(sb, sd);
  return { x: f.x - CUBE / 2, y: f.y - CUBE / 2, z: PAD_H, w: CUBE, d: CUBE, h };
};

/** Bounding boxes used to fit the camera. */
const padBoxes = (p: PadGeom, maxH: number): Box[] =>
  [
    floor(p.b0, p.d - PAD_D),
    floor(p.b1, p.d - PAD_D),
    floor(p.b1, p.d + PAD_D),
    floor(p.b0, p.d + PAD_D),
  ].map((q) => ({ x: q.x, y: q.y, z: 0, w: 0.001, d: 0.001, h: maxH }));

const Cube = memo(function Cube({
  box,
  tone,
  label,
  labelSize,
  hatch,
}: {
  box: Box;
  tone: IsoTone;
  label?: string;
  labelSize: number;
  hatch?: boolean;
}) {
  return (
    <g className="iso-enter">
      <IsoBlock
        box={box}
        tone={tone}
        rightPattern={hatch ? "iso-cube-hatch" : undefined}
        strokeWidth={0.9}
      />
      {label && (
        <text
          transform={faceTextMatrix(
            "left",
            box.x + 0.07,
            box.y + box.d,
            box.z + Math.min(0.12, box.h * 0.2),
          )}
          fontSize={labelSize}
          fontWeight={700}
          fill="var(--iso-slab-left)"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {label}
        </text>
      )}
    </g>
  );
});

/**
 * SplitTree: the recursion tree of a divide-and-conquer run, laid on an
 * isometric floor. Every range [lo, hi) is a tray carrying its elements as
 * cubes whose height is proportional to the value, so sortedness is visible
 * as a rising staircase. Rows are depths; trays line up with the indexes
 * they cover.
 */
export function SplitTree({
  tree,
  state,
  range,
  ghosts,
  showOrder,
  levelChips,
  focusDepth,
  tintHalves,
  allSorted,
  testId = "split-tree",
}: SplitTreeProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const xs = useMemo(() => slotLayout(tree), [tree]);
  const levels = levelsOf(tree);
  const pads = useMemo(() => tree.map((t) => padOf(t, xs)), [tree, xs]);

  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 560;
    const narrow = w < 560;
    const boxes = pads.flatMap((p) => padBoxes(p, PAD_H + 1.05));
    const chipsRight = levelChips?.length ? 200 : 40;
    return fitCamera(
      boundsOf(boxes),
      w,
      h,
      {
        top: 96,
        right: narrow ? 30 : chipsRight,
        bottom: narrow ? 100 : 72,
        left: narrow ? 10 : 30,
      },
      62,
    );
  }, [size.width, size.height, pads, levelChips]);

  const [vmin, vmax] = range;
  const height = (v: number) => 0.28 + (0.72 * (v - vmin)) / Math.max(1, vmax - vmin);
  const showLabels = cam.s >= 24;
  const labelSize = cam.s >= 34 ? 0.32 : 0.27;

  const merge = state.merge;
  const mergeNode = merge ? tree[merge.node] : undefined;
  const [mL, mR] = mergeNode ? tree.filter((c) => c.parent === mergeNode.id) : [];
  const discarded = new Set(state.discarded ?? []);
  // a node is discarded if it or any ancestor was discarded
  const isGone = (t: RangeNode): boolean =>
    discarded.has(t.id) || (t.parent !== null && isGone(tree[t.parent]));
  const halfOf = (t: RangeNode): 0 | 1 | null => {
    if (!tintHalves || t.depth === 0) return null;
    let cur = t;
    while (cur.parent !== null && cur.parent !== 0) cur = tree[cur.parent];
    return cur.id === 1 ? 0 : 1;
  };

  const visible = (t: RangeNode) =>
    (state.nodes[t.id]?.status ?? "hidden") !== "hidden" || discarded.has(t.id);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-nodes={tree.filter(visible).length}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={describe(tree, state)}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {/* org-chart connectors on the floor: parent front → mid row → child back */}
              {tree.map((t) => {
                if (t.parent === null) return null;
                const p = pads[t.parent];
                const c = pads[t.id];
                const pb = (p.b0 + p.b1) / 2;
                const cb = (c.b0 + c.b1) / 2;
                const midD = p.d + ROW / 2;
                const q = [
                  floor(pb, p.d + PAD_D),
                  floor(pb, midD),
                  floor(cb, midD),
                  floor(cb, c.d - PAD_D),
                ].map((f) => project(f.x, f.y, 0));
                const on = visible(t);
                const gone = isGone(t);
                return (
                  <path
                    key={`e${t.id}`}
                    d={`M ${q[0].x} ${q[0].y} L ${q[1].x} ${q[1].y} L ${q[2].x} ${q[2].y} L ${q[3].x} ${q[3].y}`}
                    fill="none"
                    stroke={on && !gone ? "var(--border-strong)" : "var(--iso-ghost)"}
                    strokeWidth={on && !gone ? 1.8 : 1}
                    strokeDasharray={on && !gone ? undefined : "4 4"}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className={cn(
                      focusDepth !== undefined &&
                        t.depth !== focusDepth &&
                        t.depth - 1 !== focusDepth &&
                        "iso-dim",
                    )}
                  />
                );
              })}
              {tree.map((t) => {
                const st = state.nodes[t.id];
                // a half thrown away by binary search stays visible, faded
                const thrown = (st?.status ?? "hidden") === "hidden" && discarded.has(t.id);
                const status = thrown ? "open" : (st?.status ?? "hidden");
                const pad = pads[t.id];
                const faces = padFaces(pad);
                const dim = (focusDepth !== undefined && t.depth !== focusDepth) || isGone(t);
                if (status === "hidden") {
                  if (!ghosts) return null;
                  return (
                    <polygon
                      key={`g${t.id}`}
                      points={faces.top}
                      fill="none"
                      stroke="var(--iso-ghost)"
                      strokeDasharray="4 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }
                const active = state.active === t.id;
                const half = halfOf(t);
                const topFill = active
                  ? "var(--accent-soft)"
                  : half === null
                    ? "var(--iso-slab-top)"
                    : half === 0
                      ? "color-mix(in srgb, var(--accent) 24%, var(--iso-slab-top))"
                      : "color-mix(in srgb, var(--viz-compare) 28%, var(--iso-slab-top))";
                const values = st.values;
                const merging = status === "merging";
                const sorted = allSorted || status === "done" || status === "base";
                const labelAt = project(
                  floor(pad.b0 + 0.08, pad.d + PAD_D - 0.12).x,
                  floor(pad.b0 + 0.08, pad.d + PAD_D - 0.12).y,
                  PAD_H,
                );
                return (
                  <g
                    key={`t${t.id}`}
                    className={dim ? "iso-dim" : "iso-undim"}
                    data-node={t.id}
                    data-status={thrown ? "discarded" : status}
                    data-depth={t.depth}
                    data-values={values.join(",")}
                  >
                    <polygon
                      className="iso-face"
                      points={faces.front}
                      fill="var(--iso-slab-left)"
                      stroke="var(--iso-edge)"
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                    <polygon points={faces.front} fill="url(#iso-hatch)" opacity={0.55} />
                    <polygon
                      className="iso-face"
                      points={faces.top}
                      fill={topFill}
                      stroke={active ? "var(--accent)" : "var(--iso-edge)"}
                      strokeWidth={active ? 2 : 1}
                      vectorEffect="non-scaling-stroke"
                    />
                    {active && (
                      <polygon
                        points={faces.outline}
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth={2.5}
                        vectorEffect="non-scaling-stroke"
                        filter="url(#iso-glow)"
                      />
                    )}
                    {showLabels && (
                      <text
                        transform={`matrix(1 0 0 0.62 ${labelAt.x} ${labelAt.y})`}
                        fontSize={0.34}
                        fontWeight={600}
                        fill="var(--muted)"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        [{t.lo},{t.hi})
                      </text>
                    )}
                    {Array.from({ length: t.hi - t.lo }, (_, k) => {
                      const sb = xs[t.lo + k];
                      if (merging && k >= values.length)
                        return (
                          <IsoSocket
                            key={`s${k}`}
                            box={cubeAt(sb, pad.d, 0)}
                            stroke="var(--iso-ghost)"
                          />
                        );
                      const v = values[k];
                      const isLastWritten = merging && merge && k === merge.written - 1;
                      let tone = sorted || merging ? T_SORTED : T_RAW;
                      if (isLastWritten) tone = T_HOT;
                      if (state.probe && state.probe.node === t.id && t.lo + k === state.probe.mid)
                        tone = state.probe.cmp === "equal" ? T_HOT : T_CMP;
                      return (
                        <Cube
                          key={`c${k}:${v}`}
                          box={cubeAt(sb, pad.d, height(v))}
                          tone={tone}
                          hatch={tone === T_RAW}
                          label={showLabels ? String(v) : undefined}
                          labelSize={labelSize}
                        />
                      );
                    })}
                    {/* heads being compared in the children of the merging node */}
                    {mergeNode && merge && (t.id === mL?.id || t.id === mR?.id) && (
                      <HeadMarker
                        t={t}
                        xs={xs}
                        d={pad.d}
                        offset={t.id === mL.id ? merge.i : merge.j}
                        took={merge.took === (t.id === mL.id ? "left" : "right")}
                        height={height}
                        values={values}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* ---- HTML labels ---- */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {showOrder &&
              tree.map((t) => {
                const o = state.nodes[t.id]?.order;
                if (o === undefined) return null;
                const pd = pads[t.id];
                const f = floor(pd.b1, pd.d - PAD_D);
                const p = toScreen(cam, f.x, f.y, PAD_H);
                return (
                  <span
                    key={`o${t.id}`}
                    className="iso-follow absolute top-0 left-0 flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[var(--chip-bg)] px-1 font-mono text-[11px] font-bold text-[var(--chip-text)] shadow"
                    style={{ transform: `translate(${p.x - 4}px, ${p.y - 26}px)` }}
                    data-order={o}
                  >
                    {o}
                  </span>
                );
              })}
            {levelChips?.map((c) => {
              const row = tree.filter((t) => t.depth === c.depth);
              if (!row.length) return null;
              const last = row.reduce((a, b) => (pads[a.id].b1 > pads[b.id].b1 ? a : b));
              const pd = pads[last.id];
              const f = floor(pd.b1, pd.d + PAD_D);
              const p = toScreen(cam, f.x, f.y, PAD_H / 2);
              return (
                <StageLabel
                  key={`l${c.depth}`}
                  x={p.x}
                  y={p.y}
                  side="right"
                  leader={22}
                  tone={c.tone ?? "ink"}
                  className="font-mono text-[12px]"
                  dim={focusDepth !== undefined && focusDepth !== c.depth}
                  testId={`level-chip-${c.depth}`}
                >
                  {c.text}
                </StageLabel>
              );
            })}
            {state.probe &&
              (() => {
                const t = tree[state.probe.node];
                const v = state.nodes[t.id].values[state.probe.mid - t.lo];
                const f = floor(xs[state.probe.mid], pads[t.id].d);
                const p = toScreen(cam, f.x, f.y, PAD_H + height(v));
                return (
                  <StageLabel
                    x={p.x}
                    y={p.y}
                    side="up"
                    leader={34}
                    tone={state.probe.cmp === "equal" ? "hot" : "accent"}
                    className="font-mono"
                    testId="probe-chip"
                  >
                    a[{state.probe.mid}] = {v}
                  </StageLabel>
                );
              })()}
            {state.result && (
              <StageLabel
                x={
                  toScreen(
                    cam,
                    floor((pads[0].b0 + pads[0].b1) / 2, pads[0].d).x,
                    floor((pads[0].b0 + pads[0].b1) / 2, pads[0].d).y,
                    PAD_H + 1.1,
                  ).x
                }
                y={
                  toScreen(
                    cam,
                    floor((pads[0].b0 + pads[0].b1) / 2, pads[0].d).x,
                    floor((pads[0].b0 + pads[0].b1) / 2, pads[0].d).y,
                    PAD_H + 1.1,
                  ).y
                }
                side="up"
                leader={20}
                tone={state.result.startsWith("θέση") ? "hot" : "danger"}
                className="font-mono"
                testId="search-result"
              >
                {state.result}
              </StageLabel>
            )}
          </div>
          {levels > 0 && <span className="sr-only">{levels} επίπεδα</span>}
        </>
      )}
    </div>
  );
}

function HeadMarker({
  t,
  xs,
  d,
  offset,
  took,
  height,
  values,
}: {
  t: RangeNode;
  xs: number[];
  d: number;
  offset: number | undefined;
  took: boolean;
  height: (v: number) => number;
  values: number[];
}) {
  if (offset === undefined || offset >= t.hi - t.lo) return null;
  const c = cubeAt(xs[t.lo + offset], d, height(values[offset]));
  const slot: Box = {
    x: c.x - 0.07,
    y: c.y - 0.07,
    z: c.z,
    w: c.w + 0.14,
    d: c.d + 0.14,
    h: c.h + 0.07,
  };
  const f = boxFaces(slot);
  return (
    <polygon
      points={f.outline}
      fill="none"
      stroke={took ? "var(--iso-hot-left)" : "var(--viz-compare)"}
      strokeWidth={took ? 3 : 2}
      vectorEffect="non-scaling-stroke"
      data-head={took ? "took" : "compare"}
    />
  );
}

function describe(tree: RangeNode[], s: DCState): string {
  const shown = tree.filter((t) => (s.nodes[t.id]?.status ?? "hidden") !== "hidden");
  return `Δέντρο διαίρεσης με ${shown.length} από ${tree.length} διαστήματα ορατά.`;
}
