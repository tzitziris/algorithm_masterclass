"use client";

import { memo, useMemo } from "react";
import { IsoBlock, IsoSocket, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import { addrOf, BASE, CELL_BYTES, type ArrState } from "@/lib/algorithms/arrays/array";
import {
  boundsOf,
  faceTextMatrix,
  fitCamera,
  project,
  toScreen,
  type Box,
  type Camera,
} from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

const PAD = 0.3;
const H = 0.8;
const CUBE = 0.74;
const LIFT = 0.42;
/** cells of "someone else's" memory drawn right after the array */
const NEIGHBOUR = 1;

export type CubeRole =
  "plain" | "read" | "write" | "move" | "moved" | "compare" | "found" | "scanned" | "over";

const tone = (top: string, left: string, right: string): IsoTone => ({
  top,
  left,
  right,
  edge: "var(--iso-edge)",
});
export const ARR_TONES: Record<CubeRole, IsoTone> = {
  plain: tone("var(--iso-cube-top)", "var(--iso-cube-left)", "var(--iso-cube-right)"),
  scanned: tone("var(--iso-cube-top)", "var(--iso-cube-left)", "var(--iso-cube-right)"),
  read: tone("var(--viz-active)", "var(--iso-done-left)", "var(--iso-done-right)"),
  write: tone("var(--iso-hot-top)", "var(--iso-hot-left)", "var(--iso-hot-right)"),
  move: tone("var(--viz-visited)", "#6a43b8", "#57379a"),
  moved: tone("#cdbcf7", "#9d84e6", "#8a6fd8"),
  compare: tone("var(--viz-compare)", "#b9770b", "#9c6305"),
  found: tone("var(--viz-done)", "#23803f", "#1c6a34"),
  over: tone("var(--viz-swap)", "#a3263a", "#8a1f31"),
};
const DARK_TEXT: CubeRole[] = ["move", "compare", "found", "over", "read"];

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_FOREIGN: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-ghost)",
  right: "var(--iso-ghost)",
  edge: "var(--iso-edge)",
};

const cellX = (k: number) => PAD + k;
/** a cube at cell 0, moved to its cell with a translate (so slides animate) */
const CUBE0: Box = {
  x: cellX(0) + (1 - CUBE) / 2,
  y: PAD + (1 - CUBE) / 2,
  z: H,
  w: CUBE,
  d: CUBE,
  h: CUBE,
};
const offset = (k: number, lift = 0) => project(k, 0, lift);

interface Props {
  state: ArrState;
  /** show the address arc from the array's start (read step) */
  showJump?: boolean;
  /** value that does not fit (overflow attempt) */
  overflowValue?: number;
  /** key that changes on every micro-step */
  tick?: string;
  testId?: string;
}

const ValueCube = memo(function ValueCube({
  k,
  value,
  role,
  lift,
}: {
  k: number;
  value: number;
  role: CubeRole;
  lift: number;
}) {
  const o = offset(k, lift);
  const label = String(value);
  const fs = label.length > 3 ? 0.26 : label.length > 2 ? 0.32 : 0.42;
  return (
    <g
      className={cn("arr-slide", role === "scanned" && "iso-dim")}
      style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
      data-value={value}
      data-index={k}
      data-role={role}
    >
      <IsoBlock
        box={CUBE0}
        tone={ARR_TONES[role]}
        rightPattern={role === "plain" || role === "scanned" ? "iso-cube-hatch" : undefined}
        strokeWidth={role === "plain" || role === "scanned" ? 1 : 1.4}
      />
      <text
        transform={faceTextMatrix("left", CUBE0.x + 0.08, CUBE0.y + CUBE0.d, CUBE0.z + 0.26)}
        fontSize={fs}
        fontWeight={700}
        fill={DARK_TEXT.includes(role) ? "#ffffff" : "var(--iso-slab-left)"}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </text>
    </g>
  );
});

/**
 * ArrayShelf: an array as one isometric block of equal cells. The front face
 * carries each index and its memory address; value cubes slide between cells
 * on shifts; the block right after the array is someone else's memory.
 */
export function ArrayShelf({
  state,
  showJump,
  overflowValue,
  tick = "",
  testId = "array-shelf",
}: Props) {
  const cap = state.cells.length;
  const slab: Box = { x: 0, y: 0, z: 0, w: cap + 2 * PAD, d: 1 + 2 * PAD, h: H };
  const foreign: Box = { x: slab.w, y: 0, z: 0, w: NEIGHBOUR + PAD, d: slab.d, h: H };

  const [ref, size] = useElementSize<HTMLDivElement>();
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const narrow = w < 560;
    const boxes = [slab, foreign, { ...slab, h: H + CUBE + LIFT + 0.8 }];
    return fitCamera(
      boundsOf(boxes),
      w,
      h,
      {
        top: h < 480 ? 36 : 56,
        right: narrow ? 44 : 30,
        bottom: narrow ? 96 : 76,
        left: narrow ? 86 : 84,
      },
      100,
    );
    // geometry depends only on capacity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, cap]);

  const f = state.focus;
  const roleOf = (k: number): CubeRole => {
    if (f.move?.to === k) return "move";
    if (f.found === k) return "found";
    if (f.compare === k) return "compare";
    if (f.write === k) return "write";
    if (f.read === k) return "read";
    if (f.scanned?.includes(k)) return "scanned";
    if (f.shifted?.includes(k)) return "moved";
    return "plain";
  };

  // stable keys: value + occurrence (shifts preserve the order of equal values)
  const seen = new Map<number, number>();
  const cubes = state.cells.flatMap((v, k) => {
    if (v === null) return [];
    const n = seen.get(v) ?? 0;
    seen.set(v, n + 1);
    return [{ k, v, key: `${v}#${n}` }];
  });

  const top = (k: number, filled = true) =>
    toScreen(cam, cellX(k) + 0.5, PAD + 0.5, H + (filled ? CUBE : 0));
  const front = (k: number) => toScreen(cam, cellX(k) + 0.5, slab.d, 0);

  // jump arc: from the start of the block (address BASE) to the cell read
  const jumpTo = f.addr;
  const jump =
    showJump && jumpTo !== undefined
      ? (() => {
          const a = project(0, slab.d / 2, H / 2);
          const b = project(cellX(jumpTo) + 0.5, PAD + 0.5, H + CUBE);
          const cx = (a.x + b.x) / 2;
          const cy = Math.min(a.y, b.y) - 1.2 - 0.1 * jumpTo;
          return { d: `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`, a, b, cx, cy };
        })()
      : undefined;

  // move arc for the cube sliding in this micro-step
  const mv = f.move;
  const moveArc = mv
    ? (() => {
        const a = project(cellX(mv.from) + 0.5, PAD + 0.5, H + CUBE);
        const b = project(cellX(mv.to) + 0.5, PAD + 0.5, H + CUBE + LIFT);
        const cx = (a.x + b.x) / 2;
        const cy = Math.min(a.y, b.y) - 0.5;
        return { d: `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`, b, cx, cy };
      })()
    : undefined;

  const head = (to: { x: number; y: number }, cx: number, cy: number) => {
    const dx = to.x - cx;
    const dy = to.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const hs = 11 / cam.s;
    return `${to.x},${to.y} ${to.x - ux * hs - uy * hs * 0.55},${to.y - uy * hs + ux * hs * 0.55} ${to.x - ux * hs + uy * hs * 0.55},${to.y - uy * hs - ux * hs * 0.55}`;
  };

  const sizeX = toScreen(cam, cellX(state.size), slab.d, 0);
  const startPt = toScreen(cam, 0, slab.d / 2, H / 2);
  const foreignTop = toScreen(cam, slab.w + 0.5 + PAD / 2, PAD + 0.5, H);
  const removedAt = f.cleared;

  return (
    <div ref={ref} className="absolute inset-0" data-testid={testId} data-size={state.size}>
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={describe(state)}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {/* the array's block and the neighbour's block, touching: memory is contiguous */}
              <IsoBlock box={slab} tone={T_SLAB} strokeWidth={1.2} />
              <g data-testid="neighbour" data-overflow={f.overflow ? "true" : undefined}>
                <IsoBlock
                  box={foreign}
                  tone={f.overflow ? ARR_TONES.over : T_FOREIGN}
                  rightPattern="iso-hatch"
                  strokeWidth={f.overflow ? 1.6 : 1}
                  className={cn(!f.overflow && "opacity-70")}
                />
                {Array.from({ length: NEIGHBOUR }, (_, j) => (
                  <IsoBlock
                    key={j}
                    box={{
                      x: foreign.x + j + 0.15 + (1 - CUBE) / 2,
                      y: PAD + (1 - CUBE) / 2,
                      z: H,
                      w: CUBE,
                      d: CUBE,
                      h: CUBE * 0.7,
                    }}
                    tone={T_FOREIGN}
                    rightPattern="iso-hatch"
                    className="opacity-70"
                  />
                ))}
              </g>
              {state.cells.map((_, k) => (
                <g key={`c${k}`} aria-hidden>
                  <text
                    transform={faceTextMatrix("left", cellX(k) + 0.39, slab.d, 0.36)}
                    fontSize={0.34}
                    fontWeight={700}
                    fill="#eef0f5"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {k}
                  </text>
                  <text
                    transform={faceTextMatrix("left", cellX(k) + 0.29, slab.d, 0.1)}
                    fontSize={0.18}
                    fontWeight={500}
                    fill="#eef0f5"
                    opacity={0.7}
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    @{addrOf(k)}
                  </text>
                  <IsoSocket
                    box={{ x: cellX(k) + 0.07, y: PAD + 0.07, z: H, w: 0.86, d: 0.86, h: 0 }}
                    stroke={removedAt === k ? "var(--viz-swap)" : "var(--iso-ghost)"}
                  />
                </g>
              ))}
              <text
                transform={faceTextMatrix("left", foreign.x + 0.29, slab.d, 0.1)}
                fontSize={0.18}
                fontWeight={500}
                fill="var(--muted)"
                opacity={0.7}
                style={{ fontFamily: "var(--font-mono)" }}
                aria-hidden
              >
                @{addrOf(cap)}
              </text>
              {/* size boundary: the first free cell starts here */}
              {state.size < cap && (
                <polyline
                  points={[
                    project(cellX(state.size), 0.06, H),
                    project(cellX(state.size), slab.d - 0.06, H),
                  ]
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ")}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  vectorEffect="non-scaling-stroke"
                  data-testid="size-line"
                />
              )}
              {removedAt !== undefined && state.cells[removedAt] === null && (
                <IsoSocket
                  box={{ x: cellX(removedAt) + 0.03, y: PAD + 0.03, z: H, w: 0.94, d: 0.94, h: 0 }}
                  stroke="var(--viz-swap)"
                />
              )}
              {cubes.map(({ k, v, key }) => {
                const role = roleOf(k);
                return (
                  <ValueCube
                    key={key}
                    k={k}
                    value={v}
                    role={role}
                    lift={role === "move" ? LIFT : 0}
                  />
                );
              })}
              {f.overflow && overflowValue !== undefined && (
                <g className="pulse-soft" data-testid="overflow-cube">
                  <IsoBlock
                    box={{
                      ...CUBE0,
                      x: foreign.x + 0.15 + (1 - CUBE) / 2,
                      z: H + CUBE * 0.7 + 0.35,
                    }}
                    tone={{
                      ...ARR_TONES.over,
                      top: "transparent",
                      left: "transparent",
                      right: "transparent",
                      edge: "var(--viz-swap)",
                    }}
                    dashed
                    strokeWidth={2}
                  />
                </g>
              )}
              {jump && (
                <g key={`j${tick}`} data-testid="jump-arc">
                  <path
                    d={jump.d}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={2.4}
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                  />
                  <polygon points={head(jump.b, jump.cx, jump.cy)} fill="var(--accent)" />
                  <circle cx={jump.a.x} cy={jump.a.y} r={4 / cam.s} fill="var(--accent)" />
                </g>
              )}
              {moveArc && (
                <g key={`m${tick}`}>
                  <path
                    d={moveArc.d}
                    fill="none"
                    stroke="var(--viz-visited)"
                    strokeWidth={2}
                    strokeDasharray="6 5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <StageLabel
              x={startPt.x}
              y={startPt.y}
              side="left"
              leader={18}
              tone="ink"
              className="font-mono"
              testId="base-tag"
            >
              a → @{BASE}
            </StageLabel>
            <StageLabel
              x={foreignTop.x}
              y={foreignTop.y - CUBE * 0.7 * cam.s * 0.9}
              side="up"
              leader={f.overflow ? 112 : 24}
              shift={f.overflow ? (size.width < 560 ? -90 : 56) : size.width < 560 ? -28 : 0}
              tone={f.overflow ? "danger" : "muted"}
              className="text-[12px]"
              testId="neighbour-tag"
            >
              {f.overflow
                ? `@${addrOf(cap)}: άλλα δεδομένα · το ${overflowValue} δεν χωρά`
                : "άλλα δεδομένα"}
            </StageLabel>
            <StageLabel
              x={sizeX.x}
              y={sizeX.y}
              side="down"
              leader={20}
              tone={state.size === cap ? "danger" : "accent"}
              className="font-mono text-[12px]"
              testId="size-tag"
            >
              size = {state.size}
              {state.size === cap ? " · γεμάτος" : ""}
            </StageLabel>
            {f.addr !== undefined && (
              <StageLabel
                x={top(f.addr).x}
                y={top(f.addr).y}
                side="up"
                leader={f.read !== undefined ? 30 : 64}
                tone={f.read !== undefined ? "hot" : "accent"}
                className="font-mono"
                testId="addr-chip"
              >
                {f.read !== undefined
                  ? `a[${f.addr}] = ${state.result}`
                  : `${BASE} + ${f.addr}×${CELL_BYTES} = ${addrOf(f.addr)}`}
              </StageLabel>
            )}
            {f.compare !== undefined && (
              <StageLabel
                x={top(f.compare).x}
                y={top(f.compare).y}
                side="up"
                leader={30}
                tone={f.found === f.compare ? "accent" : "ink"}
                className="font-mono"
                testId="compare-chip"
              >
                {f.found === f.compare ? `✓ θέση ${f.found}` : `${state.cells[f.compare]} ≠ x`}
              </StageLabel>
            )}
            {state.result === -1 && f.compare === undefined && (
              <StageLabel
                x={front(state.size - 1).x}
                y={top(state.size - 1).y}
                side="up"
                leader={30}
                tone="danger"
                className="font-mono"
                testId="missing-chip"
              >
                δεν υπάρχει → -1
              </StageLabel>
            )}
            {removedAt !== undefined &&
              f.move === undefined &&
              state.result !== undefined &&
              f.shifted === undefined && (
                <StageLabel
                  x={top(removedAt, false).x}
                  y={top(removedAt, false).y}
                  side="up"
                  leader={48}
                  tone="danger"
                  className="font-mono"
                  testId="removed-chip"
                >
                  βγήκε το {state.result} · τρύπα
                </StageLabel>
              )}
            {f.write !== undefined && (
              <StageLabel
                x={top(f.write).x}
                y={top(f.write).y}
                side="up"
                leader={30}
                tone="hot"
                className="font-mono"
                testId="write-chip"
              >
                a[{f.write}] ← {state.cells[f.write]}
              </StageLabel>
            )}
            {mv && moveArc && (
              <StageLabel
                x={top(mv.to).x}
                y={top(mv.to).y - LIFT * cam.s}
                side="up"
                leader={22}
                tone="ink"
                className="font-mono"
                testId="move-chip"
              >
                a[{mv.to}] ← a[{mv.from}]
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function describe(s: ArrState): string {
  const used = s.cells.filter((c) => c !== null);
  return `Πίνακας ${s.cells.length} κελιών από τη διεύθυνση ${BASE}, size ${s.size}: [${used.join(", ")}].`;
}
