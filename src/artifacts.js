/* ---------- websites ---------- */
function bundleSite(files){
  const f = {}; Object.keys(files || {}).forEach(k => f[k.replace(/^\.?\//,'')] = String(files[k]));
  let html = f['index.html'] || Object.keys(f).filter(k => /\.html?$/.test(k)).map(k => f[k])[0];
  if (!html) return null;
  html = html.replace(/<link[^>]+href=["']([^"']+\.css)["'][^>]*>/gi, (m, href) => f[href.replace(/^\.?\//,'')] != null ? `<style>\n${f[href.replace(/^\.?\//,'')]}\n</style>` : m);
  html = html.replace(/<script([^>]*)src=["']([^"']+\.m?js)["']([^>]*)><\/script>/gi, (m, a1, src, a2) => f[src.replace(/^\.?\//,'')] != null ? `<script${(a1+a2).replace(/\s*defer|\s*async/g,'')}>\n${f[src.replace(/^\.?\//,'')]}\n</script>` : m);
  if (!/<meta[^>]+viewport/i.test(html)) html = html.replace(/<head[^>]*>/i, h => h + '<meta name="viewport" content="width=device-width,initial-scale=1">');
  return html;
}
async function toolBuildSite(a, m){
  let files = a.files; if (typeof files === 'string'){ try { files = JSON.parse(files); } catch(e){ files = {'index.html': files}; } }
  const html = bundleSite(files);
  if (!html) return {ok:false, out:'files must include index.html with full HTML. Call build_website again.'};
  const id = 's' + uid(); await artPut(id, {html, files});
  (m.artifacts = m.artifacts || []).push({type:'site', id, title: String(a.title || 'Website'), n: Object.keys(files).length, size: html.length});
  return {ok:true, out:`Built "${a.title}" (${Object.keys(files).length} files, ${Math.round(html.length/1024)} KB). A live preview is shown in chat with Open, Save and Share. Summarise what you built in 1-2 lines and offer one improvement.`};
}
function vSite(id, title){
  app.innerHTML = `<div class="view"><div class="top"><button class="ib" id="bk">${ic('back')}</button><span class="mn" style="font-size:14px;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title)}</span><button class="ib" id="ssave">${ic('ext',20)}</button></div>
    <iframe id="sfr" class="sframe" sandbox="allow-scripts allow-forms allow-modals allow-popups"></iframe></div>`;
  $('#bk').onclick = back;
  artGet(id).then(d => { if (!d) return; $('#sfr').srcdoc = d.html; $('#ssave').onclick = () => saveBlob(slug(title) + '.html', new Blob([d.html], {type:'text/html'}), 'text/html', true); });
}
const slug = s => String(s||'atlas').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40) || 'atlas';

/* ---------- presentations ---------- */
const DECK_DEF = {bg:'F6F5F1', ink:'151515', muted:'6B675C', accent:'334EE8', line:'E8E2D4', font:'Arial'};
function deckTheme(t){ const o = Object.assign({}, DECK_DEF); Object.keys(t||{}).forEach(k => { if (t[k]) o[k] = String(t[k]).replace('#',''); }); return o; }
function slideHtml(s, th, i, n){
  const c = x => '#' + x, L = s.layout || (s.bullets ? 'bullets' : s.stat ? 'stat' : s.quote ? 'quote' : i === 0 ? 'title' : 'bullets');
  const chrome = `<div class="dk-ch"><span>${esc(s.brand || '')}</span><span>${String(i+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}</span></div>`;
  const kick = s.kicker ? `<div class="dk-k" style="color:${c(th.muted)}">${esc(s.kicker)}</div>` : '';
  const acc = t => esc(t||'').replace(/\*([^*]+)\*/g, `<em style="color:${c(th.accent)};font-style:normal">$1</em>`);
  let body = '';
  if (L === 'title' || L === 'closing') body = `<div class="dk-c dk-mid">${kick}<div class="dk-h1">${acc(s.title)}</div>${s.subtitle?`<div class="dk-sub" style="color:${c(th.muted)}">${esc(s.subtitle)}</div>`:''}</div>`;
  else if (L === 'section') body = `<div class="dk-c dk-mid"><div class="dk-num" style="color:${c(th.accent)}">${esc(s.number || String(i).padStart(2,'0'))}</div><div class="dk-h1">${acc(s.title)}</div></div>`;
  else if (L === 'stat') body = `<div class="dk-c dk-mid">${kick}<div class="dk-stat" style="color:${c(th.accent)}">${esc(s.stat)}</div><div class="dk-sub" style="color:${c(th.muted)}">${esc(s.label || s.subtitle || '')}</div></div>`;
  else if (L === 'quote') body = `<div class="dk-c dk-mid"><div class="dk-q">“${esc(s.quote)}”</div><div class="dk-k" style="color:${c(th.muted)};margin-top:40px">${esc(s.by || '')}</div></div>`;
  else if (L === 'two-col'){ const col = x => `<div><div class="dk-h3">${esc((x||{}).heading||'')}</div><div class="dk-p" style="color:${c(th.muted)}">${esc((x||{}).body||'')}</div></div>`;
    body = `<div class="dk-c">${kick}<div class="dk-h2">${acc(s.title)}</div><div class="dk-2">${col(s.left)}${col(s.right)}</div></div>`; }
  else if (L === 'image') body = `<div class="dk-c">${kick}<div class="dk-h2">${acc(s.title)}</div>${s._img?`<div class="dk-img" style="background-image:url('${s._img}')"></div>`:''}${s.caption?`<div class="dk-p" style="color:${c(th.muted)}">${esc(s.caption)}</div>`:''}</div>`;
  else body = `<div class="dk-c">${kick}<div class="dk-h2">${acc(s.title)}</div><div class="dk-list">${(s.bullets||[]).slice(0,6).map((b,j)=>`<div class="dk-li" style="border-color:${c(th.line)}"><span style="color:${c(th.accent)}">${String(j+1).padStart(2,'0')}</span>${esc(b)}</div>`).join('')}</div></div>`;
  return `<div class="dk" style="background:${c(th.bg)};color:${c(th.ink)};font-family:${th.font},'Jakarta',sans-serif">${L==='title'?'':chrome}${body}</div>`;
}
async function imgB64(url){ try { const r = await http('GET', url, {'User-Agent':UA, 'X-Atlas-Binary':'1'}); if (r.status === 200 && r.text) return r.text.startsWith('data:') ? r.text : 'data:image/jpeg;base64,' + r.text; } catch(e){} return null; }
async function buildPptx(title, th, slides){
  const P = new PptxGenJS(); P.layout = 'LAYOUT_WIDE'; P.title = title; // 13.33 x 7.5 in
  const W = 13.33, M = 0.8, n = slides.length;
  slides.forEach((s, i) => {
    const sl = P.addSlide(); sl.background = {color: th.bg};
    const L = s.layout || (s.bullets ? 'bullets' : s.stat ? 'stat' : s.quote ? 'quote' : i === 0 ? 'title' : 'bullets');
    const T = (text, o) => sl.addText(text, Object.assign({fontFace: th.font, color: th.ink, margin:0, valign:'top'}, o));
    const rich = (t, size, bold=true) => String(t||'').split(/(\*[^*]+\*)/).filter(Boolean).map(p => ({text: p.replace(/^\*|\*$/g,''), options:{color: /^\*.*\*$/.test(p) ? th.accent : th.ink, bold, fontSize:size}}));
    if (L !== 'title') { T(s.brand || '', {x:M, y:0.35, w:6, h:0.3, fontSize:10, color: th.muted, charSpacing:3}); T(`${String(i+1).padStart(2,'0')} / ${String(n).padStart(2,'0')}`, {x:W-M-3, y:0.35, w:3, h:0.3, fontSize:10, color:th.muted, align:'right', charSpacing:3}); }
    const kick = y => s.kicker && T(String(s.kicker).toUpperCase(), {x:M, y, w:W-2*M, h:0.35, fontSize:12, color:th.muted, charSpacing:5});
    if (L === 'title' || L === 'closing'){ kick(2.2); T(rich(s.title, 54), {x:M, y:2.65, w:W-2*M, h:2.2, fontSize:54, valign:'top'}); if (s.subtitle) T(s.subtitle, {x:M, y:5.0, w:9, h:1, fontSize:20, color:th.muted}); }
    else if (L === 'section'){ T(s.number || String(i).padStart(2,'0'), {x:M, y:2.0, w:4, h:1.2, fontSize:60, bold:true, color:th.accent}); T(rich(s.title, 48), {x:M, y:3.3, w:W-2*M, h:2, fontSize:48}); }
    else if (L === 'stat'){ kick(1.6); T(String(s.stat||''), {x:M, y:2.0, w:W-2*M, h:2.8, fontSize:150, bold:true, color:th.accent}); T(s.label || s.subtitle || '', {x:M, y:5.0, w:10, h:1, fontSize:22, color:th.muted}); }
    else if (L === 'quote'){ T('“' + (s.quote||'') + '”', {x:M+0.6, y:1.9, w:W-2*M-1.2, h:3.2, fontSize:36, fontFace:'Georgia', align:'center', valign:'middle'}); T(String(s.by||'').toUpperCase(), {x:M, y:5.4, w:W-2*M, h:0.4, fontSize:12, color:th.muted, align:'center', charSpacing:5}); }
    else if (L === 'two-col'){ kick(1.0); T(rich(s.title, 36), {x:M, y:1.4, w:W-2*M, h:1.2, fontSize:36});
      [s.left, s.right].forEach((col, j) => { col = col || {}; const x = M + j*((W-2*M)/2 + 0.2); T(col.heading||'', {x, y:3.0, w:(W-2*M)/2-0.3, h:0.6, fontSize:22, bold:true}); T(col.body||'', {x, y:3.7, w:(W-2*M)/2-0.3, h:2.8, fontSize:16, color:th.muted}); }); }
    else if (L === 'image'){ kick(1.0); T(rich(s.title, 32), {x:M, y:1.4, w:W-2*M, h:1, fontSize:32}); if (s._img) sl.addImage({data: s._img, x:M, y:2.6, w:W-2*M, h:3.9, sizing:{type:'cover', w:W-2*M, h:3.9}}); if (s.caption) T(s.caption, {x:M, y:6.6, w:W-2*M, h:0.4, fontSize:12, color:th.muted}); }
    else { kick(1.0); T(rich(s.title, 36), {x:M, y:1.4, w:W-2*M, h:1.2, fontSize:36});
      (s.bullets||[]).slice(0,6).forEach((b, j) => { const y = 2.9 + j*0.72; sl.addShape(P.ShapeType.line, {x:M, y:y-0.08, w:W-2*M, h:0, line:{color:th.line, width:0.75}}); T(String(j+1).padStart(2,'0'), {x:M, y, w:0.8, h:0.5, fontSize:14, color:th.accent, bold:true}); T(String(b), {x:M+0.9, y, w:W-2*M-0.9, h:0.6, fontSize:18}); }); }
    if (s.notes) sl.addNotes(String(s.notes));
  });
  return await P.write({outputType:'blob'});
}
async function toolMakeDeck(a, m){
  let slides = a.slides; if (typeof slides === 'string'){ try { slides = JSON.parse(slides); } catch(e){} }
  if (!Array.isArray(slides) || !slides.length) return {ok:false, out:'slides must be a non-empty array. Call make_presentation again.'};
  slides = slides.slice(0, 40);
  const th = deckTheme(a.theme);
  for (const s of slides) if (s.image && /^https?:/.test(s.image)) s._img = await imgB64(s.image);
  if (!window.PptxGenJS) return {ok:false, out:'PowerPoint engine missing.'};
  const blob = await buildPptx(String(a.title || 'Presentation'), th, slides);
  const id = 'd' + uid(); await artPut(id, {blob, slides, th});
  (m.artifacts = m.artifacts || []).push({type:'deck', id, title: String(a.title || 'Presentation'), n: slides.length});
  return {ok:true, out:`Created "${a.title}" — ${slides.length} slides, .pptx ready. The preview and Save/Share are shown in chat. Tell the user in one line.`};
}

/* ---------- artifact cards in chat ---------- */
function artifactsHtml(m){
  return (m.artifacts || []).map(x => {
    if (x.type === 'video') return `<div class="art" data-art="${x.id}"><div class="art-h"><span class="kick">VIDEO · ${x.w}×${x.h} · ${Math.round(x.dur)}S</span></div>
      ${x.state === 'ready' ? `<video class="art-v" data-vid="${x.id}" playsinline controls loop style="aspect-ratio:${x.w}/${x.h}"></video>
      <div class="art-row"><span class="mn" style="font-size:14px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.title)}</span><button class="chip" data-vsave="${x.id}">${ic('ext',14,'#6B675C')} Save</button><button class="chip on" data-vshare="${x.id}">Share</button></div>`
      : x.state === 'failed' ? `<div class="art-row faint" style="font-size:13px">Render failed</div>`
      : `<div class="vprog" id="vp-${x.id}"><span>Preparing…</span><b><i></i></b></div>`}</div>`;
    if (x.type === 'site') return `<div class="art"><div class="art-h"><span class="kick">WEBSITE · ${x.n} FILE${x.n>1?'S':''}</span></div>
      <div class="art-site"><iframe data-site="${x.id}" sandbox="allow-scripts" scrolling="no" tabindex="-1"></iframe><button class="art-cover" data-sopen="${x.id}" data-t="${esc(x.title)}"></button></div>
      <div class="art-row"><span class="mn" style="font-size:14px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.title)}</span><button class="chip" data-ssave="${x.id}" data-t="${esc(x.title)}">${ic('ext',14,'#6B675C')} Save</button><button class="chip on" data-sopen="${x.id}" data-t="${esc(x.title)}">Open</button></div></div>`;
    if (x.type === 'deck') return `<div class="art"><div class="art-h"><span class="kick">PRESENTATION · ${x.n} SLIDES · PPTX</span></div>
      <div class="art-deck" data-deck="${x.id}"></div>
      <div class="art-row"><span class="mn" style="font-size:14px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.title)}</span><button class="chip" data-dsave="${x.id}" data-t="${esc(x.title)}">${ic('ext',14,'#6B675C')} Save</button><button class="chip on" data-dshare="${x.id}" data-t="${esc(x.title)}">Share</button></div></div>`;
    if (x.type === 'skill') return `<div class="art"><button class="krow" data-skopen="${esc(x.id)}" style="border:0">${ic('bolt',20,'#334EE8')}<div style="flex:1;min-width:0"><div class="kn">${esc(x.title)}</div><div class="ks">New skill saved · on</div></div>${ic('chev',16,'#6B675C')}</button></div>`;
    if (x.type === 'connect'){ const c = connById(x.id); if (!c) return ''; const on = connected(c);
      return `<div class="art"><div class="krow" style="border:0">${connTile(c,40,20)}<div style="flex:1;min-width:0"><div class="kn">${esc(c.name)}</div><div class="ks">${on ? 'Connected · ask again' : 'Connect to continue'}</div></div>${on ? '<span class="live"><i></i>Live</span>' : `<button class="chip on" data-conn="${c.id}">Connect</button>`}</div></div>`; }
    return '';
  }).join('');
}
const urlCache = {};
async function blobUrl(id){ if (urlCache[id]) return urlCache[id]; const d = await artGet(id); if (!d) return null; return urlCache[id] = {url: URL.createObjectURL(d.blob), d}; }
function hydrateArtifacts(root){
  root.querySelectorAll('[data-vid]').forEach(async v => { const r = await blobUrl(v.dataset.vid); if (r) v.src = r.url; else v.outerHTML = '<div class="faint" style="font-size:13px;padding:10px 0">Video no longer stored on this phone.</div>'; });
  root.querySelectorAll('[data-vsave],[data-vshare]').forEach(b => b.onclick = async () => { const id = b.dataset.vsave || b.dataset.vshare; const d = await artGet(id); if (!d) return toast('Video not found'); const ext = d.mime === 'video/mp4' ? 'mp4' : 'webm'; saveBlob('atlas-' + id + '.' + ext, d.blob, d.mime, !!b.dataset.vshare); });
  root.querySelectorAll('[data-site]').forEach(async fr => { const d = await artGet(fr.dataset.site); if (d) fr.srcdoc = d.html; });
  root.querySelectorAll('[data-sopen]').forEach(b => b.onclick = () => show(() => vSite(b.dataset.sopen, b.dataset.t), true));
  root.querySelectorAll('[data-ssave]').forEach(b => b.onclick = async () => { const d = await artGet(b.dataset.ssave); if (d) saveBlob(slug(b.dataset.t) + '.html', new Blob([d.html], {type:'text/html'}), 'text/html', false); });
  root.querySelectorAll('[data-deck]').forEach(async el => { const d = await artGet(el.dataset.deck); if (!d) return; el.innerHTML = d.slides.map((s,i) => `<div class="dk-wrap">${slideHtml(s, d.th, i, d.slides.length)}</div>`).join(''); });
  root.querySelectorAll('[data-dsave],[data-dshare]').forEach(b => b.onclick = async () => { const id = b.dataset.dsave || b.dataset.dshare; const d = await artGet(id); if (d) saveBlob(slug(b.dataset.t) + '.pptx', d.blob, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', !!b.dataset.dshare); });
  root.querySelectorAll('[data-conn]').forEach(b => b.onclick = async () => { const c = connById(b.dataset.conn); b.disabled = true; b.textContent = 'Waiting…'; const r = await connStart(c); if (r.err){ toast(r.err); b.disabled = false; b.textContent = 'Connect'; return; } toast(c.name + ' connected'); renderThread(); });
  root.querySelectorAll('[data-skopen]').forEach(b => b.onclick = () => show(() => vSkill(b.dataset.skopen), true));
}
