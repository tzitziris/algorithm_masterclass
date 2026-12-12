"use client";

import { useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";
import { useElementSize } from "@/hooks/useElementSize";
import { kindOf, type BBState } from "@/lib/algorithms/balanced-brackets/brackets";
import { fitCamera, type Camera, type Pt } from "@/lib/iso/iso";

/**
 * Oblique floor: t runs left → right (so the text reads as a line), d comes
 * toward the viewer and a little to the left, z up. Front, top and right faces
 * of every box are visible.
 */
const KT = 1.2;
const SHEAR = 0.42;
const KD = 0.62;
const P = (t: number, d: number, z = 0): Pt => ({ x: KT * t - SHEAR * d, y: KD * d - z });

/** deeper blue faces than the shared tone, so the white bracket reads in both themes */
const TONES: Record<CubeRole, IsoTone> = {
  ...ARR_TONES,
  read: {
    ...ARR_TONES.read,
    left: "color-mix(in srgb, var(--viz-active) 80%, #101a40)",
    right: "color-mix(in srgb, var(--viz-active) 62%, #101a40)",
  },
};
/** the slabs' front faces are dark in both themes */
const ON_SLAB = "#b9c0d2";

/** bracket cube; letters are flat tiles of the same footprint */
const CW = 1.1;
const CD = 1.0;
const CH = 0.95;
const TILE = 0.3;
/** cell spacing in the text row */
const SP = 1.4;
/** cube lifted while it is being read */
const LIFT = 0.35;
/** the text's slab; its front face carries the indices */
const SLAB_H = 0.4;
const ROW_D0 = -CD / 2 - 0.25;
const ROW_D1 = CD / 2 + 0.25;
/** the stack's pedestal, behind the text */
const TD = -4.9;
/** centres the tower on screen despite the shear */
const TT = (SHEAR * TD) / KT;
const BASE_W = 3.6;
const BASE_D = 2.4;
const BASE_H = 0.5;
const LEVEL = CH + 0.06;

export interface BBSceneProps {
  state: BBState;
  /** height of the stack's frame (the deepest nesting of this text) */
  levels: number;
  testId?: string;
}

function Block({
  t0,
  t1,
  d0,
  d1,
  h,
  z0 = 0,
  tone,
  hatch,
}: {
  t0: number;
  t1: number;
  d0: number;
  d1: number;
  h: number;
  z0?: number;
  tone: IsoTone;
  hatch?: boolean;
}) {
  const z1 = z0 + h;
  const stroke = {
    stroke: tone.edge ?? "var(--iso-edge)",
    strokeWidth: 1.4,
    vectorEffect: "non-scaling-stroke" as const,
    strokeLinejoin: "round" as const,
  };
  const right = pts([P(t1, d1, z0), P(t1, d0, z0), P(t1, d0, z1), P(t1, d1, z1)]);
  return (
    <>
      <polygon
        points={pts([P(t0, d1, z0), P(t1, d1, z0), P(t1, d1, z1), P(t0, d1, z1)])}
        fill={tone.left}
        {...stroke}
      />
      <polygon points={right} fill={tone.right} {...stroke} />
      {hatch && <polygon points={right} fill="url(#iso-cube-hatch)" />}
      <polygon
        points={pts([P(t0, d0, z1), P(t1, d0, z1), P(t1, d1, z1), P(t0, d1, z1)])}
        fill={tone.top}
        {...stroke}
      />
    </>
  );
}

/** Nesting level of each pair: 1 for a pair with nothing inside. */
function pairLevels(pairs: [number, number][]): Map<string, number> {
  const out = new Map<string, number>();
  const sorted = [...pairs].sort((a, b) => a[1] - a[0] - (b[1] - b[0]));
  for (const [a, b] of sorted) {
    const inner = sorted
      .filter(([c, d]) => c > a && d < b)
      .map(([c, d]) => out.get(`${c}-${d}`) ?? 0);
    out.set(`${a}-${b}`, 1 + Math.max(0, ...inner));
  }
  return out;
}

/**
 * BBScene: the text is a row of cubes in front, the stack a tower behind it.
 * An opening bracket leaves its cell for the tower and leaves its imprint; when
 * its closer finds it on top it comes back home, both turn green, and a line
 * on the floor joins them. Nested pairs make nested lines that never cross.
 */
export function BBScene({ state: s, levels, testId = "bb-scene" }: BBSceneProps) {
  const n = s.text.length;
  const cap = Math.max(2, levels);
  const half = (n * SP) / 2 + 0.15;
  const tOf = (i: number) => (i - (n - 1) / 2) * SP;
  /** depth added per nesting level of the pair lines, kept within a fixed band */
  const lineStep = Math.min(0.75, 2.7 / cap);
  const lineD = (lvl: number) => ROW_D1 + 0.25 + lvl * lineStep;

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const side = Math.max(half, BASE_W / 2 + (narrow ? 1 : 2.4));
    const ps = [
      P(-side, ROW_D1, 0),
      P(side, ROW_D0, 0),
      P(0, ROW_D1 + 0.25 + cap * Math.min(0.75, 2.7 / cap), -SLAB_H),
      P(TT, TD - CD / 2, cap * LEVEL + 0.35),
    ];
    return fitCamera(
      {
        minX: Math.min(...ps.map((p) => p.x)),
        maxX: Math.max(...ps.map((p) => p.x)),
        minY: Math.min(...ps.map((p) => p.y)),
        maxY: Math.max(...ps.map((p) => p.y)),
      },
      w,
      h,
      narrow
        ? { top: 24, right: 10, bottom: 62, left: 10 }
        : { top: 34, right: 26, bottom: 70, left: 26 },
      78,
    );
  }, [size.width, size.height, half, cap, narrow]);
  const toS = (p: Pt) => ({ x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty });

  const pairOf = new Map<number, [number, number]>();
  for (const p of s.pairs) {
    pairOf.set(p[0], p);
    pairOf.set(p[1], p);
  }
  const lvls = pairLevels(s.pairs);
  const topIdx = s.stack.at(-1);
  const failed = s.verdict && s.verdict !== "ok";

  const roleOf = (i: number): CubeRole => {
    if (s.verdict === "left" && s.stack.includes(i)) return "over";
    if (s.verdict === "none" && i === s.i) return "over";
    if (s.compare && (i === s.compare.open || i === s.compare.close))
      return s.compare.ok ? "compare" : "over";
    if (pairOf.has(i)) return "found";
    if (s.stack.includes(i)) return i === s.hot ? "write" : "read";
    if (i === s.i) return kindOf(s.text[i]) === "close" ? "compare" : "write";
    return "plain";
  };

  const place = (i: number): { t: number; d: number; z: number; where: "stack" | "text" } => {
    const lvl = s.stack.indexOf(i);
    if (lvl >= 0) return { t: TT, d: TD, z: lvl * LEVEL, where: "stack" };
    const reading = i === s.i && !pairOf.has(i);
    return { t: tOf(i), d: 0, z: reading ? LIFT : 0, where: "text" };
  };

  // keys keep their order (text order), so a cube that moves keeps its DOM node and slides
  const cube = (i: number) => {
    const c = s.text[i];
    const kind = kindOf(c);
    const role = roleOf(i);
    const p = place(i);
    const o = P(p.t, p.d, p.z);
    const h = kind === "other" ? TILE : CH;
    const face = kind === "other" ? P(0, 0, h) : P(0, CD / 2, h / 2);
    return (
      <g
        key={i}
        className="arr-slide"
        style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
        data-testid={`char-${i}`}
        data-char={c}
        data-where={p.where}
        data-role={role}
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
          x={face.x}
          y={face.y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={kind === "other" ? 0.5 : 0.68}
          fontWeight={700}
          fill={DARK.includes(role) ? "#ffffff" : "#2b2416"}
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {c}
        </text>
      </g>
    );
  };

  const line = ([a, b]: [number, number]) => {
    const D = lineD(lvls.get(`${a}-${b}`) ?? 1);
    const ta = tOf(a);
    const tb = tOf(b);
    const r = 0.22;
    const q = (t: number, d: number) => {
      const p = P(t, d, -SLAB_H);
      return `${p.x},${p.y}`;
    };
    return `M${q(ta, ROW_D1)} L${q(ta, D - r)} Q${q(ta, D)} ${q(ta + r, D)} L${q(tb - r, D)} Q${q(tb, D)} ${q(tb, D - r)} L${q(tb, ROW_D1)}`;
  };

  const frameTop = cap * LEVEL + 0.1;
  const fw = CW / 2 + 0.16;
  const fd0 = TD - CD / 2 - 0.16;
  const fd1 = TD + CD / 2 + 0.16;
  const dashed = {
    fill: "none",
    stroke: "var(--iso-ghost)",
    strokeDasharray: "4 4",
    strokeWidth: 1.2,
    vectorEffect: "non-scaling-stroke" as const,
  };

  const towerTop = (lvl: number, side: 1 | -1 = 1) =>
    toS(P(TT + (side * CW) / 2, side > 0 ? TD : TD + CD / 2, lvl * LEVEL + CH / 2));
  const atChar = (i: number) => {
    const p = place(i);
    const onFloor = p.where === "stack";
    return toS(
      P(
        tOf(i),
        onFloor ? -CD / 2 : 0,
        onFloor ? 0 : p.z + (kindOf(s.text[i]) === "other" ? TILE : CH),
      ),
    );
  };

  // the closer asks the top of the stack
  const probe = (() => {
    if (!s.compare && s.verdict !== "none") return null;
    const close = s.compare?.close ?? s.i!;
    const A = P(tOf(close), -CD / 2, LIFT + CH);
    const lvl = s.compare ? s.stack.length - 1 : 0;
    const right = tOf(close) >= 0;
    const B = P(
      TT + (right ? 1 : -1) * (CW / 2 + 0.04),
      right ? TD : TD + CD / 2,
      lvl * LEVEL + CH * 0.5,
    );
    // swing around the tower's side, so the line never crosses its letters
    const M = {
      x: right ? Math.max(A.x, B.x + 0.9) : Math.min(A.x, B.x) - 1.1,
      y: B.y + (A.y - B.y) * 0.2,
    };
    return `M${A.x},${A.y} Q${M.x},${M.y} ${B.x},${B.y}`;
  })();

  const slabTop = toS(P(TT, TD, 0));

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-text={s.text}
      data-stack={s.stack.map((i) => s.text[i]).join("")}
      data-read={s.read}
      data-pairs={s.pairs.map((p) => p.join("-")).join(",")}
      data-verdict={s.verdict ?? ""}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Κείμενο ${s.text}, διαβασμένοι ${s.read} από ${n}. Στοίβα από κάτω προς τα πάνω: ${s.stack.map((i) => s.text[i]).join(" ") || "άδεια"}.`}
          >
            <IsoDefs scale={cam.s} />
            <defs>
              {(
                [
                  ["bb-ok", "var(--viz-compare)"],
                  ["bb-bad", "var(--viz-swap)"],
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
              {/* pedestal of the stack */}
              <Block
                t0={TT - BASE_W / 2}
                t1={TT + BASE_W / 2}
                d0={TD - BASE_D / 2}
                d1={TD + BASE_D / 2}
                h={BASE_H}
                z0={-BASE_H}
                tone={T_SLAB}
              />
              <text
                x={P(TT, TD + BASE_D / 2, -BASE_H / 2).x}
                y={P(TT, TD + BASE_D / 2, -BASE_H / 2).y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.27}
                fontWeight={700}
                letterSpacing={0.06}
                fill={ON_SLAB}
              >
                ΣΤΟΙΒΑ
              </text>
              <polygon
                points={pts([P(TT - fw, fd0), P(TT + fw, fd0), P(TT + fw, fd1), P(TT - fw, fd1)])}
                {...dashed}
                fill="var(--viz-active)"
                fillOpacity={0.08}
              />
              {/* back of the frame */}
              <polygon
                points={pts([
                  P(TT - fw, fd0, 0),
                  P(TT + fw, fd0, 0),
                  P(TT + fw, fd0, frameTop),
                  P(TT - fw, fd0, frameTop),
                ])}
                {...dashed}
                strokeOpacity={0.6}
              />

              {/* the text's slab, with one numbered cell per character */}
              <Block
                t0={-half}
                t1={half}
                d0={ROW_D0}
                d1={ROW_D1}
                h={SLAB_H}
                z0={-SLAB_H}
                tone={T_SLAB}
              />
              {[...s.text].map((c, i) => {
                const t = tOf(i);
                const f = P(t, ROW_D1, -SLAB_H / 2);
                const m = P(t, 0, 0);
                return (
                  <g key={`cell${i}`}>
                    <polygon
                      points={pts([
                        P(t - CW / 2, -CD / 2),
                        P(t + CW / 2, -CD / 2),
                        P(t + CW / 2, CD / 2),
                        P(t - CW / 2, CD / 2),
                      ])}
                      {...dashed}
                    />
                    <text
                      x={m.x}
                      y={m.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.5}
                      fontWeight={700}
                      fill="var(--text-2)"
                      opacity={s.stack.includes(i) ? 0.75 : 0}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {c}
                    </text>
                    <text
                      x={f.x}
                      y={f.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={0.27}
                      fontWeight={i === s.i ? 700 : 400}
                      fill={i === s.i ? "#ffffff" : ON_SLAB}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      [{i}]
                    </text>
                  </g>
                );
              })}

              {/* pair lines on the floor */}
              {s.pairs.map((p) => (
                <path
                  key={p.join("-")}
                  d={line(p)}
                  fill="none"
                  stroke="var(--viz-done)"
                  strokeWidth={p[0] === s.hot ? 3.2 : 2.2}
                  vectorEffect="non-scaling-stroke"
                  data-pair={p.join("-")}
                />
              ))}

              {[...s.text].map((_, i) => cube(i))}

              {/* front of the frame */}
              <polygon
                points={pts([
                  P(TT - fw, fd1, 0),
                  P(TT + fw, fd1, 0),
                  P(TT + fw, fd1, frameTop),
                  P(TT - fw, fd1, frameTop),
                ])}
                {...dashed}
              />
              {[TT - fw, TT + fw].map((t) => (
                <polyline
                  key={t}
                  points={pts([P(t, fd0, frameTop), P(t, fd1, frameTop)])}
                  {...dashed}
                />
              ))}

              {probe && (
                <path
                  d={probe}
                  fill="none"
                  stroke={failed ? "var(--viz-swap)" : "var(--viz-compare)"}
                  strokeWidth={2.4}
                  strokeDasharray="6 4"
                  markerEnd={failed ? "url(#bb-bad)" : "url(#bb-ok)"}
                  vectorEffect="non-scaling-stroke"
                  data-testid="probe"
                />
              )}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {s.i !== undefined && !s.compare && s.verdict !== "none" && (
              <StageLabel
                x={atChar(s.i).x}
                y={atChar(s.i).y}
                side="up"
                leader={14}
                shift={s.stack.includes(s.i) ? -16 : 0}
                tone={pairOf.has(s.i) ? "done" : "ink"}
                className="font-mono text-[12.5px]"
                testId="reader-chip"
              >
                {pairOf.has(s.i) ? "ζευγάρι" : `i = ${s.i}`}
              </StageLabel>
            )}
            {s.compare ? (
              <StageLabel
                x={towerTop(0, tOf(s.compare.close) >= 0 ? -1 : 1).x}
                y={towerTop(s.stack.length - 1).y}
                side={tOf(s.compare.close) >= 0 ? "left" : "right"}
                leader={20}
                tone={s.compare.ok ? "compare" : "danger"}
                className="text-[12.5px] font-semibold"
                testId="check-chip"
              >
                <span className="font-mono">
                  {s.text[s.compare.open]} {s.text[s.compare.close]}
                </span>{" "}
                {narrow
                  ? s.compare.ok
                    ? "✓"
                    : "✗"
                  : s.compare.ok
                    ? "ταιριάζουν"
                    : "δεν ταιριάζουν"}
              </StageLabel>
            ) : (
              topIdx !== undefined && (
                <StageLabel
                  x={towerTop(0).x}
                  y={towerTop(s.stack.length - 1).y}
                  side="right"
                  leader={20}
                  tone={s.verdict === "left" ? "danger" : "ink"}
                  className="text-[12.5px]"
                  testId="top-chip"
                >
                  {s.verdict === "left"
                    ? narrow
                      ? "δεν έκλεισε"
                      : `άνοιξε στο [${topIdx}], δεν έκλεισε`
                    : "κορυφή"}
                </StageLabel>
              )
            )}
            {(s.verdict === "ok" || s.verdict === "none") && (
              <StageLabel
                x={slabTop.x}
                y={slabTop.y}
                side="up"
                leader={34}
                tone={s.verdict === "ok" ? "done" : "danger"}
                className="text-[13px] font-semibold"
                testId="verdict-chip"
              >
                {s.verdict === "ok" ? "άδεια → true" : "άδεια: τίποτα να κλείσει"}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
