"use client";

import { memo, useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import { flatIndex, LINE, type GridState } from "@/lib/algorithms/matrices/matrix";
import { faceTextMatrix, fitCamera, project, toScreen, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

const S2 = Math.SQRT2;
/** grid spacing across (columns) and in depth (rows), cube size (world units) */
const U = 1.25;
const UD = 1.9;
const CUBE = 0.74;
const CUBE_H = 0.6;
/** memory strip spacing and cube size */
const US = 0.76;
const SCUBE = 0.54;
const SCUBE_H = 0.42;
const PADF = 0.42;
const GAP = 1.9;
const FLOOR_H = 0.28;

/** world point for horizontal screen coordinate t and depth d (toward the viewer) */
const world = (t: number, d: number) => ({ x: (t + d) / S2, y: (-t + d) / S2 });
const P = (t: number, d: number, z = 0): Pt => {
  const w = world(t, d);
  return project(w.x, w.y, z);
};
const pts = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

const DARK: CubeRole[] = ["move", "compare", "found", "over", "read"];
/** rotation: cubes keep the colour of their ORIGINAL row, so the turn can be followed */
export const ROW_ROLES: CubeRole[] = ["read", "move", "found", "compare"];
const BAND = ["var(--viz-active)", "var(--viz-visited)", "var(--viz-done)", "var(--viz-compare)"];

/** A cube built at the origin and moved with a CSS translate, so position changes animate. */
const Cube = memo(function Cube({
  size,
  h,
  label,
  role,
  at,
  testId,
  fs,
}: {
  size: number;
  h: number;
  label: string;
  role: CubeRole;
  at: Pt;
  testId: string;
  fs: number;
}) {
  const box = { x: -size / 2, y: -size / 2, z: 0, w: size, d: size, h };
  return (
    <g
      className={cn("arr-slide", role === "scanned" && "opacity-40")}
      style={{ transform: `translate(${at.x}px, ${at.y}px)` }}
      data-testid={testId}
      data-role={role}
      data-value={label}
    >
      <IsoBlock
        box={box}
        tone={ARR_TONES[role]}
        rightPattern={role === "plain" ? "iso-cube-hatch" : undefined}
        strokeWidth={role === "plain" ? 1 : 1.4}
      />
      <text
        transform={faceTextMatrix("left", box.x + size * 0.22, box.y + box.d, h * 0.2)}
        fontSize={fs}
        fontWeight={700}
        fill={DARK.includes(role) ? "#ffffff" : "var(--iso-slab-left)"}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </text>
    </g>
  );
});

/** Floor rectangle on the 45° plane: front face + top face. */
function Floor({
  t0,
  t1,
  d0,
  d1,
  testId,
}: {
  t0: number;
  t1: number;
  d0: number;
  d1: number;
  testId?: string;
}) {
  const stroke = {
    stroke: "var(--iso-edge)",
    strokeWidth: 1.2,
    vectorEffect: "non-scaling-stroke" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <g data-testid={testId}>
      <polygon
        points={pts([P(t0, d1, 0), P(t1, d1, 0), P(t1, d1, -FLOOR_H), P(t0, d1, -FLOOR_H)])}
        fill="var(--iso-slab-left)"
        {...stroke}
      />
      <polygon
        points={pts([P(t0, d0, 0), P(t1, d0, 0), P(t1, d1, 0), P(t0, d1, 0)])}
        fill="var(--iso-slab-top)"
        {...stroke}
      />
    </g>
  );
}

/** Flat square footprint (ghost cell) at grid position (r, c). */
function Ghost({ r, c, dir }: { r: number; c: number; dir: string }) {
  return (
    <polygon
      data-ghost={dir}
      points={pts([
        P(c * U - CUBE / 2, r * UD - CUBE / 2, 0),
        P(c * U + CUBE / 2, r * UD - CUBE / 2, 0),
        P(c * U + CUBE / 2, r * UD + CUBE / 2, 0),
        P(c * U - CUBE / 2, r * UD + CUBE / 2, 0),
      ])}
      fill="var(--viz-swap)"
      fillOpacity={0.14}
      stroke="var(--viz-swap)"
      strokeDasharray="4 3"
      strokeWidth={1.6}
      vectorEffect="non-scaling-stroke"
    />
  );
}

/** Role of a cell in the state (shared by the grid cube and its memory twin). */
export function roleOf(s: GridState, id: string): CubeRole {
  if (s.phase) return ROW_ROLES[Number(id.split("-")[0]) % ROW_ROLES.length];
  if (s.cur === id) return "compare";
  if (s.focus === id) return s.probes ? "write" : "compare";
  if (s.probes?.some((p) => p.ok && `${p.r}-${p.c}` === id)) return "found";
  if (s.visited.includes(id)) return "read";
  return "plain";
}

export interface GridSceneProps {
  state: GridState;
  testId?: string;
}

/**
 * GridScene: the matrix as cubes on a 45° floor (columns run left to right on
 * screen, rows come toward the viewer). With `memory`, the same cells appear
 * below as ONE long strip in row-major order, banded by row, with stride arcs,
 * cache-line frames and a link from the grid cell to its memory cell.
 */
export function GridScene({ state: s, testId = "grid-scene" }: GridSceneProps) {
  const R = s.rows;
  const C = s.cols;
  const n = s.cells.length;
  // grid layout
  const gt0 = -U / 2 - PADF;
  const gt1 = (C - 1) * U + U / 2 + PADF;
  const gd0 = -UD / 2 - PADF;
  const gd1 = (R - 1) * UD + UD / 2 + PADF;
  // memory strip, centred under the grid
  const sd = gd1 + GAP + PADF + US / 2;
  const st0 = ((C - 1) * U) / 2 - ((n - 1) * US) / 2;
  const stripT = (k: number) => st0 + k * US;
  const mt0 = st0 - US / 2 - PADF * 0.6;
  const mt1 = stripT(n - 1) + US / 2 + PADF * 0.6;
  const md0 = sd - US / 2 - PADF * 0.6;
  const md1 = sd + US / 2 + PADF * 0.6;
  const probes = !!s.probes;

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const extra = probes ? UD : 0;
    const corners: Pt[] = [
      P(gt0 - extra, gd0 - extra, CUBE_H + 1.2),
      P(gt1 + extra, gd0 - extra, CUBE_H + 1.2),
      P(gt0 - extra, gd1 + extra, -FLOOR_H),
      P(gt1 + extra, gd1 + extra, -FLOOR_H),
    ];
    if (s.memory)
      corners.push(
        P(mt0, md1, -FLOOR_H),
        P(mt1, md1, -FLOOR_H),
        P(mt0, md0, SCUBE_H + 1.4),
        P(mt1, md0, SCUBE_H + 1.4),
      );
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
      { top: 56, right: narrow ? 14 : 40, bottom: narrow ? 96 : 92, left: narrow ? 22 : 100 },
      120,
    );
  }, [size.width, size.height, gt0, gt1, gd0, gd1, mt0, mt1, md0, md1, s.memory, probes, narrow]);

  const byId = new Map(s.cells.map((x) => [x.id, x]));
  /** memory position of an id: its ORIGINAL row-major index (the strip never moves) */
  const kOf = (id: string) => {
    const [r, c] = id.split("-").map(Number);
    return flatIndex(r, c, C);
  };
  const cellAt = (r: number, c: number) => P(c * U, r * UD, 0);
  const stripAt = (k: number) => P(stripT(k), sd, 0);
  const gridTop = (r: number, c: number) => P(c * U, r * UD, CUBE_H);
  const stripTop = (k: number) => P(stripT(k), sd, SCUBE_H);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });
  const screenOf = (t: number, d: number, z: number) => {
    const w = world(t, d);
    return toScreen(cam, w.x, w.y, z);
  };

  const linkId = s.cur ?? s.focus;
  const focusCell = linkId ? byId.get(linkId) : undefined;
  const arc = s.memory && s.stride ? s.stride : null;
  const arcPts = arc
    ? Array.from({ length: 21 }, (_, q) => {
        const u = q / 20;
        const lift = 0.35 + Math.min(0.75, 0.1 * Math.abs(arc.to - arc.from));
        return P(
          stripT(arc.from + (arc.to - arc.from) * u),
          sd,
          SCUBE_H + 0.1 + lift * Math.sin(Math.PI * u),
        );
      })
    : [];
  const sorted = [...s.cells].sort((a, b) => a.r - b.r || a.c - b.c);
  const ghosts = (s.probes ?? []).filter((p) => !p.ok);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-dims={`${R}x${C}`}
      data-cur={s.cur ?? ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Πίνακας ${R}×${C}${s.memory ? " και η ίδια μνήμη ως μία σειρά" : ""}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {/* ghosts behind the grid (row −1) */}
              {ghosts
                .filter((p) => p.r < 0)
                .map((p) => (
                  <Ghost key={`gb${p.dir}`} r={p.r} c={p.c} dir={p.dir} />
                ))}
              <Floor t0={gt0} t1={gt1} d0={gd0} d1={gd1} testId="grid-floor" />
              {Array.from({ length: R - 1 }, (_, r) => (
                <polyline
                  key={`hr${r}`}
                  points={pts([P(gt0 + 0.2, (r + 0.5) * UD, 0), P(gt1 - 0.2, (r + 0.5) * UD, 0)])}
                  stroke="var(--iso-ghost)"
                  strokeOpacity={0.4}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {sorted.map((x) => (
                <Cube
                  key={x.id}
                  size={CUBE}
                  h={CUBE_H}
                  label={String(x.v)}
                  role={roleOf(s, x.id)}
                  at={cellAt(x.r, x.c)}
                  fs={0.38}
                  testId={`cell-${x.id}`}
                />
              ))}
              {/* ghosts beside or in front of the grid */}
              {ghosts
                .filter((p) => p.r >= 0)
                .map((p) => (
                  <Ghost key={`gf${p.dir}`} r={p.r} c={p.c} dir={p.dir} />
                ))}
              {/* neighbour probes */}
              {s.probes &&
                focusCell &&
                s.probes.map((p) => {
                  const a = P(focusCell.c * U, focusCell.r * UD, CUBE_H + 0.12);
                  const b = P(
                    (focusCell.c + (p.c - focusCell.c) * 0.72) * U,
                    (focusCell.r + (p.r - focusCell.r) * 0.72) * UD,
                    CUBE_H + 0.12,
                  );
                  return (
                    <line
                      key={`pa${p.dir}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={p.ok ? "var(--viz-done)" : "var(--viz-swap)"}
                      strokeWidth={3}
                      strokeLinecap="round"
                      markerEnd={p.ok ? "url(#grid-arrow-ok)" : "url(#grid-arrow-bad)"}
                      vectorEffect="non-scaling-stroke"
                      data-probe={p.dir}
                      data-ok={p.ok}
                    />
                  );
                })}

              {s.memory && (
                <>
                  <Floor t0={mt0} t1={mt1} d0={md0} d1={md1} testId="memory-floor" />
                  {Array.from({ length: R }, (_, r) => (
                    <polygon
                      key={`band${r}`}
                      points={pts([
                        P(stripT(r * C) - US / 2 + 0.04, md0 + 0.06, 0),
                        P(stripT((r + 1) * C - 1) + US / 2 - 0.04, md0 + 0.06, 0),
                        P(stripT((r + 1) * C - 1) + US / 2 - 0.04, md1 - 0.06, 0),
                        P(stripT(r * C) - US / 2 + 0.04, md1 - 0.06, 0),
                      ])}
                      fill={BAND[r % BAND.length]}
                      fillOpacity={0.3}
                      data-band={r}
                    />
                  ))}
                  {s.cache &&
                    Array.from({ length: Math.ceil(n / LINE) }, (_, l) => {
                      const on = s.cache!.line === l;
                      const a = stripT(l * LINE) - US / 2 + 0.08;
                      const b = stripT(Math.min(n, (l + 1) * LINE) - 1) + US / 2 - 0.08;
                      return (
                        <polygon
                          key={`ln${l}`}
                          points={pts([
                            P(a, md0 + 0.02, 0.01),
                            P(b, md0 + 0.02, 0.01),
                            P(b, md1 - 0.02, 0.01),
                            P(a, md1 - 0.02, 0.01),
                          ])}
                          fill="none"
                          stroke={on ? "var(--accent)" : "var(--iso-ghost)"}
                          strokeWidth={on ? 2.6 : 1}
                          strokeDasharray={on ? undefined : "3 3"}
                          vectorEffect="non-scaling-stroke"
                          data-line={l}
                          data-loaded={on}
                        />
                      );
                    })}
                  {s.cells
                    .map((x) => ({ x, k: kOf(x.id) }))
                    .sort((a, b) => a.k - b.k)
                    .map(({ x, k }) => (
                      <Cube
                        key={`m${x.id}`}
                        size={SCUBE}
                        h={SCUBE_H}
                        label={String(x.v)}
                        role={roleOf(s, x.id)}
                        at={stripAt(k)}
                        fs={0.3}
                        testId={`mem-${k}`}
                      />
                    ))}
                  {arc && (
                    <polyline
                      points={pts(arcPts)}
                      fill="none"
                      stroke={
                        Math.abs(arc.to - arc.from) === 1 ? "var(--accent)" : "var(--viz-swap)"
                      }
                      strokeWidth={2.2}
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                      data-testid="stride-arc"
                    />
                  )}
                  {focusCell && (
                    <polyline
                      points={pts([gridTop(focusCell.r, focusCell.c), stripTop(kOf(focusCell.id))])}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={1.8}
                      strokeDasharray="2 4"
                      vectorEffect="non-scaling-stroke"
                      data-testid="mem-link"
                    />
                  )}
                </>
              )}
              <defs>
                {(
                  [
                    ["grid-arrow-ok", "var(--viz-done)"],
                    ["grid-arrow-bad", "var(--viz-swap)"],
                  ] as const
                ).map(([id, color]) => (
                  <marker
                    key={id}
                    id={id}
                    viewBox="0 0 10 10"
                    refX="6"
                    refY="5"
                    markerWidth="4"
                    markerHeight="4"
                    orient="auto-start-reverse"
                  >
                    <path d="M0,0 L10,5 L0,10 z" fill={color} />
                  </marker>
                ))}
              </defs>
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {/* column indexes under the grid, row labels on its left */}
            {Array.from({ length: C }, (_, c) => {
              const p = screenOf(c * U, gd0, 0);
              return (
                <div
                  key={`ct${c}`}
                  className="text-muted absolute font-mono text-[11px] tabular-nums"
                  style={{ left: p.x, top: p.y - 4, transform: "translate(-50%, -100%)" }}
                  data-testid={`col-${c}`}
                >
                  {c}
                </div>
              );
            })}
            {Array.from({ length: R }, (_, r) => {
              const p = screenOf(gt0, r * UD, 0);
              return narrow ? (
                <div
                  key={`rl${r}`}
                  className="text-muted absolute font-mono text-[11px]"
                  style={{ left: p.x - 6, top: p.y, transform: "translate(-100%, -50%)" }}
                >
                  {r}
                </div>
              ) : (
                <StageLabel
                  key={`rl${r}`}
                  x={p.x}
                  y={p.y}
                  side="left"
                  leader={12}
                  tone="muted"
                  className="text-[11.5px]"
                >
                  γραμμή {r}
                </StageLabel>
              );
            })}
            {s.memory &&
              Array.from({ length: n }, (_, k) => {
                const p = screenOf(stripT(k), md1, -FLOOR_H);
                return (
                  <div
                    key={`sk${k}`}
                    className="text-muted absolute font-mono text-[10.5px] tabular-nums"
                    style={{ left: p.x, top: p.y + 2, transform: "translateX(-50%)" }}
                  >
                    {k}
                  </div>
                );
              })}
            {s.memory &&
              Array.from({ length: R }, (_, r) => {
                const p = screenOf((stripT(r * C) + stripT((r + 1) * C - 1)) / 2, md1, -FLOOR_H);
                return (
                  <div
                    key={`bl${r}`}
                    className="absolute text-[11.5px] font-semibold whitespace-nowrap"
                    style={{
                      left: p.x,
                      top: p.y + 18,
                      transform: "translateX(-50%)",
                      color: BAND[r % BAND.length],
                    }}
                    data-testid={`band-label-${r}`}
                  >
                    {narrow ? `γρ. ${r}` : `γραμμή ${r}`}
                  </div>
                );
              })}
            {s.memory && !narrow && (
              <StageLabel
                x={screenOf(mt0, sd, 0).x}
                y={screenOf(mt0, sd, 0).y}
                side="left"
                leader={12}
                tone="muted"
                className="text-[11.5px]"
              >
                μνήμη
              </StageLabel>
            )}
            {focusCell && !s.probes && (
              <StageLabel
                x={
                  toS(s.memory ? stripTop(kOf(focusCell.id)) : gridTop(focusCell.r, focusCell.c)).x
                }
                y={
                  toS(s.memory ? stripTop(kOf(focusCell.id)) : gridTop(focusCell.r, focusCell.c)).y
                }
                side="up"
                leader={26}
                tone="ink"
                className="font-mono text-[12.5px]"
                testId="cell-chip"
              >
                {s.memory
                  ? `(${focusCell.r}, ${focusCell.c}) → k = ${kOf(focusCell.id)}`
                  : `m[${focusCell.r}][${focusCell.c}] = ${focusCell.v}`}
              </StageLabel>
            )}
            {arc && Math.abs(arc.to - arc.from) !== 1 && (
              <StageLabel
                x={toS(arcPts[10]).x}
                y={toS(arcPts[10]).y}
                side="up"
                leader={8}
                tone={Math.abs(arc.to - arc.from) === 1 ? "accent" : "danger"}
                className="font-mono text-[12px]"
                testId="stride-chip"
              >
                {arc.to - arc.from >= 0 ? "+" : "−"}
                {Math.abs(arc.to - arc.from)}
              </StageLabel>
            )}
            {ghosts.map((p) => {
              const q = toS(P(p.c * U, p.r * UD, 0.1));
              return (
                <StageLabel
                  key={`pc${p.dir}`}
                  x={q.x}
                  y={q.y}
                  side={p.r < 0 ? "up" : "right"}
                  leader={14}
                  tone="danger"
                  className="font-mono text-[12px]"
                  testId={`probe-out-${p.dir}`}
                >
                  ({p.r}, {p.c}) εκτός
                </StageLabel>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
