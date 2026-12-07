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
const MIN_H = 0.4;
const MAX_H = 1.7;

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};

export interface WindowShelfProps {
  /** numbers (cube height ∝ value) or characters (uniform height) */
  items: readonly (number | string)[];
  roles: CubeRole[];
  /** window [left, right] inclusive; omit or right < left for none */
  window?: { left: number; right: number; tone: "accent" | "grow" | "shrink" };
  pointers?: { name: string; index: number; tone: "accent" | "hot" | "ink" }[];
  chip?: { text: string; tone: "ink" | "accent" | "danger" | "hot" };
  testId?: string;
}

const cellX = (k: number) => PAD + k;

const ItemCube = memo(function ItemCube({
  k,
  label,
  h,
  role,
}: {
  k: number;
  label: string;
  h: number;
  role: CubeRole;
}) {
  const box: Box = {
    x: cellX(k) + (1 - CUBE) / 2,
    y: PAD + (1 - CUBE) / 2,
    z: H,
    w: CUBE,
    d: CUBE,
    h,
  };
  const fs = Math.min(label.length > 2 ? 0.3 : 0.42, h * 0.72);
  const dark = ["move", "compare", "found", "over", "read"].includes(role);
  return (
    <g
      data-index={k}
      data-value={label}
      data-role={role}
      className={cn(role === "scanned" && "opacity-45")}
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
          box.x + 0.1,
          box.y + box.d,
          box.z + Math.max(0.05, (Math.min(h, 1) - 0.72 * fs) / 2),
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
 * WindowShelf: the array as cubes (height ∝ value), a glass window frame that
 * slides over [left, right], tinted by what the window is doing.
 */
export function WindowShelf({
  items,
  roles,
  window: win,
  pointers = [],
  chip,
  testId = "window-shelf",
}: WindowShelfProps) {
  const n = items.length;
  const numeric = items.every((v) => typeof v === "number");
  const vmax = numeric ? Math.max(1, ...items.map((v) => Math.abs(v as number))) : 1;
  const hOf = (v: number | string) =>
    typeof v === "number" ? MIN_H + (MAX_H - MIN_H) * (Math.abs(v) / vmax) : 0.72;
  const tallest = numeric ? MAX_H : 0.72;
  const slab: Box = { x: 0, y: 0, z: 0, w: n + 2 * PAD, d: 1 + 2 * PAD, h: H };

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const boxes: Box[] = [slab, { ...slab, h: H + tallest + 1.1 }];
    return fitCamera(
      boundsOf(boxes),
      w,
      h,
      { top: 60, right: narrow ? 20 : 60, bottom: narrow ? 96 : 84, left: narrow ? 20 : 60 },
      90,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, n, narrow, tallest]);

  const hasWin = win && win.right >= win.left;
  const frame = hasWin
    ? {
        x: cellX(win!.left) + 0.04,
        y: PAD - 0.06,
        z: H,
        w: win!.right - win!.left + 1 - 0.08,
        d: 1 + 0.12,
        h: (numeric ? Math.max(...items.slice(win!.left, win!.right + 1).map(hOf)) : 0.72) + 0.25,
      }
    : null;
  const frameColor =
    win?.tone === "shrink"
      ? "var(--viz-swap)"
      : win?.tone === "grow"
        ? "var(--viz-done)"
        : "var(--accent)";

  const topCenter = frame
    ? toScreen(cam, frame.x + frame.w / 2, frame.y + frame.d / 2, frame.z + frame.h)
    : toScreen(cam, cellX(n / 2), PAD + 0.5, H + tallest);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-window={hasWin ? `${win!.left}-${win!.right}` : ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Σειρά [${items.join(", ")}]${hasWin ? `, παράθυρο από ${win!.left} έως ${win!.right}` : ""}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <IsoBlock box={slab} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {items.map((_, k) => (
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
              {/* window footprint on the slab (under the cubes) */}
              {frame && (
                <polygon
                  className="arr-slide"
                  points={[
                    project(frame.x, frame.y, H),
                    project(frame.x + frame.w, frame.y, H),
                    project(frame.x + frame.w, frame.y + frame.d, H),
                    project(frame.x, frame.y + frame.d, H),
                  ]
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ")}
                  fill={frameColor}
                  fillOpacity={0.22}
                  stroke={frameColor}
                  strokeWidth={2}
                  vectorEffect="non-scaling-stroke"
                  data-testid="window-footprint"
                />
              )}
              {items.map((v, k) => (
                <ItemCube key={k} k={k} label={String(v)} h={hOf(v)} role={roles[k] ?? "plain"} />
              ))}
              {/* glass frame: vertical edges + top rectangle */}
              {frame && (
                <g data-testid="window-frame" style={{ pointerEvents: "none" }}>
                  {(
                    [
                      [frame.x, frame.y],
                      [frame.x + frame.w, frame.y],
                      [frame.x + frame.w, frame.y + frame.d],
                      [frame.x, frame.y + frame.d],
                    ] as const
                  ).map(([x, y], j) => {
                    const a = project(x, y, H);
                    const b = project(x, y, frame.z + frame.h);
                    return (
                      <line
                        key={j}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={frameColor}
                        strokeWidth={j === 0 ? 1.2 : 2}
                        strokeOpacity={j === 0 ? 0.5 : 1}
                        vectorEffect="non-scaling-stroke"
                      />
                    );
                  })}
                  <polygon
                    points={[
                      project(frame.x, frame.y, frame.z + frame.h),
                      project(frame.x + frame.w, frame.y, frame.z + frame.h),
                      project(frame.x + frame.w, frame.y + frame.d, frame.z + frame.h),
                      project(frame.x, frame.y + frame.d, frame.z + frame.h),
                    ]
                      .map((p) => `${p.x},${p.y}`)
                      .join(" ")}
                    fill={frameColor}
                    fillOpacity={0.08}
                    stroke={frameColor}
                    strokeWidth={2}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              )}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {pointers.map((p, j) => {
              const at = toScreen(
                cam,
                cellX(Math.min(n - 1, Math.max(0, p.index))) + 0.5,
                slab.d,
                0,
              );
              const near = pointers.slice(0, j).some((q) => Math.abs(q.index - p.index) <= 1);
              return (
                <StageLabel
                  key={p.name}
                  x={at.x}
                  y={at.y}
                  side="down"
                  leader={near ? 48 : 18}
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
                x={topCenter.x}
                y={topCenter.y}
                side="up"
                leader={30}
                tone={chip.tone}
                className="font-mono"
                testId="window-chip"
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
