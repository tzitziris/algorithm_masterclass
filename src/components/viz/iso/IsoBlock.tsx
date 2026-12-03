import { memo } from "react";
import { boxFaces, type Box } from "@/lib/iso/iso";
import { cn } from "@/lib/utils";

export interface IsoTone {
  top: string;
  left: string;
  right: string;
  /** Edge stroke colour; omit for no outline. */
  edge?: string;
}

interface Props {
  box: Box;
  tone: IsoTone;
  /** Optional pattern (e.g. hatch) painted over the right face. */
  rightPattern?: string;
  className?: string;
  /** Stroke width in screen pixels (non-scaling). */
  strokeWidth?: number;
  dashed?: boolean;
  title?: string;
}

/**
 * IsometricBlock: an axis-aligned 3D box drawn as three SVG polygons.
 * Geometry is in world units; place it inside a camera-scaled <g>.
 * Strokes use `vector-effect: non-scaling-stroke` so they stay crisp at any zoom.
 */
export const IsoBlock = memo(function IsoBlock({
  box,
  tone,
  rightPattern,
  className,
  strokeWidth = 1,
  dashed,
  title,
}: Props) {
  const f = boxFaces(box);
  const stroke = tone.edge
    ? {
        stroke: tone.edge,
        strokeWidth,
        strokeLinejoin: "round" as const,
        vectorEffect: "non-scaling-stroke" as const,
        strokeDasharray: dashed ? "3 3" : undefined,
      }
    : {};
  return (
    <g className={cn(className)}>
      {title && <title>{title}</title>}
      <polygon className="iso-face" points={f.left} fill={tone.left} {...stroke} />
      <polygon className="iso-face" points={f.right} fill={tone.right} {...stroke} />
      {rightPattern && (
        <polygon
          points={f.right}
          fill={`url(#${rightPattern})`}
          style={{ pointerEvents: "none" }}
        />
      )}
      <polygon className="iso-face" points={f.top} fill={tone.top} {...stroke} />
    </g>
  );
});

/** Flat outline of a box footprint (e.g. an empty socket on a slab). */
export function IsoSocket({
  box,
  stroke,
  className,
}: {
  box: Box;
  stroke: string;
  className?: string;
}) {
  const f = boxFaces({ ...box, h: 0 });
  return (
    <polygon
      points={f.top}
      fill="none"
      stroke={stroke}
      strokeWidth={1}
      strokeDasharray="2 2.5"
      vectorEffect="non-scaling-stroke"
      className={className}
    />
  );
}
