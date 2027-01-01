import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import { createApiClient } from '../src/api/client.ts';
import { ApiError } from '../src/api/errors.ts';
import { readEnvironment } from '../src/config/environment.ts';
import { createAuthApi } from '../src/features/auth/api/authApi.ts';
import { decodeMeResponse, decodeSessionResponse, parseUtcInstant } from '../src/features/auth/api/decoders.ts';
import { createSessionCoordinator } from '../src/features/auth/session/coordinator.ts';
import { createSessionStorage } from '../src/features/auth/storage/sessionStorage.ts';
import { isLoginInput, isSignupInput } from '../src/features/auth/validation/authValidation.ts';
import { fixtureCode, fixtureEmail, fixturePassword, fixtureUser, makePair, startAuthFixture, tokenOf } from './p2ai-fixture.mjs';

const baseline = Date.parse('2027-01-01T00:00:00Z');
const scope = { environment: 'local', origin: 'http://127.0.0.1:28701' };
const serviceEnvironment = readEnvironment('local', scope.origin, true);
const markerKey = 'linub.auth.fixture.installation';
const recordKey = 'linub.auth.fixture.record';

function defer() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

function memoryStorage() {
  const records = new Map();
  const flags = new Map();
  const hooks = {};
  const secure = {
    async get(key) {
      await hooks.read?.();
      return records.get(key) ?? null;
    },
    async set(key, value) {
      await hooks.beforeWrite?.(JSON.parse(value));
      records.set(key, value);
      await hooks.afterWrite?.(JSON.parse(value));
    },
    async remove(key) {
      await hooks.delete?.();
      records.delete(key);
    },
  };
  const local = {
    async get(key) {
      await hooks.localRead?.();
      return flags.get(key) ?? null;
    },
    async set(key, value) {
      await hooks.marker?.(JSON.parse(value));
      flags.set(key, value);
    },
  };
  return { records, flags, hooks, secure, local };
}

function harness({ memory = memoryStorage(), wall = { now: baseline }, api, isOnline, nextScope = scope,
  namespace = 'fixture' } = {}) {
  const storage = createSessionStorage({ ...memory, newId: randomUUID, now: () => wall.now, scope: nextScope, namespace });
  let issued = 1;
  const port = api ?? { async refresh(_input, options) { options?.onDispatch?.(); return makePair(++issued, wall.now); },
    async logout() {} };
  const engine = createSessionCoordinator({ storage, api: port, newId: randomUUID, now: () => wall.now, isOnline });
  return { engine, storage, memory, wall };
}

async function signIn(engine, pair = makePair(1, baseline), user = fixtureUser) {
  const id = await engine.beginLogin();
  assert.ok(id !== null);
  assert.ok(await engine.acceptLogin(id, pair));
  assert.equal(engine.snapshot().profilePending, true);
  assert.equal(engine.getSession(), null);
  assert.ok(await engine.confirmUser(engine.profileAccess(), user));
  return id;
}

const signUp = { email: fixtureEmail, password: fixturePassword, confirmPassword: fixturePassword,
  nickname: '리눅스 학습', verificationCode: fixtureCode };

test('input uses the BE length and character contract without altering passwords or emails', () => {
  assert.equal(isLoginInput({ email: 'Owner@Example', password: '  preserve  ' }), true);
  assert.equal(isLoginInput({ email: fixtureEmail, password: 'x'.repeat(129) }), false);
  assert.equal(isLoginInput({ email: fixtureEmail, password: ' \t' }), false);
  assert.equal(isLoginInput({ email: 'a'.repeat(253) + '@example', password: 'ok' }), false);
  assert.equal(isSignupInput(signUp), true);
  for (const fields of [{ nickname: '  ' }, { nickname: '잘못!' }, { verificationCode: '１２３４５６' },
    { verificationCode: '12345\n' }, { confirmPassword: 'mismatch' },
    { password: 'bad chars!123', confirmPassword: 'bad chars!123' }]) {
    assert.equal(isSignupInput({ ...signUp, ...fields }), false);
  }
});

test('decoders distinguish compact JWT shape, opaque length, real UTC dates and fractional Instants', () => {
  const pair = makePair(1, baseline);
  assert.ok(decodeSessionResponse(pair));
  assert.equal(parseUtcInstant('2027-01-01T00:00:00.123456789Z'), baseline + 123);
  for (const value of [null, {}, { ...pair, accessToken: 1 }, { ...pair, accessToken: 'a..b' },
    { ...pair, accessToken: 'a'.repeat(8192) + '.b.c' }, { ...pair, refreshToken: null },
    { ...pair, refreshToken: tokenOf(1).slice(1) }, { ...pair, refreshToken: tokenOf(1).slice(1) + '\n' },
    { ...pair, accessExpiresAt: '2027-02-29T00:00:01Z' }, { ...pair, accessExpiresAt: '2027-01-01T24:00:00Z' },
    { ...pair, refreshExpiresAt: '2027-01-01T00:00:01+09:00' }, { ...pair, refreshExpiresAt: pair.accessExpiresAt.replace('15:', '14:') }]) {
    assert.throws(() => decodeSessionResponse(value), { kind: 'format' });
  }
  assert.equal(decodeMeResponse(fixtureUser).profileUrl, null);
  for (const fields of [{ userId: 2 ** 53 }, { userId: 0 }, { role: 'ROOT' },
    { certificated: 'true' }, { profileUrl: undefined }, { introduce: 5 }]) {
    assert.throws(() => decodeMeResponse({ ...fixtureUser, ...fields }), { kind: 'format' });
  }
});

test('auth transport uses exact DTOs, statuses, no public Bearer and no retry', async () => {
  let response;
  let sent = 0;
  let dispatch = 0;
  let last;
  const client = createApiClient(() => serviceEnvironment, {
    session: { getSession: () => ({ generation: 1, accessVersion: 1, accessToken: makePair(1, baseline).accessToken }) },
    fetch: async (url, options) => {
      sent++;
      last = { url, options };
      return response;
    },
  });
  const api = createAuthApi(client);
  response = Response.json(makePair(1, baseline));
  await api.login(signUp);
  assert.ok(Object.keys(JSON.parse(last.options.body)).join(',') === 'email,password');
  assert.equal(last.options.headers.has('authorization'), false);
  assert.equal(last.options.credentials, 'omit');
  assert.equal(last.options.redirect, 'error');
  response = new Response(null, { status: 201 });
  await api.signup(signUp);
  response = new Response(null, { status: 204 });
  await api.logout({ refreshToken: tokenOf(1) });
  response = Response.json(fixtureUser);
  await api.me();
  assert.ok(last.options.headers.has('authorization'));

  for (const [status, expected] of [[400, 'input'], [401, 'authentication'], [403, 'forbidden'],
    [409, 'conflict'], [429, 'rate-limit'], [503, 'server']]) {
    response = Response.json({ success: false, code: 'FIXTURE_ERROR', message: 'Fixture response' }, { status });
    await assert.rejects(api.refresh({ refreshToken: tokenOf(1) }, { onDispatch: () => dispatch++ }),
      { kind: expected, status, serverCode: 'FIXTURE_ERROR' });
  }
  assert.equal(dispatch, 6);
  assert.equal(sent, 10);
  for (const value of [new Response('', { status: 200 }), new Response('<html>', { headers: { 'content-type': 'text/html' } }),
    new Response('{"unexpected":', { headers: { 'content-type': 'application/json' } }),
    Response.json(makePair(1, baseline), { status: 201 })]) {
    response = value;
    await assert.rejects(api.refresh({ refreshToken: tokenOf(1) }), { kind: 'format' });
  }
  response = Response.json({}, { status: 201 });
  await assert.rejects(api.signup(signUp), { kind: 'format' });
});

test('installation is created only after stale SecureStore data is removed, with fixture namespace separation', async () => {
  const memory = memoryStorage();
  const { storage } = harness({ memory });
  memory.records.set(recordKey, 'previous-install');
  memory.records.set('linub.auth.service.record', 'service-namespace');
  memory.hooks.delete = () => { throw Error('fixture failure'); };
  assert.equal((await storage.open()).status, 'unavailable');
  assert.equal(memory.flags.has(markerKey), false);
  delete memory.hooks.delete;
  assert.equal((await storage.open()).status, 'missing');
  assert.equal(memory.records.has(recordKey), false);
  assert.equal(memory.records.has('linub.auth.service.record'), true);
  assert.deepEqual(Object.keys(JSON.parse(memory.flags.get(markerKey))).sort(), ['blocked', 'id', 'version']);
});

test('storage returns damage, version, installation, environment, origin, pending, expiry and I/O separately', async () => {
  const h = harness();
  await signIn(h.engine);
  const stored = JSON.parse(h.memory.records.get(recordKey));
  for (const [patch, status] of [[{ schemaVersion: 2 }, 'unsupported-version'],
    [{ installationId: randomUUID() }, 'installation-mismatch'], [{ environment: 'staging' }, 'scope-mismatch'],
    [{ origin: 'https://auth-fixture.invalid' }, 'scope-mismatch'], [{ userId: '9007199254740992' }, 'damaged'],
    [{ refreshPending: true }, 'pending'], [{ refreshExpiresAt: new Date(baseline).toISOString() }, 'expired']]) {
    h.memory.records.set(recordKey, JSON.stringify({ ...stored, ...patch }));
    assert.equal((await h.storage.open()).status, status);
  }
  h.memory.records.set(recordKey, '{broken');
  assert.equal((await h.storage.open()).status, 'damaged');
  h.memory.hooks.read = () => { throw Error('locked'); };
  assert.equal((await h.storage.open()).status, 'unavailable');
});

test('cold ready restores credential metadata, refreshes, and must verify the same me before access', async () => {
  const h = harness();
  assert.equal((await h.engine.restore()).phase, 'anonymous');
  await signIn(h.engine);
  const again = harness({ memory: h.memory }).engine;
  assert.equal((await again.restore()).phase, 'booting');
  assert.equal(again.getSession(), null);
  assert.equal((await again.refresh()).outcome, 'refreshed');
  assert.equal(again.getSession(), null);
  again.profileUnavailable(again.profileAccess());
  assert.equal(again.snapshot().reason, 'profile-unavailable');
  assert.equal(await again.confirmUser(again.profileAccess(), { ...fixtureUser, userId: 2 }), false);
  assert.equal(again.snapshot().reason, 'account-mismatch');
  assert.equal((await h.storage.open()).status, 'missing');
});

test('local expiry uses an exact wall-clock boundary without assuming server authorization', async () => {
  const h = harness();
  await signIn(h.engine);
  h.wall.now = baseline + 899999;
  assert.equal(h.engine.isAccessExpired(), false);
  h.wall.now++;
  assert.equal(h.engine.isAccessExpired(), true);
  h.wall.now--;
  assert.equal(h.engine.isAccessExpired(), false);
  h.wall.now = baseline + 86400000;
  assert.deepEqual(await h.engine.refresh(), { outcome: 'reauthRequired', reason: 'expired' });
  assert.equal(h.engine.getSession(), null);
});

test('12 concurrent refreshes share one promise, preserve generation and publish after native write', async () => {
  const dispatched = defer();
  const reply = defer();
  const saved = defer();
  const store = defer();
  let count = 0;
  const h = harness({ api: { async refresh(_input, options) {
    count++;
    options.onDispatch();
    dispatched.resolve();
    await reply.promise;
    return makePair(count + 1, baseline);
  }, async logout() {} } });
  const generation = await signIn(h.engine);
  const all = Array.from({ length: 12 }, () => h.engine.refresh());
  assert.ok(all.every(job => job === all[0]));
  await dispatched.promise;
  assert.equal(count, 1);
  assert.equal((await h.storage.open()).status, 'pending');
  h.memory.hooks.beforeWrite = async value => {
    if (!value.refreshPending) {
      store.resolve();
      await saved.promise;
    }
  };
  reply.resolve();
  await store.promise;
  assert.equal(h.engine.snapshot().accessVersion, 1);
  saved.resolve();
  const results = await Promise.all(all);
  assert.deepEqual(results.map(value => value.outcome), Array(12).fill('refreshed'));
  assert.equal(h.engine.snapshot().generation, generation);
  assert.equal(h.engine.snapshot().accessVersion, 2);
  assert.equal((await h.engine.refresh()).outcome, 'refreshed');
  assert.equal(count, 2);
});

test('request Access version prevents redundant late 401 and an aborted waiter leaves shared refresh running', async () => {
  const entered = defer();
  const release = defer();
  let calls = 0;
  const h = harness({ api: { async refresh(_input, options) {
    calls++;
    options.onDispatch();
    entered.resolve();
    await release.promise;
    assert.equal(options.signal.aborted, false);
    return makePair(2, baseline);
  }, async logout() {} } });
  const generation = await signIn(h.engine);
  const first = new AbortController();
  const second = new AbortController();
  const request = { generation, accessVersion: 1, replayAllowed: true };
  const waitingA = h.engine.onUnauthorized({ ...request, signal: first.signal });
  const waitingB = h.engine.onUnauthorized({ ...request, signal: second.signal });
  await entered.promise;
  first.abort();
  assert.equal(await waitingA, undefined);
  assert.equal(calls, 1);
  release.resolve();
  assert.equal(await waitingB, 'retry');
  assert.equal(await h.engine.onUnauthorized({ ...request, signal: second.signal }), 'retry');
  assert.equal(await h.engine.onUnauthorized({ ...request, replayAllowed: false, signal: second.signal }), undefined);
  assert.equal(calls, 1);
});

test('actual P1 client passes dispatch version; late 401 replays safe GET and 403/503 and POST stay isolated', async () => {
  const slow = defer();
  const sent = defer();
  let refreshes = 0;
  let tries = 0;
  const h = harness({ api: { async refresh(_input, options) {
    options.onDispatch();
    refreshes++;
    return makePair(2, baseline);
  }, async logout() {} } });
  await signIn(h.engine);
  const client = createApiClient(() => serviceEnvironment, {
    session: { getSession: h.engine.getSession, onUnauthorized: h.engine.onUnauthorized },
    fetch: async (url, options) => {
      tries++;
      if (url.endsWith('/forbidden')) return new Response(null, { status: 403 });
      if (url.endsWith('/unavailable')) return new Response(null, { status: 503 });
      if (options.method === 'POST') return new Response(null, { status: 401 });
      if (options.headers.get('authorization').includes('access2')) return Response.json({ ok: true });
      if (url.endsWith('/slow')) {
        sent.resolve();
        await slow.promise;
      }
      return new Response(null, { status: 401 });
    },
  });
  const opt = { auth: 'required', replay: 'safe-read' };
  const pending = client.request('/slow', opt);
  await sent.promise;
  assert.deepEqual(await client.request('/fast', opt), { ok: true });
  slow.resolve();
  assert.deepEqual(await pending, { ok: true });
  await assert.rejects(client.request('/forbidden', opt), { status: 403 });
  await assert.rejects(client.request('/unavailable', opt), { status: 503 });
  await assert.rejects(client.request('/mutation', { ...opt, method: 'POST' }), { status: 401 });
  assert.equal(refreshes, 1);
  assert.equal(tries, 7);
});

test('pre-send offline, pending write failure, and configuration failure do not dispatch and can recover', async () => {
  let online = false;
  let calls = 0;
  let sent = 0;
  const h = harness({ isOnline: () => online, api: { async refresh(_input, options) {
    calls++;
    if (calls === 1) throw new ApiError('configuration');
    options.onDispatch();
    sent++;
    return makePair(2, baseline);
  }, async logout() {} } });
  await signIn(h.engine);
  assert.deepEqual(await h.engine.refresh(), { outcome: 'recoverable', reason: 'offline' });
  online = true;
  h.memory.hooks.beforeWrite = value => { if (value.refreshPending) throw Error('fixture'); };
  assert.deepEqual(await h.engine.refresh(), { outcome: 'recoverable', reason: 'storage' });
  assert.equal(calls, 0);
  h.memory.hooks.beforeWrite = value => { if (value.refreshPending) online = false; };
  assert.deepEqual(await h.engine.refresh(), { outcome: 'recoverable', reason: 'offline' });
  assert.equal(calls, 0);
  assert.equal((await h.storage.open()).status, 'ready');
  delete h.memory.hooks.beforeWrite;
  online = true;
  assert.deepEqual(await h.engine.refresh(), { outcome: 'recoverable', reason: 'configuration' });
  assert.equal(sent, 0);
  assert.equal((await h.storage.open()).status, 'ready');
  assert.equal((await h.engine.refresh()).outcome, 'refreshed');
  assert.equal(sent, 1);
});

test('pre-dispatch cancellation clears the staged pending marker without consuming the credential', async () => {
  const h = harness({ api: { async refresh() { throw new ApiError('cancelled'); }, async logout() {} } });
  await signIn(h.engine);
  const generation = h.engine.snapshot().generation;
  assert.deepEqual(await h.engine.refresh(), { outcome: 'recoverable', reason: 'cancelled-before-send' });
  assert.equal((await h.storage.open()).status, 'ready');
  assert.equal(h.engine.snapshot().generation, generation);
});

test('a SecureStore acknowledgement without a readable pending record prevents dispatch', async () => {
  let sent = 0;
  const h = harness({ api: { async refresh() { sent++; return makePair(2, baseline); }, async logout() {} } });
  await signIn(h.engine);
  h.memory.hooks.afterWrite = value => {
    if (value.refreshPending) h.memory.records.delete(recordKey);
  };
  assert.deepEqual(await h.engine.refresh(), { outcome: 'recoverable', reason: 'storage' });
  assert.equal(sent, 0);
});

for (const [name, failure] of [
  ['network', new ApiError('network')], ['timeout', new ApiError('timeout')], ['cancelled', new ApiError('cancelled')],
  ['503', new ApiError('server', { status: 503 })], ['empty 401', new ApiError('authentication', { status: 401 })],
  ['format', new ApiError('format')],
]) {
  test('post-dispatch ' + name + ' keeps pending, cannot retry from this process or a cold start', async () => {
    let count = 0;
    const port = { async refresh(_input, options) { count++; options.onDispatch(); throw failure; }, async logout() {} };
    const h = harness({ api: port });
    const id = await signIn(h.engine);
    const a = h.engine.refresh();
    const b = h.engine.refresh();
    assert.equal(a, b);
    assert.deepEqual(await a, { outcome: 'reauthRequired', reason: 'refresh-uncertain' });
    assert.equal(h.engine.snapshot().generation, id + 1);
    assert.equal((await h.engine.refresh()).outcome, 'unavailable');
    const cold = harness({ memory: h.memory, api: port }).engine;
    assert.equal((await cold.restore()).reason, 'refresh-uncertain');
    assert.equal((await cold.refresh()).outcome, 'unavailable');
    assert.equal(count, 1);
  });
}

test('explicit MOBILE_AUTH_002 is a confirmed rejection and clears the local record', async () => {
  const h = harness({ api: { async refresh(_input, options) {
    options.onDispatch();
    throw new ApiError('authentication', { status: 401, serverCode: 'MOBILE_AUTH_002' });
  }, async logout() {} } });
  await signIn(h.engine);
  assert.deepEqual(await h.engine.refresh(), { outcome: 'reauthRequired', reason: 'rejected' });
  assert.equal((await h.storage.open()).status, 'missing');
});

test('a rotating write that commits natively but reports failure cannot publish or resurrect access', async () => {
  let remote = 0;
  const h = harness({ api: { async refresh(_input, options) { options.onDispatch(); return makePair(2, baseline); },
    async logout() { remote++; } } });
  await signIn(h.engine);
  h.memory.hooks.afterWrite = value => { if (!value.refreshPending) throw Error('ambiguous disk commit'); };
  assert.deepEqual(await h.engine.refresh(), { outcome: 'reauthRequired', reason: 'storage' });
  assert.equal(h.engine.getSession(), null);
  assert.equal(h.engine.snapshot().accessVersion, 0);
  assert.equal(remote, 1);
  assert.equal((await harness({ memory: h.memory }).storage.open()).status, 'missing');
});

test('an in-flight native write completes before invalidation; new generation can safely start', async () => {
  const entered = defer();
  const release = defer();
  const h = harness();
  await signIn(h.engine);
  h.memory.hooks.beforeWrite = async value => {
    if (!value.refreshPending) { entered.resolve(); await release.promise; }
  };
  const old = h.engine.refresh();
  await entered.promise;
  const logout = h.engine.signOut();
  assert.equal(h.engine.getSession(), null);
  const nextLogin = h.engine.beginLogin();
  release.resolve();
  assert.equal((await old).outcome, 'superseded');
  assert.equal((await logout).local, 'cleared');
  const generation = await nextLogin;
  assert.equal((await h.storage.open()).status, 'missing');
  delete h.memory.hooks.beforeWrite;
  assert.ok(await h.engine.acceptLogin(generation, makePair(3, baseline)));
  assert.ok(await h.engine.confirmUser(h.engine.profileAccess(), { ...fixtureUser, userId: 2 }));
  assert.equal(h.engine.snapshot().userId, '2');
  assert.equal((await h.storage.open()).status, 'ready');
});

test('switching while response is delayed rejects previous login, refresh, me and old unauthorized', async () => {
  const entered = defer();
  const release = defer();
  let calls = 0;
  let oldSignal;
  const h = harness({ api: { async refresh(_input, options) {
    calls++;
    options.onDispatch();
    if (calls === 1) {
      oldSignal = options.signal;
      entered.resolve();
      await release.promise;
    }
    return makePair(2 + calls, baseline);
  }, async logout() {} } });
  const first = await signIn(h.engine);
  const oldStamp = h.engine.profileAccess();
  const old = h.engine.refresh();
  await entered.promise;
  const next = await h.engine.beginLogin();
  assert.ok(next > first);
  assert.equal(oldSignal.aborted, true);
  assert.equal(await h.engine.acceptLogin(first, makePair(5, baseline)), false);
  assert.ok(await h.engine.acceptLogin(next, makePair(5, baseline)));
  assert.equal(await h.engine.confirmUser(oldStamp, fixtureUser), false);
  assert.ok(await h.engine.confirmUser(h.engine.profileAccess(), { ...fixtureUser, userId: 2 }));
  const fresh = h.engine.refresh();
  assert.notEqual(fresh, old);
  assert.equal((await fresh).outcome, 'refreshed');
  release.resolve();
  assert.equal((await old).outcome, 'superseded');
  assert.equal(await h.engine.onUnauthorized({ ...oldStamp, replayAllowed: true, signal: new AbortController().signal }), undefined);
  assert.equal(h.engine.snapshot().userId, '2');
  assert.equal(calls, 2);
});

test('a failed delete leaves a durable block; offline logout reports remote unconfirmed', async () => {
  const h = harness({ isOnline: () => false });
  await signIn(h.engine);
  h.memory.hooks.delete = () => { throw Error('locked'); };
  assert.deepEqual(await h.engine.signOut(), { local: 'blocked', remote: 'unconfirmed' });
  assert.equal(h.engine.getSession(), null);
  const restarted = harness({ memory: h.memory });
  assert.equal((await restarted.engine.restore()).phase, 'recoverable');
  delete h.memory.hooks.delete;
  assert.equal((await restarted.engine.restore()).phase, 'anonymous');
  assert.equal(h.memory.records.has(recordKey), false);
});

test('a double storage outage is reported as unconfirmed and remains blocked in the running process', async () => {
  const h = harness();
  await signIn(h.engine);
  h.memory.hooks.marker = () => { throw Error('unavailable'); };
  h.memory.hooks.delete = () => { throw Error('unavailable'); };
  assert.equal((await h.engine.signOut()).local, 'unconfirmed');
  assert.equal((await h.storage.open()).status, 'invalidated');
  assert.equal(await h.engine.beginLogin(), null);
  delete h.memory.hooks.marker;
  delete h.memory.hooks.delete;
  assert.ok(await h.engine.beginLogin() !== null);
});

test('loopback fixture integrates signup, email, login, me, parallel refresh and real response loss', async t => {
  const fixture = await startAuthFixture();
  t.after(fixture.close);
  const env = readEnvironment('local', fixture.origin, true);
  const resolve = () => env;
  const authApi = createAuthApi(createApiClient(resolve));
  await assert.rejects(authApi.login(signUp), { status: 401, serverCode: 'MOBILE_AUTH_001' });
  await authApi.sendSignupEmail({ email: fixtureEmail });
  await assert.rejects(authApi.verifySignupEmail({ email: fixtureEmail, purpose: 'REGISTER', code: '000000' }),
    { status: 400, serverCode: 'EMAIL_003' });
  await authApi.verifySignupEmail({ email: fixtureEmail, purpose: 'REGISTER', code: fixtureCode });
  await authApi.signup(signUp);
  const memory = memoryStorage();
  const h = harness({ memory, api: authApi, nextScope: { environment: env.name, origin: env.apiOrigin } });
  const profile = createAuthApi(createApiClient(resolve, { session: { getSession: h.engine.profileAccess } }));
  const id = await h.engine.beginLogin();
  assert.ok(await h.engine.acceptLogin(id, await authApi.login(signUp)));
  const me = await profile.me();
  assert.equal(me.userId, 1);
  assert.ok(await h.engine.confirmUser(h.engine.profileAccess(), me));
  const pause = defer();
  fixture.delayRefresh(() => pause.promise);
  const jobs = Array.from({ length: 11 }, () => h.engine.refresh());
  assert.ok(jobs.every(job => job === jobs[0]));
  pause.resolve();
  assert.equal((await jobs[0]).outcome, 'refreshed');
  assert.equal(fixture.hits.refresh, 1);
  fixture.setMode('lost-response');
  assert.equal((await h.engine.refresh()).outcome, 'reauthRequired');
  const again = harness({ memory, api: authApi, nextScope: { environment: env.name, origin: env.apiOrigin } });
  assert.equal((await again.engine.restore()).reason, 'refresh-uncertain');
  assert.equal((await again.engine.refresh()).outcome, 'unavailable');
  assert.equal(fixture.hits.refresh, 2);

  fixture.setMode(undefined);
  const allow = await again.engine.beginLogin();
  const pair = await authApi.login(signUp);
  assert.ok(await again.engine.acceptLogin(allow, pair));
  const rotated = await authApi.refresh({ refreshToken: pair.refreshToken });
  await assert.rejects(authApi.refresh({ refreshToken: pair.refreshToken }), { status: 401, serverCode: 'MOBILE_AUTH_002' });
  await assert.rejects(authApi.refresh({ refreshToken: rotated.refreshToken }), { status: 401, serverCode: 'MOBILE_AUTH_002' });
  assert.deepEqual(await again.engine.signOut(), { local: 'cleared', remote: 'confirmed' });
  assert.equal(fixture.hits.logout, 1);
  const expired = await authApi.login(signUp);
  fixture.expireSessions();
  await assert.rejects(authApi.refresh({ refreshToken: expired.refreshToken }), { status: 401, serverCode: 'MOBILE_AUTH_002' });
});
