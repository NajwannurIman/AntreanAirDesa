export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
export const easeInOut = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);

/** progress of `f` inside [a,b] */
export const prog = (f: number, a: number, b: number) => clamp((f - a) / Math.max(1e-6, b - a));

/** deterministic pseudo random, 0..1 */
export const rnd = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

/** smooth 0..1 noise along one axis, cheap, deterministic */
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(rnd(i, seed), rnd(i + 1, seed), smoothstep(f));
};

/** a five-part motion: anticipation, action, impact, follow-through, recover */
export type Beat = {
  /** frame the whole motion starts */
  start: number;
  /** frames of anticipation before the main move */
  ant?: number;
  /** frames of the main action */
  act: number;
  /** frames of follow-through / settle */
  follow?: number;
};

/**
 * Returns 0..1 for the "action" portion and negative/over values for
 * anticipation and follow-through, so a caller can shape a single scalar.
 */
export const beat = (f: number, b: Beat) => {
  const ant = b.ant ?? 0;
  const follow = b.follow ?? 0;
  const t = f - b.start;
  if (t < 0) return 0;
  if (t < ant) return -easeInOut(t / Math.max(1, ant)) * 0.35;
  const a = clamp((t - ant) / Math.max(1, b.act));
  if (t - ant < b.act) return easeInOut(a);
  const fo = clamp((t - ant - b.act) / Math.max(1, follow));
  return 1 + Math.sin(fo * Math.PI) * 0.06 * (1 - fo);
};

/** damped wobble that starts at `f0` and fades over `life` frames */
export const spring = (f: number, f0: number, life = 30, amp = 1, freq = 0.55) => {
  const t = f - f0;
  if (t < 0) return 0;
  const d = Math.exp(-t / (life * 0.45));
  return Math.sin(t * freq) * d * amp;
};
