/* ---------- Google sign-in (OAuth PKCE in the browser) + backup to the user's own Google Drive (appDataFolder) ---------- */
const GCLIENT = window.ATLAS_CFG && ATLAS_CFG.googleClientId || '';
const GSCHEME = window.ATLAS_CFG && ATLAS_CFG.googleScheme || '';
const GREDIRECT = GSCHEME + ':/oauth2redirect';
const GSCOPES = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
const authReady = () => !!(GCLIENT && GSCHEME);
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const form = o => Object.keys(o).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(o[k])).join('&');
let authWaiter = null;

async function authStart(){
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const state = 'g' + b64url(crypto.getRandomValues(new Uint8Array(16)));
  localStorage.setItem('atlas.pkce', JSON.stringify({verifier, state, at: Date.now()}));
  openUrl('https://accounts.google.com/o/oauth2/v2/auth?' + form({client_id:GCLIENT, redirect_uri:GREDIRECT, response_type:'code', scope:GSCOPES, code_challenge:challenge, code_challenge_method:'S256', state, prompt:'select_account consent', access_type:'offline'}));
  return new Promise(res => authWaiter = res);
}
window.__atlasAuth = async (url) => {
  if (/:\/connected/.test(url) || /[?&]state=c/.test(url)) return connFinish(url);
  const done = r => { if (authWaiter){ authWaiter(r); authWaiter = null; } else if (r.ok) finishSignIn(); else { toast(r.noDrive ? 'Tick the Drive box to continue' : (r.err || 'Couldn’t sign in')); if (!S.user) show(vSignIn); } };
  try {
    const q = new URL(url.replace(GSCHEME + ':/', 'https://x/')).searchParams;
    const pk = JSON.parse(localStorage.getItem('atlas.pkce') || '{}');
    if (q.get('error')) return done({err: q.get('error') === 'access_denied' ? 'Sign-in was cancelled.' : 'Google said: ' + q.get('error')});
    if (!q.get('code') || q.get('state') !== pk.state) return done({err:'Sign-in expired. Try again.'});
    const r = await jreq('POST', 'https://oauth2.googleapis.com/token', {'Content-Type':'application/x-www-form-urlencoded'}, form({client_id:GCLIENT, code:q.get('code'), code_verifier:pk.verifier, grant_type:'authorization_code', redirect_uri:GREDIRECT}));
    localStorage.removeItem('atlas.pkce');
    if (r.status !== 200 || !r.data || !r.data.access_token) return done({err: errMsg(r, 'Google').body});
    const t = r.data;
    if (!String(t.scope || '').includes('drive.appdata')) return done({err:'drive', noDrive:true});
    const idp = t.id_token ? JSON.parse(decodeURIComponent(escape(atob(t.id_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))))) : {};
    S.auth = {access: t.access_token, refresh: t.refresh_token || (S.auth && S.auth.refresh), exp: Date.now() + (t.expires_in - 60) * 1000};
    S.user = {sub: idp.sub, email: idp.email, name: idp.name || idp.given_name || '', picture: idp.picture || ''};
    if (!S.name && idp.given_name) S.name = idp.given_name;
    saveNow(); done({ok:true});
  } catch(e){ done({err: String(e.message || e)}); }
};
async function accessToken(){
  if (!S.auth) return null;
  if (S.auth.access && Date.now() < S.auth.exp) return S.auth.access;
  if (!S.auth.refresh) return null;
  const r = await jreq('POST', 'https://oauth2.googleapis.com/token', {'Content-Type':'application/x-www-form-urlencoded'}, form({client_id:GCLIENT, grant_type:'refresh_token', refresh_token:S.auth.refresh}));
  if (r.status !== 200 || !r.data) { if (r.status === 400 || r.status === 401) { S.auth = null; saveNow(); } return null; }
  S.auth.access = r.data.access_token; S.auth.exp = Date.now() + (r.data.expires_in - 60) * 1000; save(); return S.auth.access;
}
function authSignOut(){ S.auth = null; S.user = null; S.backupId = null; saveNow(); }

/* keys are encrypted before they leave the phone */
async function cryptoKey(){ const base = await crypto.subtle.importKey('raw', new TextEncoder().encode('atlas:' + (S.user && S.user.sub)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', salt: new TextEncoder().encode('atlas-backup-v1'), iterations: 120000, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']); }
async function seal(obj){ const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, await cryptoKey(), new TextEncoder().encode(JSON.stringify(obj))); return {iv: b64url(iv), ct: btoa(String.fromCharCode(...new Uint8Array(ct)))}; }
async function unseal(s){ const iv = Uint8Array.from(atob(s.iv.replace(/-/g,'+').replace(/_/g,'/') + '=='.slice(0,(4 - s.iv.length % 4) % 4)), c => c.charCodeAt(0)); const ct = Uint8Array.from(atob(s.ct), c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv}, await cryptoKey(), ct))); }

async function backupPayload(){
  const chats = S.chats.map(c => Object.assign({}, c, {msgs: c.msgs.map(m => Object.assign({}, m, {approval: undefined}))}));
  return {v:1, at: Date.now(), chats, userSkills: S.userSkills, skillsOn: S.skillsOn, customs: S.customs, name: S.name, memory: S.memory, memOn: S.memOn, projects: S.projects, autos: S.autos, usage: S.usage, speakReplies: S.speakReplies, ask: S.ask, useTools: S.useTools, web: S.web, model: S.model, secrets: await seal({keys: S.keys, composio: S.composio, tavily: S.tavily, conns: S.conns, gconn: S.gconn})};
}
const DRIVE = 'https://www.googleapis.com/drive/v3', UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
async function driveFind(tok){
  const r = await jreq('GET', DRIVE + '/files?spaces=appDataFolder&q=' + encodeURIComponent("name='atlas-backup.json'") + '&fields=files(id,modifiedTime)', {'Authorization':'Bearer ' + tok});
  return r.status === 200 && r.data && r.data.files && r.data.files[0] || null;
}
let backingUp = false;
async function driveBackup(){
  if (!S.user || backingUp) return {err:'Not signed in'};
  backingUp = true;
  try {
    const tok = await accessToken(); if (!tok) return {err:'Sign in again to back up'};
    if (!S.backupId){ const f = await driveFind(tok); if (f) S.backupId = f.id; }
    const B = 'atlas' + uid(), body = JSON.stringify(await backupPayload());
    const meta = S.backupId ? {} : {name:'atlas-backup.json', parents:['appDataFolder']};
    const multipart = `--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${B}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${B}--`;
    const url = UPLOAD + '/files' + (S.backupId ? '/' + S.backupId : '') + '?uploadType=multipart&fields=id';
    const h = {'Authorization':'Bearer ' + tok, 'Content-Type':'multipart/related; boundary=' + B}; if (S.backupId) h['X-HTTP-Method-Override'] = 'PATCH';
    const r = await http('POST', url, h, multipart);
    if (r.status === 404 && S.backupId){ S.backupId = null; backingUp = false; return driveBackup(); }
    if (r.status >= 300) return {err: errMsg({status:r.status, text:r.text, data: (()=>{try{return JSON.parse(r.text)}catch(e){return null}})()}, 'Google Drive').body};
    try { S.backupId = JSON.parse(r.text).id || S.backupId; } catch(e){}
    S.lastBackup = Date.now(); saveNow(); return {ok:true};
  } finally { backingUp = false; }
}
async function driveRestore(){
  const tok = await accessToken(); if (!tok) return {err:'Not signed in'};
  const f = await driveFind(tok); if (!f) return {none:true};
  S.backupId = f.id;
  const r = await http('GET', DRIVE + '/files/' + f.id + '?alt=media', {'Authorization':'Bearer ' + tok});
  if (r.status !== 200) return {err:'Couldn’t read your backup'};
  const d = JSON.parse(r.text);
  const byId = {}; S.chats.forEach(c => byId[c.id] = c); (d.chats || []).forEach(c => { if (!byId[c.id] || byId[c.id].updated < c.updated) byId[c.id] = c; });
  S.chats = Object.values(byId).sort((a,b) => b.updated - a.updated);
  const us = {}; (S.userSkills||[]).concat(d.userSkills||[]).forEach(x => us[x.id] = x); S.userSkills = Object.values(us);
  S.skillsOn = Object.assign({}, d.skillsOn, S.skillsOn); S.customs = d.customs && d.customs.length ? d.customs : S.customs;
  const mergeBy = (a, b2) => { const o = {}; (b2 || []).concat(a || []).forEach(x => o[x.id] = x); return Object.values(o); };
  S.memory = mergeBy(S.memory, d.memory); S.projects = mergeBy(S.projects, d.projects); S.autos = mergeBy(S.autos, d.autos);
  if (d.usage) S.usage = Object.assign({}, d.usage, S.usage); if (d.memOn === false && !(S.memory||[]).length) S.memOn = false;
  try { armAll(); } catch(e){}
  if (d.name && !S.name) S.name = d.name; if (d.model && !S.model) S.model = d.model;
  try { const sec = await unseal(d.secrets); S.keys = Object.assign({}, sec.keys, S.keys); if (!S.composio && sec.composio) S.composio = sec.composio; if (!S.tavily && sec.tavily) S.tavily = sec.tavily; if (sec.conns) S.conns = Object.assign({}, sec.conns, S.conns); if (!S.gconn && sec.gconn) S.gconn = sec.gconn; } catch(e){}
  syncCustoms(); saveNow(); return {ok:true, chats: (d.chats||[]).length};
}
let autoT;
function scheduleBackup(){ if (!S.user) return; clearTimeout(autoT); autoT = setTimeout(() => { if (!S.lastBackup || Date.now() - S.lastBackup > 90000) driveBackup(); }, 20000); }
document.addEventListener('visibilitychange', () => { if (document.hidden && S.user && !anyRunning()) driveBackup(); });

const GOOGLE_G = '<svg width="20" height="20" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const DRIVE_TICK = `<div class="dtick">
  <div class="dt-h">${GOOGLE_G}<span>Google will ask</span></div>
  <div class="dt-row"><span class="dt-box">${ic('check',14,'#fff')}</span><span>See, create and delete its own configuration data in your Google Drive</span></div>
  <p class="dt-p">Tick this box. It lets Atlas save your chats in a private Atlas folder in your Drive, so they come back on any phone. Atlas can’t see your other files.</p></div>`;
async function finishSignIn(){
  const n = S.user && S.user.name ? ', ' + S.user.name.split(' ')[0] : '';
  toast('Restoring your chats…');
  const rs = await driveRestore();
  if (rs.ok) toast(`Welcome back${n}`); else if (rs.none) { toast(`Welcome${n}`); driveBackup(); } else toast(rs.err || 'Signed in');
  show(vHome); if (!Object.keys(S.keys).length) show(() => vAddKey(), true);
}
function vSignIn(){
  app.innerHTML = `<div class="view"><div class="ob ob-in" style="justify-content:flex-end">
    <div class="obtext"><div class="kick rise" style="--d:120ms;margin-bottom:10px">ACCOUNT</div><h1 class="h1 rise" style="--d:220ms">Your work,<br>on every <span class="acc">phone.</span></h1>
    <p class="lede rise" style="--d:340ms">Sign in with Google to use Atlas. Your chats, skills and settings are backed up to your own Google Drive. No Atlas servers.</p></div>
    <div class="rise" style="--d:440ms">${DRIVE_TICK}</div>
    <div id="sres"></div>
    <button class="gbtn rise" style="--d:560ms" id="gsign">${GOOGLE_G}<span>Continue with Google</span></button></div></div>`;
  $('#gsign').onclick = async () => {
    const b = $('#gsign'); b.disabled = true; b.querySelector('span').textContent = 'Waiting for Google…';
    const r = await authStart();
    b.disabled = false; b.querySelector('span').textContent = 'Continue with Google';
    if (r.noDrive){ $('#sres').innerHTML = `<div class="verr" style="margin-bottom:12px"><b>The Drive box wasn’t ticked</b>Without it Atlas can’t back up your chats. Tap Continue with Google again and tick the Drive box.</div>`; b.querySelector('span').textContent = 'Try again with Google'; return; }
    if (r.err){ $('#sres').innerHTML = `<div class="verr" style="margin-bottom:12px"><b>Couldn’t sign in</b>${esc(r.err)}</div>`; return; }
    b.disabled = true; b.querySelector('span').textContent = 'Restoring your chats…';
    await finishSignIn();
  };
}
