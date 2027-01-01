import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import { createElement as h, StrictMode, useEffect } from 'react';
import { act, create } from 'react-test-renderer';

import { createApiClient } from '../src/api/client.ts';
import { readEnvironment } from '../src/config/environment.ts';
import { createAuthApplication } from '../src/features/auth/application.ts';
import { AuthProvider, ProtectedContent, useAuth } from '../src/features/auth/context/AuthProvider.ts';
import { createSessionStorage } from '../src/features/auth/storage/sessionStorage.ts';
import { createQueryClient, privateQueryKey, publicQueryKey } from '../src/query/client.ts';
import { fixtureUser, makePair } from './p2ai-fixture.mjs';
import { fixtureInput, startIntegrationFixture } from './p2aii-fixture.mjs';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const base = Date.parse('2027-01-01T00:00:00Z');
const environment = readEnvironment('local', 'http://127.0.0.1:28702', true);
const A = { ...fixtureUser, nickname: 'A' };
const B = { ...fixtureUser, userId: 2, nickname: 'B', certificated: true };
const recordKey = 'linub.auth.fixture.record';
const input = fixtureInput('A');
const json = (value, status = 200) => Response.json(value, { status });
const failure = (status, code = 'FIXTURE_ERROR') => json({ success: false, code, message: 'Fixture' }, status);
const read = (app, opts) => app.client.request('/protected', { auth: 'required', replay: 'safe-read', ...opts });

function gate() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

async function until(assertion) {
  for (let i = 0; i < 100 && !assertion(); i++) await new Promise(resolve => setImmediate(resolve));
  assert.ok(assertion(), 'condition did not become true');
}

function network(initial) {
  const listeners = new Set();
  let state = { ready: true, active: true, online: true, ...initial };
  return {
    listeners, get: () => state,
    subscribe(callback) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    update(next) {
      state = { ...state, ...next };
      listeners.forEach(listener => listener());
    },
  };
}

function memory() {
  const records = new Map();
  const markers = new Map();
  const hooks = {};
  const port = (values, secure = false) => ({
    async get(key) {
      if (secure) await hooks.read?.();
      return values.get(key) ?? null;
    },
    async set(key, value) {
      if (secure) await hooks.write?.(JSON.parse(value));
      else await hooks.marker?.();
      values.set(key, value);
    },
    async remove(key) {
      if (secure) await hooks.remove?.();
      values.delete(key);
    },
  });
  return { records, hooks, secure: port(records, true), local: port(markers) };
}

function harness({
  persisted = memory(), lifecycle = network(), clock = { value: base },
  origin = environment.apiOrigin, namespace = 'fixture', transport, handlers = {},
} = {}) {
  const env = readEnvironment('local', origin, true);
  const scope = { environment: env.name, origin };
  const now = () => clock.value;
  const storage = createSessionStorage({ ...persisted, scope, namespace, newId: randomUUID, now });
  const queryClient = createQueryClient();
  const pathKeys = {
    '/api/v1/auth/mobile/login': 'login', '/api/v1/auth/mobile/refresh': 'refresh',
    '/api/v1/auth/mobile/logout': 'logout', '/api/v1/users/me': 'me', '/protected': 'protected',
  };
  const hits = { login: 0, refresh: 0, me: 0, logout: 0, protected: 0, public: 0 };
  let index = 100;
  const outcomes = {
    login: () => json(makePair(++index, now())),
    refresh: () => json(makePair(++index, now())),
    me: () => json(A),
    logout: () => new Response(null, { status: 204 }),
    protected: () => json({ alias: 'A' }),
    public: () => json({ public: true }),
  };
  const fetch = transport ?? ((_url, request) => {
    const url = new URL(_url);
    const key = pathKeys[url.pathname] ?? 'public';
    const hit = ++hits[key];
    return (handlers[key] ?? outcomes[key])(request, hit, url);
  });
  const app = createAuthApplication({ storage, environment: env, queryClient, lifecycle, newId: randomUUID, now,
    transport: fetch });
  return { app, persisted, storage, queryClient, lifecycle, hits, handlers, clock };
}

async function seed(harness, updates = {}) {
  const { storage, clock } = harness;
  const opened = await storage.open();
  const pair = makePair(42, clock.value);
  const record = { ...storage.scope, schemaVersion: 1, installationId: opened.installationId, sessionRecordId: randomUUID(),
    userId: String(A.userId), refreshToken: pair.refreshToken, refreshExpiresAt: pair.refreshExpiresAt,
    refreshPending: false, ...updates };
  assert.equal(await storage.write(record, () => true), 'saved');
  return record;
}

function reactView(app, { strict = true, effects, children } = {}) {
  let instance;
  let value;
  const statuses = [];
  function Probe({ label }) {
    value = useAuth();
    statuses.push(value.status);
    useEffect(() => { effects?.push('mount'); return () => effects?.push('unmount'); }, []);
    return h('public-screen', { label },
      h(ProtectedContent, { fallback: h('blocked') }, children ?? h('protected-user', { alias: value.user?.nickname })));
  }
  function tree(runtime, label) {
    const provider = h(AuthProvider, { application: runtime }, h(Probe, { label }));
    return strict ? h(StrictMode, null, provider) : provider;
  }
  return {
    get value() { return value; }, get root() { return instance.root; }, statuses,
    async mount(runtime = app) { await act(async () => { instance = create(tree(runtime, 'initial')); }); },
    async update(runtime = app) { await act(async () => instance.update(tree(runtime, 'rerender'))); },
    async unmount() { await act(async () => instance.unmount()); },
  };
}

test('React StrictMode boots once, publishes stable snapshots, keeps public content and tears down subscriptions', async () => {
  const started = gate();
  const release = gate();
  const setup = harness();
  let reads = 0;
  setup.persisted.hooks.read = async () => { reads++; started.resolve(); await release.promise; };
  const effects = [];
  const view = reactView(setup.app, { effects });
  const original = setup.app.session.snapshot();
  await view.mount();
  await started.promise;
  assert.equal(view.value.status, 'booting');
  assert.equal(view.value.isBooting, true);
  assert.ok(view.root.findByType('blocked'));
  assert.ok(view.root.findByType('public-screen'));
  assert.equal(setup.app.session.snapshot(), original);
  await view.update();
  assert.equal(setup.lifecycle.listeners.size, 1);
  assert.deepEqual(effects, ['mount', 'unmount', 'mount']);
  await act(async () => { release.resolve(); await until(() => setup.app.session.snapshot().phase === 'anonymous'); });
  assert.equal(view.value.needsLogin, true);
  assert.equal(reads, 1);
  assert.equal(setup.hits.refresh, 0);
  await view.unmount();
  assert.equal(setup.lifecycle.listeners.size, 0);
  await view.mount();
  assert.equal(view.value.status, 'anonymous');
  assert.equal(reads, 1);
  await view.unmount();
});

test('React restores stored session with one refresh and checks certificate and public context', async () => {
  const release = gate();
  const started = gate();
  const setup = harness({ handlers: {
    refresh: async () => { started.resolve(); await release.promise; return json(makePair(43, base)); },
    me: () => json(B),
  }, lifecycle: network({ ready: false }) });
  await seed(setup, { userId: String(B.userId) });
  const view = reactView(setup.app);
  await view.mount();
  assert.equal(setup.hits.refresh, 0);
  await act(async () => {
    setup.lifecycle.update({ ready: true });
    setup.lifecycle.update({ ready: true });
    const retry = setup.app.retryRecovery();
    await started.promise;
    release.resolve();
    assert.equal((await retry).outcome, 'authenticated');
  });
  assert.deepEqual(view.value.scope, { userId: String(B.userId), generation: 0 });
  assert.equal(view.value.isCertified, true);
  assert.equal(view.root.findByType('protected-user').props.alias, 'B');
  const exposed = JSON.stringify(view.value);
  for (const field of ['accessToken', 'refreshToken', 'password', 'verificationCode', 'sessionRecordId']) {
    assert.ok(!exposed.includes(field));
  }
  assert.equal(setup.hits.refresh, 1);
  assert.equal(setup.hits.me, 1);
  await view.unmount();
});

test('replacing a mounted runtime discards old async renders and removes its lifecycle subscription', async () => {
  const started = gate();
  const release = gate();
  const old = harness({ handlers: {
    me: async () => { started.resolve(); await release.promise; return json(A); },
  } });
  await seed(old);
  const fresh = harness({ handlers: { me: () => json(B) } });
  const view = reactView(old.app);
  await view.mount();
  await started.promise;
  await view.update(fresh.app);
  await act(async () => { await fresh.app.login(fixtureInput('B')); });
  assert.equal(old.lifecycle.listeners.size, 0);
  assert.equal(fresh.lifecycle.listeners.size, 1);
  await act(async () => { release.resolve(); await until(() => old.app.session.snapshot().user !== null); });
  assert.equal(view.value.user.nickname, 'B');
  await view.unmount();
  assert.equal(fresh.lifecycle.listeners.size, 0);
});

test('missing configuration leaves React public content available and blocks transport before dispatch', async () => {
  const view = reactView(null);
  await view.mount();
  assert.equal(view.value.status, 'recoverable');
  assert.equal(view.value.reason, 'configuration');
  assert.equal(view.value.canRetryRecovery, false);
  assert.equal(view.value.canAccessProtected, false);
  assert.equal((await view.value.login(input)).kind, 'configuration');
  assert.ok(view.root.findByType('public-screen'));
  const client = createApiClient(() => readEnvironment(undefined, undefined, true), {
    fetch() { assert.fail('unconfigured request dispatched'); },
  });
  await assert.rejects(client.request('/public'), { kind: 'configuration' });
  await view.unmount();
});

test('login saves before me and blocks protected content and duplicate login until confirmation', async () => {
  const started = gate();
  const release = gate();
  const setup = harness({ handlers: { me: async () => {
    assert.equal((await setup.storage.open()).status, 'ready');
    started.resolve();
    await release.promise;
    return json(A);
  } } });
  const view = reactView(setup.app);
  await view.mount();
  let login;
  await act(async () => { login = view.value.login(input); await started.promise; });
  assert.equal(view.value.canAccessProtected, false);
  assert.ok(view.root.findByType('blocked'));
  await assert.rejects(read(setup.app), { kind: 'authentication' });
  assert.deepEqual(await view.value.login(input), { outcome: 'busy' });
  await act(async () => {
    release.resolve();
    assert.equal((await login).outcome, 'authenticated');
  });
  assert.equal(view.value.isCertified, false);
  assert.equal(view.root.findByType('protected-user').props.alias, 'A');
  assert.equal(setup.hits.login, 1);
  await view.unmount();
});

test('login validation, credentials, server, network and invalid success never expose a profile', async () => {
  const { app, hits } = harness({ handlers: { login: (_options, hit) => {
    if (hit === 1) return failure(401, 'MOBILE_AUTH_001');
    if (hit === 2) return failure(503);
    if (hit === 3) throw new Error('socket closed');
    return json({});
  } } });
  assert.equal((await app.login({ email: '', password: '' })).kind, 'input');
  assert.equal(hits.login, 0);
  assert.deepEqual(await app.login(input), { outcome: 'failed', kind: 'authentication', status: 401, serverCode: 'MOBILE_AUTH_001' });
  for (const kind of ['server', 'network', 'format']) {
    const result = await app.login(input);
    assert.equal(result.outcome, 'failed');
    assert.equal(result.kind, kind);
    assert.equal(app.session.snapshot().phase, 'anonymous');
  }
  assert.equal(hits.me, 0);
});

test('failed SecureStore write keeps login unconfirmed and attempts revocation', async () => {
  const setup = harness();
  setup.persisted.hooks.write = () => { throw new Error('write failed'); };
  assert.deepEqual(await setup.app.login(input), { outcome: 'reauthRequired', reason: 'storage' });
  assert.equal(setup.hits.me, 0);
  assert.equal(setup.hits.logout, 1);
  assert.equal(setup.app.session.snapshot().user, null);
});

test('503, network and malformed me recheck the prepared access without another rotation', async () => {
  const { app, hits } = harness({ handlers: { me: (_opts, hit) => {
    if (hit === 1) return failure(503);
    if (hit === 2) throw new Error('socket closed');
    if (hit === 3) return json({});
    return json(A);
  } } });
  assert.deepEqual(await app.login(input), { outcome: 'recoverable', reason: 'profile-unavailable' });
  await assert.rejects(read(app), { kind: 'authentication' });
  assert.deepEqual(await app.retryRecovery(), { outcome: 'recoverable', reason: 'profile-unavailable' });
  assert.deepEqual(await app.retryRecovery(), { outcome: 'recoverable', reason: 'profile-format' });
  assert.equal((await app.retryRecovery()).outcome, 'authenticated');
  assert.equal(hits.refresh, 0);
  assert.equal(hits.me, 4);
  assert.equal(app.session.snapshot().accessVersion, 1);
});

test('/me 401 gets at most one explicit rotation during login and no additional cold-start rotation', async () => {
  const recoverable = harness({ handlers: { me: (_opts, hit) => hit === 1 ? failure(401) : json(A) } });
  assert.equal((await recoverable.app.login(input)).outcome, 'authenticated');
  assert.equal(recoverable.hits.refresh, 1);
  assert.equal(recoverable.hits.me, 2);
  const rejected = harness({ handlers: { me: () => failure(401) } });
  assert.deepEqual(await rejected.app.login(input), { outcome: 'reauthRequired', reason: 'rejected' });
  assert.equal(rejected.hits.refresh, 1);
  assert.equal(rejected.hits.me, 2);
  const restored = harness({ handlers: { me: () => failure(401) } });
  await seed(restored);
  assert.deepEqual(await restored.app.retryRecovery(), { outcome: 'reauthRequired', reason: 'rejected' });
  assert.equal(restored.hits.refresh, 1);
  assert.equal(restored.hits.me, 1);
});

test('/me 403 and mismatched restored account invalidate credentials and keep the profile hidden', async () => {
  const forbidden = harness({ handlers: { me: () => failure(403) } });
  assert.deepEqual(await forbidden.app.login(input), { outcome: 'reauthRequired', reason: 'profile-forbidden' });
  assert.equal(forbidden.hits.refresh, 0);
  assert.equal((await forbidden.storage.open()).status, 'missing');
  const restored = harness({ handlers: { me: () => json(B) } });
  await seed(restored);
  assert.deepEqual(await restored.app.retryRecovery(), { outcome: 'reauthRequired', reason: 'account-mismatch' });
  assert.equal(restored.app.session.snapshot().user, null);
  assert.equal(restored.hits.refresh, 1);
});

test('cold pending, expired, damaged, unavailable storage and service namespace do not dispatch', async () => {
  const failures = [
    ['refresh-uncertain', { refreshPending: true }],
    ['expired', { refreshExpiresAt: new Date(base).toISOString() }],
    ['damaged', {}],
    ['storage', {}],
  ];
  for (const [reason, update] of failures) {
    const setup = harness();
    await seed(setup, update);
    if (reason === 'damaged') setup.persisted.records.set(recordKey, '{');
    if (reason === 'storage') setup.persisted.hooks.read = () => { throw new Error('read failed'); };
    const value = await setup.app.retryRecovery();
    assert.equal(value.outcome, reason === 'storage' ? 'recoverable' : 'reauthRequired');
    assert.equal(value.reason, reason);
    assert.equal(setup.hits.refresh, 0);
    assert.equal(setup.hits.me, 0);
    assert.equal(setup.app.session.snapshot().user, null);
  }
  const fixture = harness();
  await seed(fixture);
  const service = harness({ persisted: fixture.persisted, namespace: 'service' });
  assert.equal((await service.app.retryRecovery()).outcome, 'anonymous');
  assert.equal((await fixture.storage.open()).status, 'ready');
});

test('offline cold start waits for foreground reconnect and keeps a previously confirmed user during temporary outage', async () => {
  const lifecycle = network({ online: false, active: false });
  const setup = harness({ lifecycle });
  await seed(setup);
  const disconnect = setup.app.connect();
  assert.deepEqual(await setup.app.retryRecovery(), { outcome: 'recoverable', reason: 'offline' });
  await assert.rejects(read(setup.app), { kind: 'authentication' });
  lifecycle.update({ online: true });
  assert.equal(setup.hits.refresh, 0);
  lifecycle.update({ active: true });
  await until(() => setup.app.session.snapshot().user !== null);
  assert.equal(setup.hits.refresh, 1);
  lifecycle.update({ online: false });
  setup.handlers.me = () => failure(503);
  assert.equal((await setup.app.retryRecovery()).outcome, 'recoverable');
  assert.equal(setup.app.session.snapshot().user.nickname, 'A');
  lifecycle.update({ online: true });
  await until(() => setup.hits.me === 2);
  assert.equal(setup.hits.refresh, 1);
  disconnect();
});

test('short foreground interruptions preserve valid access, near expiry shares refresh with user recovery', async () => {
  const setup = harness({ handlers: { refresh: (_options, hit) => json(makePair(hit + 190, setup.clock.value)) } });
  const { app, lifecycle, hits, clock } = setup;
  const disconnect = app.connect();
  await until(() => app.session.snapshot().phase === 'anonymous');
  await app.login(input);
  lifecycle.update({ active: false });
  lifecycle.update({ active: true });
  await until(() => app.session.snapshot().phase === 'authenticated');
  assert.equal(hits.refresh, 0);
  clock.value += 875_000;
  lifecycle.update({ active: false });
  lifecycle.update({ active: true });
  const first = app.retryRecovery();
  const second = app.retryRecovery();
  assert.equal(first, second);
  assert.equal((await first).outcome, 'authenticated');
  assert.equal(hits.refresh, 1);
  assert.equal(app.session.snapshot().accessVersion, 2);
  disconnect();
});

test('reconnect clears a pre-dispatch offline recovery using a still-valid verified access', async () => {
  const { app, lifecycle, hits } = harness();
  const disconnect = app.connect();
  await until(() => app.session.snapshot().phase === 'anonymous');
  await app.login(input);
  lifecycle.update({ online: false });
  assert.deepEqual(await app.session.refresh(), { outcome: 'recoverable', reason: 'offline' });
  lifecycle.update({ online: true });
  await until(() => app.session.snapshot().phase === 'authenticated');
  assert.equal(hits.refresh, 0);
  assert.equal(hits.me, 2);
  disconnect();
});

test('concurrent and delayed 401 share one rotation, caller abort does not cancel the shared refresh', async () => {
  const refreshStarted = gate();
  const releaseRefresh = gate();
  const release401 = gate();
  const setup = harness({ handlers: {
    protected: async (options, hit) => {
      if (new Headers(options.headers).get('Authorization').includes('access201')) return json({ alias: 'A' });
      if (hit === 3) await release401.promise;
      return failure(401);
    },
    refresh: async () => { refreshStarted.resolve(); await releaseRefresh.promise; return json(makePair(201, base)); },
  } });
  await setup.app.login(input);
  const caller = new AbortController();
  const cancelled = assert.rejects(read(setup.app, { signal: caller.signal }), { kind: 'cancelled' });
  const current = read(setup.app);
  const delayed = read(setup.app);
  await refreshStarted.promise;
  caller.abort();
  await cancelled;
  releaseRefresh.resolve();
  assert.deepEqual(await current, { alias: 'A' });
  release401.resolve();
  assert.deepEqual(await delayed, { alias: 'A' });
  assert.equal(setup.hits.refresh, 1);
  assert.equal(setup.hits.protected, 5);
});

test('unmarked GET, mutation, 403 and 503 never rotate or invalidate; eligible replay has one attempt', async () => {
  const setup = harness({ handlers: {
    protected: (_options, hit) => failure([401, 401, 403, 503, 401, 401][hit - 1]),
    refresh: () => json(makePair(202, base)),
  } });
  const { app, hits } = setup;
  await app.login(input);
  await assert.rejects(app.client.request('/protected', { auth: 'required' }), { status: 401 });
  await assert.rejects(read(app, { method: 'POST', body: {} }), { status: 401 });
  await assert.rejects(read(app), { status: 403 });
  await assert.rejects(read(app), { status: 503 });
  assert.equal(hits.refresh, 0);
  assert.ok(app.session.snapshot().user);
  await assert.rejects(read(app), { status: 401 });
  assert.equal(hits.refresh, 1);
  assert.equal(hits.protected, 6);
  assert.deepEqual(await app.client.request('/public'), { public: true });
});

test('account switch removes old private queries, aborts transport and rejects late mutation UI commits', async () => {
  const started = gate();
  const release = gate();
  let transportSignal;
  const setup = harness({ handlers: {
    me: (_options, hit) => json(hit === 1 ? A : B),
    protected: async (options, hit) => {
      if (hit === 1) transportSignal = options.signal;
      if (hit === 2) started.resolve();
      await release.promise;
      return json({ alias: 'A' });
    },
  } });
  const { app, queryClient } = setup;
  await app.login(input);
  const scope = { userId: String(A.userId), generation: app.session.snapshot().generation };
  const publicKey = publicQueryKey(environment, ['preserved']);
  const oldKey = privateQueryKey(environment, scope, ['pending']);
  queryClient.setQueryData(publicKey, 'public');
  queryClient.setQueryData(privateQueryKey(environment, scope, ['cached']), 'A');
  assert.equal(app.canCommitProtected(scope), true);
  const query = assert.rejects(queryClient.fetchQuery({ queryKey: oldKey, queryFn: ({ signal }) => read(app, { signal }) }));
  const mutation = assert.rejects(read(app, { method: 'POST', body: {} }), { kind: 'cancelled' });
  await started.promise;
  const switching = app.login(fixtureInput('B'));
  assert.equal(app.session.snapshot().user, null);
  assert.equal(app.canCommitProtected(scope), false);
  assert.equal(transportSignal.aborted, true);
  assert.equal((await switching).outcome, 'authenticated');
  assert.equal(app.session.snapshot().user.nickname, 'B');
  release.resolve();
  await Promise.all([query, mutation]);
  assert.equal(queryClient.getQueryData(publicKey), 'public');
  assert.equal(queryClient.getQueryData(oldKey), undefined);
  assert.equal(queryClient.getQueryCache().getAll().length, 1);
});

test('the same Query triggering terminal 401 can be cancelled and removed without deadlock', { timeout: 1500 }, async () => {
  const { app, queryClient, hits } = harness({ handlers: {
    protected: () => failure(401), refresh: () => failure(401, 'MOBILE_AUTH_002'),
  } });
  await app.login(input);
  const scope = { userId: String(A.userId), generation: app.session.snapshot().generation };
  const key = privateQueryKey(environment, scope, ['caused-401']);
  await assert.rejects(queryClient.fetchQuery({ queryKey: key, queryFn: ({ signal }) => read(app, { signal }) }));
  await until(() => queryClient.getQueryState(key) === undefined);
  assert.equal(app.session.snapshot().phase, 'reauthRequired');
  assert.equal(hits.refresh, 1);
});

test('a switch invalidates in-flight 401 rotation and its joined manual recovery before opening B', async () => {
  const started = gate();
  const release = gate();
  const completed = gate();
  let refreshSignal;
  const setup = harness({ handlers: {
    me: (_options, hit) => json(hit === 1 ? A : B),
    protected: () => failure(401),
    refresh: async options => {
      refreshSignal = options.signal;
      started.resolve();
      await release.promise;
      completed.resolve();
      return json(makePair(203, base));
    },
  } });
  const { app, hits, storage } = setup;
  await app.login(input);
  const previous = assert.rejects(read(app), { kind: 'cancelled' });
  await started.promise;
  const recovery = app.retryRecovery();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(hits.me, 1);
  assert.equal(hits.refresh, 1);
  assert.equal((await app.login(fixtureInput('B'))).outcome, 'authenticated');
  assert.equal(refreshSignal.aborted, true);
  assert.equal((await recovery).outcome, 'superseded');
  release.resolve();
  await Promise.all([completed.promise, previous]);
  assert.equal(app.session.snapshot().user.nickname, 'B');
  assert.equal((await storage.open()).record.userId, String(B.userId));
});

test('logout supersedes slow login and me; late responses cannot overwrite the next account', async () => {
  for (const phase of ['login', 'me']) {
    const started = gate();
    const release = gate();
    const paused = phase === 'login' ? json(makePair(90, base)) : json(A);
    const setup = harness({ handlers: { [phase]: async (_options, hit) => {
      if (hit === 1) { started.resolve(); await release.promise; return paused; }
      return phase === 'login' ? json(makePair(91, base)) : json(B);
    }, ...(phase === 'login' ? { me: () => json(B) } : {}) } });
    const old = setup.app.login(input);
    await started.promise;
    const ending = setup.app.logout();
    assert.equal(setup.app.session.snapshot().user, null);
    assert.equal((await old).outcome, 'superseded');
    assert.equal((await ending).local, 'cleared');
    assert.equal((await setup.app.login(fixtureInput('B'))).outcome, 'authenticated');
    release.resolve();
    assert.equal(setup.app.session.snapshot().user.nickname, 'B');
  }
});

test('offline logout never revives old credentials on launch and distinguishes durable block and storage outage', async () => {
  for (const result of ['cleared', 'blocked', 'unconfirmed']) {
    const setup = harness();
    await setup.app.login(input);
    setup.lifecycle.update({ online: false });
    if (result !== 'cleared') setup.persisted.hooks.remove = () => { throw new Error('remove failed'); };
    if (result === 'unconfirmed') setup.persisted.hooks.marker = () => { throw new Error('marker failed'); };
    assert.deepEqual(await setup.app.logout(), { local: result, remote: 'unconfirmed' });
    assert.equal(setup.hits.logout, 0);
    assert.equal(setup.app.session.snapshot().user, null);
    if (result !== 'unconfirmed') {
      const cold = harness({ persisted: setup.persisted });
      await cold.app.retryRecovery();
      assert.equal(cold.hits.refresh, 0);
      assert.equal(cold.app.session.snapshot().user, null);
    }
  }
});

test('loopback app login, real 401 rotation, cold confirmation and lost response preserve pending across launches', async t => {
  const fixture = await startIntegrationFixture();
  t.after(() => fixture.close());
  const opts = { origin: fixture.origin, transport: globalThis.fetch, clock: { value: Date.now() } };
  const first = harness(opts);
  assert.equal((await first.app.login(input)).outcome, 'authenticated');
  const protectedRead = app => app.client.request('/fixture/protected', { auth: 'required', replay: 'safe-read' });
  const control = action => first.app.client.request('/fixture/control', { method: 'POST', body: { action } });
  await control('expire-access');
  const settled = await Promise.all([protectedRead(first.app), protectedRead(first.app), protectedRead(first.app)]);
  assert.ok(settled.every(reply => reply.alias === 'Fixture-A'));
  assert.equal(fixture.hits.refresh, 1);
  const second = harness({ ...opts, persisted: first.persisted });
  assert.equal((await second.app.retryRecovery()).outcome, 'authenticated');
  assert.equal(fixture.hits.refresh, 2);
  await control('expire-access');
  await control('refresh-lost');
  await assert.rejects(protectedRead(second.app));
  assert.equal(second.app.session.snapshot().reason, 'refresh-uncertain');
  const third = harness({ ...opts, persisted: first.persisted });
  assert.deepEqual(await third.app.retryRecovery(), { outcome: 'reauthRequired', reason: 'refresh-uncertain' });
  assert.equal(fixture.hits.refresh, 3);
});
