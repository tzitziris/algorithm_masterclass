"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KD, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import type { MQState } from "@/lib/algorithms/monotonic-queue/window";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const CW = 1.05;
const CD = 0.95;
const SP = 1.45;
const SLAB_H = 0.4;
const EDGE = CD / 2 + 0.2;
const CAP = 2.0;
/** columns */
const H_MAX = 2.5;
const H_MIN = 0.55;
/** candidates: the same staircase at a smaller scale */
const C_MAX = 1.5;
const C_MIN = 0.6;
const TILE = 0.28;
const OUT_D = 3.5;

export interface MQSceneProps {
  state: MQState;
  testId?: string;
}

/**
 * MQScene: the values as columns with a glass frame around the current window,
 * the candidates on a shelf behind (each in its own column, so the frame shows
 * who is about to expire), and one answer tile in front per finished window.
 * Candidates leave from both ends: at the front because of age, at the back
 * because someone newer is at least as good.
 */
export function MQScene({ state: s, testId = "mq-scene" }: MQSceneProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const n = s.a.length;
  const max = Math.max(...s.a);
  const hOf = (v: number) => H_MIN + ((H_MAX - H_MIN) * v) / max;
  const cOf = (v: number) => C_MIN + ((C_MAX - C_MIN) * v) / max;

  const tOf = (k: number) => (k - (n - 1) / 2) * SP + CAP / 2;
  const tL = tOf(0) - SP / 2 - CAP;
  const tR = tOf(n - 1) + SP / 2 + 0.05;

  const backD = -(H_MAX + 1.55) / KD;
  /** point on a row whose columns stand straight above each other on screen */
  const R = (row: number, t: number, d: number, z = 0) => P(t + (SHEAR * row) / KT, row + d, z);
  const deque = !s.scan;

  const cam: Camera = useMemo(() => {
    const l = P(tL, EDGE);
    const r = P(tR, -EDGE);
    return fitCamera(
      {
        minX: l.x,
        maxX: r.x,
        minY: P(0, backD - CD / 2, C_MAX + 0.1).y,
        maxY: P(0, OUT_D + EDGE, -SLAB_H).y,
      },
      size.width || 800,
      size.height || 520,
      narrow
        ? { top: 40, right: 8, bottom: 70, left: 8 }
        : { top: 34, right: 24, bottom: 72, left: 24 },
      72,
    );
  }, [size.width, size.height, tL, tR, backD, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const inWin = (k: number) => s.win !== undefined && k >= s.win[0] && k <= s.win[1];
  const seen = (k: number) => s.done || (s.i !== undefined && k <= s.i);

  const barRole = (k: number): CubeRole => {
    if (s.answer === k) return "found";
    if (s.scan) {
      if (!s.win) return "plain";
      if (s.scan.j === k && s.scan.best !== k) return "compare";
      if (s.scan.best === k) return "write";
      return "plain";
    }
    if (k === s.expired || k === s.popped) return "over";
    if (s.compare?.with === k) return "compare";
    if (s.i === k && !s.d.includes(k)) return "write";
    if (s.d.includes(k)) return "read";
    return "plain";
  };
  /** read, and can never win again */
  const dead = (k: number) =>
    s.scan
      ? s.win !== undefined && !inWin(k)
      : seen(k) && !s.d.includes(k) && k !== s.i && k !== s.expired && k !== s.popped;
  const ink = (role: CubeRole) => (DARK.includes(role) ? "#ffffff" : "#2b2416");
  const mono = { fontFamily: "var(--font-mono)" };

  const slab = (row: number, caption: string) => {
    const c = R(row, tL + 0.18, EDGE, -SLAB_H / 2);
    const off = (SHEAR * row) / KT;
    return (
      <>
        <Block
          t0={tL + off}
          t1={tR + off}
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
  const cell = (row: number, k: number) => (
    <polygon
      key={`c${row}-${k}`}
      points={pts([
        R(row, tOf(k) - CW / 2, -CD / 2),
        R(row, tOf(k) + CW / 2, -CD / 2),
        R(row, tOf(k) + CW / 2, CD / 2),
        R(row, tOf(k) - CW / 2, CD / 2),
      ])}
      fill="none"
      stroke="var(--iso-ghost)"
      strokeDasharray="4 4"
      strokeWidth={1.1}
      vectorEffect="non-scaling-stroke"
    />
  );

  // window: a band on the candidates' shelf and a glass box around the columns
  const w0 = s.win ? tOf(s.win[0]) - SP / 2 + 0.03 : 0;
  const w1 = s.win ? tOf(s.win[1]) + SP / 2 - 0.03 : 0;
  const top = H_MAX + 0.22;
  const glass = {
    stroke: "var(--accent)",
    strokeWidth: 2,
    strokeLinejoin: "round" as const,
    vectorEffect: "non-scaling-stroke" as const,
  };

  const block = (k: number, role: CubeRole, leaving?: boolean) => {
    const v = s.a[k];
    const h = cOf(v);
    const o = R(backD, tOf(k), 0);
    const f = P(0, CD / 2, h / 2);
    return (
      <g
        key={k}
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-testid={`cand-${k}`}
        data-value={v}
        data-role={role}
        opacity={leaving ? 0.75 : 1}
      >
        <g className={leaving ? undefined : "iso-enter"}>
          <Block t0={-CW / 2} t1={CW / 2} d0={-CD / 2} d1={CD / 2} h={h} tone={TONES[role]} />
          <text
            x={f.x}
            y={f.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={0.48}
            fontWeight={700}
            fill={ink(role)}
            style={mono}
          >
            {v}
          </text>
        </g>
      </g>
    );
  };
  const candRole = (k: number): CubeRole => {
    if (s.answer === k) return "found";
    if (s.compare?.with === k) return "compare";
    if (s.hot === k) return "write";
    return "read";
  };

  const under = (k: number) => toS(R(backD, tOf(k), EDGE, -SLAB_H));
  const over = (k: number, h: number) => toS(R(backD, tOf(k), 0, h));
  const first = s.d[0];
  const last = s.d.at(-1);
  const outCol = (w: number) => w + s.k - 1;
  const level = s.answer !== undefined && s.win ? hOf(s.a[s.answer]) : null;
  // the answer is read off the front of the deque; the scan reads it off the column
  const answerAt =
    s.answer === undefined
      ? null
      : deque
        ? over(s.answer, cOf(s.a[s.answer]))
        : toS(P(tOf(s.answer), 0, hOf(s.a[s.answer])));
  const best = s.goal === "max" ? "max" : "min";

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-deque={s.d.map((j) => s.a[j]).join(",")}
      data-window={s.win?.join("-") ?? ""}
      data-out={s.out.map((j) => s.a[j]).join(",")}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Τιμές ${s.a.join(", ")}, παράθυρο ${s.k}${s.win ? ` στις θέσεις ${s.win[0]} έως ${s.win[1]}` : ""}. Υποψήφιοι από μπροστά: ${s.d.map((j) => s.a[j]).join(", ") || "κανείς"}. Απαντήσεις: ${s.out.map((j) => s.a[j]).join(", ") || "καμία ακόμη"}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {/* candidates */}
              {deque && (
                <g>
                  {slab(backD, "DEQUE")}
                  {s.a.map((_, k) => cell(backD, k))}
                  {s.win && (
                    <polygon
                      points={pts([
                        R(backD, w0, -EDGE),
                        R(backD, w1, -EDGE),
                        R(backD, w1, EDGE),
                        R(backD, w0, EDGE),
                      ])}
                      fill="var(--accent)"
                      fillOpacity={0.16}
                      {...glass}
                      strokeWidth={1.6}
                    />
                  )}
                  {s.a.map((_, k) =>
                    s.d.includes(k)
                      ? block(k, candRole(k))
                      : k === s.expired || k === s.popped
                        ? block(k, "over", true)
                        : null,
                  )}
                </g>
              )}

              {/* values */}
              {slab(0, "ΤΙΜΕΣ")}
              {s.win && (
                <polygon
                  points={pts([
                    P(w0, -EDGE, 0),
                    P(w1, -EDGE, 0),
                    P(w1, -EDGE, top),
                    P(w0, -EDGE, top),
                  ])}
                  fill="var(--accent)"
                  fillOpacity={0.08}
                  {...glass}
                  strokeOpacity={0.5}
                />
              )}
              {s.a.map((v, k) => {
                const role = barRole(k);
                const h = hOf(v);
                const o = P(tOf(k), 0, 0);
                const f = P(0, CD / 2, h / 2);
                const idx = P(tOf(k), EDGE, -SLAB_H / 2);
                return (
                  <g key={k}>
                    <g
                      style={{
                        transform: `translate(${o.x}px, ${o.y}px)`,
                        transition: "opacity 0.35s",
                        opacity: dead(k) ? 0.35 : 1,
                      }}
                      data-testid={`bar-${k}`}
                      data-role={role}
                      data-dead={dead(k)}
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
                      fill={inWin(k) ? "#ffffff" : ON_SLAB}
                      fontWeight={inWin(k) ? 700 : 400}
                      style={mono}
                    >
                      [{k}]
                    </text>
                  </g>
                );
              })}
              {s.win && (
                <g data-testid="window">
                  {level !== null && (
                    <line
                      x1={P(w0, EDGE, level).x}
                      y1={P(w0, EDGE, level).y}
                      x2={P(w1, EDGE, level).x}
                      y2={P(w1, EDGE, level).y}
                      stroke="var(--viz-done)"
                      strokeWidth={2.4}
                      strokeDasharray="7 4"
                      vectorEffect="non-scaling-stroke"
                      data-testid="level"
                    />
                  )}
                  <polygon
                    points={pts([
                      P(w0, EDGE, 0),
                      P(w1, EDGE, 0),
                      P(w1, EDGE, top),
                      P(w0, EDGE, top),
                    ])}
                    fill="none"
                    {...glass}
                  />
                  {[w0, w1].map((t) => (
                    <line
                      key={t}
                      x1={P(t, EDGE, top).x}
                      y1={P(t, EDGE, top).y}
                      x2={P(t, -EDGE, top).x}
                      y2={P(t, -EDGE, top).y}
                      {...glass}
                    />
                  ))}
                  <line
                    x1={P(w1, EDGE, 0).x}
                    y1={P(w1, EDGE, 0).y}
                    x2={P(w1, -EDGE, 0).x}
                    y2={P(w1, -EDGE, 0).y}
                    {...glass}
                  />
                </g>
              )}

              {/* one answer per window, under its last element */}
              {slab(OUT_D, s.goal === "max" ? "ΜΕΓΙΣΤΑ" : "ΕΛΑΧΙΣΤΑ")}
              {Array.from({ length: n - s.k + 1 }, (_, w) => cell(OUT_D, outCol(w)))}
              {s.out.map((j, w) => {
                const t = tOf(outCol(w));
                const off = (SHEAR * OUT_D) / KT;
                const c = R(OUT_D, t, 0, TILE);
                return (
                  <g key={w} className="iso-enter" data-testid={`out-${w}`}>
                    <Block
                      t0={t - CW / 2 + off}
                      t1={t + CW / 2 + off}
                      d0={OUT_D - CD / 2}
                      d1={OUT_D + CD / 2}
                      h={TILE}
                      tone={TONES.found}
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
                      {s.a[j]}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {deque && !narrow && first !== undefined && first === last && (
              <StageLabel
                x={under(first).x}
                y={under(first).y}
                side="down"
                leader={6}
                tone="pointer"
                className="text-[12px] font-semibold"
                testId="front-chip"
              >
                μπροστά, πίσω
              </StageLabel>
            )}
            {deque && !narrow && first !== undefined && first !== last && (
              <>
                <StageLabel
                  x={under(first).x}
                  y={under(first).y}
                  side="down"
                  leader={6}
                  shift={last! - first === 1 ? -14 : 0}
                  tone="pointer"
                  className="text-[12px] font-semibold"
                  testId="front-chip"
                >
                  μπροστά
                </StageLabel>
                <StageLabel
                  x={under(last!).x}
                  y={under(last!).y}
                  side="down"
                  leader={6}
                  shift={last! - first === 1 ? 10 : 0}
                  tone="compare"
                  className="text-[12px] font-semibold"
                  testId="back-chip"
                >
                  πίσω
                </StageLabel>
              </>
            )}
            {s.expired !== undefined && (
              <StageLabel
                x={over(s.expired, cOf(s.a[s.expired])).x}
                y={over(s.expired, cOf(s.a[s.expired])).y}
                side="up"
                leader={12}
                tone="danger"
                className="text-[12.5px] font-semibold"
                testId="expired-chip"
              >
                έξω από το παράθυρο
              </StageLabel>
            )}
            {s.popped !== undefined && s.i !== undefined && (
              <StageLabel
                x={over(s.popped, cOf(s.a[s.popped])).x}
                y={over(s.popped, cOf(s.a[s.popped])).y}
                side="up"
                leader={12}
                tone="danger"
                className="text-[12.5px] font-semibold"
                testId="popped-chip"
              >
                νικήθηκε από το {s.a[s.i]}
              </StageLabel>
            )}
            {s.compare && deque && s.i !== undefined && (
              <StageLabel
                x={over(s.compare.with, cOf(s.a[s.compare.with])).x}
                y={over(s.compare.with, cOf(s.a[s.compare.with])).y}
                side="up"
                leader={12}
                tone="compare"
                className="font-mono text-[12.5px] font-semibold"
                testId="compare-chip"
              >
                {s.a[s.compare.with]}{" "}
                {s.compare.beats ? (s.goal === "max" ? "≤" : "≥") : s.goal === "max" ? ">" : "<"}{" "}
                {s.a[s.i]}
              </StageLabel>
            )}
            {answerAt && s.answer !== undefined && (
              <StageLabel
                x={answerAt.x}
                y={answerAt.y}
                side="up"
                leader={14}
                tone="done"
                className="font-mono text-[12.5px] font-semibold"
                testId="answer-chip"
              >
                {best} = {s.a[s.answer]}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
