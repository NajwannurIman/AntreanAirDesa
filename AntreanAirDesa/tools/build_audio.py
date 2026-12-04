#!/usr/bin/env python3
"""
Build every sound the film needs, in CI:

  * Indonesian voice-over, one file per line, with real word boundaries
  * procedural sound effects (water, pipe, drum, valve, crowd)
  * a music-box score, one cue per part

Writes public/audio/*.wav|mp3 and the two manifests Remotion reads
(src/generated/audio.json, src/generated/words.json).

Nothing here is required for the film to render: if the voice service is
unreachable the sound effects and score are still built, the manifests simply
carry no voice lines, and the picture renders with subtitles only.
"""

import asyncio
import json
import os
import re
import sys
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "audio")
GEN = os.path.join(ROOT, "src", "generated")
SCRIPT = os.path.join(ROOT, "src", "data", "script.ts")
SR = 44100
FPS = 30

os.makedirs(OUT, exist_ok=True)
os.makedirs(GEN, exist_ok=True)

rng = np.random.default_rng(7)


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def taxis(dur):
    return np.arange(int(dur * SR)) / SR


def write_wav(name, y, peak=0.9):
    y = np.asarray(y, dtype=np.float64)
    m = np.max(np.abs(y)) or 1.0
    y = y / m * peak
    pcm = (np.clip(y, -1, 1) * 32767).astype("<i2")
    path = os.path.join(OUT, name)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    return name


def bp(x, lo, hi, soft=0.3):
    """cheap zero-phase band pass, no scipy needed"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.clip((f - lo) / (lo * soft + 1e-9), 0, 1) * np.clip(
        (hi - f) / (hi * soft + 1e-9), 0, 1
    )
    return np.fft.irfft(X * m, n=len(x))


def noise(dur, seed=None):
    return (seed if seed is not None else rng).standard_normal(int(dur * SR))


def loopify(y, xf=0.09):
    n = int(xf * SR)
    if len(y) <= 2 * n:
        return y
    w = np.linspace(0, 1, n)
    out = y.copy()
    out[:n] = out[:n] * w + y[-n:] * (1 - w)
    return out[:-n]


def note(freq, dur=0.55, amp=0.25, decay=4.2, bright=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    y = (
        np.sin(2 * np.pi * freq * t)
        + np.sin(2 * np.pi * freq * 2.01 * t) * 0.32 * bright
        + np.sin(2 * np.pi * freq * 3.03 * t) * 0.11 * bright
        + np.sin(2 * np.pi * freq * 5.4 * t) * 0.04 * bright
    )
    e = np.exp(-t * decay) * np.minimum(1.0, t / 0.005)
    return y * e * amp


def place(buf, sig, at):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i]


# --------------------------------------------------------------------------- #
# sound effects
# --------------------------------------------------------------------------- #
def sfx_thud():
    d = 0.55
    t = taxis(d)
    f0 = 46 + 110 * np.exp(-t * 7)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    body = np.sin(ph) * np.exp(-t * 8.0)
    click = bp(noise(d), 180, 3200) * np.exp(-t * 55) * 0.55
    return body * 0.9 + click


def sfx_creak():
    d = 0.8
    t = taxis(d)
    f = 330 + 120 * np.sin(t * 6.5) + 180 * t
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
    y = bp(saw, 250, 2600) * np.minimum(1, t / 0.05) * np.exp(-t * 3.2)
    return y * 0.8


def sfx_valve():
    d = 0.75
    t = taxis(d)
    f = 780 + 520 * t + 40 * np.sin(t * 40)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * 0.5 + np.sin(ph * 2.7) * 0.16
    metal = bp(noise(d), 1500, 6000) * 0.25
    e = np.minimum(1, t / 0.04) * np.exp(-t * 2.6)
    return (y + metal) * e


def sfx_burst():
    d = 1.6
    t = taxis(d)
    n = noise(d)
    body = bp(n, 60, 2600) * np.exp(-t * 2.2)
    boom = np.sin(2 * np.pi * (34 + 40 * np.exp(-t * 5)) * t) * np.exp(-t * 3.0)
    spray = bp(noise(d, np.random.default_rng(3)), 900, 7000) * np.exp(-t * 1.1) * 0.5
    return body * 0.9 + boom * 1.0 + spray


def sfx_splash():
    d = 0.9
    t = taxis(d)
    y = bp(noise(d), 500, 9000) * np.exp(-t * 7)
    for k in range(7):
        i = int((0.02 + 0.09 * k) * SR)
        if i < len(y):
            ping = np.sin(2 * np.pi * (900 + 220 * k) * np.arange(0.05 * SR) / SR)
            place(y, ping * 0.09 * np.exp(-np.arange(0.05 * SR) / SR * 30), i / SR)
    return y


def sfx_pour(seconds=2.4):
    d = seconds
    t = taxis(d)
    n = noise(d)
    body = bp(n, 700, 5200)
    mod = 0.75 + 0.25 * np.sin(t * 6.5) * np.sin(t * 2.1 + 1)
    low = bp(noise(d, np.random.default_rng(11)), 120, 700) * 0.35
    return loopify((body * mod + low) * 0.8)


def sfx_geyser(seconds=3.0):
    d = seconds
    t = taxis(d)
    n = noise(d)
    body = bp(n, 350, 8000)
    mod = 0.8 + 0.2 * np.sin(t * 4.3) * np.sin(t * 1.7)
    low = np.sin(2 * np.pi * 58 * t) * 0.22 + bp(noise(d), 90, 400) * 0.4
    return loopify((body * mod + low) * 0.9)


def sfx_sputter():
    d = 1.2
    t = taxis(d)
    y = bp(noise(d), 600, 6000)
    gate = (np.sin(2 * np.pi * (5 + 4 * np.sin(t * 3)) * t) > -0.1).astype(float)
    gate = bp(gate, 0, 40) if False else gate
    return y * gate * np.exp(-t * 1.6)


def sfx_crowd(seconds=4.0):
    d = seconds
    t = taxis(d)
    y = bp(noise(d), 180, 1400) * 0.6
    y += bp(noise(d, np.random.default_rng(21)), 900, 3000) * 0.12
    y *= 0.7 + 0.3 * np.sin(t * 0.9) * np.sin(t * 0.37 + 2)
    return loopify(y, 0.2)


def sfx_rumble(seconds=4.0):
    d = seconds
    t = taxis(d)
    y = np.sin(2 * np.pi * 44 * t) * 0.35 + bp(noise(d), 40, 260) * 0.7
    y *= 0.8 + 0.2 * np.sin(t * 2.1)
    return loopify(y, 0.2)


def sfx_gasp():
    d = 0.7
    t = taxis(d)
    y = bp(noise(d), 350, 2400)
    e = np.minimum(1, t / 0.12) * np.exp(-np.maximum(0, t - 0.18) * 5)
    return y * e


def sfx_ding():
    out = np.zeros(int(1.1 * SR))
    for sig in (note(1318.5, 0.9, 0.5, 3.4, 1.2), note(1975.5, 0.7, 0.22, 4.2, 1.0)):
        n = min(len(out), len(sig))
        out[:n] += sig[:n]
    return out


SFX = {
    "thud": sfx_thud,
    "creak": sfx_creak,
    "valve": sfx_valve,
    "burst": sfx_burst,
    "splash": sfx_splash,
    "pour": sfx_pour,
    "geyser": sfx_geyser,
    "sputter": sfx_sputter,
    "crowd": sfx_crowd,
    "rumble": sfx_rumble,
    "gasp": sfx_gasp,
    "ding": sfx_ding,
}


# --------------------------------------------------------------------------- #
# score: a music box, played for a village that is waiting
# --------------------------------------------------------------------------- #
def build_music(variant, seconds=62.0):
    buf = np.zeros(int(seconds * SR))
    bpm = 92.0
    beat = 60.0 / bpm
    bar = beat * 4

    A3, C4, E4, F3, G3 = 220.0, 261.63, 329.63, 174.61, 196.0
    D4, F4, G4, B3, E5 = 293.66, 349.23, 392.0, 246.94, 659.26

    if variant == 1:
        chords = [
            (A3, [A3, C4, E4, C4]),
            (F3, [F3, A3, C4, A3]),
            (C4, [C4, E4, G4, E4]),
            (G3, [G3, B3, D4, B3]),
        ]
    else:
        chords = [
            (A3, [A3, C4, E4, C4]),
            (A3, [A3, E4, C4, E4]),
            (F3, [F3, C4, A3, C4]),
            (E4 / 2, [164.81, B3, E4, B3]),
        ]

    nbars = int(seconds / bar)
    for b in range(nbars):
        root, arp = chords[b % len(chords)]
        t0 = b * bar
        # bass on 1 and 3, soft
        place(buf, note(root / 2, 1.4, 0.16 if variant == 1 else 0.2, 2.2, 0.4), t0)
        place(buf, note(root / 2, 1.2, 0.11, 2.4, 0.4), t0 + 2 * beat)
        # arpeggio, eighths
        for e in range(8):
            f = arp[e % len(arp)]
            octave = 2.0 if (e in (4,) and b % 2 == 0) else 1.0
            amp = 0.2 if e % 2 == 0 else 0.13
            place(buf, note(f * octave, 0.62, amp, 4.6, 0.9), t0 + e * beat / 2)
        # a single high bell at the turn of each four bars
        if b % 4 == 3:
            place(buf, note(E5, 1.4, 0.14, 2.0, 1.3), t0 + 3.5 * beat)

    # gentle low drone for the second part: the pipe is under pressure
    if variant == 2:
        t = np.arange(len(buf)) / SR
        buf += np.sin(2 * np.pi * 55 * t) * 0.05 * (0.6 + 0.4 * np.sin(t * 0.5))

    fade = np.ones(len(buf))
    fl = int(0.8 * SR)
    fade[:fl] = np.linspace(0, 1, fl)
    fade[-fl:] = np.linspace(1, 0, fl)
    return buf * fade


# --------------------------------------------------------------------------- #
# voice
# --------------------------------------------------------------------------- #
VOICE_FOR = {
    "sari": "id-ID-GadisNeural",
    "warga2": "id-ID-GadisNeural",
    "bima": "id-ID-ArdiNeural",
    "darman": "id-ID-ArdiNeural",
    "toto": "id-ID-ArdiNeural",
    "warga1": "id-ID-ArdiNeural",
    "warga3": "id-ID-ArdiNeural",
    "warga4": "id-ID-ArdiNeural",
}

LINE_RE = re.compile(
    r'\{\s*part:\s*(\d)\s*,\s*id:\s*"([^"]+)"\s*,\s*who:\s*"([^"]+)"\s*,'
    r'\s*from:\s*(\d+)\s*,\s*to:\s*(\d+)\s*,\s*text:\s*"([^"]*)"\s*\}'
)


def read_lines():
    src = open(SCRIPT, encoding="utf-8").read()
    out = []
    for m in LINE_RE.finditer(src):
        out.append(
            {
                "part": int(m.group(1)),
                "id": m.group(2),
                "who": m.group(3),
                "from": int(m.group(4)),
                "to": int(m.group(5)),
                "text": m.group(6),
            }
        )
    return out


async def synth_one(line, sem, results, words_out):
    import edge_tts

    voice = VOICE_FOR.get(line["who"], "id-ID-ArdiNeural")
    path = os.path.join(OUT, f"vo_{line['id']}.mp3")
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(line["text"], voice, rate="+12%")
                words = []
                with open(path, "wb") as fh:
                    async for chunk in comm.stream():
                        if chunk["type"] == "audio":
                            fh.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            s = chunk["offset"] / 1e7
                            e = (chunk["offset"] + chunk["duration"]) / 1e7
                            words.append({"w": chunk["text"], "s": s, "e": e})
                if not words:
                    raise RuntimeError("no word boundaries")
                start = line["from"] / FPS
                dur = words[-1]["e"] + 0.25
                abs_words = [
                    {"w": w["w"], "s": round(start + w["s"], 3), "e": round(start + w["e"], 3)}
                    for w in words
                ]
                results[line["id"]] = {"src": f"audio/vo_{line['id']}.mp3", "dur": round(dur, 3)}
                words_out[line["id"]] = abs_words
                overrun = dur - (line["to"] - line["from"]) / FPS
                flag = f"  ! overruns its slot by {overrun:.2f}s" if overrun > 0.25 else ""
                print(f"  voice {line['id']:<6} {voice:<18} {dur:5.2f}s{flag}")
                return
            except Exception as exc:  # noqa: BLE001
                if attempt == 2:
                    print(f"  voice {line['id']} FAILED: {exc}")
                else:
                    await asyncio.sleep(1.5 * (attempt + 1))


async def build_voice(lines):
    try:
        import edge_tts  # noqa: F401
    except Exception as exc:  # noqa: BLE001
        print(f"edge-tts unavailable ({exc}); rendering with subtitles only")
        return {}, {}

    sem = asyncio.Semaphore(3)
    results, words_out = {}, {}
    await asyncio.gather(
        *[synth_one(l, sem, results, words_out) for l in lines]
    )
    return results, words_out


# --------------------------------------------------------------------------- #
def main():
    lines = read_lines()
    print(f"script: {len(lines)} lines ({sum(1 for l in lines if l['part'] == 1)} in part 1)")

    # clear previous audio so a changed script never leaves stale files behind
    for f in os.listdir(OUT):
        if f.endswith((".wav", ".mp3")):
            os.remove(os.path.join(OUT, f))

    sfx = {}
    for name, fn in SFX.items():
        try:
            sfx[name] = f"audio/{write_wav(f'sfx_{name}.wav', fn(), 0.85)}"
            print(f"  sfx   {name}")
        except Exception as exc:  # noqa: BLE001
            print(f"  sfx   {name} SKIPPED ({exc})")

    music = {
        "p1": f"audio/{write_wav('music_p1.wav', build_music(1), 0.7)}",
        "p2": f"audio/{write_wav('music_p2.wav', build_music(2), 0.7)}",
    }
    print("  score music_p1 / music_p2")

    vo, words = asyncio.run(build_voice(lines))

    manifest = {"lines": vo, "music": music, "sfx": sfx}
    with open(os.path.join(GEN, "audio.json"), "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2, ensure_ascii=False)
    with open(os.path.join(GEN, "words.json"), "w", encoding="utf-8") as fh:
        json.dump(words, fh, indent=2, ensure_ascii=False)

    print(f"done: {len(vo)} voice lines, {len(sfx)} effects, 2 music cues")


if __name__ == "__main__":
    sys.exit(main())
