import React from "react";
import { rnd } from "./math";
import { staticFile, delayRender, continueRender } from "remotion";

export type P2 = [number, number];

export const INK = "#3c2c4e";
export const INK_SOFT = "#6b5688";
export const PAPER = "#f6eedb";

let fontStarted = false;
export const ensureFont = () => {
  if (fontStarted || typeof document === "undefined") return;
  fontStarted = true;
  const handle = delayRender("patrick-hand");
  const face = new FontFace(
    "PatrickHand",
    `url(${staticFile("fonts/PatrickHand-Regular.ttf")}) format("truetype")`,
  );
  face
    .load()
    .then((f) => {
      document.fonts.add(f);
      continueRender(handle);
    })
    .catch(() => continueRender(handle));
};

export const smoothClosed = (pts: P2[]): string => {
  const n = pts.length;
  if (n < 3) return "";
  let d = `M${pts[0][0].toFixed(4)} ${pts[0][1].toFixed(4)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: P2 = [
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
    ];
    const c2: P2 = [
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
    ];
    d += ` C${c1[0].toFixed(4)} ${c1[1].toFixed(4)} ${c2[0].toFixed(4)} ${c2[1].toFixed(4)} ${p2[0].toFixed(4)} ${p2[1].toFixed(4)}`;
  }
  return d + " Z";
};

export const smoothOpen = (pts: P2[]): string => {
  const n = pts.length;
  if (n < 2) return "";
  let d = `M${pts[0][0].toFixed(4)} ${pts[0][1].toFixed(4)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    const c1: P2 = [
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
    ];
    const c2: P2 = [
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
    ];
    d += ` C${c1[0].toFixed(4)} ${c1[1].toFixed(4)} ${c2[0].toFixed(4)} ${c2[1].toFixed(4)} ${p2[0].toFixed(4)} ${p2[1].toFixed(4)}`;
  }
  return d;
};

const jit = (seed: number, i: number, amp: number) =>
  (rnd(seed * 0.731 + 3.11, i * 1.77) - 0.5) * 2 * amp;

/** a hand-drawn open stroke through the points, with overshoot at both ends */
export const roughStroke = (
  pts: P2[],
  seed = 1,
  amp = 0.007,
  over = 0.01,
): string => {
  if (pts.length < 2) return "";
  const out: string[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const bow = jit(seed, i, amp * 1.15);
    const cm: P2 = [(a[0] + b[0]) / 2 + nx * bow, (a[1] + b[1]) / 2 + ny * bow];
    const e0 = i === 0 ? over : 0;
    const e1 = i === pts.length - 2 ? over : 0;
    const a2: P2 = [a[0] - (dx / l) * e0, a[1] - (dy / l) * e0];
    const b2: P2 = [b[0] + (dx / l) * e1, b[1] + (dy / l) * e1];
    out.push(
      `${i === 0 ? "M" : "L"}${a2[0].toFixed(4)} ${a2[1].toFixed(4)} Q${cm[0].toFixed(4)} ${cm[1].toFixed(4)} ${b2[0].toFixed(4)} ${b2[1].toFixed(4)}`,
    );
  }
  return out.join(" ");
};

/** a closed polygon with hand-wobbled corners and crisp edges */
export const roughPoly = (pts: P2[], seed = 1, amp = 0.006): string => {
  const j = pts.map((p, i): P2 => [
    p[0] + jit(seed, i * 2, amp),
    p[1] + jit(seed, i * 2 + 1, amp),
  ]);
  return (
    "M" + j.map((p) => `${p[0].toFixed(4)} ${p[1].toFixed(4)}`).join(" L") + " Z"
  );
};

export const roughEllipse = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed = 1,
  amp = 0.006,
  n = 14,
): string => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const j = jit(seed, i, amp);
    pts.push([cx + Math.cos(a) * (rx + j), cy + Math.sin(a) * (ry + j)]);
  }
  return smoothClosed(pts);
};

export const roughRect = (
  x: number,
  y: number,
  w: number,
  h: number,
  seed = 1,
  amp = 0.005,
): string =>
  roughPoly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    seed,
    amp,
  );

/** a hand-drawn outlined tube through the points */
export const Tube: React.FC<{
  pts: P2[];
  w: number;
  fill: string;
  seed?: number;
  /** draw the ink outline as well */
  outline?: boolean;
}> = ({ pts, w, fill, seed = 1, outline = true }) => {
  const d = roughStroke(pts, seed, 0.004, 0.006);
  return (
    <g>
      {outline ? (
        <path
          d={d}
          stroke={INK}
          strokeWidth={w + 0.02}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ) : null}
      <path
        d={d}
        stroke={fill}
        strokeWidth={w}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </g>
  );
};

/** metre-space crayon hatching and paper grain */
export const CrayonDefs: React.FC = () => (
  <defs>
    <pattern
      id="hatchA"
      width="0.06"
      height="0.06"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(29)"
    >
      <line
        x1="0"
        y1="0"
        x2="0"
        y2="0.06"
        stroke="#241a33"
        strokeWidth="0.007"
        opacity="0.45"
        strokeLinecap="round"
      />
    </pattern>
    <pattern
      id="hatchB"
      width="0.075"
      height="0.075"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(-34)"
    >
      <line
        x1="0"
        y1="0"
        x2="0"
        y2="0.075"
        stroke="#5a3b22"
        strokeWidth="0.006"
        opacity="0.4"
        strokeLinecap="round"
      />
    </pattern>
    <pattern
      id="hatchX"
      width="0.085"
      height="0.085"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(18)"
    >
      <line
        x1="0"
        y1="0"
        x2="0"
        y2="0.085"
        stroke="#241a33"
        strokeWidth="0.0055"
        opacity="0.32"
        strokeLinecap="round"
      />
      <line
        x1="0"
        y1="0"
        x2="0.085"
        y2="0"
        stroke="#241a33"
        strokeWidth="0.005"
        opacity="0.26"
        strokeLinecap="round"
      />
    </pattern>
    <pattern id="grain" width="90" height="90" patternUnits="userSpaceOnUse">
      {Array.from({ length: 26 }).map((_, i) => (
        <circle
          key={i}
          cx={(rnd(i, 1) * 90).toFixed(2)}
          cy={(rnd(i, 2) * 90).toFixed(2)}
          r={(0.5 + rnd(i, 3) * 1.5).toFixed(2)}
          fill="#b8a888"
          opacity={(0.10 + rnd(i, 4) * 0.16).toFixed(2)}
        />
      ))}
    </pattern>
  </defs>
);
