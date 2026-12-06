"use client";

import { useMemo } from "react";
import { ARR_TONES } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import type { Cut, PairState } from "@/lib/algorithms/two-pointers/pointers";
import { boundsOf, fitCamera, project, toScreen, type Box, type Camera } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

export type PairStatus = "alive" | "cut" | "fresh-cut" | "current" | "hit";

/** Status of pair (i, j), i < j, in a pair-sum state. */
export function pairStatus(s: PairState, i: number, j: number): PairStatus {
  if (s.found && s.found[0] === i && s.found[1] === j) return "hit";
  const inCut = (c: Cut) =>
    c.kind === "col" ? j === c.at && i >= c.lo && i < c.at : i === c.at && j > c.at && j <= c.hi;
  const k = s.cuts.findIndex(inCut);
  if (k >= 0) return k === s.cuts.length - 1 ? "fresh-cut" : "cut";
  if (!s.done && s.left === i && s.right === j && s.verdict) return "current";
  return "alive";
}

/** Pairs still possible (not ruled out). */
export function alivePairs(s: PairState): number {
  const n = s.values.length;
  let c = 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const st = pairStatus(s, i, j);
      if (st !== "cut" && st !== "fresh-cut") c++;
    }
  return c;
}

const T_FLOOR: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_CUT: IsoTone = {
  top: "transparent",
  left: "var(--iso-ghost)",
  right: "var(--iso-ghost)",
  edge: "var(--iso-edge)",
};
const TILE = 0.8;

/** Staircase outline under the tiles of pairs i < j (x = j, y = i), at height z. */
function stairs(n: number, z: number): string {
  const e = 0.12;
  const pts: [number, number][] = [
    [1 - e, -0.5 - e],
    [n + e, -0.5 - e],
    [n + e, n - 1.5 + e],
  ];
  for (let i = n - 2; i >= 0; i--) pts.push([i + 1 - e, i + 0.5 + e], [i + 1 - e, i - 0.5 + e]);
  return pts
    .map(([x, y]) => project(x, y, z))
    .map((p) => `${p.x},${p.y}`)
    .join(" ");
}
const HEIGHT: Record<PairStatus, number> = {
  alive: 0.32,
  current: 0.7,
  hit: 0.95,
  cut: 0.04,
  "fresh-cut": 0.04,
};

/**
 * PairGridIso: every pair (i, j) with i < j as a tile (x = j, y = i). Looks
 * flatten whole columns (right steps in) or rows (left steps in).
 */
export function PairGridIso({ state }: { state: PairState }) {
  const n = state.values.length;
  const [ref, size] = useElementSize<HTMLDivElement>();
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const cells: Box[] = [];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        cells.push({ x: j, y: i - 0.5, z: -0.22, w: 1, d: 1, h: 1.2 });
    return fitCamera(boundsOf(cells), w, h, { top: 80, right: 190, bottom: 90, left: 60 }, 80);
  }, [size.width, size.height, n]);

  const tiles: { i: number; j: number; st: PairStatus }[] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) tiles.push({ i, j, st: pairStatus(state, i, j) });
  // painter's order: smaller x + y first
  tiles.sort((a, b) => a.i + a.j - (b.i + b.j) || a.j - b.j);
  const toneOf = (st: PairStatus): IsoTone =>
    st === "hit"
      ? ARR_TONES.found
      : st === "current"
        ? ARR_TONES.compare
        : st === "alive"
          ? ARR_TONES.plain
          : T_CUT;

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid="pair-grid"
      data-alive={alivePairs(state)}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Πλέγμα ζευγών: ${alivePairs(state)} ζεύγη ακόμη πιθανά.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {[-0.22, 0].map((z) => (
                <polygon
                  key={z}
                  points={stairs(n, z)}
                  fill={z < 0 ? T_FLOOR.left : T_FLOOR.top}
                  stroke={T_FLOOR.edge}
                  strokeWidth={1.2}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {tiles.map(({ i, j, st }) => (
                <g key={`${i}-${j}`} data-pair={`${i}-${j}`} data-status={st}>
                  <IsoBlock
                    box={{
                      x: j + (1 - TILE) / 2,
                      y: i + (1 - TILE) / 2 - 0.5,
                      z: 0,
                      w: TILE,
                      d: TILE,
                      h: HEIGHT[st],
                    }}
                    tone={st === "fresh-cut" ? { ...T_CUT, edge: "var(--accent)" } : toneOf(st)}
                    strokeWidth={st === "fresh-cut" ? 2 : 1}
                    className={cn(st === "cut" && "opacity-60")}
                  />
                </g>
              ))}
            </g>
          </svg>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {state.values.map((v, k) => {
              const col = toScreen(cam, k + 0.5, -0.55, 0);
              const row = toScreen(cam, k + 0.95, k, 0);
              return (
                <div key={k}>
                  {k > 0 && (
                    <StageLabel
                      x={col.x}
                      y={col.y}
                      side="up"
                      leader={10}
                      tone="muted"
                      className="px-1.5 py-0 font-mono text-[11px]"
                    >
                      {v}
                    </StageLabel>
                  )}
                  {k < state.values.length - 1 && (
                    <StageLabel
                      x={row.x}
                      y={row.y}
                      side="left"
                      leader={10}
                      tone="muted"
                      className="px-1.5 py-0 font-mono text-[11px]"
                    >
                      {v}
                    </StageLabel>
                  )}
                </div>
              );
            })}
            <StageLabel
              x={toScreen(cam, n + 0.6, n / 2, 0).x}
              y={toScreen(cam, n + 0.6, n / 2, 0).y}
              side="right"
              leader={14}
              tone="accent"
              className="text-[12px]"
              testId="alive-chip"
            >
              ζεύγη ακόμη πιθανά: {alivePairs(state)}
            </StageLabel>
          </div>
        </>
      )}
    </div>
  );
}

/** PairGridMini: the same grid as a compact 2D matrix for the side panel. */
export function PairGridMini({ state }: { state: PairState }) {
  const n = state.values.length;
  const cls: Record<PairStatus, string> = {
    alive: "bg-surface-2 border-border",
    current: "bg-[var(--viz-compare)] border-transparent",
    hit: "bg-[var(--viz-done)] border-transparent",
    cut: "bg-transparent border-border/60 opacity-40",
    "fresh-cut": "bg-accent-soft border-accent",
  };
  return (
    <div className="flex items-start gap-3" data-testid="pair-mini" data-alive={alivePairs(state)}>
      <div
        className="grid gap-[3px]"
        style={{ gridTemplateColumns: `14px repeat(${n - 1}, 16px)` }}
        role="img"
        aria-label={`Πλέγμα ζευγών: ${alivePairs(state)} από ${(n * (n - 1)) / 2} ακόμη πιθανά`}
      >
        <span />
        {state.values.slice(1).map((v, j) => (
          <span
            key={`h${j}`}
            className="text-muted text-center font-mono text-[9px] leading-[12px]"
          >
            {v}
          </span>
        ))}
        {state.values.slice(0, -1).map((v, i) => (
          <div key={`r${i}`} className="contents">
            <span className="text-muted text-right font-mono text-[9px] leading-[16px]">{v}</span>
            {state.values.slice(1).map((_, jj) => {
              const j = jj + 1;
              if (j <= i) return <span key={j} />;
              const st = pairStatus(state, i, j);
              return (
                <span
                  key={j}
                  className={cn("h-4 w-4 rounded-[3px] border", cls[st])}
                  data-status={st}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-text-2 text-[12.5px] leading-snug">
        Κάθε τετράγωνο είναι ένα ζεύγος (i, j). Ακόμη πιθανά:{" "}
        <b className="tabular font-mono">{alivePairs(state)}</b> από {(n * (n - 1)) / 2}.
      </p>
    </div>
  );
}
