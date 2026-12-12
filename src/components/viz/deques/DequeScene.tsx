"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KT, ON_SLAB, P as O, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import type { DequeState, DItem } from "@/lib/algorithms/deques/deque";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const CW = 1.15;
const CD = 1.0;
const CH = 0.95;
const SP = 1.5;
const SLAB_H = 0.42;
const EDGE = CD / 2 + 0.22;
/** items kept on each departure tray */
const TRAY = 3;
type Row = "in" | "rail" | "out";

export interface DequeSceneProps {
  state: DequeState;
  testId?: string;
}

/**
 * DequeScene: a rail open at both ends, the items coupled like carriages.
 * Arrivals wait on a platform behind either end; departures go to the tray in
 * front of the end they left from. An item on the rail never moves: only the
 * two ends do.
 */
export function DequeScene({ state: s, testId = "deque-scene" }: DequeSceneProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const span = s.view.hi - s.view.lo + 1;
  const n = Math.max(7, span);
  const tOf = (col: number) => (col - (n - 1) / 2) * SP;
  const colOf = (pos: number) => pos - s.view.lo + Math.floor((n - span) / 2);
  const tL = tOf(0) - SP / 2 - 0.15;
  const tR = tOf(n - 1) + SP / 2 + 0.15;

  const lane = narrow ? 7 : 4.6;
  const D: Record<Row, number> = { in: -lane, rail: 0, out: lane };
  // columns are vertical on screen: the shear between rows is undone
  const shift = (d: number) => (SHEAR * Math.round(d / lane) * lane) / KT;
  const P = (t: number, d: number, z = 0) => O(t + shift(d), d, z);

  const cam: Camera = useMemo(() => {
    const l = O(tL, EDGE);
    const r = O(tR, -EDGE);
    return fitCamera(
      {
        minX: l.x,
        maxX: r.x,
        minY: O(0, -lane - CD / 2, CH + 0.1).y,
        maxY: O(0, lane + EDGE, -SLAB_H).y,
      },
      size.width || 800,
      size.height || 520,
      narrow
        ? { top: 56, right: 10, bottom: 72, left: 10 }
        : { top: 62, right: 24, bottom: 84, left: 24 },
      76,
    );
  }, [size.width, size.height, tL, tR, lane, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  type Placed = DItem & { row: Row; col: number; end?: "first" | "last"; fresh?: boolean };
  const left = s.outFirst.slice(-TRAY);
  const right = s.outLast.slice(-TRAY);
  const seq = (x: DItem) => Number(/^d(\d+)/.exec(x.id)?.[1] ?? 0);
  // sorted by arrival, so a cube keeps its DOM node and slides between rows
  const placed: Placed[] = [
    ...s.items.map((x) => ({ ...x, row: "rail" as const, col: colOf(x.pos) })),
    ...(s.gate
      ? [
          {
            ...s.gate.item,
            row: "in" as const,
            col: s.gate.side === "first" ? 0 : n - 1,
            end: s.gate.side,
            fresh: true,
          },
        ]
      : []),
    ...left.map((x, k) => ({ ...x, row: "out" as const, col: k, end: "first" as const })),
    ...right.map((x, k) => ({ ...x, row: "out" as const, col: n - 1 - k, end: "last" as const })),
  ].sort((a, b) => seq(a) - seq(b));

  const lastPair = new Set([left.at(-1)?.id, right.at(-1)?.id]);
  const roleOf = (p: Placed): CubeRole => {
    if (s.cmp && p.row === "out" && lastPair.has(p.id)) return s.cmp.ok ? "compare" : "over";
    // pairs of a palindrome check that already matched
    const tray = p.end === "first" ? s.outFirst : s.outLast;
    if (p.row === "out" && s.matched && tray.findIndex((x) => x.id === p.id) < s.matched)
      return "found";
    if (s.verdict && p.row === "rail") return "found";
    if (p.id === s.hot) {
      if (s.reading) return "compare";
      return p.row === "out" ? "over" : "write";
    }
    return p.row === "rail" ? "read" : "plain";
  };

  const cube = (p: Placed) => {
    const role = roleOf(p);
    const o = P(tOf(p.col), D[p.row]);
    const c = O(0, CD / 2, CH / 2);
    return (
      <g
        key={p.id}
        className="arr-slide"
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-testid={`ditem-${p.label}`}
        data-where={p.row}
        data-end={p.end}
        data-col={p.col}
        data-role={role}
      >
        <g className={p.fresh ? "iso-enter" : undefined}>
          <Block
            t0={-CW / 2}
            t1={CW / 2}
            d0={-CD / 2}
            d1={CD / 2}
            h={CH}
            tone={TONES[role]}
            hatch={role === "plain"}
          />
          <text
            x={c.x}
            y={c.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={p.label.length > 2 ? 0.46 : 0.6}
            fontWeight={700}
            fill={DARK.includes(role) ? "#ffffff" : "#2b2416"}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {p.label}
          </text>
        </g>
      </g>
    );
  };

  const slab = (key: string, row: Row, c0: number, c1: number, caption: string) => {
    const d = D[row];
    const t0 = tOf(c0) - SP / 2 - 0.15;
    const t1 = tOf(c1) + SP / 2 + 0.15;
    const mid = P((t0 + t1) / 2, d + EDGE, -SLAB_H / 2);
    return (
      <g key={key}>
        <Block
          t0={t0 + shift(d)}
          t1={t1 + shift(d)}
          d0={d - EDGE}
          d1={d + EDGE}
          h={SLAB_H}
          z0={-SLAB_H}
          tone={T_SLAB}
        />
        {row !== "rail" &&
          Array.from({ length: c1 - c0 + 1 }, (_, i) => {
            const t = tOf(c0 + i);
            return (
              <polygon
                key={i}
                points={pts([
                  P(t - CW / 2, d - CD / 2),
                  P(t + CW / 2, d - CD / 2),
                  P(t + CW / 2, d + CD / 2),
                  P(t - CW / 2, d + CD / 2),
                ])}
                fill="none"
                stroke="var(--iso-ghost)"
                strokeDasharray="4 4"
                strokeWidth={1.1}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        <text
          x={mid.x}
          y={mid.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={0.27}
          fontWeight={700}
          letterSpacing={0.05}
          fill={ON_SLAB}
        >
          {caption}
        </text>
      </g>
    );
  };

  /** the rail: sleepers and two tracks along the whole slab */
  const track = (
    <g>
      {Array.from({ length: 2 * n + 1 }, (_, i) => {
        const t = tL + 0.25 + (i * (tR - tL - 0.5)) / (2 * n);
        return (
          <polygon
            key={i}
            points={pts([
              P(t - 0.09, -0.46),
              P(t + 0.09, -0.46),
              P(t + 0.09, 0.46),
              P(t - 0.09, 0.46),
            ])}
            fill="var(--iso-ghost)"
            opacity={0.35}
          />
        );
      })}
      {[-0.28, 0.28].map((d) => (
        <line
          key={d}
          x1={P(tL, d).x}
          y1={P(tL, d).y}
          x2={P(tR, d).x}
          y2={P(tR, d).y}
          stroke="var(--text-2)"
          strokeWidth={2}
          strokeOpacity={0.6}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  );

  const outHot = [...left, ...right].some((x) => x.id === s.hot);
  /** arrow between two rows, next to the end column */
  const flow = (end: "first" | "last", from: Row, to: Row) => {
    const t = end === "first" ? tL + 0.35 : tR - 0.35;
    const a = P(t, D[from] + EDGE, -SLAB_H);
    const b = P(t, D[to] - EDGE, 0);
    const on = s.side === end && (to === "rail" ? s.gate !== undefined : outHot);
    const x = a.x + (end === "first" ? 0.15 : -0.15);
    return (
      <line
        key={`${end}-${to}`}
        x1={x}
        y1={a.y + 0.16}
        x2={x}
        y2={b.y - 0.14}
        stroke={on ? "var(--accent)" : "var(--iso-ghost)"}
        strokeWidth={on ? 3 : 1.8}
        markerEnd={on ? "url(#dq-flow-on)" : "url(#dq-flow)"}
        vectorEffect="non-scaling-stroke"
      />
    );
  };

  const under = (col: number) => toS(P(tOf(col), EDGE, -SLAB_H));
  const f = s.items[0];
  const l = s.items.at(-1);
  const one = f && l && f.id === l.id;
  const hotItem = s.hot ? placed.find((p) => p.id === s.hot) : undefined;
  const op = s.side === "first" ? "First" : "Last";
  const center = toS(P(0, D.out, 0.1));

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-items={s.items.map((x) => x.label).join(",")}
      data-gate={s.gate ? `${s.gate.side}:${s.gate.item.label}` : ""}
      data-out-first={s.outFirst.map((x) => x.label).join(",")}
      data-out-last={s.outLast.map((x) => x.label).join(",")}
      data-verdict={s.verdict === undefined ? "" : String(s.verdict)}
      data-error={s.error ?? ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Deque από μπροστά προς τα πίσω: ${s.items.map((x) => x.label).join(", ") || "κενό"}. Βγήκαν από μπροστά: ${s.outFirst.map((x) => x.label).join(", ") || "κανένα"}· από πίσω: ${s.outLast.map((x) => x.label).join(", ") || "κανένα"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["dq-flow", "var(--iso-ghost)"],
                  ["dq-flow-on", "var(--accent)"],
                ] as const
              ).map(([id, color]) => (
                <marker
                  key={id}
                  id={id}
                  viewBox="0 0 10 10"
                  refX="8"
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
              {slab("in-first", "in", 0, 0, "ΑΦΙΞΗ")}
              {slab("in-last", "in", n - 1, n - 1, "ΑΦΙΞΗ")}
              {slab("rail", "rail", 0, n - 1, "DEQUE")}
              {track}
              {slab("out-first", "out", 0, TRAY - 1, "ΕΞΟΔΟΣ ΜΠΡΟΣΤΑ")}
              {slab("out-last", "out", n - TRAY, n - 1, "ΕΞΟΔΟΣ ΠΙΣΩ")}
              {(["first", "last"] as const).flatMap((e) => [
                flow(e, "in", "rail"),
                flow(e, "rail", "out"),
              ])}
              {/* couplings between neighbours */}
              {s.items.slice(1).map((b, i) => {
                const a = s.items[i];
                const A = P(tOf(colOf(a.pos)) + CW / 2, 0, CH * 0.4);
                const B = P(tOf(colOf(b.pos)) - CW / 2, 0, CH * 0.4);
                return (
                  <line
                    key={`${a.id}~${b.id}`}
                    x1={A.x}
                    y1={A.y}
                    x2={B.x}
                    y2={B.y}
                    stroke="var(--text-2)"
                    strokeWidth={4}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
              {placed.map(cube)}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {f && (
              <StageLabel
                x={under(colOf(f.pos)).x}
                y={under(colOf(f.pos)).y}
                side="down"
                leader={10}
                tone="pointer"
                className="font-mono text-[12.5px] font-semibold"
                testId="first-chip"
              >
                {one ? "first, last" : "first"}
              </StageLabel>
            )}
            {l && !one && (
              <StageLabel
                x={under(colOf(l.pos)).x}
                y={under(colOf(l.pos)).y}
                side="down"
                leader={10}
                tone="compare"
                className="font-mono text-[12.5px] font-semibold"
                testId="last-chip"
              >
                last
              </StageLabel>
            )}
            {hotItem && !s.cmp && !narrow && (s.gate || hotItem.row === "out") && (
              <StageLabel
                x={
                  toS(
                    P(
                      tOf(hotItem.col) + (hotItem.end === "first" ? CW / 2 : -CW / 2),
                      D[hotItem.row],
                      CH * 0.5,
                    ),
                  ).x
                }
                y={toS(P(tOf(hotItem.col), D[hotItem.row], CH * 0.5)).y}
                side={hotItem.end === "first" ? "right" : "left"}
                leader={hotItem.end === "first" ? 22 : 30}
                tone={s.gate ? "ink" : "danger"}
                className="font-mono text-[12.5px]"
                testId="op-chip"
              >
                {s.gate ? `add${op}(${hotItem.label})` : `remove${op}() → ${hotItem.label}`}
              </StageLabel>
            )}
            {(s.cmp || s.verdict !== undefined) && (
              <StageLabel
                x={center.x}
                y={center.y}
                side="up"
                leader={12}
                tone={s.cmp ? (s.cmp.ok ? "compare" : "danger") : "done"}
                className="font-mono text-[13px] font-semibold"
                testId="cmp-chip"
              >
                {s.cmp ? `${s.cmp.a} ${s.cmp.ok ? "=" : "≠"} ${s.cmp.b}` : "true"}
              </StageLabel>
            )}
            {s.error && (
              <StageLabel
                x={toS(P(0, 0, 0)).x}
                y={toS(P(0, 0, 0)).y}
                side="up"
                leader={18}
                tone="danger"
                className="text-[12.5px] font-semibold"
                testId="error-chip"
              >
                {s.error}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
