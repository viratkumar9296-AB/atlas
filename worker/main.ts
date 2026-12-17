// @ts-nocheck
// Atlas auth worker: OAuth start + callback + token exchange for app-provided connectors.
// Secrets live in Worker env as <P>_ID and <P>_SECRET (e.g. GITHUB_ID, GITHUB_SECRET). Nothing is stored.
const P = {
  github:   {auth:'https://github.com/login/oauth/authorize', token:'https://github.com/login/oauth/access_token', scope:'repo read:user user:email workflow gist', sep:' '},
  vercel:   {auth:'https://vercel.com/oauth/authorize', token:'https://api.vercel.com/login/oauth/token', scope:'openid email profile offline_access', sep:' ', pkce:true},
  notion:   {auth:'https://api.notion.com/v1/oauth/authorize', token:'https://api.notion.com/v1/oauth/token', extra:{owner:'user'}, basic:true, json:true},
  slack:    {auth:'https://slack.com/oauth/v2/authorize', token:'https://slack.com/api/oauth.v2.access', userScope:'channels:read,channels:history,groups:read,groups:history,im:read,im:history,mpim:read,chat:write,users:read,search:read,files:read'},
  linear:   {auth:'https://linear.app/oauth/authorize', token:'https://api.linear.app/oauth/token', scope:'read,write', extra:{prompt:'consent'}},
  spotify:  {auth:'https://accounts.spotify.com/authorize', token:'https://accounts.spotify.com/api/token', scope:'user-read-private user-read-email user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-modify-private playlist-modify-public user-library-read user-top-read user-read-recently-played', sep:' ', basic:true},
  dropbox:  {auth:'https://www.dropbox.com/oauth2/authorize', token:'https://api.dropboxapi.com/oauth2/token', extra:{token_access_type:'offline'}},
  todoist:  {auth:'https://todoist.com/oauth/authorize', token:'https://todoist.com/oauth/access_token', scope:'data:read_write,data:delete'},
  microsoft:{auth:'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', token:'https://login.microsoftonline.com/common/oauth2/v2.0/token', scope:'offline_access openid email profile User.Read Mail.ReadWrite Mail.Send Calendars.ReadWrite Files.ReadWrite.All Chat.ReadWrite ChannelMessage.Send Team.ReadBasic.All', sep:' ', extra:{prompt:'select_account'}},
  figma:    {auth:'https://www.figma.com/oauth', token:'https://api.figma.com/v1/oauth/token', scope:'current_user:read file_content:read file_metadata:read file_comments:read file_comments:write projects:read', sep:' ', basic:true},
  airtable: {auth:'https://airtable.com/oauth2/v1/authorize', token:'https://airtable.com/oauth2/v1/token', scope:'data.records:read data.records:write schema.bases:read schema.bases:write user.email:read', sep:' ', basic:true, pkce:true},
  discord:  {auth:'https://discord.com/oauth2/authorize', token:'https://discord.com/api/oauth2/token', scope:'identify email guilds', sep:' '},
  trello:   {},
  supabase: {auth:'https://api.supabase.com/v1/oauth/authorize', token:'https://api.supabase.com/v1/oauth/token', basic:true, pkce:true},
};
const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
const json = (d, s=200) => new Response(JSON.stringify(d), {status:s, headers:{...cors,'Content-Type':'application/json'}});
const qs = o => new URLSearchParams(Object.entries(o).filter(([,v]) => v != null && v !== '')).toString();
const page = (title, body) => new Response(`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:system-ui;background:#F6F5F1;color:#151515;display:grid;place-items:center;min-height:90vh;text-align:center;padding:24px">${body}</body>`, {headers:{'Content-Type':'text/html;charset=utf-8'}});

function cfg(env, p){
  const c = P[p]; if (!c) return null;
  const U = p.toUpperCase();
  let o = {}; try { o = JSON.parse(env[U + '_CFG'] || '{}'); } catch(e){}
  return {...c, ...o, id: env[U + '_ID'], secret: env[U + '_SECRET']};
}

const handler = {
  async fetch(req, env){
    const u = new URL(req.url), parts = u.pathname.split('/').filter(Boolean);
    if (req.method === 'OPTIONS') return new Response(null, {headers:cors});
    const origin = u.origin;
    if (!parts.length) return json({ok:true, name:'atlas-auth', providers: Object.keys(P).filter(p => env[p.toUpperCase() + '_ID'])});

    // /start/<p>?state=..&challenge=..&app=<scheme>
    if (parts[0] === 'start'){
      const p = parts[1], c = cfg(env, p); if (!c || !c.id) return page('Not ready', `<p>${p} isn’t set up yet.</p>`);
      const state = u.searchParams.get('state') || '', app = env.APP_SCHEME || '';
      if (!app || (u.searchParams.get('app') && u.searchParams.get('app') !== app)) return page('Atlas', '<p>Unknown app.</p>');
      const st = btoa(JSON.stringify({s:state, a:app})).replace(/=+$/,'');
      if (p === 'trello') return Response.redirect('https://trello.com/1/authorize?' + qs({key:c.id, name:'Atlas', scope:'read,write', expiration:'never', response_type:'token', callback_method:'fragment', return_url: origin + '/cb/trello?st=' + st}), 302);
      const q = {client_id:c.id, redirect_uri: origin + '/cb/' + p, response_type:'code', state: st, ...(c.extra||{})};
      if (c.scope) q.scope = c.scope;
      if (c.userScope) q.user_scope = c.userScope;
      const ch = u.searchParams.get('challenge'); if (ch){ q.code_challenge = ch; q.code_challenge_method = 'S256'; }
      return Response.redirect(c.auth + '?' + qs(q), 302);
    }

    // /cb/<p>: provider returns here, we bounce to the app with code + state
    if (parts[0] === 'cb'){
      const p = parts[1];
      if (p === 'trello') return page('Connecting…', `<p>Connecting Trello…</p><script>var h=new URLSearchParams(location.hash.slice(1)),s=JSON.parse(atob(new URLSearchParams(location.search).get('st')));if(s.a!=='${env.APP_SCHEME}')throw 0;location.replace(s.a+':/connected?provider=trello&state='+encodeURIComponent(s.s)+'&token='+encodeURIComponent(h.get('token')||'')+(h.get('error')?'&error='+h.get('error'):''))</script>`);
      let s = {}; try { const r = u.searchParams.get('state') || ''; s = JSON.parse(atob(r + '==='.slice((r.length + 3) % 4))); } catch(e){}
      if (!s.a || s.a !== env.APP_SCHEME) return page('Atlas', '<p>Missing app return address. Start again from Atlas.</p>');
      const back = s.a + ':/connected?' + qs({provider:p, state:s.s, code:u.searchParams.get('code'), error:u.searchParams.get('error') || (u.searchParams.get('code') ? '' : 'no_code')});
      return page('Back to Atlas', `<p style="font-size:18px;font-weight:700">Connected. Returning to Atlas…</p><p><a href="${back}" style="color:#334EE8">Tap here if nothing happens</a></p><script>location.replace(${JSON.stringify(back)})</script>`);
    }

    // POST /token {provider, code, verifier}  |  POST /refresh {provider, refresh_token}
    if ((parts[0] === 'token' || parts[0] === 'refresh') && req.method === 'POST'){
      const b = await req.json().catch(() => ({})), c = cfg(env, b.provider);
      if (!c || !c.id) return json({error:'provider_not_configured'}, 400);
      const grant = parts[0] === 'token'
        ? {grant_type:'authorization_code', code:b.code, redirect_uri: origin + '/cb/' + b.provider, code_verifier: b.verifier}
        : {grant_type:'refresh_token', refresh_token:b.refresh_token};
      const h = {'Accept':'application/json'};
      let body;
      if (c.basic) h.Authorization = 'Basic ' + btoa(c.id + ':' + c.secret); else Object.assign(grant, {client_id:c.id, client_secret:c.secret});
      if (!c.pkce && !b.verifier) delete grant.code_verifier;
      if (c.json){ h['Content-Type'] = 'application/json'; body = JSON.stringify(grant); }
      else { h['Content-Type'] = 'application/x-www-form-urlencoded'; body = qs(grant); }
      const r = await fetch(c.token, {method:'POST', headers:h, body});
      const t = await r.text(); let d; try { d = JSON.parse(t); } catch(e){ d = Object.fromEntries(new URLSearchParams(t)); }
      if (b.provider === 'slack' && d.authed_user) d = {...d, access_token: d.authed_user.access_token || d.access_token, refresh_token: d.authed_user.refresh_token, expires_in: d.authed_user.expires_in};
      if (!r.ok || d.error || !d.access_token) return json({error: d.error_description || d.error || ('http_' + r.status)}, 400);
      return json({access_token:d.access_token, refresh_token:d.refresh_token || null, expires_in:d.expires_in || null, extra:{workspace:d.workspace_name || (d.team && d.team.name) || null, owner: d.owner || null}});
    }
    return json({error:'not_found'}, 404);
  }
};

Deno.serve((req) => handler.fetch(req, Deno.env.toObject()));
