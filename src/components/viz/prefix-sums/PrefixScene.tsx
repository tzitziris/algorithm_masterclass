"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import { before, type PrefixState } from "@/lib/algorithms/prefix-sums/prefix";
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
/** y of the totals row (behind the values row) */
const BACK_Y = -D - 0.9;
const MAX_COL_H = 3.4;

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_EMPTY: IsoTone = {
  top: "transparent",
  left: "transparent",
  right: "transparent",
  edge: "var(--iso-ghost)",
};

/** x of cell k; the totals row has one extra cell at k = −1 (the sentinel 0). */
const cellX = (k: number) => PAD + 1 + k;

interface Props {
  state: PrefixState;
  /** largest total the scene must fit (keeps heights stable across steps) */
  maxTotal: number;
  testId?: string;
}

/**
 * PrefixScene: the values in front, the running totals behind them as a
 * staircase of columns (height ∝ total) with a sentinel 0 at the left. A range
 * question shows as a green slice: the part of column j above column i − 1.
 */
export function PrefixScene({ state, maxTotal, testId = "prefix-scene" }: Props) {
  const n = state.values.length;
  const u = MAX_COL_H / Math.max(1, maxTotal);
  const front: Box = { x: PAD + 1, y: 0, z: 0, w: n + 2 * PAD - 0.3, d: D, h: H };
  const back: Box = { x: 0, y: BACK_Y, z: 0, w: n + 1 + 2 * PAD, d: D, h: H };

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    return fitCamera(
      boundsOf([front, back, { ...back, h: H + MAX_COL_H + 0.9 }]),
      w,
      h,
      { top: 50, right: narrow ? 16 : 60, bottom: narrow ? 90 : 84, left: narrow ? 16 : 90 },
      90,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, n, narrow]);

  const r = state.range;
  const isQuery = r !== undefined && state.totals.length === n && state.added === undefined;
  const bumpOf = (k: number) => state.bumped?.find((b) => b.at === k)?.by ?? 0;
  const valueRole = (k: number): CubeRole => {
    if (state.changed === k) return "write";
    if (state.added?.includes(k)) return "compare";
    if (r && k >= r[0] && k <= r[1])
      return state.current !== undefined || isQuery ? "found" : "read";
    return "plain";
  };
  const colRole = (k: number): CubeRole => {
    if (state.writing === k) return "write";
    if (state.current === k) return "compare";
    if (state.matches?.includes(k)) return "read";
    if (isQuery && state.current === undefined && r && k === r[1]) return "read";
    if (isQuery && state.current === undefined && r && k === r[0] - 1) return "compare";
    return "plain";
  };

  // the slice: column j between before(i) and total[j]
  const slice =
    isQuery && r && state.current === undefined
      ? { j: r[1], lo: before(state.totals, r[0]) * u, hi: state.totals[r[1]] * u }
      : state.current !== undefined && state.matches?.length && r
        ? { j: r[1], lo: before(state.totals, r[0]) * u, hi: state.totals[r[1]] * u }
        : null;
  const level =
    state.level !== undefined
      ? state.level * u
      : isQuery && r && state.current === undefined
        ? before(state.totals, r[0]) * u
        : null;
  const levelFrom = isQuery && r ? r[0] - 1 : -1;
  const levelTo = isQuery && r ? r[1] : (state.current ?? n - 1);

  const colBox = (k: number, z0: number, z1: number): Box => ({
    x: cellX(k) + (1 - COL) / 2,
    y: BACK_Y + PAD + (1 - COL) / 2,
    z: H + z0,
    w: COL,
    d: COL,
    h: Math.max(0.001, z1 - z0),
  });
  const topOf = (k: number) =>
    toScreen(cam, cellX(k) + 0.5, BACK_Y + PAD + 0.5, H + (k < 0 ? 0 : (state.totals[k] ?? 0) * u));

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-totals={state.totals.join(",")}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Τιμές [${state.values.join(", ")}], σύνολα [${state.totals.join(", ")}].`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {/* back row: running totals */}
              <IsoBlock box={back} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {Array.from({ length: n + 1 }, (_, kk) => kk - 1).map((k) => (
                <text
                  key={`b${k}`}
                  transform={faceTextMatrix(
                    "left",
                    cellX(k) + (k < 0 ? 0.32 : 0.4),
                    BACK_Y + D,
                    0.13,
                  )}
                  fontSize={0.27}
                  fontWeight={700}
                  fill="#eef0f5"
                  style={{ fontFamily: "var(--font-mono)" }}
                  aria-hidden
                >
                  {k < 0 ? "−1" : k}
                </text>
              ))}
              {/* sentinel 0 */}
              <IsoBlock box={colBox(-1, 0, 0.06)} tone={ARR_TONES.plain} strokeWidth={1} />
              {Array.from({ length: n }, (_, k) => {
                const t = state.totals[k];
                if (t === undefined)
                  return <IsoBlock key={`c${k}`} box={colBox(k, 0, 0.04)} tone={T_EMPTY} dashed />;
                const bump = bumpOf(k);
                const h = t * u;
                const isSliceCol = slice && slice.j === k;
                return (
                  <g key={`c${k}`} data-col={k} data-total={t} data-role={colRole(k)}>
                    {isSliceCol ? (
                      <>
                        <IsoBlock
                          box={colBox(k, 0, slice!.lo)}
                          tone={ARR_TONES.scanned}
                          strokeWidth={1}
                          className="opacity-60"
                        />
                        <IsoBlock
                          box={colBox(k, slice!.lo, slice!.hi)}
                          tone={ARR_TONES.found}
                          strokeWidth={1.6}
                        />
                      </>
                    ) : bump > 0 ? (
                      <>
                        <IsoBlock
                          box={colBox(k, 0, h - bump * u)}
                          tone={ARR_TONES.plain}
                          strokeWidth={1}
                        />
                        <IsoBlock
                          box={colBox(k, h - bump * u, h)}
                          tone={ARR_TONES.write}
                          strokeWidth={1.4}
                        />
                      </>
                    ) : (
                      <IsoBlock
                        box={colBox(k, 0, h)}
                        tone={ARR_TONES[colRole(k)]}
                        rightPattern={colRole(k) === "plain" ? "iso-cube-hatch" : undefined}
                        strokeWidth={colRole(k) === "plain" ? 1 : 1.4}
                      />
                    )}
                  </g>
                );
              })}
              {level !== null && (
                <polyline
                  points={[
                    project(cellX(levelFrom) + 0.5, BACK_Y + PAD + 0.5, H + level),
                    project(cellX(levelTo) + 1, BACK_Y + PAD + 0.5, H + level),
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
              {/* front row: values */}
              <IsoBlock box={front} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {r && (
                <polygon
                  points={[
                    project(cellX(r[0]) + 0.04, PAD - 0.04, H),
                    project(cellX(r[1]) + 0.96, PAD - 0.04, H),
                    project(cellX(r[1]) + 0.96, PAD + 1.04, H),
                    project(cellX(r[0]) + 0.04, PAD + 1.04, H),
                  ]
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ")}
                  fill="var(--accent)"
                  fillOpacity={0.18}
                  stroke="var(--accent)"
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                  data-testid="range-footprint"
                />
              )}
              {state.values.map((v, k) => {
                const role = valueRole(k);
                const box: Box = {
                  x: cellX(k) + (1 - CUBE) / 2,
                  y: PAD + (1 - CUBE) / 2,
                  z: H,
                  w: CUBE,
                  d: CUBE,
                  h: VAL_H,
                };
                const dark = ["move", "compare", "found", "over", "read"].includes(role);
                return (
                  <g key={`v${k}`} data-index={k} data-value={v} data-role={role}>
                    <IsoBlock
                      box={box}
                      tone={ARR_TONES[role]}
                      rightPattern={role === "plain" ? "iso-cube-hatch" : undefined}
                      strokeWidth={role === "plain" ? 1 : 1.4}
                    />
                    <text
                      transform={faceTextMatrix("left", box.x + 0.12, box.y + box.d, box.z + 0.16)}
                      fontSize={0.38}
                      fontWeight={700}
                      fill={dark ? "#ffffff" : "var(--iso-slab-left)"}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {v}
                    </text>
                  </g>
                );
              })}
              {state.values.map((_, k) => (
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
            {[-1, ...state.totals.map((_, k) => k)].map((k) => {
              const p = topOf(k);
              const t = k < 0 ? 0 : state.totals[k];
              const hot =
                (slice && (k === slice.j || k === (r ? r[0] - 1 : -2))) ||
                state.writing === k ||
                state.current === k;
              return (
                <StageLabel
                  key={`t${k}`}
                  x={p.x}
                  y={p.y}
                  side="up"
                  leader={8}
                  tone={hot ? "ink" : "muted"}
                  className={cn("px-1.5 py-0 font-mono", hot ? "text-[12.5px]" : "text-[11px]")}
                  testId={`total-${k}`}
                >
                  {t}
                </StageLabel>
              );
            })}
            {!narrow && (
              <>
                <StageLabel
                  x={toScreen(cam, 0, BACK_Y + D / 2, H / 2).x}
                  y={toScreen(cam, 0, BACK_Y + D / 2, H / 2).y}
                  side="left"
                  leader={14}
                  tone="muted"
                  className="text-[11.5px]"
                >
                  σύνολα ως εδώ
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
            {state.formula && (
              <StageLabel
                x={narrow ? size.width / 2 : toScreen(cam, cellX(n / 2), D, 0).x}
                y={toScreen(cam, cellX(n / 2), D, 0).y}
                side="down"
                leader={40}
                tone={isQuery || (state.matches?.length ?? 0) > 0 ? "accent" : "ink"}
                className="font-mono"
                testId="formula-chip"
              >
                {state.formula}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
