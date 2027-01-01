import http from 'node:http';

export const fixtureEmail = 'account@auth-fixture.invalid';
export const fixturePassword = 'Test!9876';
export const fixtureCode = '246810';
export const fixtureUser = {
  userId: 1, nickname: 'Fixture', role: 'USER', certificated: null, profileUrl: null, email: fixtureEmail, introduce: null,
};
export const tokenOf = index => index.toString(36).padStart(43, 'F');
export function makePair(index, now) {
  return {
    accessToken: 'p2ai-fixture.access' + index + '.synthetic',
    refreshToken: tokenOf(index),
    accessExpiresAt: new Date(now + 900000).toISOString(),
    refreshExpiresAt: new Date(now + 86400000).toISOString(),
  };
}

export async function startAuthFixture() {
  let sent = false;
  let verified = false;
  let registered = false;
  let counter = 0;
  let mode;
  let pause = () => Promise.resolve();
  const refreshes = new Map();
  const accesses = new Map();
  const hits = { refresh: 0, login: 0, logout: 0 };

  function issue(session) {
    const pair = makePair(++counter, Date.now());
    refreshes.set(pair.refreshToken, { session, consumed: false });
    accesses.set(pair.accessToken, session);
    return pair;
  }

  const server = http.createServer(async (req, res) => {
    const path = req.url;
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const input = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
    res.setHeader('Cache-Control', 'no-store');
    function json(status, value) {
      res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(value));
    }
    const code = (status, value) => json(status, { success: false, code: value, message: 'Fixture response' });

    if (path === '/api/v1/users/me') {
      const session = accesses.get(req.headers.authorization?.slice(7));
      if (!session || session.revoked || session.expires <= Date.now()) return res.writeHead(401).end();
      return json(200, fixtureUser);
    }
    if (req.method !== 'POST' || req.headers.authorization || req.headers.cookie) return res.writeHead(400).end();
    switch (path) {
      case '/api/v1/email/send/signup':
        if (registered) return code(409, 'EMAIL_008');
        sent = input.email === fixtureEmail;
        return res.writeHead(200).end();
      case '/api/v1/email/verify':
        if (!sent || input.code !== fixtureCode || input.purpose !== 'REGISTER') return code(400, 'EMAIL_003');
        verified = true;
        return res.writeHead(200).end();
      case '/api/v1/auth/mobile/signup':
        if (!verified || input.verificationCode !== fixtureCode) return code(400, 'EMAIL_009');
        verified = false;
        registered = true;
        return res.writeHead(201).end();
      case '/api/v1/auth/mobile/login':
        hits.login++;
        if (!registered || input.email !== fixtureEmail || input.password !== fixturePassword) {
          return code(401, 'MOBILE_AUTH_001');
        }
        return json(200, issue({ revoked: false, expires: Date.now() + 86400000 }));
      case '/api/v1/auth/mobile/logout': {
        hits.logout++;
        const entry = refreshes.get(input.refreshToken);
        if (entry) entry.session.revoked = true;
        return res.writeHead(204).end();
      }
      case '/api/v1/auth/mobile/refresh': {
        hits.refresh++;
        await pause();
        if (mode === 'unavailable') return code(503, 'MOBILE_AUTH_005');
        const entry = refreshes.get(input.refreshToken);
        if (!entry || entry.session.revoked || entry.session.expires <= Date.now()) return code(401, 'MOBILE_AUTH_002');
        if (entry.consumed) {
          entry.session.revoked = true;
          return code(401, 'MOBILE_AUTH_002');
        }
        entry.consumed = true;
        const next = issue(entry.session);
        if (mode === 'lost-response') return res.destroy();
        if (mode === 'malformed') return json(200, {});
        return json(200, next);
      }
      default:
        return res.writeHead(404).end();
    }
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    hits,
    setMode(next) { mode = next; },
    delayRefresh(wait) { pause = wait; },
    expireSessions() { for (const session of accesses.values()) session.expires = Date.now() - 1; },
    close() { return new Promise(resolve => server.close(resolve)); },
  };
}
