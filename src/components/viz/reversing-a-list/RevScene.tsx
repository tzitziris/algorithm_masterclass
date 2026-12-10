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
  P,
  pts,
  SLOT,
  spline,
  T_PTR,
  T_SLAB,
  type MemoryLayout,
} from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { hex, walkFrom, type RevState } from "@/lib/algorithms/reversing-a-list/reverse";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/** node: value block + pointer block side by side along t */
const VW = 1.0;
const PW = 0.9;
const ND = 0.9;
const NH = 0.75;
const SP = 2.55;
/** room at each end for the null tiles */
const END = 1.5;
const TILE = 0.8;
const PAD = 0.5;
/** heap strip depth */
const MD = 4.3;
const MW = 0.85;
const MH = 0.45;

export const REV_HEAP: MemoryLayout = { base: 0x10, step: 4, slots: 8, other: [0x14, 0x20] };

export interface RevSceneProps {
  state: RevState;
  memory?: MemoryLayout;
  testId?: string;
}

/**
 * RevScene: the nodes never move. Each one is a value block plus a pointer
 * block showing the address it holds. Pointers that still go forward arc high
 * to the right; pointers already turned round arc back over the top and land
 * on the node they now point at. prev / cur / next ride below the nodes.
 */
export function RevScene({ state: s, memory = REV_HEAP, testId = "rev-scene" }: RevSceneProps) {
  const n = s.nodes.length;
  const byId = new Map(s.nodes.map((x) => [x.id, x]));
  const idx = new Map(s.nodes.map((x, i) => [x.id, i]));
  const chainW = (n - 1) * SP + VW + PW;
  const memW = memory.slots * SLOT;
  const W = Math.max(chainW + 2 * END, memW) + 2 * PAD;
  const t0 = (W - chainW) / 2;
  const memT0 = (W - memW) / 2;
  const tOf = (i: number) => t0 + i * SP;
  const leftTile = t0 - END + (END - TILE) / 2 - 0.2;
  const rightTile = t0 + chainW + (END - TILE) / 2 + 0.2;

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const corners = [
      P(0, -1.3, NH + 1.1),
      P(W, -1.3, NH + 1.1),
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
      narrow
        ? { top: 56, right: 10, bottom: 70, left: 10 }
        : { top: 62, right: 36, bottom: 104, left: 36 },
      130,
    );
  }, [size.width, size.height, W, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const inRange = (id: string) =>
    !s.range || (idx.get(id)! >= s.range[0] && idx.get(id)! <= s.range[1]);
  const roleOf = (id: string): CubeRole => {
    if (s.lost?.includes(id)) return "over";
    if (s.cur === id) return "compare";
    if (s.done.includes(id)) return "found";
    if (!inRange(id)) return "plain";
    return "read";
  };

  const dot = (i: number): [number, number, number] => [tOf(i) + VW + PW * 0.55, ND / 2, NH];
  const arrows = s.nodes.map((x, i) => {
    const hot = s.wrote?.from === x.id;
    if (!x.next) {
      // null: an arrow to the tile at the matching end
      if (i === 0 && s.done.includes(x.id))
        return {
          id: x.id,
          kind: "back" as const,
          hot,
          curve: spline([
            dot(i),
            [tOf(i) + VW * 0.6, -0.75, NH + 0.4],
            [leftTile + TILE / 2 + 0.2, -0.2, 0.35],
            [leftTile + TILE / 2, TILE * 0.3 + (ND - TILE) / 2, 0.02],
          ]),
          toNull: true,
        };
      if (i === n - 1 && !s.done.includes(x.id))
        return {
          id: x.id,
          kind: "fwd" as const,
          hot,
          curve: spline([
            dot(i),
            [(dot(i)[0] + rightTile) / 2 + 0.2, ND / 2, NH + 0.35],
            [rightTile + 0.05, ND / 2, 0.05],
          ]),
          toNull: true,
        };
      return null;
    }
    const j = idx.get(x.next)!;
    if (j > i) {
      const [ft, fd, fz] = dot(i);
      const tt = tOf(j) + 0.15;
      const lift = 0.6 + 0.3 * (j - i - 1);
      return {
        id: x.id,
        kind: "fwd" as const,
        hot,
        curve: Array.from({ length: 17 }, (_, q) => {
          const u = q / 16;
          return P(ft + (tt - ft) * u, fd, fz + 0.03 + lift * Math.sin(Math.PI * u));
        }),
      };
    }
    // turned round (or pointing at itself): back over the top, down onto the target
    const back = 0.75 + 0.25 * Math.max(0, i - j - 1);
    return {
      id: x.id,
      kind: "back" as const,
      hot,
      curve: spline([
        dot(i),
        [tOf(i) + VW * 0.4, -back, NH + 0.45],
        [tOf(j) + VW + PW * 0.4, -back, NH + 0.45],
        [tOf(j) + VW / 2, ND * 0.28, NH + 0.02],
      ]),
    };
  });

  const order = walkFrom(s, s.head);
  const chip = (id: string | null | undefined, which: "left" | "right" = "right") => {
    if (id === undefined) return null;
    if (id === null) {
      const t = which === "left" ? leftTile : rightTile;
      return toS(P(t + TILE / 2, (ND + TILE) / 2, 0));
    }
    return toS(P(tOf(idx.get(id)!) + VW / 2, ND, 0));
  };
  const prevAt = chip(s.prev, "left");
  const curAt = chip(s.cur);
  const nxtAt = chip(s.nxt);
  const lostFirst = s.lost?.[0];
  const showLeftTile =
    s.prev === null || (s.nodes[0] && s.done.includes(s.nodes[0].id) && !s.nodes[0].next);
  const tile = (t: number, label: string, key: string) => (
    <g key={key} data-testid={key}>
      <polygon
        points={pts([
          P(t, (ND - TILE) / 2, 0),
          P(t + TILE, (ND - TILE) / 2, 0),
          P(t + TILE, (ND + TILE) / 2, 0),
          P(t, (ND + TILE) / 2, 0),
        ])}
        fill="none"
        stroke="var(--iso-ghost)"
        strokeDasharray="4 3"
        strokeWidth={1.3}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={P(t + TILE / 2, ND / 2, 0).x}
        y={P(t + TILE / 2, ND / 2, 0).y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={0.25}
        fill="var(--text-2)"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </text>
    </g>
  );

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-order={order.map((id) => byId.get(id)!.v).join(",")}
      data-prev={s.prev === undefined ? "" : s.prev === null ? "null" : byId.get(s.prev)!.v}
      data-cur={s.cur === undefined ? "" : s.cur === null ? "null" : byId.get(s.cur)!.v}
      data-next={s.nxt === undefined ? "" : s.nxt === null ? "null" : byId.get(s.nxt)!.v}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Λίστα από το head: ${order.map((id) => byId.get(id)!.v).join(" → ") || "κενή"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["rv-arrow", "var(--text-2)"],
                  ["rv-arrow-back", "var(--viz-pointer)"],
                  ["rv-arrow-hot", "var(--accent)"],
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
                t0={0}
                t1={W}
                d0={-0.5}
                d1={ND + 0.55}
                h={FLOOR_H}
                z0={-FLOOR_H}
                tone={T_SLAB}
              />
              {showLeftTile && tile(leftTile, "null", "null-left")}
              {tile(rightTile, "null", "null-right")}

              {/* pointers that go back are drawn first: they pass behind the nodes */}
              {arrows
                .filter((a) => a && a.kind === "back")
                .map((a) => (
                  <polyline
                    key={`a${a!.id}`}
                    points={pts(a!.curve)}
                    fill="none"
                    stroke={a!.hot ? "var(--accent)" : "var(--viz-pointer)"}
                    strokeWidth={a!.hot ? 3 : 2.2}
                    strokeDasharray={a!.toNull ? "5 4" : undefined}
                    markerEnd={a!.hot ? "url(#rv-arrow-hot)" : "url(#rv-arrow-back)"}
                    vectorEffect="non-scaling-stroke"
                    data-arrow={byId.get(a!.id)!.v}
                    data-dir="back"
                  />
                ))}

              {s.nodes.map((x, i) => {
                const role = roleOf(x.id);
                const wrote = s.wrote?.from === x.id;
                const o = P(tOf(i), 0, 0);
                const nextAddr = x.next ? hex(byId.get(x.next)!.addr) : "null";
                const vc = P(VW / 2, ND, NH / 2);
                const pc = P(VW + PW / 2, ND, NH / 2);
                const d = P(VW + PW * 0.55, ND / 2, NH);
                return (
                  <g
                    key={x.id}
                    className={cn(s.lost?.includes(x.id) && "opacity-60")}
                    style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
                    data-testid={`rnode-${x.v}`}
                    data-role={role}
                    data-next={nextAddr}
                  >
                    <Block
                      t0={0}
                      t1={VW}
                      d0={0}
                      d1={ND}
                      h={NH}
                      tone={ARR_TONES[role]}
                      strokeWidth={1.5}
                    />
                    <Block
                      t0={VW}
                      t1={VW + PW}
                      d0={0}
                      d1={ND}
                      h={NH}
                      tone={wrote ? ARR_TONES.write : T_PTR}
                    />
                    <circle
                      cx={d.x}
                      cy={d.y}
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
                      {x.v}
                    </text>
                    <text
                      x={pc.x}
                      y={pc.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.24}
                      fontWeight={700}
                      fill={wrote ? "#3a2a00" : "#1f232b"}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {nextAddr}
                    </text>
                  </g>
                );
              })}

              {arrows
                .filter((a) => a && a.kind === "fwd")
                .map((a) => (
                  <polyline
                    key={`a${a!.id}`}
                    points={pts(a!.curve)}
                    fill="none"
                    stroke={
                      a!.hot ? "var(--accent)" : a!.toNull ? "var(--iso-ghost)" : "var(--text-2)"
                    }
                    strokeWidth={a!.hot ? 3 : 2}
                    strokeDasharray={a!.toNull ? "5 4" : undefined}
                    markerEnd={a!.hot ? "url(#rv-arrow-hot)" : "url(#rv-arrow)"}
                    vectorEffect="non-scaling-stroke"
                    data-arrow={byId.get(a!.id)!.v}
                    data-dir="fwd"
                  />
                ))}

              <HeapSlots
                memory={memory}
                t0={memT0}
                d={MD}
                nodes={s.nodes}
                roleOf={roleOf}
                dim={lostFirst}
              />
              {s.nodes.map((x, i) => {
                const slotT = memT0 + ((x.addr - memory.base) / memory.step) * SLOT;
                return (
                  <polyline
                    key={`l${x.id}`}
                    points={pts([
                      P(tOf(i) + VW / 2, ND, 0),
                      P(slotT + SLOT / 2, MD + (SLOT - MW) / 2, MH),
                    ])}
                    fill="none"
                    stroke="var(--iso-ghost)"
                    strokeOpacity={0.55}
                    strokeWidth={1}
                    strokeDasharray="2 4"
                    vectorEffect="non-scaling-stroke"
                    data-link={x.v}
                  />
                );
              })}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <HeapLabels memory={memory} t0={memT0} d={MD} toS={toS} narrow={narrow} below />
            {s.head && (
              <StageLabel
                x={toS(P(tOf(idx.get(s.head)!) + 0.08, ND, NH)).x}
                y={toS(P(tOf(idx.get(s.head)!) + 0.08, ND, NH)).y}
                side="up"
                shift={narrow ? 18 : -42}
                leader={narrow ? 40 : 48}
                tone={s.wrote?.from === "head" ? "hot" : "ink"}
                className="font-mono text-[12px]"
                testId="head-chip"
              >
                head = {hex(byId.get(s.head)!.addr)}
              </StageLabel>
            )}
            {s.before !== undefined && s.before !== null && (
              <StageLabel
                x={toS(P(tOf(idx.get(s.before)!) + VW + PW / 2, ND / 2, NH)).x}
                y={toS(P(tOf(idx.get(s.before)!) + VW + PW / 2, ND / 2, NH)).y}
                side="up"
                shift={30}
                leader={18}
                tone="muted"
                className="font-mono text-[12px]"
                testId="before-chip"
              >
                before
              </StageLabel>
            )}
            {s.after !== undefined && s.after !== null && (
              <StageLabel
                x={toS(P(tOf(idx.get(s.after)!) + VW + PW / 2, ND / 2, NH)).x}
                y={toS(P(tOf(idx.get(s.after)!) + VW + PW / 2, ND / 2, NH)).y}
                side="up"
                shift={30}
                leader={18}
                tone="muted"
                className="font-mono text-[12px]"
                testId="after-chip"
              >
                after
              </StageLabel>
            )}
            {prevAt && (
              <StageLabel
                x={prevAt.x}
                y={prevAt.y}
                side="down"
                leader={14}
                tone="pointer"
                className="font-mono text-[12.5px] font-semibold"
                testId="prev-chip"
              >
                prev
              </StageLabel>
            )}
            {curAt && (
              <StageLabel
                x={curAt.x}
                y={curAt.y}
                side="down"
                leader={14}
                tone="compare"
                className="font-mono text-[12.5px] font-semibold"
                testId="cur-chip"
              >
                cur
              </StageLabel>
            )}
            {nxtAt && (
              <StageLabel
                x={nxtAt.x}
                y={nxtAt.y}
                side="down"
                leader={s.cur === s.nxt ? 42 : 14}
                tone="ink"
                className="font-mono text-[12.5px] font-semibold"
                testId="next-chip"
              >
                next
              </StageLabel>
            )}
            {lostFirst && !narrow && (
              <StageLabel
                x={toS(P(tOf(idx.get(lostFirst)!) + VW / 2, ND, 0)).x}
                y={toS(P(tOf(idx.get(lostFirst)!) + VW / 2, ND, 0)).y}
                side="down"
                leader={16}
                tone="danger"
                className="text-[12px]"
                testId="lost-chip"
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
