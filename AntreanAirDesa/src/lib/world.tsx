import React from "react";
import { Cam, Proj, V3 } from "./camera";
import { INK, P2, roughEllipse, roughPoly } from "./crayon";
import { At } from "./stage";
import { rnd } from "./math";
import { TapHead, ValveWheel } from "./props";
import { TapStream } from "./water";

/* ------------------------------------------------------------------ *
 * The one place the whole story happens, in metres.
 * x runs right, y up, z toward the camera.
 * ------------------------------------------------------------------ */

export const L = {
  pipeZ: -6.6,
  pipeY: 0.34,
  pipeFromX: -7.6,
  pipeToX: 3.2,
  jointX: 1.6,
  valveX: 0.2,
  tapX: 3.2,
  tapY: 0.85,
  towerX: 11.5,
  towerZ: -15,
  queueZ: -5.2,
  queue: [2.87, 2.0, 1.2, 0.35, -0.5],
  bimax: -1.6,
  bimaz: -4.0,
};

export const p3 = (x: number, y: number, z: number): V3 => [x, y, z];

/** a cylinder between two world points, drawn as a tapered quad */
export const Tube3D: React.FC<{
  proj: Proj;
  a: V3;
  b: V3;
  r: number;
  fill: string;
  outline?: number;
  opacity?: number;
}> = ({ proj, a, b, r, fill, outline = 3, opacity = 1 }) => {
  const pa = proj.project(a);
  const pb = proj.project(b);
  if (!pa || !pb) return null;
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const l = Math.hypot(dx, dy);
  if (l < 0.4) return null;
  const nx = -dy / l;
  const ny = dx / l;
  const wa = (r * pa.k) / 2;
  const wb = (r * pb.k) / 2;
  const d =
    `M${(pa.x + nx * wa).toFixed(1)} ${(pa.y + ny * wa).toFixed(1)} ` +
    `L${(pb.x + nx * wb).toFixed(1)} ${(pb.y + ny * wb).toFixed(1)} ` +
    `L${(pb.x - nx * wb).toFixed(1)} ${(pb.y - ny * wb).toFixed(1)} ` +
    `L${(pa.x - nx * wa).toFixed(1)} ${(pa.y - ny * wa).toFixed(1)} Z`;
  return (
    <path
      d={d}
      fill={fill}
      stroke={INK}
      strokeWidth={outline}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
};

const horizonY = (cam: Cam, proj: Proj): number => {
  const f = [proj.forward[0], 0, proj.forward[2]];
  const l = Math.hypot(f[0], f[2]) || 1;
  const far: V3 = [cam.pos[0] + (f[0] / l) * 4000, cam.pos[1], cam.pos[2] + (f[2] / l) * 4000];
  const p = proj.project(far);
  return p ? p.y : proj.H * 0.42;
};

/* ----------------------------- sky & ground ----------------------------- */

const Sky: React.FC<{ proj: Proj; hz: number }> = ({ proj, hz }) => (
  <g>
    <rect x={-60} y={-60} width={proj.W + 120} height={hz + 60} fill="#dceaf2" />
    <rect x={-60} y={-60} width={proj.W + 120} height={hz + 60} fill="url(#hatchX)" opacity={0.12} />
    {/* sun, warm */}
    <circle cx={proj.W * 0.76} cy={hz * 0.32} r={96} fill="#fbe6a8" opacity={0.55} />
    <circle cx={proj.W * 0.76} cy={hz * 0.32} r={54} fill="#fff4c9" opacity={0.9} />
    {/* clouds, a child's scribbled caps */}
    {[
      [0.22, 0.2, 1],
      [0.55, 0.12, 0.7],
      [0.88, 0.26, 0.55],
    ].map(([fx, fy, s], i) => (
      <g key={i} opacity={0.9 * s} transform={`translate(${fx * proj.W} ${fy * hz}) scale(${s})`}>
        <path
          d={roughPoly(
            [
              [-110, 0],
              [-70, -34],
              [-10, -48],
              [50, -30],
              [96, -6],
              [70, 10],
              [-60, 12],
            ],
            i + 5,
            4,
          )}
          fill="#fdfbf3"
          stroke="#cfd8dd"
          strokeWidth={3}
        />
      </g>
    ))}
    {/* far hills, two layers */}
    {[0, 1].map((layer) => {
      const base = hz + layer * 6;
      const col = layer === 0 ? "#b9cfae" : "#a3bf9a";
      const pts: P2[] = [];
      const n = 9;
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * proj.W;
        const bump = Math.sin(i * 1.7 + layer * 2.3) * (layer ? 34 : 56);
        pts.push([x, base - Math.abs(bump) - 14]);
      }
      pts.push([proj.W, base + 200], [0, base + 200]);
      return (
        <path
          key={layer}
          d={roughPoly(pts, 11 + layer, 5)}
          fill={col}
          opacity={layer === 0 ? 0.9 : 1}
          stroke="none"
        />
      );
    })}
  </g>
);

const Ground: React.FC<{ proj: Proj; hz: number }> = ({ proj, hz }) => {
  const lines: React.ReactNode[] = [];
  for (let xi = -15; xi <= 15; xi += 3) {
    const a = proj.project([xi, 0, -34]);
    const b = proj.project([xi, 0, 16]);
    if (!a || !b) continue;
    lines.push(
      <line key={`x${xi}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#a48c5c" strokeWidth={2} opacity={0.28} />,
    );
  }
  for (let zi = -33; zi <= 15; zi += 3) {
    const a = proj.project([-16, 0, zi]);
    const b = proj.project([16, 0, zi]);
    if (!a || !b) continue;
    const o = Math.max(0.06, Math.min(0.32, 0.3 + zi * 0.006));
    lines.push(
      <line key={`z${zi}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#a48c5c" strokeWidth={2} opacity={o} />,
    );
  }
  return (
    <g>
      <rect x={-60} y={hz - 2} width={proj.W + 120} height={proj.H - hz + 120} fill="#cfbf93" />
      <rect x={-60} y={hz - 2} width={proj.W + 120} height={proj.H - hz + 120} fill="url(#hatchB)" opacity={0.34} />
      {lines}
    </g>
  );
};

/* ----------------------------- village pieces ----------------------------- */

const House: React.FC<{
  w?: number;
  h?: number;
  rh?: number;
  wall: string;
  roof: string;
  seed?: number;
  door?: string;
}> = ({ w = 3.4, h = 2.3, rh = 1.25, wall, roof, seed = 1, door = "#8a6a44" }) => {
  const hw = w / 2;
  return (
    <g>
      <path
        d={roughPoly(
          [
            [-hw, 0],
            [hw, 0],
            [hw, h],
            [-hw, h],
          ],
          seed,
          0.02,
        )}
        fill={wall}
        stroke={INK}
        strokeWidth={0.035}
      />
      <path
        d={roughPoly(
          [
            [-hw - 0.28, h],
            [0, h + rh],
            [hw + 0.28, h],
            [hw + 0.28, h - 0.14],
            [0, h + rh - 0.2],
            [-hw - 0.28, h - 0.14],
          ],
          seed + 3,
          0.02,
        )}
        fill={roof}
        stroke={INK}
        strokeWidth={0.035}
      />
      <path
        d={roughPoly(
          [
            [-0.36, 0],
            [0.36, 0],
            [0.36, 1.05],
            [0, 1.28],
            [-0.36, 1.05],
          ],
          seed + 5,
          0.012,
        )}
        fill={door}
        stroke={INK}
        strokeWidth={0.03}
      />
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * (hw - 0.95)} 1.35)`}>
          <rect x={-0.34} y={-0.34} width={0.68} height={0.6} fill="#f7eec8" stroke={INK} strokeWidth={0.03} />
          <line x1={0} y1={-0.34} x2={0} y2={0.26} stroke={INK} strokeWidth={0.025} />
          <line x1={-0.34} y1={-0.04} x2={0.34} y2={-0.04} stroke={INK} strokeWidth={0.025} />
        </g>
      ))}
    </g>
  );
};

const Tree: React.FC<{ s?: number; seed?: number; crown?: string }> = ({
  s = 1,
  seed = 2,
  crown = "#7fa75e",
}) => (
  <g transform={`scale(${s})`}>
    <path
      d={roughPoly(
        [
          [-0.13, 0],
          [0.13, 0],
          [0.09, 1.5],
          [-0.09, 1.5],
        ],
        seed,
        0.01,
      )}
      fill="#8a6440"
      stroke={INK}
      strokeWidth={0.028}
    />
    {[
      [0, 2.25, 0.98],
      [-0.62, 1.86, 0.72],
      [0.62, 1.88, 0.7],
      [0.1, 1.62, 0.62],
    ].map(([cx, cy, r], i) => (
      <path
        key={i}
        d={roughEllipse(cx, cy, r, r * 0.92, seed + i * 3, 0.035, 12)}
        fill={i === 0 ? crown : i % 2 ? "#6f9a51" : "#8cb56a"}
        stroke={INK}
        strokeWidth={0.026}
      />
    ))}
  </g>
);

const Fence: React.FC<{ proj: Proj; z: number; from: number; to: number }> = ({ proj, z, from, to }) => {
  const posts: React.ReactNode[] = [];
  for (let x = from; x <= to; x += 2.2) {
    posts.push(
      <Tube3D key={`p${x}`} proj={proj} a={[x, 0, z]} b={[x, 1.0, z]} r={0.1} fill="#b28a5c" />,
    );
  }
  return (
    <g>
      <Tube3D proj={proj} a={[from, 0.72, z]} b={[to, 0.72, z]} r={0.07} fill="#c1996a" />
      <Tube3D proj={proj} a={[from, 0.36, z]} b={[to, 0.36, z]} r={0.07} fill="#c1996a" />
      {posts}
    </g>
  );
};

const WaterTower: React.FC<{ proj: Proj }> = ({ proj }) => {
  const x = L.towerX;
  const z = L.towerZ;
  return (
    <g>
      <Tube3D proj={proj} a={[x - 0.7, 0, z]} b={[x - 0.45, 3.0, z]} r={0.2} fill="#9aa3ad" />
      <Tube3D proj={proj} a={[x + 0.7, 0, z]} b={[x + 0.45, 3.0, z]} r={0.2} fill="#9aa3ad" />
      <Tube3D proj={proj} a={[x, 0.9, z + 0.6]} b={[x, 3.0, z + 0.2]} r={0.13} fill="#8f98a2" />
      <At proj={proj} p={[x, 2.95, z]}>
        <g>
          <path
            d={roughPoly(
              [
                [-1.55, 0],
                [1.55, 0],
                [1.55, 1.5],
                [-1.55, 1.5],
              ],
              21,
              0.03,
            )}
            fill="#a8b3bd"
            stroke={INK}
            strokeWidth={0.04}
          />
          <path
            d={roughPoly(
              [
                [-1.7, 1.5],
                [1.7, 1.5],
                [0, 2.1],
              ],
              23,
              0.02,
            )}
            fill="#8b96a1"
            stroke={INK}
            strokeWidth={0.04}
          />
          <path
            d={roughPoly(
              [
                [-1.55, 0.55],
                [1.55, 0.55],
                [1.55, 0.85],
                [-1.55, 0.85],
              ],
              25,
              0.02,
            )}
            fill="#cfd8e0"
            stroke={INK}
            strokeWidth={0.03}
          />
          <path
            d={roughPoly(
              [
                [-1.55, 1.5],
                [1.55, 1.5],
                [1.55, 1.5],
                [-1.55, 1.5],
              ],
              27,
              0.01,
            )}
            fill="none"
            stroke={INK}
            strokeWidth={0.02}
          />
        </g>
      </At>
    </g>
  );
};

/* ------------------------------- the pipeline ------------------------------- */

export const Pipeline: React.FC<{
  proj: Proj;
  slip: number;
  shake: number;
  valveAngle: number;
  burst: number;
  flow: number;
  t: number;
  collarSpin: number;
  /** vertical offset of the whole right-hand run once it lets go */
  lift?: number;
}> = ({ proj, slip, shake, valveAngle, burst, flow, t, collarSpin, lift = 0 }) => {
  const wob = Math.sin(t * 42) * shake * 0.035;
  const dy = wob + slip * 0.16 + lift;
  const dz = slip * 0.24;
  const gap = burst * 0.34;

  return (
    <g>
      {/* left run */}
      <Tube3D proj={proj} a={[L.pipeFromX, L.pipeY, L.pipeZ]} b={[L.jointX - 0.16, L.pipeY + wob * 0.4, L.pipeZ]} r={0.23} fill="#9fb0bd" />
      {/* right run, knocked out of line */}
      <Tube3D
        proj={proj}
        a={[L.jointX + 0.16 + gap, L.pipeY + dy, L.pipeZ + dz]}
        b={[L.pipeToX, L.pipeY + dy * 0.5, L.pipeZ + dz * 0.5]}
        r={0.23}
        fill="#9fb0bd"
      />
      {/* riser to the tap */}
      <Tube3D proj={proj} a={[L.tapX, L.pipeY, L.pipeZ + dz * 0.5]} b={[L.tapX, L.tapY + 0.07, L.pipeZ + dz * 0.5]} r={0.2} fill="#9fb0bd" />

      {/* collars */}
      {[-5.4, -3.0, 2.6].map((x) => (
        <Tube3D key={x} proj={proj} a={[x, L.pipeY + 0.02, L.pipeZ]} b={[x, L.pipeY + 0.02, L.pipeZ + 0.001]} r={0.34} fill="#7f8e9b" outline={2} />
      ))}

      {/* the joint itself: the part the story turns on */}
      <At proj={proj} p={[L.jointX, L.pipeY + 0.16 + dy * 0.6, L.pipeZ + dz * 0.6]} rotate={collarSpin}>
        <g>
          <path
            d={roughPoly(
              [
                [-0.2, -0.2],
                [0.2, -0.2],
                [0.2, 0.2],
                [-0.2, 0.2],
              ],
              31 + Math.round(burst * 9),
              0.012,
            )}
            fill="#8896a3"
            stroke={INK}
            strokeWidth={0.03}
          />
          {burst < 0.4 ? (
            <path d={roughEllipse(0, 0, 0.14, 0.145, 33, 0.01, 12)} fill="#6d7c89" stroke={INK} strokeWidth={0.02} />
          ) : null}
        </g>
      </At>

      {/* valve wheel sits on the pipe */}
      <At proj={proj} p={[L.valveX, L.pipeY + 0.26, L.pipeZ + 0.02]}>
        <ValveWheel angle={valveAngle} scale={1.35} />
      </At>

      {/* the tap */}
      <At proj={proj} p={[L.tapX, L.tapY, L.pipeZ + dz * 0.5 + 0.02]}>
        <TapHead flow={flow} />
      </At>

      {/* pipe supports */}
      {[-5.4, -1.4, 2.6].map((x) => (
        <At key={`s${x}`} proj={proj} p={[x, 0, L.pipeZ]}>
          <path
            d={roughPoly(
              [
                [-0.24, 0],
                [0.24, 0],
                [0.2, 0.3],
                [-0.2, 0.3],
              ],
              41,
              0.012,
            )}
            fill="#b7ab92"
            stroke={INK}
            strokeWidth={0.022}
          />
        </At>
      ))}

      {/* the stream into the bucket, drawn behind the people */}
      {flow > 0.03 ? (
        <At proj={proj} p={[L.tapX + 0.26, L.tapY + 0.38, L.pipeZ + 0.1]}>
          <TapStream t={t} flow={flow} fall={0.35} />
        </At>
      ) : null}
    </g>
  );
};

/* ------------------------------- the whole village ------------------------------- */

export const VillageBack: React.FC<{
  proj: Proj;
  slip: number;
  shake: number;
  valveAngle: number;
  burst: number;
  flow: number;
  t: number;
  collarSpin: number;
  lift?: number;
}> = ({ proj, slip, shake, valveAngle, burst, flow, t, collarSpin, lift }) => {
  const hz = horizonY(proj.cam, proj);

  const houses: Array<[number, number, number, string, number]> = [
    [-13.5, -21, 1.0, "#e8c9a0", 1],
    [-8.2, -19.5, 1.15, "#d8b48c", 2],
    [-2.4, -22.5, 0.95, "#e3caa8", 3],
    [4.2, -20.2, 1.1, "#dcc4a4", 4],
    [10.4, -22.8, 1.0, "#e0c39c", 5],
    [15.0, -18.5, 1.05, "#d6bb95", 6],
  ];

  return (
    <g>
      <Sky proj={proj} hz={hz} />
      <Ground proj={proj} hz={hz} />
      {/* a dirt path toward the tap */}
      {(
        [
          [[-9, 0, -6.0], [3.4, 0, -6.0], [3.4, 0, -3.2], [-9, 0, -3.2]],
        ] as V3[][]
      ).map((q, i) => {
        const ps = q.map((p) => proj.project(p));
        if (ps.some((p) => !p)) return null;
        return (
          <path
            key={i}
            d={roughPoly(
              ps.map((p) => [p!.x, p!.y] as P2),
              61,
              3,
            )}
            fill="#d8c9a2"
            opacity={0.85}
          />
        );
      })}

      {houses.map(([x, z, s, wall], i) => (
        <At key={`h${i}`} proj={proj} p={[x, 0, z]}>
          <g transform={`scale(${s}) translate(0 0)`}>
            <House w={3.2} h={2.2} wall={wall} roof={i % 2 ? "#a9614a" : "#8e5442"} seed={i * 7 + 3} />
          </g>
        </At>
      ))}
      {/* trees */}
      <At proj={proj} p={[-10.8, 0, -12.4]}>
        <Tree s={1.25} seed={9} />
      </At>
      <At proj={proj} p={[8.6, 0, -13.2]}>
        <Tree s={1.4} seed={14} crown="#6f9a51" />
      </At>
      <At proj={proj} p={[-6.2, 0, -11.0]}>
        <Tree s={0.95} seed={19} crown="#86ae62" />
      </At>
      <At proj={proj} p={[12.6, 0, -11.6]}>
        <Tree s={1.05} seed={23} crown="#7ba35c" />
      </At>
      <At proj={proj} p={[-15.2, 0, -9.4]}>
        <Tree s={1.1} seed={27} crown="#8cb56a" />
      </At>
      <At proj={proj} p={[16.4, 0, -7.6]}>
        <Tree s={0.9} seed={31} crown="#79a057" />
      </At>

      <Fence proj={proj} z={-8.4} from={-13} to={13} />
      <WaterTower proj={proj} />

      <Pipeline
        proj={proj}
        slip={slip}
        shake={shake}
        valveAngle={valveAngle}
        burst={burst}
        flow={flow}
        t={t}
        collarSpin={collarSpin}
        lift={lift}
      />
    </g>
  );
};

/** soft depth-of-field: how much to blur something n metres past the focus */
export const dof = (proj: Proj, p: V3, focus: number, strength = 0.9): number => {
  const d = Math.abs(proj.depth(p) - focus);
  return Math.min(6, Math.max(0, (d - 3) * strength));
};

export const rndSeed = (i: number) => rnd(i, 7);
