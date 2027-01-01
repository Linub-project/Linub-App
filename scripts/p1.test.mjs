import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';

import { createApiClient } from '../src/api/client.ts';
import { ApiError } from '../src/api/errors.ts';
import { readSpringPage } from '../src/api/page.ts';
import { buildApiUrl, serializeQuery } from '../src/api/serialization.ts';
import { readEnvironment } from '../src/config/environment.ts';
import { aboutReturnPath } from '../src/features/account/aboutReturnPath.ts';
import { createQueryClient, privateQueryKey, publicQueryKey, removePrivateQueries, safeReadRetry } from '../src/query/client.ts';
import { colors, tones } from '../src/theme/tokens.ts';
import { contentType, downloadName, multipartLimit, uploadIssue } from '../src/utils/files.ts';
import { formatFileSize, formatServerDateTime, parseServerDateTime } from '../src/utils/format.ts';

const environment = readEnvironment('local', 'http://127.0.0.1:8082', true);
const kind = (expected, status) => error => error instanceof ApiError && error.kind === expected &&
  (status === undefined || error.status === status);
const json = (data, init) => Response.json(data, init);

test('environment validates origins, mock eligibility and HTTPS', () => {
  assert.deepEqual(environment, { name: 'local', apiOrigin: 'http://127.0.0.1:8082', allowMocks: true });
  assert.equal(readEnvironment('local', 'http://10.0.2.2:8082/', true).apiOrigin, 'http://10.0.2.2:8082');
  assert.equal(readEnvironment('staging', 'https://api.example.invalid', true).allowMocks, false);
  assert.equal(readEnvironment('production', 'https://api.example.invalid:8443', false).allowMocks, false);
  for (const candidate of ['http://api.example.invalid', 'https://user@api.example.invalid',
    'https://api.example.invalid/path', 'https://api.example.invalid?', 'ftp://api.example.invalid',
    'https://api.example.invalid#hash', 'http://127.0.0.1:65536']) {
    assert.throws(() => readEnvironment('production', candidate, false), { name: 'EnvironmentError' });
  }
  assert.throws(() => readEnvironment('local', 'http://127.0.0.1:8082', false), { name: 'EnvironmentError' });
  assert.throws(() => readEnvironment('local', 'http://api.example.invalid', true), { name: 'EnvironmentError' });
  assert.throws(() => readEnvironment(undefined, undefined, true), /EXPO_PUBLIC_APP_ENV/);
});

test('API configuration errors do not contact the transport', async () => {
  let called = 0;
  const client = createApiClient(() => readEnvironment('staging', undefined, true), {
    fetch: async () => { called++; return json(0); },
  });
  await assert.rejects(client.request('/api/v1/example'), error =>
    kind('configuration')(error) && error.message.includes('EXPO_PUBLIC_API_BASE_URL'));
  assert.equal(called, 0);
});

test('API paths and query serialization follow origin and Spring ordering rules', () => {
  for (const path of ['https://api.example.invalid', '//api.example.invalid/path', '/\\api.example.invalid',
    '/api/path?search=query', '/api/path#fragment', '/api/\npath', 'api/v1']) {
    assert.throws(() => buildApiUrl(environment.apiOrigin, path), kind('configuration'));
  }
  const url = buildApiUrl(environment.apiOrigin, '/api/v1/example', {
    page: 0, size: 20, sort: ['createdAt,desc', 'id,asc'], keyword: '리눅스 & 쉘', enabled: false,
    ids: [1, undefined, 2, null, 3], omitted: undefined, ignored: null,
  });
  assert.equal(url.origin, environment.apiOrigin);
  assert.equal(url.searchParams.get('page'), '0');
  assert.deepEqual(url.searchParams.getAll('sort'), ['createdAt,desc', 'id,asc']);
  assert.deepEqual(url.searchParams.getAll('ids'), ['1', '2', '3']);
  assert.equal(url.searchParams.get('keyword'), '리눅스 & 쉘');
  assert.equal(url.searchParams.get('enabled'), 'false');
  assert.equal(url.searchParams.has('ignored'), false);
  assert.equal(serializeQuery({ id: '9223372036854775807' }), 'id=9223372036854775807');
  assert.throws(() => serializeQuery({ id: Number.MAX_SAFE_INTEGER + 1 }), kind('input'));
});

test('common fetch handles five methods, JSON scalars, unchanged DTOs and DELETE body', async () => {
  const seen = [];
  const client = createApiClient(() => environment, {
    fetch: async (url, init) => {
      seen.push({ url, ...init });
      if (init.method === 'DELETE') return new Response(null, { status: 204 });
      if (init.method === 'POST') return json(32);
      if (init.method === 'PUT') return json('문자열');
      if (init.method === 'PATCH') return new Response('plain', { headers: { 'Content-Type': 'text/plain' } });
      return json({ data: { name: 'fixture' } });
    },
  });
  assert.deepEqual(await client.request('/example'), { data: { name: 'fixture' } });
  assert.equal(await client.request('/example', { method: 'POST', body: [1, 2] }), 32);
  assert.equal(await client.request('/example', { method: 'PUT', body: null, headers: { 'X-Linub-Test': 'value' } }), '문자열');
  assert.equal(await client.request('/example', { method: 'PATCH', body: { answer: 1 }, response: 'text' }), 'plain');
  assert.equal(await client.request('/example', { method: 'DELETE', body: Number.MAX_SAFE_INTEGER }), undefined);
  assert.deepEqual(seen.map(item => item.method), ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
  assert.equal(seen[2].body, 'null');
  assert.equal(seen[2].headers.get('X-Linub-Test'), 'value');
  assert.equal(seen[4].body, '9007199254740991');
  assert.equal(seen[4].headers.get('Content-Type'), 'application/json');
  assert.ok(seen.every(item => item.redirect === 'error' && item.credentials === 'omit'));
});

test('empty, malformed, proxy and unsafe numeric responses are distinct', async () => {
  const matrix = [
    new Response('', { status: 200 }),
    new Response('{"id":', { headers: { 'Content-Type': 'application/json' } }),
    new Response('{"id":9223372036854775807}', { headers: { 'Content-Type': 'application/json' } }),
    new Response('{"id":"9223372036854775807"}', { headers: { 'Content-Type': 'application/json' } }),
    new Response('<html><h1>Gateway</h1></html>', { status: 502, headers: { 'Content-Type': 'text/html' } }),
    new Response('<!doctype html><html></html>', { headers: { 'Content-Type': 'text/html' } }),
  ];

  const client = createApiClient(() => environment, { fetch: async () => matrix.shift() });
  assert.equal(await client.request('/example'), undefined);
  await assert.rejects(client.request('/example'), kind('format'));
  await assert.rejects(client.request('/example'), kind('format'));
  assert.deepEqual(await client.request('/example'), { id: '9223372036854775807' });
  await assert.rejects(client.request('/example'), error => kind('server', 502)(error) && !error.message.includes('Gateway'));
  await assert.rejects(client.request('/example', { response: 'text' }), kind('format'));
  await assert.rejects(client.request('/example', { method: 'DELETE', body: Number.MAX_SAFE_INTEGER + 1 }), kind('input'));
});

test('Spring Page decodes the actual envelope and validates counts and DTOs', async () => {
  const decode = value => readSpringPage(value, item => {
    if (typeof item !== 'string') throw new ApiError('format');
    return item;
  });
  const page = { content: ['one', 'two'], totalElements: 13, totalPages: 7, number: 0, size: 2, numberOfElements: 2 };
  const client = createApiClient(() => environment, { fetch: async () => json(page) });
  assert.deepEqual(await client.request('/example', { decode }), page);
  assert.throws(() => decode({ ...page, content: [] }), kind('format'));
  assert.throws(() => decode({ ...page, content: [1, 2] }), kind('format'));
  assert.throws(() => decode({ ...page, totalElements: -1 }), kind('format'));
});

test('Spring server errors remain typed and preserve only structured details', async () => {
  const expected = [[400, 'input'], [401, 'authentication'], [403, 'forbidden'], [404, 'not-found'],
    [409, 'conflict'], [429, 'rate-limit'], [500, 'server']];
  for (const [status, category] of expected) {
    const client = createApiClient(() => environment, {
      fetch: async () => status === 401 || status === 403 ? new Response(null, { status })
        : json({ success: false, code: 'LINUB_TEST', message: '서버 fixture 응답' }, { status }),
    });
    await assert.rejects(client.request('/api/v1/example'), error => kind(category, status)(error) &&
      (status === 401 || status === 403 || (error.serverCode === 'LINUB_TEST' && error.serverMessage === '서버 fixture 응답')));
  }
});

test('network failure, cancellation before/during fetch and timeout while reading are independent', async () => {
  const network = createApiClient(() => environment, { fetch: async () => { throw new TypeError('transport'); } });
  await assert.rejects(network.request('/example'), kind('network'));
  const cancelled = new AbortController();
  const started = Promise.withResolvers();
  const hanging = createApiClient(() => environment, { fetch: async (_, { signal }) => {
    started.resolve(signal);
    return new Promise(() => {});
  } });
  const pending = hanging.request('/example', { signal: cancelled.signal });
  const transportSignal = await started.promise;
  cancelled.abort();
  await assert.rejects(pending, kind('cancelled'));
  assert.equal(transportSignal.aborted, true);
  await assert.rejects(hanging.request('/example', { signal: cancelled.signal }), kind('cancelled'));

  const body = new ReadableStream({ start() {} });
  const slow = createApiClient(() => environment, { fetch: async () => new Response(body) });
  await assert.rejects(slow.request('/example', { timeoutMs: 20 }), kind('timeout'));
  await body.cancel().catch(() => {});
});

test('Bearer ownership is opt-in and caller headers cannot inject an auth context', async () => {
  const observed = [];
  let sessionReads = 0;
  const client = createApiClient(() => environment, {
    session: { getSession: () => { sessionReads++; return { generation: 1, accessToken: 'test-only' }; } },
    fetch: async (_, { headers }) => { observed.push(headers.get('Authorization')); return json(true); },
  });
  await client.request('/public');
  assert.equal(sessionReads, 0);
  await client.request('/private', { auth: 'required' });
  assert.deepEqual(observed, [null, 'Bearer test-only']);
  await assert.rejects(client.request('/public', { headers: { Authorization: 'test-only' } }), kind('configuration'));
  await assert.rejects(client.request('//api.example.invalid/private', { auth: 'required' }), kind('configuration'));
});

test('401 replay is once, protected, and opt-in only for a safe GET', async () => {
  const seen = [];
  const replayFlags = [];
  let token = 'first-test-value';
  const client = createApiClient(() => environment, {
    session: {
      getSession: () => ({ generation: 1, accessToken: token }),
      onUnauthorized: ({ replayAllowed }) => { replayFlags.push(replayAllowed); token = 'second-test-value'; return 'retry'; },
    },
    fetch: async (_, { headers }) => {
      seen.push(headers.get('Authorization'));
      return new Response(null, { status: 401 });
    },
  });
  await assert.rejects(client.request('/query', { auth: 'required', replay: 'safe-read' }), kind('authentication', 401));
  assert.deepEqual(seen, ['Bearer first-test-value', 'Bearer second-test-value']);
  await assert.rejects(client.request('/effectful-get', { auth: 'required' }), kind('authentication', 401));
  await assert.rejects(client.request('/post', { method: 'POST', auth: 'required', replay: 'safe-read' }), kind('authentication', 401));
  await assert.rejects(client.request('/public'), kind('authentication', 401));
  assert.deepEqual(replayFlags, [true, false, false]);
  assert.equal(seen.length, 5);
});

test('a response from an earlier session generation is withheld', async () => {
  let generation = 1;
  const response = Promise.withResolvers();
  const client = createApiClient(() => environment, {
    session: { getSession: () => ({ generation, accessToken: 'test-only' }) },
    fetch: async () => response.promise,
  });
  const pending = client.request('/private', { auth: 'required' });
  generation++;
  response.resolve(json({ privateResult: true }));
  await assert.rejects(pending, kind('cancelled'));
});

async function startServer(handler) {
  const server = createServer(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { server, origin: 'http://127.0.0.1:' + server.address().port };
}

test('fetch on real loopback does not follow even a second local origin', async () => {
  let followed = 0;
  const target = await startServer((_, response) => { followed++; response.end('unexpected'); });
  const source = await startServer((_, response) => {
    response.writeHead(302, { Location: target.origin + '/other' });
    response.end();
  });
  try {
    const client = createApiClient(() => readEnvironment('local', source.origin, true), {
      session: { getSession: () => ({ generation: 1, accessToken: 'test-only' }) },
    });
    await assert.rejects(client.request('/redirect', { auth: 'required' }), kind('network'));
    assert.equal(followed, 0);
  } finally {
    for (const { server } of [source, target]) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  }
});

test('Query defaults disable repeat, safe-read policy permits one transient retry', () => {
  const client = createQueryClient();
  const defaults = client.getDefaultOptions();
  assert.equal(defaults.queries.staleTime, 60000);
  assert.equal(defaults.queries.retry, false);
  assert.equal(defaults.mutations.retry, false);
  assert.equal(safeReadRetry(0, new ApiError('network')), true);
  assert.equal(safeReadRetry(0, new ApiError('server', { status: 503 })), true);
  assert.equal(safeReadRetry(1, new ApiError('timeout')), false);
  for (const category of ['input', 'authentication', 'forbidden', 'not-found', 'cancelled', 'format', 'rate-limit']) {
    assert.equal(safeReadRetry(0, new ApiError(category)), false);
  }
  client.clear();
});

test('private Query cleanup cancels the old generation without clearing other users or public data', async () => {
  const client = createQueryClient();
  const owner = { userId: 'fixture-a', generation: 1 };
  const previous = privateQueryKey(environment, owner, ['results']);
  const afterSwitch = privateQueryKey(environment, { ...owner, generation: 2 }, ['results']);
  const publicKey = publicQueryKey(environment, ['reference']);
  const elsewhere = readEnvironment('staging', 'https://isolated.example.invalid', true);
  client.setQueryData(publicKey, 'public');
  client.setQueryData(afterSwitch, 'current');
  const started = Promise.withResolvers();
  const request = client.fetchQuery({
    queryKey: previous,
    queryFn: ({ signal }) => new Promise((_, reject) => {
      signal.addEventListener('abort', () => reject(new ApiError('cancelled')));
      started.resolve(signal);
    }),
  });
  const rejected = assert.rejects(request);
  const signal = await started.promise;
  await removePrivateQueries(client, environment, owner);
  await rejected;
  assert.equal(signal.aborted, true);
  assert.equal(client.getQueryState(previous), undefined);
  assert.equal(client.getQueryData(afterSwitch), 'current');
  assert.equal(client.getQueryData(publicKey), 'public');
  assert.notDeepEqual(publicKey, publicQueryKey(elsewhere, ['reference']));
  client.clear();
});

test('shared date, file, formatting and route validation handle boundary cases', () => {
  assert.equal(parseServerDateTime('2026-12-31T23:59:00').toISOString(), '2026-12-31T14:59:00.000Z');
  assert.equal(parseServerDateTime('2026-12-31T14:59:00.123456Z').toISOString(), '2026-12-31T14:59:00.123Z');
  assert.equal(parseServerDateTime('2026-02-30T10:00:00'), undefined);
  assert.equal(formatServerDateTime('bad'), '—');
  assert.equal(formatFileSize(multipartLimit), '5 MiB');
  assert.equal(contentType('text/PLAIN; charset=UTF-8'), 'text/plain');
  assert.equal(uploadIssue({ uri: 'content://fixture', size: multipartLimit + 1, mime: 'image/png' }, true), 'file-too-large');
  assert.equal(downloadName("attachment; filename*=UTF-8''%EB%A6%AC%EB%88%85%EC%8A%A4.pdf", 'document.pdf'), '리눅스.pdf');
  assert.equal(aboutReturnPath('account'), '/account');
  assert.equal(aboutReturnPath('//api.example.invalid'), '/');
  assert.equal(aboutReturnPath(['account', 'other']), '/');
});

function luminance(hex) {
  const values = hex.slice(1).match(/.{2}/g).map(part => {
    const component = parseInt(part, 16) / 255;
    return component <= 0.04045 ? component / 12.92 : ((component + 0.055) / 1.055) ** 2.4;
  });
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}

test('label and action palette keeps small text above AA contrast', () => {
  const pairs = [
    [colors.textMuted, colors.surfaceMuted], [colors.textOnPrimary, colors.primary], [colors.textOnPrimary, colors.danger],
    ...Object.values(tones).map(tone => [tone.foreground, tone.background]),
  ];
  for (const [foreground, background] of pairs) {
    const levels = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    assert.ok((levels[0] + 0.05) / (levels[1] + 0.05) >= 4.5, foreground + ' on ' + background);
  }
});
