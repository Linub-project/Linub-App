import http from 'node:http';
import { pathToFileURL } from 'node:url';

import { fixturePassword, makePair } from './p2ai-fixture.mjs';

const identities = {
  A: { userId: 101, nickname: 'Fixture-A', role: 'USER', certificated: null, profileUrl: null,
    email: 'a@auth-fixture.invalid', introduce: null },
  B: { userId: 102, nickname: 'Fixture-B', role: 'USER', certificated: true, profileUrl: null,
    email: 'b@auth-fixture.invalid', introduce: null },
};

export function fixtureInput(alias) {
  return { email: identities[alias].email, password: fixturePassword };
}

export async function startIntegrationFixture(port = 0) {
  let counter = 0;
  let meMode = 'ready';
  let refreshMode = 'ready';
  let nextAccessMs;
  const hits = { login: 0, me: 0, refresh: 0, logout: 0, protected: 0, mutation: 0 };
  const access = new Map();
  const refresh = new Map();
  const delays = new Set();

  async function delay(ms) {
    await new Promise(resolve => {
      const timer = setTimeout(done, ms);
      delays.add(done);
      function done() {
        clearTimeout(timer);
        delays.delete(done);
        resolve();
      }
    });
  }

  function issue(session) {
    const pair = makePair(++counter, Date.now());
    if (nextAccessMs) {
      pair.accessExpiresAt = new Date(Date.now() + nextAccessMs).toISOString();
      nextAccessMs = undefined;
    }
    access.set(pair.accessToken, { session, expires: Date.parse(pair.accessExpiresAt) });
    refresh.set(pair.refreshToken, { session, consumed: false });
    return pair;
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const send = (status, body) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    const failure = (status, code) => send(status, { success: false, code, message: 'Local fixture' });
    let input;
    try {
      const chunks = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 4096) return res.destroy();
        chunks.push(chunk);
      }
      input = length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
    } catch {
      return res.writeHead(400).end();
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return res.writeHead(400).end();

    const credential = access.get(req.headers.authorization?.slice(7));
    const authorized = credential && !credential.session.revoked && credential.expires > Date.now();
    const route = req.method + ' ' + url.pathname;
    switch (route) {
      case 'GET /fixture/stats':
        return send(200, hits);
      case 'POST /fixture/control':
        switch (input.action) {
          case 'me-down': meMode = 'down'; break;
          case 'me-ready': meMode = 'ready'; break;
          case 'refresh-lost': refreshMode = 'lost'; break;
          case 'refresh-503': refreshMode = 'down'; break;
          case 'short-access': nextAccessMs = 12_000; break;
          case 'expire-access':
            for (const lease of access.values()) lease.expires = 0;
            break;
          case 'reset':
            meMode = 'ready';
            refreshMode = 'ready';
            nextAccessMs = undefined;
            break;
          default: return res.writeHead(400).end();
        }
        return send(200, hits);
      case 'POST /api/v1/auth/mobile/login': {
        hits.login++;
        const user = Object.values(identities).find(account => account.email === input.email);
        if (req.headers.authorization || req.headers.cookie || !user || input.password !== fixturePassword) {
          return failure(401, 'MOBILE_AUTH_001');
        }
        return send(200, issue({ user, revoked: false }));
      }
      case 'POST /api/v1/auth/mobile/refresh': {
        hits.refresh++;
        const entry = refresh.get(input.refreshToken);
        if (!entry || entry.session.revoked || entry.consumed) return failure(401, 'MOBILE_AUTH_002');
        if (refreshMode === 'down') {
          refreshMode = 'ready';
          return failure(503, 'MOBILE_AUTH_005');
        }
        entry.consumed = true;
        const next = issue(entry.session);
        if (refreshMode === 'lost') {
          refreshMode = 'ready';
          return res.destroy();
        }
        return send(200, next);
      }
      case 'POST /api/v1/auth/mobile/logout': {
        hits.logout++;
        const entry = refresh.get(input.refreshToken);
        if (entry) entry.session.revoked = true;
        return res.writeHead(204).end();
      }
      case 'GET /api/v1/users/me':
        hits.me++;
        if (!authorized) return res.writeHead(401).end();
        if (meMode === 'down') return failure(503, 'FIXTURE_ME_DOWN');
        return send(200, credential.session.user);
      case 'GET /fixture/protected':
      case 'POST /fixture/protected':
        hits[req.method === 'GET' ? 'protected' : 'mutation']++;
        if (url.searchParams.has('late')) await delay(1600);
        if (url.searchParams.has('slow')) await delay(6000);
        if (url.searchParams.has('down')) return failure(503, 'FIXTURE_PROTECTED_DOWN');
        return authorized ? send(200, { alias: credential.session.user.nickname }) : res.writeHead(401).end();
      default:
        return res.writeHead(404).end();
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
  return {
    origin: 'http://127.0.0.1:' + server.address().port,
    hits,
    close() {
      delays.forEach(done => done());
      return new Promise(resolve => server.close(resolve));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fixture = await startIntegrationFixture(8871);
  console.log('P2-A-II fixture ready at ' + fixture.origin);
}
