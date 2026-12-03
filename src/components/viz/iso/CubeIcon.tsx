/** Small isometric cube for legends (shape + colour, never colour alone). */
export function CubeIcon({
  top,
  left,
  right,
  dashed,
}: {
  top: string;
  left: string;
  right: string;
  dashed?: boolean;
}) {
  const stroke = {
    stroke: "var(--iso-edge)",
    strokeWidth: 0.8,
    strokeDasharray: dashed ? "1.6 1.4" : undefined,
  };
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <polygon points="8,1.5 14,5 8,8.5 2,5" fill={top} {...stroke} />
      <polygon points="2,5 8,8.5 8,15 2,11.5" fill={left} {...stroke} />
      <polygon points="8,8.5 14,5 14,11.5 8,15" fill={right} {...stroke} />
    </svg>
  );
}

export const CUBE_TONES = {
  built: {
    top: "var(--iso-cube-top)",
    left: "var(--iso-cube-left)",
    right: "var(--iso-cube-right)",
  },
  done: {
    top: "var(--iso-done-top)",
    left: "var(--iso-done-left)",
    right: "var(--iso-done-right)",
  },
  hot: { top: "var(--iso-hot-top)", left: "var(--iso-hot-left)", right: "var(--iso-hot-right)" },
  read: { top: "var(--viz-active)", left: "var(--iso-done-left)", right: "var(--iso-done-right)" },
  ghost: { top: "transparent", left: "transparent", right: "transparent" },
} as const;
