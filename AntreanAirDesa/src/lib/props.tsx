import React from "react";
import { INK } from "./crayon";

/* ---------- the bucket every villager carries ---------- */

const BK_H = 0.34;
const BK_TOP = 0.16;
const BK_BOT = 0.115;
const BK_BODY = `M${-BK_BOT} 0.015 L${BK_BOT} 0.015 L${BK_TOP} ${BK_H} L${-BK_TOP} ${BK_H} Z`;

export const Bucket: React.FC<{
  /** 0 empty .. 1 brim-full; the level is drawn through the bucket wall */
  fill?: number;
  body?: string;
  band?: string;
  seed?: number;
  scale?: number;
  x?: number;
  y?: number;
  /** 1 = upright, 0 = tipped over */
  tip?: number;
  /** vertical radius of the rim ellipse: how far the camera looks down into it */
  rimRy?: number;
  /** 0..1, water running over the lip */
  spill?: number;
}> = ({
  fill = 0,
  body = "#cfd9e6",
  band = "#8d9cb0",
  scale = 1,
  x = 0,
  y = 0,
  tip = 0,
  rimRy = 0.045,
  spill = 0,
}) => {
  const k = Math.min(1, Math.max(0, fill));
  const level = 0.02 + k * (BK_H - 0.04);
  const surfaceY = BK_H - (1 - k) * (0.05 + rimRy);
  const full = k > 0.94;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${tip * 96})`}>
      <defs>
        <clipPath id="bucketWall">
          <path d={BK_BODY} />
        </clipPath>
      </defs>

      {/* wall */}
      <path d={BK_BODY} fill={body} stroke={INK} strokeWidth={0.016} strokeLinejoin="round" />
      <path d={BK_BODY} fill="url(#hatchA)" opacity={0.4} />

      {/* the water seen through the wall, rising */}
      {k > 0.02 ? (
        <g clipPath="url(#bucketWall)">
          <rect x={-0.2} y={0} width={0.4} height={level} fill="#58aed4" opacity={0.78} />
          <rect x={-0.2} y={level - 0.012} width={0.4} height={0.02} fill="#bfe8f6" opacity={0.9} />
        </g>
      ) : null}

      {/* band */}
      <path
        d={`M${-BK_BOT - (BK_TOP - BK_BOT) * 0.35} ${BK_H * 0.35} L${BK_BOT + (BK_TOP - BK_BOT) * 0.35} ${BK_H * 0.35} L${BK_BOT + (BK_TOP - BK_BOT) * 0.55} ${BK_H * 0.52} L${-BK_BOT - (BK_TOP - BK_BOT) * 0.55} ${BK_H * 0.52} Z`}
        fill={band}
        opacity={0.55}
        stroke={INK}
        strokeWidth={0.01}
      />

      {/* open top: dark inside, water surface climbing to the lip */}
      <ellipse cx={0} cy={BK_H} rx={BK_TOP} ry={rimRy} fill="#55657a" />
      {k > 0.02 ? (
        <g>
          <ellipse cx={0} cy={surfaceY} rx={BK_TOP * 0.93} ry={rimRy * 0.88} fill={full ? "#8fd3ec" : "#6dbbdc"} />
          <ellipse cx={-0.045} cy={surfaceY + rimRy * 0.1} rx={BK_TOP * 0.28} ry={rimRy * 0.2} fill="#e4f7fc" opacity={0.8} />
        </g>
      ) : null}
      <ellipse cx={0} cy={BK_H} rx={BK_TOP} ry={rimRy} fill="none" stroke={INK} strokeWidth={0.018} />

      {/* water running over the lip */}
      {spill > 0.02 ? (
        <g opacity={Math.min(1, spill * 1.5)}>
          {[-1, 1].map((s) => (
            <path
              key={s}
              d={`M${s * BK_TOP * 0.96} ${BK_H} L${s * (BK_TOP * 0.96 + 0.012)} ${BK_H - 0.26 * spill}`}
              stroke="#58aed4"
              strokeWidth={0.034}
              strokeLinecap="round"
            />
          ))}
        </g>
      ) : null}

      {/* handle */}
      <path
        d={`M${-BK_TOP} ${BK_H} Q0 ${BK_H + 0.19} ${BK_TOP} ${BK_H}`}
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
