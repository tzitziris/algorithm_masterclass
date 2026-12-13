"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { opText, type Entry, type HTState } from "@/lib/algorithms/hash-tables/table";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const SP = 1.45;
const CW = 1.18;
const CD = 1.15;
const SLAB_H = 0.52;
const EDGE = CD / 2 + 0.2;
/** entries */
const H = 1.5;
/** hash plate, in front of the buckets */
const FD = 6.1;
const LH = 1.1;
const HW = 3.3;
const HH = 0.8;
const GAP = 0.62;

/** orthogonal path through `ps` with rounded corners */
function route(ps: Pt[], r = 0.35): string {
  let d = `M ${ps[0].x} ${ps[0].y}`;
  for (let i = 1; i < ps.length - 1; i++) {
    const [a, b, c] = [ps[i - 1], ps[i], ps[i + 1]];
    const u = Math.hypot(b.x - a.x, b.y - a.y);
    const v = Math.hypot(c.x - b.x, c.y - b.y);
    const q = Math.min(r, u / 2, v / 2);
    if (q < 0.01) continue;
    d += ` L ${b.x - ((b.x - a.x) / u) * q} ${b.y - ((b.y - a.y) / u) * q}`;
    d += ` Q ${b.x} ${b.y} ${b.x + ((c.x - b.x) / v) * q} ${b.y + ((c.y - b.y) / v) * q}`;
  }
  const e = ps[ps.length - 1];
  return `${d} L ${e.x} ${e.y}`;
}

export interface HTSceneProps {
  state: HTState;
  testId?: string;
}

/**
 * HTScene: the buckets as one row of numbered slots, and in front of them the
 * hash plate, read left to right: the key letter by letter, the number h, and
 * the remainder, whose path leads to exactly one bucket. The same slab doubles
 * as a plain list when the state describes a list search.
 */
export function HTScene({ state: s, testId = "ht-scene" }: HTSceneProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cap = narrow ? 0.1 : 2;
  const m = s.slots.length;
  const tOf = (k: number) => (k - (m - 1) / 2) * SP + cap / 2;
  const tL = tOf(0) - SP / 2 - cap;
  const tR = tOf(m - 1) + SP / 2 + 0.05;
  /** point on a row whose columns stand straight above each other on screen */
  const R = (row: number, t: number, d: number, z = 0) => P(t + (SHEAR * row) / KT, row + d, z);

  const cam: Camera = useMemo(
    () =>
      fitCamera(
        {
          minX: P(tL, EDGE).x,
          maxX: P(tR, -EDGE).x,
          minY: P(0, -CD / 2, H).y,
          maxY: P(0, FD + EDGE, -SLAB_H).y,
        },
        size.width || 800,
        size.height || 520,
        narrow
          ? { top: 70, right: 8, bottom: 96, left: 8 }
          : { top: 76, right: 24, bottom: 104, left: 24 },
        80,
      ),
    [size.width, size.height, tL, tR, narrow],
  );
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const ink = (role: CubeRole) => (DARK.includes(role) ? "#ffffff" : "#2b2416");
  const mono = { fontFamily: "var(--font-mono)" };
  const key = s.op?.key ?? "";
  const list = s.list;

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
        {!narrow && (
          <text
            x={c.x}
            y={c.y}
            dominantBaseline="central"
            fontSize={0.27}
            fontWeight={700}
            letterSpacing={0.04}
            fill={ON_SLAB}
          >
            {caption}
          </text>
        )}
      </>
    );
  };
  const socket = (row: number, t0: number, t1: number, hot?: boolean) => (
    <polygon
      points={pts([
        R(row, t0, -CD / 2),
        R(row, t1, -CD / 2),
        R(row, t1, CD / 2),
        R(row, t0, CD / 2),
      ])}
      fill={hot ? "var(--accent)" : "none"}
      fillOpacity={hot ? 0.3 : undefined}
      stroke={hot ? "var(--accent)" : "var(--iso-ghost)"}
      strokeDasharray={hot ? undefined : "4 4"}
      strokeWidth={hot ? 2.2 : 1.1}
      vectorEffect="non-scaling-stroke"
    />
  );
  const face = (row: number, t: number, z: number, txt: string, fs: number, fill: string) => {
    const f = R(row, t, CD / 2, z);
    return (
      <text
        x={f.x}
        y={f.y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fs}
        fontWeight={700}
        fill={fill}
        style={mono}
      >
        {txt}
      </text>
    );
  };
  const box = (row: number, t: number, w: number, h: number, role: CubeRole) => {
    const off = (SHEAR * row) / KT;
    return (
      <Block
        t0={t - w / 2 + off}
        t1={t + w / 2 + off}
        d0={row - CD / 2}
        d1={row + CD / 2}
        h={h}
        tone={TONES[role]}
        hatch={role === "plain"}
      />
    );
  };

  const target = list ? list.at : s.bucket;
  const slotRole = (k: number): CubeRole => {
    if (list) {
      if (k !== list.at) return "plain";
      return list.found ? "found" : "compare";
    }
    if (k !== s.bucket || !s.look) return "plain";
    if (s.clash) return "over";
    if (s.stored) return "write";
    if (s.hit) return "found";
    return "compare";
  };
  const entry = (k: number, e: Entry, role: CubeRole, leaving?: boolean) => (
    <g
      key={`${e.key}#${k}`}
      className={leaving ? undefined : "iso-enter"}
      opacity={leaving ? 0.45 : 1}
      data-testid={`slot-${k}`}
      data-key={e.key}
      data-role={role}
    >
      {box(0, tOf(k), CW, H, role)}
      {face(0, tOf(k), H * 0.64, e.key, Math.min(0.5, 1.75 / Math.max(3, e.key.length)), ink(role))}
      {face(0, tOf(k), H * 0.25, String(e.value), 0.36, ink(role))}
    </g>
  );

  // hash plate zones, left → right: letters, h, remainder
  const x0 = tOf(0) - CW / 2;
  const tm = tOf(m - 1);
  const h1 = tm - CW / 2 - GAP;
  const th = h1 - HW / 2;
  const lz = h1 - HW - GAP - x0;
  const pitch = Math.min(1.25, lz / Math.max(1, key.length));
  const tl = (i: number) => x0 + lz / 2 + (i - (key.length - 1) / 2) * pitch;
  const read = s.read ?? 0;
  const hashing = s.bucket === undefined && !!s.op && !list;
  const cur = hashing && read > 0 && read <= key.length ? read - 1 : undefined;

  // the path from the remainder to its bucket
  const from = R(FD, tm, 0, LH / 2);
  const midY = (P(0, EDGE, -SLAB_H).y + R(FD, 0, -EDGE, 0).y) / 2 + 0.05;
  const endY = P(0, EDGE, -SLAB_H).y + 0.16;
  const bx = s.bucket !== undefined ? P(tOf(s.bucket), EDGE).x : 0;
  const path =
    s.bucket === undefined
      ? null
      : route([from, { x: from.x, y: midY }, { x: bx, y: midY }, { x: bx, y: endY + 0.15 }]);

  const above = (k: number, full: boolean) => toS(P(tOf(k), 0, full ? H : 0));
  const under = (t: number) => toS(R(FD, t, EDGE, -SLAB_H));
  const at = target !== undefined ? s.slots[target] : null;
  const verdict = (() => {
    if (target === undefined) return null;
    if (list)
      return list.found
        ? { tone: "done" as const, text: `${key} → ${at!.value}` }
        : { tone: "compare" as const, text: `${at!.key} ≠ ${key}` };
    if (!s.look) return null;
    if (s.removed) return { tone: "danger" as const, text: "διαγράφηκε" };
    if (s.clash) return { tone: "danger" as const, text: `σύγκρουση: ${at!.key}, ${key}` };
    if (s.stored) return { tone: "hot" as const, text: `${key} → ${at!.value}` };
    if (s.hit) return { tone: "done" as const, text: `${key} → ${at!.value}` };
    if (s.look === "empty") return { tone: "compare" as const, text: "άδειος" };
    return {
      tone: "compare" as const,
      text: `${at!.key} ${s.look === "same" ? "=" : "≠"} ${key}`,
    };
  })();

  const chevron = (t: number) => {
    const c = R(FD, t, 0, 0.02);
    return (
      <path
        d={`M ${c.x - 0.11} ${c.y - 0.17} L ${c.x + 0.11} ${c.y} L ${c.x - 0.11} ${c.y + 0.17}`}
        fill="none"
        stroke="var(--text-2)"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    );
  };
  const zone = (t: number, text: string) => {
    const c = R(FD, t, EDGE, -SLAB_H / 2);
    return (
      <text
        x={c.x}
        y={c.y}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={narrow ? 0.34 : 0.27}
        fill={ON_SLAB}
      >
        {text}
      </text>
    );
  };
  const contents = s.slots
    .map((e, k) => (e ? `${k}: ${e.key} ${e.value}` : null))
    .filter(Boolean)
    .join(", ");

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-slots={s.slots.map((e) => e?.key ?? "").join(",")}
      data-bucket={s.bucket ?? ""}
      data-hash={s.h ?? ""}
      data-mode={list ? "list" : "table"}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`${list ? "Λίστα" : `Πίνακας με ${m} κάδους`}. Περιεχόμενο: ${contents || "κενό"}.${s.op ? ` Πράξη ${opText(s.op)}.` : ""}${s.bucket !== undefined ? ` Hash ${s.h}, κάδος ${s.bucket}.` : ""}`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {slab(0, list ? "ΛΙΣΤΑ" : "ΚΑΔΟΙ")}
              {s.slots.map((e, k) => {
                const hot = k === target;
                const c = P(tOf(k), EDGE, -SLAB_H / 2);
                return (
                  <g key={k}>
                    {socket(0, tOf(k) - CW / 2, tOf(k) + CW / 2, hot)}
                    {e && entry(k, e, slotRole(k))}
                    {!e && s.removed && k === s.bucket && entry(k, s.removed, "over", true)}
                    <text
                      x={c.x}
                      y={c.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.36}
                      fontWeight={hot ? 800 : 500}
                      fill={hot ? "#ffffff" : ON_SLAB}
                      style={mono}
                    >
                      {k}
                    </text>
                  </g>
                );
              })}

              {path && (
                <g data-testid="route">
                  <path
                    d={path}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={3}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polygon
                    points={`${bx},${endY - 0.06} ${bx - 0.17},${endY + 0.24} ${bx + 0.17},${endY + 0.24}`}
                    fill="var(--accent)"
                  />
                </g>
              )}

              {slab(FD, list ? "ΖΗΤΑΜΕ" : "HASH")}
              {list ? (
                <g data-testid="wanted">
                  {box(FD, tOf(0), CW, LH, "write")}
                  {face(
                    FD,
                    tOf(0),
                    LH / 2,
                    key,
                    Math.min(0.5, 1.75 / Math.max(3, key.length)),
                    ink("write"),
                  )}
                </g>
              ) : (
                <>
                  {socket(FD, x0, x0 + lz)}
                  {socket(FD, th - HW / 2, th + HW / 2)}
                  {socket(FD, tm - CW / 2, tm + CW / 2)}
                  {chevron(x0 + lz + GAP / 2)}
                  {chevron(h1 + GAP / 2)}
                  {key.split("").map((ch, i) => {
                    const role: CubeRole = i === cur ? "write" : i < read ? "read" : "plain";
                    const w = pitch * 0.88;
                    const c = R(FD, tl(i), 0, LH);
                    return (
                      <g key={i} data-testid={`letter-${i}`} data-role={role}>
                        {box(FD, tl(i), w, LH, role)}
                        {face(FD, tl(i), LH / 2, ch, Math.min(0.5, w * 0.75), ink(role))}
                        <text
                          x={c.x}
                          y={c.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={Math.min(0.31, w * 0.42)}
                          fontWeight={600}
                          fill={ink(role)}
                          style={mono}
                        >
                          {ch.charCodeAt(0)}
                        </text>
                      </g>
                    );
                  })}
                  {s.h !== undefined && (
                    <g data-testid="hash-value">
                      {box(FD, th, HW, HH, read === key.length ? "read" : "write")}
                      {face(
                        FD,
                        th,
                        HH / 2,
                        String(s.h),
                        Math.min(0.46, ((HW - 0.3) * KT) / (String(s.h).length * 0.62)),
                        ink(read === key.length ? "read" : "write"),
                      )}
                    </g>
                  )}
                  {s.bucket !== undefined && (
                    <g data-testid="remainder">
                      {box(FD, tm, CW, LH, "found")}
                      {face(FD, tm, LH / 2, String(s.bucket), 0.54, "#ffffff")}
                    </g>
                  )}
                  {zone(x0 + lz / 2, narrow ? "κλειδί" : "γράμματα του κλειδιού")}
                  {zone(th, "h")}
                  {zone(tm, narrow ? "mod" : `h mod ${m}`)}
                </>
              )}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {cur !== undefined && read > 0 && s.h !== undefined && s.look === undefined && (
              <StageLabel
                x={toS(R(FD, tl(cur), 0, LH)).x}
                y={toS(R(FD, tl(cur), -CD / 2, LH)).y}
                side="up"
                leader={14}
                tone="hot"
                className="font-mono text-[12.5px] font-semibold"
                testId="hash-chip"
              >
                h = {s.h}
              </StageLabel>
            )}
            {s.bucket !== undefined && (
              <StageLabel
                x={under(tm).x}
                y={under(tm).y}
                side="down"
                leader={8}
                shift={narrow ? -44 : -30}
                tone="done"
                className="font-mono text-[12.5px] font-semibold"
                testId="mod-chip"
              >
                {s.h} mod {m} = {s.bucket}
              </StageLabel>
            )}
            {verdict && target !== undefined && (
              <StageLabel
                x={above(target, !!at || !!s.removed).x}
                y={above(target, !!at || !!s.removed).y}
                side="up"
                leader={14}
                shift={target === 0 ? 14 : target === m - 1 ? -14 : 0}
                tone={verdict.tone}
                className="font-mono text-[12.5px] font-semibold"
                testId="verdict-chip"
              >
                {verdict.text}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
