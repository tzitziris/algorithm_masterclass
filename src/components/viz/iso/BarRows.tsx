"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const SP = 0.42;
const CW = 0.35;
const CD = 0.6;
const SLAB_H = 0.46;
const EDGE = CD / 2 + 0.16;
/** height of a column of value `scale` */
const TOP = 4.6;

export interface BarRow {
  caption: string;
  values: number[];
  roleOf(k: number): CubeRole;
  /** text over the tallest column */
  tip?: string;
  tipId?: string;
}

/**
 * BarRows: rows of thin columns, one behind the other and on one scale, for
 * measurements per position (cost per bucket, work per insertion).
 */
export function BarRows({
  rows,
  scale,
  front,
  label,
  first = 0,
  every = 4,
  testId,
  data,
}: {
  /** back row first */
  rows: BarRow[];
  /** value drawn at full height */
  scale: number;
  /** distance between rows */
  front: number;
  label: string;
  /** number written under the first column */
  first?: number;
  /** number only the columns that are multiples of this */
  every?: number;
  testId?: string;
  data?: Record<`data-${string}`, string | number>;
}) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cap = narrow ? 0.1 : 2.1;
  const m = rows[0].values.length;
  const unit = TOP / scale;
  const tOf = (k: number) => (k - (m - 1) / 2) * SP + cap / 2;
  const tL = tOf(0) - SP / 2 - cap;
  const tR = tOf(m - 1) + SP / 2 + 0.05;
  const depth = (rows.length - 1) * front;
  const R = (row: number, t: number, d: number, z = 0) => P(t + (SHEAR * row) / KT, row + d, z);

  const cam: Camera = useMemo(
    () =>
      fitCamera(
        {
          minX: P(tL, EDGE).x,
          maxX: P(tR, -EDGE).x,
          minY: P(0, -CD / 2, TOP).y,
          maxY: P(0, depth + EDGE, -SLAB_H).y,
        },
        size.width || 800,
        size.height || 520,
        narrow
          ? { top: 78, right: 8, bottom: 80, left: 8 }
          : { top: 84, right: 24, bottom: 76, left: 24 },
        80,
      ),
    [size.width, size.height, tL, tR, depth, narrow],
  );
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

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
              {rows.map((row, r) => {
                const d = r * front;
                const off = (SHEAR * d) / KT;
                const c = R(d, tL + 0.18, EDGE, -SLAB_H / 2);
                return (
                  <g key={row.caption}>
                    <Block
                      t0={tL + off}
                      t1={tR + off}
                      d0={d - EDGE}
                      d1={d + EDGE}
                      h={SLAB_H}
                      z0={-SLAB_H}
                      tone={T_SLAB}
                    />
                    {!narrow && (
                      <text
                        x={c.x}
                        y={c.y}
                        dominantBaseline="central"
                        fontSize={0.27}
                        fontWeight={700}
                        letterSpacing={0.04}
                        fill={ON_SLAB}
                      >
                        {row.caption}
                      </text>
                    )}
                    {row.values.map((v, k) => {
                      const t = tOf(k) + off;
                      const n = R(d, tOf(k), EDGE, -SLAB_H / 2);
                      const name = k + first;
                      return (
                        <g key={k}>
                          {v > 0 && (
                            <Block
                              t0={t - CW / 2}
                              t1={t + CW / 2}
                              d0={d - CD / 2}
                              d1={d + CD / 2}
                              h={v * unit}
                              tone={TONES[row.roleOf(k)]}
                            />
                          )}
                          {(name % every === 0 || (k === 0 && first > 0)) && (
                            <text
                              x={n.x}
                              y={n.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={narrow ? 0.34 : 0.28}
                              fill={ON_SLAB}
                              style={{ fontFamily: "var(--font-mono)" }}
                            >
                              {name}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {rows.map((row, r) => {
              if (!row.tip) return null;
              const max = Math.max(...row.values);
              const half = row.tip.length * 3.8 + 14;
              const p = toS(R(r * front, tOf(row.values.indexOf(max)), 0, max * unit));
              return (
                <StageLabel
                  key={row.caption}
                  x={p.x}
                  y={p.y}
                  side="up"
                  leader={14}
                  shift={Math.max(half - p.x, 0) - Math.max(p.x + half - size.width, 0)}
                  tone="danger"
                  className="text-[12.5px] font-semibold"
                  testId={row.tipId}
                >
                  {row.tip}
                </StageLabel>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
