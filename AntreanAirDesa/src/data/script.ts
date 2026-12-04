import { Spec } from "../lib/character";
import { Cam, V3 } from "../lib/camera";
import { clamp, smoothstep } from "../lib/math";

export const FPS = 30;
export const DURATION = 1800;

/* ------------------------------- the cast ------------------------------- */

export const CAST: Record<string, Spec> = {
  bima: { shirt: "#4f7f6a", pants: "#3b4a5a", skin: "#d9a86f", hair: "#2f2a2a", h: 1.66, build: "slim", seed: 11 },
  sari: { shirt: "#c96a5a", pants: "#7d4b6b", skin: "#e0b483", veil: "#e2b04a", apron: "#8c5f7a", h: 1.58, build: "normal", seed: 17 },
  darman: { shirt: "#5b6f9a", pants: "#3c4a63", skin: "#d8a06a", peci: "#2f2b3a", mustache: true, h: 1.74, build: "round", seed: 23 },
  toto: { shirt: "#d8973f", pants: "#4a5b6b", skin: "#cf9a63", hair: "#332a22", cap: "#3f6f8f", h: 1.7, build: "normal", seed: 29 },
  warga1: { shirt: "#7a9bbf", pants: "#4b4f5a", skin: "#d3a273", hair: "#3a2f28", h: 1.62, build: "stocky", seed: 31 },
  warga2: { shirt: "#9a7fbf", pants: "#4b4f5a", skin: "#e2b58a", veil: "#7f9fbf", h: 1.55, build: "normal", seed: 37 },
  warga3: { shirt: "#8fa86a", pants: "#4b4f5a", skin: "#c79263", hair: "#2b2622", h: 1.68, build: "normal", seed: 41 },
  warga4: { shirt: "#c9a06a", pants: "#4b4f5a", skin: "#d8a06a", hair: "#3a2f28", cap: "#8f5f4f", h: 1.64, build: "stocky", seed: 43 },
};

/* ------------------------------- blocking ------------------------------- */

export const B = {
  /** the five people in the line, front of the line first */
  queueX: [3.0, 2.1, 1.2, 0.3, -0.6],
  queueZ: -5.2,
  queueCast: ["warga3", "warga1", "sari", "warga2", "warga4"] as const,
  bima0: [-1.6, -4.0] as [number, number],
  bima1: [-0.2, -4.55] as [number, number],
  darmanZ: -5.95,
  drumRest: [2.6, -6.25] as [number, number],
  tap: [3.2, -6.6] as [number, number],
  joint: [1.6, -6.6] as [number, number],
  valve: [0.2, -6.6] as [number, number],
  totoStart: [-6.5, -6.05] as [number, number],
  totoWork: [0.2, -6.05] as [number, number],
};

/** where Pak Darman is, by frame, in Part 1 */
const darmanPath1: Array<[number, number, number]> = [
  [0, -10.5, -7.4],
  [300, -8.4, -6.6],
  [430, -6.2, -6.15],
  [600, -4.6, -5.95],
  [700, -2.2, -5.95],
  [800, 0.4, -5.95],
  [880, 1.9, -5.95],
  [980, 2.6, -5.95],
];

const samplePath = (path: Array<[number, number, number]>, f: number) => {
  if (f <= path[0][0]) return [path[0][1], path[0][2]] as [number, number];
  for (let i = 0; i < path.length - 1; i++) {
    const [f0, x0, z0] = path[i];
    const [f1, x1, z1] = path[i + 1];
    if (f <= f1) {
      const t = smoothstep((f - f0) / Math.max(1, f1 - f0));
      return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t] as [number, number];
    }
  }
  const last = path[path.length - 1];
  return [last[1], last[2]] as [number, number];
};

export const darman1 = (f: number) => samplePath(darmanPath1, f);

/* ------------------------------- the script ------------------------------- */

export type Line = {
  part: 1 | 2;
  id: string;
  who: keyof typeof CAST;
  from: number;
  to: number;
  text: string;
};

export const LINES: Line[] = [
  // ---- Part 1 ----
  { part: 1, id: "p1l1", who: "sari", from: 70, to: 178, text: "Dua jam kami menunggu, airnya kecil sekali." },
  { part: 1, id: "p1l2", who: "bima", from: 196, to: 290, text: "Sabar, Bu. Giliran kita sebentar lagi." },
  { part: 1, id: "p1l3", who: "warga1", from: 348, to: 430, text: "Eh, Pak Darman datang." },
  { part: 1, id: "p1l4", who: "darman", from: 456, to: 566, text: "Minggir! Saya tidak punya waktu seharian." },
  { part: 1, id: "p1l5", who: "sari", from: 646, to: 748, text: "Eh! Antre dong, Pak. Semua juga menunggu." },
  { part: 1, id: "p1l6", who: "darman", from: 762, to: 866, text: "Tong saya besar. Tempat saya paling depan." },
  { part: 1, id: "p1l7", who: "warga2", from: 884, to: 948, text: "Tidak boleh begitu, Pak!" },
  { part: 1, id: "p1l8", who: "bima", from: 996, to: 1104, text: "Pak, tongnya menyenggol sambungan pipa." },
  { part: 1, id: "p1l9", who: "darman", from: 1120, to: 1218, text: "Ah, pipanya memang sudah tua." },
  { part: 1, id: "p1l10", who: "sari", from: 1232, to: 1310, text: "Lihat! Pipa itu bergeser." },
  { part: 1, id: "p1l11", who: "warga1", from: 1348, to: 1414, text: "Airnya mengecil!" },
  { part: 1, id: "p1l12", who: "sari", from: 1444, to: 1524, text: "Berhenti... airnya berhenti." },
  { part: 1, id: "p1l13", who: "darman", from: 1544, to: 1634, text: "Sudah, sudah! Bukan urusan saya." },
  { part: 1, id: "p1l14", who: "bima", from: 1646, to: 1742, text: "Sambungannya lepas. Jangan putar katupnya." },
  { part: 1, id: "p1l15", who: "darman", from: 1754, to: 1800, text: "Paling cuma angin." },

  // ---- Part 2 ----
  { part: 2, id: "p2l1", who: "toto", from: 36, to: 144, text: "Tenang. Saya periksa dulu. Jangan sentuh katupnya." },
  { part: 2, id: "p2l2", who: "warga1", from: 162, to: 232, text: "Akhirnya, tukangnya datang." },
  { part: 2, id: "p2l3", who: "toto", from: 356, to: 462, text: "Katupnya berat. Ada yang menahan di dalam." },
  { part: 2, id: "p2l4", who: "bima", from: 486, to: 574, text: "Tekanan di dalamnya naik, Kang." },
  { part: 2, id: "p2l5", who: "toto", from: 600, to: 646, text: "Hmm." },
  { part: 2, id: "p2l6", who: "darman", from: 684, to: 776, text: "Cepat sedikit! Saya juga butuh air." },
  { part: 2, id: "p2l7", who: "sari", from: 802, to: 876, text: "Jangan mendekat, Pak Darman!" },
  { part: 2, id: "p2l8", who: "warga1", from: 898, to: 956, text: "Pak, mundur!" },
  { part: 2, id: "p2l9", who: "toto", from: 996, to: 1080, text: "Pipanya bergetar. Ini tidak bagus." },
  { part: 2, id: "p2l10", who: "bima", from: 1100, to: 1182, text: "Semua mundur dari pipa." },
  { part: 2, id: "p2l11", who: "toto", from: 1218, to: 1302, text: "Awas! Pipa ini mau pecah!" },
  { part: 2, id: "p2l12", who: "darman", from: 1312, to: 1352, text: "Ah, paling cuma—" },
  { part: 2, id: "p2l13", who: "warga2", from: 1416, to: 1472, text: "Pak Darman!" },
  { part: 2, id: "p2l14", who: "sari", from: 1600, to: 1668, text: "Emberku... penuh!" },
  { part: 2, id: "p2l15", who: "warga1", from: 1676, to: 1722, text: "Punyaku juga!" },
  { part: 2, id: "p2l16", who: "bima", from: 1730, to: 1800, text: "Katanya mau paling duluan, Pak?" },
];

export const linesOf = (part: 1 | 2) => LINES.filter((l) => l.part === part);

/** who is speaking at this frame (for lip-sync and mouth shapes) */
export const speakerAt = (part: 1 | 2, f: number): string | null => {
  const l = LINES.find((x) => x.part === part && f >= x.from - 2 && f <= x.to + 2);
  return l ? l.who : null;
};

/* ------------------------------- sound cues ------------------------------- */

export type Cue = { part: 1 | 2; frame: number; sfx: string; volume?: number; note?: string };

export const CUES: Cue[] = [
  { part: 1, frame: 0, sfx: "crowd", volume: 0.45, note: "village air, birds" },
  { part: 1, frame: 1046, sfx: "thud", volume: 0.85, note: "drum hits the pipe" },
  { part: 1, frame: 1060, sfx: "creak", volume: 0.7, note: "joint shifts" },
  { part: 1, frame: 1290, sfx: "creak", volume: 0.45 },
  { part: 1, frame: 1400, sfx: "sputter", volume: 0.6, note: "water thins out" },
  { part: 2, frame: 380, sfx: "valve", volume: 0.8, note: "Kang Toto turns the valve" },
  { part: 2, frame: 520, sfx: "creak", volume: 0.6 },
  { part: 2, frame: 700, sfx: "rumble", volume: 0.7, note: "pipe starts to shake" },
  { part: 2, frame: 1320, sfx: "burst", volume: 1, note: "the joint lets go" },
  { part: 2, frame: 1330, sfx: "gasp", volume: 0.8 },
  { part: 2, frame: 1462, sfx: "thud", volume: 0.9, note: "Darman lands" },
  { part: 2, frame: 1470, sfx: "splash", volume: 0.85 },
  { part: 2, frame: 1700, sfx: "ding", volume: 0.5, note: "punchline sparkle" },
];

/* ------------------------------- tap flow ------------------------------- */

/** how much water is coming out of the tap, 0..1 */
export const flowAt = (part: 1 | 2, f: number): number => {
  if (part === 1) {
    if (f < 60) return 0.62;
    if (f < 1200) return 0.62;
    if (f < 1400) return 0.62 - smoothstep((f - 1200) / 200) * 0.34;
    if (f < 1470) return 0.28 * (1 - smoothstep((f - 1400) / 70));
    return 0;
  }
  if (f < 430) return 0;
  if (f < 560) return smoothstep((f - 430) / 130) * 0.5;
  if (f < 1320) return 0.5 - smoothstep((f - 560) / 760) * 0.5;
  return 0;
};

/** 0..1, how violently the pipe is shaking */
export const shakeAt = (part: 1 | 2, f: number): number => {
  if (part === 1) {
    if (f < 1040) return 0;
    return Math.max(0, 1 - (f - 1040) / 260);
  }
  if (f < 560) return 0.05;
  if (f < 1320) return 0.08 + smoothstep((f - 560) / 760) * 0.9;
  return Math.max(0, 1 - (f - 1320) / 40);
};

/** music level, ducked under every spoken line */
export const musicVolume = (part: 1 | 2, f: number, base = 0.5): number => {
  let duck = 0;
  for (const l of LINES) {
    if (l.part !== part) continue;
    const d =
      smoothstep((f - (l.from - 10)) / 14) * (1 - smoothstep((f - l.to - 4) / 14));
    duck = Math.max(duck, clamp(d));
  }
  return base * (1 - 0.66 * duck);
};

/* ------------------------------- camera helpers ------------------------------- */

/**
 * `lift` raises the aim point above the subject. In a 9:16 frame this pushes
 * the action down into the lower two thirds instead of leaving it floating
 * mid-frame over an empty foreground.
 */
export const camAt = (
  subject: V3,
  dist: number,
  az: number,
  h: number,
  fov = 42,
  lift = 0.9,
): Cam => {
  const a = (az * Math.PI) / 180;
  return {
    pos: [subject[0] + Math.sin(a) * dist, h, subject[2] + Math.cos(a) * dist],
    target: [subject[0], subject[1] + lift, subject[2]],
    fov,
  };
};

export type Shot = {
  from: number;
  to: number;
  a: Cam;
  b: Cam;
  ease?: (t: number) => number;
};

const eio = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const SHOT_EASE = eio;

export const pushIn = (subject: V3, d0: number, d1: number, az: number, h0: number, h1: number, fov = 42): [Cam, Cam] => [
  camAt(subject, d0, az, h0, fov),
  camAt(subject, d1, az, h1, fov),
];
