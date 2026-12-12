"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KT, ON_SLAB, P as O, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import type { MSState } from "@/lib/algorithms/monotonic-stack/monotonic";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const CW = 1.05;
const CD = 0.95;
const SP = 1.45;
const SLAB_H = 0.4;
const EDGE = CD / 2 + 0.2;
/** caption zone on the left of the two rows */
const CAP = 2.0;
/** tallest column */
const H_MAX = 2.7;
const H_MIN = 0.55;
/** answer tiles */
const TILE = 0.28;
/** stack blocks: width follows the value, so "monotonic" is a shape */
const LAYER = 0.62;
const W_MIN = 1.15;
const W_MAX = 3.5;
const BASE_W = 4.4;

export interface MSSceneProps {
  state: MSState;
  /** deepest stack of the run: the frame is sized once */
  levels: number;
  /** value drawn with zero height */
  base?: number;
  /** answers as distances (days) instead of values */
  days?: boolean;
  testId?: string;
}

/**
 * MSScene: the values as a skyline in front, each column as tall as its value,
 * and behind it the stack of those still waiting, each block as wide as its
 * value. An answer is a level arrow from the top of a column to the first
 * column that is taller: everything in between is lower, so it never hits one.
 */
export function MSScene({ state: s, levels, base = 0, days, testId = "ms-scene" }: MSSceneProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const n = s.a.length;
  const max = Math.max(...s.a);
  const frac = (v: number) => (max === base ? 1 : Math.max(0, (v - base) / (max - base)));
  const hOf = (v: number) => H_MIN + (H_MAX - H_MIN) * frac(v);
  const wOf = (v: number) => W_MIN + (W_MAX - W_MIN) * frac(v);

  const tOf = (k: number) => (k - (n - 1) / 2) * SP + CAP / 2;
  const tL = tOf(0) - SP / 2 - CAP;
  const tR = tOf(n - 1) + SP / 2 + 0.05;

  const ansD = 2.7;
  // the stack stands far enough behind for the tallest column not to cover it
  const backD = -(H_MAX + 1.15) / 0.62;
  const P = (t: number, d: number, z = 0) => O(t, d, z);
  /** shift that keeps a row's columns vertically under the ones behind it */
  const sh = (d: number) => (SHEAR * d) / KT;
  const R = (row: number, t: number, d: number, z = 0) => P(t + sh(row), row + d, z);

  const cap = Math.max(2, levels);
  const cam: Camera = useMemo(() => {
    const l = O(tL, EDGE);
    const r = O(tR, -EDGE);
    return fitCamera(
      {
        minX: Math.min(l.x, -(KT * BASE_W) / 2),
        maxX: Math.max(r.x, (KT * BASE_W) / 2 + (narrow ? 0 : 1)),
        minY: O(0, backD - CD / 2, cap * LAYER + 0.1).y,
        maxY: O(0, ansD + EDGE, -SLAB_H).y,
      },
      size.width || 800,
      size.height || 520,
      narrow
        ? { top: 40, right: 8, bottom: 70, left: 8 }
        : { top: 30, right: 24, bottom: 76, left: 24 },
      72,
    );
  }, [size.width, size.height, tL, tR, backD, cap, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const roleOf = (k: number): CubeRole => {
    if (s.scan && s.compare?.with === k) return "compare";
    if (s.i === k && !(s.hot === k)) return "write";
    if (s.compare && !s.scan && s.compare.with === k) return "compare";
    if (s.ans[k] === null) return "move";
    if (s.ans[k] !== undefined) return "found";
    if (s.stack.includes(k)) return "read";
    if (s.i === k) return "write";
    return "plain";
  };
  const ink = (role: CubeRole) => (DARK.includes(role) ? "#ffffff" : "#2b2416");
  const mono = { fontFamily: "var(--font-mono)" };

  const top = s.stack.at(-1);
  const answerText = (k: number) => {
    const j = s.ans[k];
    if (j === undefined) return null;
    if (j === null) return days ? "0" : "—";
    return String(days ? j - k : s.a[j]);
  };

  const slab = (row: number, caption: string) => {
    const c = R(row, tL + 0.18, EDGE, -SLAB_H / 2);
    return (
      <>
        <Block
          t0={tL + sh(row)}
          t1={tR + sh(row)}
          d0={row - EDGE}
          d1={row + EDGE}
          h={SLAB_H}
          z0={-SLAB_H}
          tone={T_SLAB}
        />
        <text
          x={c.x}
          y={c.y}
          dominantBaseline="central"
          fontSize={0.26}
          fontWeight={700}
          letterSpacing={0.04}
          fill={ON_SLAB}
        >
          {caption}
        </text>
      </>
    );
  };

  const cell = (row: number, k: number) => {
    const t = tOf(k);
    return (
      <polygon
        points={pts([
          R(row, t - CW / 2, -CD / 2),
          R(row, t + CW / 2, -CD / 2),
          R(row, t + CW / 2, CD / 2),
          R(row, t - CW / 2, CD / 2),
        ])}
        fill="none"
        stroke="var(--iso-ghost)"
        strokeDasharray="4 4"
        strokeWidth={1.1}
        vectorEffect="non-scaling-stroke"
      />
    );
  };

  const layerAt = (lvl: number, w = 0) => R(backD, w / 2, 0, lvl * LAYER + LAYER / 2);
  const fw = W_MAX / 2 + 0.2;
  const frameTop = cap * LAYER + 0.08;

  // the arriving column asks the top of the stack
  const probe = (() => {
    if (!s.compare || s.scan || s.i === undefined) return null;
    const v = s.a[s.i];
    const A = P(tOf(s.i), -CD / 2, hOf(v));
    const side = A.x >= layerAt(0).x ? 1 : -1;
    const B = R(
      backD,
      (side * wOf(s.a[s.compare.with])) / 2 + side * 0.08,
      side > 0 ? 0 : CD / 2,
      (s.stack.length - 1) * LAYER + LAYER / 2,
    );
    const M = { x: side > 0 ? Math.max(A.x, B.x + 0.8) : Math.min(A.x, B.x - 0.8), y: B.y };
    return { d: `M${A.x},${A.y} Q${M.x},${M.y} ${B.x},${B.y}`, side };
  })();

  const reader = s.i !== undefined ? toS(P(tOf(s.i), 0, hOf(s.a[s.i]))) : null;
  const scanLine = (() => {
    if (!s.scan || !s.compare || s.i === undefined) return null;
    const h = hOf(s.a[s.i]);
    const a = P(tOf(s.i) + CW / 2, 0, h);
    const b = P(tOf(s.compare.with) + (s.compare.greater ? -CW / 2 : CW / 2), 0, h);
    return { a, b };
  })();

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-stack={s.stack.map((k) => s.a[k]).join(",")}
      data-answers={s.a.map((_, k) => answerText(k) ?? "·").join(",")}
      data-i={s.i ?? ""}
      data-done={s.done ?? false}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Τιμές ${s.a.join(", ")}. Στη στοίβα, από κάτω: ${s.stack.map((k) => s.a[k]).join(", ") || "κανείς"}. Απαντήσεις: ${
              s.a
                .map((v, k) => (answerText(k) === null ? null : `${v} → ${answerText(k)}`))
                .filter(Boolean)
                .join(", ") || "καμία ακόμη"
            }.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["ms-ans", "var(--text)"],
                  ["ms-probe", "var(--viz-compare)"],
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
              {/* the stack of those waiting */}
              {!s.scan && (
                <g>
                  <Block
                    t0={-BASE_W / 2 + sh(backD)}
                    t1={BASE_W / 2 + sh(backD)}
                    d0={backD - EDGE - 0.1}
                    d1={backD + EDGE + 0.1}
                    h={SLAB_H}
                    z0={-SLAB_H}
                    tone={T_SLAB}
                  />
                  <text
                    x={R(backD, 0, EDGE + 0.1, -SLAB_H / 2).x}
                    y={R(backD, 0, EDGE + 0.1, -SLAB_H / 2).y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={0.26}
                    fontWeight={700}
                    letterSpacing={0.05}
                    fill={ON_SLAB}
                  >
                    ΠΕΡΙΜΕΝΟΥΝ
                  </text>
                  <polygon
                    points={pts([
                      R(backD, -fw, 0, 0),
                      R(backD, fw, 0, 0),
                      R(backD, fw, 0, frameTop),
                      R(backD, -fw, 0, frameTop),
                    ])}
                    fill="none"
                    stroke="var(--iso-ghost)"
                    strokeDasharray="4 4"
                    strokeWidth={1.1}
                    vectorEffect="non-scaling-stroke"
                  />
                  {s.stack.map((k, lvl) => {
                    const v = s.a[k];
                    const w = wOf(v);
                    const role: CubeRole =
                      s.compare?.with === k
                        ? "compare"
                        : s.done
                          ? "move"
                          : s.hot === k
                            ? "write"
                            : "read";
                    const o = R(backD, 0, 0, lvl * LAYER);
                    const f = O(0, CD / 2, LAYER / 2);
                    return (
                      <g
                        key={k}
                        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
                        data-testid={`layer-${lvl}`}
                        data-value={v}
                        data-role={role}
                      >
                        <g className="iso-enter">
                          <Block
                            t0={-w / 2}
                            t1={w / 2}
                            d0={-CD / 2}
                            d1={CD / 2}
                            h={LAYER - 0.04}
                            tone={TONES[role]}
                          />
                          <text
                            x={f.x}
                            y={f.y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={0.46}
                            fontWeight={700}
                            fill={ink(role)}
                            style={mono}
                          >
                            {v}
                            <tspan fontSize={0.26} fontWeight={500} dx={0.14}>
                              [{k}]
                            </tspan>
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* the skyline */}
              {slab(0, "ΤΙΜΕΣ")}
              {s.a.map((v, k) => {
                const role = roleOf(k);
                const h = hOf(v);
                const o = P(tOf(k), 0, 0);
                const f = O(0, CD / 2, h / 2);
                const idx = P(tOf(k), EDGE, -SLAB_H / 2);
                return (
                  <g key={k}>
                    <g
                      style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
                      data-testid={`bar-${k}`}
                      data-value={v}
                      data-role={role}
                    >
                      <Block
                        t0={-CW / 2}
                        t1={CW / 2}
                        d0={-CD / 2}
                        d1={CD / 2}
                        h={h}
                        tone={TONES[role]}
                        hatch={role === "plain"}
                      />
                      <text
                        x={f.x}
                        y={f.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={0.54}
                        fontWeight={700}
                        fill={ink(role)}
                        style={mono}
                      >
                        {v}
                      </text>
                    </g>
                    <text
                      x={idx.x}
                      y={idx.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.26}
                      fill={k === s.i ? "#ffffff" : ON_SLAB}
                      fontWeight={k === s.i ? 700 : 400}
                      style={mono}
                    >
                      [{k}]
                    </text>
                  </g>
                );
              })}

              {/* answers: one array cell per value */}
              {slab(ansD, days ? "ΜΕΡΕΣ" : "ΑΠΑΝΤΗΣΗ")}
              {s.a.map((_, k) => {
                const text = answerText(k);
                const none = s.ans[k] === null;
                const c = R(ansD, tOf(k), 0, TILE);
                return (
                  <g key={k} data-testid={`ans-${k}`}>
                    {cell(ansD, k)}
                    {text !== null && (
                      <g key={text} className="iso-enter">
                        <Block
                          t0={tOf(k) - CW / 2 + sh(ansD)}
                          t1={tOf(k) + CW / 2 + sh(ansD)}
                          d0={ansD - CD / 2}
                          d1={ansD + CD / 2}
                          h={TILE}
                          tone={TONES[none ? "move" : "found"]}
                        />
                        <text
                          x={c.x}
                          y={c.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={0.46}
                          fontWeight={700}
                          fill="#ffffff"
                          style={mono}
                        >
                          {text}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* lines of sight: from the top of a column to the first taller one */}
              {s.ans.map((j, k) => {
                if (j === null || j === undefined) return null;
                const h = hOf(s.a[k]);
                const a = P(tOf(k) + CW / 2, 0, h);
                const b = P(tOf(j) - CW / 2, 0, h);
                const hot = s.answered === k;
                return (
                  <line
                    key={k}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="var(--text)"
                    strokeWidth={hot ? 3 : 1.9}
                    strokeOpacity={hot || s.answered === undefined ? 1 : 0.55}
                    markerEnd="url(#ms-ans)"
                    vectorEffect="non-scaling-stroke"
                    data-sight={`${k}-${j}`}
                  />
                );
              })}
              {scanLine && (
                <line
                  x1={scanLine.a.x}
                  y1={scanLine.a.y}
                  x2={scanLine.b.x}
                  y2={scanLine.b.y}
                  stroke="var(--viz-compare)"
                  strokeWidth={2.4}
                  strokeDasharray="6 4"
                  markerEnd="url(#ms-probe)"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {probe && (
                <path
                  d={probe.d}
                  fill="none"
                  stroke="var(--viz-compare)"
                  strokeWidth={2.4}
                  strokeDasharray="6 4"
                  markerEnd="url(#ms-probe)"
                  vectorEffect="non-scaling-stroke"
                  data-testid="probe"
                />
              )}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {reader && !s.compare && (
              <StageLabel
                x={reader.x}
                y={reader.y}
                side="up"
                leader={14}
                tone="ink"
                className="font-mono text-[12.5px]"
                testId="reader-chip"
              >
                i = {s.i}
              </StageLabel>
            )}
            {s.compare && !s.scan && s.i !== undefined && probe && (
              <StageLabel
                x={
                  toS(
                    R(
                      backD,
                      (-probe.side * wOf(s.a[s.compare.with])) / 2,
                      probe.side > 0 ? CD / 2 : 0,
                      (s.stack.length - 1) * LAYER + LAYER / 2,
                    ),
                  ).x
                }
                y={toS(layerAt(s.stack.length - 1)).y}
                side={probe.side > 0 ? "left" : "right"}
                leader={16}
                tone={s.compare.greater ? "done" : "compare"}
                className="font-mono text-[12.5px] font-semibold"
                testId="compare-chip"
              >
                {s.a[s.compare.with]} {s.compare.greater ? "<" : "≥"} {s.a[s.i]}
                {narrow ? "" : s.compare.greater ? " → pop" : " → μένει"}
              </StageLabel>
            )}
            {top !== undefined && !s.compare && !s.done && (
              <StageLabel
                x={toS(R(backD, wOf(s.a[top]) / 2, 0, (s.stack.length - 1) * LAYER + LAYER / 2)).x}
                y={toS(layerAt(s.stack.length - 1)).y}
                side="right"
                leader={18}
                tone="ink"
                className="text-[12.5px]"
                testId="top-chip"
              >
                κορυφή
              </StageLabel>
            )}
            {s.done && s.stack.length > 0 && (
              <StageLabel
                x={toS(R(backD, wOf(s.a[top!]) / 2, 0, (s.stack.length - 1) * LAYER + LAYER / 2)).x}
                y={toS(layerAt(s.stack.length - 1)).y}
                side="right"
                leader={18}
                tone="ink"
                className="text-[12.5px]"
                testId="left-chip"
              >
                {narrow ? "κανένας" : "κανένας μεγαλύτερος μετά"}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
