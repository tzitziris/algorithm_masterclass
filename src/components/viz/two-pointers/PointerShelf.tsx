"use client";

import { memo, useMemo } from "react";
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
const H = 0.55;
const CUBE = 0.72;
const MIN_H = 0.35;
const MAX_H = 1.9;
const SINK = 0.3;

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};

export interface ShelfPointer {
  name: string;
  index: number;
  tone: "accent" | "hot" | "ink";
}

export interface ShelfCell {
  role: CubeRole;
  /** ruled out: sunk into the slab */
  sunk?: boolean;
}

interface Props {
  values: readonly number[];
  cells: ShelfCell[];
  pointers: ShelfPointer[];
  /** chip above the cubes between two indexes (e.g. the current sum) */
  chip?: { from: number; to: number; text: string; tone: "ink" | "accent" | "danger" | "hot" };
  /** a boundary drawn on the slab before this index (e.g. the dedupe result) */
  boundary?: { at: number; label: string };
  testId?: string;
}

const cellX = (k: number) => PAD + k;

const ValueCube = memo(function ValueCube({
  k,
  value,
  h,
  role,
  sunk,
}: {
  k: number;
  value: number;
  h: number;
  role: CubeRole;
  sunk?: boolean;
}) {
  const o = project(k, 0, sunk ? -SINK : 0);
  const box: Box = {
    x: cellX(0) + (1 - CUBE) / 2,
    y: PAD + (1 - CUBE) / 2,
    z: H,
    w: CUBE,
    d: CUBE,
    h,
  };
  const label = String(value);
  const fs = Math.min(label.length > 2 ? 0.3 : 0.4, h * 0.72);
  const dark = ["move", "compare", "found", "over", "read"].includes(role);
  return (
    <g
      className={cn("arr-slide", sunk && "opacity-40")}
      style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
      data-value={value}
      data-index={k}
      data-role={sunk ? "out" : role}
    >
      <IsoBlock
        box={box}
        tone={ARR_TONES[role]}
        rightPattern={role === "plain" || role === "scanned" ? "iso-cube-hatch" : undefined}
        strokeWidth={role === "plain" || role === "scanned" ? 1 : 1.4}
      />
      <text
        transform={faceTextMatrix(
          "left",
          box.x + 0.08,
          box.y + box.d,
          box.z + Math.max(0.04, (Math.min(h, 1) - 0.72 * fs) / 2),
        )}
        fontSize={fs}
        fontWeight={700}
        fill={dark ? "#ffffff" : "var(--iso-slab-left)"}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </text>
    </g>
  );
});

/**
 * PointerShelf: a row of cells whose cube heights are proportional to the
 * values (a sorted row is a staircase), with named pointers under the cells,
 * a chip above the pair being looked at, and ruled-out values sunk and dimmed.
 */
export function PointerShelf({
  values,
  cells,
  pointers,
  chip,
  boundary,
  testId = "pointer-shelf",
}: Props) {
  const n = values.length;
  const slab: Box = { x: 0, y: 0, z: 0, w: n + 2 * PAD, d: 1 + 2 * PAD, h: H };
  const vmax = Math.max(1, ...values.map((v) => Math.abs(v)));
  const hOf = (v: number) => MIN_H + (MAX_H - MIN_H) * (Math.abs(v) / vmax);

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    return fitCamera(
      boundsOf([slab, { ...slab, h: H + MAX_H + 1.2 }]),
      w,
      h,
      { top: 56, right: narrow ? 20 : 48, bottom: narrow ? 100 : 92, left: narrow ? 20 : 48 },
      92,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, n, narrow]);

  const seen = new Map<number, number>();
  const cubes = values.map((v, k) => {
    const occ = seen.get(v) ?? 0;
    seen.set(v, occ + 1);
    return { k, v, key: `${v}#${occ}` };
  });

  const front = (k: number) => toScreen(cam, cellX(k) + 0.5, slab.d, 0);
  const topOf = (k: number) => toScreen(cam, cellX(k) + 0.5, PAD + 0.5, H + hOf(values[k]));

  return (
    <div ref={ref} className="absolute inset-0" data-testid={testId}>
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Πίνακας [${values.join(", ")}]${pointers.map((p) => `, ${p.name} = ${p.index}`).join("")}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <IsoBlock box={slab} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {values.map((_, k) => (
                <text
                  key={`i${k}`}
                  transform={faceTextMatrix("left", cellX(k) + 0.4, slab.d, 0.14)}
                  fontSize={0.3}
                  fontWeight={700}
                  fill="#eef0f5"
                  style={{ fontFamily: "var(--font-mono)" }}
                  aria-hidden
                >
                  {k}
                </text>
              ))}
              {boundary && (
                <polyline
                  points={[
                    project(cellX(boundary.at), 0.06, H),
                    project(cellX(boundary.at), slab.d - 0.06, H),
                  ]
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ")}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2.4}
                  strokeDasharray="5 4"
                  vectorEffect="non-scaling-stroke"
                  data-testid="shelf-boundary"
                />
              )}
              {cubes.map(({ k, v, key }) => (
                <ValueCube
                  key={key}
                  k={k}
                  value={v}
                  h={hOf(v)}
                  role={cells[k]?.role ?? "plain"}
                  sunk={cells[k]?.sunk}
                />
              ))}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {pointers.map((p, j) => {
              const at = front(Math.min(n - 1, Math.max(0, p.index)));
              const same = pointers.slice(0, j).some((q) => Math.abs(q.index - p.index) <= 1);
              return (
                <StageLabel
                  key={p.name}
                  x={at.x}
                  y={at.y}
                  side="down"
                  leader={same ? 50 : 20}
                  tone={p.tone}
                  className="font-mono text-[12.5px]"
                  testId={`ptr-${p.name}`}
                >
                  {p.name} = {p.index}
                </StageLabel>
              );
            })}
            {chip && (
              <StageLabel
                x={(topOf(chip.from).x + topOf(chip.to).x) / 2}
                y={Math.min(topOf(chip.from).y, topOf(chip.to).y)}
                side="up"
                leader={34}
                tone={chip.tone}
                className="font-mono"
                testId="sum-chip"
              >
                {chip.text}
              </StageLabel>
            )}
            {boundary && (
              <StageLabel
                x={toScreen(cam, cellX(boundary.at), 0, H).x}
                y={toScreen(cam, cellX(boundary.at), 0, H).y}
                side="up"
                leader={MAX_H * cam.s * 0.9}
                tone="accent"
                className="font-mono text-[12px]"
                testId="boundary-chip"
              >
                {boundary.label}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
