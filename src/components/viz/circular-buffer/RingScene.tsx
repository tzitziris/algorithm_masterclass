"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KT, ON_SLAB, P, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { liveCells, type RingState } from "@/lib/algorithms/circular-buffer/ring";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

/* ---- the ring: the array bent into a circle, lying on the floor ---- */
const RX = 1.2;
const RY = 0.72;
const R_OUT = 3.7;
const R_IN = 2.15;
const R_MID = (R_OUT + R_IN) / 2;
const R_ARC = 1.8;
const R_HAND = 1.5;
/** height of a live cell and of an empty one */
const H_LIVE = 0.5;
const H_EMPTY = 0.1;
/** the dial (hands, hub, arc) floats between the two, so front cells do not cover it */
const H_DIAL = 0.3;
/** clock angle (0 = 12 o'clock, clockwise) → floor */
const RP = (r: number, a: number, z = 0): Pt => ({
  x: RX * r * Math.sin(a),
  y: -RY * r * Math.cos(a) - z,
});

/* ---- the flat array in front ---- */
const CW = 1.15;
const CD = 1.0;
const CH = 0.9;
const SP = 1.5;
const SLAB_H = 0.42;
const EDGE = CD / 2 + 0.2;
/** caption zone on the slab's left end */
const CAP = 1.6;

const HEAD = "var(--viz-pointer)";
const TAIL = "var(--viz-compare)";

export interface RingSceneProps {
  state: RingState;
  testId?: string;
}

/** An annular sector standing on the floor: the walls that face the viewer, then the top. */
function Wedge({ a0, a1, h, role }: { a0: number; a1: number; h: number; role: CubeRole | null }) {
  const N = 14;
  const at = (i: number) => a0 + ((a1 - a0) * i) / N;
  const outer = Array.from({ length: N + 1 }, (_, i) => [R_OUT, at(i)] as const);
  const inner = Array.from({ length: N + 1 }, (_, i) => [R_IN, at(N - i)] as const);
  const loop = [...outer, ...inner];
  const tone = role ? TONES[role] : T_SLAB;
  // loop edges that run right → left on screen face the viewer; join neighbours into one wall
  const walls: (readonly [number, number])[][] = [];
  let open = false;
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const faces = RP(q[0], q[1]).x < RP(p[0], p[1]).x - 1e-6;
    if (faces && open) walls[walls.length - 1].push(q);
    else if (faces) walls.push([p, q]);
    open = faces;
  });
  return (
    <>
      {walls.map((w, i) => (
        <polygon
          key={i}
          points={pts([
            ...w.map(([r, a]) => RP(r, a, h)),
            ...[...w].reverse().map(([r, a]) => RP(r, a, 0)),
          ])}
          fill={tone.left}
          stroke="var(--iso-edge)"
          strokeWidth={1.4}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <polygon
        points={pts(loop.map(([r, a]) => RP(r, a, h)))}
        fill={tone.top}
        stroke="var(--iso-edge)"
        strokeWidth={1.4}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </>
  );
}

/**
 * RingScene: one buffer shown twice. Behind, its cells bent into a ring with
 * head and tail as the hands of a clock; in front, the same cells as they lie
 * in memory. Advancing past the last cell is one ordinary tick on the ring and
 * a jump back to cell 0 in memory.
 */
export function RingScene({ state: s, testId = "ring-scene" }: RingSceneProps) {
  const n = s.cap;
  const step = (2 * Math.PI) / n;
  const mid = (k: number) => (k + 0.5) * step;

  // memory row, below the ring
  const rowY = RY * (R_OUT + 0.45) + CH + 0.8;
  const tOf = (k: number) => (k - (n - 1) / 2) * SP + CAP / 2;
  const tL = tOf(0) - SP / 2 - CAP;
  const tR = tOf(n - 1) + SP / 2 + 0.1;
  const M = (t: number, d: number, z = 0): Pt => {
    const p = P(t, d, z);
    return { x: p.x, y: p.y + rowY };
  };

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const rowHalf = (KT * (tR - tL)) / 2 + 0.3;
    const half = Math.max(rowHalf, RX * (R_OUT + 0.6));
    return fitCamera(
      { minX: -half, maxX: half, minY: -RY * (R_OUT + 0.4) - H_LIVE - 0.2, maxY: rowY + 1.35 },
      size.width || 800,
      size.height || 520,
      narrow
        ? { top: 50, right: 8, bottom: 96, left: 8 }
        : { top: 26, right: 24, bottom: 92, left: 24 },
      76,
    );
  }, [size.width, size.height, tL, tR, rowY, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const order = liveCells(s);
  const written = s.hot?.how === "write" ? s.hot.cell : null;
  const isLive = (k: number) => order.includes(k) || k === written;
  const roleOf = (k: number): CubeRole => {
    if (s.hot?.cell === k) return s.hot.how === "write" ? "write" : "over";
    return "read";
  };
  const ink = (role: CubeRole) => (DARK.includes(role) ? "#ffffff" : "#2b2416");
  const mono = { fontFamily: "var(--font-mono)" };

  // ring cells from back to front
  const back = Array.from({ length: n }, (_, k) => k).sort(
    (a, b) => Math.cos(mid(b)) - Math.cos(mid(a)),
  );

  // the queue as an arc from the oldest to the newest item
  const arc =
    s.size > 1
      ? Array.from({ length: 41 }, (_, i) =>
          RP(R_ARC, mid(s.head) + (step * (s.size - 1) * i) / 40, H_DIAL),
        )
      : null;

  const hand = (turns: number, color: string, width: number, id: string, length: number) => (
    <g style={{ transform: `scale(${RX}, ${RY})` }}>
      <g
        className="iso-follow"
        style={{ transform: `rotate(${((turns + 0.5) * 360) / n}deg)` }}
        data-hand={id}
        data-turns={turns}
      >
        <line
          x1={0}
          y1={-0.5}
          x2={0}
          y2={-length + 0.25}
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
        />
        <path
          d={`M${-width * 1.7},${-length + 0.32} L0,${-length - 0.06} L${width * 1.7},${-length + 0.32} z`}
          fill={color}
        />
      </g>
    </g>
  );

  const same = s.head === s.tail;
  const under = (k: number) => toS(M(tOf(k), EDGE, -SLAB_H));
  const lostAt = s.lost !== undefined ? (s.hot?.cell ?? (s.tail - 1 + n) % n) : null;
  // under the memory row: from the last cell back to the first, or the other way round
  const jump = (() => {
    const right = M(tOf(n - 1), EDGE, -SLAB_H);
    const left = M(tOf(0), EDGE, -SLAB_H);
    const y = right.y + 0.95;
    const [from, to, dir] = s.wrapped === "back" ? [left, right, -1] : [right, left, 1];
    const end = to.x + 0.62 * dir;
    return `M${from.x},${from.y + 0.08} C${from.x},${y} ${from.x - 0.6 * dir},${y} ${from.x - 1.2 * dir},${y} L${to.x + 1.4 * dir},${y} C${to.x + 0.5 * dir},${y} ${end},${y - 0.3} ${end},${to.y + 0.2}`;
  })();
  const ringChip = lostAt !== null ? toS(RP(R_OUT - 0.12, mid(lostAt), H_LIVE)) : null;

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-head={s.head}
      data-tail={s.tail}
      data-size={s.size}
      data-queue={order.map((c) => s.data[c]).join(",")}
      data-memory={s.data.map((v) => v ?? "·").join(",")}
      data-error={s.error ?? ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Κυκλικός buffer ${n} κελιών. Ουρά από το παλιότερο: ${order.map((c) => s.data[c]).join(", ") || "κενή"}. head στο ${s.head}, tail στο ${s.tail}, size ${s.size}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["rb-arc", "var(--text-2)"],
                  ["rb-jump", "var(--accent)"],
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
              {/* ring */}
              {back.map((k) => {
                const live = isLive(k);
                const role = roleOf(k);
                const h = live ? H_LIVE : H_EMPTY;
                const c = RP(R_MID, mid(k), h);
                const idx = RP(R_OUT + 0.42, mid(k), Math.cos(mid(k)) > 0.01 ? H_LIVE : 0);
                const gap = 0.02;
                return (
                  <g
                    key={k}
                    data-testid={`ring-${k}`}
                    data-value={s.data[k] ?? ""}
                    data-role={live ? role : s.data[k] !== null ? "stale" : "empty"}
                  >
                    <g key={`${s.writes[k]}`} className={live ? "iso-enter" : undefined}>
                      <Wedge
                        a0={k * step + gap}
                        a1={(k + 1) * step - gap}
                        h={h}
                        role={live ? role : null}
                      />
                      {s.data[k] !== null && (
                        <text
                          x={c.x}
                          y={c.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={0.62}
                          fontWeight={700}
                          fill={live ? ink(role) : "var(--text-2)"}
                          opacity={live ? 1 : 0.4}
                          style={mono}
                        >
                          {s.data[k]}
                        </text>
                      )}
                    </g>
                    <text
                      x={idx.x}
                      y={idx.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.34}
                      fill="var(--text-2)"
                      style={mono}
                    >
                      [{k}]
                    </text>
                  </g>
                );
              })}
              {arc && (
                <polyline
                  points={pts(arc)}
                  fill="none"
                  stroke="var(--text-2)"
                  strokeWidth={1.8}
                  strokeDasharray="5 4"
                  markerEnd="url(#rb-arc)"
                  vectorEffect="non-scaling-stroke"
                  data-testid="queue-arc"
                />
              )}
              <g style={{ transform: `translate(0px, ${-H_DIAL}px)` }}>
                {hand(s.headTurns, HEAD, 0.17, "head", R_HAND)}
                {hand(s.tailTurns, TAIL, same ? 0.07 : 0.17, "tail", same ? R_HAND - 0.3 : R_HAND)}
                <ellipse
                  rx={0.62}
                  ry={0.42}
                  fill="var(--surface)"
                  stroke="var(--text-2)"
                  strokeWidth={1.2}
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.38}
                  fontWeight={700}
                  fill="var(--text)"
                  style={mono}
                >
                  {s.size}/{n}
                </text>
              </g>

              {/* memory */}
              <g style={{ transform: `translate(0px, ${rowY}px)` }}>
                <Block t0={tL} t1={tR} d0={-EDGE} d1={EDGE} h={SLAB_H} z0={-SLAB_H} tone={T_SLAB} />
                <text
                  x={P(tL + 0.2, EDGE, -SLAB_H / 2).x}
                  y={P(tL + 0.2, EDGE, -SLAB_H / 2).y}
                  dominantBaseline="central"
                  fontSize={0.27}
                  fontWeight={700}
                  letterSpacing={0.05}
                  fill={ON_SLAB}
                >
                  ΜΝΗΜΗ
                </text>
                {Array.from({ length: n }, (_, k) => {
                  const t = tOf(k);
                  const live = isLive(k);
                  const role = roleOf(k);
                  const o = P(t, 0, 0);
                  const f = P(t, EDGE, -SLAB_H / 2);
                  const face = P(0, CD / 2, CH / 2);
                  const topC = P(0, 0, CH);
                  const rank = order.indexOf(k);
                  return (
                    <g key={k}>
                      <polygon
                        points={pts([
                          P(t - CW / 2, -CD / 2),
                          P(t + CW / 2, -CD / 2),
                          P(t + CW / 2, CD / 2),
                          P(t - CW / 2, CD / 2),
                        ])}
                        fill="none"
                        stroke="var(--iso-ghost)"
                        strokeDasharray="4 4"
                        strokeWidth={1.1}
                        vectorEffect="non-scaling-stroke"
                      />
                      <text
                        x={f.x}
                        y={f.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={0.27}
                        fill={ON_SLAB}
                        style={mono}
                      >
                        [{k}]
                      </text>
                      <g
                        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
                        data-testid={`mem-${k}`}
                        data-live={live}
                      >
                        {live ? (
                          <g key={s.writes[k]} className="iso-enter">
                            <Block
                              t0={-CW / 2}
                              t1={CW / 2}
                              d0={-CD / 2}
                              d1={CD / 2}
                              h={CH}
                              tone={TONES[role]}
                            />
                            <text
                              x={face.x}
                              y={face.y}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={0.58}
                              fontWeight={700}
                              fill={ink(role)}
                              style={mono}
                            >
                              {s.data[k]}
                            </text>
                            {rank >= 0 && (
                              <text
                                x={topC.x}
                                y={topC.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={0.32}
                                fontWeight={600}
                                fill={ink(role)}
                                style={mono}
                              >
                                {rank + 1}
                              </text>
                            )}
                          </g>
                        ) : (
                          s.data[k] !== null && (
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={0.5}
                              fontWeight={600}
                              fill="var(--text-2)"
                              opacity={0.4}
                              style={mono}
                            >
                              {s.data[k]}
                            </text>
                          )
                        )}
                      </g>
                    </g>
                  );
                })}
              </g>
              {s.wrapped && (
                <path
                  d={jump}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2.2}
                  markerEnd="url(#rb-jump)"
                  vectorEffect="non-scaling-stroke"
                  data-testid="wrap-jump"
                />
              )}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <StageLabel
              x={under(s.head).x}
              y={under(s.head).y}
              side="down"
              leader={10}
              shift={same ? -26 : 0}
              tone="pointer"
              className="font-mono text-[12.5px] font-semibold"
              testId="head-chip"
            >
              head
            </StageLabel>
            <StageLabel
              x={under(s.tail).x}
              y={under(s.tail).y}
              side="down"
              leader={10}
              shift={same ? 26 : 0}
              tone="compare"
              className="font-mono text-[12.5px] font-semibold"
              testId="tail-chip"
            >
              tail
            </StageLabel>
            {s.error && (
              <StageLabel
                x={toS({ x: 0, y: -0.8 }).x}
                y={toS({ x: 0, y: -0.8 }).y}
                side="up"
                leader={20}
                tone="danger"
                className="text-[12.5px] font-semibold"
                testId="error-chip"
              >
                {s.error}
              </StageLabel>
            )}
            {ringChip && (
              <StageLabel
                x={ringChip.x}
                y={ringChip.y}
                side={Math.sin(mid(lostAt!)) >= 0 ? "right" : "left"}
                leader={narrow ? 6 : 24}
                tone="danger"
                className="text-[12.5px]"
                testId="lost-chip"
              >
                το {s.lost} χάθηκε
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
