/* ---------- boot ---------- */
syncCustoms();
if (S.chats.some(c => c.msgs.some(m => m.state === 'run'))) S.chats.forEach(c => c.msgs.forEach(m => { if (m.state === 'run'){ m.state = 'stopped'; if (m.approval && m.approval.state==='wait') m.approval.state = 'no'; } (m.artifacts||[]).forEach(a => { if (a.state === 'render') a.state = 'failed'; }); }));
if (!S.onboarded) show(() => vOnboard(0));
else if (authReady() && !S.user) show(vSignIn);
else show(vHome);
try { armAll(); } catch(e){}
if (S.lock && S.onboarded && S.user !== undefined) lockScreen();
