// GitHub login for the editor (Sveltia CMS OAuth handshake). Only runs on /oauth/* (see public/_routes.json).
//   /oauth/auth     → redirect to GitHub's consent page
//   /oauth/callback → swap the code for a token and hand it to the editor window
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const step = url.pathname.split('/').pop();

  if (step === 'auth') {
    const state = crypto.randomUUID();
    const gh = new URL('https://github.com/login/oauth/authorize');
    gh.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
    gh.searchParams.set('scope', 'repo');
    gh.searchParams.set('state', state);
    gh.searchParams.set('redirect_uri', `${url.origin}/oauth/callback`);
    return new Response(null, {
      status: 302,
      headers: { Location: gh.toString(), 'Set-Cookie': `oauth_state=${state}; Path=/oauth; HttpOnly; Secure; SameSite=Lax; Max-Age=600` },
    });
  }

  if (step === 'callback') {
    const cookieState = /(?:^|;\s*)oauth_state=([^;]+)/.exec(request.headers.get('Cookie') || '')?.[1];
    if (!cookieState || cookieState !== url.searchParams.get('state')) return reply('error', { message: 'Login expired, try again.' });

    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code: url.searchParams.get('code') }),
    });
    const data = await res.json();
    if (!data.access_token) return reply('error', { message: data.error_description || 'GitHub login failed.' });
    return reply('success', { token: data.access_token, provider: 'github' });
  }

  return new Response('Not found', { status: 404 });
}

// Decap/Sveltia handshake: tell the opener we're ready, then post the result to the same origin only.
function reply(status, content) {
  const msg = JSON.stringify(`authorization:github:${status}:${JSON.stringify(content)}`);
  const html = `<!doctype html><script>
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin) return;
      window.opener.postMessage(${msg}, location.origin);
      window.close();
    }, { once: true });
    window.opener.postMessage('authorizing:github', location.origin);
  </script>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': 'oauth_state=; Path=/oauth; Max-Age=0' } });
}
