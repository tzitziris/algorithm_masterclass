"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KT, ON_SLAB, P as O, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import type { QState } from "@/lib/algorithms/queues/queue";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const CW = 1.15;
const CD = 1.0;
const CH = 0.95;
const SP = 1.5;
const SLAB_H = 0.42;
const EDGE = CD / 2 + 0.22;
/** caption zone on the left end of each shelf */
const CAP = 1.75;
type Shelf = "in" | "queue" | "out";
const CAPTION: Record<Shelf, string> = { in: "ΕΙΣΟΔΟΣ", queue: "ΟΥΡΑ", out: "ΕΞΟΔΟΣ" };

export interface QueueSceneProps {
  state: QState;
  testId?: string;
}

/**
 * QueueScene: three parallel shelves. An item keeps its column from arrival to
 * departure, so the output shelf ends up a copy of the input: first in, first
 * out. On the linked queue nobody moves while waiting (only the front and rear
 * chips do); on the array version the others slide one slot to the left.
 */
export function QueueScene({ state: s, testId = "queue-scene" }: QueueSceneProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const n = s.cells;
  // depth between the three shelves: arrivals behind, the queue, departures in front
  const lane = narrow ? 7.4 : 4.6;
  const D: Record<Shelf, number> = { in: -lane, queue: 0, out: lane };
  // a column is a straight vertical line on screen: the shear between shelves is undone
  const shift = (d: number) => (SHEAR * Math.round(d / lane) * lane) / KT;
  const P = (t: number, d: number, z = 0) => O(t + shift(d), d, z);
  const tOf = (col: number) => (col - (n - 1) / 2) * SP + CAP / 2;
  const tL = tOf(0) - SP / 2 - CAP;
  const tR = tOf(n - 1) + SP / 2 + 0.1;

  const cam: Camera = useMemo(() => {
    // all shelves have the same left and right end on screen
    const ps = [
      O(tL, EDGE, 0),
      O(tR, -EDGE, 0),
      O(0, lane + EDGE, -SLAB_H),
      O(0, -lane - CD / 2, CH + 0.1),
    ];
    const [l, r, bottom, top] = ps;
    return fitCamera(
      {
        minX: l.x,
        maxX: r.x,
        minY: top.y,
        maxY: bottom.y,
      },
      size.width || 800,
      size.height || 520,
      narrow
        ? { top: 56, right: 10, bottom: 70, left: 10 }
        : { top: 64, right: 24, bottom: 82, left: 24 },
      76,
    );
  }, [size.width, size.height, tL, tR, lane, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const array = s.kind === "array";
  type Placed = { id: string; label: string; col: number; shelf: Shelf };
  // departures, waiting, arrivals: always the order of arrival, so DOM nodes keep their place and slide
  const placed: Placed[] = [
    ...s.output.map((x) => ({ ...x, shelf: "out" as const })),
    ...s.items.map((x) => ({ ...x, shelf: "queue" as const })),
    ...s.input.map((x) => ({ ...x, shelf: "in" as const })),
  ];
  const at = new Map(placed.map((p) => [p.id, p]));

  const roleOf = (p: Placed): CubeRole => {
    if (p.id === s.hot) {
      if (s.peeked) return "compare";
      if (p.shelf === "out") return "over";
      return array ? "move" : "write";
    }
    return p.shelf === "queue" ? "read" : "plain";
  };

  const cube = (p: Placed) => {
    const role = roleOf(p);
    const o = P(tOf(p.col), D[p.shelf], 0);
    const c = P(0, CD / 2, CH / 2);
    return (
      <g
        key={p.id}
        className="arr-slide"
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-testid={`qitem-${p.label}`}
        data-where={p.shelf}
        data-col={p.col}
        data-role={role}
      >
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
    );
  };

  const shelf = (k: Shelf) => {
    const d = D[k];
    const cap = P(tL + 0.2, d + EDGE, -SLAB_H / 2);
    return (
      <g key={k}>
        <Block
          t0={tL + shift(d)}
          t1={tR + shift(d)}
          d0={d - EDGE}
          d1={d + EDGE}
          h={SLAB_H}
          z0={-SLAB_H}
          tone={T_SLAB}
        />
        <text
          x={cap.x}
          y={cap.y}
          dominantBaseline="central"
          fontSize={0.27}
          fontWeight={700}
          letterSpacing={0.05}
          fill={ON_SLAB}
        >
          {CAPTION[k]}
        </text>
        {Array.from({ length: n }, (_, col) => {
          const t = tOf(col);
          const f = P(t, d + EDGE, -SLAB_H / 2);
          return (
            <g key={col}>
              <polygon
                points={pts([
                  P(t - CW / 2, d - CD / 2),
                  P(t + CW / 2, d - CD / 2),
                  P(t + CW / 2, d + CD / 2),
                  P(t - CW / 2, d + CD / 2),
                ])}
                fill={k === "queue" ? "var(--viz-active)" : "none"}
                fillOpacity={0.07}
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
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {array && k === "queue" ? `[${col}]` : col + 1}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  /** next pointer: an arc over the tops of two neighbours */
  const arc = (a: number, b: number) => {
    const A = P(tOf(a) + 0.12, 0, CH);
    const B = P(tOf(b) - 0.14, 0, CH);
    return `M${A.x},${A.y} C${A.x + 0.35},${A.y - 0.62} ${B.x - 0.35},${B.y - 0.62} ${B.x},${B.y - 0.04}`;
  };

  // chips hang from the shelf's front edge, under the column they point to
  const under = (col: number) => toS(P(tOf(col), D.queue + EDGE, -SLAB_H));
  const colOf = (id: string | null) => {
    const p = id ? at.get(id) : undefined;
    return p?.shelf === "queue" ? p.col : null;
  };
  const f = colOf(s.front);
  const r = colOf(s.rear);
  const outHot = s.hot ? at.get(s.hot) : undefined;
  const nullCol = Math.min(n - 1, s.output.length);
  const mid = toS(P(tOf(Math.floor((n - 1) / 2)), 0, 0));

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-kind={s.kind}
      data-items={s.items.map((i) => i.label).join(",")}
      data-out={s.output.map((i) => i.label).join(",")}
      data-input={s.input.map((i) => i.label).join(",")}
      data-front={s.front ? at.get(s.front)?.label : "null"}
      data-rear={s.rear ? at.get(s.rear)?.label : "null"}
      data-error={s.error ?? ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Ουρά από τον πρώτο προς τον τελευταίο: ${s.items.map((i) => i.label).join(", ") || "κενή"}. Βγήκαν: ${s.output.map((i) => i.label).join(", ") || "κανείς"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["qu-next", "var(--text-2)"],
                  ["qu-next-hot", "var(--accent)"],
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
              {(["in", "queue", "out"] as const).map(shelf)}
              {placed.map(cube)}
              {!array &&
                s.items.slice(1).map((b, i) => {
                  const a = s.items[i];
                  const hot = s.linked?.[0] === a.id && s.linked[1] === b.id;
                  return (
                    <path
                      key={`${a.id}>${b.id}`}
                      d={arc(a.col, b.col)}
                      fill="none"
                      stroke={hot ? "var(--accent)" : "var(--text-2)"}
                      strokeWidth={hot ? 3 : 1.9}
                      markerEnd={hot ? "url(#qu-next-hot)" : "url(#qu-next)"}
                      vectorEffect="non-scaling-stroke"
                      data-next={`${a.label}-${b.label}`}
                    />
                  );
                })}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {array ? (
              <StageLabel
                x={under(0).x}
                y={under(0).y}
                side="down"
                leader={10}
                tone="pointer"
                className="text-[12.5px] font-semibold"
                testId="front-chip"
              >
                πρώτος
              </StageLabel>
            ) : f !== null && f === r ? (
              <StageLabel
                x={under(f).x}
                y={under(f).y}
                side="down"
                leader={10}
                tone="pointer"
                className="font-mono text-[12.5px] font-semibold"
                testId="front-chip"
              >
                {s.peeked ? `front, rear → ${s.result}` : "front, rear"}
              </StageLabel>
            ) : f === null && r === null ? (
              <StageLabel
                x={under(nullCol).x}
                y={under(nullCol).y}
                side="down"
                leader={10}
                tone="muted"
                className="font-mono text-[12.5px]"
                testId="front-chip"
              >
                {narrow ? "null" : "front = rear = null"}
              </StageLabel>
            ) : (
              <>
                <StageLabel
                  x={under(f ?? nullCol).x}
                  y={under(f ?? nullCol).y}
                  side="down"
                  leader={10}
                  tone="pointer"
                  className="font-mono text-[12.5px] font-semibold"
                  testId="front-chip"
                >
                  {f === null ? "front = null" : s.peeked ? `front → ${s.result}` : "front"}
                </StageLabel>
                {r !== null && (
                  <StageLabel
                    x={under(r).x}
                    y={under(r).y}
                    side="down"
                    leader={10}
                    tone="compare"
                    className="font-mono text-[12.5px] font-semibold"
                    testId="rear-chip"
                  >
                    rear
                  </StageLabel>
                )}
              </>
            )}
            {outHot?.shelf === "out" && !narrow && (
              <StageLabel
                x={toS(P(tOf(outHot.col) + CW / 2, D.out, CH * 0.6)).x}
                y={toS(P(tOf(outHot.col) + CW / 2, D.out, CH * 0.6)).y}
                side="right"
                leader={18}
                tone="danger"
                className="font-mono text-[12.5px]"
                testId="out-chip"
              >
                dequeue() → {s.result}
              </StageLabel>
            )}
            {s.error && (
              <StageLabel
                x={mid.x}
                y={mid.y}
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
