"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import { hex, order, type ListState } from "@/lib/algorithms/linked-lists/list";
import { fitCamera, project, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

const S2 = Math.SQRT2;
/** t runs left → right on screen, d toward the viewer, z up */
const P = (t: number, d: number, z = 0): Pt => project((t + d) / S2, (-t + d) / S2, z);
const pts = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

/** node: value block + pointer block side by side along t */
const VW = 1.0;
const PW = 0.9;
const ND = 0.9;
const NH = 0.75;
/** distance between consecutive nodes */
const SP = 2.75;
const PAD = 0.6;
/** depth of a node outside the chain: new (in front) or bypassed (behind) */
const FRESH_D = 2.2;
const GONE_D = -2.7;
/** heap strip */
const MD = 4.9;
const SLOT = 1.35;
const MW = 0.85;
const MH = 0.45;
const FLOOR_H = 0.22;

const T_PTR: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-cube-left)",
  right: "var(--iso-cube-right)",
  edge: "var(--iso-edge)",
};
const T_OTHER: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-ghost)",
  right: "var(--iso-ghost)",
  edge: "var(--iso-edge)",
};
const DARK: CubeRole[] = ["move", "compare", "found", "over", "read"];

export interface MemoryLayout {
  base: number;
  step: number;
  slots: number;
  /** addresses holding unrelated data */
  other: number[];
}

export const HEAP: MemoryLayout = { base: 0x10, step: 4, slots: 8, other: [0x20, 0x28] };

/** A box on the 45° floor: front face + top face (the visible ones). */
function Block({
  t0,
  t1,
  d0,
  d1,
  h,
  tone,
  z0 = 0,
  dashed,
  strokeWidth = 1.3,
}: {
  t0: number;
  t1: number;
  d0: number;
  d1: number;
  h: number;
  tone: IsoTone;
  z0?: number;
  dashed?: boolean;
  strokeWidth?: number;
}) {
  const stroke = {
    stroke: tone.edge ?? "var(--iso-edge)",
    strokeWidth,
    vectorEffect: "non-scaling-stroke" as const,
    strokeLinejoin: "round" as const,
    strokeDasharray: dashed ? "4 3" : undefined,
  };
  return (
    <>
      <polygon
        points={pts([P(t0, d1, z0), P(t1, d1, z0), P(t1, d1, z0 + h), P(t0, d1, z0 + h)])}
        fill={tone.left}
        {...stroke}
      />
      <polygon
        points={pts([P(t0, d0, z0 + h), P(t1, d0, z0 + h), P(t1, d1, z0 + h), P(t0, d1, z0 + h)])}
        fill={tone.top}
        {...stroke}
      />
    </>
  );
}

export interface ListSceneProps {
  state: ListState;
  memory?: MemoryLayout;
  testId?: string;
}

/**
 * ListScene: the list in reading order (head on the left), each node a value
 * block plus a pointer block that shows the address it holds, with arrows
 * along the pointers. Below, the heap: where each node really lives.
 */
export function ListScene({ state: s, memory = HEAP, testId = "list-scene" }: ListSceneProps) {
  const chain = order(s);
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const outsideFresh = s.fresh && !chain.includes(s.fresh) ? s.fresh : undefined;
  const front = outsideFresh && s.anchor === "front" ? 1 : 0;
  const count = Math.max(chain.length + front, 4);
  const chainW = (count - 1) * SP + VW + PW;
  const memW = memory.slots * SLOT;
  const W = Math.max(chainW, memW) + 2 * PAD;
  const chainT0 = (W - chainW) / 2;
  const memT0 = (W - memW) / 2;

  // where every node is drawn (t of its left edge, d of its back edge)
  const pos = new Map<string, { t: number; d: number }>();
  chain.forEach((id, i) => pos.set(id, { t: chainT0 + (i + front) * SP, d: 0 }));
  if (outsideFresh) {
    const a = s.anchor && s.anchor !== "front" ? pos.get(s.anchor) : undefined;
    pos.set(outsideFresh, { t: a ? a.t + SP / 2 : chainT0, d: FRESH_D });
  }
  if (s.gone) {
    const a = s.anchor ? pos.get(s.anchor) : undefined;
    pos.set(s.gone, { t: a ? a.t + SP / 2 : chainT0, d: GONE_D });
  }

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const corners = [
      P(0, GONE_D - 0.4, NH + 1.3),
      P(W, GONE_D - 0.4, NH + 1.3),
      P(0, MD + SLOT + 0.3, -FLOOR_H),
      P(W, MD + SLOT + 0.3, -FLOOR_H),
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
      { top: 50, right: narrow ? 14 : 60, bottom: narrow ? 92 : 84, left: narrow ? 14 : 96 },
      140,
    );
  }, [size.width, size.height, W, narrow]);

  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });
  const roleOf = (id: string): CubeRole => {
    if (id === s.gone) return "over";
    if (id === s.cur) return "compare";
    if (id === s.fresh) return "write";
    return "read";
  };

  const arrows = s.nodes
    .filter((n) => n.next && pos.has(n.id) && pos.has(n.next))
    .map((n) => {
      const a = pos.get(n.id)!;
      const b = pos.get(n.next!)!;
      const ft = a.t + VW + PW * 0.55;
      const fd = a.d + ND / 2;
      const tt = b.t + 0.18;
      const td = b.d + ND / 2;
      const curve = Array.from({ length: 15 }, (_, q) => {
        const u = q / 14;
        return P(ft + (tt - ft) * u, fd + (td - fd) * u, NH + 0.04 + 0.6 * Math.sin(Math.PI * u));
      });
      return {
        id: n.id,
        curve,
        hot: s.wrote?.from === n.id,
        ghost: n.id === s.gone || n.id === outsideFresh,
      };
    });

  const slotT = (addr: number) => memT0 + ((addr - memory.base) / memory.step) * SLOT;
  const addrNode = new Map(s.nodes.map((n) => [n.addr, n]));
  const lastId = chain.length ? chain[chain.length - 1] : null;

  const drawNode = (id: string) => {
    const n = byId.get(id)!;
    const p = pos.get(id)!;
    const role = roleOf(id);
    const wrote = s.wrote?.from === id;
    const o = P(p.t, p.d, 0);
    const nextAddr = n.next ? hex(byId.get(n.next)!.addr) : "null";
    const vc = P(VW / 2, ND, NH / 2);
    const pc = P(VW + PW / 2, ND, NH / 2);
    return (
      <g
        key={id}
        className={cn("arr-slide", id === s.gone && "opacity-60")}
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-node={n.v}
        data-role={role}
        data-next={nextAddr}
        data-testid={`node-${n.v}`}
      >
        <Block t0={0} t1={VW} d0={0} d1={ND} h={NH} tone={ARR_TONES[role]} strokeWidth={1.5} />
        <Block t0={VW} t1={VW + PW} d0={0} d1={ND} h={NH} tone={wrote ? ARR_TONES.write : T_PTR} />
        <circle
          cx={P(VW + PW * 0.55, ND / 2, NH).x}
          cy={P(VW + PW * 0.55, ND / 2, NH).y}
          r={0.07}
          fill={wrote ? "#3a2a00" : "var(--iso-slab-left)"}
        />
        <text
          x={vc.x}
          y={vc.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={0.44}
          fontWeight={700}
          fill={DARK.includes(role) ? "#ffffff" : "#3a2a00"}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {n.v}
        </text>
        <text
          x={pc.x}
          y={pc.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={0.24}
          fontWeight={700}
          fill={wrote ? "#3a2a00" : "#eef0f5"}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {nextAddr}
        </text>
      </g>
    );
  };

  const arrowEl = (a: (typeof arrows)[number]) => (
    <polyline
      key={`a${a.id}`}
      points={pts(a.curve)}
      fill="none"
      stroke={a.hot ? "var(--accent)" : "var(--text-2)"}
      strokeWidth={a.hot ? 3 : 2}
      strokeDasharray={a.ghost ? "5 4" : undefined}
      markerEnd={a.hot ? "url(#ll-arrow-hot)" : "url(#ll-arrow)"}
      vectorEffect="non-scaling-stroke"
      data-arrow={byId.get(a.id)!.v}
    />
  );

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-order={chain.map((id) => byId.get(id)!.v).join(",")}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Συνδεδεμένη λίστα: ${chain.map((id) => byId.get(id)!.v).join(" → ") || "κενή"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["ll-arrow", "var(--text-2)"],
                  ["ll-arrow-hot", "var(--accent)"],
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
              {/* bypassed node behind the chain */}
              {s.gone && drawNode(s.gone)}
              {arrows.filter((a) => a.id === s.gone).map(arrowEl)}
              {/* chain floor */}
              <Block
                t0={0}
                t1={W}
                d0={-0.45}
                d1={ND + 0.45}
                h={FLOOR_H}
                z0={-FLOOR_H}
                tone={{
                  top: "var(--iso-slab-top)",
                  left: "var(--iso-slab-left)",
                  right: "var(--iso-slab-right)",
                  edge: "var(--iso-edge)",
                }}
              />
              {chain.map(drawNode)}
              {arrows.filter((a) => a.id !== s.gone && a.id !== outsideFresh).map(arrowEl)}
              {outsideFresh && drawNode(outsideFresh)}
              {arrows.filter((a) => a.id === outsideFresh).map(arrowEl)}

              {/* heap */}
              <Block
                t0={memT0 - 0.3}
                t1={memT0 + memW + 0.3}
                d0={MD - 0.3}
                d1={MD + SLOT + 0.3}
                h={FLOOR_H}
                z0={-FLOOR_H}
                tone={{
                  top: "var(--iso-slab-top)",
                  left: "var(--iso-slab-left)",
                  right: "var(--iso-slab-right)",
                  edge: "var(--iso-edge)",
                }}
              />
              {Array.from({ length: memory.slots }, (_, i) => {
                const addr = memory.base + i * memory.step;
                const n = addrNode.get(addr);
                const t0 = memT0 + i * SLOT + (SLOT - MW) / 2;
                const d0 = MD + (SLOT - MW) / 2;
                const c = P(t0 + MW / 2, d0 + MW, MH / 2);
                if (n) {
                  const role = roleOf(n.id);
                  return (
                    <g
                      key={`m${addr}`}
                      data-slot={hex(addr)}
                      data-holds={n.v}
                      className={cn(n.id === s.gone && "opacity-60")}
                    >
                      <Block
                        t0={t0}
                        t1={t0 + MW}
                        d0={d0}
                        d1={d0 + MW}
                        h={MH}
                        tone={ARR_TONES[role]}
                      />
                      <text
                        x={c.x}
                        y={c.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={0.3}
                        fontWeight={700}
                        fill={DARK.includes(role) ? "#ffffff" : "#3a2a00"}
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {n.v}
                      </text>
                    </g>
                  );
                }
                if (memory.other.includes(addr))
                  return (
                    <g key={`m${addr}`} data-slot={hex(addr)} data-holds="other">
                      <Block t0={t0} t1={t0 + MW} d0={d0} d1={d0 + MW} h={MH} tone={T_OTHER} />
                      <text
                        x={c.x}
                        y={c.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={0.26}
                        fill="var(--surface)"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        ···
                      </text>
                    </g>
                  );
                return (
                  <polygon
                    key={`m${addr}`}
                    data-slot={hex(addr)}
                    data-holds=""
                    points={pts([
                      P(t0, d0, 0),
                      P(t0 + MW, d0, 0),
                      P(t0 + MW, d0 + MW, 0),
                      P(t0, d0 + MW, 0),
                    ])}
                    fill="none"
                    stroke="var(--iso-ghost)"
                    strokeDasharray="3 3"
                    strokeWidth={1.2}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
              {/* where each node lives */}
              {s.nodes
                .filter((n) => pos.has(n.id))
                .map((n) => {
                  const p = pos.get(n.id)!;
                  const strong = n.id === s.fresh || n.id === s.gone || n.id === s.cur;
                  return (
                    <polyline
                      key={`l${n.id}`}
                      points={pts([
                        P(p.t + VW / 2, p.d + ND, 0),
                        P(slotT(n.addr) + SLOT / 2, MD + (SLOT - MW) / 2, MH),
                      ])}
                      fill="none"
                      stroke={strong ? "var(--accent)" : "var(--iso-ghost)"}
                      strokeOpacity={strong ? 0.95 : 0.6}
                      strokeWidth={strong ? 1.8 : 1}
                      strokeDasharray="2 4"
                      vectorEffect="non-scaling-stroke"
                      data-link={n.v}
                    />
                  );
                })}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {Array.from({ length: memory.slots }, (_, i) => {
              const addr = memory.base + i * memory.step;
              const p = toS(P(memT0 + i * SLOT + SLOT / 2, MD + SLOT + 0.3, -FLOOR_H));
              return (
                <div
                  key={`ma${addr}`}
                  className="text-muted absolute font-mono text-[10.5px] whitespace-nowrap"
                  style={{ left: p.x, top: p.y + 2, transform: "translateX(-50%)" }}
                >
                  {narrow ? hex(addr).slice(2) : hex(addr)}
                </div>
              );
            })}
            {!narrow && (
              <StageLabel
                x={toS(P(memT0 - 0.3, MD + SLOT / 2, -FLOOR_H / 2)).x}
                y={toS(P(memT0 - 0.3, MD + SLOT / 2, -FLOOR_H / 2)).y}
                side="left"
                leader={12}
                tone="muted"
                className="text-[11.5px]"
              >
                μνήμη (heap)
              </StageLabel>
            )}
            {s.head && pos.has(s.head) && (
              <StageLabel
                x={toS(P(pos.get(s.head)!.t + VW / 2, pos.get(s.head)!.d + ND / 2, NH)).x}
                y={toS(P(pos.get(s.head)!.t + VW / 2, pos.get(s.head)!.d + ND / 2, NH)).y}
                side="up"
                shift={-34}
                leader={30}
                tone={s.wrote?.from === "head" ? "hot" : "ink"}
                className="font-mono text-[12.5px]"
                testId="head-chip"
              >
                head = {hex(byId.get(s.head)!.addr)}
              </StageLabel>
            )}
            {s.cur && pos.has(s.cur) && (
              <StageLabel
                x={toS(P(pos.get(s.cur)!.t + VW / 2, pos.get(s.cur)!.d + ND, 0)).x}
                y={toS(P(pos.get(s.cur)!.t + VW / 2, pos.get(s.cur)!.d + ND, 0)).y}
                side="down"
                leader={16}
                tone="accent"
                className="font-mono text-[12.5px]"
                testId="cur-chip"
              >
                cur
              </StageLabel>
            )}
            {lastId && pos.has(lastId) && (
              <StageLabel
                x={toS(P(pos.get(lastId)!.t + VW + PW, pos.get(lastId)!.d + ND, NH / 2)).x}
                y={toS(P(pos.get(lastId)!.t + VW + PW, pos.get(lastId)!.d + ND, NH / 2)).y}
                side="right"
                leader={14}
                tone="muted"
                className="font-mono text-[12px]"
              >
                null
              </StageLabel>
            )}
            {outsideFresh && !narrow && (
              <StageLabel
                x={toS(P(pos.get(outsideFresh)!.t + VW / 2, pos.get(outsideFresh)!.d + ND, 0)).x}
                y={toS(P(pos.get(outsideFresh)!.t + VW / 2, pos.get(outsideFresh)!.d + ND, 0)).y}
                side="down"
                leader={14}
                tone="hot"
                className="text-[12px]"
                testId="fresh-chip"
              >
                νέος, εκτός λίστας
              </StageLabel>
            )}
            {s.gone && pos.has(s.gone) && !narrow && (
              <StageLabel
                x={toS(P(pos.get(s.gone)!.t + VW + PW, pos.get(s.gone)!.d + ND, NH / 2)).x}
                y={toS(P(pos.get(s.gone)!.t + VW + PW, pos.get(s.gone)!.d + ND, NH / 2)).y}
                side="right"
                leader={14}
                tone="danger"
                className="text-[12px]"
                testId="gone-chip"
              >
                κανείς δεν δείχνει εδώ
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
