"use client";

import { Block, P, TONES } from "@/components/viz/iso/oblique";
import { Frame, OFF_INK, T_OFF } from "@/components/viz/iso/shelf";
import { DARK, T_SLAB } from "@/components/viz/linked-lists/floor";
import type { NodeRole } from "@/components/viz/trees/TreeScene";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";

/** distance of two cells from left to right, and from back to front */
const GT = 1;
const GD = 1.6;
const W = 0.92;
const D = 1.46;
const PLATE = 0.4;
const MONO = { fontFamily: "var(--font-mono)" };
const T_WALL: IsoTone = {
  top: "color-mix(in srgb, var(--text) 42%, var(--surface-2))",
  left: "color-mix(in srgb, var(--text) 58%, var(--surface-2))",
  right: "color-mix(in srgb, var(--text) 30%, var(--surface-2))",
  edge: "var(--iso-edge)",
};
const T_EMPTY: IsoTone = {
  top: "var(--surface-2)",
  left: "var(--iso-ghost)",
  right: "var(--iso-ghost)",
  edge: "var(--iso-edge)",
};

export interface GridCell {
  text: string;
  role: NodeRole | "empty" | "wall";
  /** height of the tile */
  h: number;
}

/**
 * GridScene: a grid of tiles on a plate, seen like the graphs of this
 * section. Walls stand up, found cells carry their distance.
 */
export function GridScene({
  rows,
  cols,
  cellOf,
  label,
  data,
  onCell,
  nameOf,
  testId = "grid-scene",
}: {
  rows: number;
  cols: number;
  cellOf(id: number): GridCell;
  label: string;
  data?: Record<`data-${string}`, string>;
  /** makes the cells buttons */
  onCell?(id: number): void;
  nameOf?(id: number): string;
  testId?: string;
}) {
  const at = (id: number) => ({ t: (id % cols) * GT, d: Math.floor(id / cols) * GD });
  const [t0, t1] = [-W / 2 - 0.3, (cols - 1) * GT + W / 2 + 0.3];
  const [d0, d1] = [-D / 2 - 0.3, (rows - 1) * GD + D / 2 + 0.3];
  return (
    <Frame
      testId={testId}
      data={data}
      label={label}
      bounds={() => ({
        minX: P(t0, d1).x,
        maxX: P(t1, d0).x,
        minY: P(t0, d0, 0.5).y,
        maxY: P(t0, d1, -PLATE).y,
      })}
    >
      {() => (
        <>
          <Block t0={t0} t1={t1} d0={d0} d1={d1} h={PLATE} z0={-PLATE} tone={T_SLAB} />
          {Array.from({ length: rows * cols }, (_, id) => {
            const { t, d } = at(id);
            const c = cellOf(id);
            const p = P(t, d, c.h);
            const tone =
              c.role === "empty"
                ? T_EMPTY
                : c.role === "wall"
                  ? T_WALL
                  : c.role === "off"
                    ? T_OFF
                    : TONES[c.role as keyof typeof TONES];
            const dark = DARK.includes(c.role as (typeof DARK)[number]);
            return (
              <g
                key={id}
                data-testid={`tile-${id}`}
                data-role={c.role}
                data-text={c.text}
                {...(onCell && {
                  role: "button",
                  tabIndex: 0,
                  "aria-label": nameOf?.(id) ?? `κελί ${id}`,
                  className: "cursor-pointer",
                  onClick: () => onCell(id),
                  onKeyDown: (e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    onCell(id);
                  },
                })}
              >
                <Block
                  t0={t - W / 2}
                  t1={t + W / 2}
                  d0={d - D / 2}
                  d1={d + D / 2}
                  h={c.h}
                  tone={tone}
                  hatch={c.role === "wall"}
                />
                <text
                  x={p.x}
                  y={p.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={c.text.length > 2 ? 0.38 : 0.46}
                  fontWeight={800}
                  fill={dark ? "#ffffff" : c.role === "empty" ? OFF_INK : "#2b2416"}
                  style={MONO}
                >
                  {c.text}
                </text>
              </g>
            );
          })}
        </>
      )}
    </Frame>
  );
}
