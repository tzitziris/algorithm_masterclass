"use client";

import type { CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { KD, KT, P } from "@/components/viz/iso/oblique";
import {
  BH,
  CD,
  EDGE,
  Frame,
  Piece,
  R,
  rowGap,
  Shelf,
  SLAB_H,
  type Chip,
} from "@/components/viz/iso/shelf";
import { settersOf, type BFState, type ReqStatus } from "@/lib/algorithms/bloom-filters/bloom";
import type { Pt } from "@/lib/iso/iso";

/** width shared by the three rows */
const W = 12.6;
const BIT_H = 0.86;
const HOVER = 0.55;
const LIFT = 0.35;

const ROLE: Record<ReqStatus, CubeRole> = {
  wait: "plain",
  now: "write",
  stopped: "plain",
  hit: "found",
  wasted: "over",
  added: "read",
  removed: "plain",
};

/** centre of cell `k` when `n` cells share the width, none wider than `max` */
const cells = (n: number, max: number) => {
  const sp = Math.min(max, W / Math.max(1, n));
  return { sp, width: sp * 0.84, at: (k: number) => W / 2 + (k - (n - 1) / 2) * sp };
};

/**
 * BFScene: requests in front, the filter in the middle, the slow store behind.
 * The current key sends one line per hash function to its bits; only a key
 * whose bits are all 1 travels on to the store.
 */
export function BFScene({
  state: s,
  fit = s,
  testId = "bf-scene",
}: {
  state: BFState;
  /** state with the fullest store, so that the camera stays still */
  fit?: BFState;
  testId?: string;
}) {
  const dbRoom = Math.max(fit.db.length, s.db.length) + 1;
  const db = cells(dbRoom, 2.3);
  const bit = cells(s.size.m, W);
  const req = cells(s.requests.length, 2.3);
  const MID = rowGap(BIT_H, 0.5);
  const FRONT = s.filter ? MID + rowGap(BH, LIFT + 1.9) : rowGap(BH, 1.1);
  const t0 = (narrow: boolean) => -(narrow ? 0.1 : 1.75);
  const t1 = W + 0.1;

  const now = s.at === undefined ? undefined : s.requests[s.at];
  const adding = s.idx.length > 0 && s.verdict === undefined && s.zero === undefined;
  const ended = now && (now.status === "added" || now.status === "removed");
  /** the key is out of its row while it is being served, and while its result is shown */
  const busy = now !== undefined;
  const dbAt = now ? s.db.indexOf(now.key) : -1;
  const probeAt: Pt | undefined = !busy
    ? undefined
    : s.inDb
      ? P(db.at(dbAt >= 0 ? dbAt : dbRoom - 1), 0, dbAt >= 0 ? BH + HOVER : HOVER)
      : R(FRONT, req.at(s.at!), 0, LIFT);
  const probeRole: CubeRole = !now
    ? "plain"
    : now.status === "now"
      ? s.wrong === "negative"
        ? "over"
        : "write"
      : s.wrong === "negative"
        ? "over"
        : now.status === "stopped"
          ? "found"
          : now.status === "added"
            ? "read"
            : now.status === "removed"
              ? "plain"
              : ROLE[now.status];
  const width = s.inDb ? db.width : req.width;

  const bitTop = (b: number) => R(MID, bit.at(b), 0, s.bits[b] ? BIT_H : 0);
  const lastBit = s.idx[s.idx.length - 1];
  const chips: Chip[] = [];
  if (now && probeAt) {
    const top = { x: probeAt.x, y: probeAt.y - BH };
    const say = (text: string, tone: Chip["tone"], id = "answer-chip") =>
      chips.push({ id, p: top, text, tone });
    if (s.inDb)
      say(
        now.status === "hit"
          ? "πιασμένο"
          : now.status === "wasted"
            ? s.filter
              ? "ψευδώς θετικό"
              : "ελεύθερο"
            : "αργή ερώτηση",
        now.status === "hit" ? "done" : now.status === "wasted" ? "danger" : "hot",
      );
    else if (s.verdict === "no")
      say(s.wrong ? "όχι (λάθος!)" : "σίγουρα όχι", s.wrong ? "danger" : "done");
    else if (s.verdict === "maybe") say("ίσως", "compare");
  }
  if (s.filter && lastBit !== undefined && !s.inDb && s.verdict === undefined) {
    const text = adding
      ? ended && now?.status === "removed"
        ? `bit ${lastBit} = 0`
        : s.shared
          ? `bit ${lastBit}: ήταν ήδη 1`
          : `bit ${lastBit} = ${s.bits[lastBit] ? 1 : 0}`
      : s.zero
        ? `bit ${lastBit}: 0`
        : `bit ${lastBit}: 1`;
    chips.push({
      id: "bit-chip",
      p: bitTop(lastBit),
      text,
      tone: s.zero ? "danger" : s.shared ? "compare" : "hot",
    });
  }
  // who set the bits that let an absent key through
  if (s.wrong === "positive")
    [...new Set(s.idx)]
      .sort((a, b) => a - b)
      .forEach((b, i, all) =>
        chips.push({
          leader: i % 2 && bit.at(b) - bit.at(all[i - 1]) < 2.2 ? 42 : undefined,
          id: `setter-${b}`,
          p: bitTop(b),
          text: settersOf(s.db, b, s.size)[0] ?? "",
          tone: "muted",
        }),
      );

  const lines = () => {
    if (!s.filter || !now || s.inDb) return null;
    const from = R(FRONT, req.at(s.at!), -CD / 2, LIFT + BH);
    return s.idx.map((b, i) => {
      const end = { x: KT * bit.at(b), y: R(MID, 0, EDGE, -SLAB_H).y + 0.06 };
      const lastLine = i === s.idx.length - 1;
      const bad = lastLine && s.zero;
      const color = bad ? "var(--viz-swap)" : "var(--accent)";
      const mid = { x: from.x + (end.x - from.x) * 0.66, y: from.y + (end.y - from.y) * 0.66 };
      const a = Math.atan2(end.y - from.y, end.x - from.x);
      const tip = (turn: number) =>
        `${end.x - 0.34 * Math.cos(a + turn)},${end.y - 0.34 * Math.sin(a + turn)}`;
      return (
        <g key={`${s.at}-${i}`} data-testid={`hash-line-${i + 1}`} className="iso-enter">
          <line
            x1={from.x}
            y1={from.y}
            x2={end.x}
            y2={end.y}
            stroke={color}
            strokeWidth={lastLine ? 3 : 2.2}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <polygon points={`${end.x},${end.y} ${tip(0.5)} ${tip(-0.5)}`} fill={color} />
          <rect
            x={mid.x - 0.42}
            y={mid.y - 0.27}
            width={0.84}
            height={0.54}
            rx={0.14}
            fill="var(--surface)"
            stroke={color}
            strokeWidth={1.4}
            vectorEffect="non-scaling-stroke"
          />
          <text
            x={mid.x}
            y={mid.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={0.38}
            fontWeight={700}
            fill="var(--text)"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            h{i + 1}
          </text>
        </g>
      );
    });
  };

  const ones = s.bits.filter(Boolean).length;
  return (
    <Frame
      testId={testId}
      data={{
        "data-bits": s.bits.map((x) => (x ? 1 : 0)).join(""),
        "data-db": s.db.join(","),
        "data-requests": s.requests.map((r) => `${r.key}:${r.status}`).join(","),
        "data-verdict": s.verdict ?? "",
        "data-wrong": s.wrong ?? "",
      }}
      label={`${s.filter ? `Φίλτρο ${s.size.m} bit, ${ones} είναι 1. ` : "Χωρίς φίλτρο. "}Στη βάση: ${s.db.join(", ") || "τίποτα"}.${now ? ` Τώρα: ${now.key}.` : ""}`}
      chips={chips}
      bounds={(narrow) => ({
        minX: P(t0(narrow), EDGE).x,
        maxX: P(t1, -EDGE).x,
        minY: P(0, -CD / 2, BH + HOVER + BH).y,
        maxY: R(FRONT, 0, EDGE, -SLAB_H).y,
      })}
    >
      {(narrow) => (
        <>
          <Shelf
            row={0}
            cells={dbRoom}
            caption="ΒΑΣΗ"
            narrow={narrow}
            t0={t0(narrow)}
            t1={t1}
            colOf={db.at}
            width={db.width}
            hot={s.inDb ? (dbAt >= 0 ? dbAt : dbRoom - 1) : undefined}
          />
          {s.db.map((key, k) => (
            <Piece
              key={key}
              at={P(db.at(k), 0)}
              text={key}
              role={s.inDb && k === dbAt ? "found" : "plain"}
              width={db.width}
              size={0.56}
              testId={`db-${key}`}
            />
          ))}
          {s.filter && (
            <>
              <Shelf
                row={MID}
                cells={s.size.m}
                caption="ΦΙΛΤΡΟ"
                narrow={narrow}
                t0={t0(narrow)}
                t1={t1}
                colOf={bit.at}
                width={bit.width}
                hot={s.idx}
                names={String}
              />
              {s.bits.map((on, b) => {
                const touched = s.idx.includes(b);
                const p = R(MID, bit.at(b), 0);
                if (on)
                  return (
                    <Piece
                      key={`1-${b}`}
                      at={p}
                      text="1"
                      role={touched ? "write" : "read"}
                      width={bit.width}
                      h={BIT_H}
                      size={0.56}
                      testId={`bit-${b}`}
                    />
                  );
                return (
                  <text
                    key={`0-${b}`}
                    x={p.x}
                    y={p.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={touched ? 0.6 : 0.46}
                    fontWeight={touched ? 800 : 500}
                    fill={touched && s.zero ? "var(--viz-swap)" : "var(--muted)"}
                    style={{ fontFamily: "var(--font-mono)" }}
                    data-testid={`bit-${b}`}
                  >
                    0
                  </text>
                );
              })}
              {lines()}
            </>
          )}
          <Shelf
            row={FRONT}
            cells={s.requests.length}
            caption="ΑΙΤΗΜΑΤΑ"
            narrow={narrow}
            t0={t0(narrow)}
            t1={t1}
            colOf={req.at}
            width={req.width}
          />
          {s.requests.map((r, k) =>
            k === s.at ? null : (
              <Piece
                key={k}
                at={{ x: KT * req.at(k), y: KD * FRONT }}
                text={r.key}
                role={ROLE[r.status]}
                dim={r.status === "stopped" || r.status === "removed"}
                width={req.width}
                size={0.56}
                testId={`request-${k}`}
              />
            ),
          )}
          {probeAt && (
            <Piece
              key={`probe-${s.at}`}
              at={probeAt}
              text={now!.key}
              role={probeRole}
              width={width}
              size={0.56}
              testId="probe"
            />
          )}
        </>
      )}
    </Frame>
  );
}
