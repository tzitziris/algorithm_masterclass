"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import {
  Block,
  DARK,
  FLOOR_H,
  P,
  pts,
  spline,
  T_PTR,
  T_SLAB,
} from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { BUCKETS, bucketOf, HEAD, hex, TAIL, type LRUState } from "@/lib/algorithms/lru-cache/lru";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

/** list nodes */
const NW = 1.25;
const ND = 1.0;
const NH = 0.85;
const SP = 2.35;
/** map buckets (back lane) */
const BW = 1.0;
const BD = 0.9;
const BH = 0.3;
const BSP = 1.3;
/** lanes: map at the back, list, then the spot for a node outside the list */
const MAP_D = 0;
const LIST_D = 4.4;
const OUT_D = 7.5;
const PAD = 0.6;

export interface LRUSceneProps {
  state: LRUState;
  testId?: string;
}

/**
 * LRUScene: the hash map as a row of buckets at the back, the doubly linked
 * list with HEAD and TAIL sentinels in front (most recent on the left). Each
 * key in the map is tied to its node by a line, so a lookup is one jump. A node
 * being moved is lifted out in front of the list; an evicted node drops out.
 */
export function LRUScene({ state: s, testId = "lru-scene" }: LRUSceneProps) {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const slots = s.cap + 2;
  const listW = (slots - 1) * SP + NW;
  const mapW = (BUCKETS - 1) * BSP + BW;
  const W = Math.max(listW, mapW) + 2 * PAD;
  const listT0 = (W - listW) / 2;
  const mapT0 = (W - mapW) / 2;
  const colT = (c: number) => listT0 + c * SP;

  // where every node is drawn
  const pos = new Map<string, { t: number; d: number }>();
  pos.set(HEAD, { t: colT(0), d: LIST_D });
  pos.set(TAIL, { t: colT(slots - 1), d: LIST_D });
  s.order.forEach((id, i) => pos.set(id, { t: colT(i + 1), d: LIST_D }));
  const outside = s.lifted?.id ?? s.fresh;
  if (outside) pos.set(outside, { t: colT(1) + SP / 2, d: OUT_D });
  if (s.gone) pos.set(s.gone, { t: colT(slots - 1) - SP / 2, d: OUT_D });

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const corners = [
      P(0, MAP_D - 0.5, NH + 0.6),
      P(W, MAP_D - 0.5, NH + 0.6),
      P(0, OUT_D + ND + 0.4, -FLOOR_H),
      P(W, OUT_D + ND + 0.4, -FLOOR_H),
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
        ? { top: 30, right: 10, bottom: 56, left: 10 }
        : { top: 44, right: 30, bottom: 92, left: 96 },
      120,
    );
  }, [size.width, size.height, W, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const roleOf = (id: string): CubeRole => {
    if (id === s.gone) return "over";
    if (id === s.fresh) return "write";
    if (id === s.updated) return "write";
    if (id === s.lifted?.id) return "compare";
    if (s.ask?.hit && s.map[s.ask.key] === id) return "compare";
    return "read";
  };

  // pointers: consecutive nodes of HEAD, order…, TAIL, plus the lifted node's stale ones
  const chain = [HEAD, ...s.order, TAIL];
  const links: { from: string; to: string; kind: "next" | "prev"; stale?: boolean }[] = [];
  for (let i = 0; i + 1 < chain.length; i++) {
    links.push({ from: chain[i], to: chain[i + 1], kind: "next" });
    links.push({ from: chain[i + 1], to: chain[i], kind: "prev" });
  }
  if (s.lifted) {
    links.push({ from: s.lifted.id, to: s.lifted.next, kind: "next", stale: true });
    links.push({ from: s.lifted.id, to: s.lifted.prev, kind: "prev", stale: true });
  }
  const curve = (from: string, to: string, kind: "next" | "prev") => {
    const a = pos.get(from)!;
    const b = pos.get(to)!;
    const right = b.t > a.t;
    const z = kind === "next" ? NH * 0.8 : NH * 0.25;
    const d = kind === "next" ? ND * 0.3 : ND * 0.75;
    const ft = right ? a.t + NW : a.t;
    const tt = right ? b.t : b.t + NW;
    const fd = a.d + d;
    const td = b.d + d;
    const lift = kind === "next" ? 0.45 : 0.18;
    return spline(
      [
        [ft, fd, z],
        [(ft + tt) / 2, (fd + td) / 2 + (kind === "prev" ? 0.25 : -0.1), z + lift],
        [tt + (right ? -0.04 : 0.04), td, z],
      ],
      8,
    );
  };

  const bucketT = (b: number) => mapT0 + b * BSP;
  const keyBucket = Object.entries(s.map).map(([key, id]) => ({ key, id, b: bucketOf(key) }));
  const askBucket = s.ask ? bucketOf(s.ask.key) : -1;

  const node = (id: string) => {
    const p = pos.get(id)!;
    const o = P(p.t, p.d, 0);
    const sentinel = id === HEAD || id === TAIL;
    const n = sentinel ? undefined : byId.get(id)!;
    const role = sentinel ? undefined : roleOf(id);
    const kc = P(NW / 2, ND, NH * 0.62);
    const vc = P(NW / 2, ND, NH * 0.22);
    return (
      <g
        key={id}
        className={cn("arr-slide", id === s.gone && "opacity-60")}
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-testid={sentinel ? `sentinel-${id}` : `lnode-${n!.key}`}
        data-role={role}
        data-val={n?.val}
      >
        <Block
          t0={0}
          t1={NW}
          d0={0}
          d1={ND}
          h={NH}
          tone={sentinel ? T_PTR : ARR_TONES[role!]}
          dashed={sentinel}
          strokeWidth={sentinel ? 1.2 : 1.5}
        />
        <text
          x={kc.x}
          y={kc.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={sentinel ? 0.26 : 0.42}
          fontWeight={700}
          fill={sentinel ? "#3a3f4b" : DARK.includes(role!) ? "#ffffff" : "#3a2a00"}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {sentinel ? id : n!.key}
        </text>
        {!sentinel && (
          <text
            x={vc.x}
            y={vc.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={0.24}
            fontWeight={600}
            fill={DARK.includes(role!) ? "#ffffff" : "#3a2a00"}
            opacity={0.9}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            = {n!.val}
          </text>
        )}
      </g>
    );
  };

  const drawn = [
    HEAD,
    ...s.order,
    TAIL,
    ...(outside ? [outside] : []),
    ...(s.gone ? [s.gone] : []),
  ];

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-order={s.order.map((id) => byId.get(id)!.key).join(",")}
      data-map={Object.keys(s.map).sort().join(",")}
      data-ask={s.ask ? `${s.ask.key}:${s.ask.hit ? "hit" : "miss"}` : ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`LRU cache: από τον πιο πρόσφατο ${s.order.map((id) => byId.get(id)!.key).join(", ") || "κενή"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["lru-next", "var(--text-2)"],
                  ["lru-prev", "var(--viz-pointer)"],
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
                d0={MAP_D - 0.5}
                d1={OUT_D + ND + 0.4}
                h={FLOOR_H}
                z0={-FLOOR_H}
                tone={T_SLAB}
              />

              {/* the map: one tile per bucket */}
              {Array.from({ length: BUCKETS }, (_, b) => {
                const entry = keyBucket.find((e) => e.b === b);
                const t0 = bucketT(b);
                const asked = b === askBucket;
                const c = P(t0 + BW / 2, MAP_D + BD, BH / 2);
                return (
                  <g key={`b${b}`} data-bucket={b} data-key={entry?.key ?? ""}>
                    <Block
                      t0={t0}
                      t1={t0 + BW}
                      d0={MAP_D}
                      d1={MAP_D + BD}
                      h={BH}
                      tone={asked ? ARR_TONES.compare : entry ? T_PTR : ARR_TONES.plain}
                      dashed={!entry && !asked}
                      strokeWidth={asked ? 1.6 : 1}
                    />
                    {entry && (
                      <text
                        x={P(t0 + BW / 2, MAP_D + BD / 2, BH).x}
                        y={P(t0 + BW / 2, MAP_D + BD / 2, BH).y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={0.36}
                        fontWeight={700}
                        fill={asked ? "#ffffff" : "var(--text)"}
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {entry.key}
                      </text>
                    )}
                    <text
                      x={c.x}
                      y={c.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.17}
                      fill={asked ? "#ffffff" : "#3a3f4b"}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {entry ? hex(byId.get(entry.id)!.addr) : b}
                    </text>
                  </g>
                );
              })}

              {/* map → node */}
              {keyBucket
                .filter((e) => pos.has(e.id))
                .map((e) => {
                  const p = pos.get(e.id)!;
                  const strong = s.ask?.key === e.key;
                  return (
                    <polyline
                      key={`m${e.key}`}
                      points={pts([
                        P(bucketT(e.b) + BW / 2, MAP_D + BD, BH),
                        P(p.t + NW / 2, p.d + ND * 0.4, NH),
                      ])}
                      fill="none"
                      stroke={strong ? "var(--viz-compare)" : "var(--iso-ghost)"}
                      strokeWidth={strong ? 2.6 : 1.1}
                      strokeDasharray={strong ? undefined : "3 4"}
                      strokeOpacity={strong ? 1 : 0.8}
                      vectorEffect="non-scaling-stroke"
                      data-map-link={e.key}
                    />
                  );
                })}

              {drawn.map(node)}

              {links.map((l) => (
                <polyline
                  key={`${l.kind}${l.from}${l.to}${l.stale ? "s" : ""}`}
                  points={pts(curve(l.from, l.to, l.kind))}
                  fill="none"
                  stroke={l.kind === "next" ? "var(--text-2)" : "var(--viz-pointer)"}
                  strokeWidth={l.stale ? 1.3 : 1.9}
                  strokeDasharray={l.stale ? "4 3" : undefined}
                  strokeOpacity={l.stale ? 0.7 : 1}
                  markerEnd={`url(#lru-${l.kind})`}
                  vectorEffect="non-scaling-stroke"
                  data-link={`${l.kind}:${l.from === HEAD || l.from === TAIL ? l.from : byId.get(l.from)!.key}`}
                />
              ))}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {!narrow && (
              <>
                <StageLabel
                  x={toS(P(mapT0, MAP_D + BD / 2, 0)).x}
                  y={toS(P(mapT0, MAP_D + BD / 2, 0)).y}
                  side="left"
                  leader={10}
                  tone="muted"
                  className="text-[11.5px]"
                >
                  hash map
                </StageLabel>
                <StageLabel
                  x={toS(P(colT(1), LIST_D + ND, 0)).x}
                  y={toS(P(colT(1), LIST_D + ND, 0)).y}
                  side="down"
                  leader={12}
                  tone="muted"
                  className="text-[11.5px]"
                >
                  πιο πρόσφατος
                </StageLabel>
                <StageLabel
                  x={toS(P(colT(slots - 2) + NW, LIST_D + ND, 0)).x}
                  y={toS(P(colT(slots - 2) + NW, LIST_D + ND, 0)).y}
                  side="down"
                  leader={12}
                  tone="muted"
                  className="text-[11.5px]"
                >
                  λιγότερο πρόσφατος
                </StageLabel>
              </>
            )}
            {outside && !narrow && (
              <StageLabel
                x={toS(P(pos.get(outside)!.t + NW, pos.get(outside)!.d + ND / 2, NH / 2)).x}
                y={toS(P(pos.get(outside)!.t + NW, pos.get(outside)!.d + ND / 2, NH / 2)).y}
                side="right"
                leader={14}
                tone={s.fresh ? "hot" : "compare"}
                className="text-[12px]"
                testId="outside-chip"
              >
                {s.fresh ? "νέος, εκτός λίστας" : "βγήκε από τη θέση του"}
              </StageLabel>
            )}
            {s.gone && !narrow && (
              <StageLabel
                x={toS(P(pos.get(s.gone)!.t + NW, pos.get(s.gone)!.d + ND / 2, NH / 2)).x}
                y={toS(P(pos.get(s.gone)!.t + NW, pos.get(s.gone)!.d + ND / 2, NH / 2)).y}
                side="right"
                leader={14}
                tone="danger"
                className="text-[12px]"
                testId="gone-chip"
              >
                εκδιώχθηκε
              </StageLabel>
            )}
            {s.ask && !s.ask.hit && !s.map[s.ask.key] && (
              <StageLabel
                x={toS(P(bucketT(askBucket) + BW / 2, MAP_D, BH)).x}
                y={toS(P(bucketT(askBucket) + BW / 2, MAP_D, BH)).y}
                side="up"
                leader={12}
                shift={narrow ? 44 : 0}
                tone="danger"
                className="font-mono text-[12px]"
                testId="miss-chip"
              >
                {s.ask.key}: δεν υπάρχει
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
