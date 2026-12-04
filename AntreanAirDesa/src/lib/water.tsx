import React from "react";
import { clamp, rnd } from "./math";
import { INK, P2 } from "./crayon";

const BLUE = "#6fc0e0";
const BLUE_D = "#3f9cc4";
const FOAM = "#e8f8ff";

/**
 * A column of water, drawn as a hand-scribbled ribbon with droplets.
 * y = 0 is the nozzle; the jet grows upward toward +y.
 */
export const Jet: React.FC<{
  /** seconds, drives the wobble and droplet travel */
  t: number;
  /** 0..1 */
  power: number;
  height?: number;
  width?: number;
  seed?: number;
  spray?: number;
  /** droplets falling back down inside the column */
  drizzle?: number;
}> = ({ t, power, height = 3.4, width = 0.26, seed = 1, spray = 0.5, drizzle = 1 }) => {
  const p = clamp(power);
  if (p < 0.02) return null;
  const Hh = height * p;
  const n = 9;
  const left: P2[] = [];
  const right: P2[] = [];

  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const y = Hh * f;
    const w = width * (0.5 + f * 1.5) * (1 + Math.sin(t * 11 + f * 6 + seed) * 0.12);
    const cx =
      Math.sin(t * 5.1 + f * 4 + seed) * 0.1 * f +
      Math.sin(t * 2.3 + seed * 2) * 0.05 * f;
    left.push([cx - w / 2, y]);
    right.push([cx + w / 2, y]);
  }

  const body = [...left, ...[...right].reverse()];
  const d =
    "M" + body.map((q) => `${q[0].toFixed(3)} ${q[1].toFixed(3)}`).join(" L") + " Z";

  const drops: React.ReactNode[] = [];
  const count = Math.round(26 * p);
  for (let i = 0; i < count; i++) {
    const s1 = rnd(i, seed);
    const s2 = rnd(i, seed + 9);
    const s3 = rnd(i, seed + 21);
    const speed = 1.2 + s1 * 1.9;
    const phase = ((t * speed + s2) % 1) * 1.15;
    const y = Hh * clamp(phase);
    const spread = (0.15 + phase * 0.95) * spray * (0.4 + s3);
    const side = s2 > 0.5 ? 1 : -1;
    const x = side * spread * (0.2 + phase) + Math.sin(t * 6 + i) * 0.06 * phase;
    drops.push(
      <ellipse
        key={`d${i}`}
        cx={x}
        cy={y}
        rx={0.022 + s3 * 0.03}
        ry={0.03 + s2 * 0.045}
        fill={s3 > 0.6 ? FOAM : BLUE}
        opacity={0.75 + s3 * 0.25}
      />,
    );
  }

  const drizzleNodes: React.ReactNode[] = [];
  if (drizzle > 0) {
    for (let i = 0; i < Math.round(10 * p * drizzle); i++) {
      const s1 = rnd(i, seed + 41);
      const s2 = rnd(i, seed + 51);
      const fall = ((t * (0.5 + s1) + s2) % 1);
      const y = Hh * (1 - fall) * 0.98;
      const x = (s1 - 0.5) * width * 2.4 * (0.3 + fall);
      drizzleNodes.push(
        <ellipse key={`z${i}`} cx={x} cy={y} rx={0.02} ry={0.032} fill={BLUE_D} opacity={0.7} />,
      );
    }
  }

  return (
    <g>
      <path d={d} fill={BLUE} opacity={0.88} stroke={INK} strokeWidth={0.016} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={FOAM} strokeWidth={0.05} opacity={0.45} strokeLinejoin="round" />
      {/* crown */}
      <ellipse
        cx={Math.sin(t * 5.1 + 4 + seed) * 0.1}
        cy={Hh}
        rx={width * 1.1}
        ry={width * 0.55}
        fill={FOAM}
        opacity={0.75}
      />
      {drops}
      {drizzleNodes}
    </g>
  );
};

/** water arriving from above, falling into a bucket */
export const Rain: React.FC<{
  t: number;
  power: number;
  span?: number;
  height?: number;
  seed?: number;
}> = ({ t, power, span = 0.5, height = 2.4, seed = 5 }) => {
  const p = clamp(power);
  if (p < 0.03) return null;
  const nodes: React.ReactNode[] = [];
  const n = Math.round(16 * p);
  for (let i = 0; i < n; i++) {
    const s1 = rnd(i, seed);
    const s2 = rnd(i, seed + 3);
    const fall = (t * (1.6 + s1 * 1.4) + s2) % 1;
    const y = height * (1 - fall);
    const x = (s1 - 0.5) * span + Math.sin(t * 4 + i) * 0.02;
    nodes.push(
      <ellipse
        key={i}
        cx={x}
        cy={y}
        rx={0.024}
        ry={0.05 + s1 * 0.05}
        fill={s1 > 0.5 ? BLUE : BLUE_D}
        opacity={0.85}
      />,
    );
  }
  return <g>{nodes}</g>;
};

/** a splash bowl of droplets at the point of impact */
export const Splash: React.FC<{
  t: number;
  power: number;
  seed?: number;
}> = ({ t, power, seed = 3 }) => {
  const p = clamp(power);
  if (p < 0.03) return null;
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < Math.round(12 * p); i++) {
    const s1 = rnd(i, seed);
    const s2 = rnd(i, seed + 7);
    const life = (t * (1.1 + s1) + s2) % 1;
    const ang = (i / 12) * Math.PI * 2 + t * 1.3;
    const r = 0.1 + life * 0.42 * (0.5 + s1);
    nodes.push(
      <ellipse
        key={i}
        cx={Math.cos(ang) * r}
        cy={Math.sin(ang) * r * 0.35 + life * 0.1}
        rx={0.025 + s1 * 0.02}
        ry={0.035 + s2 * 0.03}
        fill={s1 > 0.4 ? FOAM : BLUE}
        opacity={(1 - life) * 0.9}
      />,
    );
  }
  return (
    <g>
      <ellipse cx={0} cy={0} rx={0.34 * p} ry={0.1 * p} fill={FOAM} opacity={0.5} />
      {nodes}
    </g>
  );
};

/** the thin stream from the tap into a waiting bucket */
export const TapStream: React.FC<{
  t: number;
  flow: number;
  fall?: number;
  seed?: number;
}> = ({ t, flow, fall = 0.62, seed = 2 }) => {
  const f = clamp(flow);
  if (f < 0.03) return null;
  const w = 0.03 * f + 0.006;
  return (
    <g>
      <path
        d={`M0 0 Q${Math.sin(t * 3) * 0.02} ${-fall / 2} ${Math.sin(t * 3) * 0.03} ${-fall}`}
        stroke={BLUE}
        strokeWidth={w * 2}
        strokeLinecap="round"
        fill="none"
        opacity={0.95}
      />
      <path
        d={`M0 0 Q${Math.sin(t * 3) * 0.02} ${-fall / 2} ${Math.sin(t * 3) * 0.03} ${-fall}`}
        stroke={FOAM}
        strokeWidth={w * 0.7}
        strokeLinecap="round"
        fill="none"
        opacity={0.8}
      />
    </g>
  );
};
