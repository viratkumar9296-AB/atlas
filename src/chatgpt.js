/* ---------- Sign in with ChatGPT (OpenAI SIWC, open-source flow) ----------
   The user signs in with their own ChatGPT account and Atlas uses their ChatGPT plan for model requests.
   Public client: dynamic registration + PKCE + loopback callback on 127.0.0.1. No client secret, no API key.
   Docs: https://developers.openai.com/siwc/token-sharing-open-source */
const SIWC = {
  authorize: 'https://auth.openai.com/api/accounts/authorize',
  token: 'https://auth.openai.com/api/accounts/oauth/token',
  issuer: 'https://auth.openai.com',
  resource: 'https://api.openai.com/v1',
  scope: 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct',
  name: 'Atlas',
};
P.chatgpt = {name:'ChatGPT', icon:'openai', color:'151515', kind:'resp', base:'https://api.openai.com/v1', oauth:true, hint:''};
let siwcRetry = false, siwcPending = null, siwcWaiter = null, siwcRefreshing = null;

function siwcHost(){
  if (!S.siwcHost){ const u = (crypto.randomUUID ? crypto.randomUUID() : ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16))); S.siwcHost = 'urn:uuid:' + u; saveNow(); }
  return S.siwcHost;
}
const jwtPart = (t, i) => JSON.parse(decodeURIComponent(escape(atob(t.split('.')[i].replace(/-/g,'+').replace(/_/g,'/') + '=='.slice(0, (4 - t.split('.')[i].length % 4) % 4)))));

async function siwcStart(){
  if (!(window.AtlasNative && AtlasNative.loopbackStart)) { toast('Update the Atlas app to sign in with ChatGPT'); return {err:'no-native'}; }
  const inApp = !!AtlasNative.authOpen;
  const port = inApp ? 1455 : AtlasNative.loopbackStart(1455);
  if (port < 0) { toast('Couldn’t open the sign-in listener'); return {err:'port'}; }
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const state = b64url(crypto.getRandomValues(new Uint8Array(16))), nonce = b64url(crypto.getRandomValues(new Uint8Array(16)));
  const redirect = `http://127.0.0.1:${port}/auth/callback`;
  const k = S.keys.chatgpt && S.keys.chatgpt.oauth, prevClient = (k && k.clientId) || S.siwcClient || null;
  const q = {response_type:'code', redirect_uri:redirect, scope:SIWC.scope, resource:SIWC.resource, state, nonce, code_challenge:challenge, code_challenge_method:'S256', ext_agent_host_id: siwcHost()};
  if (prevClient){ q.client_id = prevClient; if (k && k.idToken) q.id_token_hint = k.idToken; if (k && k.email) q.login_hint = k.email; }
  else { q.client_id = 'dynamic_agent_client'; q.agent_name_hint = SIWC.name; }
  siwcPending = {verifier, state, nonce, redirect, clientId: prevClient, at: Date.now(), retried: siwcRetry}; siwcRetry = false;
  const au = SIWC.authorize + '?' + form(q);
  if (inApp) AtlasNative.authOpen(au, redirect); else openUrl(au);
  return new Promise(res => siwcWaiter = res);
}

async function verifyIdToken(idt, clientId, nonce){
  const h = jwtPart(idt, 0), c = jwtPart(idt, 1);
  if (c.iss !== SIWC.issuer && c.iss !== SIWC.issuer + '/') throw new Error('Wrong issuer');
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(clientId)) throw new Error('Wrong audience');
  if (c.exp && c.exp * 1000 < Date.now() - 300000) throw new Error('Token expired');
  if (nonce && c.nonce !== nonce) throw new Error('Nonce mismatch');
  try {
    const cfg = await jreq('GET', SIWC.issuer + '/.well-known/openid-configuration');
    const jw = await jreq('GET', (cfg.data && cfg.data.jwks_uri) || SIWC.issuer + '/.well-known/jwks.json');
    const jwk = ((jw.data && jw.data.keys) || []).find(x => x.kid === h.kid) || ((jw.data && jw.data.keys) || [])[0];
    if (jwk && h.alg === 'RS256'){
      const key = await crypto.subtle.importKey('jwk', {kty:jwk.kty, n:jwk.n, e:jwk.e, alg:'RS256', ext:true}, {name:'RSASSA-PKCS1-v1_5', hash:'SHA-256'}, false, ['verify']);
      const [a, b, s] = idt.split('.');
      const sig = Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/') + '=='.slice(0, (4 - s.length % 4) % 4)), ch => ch.charCodeAt(0));
      const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(a + '.' + b));
      if (!ok) throw new Error('Bad signature');
    }
  } catch(e){ if (/signature/i.test(e.message)) throw e; /* JWKS unreachable: claims already checked */ }
  return c;
}

window.__atlasAuthClosed = () => { if (siwcPending){ siwcPending = null; if (siwcWaiter){ siwcWaiter({err:'Sign-in closed'}); siwcWaiter = null; } } };
window.__atlasLoop = async (url) => {
  const done = r => { try { syncKeepAlive(); } catch(e){} if (siwcWaiter){ siwcWaiter(r); siwcWaiter = null; } else if (r.err) toast(r.err); };
  try {
    const pk = siwcPending; siwcPending = null;
    const q = new URL(url).searchParams;
    if (!pk || q.get('state') !== pk.state) return done({err:'Sign-in expired. Try again.'});
    if (q.get('error')) return done({err: q.get('error') === 'access_denied' ? 'Sign-in was cancelled.' : 'ChatGPT said: ' + q.get('error')});
    const cbClient = q.get('client_id');
    if (pk.clientId && cbClient && cbClient !== pk.clientId) return done({err:'A different ChatGPT registration came back. Try again.'});
    const clientId = pk.clientId || cbClient;
    if (!clientId || clientId === 'dynamic_agent_client') return done({err:'Registration didn’t finish. Try again.'});
    const r = await jreq('POST', SIWC.token, {'Content-Type':'application/x-www-form-urlencoded'}, form({grant_type:'authorization_code', client_id:clientId, code:q.get('code'), code_verifier:pk.verifier, redirect_uri:pk.redirect, resource:SIWC.resource}));
    if (r.status !== 200 || !r.data || !r.data.access_token){
      if (/invalid_grant/.test(JSON.stringify(r.data || '')) && !pk.retried){
        S.siwcClient = clientId; saveNow();
        const w = siwcWaiter; siwcWaiter = null; siwcRetry = true;
        const rr = await siwcStart(); if (w) w(rr); return;
      }
      return done({err: errMsg(r, 'ChatGPT').body});
    }
    const t = r.data, scopes = String(t.scope || q.get('scope') || '').split(/[\s+]+/).filter(Boolean);
    const claims = t.id_token ? await verifyIdToken(t.id_token, clientId, pk.nonce) : {};
    const prev = S.keys.chatgpt && S.keys.chatgpt.oauth;
    if (prev && prev.sub && claims.sub && prev.sub !== claims.sub && prev.clientId === clientId) return done({err:'That’s a different ChatGPT account.'});
    S.siwcClient = clientId;
    const oauth = {clientId, access:t.access_token, refresh:t.refresh_token || (prev && prev.refresh), idToken:t.id_token || (prev && prev.idToken), exp: Date.now() + ((t.expires_in || 3600) - 120) * 1000, email: claims.email || (prev && prev.email) || '', sub: claims.sub || (prev && prev.sub) || '', name: claims.name || '', scopes};
    if (!scopes.includes('chatgpt.tokens.use.direct')){
      S.keys.chatgpt = Object.assign({key:'oauth', models:[]}, S.keys.chatgpt || {}, {oauth, err:'plan'}); saveNow();
      return done({err:'Signed in, but ChatGPT plan use wasn’t allowed. Allow it to chat with your plan.', partial:true});
    }
    S.keys.chatgpt = {key:'oauth', oauth, models: (S.keys.chatgpt && S.keys.chatgpt.models) || [], at: Date.now()};
    saveNow();
    const m = await siwcModels();
    if (m.models && m.models.length){ S.keys.chatgpt.models = m.models; if (!S.model || !S.keys[S.model.provider] || S.model.provider === 'chatgpt'){ const d = m.models[0]; S.model = {provider:'chatgpt', id:d.id, name:d.name}; } saveNow(); }
    done({ok:true, email: oauth.email, models: S.keys.chatgpt.models.length});
  } catch(e){ done({err: String(e.message || e)}); }
};

async function siwcAccess(force){
  const k = S.keys.chatgpt && S.keys.chatgpt.oauth;
  if (!k) return null;
  if (!force && k.access && Date.now() < k.exp) return k.access;
  if (!k.refresh) return null;
  if (siwcRefreshing) return siwcRefreshing;
  siwcRefreshing = (async () => {
    const r = await jreq('POST', SIWC.token, {'Content-Type':'application/x-www-form-urlencoded'}, form({grant_type:'refresh_token', client_id:k.clientId, refresh_token:k.refresh, resource:SIWC.resource}));
    if (r.status !== 200 || !r.data || !r.data.access_token){
      if (r.status === 400 || r.status === 401){ k.access = null; k.refresh = null; S.keys.chatgpt.err = 'signin'; saveNow(); }
      return null;
    }
    k.access = r.data.access_token; if (r.data.refresh_token) k.refresh = r.data.refresh_token; if (r.data.id_token) k.idToken = r.data.id_token;
    k.exp = Date.now() + ((r.data.expires_in || 3600) - 120) * 1000; if (r.data.scope) k.scopes = String(r.data.scope).split(/\s+/);
    delete S.keys.chatgpt.err; save(); return k.access;
  })();
  try { return await siwcRefreshing; } finally { siwcRefreshing = null; }
}

async function siwcModels(){
  const tok = await siwcAccess(); if (!tok) return {err:{title:'Sign in again', body:'Your ChatGPT sign-in ended. Sign in again.'}};
  const r = await jreq('GET', SIWC.resource + '/models', {'Authorization':'Bearer ' + tok});
  if (r.status !== 200 || !r.data) return {err: errMsg(r, 'ChatGPT')};
  const list = (r.data.models || r.data.data || []).filter(m => !m.visibility || m.visibility === 'list').map(m => ({id: m.slug || m.id, name: m.display_name || m.slug || m.id}));
  return {models: list};
}

async function siwcSignOut(){
  const k = S.keys.chatgpt && S.keys.chatgpt.oauth;
  let confirmed = false;
  if (k && k.refresh){
    try {
      const cfg = await jreq('GET', SIWC.issuer + '/.well-known/openid-configuration');
      const ep = cfg.data && cfg.data.revocation_endpoint;
      if (ep){ const r = await jreq('POST', ep, {'Content-Type':'application/x-www-form-urlencoded'}, form({token:k.refresh, token_type_hint:'refresh_token', client_id:k.clientId})); confirmed = r.status === 200; }
    } catch(e){}
  }
  if (k) S.siwcClient = k.clientId;
  delete S.keys.chatgpt;
  if (S.model && S.model.provider === 'chatgpt'){ const o = Object.keys(S.keys).find(x => S.keys[x].models && S.keys[x].models.length && P[x]); S.model = o ? {provider:o, id: pickDefault(o, S.keys[o].models).id, name: pickDefault(o, S.keys[o].models).name} : null; }
  saveNow();
  return confirmed;
}

/* OpenAI chat-format history -> Responses input items */
function toRespInput(msgs){
  const out = [];
  for (const m of msgs){
    if (m.role === 'system'){ out.push({role:'developer', content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content)}); continue; }
    if (m.role === 'tool'){ out.push({type:'function_call_output', call_id: m.tool_call_id, output: typeof m.content === 'string' ? m.content : JSON.stringify(m.content)}); continue; }
    if (m.role === 'assistant'){
      let t = m.content; if (Array.isArray(t)) t = t.map(x => x.text || '').join('');
      if (t) out.push({role:'assistant', content:[{type:'output_text', text: t}]});
      (m.tool_calls || []).forEach(tc => out.push({type:'function_call', call_id: tc.id, name: tc.function.name, namespace: tc.namespace || 'atlas', arguments: tc.function.arguments || '{}'}));
      continue;
    }
    let c = m.content;
    if (Array.isArray(c)) c = c.map(p => p.type === 'text' ? {type:'input_text', text:p.text} : p.type === 'image_url' ? {type:'input_image', image_url: (p.image_url && p.image_url.url) || p.image_url} : p.type === 'file' ? {type:'input_file', filename: (p.file && p.file.filename) || 'file.pdf', file_data: p.file && p.file.file_data} : null).filter(Boolean);
    out.push({role:'user', content: c == null ? '' : c});
  }
  return out;
}
function parseSSE(text){
  let final = null, failed = null, deltas = '';
  for (const line of String(text || '').split('\n')){
    if (!line.startsWith('data:')) continue;
    const d = line.slice(5).trim(); if (!d || d === '[DONE]') continue;
    let ev; try { ev = JSON.parse(d); } catch(e){ continue; }
    if (ev.type === 'response.output_text.delta') deltas += ev.delta || '';
    else if (ev.type === 'response.completed') final = ev.response;
    else if (ev.type === 'response.failed' || ev.type === 'response.incomplete') failed = ev.response || ev;
    else if (ev.type === 'error') failed = ev;
  }
  return {final, failed, deltas};
}
function respErr(f){
  const e = (f && (f.error || (f.response && f.response.error))) || f || {};
  const code = e.code || (f && f.incomplete_details && f.incomplete_details.reason) || '';
  if (/usage_limit_exceeded/.test(code)) return {title:'ChatGPT limit reached', body:'You’ve used your ChatGPT plan’s allowance for now. It resets soon, or switch model for this chat.'};
  if (/usage_unavailable/.test(code)) return {title:'Plan not available', body:'This ChatGPT account can’t use its plan in other apps right now. Check ChatGPT Settings → Usage.'};
  if (/unsupported_capability/.test(code)) return {title:'Not supported', body:'ChatGPT sign-in doesn’t support that here. ' + (e.message || '')};
  return {title:'ChatGPT error', body: e.message || code || 'The response didn’t finish. Try again.'};
}

async function respTurn(sel, system, msgs, tools){
  let tok = await siwcAccess();
  if (!tok) return {err:{title:'Sign in with ChatGPT', body:'Your ChatGPT sign-in ended. Open Settings → API keys → ChatGPT and continue with ChatGPT.'}};
  const body = {model: sel.id, instructions: system, input: toRespInput(msgs), store:false, stream:true};
  if (tools && tools.length) body.tools = [{type:'namespace', name:'atlas', description:'Atlas app tools', tools: tools.map(t => ({type:'function', name:t.slug, description:(t.description||'').slice(0,1000), parameters: schemaOf(t, false), strict:false}))}];
  const call = () => jreq('POST', SIWC.resource + '/responses', {'Authorization':'Bearer ' + tok, 'Accept':'text/event-stream'}, body);
  let r = await call();
  if (r.status === 401){ tok = await siwcAccess(true); if (!tok) return {err:{title:'Sign in with ChatGPT', body:'Your ChatGPT sign-in ended. Sign in again.'}}; r = await call(); }
  if (r.status !== 200){ let d = r.data; if (!d){ const p = parseSSE(r.text); if (p.failed) return {err: respErr(p.failed)}; } const e = d && d.error && d.error.code && /subscription_sharing/.test(d.error.code) ? respErr(d) : errMsg(r, 'ChatGPT'); return {err: e}; }
  const p = parseSSE(r.text);
  if (p.failed && !p.final) return {err: respErr(p.failed)};
  const resp = p.final || {output:[]};
  let text = '', calls = [], tcs = [];
  for (const it of resp.output || []){
    if (it.type === 'message') text += (it.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('');
    else if (it.type === 'function_call'){
      let a = {}; try { a = JSON.parse(it.arguments || '{}'); } catch(e){}
      const id = it.call_id || uid();
      calls.push({id, name: it.name, args: a});
      tcs.push({id, type:'function', namespace: it.namespace || 'atlas', function:{name: it.name, arguments: it.arguments || '{}'}});
    }
  }
  if (!text && !calls.length && p.deltas) text = p.deltas;
  const u = resp.usage || {};
  const asst = {role:'assistant', content: text || null}; if (tcs.length) asst.tool_calls = tcs;
  return {text, calls, usage:(u.input_tokens||0) + (u.output_tokens||0), uin:u.input_tokens||0, uout:u.output_tokens||0, assistant: asst};
}

/* ---------- UI ---------- */
const GPT_BTN = (id='gptgo', label='Continue with ChatGPT') => `<button class="cta block" id="${id}" style="background:#151515;display:flex;align-items:center;justify-content:center;gap:10px">${brandIcon('openai','FFFFFF',18)}<span>${label}</span></button>`;
function vChatGPT(){
  const k = S.keys.chatgpt, o = k && k.oauth;
  const signed = o && o.refresh && !k.err;
  page('ChatGPT', signed ? 'Atlas uses your ChatGPT plan. No API key needed.' : 'Sign in with your ChatGPT account and use its models in Atlas. No API key, no extra bill.',
    signed ? `<div class="card"><div class="krow" style="padding:14px 16px">${pTile('chatgpt')}<div style="min-width:0"><div class="kn">${esc(o.email || 'ChatGPT account')}</div><div class="ks">${(k.models||[]).length} models · your ChatGPT plan</div></div><span class="badge b-ok">Connected</span></div></div>
      <button class="cta block" id="gptmods" style="margin-top:18px">Refresh models</button>
      <button class="ghost" id="gptuse" style="display:block;width:100%;margin-top:10px">See usage in ChatGPT ↗</button>
      <button class="ghost" id="gptout" style="display:block;width:100%;margin-top:6px;color:#B3261E">Sign out</button>
      <div class="note">${ic('lock',16,'#6B675C')}<span>Your sign-in stays on this phone. Atlas can’t see your ChatGPT chats. Plus users share one 5-hour limit across all apps.</span></div>`
    : `<div style="margin-top:20px">${GPT_BTN()}</div>
      ${k && k.err === 'plan' ? '<div class="note" style="color:#B3261E">Plan use wasn’t allowed last time. Sign in again and allow it.</div>' : ''}
      <div class="note">${ic('lock',16,'#6B675C')}<span>You’ll sign in on OpenAI’s page, then come back here. Atlas never sees your password, and can’t read your ChatGPT chats.</span></div>
      <div class="note">${ic('bolt',16,'#6B675C')}<span>Works with free ChatGPT accounts (smaller limits) and Go, Plus, Pro or Business plans. Set limits in ChatGPT Settings → Usage.</span></div>`);
  if (signed){
    $('#gptmods').onclick = async () => { const m = await siwcModels(); if (m.err) return toast(m.err.body); S.keys.chatgpt.models = m.models; saveNow(); toast(m.models.length + ' models ready'); show(vChatGPT); };
    $('#gptuse').onclick = () => openUrl('https://chatgpt.com/settings/usage');
    $('#gptout').onclick = async () => { if (!await askConfirm('Sign out of ChatGPT?', 'Atlas will stop using your ChatGPT plan on this phone.', 'Sign out')) return; const ok = await siwcSignOut(); toast(ok ? 'Signed out' : 'Signed out here. Disconnect Atlas in ChatGPT settings to be sure.'); back(); };
  } else bindGptBtn('#gptgo', () => { if (stack.length > 1) back(); else show(vHome); });
}
function bindGptBtn(sel, after){
  const b = $(sel); if (!b) return;
  b.onclick = async () => {
    b.querySelector('span').textContent = 'Waiting for ChatGPT…';
    const r = await siwcStart();
    if (b.isConnected) b.querySelector('span').textContent = 'Continue with ChatGPT';
    if (r && r.ok){ toast(`ChatGPT connected · ${r.models} models`); after && after(); }
    else if (r && r.err && !/no-native|port/.test(r.err)) toast(r.err);
  };
}
