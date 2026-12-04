import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import audioJson from "../generated/audio.json";
import wordsJson from "../generated/words.json";
import { CUES, FPS, LINES, flowAt, musicVolume } from "../data/script";

export type Manifest = {
  lines: Record<string, { src: string; dur: number }>;
  music: Record<string, string>;
  sfx: Record<string, string>;
};

export type WordList = Record<string, { w: string; s: number; e: number }[]>;

const AUDIO = audioJson as unknown as Manifest;
const WORDS = wordsJson as unknown as WordList;

export const hasAudio = (name: string) => Boolean(AUDIO.sfx[name]);

export const Soundtrack: React.FC<{ part: 1 | 2 }> = ({ part }) => {
  const music = AUDIO.music[part === 1 ? "p1" : "p2"];
  const pour = AUDIO.sfx["pour"];
  const geyser = AUDIO.sfx["geyser"];

  return (
    <>
      {music ? (
        <Audio src={staticFile(music)} volume={(f) => musicVolume(part, f)} />
      ) : null}

      {pour ? (
        <Audio
          src={staticFile(pour)}
          loop
          volume={(f) => {
            const water = flowAt(part, f);
            const fall = part === 2 ? Math.max(0, 1 - Math.abs(f - 1350) / 60) * 0.8 : 0;
            return Math.min(0.7, water * 0.75 + fall);
          }}
        />
      ) : null}

      {geyser ? (
        <Audio
          src={staticFile(geyser)}
          loop
          volume={(f) =>
            part !== 2
              ? 0
              : Math.max(
                  0,
                  Math.min(0.95, f < 1320 ? 0 : f < 1370 ? (f - 1320) / 50 : f < 1560 ? 0.95 : 0.95 - (f - 1560) / 140),
                )
          }
        />
      ) : null}

      {LINES.filter((l) => l.part === part).map((l) => {
        const a = AUDIO.lines[l.id];
        if (!a) return null;
        return (
          <Sequence
            key={l.id}
            from={l.from}
            durationInFrames={Math.ceil(a.dur * FPS) + 8}
            layout="none"
          >
            <Audio src={staticFile(a.src)} volume={1} />
          </Sequence>
        );
      })}

      {CUES.filter((c) => c.part === part).map((c, i) => {
        const src = AUDIO.sfx[c.sfx];
        if (!src) return null;
        return (
          <Sequence key={`${c.sfx}${i}`} from={c.frame} durationInFrames={FPS * 7} layout="none">
            <Audio src={staticFile(src)} volume={c.volume ?? 0.7} />
          </Sequence>
        );
      })}
    </>
  );
};

/** how open the mouth of `who` is at this frame: 0 closed, 1 wide */
export const mouthOpen = (part: 1 | 2, who: string, f: number): number => {
  const line = LINES.find(
    (l) => l.part === part && l.who === who && f >= l.from - 2 && f <= l.to + 2,
  );
  if (!line) return 0;

  const words = WORDS[line.id];
  if (words && words.length) {
    const sec = f / FPS;
    const inside = words.some((w) => sec >= w.s - 0.03 && sec <= w.e + 0.02);
    if (!inside) return 0.08;
    return 0.45 + 0.5 * Math.abs(Math.sin(f * 1.95 + who.length));
  }
  return 0.3 + 0.45 * Math.abs(Math.sin(f * 1.7 + who.length)) * (Math.sin(f * 0.41) > -0.5 ? 1 : 0.45);
};

/** subtitle text for the active line, if any */
export const subtitleAt = (part: 1 | 2, f: number): string | null => {
  const l = LINES.find((x) => x.part === part && f >= x.from - 4 && f <= x.to + 8);
  return l ? l.text : null;
};
