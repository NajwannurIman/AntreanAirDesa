import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CrayonFrame, DrawItem, Stage, Subtitle, TitleCard, W, H } from "../lib/stage";
import { Cam, lerpCam, makeProj } from "../lib/camera";
import { clamp, prog, smoothstep } from "../lib/math";
import {
  Character,
  Pose,
  poseIdle,
  poseWalk,
  posePull,
  poseShock,
  posePoint,
} from "../lib/character";
import { Bucket, Drum } from "../lib/props";
import { VillageBack } from "../lib/world";
import { Soundtrack, mouthOpen, subtitleAt } from "../lib/audio";
import { Jet, Splash, Rain } from "../lib/water";
import { INK, roughPoly } from "../lib/crayon";
import {
  CAST,
  FPS,
  SHOT_EASE,
  camAt,
  flowAt,
  shakeAt,
  speakerAt,
} from "../data/script";

/* ------------------------------- shot list ------------------------------- */

const SHOTS: Array<{ from: number; to: number; a: Cam; b: Cam }> = [
  // 1 — the whole place, exactly as Part 1 left it
  { from: 0, to: 160, a: camAt([1.4, 0.95, -5.5], 13.6, 12, 2.6, 46), b: camAt([1.4, 0.95, -5.5], 12.4, 10, 2.5, 46) },
  { from: 160, to: 300, a: camAt([-1.4, 0.95, -6.0], 8.6, -8, 1.9, 42), b: camAt([0.4, 0.95, -6.0], 7.6, -6, 1.85, 42) },
  // 2 — the hand on the valve, which the brief asks us to actually show
  { from: 300, to: 470, a: camAt([0.2, 0.72, -6.2], 4.6, -26, 1.5, 40), b: camAt([0.2, 0.72, -6.2], 4.0, -22, 1.45, 40) },
  { from: 470, to: 660, a: camAt([0.6, 0.8, -6.1], 6.8, -14, 1.6, 42), b: camAt([0.6, 0.8, -6.1], 6.2, -11, 1.55, 42) },
  // 3 — Darman loses patience
  { from: 660, to: 810, a: camAt([1.4, 0.95, -5.8], 9.6, 20, 2.1, 46), b: camAt([1.4, 0.95, -5.8], 8.9, 17, 2.05, 46) },
  { from: 810, to: 960, a: camAt([1.7, 0.8, -6.0], 7.0, 26, 1.75, 44), b: camAt([1.7, 0.8, -6.0], 6.4, 23, 1.7, 44) },
  // 4 — the held breath
  { from: 960, to: 1140, a: camAt([1.2, 0.95, -5.9], 10.0, 6, 1.9, 44), b: camAt([1.2, 0.95, -5.9], 9.4, 5, 1.87, 44) },
  { from: 1140, to: 1320, a: camAt([1.2, 0.9, -5.9], 8.8, 4, 1.8, 44), b: camAt([1.2, 0.9, -5.9], 8.2, 3, 1.78, 44) },
  // 5 — the joint lets go
  { from: 1320, to: 1420, a: camAt([1.9, 1.5, -6.2], 9.8, -4, 1.5, 46), b: camAt([1.9, 1.6, -6.2], 9.2, -3, 1.5, 46) },
  { from: 1420, to: 1560, a: camAt([2.6, 1.2, -5.6], 9.4, 10, 1.7, 48), b: camAt([2.6, 1.1, -5.6], 8.8, 9, 1.7, 48) },
  // 6 — the buckets fill, seen from above so the surface is visible
  { from: 1560, to: 1690, a: camAt([2.3, 0.5, -5.4], 3.9, -14, 1.85, 40), b: camAt([2.3, 0.5, -5.4], 3.5, -12, 1.8, 40) },
  { from: 1690, to: 1800, a: camAt([2.2, 0.9, -5.6], 10.8, 6, 1.95, 46), b: camAt([2.2, 0.9, -5.6], 10.2, 5, 1.9, 46) },
];

const cameraFor = (f: number): Cam => {
  const s = SHOTS.find((x) => f >= x.from && f < x.to) ?? SHOTS[SHOTS.length - 1];
  const k = SHOT_EASE(clamp((f - s.from) / Math.max(1, s.to - s.from)));
  return lerpCam(s.a, s.b, k);
};

const QUEUE: Array<{ id: string; x: number; z: number; fill0: number }> = [
  { id: "warga3", x: 2.87, z: -5.2, fill0: 0.05 },
  { id: "warga1", x: 2.0, z: -5.2, fill0: 0.08 },
  { id: "sari", x: 1.2, z: -5.2, fill0: 0.05 },
  { id: "warga2", x: 0.35, z: -5.2, fill0: 0.04 },
  { id: "warga4", x: -0.5, z: -5.2, fill0: 0.03 },
];

const TOTO_PATH: Array<[number, number, number]> = [
  [0, -6.5, -6.05],
  [110, -4.6, -6.05],
  [210, -1.9, -6.05],
  [300, 0.2, -6.05],
];
const sampleToto = (f: number): [number, number] => {
  if (f <= TOTO_PATH[0][0]) return [TOTO_PATH[0][1], TOTO_PATH[0][2]];
  for (let i = 0; i < TOTO_PATH.length - 1; i++) {
    const [f0, x0, z0] = TOTO_PATH[i];
    const [f1, x1, z1] = TOTO_PATH[i + 1];
    if (f <= f1) {
      const t = smoothstep((f - f0) / Math.max(1, f1 - f0));
      return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
    }
  }
  const l = TOTO_PATH[TOTO_PATH.length - 1];
  return [l[1], l[2]];
};

export const Part2: React.FC = () => {
  const raw = useCurrentFrame();
  const f = raw - (raw % 2);
  const t = f / FPS;

  const cam = cameraFor(f);
  const proj = makeProj(cam, W, H);

  const flow = flowAt(2, f);
  const shake = shakeAt(2, f);
  const burst = smoothstep(prog(f, 1318, 1352));
  const lift = burst * 0.1;
  const collarSpin = burst * 210;
  const sp = speakerAt(2, f);

  // ---- Kang Toto ----
  const [totoX, totoZ] = sampleToto(f);
  const valveAngle =
    f < 320 ? 0 : 130 * smoothstep(prog(f, 320, 560)) + Math.sin(f * 0.8) * 2 * (f > 560 ? 1 : 0);

  // ---- Pak Darman: waits, then is taken off his feet ----
  const darmanStand = f < 660 ? 2.6 : 2.6 - 0.7 * smoothstep(prog(f, 660, 800));
  const darmanDrift = 1.9 - 0.35 * smoothstep(prog(f, 960, 1300));
  const darmanBaseX = f < 660 ? 2.6 : f < 960 ? darmanStand : darmanDrift;
  const darmanBaseZ = -5.95 + 0.25 * smoothstep(prog(f, 660, 800));

  const flight = prog(f, 1336, 1470);
  const flying = f >= 1336 && f < 1470;
  const launched = f >= 1470;
  const darmanX = flying
    ? darmanBaseX + (3.9 - darmanBaseX) * flight
    : launched
      ? 3.9
      : darmanBaseX;
  const darmanZ = flying
    ? darmanBaseZ + (-4.05 - darmanBaseZ) * flight
    : launched
      ? -4.05
      : darmanBaseZ;
  const darmanY = flying ? 4 * 1.55 * flight * (1 - flight) : 0;
  const darmanRot = flying
    ? -105 * Math.sin(flight * Math.PI)
    : launched
      ? -72 + 6 * Math.sin((f - 1470) * 0.12) * Math.max(0, 1 - (f - 1470) / 90)
      : 0;

  // ---- the drum ----
  const drumFlight = prog(f, 1340, 1500);
  const drumFly = f >= 1340 && f < 1500;
  const drumX = drumFly ? 1.94 + (4.7 - 1.94) * drumFlight : f >= 1500 ? 4.7 : 1.94;
  const drumZ = drumFly ? -6.25 + (-6.4 + 6.25) * drumFlight : f >= 1500 ? -6.4 : -6.25;
  const drumY = drumFly ? 4 * 1.95 * drumFlight * (1 - drumFlight) : 0;
  const drumSpin = drumFly ? 520 * drumFlight : f >= 1500 ? 520 + 18 : 0;

  // ---- the peci: knocked off, it arcs up and comes down on its own ----
  const peciFlight = prog(f, 1340, 1600);
  const peciActive = f >= 1340;
  const peciX = darmanBaseX + 1.7 * peciFlight;
  const peciY = Math.max(
    0,
    1.9 - 2.7 * peciFlight + 1.35 * Math.sin(peciFlight * Math.PI),
  );
  const peciZ = darmanBaseZ + 0.35 * peciFlight;

  // ---- the geyser ----
  const geyserPow = smoothstep(prog(f, 1322, 1372)) * (1 - 0.45 * smoothstep(prog(f, 1580, 1740)));

  // ---- recoil: everyone steps back when it goes ----
  const recoil = smoothstep(prog(f, 1330, 1392)) * (1 - smoothstep(prog(f, 1560, 1660)));
  const recoilSettled = smoothstep(prog(f, 1330, 1392));

  // ---- buckets filling in the last scene ----
  const fillK = smoothstep(prog(f, 1600, 1760));

  const items: DrawItem[] = [];

  /* ---- villagers ---- */
  QUEUE.forEach((q, i) => {
    const spec = CAST[q.id];
    const talking = sp === q.id;
    const back = f > 1330 ? recoilSettled * 0.34 * (1 - smoothstep(prog(f, 1660, 1740)) * 0.5) : 0;
    let pose: Pose = { ...poseIdle(t, i * 1.9), mouth: mouthOpen(2, q.id, f) };
    if (talking) {
      pose = { ...pose, brow: 0.35, headTilt: Math.sin(t * 2.6 + i) * 0.04, armR: [-0.5 - Math.sin(t * 7 + i) * 0.2, 0.4] };
    }
    if (q.id === "sari" && f > 790 && f < 900) pose = { ...pose, ...posePoint(1, 0.95, t), mouth: pose.mouth };
    if (f > 1330 && f < 1600) pose = { ...pose, ...poseShock(t, 0.9 * recoil + 0.1), mouth: pose.mouth };
    if (q.id === "sari" && f > 1590) pose = { ...pose, mouth: mouthOpen(2, "sari", f), brow: 0.8, eyes: "wide", armR: [0.95, 0.3] };
    if (q.id === "warga1" && f > 1660) pose = { ...pose, mouth: mouthOpen(2, "warga1", f), brow: 0.7, armL: [0.9, 0.35] };

    const fill =
      q.id === "warga3"
        ? clamp(0.05 + 0.06 * fillK)
        : q.id === "warga1"
          ? clamp(0.08 + 0.9 * fillK)
          : q.id === "sari"
            ? clamp(0.05 + 0.95 * fillK)
            : clamp(0.04 + 0.55 * fillK);

    items.push({
      key: q.id,
      at: [q.x, 0, q.z + back],
      shadow: 0.14,
      render: () => (
        <Character spec={spec} pose={pose}>
          {({ handR }) => (
            <Bucket
              x={handR[0]}
              y={handR[1] - 0.36}
              fill={fill}
              seed={i + 5}
              spill={
                q.id === "sari" || q.id === "warga1"
                  ? smoothstep(prog(f, 1722, 1772))
                  : 0
              }
            />
          )}
        </Character>
      ),
    });
  });

  /* ---- Bima ---- */
  let bimaPose: Pose = { ...poseIdle(t, 4), mouth: mouthOpen(2, "bima", f) };
  if (sp === "bima") bimaPose = { ...bimaPose, brow: 0.45, headTilt: Math.sin(t * 2.2) * 0.03 };
  if (f > 1330 && f < 1600) bimaPose = { ...bimaPose, ...poseShock(t, 0.8), mouth: bimaPose.mouth };
  if (f > 1560 && f < 1800) bimaPose = { ...bimaPose, ...poseIdle(t, 2), brow: 0.5, mouth: mouthOpen(2, "bima", f) };
  items.push({
    key: "bima",
    at: [-0.2, 0, -4.55 + recoil * 0.3],
    shadow: 0.14,
    render: () => <Character spec={CAST["bima"]} pose={bimaPose} />,
  });

  /* ---- Kang Toto ---- */
  let totoPose: Pose;
  if (f < 300) {
    totoPose = { ...poseWalk(t * 6.4), mouth: mouthOpen(2, "toto", f) };
  } else if (f < 700) {
    totoPose = {
      ...posePull(smoothstep(prog(f, 320, 560)) * 0.9, t),
      mouth: mouthOpen(2, "toto", f),
    };
  } else {
    totoPose = { ...poseIdle(t, 7), mouth: mouthOpen(2, "toto", f), brow: -0.3 };
  }
  if (f > 1180 && f < 1320) {
    totoPose = { ...totoPose, armL: [1.4, 0.5], armR: [-1.4, -0.5], brow: 1, eyes: "wide" };
  }
  if (f > 1330 && f < 1560) {
    totoPose = { ...totoPose, ...poseShock(t, 0.5), lean: -0.3, bob: -0.06 };
  }
  const totoFinalX = f < 1320 ? totoX : totoX - 0.9 * smoothstep(prog(f, 1320, 1400));
  items.push({
    key: "toto",
    at: [totoFinalX, 0, totoZ],
    shadow: 0.14,
    render: () => <Character spec={CAST["toto"]} pose={totoPose} />,
  });

  /* ---- Pak Darman ---- */
  let darmanPose: Pose;
  if (f < 660) {
    darmanPose = { ...poseIdle(t, 3), mouth: mouthOpen(2, "darman", f), armL: [0.35, 0.45], armR: [-0.35, -0.45] };
  } else if (f < 1330) {
    darmanPose = { ...poseWalk(t * 5.6), mouth: mouthOpen(2, "darman", f) };
  } else if (flying) {
    darmanPose = { ...poseShock(t, 1), mouth: 0.85 };
  } else {
    darmanPose = { ...poseShock(t, 0.15), mouth: 0.4, eyes: "shut", brow: 0.5 };
  }
  if (sp === "darman") darmanPose = { ...darmanPose, brow: -0.6, blush: 0.2 };
  if (f > 1240 && f < 1330) {
    darmanPose = { ...darmanPose, armR: [-1.2, -0.4], lean: 0.1 };
  }
  items.push({
    key: "darman",
    at: [darmanX, darmanY, darmanZ],
    rotate: darmanRot,
    shadow: darmanY > 0.05 ? 0 : 0.16,
    render: () => <Character spec={CAST["darman"]} pose={darmanPose} />,
  });

  /* ---- the drum ---- */
  items.push({
    key: "drum",
    at: [drumX, drumY, drumZ],
    shadow: drumY > 0.05 ? 0 : 0.18,
    render: () => <Drum fill={0.7 * (1 - smoothstep(prog(f, 1400, 1560)))} spin={drumSpin} />,
  });

  /* ---- the peci ---- */
  if (peciActive) {
    items.push({
      key: "peci",
      at: [peciX, peciY, peciZ],
      rotate: peciFlight * 300,
      render: () => (
        <path
          d={roughPoly(
            [
              [-0.17, 0],
              [0.17, 0],
              [0.16, 0.145],
              [-0.16, 0.145],
            ],
            5,
            0.012,
          )}
          fill="#2f2b3a"
          stroke={INK}
          strokeWidth={0.014}
        />
      ),
    });
  }

  /* ---- the geyser ---- */
  if (geyserPow > 0.02) {
    items.push({
      key: "geyser",
      at: [1.6, 0.36, -6.55],
      rotate: -6,
      render: () => <Jet t={t} power={geyserPow} height={4.1} width={0.34} spray={0.9} seed={7} />,
    });
    items.push({
      key: "geyser-splash",
      at: [1.6, 0.02, -6.5],
      render: () => <Splash t={t} power={geyserPow} seed={4} />,
    });
  }

  /* ---- water arriving in the buckets ---- */
  if (f > 1560) {
    [
      [2.0, -5.6],
      [1.2, -5.6],
      [0.35, -5.6],
    ].forEach(([bx, bz], i) => {
      items.push({
        key: `rain${i}`,
        at: [bx, 2.5, bz],
        render: () => <Rain t={t + i * 0.4} power={0.55 * geyserPow + 0.15} span={0.9} height={2.4} seed={i + 2} />,
      });
    });
  }

  return (
    <AbsoluteFill>
      <CrayonFrame>
        <VillageBack
          proj={proj}
          slip={1}
          shake={shake}
          valveAngle={valveAngle}
          burst={burst}
          flow={flow}
          t={t}
          collarSpin={collarSpin}
          lift={lift}
        />
        <Stage proj={proj} items={items} />

        {f < 78 ? (
          <TitleCard
            title="PIPA MELEDAK"
            sub="Bagian 2"
            opacity={Math.min(1, smoothstep(prog(f, 4, 20)) * (1 - smoothstep(prog(f, 54, 78))))}
          />
        ) : null}

        {subtitleAt(2, f) ? <Subtitle text={subtitleAt(2, f) as string} seed={9} /> : null}
      </CrayonFrame>
      <Soundtrack part={2} />
    </AbsoluteFill>
  );
};
