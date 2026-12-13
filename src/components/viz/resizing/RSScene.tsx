"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KD, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { bucketOf, hash } from "@/lib/algorithms/hash-tables/table";
import {
  LIMIT,
  opName,
  sizeOf,
  type Buckets,
  type RSState,
} from "@/lib/algorithms/resizing/resize";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const SP = 1.45;
const CW = 1.1;
const MOVE = { transition: "transform 0.55s cubic-bezier(0.35, 0.7, 0.3, 1)" };

export interface RSSceneProps {
  state: RSState;
  testId?: string;
}

/**
 * RSScene: the table in use in front and, while it grows, the new one behind,
 * with equal columns. A key that keeps its bucket moves straight back, a key
 * that changes goes exactly one old table to the right. Every key is one block
 * for its whole life, so it really travels from bucket to bucket.
 */
export function RSScene({ state: s, testId = "rs-scene" }: RSSceneProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const m = s.table.length;
  const wide = Math.max(s.fresh?.length ?? 0, m + 1.4);
  /** a long table is limited by its width, so its blocks grow in height and depth instead */
  const long = wide > 10;
  const cap = narrow ? 0.1 : 2.5;
  const CD = long ? 1.3 : 0.95;
  /** one key of a chain, drawn as a stack */
  const BH = long ? 1.2 : 0.86;
  const SLAB_H = long ? 0.8 : 0.52;
  const EDGE = CD / 2 + 0.2;
  const high = (t: Buckets) => Math.max(...t.map((c) => c.length));
  const frontH = Math.max(2, high(s.table)) * BH;
  const backH = s.fresh ? Math.max(2, high(s.fresh)) * BH : 0;
  /** the new table stands clear of the stacks in front of it */
  const back = -(EDGE + CD / 2 + (SLAB_H + frontH + 0.5) / KD);
  const tOf = (k: number) => k * SP;
  const tL = -SP / 2 - cap;
  const tR = tOf(wide - 1) + SP / 2 + 0.05;
  /** point on a row whose columns stand straight above each other on screen */
  const R = (row: number, t: number, d: number, z = 0) => P(t + (SHEAR * row) / KT, row + d, z);

  const cam: Camera = useMemo(
    () =>
      fitCamera(
        {
          minX: P(tL, EDGE).x,
          maxX: P(tR, -EDGE).x,
          minY: s.fresh ? P(0, back - CD / 2, backH).y : P(0, -CD / 2, frontH).y,
          maxY: P(0, EDGE, -SLAB_H).y,
        },
        size.width || 800,
        size.height || 520,
        narrow
          ? { top: 78, right: 8, bottom: 80, left: 8 }
          : { top: 84, right: 24, bottom: 84, left: 24 },
        80,
      ),
    [size.width, size.height, tL, tR, back, backH, frontH, s.fresh, narrow, CD, EDGE, SLAB_H],
  );
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });
  const ink = (role: CubeRole) => (DARK.includes(role) ? "#ffffff" : "#2b2416");
  const mono = { fontFamily: "var(--font-mono)" };
  const key = s.op?.key;

  interface Place {
    row: number;
    t: number;
    z: number;
    inFresh?: boolean;
  }
  /** every copy of a key (the wrong growth can leave two), then its place in the queue */
  const placesOf = (k: string): Place[] => {
    const out: Place[] = [];
    for (const [t, row, inFresh] of [
      [s.table, 0, false],
      [s.fresh ?? [], back, true],
    ] as const)
      t.forEach((c, b) => {
        if (c.includes(k)) out.push({ row, t: tOf(b), z: c.indexOf(k) * BH, inFresh });
      });
    if (s.waiting && k === key) out.push({ row: 0, t: tOf(m + 0.35), z: -SLAB_H });
    return out;
  };
  const roleOf = (k: string, p: Place): CubeRole => {
    if (k === key && s.lost !== undefined) return "over";
    if (k === key && s.hit) return "found";
    if (k === s.move?.key || (k === key && (s.waiting || s.stored))) return "write";
    return p.inFresh ? "read" : "plain";
  };

  const table = (t: Buckets, row: number, role: "table" | "fresh") => {
    const off = (SHEAR * row) / KT;
    const n = sizeOf(t);
    const ratio = n / t.length;
    const c = R(row, tL + 0.18, EDGE, -SLAB_H / 2);
    const end = tOf(t.length - 1) + SP / 2 + 0.05;
    return (
      <g data-testid={role === "fresh" ? "fresh" : "current"}>
        <Block
          t0={tL + off}
          t1={end + off}
          d0={row - EDGE}
          d1={row + EDGE}
          h={SLAB_H}
          z0={-SLAB_H}
          tone={T_SLAB}
        />
        {!narrow && (
          <text
            x={c.x}
            y={c.y}
            dominantBaseline="central"
            fontSize={long ? 0.56 : 0.36}
            fontWeight={700}
            fill={ratio > LIMIT ? "#ff9aa9" : "#ffffff"}
            style={mono}
          >
            {n}/{t.length}
            {!long && ` = ${ratio.toLocaleString("el-GR", { maximumFractionDigits: 2 })}`}
          </text>
        )}
        {t.map((_, k) => {
          const hot =
            (s.look?.in === role && s.look.bucket === k) ||
            (role === "fresh" && s.move?.to === k) ||
            (role === "table" && !!s.fresh && s.move?.from === k);
          const i = R(row, tOf(k), EDGE, -SLAB_H / 2);
          return (
            <g key={k}>
              <polygon
                points={pts([
                  R(row, tOf(k) - CW / 2, -CD / 2),
                  R(row, tOf(k) + CW / 2, -CD / 2),
                  R(row, tOf(k) + CW / 2, CD / 2),
                  R(row, tOf(k) - CW / 2, CD / 2),
                ])}
                fill={hot ? "var(--accent)" : "none"}
                fillOpacity={hot ? 0.35 : undefined}
                stroke={hot ? "var(--accent)" : "var(--iso-ghost)"}
                strokeDasharray={hot ? undefined : "4 4"}
                strokeWidth={hot ? 2.2 : 1.1}
                vectorEffect="non-scaling-stroke"
              />
              <text
                x={i.x}
                y={i.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={long ? 0.54 : 0.36}
                fontWeight={hot ? 800 : 500}
                fill={hot ? "#ffffff" : ON_SLAB}
                style={mono}
              >
                {k}
              </text>
            </g>
          );
        })}
      </g>
    );
  };

  const arrow = () => {
    if (!s.move || !s.fresh) return null;
    // columns are vertical on screen, so "same bucket" is a vertical arrow
    const a = { x: KT * tOf(s.move.from), y: R(0, 0, -EDGE).y };
    const b = { x: KT * tOf(s.move.to), y: R(back, 0, EDGE, -SLAB_H).y };
    const end = { x: b.x, y: b.y + 0.08 };
    const len = Math.hypot(end.x - a.x, end.y - a.y);
    const u = { x: (end.x - a.x) / len, y: (end.y - a.y) / len };
    const q = { x: end.x - u.x * 0.3, y: end.y - u.y * 0.3 };
    return (
      <g data-testid="move-arrow">
        <line
          x1={a.x}
          y1={a.y}
          x2={q.x}
          y2={q.y}
          stroke="var(--accent)"
          strokeWidth={3}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <polygon
          points={`${end.x},${end.y} ${q.x - u.y * 0.17},${q.y + u.x * 0.17} ${q.x + u.y * 0.17},${q.y - u.x * 0.17}`}
          fill="var(--accent)"
        />
      </g>
    );
  };

  const chips: {
    p: Pt;
    text: string;
    tone: "danger" | "hot" | "done" | "compare" | "muted" | "accent";
    id: string;
    side?: "left";
  }[] = [];
  const over = (p: Place) => toS(R(p.row, p.t, 0, p.z + BH));
  const bucketTop = (where: "table" | "fresh", b: number) => {
    const t = where === "fresh" ? s.fresh! : s.table;
    return toS(R(where === "fresh" ? back : 0, tOf(b), 0, t[b].length * BH));
  };
  if (s.move) {
    const p = placesOf(s.move.key)[0];
    const to = s.fresh?.length ?? m;
    chips.push({
      p: over(p),
      text: `${hash(s.move.key)} mod ${to} = ${s.move.to}`,
      tone: "hot",
      id: "move-chip",
    });
  }
  if (s.waiting && key && !s.move) {
    const p = placesOf(key).at(-1);
    const n = sizeOf(s.table) + 1;
    if (p)
      chips.push({
        p: over(p),
        text: s.over ? `${n}/${m} > 0,75` : "περιμένει",
        tone: s.over ? "danger" : "muted",
        id: "waiting-chip",
      });
  }
  if (s.look && key && !s.move) {
    const { look } = s;
    const size = look.in === "fresh" ? s.fresh!.length : m;
    const p = look.found ? placesOf(key).find((x) => x.t === tOf(look.bucket)) : null;
    chips.push({
      p: p ? over(p) : bucketTop(look.in, look.bucket),
      text:
        s.lost !== undefined
          ? `${key}: «δεν υπάρχει» ✗`
          : s.miss
            ? `${key}: δεν υπάρχει`
            : s.hit
              ? `${key}: βρέθηκε`
              : s.stored
                ? `${hash(key)} mod ${size} = ${bucketOf(key, size)}`
                : look.found
                  ? `${key}: υπάρχει ήδη`
                  : s.fresh
                    ? "όχι εδώ"
                    : `${hash(key)} mod ${size} = ${look.bucket}`,
      tone:
        s.lost !== undefined
          ? "danger"
          : s.hit
            ? "done"
            : s.stored
              ? "hot"
              : s.miss || s.fresh
                ? "compare"
                : "accent",
      id: "look-chip",
    });
  }
  if (s.lost !== undefined && key)
    chips.push({
      p: toS(R(0, tOf(s.lost) - CW / 2, CD / 2, placesOf(key)[0].z + BH / 2)),
      text: "είναι εδώ",
      tone: "danger",
      id: "lost-chip",
      side: "left",
    });

  const listing = (t: Buckets) =>
    t
      .map((c, k) => (c.length ? `${k}: ${c.join(", ")}` : null))
      .filter(Boolean)
      .join(" · ") || "άδειος";

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-table={s.table.map((c) => c.join(">")).join(",")}
      data-fresh={s.fresh?.map((c) => c.join(">")).join(",") ?? ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Πίνακας με ${m} κάδους. ${listing(s.table)}.${s.fresh ? ` Νέος πίνακας με ${s.fresh.length} κάδους. ${listing(s.fresh)}.` : ""}${s.op ? ` Πράξη ${opName(s.op)}.` : ""}`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {s.fresh && table(s.fresh, back, "fresh")}
              {table(s.table, 0, "table")}
              {arrow()}
              {/* arrival order is also chain order, so a stack is always drawn bottom up */}
              {s.order.flatMap((k) =>
                placesOf(k).map((p, copy) => {
                  const role = roleOf(k, p);
                  const f = P(0, CD / 2, BH / 2);
                  return (
                    <g
                      key={`${k}#${copy}`}
                      style={{
                        ...MOVE,
                        transform: `translate(${KT * p.t}px, ${KD * p.row - p.z}px)`,
                      }}
                      data-testid={`key-${k}`}
                      data-role={role}
                    >
                      <g className="iso-enter">
                        <Block
                          t0={-CW / 2}
                          t1={CW / 2}
                          d0={-CD / 2}
                          d1={CD / 2}
                          h={BH}
                          tone={TONES[role]}
                          hatch={role === "plain"}
                        />
                        <text
                          x={f.x}
                          y={f.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={Math.min(0.66, (CW * KT - 0.14) / (k.length * 0.62))}
                          fontWeight={700}
                          fill={ink(role)}
                          style={mono}
                        >
                          {k}
                        </text>
                      </g>
                    </g>
                  );
                }),
              )}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {chips.map((c) => {
              const half = (c.text.length * 7.7 + 22) / 2;
              return (
                <StageLabel
                  key={c.id}
                  x={c.p.x}
                  y={c.p.y}
                  side={c.side ?? "up"}
                  leader={c.side ? 10 : 13}
                  shift={Math.max(8 + half - c.p.x, 0) - Math.max(c.p.x + half + 8 - size.width, 0)}
                  tone={c.tone}
                  className="font-mono text-[12.5px] font-semibold"
                  testId={c.id}
                >
                  {c.text}
                </StageLabel>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
