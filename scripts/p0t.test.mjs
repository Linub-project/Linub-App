import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { forceLink, forceSimulation } from 'd3-force';

import { cloneGraph, dictionaryTypes, graphFixture, graphSizes } from '../src/spikes/graph/data.ts';
import { createDraftStore, decodeDraft, draftSlot } from '../src/spikes/studyRecovery/drafts.ts';
import { readRecord } from '../src/spikes/secureStorage/record.ts';
import { downloadName, multipartLimit, resolvedMime, safeFilename, uploadIssue, validPrefix } from '../src/spikes/fileTransfer/policy.ts';
import { createMockServer, fixtures } from './p0t-server.mjs';

const now = 5000;
const scope = { userId: 'fixture-a', mode: 'free' };

function snapshot(revision = 1, overrides = {}) {
  return {
    schemaVersion: 1, revision, ...scope, createdAt: 1000, savedAt: 2000, expiresAt: 9000,
    currentQuestionId: 3, orderedQuestionIds: [3, 4], orderedOptionIds: { 3: [8, 1], 4: [9, 7] },
    selectedOptions: { 3: 1 }, elapsedSeconds: 2, ...overrides,
  };
}

function memory() {
  const data = new Map();
  return {
    async getItem(key) { return data.get(key) ?? null; },
    async setItem(key, value) { data.set(key, value); },
    async removeItem(key) { data.delete(key); },
  };
}

test('deterministic BE graph shape, isolated and dense nodes and full-size unique links', () => {
  for (const [size, [nodes, links]] of Object.entries(graphSizes)) {
    const value = graphFixture(size);
    assert.deepEqual(value, graphFixture(size));
    assert.equal(value.nodes.length, nodes);
    assert.equal(value.links.length, links);
    assert.deepEqual(new Set(value.nodes.map(node => node.dictionaryType)), new Set(dictionaryTypes));
    assert.ok(value.nodes[0].topic.includes('리눅스'));
    const connected = new Set(value.links.flatMap(link => [link.source, link.target]));
    assert.equal(connected.size, nodes - Math.ceil(nodes / 12));
    assert.equal(new Set(value.links.map(({source, target}) => source + '/' + target)).size, links);
    assert.ok(value.links.some(({source, target}) => source === 1 && target === 8));
  }
});

test('d3 mutates only cloned graph and type changes exclude cross-type edges', () => {
  const original = graphFixture('small');
  const clone = cloneGraph(original, 'COMMAND');
  const ids = new Set(clone.nodes.map(node => node.id));
  assert.ok(clone.nodes.every(node => node.dictionaryType === 'COMMAND'));
  assert.ok(clone.links.every(link => ids.has(link.source) && ids.has(link.target)));
  const simulation = forceSimulation(clone.nodes).stop().force('link', forceLink(clone.links).id(node => node.id));
  simulation.tick(72);
  assert.ok(clone.nodes.every(node => Number.isFinite(node.x) && Number.isFinite(node.y)));
  assert.equal(typeof clone.links[0].source, 'object');
  assert.deepEqual(original, graphFixture('small'));
});

test('study records reject damage, expiration, new schemas, wrong owner and extra content', () => {
  assert.equal(decodeDraft(null, scope, now).status, 'empty');
  assert.equal(decodeDraft('{bad', scope, now).status, 'corrupt');
  for (const [snapshotValue, status] of [
    [snapshot(1, { expiresAt: now }), 'expired'],
    [snapshot(1, { schemaVersion: 2 }), 'unsupported'],
    [snapshot(1, { userId: 'fixture-b' }), 'wrong-owner'],
    [snapshot(1, { selectedOptions: { 3: 11 } }), 'corrupt'],
    [snapshot(1, { currentQuestionId: 5 }), 'corrupt'],
    [snapshot(1, { questionText: 'fixture' }), 'corrupt'],
  ]) assert.equal(decodeDraft(JSON.stringify(snapshotValue), scope, now).status, status);
});

test('study ordered writes survive new store instance and separate accounts and modes', async () => {
  const storage = memory();
  const writer = createDraftStore(storage, () => now);
  await Promise.all([1, 2, 3, 4, 5].map(revision => writer.save(snapshot(revision))));
  assert.equal(await writer.save(snapshot(3)), false);
  await writer.save(snapshot(1, { userId: 'fixture-b' }));
  await writer.save(snapshot(1, { mode: 'review' }));
  const reader = createDraftStore(storage, () => now);
  assert.deepEqual(await reader.restore(scope), { status: 'ready', draft: snapshot(5) });
  assert.equal((await reader.restore({ userId: 'fixture-b', mode: 'free' })).draft.revision, 1);
  assert.equal((await reader.restore({ ...scope, mode: 'review' })).draft.revision, 1);
  await storage.setItem(draftSlot(scope, 1), '{damaged tail');
  assert.equal((await reader.restore(scope)).draft.revision, 4);
  assert.equal(await storage.getItem(draftSlot(scope, 1)), null);
});

test('study clear waits for in-flight save, discards queued stale writes and permits fresh sessions', async () => {
  const storage = memory();
  const persist = storage.setItem;
  const started = Promise.withResolvers();
  const wait = Promise.withResolvers();
  storage.setItem = async (key, value) => {
    started.resolve();
    await wait.promise;
    await persist(key, value);
  };
  const store = createDraftStore(storage, () => now);
  const inflight = store.save(snapshot(1));
  await started.promise;
  const queued = store.save(snapshot(2));
  const deletion = store.clear(scope);
  wait.resolve();
  assert.deepEqual(await Promise.all([inflight, queued, deletion]), [false, false, undefined]);
  assert.equal((await store.restore(scope)).status, 'empty');
  assert.equal(await store.save(snapshot(1)), true);
  assert.equal((await store.restore(scope)).draft.revision, 1);
});

test('secure fixture schema accepts only one complete record', () => {
  assert.equal(readRecord(null).status, 'missing');
  assert.equal(readRecord('no-json').status, 'invalid');
  const record = { version: 1, owner: 'fixture-a', refreshCredential: 'p0t-synthetic-test', refreshPending: true };
  assert.equal(readRecord(JSON.stringify(record)).status, 'ready');
  assert.equal(readRecord(JSON.stringify({ ...record, refreshPending: 'yes' })).status, 'invalid');
  assert.equal(readRecord(JSON.stringify({ ...record, unexpected: 'fixture' })).status, 'invalid');
});

test('upload and download policy validates formats, limits, Korean and unsafe filenames', () => {
  const selection = { uri: 'content://p0t/item', size: multipartLimit, mime: 'image/png' };
  assert.equal(uploadIssue(selection, true), undefined);
  assert.equal(uploadIssue({ ...selection, size: multipartLimit + 1 }, true), 'file-too-large');
  assert.equal(uploadIssue({ ...selection, mime: 'application/pdf' }, true), 'unsupported-mime');
  assert.equal(uploadIssue({ ...selection, mime: 'application/pdf' }, false), undefined);
  assert.equal(uploadIssue({ ...selection, uri: 'https://invalid.example' }, true), 'file-unavailable');
  assert.equal(uploadIssue({ ...selection, size: undefined }, true), 'file-unavailable');
  assert.equal(downloadName("attachment; filename=legacy.pdf; filename*=UTF-8''" + encodeURIComponent('리눅스 시험지.pdf'), 'fixture.pdf'), '리눅스 시험지.pdf');
  assert.equal(downloadName("attachment; filename=legacy.pdf; filename*=UTF-8''%KK", 'fallback.pdf'), 'legacy.pdf');
  assert.equal(downloadName('attachment; filename="a;b.txt"', 'fallback.txt'), 'a;b.txt');
  assert.equal(safeFilename('../../a\\b.pdf', 'fallback.pdf'), '_.._a_b.pdf');
  assert.equal(safeFilename('CON.pdf', 'fallback.pdf'), 'fallback.pdf');
  assert.equal(resolvedMime('pdf', 'application/octet-stream'), 'application/pdf');
  assert.ok(validPrefix(fixtures.pdf, 'application/pdf'));
  assert.ok(validPrefix(fixtures.blue, 'image/png'));
  assert.ok(!validPrefix(Buffer.from('<!doctype html><html>'), 'text/plain'));
  assert.throws(() => resolvedMime('private-image', 'text/html'), /mime/);
});

async function withServer(run) {
  const server = createMockServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await run('http://127.0.0.1:' + server.address().port);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

test('loopback multipart checks actual boundary, Korean filename and whole-request limit', async () => {
  await withServer(async url => {
    const form = new FormData();
    form.append('title', 'Linub P0-T');
    form.append('image', new Blob([fixtures.blue], { type: 'image/png' }), '리눅스 이미지.png');
    const response = await fetch(url + '/mock/upload/image', { method: 'POST', body: form });
    const result = await response.json();
    assert.equal(response.status, 200);
    assert.equal(result.boundary, true);
    assert.equal(result.filename, '리눅스 이미지.png');
    assert.equal(result.fileBytes, fixtures.blue.length);
    assert.ok(result.bodyBytes > result.fileBytes);
    const atLimit = new FormData();
    atLimit.append('title', 'Linub P0-T');
    atLimit.append('file', new Blob([Buffer.alloc(multipartLimit, 65)], { type: 'text/plain' }), 'edge.txt');
    const limitResponse = await fetch(url + '/mock/upload/file', { method: 'POST', body: atLimit });
    assert.equal(limitResponse.status, 413);
    assert.equal((await limitResponse.json()).error, 'multipart-total');
    const bad = await fetch(url + '/mock/upload/image', { method: 'POST', body: 'invalid' });
    assert.equal(bad.status, 400);
  });
});

test('loopback protects GET, POST and files, supports no-store and delayed stream abort', async () => {
  await withServer(async url => {
    const media = url + '/api/v1/media/private/certification/';
    const files = url + '/api/v1/exam-pdfs/';
    const headers = { Authorization: 'Bearer p0t-mock-fixture-a' };
    assert.equal((await fetch(media + '1')).status, 401);
    assert.equal((await fetch(media + '3', { headers })).status, 403);
    assert.equal((await fetch(media + '4', { headers })).status, 404);
    assert.equal((await fetch(media + '2', { headers })).headers.get('content-type'), 'text/html');
    const image = await fetch(media + '1', { headers });
    assert.equal(image.headers.get('cache-control'), 'no-store');
    assert.deepEqual(Buffer.from(await image.arrayBuffer()), fixtures.blue);
    const second = await fetch(media + '1', { headers: { Authorization: 'Bearer p0t-mock-fixture-b' } });
    assert.deepEqual(Buffer.from(await second.arrayBuffer()), fixtures.orange);
    const inquiry = await fetch(url + '/api/v1/supports/p0t-fixture/image', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'p0t-synthetic-inquiry' }),
    });
    assert.equal(inquiry.headers.get('cache-control'), 'no-store');
    assert.deepEqual(Buffer.from(await inquiry.arrayBuffer()), fixtures.orange);
    const open = await fetch(url + '/images/spike.png');
    assert.match(open.headers.get('cache-control'), /^public/);
    const exam = await fetch(files + '1/file/download', { headers });
    assert.equal(downloadName(exam.headers.get('content-disposition'), 'file.pdf'), '리눅스 시험지.pdf');
    assert.deepEqual(Buffer.from(await exam.arrayBuffer()), fixtures.pdf);
    const controller = new AbortController();
    const slow = await fetch(files + '3/file/download', { headers, signal: controller.signal });
    const reader = slow.body.getReader();
    assert.equal((await reader.read()).done, false);
    controller.abort();
    await assert.rejects(reader.read(), { name: 'AbortError' });
  });
});
