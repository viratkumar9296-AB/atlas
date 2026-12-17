/* ---------- built-in agent tools ---------- */
const SKILLS = window.ATLAS_SKILLS || [];   // [{id,name,desc,body,builtin:true}]
function allSkills(){ return SKILLS.concat(S.userSkills || []); }
function skillOn(id){ const sk = allSkills().find(x => x.id === id); if (!sk) return false; return id in S.skillsOn ? S.skillsOn[id] : sk.on !== false; }
function enabledSkills(){ return allSkills().filter(x => skillOn(x.id)); }

const NATIVE = {
  web_search: {description:'Search the web for current information. Returns titles, links and snippets. Use fetch_url to read a result.',
    params:{type:'object', properties:{query:{type:'string', description:'Search query'}, max_results:{type:'integer', description:'1-10, default 6'}}, required:['query']}},
  fetch_url: {description:'Fetch a web page and return its readable text (truncated). Use after web_search or for any URL the user gives.',
    params:{type:'object', properties:{url:{type:'string'}}, required:['url']}},
  load_skill: {description:'Load the full instructions of a skill by its id. Do this before tasks the skill covers, and follow it.',
    params:{type:'object', properties:{id:{type:'string', description:'Skill id from the list in the system prompt'}}, required:['id']}},
  create_skill: {description:'Save a new reusable skill the user asked for. Write a complete, specific playbook in Markdown.',
    params:{type:'object', properties:{id:{type:'string', description:'short-kebab-case id'}, name:{type:'string'}, description:{type:'string', description:'One sentence: what it does and when to use it'}, body:{type:'string', description:'Full Markdown instructions'}}, required:['id','name','description','body']}},
  render_video: {description:'Render an MP4 video on the phone from canvas scene code and show it in chat. Load skill atlas-video first for the exact contract.',
    params:{type:'object', properties:{title:{type:'string'}, width:{type:'integer', description:'e.g. 1080'}, height:{type:'integer', description:'e.g. 1920 vertical or 1080 square or 1920x1080 landscape'}, fps:{type:'integer', description:'24-60, default 30'}, duration:{type:'number', description:'seconds, max 90'},
      images:{type:'object', description:'Optional map of name -> image URL to preload; available as f.img.name'}, code:{type:'string', description:'Body of function scene(ctx, f) — see atlas-video skill'}}, required:['title','width','height','duration','code']}},
  build_website: {description:'Build a website from files and show a live preview in chat. Provide complete file contents. index.html is required; other .css/.js files are inlined into the preview.',
    params:{type:'object', properties:{title:{type:'string'}, files:{type:'object', description:'Map of filename -> full file content, e.g. {"index.html":"...","style.css":"...","app.js":"..."}'}}, required:['title','files']}},
  browser: {description:'Your own web browser (real Chrome engine, runs JavaScript). open a URL, read the page, click an element by its index, type into a field, scroll, or go back. Each result gives the page text and a numbered list of interactive elements. Never type passwords, card numbers, OTPs or other secrets.',
    params:{type:'object', properties:{action:{type:'string', enum:['open','read','click','type','scroll','back']}, url:{type:'string', description:'for open'}, index:{type:'integer', description:'element number for click/type'}, text:{type:'string', description:'for type'}, submit:{type:'boolean', description:'for type: press Enter / submit the form after typing'}, direction:{type:'string', enum:['down','up'], description:'for scroll'}}, required:['action']}},
  make_presentation: {description:'Create a real PowerPoint (.pptx) with a preview in chat. Load skill atlas-deck first for the slide spec.',
    params:{type:'object', properties:{title:{type:'string'}, theme:{type:'object', description:'{bg, ink, muted, accent, font} hex colours without # and a font name'}, slides:{type:'array', items:{type:'object'}, description:'Slide objects per the atlas-deck skill'}}, required:['title','slides']}},
};
function nativeTools(){
  return Object.keys(NATIVE).filter(k => (S.web || !/^(web_search|fetch_url)$/.test(k))).map(k => ({slug:k, description:NATIVE[k].description, input_parameters:NATIVE[k].params}));
}

/* web */
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Mobile Safari/537.36';
async function webSearch(q, n){
  n = Math.max(1, Math.min(10, n || 6));
  if (S.tavily){
    const r = await jreq('POST', 'https://api.tavily.com/search', {}, {api_key:S.tavily, query:q, max_results:n, search_depth:'advanced'});
    if (r.status === 200 && r.data) return {ok:true, results:(r.data.results||[]).map(x => ({title:x.title, url:x.url, snippet:(x.content||'').slice(0,400)}))};
  }
  const r = await http('POST', 'https://html.duckduckgo.com/html/', {'Content-Type':'application/x-www-form-urlencoded', 'User-Agent':UA, 'Accept':'text/html'}, 'q=' + encodeURIComponent(q) + '&kl=wt-wt');
  if (r.status !== 200) return {ok:false, error: 'Search failed (' + r.status + ')'};
  const doc = new DOMParser().parseFromString(r.text, 'text/html');
  const out = [];
  doc.querySelectorAll('.result').forEach(el => {
    if (out.length >= n) return;
    const a = el.querySelector('a.result__a'); if (!a) return;
    let href = a.getAttribute('href') || '';
    const m = href.match(/[?&]uddg=([^&]+)/); if (m) href = decodeURIComponent(m[1]);
    if (href.startsWith('//')) href = 'https:' + href;
    if (/duckduckgo\.com\/y\.js/.test(href)) return; // ads
    const sn = el.querySelector('.result__snippet');
    out.push({title: a.textContent.trim(), url: href, snippet: sn ? sn.textContent.trim() : ''});
  });
  if (!out.length) return {ok:false, error:'No results'};
  return {ok:true, results: out};
}
async function fetchUrl(url){
  if (!/^https?:\/\//.test(url)) url = 'https://' + url;
  const r = await http('GET', url, {'User-Agent':UA, 'Accept':'text/html,application/json,text/plain;q=0.9,*/*;q=0.5'});
  if (r.status === 0) return {ok:false, error:'Could not reach ' + url};
  if (r.status >= 400) return {ok:false, error:'HTTP ' + r.status + ' for ' + url};
  let text = r.text || '';
  if (/<html|<body|<div|<p[\s>]/i.test(text.slice(0, 3000))){
    const doc = new DOMParser().parseFromString(text, 'text/html');
    doc.querySelectorAll('script,style,noscript,svg,nav,footer,header,form,iframe,aside').forEach(e => e.remove());
    const title = (doc.querySelector('title') || {}).textContent || '';
    const main = doc.querySelector('article') || doc.querySelector('main') || doc.body;
    const parts = []; (main ? main.querySelectorAll('h1,h2,h3,h4,p,li,td,th,pre,blockquote') : []).forEach(e => { const t = e.textContent.replace(/\s+/g,' ').trim(); if (t) parts.push(/^H/.test(e.tagName) ? '## ' + t : t); });
    text = (title ? '# ' + title.trim() + '\n' : '') + (parts.length ? parts.join('\n') : (main ? main.textContent.replace(/\s+/g,' ') : ''));
  }
  return {ok:true, url, text: text.slice(0, 14000) + (text.length > 14000 ? '\n…[truncated]' : '')};
}

/* skills from GitHub / text */
function parseSkill(md, fallbackId){
  let name = '', desc = '', body = md;
  const fm = md.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (fm){
    body = md.slice(fm[0].length);
    const nm = fm[1].match(/^name:\s*["']?(.+?)["']?\s*$/m); if (nm) name = nm[1].trim();
    const ds = fm[1].match(/^description:\s*(>-?|\|)?\s*([\s\S]*?)(?=\n[a-z_-]+:|$)/m); if (ds) desc = ds[2].replace(/\s+/g,' ').replace(/^["']|["']$/g,'').trim();
  }
  if (!name){ const h = body.match(/^#\s+(.+)$/m); name = h ? h[1].trim() : fallbackId; }
  const id = (name || fallbackId || 'skill').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40) || 'skill-' + uid();
  if (!desc) desc = (body.replace(/[#>*`\-]/g,' ').replace(/\s+/g,' ').trim()).slice(0, 160);
  return {id, name, desc: desc.slice(0, 300), body: body.slice(0, 60000)};
}
async function importSkillFromUrl(url){
  url = url.trim();
  let raw = url;
  const gh = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/#?]+)(?:\/(?:blob|tree)\/([^/]+)\/(.*))?/);
  if (gh){
    const [, owner, repo0, branch, path] = gh; const repo = repo0.replace(/\.git$/, '');
    if (path && /\.md$/i.test(path)) raw = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
    else {
      const t = await jreq('GET', `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch || 'HEAD'}?recursive=1`, {'User-Agent':'Atlas'});
      if (t.status !== 200 || !t.data || !t.data.tree) return {err:'Couldn’t read that GitHub repo (' + t.status + ').'};
      const files = t.data.tree.map(x => x.path).filter(p => /(^|\/)SKILL\.md$/i.test(p) && (!path || p.startsWith(path)));
      if (!files.length) return {err:'No SKILL.md found in that repo.'};
      const out = [];
      for (const f of files.slice(0, 12)){
        const r = await http('GET', `https://raw.githubusercontent.com/${owner}/${repo}/${branch || 'HEAD'}/${f}`, {'User-Agent':'Atlas'});
        if (r.status === 200) out.push(Object.assign(parseSkill(r.text, f.split('/').slice(-2)[0]), {source: `github.com/${owner}/${repo}`}));
      }
      return out.length ? {skills: out} : {err:'Couldn’t download the skill files.'};
    }
  }
  const r = await http('GET', raw, {'User-Agent':'Atlas'});
  if (r.status !== 200) return {err:'Couldn’t download (' + r.status + ').'};
  return {skills:[Object.assign(parseSkill(r.text, raw.split('/').slice(-2)[0]), {source: raw.replace(/^https?:\/\//,'').slice(0,60)})]};
}
function addUserSkill(sk){
  S.userSkills = (S.userSkills || []).filter(x => x.id !== sk.id);
  if (SKILLS.some(x => x.id === sk.id)) sk.id = sk.id + '-custom';
  S.userSkills.push(Object.assign({created: Date.now()}, sk)); S.skillsOn[sk.id] = true; saveNow();
}

/* artifacts (IndexedDB — videos, sites, decks are too big for localStorage) */
let idb;
function db(){ return idb || (idb = new Promise((res, rej) => { const r = indexedDB.open('atlas', 1); r.onupgradeneeded = () => r.result.createObjectStore('art'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
async function artPut(id, val){ const d = await db(); return new Promise((res, rej) => { const t = d.transaction('art', 'readwrite'); t.objectStore('art').put(val, id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function artGet(id){ const d = await db(); return new Promise(res => { const q = d.transaction('art').objectStore('art').get(id); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); }
async function artDel(id){ try { const d = await db(); d.transaction('art', 'readwrite').objectStore('art').delete(id); } catch(e){} }

function blobToB64(blob){ return new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(blob); }); }
async function saveBlob(name, blob, mime, share){
  if (window.AtlasNative && AtlasNative.saveFile){
    const b64 = await blobToB64(blob);
    const ok = share ? AtlasNative.shareFile(name, mime, b64) : AtlasNative.saveFile(name, mime, b64);
    toast(share ? 'Opening share…' : (ok ? 'Saved to Downloads/Atlas' : 'Couldn’t save the file'));
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

/* agent browser: a hidden native WebView, no bridge inside it, http(s) only */
const hasBrowser = () => !!(window.AtlasNative && AtlasNative.browserEval);
const SNAP = `(function(){var out=[],i=0;document.querySelectorAll('[data-atlas-i]').forEach(function(e){e.removeAttribute('data-atlas-i')});
document.querySelectorAll('a[href],button,input,textarea,select,[role=button],[role=link],[onclick]').forEach(function(e){if(i>=90)return;var r=e.getBoundingClientRect();if(!r.width||!r.height)return;var st=getComputedStyle(e);if(st.visibility=='hidden'||st.display=='none')return;if(e.type=='hidden')return;e.setAttribute('data-atlas-i',i);
var t=(e.innerText||e.value||e.getAttribute('aria-label')||e.placeholder||e.name||e.title||e.alt||'').trim().replace(/\\s+/g,' ').slice(0,80);out.push(i+' '+e.tagName.toLowerCase()+(e.type&&e.tagName!='BUTTON'?'['+e.type+']':'')+' "'+t+'"'+(e.href?' -> '+String(e.href).slice(0,100):''));i++;});
return JSON.stringify({url:location.href,title:document.title,text:(document.body?document.body.innerText:'').replace(/\\n{3,}/g,'\\n\\n').slice(0,8000),elements:out.join('\\n')});})()`;
function bEval(js){ return new Promise(res => { const id = ++reqN; pending[id] = r => { let v = r.text; try { v = JSON.parse(v); } catch(e){} res(v); }; AtlasNative.browserEval(id, js); }); }
async function bWait(ms){ await new Promise(r => setTimeout(r, ms)); const t0 = Date.now(); while (AtlasNative.browserLoading() && Date.now() - t0 < 20000) await new Promise(r => setTimeout(r, 300)); await new Promise(r => setTimeout(r, 600)); }
async function bSnap(){ const v = await bEval(SNAP); try { const d = typeof v === 'string' ? JSON.parse(v) : v; return 'URL: ' + d.url + '\nTITLE: ' + d.title + '\n\nTEXT:\n' + d.text + '\n\nELEMENTS (index tag "label"):\n' + d.elements; } catch(e){ return 'Page not readable yet. Try read again.'; } }
const RISKY = /buy|pay|order|checkout|purchase|submit|send|delete|remove|confirm|post|publish|sign ?up|register|subscribe|book|transfer|place/i;
let bLast = '';
function browserNeedsOk(a){ if (a.action === 'type') return true; if (a.action === 'click'){ const line = bLast.split('\n').find(l => l.startsWith(a.index + ' ')) || ''; return /button|input\[submit\]/.test(line) && RISKY.test(line); } return false; }
function browserApproval(a){ if (a.action === 'type') return {title:'Type in a web page?', detail:'Field #' + a.index + ': ' + String(a.text||'').slice(0,300) + (a.submit ? '\n\nThen submit.' : '')}; const line = bLast.split('\n').find(l => l.startsWith(a.index + ' ')) || ('element ' + a.index); return {title:'Click on a web page?', detail: line}; }
async function runBrowser(a){
  if (!hasBrowser()){
    if (a.action === 'open' || a.action === 'read'){ const r = await fetchUrl(String(a.url || '')); return {ok:r.ok, out: r.ok ? r.text : r.error}; }
    return {ok:false, out:'The browser only works in the Android app. Use fetch_url.'};
  }
  const n = parseInt(a.index, 10);
  switch (a.action){
    case 'open': { const u = String(a.url||''); if (!/^https?:\/\//.test(u)) return {ok:false, out:'URL must start with http(s)://'}; AtlasNative.browserOpen(u); await bWait(800); break; }
    case 'read': break;
    case 'back': AtlasNative.browserBack(); await bWait(600); break;
    case 'scroll': await bEval('window.scrollBy(0,' + (a.direction === 'up' ? -1 : 1) + '*innerHeight*0.85);1'); await bWait(300); break;
    case 'click': { const r = await bEval(`(function(){var e=document.querySelector('[data-atlas-i="${n}"]');if(!e)return 'missing';e.scrollIntoView({block:'center'});e.click();return 'ok'})()`); if (r !== 'ok') return {ok:false, out:'Element ' + n + ' not found. Call read to refresh the list.'}; await bWait(900); break; }
    case 'type': { const r = await bEval(`(function(){var e=document.querySelector('[data-atlas-i="${n}"]');if(!e)return 'missing';if(e.type=='password'||/card|cvv|cvc|otp|pin/i.test((e.name||'')+(e.id||'')+(e.autocomplete||'')))return 'blocked';e.focus();var p=e.tagName=='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;var d=Object.getOwnPropertyDescriptor(p,'value');if(d&&d.set)d.set.call(e,${JSON.stringify(String(a.text||''))});else e.value=${JSON.stringify(String(a.text||''))};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));${a.submit ? "if(e.form){if(e.form.requestSubmit)e.form.requestSubmit();else e.form.submit();}else{e.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,bubbles:true}));}" : ''}return 'ok'})()`);
      if (r === 'blocked') return {ok:false, out:'That looks like a password, card or OTP field. Atlas never types secrets; ask the user to do this step.'};
      if (r !== 'ok') return {ok:false, out:'Element ' + n + ' not found. Call read to refresh the list.'}; await bWait(a.submit ? 900 : 200); break; }
    default: return {ok:false, out:'Unknown action'};
  }
  bLast = await bSnap();
  return {ok:true, out: bLast};
}
function notifyNative(t, b){ try { if (window.AtlasNative && AtlasNative.notify) AtlasNative.notify(t, b || ''); } catch(e){} }

/* dispatcher */
async function runNative(call, m, redraw, run){
  const a = call.args || {};
  try {
    switch (call.name){
      case 'web_search': { const r = await webSearch(String(a.query||''), a.max_results); return {ok:r.ok, out: JSON.stringify(r)}; }
      case 'fetch_url': { const r = await fetchUrl(String(a.url||'')); return {ok:r.ok, out: r.ok ? r.text : r.error}; }
      case 'load_skill': {
        const id = String(a.id||'').trim(); const sk = allSkills().find(x => x.id === id || x.name.toLowerCase() === id.toLowerCase());
        if (!sk) return {ok:false, out:'No skill "' + id + '". Available: ' + enabledSkills().map(x => x.id).join(', ')};
        return {ok:true, out: '# Skill: ' + sk.name + '\n' + sk.body};
      }
      case 'create_skill': {
        if (!a.body || !a.name) return {ok:false, out:'name and body are required'};
        const sk = {id: String(a.id || a.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40), name:String(a.name), desc:String(a.description||'').slice(0,300), body:String(a.body), source:'Made in chat'};
        addUserSkill(sk); (m.artifacts = m.artifacts || []).push({type:'skill', id: sk.id, title: sk.name});
        return {ok:true, out:'Saved skill "' + sk.id + '". It is enabled and can be loaded with load_skill.'};
      }
      case 'render_video': return await toolRenderVideo(a, m, redraw, run);
      case 'build_website': return await toolBuildSite(a, m);
      case 'make_presentation': return await toolMakeDeck(a, m);
      case 'browser': return await runBrowser(a);
    }
  } catch(e){ return {ok:false, out:'Tool error: ' + (e && e.message || e)}; }
  return {ok:false, out:'Unknown tool'};
}
