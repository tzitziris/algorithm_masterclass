"use client";

/**
 * Building blocks of scenes made of rows: slabs standing one behind the other
 * on the oblique floor, with labelled blocks that travel between them.
 */
import { useMemo, type ReactNode } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { Block, KD, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

/** column distance, block width, block depth, key height */
export const SP = 1.45;
export const CW = 1.14;
export const CD = 1.2;
export const BH = 1.12;
export const SLAB_H = 0.6;
export const EDGE = CD / 2 + 0.2;
const MONO = { fontFamily: "var(--font-mono)" };
const MOVE = { transition: "transform 0.55s cubic-bezier(0.35, 0.7, 0.3, 1)" };

const off = (ink: number) => `color-mix(in srgb, var(--text) ${ink}%, var(--surface-2))`;
/** a block that no longer matters: solid grey in both themes, with `OFF_INK` text */
export const T_OFF: IsoTone = {
  top: off(4),
  left: off(13),
  right: off(22),
  edge: "var(--iso-edge)",
};
export const OFF_INK = "var(--muted)";

/** point on a row whose columns stand straight above the columns of row 0 */
export const R = (row: number, t: number, d: number, z = 0) =>
  P(t + (SHEAR * row) / KT, row + d, z);
/** distance to the next row in front, when blocks of height `h` stand on it */
export const rowGap = (h: number, air = 0.3) => (h + SLAB_H + air) / KD + EDGE + CD / 2;
/** distance between the keys of a chain, so that a front one of height `h` hides nothing */
export const chainGap = (h: number) => (h + 0.12) / KD + CD;
export const colT = (k: number) => k * SP;

export interface Chip {
  id: string;
  p: Pt;
  text: string;
  tone: "danger" | "hot" | "done" | "compare" | "muted" | "accent" | "ink";
  /** leader length in pixels, to lift a chip over its neighbour */
  leader?: number;
}

/** Stage frame of a scene of shelves: camera, SVG root and chips over it. */
export function Frame({
  bounds,
  label,
  testId,
  data,
  chips = [],
  children,
}: {
  bounds(narrow: boolean): { minX: number; maxX: number; minY: number; maxY: number };
  label: string;
  testId: string;
  data?: Record<`data-${string}`, string>;
  chips?: Chip[];
  children(narrow: boolean): ReactNode;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const { minX, maxX, minY, maxY } = bounds(narrow);
  const cam: Camera = useMemo(
    () =>
      fitCamera(
        { minX, maxX, minY, maxY },
        size.width || 800,
        size.height || 520,
        narrow
          ? { top: 78, right: 8, bottom: 80, left: 8 }
          : { top: 84, right: 24, bottom: 84, left: 24 },
        80,
      ),
    [size.width, size.height, minX, maxX, minY, maxY, narrow],
  );
  return (
    <div ref={ref} className="absolute inset-0" data-testid={testId} {...data}>
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={label}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {children(narrow)}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {chips.map((c) => {
              const x = c.p.x * cam.s + cam.tx;
              const half = (c.text.length * 7.7 + 22) / 2;
              return (
                <StageLabel
                  key={c.id}
                  x={x}
                  y={c.p.y * cam.s + cam.ty}
                  side="up"
                  leader={c.leader ?? 13}
                  shift={Math.max(8 + half - x, 0) - Math.max(x + half + 8 - size.width, 0)}
                  tone={c.tone}
                  className="font-mono text-[12.5px] font-semibold"
                  testId={c.id}
                >
                  {c.text}
                </StageLabel>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** A slab carrying one row of cells, with a caption on its front face. */
export function Shelf({
  row,
  cells,
  caption,
  narrow,
  t0,
  t1,
  back = 0,
  colOf = colT,
  width = CW,
  hot,
  names,
}: {
  row: number;
  cells: number;
  caption: string;
  narrow: boolean;
  t0: number;
  t1: number;
  /** extra depth behind the first cell, for chains */
  back?: number;
  colOf?(k: number): number;
  width?: number;
  hot?: number | number[];
  /** text under each cell; none: no text */
  names?(k: number): string;
}) {
  const off = (SHEAR * row) / KT;
  const c = R(row, t0 + 0.18, EDGE, -SLAB_H / 2);
  return (
    <>
      <Block
        t0={t0 + off}
        t1={t1 + off}
        d0={row - EDGE - back}
        d1={row + EDGE}
        h={SLAB_H}
        z0={-SLAB_H}
        tone={T_SLAB}
      />
      {!narrow && (
        <text
          x={c.x}
          y={c.y}
          dominantBaseline="central"
          fontSize={0.32}
          fontWeight={700}
          letterSpacing={0.02}
          fill={ON_SLAB}
        >
          {caption}
        </text>
      )}
      {Array.from({ length: cells }, (_, k) => {
        const on = Array.isArray(hot) ? hot.includes(k) : hot === k;
        const i = R(row, colOf(k), EDGE, -SLAB_H / 2);
        const t = colOf(k);
        return (
          <g key={k}>
            <polygon
              points={pts([
                R(row, t - width / 2, -CD / 2 - back),
                R(row, t + width / 2, -CD / 2 - back),
                R(row, t + width / 2, CD / 2),
                R(row, t - width / 2, CD / 2),
              ])}
              fill={on ? "var(--accent)" : "none"}
              fillOpacity={on ? 0.35 : undefined}
              stroke={on ? "var(--accent)" : "var(--iso-ghost)"}
              strokeDasharray={on ? undefined : "4 4"}
              strokeWidth={on ? 2.2 : 1.1}
              vectorEffect="non-scaling-stroke"
            />
            {names && (
              <text
                x={i.x}
                y={i.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.42}
                fontWeight={on ? 800 : 500}
                fill={on ? "#ffffff" : ON_SLAB}
                style={MONO}
              >
                {names(k)}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
}

/** A labelled block at the origin, moved with a translate so it can travel. */
export function Piece({
  at,
  text,
  role,
  width = CW,
  h = BH,
  z0 = 0,
  size = 0.7,
  dim,
  testId,
  children,
}: {
  at: Pt;
  text: string;
  role: CubeRole;
  width?: number;
  h?: number;
  z0?: number;
  size?: number;
  dim?: boolean;
  testId?: string;
  children?: ReactNode;
}) {
  const f = P(0, CD / 2, z0 + h / 2);
  return (
    <g
      style={{ ...MOVE, transform: `translate(${at.x}px, ${at.y}px)` }}
      data-testid={testId}
      data-role={role}
    >
      <g className="iso-enter">
        <Block
          t0={-width / 2}
          t1={width / 2}
          d0={-CD / 2}
          d1={CD / 2}
          h={h}
          z0={z0}
          tone={dim ? T_OFF : TONES[role]}
          hatch={role === "plain" && !dim}
        />
        <text
          x={f.x}
          y={f.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={Math.min(size, h * 0.78, (width * KT - 0.14) / (text.length * 0.62))}
          fontWeight={700}
          fill={dim ? OFF_INK : DARK.includes(role) ? "#ffffff" : "#2b2416"}
          style={MONO}
        >
          {text}
        </text>
        {children}
      </g>
    </g>
  );
}
