---
name: remotion-principles
description: Remotion's frame-based animation principles (interpolate, spring, sequences, timing) adapted to Atlas's on-phone engine. Load with atlas-video for data-driven, explainer or product videos.
---
> Atlas note: real Remotion needs Node + React + Chrome and cannot run on a phone. Atlas's render_video engine follows the same model, so these principles apply directly.

# Remotion principles → Atlas

## Everything is a function of the frame
Remotion renders each frame independently from `useCurrentFrame()`. Atlas does the same: `f.frame` / `f.t`. Never rely on previous frames, timers, CSS transitions or randomness without a seed (`f.rand(seed)`).

## interpolate()
`interpolate(frame, [0, 30], [0, 1], {extrapolateRight:'clamp', easing})` → `f.interp(f.t, [0, 1], [0, 1], 'outExpo')` (seconds, always clamped).
Chain for in-hold-out: opacity = min(f.seq(a, a+0.5,'outQuart'), 1 - f.seq(b-0.3, b, 'in')).

## spring()
`spring({frame: frame - delay, fps, config:{damping:200}})` → `f.spring(delaySec, {damping:200})`. damping 200 = smooth no-bounce (titles, UI); damping 10–14 = lively pop (icons, stickers). Use spring for scale/position, never for opacity.

## <Sequence from durationInFrames>
A Sequence shifts time for its children. In Atlas, write each scene as a block guarded by its window and use local time:
```js
const S2 = {from: 4, dur: 4}; const lt = f.t - S2.from;
if (lt >= 0 && lt < S2.dur) { /* draw scene 2 using lt */ }
```
Overlap windows by 0.2–0.4 s for crossfades.

## <Series> / <TransitionSeries>
Lay scenes back to back; transitions (fade, slide, wipe) are 0.3–0.6 s overlaps where the outgoing scene's alpha/offset animates out while the next animates in.

## Data videos
Drive visuals from an array: bars grow with f.interp per item with f.stagger(i, 0.08); counters count with outExpo; charts draw their line with a clipped path progress (ctx.save(); ctx.beginPath(); ctx.rect(0,0,W*p,H); ctx.clip(); …).

## Captions / kinetic text
Split text into words with start times; show the active word highlighted (accent colour or weight 800) and previous words in ink, upcoming in muted.

## Quality checks before render
- Fixed dimensions & fps; duration = last scene end + 1.5 s hold.
- Text never touches edges (≥ 8% margins); max 2 fonts.
- Mentally scrub t = 0, mid, end: nothing undefined, nothing off-screen unintentionally.
