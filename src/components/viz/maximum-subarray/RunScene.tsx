"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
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
const H = 0.5;
const D = 1 + 2 * PAD;
const CUBE = 0.7;
const VAL_H = 0.62;
const COL = 0.62;
const BACK_Y = -D - 0.9;
const MAX_COL_H = 3.0;

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_PIT: IsoTone = {
  top: "var(--viz-swap)",
  left: "#a3263a",
  right: "#8a1f31",
  edge: "var(--iso-edge)",
};
const T_EMPTY: IsoTone = {
  top: "transparent",
  left: "transparent",
  right: "transparent",
  edge: "var(--iso-ghost)",
};

export interface RunColumn {
  /** column position (−1 allowed for a leading column) */
  at: number;
  /** height in value units (≥ 0); undefined = not computed yet */
  value?: number;
  role: CubeRole;
  label?: string;
  /** green slice from `sliceFrom` (value units) up to `value` */
  sliceFrom?: number;
  /** a run that went into debt: red pit */
  pit?: boolean;
}

export interface RunSceneProps {
  values: readonly number[];
  roles: CubeRole[];
  columns: RunColumn[];
  /** value units of the tallest column the scene must fit */
  maxValue: number;
  /** dashed level across the back row (value units), between two positions */
  level?: { value: number; from: number; to: number };
  /** stretch outlined on the front row */
  range?: [number, number];
  backLabel: string;
  chip?: { text: string; tone: "ink" | "accent" | "danger" | "hot" };
  testId?: string;
}

const cellX = (k: number) => PAD + 1 + k;

/**
 * RunScene: values in front (sign shown by tone), a row of columns behind —
 * the best run ending at each cell (Kadane) or a prefix staircase (rise view).
 */
export function RunScene({
  values,
  roles,
  columns,
  maxValue,
  level,
  range,
  backLabel,
  chip,
  testId = "run-scene",
}: RunSceneProps) {
  const n = values.length;
  const u = MAX_COL_H / Math.max(1, maxValue);
  const minAt = Math.min(0, ...columns.map((c) => c.at));
  const front: Box = { x: PAD + 1, y: 0, z: 0, w: n + 2 * PAD - 0.3, d: D, h: H };
  const back: Box = { x: cellX(minAt) - PAD, y: BACK_Y, z: 0, w: n - minAt + 2 * PAD, d: D, h: H };

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    return fitCamera(
      boundsOf([front, back, { ...back, h: H + MAX_COL_H + 0.8 }]),
      w,
      h,
      { top: 50, right: narrow ? 16 : 60, bottom: narrow ? 90 : 84, left: narrow ? 16 : 100 },
      90,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, n, minAt, narrow]);

  const colBox = (k: number, z0: number, z1: number): Box => ({
    x: cellX(k) + (1 - COL) / 2,
    y: BACK_Y + PAD + (1 - COL) / 2,
    z: H + z0,
    w: COL,
    d: COL,
    h: Math.max(0.001, z1 - z0),
  });

  return (
    <div ref={ref} className="absolute inset-0" data-testid={testId}>
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Τιμές [${values.join(", ")}].`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <IsoBlock box={back} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {columns.map((c) => (
                <text
                  key={`b${c.at}`}
                  transform={faceTextMatrix(
                    "left",
                    cellX(c.at) + (c.at < 0 ? 0.3 : 0.4),
                    BACK_Y + D,
                    0.13,
                  )}
                  fontSize={0.27}
                  fontWeight={700}
                  fill="#eef0f5"
                  style={{ fontFamily: "var(--font-mono)" }}
                  aria-hidden
                >
                  {c.at}
                </text>
              ))}
              {columns.map((c) => {
                if (c.value === undefined)
                  return (
                    <IsoBlock key={`c${c.at}`} box={colBox(c.at, 0, 0.04)} tone={T_EMPTY} dashed />
                  );
                if (c.pit)
                  return (
                    <g key={`c${c.at}`} data-col={c.at} data-role="pit">
                      <IsoBlock box={colBox(c.at, 0, 0.08)} tone={T_PIT} strokeWidth={1.4} />
                    </g>
                  );
                const h = c.value * u;
                return (
                  <g key={`c${c.at}`} data-col={c.at} data-value={c.value} data-role={c.role}>
                    {c.sliceFrom !== undefined ? (
                      <>
                        <IsoBlock
                          box={colBox(c.at, 0, c.sliceFrom * u)}
                          tone={ARR_TONES.scanned}
                          className="opacity-60"
                        />
                        <IsoBlock
                          box={colBox(c.at, c.sliceFrom * u, h)}
                          tone={ARR_TONES.found}
                          strokeWidth={1.6}
                        />
                      </>
                    ) : (
                      <IsoBlock
                        box={colBox(c.at, 0, Math.max(h, 0.05))}
                        tone={ARR_TONES[c.role]}
                        rightPattern={c.role === "plain" ? "iso-cube-hatch" : undefined}
                        strokeWidth={c.role === "plain" ? 1 : 1.4}
                      />
                    )}
                  </g>
                );
              })}
              {level && (
                <polyline
                  points={[
                    project(cellX(level.from) + 0.5, BACK_Y + PAD + 0.5, H + level.value * u),
                    project(cellX(level.to) + 1, BACK_Y + PAD + 0.5, H + level.value * u),
                  ]
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ")}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  vectorEffect="non-scaling-stroke"
                  data-testid="level-line"
                />
              )}
              <IsoBlock box={front} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {range && (
                <polygon
                  points={[
                    project(cellX(range[0]) + 0.04, PAD - 0.04, H),
                    project(cellX(range[1]) + 0.96, PAD - 0.04, H),
                    project(cellX(range[1]) + 0.96, PAD + 1.04, H),
                    project(cellX(range[0]) + 0.04, PAD + 1.04, H),
                  ]
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ")}
                  fill="var(--viz-done)"
                  fillOpacity={0.2}
                  stroke="var(--viz-done)"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                  data-testid="best-footprint"
                />
              )}
              {values.map((v, k) => {
                const role = roles[k] ?? "plain";
                const box: Box = {
                  x: cellX(k) + (1 - CUBE) / 2,
                  y: PAD + (1 - CUBE) / 2,
                  z: H,
                  w: CUBE,
                  d: CUBE,
                  h: VAL_H,
                };
                const dark = ["move", "compare", "found", "over", "read"].includes(role);
                const label = v < 0 ? `−${-v}` : String(v);
                return (
                  <g
                    key={`v${k}`}
                    data-index={k}
                    data-value={v}
                    data-role={role}
                    className={cn(role === "scanned" && "opacity-50")}
                  >
                    <IsoBlock
                      box={box}
                      tone={ARR_TONES[role]}
                      rightPattern={
                        role === "plain" || role === "scanned" ? "iso-cube-hatch" : undefined
                      }
                      strokeWidth={role === "plain" ? 1 : 1.4}
                    />
                    <text
                      transform={faceTextMatrix("left", box.x + 0.06, box.y + box.d, box.z + 0.16)}
                      fontSize={label.length > 2 ? 0.3 : 0.36}
                      fontWeight={700}
                      fill={dark ? "#ffffff" : v < 0 ? "var(--viz-swap)" : "var(--iso-slab-left)"}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
              {values.map((_, k) => (
                <text
                  key={`f${k}`}
                  transform={faceTextMatrix("left", cellX(k) + 0.4, D, 0.13)}
                  fontSize={0.27}
                  fontWeight={700}
                  fill="#eef0f5"
                  style={{ fontFamily: "var(--font-mono)" }}
                  aria-hidden
                >
                  {k}
                </text>
              ))}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {columns.map((c) => {
              if (c.value === undefined || !c.label) return null;
              const p = toScreen(
                cam,
                cellX(c.at) + 0.5,
                BACK_Y + PAD + 0.5,
                H + (c.pit ? 0.08 : c.value * u),
              );
              const hot = c.role !== "plain" || c.pit;
              return (
                <StageLabel
                  key={`l${c.at}`}
                  x={p.x}
                  y={p.y}
                  side="up"
                  leader={8}
                  tone={c.pit ? "danger" : hot ? "ink" : "muted"}
                  className={cn("px-1.5 py-0 font-mono", hot ? "text-[12px]" : "text-[11px]")}
                  testId={`col-${c.at}`}
                >
                  {c.label}
                </StageLabel>
              );
            })}
            {!narrow && (
              <>
                <StageLabel
                  x={toScreen(cam, cellX(minAt) - PAD, BACK_Y + D / 2, H / 2).x}
                  y={toScreen(cam, cellX(minAt) - PAD, BACK_Y + D / 2, H / 2).y}
                  side="left"
                  leader={14}
                  tone="muted"
                  className="text-[11.5px]"
                >
                  {backLabel}
                </StageLabel>
                <StageLabel
                  x={toScreen(cam, PAD + 1, D / 2, H / 2).x}
                  y={toScreen(cam, PAD + 1, D / 2, H / 2).y}
                  side="left"
                  leader={14}
                  tone="muted"
                  className="text-[11.5px]"
                >
                  τιμές
                </StageLabel>
              </>
            )}
            {chip && (
              <StageLabel
                x={narrow ? size.width / 2 : toScreen(cam, cellX(n / 2), D, 0).x}
                y={toScreen(cam, cellX(n / 2), D, 0).y}
                side="down"
                leader={40}
                tone={chip.tone}
                className="font-mono"
                testId="run-chip"
              >
                {chip.text}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
