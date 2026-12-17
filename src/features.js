/* ================= Atlas 1.4 features =================
   attachments · share-in · memory · voice · deep research · projects
   automations · app lock · search & export · usage · widget actions */
const N = () => window.AtlasNative || null;
const plainText = t => String(t || '').replace(/```[\s\S]*?```/g, ' code block ').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_#>`|]/g, '').replace(/\n{2,}/g, '\n').trim();

/* ---------- attachments ---------- */
let ATT = [];
const TEXTY = /^(text\/|application\/(json|xml|csv|javascript))/;
function fileKind(mime, name){ if (/^image\//.test(mime)) return 'image'; if (mime === 'application/pdf' || /\.pdf$/i.test(name)) return 'pdf'; if (TEXTY.test(mime) || /\.(txt|md|csv|json|js|ts|py|html|css|xml|log)$/i.test(name)) return 'text'; return 'other'; }
function readAs(file, how){ return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r[how](file); }); }
function loadImg(src){ return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function shrink(dataUrl, max, q){ const im = await loadImg(dataUrl); const k = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', q); }
/* Store an attachment (data URL or text) and return its reference. */
async function addAttachment(name, mime, dataUrl){
  const kind = fileKind(mime, name);
  if (kind === 'other') { toast('Atlas reads images, PDFs and text files'); return null; }
  const id = 'att_' + uid(); let thumb = '', data = dataUrl;
  if (kind === 'image'){ data = await shrink(dataUrl, 1600, 0.86); thumb = await shrink(dataUrl, 160, 0.7); mime = 'image/jpeg'; }
  if (kind === 'text'){ try { const b = atob(dataUrl.split(',')[1] || ''); data = new TextDecoder().decode(Uint8Array.from(b, ch => ch.charCodeAt(0))).slice(0, 80000); } catch(e){ data = ''; } }
  if (kind === 'pdf' && dataUrl.length > 14e6){ toast('PDF is too big (max ~10 MB)'); return null; }
  await artPut(id, data);
  return {id, name: name || 'file', mime, kind, thumb};
}
function pickFiles(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'image/*,application/pdf,text/*,.md,.csv,.json';
  inp.onchange = async () => {
    for (const f of [...inp.files].slice(0, 6 - ATT.length)){
      if (f.size > 15e6){ toast(f.name + ' is too big'); continue; }
      try { const a = await addAttachment(f.name, f.type || 'application/octet-stream', await readAs(f, 'readAsDataURL')); if (a) ATT.push(a); } catch(e){ toast('Couldn’t read ' + f.name); }
    }
    drawAtts(); setSend();
  };
  inp.click();
}
function drawAtts(){
  const box = $('#atts'); if (!box) return;
  box.innerHTML = ATT.map((a, i) => `<span class="attp">${a.kind === 'image' ? `<img src="${a.thumb}">` : `<span class="ft">${a.kind === 'pdf' ? 'PDF' : 'TXT'}</span>`}<span class="an">${esc(a.name)}</span><button data-rm="${i}">${ic('x',12,'#6B675C')}</button></span>`).join('');
  box.style.display = ATT.length ? 'flex' : 'none';
  box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const a = ATT.splice(+b.dataset.rm, 1)[0]; if (a) artDel(a.id); drawAtts(); setSend(); });
}
/* Provider-native user content with attachments. */
async function userContent(sel, text, att){
  const kind = P[sel.provider].kind, parts = [], extra = [];
  for (const a of att){
    const d = await artGet(a.id); if (!d) { extra.push('[' + a.name + ' is no longer on this phone]'); continue; }
    if (a.kind === 'text'){ extra.push('--- File: ' + a.name + ' ---\n' + d); continue; }
    const b64 = String(d).split(',')[1] || '';
    if (kind === 'ant'){
      if (a.kind === 'image') parts.push({type:'image', source:{type:'base64', media_type:a.mime, data:b64}});
      else parts.push({type:'document', source:{type:'base64', media_type:'application/pdf', data:b64}});
    } else {
      if (a.kind === 'image') parts.push({type:'image_url', image_url:{url:d}});
      else if (sel.provider === 'gemini') parts.push({type:'image_url', image_url:{url:d}});
      else parts.push({type:'file', file:{filename:a.name, file_data:d}});
    }
  }
  const t = [text].concat(extra).join('\n\n');
  if (!parts.length) return t;
  return kind === 'ant' ? parts.concat([{type:'text', text:t}]) : [{type:'text', text:t}].concat(parts);
}

/* ---------- share into Atlas / widget actions ---------- */
async function onShare(json){
  let d = {}; try { d = JSON.parse(json); } catch(e){}
  if (S.lock && locked) { pendingShare = json; return; }
  newChat();
  ATT = [];
  for (const f of (d.files || [])){ try { const a = await addAttachment(f.name, f.mime, f.data); if (a) ATT.push(a); } catch(e){} }
  const text = [d.subject && !String(d.text||'').includes(d.subject) ? d.subject : '', d.text || ''].filter(Boolean).join('\n');
  const inp = $('#inp'); if (inp){ inp.value = text ? text + '\n\n' : ''; inp.dispatchEvent(new Event('input')); inp.focus(); }
  drawAtts(); setSend();
  toast(ATT.length || text ? 'Shared to Atlas. Add what you want done.' : 'Nothing to share');
}
let pendingShare = null, pendingAction = null;
function onAction(a){
  if (S.lock && locked){ pendingAction = a; return; }
  if (a === 'new' || a === 'voice'){ newChat(); if (a === 'voice') setTimeout(() => voiceToggle(true), 400); }
}

/* ---------- memory ---------- */
const memList = () => (S.memory || []);
function memAdd(text){
  text = String(text || '').trim().slice(0, 300); if (!text) return 'Nothing to save.';
  if (/\b(password|otp|cvv|pin|card number|api key|secret)\b/i.test(text)) return 'Not saved: never store passwords, codes, card numbers or keys.';
  const dup = memList().find(x => x.text.toLowerCase() === text.toLowerCase()); if (dup) return 'Already remembered.';
  S.memory = memList().concat([{id: uid(), text, at: Date.now()}]).slice(-80); save();
  return 'Saved to memory: ' + text;
}
function memForget(q){
  q = String(q || '').toLowerCase().trim(); if (!q) return 'Say what to forget.';
  const before = memList().length; S.memory = memList().filter(x => !x.text.toLowerCase().includes(q)); save();
  return before - S.memory.length ? 'Forgot ' + (before - S.memory.length) + ' item(s).' : 'Nothing matched.';
}
const LOCAL_TOOLS = {
  remember: a => memAdd(a.fact),
  forget: a => memForget(a.match),
};
function EXTRA_TOOLS(){
  if (!S.memOn) return [];
  return [
    {slug:'remember', description:'Save a lasting fact or preference about the user (their name, work, city, style, people, how they like answers). Use when they state one or ask you to remember. Never secrets.', input_parameters:{type:'object', properties:{fact:{type:'string', description:'One short sentence, e.g. "Prefers replies in Hinglish"'}}, required:['fact']}},
    {slug:'forget', description:'Remove saved memory items that contain this text, when the user asks you to forget something.', input_parameters:{type:'object', properties:{match:{type:'string'}}, required:['match']}},
  ];
}

/* ---------- prompt add-ons (memory, project, research, automation) ---------- */
function extraPrompt(c, opts){
  let s = '';
  if (S.memOn && memList().length) s += `\n# What you remember about the user\n${memList().slice(-40).map(x => '- ' + x.text).join('\n')}\nUse these quietly to personalise. Don't recite them.`;
  if (S.memOn) s += `\n- When the user shares a lasting preference or fact, call remember (one short sentence). When they ask to forget, call forget.`;
  const pj = c && c.project && (S.projects || []).find(p => p.id === c.project);
  if (pj){ s += `\n# Project: ${pj.name}\n${pj.instructions || ''}`; if (pj.notes) s += `\n## Project notes\n${String(pj.notes).slice(0, 6000)}`; }
  if (opts && opts.deep) s += `
# DEEP RESEARCH MODE (the user turned this on)
- First call update_plan with 4-7 research steps. Search widely: at least 8 different web_search queries and read 10-20 sources with fetch_url, preferring primary, official and recent sources. Cross-check numbers across sources; note disagreements.
- Then write a structured report: a 3-line summary up top, sections with clear headings, a comparison table where useful, and a "Sources" list of the pages you actually read as markdown links. Give dates for anything time-sensitive. Say what is uncertain.`;
  if (opts && opts.auto) s += `\n# AUTOMATION\nThis is a scheduled automation ("${opts.autoName || ''}"), running while the user may be away. Do the task fully without asking questions; if something needs approval, describe it instead of doing it. Keep the result short and skimmable: it is shown in a notification first.`;
  return s;
}

/* ---------- usage tracker ---------- */
// USD per 1M tokens (input, output). Estimates from public price pages; unknown models show tokens only.
const PRICES = [
  [/gpt-5(\.\d)?-nano/, .05, .4], [/gpt-5(\.\d)?-mini/, .25, 2], [/gpt-5/, 1.25, 10], [/gpt-4\.1-nano/, .1, .4], [/gpt-4\.1-mini/, .4, 1.6], [/gpt-4\.1/, 2, 8],
  [/gpt-4o-mini/, .15, .6], [/gpt-4o/, 2.5, 10], [/o4-mini|o3-mini/, 1.1, 4.4], [/\bo3\b/, 2, 8],
  [/claude.*haiku/, 1, 5], [/claude.*sonnet/, 3, 15], [/claude.*opus-4-[56]|claude-opus-4\.[56]/, 5, 25], [/claude.*opus/, 15, 75],
  [/gemini.*flash-lite/, .1, .4], [/gemini.*flash/, .3, 2.5], [/gemini.*pro/, 1.25, 10],
  [/deepseek/, .28, .42], [/grok-4/, 3, 15], [/mistral-large/, 2, 6], [/mistral-small/, .1, .3],
];
const priceOf = id => { id = String(id || '').toLowerCase(); const p = PRICES.find(x => x[0].test(id)); return p ? [p[1], p[2]] : null; };
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
function trackUsage(sel, r){
  if (!r || !(r.usage || r.uin || r.uout)) return;
  const k = dayKey(), mk = sel.provider + '|' + sel.id;
  S.usage = S.usage || {}; const d = S.usage[k] = S.usage[k] || {}; const u = d[mk] = d[mk] || {i:0, o:0, n:0};
  let i = r.uin || 0, o = r.uout || 0; if (!i && !o) i = r.usage;
  u.i += i; u.o += o; u.n += 1;
  const keys = Object.keys(S.usage).sort(); while (keys.length > 120) delete S.usage[keys.shift()];
}
const fmtTok = n => n >= 1e6 ? (n/1e6).toFixed(2) + 'M' : n >= 1e3 ? (n/1e3).toFixed(1) + 'K' : String(n);
function usageSum(days){
  const out = {}; let cost = 0, tok = 0, calls = 0, known = true;
  for (let k = 0; k < days; k++){ const d = new Date(); d.setDate(d.getDate() - k); const day = (S.usage || {})[dayKey(d)] || {};
    Object.keys(day).forEach(mk => { const u = day[mk]; const o = out[mk] = out[mk] || {i:0, o:0, n:0}; o.i += u.i; o.o += u.o; o.n += u.n; }); }
  Object.keys(out).forEach(mk => { const u = out[mk], pr = priceOf(mk.split('|')[1]); u.cost = pr ? (u.i * pr[0] + u.o * pr[1]) / 1e6 : null; if (u.cost == null) known = false; else cost += u.cost; tok += u.i + u.o; calls += u.n; });
  return {models: out, cost, tok, calls, known};
}
const money = v => v < 0.01 ? (v > 0 ? '<$0.01' : '$0') : '$' + v.toFixed(v < 1 ? 3 : 2);
function vUsage(){
  const T = usageSum(1), W = usageSum(7), M = usageSum(30);
  const rows = Object.keys(M.models).sort((a, b) => (M.models[b].i + M.models[b].o) - (M.models[a].i + M.models[a].o));
  const stat = (k, s) => `<div class="ustat"><div class="kick">${k}</div><div class="uv">${s.tok ? money(s.cost) + (s.known ? '' : '+') : '$0'}</div><div class="ks">${fmtTok(s.tok)} tokens · ${s.calls} calls</div></div>`;
  page('Usage', 'Estimated spend on your own API keys', `
    <div class="ugrid">${stat('TODAY', T)}${stat('7 DAYS', W)}${stat('30 DAYS', M)}</div>
    <div class="kick sec">BY MODEL · 30 DAYS</div>
    <div class="card">${rows.length ? rows.map(mk => { const u = M.models[mk], [pv, id] = mk.split('|'); return `<div class="krow">${P[pv] ? pTile(pv, 32, 18) : ''}<div style="flex:1;min-width:0"><div class="kn" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(id)}</div><div class="ks">${fmtTok(u.i)} in · ${fmtTok(u.o)} out · ${u.n} calls</div></div><div class="mono" style="font-size:12px">${u.cost == null ? '—' : money(u.cost)}</div></div>`; }).join('') : '<div class="krow"><div class="ks">No usage yet. It shows up after your first chat.</div></div>'}</div>
    <p class="ks" style="margin-top:14px;line-height:1.5">Estimates use public list prices and can differ from your bill. “—” means Atlas doesn't know that model's price. Check your provider's dashboard for exact charges.</p>`);
}

/* ---------- voice ---------- */
let listening = false, speakingIdx = null, voiceAuto = false;
function voiceLang(){ return 'en-IN'; }
function voiceToggle(auto){
  const n = N(); if (!n || !n.voiceStart){ toast('Voice works in the Atlas app'); return; }
  if (listening){ n.voiceStop(); return; }
  voiceAuto = auto !== false; listening = true; micUi(true);
  n.voiceStart(voiceLang());
}
function micUi(on){ const b = $('#mic'); if (b){ b.classList.toggle('live', on); } const inp = $('#inp'); if (inp && on) inp.placeholder = 'Listening…'; if (inp && !on) inp.placeholder = S.deep ? 'What should Atlas research?' : 'Ask Atlas anything…'; }
window.__atlasVoice = (ev, text) => {
  const inp = $('#inp');
  if (ev === 'partial' && inp){ inp.value = text; inp.dispatchEvent(new Event('input')); }
  else if (ev === 'level'){ const b = $('#mic'); if (b) b.style.setProperty('--lv', Math.max(0, Math.min(1, (parseFloat(text) + 2) / 12))); }
  else if (ev === 'final'){
    listening = false; micUi(false);
    if (inp){ inp.value = text; inp.dispatchEvent(new Event('input')); }
    if (text && voiceAuto && !runs[S.cur]){ const att = ATT.splice(0); if (inp){ inp.value = ''; inp.dispatchEvent(new Event('input')); } drawAtts(); ask(text, {att, voice: true}); }
  }
  else if (ev === 'error'){ listening = false; micUi(false);
    if (text === 'perm') toast('Allow the microphone, then tap the mic again');
    else if (text === 'unavailable') toast('Voice typing isn’t available. Install or enable the Google app.');
    else if (text === '7' || text === '6') toast('Didn’t catch that. Tap the mic and speak.');
    else if (text !== '5') toast('Voice stopped');
  }
  else if (ev === 'spoken'){ speakingIdx = null; renderThread(); }
};
function speakMsg(c, idx){
  const n = N(); const m = c && c.msgs[idx]; if (!m || !m.text) return;
  if (!n || !n.speak){ toast('Read aloud works in the Atlas app'); return; }
  const key = c.id + ':' + idx;
  if (speakingIdx === key){ n.speakStop(); speakingIdx = null; renderThread(); return; }
  speakingIdx = key; const t = plainText(m.text);
  n.speak(t, /[\u0900-\u097F]/.test(t) ? 'hi-IN' : 'en-IN'); renderThread();
}

/* ---------- export ---------- */
function chatMarkdown(c){
  return '# ' + (c.title || 'Atlas chat') + '\n\n' + c.msgs.map(m => m.role === 'user' ? '**You:** ' + m.text + (m.att && m.att.length ? '\n_Attached: ' + m.att.map(a => a.name).join(', ') + '_' : '') : '**Atlas:** ' + (m.text || (m.err ? m.err.title : ''))).join('\n\n---\n\n') + '\n';
}
function chatHtml(c){
  const F = document.querySelector('style').textContent.match(/@font-face[^}]+}/g) || [];
  return `<!doctype html><html><head><meta charset="utf-8"><style>${F.join('')}
  body{font-family:Jakarta,Arial,sans-serif;color:#151515;margin:36px 40px;font-size:13px;line-height:1.55}
  .hd{display:flex;align-items:center;gap:10px;border-bottom:1px solid #E8E2D4;padding-bottom:14px;margin-bottom:22px}.hd b{font-size:18px;letter-spacing:-.4px}
  .k{font-family:SpaceMono,monospace;font-size:9px;letter-spacing:2px;color:#6B675C;text-transform:uppercase;margin:18px 0 6px}
  .u{background:#F4F2EC;border-radius:12px;padding:10px 14px;white-space:pre-wrap}
  h1,h2,h3{letter-spacing:-.3px} a{color:#334EE8} table{border-collapse:collapse} td,th{border:1px solid #E8E2D4;padding:4px 8px} code{font-family:SpaceMono,monospace;font-size:11px}
  pre{background:#F6F5F1;padding:10px;border-radius:8px;white-space:pre-wrap}</style></head><body>
  <div class="hd">${MARK(26)}<b>${esc(c.title || 'Atlas chat')}</b><span style="margin-left:auto" class="k">${new Date(c.updated || Date.now()).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'})}</span></div>
  ${c.msgs.map(m => m.role === 'user' ? `<div class="k">You</div><div class="u">${esc(m.text)}</div>` : `<div class="k">Atlas</div><div>${m.text ? md(m.text) : esc(m.err ? m.err.title : '')}</div>`).join('')}</body></html>`;
}
function exportSheet(c){
  if (!c) return;
  const L = sheet(`<div class="shead"><h2 class="h2">Export chat</h2><p class="sub" style="margin-top:6px">${esc(c.title || '')}</p></div>
    <div class="sbody" style="padding-bottom:20px"><button class="krow" id="xpdf">${ic('file',20)}<div style="flex:1"><div class="kn">Save as PDF</div><div class="ks">Clean, branded document</div></div></button>
    <button class="krow" id="xmd">${ic('share',20)}<div style="flex:1"><div class="kn">Share as text</div><div class="ks">Markdown file for any app</div></div></button>
    <button class="krow" id="xcp">${ic('copy',20)}<div style="flex:1"><div class="kn">Copy whole chat</div></div></button></div>`);
  const name = slug(c.title || 'atlas-chat');
  $('#xpdf', L.el).onclick = () => { L.close(); const n = N(); if (n && n.printHtml) n.printHtml(name, chatHtml(c)); else { const w = window.open(''); if (w){ w.document.write(chatHtml(c)); w.print(); } } };
  $('#xmd', L.el).onclick = () => { L.close(); const t = chatMarkdown(c); const n = N(); if (n && n.shareFile) n.shareFile(name + '.md', 'text/markdown', btoa(unescape(encodeURIComponent(t)))); else copy(t); };
  $('#xcp', L.el).onclick = () => { L.close(); copy(chatMarkdown(c)); toast('Copied'); };
}

/* ---------- projects ---------- */
const projById = id => (S.projects || []).find(p => p.id === id);
function projBar(){
  const c = curChat(); const pid = c ? c.project : S.curProject; const p = pid && projById(pid);
  if (!p) return '';
  return `<div class="pjbar">${ic('folder',14,'#334EE8')}<span>${esc(p.name)}</span>${!c ? `<button id="pjx">${ic('x',12,'#6B675C')}</button>` : ''}</div>`;
}
function vProjects(){
  const ps = S.projects || [];
  page('Projects', 'Group chats with their own instructions', `
    <button class="cta" id="pnew" style="margin-top:18px;width:100%">New project</button>
    <div class="card" style="margin-top:16px">${ps.length ? ps.map(p => { const n = S.chats.filter(c => c.project === p.id).length; return `<button class="krow" data-p="${p.id}"><span class="picon">${ic('folder',18,'#334EE8')}</span><div style="flex:1;min-width:0"><div class="kn">${esc(p.name)}</div><div class="ks">${n} chat${n === 1 ? '' : 's'}${p.instructions ? ' · has instructions' : ''}</div></div>${ic('chev',16,'#6B675C')}</button>`; }).join('') : '<div class="krow"><div class="ks">A project keeps related chats together. Atlas follows its instructions and notes in every chat inside it.</div></div>'}</div>`);
  $('#pnew').onclick = () => projSheet();
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => show(() => vProject(b.dataset.p), true));
}
function vProject(id){
  const p = projById(id); if (!p){ back(); return; }
  const chats = S.chats.filter(c => c.project === id).sort((a, b) => b.updated - a.updated);
  page(esc(p.name), p.instructions ? esc(p.instructions.slice(0, 140)) + (p.instructions.length > 140 ? '…' : '') : 'No instructions yet', `
    <div style="display:flex;gap:10px;margin-top:18px"><button class="cta" id="pchat" style="flex:1">New chat here</button><button class="ghost" id="pedit" style="flex:none;padding:0 18px">Edit</button></div>
    <div class="kick sec">CHATS</div>
    <div class="card">${chats.length ? chats.map(c => `<button class="krow" data-c="${c.id}"><div style="flex:1;min-width:0"><div class="kn" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.title || 'New chat')}</div><div class="ks">${new Date(c.updated).toLocaleDateString('en-GB', {day:'numeric', month:'short'})}</div></div></button>`).join('') : '<div class="krow"><div class="ks">No chats in this project yet.</div></div>'}</div>`);
  $('#pchat').onclick = () => newChat(id);
  $('#pedit').onclick = () => projSheet(p);
  document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.cur = b.dataset.c; save(); show(vHome); });
}
function projSheet(p){
  const L = sheet(`<div class="shead"><h2 class="h2">${p ? 'Edit project' : 'New project'}</h2></div><div class="sbody" style="padding-bottom:20px">
    <div class="lbl">Name</div><div class="kf"><input id="pn" placeholder="e.g. YouTube channel" value="${esc(p ? p.name : '')}" style="font-family:inherit"></div>
    <div class="lbl">Instructions <span class="faint" style="font-weight:500">· how Atlas should work here</span></div><div class="kf"><textarea id="pi" rows="3" placeholder="Tone, goals, audience, rules…" style="font-family:inherit;width:100%;border:0;outline:0;resize:none;font-size:15px;background:transparent">${esc(p ? p.instructions || '' : '')}</textarea></div>
    <div class="lbl">Notes <span class="faint" style="font-weight:500">· facts, links, context</span></div><div class="kf"><textarea id="pno" rows="4" placeholder="Anything Atlas should know in every chat" style="font-family:inherit;width:100%;border:0;outline:0;resize:none;font-size:15px;background:transparent">${esc(p ? p.notes || '' : '')}</textarea></div>
    <div style="display:flex;gap:10px;margin-top:18px">${p ? '<button class="ghost" id="pdel" style="flex:1;color:#B3261E">Delete</button>' : ''}<button class="cta" id="psave" style="flex:2">Save</button></div></div>`);
  $('#psave', L.el).onclick = () => {
    const name = $('#pn', L.el).value.trim(); if (!name){ toast('Give it a name'); return; }
    const o = p || {id: 'p' + uid()}; o.name = name.slice(0, 50); o.instructions = $('#pi', L.el).value.trim().slice(0, 3000); o.notes = $('#pno', L.el).value.trim().slice(0, 12000);
    if (!p) S.projects = (S.projects || []).concat([o]); save(); L.close(); if (p) vProject(o.id); else show(() => vProject(o.id), true);
  };
  if ($('#pdel', L.el)) $('#pdel', L.el).onclick = async () => { if (!await askConfirm('Delete project?', 'Its chats stay, outside any project.')) return; S.projects = S.projects.filter(x => x.id !== p.id); S.chats.forEach(c => { if (c.project === p.id) delete c.project; }); save(); L.close(); stack.length = 0; show(vHome); show(vProjects, true); };
}

/* ---------- automations ---------- */
const DAYS = ['S','M','T','W','T','F','S'];
function nextFire(a, from = Date.now()){
  const [h, mi] = String(a.time || '08:00').split(':').map(Number); const days = a.days && a.days.length ? a.days : [0,1,2,3,4,5,6];
  for (let k = 0; k < 8; k++){ const d = new Date(from); d.setDate(d.getDate() + k); d.setHours(h, mi, 0, 0); if (d.getTime() > from + 30000 && days.includes(d.getDay())) return d.getTime(); }
  return null;
}
function armAuto(a){ const n = N(); if (!n || !n.alarmSet) return; if (a.on){ const t = nextFire(a); if (t){ a.next = t; n.alarmSet(a.id, t); } } else { n.alarmCancel(a.id); a.next = null; } }
function armAll(){ (S.autos || []).forEach(armAuto); save(); }
const daysLabel = d => !d || !d.length || d.length === 7 ? 'Every day' : d.join() === '1,2,3,4,5' ? 'Weekdays' : d.join() === '0,6' ? 'Weekends' : d.map(x => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x]).join(', ');
const fmt12 = t => { const [h, m] = t.split(':').map(Number); return ((h % 12) || 12) + ':' + String(m).padStart(2,'0') + (h < 12 ? ' am' : ' pm'); };
function vAutos(){
  const as = S.autos || [];
  page('Automations', 'Atlas runs these on its own and notifies you', `
    <button class="cta" id="anew" style="margin-top:18px;width:100%">New automation</button>
    <div class="card" style="margin-top:16px">${as.length ? as.map(a => `<div class="krow"><button data-e="${a.id}" style="flex:1;min-width:0;text-align:left;display:flex;gap:12px;align-items:center"><span class="picon">${ic('clock',18,'#334EE8')}</span><div style="min-width:0"><div class="kn">${esc(a.name)}</div><div class="ks">${fmt12(a.time)} · ${daysLabel(a.days)}${a.last ? ' · last ran ' + new Date(a.last).toLocaleDateString('en-GB', {day:'numeric', month:'short'}) : ''}</div></div></button><button data-t="${a.id}">${toggle(a.on)}</button></div>`).join('') : '<div class="krow"><div class="ks">Try “Every morning at 8, summarise my unread email” or “Every Monday, plan my week from my calendar”.</div></div>'}</div>
    <p class="ks" style="margin-top:14px;line-height:1.5">Automations run on this phone. For reliable timing, set Atlas to Unrestricted in Settings → Apps → Atlas → Battery.</p>`);
  $('#anew').onclick = () => autoSheet();
  document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => autoSheet(as.find(x => x.id === b.dataset.e)));
  document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const a = as.find(x => x.id === b.dataset.t); a.on = !a.on; armAuto(a); save(); vAutos(); toast(a.on ? 'On · next ' + new Date(a.next).toLocaleString('en-GB', {weekday:'short', hour:'numeric', minute:'2-digit'}) : 'Paused'); });
}
function autoSheet(a){
  let days = a ? (a.days || [0,1,2,3,4,5,6]).slice() : [0,1,2,3,4,5,6];
  const L = sheet(`<div class="shead"><h2 class="h2">${a ? 'Edit automation' : 'New automation'}</h2></div><div class="sbody" style="padding-bottom:20px">
    <div class="lbl">Name</div><div class="kf"><input id="an" placeholder="Morning mail summary" value="${esc(a ? a.name : '')}" style="font-family:inherit"></div>
    <div class="lbl">What should Atlas do?</div><div class="kf"><textarea id="ap" rows="3" placeholder="Summarise my unread emails from the last day and list what needs a reply." style="font-family:inherit;width:100%;border:0;outline:0;resize:none;font-size:15px;background:transparent">${esc(a ? a.prompt : '')}</textarea></div>
    <div class="lbl">Time</div><div class="kf"><input id="at" type="time" value="${a ? a.time : '08:00'}" style="font-family:inherit"></div>
    <div class="lbl">Days</div><div class="dayrow">${DAYS.map((d, i) => `<button class="dch ${days.includes(i) ? 'on' : ''}" data-d="${i}">${d}</button>`).join('')}</div>
    <div style="display:flex;gap:10px;margin-top:20px">${a ? '<button class="ghost" id="adel" style="flex:1;color:#B3261E">Delete</button><button class="ghost" id="arun" style="flex:1">Run now</button>' : ''}<button class="cta" id="asave" style="flex:2">Save</button></div></div>`);
  L.el.querySelectorAll('.dch').forEach(b => b.onclick = () => { const i = +b.dataset.d; days = days.includes(i) ? days.filter(x => x !== i) : days.concat([i]).sort(); b.classList.toggle('on'); });
  $('#asave', L.el).onclick = () => {
    const name = $('#an', L.el).value.trim(), prompt = $('#ap', L.el).value.trim(), time = $('#at', L.el).value || '08:00';
    if (!prompt){ toast('Tell Atlas what to do'); return; } if (!days.length){ toast('Pick at least one day'); return; }
    if (!chatModel()){ toast('Add an API key first'); return; }
    const o = a || {id: 'auto_' + uid(), on: true}; Object.assign(o, {name: (name || prompt).slice(0, 50), prompt: prompt.slice(0, 2000), time, days, model: Object.assign({}, chatModel())});
    if (!a) S.autos = (S.autos || []).concat([o]);
    armAuto(o); save(); L.close(); vAutos(); toast('Next run ' + new Date(o.next || nextFire(o)).toLocaleString('en-GB', {weekday:'short', hour:'numeric', minute:'2-digit'}));
    try { const n = N(); if (n && n.keepAlive) {} } catch(e){}
  };
  if ($('#adel', L.el)) $('#adel', L.el).onclick = async () => { if (!await askConfirm('Delete automation?', a.name)) return; a.on = false; armAuto(a); S.autos = S.autos.filter(x => x.id !== a.id); save(); L.close(); vAutos(); };
  if ($('#arun', L.el)) $('#arun', L.el).onclick = () => { L.close(); runAuto(a.id, true); toast('Running now'); };
}
async function runAuto(id, manual){
  const a = (S.autos || []).find(x => x.id === id); if (!a) return;
  if (!manual){ a.last = Date.now(); armAuto(a); save(); }
  if (!a.on && !manual) return;
  const model = a.model && S.keys[a.model.provider] ? a.model : chatModel();
  if (!model){ try { AtlasNative.notifyAlways(a.name, 'Couldn’t run: add an API key in Atlas.'); } catch(e){} return; }
  const c = {id: uid(), title: '⏰ ' + a.name + ' · ' + new Date().toLocaleDateString('en-GB', {day:'numeric', month:'short'}), msgs: [], updated: Date.now(), model: Object.assign({}, model), auto: a.id};
  S.chats.unshift(c); save();
  await ask(a.prompt, {chat: c, auto: true, autoName: a.name});
  if (!S.cur || stack.length <= 1) { if (!document.hidden) renderThread(); }
}

/* ---------- app lock ---------- */
let locked = false, hiddenAt = 0;
function lockScreen(){
  if (locked) return; locked = true;
  const el = document.createElement('div'); el.className = 'lockscr'; el.id = 'lockscr';
  el.innerHTML = `<div class="lockin">${MARK(56)}<div class="h2" style="margin-top:22px">Atlas is locked</div><p class="sub" style="margin-top:6px">Use your fingerprint or screen lock</p><button class="cta" id="unl" style="margin-top:28px;min-width:200px">Unlock</button></div>`;
  document.body.appendChild(el);
  $('#unl', el).onclick = () => { const n = N(); if (n && n.authenticate) n.authenticate(); else unlock(); };
  setTimeout(() => { const n = N(); if (n && n.authenticate) n.authenticate(); }, 250);
}
function unlock(){
  locked = false; const el = $('#lockscr'); if (el){ el.classList.add('out'); setTimeout(() => el.remove(), 260); }
  if (pendingShare){ const j = pendingShare; pendingShare = null; onShare(j); }
  if (pendingAction){ const a = pendingAction; pendingAction = null; onAction(a); }
}
let lockWaiter = null;
window.__atlasLock = (ok, msg) => { if (lockWaiter){ const w = lockWaiter; lockWaiter = null; w(ok); return; } if (ok) unlock(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else if (S.lock && hiddenAt && Date.now() - hiddenAt > 30000) lockScreen(); });
function setLock(on){
  const n = N();
  if (!on){ S.lock = false; save(); return Promise.resolve(true); }
  if (!n || !n.authenticate){ toast('App lock works in the Atlas app'); return Promise.resolve(false); }
  if (n.canAuth && !n.canAuth()){ toast('Set a screen lock on your phone first'); return Promise.resolve(false); }
  return new Promise(res => { lockWaiter = ok => { if (ok){ S.lock = true; save(); toast('App lock on'); } res(ok); }; n.authenticate(); });
}

/* ---------- memory page ---------- */
function vMemory(){
  page('Memory', 'What Atlas remembers about you', `
    <div class="card" style="margin-top:16px"><button class="krow" id="mtog"><div style="flex:1"><div class="kn">Use memory</div><div class="ks">Atlas saves lasting facts and uses them in every chat</div></div>${toggle(S.memOn)}</button></div>
    <div style="display:flex;gap:10px;margin-top:14px"><div class="kf" style="flex:1;margin:0"><input id="madd" placeholder="Add something Atlas should know" style="font-family:inherit"></div><button class="cta" id="maddb" style="flex:none;padding:0 18px">Add</button></div>
    <div class="card" style="margin-top:14px">${memList().length ? memList().slice().reverse().map(x => `<div class="krow"><div style="flex:1;min-width:0"><div class="kn" style="font-weight:500">${esc(x.text)}</div><div class="ks">${new Date(x.at).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'})}</div></div><button data-del="${x.id}">${ic('trash',16,'#8A8578')}</button></div>`).join('') : '<div class="krow"><div class="ks">Nothing yet. Tell Atlas “remember that I…” or add it here.</div></div>'}</div>
    ${memList().length ? '<button class="ghost" id="mclr" style="width:100%;margin-top:14px;color:#B3261E">Clear all memory</button>' : ''}`);
  $('#mtog').onclick = () => { S.memOn = !S.memOn; save(); vMemory(); };
  $('#maddb').onclick = () => { const v = $('#madd').value.trim(); if (!v) return; toast(memAdd(v).split(':')[0]); vMemory(); };
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { S.memory = memList().filter(x => x.id !== b.dataset.del); save(); vMemory(); });
  if ($('#mclr')) $('#mclr').onclick = async () => { if (await askConfirm('Clear all memory?', 'Atlas forgets everything it saved about you.', 'Clear')){ S.memory = []; save(); vMemory(); } };
}

/* ---------- chat search (drawer) ---------- */
function searchChats(q){
  q = q.toLowerCase().trim(); if (!q) return null;
  const out = [];
  for (const c of S.chats){
    if ((c.title || '').toLowerCase().includes(q)){ out.push({c, snip: ''}); continue; }
    const m = c.msgs.find(m => (m.text || '').toLowerCase().includes(q));
    if (m){ const t = m.text, i = t.toLowerCase().indexOf(q); out.push({c, snip: (i > 30 ? '…' : '') + t.slice(Math.max(0, i - 30), i + 60).replace(/\s+/g, ' ')}); }
    if (out.length >= 40) break;
  }
  return out;
}

/* ---------- native hooks ---------- */
Object.assign(window.Atlas, {
  onShare, onAction, runAuto,
  onResume(){ if (S.lock && hiddenAt && Date.now() - hiddenAt > 30000) lockScreen(); },
});
