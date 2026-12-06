"use client";

import { memo, useMemo } from "react";
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import { IsoBlock, IsoSocket, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import { CELL_BYTES, type Block, type DynState } from "@/lib/algorithms/dynamic-arrays/dynamic";
import {
  boundsOf,
  faceTextMatrix,
  fitCamera,
  project,
  toScreen,
  type Box,
  type Camera,
} from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

const PAD = 0.3;
const H = 0.8;
const CUBE = 0.74;
const D = 1 + 2 * PAD;
/** distance (along −y) between the old block's row and the new block's row */
const GAP = 2.4;
const HOVER = 1.3;

const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const T_FOREIGN: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-ghost)",
  right: "var(--iso-ghost)",
  edge: "var(--iso-edge)",
};
const T_GHOST: IsoTone = {
  top: "transparent",
  left: "transparent",
  right: "transparent",
  edge: "var(--iso-ghost)",
};

type Row = "old" | "fresh";
const rowY = (row: Row) => (row === "old" ? 0 : -GAP - D);
const cellX = (k: number) => PAD + k;
/** reference cube at old cell 0; others are translated (so moves animate) */
const CUBE0: Box = {
  x: cellX(0) + (1 - CUBE) / 2,
  y: PAD + (1 - CUBE) / 2,
  z: H,
  w: CUBE,
  d: CUBE,
  h: CUBE,
};
const offsetOf = (row: Row, k: number, lift = 0) => project(k, rowY(row), lift);

interface CubeView {
  key: string;
  value: number;
  row: Row;
  k: number;
  lift: number;
  role: CubeRole | "waiting";
}

const ValueCube = memo(function ValueCube({ c }: { c: CubeView }) {
  const o = offsetOf(c.row, c.k, c.lift);
  const label = String(c.value);
  const fs = label.length > 3 ? 0.26 : label.length > 2 ? 0.32 : 0.42;
  const waiting = c.role === "waiting";
  const role: CubeRole = c.role === "waiting" ? "write" : c.role;
  const dark = ["move", "compare", "found", "over", "read"].includes(role);
  return (
    <g
      className={cn("arr-slide", waiting && "opacity-60")}
      style={{ transform: `translate(${o.x}px, ${o.y}px)` }}
      data-value={c.value}
      data-block={waiting ? "pending" : c.row}
      data-index={waiting ? undefined : c.k}
      data-role={c.role}
    >
      <IsoBlock
        box={CUBE0}
        tone={ARR_TONES[role]}
        rightPattern={role === "plain" ? "iso-cube-hatch" : undefined}
        strokeWidth={role === "plain" ? 1 : 1.4}
        dashed={waiting}
      />
      <text
        transform={faceTextMatrix("left", CUBE0.x + 0.08, CUBE0.y + CUBE0.d, CUBE0.z + 0.26)}
        fontSize={fs}
        fontWeight={700}
        fill={dark ? "#ffffff" : "var(--iso-slab-left)"}
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </text>
    </g>
  );
});

function Slab({
  block,
  row,
  dim,
  testId,
}: {
  block: Block;
  row: Row;
  dim?: boolean;
  testId: string;
}) {
  const y0 = rowY(row);
  const cap = block.cells.length;
  return (
    <g
      className={cn(dim && "iso-dim")}
      data-testid={testId}
      data-capacity={cap}
      data-base={block.base}
    >
      <IsoBlock
        box={{ x: 0, y: y0, z: 0, w: cap + 2 * PAD, d: D, h: H }}
        tone={T_SLAB}
        strokeWidth={1.2}
      />
      {block.cells.map((_, k) => (
        <g key={k} aria-hidden>
          <text
            transform={faceTextMatrix("left", cellX(k) + 0.39, y0 + D, 0.36)}
            fontSize={0.34}
            fontWeight={700}
            fill="#eef0f5"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {k}
          </text>
          <text
            transform={faceTextMatrix("left", cellX(k) + 0.29, y0 + D, 0.1)}
            fontSize={0.18}
            fontWeight={500}
            fill="#eef0f5"
            opacity={0.7}
            style={{ fontFamily: "var(--font-mono)" }}
          >
            @{block.base + k * CELL_BYTES}
          </text>
          <IsoSocket
            box={{ x: cellX(k) + 0.07, y: y0 + PAD + 0.07, z: H, w: 0.86, d: 0.86, h: 0 }}
            stroke="var(--iso-ghost)"
          />
        </g>
      ))}
    </g>
  );
}

interface Props {
  state: DynState;
  testId?: string;
}

/**
 * GrowScene: the list's block (front row) with someone else's memory right
 * after it, and the bigger block allocated elsewhere (back row). Items slide
 * from old cell k to new cell k when copied; the `a` tag moves on swap.
 */
export function GrowScene({ state, testId = "grow-scene" }: Props) {
  const { old, fresh, focus: f } = state;
  const oldCap = old.cells.length;
  const oldW = oldCap + 2 * PAD;
  const foreign: Box = { x: oldW, y: 0, z: 0, w: 1 + PAD, d: D, h: H };
  // reserve room for the biggest block the scene will show (keeps the camera still across steps)
  const freshCap = fresh?.cells.length ?? oldCap * 2;

  const [ref, size] = useElementSize<HTMLDivElement>();
  const narrow = size.width < 560;
  const cam: Camera = useMemo(() => {
    const w = size.width || 800;
    const h = size.height || 520;
    const boxes: Box[] = [
      { x: 0, y: 0, z: 0, w: oldW + 1 + PAD, d: D, h: H + CUBE + HOVER + 0.4 },
      { x: 0, y: rowY("fresh"), z: 0, w: freshCap + 2 * PAD, d: D, h: H + CUBE + 0.4 },
    ];
    return fitCamera(
      boundsOf(boxes),
      w,
      h,
      {
        top: h < 480 ? 40 : 64,
        right: narrow ? 30 : 150,
        bottom: narrow ? 96 : 80,
        left: narrow ? 86 : 96,
      },
      90,
    );
  }, [size.width, size.height, oldW, freshCap, narrow]);

  // where each logical item lives right now
  const seen = new Map<number, number>();
  const keyOf = (v: number) => {
    const n = seen.get(v) ?? 0;
    seen.set(v, n + 1);
    return `${v}#${n}`;
  };
  const cubes: CubeView[] = [];
  const ghosts: { k: number; value: number }[] = [];
  for (let k = 0; k < state.size; k++) {
    const inFresh = fresh?.cells[k] != null;
    const row: Row = inFresh ? "fresh" : "old";
    const value = (inFresh ? fresh!.cells[k] : old.cells[k])!;
    if (inFresh && old.cells[k] != null) ghosts.push({ k, value: old.cells[k]! });
    const live = state.live === row;
    let role: CubeRole = "plain";
    if (live && f.write === k) role = "write";
    else if (f.copy?.to === k && row === "fresh") role = "move";
    else if (row === "fresh" && f.copied?.includes(k) && state.live === "old") role = "moved";
    cubes.push({ key: keyOf(value), value, row, k, lift: 0, role });
  }
  if (state.pending !== undefined) {
    // hovers over the neighbour until there is a cell for it
    cubes.push({
      key: keyOf(state.pending),
      value: state.pending,
      row: "old",
      k: oldCap + 0.5,
      lift: HOVER,
      role: "waiting",
    });
  }
  // painter's order: back row first, then by index
  cubes.sort((a, b) => (a.row === b.row ? a.k - b.k : a.row === "fresh" ? -1 : 1));

  const liveRow: Row = state.live;
  const liveCap = (liveRow === "fresh" ? fresh! : old).cells.length;
  const tagAt = toScreen(cam, 0, rowY(liveRow) + D / 2, H / 2);
  const sizeAt = toScreen(cam, cellX(state.size), rowY(liveRow) + D, 0);
  const capChip = (row: Row) => toScreen(cam, PAD + 0.2, rowY(row) + PAD, H);
  const topOf = (row: Row, k: number) =>
    toScreen(cam, cellX(k) + 0.5, rowY(row) + PAD + 0.5, H + CUBE);
  const freshEnd = toScreen(
    cam,
    (fresh?.cells.length ?? 0) + 2 * PAD,
    rowY("fresh") + D / 2,
    H / 2,
  );
  const oldLeft = toScreen(cam, 0, D / 2, H / 2);
  const foreignTop = toScreen(cam, oldW + 0.5 + PAD / 2, PAD + 0.5, H + CUBE * 0.7);

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid={testId}
      data-live={state.live}
      data-size={state.size}
      data-capacity={liveCap}
    >
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Δυναμικός πίνακας: size ${state.size}, capacity ${liveCap}, μπλοκ στη διεύθυνση ${(liveRow === "fresh" ? fresh! : old).base}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {fresh && (
                <g className="iso-enter" key={fresh.base}>
                  <Slab block={fresh} row="fresh" testId="block-fresh" />
                </g>
              )}
              <Slab block={old} row="old" dim={state.released} testId="block-old" />
              <g data-testid="neighbour" data-overflow={f.overflow ? "true" : undefined}>
                <IsoBlock
                  box={foreign}
                  tone={f.overflow ? ARR_TONES.over : T_FOREIGN}
                  rightPattern="iso-hatch"
                  strokeWidth={f.overflow ? 1.6 : 1}
                  className={cn(!f.overflow && "opacity-70")}
                />
                <IsoBlock
                  box={{ ...CUBE0, x: oldW + 0.15 + (1 - CUBE) / 2, h: CUBE * 0.7 }}
                  tone={T_FOREIGN}
                  rightPattern="iso-hatch"
                  className="opacity-70"
                />
              </g>
              {/* size boundary of the live block */}
              {state.size < liveCap && (
                <polyline
                  points={[
                    project(cellX(state.size), rowY(liveRow) + 0.06, H),
                    project(cellX(state.size), rowY(liveRow) + D - 0.06, H),
                  ]
                    .map((p) => `${p.x},${p.y}`)
                    .join(" ")}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {ghosts.map((g) => (
                <IsoBlock
                  key={`g${g.k}`}
                  box={{ ...CUBE0, x: CUBE0.x + g.k }}
                  tone={T_GHOST}
                  dashed
                  className={cn(state.released ? "opacity-40" : "opacity-80")}
                />
              ))}
              {cubes.map((c) => (
                <ValueCube key={c.key} c={c} />
              ))}
            </g>
          </svg>

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <StageLabel
              x={tagAt.x}
              y={tagAt.y}
              side="left"
              leader={18}
              tone="ink"
              className="font-mono"
              testId="base-tag"
            >
              a → @{(liveRow === "fresh" ? fresh! : old).base}
            </StageLabel>
            {!narrow && (
              <StageLabel
                x={state.released ? oldLeft.x : capChip("old").x}
                y={state.released ? oldLeft.y : capChip("old").y}
                side={state.released ? "left" : "up"}
                leader={state.released ? 18 : HOVER * cam.s + 20}
                shift={state.released ? 0 : -30}
                tone={state.released ? "muted" : "ink"}
                className="text-[12px]"
                testId="old-chip"
              >
                {state.released ? "παλιό μπλοκ · αφέθηκε" : `@${old.base} · capacity ${oldCap}`}
              </StageLabel>
            )}
            {fresh && (!narrow || f.alloc) && (
              <StageLabel
                x={narrow ? freshEnd.x - 30 : freshEnd.x}
                y={narrow ? freshEnd.y - 20 : freshEnd.y}
                side={narrow ? "up" : "right"}
                leader={18}
                tone={f.alloc ? "accent" : "ink"}
                className="text-[12px]"
                testId="fresh-chip"
              >
                {f.alloc ? "νέο μπλοκ · " : ""}@{fresh.base} · capacity {fresh.cells.length}
              </StageLabel>
            )}
            {(!narrow || f.overflow) && (
              <StageLabel
                x={foreignTop.x}
                y={foreignTop.y}
                side="right"
                leader={22}
                tone={f.overflow ? "danger" : "muted"}
                className="text-[12px]"
                testId="neighbour-tag"
              >
                {f.overflow ? `@${old.base + oldCap * CELL_BYTES}: άλλα δεδομένα` : "άλλα δεδομένα"}
              </StageLabel>
            )}
            <StageLabel
              x={sizeAt.x}
              y={sizeAt.y}
              side="down"
              leader={20}
              tone={state.size === liveCap ? "danger" : "accent"}
              className="font-mono text-[12px]"
              testId="size-tag"
            >
              size = {state.size}
              {state.size === liveCap ? " · γεμάτος" : ""}
            </StageLabel>
            {f.copy && fresh && (
              <StageLabel
                x={topOf("fresh", f.copy.to).x}
                y={topOf("fresh", f.copy.to).y}
                side="up"
                leader={26}
                tone="ink"
                className="font-mono"
                testId="copy-chip"
              >
                νέο[{f.copy.to}] ← παλιό[{f.copy.from}]
              </StageLabel>
            )}
            {f.write !== undefined && (
              <StageLabel
                x={topOf(liveRow, f.write).x}
                y={topOf(liveRow, f.write).y}
                side="up"
                leader={26}
                tone="hot"
                className="font-mono"
                testId="write-chip"
              >
                a[{f.write}] ← {(liveRow === "fresh" ? fresh! : old).cells[f.write]}
              </StageLabel>
            )}
          </div>
        </>
      )}
    </div>
  );
}
