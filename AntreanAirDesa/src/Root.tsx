import React from "react";
import { Composition } from "remotion";
import { Part1 } from "./parts/Part1";
import { Part2 } from "./parts/Part2";
import { DURATION, FPS } from "./data/script";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="AntreanAirDesaPart1"
      component={Part1}
      durationInFrames={DURATION}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="AntreanAirDesaPart2"
      component={Part2}
      durationInFrames={DURATION}
      fps={FPS}
      width={1080}
      height={1920}
    />
  </>
);
