/**
 * Oblique projection shared by scenes whose main axis must read as a straight
 * line (a text, a queue, a ring laid flat) while boxes keep three visible faces.
 */
import { ARR_TONES, type CubeRole } from "@/components/viz/arrays/ArrayShelf";
import type { IsoTone } from "@/components/viz/iso/IsoBlock";
import { pts } from "@/components/viz/linked-lists/floor";
import type { Pt } from "@/lib/iso/iso";

/**
 * Oblique floor: t runs left → right (so a row reads as a line), d comes
 * toward the viewer and a little to the left, z up. Front, top and right faces
 * of every box are visible.
 */
export const KT = 1.2;
export const SHEAR = 0.42;
export const KD = 0.62;
export const P = (t: number, d: number, z = 0): Pt => ({ x: KT * t - SHEAR * d, y: KD * d - z });

/** deeper blue faces than the shared tone, so white glyphs read in both themes */
export const TONES: Record<CubeRole, IsoTone> = {
  ...ARR_TONES,
  read: {
    ...ARR_TONES.read,
    left: "color-mix(in srgb, var(--viz-active) 80%, #101a40)",
    right: "color-mix(in srgb, var(--viz-active) 62%, #101a40)",
  },
};
/** the slabs' front faces are dark in both themes */
export const ON_SLAB = "#b9c0d2";

/** A box with its front, right and top faces. */
export function Block({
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
