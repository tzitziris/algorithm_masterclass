"use client";

import { memo, useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import type { MatchState } from "@/lib/algorithms/pattern-matching/matching";
import {
  boundsOf,
  faceTextMatrix,
  fitCamera,
  project,
  toScreen,
  type Box,
  type Camera,
  type Pt,
} from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

const PAD = 0.3;
const H = 0.55;
const CUBE = 0.72;
const D = 1 + 2 * PAD;
const GAP = 1.05;
const RAIL_H = 0.2;
const SLED_H = 0.35;
/** y of the rail (front row) */
const RY = D + GAP;
/** the rail is deeper than the sled: its front strip holds the start slots */
const RAIL_D = D + 0.8;
const SLOT = 0.56;

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_RAIL: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_SLED: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--accent)",
  right: "var(--accent)",
  edge: "var(--iso-edge)",
};

const pts = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");
const DARK: CubeRole[] = ["move", "compare", "found", "over", "read"];

const LetterCube = memo(function LetterCube({
  box,
  label,
  role,
  row,
  index,
}: {
  box: Box;
  label: string;
  role: CubeRole;
  row: "text" | "pattern";
  index: number;
}) {
  return (
    <g
      data-row={row}
      data-index={index}
      data-value={label}
      data-role={role}
      className={cn(role === "scanned" && "opacity-40")}
    >
      <IsoBlock
        box={box}
        tone={ARR_TONES[role]}
        rightPattern={role === "plain" || role === "scanned" ? "iso-cube-hatch" : undefined}
        strokeWidth={role === "plain" || role === "scanned" ? 1 : 1.4}
      />
      <text
        transform={faceTextMatrix("left", box.x + 0.2, box.y + box.d, box.z + 0.2)}
        fontSize={0.44}
        fontWeight={700}
        fill={DARK.includes(role) ? "#ffffff" : "var(--iso-slab-left)"}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </text>
    </g>
  );
});

/** Role of pattern index `j` (and of the text cube under it) in the current state. */
export function cellRole(s: MatchState, j: number): CubeRole {
  const cur = s.attempts[s.attempts.length - 1];
  if (s.verdict === "found") return "found";
  if (!cur || s.verdict === "none" || s.verdict === "done") return "plain";
  const cell = cur.cells.find((c) => c.j === j);
  if (cell) return cell.ok ? "found" : "over";
  if (j < cur.known) return "read";
  if (s.hash && cur.cells.length === 0) return "move";
  return "plain";
}

export interface SceneNames {
  /** names in the comparison chip: text[k] vs pattern[j] */
  text: string;
  pattern: string;
  /** name of the alignment chip, or null to hide it */
  i: string | null;
  /** name of the pattern index chip */
  j: string;
  /** row labels (back, front) */
  rows: [string, string];
}

const NAMES: SceneNames = {
  text: "text",
  pattern: "pattern",
  i: "i",
  j: "j",
  rows: ["κείμενο", "μοτίβο"],
};

export interface MatchSceneProps {
  state: MatchState;
  testId?: string;
  names?: Partial<SceneNames>;
  /** show the start slots on the rail (0 … n − m) */
  slots?: boolean;
  /** draw state.table as value tiles under the text letters (when text = pattern) */
  table?: boolean;
}

/** y of the table tiles strip (on the floor between the two rows) */
const TY = D + 0.18;
const TILE = 0.6;

/**
 * MatchScene: the text as a row of letter cubes on a slab; the pattern rides
 * a sled on a rail in front and slides to each alignment. The rail shows one
 * slot per possible start (0 … n − m): tried slots are filled, the rest wait.
 */
export function MatchScene({
  state: s,
  testId = "match-scene",
  names: namesIn,
  slots = true,
  table = false,
}: MatchSceneProps) {
  const names = { ...NAMES, ...namesIn };
  /** with the table on the floor, the rail moves forward to leave room for it */
  const ry = RY + (table ? 1.5 : 0);
  const sy = ry + D + 0.12;
  const n = s.text.length;
  const m = s.pattern.length;
  const W = n + 2 * PAD;
  const at = Math.max(0, Math.min(s.at, Math.max(0, n - m)));
  const cur = s.attempts[s.attempts.length - 1];

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const boxes: Box[] = [
      { x: 0, y: 0, z: 0, w: W, d: D, h: H + CUBE + 1.2 },
      { x: 0, y: ry, z: 0, w: W, d: RAIL_D, h: RAIL_H + SLED_H + CUBE },
    ];
    return fitCamera(
      boundsOf(boxes),
      w,
      h,
      { top: 56, right: narrow ? 16 : 56, bottom: narrow ? 88 : 80, left: narrow ? 16 : 96 },
      110,
    );
  }, [size.width, size.height, W, narrow, ry]);

  const textSlab: Box = { x: 0, y: 0, z: 0, w: W, d: D, h: H };
  const rail: Box = { x: 0, y: ry, z: 0, w: W, d: RAIL_D, h: RAIL_H };
  const sled: Box = {
    x: 0.08,
    y: ry + 0.1,
    z: RAIL_H,
    w: m + 2 * PAD - 0.16,
    d: D - 0.2,
    h: SLED_H,
  };
  const slide = project(at, 0, 0);

  // start slots on the rail: one per possible start, under pattern[0]
  const lastStart = n - m;
  const tried = new Map<number, "found" | "over" | "skip">();
  s.attempts.forEach((a) => {
    if (a.at === at && a === cur) return;
    const fail = a.cells.some((c) => !c.ok) || a.hit === false || a.cells.length === 0;
    tried.set(a.at, fail ? (a.hit === false ? "skip" : "over") : "found");
  });
  const slot = (k: number) => {
    const x0 = PAD + k + (1 - SLOT) / 2;
    return pts([
      project(x0, sy, RAIL_H),
      project(x0 + SLOT, sy, RAIL_H),
      project(x0 + SLOT, sy + SLOT, RAIL_H),
      project(x0, sy + SLOT, RAIL_H),
    ]);
  };

  // arc from the previous alignment to this one (shift / jump / roll)
  const moved = s.from !== undefined && s.from !== at;
  const arcPts = moved
    ? Array.from({ length: 17 }, (_, q) => {
        const u = q / 16;
        const x = PAD + 0.5 + s.from! + (at - s.from!) * u;
        return project(x, sy + SLOT / 2, RAIL_H + 0.05 + 0.9 * Math.sin(Math.PI * u));
      })
    : [];

  // chips
  const textTop = (k: number) => toScreen(cam, PAD + k + 0.5, PAD + 0.5, H + CUBE);
  const j = s.j;
  let topChip: { k: number; text: string; tone: "accent" | "danger" | "ink" } | null = null;
  if (s.verdict === "found") {
    topChip = { k: at + (m - 1) / 2, text: `βρέθηκε: i = ${at}`, tone: "accent" };
  } else if (j !== null && (s.verdict === "match" || s.verdict === "miss")) {
    const ok = s.verdict === "match";
    const a = s.text[at + j];
    const b = s.pattern[j];
    topChip = {
      k: at + j,
      text: narrow
        ? `${a} ${ok ? "=" : "≠"} ${b} ${ok ? "✓" : "✗"}`
        : `${names.text}[${at + j}] = ${a} ${ok ? "=" : "≠"} ${b} = ${names.pattern}[${j}] ${ok ? "✓" : "✗"}`,
      tone: ok ? "ink" : "danger",
    };
  } else if (s.hash && s.verdict !== "none") {
    const eq = s.hash.window === s.hash.pattern;
    topChip = {
      k: at + (m - 1) / 2,
      text:
        s.verdict === "roll" || s.verdict === "start"
          ? `hash = ${s.hash.window}`
          : `hash ${s.hash.window} ${eq ? "=" : "≠"} ${s.hash.pattern}`,
      tone: s.verdict === "skip" ? "danger" : eq && s.verdict === "hit" ? "accent" : "ink",
    };
  } else if (s.verdict === "none") {
    topChip = { k: (n - 1) / 2, text: "δεν βρέθηκε", tone: "danger" };
  } else if (s.verdict === "done" && s.table) {
    topChip = { k: (n - 1) / 2, text: `lps = [${s.table.join(", ")}]`, tone: "accent" };
  }

  const railFront = (k: number) => toScreen(cam, PAD + at + k + 0.5, ry + RAIL_D, 0);
  const arcPeak = moved
    ? toScreen(cam, PAD + 0.5 + (s.from! + at) / 2, sy + SLOT / 2, RAIL_H + 0.95)
    : null;
  const jChip = j !== null && s.verdict !== "found" && s.verdict !== "none";
  const iChip = names.i !== null && s.verdict !== "none" && s.verdict !== "done";
  /** i and j chips merge when they would sit on top of each other */
  const merged = iChip && jChip && j! <= 1;
  const tiles = table && s.table ? s.table : null;
  /** the highlighted entry was read by a fallback rather than written */
  const usedTile = s.verdict === "fall" || s.verdict === "jump";
  const tileAt = (k: number) => toScreen(cam, PAD + k + 0.5, TY + TILE / 2, 0.1);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-at={at}
      data-verdict={s.verdict}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Κείμενο «${s.text}», μοτίβο «${s.pattern}» στη θέση ${at}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {/* text row */}
              <IsoBlock box={textSlab} tone={T_SLAB} rightPattern="iso-hatch" strokeWidth={1.2} />
              {Array.from(s.text).map((_, k) => (
                <text
                  key={`ti${k}`}
                  transform={faceTextMatrix("left", PAD + k + 0.4, D, 0.15)}
                  fontSize={0.3}
                  fontWeight={700}
                  fill="#eef0f5"
                  style={{ fontFamily: "var(--font-mono)" }}
                  aria-hidden
                >
                  {k}
                </text>
              ))}
              {/* window footprint under the cubes */}
              {s.verdict !== "none" && m <= n && (
                <polygon
                  className="arr-slide"
                  style={{ transform: `translate(${slide.x}px, ${slide.y}px)` }}
                  points={pts([
                    project(PAD + 0.04, PAD - 0.06, H),
                    project(PAD + m - 0.04, PAD - 0.06, H),
                    project(PAD + m - 0.04, PAD + 1.06, H),
                    project(PAD + 0.04, PAD + 1.06, H),
                  ])}
                  fill={s.verdict === "found" ? "var(--viz-done)" : "var(--accent)"}
                  fillOpacity={0.2}
                  stroke={s.verdict === "found" ? "var(--viz-done)" : "var(--accent)"}
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                  vectorEffect="non-scaling-stroke"
                  data-testid="window-footprint"
                />
              )}
              {Array.from(s.text).map((c, k) => {
                const rel = k - at;
                const role: CubeRole =
                  rel >= 0 && rel < m ? cellRole(s, rel) : k < at ? "scanned" : "plain";
                return (
                  <LetterCube
                    key={`t${k}`}
                    row="text"
                    index={k}
                    label={c}
                    role={role}
                    box={{
                      x: PAD + k + (1 - CUBE) / 2,
                      y: PAD + (1 - CUBE) / 2,
                      z: H,
                      w: CUBE,
                      d: CUBE,
                      h: CUBE,
                    }}
                  />
                );
              })}

              {/* table tiles on the floor, one under each letter */}
              {tiles?.map((v, k) => (
                <IsoBlock
                  key={`tb${k}`}
                  box={{ x: PAD + k + (1 - TILE) / 2, y: TY, z: 0, w: TILE, d: TILE, h: 0.1 }}
                  tone={
                    k === s.tableAt
                      ? usedTile
                        ? ARR_TONES.move
                        : ARR_TONES.write
                      : v === null
                        ? {
                            top: "transparent",
                            left: "transparent",
                            right: "transparent",
                            edge: "var(--iso-ghost)",
                          }
                        : ARR_TONES.read
                  }
                  dashed={v === null}
                  strokeWidth={1.2}
                />
              ))}

              {/* rail with start slots */}
              <IsoBlock box={rail} tone={T_RAIL} strokeWidth={1.2} />
              {Array.from({ length: slots ? Math.max(0, lastStart + 1) : 0 }, (_, k) => {
                const t = tried.get(k);
                const now = k === at && s.verdict !== "none";
                return (
                  <polygon
                    key={`s${k}`}
                    points={slot(k)}
                    fill={
                      now
                        ? s.verdict === "found"
                          ? "var(--viz-done)"
                          : "var(--accent)"
                        : t === "found"
                          ? "var(--viz-done)"
                          : t === "over"
                            ? "var(--viz-swap)"
                            : t === "skip"
                              ? "var(--viz-visited)"
                              : "none"
                    }
                    fillOpacity={now ? 0.9 : t ? 0.6 : 0}
                    stroke={now || t ? "var(--iso-edge)" : "var(--iso-ghost)"}
                    strokeDasharray={now || t ? undefined : "3 3"}
                    strokeWidth={1.2}
                    vectorEffect="non-scaling-stroke"
                    data-slot={k}
                    data-tried={now ? "now" : (t ?? "")}
                  />
                );
              })}
              {moved && (
                <polyline
                  points={pts(arcPts)}
                  fill="none"
                  stroke={at - s.from! > 1 ? "var(--viz-visited)" : "var(--accent)"}
                  strokeWidth={2.2}
                  strokeDasharray="6 4"
                  vectorEffect="non-scaling-stroke"
                  data-testid="shift-arc"
                />
              )}

              {/* sled with the pattern */}
              <g
                className="arr-slide"
                style={{ transform: `translate(${slide.x}px, ${slide.y}px)` }}
                data-testid="sled"
              >
                <IsoBlock box={sled} tone={T_SLED} strokeWidth={1.2} />
                {Array.from(s.pattern).map((_, q) => (
                  <text
                    key={`pi${q}`}
                    transform={faceTextMatrix(
                      "left",
                      PAD + q + 0.42,
                      sled.y + sled.d,
                      RAIL_H + 0.08,
                    )}
                    fontSize={0.24}
                    fontWeight={700}
                    fill="#ffffff"
                    style={{ fontFamily: "var(--font-mono)" }}
                    aria-hidden
                  >
                    {q}
                  </text>
                ))}
                {Array.from(s.pattern).map((c, q) => (
                  <LetterCube
                    key={`p${q}`}
                    row="pattern"
                    index={q}
                    label={c}
                    role={cellRole(s, q)}
                    box={{
                      x: PAD + q + (1 - CUBE) / 2,
                      y: ry + PAD + (1 - CUBE) / 2,
                      z: RAIL_H + SLED_H,
                      w: CUBE,
                      d: CUBE,
                      h: CUBE,
                    }}
                  />
                ))}
              </g>
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {!narrow &&
              (
                [
                  { y: PAD + 0.5, z: H / 2, text: names.rows[0] },
                  { y: ry + 0.5, z: RAIL_H / 2, text: names.rows[1] },
                  ...(tiles ? [{ y: TY + TILE / 2, z: 0, text: "lps" }] : []),
                ] as const
              )
                .filter((rl) => !moved || rl.text !== names.rows[1])
                .map((rl) => {
                  const p = toScreen(cam, 0, rl.y, rl.z);
                  return (
                    <StageLabel
                      key={rl.text}
                      x={p.x}
                      y={p.y}
                      side="left"
                      leader={14}
                      tone="muted"
                      className="text-[11.5px]"
                    >
                      {rl.text}
                    </StageLabel>
                  );
                })}
            {topChip && (
              <StageLabel
                x={textTop(topChip.k).x}
                y={textTop(topChip.k).y}
                side="up"
                leader={28}
                tone={topChip.tone}
                className="font-mono text-[12.5px]"
                testId="match-chip"
              >
                {topChip.text}
              </StageLabel>
            )}
            {tiles?.map((v, k) => (
              <div
                key={`tv${k}`}
                className={cn(
                  "absolute font-mono text-[12.5px] font-bold tabular-nums",
                  v === null
                    ? "text-muted"
                    : k === s.tableAt && !usedTile
                      ? "text-[#3a2a00]"
                      : "text-white",
                )}
                style={{
                  left: tileAt(k).x,
                  top: tileAt(k).y,
                  transform: "translate(-50%, -50%)",
                }}
                data-testid={`lps-tile-${k}`}
                data-value={v ?? ""}
              >
                {v ?? "?"}
              </div>
            ))}
            {iChip && (
              <StageLabel
                x={railFront(0).x}
                y={railFront(0).y}
                side="down"
                leader={18}
                tone="accent"
                className="font-mono text-[12.5px]"
                testId="ptr-i"
              >
                {names.i} = {at}
                {merged && ` · ${names.j} = ${j}`}
              </StageLabel>
            )}
            {jChip && !merged && (
              <StageLabel
                x={railFront(j!).x}
                y={railFront(j!).y}
                side="down"
                leader={18}
                tone="ink"
                className="font-mono text-[12.5px]"
                testId="ptr-j"
              >
                {names.j} = {j}
              </StageLabel>
            )}
            {arcPeak && (
              <StageLabel
                x={arcPeak.x}
                y={arcPeak.y}
                side="up"
                leader={10}
                tone={s.verdict === "jump" ? "hot" : "muted"}
                className="font-mono text-[12px]"
                testId="shift-chip"
              >
                {at - s.from! > 1 ? `άλμα +${at - s.from!}` : `+${at - s.from!}`}
              </StageLabel>
            )}
            {!narrow && slots && m <= n && (
              <StageLabel
                x={toScreen(cam, W, sy + SLOT / 2, RAIL_H).x}
                y={toScreen(cam, W, sy + SLOT / 2, RAIL_H).y}
                side="right"
                leader={14}
                tone="muted"
                className="text-[11.5px]"
                testId="last-start"
              >
                αρχές 0…{lastStart}
              </StageLabel>
            )}
            {cur && cur.known > 0 && (s.verdict === "jump" || s.verdict === "fall") && (
              <StageLabel
                x={
                  toScreen(cam, PAD + at + cur.known / 2, ry + PAD + 0.5, RAIL_H + SLED_H + CUBE).x
                }
                y={
                  toScreen(cam, PAD + at + cur.known / 2, ry + PAD + 0.5, RAIL_H + SLED_H + CUBE).y
                }
                side="up"
                leader={16}
                tone="ink"
                className="text-[12px]"
                testId="known-chip"
              >
                ήδη γνωστά: {cur.known}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
