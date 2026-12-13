"use client";

import { useMemo } from "react";
import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { Block, KD, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { TOMB, type CHState } from "@/lib/algorithms/collision-handling/collisions";
import { bucketOf, hash, opText, type Entry } from "@/lib/algorithms/hash-tables/table";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

const SP = 1.45;
const CW = 1.2;
const CD = 1.15;
const SLAB_H = 0.52;
const EDGE = CD / 2 + 0.2;
/** entries kept inside the table */
const H = 1.6;
/** the key being served, on its own lane behind the table */
const LH = 1;
const LANE_H = 0.44;
/** chain nodes, hanging in front of the table */
const NH = 0.74;
const ND = 0.95;
const FIRST = 4.0;
const PITCH = 2.75;
const MOVE = { transition: "transform 0.45s cubic-bezier(0.3, 0.7, 0.3, 1)" };

export interface CHSceneProps {
  state: CHState;
  testId?: string;
}

/**
 * CHScene: the buckets in one row, and behind them a lane where the requested
 * key stands over the bucket it is looking at. With chaining, every bucket is a
 * pointer and its nodes hang in front of it, all of them visible. With probing,
 * the key walks along the lane and leaves the order of its looks behind.
 */
export function CHScene({ state: s, testId = "ch-scene" }: CHSceneProps) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cap = narrow ? 0.1 : 2;
  const chain = s.mode === "chain";
  const m = chain ? s.chains.length : s.slots.length;
  const tOf = (k: number) => (k - (m - 1) / 2) * SP + cap / 2;
  const tL = tOf(0) - SP / 2 - cap;
  const tR = tOf(m - 1) + SP / 2 + 0.05;
  const rowD = (pos: number) => FIRST + pos * PITCH;
  const rows = chain ? Math.max(3, ...s.chains.map((c) => c.length)) : 0;
  const LD = -(2 * EDGE + (LANE_H + 0.75 + (chain ? 0 : H + 0.1)) / KD);
  /** point on a row whose columns stand straight above each other on screen */
  const R = (row: number, t: number, d: number, z = 0) => P(t + (SHEAR * row) / KT, row + d, z);

  const cam: Camera = useMemo(
    () =>
      fitCamera(
        {
          minX: P(tL, EDGE).x,
          maxX: P(tR, -EDGE).x,
          minY: P(0, LD - CD / 2, LH).y,
          maxY: chain ? P(0, rowD(rows - 1) + ND / 2).y : P(0, EDGE, -SLAB_H).y,
        },
        size.width || 800,
        size.height || 520,
        narrow
          ? { top: 78, right: 8, bottom: 76, left: 8 }
          : { top: 66, right: 24, bottom: chain ? 62 : 84, left: 24 },
        80,
      ),
    [size.width, size.height, tL, tR, LD, chain, rows, narrow],
  );
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });
  const ink = (role: CubeRole) => (DARK.includes(role) ? "#ffffff" : "#2b2416");
  const mono = { fontFamily: "var(--font-mono)" };

  const label = (p: Pt, txt: string, fs: number, fill: string, weight = 700) => (
    <text
      x={p.x}
      y={p.y}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={fs}
      fontWeight={weight}
      fill={fill}
      style={mono}
    >
      {txt}
    </text>
  );
  const slab = (row: number, h: number, caption: string) => {
    const c = R(row, tL + 0.18, EDGE, -h / 2);
    const off = (SHEAR * row) / KT;
    return (
      <>
        <Block
          t0={tL + off}
          t1={tR + off}
          d0={row - EDGE}
          d1={row + EDGE}
          h={h}
          z0={-h}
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
  /** translate for something drawn at the origin */
  const at = (t: number, row: number) => ({
    ...MOVE,
    transform: `translate(${KT * t}px, ${KD * row}px)`,
  });
  const keySize = (key: string, max: number) =>
    Math.min(max, (CW * KT - 0.16) / (key.length * 0.62));

  const current = chain ? s.home : s.at;
  const key = s.op?.key;

  const slotRole = (k: number, e: Entry): CubeRole => {
    if (chain) return "plain";
    if (k === s.lost) return "over";
    if (k === s.at && s.stored) return "write";
    if (k === s.at && s.hit) return "found";
    if (k === s.at && s.look) return "compare";
    return bucketOf(e.key, m) === k ? "plain" : "moved";
  };
  const cube = (k: number, e: Entry, role: CubeRole, ghost?: boolean) => (
    <g
      key={ghost ? `ghost-${e.key}` : e.key}
      style={at(tOf(k), 0)}
      opacity={ghost ? 0.35 : 1}
      data-testid={ghost ? "ghost" : `slot-${k}`}
      data-key={e.key}
      data-role={role}
    >
      <g className={ghost ? undefined : "iso-enter"}>
        <Block
          t0={-CW / 2}
          t1={CW / 2}
          d0={-CD / 2}
          d1={CD / 2}
          h={H}
          tone={TONES[role]}
          hatch={role === "plain"}
        />
        {label(P(0, 0, H), String(bucketOf(e.key, m)), 0.36, ink(role), 600)}
        {label(P(0, CD / 2, H * 0.64), e.key, keySize(e.key, 0.48), ink(role))}
        {label(P(0, CD / 2, H * 0.25), String(e.value), 0.34, ink(role))}
      </g>
    </g>
  );

  const nodeRole = (b: number, pos: number): CubeRole => {
    if (!chain || b !== s.home || pos !== s.pos || s.removed) return "plain";
    if (s.stored) return "write";
    if (s.hit) return "found";
    return "compare";
  };
  const node = (b: number, pos: number, e: Entry, role: CubeRole, ghost?: boolean) => {
    const vs = String(e.value);
    // key and value share the face: key on the left, value on the right
    const fs = Math.min(0.4, (CW * KT - 0.3 - vs.length * 0.18) / (e.key.length * 0.62));
    const mid = P(0, ND / 2, NH / 2);
    const half = (CW * KT) / 2 - 0.12;
    return (
      <g
        key={ghost ? `ghost-${e.key}` : e.key}
        style={at(tOf(b), rowD(pos))}
        opacity={ghost ? 0.4 : 1}
        data-testid={ghost ? "ghost" : `node-${b}-${pos}`}
        data-key={e.key}
        data-role={role}
      >
        <g className={ghost ? undefined : "iso-enter"}>
          <Block
            t0={-CW / 2}
            t1={CW / 2}
            d0={-ND / 2}
            d1={ND / 2}
            h={NH}
            tone={TONES[role]}
            hatch={role === "plain"}
          />
          <text
            x={mid.x - half}
            y={mid.y}
            dominantBaseline="central"
            fontSize={fs}
            fontWeight={700}
            fill={ink(role)}
            style={mono}
          >
            {e.key}
          </text>
          <text
            x={mid.x + half}
            y={mid.y}
            textAnchor="end"
            dominantBaseline="central"
            fontSize={0.29}
            fontWeight={600}
            fill={ink(role)}
            style={mono}
          >
            {vs}
          </text>
        </g>
      </g>
    );
  };
  /** straight arrow down the column of bucket k, from y0 to y1 (projection units) */
  const down = (k: number, y0: number, y1: number, hot: boolean, testid?: string) => {
    const x = KT * tOf(k);
    const color = hot ? "var(--accent)" : "var(--text-2)";
    return (
      <g data-testid={testid} data-hot={hot}>
        <line
          x1={x}
          y1={y0}
          x2={x}
          y2={y1 - 0.16}
          stroke={color}
          strokeWidth={hot ? 3 : 2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <polygon
          points={`${x},${y1} ${x - 0.13},${y1 - 0.22} ${x + 0.13},${y1 - 0.22}`}
          fill={color}
        />
      </g>
    );
  };

  const slabBottom = P(0, EDGE, -SLAB_H).y;
  const nodeTop = (pos: number) => KD * (rowD(pos) - ND / 2) - NH;
  const nodeBottom = (pos: number) => KD * (rowD(pos) + ND / 2);
  const laneBottom = R(LD, 0, EDGE, -LANE_H).y;
  /** what the request is looking at is this far up */
  const standing = !chain && current !== undefined ? s.slots[current] : null;
  const targetY = standing === TOMB ? P(0, -CD / 2, 0.2).y : standing ? P(0, -CD / 2, H).y : -0.1;

  const looks = s.mode === "probe" ? s.trail : [];
  const here =
    s.op &&
    (chain ? (s.pos !== undefined ? s.chains[s.home!]?.[s.pos] : undefined) : s.slots[s.at!]);
  const other = here && here !== TOMB ? here.key : "";
  const verdict = ((): {
    tone: "done" | "compare" | "danger" | "hot" | "accent";
    text: string;
  } | null => {
    if (!s.op || !key) return null;
    if (!chain && s.full) return { tone: "danger", text: "ο πίνακας γέμισε" };
    if (!chain && s.lost !== undefined) return { tone: "danger", text: `${key}: «δεν υπάρχει» ✗` };
    if (s.removed) return { tone: "danger", text: `${key}: διαγράφηκε` };
    if (s.stored)
      return { tone: "hot", text: `${key} → ${other && here !== TOMB ? here!.value : ""}` };
    if (s.hit) return { tone: "done", text: `${key} → ${here && here !== TOMB ? here.value : ""}` };
    if (s.miss) return { tone: "compare", text: `${key}: δεν υπάρχει` };
    if (s.look === "empty") return { tone: "compare", text: "άδειος" };
    if (s.look === "tomb") return { tone: "compare", text: "ταφόπλακα" };
    if (s.look)
      return { tone: "compare", text: `${other} ${s.look === "same" ? "=" : "≠"} ${key}` };
    return { tone: "accent", text: `${hash(key)} mod ${m} = ${s.home}` };
  })();
  const anchor = current !== undefined ? toS({ x: KT * tOf(current), y: KD * LD - LH }) : null;
  const chipW = (verdict?.text.length ?? 0) * 7.7 + 22;
  const shift = anchor
    ? Math.max(8 + chipW / 2 - anchor.x, 0) - Math.max(anchor.x + chipW / 2 - size.width + 8, 0)
    : 0;

  const describe = chain
    ? s.chains.map((c, k) => (c.length ? `${k}: ${c.map((e) => e.key).join(", ")}` : null))
    : s.slots.map((x, k) => (x ? `${k}: ${x === TOMB ? "ταφόπλακα" : x.key}` : null));

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-mode={s.mode}
      data-table={
        chain
          ? s.chains.map((c) => c.map((e) => e.key).join(">")).join(",")
          : s.slots.map((x) => (x === TOMB ? "✕" : (x?.key ?? ""))).join(",")
      }
      data-at={current ?? ""}
      data-looks={looks.join(",")}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Πίνακας με ${m} κάδους, ${chain ? "με αλυσίδες" : "με διαδοχικούς κάδους"}. ${describe.filter(Boolean).join(" · ") || "Άδειος"}.${s.op ? ` Πράξη ${opText(s.op)}${s.home !== undefined ? `, κάδος ${s.home}` : ""}.` : ""}`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {/* lane of the requested key */}
              {slab(LD, LANE_H, "ΖΗΤΑΜΕ")}
              {looks.map((k, i) => {
                const c = R(LD, tOf(k), EDGE, -LANE_H / 2);
                return (
                  <g key={k} data-testid={`look-${i + 1}`}>
                    <circle cx={c.x} cy={c.y} r={0.19} fill="var(--accent)" />
                    <text
                      x={c.x}
                      y={c.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.27}
                      fontWeight={700}
                      fill="var(--stage-bg)"
                      style={mono}
                    >
                      {i + 1}
                    </text>
                  </g>
                );
              })}
              {current !== undefined && key && (
                <>
                  <g style={at(tOf(current), LD)} data-testid="request" data-key={key}>
                    <Block
                      t0={-CW / 2}
                      t1={CW / 2}
                      d0={-CD / 2}
                      d1={CD / 2}
                      h={LH}
                      tone={TONES.read}
                    />
                    {label(P(0, CD / 2, LH / 2), key, keySize(key, 0.48), ink("read"))}
                  </g>
                </>
              )}

              {/* the table */}
              {slab(0, SLAB_H, "ΚΑΔΟΙ")}
              {Array.from({ length: m }, (_, k) => {
                const hot = k === current;
                const c = P(tOf(k), EDGE, -SLAB_H / 2);
                const t0 = tOf(k) - CW / 2;
                const t1 = tOf(k) + CW / 2;
                const x = chain ? null : s.slots[k];
                const head = P(tOf(k), 0);
                return (
                  <g key={k}>
                    <polygon
                      points={pts([P(t0, -CD / 2), P(t1, -CD / 2), P(t1, CD / 2), P(t0, CD / 2)])}
                      fill={hot ? "var(--accent)" : "none"}
                      fillOpacity={hot ? 0.3 : undefined}
                      stroke={hot ? "var(--accent)" : "var(--iso-ghost)"}
                      strokeDasharray={hot || chain ? undefined : "4 4"}
                      strokeWidth={hot ? 2.2 : 1.1}
                      vectorEffect="non-scaling-stroke"
                    />
                    {chain &&
                      (s.chains[k].length ? (
                        <circle cx={head.x} cy={head.y} r={0.13} fill="var(--text)" />
                      ) : (
                        <line
                          x1={P(t0, CD / 2).x}
                          y1={P(t0, CD / 2).y}
                          x2={P(t1, -CD / 2).x}
                          y2={P(t1, -CD / 2).y}
                          stroke="var(--iso-ghost)"
                          strokeWidth={1.4}
                          vectorEffect="non-scaling-stroke"
                        />
                      ))}
                    {x === TOMB && (
                      <g data-testid={`tomb-${k}`}>
                        <Block t0={t0} t1={t1} d0={-CD / 2} d1={CD / 2} h={0.2} tone={TONES.over} />
                        {label(P(tOf(k), 0, 0.2), "✕", 0.46, "#ffffff")}
                      </g>
                    )}
                    {!chain && s.removed && k === s.at && cube(k, s.removed, "over", true)}
                    {x && x !== TOMB && cube(k, x, slotRole(k, x))}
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
              {current !== undefined && down(current, laneBottom + 0.1, targetY, true, "aim")}

              {/* chains */}
              {chain &&
                s.chains.map((c, b) => (
                  <g key={b}>
                    {c.map((e, pos) => {
                      const hot = b === s.home && s.pos !== undefined && pos <= s.pos && !s.removed;
                      return (
                        <g key={e.key}>
                          {down(
                            b,
                            pos === 0 ? slabBottom : nodeBottom(pos - 1),
                            nodeTop(pos) - 0.02,
                            hot || (b === s.home && !!s.miss),
                            `link-${b}-${pos}`,
                          )}
                          {node(b, pos, e, nodeRole(b, pos))}
                        </g>
                      );
                    })}
                  </g>
                ))}
              {chain &&
                s.removed &&
                node(
                  s.home! + (s.home! < m - 1 ? 1 : -1),
                  Math.max(s.pos ?? 0, s.chains[s.home! + (s.home! < m - 1 ? 1 : -1)].length),
                  s.removed,
                  "over",
                  true,
                )}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {verdict && anchor && (
              <StageLabel
                x={anchor.x}
                y={anchor.y}
                side="up"
                leader={12}
                shift={shift}
                tone={verdict.tone}
                className="font-mono text-[12.5px] font-semibold"
                testId="verdict-chip"
              >
                {verdict.text}
              </StageLabel>
            )}
            {!chain && s.lost !== undefined && (
              <StageLabel
                x={toS(P(tOf(s.lost), 0, H)).x}
                y={toS(P(tOf(s.lost), -CD / 2, H)).y}
                side="up"
                leader={12}
                shift={s.lost === m - 1 ? -14 : 0}
                tone="danger"
                className="text-[12.5px] font-semibold"
                testId="lost-chip"
              >
                είναι εδώ
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
