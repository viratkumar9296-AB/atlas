/* ---------- Atlas connectors: app-provided OAuth, the phone calls each app's API directly ---------- */
const AUTHW = (window.ATLAS_CFG && ATLAS_CFG.authWorker || '').replace(/\/$/, '');
const TRELLO_KEY = window.ATLAS_CFG && ATLAS_CFG.trelloKey || '';
const G = 'https://www.googleapis.com/auth/';
// via: 'google' (in-app PKCE) or a worker provider id. tool: what the model sees.
const CONN = [
  {id:'gmail', name:'Gmail', icon:'gmail', color:'EA4335', via:'google', scopes:[G+'gmail.modify', G+'gmail.send'], base:'https://gmail.googleapis.com/gmail/v1/users/me',
   doc:'GET /messages?q=<gmail search>&maxResults=10 · GET /messages/{id}?format=full (bodies are decoded for you) · GET /threads/{id} · POST /messages/{id}/modify {addLabelIds,removeLabelIds} · GET /labels. To send or draft email use the gmail_send tool.'},
  {id:'googlecalendar', name:'Calendar', icon:'googlecalendar', color:'4285F4', via:'google', scopes:[G+'calendar'], base:'https://www.googleapis.com/calendar/v3',
   doc:'GET /users/me/calendarList · GET /calendars/primary/events?timeMin=ISO&timeMax=ISO&singleEvents=true&orderBy=startTime · POST /calendars/primary/events {summary,start:{dateTime,timeZone},end:{...},attendees:[{email}],location,description} · PATCH/DELETE /calendars/primary/events/{id}'},
  {id:'googledrive', name:'Drive', icon:'googledrive', color:'1FA463', via:'google', scopes:[G+'drive'], base:'https://www.googleapis.com/drive/v3',
   doc:'GET /files?q=<drive query>&fields=files(id,name,mimeType,modifiedTime,webViewLink)&pageSize=20 · GET /files/{id}/export?mimeType=text/plain (Google Docs) · GET /files/{id}?alt=media (text files) · POST /files {name,mimeType,parents} · PATCH /files/{id} · DELETE /files/{id} · POST /files/{id}/permissions {role,type,emailAddress}'},
  {id:'googlesheets', name:'Sheets', icon:'googlesheets', color:'34A853', via:'google', scopes:[G+'spreadsheets', G+'drive'], base:'https://sheets.googleapis.com/v4',
   doc:'POST /spreadsheets {properties:{title}} · GET /spreadsheets/{id} · GET /spreadsheets/{id}/values/{A1range} · PUT /spreadsheets/{id}/values/{range}?valueInputOption=USER_ENTERED {values:[[...]]} · POST /spreadsheets/{id}/values/{range}:append?valueInputOption=USER_ENTERED {values} · find sheets with the Drive connector (mimeType=application/vnd.google-apps.spreadsheet)'},
  {id:'googledocs', name:'Docs', icon:'googledocs', color:'4285F4', via:'google', scopes:[G+'documents', G+'drive'], base:'https://docs.googleapis.com/v1',
   doc:'POST /documents {title} · GET /documents/{id} · POST /documents/{id}:batchUpdate {requests:[{insertText:{location:{index:1},text}}]} · to read plain text prefer Drive export'},
  {id:'youtube', name:'YouTube', icon:'youtube', color:'FF0000', via:'google', scopes:[G+'youtube'], base:'https://www.googleapis.com/youtube/v3',
   doc:'GET /search?part=snippet&q=..&type=video&maxResults=10 · GET /videos?part=snippet,statistics&id=.. · GET /channels?part=snippet,statistics&mine=true · GET /playlists?part=snippet&mine=true · POST /playlistItems?part=snippet {snippet:{playlistId,resourceId:{kind:"youtube#video",videoId}}}'},
  {id:'github', name:'GitHub', icon:'github', color:'181717', via:'github', base:'https://api.github.com',
   doc:'GET /user · GET /user/repos?sort=updated · GET /repos/{o}/{r}/issues · POST /repos/{o}/{r}/issues {title,body} · GET /repos/{o}/{r}/contents/{path} · PUT /repos/{o}/{r}/contents/{path} {message,content(base64),sha?} · GET /search/code?q=.. · POST /user/repos {name,private}'},
  {id:'vercel', name:'Vercel', icon:'vercel', color:'000000', via:'vercel', base:'https://api.vercel.com',
   doc:'GET /v2/user · GET /v9/projects · GET /v6/deployments?limit=10 · GET /v13/deployments/{id} · POST /v13/deployments {name,files:[{file,data}],projectSettings:{framework:null},target:"production"} (deploy a static site) · GET /v9/projects/{id}/env · GET /v5/domains'},
  {id:'notion', name:'Notion', icon:'notion', color:'151515', via:'notion', base:'https://api.notion.com/v1', headers:{'Notion-Version':'2022-06-28'},
   doc:'POST /search {query,filter:{property:"object",value:"page"}} · GET /pages/{id} · GET /blocks/{id}/children · PATCH /blocks/{id}/children {children:[...]} · POST /pages {parent:{page_id},properties:{title:{title:[{text:{content}}]}},children} · POST /databases/{id}/query'},
  {id:'slack', name:'Slack', icon:'slack', color:'4A154B', via:'slack', base:'https://slack.com/api',
   doc:'Web API methods: GET /conversations.list?types=public_channel,private_channel,im · GET /conversations.history?channel=ID&limit=20 · GET /search.messages?query=.. · GET /users.list · POST /chat.postMessage {channel,text}. Responses have ok:true/false.'},
  {id:'linear', name:'Linear', icon:'linear', color:'5E6AD2', via:'linear', base:'https://api.linear.app/graphql',
   doc:'GraphQL only: method POST, path "", body {query, variables}. e.g. { viewer { assignedIssues(first:10){ nodes{ identifier title state{name} } } } } · mutation issueCreate(input:{teamId,title,description}) · teams{nodes{id name}}'},
  {id:'spotify', name:'Spotify', icon:'spotify', color:'1DB954', via:'spotify', base:'https://api.spotify.com/v1',
   doc:'GET /me · GET /me/player/currently-playing · PUT /me/player/play {uris?} · PUT /me/player/pause · POST /me/player/next · GET /search?q=..&type=track,artist,playlist&limit=10 · GET /me/top/tracks · POST /users/{uid}/playlists {name} · POST /playlists/{id}/tracks {uris}'},
  {id:'dropbox', name:'Dropbox', icon:'dropbox', color:'0061FF', via:'dropbox', base:'https://api.dropboxapi.com/2',
   doc:'All POST with JSON: /files/list_folder {path:""} · /files/search_v2 {query} · /files/get_metadata {path} · /files/create_folder_v2 {path} · /files/delete_v2 {path} · /sharing/create_shared_link_with_settings {path}'},
  {id:'todoist', name:'Todoist', icon:'todoist', color:'E44332', via:'todoist', base:'https://api.todoist.com/api/v1',
   doc:'GET /tasks · GET /tasks/filter?query=today · POST /tasks {content,due_string,priority,project_id} · POST /tasks/{id}/close · GET /projects · POST /projects {name}'},
  {id:'outlook', name:'Outlook', icon:'microsoftoutlook', color:'0078D4', via:'microsoft', base:'https://graph.microsoft.com/v1.0',
   doc:'GET /me/messages?$top=10&$select=subject,from,receivedDateTime,bodyPreview · GET /me/messages?$search="..." · POST /me/sendMail {message:{subject,body:{contentType:"Text",content},toRecipients:[{emailAddress:{address}}]}} · GET /me/calendarview?startDateTime=..&endDateTime=.. · POST /me/events'},
  {id:'onedrive', name:'OneDrive', icon:'microsoftonedrive', color:'0078D4', via:'microsoft', base:'https://graph.microsoft.com/v1.0',
   doc:'GET /me/drive/root/children · GET /me/drive/root/search(q=\'..\') · GET /me/drive/items/{id} · GET /me/drive/items/{id}/content · PUT /me/drive/root:/{path}:/content (text body) · POST /me/drive/items/{id}/createLink {type:"view"}'},
  {id:'teams', name:'Teams', icon:'microsoftteams', color:'6264A7', via:'microsoft', base:'https://graph.microsoft.com/v1.0',
   doc:'GET /me/joinedTeams · GET /teams/{id}/channels · GET /me/chats?$expand=members · GET /chats/{id}/messages?$top=20 · POST /chats/{id}/messages {body:{content}} · POST /teams/{id}/channels/{cid}/messages {body:{content}}'},
  {id:'figma', name:'Figma', icon:'figma', color:'F24E1E', via:'figma', base:'https://api.figma.com/v1',
   doc:'GET /me · GET /files/{key}?depth=2 · GET /files/{key}/comments · POST /files/{key}/comments {message} · GET /images/{key}?ids=..&format=png · file key is in the figma.com/file|design/{key}/ URL'},
  {id:'airtable', name:'Airtable', icon:'airtable', color:'18BFFF', via:'airtable', base:'https://api.airtable.com/v0',
   doc:'GET /meta/bases · GET /meta/bases/{baseId}/tables · GET /{baseId}/{table}?maxRecords=20 · POST /{baseId}/{table} {records:[{fields}]} · PATCH /{baseId}/{table} {records:[{id,fields}]}'},
  {id:'trello', name:'Trello', icon:'trello', color:'0052CC', via:'trello', base:'https://api.trello.com/1',
   doc:'GET /members/me/boards · GET /boards/{id}/lists · GET /lists/{id}/cards · POST /cards?idList=..&name=..&desc=.. · PUT /cards/{id}?idList=.. (move) · GET /search?query=..'},
  {id:'discord', name:'Discord', icon:'discord', color:'5865F2', via:'discord', base:'https://discord.com/api/v10',
   doc:'User scope is read-only: GET /users/@me · GET /users/@me/guilds'},
  {id:'supabase', name:'Supabase', icon:'supabase', color:'3FCF8E', via:'supabase', base:'https://api.supabase.com/v1',
   doc:'GET /projects · GET /projects/{ref}/api-keys · POST /projects/{ref}/database/query {query:"select ..."} (SQL; ask before writes) · GET /organizations'},
];
const connById = id => CONN.find(c => c.id === id);
S.conns = S.conns || {};      // provider -> {access, refresh, exp, at, label}
S.gconn = S.gconn || null;    // google connector token: {access, refresh, exp, scopes:[]}
const avail = c => c.via === 'google' ? !!GCLIENT : !!AUTHW && (S.wprov || []).includes(c.via);
/* which providers the auth server has keys for; new ones light up without an app update */
async function connRefreshProviders(){ if (!AUTHW) return; try { const r = await jreq('GET', AUTHW + '/', {}); if (r && r.data && Array.isArray(r.data.providers)){ S.wprov = r.data.providers; save(); if ($('#cgrid')) vApps(); } } catch(e){} }
setTimeout(connRefreshProviders, 1500);
const connected = c => c.via === 'google' ? !!(S.gconn && c.scopes.every(s => S.gconn.scopes.includes(s))) : !!S.conns[c.via];

/* ---- connect ---- */
let connWaiter = null;
async function connStart(c){
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const state = 'c' + b64url(crypto.getRandomValues(new Uint8Array(16)));
  localStorage.setItem('atlas.cpkce', JSON.stringify({verifier, state, id:c.id, via:c.via, at:Date.now()}));
  if (c.via === 'google'){
    const want = [...new Set(['openid','email','profile'].concat(S.gconn ? S.gconn.scopes : [], c.scopes))];
    openUrl('https://accounts.google.com/o/oauth2/v2/auth?' + form({client_id:GCLIENT, redirect_uri:GREDIRECT, response_type:'code', scope:want.join(' '), code_challenge:challenge, code_challenge_method:'S256', state, prompt:'consent', access_type:'offline', include_granted_scopes:'true', login_hint: S.user ? S.user.email : ''}));
  } else {
    if (!AUTHW) return {err:'Connectors aren’t configured in this build.'};
    openUrl(AUTHW + '/start/' + c.via + '?' + form({state, challenge, app: GSCHEME}));
  }
  return new Promise(res => { connWaiter = res; setTimeout(() => { if (connWaiter === res){ connWaiter = null; res({err:'Timed out. Try again.'}); } }, 600000); });
}
async function connFinish(url){
  const done = r => { if (connWaiter){ connWaiter(r); connWaiter = null; } else { toast(r.ok ? 'App connected' : (r.err || 'Couldn’t connect')); if ($('#cgrid')) vApps(); } };
  try {
    const q = new URL(url.replace(GSCHEME + ':/', 'https://x/')).searchParams;
    const pk = JSON.parse(localStorage.getItem('atlas.cpkce') || '{}');
    if (q.get('error')) return done({err: /denied|cancel/i.test(q.get('error')) ? 'Cancelled.' : 'The app said: ' + q.get('error')});
    if (q.get('state') !== pk.state) return done({err:'That sign-in expired. Try again.'});
    localStorage.removeItem('atlas.cpkce');
    if (pk.via === 'google'){
      const r = await jreq('POST', 'https://oauth2.googleapis.com/token', {'Content-Type':'application/x-www-form-urlencoded'}, form({client_id:GCLIENT, code:q.get('code'), code_verifier:pk.verifier, grant_type:'authorization_code', redirect_uri:GREDIRECT}));
      if (r.status !== 200 || !r.data || !r.data.access_token) return done({err: errMsg(r, 'Google').body});
      S.gconn = {access:r.data.access_token, refresh: r.data.refresh_token || (S.gconn && S.gconn.refresh), exp: Date.now() + (r.data.expires_in - 60) * 1000, scopes: String(r.data.scope || '').split(' ')};
      const c = connById(pk.id); if (c && !connected(c)){ saveNow(); return done({err:'Google didn’t get every tick. Connect again and tick every box on Google’s screen.'}); }
    } else if (pk.via === 'trello'){
      if (!q.get('token')) return done({err:'Trello didn’t return a token.'});
      S.conns.trello = {access: q.get('token'), at: Date.now()};
    } else {
      const r = await jreq('POST', AUTHW + '/token', {}, {provider: pk.via, code: q.get('code'), verifier: pk.verifier});
      if (r.status !== 200 || !r.data || !r.data.access_token) return done({err: (r.data && r.data.error) || errMsg(r, 'Atlas auth').body});
      S.conns[pk.via] = {access:r.data.access_token, refresh:r.data.refresh_token, exp: r.data.expires_in ? Date.now() + (r.data.expires_in - 60) * 1000 : 0, at: Date.now(), label: r.data.extra && r.data.extra.workspace || ''};
    }
    saveNow(); done({ok:true});
  } catch(e){ done({err: String(e.message || e)}); }
}
function connDisconnect(c){
  if (c.via === 'google'){ const left = CONN.filter(x => x.via === 'google' && x.id !== c.id && connected(x)); if (!left.length) S.gconn = null; else S.gconn.scopes = S.gconn.scopes.filter(s => !c.scopes.includes(s) || left.some(x => x.scopes.includes(s))); }
  else delete S.conns[c.via];
  saveNow();
}
async function connToken(c){
  if (c.via === 'google'){
    const g = S.gconn; if (!g) return null;
    if (g.access && Date.now() < g.exp) return g.access;
    if (!g.refresh) return null;
    const r = await jreq('POST', 'https://oauth2.googleapis.com/token', {'Content-Type':'application/x-www-form-urlencoded'}, form({client_id:GCLIENT, grant_type:'refresh_token', refresh_token:g.refresh}));
    if (r.status !== 200 || !r.data) { if (r.status === 400) { S.gconn = null; saveNow(); } return null; }
    g.access = r.data.access_token; g.exp = Date.now() + (r.data.expires_in - 60) * 1000; save(); return g.access;
  }
  const t = S.conns[c.via]; if (!t) return null;
  if (!t.exp || Date.now() < t.exp) return t.access;
  if (!t.refresh) return t.access;
  const r = await jreq('POST', AUTHW + '/refresh', {}, {provider: c.via, refresh_token: t.refresh});
  if (r.status !== 200 || !r.data || !r.data.access_token){ if (r.status === 400){ delete S.conns[c.via]; saveNow(); } return null; }
  t.access = r.data.access_token; if (r.data.refresh_token) t.refresh = r.data.refresh_token; t.exp = r.data.expires_in ? Date.now() + (r.data.expires_in - 60) * 1000 : 0; save(); return t.access;
}

/* ---- tools for the model ---- */
const READ_POST = /search|query|list|get_metadata|get_|filter|lookup|batchGet|graphql$/i;
function connIsWrite(c, a){
  const m = String(a.method || 'GET').toUpperCase();
  if (m === 'GET' || m === 'HEAD') return false;
  if (c.id === 'linear') return /^\s*mutation/i.test(String(a.body && a.body.query || ''));
  if (c.id === 'supabase' && /database\/query/.test(a.path||'')) return !/^\s*(select|with|show|explain)\b/i.test(String(a.body && a.body.query || ''));
  if (m === 'POST' && READ_POST.test(String(a.path||''))) return !/create|delete|send|post|share|upload|move|copy/i.test(String(a.path||''));
  return true;
}
function connTools(){
  if (!S.useTools) return [];
  const out = typedTools();
  CONN.filter(connected).forEach(c => {
    const hasTyped = Object.keys(TYPED).some(k => TYPED[k].app === c.id);
    out.push({slug: c.id + '_api', description: `${hasTyped ? 'Advanced: for anything the ' + c.name + ' tools above can’t do. ' : ''}Call the ${c.name} REST API as the user (already signed in). Base: ${c.base}. Useful: ${c.doc}`,
      input_parameters:{type:'object', properties:{method:{type:'string', enum:['GET','POST','PUT','PATCH','DELETE']}, path:{type:'string', description:'Path after the base, e.g. /messages?q=is:unread'}, query:{type:'object', description:'Optional query params'}, body:{type:'object', description:'JSON body for POST/PUT/PATCH'}}, required:['method','path']}});
  });
  if (connected(connById('gmail'))) out.push({slug:'gmail_send', description:'Send an email (or save a draft) from the user’s Gmail. Plain text body.', input_parameters:{type:'object', properties:{to:{type:'string', description:'comma separated'}, cc:{type:'string'}, subject:{type:'string'}, body:{type:'string'}, draft:{type:'boolean', description:'true to save as draft instead of sending'}, reply_to_message_id:{type:'string', description:'Gmail message id when replying'}}, required:['to','subject','body']}});
  const off = CONN.filter(c => !connected(c) && avail(c));
  if (off.length) out.push({slug:'connect_app', description:'Ask the user to connect an app that is not connected yet. Shows a Connect button in chat. Apps: ' + off.map(c => c.id).join(', '), input_parameters:{type:'object', properties:{app:{type:'string'}}, required:['app']}});
  return out;
}
const isConnTool = n => /_api$/.test(n) && !!connById(n.replace(/_api$/, '')) || n === 'gmail_send' || n === 'connect_app' || !!TYPED[n];
function connNeedsOk(call){
  if (call.name === 'gmail_send') return !call.args.draft;
  if (call.name === 'connect_app') return false;
  if (TYPED[call.name]) return TYPED[call.name].write;
  const c = connById(call.name.replace(/_api$/, '')); return !!c && connIsWrite(c, call.args || {});
}
function connApproval(call){
  const a = call.args || {};
  if (TYPED[call.name]) return typedApproval(call.name, a);
  if (call.name === 'gmail_send') return {title:'Send email to ' + a.to + '?', detail:'Subject: ' + (a.subject||'') + (a.cc ? '\nCc: ' + a.cc : '') + '\n\n' + String(a.body||'').slice(0, 900)};
  const c = connById(call.name.replace(/_api$/, ''));
  return {title: c.name + ' · ' + (a.method||'') + ' ' + String(a.path||'').split('?')[0], detail: a.body ? JSON.stringify(a.body, null, 1).slice(0, 1100) : 'No details'};
}
function b64urlStr(s){ return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function decB64url(s){ try { return decodeURIComponent(escape(atob(String(s).replace(/-/g,'+').replace(/_/g,'/')))); } catch(e){ return ''; } }
function gmailFlatten(msg){
  if (!msg || !msg.payload) return msg;
  const hdr = {}; (msg.payload.headers||[]).forEach(h => { if (/^(from|to|cc|subject|date|reply-to|message-id)$/i.test(h.name)) hdr[h.name.toLowerCase()] = h.value; });
  let text = '', html = '';
  (function walk(p){ if (!p) return; if (p.mimeType === 'text/plain' && p.body && p.body.data) text += decB64url(p.body.data); else if (p.mimeType === 'text/html' && p.body && p.body.data) html += decB64url(p.body.data); (p.parts||[]).forEach(walk); })(msg.payload);
  if (!text && html) text = new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+\n/g,'\n').replace(/\n{3,}/g,'\n\n');
  return {id:msg.id, threadId:msg.threadId, labelIds:msg.labelIds, headers:hdr, snippet:msg.snippet, body: text.slice(0, 6000)};
}
async function connExec(call, m){
  const a = call.args || {};
  if (TYPED[call.name]) return typedExec(call.name, a);
  try {
    if (call.name === 'connect_app'){
      const c = connById(String(a.app||'').toLowerCase().replace(/[^a-z]/g,'')) || CONN.find(x => x.name.toLowerCase() === String(a.app||'').toLowerCase());
      if (!c) return {ok:false, out:'Unknown app. Available: ' + CONN.map(x => x.id).join(', ')};
      if (connected(c)) return {ok:true, out: c.name + ' is already connected. Use ' + c.id + '_api.'};
      (m.artifacts = m.artifacts || []).push({type:'connect', id:c.id, title:c.name});
      return {ok:true, out:'A Connect ' + c.name + ' button is shown to the user. Tell them to tap it, then ask you again. Stop here.'};
    }
    if (call.name === 'gmail_send'){
      const c = connById('gmail'), tok = await connToken(c); if (!tok) return {ok:false, out:'Gmail is disconnected. Use connect_app.'};
      let threadId, refs = '';
      if (a.reply_to_message_id){ const o = await jreq('GET', c.base + '/messages/' + a.reply_to_message_id + '?format=metadata&metadataHeaders=Message-ID', {Authorization:'Bearer ' + tok}); if (o.data){ threadId = o.data.threadId; const h = (o.data.payload.headers||[]).find(x => /message-id/i.test(x.name)); if (h) refs = h.value; } }
      const heads = ['To: ' + a.to, a.cc ? 'Cc: ' + a.cc : '', 'Subject: =?UTF-8?B?' + btoa(unescape(encodeURIComponent(a.subject||''))) + '?=', refs ? 'In-Reply-To: ' + refs : '', refs ? 'References: ' + refs : '', 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit'].filter(Boolean);
      const mime = heads.join('\r\n') + '\r\n\r\n' + String(a.body||'');
      const raw = b64urlStr(mime), msg = threadId ? {raw, threadId} : {raw};
      const r = await jreq('POST', c.base + (a.draft ? '/drafts' : '/messages/send'), {Authorization:'Bearer ' + tok}, a.draft ? {message: msg} : msg);
      if (r.status >= 300) return {ok:false, out: errMsg(r, 'Gmail').body};
      return {ok:true, out: a.draft ? 'Draft saved (id ' + (r.data && r.data.id) + ').' : 'Sent (id ' + (r.data && r.data.id) + ').'};
    }
    const c = connById(call.name.replace(/_api$/, ''));
    const tok = await connToken(c); if (!tok) return {ok:false, out: c.name + ' needs to be connected again. Call connect_app with app "' + c.id + '".'};
    let path = String(a.path || '');
    let url = /^https:\/\//.test(path) ? path : c.base + (path && !path.startsWith('/') ? '/' : '') + path;
    if (new URL(url).host !== new URL(c.base).host) return {ok:false, out:'Path must stay on ' + new URL(c.base).host};
    const qp = Object.assign({}, a.query || {}); if (c.id === 'trello'){ qp.key = TRELLO_KEY; qp.token = tok; }
    const qs = Object.keys(qp).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(typeof qp[k] === 'object' ? JSON.stringify(qp[k]) : qp[k])).join('&');
    if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    const h = Object.assign({}, c.headers || {}); if (c.id !== 'trello') h.Authorization = 'Bearer ' + tok;
    const method = String(a.method || 'GET').toUpperCase();
    let body = a.body;
    if (c.id === 'linear') { body = a.body || {}; }
    if (c.id === 'dropbox' && method === 'POST' && body == null) body = null;
    const r = await jreq(method, url, h, method === 'GET' || method === 'DELETE' ? undefined : (body == null ? (c.id === 'dropbox' ? 'null' : '{}') : body));
    let data = r.data;
    if (c.id === 'gmail' && data){ if (data.payload) data = gmailFlatten(data); else if (data.messages && data.messages[0] && data.messages[0].payload) data = Object.assign({}, data, {messages: data.messages.map(gmailFlatten)}); }
    if (r.status === 401){ return {ok:false, out: c.name + ' sign-in expired. Call connect_app with app "' + c.id + '".'}; }
    const txt = data != null ? JSON.stringify(compactJSON(data)) : r.text;
    const ok = r.status < 300 && !(c.id === 'slack' && data && data.ok === false);
    return {ok, out: (ok ? '' : hint(r, c) + '\n') + (txt.length > 14000 ? txt.slice(0, 14000) + '…[truncated, narrow your request]' : txt)};
  } catch(e){ return {ok:false, out:'Connector error: ' + (e && e.message || e)}; }
}

/* ---- Apps page ---- */
function connTile(c, size=48, inner=24){ return tile(c.icon, c.color, size, inner, c.name); }
function vApps(){
  const on = CONN.filter(connected), off = CONN.filter(c => !connected(c)).sort((a,b) => avail(b) - avail(a));
  page('Apps', 'Connect once. Atlas reads and acts in your apps, and asks before it sends or changes anything.', `
    ${on.length ? `<div class="kick sec">CONNECTED · ${on.length}</div><div class="card">${on.map(c => `<button class="krow" data-c="${c.id}">${connTile(c,40,20)}<div style="min-width:0"><div class="kn">${esc(c.name)}</div>${S.conns[c.via] && S.conns[c.via].label ? `<div class="ks">${esc(S.conns[c.via].label)}</div>` : ''}</div><span class="live"><i></i>Live</span></button>`).join('')}</div>` : ''}
    <div class="kick sec">${on.length ? 'MORE APPS' : 'APPS'}</div><div class="pgrid" id="cgrid">${off.map((c,i) => `<button class="ptile pop${avail(c)?'':' soon'}" style="--d:${i*30}ms" data-c="${c.id}">${connTile(c)}<span class="nm">${esc(c.name)}</span>${avail(c)?'':'<span class="mono faint" style="font-size:8px;letter-spacing:1.5px">SOON</span>'}</button>`).join('')}</div>
    <div class="note" style="margin-top:20px">${ic('lock',16,'#6B675C')}<span>Sign-ins stay on this phone. Atlas talks to each app directly — no Atlas server sees your data.</span></div>`);
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => connSheet(connById(b.dataset.c)));
}
function connSheet(c){
  const isOn = connected(c);
  const L = sheet(`<div class="sbody"><div style="display:flex;gap:14px;align-items:center">${connTile(c,60,30)}<div style="min-width:0"><h2 class="h2">${esc(c.name)}</h2><div class="faint" style="font-size:13px">${isOn ? 'Connected' : 'Not connected'}</div></div></div>
    <div class="note">${ic('lock',16,'#6B675C')}<span>${S.ask ? 'Atlas asks before sending, creating, editing or deleting anything in ' + esc(c.name) + '.' : 'Approvals are off. Turn them on in Settings to approve each action.'}</span></div>
    <div id="cres"></div>
    ${!isOn && avail(c) && c.via === 'google' ? `<div class="note" style="margin-top:16px">${ic('lock',16,'#6B675C')}<span>If Google says it hasn’t verified Atlas yet, tap <b>Advanced</b>, then <b>Go to Atlas</b>. Then tick every box Google shows.</span></div>` : ''}
    ${!isOn && !avail(c) ? `<div class="note" style="margin-top:16px"><span>${esc(c.name)} arrives in the next update.</span></div>` : isOn ? `<button class="ghost" id="cdis" style="display:block;width:100%;margin-top:20px;color:#B3261E">Disconnect</button>` : `<button class="cta block" id="ccon" style="margin-top:20px">Connect ${esc(c.name)}</button>`}</div>`);
  const el = L.el, res = $('#cres', el);
  if (isOn) $('#cdis', el).onclick = () => { connDisconnect(c); toast(c.name + ' disconnected'); L.close(); vApps(); };
  else if ($('#ccon', el)) $('#ccon', el).onclick = async () => {
    const b = $('#ccon', el); b.disabled = true; b.textContent = 'Waiting for ' + c.name + '…';
    const r = await connStart(c);
    b.disabled = false; b.textContent = 'Connect ' + c.name;
    if (r.err){ res.innerHTML = `<div class="verr"><b>Couldn’t connect</b>${esc(r.err)}</div>`; return; }
    toast(c.name + ' connected'); L.close(); vApps();
  };
}

/* ---- typed connector tools: what big agents do — small, precise tools with clean results ---- */
const GMAIL_LINK = id => 'https://mail.google.com/mail/u/0/#all/' + id;
const MIME = {doc:'application/vnd.google-apps.document', sheet:'application/vnd.google-apps.spreadsheet', slide:'application/vnd.google-apps.presentation', folder:'application/vnd.google-apps.folder', pdf:'application/pdf'};
const TYPED = {
  gmail_search: {app:'gmail', write:false, label:a=>'Gmail · searching ' + (a.query||'inbox'),
    description:'Search the user’s Gmail. Returns id, from, to, subject, date, snippet, unread, link for each message. Use Gmail search syntax: from:, to:, subject:, is:unread, newer_than:7d, after:2026/12/01, has:attachment, label:. Empty query = latest inbox.',
    params:{type:'object', properties:{query:{type:'string'}, max:{type:'integer', description:'1-25, default 10'}}}},
  gmail_read: {app:'gmail', write:false, label:a=>'Gmail · reading message',
    description:'Read one email fully (headers and plain-text body) by id from gmail_search. Set thread:true to read the whole conversation.',
    params:{type:'object', properties:{id:{type:'string'}, thread:{type:'boolean'}}, required:['id']}},
  calendar_events: {app:'googlecalendar', write:false, label:a=>'Calendar · checking events',
    description:'List events on the user’s primary calendar between two times (ISO 8601 with offset). Optional text query. Returns id, title, start, end, location, attendees, meet link, link.',
    params:{type:'object', properties:{from:{type:'string'}, to:{type:'string'}, query:{type:'string'}, max:{type:'integer'}}, required:['from','to']}},
  calendar_create_event: {app:'googlecalendar', write:true, label:a=>'Calendar · creating ' + (a.title||'event'),
    description:'Create an event on the primary calendar. Times are ISO 8601 with offset. attendees = emails. meet:true adds a Google Meet link. Invites are emailed to attendees.',
    params:{type:'object', properties:{title:{type:'string'}, start:{type:'string'}, end:{type:'string'}, attendees:{type:'array', items:{type:'string'}}, location:{type:'string'}, description:{type:'string'}, meet:{type:'boolean'}}, required:['title','start','end']}},
  drive_search: {app:'googledrive', write:false, label:a=>'Drive · searching ' + (a.query||''),
    description:'Find files in the user’s Google Drive by words in the name or content. type: doc, sheet, slide, pdf, folder (optional). Returns id, name, type, modified, link.',
    params:{type:'object', properties:{query:{type:'string'}, type:{type:'string', enum:['doc','sheet','slide','pdf','folder']}, max:{type:'integer'}}}},
  drive_read: {app:'googledrive', write:false, label:a=>'Drive · reading file',
    description:'Read the text of a Drive file by id (Docs as text, Sheets as CSV, Slides as text, plain text files).',
    params:{type:'object', properties:{id:{type:'string'}}, required:['id']}},
  sheets_read: {app:'googlesheets', write:false, label:a=>'Sheets · reading ' + (a.range||''),
    description:'Read cells from a Google Sheet. range in A1 notation (e.g. Sheet1!A1:F50). Without range, returns the sheet names and the first 50 rows of the first sheet.',
    params:{type:'object', properties:{spreadsheet_id:{type:'string'}, range:{type:'string'}}, required:['spreadsheet_id']}},
  sheets_write: {app:'googlesheets', write:true, label:a=>'Sheets · ' + (a.mode==='append'?'adding rows':'writing') ,
    description:'Write rows to a Google Sheet. mode "append" adds rows after the last row of range; "overwrite" replaces the range. values = array of rows. Create a new sheet with sheets_create.',
    params:{type:'object', properties:{spreadsheet_id:{type:'string'}, range:{type:'string'}, values:{type:'array', items:{type:'array', items:{}}}, mode:{type:'string', enum:['append','overwrite']}}, required:['spreadsheet_id','range','values']}},
  sheets_create: {app:'googlesheets', write:true, label:a=>'Sheets · creating ' + (a.title||''),
    description:'Create a new Google Sheet, optionally with header and rows. Returns id and link.',
    params:{type:'object', properties:{title:{type:'string'}, rows:{type:'array', items:{type:'array', items:{}}}}, required:['title']}},
  docs_create: {app:'googledocs', write:true, label:a=>'Docs · creating ' + (a.title||''),
    description:'Create a Google Doc with plain text content (use blank lines between paragraphs). Returns id and link.',
    params:{type:'object', properties:{title:{type:'string'}, text:{type:'string'}}, required:['title','text']}},
};
async function gcall(appId, method, url, body){
  const c = connById(appId), tok = await connToken(c);
  if (!tok) throw {need:c};
  const r = await jreq(method, /^https/.test(url) ? url : c.base + url, {Authorization:'Bearer ' + tok}, body);
  if (r.status === 401) throw {need:c};
  if (r.status >= 300) throw {http:r, c};
  return r.data;
}
const qstr = o => Object.keys(o).filter(k => o[k] != null && o[k] !== '').map(k => encodeURIComponent(k) + '=' + encodeURIComponent(o[k])).join('&');
function hint(r, c){
  const s = r.status, t = String(r.text||'').slice(0, 400);
  if (s === 403 && /insufficient|scope|permission/i.test(t)) return 'Atlas does not have permission for this in ' + c.name + '. Tell the user to open Apps → ' + c.name + ', disconnect, connect again and tick every box.';
  if (s === 403 && /has not been used|disabled/i.test(t)) return c.name + ' API is not enabled for Atlas. Tell the user this app is not available yet.';
  if (s === 404) return 'Not found. Do not guess ids — search or list first, then use an id from the results.';
  if (s === 400) return 'Bad request: ' + t + ' — fix the parameters and try again.';
  if (s === 429) return 'Rate limited by ' + c.name + '. Wait a moment, ask for fewer items.';
  return 'HTTP ' + s + ': ' + t;
}
async function typedExec(name, a){
  const T = TYPED[name];
  try {
    if (name === 'gmail_search'){
      const max = Math.min(Math.max(+a.max || 10, 1), 25);
      const l = await gcall('gmail', 'GET', '/messages?' + qstr({q: a.query || 'in:inbox', maxResults: max}));
      const ids = (l.messages || []).map(x => x.id);
      if (!ids.length) return {ok:true, out:'No messages match "' + (a.query||'') + '". Try broader terms or a wider date range.'};
      const rows = await Promise.all(ids.map(id => gcall('gmail', 'GET', '/messages/' + id + '?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date').catch(() => null)));
      return {ok:true, out: JSON.stringify(rows.filter(Boolean).map(m => { const h = {}; (m.payload.headers||[]).forEach(x => h[x.name.toLowerCase()] = x.value); return {id:m.id, threadId:m.threadId, from:h.from, to:h.to, subject:h.subject, date:h.date, snippet:m.snippet, unread:(m.labelIds||[]).includes('UNREAD'), link:GMAIL_LINK(m.id)}; }))};
    }
    if (name === 'gmail_read'){
      if (a.thread){ const m0 = await gcall('gmail', 'GET', '/messages/' + a.id + '?format=minimal'); const t = await gcall('gmail', 'GET', '/threads/' + m0.threadId + '?format=full'); return {ok:true, out: JSON.stringify((t.messages||[]).map(x => { const f = gmailFlatten(x); f.body = String(f.body||'').slice(0, 3500); f.link = GMAIL_LINK(x.id); return f; }))}; }
      const m = gmailFlatten(await gcall('gmail', 'GET', '/messages/' + a.id + '?format=full')); m.link = GMAIL_LINK(a.id); return {ok:true, out: JSON.stringify(m)};
    }
    if (name === 'calendar_events'){
      const d = await gcall('googlecalendar', 'GET', '/calendars/primary/events?' + qstr({timeMin:new Date(a.from).toISOString(), timeMax:new Date(a.to).toISOString(), q:a.query, singleEvents:true, orderBy:'startTime', maxResults:Math.min(+a.max||25, 50)}));
      const ev = (d.items||[]).map(e => ({id:e.id, title:e.summary, start:e.start.dateTime||e.start.date, end:e.end.dateTime||e.end.date, location:e.location, attendees:(e.attendees||[]).map(x => x.email + (x.responseStatus ? ' (' + x.responseStatus + ')' : '')), meet:e.hangoutLink, link:e.htmlLink}));
      return {ok:true, out: ev.length ? JSON.stringify({timeZone:d.timeZone, events:ev}) : 'No events in that range.'};
    }
    if (name === 'calendar_create_event'){
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const body = {summary:a.title, location:a.location, description:a.description, start:{dateTime:a.start, timeZone:tz}, end:{dateTime:a.end, timeZone:tz}, attendees:(a.attendees||[]).map(e => ({email:e}))};
      if (a.meet) body.conferenceData = {createRequest:{requestId:uid(), conferenceSolutionKey:{type:'hangoutsMeet'}}};
      const e = await gcall('googlecalendar', 'POST', '/calendars/primary/events?' + qstr({conferenceDataVersion:a.meet ? 1 : null, sendUpdates:(a.attendees||[]).length ? 'all' : 'none'}), body);
      return {ok:true, out: JSON.stringify({created:true, id:e.id, title:e.summary, start:e.start, end:e.end, meet:e.hangoutLink, link:e.htmlLink})};
    }
    if (name === 'drive_search'){
      const w = String(a.query||'').replace(/'/g, "\\'"), parts = ['trashed=false'];
      if (w) parts.push(`(name contains '${w}' or fullText contains '${w}')`);
      if (a.type && MIME[a.type]) parts.push(`mimeType='${MIME[a.type]}'`);
      const d = await gcall('googledrive', 'GET', '/files?' + qstr({q:parts.join(' and '), pageSize:Math.min(+a.max||15, 30), orderBy: w ? null : 'modifiedTime desc', fields:'files(id,name,mimeType,modifiedTime,webViewLink,owners(displayName))'}));
      const f = (d.files||[]).map(x => ({id:x.id, name:x.name, type:Object.keys(MIME).find(k => MIME[k] === x.mimeType) || x.mimeType, modified:x.modifiedTime, owner:x.owners && x.owners[0] && x.owners[0].displayName, link:x.webViewLink}));
      return {ok:true, out: f.length ? JSON.stringify(f) : 'No files match. Try other words.'};
    }
    if (name === 'drive_read'){
      const meta = await gcall('googledrive', 'GET', '/files/' + a.id + '?fields=id,name,mimeType,webViewLink');
      const ex = {[MIME.doc]:'text/plain', [MIME.sheet]:'text/csv', [MIME.slide]:'text/plain'}[meta.mimeType];
      const c = connById('googledrive'), tok = await connToken(c);
      const url = c.base + '/files/' + a.id + (ex ? '/export?mimeType=' + encodeURIComponent(ex) : '?alt=media');
      if (!ex && !/^text\/|json|csv|xml|markdown/.test(meta.mimeType)) return {ok:false, out:meta.name + ' is a ' + meta.mimeType + ' file; Atlas can only read text, Docs, Sheets and Slides. Link: ' + meta.webViewLink};
      const r = await http('GET', url, {Authorization:'Bearer ' + tok});
      if (r.status >= 300) throw {http:r, c};
      const t = String(r.text||''); return {ok:true, out: JSON.stringify({name:meta.name, link:meta.webViewLink, text: t.length > 24000 ? t.slice(0, 24000) + '…[truncated]' : t})};
    }
    if (name === 'sheets_read'){
      if (!a.range){ const m = await gcall('googlesheets', 'GET', '/spreadsheets/' + a.spreadsheet_id + '?fields=properties.title,sheets.properties(title,gridProperties)'); const first = m.sheets[0].properties.title; const v = await gcall('googlesheets', 'GET', '/spreadsheets/' + a.spreadsheet_id + '/values/' + encodeURIComponent(first + '!A1:Z50')); return {ok:true, out: JSON.stringify({title:m.properties.title, sheets:m.sheets.map(s => s.properties.title + ' (' + s.properties.gridProperties.rowCount + ' rows)'), firstRows:v.values||[]})}; }
      const v = await gcall('googlesheets', 'GET', '/spreadsheets/' + a.spreadsheet_id + '/values/' + encodeURIComponent(a.range));
      const rows = v.values || []; return {ok:true, out: JSON.stringify({range:v.range, rows: rows.slice(0, 400), more: rows.length > 400 ? rows.length - 400 + ' more rows' : undefined})};
    }
    if (name === 'sheets_write'){
      const r = encodeURIComponent(a.range);
      const d = a.mode === 'append' ? await gcall('googlesheets', 'POST', '/spreadsheets/' + a.spreadsheet_id + '/values/' + r + ':append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS', {values:a.values})
                                    : await gcall('googlesheets', 'PUT', '/spreadsheets/' + a.spreadsheet_id + '/values/' + r + '?valueInputOption=USER_ENTERED', {values:a.values});
      return {ok:true, out: JSON.stringify({updated: (d.updates || d).updatedRange, rows:(d.updates || d).updatedRows, link:'https://docs.google.com/spreadsheets/d/' + a.spreadsheet_id})};
    }
    if (name === 'sheets_create'){
      const s = await gcall('googlesheets', 'POST', '/spreadsheets', {properties:{title:a.title}});
      if (a.rows && a.rows.length) await gcall('googlesheets', 'PUT', '/spreadsheets/' + s.spreadsheetId + '/values/A1?valueInputOption=USER_ENTERED', {values:a.rows});
      return {ok:true, out: JSON.stringify({id:s.spreadsheetId, link:s.spreadsheetUrl})};
    }
    if (name === 'docs_create'){
      const d = await gcall('googledocs', 'POST', '/documents', {title:a.title});
      if (a.text) await gcall('googledocs', 'POST', '/documents/' + d.documentId + ':batchUpdate', {requests:[{insertText:{location:{index:1}, text:String(a.text)}}]});
      return {ok:true, out: JSON.stringify({id:d.documentId, link:'https://docs.google.com/document/d/' + d.documentId + '/edit'})};
    }
    return {ok:false, out:'Unknown tool'};
  } catch(e){
    if (e && e.need) return {ok:false, out: e.need.name + ' needs to be connected again. Call connect_app with app "' + e.need.id + '".'};
    if (e && e.http) return {ok:false, out: hint(e.http, e.c)};
    return {ok:false, out:'Error: ' + (e && e.message || e)};
  }
}
function typedTools(){
  if (!S.useTools) return [];
  return Object.keys(TYPED).filter(k => connected(connById(TYPED[k].app))).map(k => ({slug:k, description:TYPED[k].description, input_parameters:TYPED[k].params}));
}
function typedApproval(name, a){
  if (name === 'calendar_create_event') return {title:'Add “' + (a.title||'') + '” to Calendar?', detail:'When: ' + a.start + ' → ' + a.end + (a.attendees && a.attendees.length ? '\nInvites to: ' + a.attendees.join(', ') : '') + (a.location ? '\nWhere: ' + a.location : '') + (a.meet ? '\nWith Google Meet' : '') + (a.description ? '\n\n' + String(a.description).slice(0, 500) : '')};
  if (name === 'sheets_write') return {title:(a.mode === 'append' ? 'Add ' : 'Write ') + (a.values||[]).length + ' rows to Sheets?', detail:'Range: ' + a.range + '\n\n' + (a.values||[]).slice(0, 8).map(r => r.join(' | ')).join('\n')};
  if (name === 'sheets_create') return {title:'Create sheet “' + (a.title||'') + '”?', detail:(a.rows||[]).slice(0, 6).map(r => r.join(' | ')).join('\n') || 'Empty sheet'};
  if (name === 'docs_create') return {title:'Create doc “' + (a.title||'') + '”?', detail:String(a.text||'').slice(0, 900)};
  return {title:'Continue?', detail:''};
}
/* trim noise from raw API results so the model sees signal */
function compactJSON(v, depth=0){
  if (Array.isArray(v)) return v.map(x => compactJSON(x, depth+1));
  if (v && typeof v === 'object'){ const o = {}; for (const k in v){ if (/^(etag|kind|selfLink|iconLink|thumbnailLink|_links|node_id|gravatar_id|avatar_url|.*_url)$/.test(k) && !/^(html_url|clone_url|webViewLink)$/.test(k)) continue; const x = v[k]; if (x == null || x === '' || (Array.isArray(x) && !x.length)) continue; o[k] = compactJSON(x, depth+1); } return o; }
  return v;
}
