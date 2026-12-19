import type { NodeRole } from "@/components/viz/trees/TreeScene";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { Block, KT, ON_SLAB, P, SHEAR, TONES } from "@/components/viz/iso/oblique";
import { OFF_INK, R, T_OFF } from "@/components/viz/iso/shelf";
import { DARK, pts, T_SLAB } from "@/components/viz/linked-lists/floor";

/** distance between two places, block width, depth and height */
export const SHELF_PITCH = 1.36;
const W = 1.14;
const D = 0.84;
export const SHELF_H = 0.66;
/** room for the caption, left of the first place */
export const SHELF_CAPTION = 2.15;
const SLAB = 0.42;
/** from the front edge of the graph's plate to the first shelf, and shelf to shelf */
export const SHELF_FRONT = 2.95;
export const SHELF_GAP = 2.9;
const MONO = { fontFamily: "var(--font-mono)" };
const MOVE = { transition: "transform 0.55s cubic-bezier(0.35, 0.7, 0.3, 1)" };

const toneOf = (role: NodeRole): IsoTone =>
  role === "off" ? T_OFF : TONES[role as keyof typeof TONES];
const inkOf = (role: NodeRole) =>
  role === "off" ? OFF_INK : DARK.includes(role as (typeof DARK)[number]) ? "#ffffff" : "#2b2416";

export interface ShelfItem {
  /** the same id keeps the same block: it slides when its place changes */
  id: string;
  place: number;
  text: string;
  role: NodeRole;
}
export interface ShelfRow {
  id: string;
  caption: string;
  /** places drawn, so the shelf keeps its length while it empties */
  places: number;
  items: ShelfItem[];
  /** text under a place: an index, a node name */
  nameOf?(place: number): string;
  hot?: number;
}

/** One shelf in front of the graph: places with blocks that enter, slide and leave. */
export function GraphShelf({
  shelf: s,
  row,
  placeT,
  narrow,
}: {
  shelf: ShelfRow;
  row: number;
  placeT(j: number): number;
  narrow: boolean;
}) {
  const t0 = placeT(0) - W / 2 - (narrow ? 0.25 : SHELF_CAPTION);
  const t1 = placeT(s.places - 1) + W / 2 + 0.25;
  const edge = D / 2 + 0.18;
  const off = (SHEAR * row) / KT;
  const cap = R(row, t0 + 0.18, 0);
  return (
    <g data-testid={`shelf-${s.id}`} data-items={s.items.map((x) => x.text).join(",")}>
      <Block
        t0={t0 + off}
        t1={t1 + off}
        d0={row - edge}
        d1={row + edge}
        h={SLAB}
        z0={-SLAB}
        tone={T_SLAB}
      />
      {!narrow && (
        <text
          x={cap.x}
          y={cap.y}
          dominantBaseline="central"
          fontSize={0.34}
          fontWeight={700}
          fill="var(--text-2)"
          style={MONO}
        >
          {s.caption}
        </text>
      )}
      {Array.from({ length: s.places }, (_, j) => {
        const t = placeT(j);
        const name = R(row, t, edge, -SLAB / 2);
        const on = s.hot === j;
        return (
          <g key={j}>
            <polygon
              points={pts([
                R(row, t - W / 2, -D / 2),
                R(row, t + W / 2, -D / 2),
                R(row, t + W / 2, D / 2),
                R(row, t - W / 2, D / 2),
              ])}
              fill="none"
              stroke="var(--iso-ghost)"
              strokeDasharray="4 4"
              strokeWidth={1.1}
              vectorEffect="non-scaling-stroke"
            />
            {s.nameOf && (
              <text
                x={name.x}
                y={name.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.34}
                fontWeight={on ? 800 : 600}
                fill={on ? "var(--iso-hot-top)" : ON_SLAB}
                style={MONO}
              >
                {s.nameOf(j)}
              </text>
            )}
          </g>
        );
      })}
      {s.items.map((x) => {
        const p = R(row, placeT(x.place), 0);
        const f = P(0, D / 2, SHELF_H / 2);
        return (
          <g
            key={x.id}
            data-testid={`${s.id}-${x.place}`}
            data-role={x.role}
            data-text={x.text}
            style={{ ...MOVE, transform: `translate(${p.x}px, ${p.y}px)` }}
          >
            <g className="iso-enter">
              <Block
                t0={-W / 2}
                t1={W / 2}
                d0={-D / 2}
                d1={D / 2}
                h={SHELF_H}
                tone={toneOf(x.role)}
                hatch={x.role === "plain"}
              />
              <text
                x={f.x}
                y={f.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={Math.min(0.5, (W * KT - 0.14) / (x.text.length * 0.62))}
                fontWeight={800}
                fill={inkOf(x.role)}
                style={MONO}
              >
                {x.text}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}
