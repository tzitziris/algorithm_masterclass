"use client";

import { memo, useMemo } from "react";
import { IsoBlock, IsoSocket, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import { CELLS, indexOf, type Cell, type MemState } from "@/lib/algorithms/memory/machine";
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
const H = 0.7;
const CUBE = 0.76;
const SLAB: Box = { x: 0, y: 0, z: 0, w: CELLS + 2 * PAD, d: 1 + 2 * PAD, h: H };

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_INT: IsoTone = {
  top: "var(--iso-cube-top)",
  left: "var(--iso-cube-left)",
  right: "var(--iso-cube-right)",
  edge: "var(--iso-edge)",
};
const T_REF: IsoTone = {
  top: "var(--iso-done-top)",
  left: "var(--iso-done-left)",
  right: "var(--iso-done-right)",
  edge: "var(--iso-edge)",
};
const T_NULL: IsoTone = {
  top: "transparent",
  left: "transparent",
  right: "transparent",
  edge: "var(--iso-ghost)",
};
const T_READ: IsoTone = {
  top: "var(--viz-active)",
  left: "var(--iso-done-left)",
  right: "var(--iso-done-right)",
  edge: "var(--iso-edge)",
};
const T_WRITE: IsoTone = {
  top: "var(--iso-hot-top)",
  left: "var(--iso-hot-left)",
  right: "var(--iso-hot-right)",
  edge: "var(--iso-edge)",
};
const T_ERROR: IsoTone = {
  top: "var(--viz-swap)",
  left: "#a3263a",
  right: "#8a1f31",
  edge: "var(--iso-edge)",
};

const cellX = (k: number) => PAD + k;
const cubeBox = (k: number): Box => ({
  x: cellX(k) + (1 - CUBE) / 2,
  y: PAD + (1 - CUBE) / 2,
  z: H,
  w: CUBE,
  d: CUBE,
  h: CUBE,
});
const topCenter = (k: number, filled: boolean) =>
  project(cellX(k) + 0.5, PAD + 0.5, H + (filled ? CUBE : 0));

interface Props {
  state: MemState;
  /** cells changed by the current lesson step (soft outline when idle) */
  changed?: number[];
  /** key that changes on every micro-step (restarts the hop animation) */
  tick?: string;
}

const CellCube = memo(function CellCube({
  k,
  cell,
  tone,
  thin,
}: {
  k: number;
  cell: Cell;
  tone: IsoTone;
  thin: boolean;
}) {
  const b = cubeBox(k);
  const label = cell.kind === "null" ? "null" : String(cell.value);
  const fs = cell.kind === "null" ? 0.26 : label.length > 2 ? 0.33 : 0.44;
  return (
    <g className="iso-enter" data-cell={cell.addr} data-kind={cell.kind}>
      <IsoBlock
        box={b}
        tone={tone}
        rightPattern={cell.kind === "int" && tone === T_INT ? "iso-cube-hatch" : undefined}
        strokeWidth={thin ? 0.6 : 1}
        dashed={cell.kind === "null"}
      />
      <text
        transform={faceTextMatrix("left", b.x + 0.08, b.y + b.d, b.z + 0.24)}
        fontSize={fs}
        fontWeight={700}
        fill={cell.kind === "null" ? "var(--muted)" : "var(--iso-slab-left)"}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </text>
    </g>
  );
});

/** Quadratic arc between two projected points, rising above both. */
function arc(from: { x: number; y: number }, to: { x: number; y: number }, lift: number) {
  const cx = (from.x + to.x) / 2;
  const cy = Math.min(from.y, to.y) - lift;
  return { d: `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`, cx, cy };
}

/**
 * MemoryBoard: an isometric row of memory cells (addresses on the front face),
 * cubes for stored values (white = int, blue = address, dashed = null), pointer
 * arrows from each reference to the cell it points at, and live highlights for
 * the current micro-step (read, write, hop, address computation, error).
 */
export function MemoryBoard({ state, changed = [], tick = "" }: Props) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const narrow = w < 560;
    // include room for arrows arching above the cubes
    const boxes = [SLAB, { ...SLAB, h: H + CUBE + 1.5 }];
    const compact = h < 480;
    return fitCamera(
      boundsOf(boxes),
      w,
      h,
      {
        top: compact ? 24 : 60,
        right: narrow ? 12 : 24,
        bottom: narrow ? 112 : compact ? 64 : 92,
        left: narrow ? 12 : 24,
      },
      96,
    );
  }, [size.width, size.height]);

  const f = state.focus;
  const thin = cam.s < 36;
  const toneOf = (c: Cell): IsoTone => {
    if (f.error?.at === c.addr) return T_ERROR;
    if (f.write?.includes(c.addr)) return T_WRITE;
    if (f.read?.includes(c.addr)) return T_READ;
    return c.kind === "int" ? T_INT : c.kind === "ref" ? T_REF : T_NULL;
  };

  const arrows = state.cells
    .map((c, k) => ({ c, k }))
    .filter(({ c }) => c.kind === "ref" && c.value !== null)
    .map(({ c, k }) => {
      const tk = indexOf(c.value!);
      const from = topCenter(k, true);
      const to = topCenter(tk, state.cells[tk]?.kind !== "empty");
      const a = arc(from, to, 0.7 + 0.16 * Math.abs(tk - k));
      // arrowhead along the tangent at the end (from control point to target)
      const dx = to.x - a.cx;
      const dy = to.y - a.cy;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const hs = 11 / cam.s;
      const head = `${to.x},${to.y} ${to.x - ux * hs - uy * hs * 0.55},${to.y - uy * hs + ux * hs * 0.55} ${to.x - ux * hs + uy * hs * 0.55},${to.y - uy * hs - ux * hs * 0.55}`;
      const hopping = f.hop?.from === c.addr;
      const fresh = f.write?.includes(c.addr);
      return { key: `${c.addr}->${c.value}`, d: a.d, head, from, hopping, fresh };
    });

  const nameTags = state.cells
    .map((c, k) => ({ c, k }))
    .filter(({ c }) => c.owner)
    .map(({ c, k }) => ({ k, c, p: toScreen(cam, cellX(k) + 0.5, SLAB.d, 0) }));

  const chipAt = (addr: number) => {
    const k = indexOf(addr);
    const filled = state.cells[k]?.kind !== "empty";
    return toScreen(cam, cellX(k) + 0.5, PAD + 0.5, H + (filled ? CUBE : 0));
  };
  const readLast = f.read && f.read.length === 1 ? f.read[0] : undefined;

  return (
    <div ref={ref} className="absolute inset-0" data-testid="memory-board">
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
              <IsoBlock box={SLAB} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {state.cells.map((c, k) => (
                <g key={`a${k}`}>
                  <text
                    transform={faceTextMatrix("left", cellX(k) + 0.2, SLAB.d, H * 0.3)}
                    fontSize={0.26}
                    fontWeight={600}
                    fill="var(--iso-slab-top)"
                    style={{ fontFamily: "var(--font-mono)" }}
                    aria-hidden
                  >
                    {c.addr}
                  </text>
                  <IsoSocket
                    box={{ x: cellX(k) + 0.07, y: PAD + 0.07, z: H, w: 0.86, d: 0.86, h: 0 }}
                    stroke="var(--iso-ghost)"
                  />
                </g>
              ))}
              {changed.map((addr) => {
                const b = cubeBox(indexOf(addr));
                const p = [
                  project(b.x - 0.06, b.y - 0.06, H),
                  project(b.x + b.w + 0.06, b.y - 0.06, H),
                  project(b.x + b.w + 0.06, b.y + b.d + 0.06, H),
                  project(b.x - 0.06, b.y + b.d + 0.06, H),
                ];
                return (
                  <polygon
                    key={`ch${addr}`}
                    points={p.map((q) => `${q.x},${q.y}`).join(" ")}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    vectorEffect="non-scaling-stroke"
                    className="pulse-soft"
                    data-changed={addr}
                  />
                );
              })}
              {state.cells.map((c, k) =>
                c.kind === "empty" ? null : (
                  <CellCube
                    key={`${c.addr}:${c.kind}:${c.value}`}
                    k={k}
                    cell={c}
                    tone={toneOf(c)}
                    thin={thin}
                  />
                ),
              )}
              {arrows.map((a) => (
                <g key={a.key} data-arrow={a.key}>
                  <circle cx={a.from.x} cy={a.from.y} r={4 / cam.s} fill="var(--chip-bg)" />
                  <path
                    d={a.d}
                    pathLength={1}
                    fill="none"
                    stroke={a.hopping ? "var(--iso-hot-left)" : "var(--accent)"}
                    strokeWidth={a.hopping ? 3 : 2}
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                    className={cn(a.fresh && "draw-in")}
                  />
                  <polygon
                    points={a.head}
                    fill={a.hopping ? "var(--iso-hot-left)" : "var(--accent)"}
                  />
                  {a.hopping && (
                    <circle
                      key={tick}
                      r={6 / cam.s}
                      fill="var(--iso-hot-top)"
                      stroke="var(--iso-edge)"
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    >
                      <animateMotion dur="0.75s" fill="freeze" path={a.d} />
                    </circle>
                  )}
                </g>
              ))}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {nameTags.map(({ k, c, p }) => {
              const isArr = /\[\d+\]$/.test(c.owner!);
              return (
                <StageLabel
                  key={`n${k}`}
                  x={p.x}
                  y={p.y}
                  side="down"
                  leader={isArr ? 14 : 18}
                  tone={isArr ? "muted" : "ink"}
                  className={cn("font-mono", isArr ? "px-1.5 py-0.5 text-[11.5px]" : "text-[13px]")}
                  testId={`tag-${c.owner}`}
                >
                  {c.owner}
                </StageLabel>
              );
            })}
            {f.compute && (
              <StageLabel
                x={chipAt(f.compute.at).x}
                y={chipAt(f.compute.at).y}
                side="up"
                leader={54}
                tone="accent"
                className="font-mono"
                testId="compute-chip"
              >
                {f.compute.text}
              </StageLabel>
            )}
            {f.error && (
              <StageLabel
                x={chipAt(f.error.at).x}
                y={chipAt(f.error.at).y}
                side="up"
                leader={54}
                tone="danger"
                className="font-mono"
                testId="error-chip"
              >
                {f.error.text}
              </StageLabel>
            )}
            {state.result !== undefined && readLast !== undefined && (
              <StageLabel
                x={chipAt(readLast).x}
                y={chipAt(readLast).y}
                side="up"
                leader={40}
                tone="hot"
                className="font-mono"
                testId="result-chip"
              >
                τιμή = {state.result}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function describe(s: MemState): string {
  const used = s.cells.filter((c) => c.kind !== "empty");
  if (used.length === 0) return `Μνήμη ${CELLS} κελιών, όλα κενά.`;
  return `Μνήμη: ${used
    .map(
      (c) =>
        `${c.owner ?? "?"} στο ${c.addr} κρατά ${c.kind === "ref" ? `τη διεύθυνση ${c.value}` : c.kind === "null" ? "null" : c.value}`,
    )
    .join("· ")}.`;
}
