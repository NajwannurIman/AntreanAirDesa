import { lerp, clamp } from "./math";

export type V3 = [number, number, number];

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export type Cam = {
  pos: V3;
  target: V3;
  /** vertical field of view, degrees */
  fov: number;
};

export type Projected = {
  x: number;
  y: number;
  /** pixels per metre at this depth */
  k: number;
  /** distance along the view axis */
  z: number;
};

export type Proj = {
  cam: Cam;
  focal: number;
  W: number;
  H: number;
  right: V3;
  up: V3;
  forward: V3;
  project(p: V3): Projected | null;
  depth(p: V3): number;
  /** pixels per metre for something at world point p */
  scaleAt(p: V3): number;
};

export const makeProj = (cam: Cam, W: number, H: number): Proj => {
  const forward = norm(sub(cam.target, cam.pos));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const focal = H / 2 / Math.tan(((cam.fov * Math.PI) / 180) / 2);

  const depth = (p: V3) => dot(sub(p, cam.pos), forward);

  return {
    cam,
    focal,
    W,
    H,
    right,
    up,
    forward,
    depth,
    scaleAt: (p: V3) => focal / Math.max(0.05, depth(p)),
    project(p: V3) {
      const d = sub(p, cam.pos);
      const z = dot(d, forward);
      if (z <= 0.08) return null;
      return {
        x: W / 2 + (dot(d, right) / z) * focal,
        y: H / 2 - (dot(d, up) / z) * focal,
        k: focal / z,
        z,
      };
    },
  };
};

export const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({
  pos: lerp3(a.pos, b.pos, t),
  target: lerp3(a.target, b.target, t),
  fov: lerp(a.fov, b.fov, t),
});

/**
 * A camera move between two setups. Kept additive-simple on purpose:
 * every move must be motivated, and the caller names the subject it
 * is pointed at so a shot can never "drift onto" the wrong character.
 */
export type CamMove = { from: Cam; to: Cam };

export const at = (m: CamMove, t: number): Cam =>
  lerpCam(m.from, m.to, clamp(t));

/** a setup described relative to a subject's position, so framing follows blocking */
export const look = (
  pos: V3,
  target: V3,
  fov = 42,
): Cam => ({ pos, target, fov });
