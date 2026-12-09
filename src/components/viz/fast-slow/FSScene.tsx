"use client";

import { useMemo } from "react";
import { ARR_TONES } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { Block, FLOOR_H, P, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { shape, valueOf, type FSState } from "@/lib/algorithms/fast-slow/floyd";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/** node box */
const NW = 1.2;
const ND = 1.1;
const NH = 0.9;
/** distance between node columns, and between the two rows of the loop */
const SP = 2.15;
const ROW_D = 3.5;
const PAD = 0.6;
const NULL_W = 0.8;

export const T_SLOW: IsoTone = {
  top: "var(--viz-pointer)",
  left: "#0b6f66",
  right: "#095a53",
  edge: "var(--iso-edge)",
};
export const T_FAST = ARR_TONES.compare;
export const T_HIT = ARR_TONES.found;
export const T_NODE = ARR_TONES.plain;

type Pos = { t: number; d: number };

/**
 * Where each node stands. A list that ends in null is one row. A list with a
 * loop is drawn as the letter ρ: the nodes before the loop in a row, then the
 * loop as a ring of two rows (top row left → right, bottom row right → left).
 */
export function layoutOf(s: FSState) {
  const { mu, lambda, order, entry } = shape(s);
  const pos = new Map<string, Pos>();
  let nullAt: Pos | null = null;
  let ring: Pos | null = null;
  if (!lambda) {
    order.forEach((id, i) => pos.set(id, { t: i * SP, d: 0 }));
    nullAt = { t: order.length * SP + (NW - NULL_W) / 2, d: (ND - NULL_W) / 2 };
  } else {
    order.slice(0, mu).forEach((id, i) => pos.set(id, { t: i * SP, d: 0 }));
    const loop = order.slice(mu);
    const top = Math.ceil(lambda / 2);
    const bottom = lambda - top;
    loop.forEach((id, j) => {
      if (j < top) return pos.set(id, { t: (mu + j) * SP, d: 0 });
      const b = j - top;
      const col = bottom === top ? top - 1 - b : (top - 1) * (1 - (b + 0.5) / bottom);
      pos.set(id, { t: (mu + col) * SP, d: ROW_D });
    });
    if (lambda >= 2) {
      const cs = loop.map((id) => pos.get(id)!);
      ring = {
        t: cs.reduce((a, c) => a + c.t, 0) / cs.length + NW / 2,
        d: cs.reduce((a, c) => a + c.d, 0) / cs.length + ND / 2,
      };
    }
  }
  // anything unreachable (not used by the lessons) goes after the row
  let extra = order.length + 1;
  for (const n of s.nodes) if (!pos.has(n.id)) pos.set(n.id, { t: extra++ * SP, d: 0 });
  const last = order.at(-1) ?? null;
  return {
    pos,
    nullAt,
    ring,
    mu,
    lambda,
    order,
    back: lambda && last ? { from: last, to: entry! } : null,
  };
}

/** Catmull–Rom through the points, sampled. */
function spline(ps: [number, number, number][], per = 6): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < ps.length - 1; i++) {
    const p0 = ps[Math.max(0, i - 1)];
    const p1 = ps[i];
    const p2 = ps[i + 1];
    const p3 = ps[Math.min(ps.length - 1, i + 2)];
    for (let q = 0; q < per; q++) {
      const u = q / per;
      const c = (k: number) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * u +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
      out.push(P(c(0), c(1), c(2)));
    }
  }
  const e = ps[ps.length - 1];
  out.push(P(e[0], e[1], e[2]));
  return out;
}

/** Arrow from the top of node a to the near edge of node b, arched; `bulge` bends it sideways. */
function arc(a: Pos, b: Pos, lift: number, bulge: number): Pt[] {
  if (a === b || (a.t === b.t && a.d === b.d)) {
    // a node pointing to itself: a curl out to the right and back in
    const t = a.t;
    const d = a.d;
    return spline([
      [t + NW / 2, d + ND / 2, NH],
      [t + NW + 0.55, d - 0.15, NH + 0.55],
      [t + NW + 1.05, d + ND / 2, NH + 0.45],
      [t + NW + 0.55, d + ND + 0.2, NH + 0.3],
      [t + NW + 0.05, d + ND * 0.75, NH * 0.8],
    ]);
  }
  const at = a.t + NW / 2;
  const ad = a.d + ND / 2;
  const bt = b.t + NW / 2;
  const bd = b.d + ND / 2;
  if (Math.abs(bd - ad) > Math.abs(bt - at)) {
    // mostly front ↔ back: the loop runs clockwise, so going toward the viewer
    // is its right side and going away its left side. Arc out on that side,
    // from side edge to side edge, so the arrow never crosses a front face.
    const side = bd > ad ? 1 : -1;
    const ex = (p: Pos) => p.t + (side > 0 ? NW : 0);
    const out =
      (side > 0 ? Math.max(ex(a), ex(b)) : Math.min(ex(a), ex(b))) + side * (0.75 + lift * 0.4);
    return spline(
      [
        [ex(a), ad, NH * 0.62],
        [out - side * 0.15, ad + (bd - ad) * 0.18, NH * 0.62 + lift * 0.5],
        [out, (ad + bd) / 2, NH * 0.62 + lift * 0.6],
        [out - side * 0.15, ad + (bd - ad) * 0.82, NH * 0.62 + lift * 0.5],
        [ex(b) + side * 0.07, bd, NH * 0.62],
      ],
      5,
    );
  }
  const L = Math.hypot(bt - at, bd - ad);
  const ut = (bt - at) / L;
  const ud = (bd - ad) / L;
  const k =
    Math.min(ut ? NW / 2 / Math.abs(ut) : Infinity, ud ? ND / 2 / Math.abs(ud) : Infinity) + 0.06;
  const et = bt - ut * k;
  const ed = bd - ud * k;
  return Array.from({ length: 17 }, (_, q) => {
    const u = q / 16;
    const s = Math.sin(Math.PI * u);
    return P(
      at + (et - at) * u - ud * bulge * s,
      ad + (ed - ad) * u + ut * bulge * s,
      NH + lift * s,
    );
  });
}

export interface FSSceneProps {
  state: FSState;
  /** highlight the pointer that closes the loop (the "bug") */
  hotBack?: boolean;
  testId?: string;
}

/**
 * FSScene: the list on the 45° floor, with the two cursors as chips. The
 * pointers each cursor followed in the last round are drawn in its colour:
 * one for slow, two for fast.
 */
export function FSScene({ state: s, hotBack, testId = "fs-scene" }: FSSceneProps) {
  const L = layoutOf(s);
  const { pos, nullAt, ring } = L;
  const byId = new Map(s.nodes.map((n) => [n.id, n]));

  const tMax = Math.max(...[...pos.values()].map((p) => p.t + NW), nullAt ? nullAt.t + NULL_W : 0);
  const dMax = Math.max(...[...pos.values()].map((p) => p.d + ND));
  // the loop's side arcs bulge out of the ring: right of it always, left of it when there is no tail
  const T0 = -PAD - (L.lambda >= 2 && L.mu === 0 ? 1.0 : 0);
  const T1 = tMax + PAD + (L.lambda >= 2 ? 1.0 : 0);
  const D0 = -PAD;
  const D1 = dMax + PAD;

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const corners = [
      P(T0, D0, NH + 0.6),
      P(T1, D0, NH + 0.6),
      P(T0, D1, -FLOOR_H),
      P(T1, D1, -FLOOR_H),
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
      narrow
        ? { top: 84, right: 34, bottom: 52, left: 18 }
        : { top: 96, right: 28, bottom: 64, left: 28 },
      120,
    );
  }, [size.width, size.height, T0, T1, D0, D1, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const toneOf = (id: string): [IsoTone, string] => {
    if (s.entry === id) return [T_HIT, "entry"];
    if (s.met === id && s.phase !== "entry") return [T_HIT, "met"];
    if (s.slow === id) return [T_SLOW, "slow"];
    if (s.fast === id) return [T_FAST, "fast"];
    return [T_NODE, "node"];
  };

  const slowTrail = new Set(s.slowTrail);
  const fastTrail = new Set(s.fastTrail);
  const arrows = s.nodes
    .filter((n) => n.next && pos.has(n.next))
    .map((n) => {
      const a = pos.get(n.id)!;
      const b = pos.get(n.next!)!;
      const reverse = byId.get(n.next!)?.next === n.id && n.next !== n.id;
      const bulge = reverse ? 0.32 : 0;
      const isBack = L.back?.from === n.id;
      const trail =
        slowTrail.has(n.id) && fastTrail.has(n.id)
          ? "both"
          : slowTrail.has(n.id)
            ? "slow"
            : fastTrail.has(n.id)
              ? "fast"
              : "";
      return { n, a, b, bulge, isBack, trail };
    });

  const nodeOrder = [...s.nodes]
    .filter((n) => pos.has(n.id))
    .sort((x, y) => pos.get(x.id)!.d - pos.get(y.id)!.d || pos.get(x.id)!.t - pos.get(y.id)!.t);

  const top = (id: string) => {
    const p = pos.get(id)!;
    return toS(P(p.t + NW / 2, p.d + ND / 2, NH));
  };
  const under = (id: string) => {
    const p = pos.get(id)!;
    return toS(P(p.t + NW / 2, p.d + ND, 0));
  };
  const nullTop = nullAt ? toS(P(nullAt.t + NULL_W / 2, nullAt.d + NULL_W / 2, 0)) : null;
  const slowAt = s.slow && pos.has(s.slow) ? top(s.slow) : null;
  const fastAt = s.fast && pos.has(s.fast) ? top(s.fast) : s.fast === null ? nullTop : null;
  const lastRound = s.rounds.at(-1);
  const showGap = s.phase === "cycle" && !s.met && lastRound?.gap != null && ring;
  const headPos = s.head ? pos.get(s.head) : undefined;

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-slow={valueOf(s, s.slow) ?? "null"}
      data-fast={valueOf(s, s.fast) ?? "null"}
      data-met={valueOf(s, s.met ?? null) ?? ""}
      data-entry={valueOf(s, s.entry ?? null) ?? ""}
      data-shape={`${L.mu},${L.lambda}`}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Λίστα ${L.order.map((id) => byId.get(id)!.v).join(" → ")}${
              L.lambda ? ` και πίσω στο ${valueOf(s, L.back!.to)}` : " → null"
            }. slow στο ${valueOf(s, s.slow) ?? "null"}, fast στο ${valueOf(s, s.fast) ?? "null"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["fs-arrow", "var(--text-2)"],
                  ["fs-arrow-slow", "var(--viz-pointer)"],
                  ["fs-arrow-fast", "var(--viz-compare)"],
                  ["fs-arrow-bug", "var(--viz-swap)"],
                ] as const
              ).map(([id, color]) => (
                <marker
                  key={id}
                  id={id}
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="4.5"
                  markerHeight="4.5"
                  orient="auto-start-reverse"
                >
                  <path d="M0,0 L10,5 L0,10 z" fill={color} />
                </marker>
              ))}
            </defs>
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              <Block t0={T0} t1={T1} d0={D0} d1={D1} h={FLOOR_H} z0={-FLOOR_H} tone={T_SLAB} />

              {/* the end of a list without a loop */}
              {nullAt && (
                <g data-testid="null-tile">
                  <polygon
                    points={pts([
                      P(nullAt.t, nullAt.d, 0),
                      P(nullAt.t + NULL_W, nullAt.d, 0),
                      P(nullAt.t + NULL_W, nullAt.d + NULL_W, 0),
                      P(nullAt.t, nullAt.d + NULL_W, 0),
                    ])}
                    fill={s.fast === null ? "var(--viz-compare)" : "none"}
                    fillOpacity={0.25}
                    stroke="var(--iso-ghost)"
                    strokeDasharray="4 3"
                    strokeWidth={1.3}
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    x={P(nullAt.t + NULL_W / 2, nullAt.d + NULL_W / 2, 0).x}
                    y={P(nullAt.t + NULL_W / 2, nullAt.d + NULL_W / 2, 0).y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={0.26}
                    fill="var(--text-2)"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    null
                  </text>
                </g>
              )}

              {/* where they met, during the second phase */}
              {s.phase === "entry" && s.met && s.met !== s.entry && pos.has(s.met) && (
                <polygon
                  points={(() => {
                    const p = pos.get(s.met)!;
                    return pts([
                      P(p.t - 0.18, p.d - 0.18, 0),
                      P(p.t + NW + 0.18, p.d - 0.18, 0),
                      P(p.t + NW + 0.18, p.d + ND + 0.18, 0),
                      P(p.t - 0.18, p.d + ND + 0.18, 0),
                    ]);
                  })()}
                  fill="none"
                  stroke="var(--viz-done)"
                  strokeWidth={1.6}
                  strokeDasharray="5 3"
                  vectorEffect="non-scaling-stroke"
                  data-testid="met-ring"
                />
              )}

              {nodeOrder.map((n) => {
                const p = pos.get(n.id)!;
                const [tone, role] = toneOf(n.id);
                const o = P(p.t, p.d, 0);
                const vc = P(NW / 2, ND, NH / 2);
                const dot = P(NW / 2, ND / 2, NH);
                const dark = role !== "node";
                return (
                  <g
                    key={n.id}
                    className="arr-slide"
                    style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
                    data-testid={`fnode-${n.v}`}
                    data-role={role}
                    data-next={valueOf(s, n.next) ?? "null"}
                  >
                    <Block t0={0} t1={NW} d0={0} d1={ND} h={NH} tone={tone} strokeWidth={1.5} />
                    <circle cx={dot.x} cy={dot.y} r={0.075} fill={dark ? "#ffffff" : "#4a5060"} />
                    <text
                      x={vc.x}
                      y={vc.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.46}
                      fontWeight={700}
                      fill={dark ? "#ffffff" : "#1f232b"}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {n.v}
                    </text>
                  </g>
                );
              })}

              {/* last node → null */}
              {nullAt && L.order.length > 0 && (
                <polyline
                  points={pts(
                    arc(
                      pos.get(L.order.at(-1)!)!,
                      { t: nullAt.t - (NW - NULL_W) / 2, d: 0 },
                      0.4,
                      0,
                    ),
                  )}
                  fill="none"
                  stroke="var(--iso-ghost)"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                  markerEnd="url(#fs-arrow)"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {arrows.map(({ n, a, b, bulge, isBack, trail }) => {
                const base = arc(a, b, isBack ? 0.75 : 0.5, bulge);
                const bug = isBack && hotBack;
                return (
                  <g
                    key={`a${n.id}`}
                    data-arrow={n.v}
                    data-trail={trail}
                    data-back={isBack || undefined}
                  >
                    <polyline
                      points={pts(base)}
                      fill="none"
                      stroke={
                        trail === "fast" || trail === "both"
                          ? "var(--viz-compare)"
                          : trail === "slow"
                            ? "var(--viz-pointer)"
                            : bug
                              ? "var(--viz-swap)"
                              : "var(--text-2)"
                      }
                      strokeWidth={trail || bug ? 3.2 : 2}
                      markerEnd={`url(#${
                        trail === "fast" || trail === "both"
                          ? "fs-arrow-fast"
                          : trail === "slow"
                            ? "fs-arrow-slow"
                            : bug
                              ? "fs-arrow-bug"
                              : "fs-arrow"
                      })`}
                      vectorEffect="non-scaling-stroke"
                    />
                    {trail === "both" && (
                      <polyline
                        points={pts(arc(a, b, isBack ? 0.45 : 0.22, bulge))}
                        fill="none"
                        stroke="var(--viz-pointer)"
                        strokeWidth={3.2}
                        markerEnd="url(#fs-arrow-slow)"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {headPos && (
              <StageLabel
                x={toS(P(headPos.t + NW / 2, headPos.d + ND, 0)).x}
                y={toS(P(headPos.t + NW / 2, headPos.d + ND, 0)).y}
                side="down"
                leader={14}
                tone="ink"
                className="font-mono text-[12px]"
                testId="head-chip"
              >
                head
              </StageLabel>
            )}
            {slowAt && (
              <StageLabel
                x={slowAt.x}
                y={slowAt.y}
                side="up"
                leader={30}
                shift={-28}
                tone="pointer"
                className="font-mono text-[12.5px] font-semibold"
                testId="slow-chip"
              >
                slow
              </StageLabel>
            )}
            {fastAt && (
              <StageLabel
                x={fastAt.x}
                y={fastAt.y}
                side="up"
                leader={58}
                shift={28}
                tone="compare"
                className="font-mono text-[12.5px] font-semibold"
                testId="fast-chip"
              >
                fast
              </StageLabel>
            )}
            {s.entry && pos.has(s.entry) && (
              <StageLabel
                x={under(s.entry).x}
                y={under(s.entry).y}
                side="down"
                leader={16}
                tone="ink"
                className="text-[12px]"
                testId="entry-chip"
              >
                αρχή κύκλου
              </StageLabel>
            )}
            {s.met && s.met !== s.entry && pos.has(s.met) && (
              <StageLabel
                x={under(s.met).x}
                y={under(s.met).y}
                side="down"
                leader={16}
                tone={s.phase === "entry" ? "muted" : "ink"}
                className="text-[12px]"
                testId="met-chip"
              >
                {s.phase === "entry" ? "σημείο συνάντησης" : "συνάντηση"}
              </StageLabel>
            )}
            {showGap && (
              <div
                className={cn(
                  "iso-follow absolute top-0 left-0 rounded-md border border-dashed px-2 py-0.5 text-[12px] whitespace-nowrap",
                  "border-[var(--viz-compare)] bg-[var(--surface)]/90 text-[var(--text)]",
                )}
                style={{
                  transform: `translate(${toS(P(ring!.t, 0, 0)).x}px, ${(toS(P(ring!.t, ND, 0)).y + toS(P(ring!.t, ROW_D, NH)).y) / 2}px) translate(-50%, -50%)`,
                }}
                data-testid="gap-badge"
              >
                fast → slow: <b className="font-mono">{lastRound!.gap}</b>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
