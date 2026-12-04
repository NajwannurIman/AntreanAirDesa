---
name: lemo-opuscar
description: Direct and produce a short film made entirely in code, in one of the styles of the Lemo-Opuscar library (99 styles, e.g. Crayon World 3D, Ukiyo-e, Watercolor Brush, Exploded Teardown, Satellite Briefing). Use when the user asks for a video, film, short, promo, explainer or animation in a named style, wants help choosing a style, or wants a style of their own.
---

# Lemo-Opuscar (installed copy)

Upstream: https://github.com/lemomo-ai/lemo-opuscar — 99 film styles, each a
`STYLE.md` prompt plus a demo film made entirely in code, with no video model.
Library licence: code MIT, docs CC BY-NC 4.0 (credit "Lemo-Opuscar by Lemomo
(LemoLab)" and say if changed). Films you make are yours.

## How to use it here

This device has no shell, so the upstream `setup.sh` / `claude plugin install`
route does not apply. Read the parts of the library you need straight from the
repository instead:

- Style index: `https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/styles/README.md`
- One style: `https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/styles/<folder>/STYLE.md`
- Directing guide: `.../main/DIRECTOR.md` · Technique: `.../main/TECHNIQUE.md`
- A demo's source, for reading technique only: `.../main/styles/<folder>/demo/…`

Fetch only the style you are actually using, plus the index to choose it.

## Choosing a style

Read the index, then pick by what the picture should look like, not by the
subject. Two rules that decide most choices:

- If the brief names a rendering technique (2D characters inside a 3D world,
  crayon, ink, blueprint, pixel art), match the technique, not the genre.
- A style whose own prompt forbids what the brief demands (expressions, gags,
  shadows, camera angle changes) is the wrong style, even if the subject fits.

## What a style prompt gives you

Every `STYLE.md` follows the same shape and all of it is binding:

1. Essence, and what it is not
2. Materials and rendering
3. Colour logic
4. Type and subtitles
5. Motion quality (frame rate, easing, what moves)
6. Camera grammar (a table of moves and what each one expresses)
7. Sound palette
8. Native moves (signature devices)
9. Pitfalls of the medium
10. Engine / how it is built
11. Variation space (what is yours to decide)

## Adapting a style to a different engine

The library's own engine is Canvas2D/WebGL rendered frame by frame. When the
film is built in Remotion instead, keep the look and the rules, change only the
machinery:

- Every frame must be a pure function of the frame number (no `Date.now`, no
  CSS transitions, no state carried between frames) or parallel rendering
  breaks.
- Reproduce the style's frame rate as a hold pattern (e.g. "drawn on twos")
  rather than changing the composition's fps.
- Reproduce hand-drawn line work with deterministic seeded jitter, not random
  numbers, and put hatching in `userSpaceOnUse` patterns in the scene's own
  metre space so the texture sticks to the objects.
- Keep the style's camera grammar; do not import a different film's grammar.

## Non-negotiables from the guides

- One place, one action, one phrase per beat. A frame that needs a second look
  to find its subject is wrong.
- Everything eases; nothing pops. Anticipation → action → impact →
  follow-through → recovery on every important move.
- Cause before effect, in the same frame, or the audience learns nothing.
- Music ducks under the voice; silence is a beat.
- Self-check every frame you can (stills at key beats), not just the motion by
  eye.
