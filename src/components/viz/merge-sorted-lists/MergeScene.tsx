"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { Block, DARK, FLOOR_H, P, pts, T_PTR, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { DUMMY, hex, valuesFrom, type MergeState } from "@/lib/algorithms/merge-sorted-lists/merge";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/** node: one block with the value; addresses are in the memory table */
const VW = 1.1;
const ND = 1.0;
const NH = 0.85;
/** column spacing, and depth between the three lanes */
const SP = 1.8;
const ROW = 4.0;
const PAD = 0.55;
const LANE = { a: 0, r: ROW, b: 2 * ROW } as const;

export const ROLE_A: CubeRole = "read";
export const ROLE_B: CubeRole = "move";

export interface MergeSceneProps {
  state: MergeState;
  testId?: string;
}

/**
 * MergeScene: list A in the back lane, list B in the front lane, the result in
 * the middle. Every node stands in the column of its place in the final
 * order, so splicing it in is a straight move into the middle lane, and every
 * pointer runs left to right. Nodes keep their list's colour, so the result
 * shows how the two lists were zipped together.
 */
export function MergeScene({ state: s, testId = "merge-scene" }: MergeSceneProps) {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const cols = s.nodes.length;
  const W = cols * SP + VW + 1.0;
  const T0 = 0.5;
  const tOf = (col: number) => T0 + col * SP;
  const pos = (id: string) => {
    if (id === DUMMY) return { t: tOf(0), d: LANE.r };
    const n = byId.get(id)!;
    const lane = s.merged.includes(id) ? LANE.r : LANE[n.from];
    return { t: tOf(s.col[id]), d: lane };
  };

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const corners = [
      P(-PAD, -0.4, NH + 1.0),
      P(W + PAD, -0.4, NH + 1.0),
      P(-PAD, LANE.b + ND + PAD, -FLOOR_H),
      P(W + PAD, LANE.b + ND + PAD, -FLOOR_H),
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
        ? { top: 44, right: 10, bottom: 54, left: 10 }
        : { top: 56, right: 24, bottom: 76, left: 24 },
      120,
    );
  }, [size.width, size.height, W, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const roleOf = (id: string): CubeRole => {
    if (s.comparing && (id === s.a || id === s.b)) return "compare";
    return byId.get(id)!.from === "a" ? ROLE_A : ROLE_B;
  };

  const dot = (id: string): [number, number, number] => {
    const p = pos(id);
    return [p.t + VW / 2, p.d + ND / 2, NH];
  };
  const arrow = (from: string, to: string) => {
    const [ft, fd, fz] = dot(from);
    const q = pos(to);
    const tt = q.t + 0.12;
    const td = q.d + ND / 2;
    const lift = 0.45 + 0.08 * Math.min(4, Math.abs(q.t - ft) / SP);
    return Array.from({ length: 17 }, (_, k) => {
      const u = k / 16;
      return P(ft + (tt - ft) * u, fd + (td - fd) * u, fz + 0.03 + lift * Math.sin(Math.PI * u));
    });
  };

  const links: { from: string; to: string }[] = [
    ...(s.dummy && s.dummyNext ? [{ from: DUMMY, to: s.dummyNext }] : []),
    ...s.nodes.filter((n) => n.next).map((n) => ({ from: n.id, to: n.next! })),
  ];
  const merged = valuesFrom(s, s.dummy ? DUMMY : s.head);
  const top = (id: string) => {
    const p = pos(id);
    return toS(P(p.t + VW / 2, p.d + ND / 2, NH));
  };
  const under = (id: string) => {
    const p = pos(id);
    return toS(P(p.t + VW / 2, p.d + ND, 0));
  };
  const laneEnd = (lane: number) => toS(P(tOf(cols) + VW / 2, lane + ND / 2, 0));

  const node = (id: string) => {
    const n = byId.get(id)!;
    const p = pos(id);
    const role = roleOf(id);
    const o = P(p.t, p.d, 0);
    const vc = P(VW / 2, ND, NH / 2);
    const d = P(VW / 2, ND / 2, NH);
    return (
      <g
        key={id}
        className="arr-slide"
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-testid={`mnode-${n.v}-${n.from}`}
        data-role={role}
        data-lane={s.merged.includes(id) ? "r" : n.from}
        data-next={n.next ? hex(byId.get(n.next)!.addr) : "null"}
      >
        <Block t0={0} t1={VW} d0={0} d1={ND} h={NH} tone={ARR_TONES[role]} strokeWidth={1.5} />
        <circle cx={d.x} cy={d.y} r={0.075} fill="#ffffff" />
        <text
          x={vc.x}
          y={vc.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={0.48}
          fontWeight={700}
          fill={DARK.includes(role) ? "#ffffff" : "#3a2a00"}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {n.v}
        </text>
      </g>
    );
  };

  const dummyEl = (() => {
    const o = P(tOf(0), LANE.r, 0);
    const vc = P(VW / 2, ND, NH / 2);
    const d = P(VW / 2, ND / 2, NH);
    return (
      <g
        style={{ transform: `translate(${o.x}px, ${o.y}px)`, transition: "opacity 0.4s" }}
        className={cn(!s.dummy && "opacity-25")}
        data-testid="dummy-node"
        data-next={s.dummyNext ? hex(byId.get(s.dummyNext)!.addr) : "null"}
      >
        <Block t0={0} t1={VW} d0={0} d1={ND} h={NH} tone={T_PTR} dashed />
        <circle cx={d.x} cy={d.y} r={0.075} fill="var(--iso-slab-left)" />
        <text
          x={vc.x}
          y={vc.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={0.24}
          fontWeight={600}
          fill="#3a3f4b"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          dummy
        </text>
      </g>
    );
  })();

  const started = s.dummy || s.head !== undefined;
  const order = [...s.nodes].sort((x, y) => pos(x.id).d - pos(y.id).d || pos(x.id).t - pos(y.id).t);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-merged={merged.join(",")}
      data-a={s.a ? byId.get(s.a)!.v : "null"}
      data-b={s.b ? byId.get(s.b)!.v : "null"}
      data-tail={s.tail === undefined ? "" : s.tail === DUMMY ? "dummy" : byId.get(s.tail)!.v}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Συγχώνευση: αποτέλεσμα ${merged.join(" → ") || "κενό"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["mg-arrow", "var(--text-2)"],
                  ["mg-arrow-hot", "var(--accent)"],
                  ["mg-arrow-kept", "var(--viz-done)"],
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
              <Block
                t0={-PAD}
                t1={W + PAD}
                d0={-0.5}
                d1={LANE.b + ND + 0.5}
                h={FLOOR_H}
                z0={-FLOOR_H}
                tone={T_SLAB}
              />
              {/* lane guides */}
              {(Object.entries(LANE) as [keyof typeof LANE, number][]).map(([k, d]) => (
                <polygon
                  key={k}
                  points={pts([
                    P(T0 - 0.25, d - 0.18, 0),
                    P(W, d - 0.18, 0),
                    P(W, d + ND + 0.18, 0),
                    P(T0 - 0.25, d + ND + 0.18, 0),
                  ])}
                  fill={k === "r" ? "var(--viz-done)" : "none"}
                  fillOpacity={k === "r" ? 0.08 : 0}
                  stroke="var(--iso-ghost)"
                  strokeDasharray="3 4"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                  data-lane-guide={k}
                />
              ))}
              {(
                [
                  ["a", "A"],
                  ["b", "B"],
                ] as const
              ).map(([k, label]) => (
                <text
                  key={k}
                  x={P(tOf(0) + VW / 2, LANE[k] + ND / 2, 0).x}
                  y={P(tOf(0) + VW / 2, LANE[k] + ND / 2, 0).y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.62}
                  fontWeight={700}
                  fill={k === "a" ? "var(--viz-active)" : "var(--viz-visited)"}
                  opacity={0.75}
                >
                  {label}
                </text>
              ))}
              {!started && (
                <text
                  x={P(tOf(0) + VW / 2, LANE.r + ND / 2, 0).x}
                  y={P(tOf(0) + VW / 2, LANE.r + ND / 2, 0).y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.3}
                  fill="var(--viz-done)"
                >
                  αποτέλεσμα
                </text>
              )}
              {started && dummyEl}
              {order.map((n) => node(n.id))}
              {links.map(({ from, to }) => {
                const hot = s.wrote?.from === from && !s.wrote.same;
                const kept = s.wrote?.from === from && s.wrote.same;
                return (
                  <polyline
                    key={`l${from}`}
                    points={pts(arrow(from, to))}
                    fill="none"
                    stroke={hot ? "var(--accent)" : kept ? "var(--viz-done)" : "var(--text-2)"}
                    strokeWidth={hot || kept ? 3 : 1.9}
                    strokeOpacity={from === DUMMY && !s.dummy ? 0.3 : 1}
                    markerEnd={
                      hot ? "url(#mg-arrow-hot)" : kept ? "url(#mg-arrow-kept)" : "url(#mg-arrow)"
                    }
                    data-write={hot ? "changed" : kept ? "kept" : undefined}
                    vectorEffect="non-scaling-stroke"
                    data-link={from === DUMMY ? "dummy" : byId.get(from)!.v}
                  />
                );
              })}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {s.a !== undefined && started && (
              <StageLabel
                x={s.a ? top(s.a).x : laneEnd(LANE.a).x}
                y={s.a ? top(s.a).y : laneEnd(LANE.a).y}
                side="up"
                leader={s.a ? 26 : 12}
                tone="accent"
                className="font-mono text-[12.5px] font-semibold"
                testId="a-chip"
              >
                {s.a ? "a" : "a = null"}
              </StageLabel>
            )}
            {s.b !== undefined && started && (
              <StageLabel
                x={s.b ? under(s.b).x : laneEnd(LANE.b).x}
                y={s.b ? under(s.b).y : laneEnd(LANE.b).y}
                side="down"
                leader={s.b ? 14 : 12}
                tone="accent"
                className="font-mono text-[12.5px] font-semibold"
                testId="b-chip"
              >
                {s.b ? "b" : "b = null"}
              </StageLabel>
            )}
            {s.tail !== undefined && s.dummy && (
              <StageLabel
                x={under(s.tail).x}
                y={under(s.tail).y}
                side="down"
                leader={12}
                tone="compare"
                className="font-mono text-[12.5px] font-semibold"
                testId="tail-chip"
              >
                tail
              </StageLabel>
            )}
            {s.head !== undefined && s.head && (
              <StageLabel
                x={top(s.head).x}
                y={top(s.head).y}
                side="up"
                leader={26}
                tone="ink"
                className="font-mono text-[12.5px]"
                testId="head-chip"
              >
                head = {hex(byId.get(s.head)!.addr)}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
