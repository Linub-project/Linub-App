import http from 'node:http';
import { pathToFileURL } from 'node:url';

import { fixtureCode, fixturePassword, makePair } from './p2ai-fixture.mjs';

const identities = {
  A: { userId: 101, nickname: 'Fixture-A', role: 'USER', certificated: null, profileUrl: 'profile/unavailable.png',
    email: 'a@auth-fixture.invalid', introduce: null },
  B: { userId: 102, nickname: 'Fixture-B', role: 'USER', certificated: true, profileUrl: null,
    email: 'b@auth-fixture.invalid', introduce: null },
};

export function fixtureInput(alias) {
  return { email: identities[alias].email, password: fixturePassword };
}

export async function startIntegrationFixture(port = 0) {
  let counter = 0;
  let nextUserId = 103;
  let meMode = 'ready';
  let refreshMode = 'ready';
  let signupMode = 'ready';
  let verifyDelay = 0;
  let nextAccessMs;
  const hits = { login: 0, me: 0, refresh: 0, logout: 0, protected: 0, mutation: 0 };
  const registrationHits = { send: 0, verify: 0, signup: 0 };
  const users = new Map(Object.values(identities).map(user => [user.email, { user, password: fixturePassword }]));
  const mail = new Map();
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
    const stats = () => ({ ...hits, ...registrationHits });
    switch (route) {
      case 'GET /fixture/stats':
        return send(200, stats());
      case 'POST /fixture/control':
        switch (input.action) {
          case 'me-down': meMode = 'down'; break;
          case 'me-delay': meMode = 'delay'; break;
          case 'me-ready': meMode = 'ready'; break;
          case 'refresh-lost': refreshMode = 'lost'; break;
          case 'refresh-503': refreshMode = 'down'; break;
          case 'refresh-rejected': refreshMode = 'rejected'; break;
          case 'signup-lost': signupMode = 'lost'; break;
          case 'verify-delay': verifyDelay = 1600; break;
          case 'code-expire': {
            const challenge = mail.get(input.email);
            if (!challenge) return res.writeHead(404).end();
            challenge.expires = 0;
            break;
          }
          case 'short-access': nextAccessMs = 12_000; break;
          case 'expire-access':
            for (const lease of access.values()) lease.expires = 0;
            break;
          case 'reset':
            meMode = 'ready';
            refreshMode = 'ready';
            signupMode = 'ready';
            verifyDelay = 0;
            nextAccessMs = undefined;
            break;
          default: return res.writeHead(400).end();
        }
        return send(200, stats());
      case 'POST /api/v1/email/send/signup': {
        registrationHits.send++;
        if (typeof input.email !== 'string' || !input.email.endsWith('@auth-fixture.invalid')) return failure(400, 'GLOBAL_002');
        if (users.has(input.email)) return failure(409, 'EMAIL_008');
        const number = (mail.get(input.email)?.number ?? -1) + 1;
        mail.set(input.email, { number, code: String(Number(fixtureCode) + number), attempts: 0,
          expires: Date.now() + 600_000, verified: false, consumed: false });
        return res.writeHead(200).end();
      }
      case 'POST /api/v1/email/verify': {
        registrationHits.verify++;
        if (input.purpose !== 'REGISTER') return failure(400, 'EMAIL_001');
        if (typeof input.code !== 'string' || !/^\d{6}$/.test(input.code)) return failure(400, 'EMAIL_006');
        const challenge = mail.get(input.email);
        if (!challenge) return failure(400, 'EMAIL_009');
        if (challenge.verified) return failure(400, 'EMAIL_004');
        if (challenge.attempts >= 5) return failure(400, 'EMAIL_005');
        if (challenge.expires <= Date.now()) return failure(400, 'EMAIL_007');
        if (challenge.code !== input.code) {
          challenge.attempts++;
          return failure(400, challenge.attempts >= 5 ? 'EMAIL_005' : 'EMAIL_003');
        }
        challenge.verified = true;
        challenge.expires = Date.now() + 1800_000;
        if (verifyDelay > 0) {
          const duration = verifyDelay;
          verifyDelay = 0;
          await delay(duration);
        }
        return res.writeHead(200).end();
      }
      case 'POST /api/v1/auth/mobile/signup': {
        registrationHits.signup++;
        const challenge = mail.get(input.email);
        if (input.password !== input.confirmPassword) return failure(400, 'AUTH_002');
        if (!challenge || !challenge.verified) return failure(400, 'EMAIL_009');
        if (challenge.consumed) return failure(400, 'EMAIL_010');
        if (challenge.expires <= Date.now()) return failure(400, 'EMAIL_007');
        if (challenge.code !== input.verificationCode) return failure(400, 'EMAIL_003');
        if (users.has(input.email)) return failure(409, 'USER_004');
        challenge.consumed = true;
        users.set(input.email, { password: input.password, user: {
          userId: nextUserId++, email: input.email, nickname: input.nickname, role: 'USER',
          certificated: null, profileUrl: null, introduce: null,
        } });
        if (signupMode === 'lost') {
          signupMode = 'ready';
          return res.destroy();
        }
        return res.writeHead(201).end();
      }
      case 'POST /api/v1/auth/mobile/login': {
        hits.login++;
        const account = users.get(input.email);
        if (req.headers.authorization || req.headers.cookie || !account || input.password !== account.password) {
          return failure(401, 'MOBILE_AUTH_001');
        }
        return send(200, issue({ user: account.user, revoked: false }));
      }
      case 'POST /api/v1/auth/mobile/refresh': {
        hits.refresh++;
        const entry = refresh.get(input.refreshToken);
        if (!entry || entry.session.revoked || entry.consumed) return failure(401, 'MOBILE_AUTH_002');
        if (refreshMode === 'rejected') {
          refreshMode = 'ready';
          entry.session.revoked = true;
          return failure(401, 'MOBILE_AUTH_002');
        }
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
        if (meMode === 'delay') { meMode = 'ready'; await delay(2800); }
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
