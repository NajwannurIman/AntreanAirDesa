import React from "react";
import { INK } from "./crayon";

/* ---------- the bucket every villager carries ---------- */

export const Bucket: React.FC<{
  fill?: number;
  body?: string;
  band?: string;
  seed?: number;
  scale?: number;
  x?: number;
  y?: number;
  /** 1 = upright, 0 = tipped over */
  tip?: number;
}> = ({ fill = 0, body = "#cfd9e6", band = "#8d9cb0", seed = 4, scale = 1, x = 0, y = 0, tip = 0 }) => {
  const H1 = 0.34;
  const topR = 0.16;
  const botR = 0.115;
  const waterY = 0.05 + fill * 0.25;

  const depth = 0.038 + fill * 0.052;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${tip * 96})`}>
      {/* water surface, seen from slightly above */}
      {fill > 0.02 ? (
        <g>
          <path
            d={`M${-topR * 0.94} ${waterY} L${topR * 0.94} ${waterY} L${topR * 0.94} ${waterY - depth} L${-topR * 0.94} ${waterY - depth} Z`}
            fill="#69b7d8"
            opacity={0.95}
            stroke={INK}
            strokeWidth={0.012}
          />
          <ellipse cx={0} cy={waterY - depth} rx={topR * 0.94} ry={0.036} fill="#8fd0e8" stroke={INK} strokeWidth={0.012} />
          <ellipse cx={-0.04} cy={waterY - depth - 0.004} rx={0.03} ry={0.01} fill="#d8f2fa" opacity={0.75} />
        </g>
      ) : null}

      {/* body */}
      <path
        d={`M${-botR} 0.015 L${botR} 0.015 L${topR} ${H1} L${-topR} ${H1} Z`}
        fill={body}
        stroke={INK}
        strokeWidth={0.016}
        strokeLinejoin="round"
      />
      <path
        d={`M${-botR} 0.015 L${botR} 0.015 L${topR} ${H1} L${-topR} ${H1} Z`}
        fill="url(#hatchA)"
        opacity={0.45}
      />
      {/* band */}
      <path
        d={`M${-botR - (topR - botR) * 0.35} ${H1 * 0.35} L${botR + (topR - botR) * 0.35} ${H1 * 0.35} L${botR + (topR - botR) * 0.55} ${H1 * 0.52} L${-botR - (topR - botR) * 0.55} ${H1 * 0.52} Z`}
        fill={band}
        opacity={0.9}
        stroke={INK}
        strokeWidth={0.01}
      />
      {/* rim */}
      <ellipse cx={0} cy={H1} rx={topR} ry={0.045} fill="none" stroke={INK} strokeWidth={0.018} />
      {/* handle */}
      <path
        d={`M${-topR} ${H1} Q0 ${H1 + 0.19} ${topR} ${H1}`}
        fill="none"
        stroke={INK}
        strokeWidth={0.016}
        strokeLinecap="round"
      />
    </g>
  );
};

/* ---------- Pak Darman's drum: the prop the whole story turns on ---------- */

export const Drum: React.FC<{
  fill?: number;
  seed?: number;
  scale?: number;
  x?: number;
  y?: number;
  /** degrees, for the airborne tumble */
  spin?: number;
  body?: string;
}> = ({ fill = 0.55, seed = 7, scale = 1, x = 0, y = 0, spin = 0, body = "#cfd0d6" }) => {
  const R = 0.32;
  const HH = 0.92;
  const w = Math.max(0, fill) * (HH - 0.1);

  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${spin})`}>
      <path
        d={`M${-R} 0 L${R} 0 L${R} ${HH} L${-R} ${HH} Z`}
        fill={body}
        stroke={INK}
        strokeWidth={0.02}
        strokeLinejoin="round"
      />
      <path
        d={`M${-R} 0 L${R} 0 L${R} ${HH} L${-R} ${HH} Z`}
        fill="url(#hatchA)"
        opacity={0.4}
      />
      {/* hoops */}
      {[0.22, 0.46, 0.7].map((f, i) => (
        <path
          key={i}
          d={`M${-R} ${HH * f} L${R} ${HH * f}`}
          stroke={INK}
          strokeWidth={0.016}
          opacity={0.75}
        />
      ))}
      {/* water inside, visible through the open top */}
      {w > 0.01 ? (
        <ellipse cx={0} cy={HH - 0.055} rx={R * 0.86} ry={0.05} fill="#69b7d8" stroke={INK} strokeWidth={0.012} />
      ) : (
        <ellipse cx={0} cy={HH - 0.055} rx={R * 0.86} ry={0.05} fill="#8b8072" stroke={INK} strokeWidth={0.012} />
      )}
      <ellipse cx={0} cy={HH} rx={R} ry={0.075} fill="#e6e2d8" stroke={INK} strokeWidth={0.02} />
      <ellipse cx={0} cy={HH} rx={R * 0.8} ry={0.055} fill="#6d6455" opacity={0.5} />
      <ellipse cx={0} cy={0.0} rx={R} ry={0.06} fill="#b8b2a5" stroke={INK} strokeWidth={0.018} />
    </g>
  );
};

/* ---------- keran, katup, and the length of pipe they sit on ---------- */

export const ValveWheel: React.FC<{
  angle?: number;
  seed?: number;
  scale?: number;
}> = ({ angle = 0, seed = 9, scale = 1 }) => (
  <g transform={`scale(${scale}) rotate(${angle})`}>
    <circle cx={0} cy={0} r={0.16} fill="none" stroke="#b3432f" strokeWidth={0.038} />
    <circle cx={0} cy={0} r={0.16} fill="none" stroke={INK} strokeWidth={0.014} />
    {[0, 60, 120, 180, 240, 300].map((a) => (
      <path
        key={a}
        d={`M0 0 L${Math.cos((a * Math.PI) / 180) * 0.15} ${Math.sin((a * Math.PI) / 180) * 0.15}`}
        stroke="#b3432f"
        strokeWidth={0.026}
        strokeLinecap="round"
      />
    ))}
    <circle cx={0} cy={0} r={0.045} fill="#8f3524" stroke={INK} strokeWidth={0.012} />
  </g>
);

export const TapHead: React.FC<{
  flow?: number;
  open?: number;
  seed?: number;
  scale?: number;
}> = ({ flow = 1, seed = 11, scale = 1 }) => (
  <g transform={`scale(${scale})`}>
    {/* body of the tap */}
    <path
      d="M-0.04 0.06 L0.04 0.06 L0.04 0.3 Q0.04 0.38 0.13 0.38 L0.26 0.38 L0.26 0.29 L0.14 0.29 Q0.12 0.29 0.12 0.26 L0.12 0.06 Z"
      fill="#b8bec7"
      stroke={INK}
      strokeWidth={0.016}
      strokeLinejoin="round"
    />
    <path
      d="M-0.04 0.06 L0.04 0.06 L0.04 0.3 Q0.04 0.38 0.13 0.38 L0.26 0.38 L0.26 0.29 L0.14 0.29 Q0.12 0.29 0.12 0.26 L0.12 0.06 Z"
      fill="url(#hatchA)"
      opacity={0.35}
    />
    {/* the knob */}
    <rect x={-0.075} y={0.34} width={0.15} height={0.075} rx={0.03} fill="#c2503a" stroke={INK} strokeWidth={0.014} />
    {flow > 0.05 ? (
      <g opacity={Math.min(1, flow * 1.4)}>
        <path
          d="M0.2 0.27 L0.2 0.31"
          stroke="#7cc6e3"
          strokeWidth={0.03}
          strokeLinecap="round"
        />
      </g>
    ) : null}
  </g>
);
