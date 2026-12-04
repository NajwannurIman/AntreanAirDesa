import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CrayonFrame, DrawItem, Stage, Subtitle, TitleCard, W, H } from "../lib/stage";
import { Cam, V3, lerpCam, makeProj } from "../lib/camera";
import { clamp, prog, smoothstep } from "../lib/math";
import {
  Character,
  Pose,
  poseIdle,
  poseWalk,
  poseAngry,
  poseShock,
  posePoint,
} from "../lib/character";
import { Bucket, Drum } from "../lib/props";
import { VillageBack } from "../lib/world";
import { Soundtrack, mouthOpen, subtitleAt } from "../lib/audio";
import {
  CAST,
  FPS,
  LINES,
  SHOT_EASE,
  camAt,
  darman1,
  flowAt,
  shakeAt,
  speakerAt,
} from "../data/script";

/* ------------------------------- shot list ------------------------------- */

const SHOTS: Array<{ from: number; to: number; a: Cam; b: Cam }> = [
  // 1 — the queue, wide, no close-up to open
  { from: 0, to: 150, a: camAt([1.4, 0.9, -5.4], 15.5, 12, 3.0, 46), b: camAt([1.4, 0.9, -5.4], 13.4, 10, 2.8, 46) },
  { from: 150, to: 300, a: camAt([2.3, 0.95, -5.5], 8.6, -24, 1.85, 42), b: camAt([2.3, 0.95, -5.5], 7.9, -19, 1.8, 42) },
  // 2 — Darman arrives; the camera pans to him, it does not zoom onto him
  { from: 300, to: 470, a: camAt([1.6, 0.95, -5.4], 14.2, 12, 2.7, 46), b: camAt([-4.0, 0.95, -6.0], 12.2, 9, 2.45, 46) },
  { from: 470, to: 600, a: camAt([-4.6, 1.0, -6.0], 7.4, -34, 1.95, 42), b: camAt([-4.0, 1.0, -6.0], 6.8, -28, 1.9, 42) },
  // 3 — he pushes through; the camera tracks the line, not his face
  { from: 600, to: 800, a: camAt([-2.6, 0.95, -5.7], 12.4, 7, 2.5, 46), b: camAt([0.2, 0.95, -5.7], 11.2, 5, 2.4, 46) },
  { from: 800, to: 960, a: camAt([1.3, 0.95, -5.3], 6.8, -32, 1.75, 42), b: camAt([1.3, 0.95, -5.3], 6.1, -27, 1.7, 42) },
  // 4 — the drum and the pipe in one frame, from low down
  { from: 960, to: 1120, a: camAt([1.9, 0.55, -6.15], 7.8, -5, 1.35, 44), b: camAt([1.9, 0.55, -6.15], 6.9, 1, 1.3, 44) },
  { from: 1120, to: 1320, a: camAt([2.0, 0.85, -6.0], 7.6, 30, 1.8, 44), b: camAt([2.0, 0.85, -6.0], 6.9, 25, 1.75, 44) },
  // 5 — the water gives up
  { from: 1320, to: 1470, a: camAt([3.1, 0.9, -6.0], 6.6, -16, 1.65, 42), b: camAt([3.1, 0.9, -6.0], 6.0, -10, 1.6, 42) },
  { from: 1470, to: 1590, a: camAt([1.3, 0.95, -5.5], 10.8, 18, 2.3, 46), b: camAt([1.3, 0.95, -5.5], 10.2, 14, 2.25, 46) },
  // 6 — Bima steps out from behind the drum, so the camera can see him
  { from: 1590, to: 1710, a: camAt([-0.5, 0.95, -4.7], 6.6, -34, 1.65, 42), b: camAt([-0.5, 0.95, -4.7], 5.9, -30, 1.6, 42) },
  { from: 1710, to: 1800, a: camAt([1.3, 0.95, -5.6], 8.9, 10, 1.9, 44), b: camAt([1.3, 0.95, -5.6], 8.3, 8, 1.85, 44) },
];

const cameraFor = (f: number): Cam => {
  const s = SHOTS.find((x) => f >= x.from && f < x.to) ?? SHOTS[SHOTS.length - 1];
  const k = SHOT_EASE(clamp((f - s.from) / Math.max(1, s.to - s.from)));
  return lerpCam(s.a, s.b, k);
};

/* ------------------------------- the queue ------------------------------- */

const QUEUE: Array<{ id: string; x: number; z: number; fill0: number }> = [
  { id: "warga3", x: 2.87, z: -5.2, fill0: 0.22 },
  { id: "warga1", x: 2.0, z: -5.2, fill0: 0.34 },
  { id: "sari", x: 1.2, z: -5.2, fill0: 0.3 },
  { id: "warga2", x: 0.35, z: -5.2, fill0: 0.2 },
  { id: "warga4", x: -0.5, z: -5.2, fill0: 0.14 },
];

export const Part1: React.FC = () => {
  const raw = useCurrentFrame();
  const f = raw - (raw % 2); // drawn on twos, like a hand-animated film
  const t = f / FPS;

  const cam = cameraFor(f);
  const proj = makeProj(cam, W, H);

  const flow = flowAt(1, f);
  const shake = shakeAt(1, f);
  const slip = smoothstep(prog(f, 1046, 1150));
  const [dx, dz] = darman1(f);

  // ---- the drum: carried, set down, then rolling into the pipe ----
  const carried = f < 940;
  const drumX = carried
    ? dx + 0.52
    : f < 1000
      ? 2.6
      : 2.6 - 0.66 * smoothstep(prog(f, 1000, 1046));
  const drumZ = carried ? dz : -6.25;
  const drumY = carried
    ? 0.45
    : f < 1000
      ? 0.45 * (1 - smoothstep(prog(f, 940, 1000)))
      : Math.abs(Math.sin((f - 1000) * 0.4)) * 0.035 * (1 - prog(f, 1000, 1046));
  const drumSpin = carried ? 0 : -((2.6 - drumX) / 0.32) * 57.3;

  // ---- Bu Sari: shoved, she steps back toward the pipe, then the drum clips her bucket ----
  const sariBack = smoothstep(prog(f, 760, 820)) * (1 - smoothstep(prog(f, 900, 960)));
  const sariZ = -5.2 - 0.34 * sariBack;
  const sariTip = 0.85 * smoothstep(prog(f, 786, 806)) * (1 - smoothstep(prog(f, 858, 906)));
  const sariFill = 0.3 - 0.26 * smoothstep(prog(f, 790, 850));

  // ---- Bima steps forward for the cliffhanger ----
  const bimaK = smoothstep(prog(f, 1600, 1668));
  const bimaX = -1.6 + (-0.2 + 1.6) * bimaK;
  const bimaZ = -4.0 + (-4.55 + 4.0) * bimaK;

  const sp = speakerAt(1, f);

  const items: DrawItem[] = [];

  /* villagers in the line */
  QUEUE.forEach((q, i) => {
    const spec = CAST[q.id];
    const talking = sp === q.id;
    const z = q.id === "sari" ? sariZ : q.z;
    let pose: Pose = {
      ...poseIdle(t, i * 1.7),
      mouth: mouthOpen(1, q.id, f),
    };
    if (talking) {
      pose = {
        ...pose,
        brow: 0.35,
        headTilt: Math.sin(t * 2.4 + i) * 0.04,
        armR: [-0.45 - Math.sin(t * 6.5 + i) * 0.18, 0.42],
      };
    }
    if (q.id === "sari") {
      if (f > 640 && f < 760) pose = { ...pose, ...poseAngry(t), mouth: pose.mouth };
      if (f > 780 && f < 900)
        pose = { ...pose, ...poseShock(t, 0.7), mouth: pose.mouth, lean: -0.16 };
      if (f > 1230 && f < 1330)
        pose = { ...pose, ...posePoint(1, 0.9, t), mouth: pose.mouth };
      if (f > 1440 && f < 1540)
        pose = { ...pose, ...poseShock(t, 0.6), mouth: pose.mouth };
    }
    if (q.id === "warga3") {
      // the one at the tap holds the bucket out under the spout
      pose = { ...pose, armR: [1.35, -0.35], headTilt: 0.03 };
    }
    if (q.id === "warga2" && f > 880 && f < 970) {
      pose = { ...pose, ...poseAngry(t), mouth: pose.mouth };
    }

    const fill =
      q.id === "sari"
        ? clamp(sariFill)
        : clamp(q.fill0 + 0.34 * smoothstep(prog(f, 60, 1400)));

    items.push({
      key: q.id,
      at: [q.x, 0, z],
      shadow: 0.14,
      render: () => (
        <Character spec={spec} pose={pose}>
          {({ handR }) => (
            <Bucket
              x={handR[0]}
              y={handR[1] - 0.36}
              fill={fill}
              seed={i + 3}
              tip={q.id === "sari" ? sariTip : 0}
            />
          )}
        </Character>
      ),
    });
  });

  /* Bima */
  const bimaTalking = sp === "bima";
  let bimaPose: Pose = {
    ...poseIdle(t, 4),
    mouth: mouthOpen(1, "bima", f),
  };
  if (bimaTalking) {
    bimaPose = { ...bimaPose, brow: 0.4, headTilt: Math.sin(t * 2.2) * 0.035 };
  }
  if (f > 1590 && f < 1800) {
    bimaPose = { ...bimaPose, ...posePoint(1, 0.95, t), mouth: bimaPose.mouth };
  }
  if (f > 990 && f < 1120) {
    bimaPose = { ...bimaPose, ...posePoint(1, 0.7, t), mouth: bimaPose.mouth };
  }
  items.push({
    key: "bima",
    at: [bimaX, 0, bimaZ],
    shadow: 0.14,
    render: () => <Character spec={CAST["bima"]} pose={bimaPose} />,
  });

  /* Pak Darman */
  let darmanPose: Pose;
  if (f < 940) {
    darmanPose = { ...poseWalk(t * 6.2), mouth: mouthOpen(1, "darman", f) };
  } else {
    darmanPose = {
      ...poseIdle(t, 9),
      mouth: mouthOpen(1, "darman", f),
      armL: [0.42, 0.5],
      armR: [-0.42, -0.5],
      lean: 0.03,
    };
  }
  if (f > 960 && f < 1040) {
    darmanPose = { ...darmanPose, lean: 0.12, bob: -0.03 };
  }
  if (sp === "darman") {
    darmanPose = { ...darmanPose, brow: -0.55, headTilt: Math.sin(t * 4) * 0.03, blush: 0.18 };
  }
  if (f > 1120 && f < 1330) {
    darmanPose = { ...darmanPose, armR: [-1.15, -0.5], armL: [0.2, 0.3], brow: -0.4 };
  }
  if (f > 1540 && f < 1700) {
    darmanPose = { ...darmanPose, armL: [1.1, 0.7], armR: [-1.1, -0.7], brow: 0.2 };
  }

  items.push({
    key: "darman",
    at: [dx, 0, dz],
    shadow: 0.16,
    render: () => <Character spec={CAST["darman"]} pose={darmanPose} />,
  });

  /* the drum */
  items.push({
    key: "drum",
    at: [drumX, drumY, drumZ],
    shadow: f < 940 ? 0 : 0.18,
    render: () => <Drum fill={0.72} spin={drumSpin} scale={1} />,
  });

  /* knock a little dust at the moment the drum meets the pipe */
  const impact = f >= 1046 && f < 1120 ? 1 - prog(f, 1046, 1120) : 0;

  return (
    <AbsoluteFill>
      <CrayonFrame>
        <VillageBack
          proj={proj}
          slip={slip}
          shake={shake}
          valveAngle={0}
          burst={0}
          flow={flow}
          t={t}
          collarSpin={slip * 12}
        />
        <Stage proj={proj} items={items} />

        {impact > 0.02 ? (
          <g opacity={impact * 0.6}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              const p = proj.project([1.62 + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.25, -6.5]);
              if (!p) return null;
              return (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y - 30}
                  r={(10 + i * 3) * impact}
                  fill="#cbbd9c"
                  opacity={0.5}
                />
              );
            })}
          </g>
        ) : null}

        {f < 96 ? (
          <TitleCard
            title="ANTREAN AIR DESA"
            sub="Bagian 1 — Si Paling Duluan"
            opacity={Math.min(1, smoothstep(prog(f, 4, 24)) * (1 - smoothstep(prog(f, 68, 96))))}
          />
        ) : null}

        {subtitleAt(1, f) ? <Subtitle text={subtitleAt(1, f) as string} seed={5} /> : null}
      </CrayonFrame>
      <Soundtrack part={1} />
    </AbsoluteFill>
  );
};
