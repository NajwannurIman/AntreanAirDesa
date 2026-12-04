# Antrean Air Desa: Si Paling Duluan

Two 60-second vertical films, drawn entirely in code with Remotion. No image
generation, no stock footage.

| | |
|---|---|
| Compositions | `AntreanAirDesaPart1`, `AntreanAirDesaPart2` |
| Work resolution | 1080 × 1920, 30 fps, 1800 frames each |
| Preview | `--scale=0.3333333` → 360 × 640 |
| Final | `--scale=0.6666667` → 720 × 1280 |
| Language | Indonesian, burned-in subtitles |
| Style | Lemo-Opuscar **Crayon World 3D** (`styles/crayon-world`) |

## Why this style

The brief asks for 2D cartoon characters living inside a coloured 3D
environment: warm light, soft shadows, measured depth of field, a cinematic
camera. In the Lemo-Opuscar library that combination is exactly **Crayon World
3D** — a real 3D place, modelled in primitives and seen through a perspective
camera, redrawn as a wax-crayon drawing twelve times a second, with faces and
small things drawn in 2D at their projected position.

The obvious-looking alternative, *Isometric People Scene*, is a trap here: its
own prompt says "not a cartoon (no expressions, no gags)", forbids outlines,
shadows and lighting, and locks the camera to one isometric angle that may only
translate and zoom. The brief needs faces, lip-sync, comedy and a camera that
can change angle to keep a character out from behind a prop, so that style
would have had to be broken to be used.

## How the film is built

- `src/lib/camera.ts` — a real perspective camera. Every shot is authored as
  `camAt(subject, distance, azimuth, height, fov)`, so framing follows blocking
  instead of drifting onto whatever is nearest the lens.
- `src/lib/world.tsx` — the village: ground plane with a projected grid, houses,
  trees, fence, water tower, and the pipeline whose joint the story turns on.
  Pipes are `Tube3D` quads between projected world points, so they have real
  perspective.
- `src/lib/character.tsx` — one parametric rig for the whole cast: two-segment
  arms and legs solved from angles, big head, 2D face, and a set of named poses
  (`poseIdle`, `poseWalk`, `poseAngry`, `poseShock`, `posePull`, `posePoint`).
- `src/lib/crayon.tsx` — deterministic hand-drawn line work (seeded jitter and
  overshoot, never `Math.random`), Catmull-Rom smoothing, and hatch patterns in
  metre space so the texture sticks to the objects.
- `src/lib/water.tsx` — jet, rain, splash and tap stream, all ballistic particle
  fields parameterised by `t` and `power`.
- `src/data/script.ts` — the cast, the dialogue with frame windows, the sound
  cues, and the tap flow / pipe shake curves.
- `src/parts/Part1.tsx`, `Part2.tsx` — the shot lists and the blocking.

Everything is drawn on twos (`frame - frame % 2`) at 30 fps: a 15-drawings-per-
second cadence, which is the style's hand-animated feel without looking stuttery
on a phone.

## Sound

`tools/build_audio.py` runs before the render and produces:

- Indonesian voice-over, one MP3 per line, from `id-ID-ArdiNeural` /
  `id-ID-GadisNeural`, plus **real word boundaries** → `src/generated/words.json`
  drives both the subtitles' timing and the lip-sync.
- Procedural effects and a music-box score (numpy, no sample libraries):
  thud, creak, valve, burst, splash, pour, geyser, sputter, crowd, rumble, gasp,
  bell.
- `src/generated/audio.json`, the manifest Remotion reads. If the voice service
  is unreachable the film still renders, with music, effects and subtitles.

Music ducks automatically under every spoken line (`musicVolume` in
`src/data/script.ts`).

## Render

Rendering happens on GitHub Actions — a phone has no shell, and this pipeline
needs Node, Chrome and ffmpeg. Push to `main` and `.github/workflows/render.yml`
does everything: build audio, render stills, render both previews, render both
720p finals, `ffprobe` them, upload an artifact, and push the clips and stills to
the `render-output` branch.

```bash
npm install
npm run dev          # Remotion Studio
npm run audio        # voice + effects + score (needs python3, edge-tts, numpy)
npm run render:final # one part, local
```

## Files delivered

`out/Antrean_Air_Desa_Part_1.mp4`, `out/Antrean_Air_Desa_Part_2.mp4` (720 × 1280),
plus the two `_PREVIEW.mp4` files at 360 × 640.
