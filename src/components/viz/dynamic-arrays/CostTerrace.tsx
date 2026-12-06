"use client";

import { useMemo } from "react";
import { ARR_TONES } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import type { CostProfile } from "@/lib/algorithms/dynamic-arrays/dynamic";
import { boundsOf, fitCamera, project, toScreen, type Box, type Camera } from "@/lib/iso/iso";

/** columns run along world (1, −1), i.e. horizontally on screen */
const STEP = 0.6;
const COL = 0.46;
const FLOOR_H = 0.18;

const T_FLOOR: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};

interface Props {
  profile: CostProfile;
  /** number of columns the camera should make room for (keeps the frame still while n changes) */
  frame: number;
  /** spotlight one column (1-based) */
  focus?: number;
  /** cost that maps to the full height (share it between policies for a fair comparison) */
  scaleMax?: number;
}

const colXY = (k: number) => ({ x: k * STEP, y: -k * STEP });

/**
 * CostTerrace: one isometric column per append. Height = work of that append:
 * a yellow base for the write, a purple top for the copies of a grow. A flat
 * dashed line marks the real average (amortized cost per append).
 */
export function CostTerrace({ profile, frame, focus, scaleMax }: Props) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const maxCost = Math.max(1, scaleMax ?? 0, ...profile.columns.map((c) => c.cost));
  const maxH = Math.max(3.2, frame * STEP * 0.8);
  const u = Math.min(0.9, maxH / maxCost);
  const n = profile.columns.length;

  // a strip under the columns, along the screen-horizontal diagonal
  const floor = useMemo(() => {
    const c = (k: number) => ({ x: k * STEP + COL / 2, y: -k * STEP + COL / 2 });
    const a = c(0.25);
    const b = c(frame + 0.75);
    const off = 0.5;
    const P = (q: { x: number; y: number }, s: number, z: number) =>
      project(q.x + s * off, q.y + s * off, z);
    const pts = (ps: { x: number; y: number }[]) => ps.map((q) => `${q.x},${q.y}`).join(" ");
    return {
      top: pts([P(a, -1, 0), P(b, -1, 0), P(b, 1, 0), P(a, 1, 0)]),
      front: pts([P(a, 1, 0), P(b, 1, 0), P(b, 1, -FLOOR_H), P(a, 1, -FLOOR_H)]),
      end: pts([P(b, -1, 0), P(b, 1, 0), P(b, 1, -FLOOR_H), P(b, -1, -FLOOR_H)]),
    };
  }, [frame]);

  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const narrow = w < 560;
    const tall: Box[] = [
      { x: 0, y: 0, z: 0, w: COL, d: COL, h: maxH + 0.6 },
      { ...colXY(frame), z: 0, w: COL, d: COL, h: maxH + 0.6 },
      { ...colXY(frame), z: -FLOOR_H, w: COL, d: COL, h: 0 },
      { x: 0, y: 0, z: -FLOOR_H, w: COL, d: COL, h: 0 },
    ];
    return fitCamera(
      boundsOf(tall),
      w,
      h,
      { top: 70, right: narrow ? 16 : 40, bottom: narrow ? 100 : 86, left: narrow ? 96 : 170 },
      70,
    );
  }, [size.width, size.height, frame, maxH]);

  const avgZ = profile.average * u;
  const lineA = project(colXY(1).x - 0.2, colXY(1).y + 0.2 + COL, avgZ);
  const lineB = project(colXY(n).x + COL + 0.2, colXY(n).y - 0.2, avgZ);
  const labelled = profile.columns.filter((c) => c.copies > 0);
  const showAll = labelled.length <= 6;
  const chipCols = showAll ? labelled : labelled.slice(-1);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid="cost-terrace"
      data-columns={n}
      data-total={profile.total}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`${n} appends: συνολικό κόστος ${profile.total}, μέσος όρος ${profile.average.toFixed(2)} ανά append.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {(["front", "end", "top"] as const).map((face) => (
                <polygon
                  key={face}
                  points={floor[face]}
                  fill={
                    face === "top" ? T_FLOOR.top : face === "front" ? T_FLOOR.left : T_FLOOR.right
                  }
                  stroke={T_FLOOR.edge}
                  strokeWidth={1.2}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {/* back to front: larger k is further back (smaller y) → draw it first */}
              {[...profile.columns].reverse().map((c) => {
                const p = colXY(c.k);
                const dim = focus !== undefined && focus !== c.k;
                return (
                  <g
                    key={c.k}
                    className={dim ? "iso-dim" : undefined}
                    data-col={c.k}
                    data-cost={c.cost}
                  >
                    <IsoBlock
                      box={{ ...p, z: 0, w: COL, d: COL, h: u }}
                      tone={ARR_TONES.write}
                      strokeWidth={0.8}
                    />
                    {c.copies > 0 && (
                      <IsoBlock
                        box={{ ...p, z: u, w: COL, d: COL, h: c.copies * u }}
                        tone={ARR_TONES.move}
                        strokeWidth={0.8}
                      />
                    )}
                  </g>
                );
              })}
              <polyline
                points={`${lineA.x},${lineA.y} ${lineB.x},${lineB.y}`}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={2}
                strokeDasharray="7 5"
                vectorEffect="non-scaling-stroke"
                data-testid="average-line"
              />
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {chipCols.map((c) => {
              const p = colXY(c.k);
              const t = toScreen(cam, p.x + COL / 2, p.y + COL / 2, c.cost * u);
              return (
                <StageLabel
                  key={c.k}
                  x={t.x}
                  y={t.y}
                  side="up"
                  leader={16}
                  tone="ink"
                  className="font-mono text-[11.5px]"
                  testId={`grow-chip-${c.k}`}
                >
                  #{c.k}: +{c.copies}
                </StageLabel>
              );
            })}
            <StageLabel
              x={toScreen(cam, colXY(1).x - 0.2, colXY(1).y + 0.2 + COL, avgZ).x}
              y={toScreen(cam, colXY(1).x - 0.2, colXY(1).y + 0.2 + COL, avgZ).y}
              side="left"
              leader={14}
              tone="accent"
              className="font-mono text-[12px]"
              testId="average-chip"
            >
              μέσος όρος {profile.average.toFixed(2)}
            </StageLabel>
          </div>
        </>
      )}
    </div>
  );
}
