/* ---------- custom OpenAI-compatible providers ---------- */
function syncCustoms(){
  Object.keys(P).forEach(k => { if (P[k].custom) delete P[k]; });
  (S.customs || []).forEach(c => { P[c.id] = {name: c.name, icon:null, init: c.name.replace(/[^A-Za-z0-9]/g,'').slice(0,2) || 'API', kind:'oai', base: c.base.replace(/\/+$/,''), keyUrl:'', hint:'', custom:true}; });
}
async function testChat(base, key, model){
  const r = await jreq('POST', base.replace(/\/+$/,'') + '/chat/completions', {'Authorization':'Bearer ' + key}, {model, messages:[{role:'user', content:'ping'}], max_tokens:5});
  if (r.status === 200 && r.data && r.data.choices) return {ok:true};
  return {err: errMsg(r, 'The endpoint')};
}
function vAddKey(id){
  if (id === 'chatgpt') return vChatGPT();
  let sel = id || 'openai';
  const draw = () => {
    const isNew = sel === 'custom', isCustom = isNew || (P[sel] && P[sel].custom);
    const p = isNew ? {name:'Custom API', hint:''} : P[sel], existing = !isNew && S.keys[sel];
    const cust = isCustom ? (S.customs.find(c => c.id === sel) || {name:'', base:'', manual:''}) : null;
    const pick = id ? `<div class="krow" style="padding:12px 0">${isNew ? tile(null,null,40,0,'</>') : pTile(sel)}<div class="kn">${esc(p.name)}</div></div>` :
      `<div class="chips" style="flex-wrap:wrap;margin-top:18px">${Object.keys(P).filter(k => !P[k].custom && !P[k].oauth).map(k => `<button class="ch ${k===sel?'on':''}" data-pv="${k}">${esc(P[k].name)}</button>`).join('')}<button class="ch ${isNew?'on':''}" data-pv="custom">Custom API</button></div>`;
    const extra = isCustom ? `<div class="lbl">Name</div><div class="kf"><input id="cname" style="font-family:inherit" placeholder="e.g. Together, LM Studio, my server" value="${esc(cust.name)}"></div>
      <div class="lbl">Base URL</div><div class="kf"><input id="cbase" autocapitalize="off" spellcheck="false" placeholder="https://api.example.com/v1" value="${esc(cust.base)}"></div>
      <div class="lbl">Model IDs <span class="faint" style="font-weight:500">· optional, comma separated</span></div><div class="kf"><input id="cmods" autocapitalize="off" spellcheck="false" placeholder="Leave empty to load from /models" value="${esc(cust.manual||'')}"></div>` : '';
    const gptTop = !id && !(S.keys.chatgpt && S.keys.chatgpt.oauth && !S.keys.chatgpt.err) ? `<div style="margin-top:18px">${GPT_BTN('gptgo2')}</div><div class="faint" style="text-align:center;margin:14px 0 2px;font-size:13px">or paste an API key</div>` : '';
    keyForm({
      title: existing ? p.name : isNew ? 'Custom API' : 'Add a key',
      sub: isCustom ? 'Any OpenAI-compatible API: base URL, key, and Atlas finds the models.' : existing ? 'Update or remove this key.' : 'Pick a provider, paste your key. Atlas verifies it and loads your models.',
      picker: gptTop + pick + extra, hint: p.hint ? 'e.g. ' + p.hint : 'Paste your key', value: existing ? existing.key : '', keyUrl: p.keyUrl,
      onVerify: async key => {
        if (!isCustom){
          const r = await listModels(sel, key);
          if (r.err) return {ok:false, err:r.err};
          S.keys[sel] = {key, models: r.models, at: Date.now()};
          if (!S.model || !S.keys[S.model.provider]){ const d = pickDefault(sel, r.models); S.model = {provider: sel, id: d.id, name: d.name}; }
          saveNow();
          return {ok:true, okText:`Key works · ${r.models.length} models ready`, after: () => { if (stack.length > 1) back(); else show(vHome); }};
        }
        const name = $('#cname').value.trim() || 'Custom API', base = $('#cbase').value.trim().replace(/\/+$/,''), manual = $('#cmods').value.trim();
        if (!/^https?:\/\/.+/.test(base)) return {ok:false, err:{title:'Base URL needed', body:'Paste the API base URL, usually ending in /v1.'}};
        const cid = isNew ? 'c_' + uid() : sel;
        P[cid] = {name, kind:'oai', base, custom:true, init: name.slice(0,2)};
        let models;
        if (manual){
          models = manual.split(/[,\n]/).map(x => x.trim()).filter(Boolean).map(x => ({id:x, name:x}));
          const t = await testChat(base, key, models[0].id); if (t.err){ if (isNew) delete P[cid]; return {ok:false, err:t.err}; }
        } else {
          const r = await listModels(cid, key);
          if (r.err){ if (isNew) delete P[cid]; return {ok:false, err: r.err.title === 'Key rejected' ? r.err : {title: r.err.title, body: r.err.body + ' If this API has no /models list, type the model IDs above.'}}; }
          models = r.models;
        }
        S.customs = (S.customs || []).filter(c => c.id !== cid).concat([{id:cid, name, base, manual}]);
        S.keys[cid] = {key, models, at: Date.now()};
        if (!S.model || !S.keys[S.model.provider]) S.model = {provider: cid, id: models[0].id, name: models[0].name};
        syncCustoms(); saveNow();
        return {ok:true, okText:`${name} works · ${models.length} model${models.length>1?'s':''} ready`, after: () => { if (stack.length > 1) back(); else show(vHome); }};
      },
      onRemove: existing ? () => { delete S.keys[sel]; if (isCustom){ S.customs = S.customs.filter(c => c.id !== sel); syncCustoms(); }
        if (S.model && S.model.provider === sel){ const o = Object.keys(S.keys).find(k => S.keys[k].models && P[k]); S.model = o ? {provider:o, id: pickDefault(o, S.keys[o].models).id, name: pickDefault(o, S.keys[o].models).name} : null; } saveNow(); back(); } : null,
    });
    app.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => { sel = b.dataset.pv; draw(); });
    if (gptTop) bindGptBtn('#gptgo2', () => { if (stack.length > 1) back(); else show(vHome); });
  };
  draw();
}

/* ---------- drawer ---------- */
function drawer(){
  const el = document.createElement('div'); el.className = 'drawer';
  const chats = S.chats.slice().sort((a,b) => b.updated - a.updated);
  el.innerHTML = `<div class="brand">${MARK(28)}Atlas</div>
    <button class="newbtn" id="dn">${ic('edit',18)}New chat</button>
    <button class="navi" id="dsk">${ic('bolt',20)}Skills<span class="mono faint" style="margin-left:auto;font-size:10px">${enabledSkills().length} ON</span></button>
    <button class="navi" id="dapps">${ic('apps',20)}Apps</button>
    <button class="navi" id="dkeys">${ic('key',20)}API keys</button>
    <button class="navi" id="dproj">${ic('folder',20)}Projects${(S.projects||[]).length?`<span class="mono faint" style="margin-left:auto;font-size:10px">${S.projects.length}</span>`:''}</button>
    <button class="navi" id="dauto">${ic('clock',20)}Automations${(S.autos||[]).filter(a=>a.on).length?`<span class="mono faint" style="margin-left:auto;font-size:10px">${S.autos.filter(a=>a.on).length} ON</span>`:''}</button>
    <div class="dsearch">${ic('search',16,'#8A8578')}<input id="dq" placeholder="Search chats"></div>
    <div class="kick" style="padding:12px 20px 6px" id="dlbl">RECENT</div>
    <div style="flex:1;overflow-y:auto" id="dlist">${chats.length ? chats.map((c,i) => `<button class="hist ${c.id===S.cur?'on':''}" data-id="${c.id}" style="animation-delay:${Math.min(i,12)*25}ms">${c.project && projById(c.project) ? `<span class="hpj">${esc(projById(c.project).name.slice(0,14))}</span>` : ''}${esc(c.title || 'New chat')}</button>`).join('') : '<div class="faint" style="padding:6px 20px;font-size:13px">Your chats show up here.</div>'}</div>
    <div class="dfoot">${S.user ? `<button class="navi" id="dacct">${S.user.picture?`<img src="${esc(S.user.picture)}" class="av">`:ic('google',20)}<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(S.user.name || S.user.email)}</span></button>` : ''}<button class="navi" id="dset">${ic('gear',20)}Settings</button></div>`;
  const L = overlay(el);
  $('#dn', el).onclick = () => { L.close(); newChat(); };
  $('#dsk', el).onclick = () => { L.close(); show(vSkills, true); };
  $('#dapps', el).onclick = () => { L.close(); show(vApps, true); };
  $('#dkeys', el).onclick = () => { L.close(); show(vKeys, true); };
  $('#dproj', el).onclick = () => { L.close(); show(vProjects, true); };
  $('#dauto', el).onclick = () => { L.close(); show(vAutos, true); };
  const dq = $('#dq', el), list0 = $('#dlist', el).innerHTML;
  dq.oninput = () => { const r = searchChats(dq.value); $('#dlbl', el).textContent = r ? (r.length + ' RESULT' + (r.length === 1 ? '' : 'S')) : 'RECENT';
    $('#dlist', el).innerHTML = r ? (r.length ? r.map(x => `<button class="hist sr" data-id="${x.c.id}"><span>${esc(x.c.title || 'New chat')}</span>${x.snip ? `<small>${esc(x.snip)}</small>` : ''}</button>`).join('') : '<div class="faint" style="padding:6px 20px;font-size:13px">No chat matches.</div>') : list0;
    bindHist(); };
  $('#dset', el).onclick = () => { L.close(); show(vSettings, true); };
  if ($('#dacct', el)) $('#dacct', el).onclick = () => { L.close(); show(vSettings, true); };
  const bindHist = () => el.querySelectorAll('.hist').forEach(b => {
    b.onclick = () => { S.cur = b.dataset.id; save(); L.close(); show(vHome); };
    let t; b.addEventListener('touchstart', () => { t = setTimeout(async () => { if (await askConfirm('Delete this chat?', 'It will be removed from this phone and your Drive backup.')){ const c = S.chats.find(x => x.id === b.dataset.id); (c && c.msgs || []).forEach(mm => (mm.artifacts||[]).forEach(a => artDel(a.id))); S.chats = S.chats.filter(x => x.id !== b.dataset.id); if (S.cur === b.dataset.id) S.cur = null; saveNow(); if (S.user) driveBackup(); L.close(); show(vHome); toast('Chat deleted'); } }, 650); }, {passive:true});
    b.addEventListener('touchend', () => clearTimeout(t)); b.addEventListener('touchmove', () => clearTimeout(t), {passive:true});
  });
  bindHist();
}

/* ---------- skills ---------- */
function toggle(on){ return `<span class="tog ${on?'on':''}"><i></i></span>`; }
function vSkills(){
  const row = sk => `<div class="krow skr" data-sk="${esc(sk.id)}"><div style="flex:1;min-width:0" data-open><div class="kn">${esc(sk.name)}</div><div class="ks" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(sk.desc)}</div>${sk.source?`<div class="mono faint" style="font-size:9.5px;letter-spacing:1px;margin-top:3px">${esc(sk.source.toUpperCase())}</div>`:''}</div><button data-tg>${toggle(skillOn(sk.id))}</button></div>`;
  page('Skills', 'Expert playbooks Atlas loads when a task needs them.', `
    <div class="row2" style="margin-top:18px"><button class="btn2" id="skadd">${'Add from link'}</button><button class="btn1" id="skchat">Create with chat</button></div>
    <div class="kick sec">BUILT IN · ${SKILLS.length}</div><div class="card">${SKILLS.map(row).join('')}</div>
    <div class="kick sec">YOURS · ${(S.userSkills||[]).length}</div>${(S.userSkills||[]).length ? `<div class="card">${S.userSkills.map(row).join('')}</div>` : '<div class="empty" style="padding:16px 0">Import a skill from GitHub, or describe one in chat and Atlas writes it.</div>'}
    <div class="note">${ic('bolt',16,'#6B675C')}<span>Atlas only reads a skill when your request needs it, so keeping many on doesn’t slow chats down.</span></div>`);
  app.querySelectorAll('.skr').forEach(r => {
    const id = r.dataset.sk;
    r.querySelector('[data-tg]').onclick = e => { e.stopPropagation(); S.skillsOn[id] = !skillOn(id); save(); r.querySelector('.tog').classList.toggle('on', skillOn(id)); };
    r.querySelector('[data-open]').onclick = () => show(() => vSkill(id), true);
  });
  $('#skadd').onclick = addSkillSheet;
  $('#skchat').onclick = () => { S.cur = null; save(); show(vHome); setTimeout(() => { const i = $('#inp'); i.value = 'Create a new skill for me: '; i.dispatchEvent(new Event('input')); i.focus(); }, 60); };
}
function vSkill(id){
  const sk = allSkills().find(x => x.id === id); if (!sk){ back(); return; }
  page(esc(sk.name), esc(sk.desc), `
    <div class="card" style="margin-top:16px"><button class="krow" id="tg"><div style="flex:1"><div class="kn">Enabled</div><div class="ks">Atlas can load this skill</div></div>${toggle(skillOn(id))}</button></div>
    <div class="kick sec">INSTRUCTIONS · ${Math.round(sk.body.length/100)/10}K CHARS</div>
    <div class="ai skbody">${md(sk.body.slice(0, 30000))}</div>
    ${sk.builtin ? '' : '<button class="ghost" id="skdel" style="display:block;width:100%;margin-top:22px;color:#B3261E">Delete skill</button>'}`);
  $('#tg').onclick = () => { S.skillsOn[id] = !skillOn(id); save(); $('#tg .tog').classList.toggle('on', skillOn(id)); };
  if ($('#skdel')) $('#skdel').onclick = async () => { if (await askConfirm('Delete this skill?', '')){ S.userSkills = S.userSkills.filter(x => x.id !== id); delete S.skillsOn[id]; saveNow(); back(); } };
}
function addSkillSheet(){
  const L = sheet(`<div class="sbody"><h2 class="h2">Add a skill</h2><p class="lede" style="margin-top:6px">Paste a GitHub repo, a SKILL.md link, or the skill text itself.</p>
    <div class="lbl">Link</div><div class="kf"><input id="skurl" autocapitalize="off" spellcheck="false" placeholder="github.com/owner/repo"></div>
    <div class="lbl">or paste Markdown</div><div class="kf" style="padding:8px 12px"><textarea id="sktxt" rows="5" style="width:100%;font-size:13px;resize:none" placeholder="---&#10;name: my-skill&#10;description: …&#10;---&#10;# Instructions"></textarea></div>
    <div id="skres"></div><button class="cta block" id="skgo" style="margin-top:18px">Add skill</button></div>`);
  const el = L.el;
  $('#skgo', el).onclick = async () => {
    const url = $('#skurl', el).value.trim(), txt = $('#sktxt', el).value.trim(), res = $('#skres', el), b = $('#skgo', el);
    if (!url && !txt){ res.innerHTML = '<div class="verr">Add a link or paste the skill.</div>'; return; }
    b.disabled = true; b.textContent = 'Adding…'; res.innerHTML = '<div class="vs" style="margin-top:12px"><span class="spin"></span>Reading skill…</div>';
    let out = txt ? {skills:[Object.assign(parseSkill(txt, 'my-skill'), {source:'Pasted'})]} : await importSkillFromUrl(url);
    b.disabled = false; b.textContent = 'Add skill';
    if (out.err){ res.innerHTML = `<div class="verr"><b>Couldn’t add it</b>${esc(out.err)}</div>`; return; }
    out.skills.forEach(addUserSkill);
    res.innerHTML = `<div class="vok">${ic('check',16,'#157A41')}Added ${out.skills.map(x => esc(x.name)).join(', ')}</div>`;
    setTimeout(() => { L.close(); vSkills(); }, 800);
  };
}

/* ---------- settings & legal ---------- */
function vSettings(){
  const row = (id, t, sub, on) => `<button class="krow" id="${id}"><div style="flex:1"><div class="kn">${t}</div><div class="ks">${sub}</div></div>${toggle(on)}</button>`;
  page('Settings', '', `
    ${S.user ? `<div class="card" style="margin-top:16px"><div class="krow">${S.user.picture?`<img src="${esc(S.user.picture)}" class="av" style="width:40px;height:40px">`:tile(null,null,40,0,S.user.name||'U')}<div style="flex:1;min-width:0"><div class="kn">${esc(S.user.name||'')}</div><div class="ks">${esc(S.user.email||'')}</div></div></div>
      <button class="krow" id="bk2"><div style="flex:1"><div class="kn">Back up now</div><div class="ks">${S.lastBackup ? 'Last backup ' + new Date(S.lastBackup).toLocaleString() : 'Saves chats, skills and settings to your Google Drive'}</div></div>${ic('cloud',18,'#334EE8')}</button>
      <button class="krow" id="so"><div class="kn" style="color:#B3261E">Sign out</div></button></div>` : ''}
    <div class="lbl">Your name</div><div class="kf"><input id="nm" style="font-family:inherit" placeholder="So Atlas can greet you" value="${esc(S.name)}"></div>
    <div class="kick sec">AGENT</div>
    <div class="card">${row('tgask','Ask before actions','Approve sends, edits and deletes in your apps',S.ask)}${row('tgtools','Use apps in chat','Give the model your connected apps',S.useTools)}${row('tgweb','Web search','Let Atlas search and read the web',S.web)}</div>
    <div class="card" style="margin-top:12px"><button class="krow" id="gmem">${ic('brain',20)}<div style="flex:1"><div class="kn">Memory</div><div class="ks">${S.memOn ? (S.memory||[]).length + ' things remembered' : 'Off'}</div></div>${ic('chev',16,'#6B675C')}</button>
      <button class="krow" id="guse">${ic('chart',20)}<div style="flex:1"><div class="kn">Usage</div><div class="ks">Tokens and estimated spend per key</div></div>${ic('chev',16,'#6B675C')}</button></div>
    <div class="kick sec">PRIVACY &amp; VOICE</div>
    <div class="card">${row('tglock','App lock','Fingerprint or screen lock to open Atlas',S.lock)}${row('tgspk','Read replies aloud','Atlas speaks every answer (voice chats always do)',S.speakReplies)}</div>
    <div class="lbl">Tavily key <span class="faint" style="font-weight:500">· optional, sharper search</span></div><div class="kf"><input id="tv" type="password" autocapitalize="off" spellcheck="false" placeholder="tvly-…" value="${esc(S.tavily||'')}"></div>
    <div class="kick sec">DATA</div>
    <div class="card"><button class="krow" id="clr"><div style="flex:1"><div class="kn">Delete all chats</div><div class="ks">${S.chats.length} saved on this phone</div></div>${ic('trash',18,'#B3261E')}</button>
    <button class="krow" id="rst"><div style="flex:1"><div class="kn" style="color:#B3261E">Reset Atlas</div><div class="ks">Removes keys, chats, skills and settings</div></div></button></div>
    <div class="kick sec">ABOUT</div>
    <div class="card"><button class="krow" id="pp"><div class="kn" style="flex:1">Privacy Policy</div>${ic('chev',16,'#6B675C')}</button><button class="krow" id="tos"><div class="kn" style="flex:1">Terms of Service</div>${ic('chev',16,'#6B675C')}</button></div>
    <div class="mono faint" style="font-size:10px;letter-spacing:2px;margin-top:26px;text-align:center">ATLAS ${VERSION} · BYOK</div>`);
  $('#nm').onchange = e => { S.name = e.target.value.trim().slice(0, 40); save(); toast('Saved'); };
  $('#tv').onchange = e => { S.tavily = e.target.value.trim(); save(); toast(S.tavily ? 'Tavily on' : 'Using built-in search'); };
  const tg = (id, k) => $('#' + id).onclick = () => { S[k] = !S[k]; save(); $('#' + id + ' .tog').classList.toggle('on', S[k]); };
  tg('tgask','ask'); tg('tgtools','useTools'); tg('tgweb','web'); tg('tgspk','speakReplies');
  $('#tglock').onclick = async () => { await setLock(!S.lock); $('#tglock .tog').classList.toggle('on', S.lock); };
  $('#gmem').onclick = () => show(vMemory, true); $('#guse').onclick = () => show(vUsage, true);
  $('#clr').onclick = async () => { if (await askConfirm('Delete all chats?', 'This removes every chat from this phone and your Drive backup.', 'Delete all')){ S.chats.forEach(c => c.msgs.forEach(mm => (mm.artifacts||[]).forEach(a => artDel(a.id)))); S.chats = []; S.cur = null; saveNow(); if (S.user) driveBackup(); vSettings(); toast('Chats deleted'); } };
  $('#rst').onclick = async () => { if (await askConfirm('Reset Atlas?', 'This removes your keys, chats and skills from this phone. Your Drive backup stays.', 'Reset')){ localStorage.removeItem(KEY); indexedDB.deleteDatabase('atlas'); idb = null; S = load(); show(() => vOnboard(0)); } };
  $('#pp').onclick = () => show(() => vLegal('privacy'), true);
  $('#tos').onclick = () => show(() => vLegal('terms'), true);
  if ($('#so')) $('#so').onclick = async () => { if (await askConfirm('Sign out?', 'Your chats are backed up to your Google Drive and come back when you sign in.', 'Sign out', false)) { const t = toast('Backing up…'); if (S.user) await driveBackup(); authSignOut(); show(vSignIn); } };
  if ($('#bk2')) $('#bk2').onclick = async () => { toast('Backing up…'); const r = await driveBackup(); toast(r.ok ? 'Backed up to Google Drive' : r.err); vSettings(); };
}
function vLegal(which){
  const L = window.ATLAS_LEGAL || {};
  page(which === 'privacy' ? 'Privacy Policy' : 'Terms of Service', 'Effective 15 December 2026', `<div class="ai legal" style="margin-top:18px">${md(L[which] || '')}</div>`);
}

/* ---------- onboarding (animated, no skip; CTA waits for the animation) ---------- */
const OB = [
  {k:'01 / 03 · YOUR KEYS', h:'Any model.<br>Your <span class="acc">keys.</span>', p:'Bring your own key from OpenAI, Anthropic, Gemini, OpenRouter or any custom API. Atlas shows every model it unlocks.',
   art:()=>`<div class="ogrid">${['openai','anthropic','gemini','openrouter','mistral','deepseek'].map((id,i)=>`<span class="pop" style="--d:${120+i*90}ms">${pTile(id,64,26)}</span>`).join('')}</div>`},
  {k:'02 / 03 · SKILLS', h:'Videos, sites,<br>decks. <span class="acc">In chat.</span>', p:'Ask in plain words. Atlas picks the right skills, researches the web, and hands you the MP4, the website or the PowerPoint.',
   art:()=>`<div class="obstack">${[['play','Launch film.mp4','VIDEO'],['code','Portfolio site','WEBSITE'],['slides','Pitch deck.pptx','SLIDES']].map((x,i)=>`<div class="obcard pop" style="--d:${150+i*160}ms"><span class="tile" style="width:44px;height:44px">${ic(x[0],20,'#334EE8')}</span><div><div class="kick" style="font-size:9px">${x[2]}</div><div style="font-weight:700;font-size:15px">${x[1]}</div></div><span class="tick" style="margin-left:auto">${ic('check',12,'#1F9D55')}</span></div>`).join('')}</div>`},
  {k:'03 / 03 · CONTROL', h:'Works in your apps.<br>Asks before it <span class="acc">acts.</span>', p:'Gmail, Calendar, Drive, GitHub, Notion and more. Nothing is sent, created or deleted without your OK.',
   art:()=>`<div class="orbitwrap"><div class="ring r1"></div><div class="ring r2"></div><div class="obmark">${MARK(96)}</div>${[['gmail','EA4335'],['slack','4A154B'],['notion','151515'],['github','181717'],['googlecalendar','4285F4']].map((x,i)=>`<span class="sat" style="--a:${i*72}deg;--d:${300+i*110}ms">${tile(x[0],x[1],46,20)}</span>`).join('')}</div>`},
];
function vOnboard(i=0){
  const s = OB[i], last = i === OB.length - 1;
  app.innerHTML = `<div class="view"><div class="ob ob-in">
    <div class="art">${s.art()}</div>
    <div class="obtext"><div class="kick rise" style="--d:500ms;margin-bottom:10px">${s.k}</div><h1 class="h1 rise" style="--d:620ms">${s.h}</h1><p class="lede rise" style="--d:760ms">${s.p}</p></div>
    <div class="obfoot"><div class="dots">${OB.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>
    <button class="cta wait" id="next" disabled>${last ? 'Get started' : 'Continue'}</button></div>
    ${last ? `<p class="terms wait2">By continuing you agree to the <button id="lt">Terms</button> and <button id="lp">Privacy Policy</button>.</p>` : ''}</div></div>`;
  const btn = $('#next');
  setTimeout(() => { btn.disabled = false; btn.classList.add('ready'); const t = app.querySelector('.terms'); if (t) t.classList.add('ready'); }, 1500);
  if (last){ $('#lt').onclick = () => show(() => vLegal('terms'), true); $('#lp').onclick = () => show(() => vLegal('privacy'), true); }
  btn.onclick = () => {
    if (btn.disabled) return;
    if (!last){ app.querySelector('.ob').classList.add('ob-out'); setTimeout(() => vOnboard(i+1), 260); return; }
    S.onboarded = true; S.terms = Date.now(); save();
    if (authReady() && !S.user) show(vSignIn); else { show(vHome); if (!Object.keys(S.keys).length) show(() => vAddKey(), true); }
  };
}
