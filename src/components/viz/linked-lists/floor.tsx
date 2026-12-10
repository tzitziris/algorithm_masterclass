"use client";

/**
 * Shared pieces of the linked-list scenes: the 45° floor projection, boxes
 * with screen-aligned front faces, and the heap strip that shows where each
 * node really lives.
 */
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { StageLabel } from "@/components/viz/iso/StageLabel";
import { hex } from "@/lib/algorithms/linked-lists/list";
import { project, type Pt } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

const S2 = Math.SQRT2;
/** t runs left → right on screen, d toward the viewer, z up */
export const P = (t: number, d: number, z = 0): Pt => project((t + d) / S2, (-t + d) / S2, z);
export const pts = (ps: Pt[]) => ps.map((p) => `${p.x},${p.y}`).join(" ");

/** Catmull–Rom through the points, sampled. */
export function spline(ps: [number, number, number][], per = 6): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < ps.length - 1; i++) {
    const p0 = ps[Math.max(0, i - 1)];
    const p1 = ps[i];
    const p2 = ps[i + 1];
    const p3 = ps[Math.min(ps.length - 1, i + 2)];
    for (let q = 0; q < per; q++) {
      const u = q / per;
      const c = (k: number) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * u +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
      out.push(P(c(0), c(1), c(2)));
    }
  }
  const e = ps[ps.length - 1];
  out.push(P(e[0], e[1], e[2]));
  return out;
}

/** heap strip geometry */
export const SLOT = 1.35;
export const MW = 0.85;
export const MH = 0.45;
export const FLOOR_H = 0.22;

export const T_PTR: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-cube-left)",
  right: "var(--iso-cube-right)",
  edge: "var(--iso-edge)",
};
export const T_OTHER: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-ghost)",
  right: "var(--iso-ghost)",
  edge: "var(--iso-edge)",
};
export const T_SLAB: IsoTone = {
  top: "var(--iso-slab-top)",
  left: "var(--iso-slab-left)",
  right: "var(--iso-slab-right)",
  edge: "var(--iso-edge)",
};
export const DARK: CubeRole[] = ["move", "compare", "found", "over", "read"];

export interface MemoryLayout {
  base: number;
  step: number;
  slots: number;
  /** addresses holding unrelated data */
  other: number[];
}

/** A box on the 45° floor: front face + top face (the visible ones). */
export function Block({
  t0,
  t1,
  d0,
  d1,
  h,
  tone,
  z0 = 0,
  dashed,
  strokeWidth = 1.3,
}: {
  t0: number;
  t1: number;
  d0: number;
  d1: number;
  h: number;
  tone: IsoTone;
  z0?: number;
  dashed?: boolean;
  strokeWidth?: number;
}) {
  const stroke = {
    stroke: tone.edge ?? "var(--iso-edge)",
    strokeWidth,
    vectorEffect: "non-scaling-stroke" as const,
    strokeLinejoin: "round" as const,
    strokeDasharray: dashed ? "4 3" : undefined,
  };
  return (
    <>
      <polygon
        points={pts([P(t0, d1, z0), P(t1, d1, z0), P(t1, d1, z0 + h), P(t0, d1, z0 + h)])}
        fill={tone.left}
        {...stroke}
      />
      <polygon
        points={pts([P(t0, d0, z0 + h), P(t1, d0, z0 + h), P(t1, d1, z0 + h), P(t0, d1, z0 + h)])}
        fill={tone.top}
        {...stroke}
      />
    </>
  );
}

interface HeapNode {
  id: string;
  v: number;
  addr: number;
}

/** The heap strip (SVG, inside the camera group): one slot per address. */
export function HeapSlots({
  memory,
  t0: memT0,
  d: MD,
  nodes,
  roleOf,
  dim,
}: {
  memory: MemoryLayout;
  t0: number;
  d: number;
  nodes: HeapNode[];
  roleOf(id: string): CubeRole;
  dim?: string;
}) {
  const memW = memory.slots * SLOT;
  const addrNode = new Map(nodes.map((n) => [n.addr, n]));
  return (
    <>
      <Block
        t0={memT0 - 0.3}
        t1={memT0 + memW + 0.3}
        d0={MD - 0.3}
        d1={MD + SLOT + 0.3}
        h={FLOOR_H}
        z0={-FLOOR_H}
        tone={T_SLAB}
      />
      {Array.from({ length: memory.slots }, (_, i) => {
        const addr = memory.base + i * memory.step;
        const n = addrNode.get(addr);
        const t0 = memT0 + i * SLOT + (SLOT - MW) / 2;
        const d0 = MD + (SLOT - MW) / 2;
        const c = P(t0 + MW / 2, d0 + MW, MH / 2);
        if (n) {
          const role = roleOf(n.id);
          return (
            <g
              key={`m${addr}`}
              data-slot={hex(addr)}
              data-holds={n.v}
              className={cn(n.id === dim && "opacity-60")}
            >
              <Block t0={t0} t1={t0 + MW} d0={d0} d1={d0 + MW} h={MH} tone={ARR_TONES[role]} />
              <text
                x={c.x}
                y={c.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.3}
                fontWeight={700}
                fill={DARK.includes(role) ? "#ffffff" : "#3a2a00"}
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {n.v}
              </text>
            </g>
          );
        }
        if (memory.other.includes(addr))
          return (
            <g key={`m${addr}`} data-slot={hex(addr)} data-holds="other">
              <Block t0={t0} t1={t0 + MW} d0={d0} d1={d0 + MW} h={MH} tone={T_OTHER} />
              <text
                x={c.x}
                y={c.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.26}
                fill="var(--surface)"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                ···
              </text>
            </g>
          );
        return (
          <polygon
            key={`m${addr}`}
            data-slot={hex(addr)}
            data-holds=""
            points={pts([
              P(t0, d0, 0),
              P(t0 + MW, d0, 0),
              P(t0 + MW, d0 + MW, 0),
              P(t0, d0 + MW, 0),
            ])}
            fill="none"
            stroke="var(--iso-ghost)"
            strokeDasharray="3 3"
            strokeWidth={1.2}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </>
  );
}

/** Heap address labels and the "μνήμη (heap)" chip (HTML overlay). */
export function HeapLabels({
  memory,
  t0: memT0,
  d: MD,
  toS,
  narrow,
  below,
}: {
  memory: MemoryLayout;
  t0: number;
  d: number;
  toS(p: Pt): { x: number; y: number };
  narrow: boolean;
  /** put the "μνήμη (heap)" caption under the addresses instead of on the left */
  below?: boolean;
}) {
  const at = toS(P(memT0 - 0.3, MD + SLOT / 2, -FLOOR_H / 2));
  const under = toS(P(memT0 - 0.3, MD + SLOT + 0.3, -FLOOR_H));
  return (
    <>
      {Array.from({ length: memory.slots }, (_, i) => {
        const addr = memory.base + i * memory.step;
        const p = toS(P(memT0 + i * SLOT + SLOT / 2, MD + SLOT + 0.3, -FLOOR_H));
        return (
          <div
            key={`ma${addr}`}
            className="text-muted absolute font-mono text-[10.5px] whitespace-nowrap"
            style={{ left: p.x, top: p.y + 2, transform: "translateX(-50%)" }}
          >
            {narrow ? hex(addr).slice(2) : hex(addr)}
          </div>
        );
      })}
      {below && (
        <div
          className="text-muted absolute text-[11.5px] whitespace-nowrap"
          style={{ left: under.x, top: under.y + 20 }}
        >
          μνήμη (heap)
        </div>
      )}
      {!narrow && !below && (
        <StageLabel
          x={at.x}
          y={at.y}
          side="left"
          leader={12}
          tone="muted"
          className="text-[11.5px]"
        >
          μνήμη (heap)
        </StageLabel>
      )}
    </>
  );
}
