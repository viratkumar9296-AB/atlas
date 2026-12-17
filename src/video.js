/* ---------- on-device video engine: canvas scene -> H.264 MP4 (WebCodecs), MediaRecorder fallback ---------- */
const EASE = {
  linear: t => t,
  in: t => t*t*t, out: t => 1 - Math.pow(1-t, 3), inOut: t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2,
  outQuart: t => 1 - Math.pow(1-t, 4), outExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10*t), inOutExpo: t => t===0?0:t===1?1:t<.5?Math.pow(2,20*t-10)/2:(2-Math.pow(2,-20*t+10))/2,
  outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); },
  inOutSine: t => -(Math.cos(Math.PI*t) - 1)/2, outSine: t => Math.sin(t*Math.PI/2),
};
const clamp = (v, a=0, b=1) => Math.max(a, Math.min(b, v));
function interp(x, inR, outR, ease){
  const [a, b] = inR, [c, d] = outR; let t = clamp((x - a) / ((b - a) || 1));
  if (typeof ease === 'string') ease = EASE[ease]; if (ease) t = ease(t);
  return c + (d - c) * t;
}
function spring(frame, fps, cfg={}){
  // damped spring 0 -> 1, Remotion-like
  const {damping=12, stiffness=100, mass=1} = cfg; const t = Math.max(0, frame) / fps;
  const w0 = Math.sqrt(stiffness/mass), z = damping / (2*Math.sqrt(stiffness*mass));
  if (z < 1){ const wd = w0*Math.sqrt(1-z*z); return 1 - Math.exp(-z*w0*t) * (Math.cos(wd*t) + (z*w0/wd)*Math.sin(wd*t)); }
  return 1 - Math.exp(-w0*t) * (1 + w0*t);
}
function makeHelpers(ctx, W, H, fps, duration, imgs){
  const f = {W, H, fps, duration, img: imgs, ease: EASE, clamp, interp, lerp:(a,b,t)=>a+(b-a)*t,
    spring:(startSec, cfg) => spring((f.t - startSec) * fps, fps, cfg),
    seq:(a, b, ease) => interp(f.t, [a, b], [0, 1], ease),
    stagger:(i, gap=0.08, start=0) => start + i*gap,
    font:(size, weight=800, fam='Jakarta') => `${weight} ${size}px ${fam === 'mono' ? 'SpaceMono' : fam}`,
    bg(color){ ctx.save(); ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore(); },
    text(str, x, y, o={}){
      ctx.save();
      ctx.globalAlpha = o.alpha == null ? 1 : clamp(o.alpha);
      ctx.font = f.font(o.size || 64, o.weight || 800, o.font || 'Jakarta');
      ctx.fillStyle = o.color || '#151515'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'alphabetic';
      if ('letterSpacing' in ctx) ctx.letterSpacing = (o.letterSpacing || 0) + 'px';
      const lines = o.maxWidth ? f.wrap(String(str), o.maxWidth) : String(str).split('\n');
      const lh = (o.size || 64) * (o.lineHeight || 1.1);
      lines.forEach((ln, i) => ctx.fillText(ln, x, y + i*lh));
      ctx.restore(); return lines.length * lh;
    },
    wrap(str, maxW){ const out = []; String(str).split('\n').forEach(par => { let line = ''; par.split(' ').forEach(w => { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line){ out.push(line); line = w; } else line = test; }); out.push(line); }); return out; },
    measure(str, size=64, weight=800, fam='Jakarta'){ ctx.save(); ctx.font = f.font(size, weight, fam); const w = ctx.measureText(str).width; ctx.restore(); return w; },
    roundRect(x, y, w, h, r=24, fill, stroke, lw=2){ ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); if (fill){ ctx.fillStyle = fill; ctx.fill(); } if (stroke){ ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } },
    circle(x, y, r, fill, stroke, lw=2){ ctx.beginPath(); ctx.arc(x, y, Math.max(0,r), 0, Math.PI*2); if (fill){ ctx.fillStyle = fill; ctx.fill(); } if (stroke){ ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } },
    line(x1, y1, x2, y2, color='#151515', lw=2){ ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); },
    image(name, x, y, w, h, o={}){ const im = imgs[name]; if (!im) return; ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : clamp(o.alpha);
      if (o.radius){ ctx.beginPath(); ctx.roundRect(x, y, w, h, o.radius); ctx.clip(); }
      const s = Math.max(w / im.width, h / im.height), iw = im.width*s, ih = im.height*s; // cover
      ctx.drawImage(im, x + (w-iw)/2, y + (h-ih)/2, iw, ih); ctx.restore(); },
    rand(seed){ const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); },
  };
  return f;
}
function compileScene(code){
  code = String(code || '').replace(/^```[a-z]*\n?|```\s*$/g, '');
  if (/function\s+scene\s*\(/.test(code)) return new Function(code + '\n;return scene;')();
  return new Function('ctx', 'f', code);
}
async function loadImages(map){
  const out = {}; if (!map || typeof map !== 'object') return out;
  for (const k of Object.keys(map).slice(0, 12)){
    try {
      const r = await http('GET', String(map[k]), {'User-Agent':UA, 'X-Atlas-Binary':'1'});
      if (r.status !== 200 || !r.text) continue;
      const src = r.text.startsWith('data:') ? r.text : 'data:image/*;base64,' + r.text;
      const im = new Image(); im.src = src; await im.decode(); out[k] = im;
    } catch(e){}
  }
  return out;
}
const CODECS = ['avc1.640033','avc1.640028','avc1.4d0033','avc1.4d0028','avc1.42E033','avc1.42E028','avc1.42E01F'];
async function pickCodec(W, H, fps, bitrate){
  if (!window.VideoEncoder || !window.Mp4Muxer) return null;
  for (const codec of CODECS){
    try { const s = await VideoEncoder.isConfigSupported({codec, width:W, height:H, bitrate, framerate:fps}); if (s && s.supported) return codec; } catch(e){}
  }
  return null;
}
function setProgress(id, p, label){
  const el = document.getElementById('vp-' + id); if (!el) return;
  el.querySelector('i').style.width = Math.round(p*100) + '%';
  const l = el.querySelector('span'); if (l && label) l.textContent = label;
}
async function toolRenderVideo(a, m, redraw, run){
  let W = Math.round(+a.width || 1080), H = Math.round(+a.height || 1920);
  const sc = Math.min(1, 1920 / Math.max(W, H)); W = Math.round(W*sc/2)*2; H = Math.round(H*sc/2)*2;
  const fps = Math.round(clamp(+a.fps || 30, 12, 60)), duration = clamp(+a.duration || 8, 1, 90), frames = Math.round(duration * fps);
  let scene; try { scene = compileScene(a.code); } catch(e){ return {ok:false, out:'Code does not compile: ' + e.message + '. Fix the syntax and call render_video again.'}; }
  await document.fonts.ready; try { await Promise.all([document.fonts.load('800 40px Jakarta'), document.fonts.load('400 40px Jakarta'), document.fonts.load('400 20px SpaceMono')]); } catch(e){}
  const imgs = await loadImages(a.images);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', {alpha:false});
  const f = makeHelpers(ctx, W, H, fps, duration, imgs);
  const drawAt = i => { f.frame = i; f.t = i / fps; f.p = f.t / duration; ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha = 1; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0,0,W,H); scene(ctx, f); };
  // dry run: catch runtime errors before encoding
  for (const i of [0, Math.floor(frames*0.25), Math.floor(frames/2), Math.floor(frames*0.75), frames-1]){
    try { drawAt(i); } catch(e){ return {ok:false, out:`Runtime error at t=${(i/fps).toFixed(2)}s: ${e.message}. Fix the scene code and call render_video again.`}; }
  }
  const id = 'v' + uid(); const art = {type:'video', id, title: String(a.title || 'Video'), w:W, h:H, dur:duration, fps, state:'render'};
  (m.artifacts = m.artifacts || []).push(art); redraw();
  const bitrate = Math.round(clamp(W*H*fps*0.14, 2e6, 16e6));
  const codec = await pickCodec(W, H, fps, bitrate);
  let blob, mime;
  try {
    if (codec){
      const muxer = new Mp4Muxer.Muxer({target: new Mp4Muxer.ArrayBufferTarget(), video:{codec:'avc', width:W, height:H, frameRate:fps}, fastStart:'in-memory'});
      let encErr = null;
      const enc = new VideoEncoder({output:(chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => encErr = e});
      enc.configure({codec, width:W, height:H, bitrate, framerate:fps, latencyMode:'quality', avc:{format:'avc'}});
      for (let i = 0; i < frames; i++){
        if (run && run.stop) throw new Error('stopped');
        if (encErr) throw encErr;
        drawAt(i);
        const vf = new VideoFrame(cv, {timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps)});
        enc.encode(vf, {keyFrame: i % (fps*2) === 0}); vf.close();
        while (enc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 4));
        if (i % 6 === 0){ setProgress(id, i/frames, `Rendering ${Math.round(i/frames*100)}%`); await new Promise(r => setTimeout(r, 0)); }
      }
      await enc.flush(); enc.close(); muxer.finalize();
      blob = new Blob([muxer.target.buffer], {type:'video/mp4'}); mime = 'video/mp4';
    } else {
      // fallback: real-time MediaRecorder
      const types = ['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm'];
      mime = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
      if (!mime) return {ok:false, out:'This phone cannot encode video in the app (no WebCodecs or MediaRecorder). Update Android System WebView from the Play Store.'};
      const stream = cv.captureStream(fps); const rec = new MediaRecorder(stream, {mimeType:mime, videoBitsPerSecond: bitrate}); const parts = [];
      rec.ondataavailable = e => e.data.size && parts.push(e.data);
      const done = new Promise(r => rec.onstop = r); rec.start(250);
      const t0 = performance.now();
      await new Promise(res => { const tick = () => { const i = Math.min(frames-1, Math.floor((performance.now()-t0)/1000*fps)); drawAt(i); setProgress(id, i/frames, `Recording ${Math.round(i/frames*100)}%`); if (i >= frames-1 || (run && run.stop)) return res(); requestAnimationFrame(tick); }; tick(); });
      rec.stop(); await done; blob = new Blob(parts, {type: mime.split(';')[0]}); mime = mime.split(';')[0];
    }
  } catch(e){
    art.state = 'failed'; redraw();
    return {ok:false, out: e.message === 'stopped' ? 'Stopped by the user.' : 'Encoding failed: ' + (e.message || e)};
  }
  await artPut(id, {blob, mime});
  art.state = 'ready'; art.mime = mime; art.size = blob.size; redraw();
  return {ok:true, out:`Rendered "${art.title}": ${W}x${H}, ${duration}s @ ${fps}fps, ${(blob.size/1e6).toFixed(1)} MB ${mime}. It is shown to the user in chat with Save/Share. Tell them in one line; don't paste code.`};
}
