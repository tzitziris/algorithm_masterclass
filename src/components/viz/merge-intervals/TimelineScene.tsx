"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import { fitCamera, project, toScreen, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/** world units per time unit (along the screen-horizontal diagonal) */
const TU = 0.62;
/** world units per row (toward the viewer) */
const RD = 1.25;
const PLANK_D = 0.62;
const PLANK_H = 0.42;
const FLOOR_H = 0.25;
const S2 = Math.SQRT2;

/** time t, depth d (in rows), height z → world point on the 45° floor */
const W = (t: number, d: number, z: number): Pt =>
  project((t * TU + d * RD) / S2, (-t * TU + d * RD) / S2, z);
const pts = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

const T_FLOOR: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};

export interface Plank {
  key: string;
  /** row (depth); fractional values allowed */
  row: number;
  s: number;
  e: number;
  role: CubeRole;
  label: string;
  dim?: boolean;
}

export interface TimelineProps {
  t0: number;
  t1: number;
  rows: number;
  planks: Plank[];
  /** dashed vertical sweep line at time t across all rows */
  sweep?: { t: number; label: string; tone: "accent" | "danger" | "ink" };
  /** row labels shown at the left end */
  rowLabels?: { row: number; text: string }[];
  testId?: string;
}

function PlankShape({ p }: { p: Plank }) {
  const d0 = p.row + (1 - PLANK_D) / 2;
  const d1 = d0 + PLANK_D;
  const tone = ARR_TONES[p.role];
  const top = pts([
    W(p.s, d0, PLANK_H),
    W(p.e, d0, PLANK_H),
    W(p.e, d1, PLANK_H),
    W(p.s, d1, PLANK_H),
  ]);
  const front = pts([W(p.s, d1, PLANK_H), W(p.e, d1, PLANK_H), W(p.e, d1, 0), W(p.s, d1, 0)]);
  const stroke = {
    stroke: tone.edge,
    strokeWidth: p.role === "plain" ? 1 : 1.5,
    vectorEffect: "non-scaling-stroke" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <g
      className={cn(p.dim && "opacity-40")}
      data-plank={p.key}
      data-role={p.role}
      data-span={`${p.s}-${p.e}`}
      data-row={p.row}
    >
      <polygon points={front} fill={tone.left} {...stroke} />
      <polygon points={top} fill={tone.top} {...stroke} />
    </g>
  );
}

/**
 * TimelineScene: a Gantt chart on the 45° isometric floor — time runs left to
 * right on screen, rows stack toward the viewer, every interval is a plank.
 */
export function TimelineScene({
  t0,
  t1,
  rows,
  planks,
  sweep,
  rowLabels = [],
  testId = "timeline-scene",
}: TimelineProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const corners = [
      W(t0 - 0.6, -0.3, 0),
      W(t1 + 0.6, -0.3, 0),
      W(t1 + 0.6, rows + 0.3, -FLOOR_H),
      W(t0 - 0.6, rows + 0.3, -FLOOR_H),
      W(t0 - 0.6, -0.3, 1.6),
      W(t1 + 0.6, -0.3, 1.6),
    ];
    const xs = corners.map((c) => c.x);
    const ys = corners.map((c) => c.y);
    return fitCamera(
      {
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minY: Math.min(...ys),
        maxY: Math.max(...ys),
      },
      w,
      h,
      { top: 60, right: narrow ? 16 : 40, bottom: narrow ? 70 : 84, left: narrow ? 50 : 110 },
      90,
    );
  }, [size.width, size.height, t0, t1, rows, narrow]);

  const fa = t0 - 0.6;
  const fb = t1 + 0.6;
  const floorTop = pts([
    W(fa, -0.3, 0),
    W(fb, -0.3, 0),
    W(fb, rows + 0.3, 0),
    W(fa, rows + 0.3, 0),
  ]);
  const floorFront = pts([
    W(fa, rows + 0.3, 0),
    W(fb, rows + 0.3, 0),
    W(fb, rows + 0.3, -FLOOR_H),
    W(fa, rows + 0.3, -FLOOR_H),
  ]);
  const ticks = Array.from({ length: t1 - t0 + 1 }, (_, i) => t0 + i);
  // painter's order: back rows first
  const sorted = [...planks].sort((a, b) => a.row - b.row);

  return (
    <div ref={ref} className="absolute inset-0" data-testid={testId}>
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Χρονικός άξονας ${t0} έως ${t1} με ${planks.length} διαστήματα.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <polygon
                points={floorFront}
                fill={T_FLOOR.left}
                stroke={T_FLOOR.edge}
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
              <polygon
                points={floorTop}
                fill={T_FLOOR.top}
                stroke={T_FLOOR.edge}
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
              {/* time grid */}
              {ticks.map((t) => (
                <polyline
                  key={`g${t}`}
                  points={pts([W(t, -0.3, 0), W(t, rows + 0.3, 0)])}
                  fill="none"
                  stroke="var(--iso-ghost)"
                  strokeOpacity={t % 5 === 0 ? 0.7 : 0.3}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {/* row separators */}
              {Array.from({ length: rows + 1 }, (_, r) => (
                <polyline
                  key={`r${r}`}
                  points={pts([W(fa, r, 0), W(fb, r, 0)])}
                  fill="none"
                  stroke="var(--iso-ghost)"
                  strokeOpacity={0.25}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {sweep && (
                <polyline
                  points={pts([W(sweep.t, -0.3, 0.02), W(sweep.t, rows + 0.3, 0.02)])}
                  fill="none"
                  stroke={sweep.tone === "danger" ? "var(--viz-swap)" : "var(--accent)"}
                  strokeWidth={2.4}
                  strokeDasharray="7 5"
                  vectorEffect="non-scaling-stroke"
                  data-testid="sweep-line"
                />
              )}
              {sorted.map((p) => (
                <PlankShape key={p.key} p={p} />
              ))}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {ticks
              .filter((t) => !narrow || t % 2 === 0)
              .map((t) => {
                const p = toScreen(
                  cam,
                  (t * TU + (rows + 0.3) * RD) / S2,
                  (-t * TU + (rows + 0.3) * RD) / S2,
                  -FLOOR_H,
                );
                return (
                  <div
                    key={`tk${t}`}
                    className="text-muted absolute font-mono text-[11px] tabular-nums"
                    style={{ left: p.x, top: p.y + 4, transform: "translateX(-50%)" }}
                  >
                    {t}
                  </div>
                );
              })}
            {planks.map((p) => {
              const c = toScreen(
                cam,
                (((p.s + p.e) / 2) * TU + (p.row + 0.5) * RD) / S2,
                (-((p.s + p.e) / 2) * TU + (p.row + 0.5) * RD) / S2,
                PLANK_H,
              );
              return (
                <div
                  key={`l${p.key}`}
                  className={cn(
                    "absolute rounded px-1 font-mono text-[11.5px] font-semibold whitespace-nowrap",
                    p.role === "plain" ? "text-[var(--iso-slab-left)]" : "text-white",
                    p.dim && "opacity-40",
                  )}
                  style={{ left: c.x, top: c.y, transform: "translate(-50%, -50%)" }}
                  data-testid={`plank-label-${p.key}`}
                >
                  {narrow ? p.label.split(" ")[0] : p.label}
                </div>
              );
            })}
            {!narrow &&
              rowLabels.map((rl) => {
                const p = toScreen(
                  cam,
                  (fa * TU + (rl.row + 0.5) * RD) / S2,
                  (-fa * TU + (rl.row + 0.5) * RD) / S2,
                  0,
                );
                return (
                  <StageLabel
                    key={`rl${rl.row}`}
                    x={p.x}
                    y={p.y}
                    side="left"
                    leader={12}
                    tone="muted"
                    className="text-[11.5px]"
                  >
                    {rl.text}
                  </StageLabel>
                );
              })}
            {sweep && (
              <StageLabel
                x={
                  toScreen(cam, (sweep.t * TU - 0.3 * RD) / S2, (-sweep.t * TU - 0.3 * RD) / S2, 0)
                    .x
                }
                y={
                  toScreen(cam, (sweep.t * TU - 0.3 * RD) / S2, (-sweep.t * TU - 0.3 * RD) / S2, 0)
                    .y
                }
                side="up"
                leader={26}
                tone={sweep.tone}
                className="font-mono text-[12px]"
                testId="sweep-chip"
              >
                {sweep.label}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
