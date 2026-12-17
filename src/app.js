/* Atlas — agentic AI app. Single-file client. Keys never leave the device except to the provider they belong to. */
const VERSION = '1.4.2';
const $ = (s, r=document) => r.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const ICONS = window.ATLAS_ICONS || {};

/* ---------- icons ---------- */
const I = {
 menu:'<path d="M4 7h16M4 12h10M4 17h16"/>', edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
 chev:'<path d="m6 9 6 6 6-6"/>', plus:'<path d="M12 5v14M5 12h14"/>', up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
 check:'<path d="m5 12 5 5 9-10"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>', search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 back:'<path d="m15 18-6-6 6-6"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>', retry:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
 tools:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>', gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', paste:'<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1"/>',
 ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', bolt:'<path d="M13 3 4 14h7l-1 7 9-11h-7l1-7Z"/>',
 play:'<path d="M7 4v16l13-8Z"/>', code:'<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16"/>', slides:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', doc:'<path d="M6 3h9l4 4v14H6Z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>', google:'<path d="M12 12h8a8 8 0 1 1-2.3-5.6"/>', cloud:'<path d="M7 18a5 5 0 1 1 1-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8Z"/>',
 mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', clip:'<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15.5 7"/>', speak:'<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', share:'<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>', folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', brain:'<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1ZM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>', chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', research:'<circle cx="10" cy="10" r="6"/><path d="m20 20-5.5-5.5M8 10h4M10 8v4"/>', file:'<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8Z"/><path d="M14 3v5h5"/>',
 apps:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M17.5 14v7M14 17.5h7"/>'
};
const ic = (n, s=22, c='#151515') => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" stroke="${c}">${I[n]}</svg>`;
const MARK = (s=28, ink='#151515') => `<svg viewBox="0 0 32 32" width="${s}" height="${s}" aria-label="Atlas"><path d="M4 27.5H9L15.28 12.54 11.76 9.02ZM28 27.5H23L16.72 12.54 20.24 9.02Z" fill="${ink}"/><path d="M16 3.4 19.8 7.2 16 11 12.2 7.2Z" fill="#334EE8"/></svg>`;
function brandIcon(name, color, size){ const p = ICONS[name]; if(!p) return ''; return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="#${color}"><path d="${p}"/></svg>`; }
function tile(name, color, size=40, inner=20, init){
  const svg = name && brandIcon(name, color, inner);
  if (svg) return `<span class="tile" style="width:${size}px;height:${size}px">${svg}</span>`;
  return `<span class="tile init" style="width:${size}px;height:${size}px">${esc((init||'?').slice(0,2).toUpperCase())}</span>`;
}
function imgTile(url, size=40, init){
  if (!url) return tile(null,null,size,0,init);
  return `<span class="tile" style="width:${size}px;height:${size}px"><img src="${esc(url)}" alt="" onerror="this.parentNode.classList.add('init');this.parentNode.textContent='${esc((init||'?').slice(0,2).toUpperCase())}'"></span>`;
}

/* ---------- providers ---------- */
const P = {
  openai:    {name:'OpenAI', icon:'openai', color:'151515', kind:'oai', base:'https://api.openai.com/v1', keyUrl:'https://platform.openai.com/api-keys', hint:'sk-…',
              skip:/embedding|whisper|tts|dall-e|davinci|babbage|moderation|audio|realtime|transcribe|image|search|computer-use|codex-mini|sora/},
  anthropic: {name:'Anthropic', icon:'anthropic', color:'191919', kind:'ant', base:'https://api.anthropic.com/v1', keyUrl:'https://console.anthropic.com/settings/keys', hint:'sk-ant-…'},
  gemini:    {name:'Google Gemini', icon:'googlegemini', color:'8E75B2', kind:'oai', base:'https://generativelanguage.googleapis.com/v1beta/openai', keyUrl:'https://aistudio.google.com/apikey', hint:'AIza…',
              skip:/embedding|aqa|imagen|veo|tts|image|audio|live|learnlm|robotics/},
  openrouter:{name:'OpenRouter', icon:'openrouter', color:'6566F1', kind:'oai', base:'https://openrouter.ai/api/v1', keyUrl:'https://openrouter.ai/keys', hint:'sk-or-…'},
  groq:      {name:'Groq', icon:null, init:'GQ', kind:'oai', base:'https://api.groq.com/openai/v1', keyUrl:'https://console.groq.com/keys', hint:'gsk_…', skip:/whisper|guard|tts|playai|distil/},
  mistral:   {name:'Mistral', icon:'mistralai', color:'FA520F', kind:'oai', base:'https://api.mistral.ai/v1', keyUrl:'https://console.mistral.ai/api-keys', hint:'', skip:/embed|moderation|ocr/},
  deepseek:  {name:'DeepSeek', icon:'deepseek', color:'4D6BFE', kind:'oai', base:'https://api.deepseek.com/v1', keyUrl:'https://platform.deepseek.com/api_keys', hint:'sk-…'},
};
const pTile = (id, size=40, inner=20) => { const p=P[id]; return tile(p.icon, p.color, size, inner, p.init||p.name); };
const COMPOSIO = 'https://backend.composio.dev/api/v3.1';

/* ---------- state ---------- */
const KEY = 'atlas.v1';
let S = load();
function load(){
  let s; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){ s = {}; }
  return Object.assign({keys:{}, composio:null, model:null, chats:[], cur:null, onboarded:false, name:'', ask:true, useTools:true, conns:{}, gconn:null, customs:[], skillsOn:{}, userSkills:[], tavily:'', web:true, memory:[], memOn:true, projects:[], autos:[], usage:{}, lock:false, speakReplies:false}, s);
}
let saveT; function save(){ clearTimeout(saveT); saveT = setTimeout(()=>{ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ toast('Storage full. Delete a few old chats.'); } scheduleBackup(); }, 150); }
function saveNow(){ clearTimeout(saveT); try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

/* ---------- network (native bridge avoids CORS) ---------- */
const pending = {}; let reqN = 0;
window.__atlasCb = (id, status, text) => { const p = pending[id]; if (p){ delete pending[id]; p({status, text}); } };
function http(method, url, headers={}, body){
  if (window.AtlasNative && AtlasNative.request){
    return new Promise(res => { const id = ++reqN; pending[id] = res;
      AtlasNative.request(id, method, url, JSON.stringify(headers), body == null ? '' : (typeof body === 'string' ? body : JSON.stringify(body))); });
  }
  const ctl = new AbortController(); const t = setTimeout(()=>ctl.abort(), 120000);
  return fetch(url, {method, headers, body: body == null ? undefined : (typeof body==='string'?body:JSON.stringify(body)), signal: ctl.signal})
    .then(async r => ({status:r.status, text: await r.text()})).catch(e => ({status:0, text:String(e)})).finally(()=>clearTimeout(t));
}
async function jreq(method, url, headers, body){
  const r = await http(method, url, Object.assign({'Content-Type':'application/json','Accept':'application/json'}, headers), body);
  let data = null; try { data = JSON.parse(r.text); } catch(e){}
  return {status:r.status, data, text:r.text};
}
function errMsg(r, who){
  if (r.status === 0) return {title:'No connection', body:`Couldn’t reach ${who}. Check your internet and try again.`};
  const d = r.data || {}; let m = (d.error && (d.error.message || (typeof d.error === 'string' ? d.error : ''))) || d.message || d.detail || '';
  if (Array.isArray(d) && d[0] && d[0].error) m = d[0].error.message;
  if (typeof m !== 'string') m = JSON.stringify(m);
  m = (m || r.text || '').toString().slice(0, 280);
  if (r.status === 401 || r.status === 403 || (r.status === 400 && /api[ _-]?key|invalid.*key|key.*invalid/i.test(m))) return {title:'Key rejected', body:`${who} didn’t accept this key. Check you copied all of it, and that it’s still active.` + (m?` (${m})`:'')};
  if (r.status === 402) return {title:'Out of credit', body:`${who} says this account needs credit or billing. ${m}`};
  if (r.status === 429) return {title:'Rate limited', body:`${who} is limiting requests or your quota is used up. Wait a moment, or check your plan. ${m}`};
  if (r.status === 404) return {title:'Not found', body: m || `${who} couldn’t find that model or endpoint.`};
  if (r.status >= 500) return {title:`${who} is having trouble`, body:`Server error ${r.status}. Try again in a minute.`};
  return {title:`Error ${r.status}`, body: m || 'Something went wrong.'};
}

/* ---------- provider APIs ---------- */
function oaiHeaders(id, key){
  const h = {'Authorization':'Bearer ' + key};
  if (id === 'openrouter'){ h['HTTP-Referer'] = 'https://atlas.app'; h['X-Title'] = 'Atlas'; }
  return h;
}
const antHeaders = key => ({'x-api-key':key, 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true'});
async function listModels(id, key){
  const p = P[id];
  let r, out = [];
  if (p.kind === 'ant'){
    r = await jreq('GET', p.base + '/models?limit=100', antHeaders(key));
    if (r.status !== 200 || !r.data) return {err: errMsg(r, p.name)};
    out = (r.data.data||[]).map(m => ({id:m.id, name:m.display_name || m.id}));
  } else {
    r = await jreq('GET', p.base + '/models', oaiHeaders(id, key));
    if (r.status !== 200 || !r.data) return {err: errMsg(r, p.name)};
    let arr = r.data.data || r.data.models || [];
    out = arr.map(m => { const mid = String(m.id||m.name||'').replace(/^models\//,''); return {id: mid, name: m.name && id==='openrouter' ? m.name : mid, ctx: m.context_length || m.context_window || null}; })
             .filter(m => m.id && !(p.skip && p.skip.test(m.id.toLowerCase())));
    if (id === 'openai') out = out.filter(m => /^(gpt|o\d|chatgpt)/.test(m.id));
  }
  out.sort((a,b) => id === 'openrouter' ? 0 : b.id.localeCompare(a.id));
  if (!out.length) return {err:{title:'No chat models', body:`${p.name} accepted the key but returned no chat models.`}};
  return {models: out};
}

/* JSON schema cleanup (Gemini is strict) */
const KEEP = new Set(['type','properties','required','items','description','enum','anyOf','nullable','format','minimum','maximum','minItems','maxItems','title']);
function cleanSchema(s, strict){
  if (Array.isArray(s)) return s.map(x => cleanSchema(x, strict));
  if (!s || typeof s !== 'object') return s;
  const o = {};
  for (const k in s){
    if (strict && !KEEP.has(k)) continue;
    if (k === 'properties'){ o.properties = {}; for (const pk in s.properties) o.properties[pk] = cleanSchema(s.properties[pk], strict); }
    else if (k === 'items' || k === 'anyOf') o[k] = cleanSchema(s[k], strict);
    else o[k] = s[k];
  }
  if (strict){
    if (Array.isArray(o.type)) { const t = o.type.filter(x => x !== 'null'); o.type = t[0] || 'string'; }
    if (o.type === 'object' && !o.properties) o.properties = {};
    if (o.type === 'array' && !o.items) o.items = {type:'string'};
    if (o.required && o.properties) o.required = o.required.filter(r => r in o.properties);
    if (o.format && !['enum','date-time'].includes(o.format)) delete o.format;
  }
  return o;
}
function schemaOf(t, strict){
  const s = cleanSchema(t.input_parameters || {type:'object',properties:{}}, strict);
  if (!s.type) s.type = 'object'; if (!s.properties) s.properties = {};
  return s;
}

/* One model turn. msgs: provider-native list. Returns {text, calls:[{id,name,args}], usage, raw} */
async function modelTurn(sel, system, msgs, tools){
  if (P[sel.provider] && P[sel.provider].kind === 'resp') return respTurn(sel, system, msgs, tools);
  const p = P[sel.provider], key = (S.keys[sel.provider]||{}).key;
  if (!key) return {err:{title:'No key', body:`Add your ${p.name} key first.`}};
  if (p.kind === 'ant'){
    const body = {model: sel.id, max_tokens: 8192, system, messages: msgs};
    if (tools && tools.length) body.tools = tools.map(t => ({name:t.slug, description:(t.description||'').slice(0,1000), input_schema: schemaOf(t,false)}));
    let r = await jreq('POST', p.base + '/messages', antHeaders(key), body);
    if (r.status === 400 && /max_tokens/i.test(r.text)){ body.max_tokens = 4096; r = await jreq('POST', p.base + '/messages', antHeaders(key), body); }
    if (r.status !== 200 || !r.data) return {err: errMsg(r, p.name)};
    const c = r.data.content || [];
    return { text: c.filter(b=>b.type==='text').map(b=>b.text).join('\n'),
             calls: c.filter(b=>b.type==='tool_use').map(b=>({id:b.id, name:b.name, args:b.input||{}})),
             usage: r.data.usage ? (r.data.usage.input_tokens + r.data.usage.output_tokens) : 0, uin: r.data.usage ? r.data.usage.input_tokens : 0, uout: r.data.usage ? r.data.usage.output_tokens : 0,
             assistant: {role:'assistant', content: c} };
  }
  const body = {model: sel.id, messages: [{role:'system', content: system}].concat(msgs)};
  if (tools && tools.length){
    body.tools = tools.map(t => ({type:'function', function:{name:t.slug, description:(t.description||'').slice(0,1000), parameters: schemaOf(t, sel.provider === 'gemini')}}));
    body.tool_choice = 'auto';
  }
  let r = await jreq('POST', p.base + '/chat/completions', oaiHeaders(sel.provider, key), body);
  if (r.status >= 400 && body.tools && /tool|function/i.test(r.text) && !/rate|quota/i.test(r.text)){
    // model can't use tools — answer without them, and say so
    delete body.tools; delete body.tool_choice;
    r = await jreq('POST', p.base + '/chat/completions', oaiHeaders(sel.provider, key), body);
    if (r.status === 200) r.noTools = true;
  }
  if (r.status !== 200 || !r.data || !r.data.choices) return {err: errMsg(r, p.name)};
  const m = r.data.choices[0].message || {};
  const calls = (m.tool_calls||[]).map(tc => { let a = {}; try { a = JSON.parse(tc.function.arguments || '{}'); } catch(e){} return {id: tc.id || uid(), name: tc.function.name, args: a}; });
  let text = m.content; if (Array.isArray(text)) text = text.map(x=>x.text||'').join('');
  const asst = {role:'assistant', content: text || null}; if (m.tool_calls && m.tool_calls.length) asst.tool_calls = m.tool_calls;
  return {text: text || '', calls, usage: r.data.usage ? r.data.usage.total_tokens : 0, uin: r.data.usage ? (r.data.usage.prompt_tokens||0) : 0, uout: r.data.usage ? (r.data.usage.completion_tokens||0) : 0, assistant: asst, noTools: r.noTools};
}
function toolResultMsgs(sel, results){
  if (P[sel.provider].kind === 'ant') return [{role:'user', content: results.map(x => ({type:'tool_result', tool_use_id:x.id, content:x.out, is_error: !x.ok}))}];
  return results.map(x => ({role:'tool', tool_call_id:x.id, content:x.out}));
}

/* ---------- Composio ---------- */
const cx = { tools:null, toolkits:{} };
const cH = () => ({'x-api-key': S.composio.key});
async function composioSession(key, userId){
  return jreq('POST', COMPOSIO + '/tool_router/session', {'x-api-key':key}, {user_id:userId, manage_connections:{enable:true}});
}
async function ensureSession(){
  if (!S.composio) return null;
  if (S.composio.sessionId) return S.composio.sessionId;
  const r = await composioSession(S.composio.key, S.composio.userId);
  if (r.status >= 300 || !r.data || !r.data.session_id) throw errMsg(r, 'Composio');
  S.composio.sessionId = r.data.session_id; save(); return S.composio.sessionId;
}
async function cReq(method, path, body, retried){
  const sid = await ensureSession();
  const r = await jreq(method, COMPOSIO + '/tool_router/session/' + sid + path, cH(), body);
  if (r.status === 404 && !retried && /session/i.test(r.text)){ S.composio.sessionId = null; cx.tools = null; return cReq(method, path, body, true); }
  return r;
}
async function composioTools(){
  if (!S.composio || !S.useTools) return [];
  if (cx.tools) return cx.tools;
  const r = await cReq('GET', '/tools?limit=100');
  if (r.status !== 200 || !r.data) throw errMsg(r, 'Composio');
  cx.tools = (r.data.items || []).filter(t => !t.is_deprecated);
  return cx.tools;
}
async function composioExec(slug, args){
  const r = await cReq('POST', '/execute', {tool_slug: slug, arguments: args || {}});
  if (r.status !== 200 || !r.data){ const e = errMsg(r, 'Composio'); return {ok:false, out: e.title + ': ' + e.body}; }
  const d = r.data;
  const ok = d.result_type === 'completed';
  let out = JSON.stringify(ok ? d.data : {result_type:d.result_type, error:d.error, message:d.message, data:d.data, input_requests:d.input_requests});
  if (out.length > 14000) out = out.slice(0, 14000) + '…[truncated]';
  return {ok, out};
}

/* which tool calls need the user's OK */
const WRITE = /(SEND|CREATE|DELETE|REMOVE|UPDATE|POST|REPLY|INSERT|ADD|MOVE|PATCH|EDIT|UPLOAD|SHARE|INVITE|ARCHIVE|MERGE|CLOSE|COMMENT|PUBLISH|SCHEDULE|FORWARD|TRASH|WRITE|SET_|MODIFY|CANCEL|TRANSFER|PAY|BOOK|ACCEPT|DECLINE|EXECUTE_CODE|BASH|WORKBENCH)/;
function innerSlugs(call){
  const a = call.args || {};
  if (/MULTI_EXECUTE/.test(call.name) && Array.isArray(a.tools)) return a.tools.map(t => ({slug: t.tool_slug || t.slug || '', args: t.arguments || {}}));
  return [{slug: call.name, args: a}];
}
function needsOk(call){
  if (call.name === 'browser') return S.ask && browserNeedsOk(call.args || {});
  if (!S.ask || NATIVE[call.name]) return false;
  if (/^COMPOSIO_(SEARCH_TOOLS|MANAGE_CONNECTIONS|GET_TOOL_SCHEMAS|WAIT_FOR_CONNECTIONS|CHECK_ACTIVE_CONNECTION|LIST_TOOLKITS)/.test(call.name)) return false;
  return innerSlugs(call).some(x => WRITE.test(x.slug.replace(/^COMPOSIO_MULTI_EXECUTE_TOOL$/, '')) );
}
function toolkitOf(slug){ const m = String(slug||'').match(/^([A-Z0-9]+)_/); return m ? m[1].toLowerCase() : ''; }
function nice(s){ s = String(s||'').toLowerCase().replace(/_/g,' '); return s.charAt(0).toUpperCase() + s.slice(1); }
function stepLabel(call){
  const n = call.name, a = call.args || {};
  const NL = {web_search:()=>'Searching the web · ' + (a.query||''), fetch_url:()=>'Reading ' + String(a.url||'').replace(/^https?:\/\/(www\.)?/,'').slice(0,48), load_skill:()=>'Using skill · ' + (a.id||''),
    create_skill:()=>'Saving skill · ' + (a.name||''), render_video:()=>'Rendering video · ' + (a.title||''), build_website:()=>'Building website · ' + (a.title||''), make_presentation:()=>'Making presentation · ' + (a.title||''), browser:()=>'Browser · ' + (a.action==='open' ? String(a.url||'').replace(/^https?:\/\/(www\.)?/,'').slice(0,40) : a.action + (a.index!=null ? ' #' + a.index : '')), gmail_send:()=>'Gmail · ' + (a.draft ? 'Draft' : 'Send') + ' to ' + (a.to||''), connect_app:()=>'Asking to connect ' + (a.app||'')};
  if (typeof TYPED !== 'undefined' && TYPED[n]) return TYPED[n].label(a);
  if (/_api$/.test(n) && connById(n.replace(/_api$/,''))) return connById(n.replace(/_api$/,'')).name + ' · ' + (a.method||'GET') + ' ' + String(a.path||'').split('?')[0].slice(0,40);
  if (NL[n]) return NL[n]();
  if (/SEARCH_TOOLS/.test(n)) { const q = a.queries && a.queries[0] && (a.queries[0].use_case || a.queries[0].query); return 'Finding the right tools' + (q ? ' · ' + q : ''); }
  if (/MANAGE_CONNECTIONS/.test(n)) return 'Checking app connections' + (a.toolkits ? ' · ' + [].concat(a.toolkits).join(', ') : '');
  if (/GET_TOOL_SCHEMAS/.test(n)) return 'Reading tool details';
  if (/WORKBENCH|BASH/.test(n)) return 'Running code in the workbench';
  const inner = innerSlugs(call).map(x => x.slug).filter(Boolean);
  if (inner.length) return inner.map(sl => { const tk = toolkitOf(sl); return (tk ? nice(tk) + ' · ' : '') + nice(sl.replace(/^[A-Z0-9]+_/, '')); }).join(', ');
  return nice(n);
}
const KNOWN = {gmail:['gmail','EA4335'], googlecalendar:['googlecalendar','4285F4'], slack:['slack','4A154B'], github:['github','181717'], notion:['notion','151515'], googledrive:['googledrive','1FA463']};
const appTile = (t, size, inner) => KNOWN[t.slug] ? tile(KNOWN[t.slug][0], KNOWN[t.slug][1], size, inner) : imgTile(t.meta && t.meta.logo, size, t.name);
function stepIcon(call){
  const NI = {web_search:'search', fetch_url:'ext', load_skill:'bolt', create_skill:'bolt', render_video:'play', build_website:'code', make_presentation:'slides'};
  if (NI[call.name]) return `<span class="tile">${ic(NI[call.name],12,'#334EE8')}</span>`;
  { const cc = typeof TYPED !== 'undefined' && TYPED[call.name] ? connById(TYPED[call.name].app) : (/_api$/.test(call.name) ? connById(call.name.replace(/_api$/,'')) : (call.name === 'gmail_send' ? connById('gmail') : null)); if (cc) return connTile(cc, 22, 12); }
  const sl = innerSlugs(call)[0]; const tk = toolkitOf(sl && sl.slug);
  if (/^COMPOSIO_/.test(call.name) && !/MULTI_EXECUTE/.test(call.name)) return `<span class="tile">${ic('bolt',12,'#6B675C')}</span>`;
  if (KNOWN[tk]) return tile(KNOWN[tk][0], KNOWN[tk][1], 22, 12);
  const logo = cx.toolkits[tk]; if (logo) return imgTile(logo, 22, tk);
  return `<span class="tile">${ic('bolt',12,'#6B675C')}</span>`;
}

/* ---------- markdown ---------- */
function inline(s){
  s = esc(s);
  const codes = []; s = s.replace(/`([^`]+)`/g, (m,c) => { codes.push(c); return '\u0000' + (codes.length-1) + '\u0000'; });
  s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>')
       .replace(/(^|[\s(])(https?:\/\/[^\s<)]+[^\s<).,;:!?'"])/g, '$1<a href="$2">$2</a>')
       .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/__([^_]+)__/g, '<b>$1</b>')
       .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>').replace(/~~([^~]+)~~/g, '<s>$1</s>');
  return s.replace(/\u0000(\d+)\u0000/g, (m,i) => '<code>' + codes[+i] + '</code>');
}
function md(src){
  const L = String(src||'').replace(/\r/g,'').split('\n'); let o = '', i = 0;
  while (i < L.length){
    let l = L[i];
    if (/^```/.test(l)){ let b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; o += '<pre><code>' + esc(b.join('\n')) + '</code></pre>'; continue; }
    if (/^\s*$/.test(l)){ i++; continue; }
    let h = l.match(/^(#{1,6})\s+(.*)/); if (h){ const n = Math.min(3, h[1].length); o += `<h${n}>${inline(h[2])}</h${n}>`; i++; continue; }
    if (/^\s*([-*_])\s*\1\s*\1[\s\1]*$/.test(l)){ o += '<hr>'; i++; continue; }
    if (/^\|.*\|\s*$/.test(l) && i+1 < L.length && /^\|?\s*:?-{2,}/.test(L[i+1])){
      const row = x => x.trim().replace(/^\||\|$/g,'').split('|').map(c => c.trim());
      let t = '<table><tr>' + row(l).map(c => '<th>' + inline(c) + '</th>').join('') + '</tr>'; i += 2;
      while (i < L.length && /^\|/.test(L[i])) { t += '<tr>' + row(L[i]).map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>'; i++; }
      o += t + '</table>'; continue;
    }
    if (/^>\s?/.test(l)){ let b = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(L[i++].replace(/^>\s?/,'')); o += '<blockquote>' + inline(b.join(' ')) + '</blockquote>'; continue; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)){
      const ordered = /^\s*\d/.test(l); let items = [];
      while (i < L.length && (/^\s*([-*+]|\d+[.)])\s+/.test(L[i]) || (/^\s{2,}\S/.test(L[i]) && items.length))){
        if (/^\s*([-*+]|\d+[.)])\s+/.test(L[i])) items.push(L[i].replace(/^\s*([-*+]|\d+[.)])\s+/, '')); else items[items.length-1] += ' ' + L[i].trim();
        i++;
      }
      o += (ordered ? '<ol>' : '<ul>') + items.map(x => '<li>' + inline(x) + '</li>').join('') + (ordered ? '</ol>' : '</ul>'); continue;
    }
    let p = []; while (i < L.length && !/^\s*$/.test(L[i]) && !/^(```|#{1,6}\s|>|\s*([-*+]|\d+[.)])\s+|\|)/.test(L[i])) p.push(L[i++]);
    if (!p.length) { p.push(L[i++]); }
    o += '<p>' + p.map(inline).join('<br>') + '</p>';
  }
  return o;
}

/* ---------- UI helpers ---------- */
const app = document.getElementById('app');
let toastT; function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(()=>t.classList.remove('show'), 2400); }
function openUrl(u){ if (window.AtlasNative && AtlasNative.openUrl) AtlasNative.openUrl(u); else window.open(u, '_blank'); }
function copy(text){ if (window.AtlasNative && AtlasNative.copy) AtlasNative.copy(text); else if (navigator.clipboard) navigator.clipboard.writeText(text); toast('Copied'); }
document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (a){ e.preventDefault(); openUrl(a.getAttribute('href')); } });
const greetWord = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const dateKick = () => new Date().toLocaleDateString('en-GB', {weekday:'long', day:'numeric', month:'short'}).toUpperCase().replace(',', ' ·');

/* overlay stack: sheets & drawer */
const layers = [];
function overlay(el, cls){
  const dim = document.createElement('div'); dim.className = 'dim'; document.body.appendChild(dim); document.body.appendChild(el);
  requestAnimationFrame(()=>{ dim.classList.add('show'); el.classList.add('show'); });
  const L = {close(){ dim.classList.remove('show'); el.classList.remove('show'); setTimeout(()=>{ dim.remove(); el.remove(); }, 300); const i = layers.indexOf(L); if (i>=0) layers.splice(i,1); }};
  dim.onclick = () => L.close(); layers.push(L); return L;
}
/* in-app confirm (never the WebView's native dialog) */
function askConfirm(title, body, ok='Delete', danger=true){
  return new Promise(res => {
    let done = false; const fin = v => { if (done) return; done = true; res(v); };
    const L = sheet(`<div class="shead"><h2 class="h2">${esc(title)}</h2>${body ? `<p class="sub" style="margin-top:6px">${esc(body)}</p>` : ''}</div>
      <div style="display:flex;gap:10px;padding:22px 22px 20px"><button class="ghost" id="cfno" style="flex:1">Cancel</button><button class="cta" id="cfok" style="flex:1;${danger ? 'background:#B3261E;border-color:#B3261E' : ''}">${esc(ok)}</button></div>`);
    const oc = L.close; L.close = () => { fin(false); oc(); };
    $('#cfno', L.el).onclick = () => L.close();
    $('#cfok', L.el).onclick = () => { fin(true); oc(); };
  });
}
function sheet(html){ const el = document.createElement('div'); el.className = 'sheet'; el.innerHTML = '<div class="handle"></div>' + html; const L = overlay(el); L.el = el; return L; }

/* view stack */
const stack = [];
function show(render, push){
  if (!push) stack.length = 0;
  stack.push(render);
  navDir = push ? 'push' : 'root';
  render();
  const v = app.firstElementChild; if (v) v.classList.add(navDir === 'push' ? 'v-push' : 'v-fade');
}
let navDir = 'root';
function back(){
  if (layers.length){ layers[layers.length-1].close(); return true; }
  if (stack.length > 1){ stack.pop(); stack[stack.length-1](); const v = app.firstElementChild; if (v) v.classList.add('v-pop'); return true; }
  return false;
}
window.Atlas = { onBack: back };

/* ---------- home / chat ---------- */
const runs = {}; // chatId -> {chatId, stop, approve}
const anyRunning = () => Object.keys(runs).length > 0;
function syncKeepAlive(){ const n = Object.keys(runs).length; try { if (window.AtlasNative && AtlasNative.keepAlive) AtlasNative.keepAlive(n, n ? (n > 1 ? n + ' chats working' : 'Working on your request') : ''); } catch(e){}
  if (!n && S.user && typeof driveBackup === 'function') setTimeout(() => { if (!anyRunning()) driveBackup(); }, 1500); }
const curChat = () => S.chats.find(c => c.id === S.cur);
const chatModel = () => { const c = curChat(); const m = (c && c.model) || S.model; return m && S.keys[m.provider] ? m : (S.model && S.keys[S.model.provider] ? S.model : null); };
function modelLabel(){
  const md = chatModel(); if (!md) return {n:'Choose a model', p:''};
  return {n: md.name || md.id, p: P[md.provider] ? P[md.provider].name.split(' ').pop().toUpperCase() : ''};
}
function toolsChip(){
  if (!CONN.some(connected)) return `<button class="chip" id="tchip">${ic('apps',14,'#6B675C')} Apps</button>`;
  return `<button class="chip ${S.useTools?'on':''}" id="tchip">${ic('apps',14,S.useTools?'#334EE8':'#6B675C')} ${S.useTools?'Apps on':'Apps off'}</button>`;
}
function vHome(){
  const m = modelLabel();
  app.innerHTML = `<div class="view">
    <div class="top"><button class="ib" id="menu">${ic('menu')}</button>
      <button class="pill" id="mpick"><span class="pn">${esc(m.n)}</span>${m.p?`<span class="mono faint" style="font-size:9px;letter-spacing:1px">${esc(m.p)}</span>`:''}${ic('chev',16,'#6B675C')}</button>
      <div style="display:flex"><button class="ib" id="expc" style="display:${curChat() && curChat().msgs.length ? 'flex' : 'none'}">${ic('share',20)}</button><button class="ib" id="newc">${ic('edit',20)}</button></div></div>
    <div class="scroll" id="scr"></div>
    <div class="comp">${projBar()}<div class="field"><div class="atts" id="atts"></div><textarea id="inp" rows="1" placeholder="${S.deep ? 'What should Atlas research?' : 'Ask Atlas anything…'}"></textarea>
      <div class="crow"><button class="cib" id="att">${ic('plus',20,'#6B675C')}</button>${toolsChip()}<button class="chip ${S.deep?'on':''}" id="deep">${ic('research',14,S.deep?'#334EE8':'#6B675C')} Research</button><span style="flex:1"></span><button class="cib" id="mic">${ic('mic',20,'#151515')}</button><button class="send" id="send" disabled>${ic('up',18,'#fff')}</button></div></div></div></div>`;
  $('#menu').onclick = drawer; $('#mpick').onclick = modelSheet; $('#newc').onclick = newChat;
  if ($('#expc')) $('#expc').onclick = () => exportSheet(curChat());
  $('#att').onclick = pickFiles; $('#mic').onclick = () => voiceToggle();
  $('#deep').onclick = () => { S.deep = !S.deep; save(); vHomeKeep(); toast(S.deep ? 'Deep research on for your next message' : 'Research off'); };
  if ($('#pjx')) $('#pjx').onclick = () => { S.curProject = null; save(); vHomeKeep(); };
  drawAtts();
  $('#tchip').onclick = () => { if (!CONN.some(connected)){ show(vApps, true); return; } S.useTools = !S.useTools; save(); vHomeKeep(); toast(S.useTools ? 'Atlas can use your apps' : 'Apps off for chats'); };
  const inp = $('#inp'), send = $('#send');
  const fit = () => { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 140) + 'px'; send.disabled = !runs[S.cur] && !inp.value.trim() && !ATT.length; };
  inp.oninput = fit;
  send.onclick = () => { const rr = runs[S.cur]; if (rr){ rr.stop = true; rr.cancelApproval && rr.cancelApproval(); delete runs[S.cur]; syncKeepAlive(); renderThread(); setSend(); return; } const t = inp.value.trim(); if (!t && !ATT.length) return; const att = ATT.splice(0); inp.value = ''; fit(); drawAtts(); ask(t || (att.length ? 'Look at the attached ' + (att.length > 1 ? 'files' : att[0].kind === 'image' ? 'image' : 'file') + '.' : ''), {att, deep: S.deep}); if (S.deep){ S.deep = false; save(); } };
  renderThread(); setSend();
}
function vHomeKeep(){ const v = $('#inp') ? $('#inp').value : ''; vHome(); if (v){ $('#inp').value = v; $('#inp').dispatchEvent(new Event('input')); } }
function setSend(){
  const b = $('#send'); if (!b) return;
  if (runs[S.cur]){ b.classList.add('stop'); b.innerHTML = '<i></i>'; b.disabled = false; }
  else { b.classList.remove('stop'); b.innerHTML = ic('up',18,'#fff'); b.disabled = !$('#inp').value.trim() && !ATT.length; }
}
const SUGG = [
  ['gmail','EA4335','Summarise today’s unread emails'], ['googlecalendar','4285F4','Plan my week from my calendar'],
  ['slack','4A154B','What did I miss in Slack today?'], ['github','181717','List my open GitHub issues'],
];
const seen = {};
function renderThread(){
  const scr = $('#scr'); if (!scr) return;
  const c = curChat();
  { const x = $('#expc'); if (x) x.style.display = c && c.msgs.length ? 'flex' : 'none'; const pb = document.querySelector('.pjbar'); if (pb && c){ const bx = pb.querySelector('button'); if (bx) bx.remove(); } }
  if (!c || !c.msgs.length){
    scr.innerHTML = `<div class="home" style="min-height:100%"><div class="greet"><div class="kick" style="margin-bottom:10px">${dateKick()}</div>
      <h1 class="h1">${greetWord()}${S.name?',<br>'+esc(S.name)+'.':'.'}</h1><p class="lede" style="margin-top:8px">What should we get done?</p></div>
      <div class="sgrid">${SUGG.map((s,i)=>`<button class="sug" data-i="${i}">${tile(s[0],s[1],32,18)}<span>${s[2]}</span></button>`).join('')}</div></div>`;
    scr.querySelectorAll('.sug').forEach(b => b.onclick = () => ask(SUGG[+b.dataset.i][2]));
    return;
  }
  const prev = seen[c.id] || 0; seen[c.id] = c.msgs.length;
  scr.innerHTML = '<div class="thread">' + c.msgs.map((m, idx) => msgHtml(m, idx, c).replace(/^<div class="(ub|am)"/, (x, k) => `<div class="${k}${idx >= prev ? ' fresh' : ''}"`)).join('') + '</div>';
  bindThread(scr, c);
  scr.scrollTop = scr.scrollHeight;
}
function stepsHtml(m){
  if (!m.steps || !m.steps.length) return '';
  const live = m.state === 'run';
  const secs = m.ms ? (m.ms/1000).toFixed(1) + 'S' : '';
  const apps = [...new Set(m.steps.filter(s => !NATIVE[s.name]).map(s => { const cc = typeof TYPED !== 'undefined' && TYPED[s.name] ? connById(TYPED[s.name].app) : /_api$/.test(s.name) ? connById(s.name.replace(/_api$/,'')) : s.name === 'gmail_send' ? connById('gmail') : null; return cc ? cc.name : null; }).filter(Boolean))].map(x => x.toUpperCase());
  const head = live ? 'WORKING' : `${apps.length ? 'USED ' + apps.slice(0,2).join(', ') + ' · ' : ''}${m.steps.length} STEP${m.steps.length>1?'S':''}${secs?' · '+secs:''}`;
  return `<div class="steps ${live||m.open?'open':''}"><button class="sh mono" data-tog>${head}${ic('chev',14,'#6B675C')}</button><div class="sl">` +
    m.steps.map(s => `<div class="step">${stepIcon(s)}<span class="t">${esc(stepLabel(s))}</span>${s.done ? `<span class="tick ${s.ok?'':'bad'}">${ic(s.ok?'check':'x',12,s.ok?'#1F9D55':'#B3261E')}</span>` : '<span class="spin"></span>'}</div>`).join('') + '</div></div>';
}
function msgHtml(m, idx, c){
  if (m.role === 'user') return (m.att && m.att.length ? `<div class="uatt">${m.att.map(a => a.kind === 'image' && a.thumb ? `<img src="${a.thumb}">` : `<span class="fchip">${ic('file',14,'#6B675C')}${esc(a.name.slice(0,26))}</span>`).join('')}</div>` : '') + (m.deep ? `<div class="kick" style="text-align:right;margin:0 4px 4px;color:#334EE8">DEEP RESEARCH</div>` : '') + `<div class="ub">${esc(m.text)}</div>`;
  let h = '<div class="am">' + planHtml(m) + stepsHtml(m);
  if (m.approval){
    const a = m.approval;
    h += `<div class="appr ${a.state!=='wait'?'done':''}" style="margin-top:12px"><div class="kick">${a.state==='wait'?'APPROVAL NEEDED':a.state==='yes'?'APPROVED':'DECLINED'}</div>
      <div class="t">${esc(a.title)}</div><div class="draft">${esc(a.detail)}</div>
      ${a.state==='wait'?`<div class="row2"><button class="btn2" data-deny>Don’t allow</button><button class="btn1" data-allow>Allow</button></div>`:''}</div>`;
  }
  if (m.state === 'run' && !m.approval) h += `<div class="thinking" style="margin-top:${m.steps&&m.steps.length?12:0}px"><span class="spin"></span>${m.steps&&m.steps.length?'Working…':'Thinking…'}</div>`;
  if (m.artifacts && m.artifacts.length) h += artifactsHtml(m);
  if (m.text) h += `<div class="ai" style="margin-top:${m.steps&&m.steps.length?14:0}px">${md(m.text)}</div>`;
  if (m.err) h += `<div class="err" style="margin-top:10px"><b>${esc(m.err.title)}</b>${esc(m.err.body)}${m.err.fix?`<br><button data-fix="${m.err.fix}">${m.err.fix==='keys'?'Open API keys':m.err.fix==='model'?'Choose a model':'Open Apps'}</button>`:''}</div>`;
  if (m.state === 'done' || m.state === 'error' || m.state === 'stopped'){
    h += `<div class="acts">${m.text?`<button data-copy="${idx}">${ic('copy',16,'#8A8578')}</button><button data-speak="${idx}">${ic('speak',16,speakingIdx===c.id+':'+idx?'#334EE8':'#8A8578')}</button>`:''}${idx===c.msgs.length-1?`<button data-retry>${ic('retry',16,'#8A8578')}</button>`:''}
      <span class="meta mono faint">${esc((m.model||'').toUpperCase().slice(0,28))}${m.tokens?' · '+(m.tokens>999?(m.tokens/1000).toFixed(1)+'K':m.tokens)+' TOKENS':''}${m.state==='stopped'?' · STOPPED':''}</span></div>`;
  }
  return h + '</div>';
}
function bindThread(scr, c){
  hydrateArtifacts(scr);
  scr.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => b.parentNode.classList.toggle('open'));
  scr.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(c.msgs[+b.dataset.copy].text));
  scr.querySelectorAll('[data-speak]').forEach(b => b.onclick = () => speakMsg(c, +b.dataset.speak));
  scr.querySelectorAll('[data-retry]').forEach(b => b.onclick = () => { if (runs[c.id]) return; const last = c.msgs.pop(); const u = c.msgs.pop(); save(); ask(u ? u.text : '', {att: u && u.att || [], deep: u && u.deep}); });
  scr.querySelectorAll('[data-fix]').forEach(b => b.onclick = () => { const f = b.dataset.fix; if (f==='keys') show(vKeys, true); else if (f==='model') modelSheet(); else show(vApps, true); });
  const al = scr.querySelector('[data-allow]'), dn = scr.querySelector('[data-deny]');
  if (al) al.onclick = () => runs[c.id] && runs[c.id].approve && runs[c.id].approve(true);
  if (dn) dn.onclick = () => runs[c.id] && runs[c.id].approve && runs[c.id].approve(false);
}
function newChat(proj){ if (layers.length) layers.forEach(l=>l.close()); S.cur = null; S.curProject = typeof proj === 'string' ? proj : null; save(); show(vHome); }

const PLAN_TOOL = {slug:'update_plan', description:'Show the user a short checklist (2-7 steps) for a multi-step task, and update it as steps finish (done:true). Use for tasks with 3+ steps; skip for simple questions.', input_parameters:{type:'object', properties:{steps:{type:'array', items:{type:'object', properties:{text:{type:'string'}, done:{type:'boolean'}}, required:['text']}}}, required:['steps']}};
function traceAdd(m, call, res){
  if (/^(load_skill|update_plan)$/.test(call.name)) return;
  const a = JSON.stringify(call.args || {}).slice(0, 160);
  let o = String(res.out || ''); if (call.name === 'fetch_url' || call.name === 'drive_read') o = o.slice(0, 200); else o = o.slice(0, 600);
  (m.trace = m.trace || []).push('- ' + call.name + ' ' + a + ' → ' + (res.ok ? '' : 'FAILED: ') + o.replace(/\s+/g, ' '));
  if (m.trace.length > 14) m.trace.shift();
}
function planHtml(m){
  if (!m.plan || !m.plan.length) return '';
  const done = m.plan.filter(p => p.done).length;
  return `<div class="plan"><div class="plh mono">PLAN · ${done}/${m.plan.length}</div>` + m.plan.map(p => `<div class="pli ${p.done?'d':''}"><span class="plb">${p.done ? ic('check',11,'#fff') : ''}</span><span>${esc(p.text)}</span></div>`).join('') + '</div>';
}
function systemPrompt(apps){
  const d = new Date(), tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sk = enabledSkills();
  const who = (S.user && S.user.name) || S.name;
  const has = id => apps.some(c => c.id === id);
  return `You are Atlas, a world-class AI agent on the user's phone. You think like a senior professional and you finish the job.
${who ? 'User: ' + who + (S.user && S.user.email ? ' <' + S.user.email + '>' : '') + '. ' : ''}Now: ${d.toLocaleString('en-GB', {dateStyle:'full', timeStyle:'short'})} (${tz}, UTC${-d.getTimezoneOffset() >= 0 ? '+' : '-'}${String(Math.floor(Math.abs(d.getTimezoneOffset())/60)).padStart(2,'0')}:${String(Math.abs(d.getTimezoneOffset())%60).padStart(2,'0')}).

# Language and style
- Reply in the user's language and register (Hinglish if they write Hinglish). Phone screen: lead with the answer, short paragraphs, bullets for lists, tables only for real comparisons. Markdown links for every email, event, file or page you mention.
- Sound like a sharp human expert, not a chatbot: no filler, no "As an AI", no restating the question, no long disclaimers.

# How you work (the loop)
1. Understand: what does the user actually want as the end result? Use earlier messages and [Earlier actions] in this chat; "usko reply kar do" means the email you just discussed.
2. Decide: if ONE missing detail would change the result a lot (who to send to, which of two files), ask one short question. Otherwise choose sensible defaults and go. Never ask permission to read or search.
3. Plan: for tasks with 3+ steps call update_plan with a short checklist, then mark steps done as you go.
4. Act: use tools. Call independent lookups together in the same turn (they run in parallel). Never guess ids, emails, dates, numbers or facts: look them up. Resolve "kal", "next Monday" etc. from the current time above, in ${tz}.
5. Check: read tool results carefully. Empty result → broaden once (other words, wider dates) before saying nothing was found. Error → read the hint, fix the input, retry (max 3). After you create or send something, confirm from the tool result (id/link).
6. Deliver: the result itself, with links. One line on anything that needs the user. Don't narrate tool calls.

# Quality bar
- Writing (emails, posts, docs): match the user's voice, specific and natural, correct names, a proper greeting and sign-off${who ? ' as ' + who.split(' ')[0] : ''}. Show the full draft when the content matters; the app asks the user before anything is sent.
- Research: read 2-4 good sources with fetch_url, prefer primary/official ones, cite them, give dates for anything time-sensitive.
- Builds (video, website, deck): load the matching skill first and follow it exactly; aim for work a top designer would ship.

# Tools you always have
- web_search, fetch_url: current or specific facts. Read sources before answering factual questions.
- load_skill: expert playbooks. Load before video, website, presentation, design tasks.
- render_video (load_skill "atlas-video" first), build_website (load design skills first), make_presentation (load_skill "atlas-deck" first), create_skill.
- browser: your own browser for JS pages, clicking and forms. Actions: open, read, click, type, scroll, back. Never type passwords, card numbers or codes; the user does sign-ins.
- update_plan: visible checklist for multi-step work.

# Skills (id: when to use)
${sk.length ? sk.map(x => '- ' + x.id + ': ' + x.desc).join('\n') : '(none enabled)'}
` + (apps.length ? `
# Connected apps (already signed in as the user)
${apps.map(c => '- ' + c.name).join('\n')}
- Prefer the specific tools (${[has('gmail') && 'gmail_search, gmail_read, gmail_send', has('googlecalendar') && 'calendar_events, calendar_create_event', has('googledrive') && 'drive_search, drive_read', has('googlesheets') && 'sheets_read, sheets_write, sheets_create', has('googledocs') && 'docs_create'].filter(Boolean).join('; ') || 'listed in your tools'}). Use <app>_api only for what they can't do; keep those requests small (limits, fields).
- Typical flows: "summarise my mail" → gmail_search (is:unread newer_than:2d) → gmail_read the important ones → grouped summary with links. "Reply to X" → gmail_search from:X → gmail_read thread → write reply → gmail_send with reply_to_message_id. "Free tomorrow?" → calendar_events for that day → answer with free slots.
- The app asks the user before anything that sends, creates, edits or deletes. If they decline, don't retry; offer an alternative.
- If an app the task needs isn't connected, call connect_app and stop.` : `
# Apps
No apps are connected. If the user asks you to act in Gmail, Calendar, Drive, GitHub, Notion etc., call connect_app with that app, then stop.`);
}

async function ask(text, opts={}){
  if (!text) return;
  { const c0 = opts.chat || curChat(); if (c0 && runs[c0.id]) return; }
  if (!chatModel()){
    if (!Object.keys(S.keys).length){ show(()=>vAddKey(), true); toast('Add an API key to start'); return; }
    modelSheet(); toast('Pick a model first'); return;
  }
  let c = opts.chat || curChat();
  const selM = Object.assign({}, (opts.chat && opts.chat.model && S.keys[opts.chat.model.provider]) ? opts.chat.model : chatModel());
  if (!c){ c = {id: uid(), title: text.slice(0, 60), msgs: [], updated: Date.now(), model: selM, project: S.curProject || undefined}; S.chats.unshift(c); S.cur = c.id; }
  else if (!c.model) c.model = selM;
  if (opts.chat && !S.chats.includes(c)) S.chats.unshift(c);
  const um = {role:'user', text}; if (opts.att && opts.att.length) um.att = opts.att.map(a => ({id:a.id, name:a.name, mime:a.mime, kind:a.kind, thumb:a.thumb})); if (opts.deep) um.deep = true;
  c.msgs.push(um);
  const m = {role:'assistant', text:'', steps:[], state:'run', model: selM.name || selM.id};
  c.msgs.push(m); c.updated = Date.now(); save();
  const run = {chatId: c.id, stop: false}; runs[c.id] = run; syncKeepAlive();
  renderThread(); setSend();
  const t0 = Date.now(); const sel = selM;
  const redraw = () => { if (S.cur === c.id) renderThread(); save(); };
  try {
    let tools = nativeTools().concat(connTools()).concat([PLAN_TOOL]);
    if (S.composio && S.useTools && false){
      try { tools = tools.concat(await composioTools()); }
      catch(e){ m.err = {title: 'Apps unavailable', body: (e.body || 'Couldn’t load Composio tools.') + ' Answering without apps.', fix:'apps'}; }
    }
    // history: earlier turns as plain text
    const msgs = [];
    const prior = c.msgs.slice(0, -1), lastA = prior.map((x,i) => x.role === 'assistant' ? i : -1).filter(i => i >= 0).slice(-6);
    const userIdx = prior.map((x,i) => x.role === 'user' ? i : -1).filter(i => i >= 0), recentU = userIdx.slice(-3);
    for (const [i, x] of prior.entries()){ if (x.role === 'user' && x.att && x.att.length) x._content = recentU.includes(i) ? await userContent(sel, x.text, x.att) : x.text + '\n[Attached earlier: ' + x.att.map(a => a.name).join(', ') + ']'; }
    prior.forEach((x, i) => { if (x.role === 'user'){ msgs.push({role:'user', content: x._content || x.text}); delete x._content; } else if (x.text || x.trace) { const tr = lastA.includes(i) && x.trace && x.trace.length ? '[Earlier actions in this chat — use these ids and links for follow-ups]\n' + x.trace.join('\n').slice(0, 3000) + '\n\n' : ''; msgs.push({role:'assistant', content: tr + (x.text || '(done)')}); } });
    // merge consecutive same-role (Anthropic requires alternation)
    const asArr = v => Array.isArray(v) ? v : [{type:'text', text: String(v)}];
    for (let i = msgs.length-1; i > 0; i--) if (msgs[i].role === msgs[i-1].role){ const a = msgs[i-1].content, b = msgs[i].content; msgs[i-1].content = (typeof a === 'string' && typeof b === 'string') ? a + '\n\n' + b : asArr(a).concat(asArr(b)); msgs.splice(i,1); }
    const sys = systemPrompt(CONN.filter(connected)) + extraPrompt(c, opts);
    tools = tools.concat(EXTRA_TOOLS());
    const maxTurns = opts.deep ? 70 : 40;
    let tokens = 0;
    for (let turn = 0; turn < maxTurns; turn++){
      if (run.stop) break;
      const r = await modelTurn(sel, sys, msgs, tools);
      if (run.stop) break;
      if (r.err){
        const fix = /key/i.test(r.err.title) ? 'keys' : r.err.title === 'Not found' ? 'model' : null;
        m.err = Object.assign({}, r.err, {fix}); m.state = 'error'; break;
      }
      if (r.noTools && tools.length){ tools = []; toast('This model can’t use tools — try another for videos, sites and apps'); }
      tokens += r.usage || 0; trackUsage(sel, r);
      if (r.text) m.text = (m.text ? m.text + '\n\n' : '') + r.text;
      if (!r.calls.length){ m.state = 'done'; break; }
      msgs.push(r.assistant);
      const results = [];
      // plan updates are shown, not executed
      r.calls.filter(x => x.name === 'update_plan').forEach(x => { m.plan = (x.args && x.args.steps || []).slice(0, 10).map(t => typeof t === 'string' ? {text:t, done:false} : {text:String(t.text||''), done:!!t.done}); results.push({id:x.id, ok:true, out:'Plan shown to the user. Continue working.'}); });
      r.calls.filter(x => LOCAL_TOOLS[x.name]).forEach(x => { const out = LOCAL_TOOLS[x.name](x.args || {}, m, c); const st = {name:x.name, args:x.args, done:true, ok:true}; m.steps.push(st); results.push({id:x.id, ok:true, out}); });
      const calls = r.calls.filter(x => x.name !== 'update_plan' && !LOCAL_TOOLS[x.name]);
      // independent reads run in parallel, like big agents do
      const needOk = x => isConnTool(x.name) ? (S.ask && connNeedsOk(x)) : needsOk(x);
      const parallel = calls.length > 1 && calls.every(x => !needOk(x) && (isConnTool(x.name) || /^(web_search|fetch_url|load_skill)$/.test(x.name)));
      if (parallel){
        const steps = calls.map(call => { const st = {name: call.name, args: call.args, done:false}; m.steps.push(st); return st; }); redraw();
        const outs = await Promise.all(calls.map(call => (NATIVE[call.name] ? runNative(call, m, redraw, run) : connExec(call, m)).catch(e => ({ok:false, out:String(e && e.message || e)}))));
        outs.forEach((res, i) => { steps[i].done = true; steps[i].ok = res.ok; results.push(Object.assign({id: calls[i].id}, res)); traceAdd(m, calls[i], res); });
        redraw();
      }
      for (const call of (parallel ? [] : calls)){
        if (run.stop) break;
        const step = {name: call.name, args: call.args, done:false}; m.steps.push(step); redraw();
        if (isConnTool(call.name) ? (S.ask && connNeedsOk(call)) : needsOk(call)){
          const inner = innerSlugs(call);
          m.approval = isConnTool(call.name) ? Object.assign({state:'wait'}, connApproval(call)) : call.name === 'browser' ? Object.assign({state:'wait'}, browserApproval(call.args || {})) : {state:'wait', title: inner.map(x => nice(x.slug.replace(/^[A-Z0-9]+_/, ''))).join(' + ') + '?', detail: inner.map(x => Object.keys(x.args||{}).map(k => nice(k) + ': ' + (typeof x.args[k] === 'string' ? x.args[k] : JSON.stringify(x.args[k]))).join('\n') || 'No details').join('\n\n').slice(0, 1200)};
          redraw();
          if (document.hidden) notifyNative('Approval needed', m.approval.title);
          const okd = await new Promise(res => { run.approve = res; run.cancelApproval = () => res(false); });
          run.approve = null; m.approval.state = okd ? 'yes' : 'no';
          if (!okd){ step.done = true; step.ok = false; results.push({id: call.id, ok:false, out:'The user declined this action. Do not retry it.'}); redraw(); continue; }
        }
        const res = NATIVE[call.name] ? await runNative(call, m, redraw, run) : isConnTool(call.name) ? await connExec(call, m) : await composioExec(call.name, call.args);
        if (/MANAGE_CONNECTIONS/.test(call.name)) cx.tools = null;
        step.done = true; step.ok = res.ok; results.push(Object.assign({id: call.id}, res)); traceAdd(m, call, res); redraw();
      }
      if (run.stop) break;
      msgs.push(...toolResultMsgs(sel, results));
      if (turn === maxTurns - 1){ m.text += (m.text ? '\n\n' : '') + '_Stopped after many steps. Ask me to continue if needed._'; m.state = 'done'; }
    }
    if (run.stop){ m.state = 'stopped'; if (m.approval && m.approval.state === 'wait') m.approval.state = 'no'; }
    m.tokens = tokens; m.ms = Date.now() - t0;
    if (m.state === 'run') m.state = 'done';
  } catch(e){
    m.state = 'error'; m.err = e && e.title ? e : {title:'Something went wrong', body: String(e && e.message || e)};
  }
  if (runs[run.chatId] === run) delete runs[run.chatId];
  syncKeepAlive();
  if (opts.auto){ try { AtlasNative.notifyAlways((opts.autoName || 'Automation') + (m.state === 'error' ? ' · problem' : ''), plainText(m.text || (m.err && m.err.body) || 'Done').slice(0, 600)); } catch(e){} }
  else if (document.hidden && !run.stop) notifyNative(m.state === 'error' ? 'Atlas hit a problem' : 'Atlas finished', (c.title || '').slice(0, 60));
  c.updated = Date.now(); saveNow(); redraw(); setSend();
  if ((opts.voice || S.speakReplies) && m.text && m.state === 'done' && !document.hidden) speakMsg(c, c.msgs.indexOf(m));
  return m;
}

/* ---------- model sheet ---------- */
function modelSheet(){
  const ids = Object.keys(P).filter(id => S.keys[id] && S.keys[id].models);
  let q = '', f = 'all';
  const L = sheet(`<div class="shead"><div style="display:flex;align-items:baseline;justify-content:space-between"><h2 class="h2">Choose a model</h2>
    <span class="kick" style="letter-spacing:1.5px">LIVE FROM YOUR KEYS</span></div>
    ${ids.length?`<div class="search">${ic('search',18,'#8A8578')}<input id="mq" placeholder="Search models"></div>
    <div class="chips"><button class="ch on" data-f="all">All</button>${ids.map(id=>`<button class="ch" data-f="${id}">${esc(P[id].name)}</button>`).join('')}</div>`:''}</div>
    <div class="sbody" id="ml"></div>`);
  const el = L.el;
  const draw = () => {
    const box = $('#ml', el);
    if (!ids.length){ box.innerHTML = `<div class="empty">No models yet. Sign in with ChatGPT, or add an API key and Atlas lists every model it unlocks.<div style="margin:16px auto 0;max-width:300px">${GPT_BTN('gptgo3')}</div><button class="ghost" id="addk" style="margin-top:8px">Add an API key</button></div>`; $('#addk', el).onclick = () => { L.close(); show(()=>vAddKey(), true); }; $('#gptgo3', el).onclick = () => { L.close(); show(vChatGPT, true); setTimeout(() => { const b = $('#gptgo'); b && b.click(); }, 50); }; return; }
    let h = '';
    ids.filter(id => f === 'all' || f === id).forEach(id => {
      const list = S.keys[id].models.filter(m => !q || (m.id + ' ' + m.name).toLowerCase().includes(q));
      if (!list.length) return;
      const shown = q || f !== 'all' ? list : list.slice(0, 40);
      h += `<div class="ghead">${pTile(id,24,14)}<span>${esc(P[id].name)}</span><span class="mono faint" style="margin-left:auto;font-size:10px">${list.length} MODELS</span></div>`;
      h += shown.map(m => { const cm = chatModel(); const on = cm && cm.provider === id && cm.id === m.id;
        return `<button class="mrow" data-p="${id}" data-m="${esc(m.id)}"><div style="min-width:0"><div class="mn">${esc(m.name)}</div>${m.name!==m.id||m.ctx?`<div class="mono faint" style="font-size:10px;margin-top:2px">${esc(m.name!==m.id?m.id:'')}${m.ctx?(m.name!==m.id?' · ':'')+Math.round(m.ctx/1000)+'K':''}</div>`:''}</div>${on?`<span class="chk">${ic('check',14,'#fff')}</span>`:''}</button>`; }).join('');
      if (shown.length < list.length) h += `<div class="faint" style="font-size:12px;padding:10px 0">+${list.length-shown.length} more — search to find them</div>`;
    });
    box.innerHTML = h || '<div class="empty">No model matches that search.</div>';
    box.querySelectorAll('.mrow').forEach(b => b.onclick = () => {
      const p = b.dataset.p, mm = S.keys[p].models.find(x => x.id === b.dataset.m);
      S.model = {provider:p, id:mm.id, name: mm.name}; const cc = curChat(); if (cc) cc.model = Object.assign({}, S.model); save(); L.close(); vHomeKeep(); toast(mm.name + (cc ? ' for this chat' : ' selected'));
    });
  };
  draw();
  const qi = $('#mq', el); if (qi) qi.oninput = () => { q = qi.value.trim().toLowerCase(); draw(); };
  el.querySelectorAll('.ch').forEach(b => b.onclick = () => { f = b.dataset.f; el.querySelectorAll('.ch').forEach(x => x.classList.toggle('on', x === b)); draw(); });
}

/* ---------- pages ---------- */
function page(title, sub, body, right=''){
  app.innerHTML = `<div class="view"><div class="top"><button class="ib" id="bk">${ic('back')}</button><span></span>${right||'<span class="ib"></span>'}</div>
    <div class="scroll"><div class="page"><h1 class="h1">${title}</h1>${sub?`<p class="lede" style="margin-top:4px">${sub}</p>`:''}${body}</div></div></div>`;
  $('#bk').onclick = back;
}
const mask = k => k ? k.slice(0, Math.min(6, k.length-4)) + '••••' + k.slice(-4) : '';
function vKeys(){
  const rows = Object.keys(P).filter(id => S.keys[id] && id !== 'chatgpt').map(id => { const k = S.keys[id];
    return `<button class="krow" data-id="${id}">${pTile(id)}<div style="min-width:0"><div class="kn">${esc(P[id].name)}</div><div class="ks mono">${esc(mask(k.key))}${k.models?' · '+k.models.length+' models':''}</div></div>
      <span class="badge ${k.err?'b-bad':'b-ok'}">${k.err?'Not working':'Verified'}</span></button>`; }).join('');
  const missing = Object.keys(P).filter(id => !S.keys[id] && id !== 'chatgpt');
  const gk = S.keys.chatgpt, gOn = gk && gk.oauth && gk.oauth.refresh && !gk.err;
  const gptCard = `<div class="kick sec">SIGN IN</div><div class="card"><button class="krow" id="gptrow">${pTile('chatgpt')}<div style="min-width:0"><div class="kn">ChatGPT</div><div class="ks">${gOn ? esc(gk.oauth.email || 'Connected') + ' · ' + (gk.models||[]).length + ' models' : 'Use your ChatGPT plan · no key needed'}</div></div><span class="badge ${gOn ? 'b-ok' : 'b-add'}">${gOn ? 'Connected' : 'Sign in'}</span></button></div>`;
  page('API keys', 'Stored only on this phone. Sent only to the provider it belongs to.',
    gptCard + `<div class="kick sec">MODEL PROVIDERS</div><div class="card">${rows || '<div class="empty" style="padding:18px">No keys yet.</div>'}</div>
     ${missing.length?`<div class="kick sec">ADD A PROVIDER</div><div class="card">${missing.map(id => `<button class="krow" data-add="${id}">${pTile(id)}<div class="kn">${esc(P[id].name)}</div><span class="badge b-add">Add</span></button>`).join('')}</div>`:''}
     <div class="card" style="margin-top:10px"><button class="krow" data-add="custom">${tile(null,null,40,0,'</>')}<div style="min-width:0"><div class="kn">Custom API</div><div class="ks">Any OpenAI-compatible endpoint</div></div><span class="badge b-add">Add</span></button></div>
     <div class="kick sec">APPS</div><div class="card"><button class="krow" id="ck">${ic('apps',22,'#334EE8')}<div style="min-width:0"><div class="kn">Connected apps</div><div class="ks">Gmail, GitHub, Notion, Slack and more · no key needed</div></div><span class="badge b-add">Open</span></button></div>
     <div class="note">${ic('lock',16,'#6B675C')}<span>Usage is billed by each provider on your own account, not by Atlas. ChatGPT sign-in uses your ChatGPT plan.</span></div>`);
  app.querySelectorAll('[data-id]').forEach(b => b.onclick = () => show(()=>vAddKey(b.dataset.id), true));
  app.querySelectorAll('[data-add]').forEach(b => b.onclick = () => show(()=>vAddKey(b.dataset.add), true));
  $('#ck').onclick = () => show(vApps, true);
  $('#gptrow').onclick = () => show(vChatGPT, true);
}
function keyForm(opts){
  // opts: {title, sub, tileHtml, hint, value, keyUrl, onVerify(key)->Promise<{ok, err, okText}>, onRemove}
  page(opts.title, opts.sub, `
    ${opts.picker||''}
    <div class="lbl">API key</div>
    <div class="kf"><input id="kin" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(opts.hint||'Paste your key')}" value="${esc(opts.value||'')}">
      <button class="ib" id="kpaste" style="width:38px;height:38px">${ic('paste',18,'#6B675C')}</button><button class="ib" id="keye" style="width:38px;height:38px">${ic('eye',18,'#6B675C')}</button></div>
    ${opts.keyUrl?`<div style="margin-top:10px"><button class="link" id="kget">Get a key ${'↗'}</button></div>`:''}
    <div id="kres"></div>
    <button class="cta block" id="kgo" style="margin-top:22px">Verify &amp; save</button>
    ${opts.onRemove?'<button class="ghost" id="krm" style="display:block;width:100%;margin-top:10px;color:#B3261E">Remove key</button>':''}
    <div class="note">${ic('lock',16,'#6B675C')}<span>Atlas checks the key with a free request before saving it.</span></div>`);
  const kin = $('#kin');
  $('#keye').onclick = () => kin.type = kin.type === 'password' ? 'text' : 'password';
  $('#kpaste').onclick = async () => { let t = ''; try { t = window.AtlasNative && AtlasNative.paste ? AtlasNative.paste() : await navigator.clipboard.readText(); } catch(e){} if (t){ kin.value = t.trim(); } else toast('Clipboard is empty'); };
  if (opts.keyUrl) $('#kget').onclick = () => openUrl(opts.keyUrl);
  if (opts.onRemove) $('#krm').onclick = async () => { if (await askConfirm('Remove this key?', 'Atlas will stop using it on this phone.', 'Remove')) opts.onRemove(); };
  $('#kgo').onclick = async () => {
    const key = kin.value.trim().replace(/^Bearer\s+/i, '').replace(/\s+/g, '');
    const res = $('#kres');
    if (!key){ res.innerHTML = `<div class="verr"><b>Paste a key first</b>It’s on your provider’s dashboard.</div>`; return; }
    const btn = $('#kgo'); btn.disabled = true; btn.textContent = 'Checking…';
    res.innerHTML = `<div class="vs" style="margin-top:14px"><span class="spin"></span>Checking with the provider…</div>`;
    const r = await opts.onVerify(key);
    btn.disabled = false; btn.innerHTML = 'Verify &amp; save';
    if (r.ok){ res.innerHTML = `<div class="vok">${ic('check',16,'#157A41')}${esc(r.okText)}</div>`; setTimeout(() => r.after ? r.after() : back(), 900); }
    else res.innerHTML = `<div class="verr"><b>${esc(r.err.title)}</b>${esc(r.err.body)}</div>`;
  };
}
function pickDefault(id, models){
  const pref = {openai:/^gpt-5(\.\d)?$|^gpt-5|^gpt-4\.1|^gpt-4o$/, anthropic:/sonnet/, gemini:/flash/, openrouter:/openai\/gpt|anthropic\/claude.*sonnet/, groq:/llama-3\.3-70b|llama/, mistral:/mistral-large|mistral-medium/, deepseek:/deepseek-chat/}[id];
  return (pref && models.find(m => pref.test(m.id))) || models[0];
}
function vComposioKey(){
  keyForm({
    title: 'Composio', sub: 'One key connects Atlas to Gmail, Calendar, Slack, Notion, GitHub and 250+ apps.',
    picker: '', hint: 'Your Composio API key', value: S.composio ? S.composio.key : '', keyUrl: 'https://platform.composio.dev',
    onVerify: async key => {
      const userId = (S.composio && S.composio.userId) || ('atlas-' + uid());
      const r = await composioSession(key, userId);
      if (r.status >= 300 || !r.data || !r.data.session_id) return {ok:false, err: errMsg(r, 'Composio')};
      S.composio = {key, userId, sessionId: r.data.session_id}; cx.tools = null; S.useTools = true; saveNow();
      return {ok:true, okText:'Composio connected · apps ready', after: () => { back(); }};
    },
    onRemove: S.composio ? () => { S.composio = null; cx.tools = null; saveNow(); back(); } : null,
  });
}


