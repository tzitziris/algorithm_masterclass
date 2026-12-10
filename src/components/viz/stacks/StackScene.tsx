"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import type { StackState } from "@/lib/algorithms/stacks/stack";
import { faceTextMatrix, fitCamera, project, type Box, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/** item cube */
const C = 2.1;
const H = 0.85;
const PITCH = 0.95;
/** pedestal and tower */
const BASE: Box = { x: 0, y: 0, z: 0, w: 4.6, d: 4.6, h: 0.7 };
const TX = (BASE.w - C) / 2;
const TY = (BASE.d - C) / 2;
const TZ = BASE.h;
/** trays in a V in front of the pedestal: input front-left, output front-right (last two popped) */
const IN: Box = { x: 0.4, y: 5.7, z: 0, w: 2.6, d: 2.6, h: 0.35 };
/** runs back along −y, so the older item sits further back-right */
const OUT: Box = { x: 5.7, y: -1.5, z: 0, w: 2.6, d: 5.2, h: 0.35 };
const OUT_PITCH = 2.45;

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};

const pts = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

export interface StackSceneProps {
  state: StackState;
  /** label the items as call-stack frames */
  frames?: boolean;
  testId?: string;
}

/**
 * StackScene: a pedestal with the stack as a tower of cubes inside a dashed
 * frame (the backing array, one slot per level, with its index). The next item
 * to push waits on the input tray; popped items land on the output tray in
 * the order they came out.
 */
export function StackScene({ state: s, frames, testId = "stack-scene" }: StackSceneProps) {
  const visibleCap = Math.max(s.cap, s.items.length, 4);
  const frameTop = TZ + visibleCap * PITCH;
  // newest next to the pedestal, the one before it further back
  const outItems = s.output.slice(-2).reverse();

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const zTop = TZ + visibleCap * PITCH + 0.5;
    const ps = [
      project(IN.x, IN.y + IN.d, 0),
      project(IN.x, IN.y, 0),
      project(IN.x + IN.w, IN.y + IN.d, 0),
      project(OUT.x + OUT.w, OUT.y, 0),
      project(OUT.x + OUT.w, OUT.y + OUT.d, 0),
      project(OUT.x + OUT.w, OUT.y, OUT.h + H),
      project(BASE.x, BASE.y, zTop),
      project(BASE.x + BASE.w, BASE.y, zTop),
      project(BASE.x, BASE.y + BASE.d, zTop),
    ];
    const xs = ps.map((p) => p.x);
    const ys = ps.map((p) => p.y);
    return fitCamera(
      {
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minY: Math.min(...ys),
        maxY: Math.max(...ys),
      },
      w,
      h,
      narrow
        ? { top: 30, right: 10, bottom: 40, left: 10 }
        : { top: 36, right: 30, bottom: 64, left: 30 },
      90,
    );
  }, [size.width, size.height, visibleCap, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const topItem = s.items.at(-1);
  const roleOf = (id: string, where: "stack" | "in" | "out"): CubeRole => {
    if (s.peeked && id === s.hot) return "compare";
    if (id === s.hot && where === "stack") return "write";
    if (id === s.hot && where === "out") return "over";
    if (where === "out") return "plain";
    if (where === "in") return "plain";
    return "read";
  };

  // every item, wherever it is, drawn as one cube at a translated origin
  type Placed = {
    id: string;
    label: string;
    x: number;
    y: number;
    z: number;
    where: "stack" | "in" | "out";
  };
  const placed: Placed[] = [
    ...s.items.map((it, i) => ({
      ...it,
      x: TX,
      y: TY,
      z: TZ + i * PITCH,
      where: "stack" as const,
    })),
    ...(s.input
      ? [
          {
            ...s.input,
            x: IN.x + (IN.w - C) / 2,
            y: IN.y + (IN.d - C) / 2,
            z: IN.h,
            where: "in" as const,
          },
        ]
      : []),
    ...outItems.map((it, k) => ({
      ...it,
      x: OUT.x + (OUT.w - C) / 2,
      y: OUT.y + OUT.d - C - 0.3 - k * OUT_PITCH,
      z: OUT.h,
      where: "out" as const,
    })),
  ];
  // painter's order: back to front, bottom to top
  const order = [...placed].sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);

  const cube = (p: Placed) => {
    const role = roleOf(p.id, p.where);
    const o = project(p.x, p.y, p.z);
    const long = p.label.length > 4;
    const fs = long ? 0.34 : 0.6;
    return (
      <g
        key={p.id}
        className="arr-slide"
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-testid={`item-${p.label}`}
        data-where={p.where}
        data-role={role}
      >
        <IsoBlock
          box={{ x: 0, y: 0, z: 0, w: C, d: C, h: H }}
          tone={ARR_TONES[role]}
          rightPattern={role === "plain" ? "iso-cube-hatch" : undefined}
          strokeWidth={1.3}
        />
        <text
          transform={
            p.where === "out"
              ? faceTextMatrix("right", C, C / 2, (H - fs * 0.72) / 2)
              : faceTextMatrix("left", C / 2, C, (H - fs * 0.72) / 2)
          }
          textAnchor="middle"
          fontSize={fs}
          fontWeight={700}
          fill={["read", "compare", "over", "found"].includes(role) ? "#ffffff" : "#3a2a00"}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {p.label}
        </text>
      </g>
    );
  };

  // dashed frame of the backing array
  const fx0 = TX - 0.15;
  const fy0 = TY - 0.15;
  const fx1 = TX + C + 0.15;
  const fy1 = TY + C + 0.15;
  const corner = (x: number, y: number, z: number) => project(x, y, z);
  const frameEdges: [Pt, Pt][] = [
    [corner(fx0, fy0, TZ), corner(fx0, fy0, frameTop)],
    [corner(fx1, fy0, TZ), corner(fx1, fy0, frameTop)],
    [corner(fx1, fy1, TZ), corner(fx1, fy1, frameTop)],
    [corner(fx0, fy1, TZ), corner(fx0, fy1, frameTop)],
    [corner(fx0, fy0, frameTop), corner(fx1, fy0, frameTop)],
    [corner(fx1, fy0, frameTop), corner(fx1, fy1, frameTop)],
    [corner(fx1, fy1, frameTop), corner(fx0, fy1, frameTop)],
    [corner(fx0, fy1, frameTop), corner(fx0, fy0, frameTop)],
  ];

  const flowArrow = (a: [number, number, number], b: [number, number, number], lift: number) => {
    const A = project(...a);
    const B = project(...b);
    const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 - lift };
    return `M${A.x},${A.y} Q${M.x},${M.y} ${B.x},${B.y}`;
  };

  const topAnchor = topItem
    ? toS(project(TX + C, TY + C / 2, TZ + (s.items.length - 1) * PITCH + H))
    : null;
  const sizeAnchor = toS(project(BASE.x + BASE.w, BASE.y + BASE.d, 0));

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-items={s.items.map((i) => i.label).join(",")}
      data-out={s.output.map((i) => i.label).join(",")}
      data-cap={s.cap}
      data-error={s.error ?? ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Στοίβα από κάτω προς τα πάνω: ${s.items.map((i) => i.label).join(", ") || "κενή"}. Πίνακας ${s.cap} θέσεων.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              <marker
                id="st-flow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" fill="var(--text-2)" />
              </marker>
            </defs>
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <IsoBlock box={IN} tone={T_SLAB} strokeWidth={1.2} />
              <IsoBlock box={OUT} tone={T_SLAB} strokeWidth={1.2} />
              <IsoBlock box={BASE} tone={T_SLAB} strokeWidth={1.3} />
              {/* tray captions painted on their front faces */}
              <text
                transform={faceTextMatrix("left", IN.x + 0.3, IN.y + IN.d, IN.h - 0.07)}
                fontSize={0.24}
                fontWeight={700}
                letterSpacing={0.04}
                fill="var(--text-2)"
              >
                ΕΙΣΟΔΟΣ
              </text>
              <text
                transform={faceTextMatrix(
                  "right",
                  OUT.x + OUT.w,
                  OUT.y + OUT.d - 0.25,
                  OUT.h - 0.07,
                )}
                fontSize={0.24}
                fontWeight={700}
                letterSpacing={0.04}
                fill="var(--text-2)"
              >
                ΕΞΟΔΟΣ
              </text>
              {/* socket footprint of the tower */}
              <polygon
                points={pts([
                  project(fx0, fy0, TZ),
                  project(fx1, fy0, TZ),
                  project(fx1, fy1, TZ),
                  project(fx0, fy1, TZ),
                ])}
                fill="var(--viz-active)"
                fillOpacity={0.08}
                stroke="var(--iso-ghost)"
                strokeDasharray="3 3"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
              {/* flow guides */}
              <path
                d={flowArrow(
                  [IN.x + IN.w / 2, IN.y, IN.h + 0.2],
                  [TX + C * 0.4, TY + C + 0.3, TZ + 0.3],
                  0.9,
                )}
                fill="none"
                stroke="var(--iso-ghost)"
                strokeWidth={1.3}
                strokeDasharray="4 4"
                markerEnd="url(#st-flow)"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={flowArrow(
                  [TX + C + 0.3, TY + C * 0.6, TZ + 0.3],
                  [OUT.x + 0.2, OUT.y + OUT.d - 1.3, OUT.h + 0.2],
                  0.9,
                )}
                fill="none"
                stroke="var(--iso-ghost)"
                strokeWidth={1.3}
                strokeDasharray="4 4"
                markerEnd="url(#st-flow)"
                vectorEffect="non-scaling-stroke"
              />
              {/* back edges of the frame first */}
              {frameEdges.slice(0, 1).map(([a, b], i) => (
                <line
                  key={`fb${i}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="var(--iso-ghost)"
                  strokeDasharray="4 4"
                  strokeWidth={1.1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {/* slot indices on the frame's front-left face */}
              {Array.from({ length: visibleCap }, (_, k) => (
                <text
                  key={`slot${k}`}
                  transform={faceTextMatrix("left", fx0 - 0.95, fy1, TZ + k * PITCH + 0.48)}
                  fontSize={0.28}
                  fill={
                    k < s.cap
                      ? k === s.items.length - 1
                        ? "var(--text)"
                        : "var(--text-2)"
                      : "var(--iso-ghost)"
                  }
                  fontWeight={k === s.items.length - 1 ? 700 : 400}
                  style={{ fontFamily: "var(--font-mono)" }}
                  data-slot={k}
                >
                  [{k}]
                </text>
              ))}
              {order.map(cube)}
              {frameEdges.slice(1).map(([a, b], i) => (
                <line
                  key={`ff${i}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={s.grew ? "var(--accent)" : "var(--iso-ghost)"}
                  strokeDasharray="4 4"
                  strokeWidth={s.grew ? 1.8 : 1.1}
                  vectorEffect="non-scaling-stroke"
                  data-frame-edge={i}
                />
              ))}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {topAnchor && (
              <StageLabel
                x={topAnchor.x}
                y={topAnchor.y}
                side="right"
                leader={22}
                tone={s.peeked ? "compare" : "ink"}
                className="font-mono text-[12.5px]"
                testId="top-chip"
              >
                {s.peeked ? `peek() → ${topItem!.label}` : `top · [${s.items.length - 1}]`}
              </StageLabel>
            )}
            {!narrow && (
              <StageLabel
                x={sizeAnchor.x}
                y={sizeAnchor.y}
                side="down"
                leader={16}
                tone="muted"
                className="font-mono text-[12px]"
                testId="size-chip"
              >
                size = {s.items.length} · πίνακας {s.cap}
              </StageLabel>
            )}
            {s.error && (
              <StageLabel
                x={toS(project(TX + C / 2, TY + C / 2, TZ + 0.2)).x}
                y={toS(project(TX + C / 2, TY + C / 2, TZ + 0.2)).y}
                side="up"
                leader={40}
                tone="danger"
                className="text-[12.5px]"
                testId="error-chip"
              >
                {s.error}
              </StageLabel>
            )}
            {s.grew && (
              <StageLabel
                x={toS(project(fx1, fy0, frameTop)).x}
                y={toS(project(fx1, fy0, frameTop)).y}
                side="right"
                leader={18}
                tone="accent"
                className="text-[12px]"
                testId="grew-chip"
              >
                νέος πίνακας {s.grew.to} θέσεων
              </StageLabel>
            )}
            {s.result !== undefined && !s.peeked && outItems.length > 0 && !narrow && (
              <StageLabel
                x={toS(project(OUT.x + OUT.w / 2, OUT.y + OUT.d - 0.3 - C / 2, OUT.h + H)).x}
                y={toS(project(OUT.x + OUT.w / 2, OUT.y + OUT.d - 0.3 - C / 2, OUT.h + H)).y}
                side="up"
                leader={26}
                tone="danger"
                className={cn("font-mono text-[12px]")}
                testId="pop-chip"
              >
                pop() → {s.result}
              </StageLabel>
            )}
            {frames && (
              <StageLabel
                x={toS(project(fx0, fy0, frameTop)).x}
                y={toS(project(fx0, fy0, frameTop)).y}
                side="up"
                leader={14}
                tone="muted"
                className="text-[11.5px]"
              >
                call stack
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
