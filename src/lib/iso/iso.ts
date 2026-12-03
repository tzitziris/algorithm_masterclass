/**
 * Isometric projection helpers shared by every 2.5D visualization.
 *
 * World axes (right-handed, z up):
 *   +x  runs toward the screen's lower-right
 *   +y  runs toward the screen's lower-left
 *   +z  runs straight up
 * A point (x, y, z) projects to screen units:
 *   sx = (x − y)·cos30°,  sy = (x + y)·sin30° − z
 * Screen units are later scaled by the camera (see `fitCamera`).
 *
 * Visible faces of an axis-aligned box are the top (z = max), the "left"
 * face (y = max, facing lower-left) and the "right" face (x = max, facing
 * lower-right). Painter's order for boxes separated along one axis: draw the
 * one with the smaller coordinate first.
 */
export const COS30 = Math.cos(Math.PI / 6);
export const SIN30 = 0.5;

export interface Pt {
  x: number;
  y: number;
}

export function project(x: number, y: number, z = 0): Pt {
  return { x: (x - y) * COS30, y: (x + y) * SIN30 - z };
}

export interface Box {
  x: number;
  y: number;
  z: number;
  /** extent along x */
  w: number;
  /** extent along y */
  d: number;
  /** extent along z */
  h: number;
}

const pts = (ps: Pt[]) => ps.map((p) => `${round(p.x)},${round(p.y)}`).join(" ");
const round = (v: number) => Math.round(v * 1000) / 1000;

/** SVG `points` strings for the three visible faces of a box. */
export function boxFaces(b: Box): { top: string; left: string; right: string; outline: string } {
  const { x, y, z, w, d, h } = b;
  const t = z + h;
  // top corners
  const tA = project(x, y, t); // back
  const tB = project(x + w, y, t); // right
  const tC = project(x + w, y + d, t); // front
  const tD = project(x, y + d, t); // left
  // bottom corners that are visible
  const bB = project(x + w, y, z);
  const bC = project(x + w, y + d, z);
  const bD = project(x, y + d, z);
  return {
    top: pts([tA, tB, tC, tD]),
    left: pts([tD, tC, bC, bD]),
    right: pts([tC, tB, bB, bC]),
    outline: pts([tA, tB, bB, bC, bD, tD]),
  };
}

/** Screen-space bounding box of a set of boxes (in projection units). */
export function boundsOf(boxes: Box[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    for (const [cx, cy, cz] of [
      [b.x, b.y, b.z + b.h],
      [b.x + b.w, b.y, b.z + b.h],
      [b.x + b.w, b.y + b.d, b.z + b.h],
      [b.x, b.y + b.d, b.z + b.h],
      [b.x + b.w, b.y, b.z],
      [b.x + b.w, b.y + b.d, b.z],
      [b.x, b.y + b.d, b.z],
    ]) {
      const p = project(cx, cy, cz);
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 1, maxY: 1 };
  return { minX, minY, maxX, maxY };
}

export interface Camera {
  /** pixels per projection unit */
  s: number;
  tx: number;
  ty: number;
}

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Fit projected bounds into a viewport of `width × height` pixels, leaving
 * padding for HTML labels. `maxScale` stops tiny scenes from looking bloated.
 */
export function fitCamera(
  bounds: { minX: number; minY: number; maxX: number; maxY: number },
  width: number,
  height: number,
  pad: Padding,
  maxScale = 80,
): Camera {
  const bw = Math.max(1e-6, bounds.maxX - bounds.minX);
  const bh = Math.max(1e-6, bounds.maxY - bounds.minY);
  const availW = Math.max(10, width - pad.left - pad.right);
  const availH = Math.max(10, height - pad.top - pad.bottom);
  const s = Math.min(maxScale, availW / bw, availH / bh);
  // centre inside the padded area
  const tx = pad.left + (availW - bw * s) / 2 - bounds.minX * s;
  const ty = pad.top + (availH - bh * s) / 2 - bounds.minY * s;
  return { s, tx, ty };
}

/** World point → pixel position under a camera. */
export function toScreen(cam: Camera, x: number, y: number, z = 0): Pt {
  const p = project(x, y, z);
  return { x: p.x * cam.s + cam.tx, y: p.y * cam.s + cam.ty };
}

/**
 * Affine matrix that lays SVG text flat on a box face, so labels look painted
 * on the geometry. `axis` is the world axis the text runs along.
 * Returns an SVG `matrix(a b c d e f)` mapping text-space (u right, v down)
 * onto the face at world point (x, y, z).
 */
export function faceTextMatrix(
  face: "left" | "right" | "top",
  x: number,
  y: number,
  z: number,
): string {
  const o = project(x, y, z);
  // unit vectors of the world axes in screen space
  const ex = { x: COS30, y: SIN30 };
  const ey = { x: -COS30, y: SIN30 };
  const ez = { x: 0, y: -1 };
  let u: Pt;
  let v: Pt;
  if (face === "left") {
    u = ex; // along +x
    v = { x: -ez.x, y: -ez.y }; // text "down" = world −z
  } else if (face === "right") {
    u = { x: -ey.x, y: -ey.y }; // along −y (reads left→right on the right face)
    v = { x: -ez.x, y: -ez.y };
  } else {
    u = ex;
    v = ey;
  }
  return `matrix(${round(u.x)} ${round(u.y)} ${round(v.x)} ${round(v.y)} ${round(o.x)} ${round(o.y)})`;
}
