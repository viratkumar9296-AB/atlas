---
name: atlas-video
description: REQUIRED before render_video. The exact code contract for Atlas's on-phone video engine, plus the motion-design rules that make videos look premium.
---
# Atlas Video Engine — contract and craft

Atlas renders video ON THE PHONE: your code draws each frame on a 2D canvas, the app encodes H.264 MP4 and shows it in chat. No audio (videos are silent — say so if the user asks for music/voice).

## 1. Understand the brief first
Extract: purpose (reel, ad, intro, explainer, lyric/kinetic text, product promo), platform → size, length, the ONE message, brand colours/fonts if given, text content. If the user gave little detail, decide sensibly (don't interrogate). Research facts with web_search if the video states facts.

Sizes: Reels/Shorts/Stories 1080x1920 · Square post 1080x1080 · YouTube/landscape 1920x1080. fps 30 (60 only for very fast motion). Duration: ads 6-15 s, reels 10-30 s, explainers 20-60 s (max 90).

## 2. The code contract
Call render_video with `code` = the BODY of `function scene(ctx, f)` (or a full `function scene(ctx, f){...}`). It is called once per frame, in any order, so it must be PURE: draw everything from `f.t` alone. No state between calls, no Math.random() (use `f.rand(seed)`), no async, no DOM, no setTimeout.

Each call starts with a white cleared canvas; paint your background first: `f.bg('#F6F5F1')`.

`f` gives you:
- `f.t` seconds, `f.frame`, `f.p` (0→1 progress), `f.W`, `f.H`, `f.fps`, `f.duration`
- `f.seq(a, b, ease)` → 0..1 progress between second a and b (clamped). ease: 'linear','in','out','inOut','outQuart','outExpo','inOutExpo','outBack','inOutSine','outSine'
- `f.interp(x, [inA,inB], [outA,outB], ease)` → mapped value (clamped)
- `f.spring(startSec, {damping:12, stiffness:100, mass:1})` → 0→1 spring from startSec (overshoots a little; great for pops)
- `f.lerp(a,b,t)`, `f.clamp(v,a,b)`, `f.stagger(i, gap=0.08, start=0)` → start time of item i, `f.rand(seed)`
- `f.text(str, x, y, {size, weight:400-800, font:'Jakarta'|'mono'|any CSS family, color, align:'left'|'center'|'right', baseline, alpha, maxWidth, lineHeight, letterSpacing})` → returns block height; '\n' breaks lines; maxWidth wraps
- `f.measure(str, size, weight, font)` → width
- `f.roundRect(x,y,w,h,r, fill, stroke, lineWidth)`, `f.circle(x,y,r, fill, stroke, lw)`, `f.line(x1,y1,x2,y2,color,lw)`
- `f.image(name, x,y,w,h, {alpha, radius})` draws a preloaded image (cover-fit). Preload with render_video `images: {name: 'https://direct-image-url.jpg'}`. Use only real, direct image URLs you found (e.g. upload.wikimedia.org, images.unsplash.com). If an image fails to load it is simply skipped.
- Plain canvas API on `ctx` works too (save/restore, translate, rotate, scale, globalAlpha, paths, gradients only if the brand demands).
Fonts available: 'Jakarta' (Plus Jakarta Sans 400–800) and 'mono' (Space Mono). Others fall back to system sans.

## 3. Craft rules (what makes it look premium, not AI-template)
- One idea per scene; 3–6 scenes. Each text on screen ≥ 1.2 s after it lands. Readable at phone size: headlines 90–180 px on 1080-wide, body ≥ 44 px. Max ~6 words per headline.
- Safe margins ≥ 8% of width. Keep text clear of the bottom 15% on vertical (UI overlays).
- Motion with intent: every element ENTERS (rise 40–80 px + fade, scale from 0.94, or mask reveal) with easing 'outExpo'/'outQuart' over 0.4–0.8 s; stagger related items by 0.06–0.12 s; EXIT faster than enter (0.25–0.4 s, 'in'). Never linear for UI motion. Nothing pops without easing.
- Scene transitions: overlap 0.2–0.4 s (outgoing fades/shifts up while incoming rises), or a clean wipe with a solid shape.
- Restraint: 1 accent colour, 2–3 colours total, no glow/neon/rainbow gradients unless asked. Default palette: canvas #F6F5F1, ink #151515, muted #6B675C, accent #334EE8 (adapt to the brand).
- Kinetic typography: animate words/lines individually, emphasise 1–2 key words with the accent colour or weight.
- Numbers/stats: count up with `Math.round(f.interp(f.t,[a,b],[0,target],'outExpo'))`.
- End on a clear final frame (logo/CTA) held ≥ 1.5 s.

## 4. Example (vertical, 8 s)
```js
const {W,H} = f; f.bg('#F6F5F1');
const m = W*0.09;
// scene 1: kicker + headline (0–4 s)
const out1 = f.seq(3.6, 4.0, 'in');
const k = f.seq(0.2, 0.8, 'outExpo');
f.text('INTRODUCING', m, H*0.36 + (1-k)*40, {size:34, font:'mono', weight:400, color:'#6B675C', letterSpacing:8, alpha:k*(1-out1)});
['Work less.', 'Ship more.'].forEach((w,i) => {
  const p = f.seq(0.5 + i*0.12, 1.2 + i*0.12, 'outExpo');
  f.text(w, m, H*0.44 + i*170 + (1-p)*70 - out1*60, {size:150, weight:800, color: i ? '#334EE8' : '#151515', alpha:p*(1-out1)});
});
// scene 2: stat (4–8 s)
const p2 = f.seq(4.0, 4.7, 'outExpo');
const n = Math.round(f.interp(f.t, [4.1, 5.6], [0, 72], 'outExpo'));
f.text(n + '%', W/2, H*0.5 + (1-p2)*60, {size:300, weight:800, align:'center', color:'#334EE8', alpha:p2});
f.text('less busywork', W/2, H*0.5 + 120, {size:56, weight:500, align:'center', color:'#6B675C', alpha:f.seq(4.4,5.0,'outQuart')});
```

## 5. Workflow
1. Plan scenes with timings (in your head; don't dump the plan on the user).
2. Write the full code; double-check every variable is defined and the code is pure.
3. Call render_video. If it returns an error, fix exactly that and call again.
4. When it succeeds, tell the user in one line what you made and offer one tweak (e.g. "Want it in 16:9 too?").
