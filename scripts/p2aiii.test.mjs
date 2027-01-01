import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createElement, StrictMode } from 'react';
import { act, create } from 'react-test-renderer';

import { ApiError } from '../src/api/errors.ts';
import { readEnvironment } from '../src/config/environment.ts';
import { createQueryClient } from '../src/query/client.ts';
import { publicProfileImage } from '../src/features/account/profileImage.ts';
import { createAuthApplication } from '../src/features/auth/application.ts';
import { loginMessage, logoutMessage, registrationFailure } from '../src/features/auth/authMessages.ts';
import { canFinishLogin, readAuthDestination } from '../src/features/auth/navigation/returnPath.ts';
import { useSignup } from '../src/features/auth/signup/useSignup.ts';
import { createSessionStorage } from '../src/features/auth/storage/sessionStorage.ts';
import { isLoginInput, isSignupNickname, isSignupPassword } from '../src/features/auth/validation/authValidation.ts';
import { fixtureCode, fixturePassword } from './p2ai-fixture.mjs';
import { fixtureInput, startIntegrationFixture } from './p2aii-fixture.mjs';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const email = 'new@auth-fixture.invalid';
const secondEmail = 'other@auth-fixture.invalid';
const signupInput = { email, nickname: 'New Member', password: fixturePassword,
  confirmPassword: fixturePassword, verificationCode: fixtureCode };
const rejected = (status, serverCode) => new ApiError('input', { status, serverCode });

function delayed() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

async function formHarness(t, api = {}, clock) {
  const ports = {
    async sendSignupEmail() {},
    async verifySignupEmail() {},
    async signup() {},
    ...api,
  };
  let form;
  function Probe() {
    form = useSignup(ports, clock);
    return null;
  }
  let root;
  await act(async () => { root = create(createElement(StrictMode, null, createElement(Probe))); });
  t.after(async () => { if (root) await act(async () => root.unmount()); });
  return {
    get form() { return form; },
    editEmail: async value => act(async () => form.editEmail(value)),
    send: async () => act(async () => { await form.send(); }),
    code: async value => act(async () => form.changeCode(value)),
    verify: async () => act(async () => { await form.verify(); }),
    details: async () => act(async () => {
      form.changeField('nickname', signupInput.nickname);
      form.changeField('password', signupInput.password);
      form.changeField('confirmPassword', signupInput.confirmPassword);
    }),
    agree: async () => act(async () => {
      form.changeAgreement('terms', true);
      form.changeAgreement('privacy', true);
    }),
    submit: async () => { let result; await act(async () => { result = await form.signup(); }); return result; },
    async unmount() { await act(async () => root.unmount()); root = null; },
  };
}

async function verified(harness) {
  await harness.editEmail(email);
  await harness.send();
  await harness.code(fixtureCode);
  await harness.verify();
}

test('login preserves case, accepts legacy password rules, rejects missing and oversized values', () => {
  assert.equal(isLoginInput({ email: 'Owner@Example.test', password: ' legacy ' }), true);
  assert.equal(isLoginInput({ email: 'owner', password: 'word' }), false);
  assert.equal(isLoginInput({ email, password: '   ' }), false);
  assert.equal(isLoginInput({ email, password: 'x'.repeat(129) }), false);
  assert.equal(isLoginInput({ email: 'a'.repeat(254) + '@t', password: 'x' }), false);
  assert.equal(isSignupPassword('legacy'), false);
  assert.equal(isSignupPassword('Example9!'), true);
  assert.equal(isSignupPassword('Example9#'), false);
  assert.equal(isSignupNickname('리눅스 회원'), true);
  assert.equal(isSignupNickname(' x!'), false);
});

test('validated destinations accept only exact existing internal routes and current authenticated generation', () => {
  for (const value of ['/exam', '/community', '/account', '/account/profile']) assert.equal(readAuthDestination(value), value);
  for (const value of ['/dictionary', '/login', '/signup', '/exam/session', '/account/profile?userId=2',
    '/account/profile#member', '//remote.test/exam', 'https://remote.test/account', 'linubapp://exam',
    '/%65xam', '/exam/', '/EXAM', ['/exam'], ['/exam', '/account'], undefined]) {
    assert.equal(readAuthDestination(value), '/', String(value));
  }
  assert.equal(canFinishLogin(5, 5, true), true);
  assert.equal(canFinishLogin(5, 6, true), false);
  assert.equal(canFinishLogin(5, 5, false), false);
});

test('authentication UI messages distinguish credentials, session recovery, and each locally observable logout outcome', () => {
  const badLogin = loginMessage({ outcome: 'failed', kind: 'authentication', serverCode: 'MOBILE_AUTH_001' });
  assert.match(badLogin, /이메일 또는 비밀번호/);
  for (const kind of ['network', 'timeout', 'server', 'format', 'configuration']) {
    assert.notEqual(loginMessage({ outcome: 'failed', kind }), badLogin);
  }
  assert.match(loginMessage({ outcome: 'reauthRequired', reason: 'refresh-uncertain' }), /갱신 결과/);
  assert.match(logoutMessage({ local: 'cleared', remote: 'unconfirmed' }), /서버 세션 종료는 아직/);
  assert.match(logoutMessage({ local: 'blocked', remote: 'unconfirmed' }), /자동 복구를 차단/);
  assert.match(logoutMessage({ local: 'unconfirmed', remote: 'skipped' }), /삭제를 확인하지 못했어요/);
});

test('profile photos permit BE public profile filenames and never forward arbitrary or private URLs', () => {
  const environment = readEnvironment('production', 'https://app.example', false);
  const expected = 'https://app.example/images/profile/a-33.webp';
  assert.equal(publicProfileImage(environment, 'profile/a-33.webp'), expected);
  assert.equal(publicProfileImage(environment, expected), expected);
  for (const url of [null, 'https://other.example/images/profile/x.png', '//other.example/images/profile/x.png',
    '/api/v1/images/profile/x.jpg', 'profile/../../x.jpg', 'profile/%2e%2e.jpg', 'profile/x.svg', 'profile/x.jpg?token=1']) {
    assert.equal(publicProfileImage(environment, url), null);
  }
});

test('React signup keeps exact proof in memory, requires both consents, and submits only the existing DTO', async t => {
  const calls = [];
  const harness = await formHarness(t, { async signup(input) { calls.push(input); } });
  await verified(harness);
  assert.equal(harness.form.phase, 'verified');
  assert.equal(harness.form.code, '');
  await harness.details();
  assert.equal(await harness.submit(), false);
  assert.match(harness.form.errors.agreements, /필수/);
  assert.equal(calls.length, 0);
  await harness.agree();
  assert.equal(await harness.submit(), true);
  assert.deepEqual(calls, [signupInput]);
  assert.equal(harness.form.phase, 'succeeded');
  assert.equal(harness.form.fields.password, '');
  assert.equal(harness.form.code, '');
});

test('React signup blocks multiple sends synchronously before the first render update', async t => {
  const response = delayed();
  let sends = 0;
  const harness = await formHarness(t, { sendSignupEmail() { sends++; return response.promise; } });
  await harness.editEmail(email);
  await act(async () => {
    const first = harness.form.send();
    const second = harness.form.send();
    response.resolve();
    await Promise.all([first, second]);
  });
  assert.equal(sends, 1);
  assert.equal(harness.form.phase, 'sent');
});

test('React signup discards a send and a verify reply after editing the currently selected email', async t => {
  for (const step of ['sendSignupEmail', 'verifySignupEmail']) {
    const response = delayed();
    let signal;
    const harness = await formHarness(t, { [step](_input, requestSignal) { signal = requestSignal; return response.promise; } });
    await harness.editEmail(email);
    if (step === 'verifySignupEmail') {
      await harness.send();
      await harness.code(fixtureCode);
    }
    let pending;
    await act(async () => { pending = step === 'sendSignupEmail' ? harness.form.send() : harness.form.verify(); });
    await harness.editEmail(secondEmail);
    assert.equal(signal.aborted, true);
    await act(async () => { response.resolve(); await pending; });
    assert.equal(harness.form.email, secondEmail);
    assert.equal(harness.form.phase, 'idle');
    assert.equal(harness.form.remaining, undefined);
    assert.equal(harness.form.code, '');
  }
});

test('resend supersedes verification and subsequent native screen cleanup aborts the active request', async t => {
  const response = delayed();
  let firstSignal;
  let sends = 0;
  const harness = await formHarness(t, {
    async sendSignupEmail() { sends++; },
    verifySignupEmail(_input, signal) { firstSignal = signal; return response.promise; },
  });
  await harness.editEmail(email);
  await harness.send();
  await harness.code(fixtureCode);
  let old;
  await act(async () => { old = harness.form.verify(); });
  await harness.send();
  assert.equal(firstSignal.aborted, true);
  await act(async () => { response.resolve(); await old; });
  assert.equal(sends, 2);
  assert.equal(harness.form.phase, 'sent');
  assert.equal(harness.form.code, '');
  await harness.code(fixtureCode);
  await harness.verify();
  assert.equal(harness.form.phase, 'verified');
  await harness.details();
  await act(async () => harness.form.unlockEmail());
  assert.equal(harness.form.fields.password, '');
  assert.equal(harness.form.phase, 'idle');
  await harness.unmount();
});

test('registration treats EMAIL_004 as requiring fresh proof and distinguishes expiration and attempt limits', async t => {
  for (const code of ['EMAIL_004', 'EMAIL_005', 'EMAIL_007', 'EMAIL_009', 'EMAIL_010']) {
    const harness = await formHarness(t, { async verifySignupEmail() { throw rejected(400, code); } });
    await verified(harness);
    assert.equal(harness.form.phase, 'expired', code);
    assert.ok(harness.form.message, code);
    assert.equal(harness.form.code, '', code);
  }
  assert.equal(registrationFailure(rejected(409, 'EMAIL_008'), 'send').offerLogin, true);
  assert.equal(registrationFailure(rejected(409, 'USER_004'), 'signup').offerLogin, true);
});

test('signup rejects mismatching fields and ignores a successful proof after its local 30-minute deadline', async t => {
  let now = 1000;
  let signed = 0;
  const harness = await formHarness(t, { async signup() { signed++; } }, () => now);
  await verified(harness);
  await harness.details();
  await harness.agree();
  await act(async () => harness.form.changeField('confirmPassword', 'Other9876!'));
  assert.equal(await harness.submit(), false);
  assert.match(harness.form.errors.confirmPassword, /동일/);
  now += 30 * 60_000;
  await act(async () => harness.form.changeField('confirmPassword', signupInput.password));
  assert.equal(await harness.submit(), false);
  assert.equal(harness.form.phase, 'expired');
  assert.equal(signed, 0);
});

test('uncertain signup removes sensitive state and never submits twice on repeat action', async t => {
  let sends = 0;
  const harness = await formHarness(t, { async signup() { sends++; throw new ApiError('network'); } });
  await verified(harness);
  await harness.details();
  await harness.agree();
  assert.equal(await harness.submit(), false);
  assert.equal(await harness.submit(), false);
  assert.equal(sends, 1);
  assert.equal(harness.form.phase, 'signup-uncertain');
  assert.equal(harness.form.offerLogin, true);
  assert.equal(harness.form.fields.password, '');
  assert.equal(harness.form.code, '');
});

function appFor(origin) {
  const environment = readEnvironment('local', origin, true);
  const records = new Map();
  const store = {
    async get(key) { return records.get(key) ?? null; },
    async set(key, value) { records.set(key, value); },
    async remove(key) { records.delete(key); },
  };
  const storage = createSessionStorage({ secure: store, local: store, namespace: 'fixture',
    scope: { environment: environment.name, origin }, newId: randomUUID });
  return createAuthApplication({ environment, storage, queryClient: createQueryClient(), newId: randomUUID,
    lifecycle: { get: () => ({ ready: true, active: true, online: true }), subscribe: () => () => {} } });
}

test('loopback fixture limits five wrong verification attempts, rejects expired code, and only accepts the current resend', async t => {
  const fixture = await startIntegrationFixture();
  t.after(() => fixture.close());
  const { api, client } = appFor(fixture.origin);
  await assert.rejects(api.sendSignupEmail({ email: fixtureInput('A').email }), { serverCode: 'EMAIL_008' });
  const verify = code => api.verifySignupEmail({ email, code, purpose: 'REGISTER' });
  await api.sendSignupEmail({ email });
  for (let i = 0; i < 4; i++) await assert.rejects(verify('000000'), { serverCode: 'EMAIL_003' });
  await assert.rejects(verify('000000'), { serverCode: 'EMAIL_005' });
  await api.sendSignupEmail({ email });
  await client.request('/fixture/control', { method: 'POST', body: { action: 'code-expire', email } });
  await assert.rejects(verify(String(Number(fixtureCode) + 1)), { serverCode: 'EMAIL_007' });
  await api.sendSignupEmail({ email });
  await assert.rejects(verify(fixtureCode), { serverCode: 'EMAIL_003' });
  await verify(String(Number(fixtureCode) + 2));
  await assert.rejects(verify('000000'), { serverCode: 'EMAIL_004' });
  await api.signup({ ...signupInput, verificationCode: String(Number(fixtureCode) + 2) });
  await assert.rejects(api.signup({ ...signupInput, verificationCode: String(Number(fixtureCode) + 2) }), {
    serverCode: 'EMAIL_010',
  });
});

test('real signup remains anonymous until login, and a lost 201 permits login without resubmission', async t => {
  const fixture = await startIntegrationFixture();
  t.after(() => fixture.close());
  const app = appFor(fixture.origin);
  await app.retryRecovery();
  await app.api.sendSignupEmail({ email });
  await app.api.verifySignupEmail({ email, code: fixtureCode, purpose: 'REGISTER' });
  await app.client.request('/fixture/control', { method: 'POST', body: { action: 'signup-lost' } });
  await assert.rejects(app.api.signup(signupInput), { kind: 'network' });
  assert.equal(app.session.snapshot().phase, 'anonymous');
  assert.equal(fixture.hits.login, 0);
  assert.equal((await app.client.request('/fixture/stats')).signup, 1);
  assert.deepEqual(await app.login({ email, password: fixturePassword }), { outcome: 'authenticated' });
  assert.equal(app.session.snapshot().user.nickname, signupInput.nickname);
});

test('leaving a real login during me aborts only its unconfirmed generation and immediately hides protection', async t => {
  const fixture = await startIntegrationFixture();
  t.after(() => fixture.close());
  const app = appFor(fixture.origin);
  await app.client.request('/fixture/control', { method: 'POST', body: { action: 'me-delay' } });
  const controller = new AbortController();
  const login = app.login(fixtureInput('A'), controller.signal);
  for (let count = 0; fixture.hits.me === 0 && count < 80; count++) {
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  assert.equal(fixture.hits.me, 1);
  assert.equal(app.session.snapshot().user, null);
  controller.abort();
  assert.equal((await login).outcome, 'superseded');
  assert.equal(app.session.snapshot().user, null);
  assert.equal((await app.login(fixtureInput('B'))).outcome, 'authenticated');
  assert.equal(app.session.snapshot().user.nickname, 'Fixture-B');
});
