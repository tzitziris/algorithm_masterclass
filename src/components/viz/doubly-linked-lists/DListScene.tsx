"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import {
  Block,
  DARK,
  FLOOR_H,
  HeapLabels,
  HeapSlots,
  MH,
  MW,
  P,
  pts,
  SLOT,
  T_PTR,
  T_SLAB,
  type MemoryLayout,
} from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { forward, hex, type DListState, type Field } from "@/lib/algorithms/doubly-linked-lists/dlist";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/** node: prev block | value block | next block along t */
const PW = 0.75;
const VW = 0.9;
const NW = 2 * PW + VW;
const ND = 0.9;
const NH = 0.85;
/** distance between consecutive nodes */
const SP = 3.0;
const PAD = 0.6;
/** depth of a node outside the chain: new (in front) or removed (behind) */
const FRESH_D = 2.8;
const GONE_D = -3.7;
/** heap strip */
const MD = 5.3;
/** the two pointer tracks: next toward the back, prev toward the viewer */
const NEXT_D = ND * 0.3;
const PREV_D = ND * 0.72;

export const DHEAP: MemoryLayout = { base: 0x10, step: 4, slots: 8, other: [0x1c, 0x28] };

export interface DListSceneProps {
  state: DListState;
  memory?: MemoryLayout;
  testId?: string;
}

/**
 * DListScene: the list in reading order, each node a prev block, a value
 * block and a next block, each pointer block showing the address it holds.
 * next arrows arc high along the back, prev arrows run low along the front.
 * Below, the heap: where each node really lives.
 */
export function DListScene({ state: s, memory = DHEAP, testId = "dlist-scene" }: DListSceneProps) {
  const chain = forward(s).filter((id) => id !== s.gone);
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const outsideFresh = s.fresh && !chain.includes(s.fresh) ? s.fresh : undefined;
  const lastChain = chain.at(-1);
  const atEnd = !!outsideFresh && (s.anchor === lastChain || (!lastChain && s.anchor === "front"));
  const count = Math.max(chain.length + (atEnd ? 1 : 0), 4);
  const chainW = (count - 1) * SP + NW;
  const memW = memory.slots * SLOT;
  const W = Math.max(chainW, memW) + 2 * PAD;
  const chainT0 = (W - chainW) / 2;
  const memT0 = (W - memW) / 2;

  const pos = new Map<string, { t: number; d: number }>();
  // fewer nodes than slots: centre the chain (the slot after it is kept for a new last node)
  const shift = ((count - chain.length - (atEnd ? 1 : 0)) * SP) / 2;
  chain.forEach((id, i) => pos.set(id, { t: chainT0 + shift + i * SP, d: 0 }));
  if (outsideFresh) {
    const a = s.anchor && s.anchor !== "front" ? pos.get(s.anchor) : undefined;
    pos.set(outsideFresh, { t: a ? a.t + (atEnd ? SP : SP / 2) : chainT0, d: FRESH_D });
  }
  if (s.gone) {
    const a = s.anchor && s.anchor !== "front" ? pos.get(s.anchor) : undefined;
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
      { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
      w,
      h,
      { top: 40, right: narrow ? 14 : 56, bottom: narrow ? 100 : 112, left: narrow ? 14 : 64 },
      140,
    );
  }, [size.width, size.height, W, narrow]);

  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });
  const near = new Set(s.cur && !s.visited ? [byId.get(s.cur)?.prev, byId.get(s.cur)?.next] : []);
  const roleOf = (id: string): CubeRole => {
    if (id === s.gone) return "over";
    if (id === s.cur) return "compare";
    if (id === s.fresh) return "write";
    if (s.visited?.includes(id) || near.has(id)) return "found";
    return "read";
  };
  const wrote = (id: string, f: Field) => s.wrote?.from === id && s.wrote.field === f;

  interface Arrow {
    key: string;
    field: Field;
    curve: Pt[];
    hot: boolean;
    held: boolean;
    ghost: boolean;
    from: number;
  }
  const arrows: Arrow[] = [];
  for (const n of s.nodes) {
    const a = pos.get(n.id);
    if (!a) continue;
    for (const field of ["next", "prev"] as const) {
      const to = n[field];
      const b = to ? pos.get(to) : undefined;
      if (!b) continue;
      const isNext = field === "next";
      const ft = a.t + (isNext ? PW + VW + PW / 2 : PW / 2);
      const fd = a.d + (isNext ? NEXT_D : PREV_D);
      const tt = b.t + (isNext ? 0.14 : NW - 0.14);
      const td = b.d + (isNext ? NEXT_D : PREV_D);
      const lift = isNext ? 0.62 : 0.32;
      const curve = Array.from({ length: 17 }, (_, q) => {
        const u = q / 16;
        return P(ft + (tt - ft) * u, fd + (td - fd) * u, NH + 0.04 + lift * Math.sin(Math.PI * u));
      });
      arrows.push({
        key: `${n.id}-${field}`,
        field,
        curve,
        hot: wrote(n.id, field),
        held: n.id === s.cur && !s.visited && near.has(to),
        ghost: n.id === s.gone || n.id === outsideFresh,
        from: n.v,
      });
    }
  }

  const slotT = (addr: number) => memT0 + ((addr - memory.base) / memory.step) * SLOT;
  const headNode = s.head ? byId.get(s.head) : undefined;
  const firstChain = chain[0];
  const lastNode = lastChain ? byId.get(lastChain) : undefined;

  const ptrText = (id: string | null) => (id ? hex(byId.get(id)!.addr) : "null");

  const drawNode = (id: string) => {
    const n = byId.get(id)!;
    const p = pos.get(id)!;
    const role = roleOf(id);
    const o = P(p.t, p.d, 0);
    const vc = P(PW + VW / 2, ND, NH / 2);
    const pc = P(PW / 2, ND, NH / 2);
    const nc = P(PW + VW + PW / 2, ND, NH / 2);
    const hp = wrote(id, "prev");
    const hn = wrote(id, "next");
    const dotN = P(PW + VW + PW / 2, NEXT_D, NH);
    const dotP = P(PW / 2, PREV_D, NH);
    return (
      <g
        key={id}
        className={cn("arr-slide", id === s.gone && "opacity-60")}
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-node={n.v}
        data-role={role}
        data-prev={ptrText(n.prev)}
        data-next={ptrText(n.next)}
        data-testid={`dnode-${n.v}`}
      >
        <Block t0={0} t1={PW} d0={0} d1={ND} h={NH} tone={hp ? ARR_TONES.write : T_PTR} />
        <Block t0={PW} t1={PW + VW} d0={0} d1={ND} h={NH} tone={ARR_TONES[role]} strokeWidth={1.5} />
        <Block t0={PW + VW} t1={NW} d0={0} d1={ND} h={NH} tone={hn ? ARR_TONES.write : T_PTR} />
        <circle cx={dotP.x} cy={dotP.y} r={0.07} fill={hp ? "#3a2a00" : "var(--viz-pointer)"} />
        <circle cx={dotN.x} cy={dotN.y} r={0.07} fill={hn ? "#3a2a00" : "var(--iso-slab-left)"} />
        <text
          x={vc.x}
          y={vc.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={0.42}
          fontWeight={700}
          fill={DARK.includes(role) ? "#ffffff" : "#3a2a00"}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {n.v}
        </text>
        {(
          [
            [pc, n.prev, hp],
            [nc, n.next, hn],
          ] as const
        ).map(([c, to, hot], k) => (
          <text
            key={k}
            x={c.x}
            y={c.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={to ? 0.26 : 0.24}
            fontWeight={700}
            fill={hot ? "#3a2a00" : "#1f232b"}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {ptrText(to)}
          </text>
        ))}
        {id === firstChain && (
          <>
            {(
              [
                [PW / 2, "prev"],
                [PW + VW + PW / 2, "next"],
              ] as const
            ).map(([t, label]) => {
              const c = P(t, ND + 0.05, 0);
              return (
                <text
                  key={label}
                  x={c.x}
                  y={c.y}
                  textAnchor="middle"
                  dominantBaseline="hanging"
                  fontSize={0.22}
                  fill={label === "prev" ? "var(--viz-pointer)" : "var(--text-2)"}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {label}
                </text>
              );
            })}
          </>
        )}
      </g>
    );
  };

  const color = (a: Arrow) =>
    a.hot ? "var(--accent)" : a.field === "prev" ? "var(--viz-pointer)" : "var(--text-2)";

  // who still points at the removed node
  const goneIn = s.gone
    ? {
        fwd: s.head === s.gone || s.nodes.some((n) => n.id !== s.gone && n.next === s.gone),
        back: s.tail === s.gone || s.nodes.some((n) => n.id !== s.gone && n.prev === s.gone),
      }
    : undefined;
  const goneText = !goneIn
    ? ""
    : goneIn.fwd && goneIn.back
      ? "ακόμη συνδεδεμένος"
      : goneIn.fwd
        ? "μόνο προς τα μπροστά"
        : goneIn.back
          ? "μόνο προς τα πίσω"
          : "κανείς δεν δείχνει εδώ";

  const chipAt = (id: string, t: number, d: number, z: number) => {
    const p = pos.get(id)!;
    return toS(P(p.t + t, p.d + d, z));
  };
  const headAt = s.head && pos.has(s.head) ? chipAt(s.head, PW + VW / 2, ND / 2, NH) : null;
  const tailAt = s.tail && pos.has(s.tail) ? chipAt(s.tail, PW + VW / 2, ND / 2, NH) : null;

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
            aria-label={`Διπλά συνδεδεμένη λίστα: ${chain.map((id) => byId.get(id)!.v).join(" ⇄ ") || "κενή"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["dl-next", "var(--text-2)"],
                  ["dl-prev", "var(--viz-pointer)"],
                  ["dl-hot", "var(--accent)"],
                ] as const
              ).map(([id, c]) => (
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
                  <path d="M0,0 L10,5 L0,10 z" fill={c} />
                </marker>
              ))}
            </defs>
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {s.gone && drawNode(s.gone)}
              <Block
                t0={0}
                t1={W}
                d0={-0.45}
                d1={ND + 0.45}
                h={FLOOR_H}
                z0={-FLOOR_H}
                tone={T_SLAB}
              />
              {chain.map(drawNode)}
              {outsideFresh && drawNode(outsideFresh)}
              {arrows.map((a) => (
                <polyline
                  key={a.key}
                  points={pts(a.curve)}
                  fill="none"
                  stroke={color(a)}
                  strokeWidth={a.hot ? 3 : a.held ? 2.6 : 2}
                  strokeDasharray={a.ghost && !a.hot ? "5 4" : undefined}
                  markerEnd={`url(#${a.hot ? "dl-hot" : a.field === "prev" ? "dl-prev" : "dl-next"})`}
                  vectorEffect="non-scaling-stroke"
                  data-arrow={`${a.from}-${a.field}`}
                />
              ))}

              <HeapSlots
                memory={memory}
                t0={memT0}
                d={MD}
                nodes={s.nodes}
                roleOf={roleOf}
                dim={s.gone}
              />
              {s.nodes
                .filter((n) => pos.has(n.id))
                .map((n) => {
                  const p = pos.get(n.id)!;
                  const strong = n.id === s.fresh || n.id === s.gone || n.id === s.cur;
                  return (
                    <polyline
                      key={`l${n.id}`}
                      points={pts([
                        P(p.t + PW + VW / 2, p.d + ND, 0),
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
            <HeapLabels memory={memory} t0={memT0} d={MD} toS={toS} narrow={narrow} below />
            {headAt && headNode && (
              <StageLabel
                x={headAt.x}
                y={headAt.y}
                side="up"
                shift={s.head === s.tail ? -44 : -26}
                leader={30}
                tone={s.wrote?.from === "head" ? "hot" : "ink"}
                className="font-mono text-[12.5px]"
                testId="head-chip"
              >
                head = {hex(headNode.addr)}
              </StageLabel>
            )}
            {tailAt && s.tail && (
              <StageLabel
                x={tailAt.x}
                y={tailAt.y}
                side="up"
                shift={s.head === s.tail ? 44 : 26}
                leader={30}
                tone={s.wrote?.from === "tail" ? "hot" : "ink"}
                className="font-mono text-[12.5px]"
                testId="tail-chip"
              >
                tail = {hex(byId.get(s.tail)!.addr)}
              </StageLabel>
            )}
            {s.cur && pos.has(s.cur) && (
              <StageLabel
                x={chipAt(s.cur, PW + VW / 2, ND, 0).x}
                y={chipAt(s.cur, PW + VW / 2, ND, 0).y}
                side="down"
                leader={16}
                tone="accent"
                className="font-mono text-[12.5px]"
                testId="cur-chip"
              >
                {s.visited ? "cur" : "node"}
              </StageLabel>
            )}
            {firstChain && byId.get(firstChain)!.prev === null && (
              <StageLabel
                x={chipAt(firstChain, 0, ND, NH / 2).x}
                y={chipAt(firstChain, 0, ND, NH / 2).y}
                side="left"
                leader={14}
                tone="muted"
                className="font-mono text-[12px]"
              >
                null
              </StageLabel>
            )}
            {lastNode && lastNode.next === null && (
              <StageLabel
                x={chipAt(lastNode.id, NW, ND, NH / 2).x}
                y={chipAt(lastNode.id, NW, ND, NH / 2).y}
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
                x={chipAt(outsideFresh, NW, ND, NH / 2).x}
                y={chipAt(outsideFresh, NW, ND, NH / 2).y}
                side="right"
                leader={14}
                tone="hot"
                className="text-[12px]"
                testId="fresh-chip"
              >
                {s.nodes.some((n) => n.id !== outsideFresh && n.prev === outsideFresh)
                  ? "ορατός μόνο προς τα πίσω"
                  : "νέος, εκτός λίστας"}
              </StageLabel>
            )}
            {s.gone && pos.has(s.gone) && !narrow && (
              <StageLabel
                x={chipAt(s.gone, PW + VW / 2, ND / 2, NH).x}
                y={chipAt(s.gone, PW + VW / 2, ND / 2, NH).y}
                side="up"
                leader={14}
                tone={goneText === "κανείς δεν δείχνει εδώ" ? "danger" : "hot"}
                className="text-[12px]"
                testId="gone-chip"
              >
                {goneText}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
