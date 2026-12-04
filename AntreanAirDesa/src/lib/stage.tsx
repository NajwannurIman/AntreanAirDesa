import React from "react";
import { AbsoluteFill } from "remotion";
import { Proj, Projected, V3 } from "./camera";
import { CrayonDefs, INK, PAPER, ensureFont, roughPoly, roughRect } from "./crayon";

export const W = 1080;
export const H = 1920;

ensureFont();

export type DrawItem = {
  key: string;
  at: V3;
  /** drawn in metre space, anchored at the projected point */
  render: (p: Projected) => React.ReactNode;
  opacity?: number;
  rotate?: number;
  blur?: number;
  /** a soft, crayon-pressed shadow on the ground at the anchor */
  shadow?: number;
};

export const At: React.FC<{
  proj: Proj;
  p: V3;
  rotate?: number;
  blur?: number;
  opacity?: number;
  children: React.ReactNode;
}> = ({ proj, p, rotate = 0, blur, opacity = 1, children }) => {
  const pr = proj.project(p);
  if (!pr) return null;
  const style: React.CSSProperties = blur && blur > 0.15 ? { filter: `blur(${blur.toFixed(2)}px)` } : {};
  return (
    <g
      transform={`translate(${pr.x.toFixed(2)} ${pr.y.toFixed(2)}) scale(${pr.k.toFixed(3)} ${(-pr.k).toFixed(3)}) rotate(${rotate.toFixed(2)})`}
      opacity={opacity}
      style={style}
    >
      {children}
    </g>
  );
};

export const GroundShadow: React.FC<{
  rx?: number;
  ry?: number;
  skew?: number;
  opacity?: number;
}> = ({ rx = 0.36, ry = 0.1, opacity = 0.14 }) => (
  <ellipse cx={0} cy={0.01} rx={rx} ry={ry} fill="#6b5031" opacity={opacity} />
);

export const Stage: React.FC<{
  proj: Proj;
  back?: React.ReactNode;
  items: DrawItem[];
  front?: React.ReactNode;
}> = ({ proj, back, items, front }) => {
  const sorted = items
    .map((it) => ({ it, d: proj.depth(it.at) }))
    .filter((x) => x.d > 0.15)
    .sort((a, b) => b.d - a.d);

  return (
    <>
      {back}
      {sorted.map(({ it }) => (
        <At
          key={it.key}
          proj={proj}
          p={it.at}
          rotate={it.rotate}
          blur={it.blur}
          opacity={it.opacity}
        >
          {it.shadow ? <GroundShadow opacity={it.shadow} /> : null}
          {it.render({ x: 0, y: 0, k: 1, z: proj.depth(it.at) })}
        </At>
      ))}
      {front}
    </>
  );
};

/** the paper the whole film is drawn on */
export const Paper: React.FC = () => (
  <g>
    <rect x={-40} y={-40} width={W + 80} height={H + 80} fill={PAPER} />
  </g>
);

export const Vignette: React.FC = () => (
  <g pointerEvents="none">
    <rect x={0} y={0} width={W} height={H} fill="url(#grain)" />
    <rect
      x={0}
      y={0}
      width={W}
      height={H}
      fill="none"
      stroke="#b6a684"
      strokeWidth={26}
      opacity={0.16}
    />
    <rect
      x={13}
      y={13}
      width={W - 26}
      height={H - 26}
      fill="none"
      stroke="#cdbd9c"
      strokeWidth={10}
      opacity={0.28}
    />
  </g>
);

export const CrayonFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ backgroundColor: PAPER }}>
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ display: "block" }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <CrayonDefs />
      <Paper />
      {children}
      <Vignette />
    </svg>
  </AbsoluteFill>
);

const wrap = (text: string, max = 19): string[] => {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur.length) cur = w;
    else if ((cur + " " + w).length <= max) cur += " " + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur.length) lines.push(cur);
  return lines;
};

export const Subtitle: React.FC<{ text: string; seed?: number }> = ({
  text,
  seed = 2,
}) => {
  const lines = wrap(text);
  const fs = 52;
  const lh = 60;
  const boxW = 900;
  const boxH = lines.length * lh + 44;
  const top = 1812 - boxH;
  return (
    <g>
      <path
        d={roughRect(90, top, boxW, boxH, seed, 3)}
        fill="#fdf7e6"
        opacity={0.93}
        stroke="#e0cfae"
        strokeWidth={3}
      />
      {lines.map((l, i) => (
        <text
          key={i}
          x={90 + boxW / 2}
          y={top + 46 + i * lh}
          textAnchor="middle"
          fontFamily="PatrickHand, sans-serif"
          fontSize={fs}
          fill={INK}
          letterSpacing={0.5}
        >
          {l}
        </text>
      ))}
    </g>
  );
};

export const TitleCard: React.FC<{
  title: string;
  sub?: string;
  opacity: number;
}> = ({ title, sub, opacity }) => (
  <g opacity={opacity}>
    <text
      x={W / 2}
      y={300}
      textAnchor="middle"
      fontFamily="PatrickHand, sans-serif"
      fontSize={96}
      fill={INK}
      stroke="#fdf7e6"
      strokeWidth={10}
      paintOrder="stroke"
      letterSpacing={2}
    >
      {title}
    </text>
    {sub ? (
      <text
        x={W / 2}
        y={386}
        textAnchor="middle"
        fontFamily="PatrickHand, sans-serif"
        fontSize={60}
        fill="#7a5f3c"
        stroke="#fdf7e6"
        strokeWidth={8}
        paintOrder="stroke"
        letterSpacing={1}
      >
        {sub}
      </text>
    ) : null}
  </g>
);

/** small helper for world polygons that must follow the camera */
export const poly3 = (
  proj: Proj,
  pts: V3[],
  fill: string,
  seed = 1,
  strokeWidth = 3,
  opacity = 1,
): React.ReactNode => {
  const ps = pts.map((p) => proj.project(p));
  if (ps.some((p) => p === null)) return null;
  const d = roughPoly(
    ps.map((p) => [p!.x, p!.y] as [number, number]),
    seed,
    1.6,
  );
  return (
    <path d={d} fill={fill} stroke={INK} strokeWidth={strokeWidth} opacity={opacity} strokeLinejoin="round" />
  );
};
