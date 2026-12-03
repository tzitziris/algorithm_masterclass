"use client";

import { memo, useMemo } from "react";
import { IsoBlock, IsoSocket, type IsoTone } from "@/components/viz/iso/IsoBlock";
import { IsoDefs } from "@/components/viz/iso/IsoDefs";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { useElementSize } from "@/hooks/useElementSize";
import type { ArrayState } from "@/lib/algorithms/array-state";
import {
  CUBE,
  cubeBox,
  SLAB_H,
  STRIP_H,
  terraceLayout,
  type ClassKey,
  type SlabLayout,
} from "@/lib/algorithms/big-o/terraces";
import {
  boundsOf,
  boxFaces,
  faceTextMatrix,
  fitCamera,
  toScreen,
  type Box,
  type Camera,
} from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

export interface TerraceRun {
  /** class being executed */
  key: ClassKey;
  /** operations executed so far (cubes lit) */
  done: number;
  /** array snapshot of the trace step (roles, pointers, range) */
  array?: ArrayState;
}

interface Props {
  n: number;
  values: number[];
  focus: ClassKey | null;
  run: TerraceRun | null;
}

const SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
const BUILT: IsoTone = {
  top: "var(--iso-cube-top)",
  left: "var(--iso-cube-left)",
  right: "var(--iso-cube-right)",
  edge: "var(--iso-edge)",
};
const DONE: IsoTone = {
  top: "var(--iso-done-top)",
  left: "var(--iso-done-left)",
  right: "var(--iso-done-right)",
  edge: "var(--iso-edge)",
};
const HOT: IsoTone = {
  top: "var(--iso-hot-top)",
  left: "var(--iso-hot-left)",
  right: "var(--iso-hot-right)",
  edge: "var(--iso-edge)",
};
const PENDING: IsoTone = {
  top: "transparent",
  left: "transparent",
  right: "transparent",
  edge: "var(--iso-ghost)",
};
const CELL: IsoTone = {
  top: "var(--iso-cell-top)",
  left: "var(--iso-cell-side)",
  right: "var(--iso-cell-side)",
  edge: "var(--iso-edge)",
};

const ROLE_TOP: Record<string, string> = {
  active: "var(--viz-active)",
  compare: "var(--viz-compare)",
  done: "var(--viz-done)",
  swap: "var(--viz-swap)",
  visited: "var(--viz-visited)",
};

type CubeState = "built" | "done" | "hot" | "pending";
const TONE: Record<CubeState, IsoTone> = { built: BUILT, done: DONE, hot: HOT, pending: PENDING };

interface CubeGeom {
  k: number;
  key: string;
  box: Box;
}

const Cube = memo(function Cube({
  box,
  state,
  thin,
  delay,
}: {
  box: Box;
  state: CubeState;
  thin: boolean;
  delay: number;
}) {
  return (
    <g className="iso-enter" style={{ animationDelay: `${delay}ms` }}>
      <IsoBlock
        box={box}
        tone={TONE[state]}
        rightPattern={state === "built" ? "iso-cube-hatch" : undefined}
        strokeWidth={thin ? 0.5 : 0.9}
        dashed={state === "pending"}
      />
    </g>
  );
});

function SlabView({
  slab,
  cubes,
  sockets,
  dim,
  focused,
  run,
  thin,
}: {
  slab: SlabLayout;
  cubes: CubeGeom[];
  sockets: Box[];
  dim: boolean;
  focused: boolean;
  run: TerraceRun | null;
  thin: boolean;
}) {
  const b = slab.box;
  const running = run && run.key === slab.info.key ? run : null;
  const stateOf = (k: number): CubeState => {
    if (!running) return "built";
    if (k < running.done - 1) return "done";
    if (k === running.done - 1) return "hot";
    return "pending";
  };
  return (
    <g className={dim ? "iso-dim" : "iso-undim"} data-slab={slab.info.key}>
      <IsoBlock box={b} tone={SLAB} rightPattern="iso-hatch" strokeWidth={thin ? 0.8 : 1.2} />
      {focused && (
        <polygon
          points={boxFaces(b).outline}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.5}
          vectorEffect="non-scaling-stroke"
          filter="url(#iso-glow)"
        />
      )}
      {/* class name painted on the slab's front face */}
      <text
        transform={faceTextMatrix("left", b.x + 0.22, b.y + b.d, SLAB_H * 0.27)}
        fontSize={Math.min(0.42, b.w / 4.2)}
        fontWeight={700}
        fill={focused ? "var(--iso-hot-top)" : "var(--iso-slab-top)"}
        style={{ fontFamily: "var(--font-mono)" }}
        aria-hidden
      >
        {slab.info.big}
      </text>
      {sockets.map((s, i) => (
        <IsoSocket key={i} box={s} stroke="var(--iso-ghost)" />
      ))}
      {cubes.map((c) => (
        <Cube
          key={c.key}
          box={c.box}
          state={stateOf(c.k)}
          thin={thin}
          delay={Math.min(c.k * 6, 360)}
        />
      ))}
    </g>
  );
}

const PLURAL = (k: number) => (k === 1 ? "βήμα" : "βήματα");

/**
 * The Big-O terraces: one slab per growth class, one cube per operation the
 * real implementation performs (worst case), and the input array in front.
 * Geometry lives in world units inside a camera group that is re-fitted to
 * the stage size; labels are HTML overlays positioned with the same camera.
 */
export function ComplexityTerraces({ n, values, focus, run }: Props) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const layout = useMemo(() => terraceLayout(n), [n]);

  const geom = useMemo(
    () =>
      layout.slabs.map((slab) => {
        const cubes: CubeGeom[] = slab.cells
          .map((cell, k) => ({ k, key: `${cell.col}:${cell.row}`, box: cubeBox(slab, cell) }))
          // painter's order: back (small x+y) to front
          .sort((p, q) => p.box.x + p.box.y - (q.box.x + q.box.y));
        const taken = new Set(slab.cells.map((c) => `${c.col}:${c.row}`));
        const sockets: Box[] = [];
        if (slab.info.key === "pairs") {
          for (let r = 0; r < slab.rows; r++)
            for (let c = 0; c < slab.cols; c++)
              if (!taken.has(`${c}:${r}`)) sockets.push(cubeBox(slab, { col: c, row: r }));
        }
        return { slab, cubes, sockets };
      }),
    [layout],
  );

  const cam: Camera = useMemo(() => {
    const boxes = [...layout.slabs.map((s) => ({ ...s.box, h: SLAB_H + CUBE })), ...layout.strip];
    const w = size.width || 800;
    const h = size.height || 560;
    const narrow = w < 560;
    return fitCamera(
      boundsOf(boxes),
      w,
      h,
      {
        top: narrow ? 112 : 112,
        right: narrow ? 64 : 96,
        bottom: narrow ? 74 : 66,
        left: narrow ? 12 : 24,
      },
      64,
    );
  }, [layout, size.width, size.height]);

  const thin = cam.s < 20;
  const showValues = cam.s * 0.88 >= 15;
  const pairs = layout.slabs.find((s) => s.info.key === "pairs")!;
  // Labels above the big slab: chips sit in the free band under the toolbar.
  const CHIP_TOP = 74;
  const upLeader = (y: number) => Math.max(24, y - CHIP_TOP - 26);
  const nAnchor = toScreen(
    cam,
    pairs.box.x + pairs.box.w * 0.18,
    pairs.box.y + pairs.box.d * 0.3,
    SLAB_H,
  );
  const pairsAnchor = toScreen(
    cam,
    pairs.box.x + pairs.box.w * 0.82,
    pairs.box.y + pairs.box.d * 0.45,
    SLAB_H,
  );
  // keep the "n = …" chip clear of the O(n²) chip (≈ 68px and ≈ 140px wide)
  const chipGap = pairsAnchor.x - 70 - (nAnchor.x + 36);
  const nShift = chipGap < 10 ? chipGap - 10 : 0;
  const arr = run?.array;
  const range = arr?.range;

  const summary = layout.slabs
    .slice()
    .reverse()
    .map((s) => `${s.info.big}: ${s.ops} ${PLURAL(s.ops)}`)
    .join(", ");

  return (
    <div ref={ref} className="absolute inset-0" data-testid="terraces" data-n={n}>
      {size.width > 0 && (
        <>
          <svg
            width={size.width}
            height={size.height}
            className="absolute inset-0"
            role="img"
            aria-label={`Για n = ${n}: ${summary}.`}
          >
            <IsoDefs scale={cam.s} />
            <g
              className="iso-cam"
              style={{ transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.s})` }}
            >
              {geom.map(({ slab, cubes, sockets }) => (
                <SlabView
                  key={slab.info.key}
                  slab={slab}
                  cubes={cubes}
                  sockets={sockets}
                  dim={focus !== null && focus !== slab.info.key}
                  focused={focus === slab.info.key}
                  run={run}
                  thin={thin}
                />
              ))}
              {/* input array a[0..n-1] as flat memory cells */}
              <g data-strip>
                {layout.strip.map((b, i) => {
                  const role = arr?.roles[i];
                  const out = range && (i < range[0] || i > range[1]);
                  return (
                    <g
                      key={i}
                      className={cn("iso-enter", out ? "iso-dim" : "iso-undim")}
                      style={{ animationDelay: `${Math.min(i * 10, 300)}ms` }}
                    >
                      <IsoBlock
                        box={b}
                        tone={role && ROLE_TOP[role] ? { ...CELL, top: ROLE_TOP[role] } : CELL}
                        strokeWidth={thin ? 0.5 : 0.9}
                      />
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>

          {/* ---- HTML labels (constant size at any zoom) ---- */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <StageLabel
              x={nAnchor.x}
              y={nAnchor.y}
              side="up"
              leader={upLeader(nAnchor.y)}
              shift={nShift}
              tone="accent"
              testId="n-chip"
            >
              <span className="tabular font-semibold">n = {n}</span>
            </StageLabel>

            {layout.slabs.map((s) => {
              // O(1): above its cube (free space). O(n²): above the slab, next to "n".
              // O(log n), O(n): on their right face.
              const up = s.info.key === "first" || s.info.key === "pairs";
              const a =
                s.info.key === "first"
                  ? toScreen(cam, s.box.x + s.box.w / 2, s.box.y + s.box.d / 2, SLAB_H + CUBE)
                  : s.info.key === "pairs"
                    ? pairsAnchor
                    : toScreen(cam, s.box.x + s.box.w, s.box.y + s.box.d / 2, SLAB_H / 2);
              const running = run && run.key === s.info.key ? run : null;
              const isFocus = focus === s.info.key;
              return (
                <StageLabel
                  key={s.info.key}
                  x={a.x}
                  y={a.y}
                  side={up ? "up" : "right"}
                  leader={s.info.key === "pairs" ? upLeader(a.y) : s.info.key === "first" ? 34 : 22}
                  tone={isFocus ? "accent" : "ink"}
                  dim={focus !== null && !isFocus}
                  testId={`chip-${s.info.key}`}
                >
                  <span className="mr-1.5 font-mono text-[11.5px] opacity-75">{s.info.big}</span>
                  <span className="tabular font-semibold">
                    {running ? `${running.done} / ${s.ops}` : s.ops}
                  </span>{" "}
                  {PLURAL(s.ops)}
                </StageLabel>
              );
            })}

            {/* array label + values + pointers */}
            {layout.strip.length > 0 &&
              (() => {
                const last = layout.strip[layout.strip.length - 1];
                const a = toScreen(cam, last.x + last.w, last.y + last.d / 2, STRIP_H / 2);
                return (
                  <StageLabel
                    x={a.x}
                    y={a.y}
                    side="right"
                    leader={16}
                    tone="muted"
                    className="text-[12px]"
                    testId="strip-label"
                  >
                    είσοδος <span className="font-mono">a</span>, n = {n}
                  </StageLabel>
                );
              })()}
            {showValues &&
              layout.strip.map((b, i) => {
                const p = toScreen(cam, b.x + b.w / 2, b.y + b.d / 2, STRIP_H);
                return (
                  <span
                    key={i}
                    className={cn(
                      "iso-follow tabular text-text absolute top-0 left-0 font-mono font-semibold",
                      cam.s < 22 ? "text-[9.5px]" : "text-[11px]",
                    )}
                    style={{ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)` }}
                  >
                    {values[i]}
                  </span>
                );
              })}
            {arr?.pointers.map((ptr, pi) => {
              const b = layout.strip[ptr.index];
              if (!b) return null;
              const p = toScreen(cam, b.x + b.w / 2, b.y + b.d, 0);
              return (
                <StageLabel
                  key={ptr.name}
                  x={p.x}
                  y={p.y}
                  side="down"
                  leader={14 + pi * 22}
                  tone="hot"
                  className="px-1.5 py-0.5 font-mono text-[12px]"
                  testId={`ptr-${ptr.name}`}
                >
                  {ptr.name}
                </StageLabel>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
