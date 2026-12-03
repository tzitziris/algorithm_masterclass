/**
 * Shared SVG <defs> for isometric scenes: diagonal hatch patterns used on the
 * lit (right) faces. `scale` is the camera scale, so stripes keep a constant
 * on-screen width regardless of zoom.
 */
export function IsoDefs({ scale, id = "iso" }: { scale: number; id?: string }) {
  const k = 1 / Math.max(0.0001, scale);
  return (
    <defs>
      <pattern
        id={`${id}-hatch`}
        patternUnits="userSpaceOnUse"
        width={7 * k}
        height={7 * k}
        patternTransform="rotate(-35)"
      >
        <rect width={2.4 * k} height={7 * k} fill="var(--iso-hatch)" opacity="0.85" />
      </pattern>
      <pattern
        id={`${id}-cube-hatch`}
        patternUnits="userSpaceOnUse"
        width={5 * k}
        height={5 * k}
        patternTransform="rotate(-35)"
      >
        <rect width={1.6 * k} height={5 * k} fill="var(--iso-cube-hatch)" opacity="0.75" />
      </pattern>
      <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow
          dx="0"
          dy="0"
          stdDeviation={3 * k}
          floodColor="var(--accent)"
          floodOpacity="0.55"
        />
      </filter>
    </defs>
  );
}
