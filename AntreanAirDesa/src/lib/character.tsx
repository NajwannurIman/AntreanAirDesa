import React from "react";
import { INK, P2, roughEllipse, roughPoly, roughStroke, Tube } from "./crayon";

/* Anatomical landmarks, in metres above the feet, for a 1.68 m adult.
   Everything is drawn in a y-up local space and scaled by the character's height. */
const HIP_Y = 0.72;
const SHO_Y = 1.08;
const HEAD_Y = 1.4;
const HEAD_R = 0.2;

export type Eyes = "open" | "wide" | "shut" | "squint" | "side";

export type Pose = {
  /** body lean, radians, + = leaning to the right of screen */
  lean?: number;
  /** whole-body vertical offset in metres */
  bob?: number;
  headTilt?: number;
  headTurn?: number;
  /** [shoulder, elbow] radians, 0 = arm hanging straight down */
  armL?: [number, number];
  armR?: [number, number];
  legL?: [number, number];
  legR?: [number, number];
  /** 0 closed .. 1 wide open */
  mouth?: number;
  /** -1 angry .. 0 .. 1 raised */
  brow?: number;
  eyes?: Eyes;
  /** -1 .. 1, pupil offset */
  look?: number;
  blush?: number;
  /** squash and stretch on the torso */
  squash?: number;
};

export type Spec = {
  shirt: string;
  pants: string;
  skin: string;
  hair?: string;
  h?: number;
  build?: "slim" | "normal" | "stocky" | "round";
  /** peci / songkok, the black velvet cap */
  peci?: string;
  /** baseball cap */
  cap?: string;
  /** headscarf */
  veil?: string;
  apron?: string;
  mustache?: boolean;
  seed?: number;
};

const BUILD: Record<NonNullable<Spec["build"]>, number> = {
  slim: 0.9,
  normal: 1,
  stocky: 1.14,
  round: 1.26,
};

const DEF: Required<
  Pick<
    Pose,
    | "lean"
    | "bob"
    | "headTilt"
    | "headTurn"
    | "armL"
    | "armR"
    | "legL"
    | "legR"
    | "mouth"
    | "brow"
    | "eyes"
    | "look"
    | "blush"
    | "squash"
  >
> = {
  lean: 0,
  bob: 0,
  headTilt: 0,
  headTurn: 0,
  armL: [0.1, 0.05],
  armR: [-0.1, 0.05],
  legL: [0.02, 0.02],
  legR: [-0.02, 0.02],
  mouth: 0,
  brow: 0,
  eyes: "open",
  look: 0,
  blush: 0,
  squash: 0,
};

export const armPts = (
  side: -1 | 1,
  a1: number,
  a2: number,
  b = 1,
): [P2, P2, P2] => {
  const sx = side * 0.15 * b;
  const sy = SHO_Y;
  const ex: P2 = [sx + Math.sin(a1) * side * 0.25, sy - Math.cos(a1) * 0.25];
  const hx: P2 = [
    ex[0] + Math.sin(a1 + a2) * side * 0.23,
    ex[1] - Math.cos(a1 + a2) * 0.23,
  ];
  return [[sx, sy], ex, hx];
};

export const legPts = (
  side: -1 | 1,
  a1: number,
  a2: number,
  b = 1,
): [P2, P2, P2] => {
  const hx = side * 0.078 * b;
  const k: P2 = [hx + Math.sin(a1) * side * 0.37, HIP_Y - Math.cos(a1) * 0.37];
  const f: P2 = [
    k[0] + Math.sin(a1 + a2) * side * 0.35,
    k[1] - Math.cos(a1 + a2) * 0.35,
  ];
  return [[hx, HIP_Y], k, f];
};

export const handPos = (pose: Pose, side: -1 | 1, b = 1): P2 => {
  const p = { ...DEF, ...pose };
  const a = side === 1 ? p.armR : p.armL;
  return armPts(side, a[0], a[1], b)[2];
};

const Face: React.FC<{
  pose: Required<typeof DEF>;
  spec: Spec;
  seed: number;
}> = ({ pose, spec, seed }) => {
  const cy = HEAD_Y + 0.04;
  const ex = 0.072;
  const ey = cy + 0.03;
  const eyeR = pose.eyes === "wide" ? 0.03 : 0.023;
  const pupil = pose.look * 0.008;

  return (
    <g>
      {/* brows */}
      {[-1, 1].map((s) => {
        const bx = s * ex;
        const y = ey + 0.062 + pose.brow * 0.016;
        const tilt = pose.brow * -0.028 * (s === 1 ? 1 : -1);
        return (
          <path
            key={`b${s}`}
            d={roughStroke(
              [
                [bx - 0.035, y - tilt],
                [bx + 0.035, y + tilt],
              ],
              seed + s,
              0.004,
              0,
            )}
            stroke={spec.mustache ? "#4a3728" : INK}
            strokeWidth={0.017}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}

      {/* eyes */}
      {[-1, 1].map((s) => {
        const cx = s * ex;
        if (pose.eyes === "shut") {
          return (
            <path
              key={`e${s}`}
              d={roughStroke(
                [
                  [cx - 0.03, ey],
                  [cx + 0.03, ey],
                ],
                seed + s + 5,
                0.005,
                0,
              )}
              stroke={INK}
              strokeWidth={0.016}
              strokeLinecap="round"
              fill="none"
            />
          );
        }
        if (pose.eyes === "squint") {
          const slope = s * 0.012;
          return (
            <path
              key={`e${s}`}
              d={roughStroke(
                [
                  [cx - 0.03, ey - slope],
                  [cx + 0.03, ey + slope],
                ],
                seed + s + 7,
                0.004,
                0,
              )}
              stroke={INK}
              strokeWidth={0.017}
              strokeLinecap="round"
              fill="none"
            />
          );
        }
        return (
          <g key={`e${s}`}>
            <path
              d={roughEllipse(cx, ey, eyeR, eyeR * 1.12, seed + s + 3, 0.0025, 10)}
              fill="#fffaf0"
              stroke={INK}
              strokeWidth={0.008}
            />
            <circle cx={cx + pupil} cy={ey - 0.002} r={eyeR * 0.55} fill={INK} />
          </g>
        );
      })}

      {/* nose */}
      <path
        d={roughStroke(
          [
            [-0.006, cy - 0.012],
            [0.012, cy - 0.024],
          ],
          seed + 11,
          0.003,
          0,
        )}
        stroke={INK}
        strokeWidth={0.011}
        strokeLinecap="round"
        fill="none"
        opacity={0.8}
      />

      {/* mouth */}
      {pose.mouth > 0.06 ? (
        <path
          d={roughEllipse(0, cy - 0.075, 0.03 + pose.mouth * 0.018, 0.008 + pose.mouth * 0.042, seed + 13, 0.003, 10)}
          fill="#8c3a45"
          stroke={INK}
          strokeWidth={0.009}
        />
      ) : (
        <path
          d={roughStroke(
            [
              [-0.032, cy - 0.066],
              [0, cy - 0.076],
              [0.032, cy - 0.066],
            ],
            seed + 13,
            0.004,
            0,
          )}
          stroke={INK}
          strokeWidth={0.013}
          strokeLinecap="round"
          fill="none"
        />
      )}

      {spec.mustache ? (
        <path
          d={roughPoly(
            [
              [-0.062, cy - 0.052],
              [-0.008, cy - 0.062],
              [0.008, cy - 0.062],
              [0.062, cy - 0.052],
              [0.03, cy - 0.038],
              [0, cy - 0.046],
              [-0.03, cy - 0.038],
            ],
            seed + 17,
            0.003,
          )}
          fill="#4a3728"
          stroke={INK}
          strokeWidth={0.008}
        />
      ) : null}

      {pose.blush > 0.01 ? (
        <g opacity={pose.blush}>
          <ellipse cx={-0.115} cy={cy - 0.038} rx={0.032} ry={0.019} fill="#d9787e" />
          <ellipse cx={0.115} cy={cy - 0.038} rx={0.032} ry={0.019} fill="#d9787e" />
        </g>
      ) : null}
    </g>
  );
};

const Hair: React.FC<{ spec: Spec; seed: number }> = ({ spec, seed }) => {
  if (!spec.hair) return null;
  return (
    <path
      d={roughPoly(
        [
          [-0.198, HEAD_Y + 0.03],
          [-0.16, HEAD_Y + 0.17],
          [0, HEAD_Y + 0.215],
          [0.16, HEAD_Y + 0.17],
          [0.198, HEAD_Y + 0.02],
          [0.12, HEAD_Y + 0.1],
          [0, HEAD_Y + 0.128],
          [-0.12, HEAD_Y + 0.1],
        ],
        seed + 31,
        0.005,
      )}
      fill={spec.hair}
      stroke={INK}
      strokeWidth={0.014}
    />
  );
};

export const Character: React.FC<{
  spec: Spec;
  pose?: Pose;
  /** rendered inside the character's local metre space, given the hand points */
  children?: (local: { handL: P2; handR: P2; head: P2 }) => React.ReactNode;
}> = ({ spec, pose, children }) => {
  const p = { ...DEF, ...pose };
  const seed = spec.seed ?? 3;
  const s = (spec.h ?? 1.68) / 1.68;
  const b = BUILD[spec.build ?? "normal"];
  const bw = 0.135 * b;

  const legL = legPts(-1, p.legL[0], p.legL[1], b);
  const legR = legPts(1, p.legR[0], p.legR[1], b);
  const armL = armPts(-1, p.armL[0], p.armL[1], b);
  const armR = armPts(1, p.armR[0], p.armR[1], b);

  const torsoH = (1 - p.squash * 0.12) * 1;
  const torsoW = bw * (1 + p.squash * 0.1);

  return (
    <g transform={`scale(${s})`}>
      <g transform={`translate(0 ${p.bob}) rotate(${(p.lean * 180) / Math.PI} 0 ${HIP_Y})`}>
        {/* back arm */}
        <Tube
          pts={[armL[0], armL[1]]}
          w={0.115}
          fill={spec.shirt}
          seed={seed + 41}
        />
        <Tube pts={[armL[1], armL[2]]} w={0.095} fill={spec.skin} seed={seed + 43} />
        <circle cx={armL[2][0]} cy={armL[2][1]} r={0.052} fill={spec.skin} stroke={INK} strokeWidth={0.016} />

        {/* legs */}
        {[legL, legR].map((l, i) => (
          <g key={`leg${i}`}>
            <Tube pts={[l[0], l[1]]} w={0.13} fill={spec.pants} seed={seed + 51 + i} />
            <Tube pts={[l[1], l[2]]} w={0.115} fill={spec.pants} seed={seed + 53 + i} />
            <path
              d={roughEllipse(l[2][0] + (i ? 0.02 : -0.02), l[2][1] - 0.018, 0.075, 0.036, seed + 61 + i, 0.004, 10)}
              fill="#4a3b32"
              stroke={INK}
              strokeWidth={0.014}
            />
          </g>
        ))}

        {/* skirt / sarong */}
        {spec.apron ? (
          <path
            d={roughPoly(
              [
                [-torsoW, HIP_Y + 0.16],
                [torsoW, HIP_Y + 0.16],
                [torsoW * 1.5, 0.2],
                [-torsoW * 1.5, 0.2],
              ],
              seed + 65,
              0.006,
            )}
            fill={spec.apron}
            stroke={INK}
            strokeWidth={0.016}
          />
        ) : null}

        {/* torso */}
        <path
          d={roughPoly(
            [
              [-torsoW * 1.02, HIP_Y - 0.02],
              [torsoW * 1.02, HIP_Y - 0.02],
              [torsoW * 1.12, HIP_Y + torsoH * 0.34],
              [torsoW * 0.98, SHO_Y + 0.06],
              [-torsoW * 0.98, SHO_Y + 0.06],
              [-torsoW * 1.12, HIP_Y + torsoH * 0.34],
            ],
            seed + 71,
            0.005,
          )}
          fill={spec.shirt}
          stroke={INK}
          strokeWidth={0.017}
        />
        <path
          d={roughPoly(
            [
              [-torsoW * 1.02, HIP_Y - 0.02],
              [torsoW * 1.02, HIP_Y - 0.02],
              [torsoW * 1.12, HIP_Y + torsoH * 0.34],
              [torsoW * 0.98, SHO_Y + 0.06],
              [-torsoW * 0.98, SHO_Y + 0.06],
              [-torsoW * 1.12, HIP_Y + torsoH * 0.34],
            ],
            seed + 73,
            0.005,
          )}
          fill="url(#hatchA)"
          opacity={0.5}
        />

        {/* neck */}
        <path
          d={roughPoly(
            [
              [-0.055, SHO_Y + 0.02],
              [0.055, SHO_Y + 0.02],
              [0.055, HEAD_Y - 0.12],
              [-0.055, HEAD_Y - 0.12],
            ],
            seed + 79,
            0.004,
          )}
          fill={spec.skin}
          stroke={INK}
          strokeWidth={0.013}
        />

        {/* head */}
        {spec.veil ? (
          <path
            d={roughPoly(
              [
                [-0.225, HEAD_Y + 0.02],
                [-0.16, HEAD_Y + 0.22],
                [0.16, HEAD_Y + 0.22],
                [0.225, HEAD_Y + 0.02],
                [0.2, HEAD_Y - 0.16],
                [0.15, HEAD_Y - 0.26],
                [0, HEAD_Y - 0.3],
                [-0.15, HEAD_Y - 0.26],
                [-0.2, HEAD_Y - 0.16],
              ],
              seed + 83,
              0.005,
            )}
            fill={spec.veil}
            stroke={INK}
            strokeWidth={0.016}
          />
        ) : null}
        {spec.veil ? (
          <path
            d={roughEllipse(0, HEAD_Y + 0.04, 0.168, 0.188, seed + 87, 0.004, 14)}
            fill={spec.skin}
            stroke={INK}
            strokeWidth={0.014}
          />
        ) : (
          <path
            d={roughEllipse(0, HEAD_Y, HEAD_R, HEAD_R * 1.06, seed + 87, 0.005, 14)}
            fill={spec.skin}
            stroke={INK}
            strokeWidth={0.016}
          />
        )}
        {!spec.veil ? <Hair spec={spec} seed={seed} /> : null}
        {spec.veil ? (
          <path
            d={roughPoly(
              [
                [-0.168, HEAD_Y + 0.16],
                [0, HEAD_Y + 0.235],
                [0.168, HEAD_Y + 0.16],
                [0.148, HEAD_Y + 0.135],
                [0, HEAD_Y + 0.2],
                [-0.148, HEAD_Y + 0.135],
              ],
              seed + 91,
              0.004,
            )}
            fill={spec.veil}
            stroke={INK}
            strokeWidth={0.012}
          />
        ) : null}

        {/* peci */}
        {spec.peci ? (
          <g>
            <path
              d={roughPoly(
                [
                  [-0.175, HEAD_Y + 0.12],
                  [0.175, HEAD_Y + 0.12],
                  [0.163, HEAD_Y + 0.265],
                  [-0.163, HEAD_Y + 0.265],
                ],
                seed + 95,
                0.004,
              )}
              fill={spec.peci}
              stroke={INK}
              strokeWidth={0.016}
            />
            <path
              d={roughStroke(
                [
                  [-0.175, HEAD_Y + 0.135],
                  [0.175, HEAD_Y + 0.135],
                ],
                seed + 97,
                0.003,
                0,
              )}
              stroke="#2b2436"
              strokeWidth={0.016}
              strokeLinecap="round"
              fill="none"
            />
          </g>
        ) : null}

        {/* baseball cap */}
        {spec.cap ? (
          <g>
            <path
              d={roughPoly(
                [
                  [-0.2, HEAD_Y + 0.12],
                  [-0.14, HEAD_Y + 0.245],
                  [0.06, HEAD_Y + 0.245],
                  [0.19, HEAD_Y + 0.11],
                  [0.11, HEAD_Y + 0.075],
                  [-0.16, HEAD_Y + 0.085],
                ],
                seed + 101,
                0.005,
              )}
              fill={spec.cap}
              stroke={INK}
              strokeWidth={0.016}
            />
            <path
              d={roughPoly(
                [
                  [0.11, HEAD_Y + 0.085],
                  [0.34, HEAD_Y + 0.075],
                  [0.32, HEAD_Y + 0.005],
                  [0.1, HEAD_Y + 0.045],
                ],
                seed + 103,
                0.004,
              )}
              fill={spec.cap}
              stroke={INK}
              strokeWidth={0.015}
            />
          </g>
        ) : null}

        <Face pose={p} spec={spec} seed={seed} />

        {/* front arm */}
        <g transform={`rotate(${(p.headTilt * 180) / Math.PI} 0 ${HEAD_Y})`} />
        <Tube pts={[armR[0], armR[1]]} w={0.115} fill={spec.shirt} seed={seed + 45} />
        <Tube pts={[armR[1], armR[2]]} w={0.095} fill={spec.skin} seed={seed + 47} />
        <circle cx={armR[2][0]} cy={armR[2][1]} r={0.052} fill={spec.skin} stroke={INK} strokeWidth={0.016} />

        {children
          ? children({ handL: armL[2], handR: armR[2], head: [0, HEAD_Y + 0.2] })
          : null}
      </g>
    </g>
  );
};

/* ---- ready-made poses ------------------------------------------------- */

export const poseIdle = (t: number, seed = 0): Pose => ({
  bob: Math.sin(t * 2.1 + seed) * 0.008,
  armL: [0.12 + Math.sin(t * 2.1 + seed) * 0.03, 0.1],
  armR: [-0.12 - Math.sin(t * 2.1 + seed) * 0.03, 0.1],
  headTilt: Math.sin(t * 1.3 + seed) * 0.02,
});

export const poseWalk = (phase: number, stride = 0.55): Pose => {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return {
    bob: Math.abs(s) * 0.028 - 0.014,
    lean: 0.03,
    legL: [s * stride, -Math.max(0, c) * 0.5],
    legR: [-s * stride, -Math.max(0, -c) * 0.5],
    armL: [-s * stride * 0.8, 0.18],
    armR: [s * stride * 0.8, 0.18],
    headTilt: Math.sin(phase * 2) * 0.015,
  };
};

export const poseCarryHigh = (t: number): Pose => ({
  armL: [1.35, 0.55],
  armR: [-1.35, -0.55],
  bob: Math.sin(t * 4) * 0.01,
  lean: -0.04,
  brow: 0.2,
});

export const poseAngry = (t: number): Pose => ({
  lean: 0.05,
  armL: [0.9, 0.75 + Math.sin(t * 9) * 0.15],
  armR: [-0.75, -0.5],
  brow: -0.9,
  mouth: 0.35 + Math.sin(t * 11) * 0.2,
  eyes: "squint",
  headTilt: -0.05,
  bob: Math.sin(t * 3) * 0.006,
});

export const poseShock = (t: number, k = 1): Pose => ({
  lean: -0.12 * k,
  armL: [1.1 * k, 0.7 * k],
  armR: [-1.1 * k, -0.7 * k],
  brow: 1,
  eyes: "wide",
  mouth: 0.65,
  bob: 0.03 * k + Math.sin(t * 14) * 0.006 * k,
  headTilt: -0.06,
});

export const posePoint = (side: -1 | 1, amt = 1, t = 0): Pose => ({
  armL: side === -1 ? [1.45 * amt, 0.12] : [0.15, 0.2],
  armR: side === 1 ? [-1.45 * amt, -0.12] : [-0.15, 0.2],
  lean: side * 0.03 * amt,
  brow: 0.5 * amt,
  mouth: 0.12 * amt,
  bob: Math.sin(t * 3) * 0.005,
});

export const posePull = (amt: number, t: number): Pose => ({
  armL: [0.9 + amt * 0.3, 1.1 - amt * 0.5],
  armR: [-0.9 - amt * 0.3, -1.1 + amt * 0.5],
  lean: 0.16 * amt,
  bob: -0.02 * amt,
  brow: -0.3,
  mouth: 0.15 + Math.sin(t * 6) * 0.08,
});
