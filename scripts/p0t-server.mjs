import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const limit = 5 * 1024 * 1024;
const host = '127.0.0.1';
const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const attachmentTypes = [...imageTypes, 'application/pdf', 'application/zip', 'text/plain'];

function png(color) {
  function chunk(type, data) {
    const label = Buffer.from(type);
    const header = Buffer.alloc(8);
    header.writeUInt32BE(data.length);
    label.copy(header, 4);
    const checksum = Buffer.alloc(4);
    checksum.writeUInt32BE(crc32(Buffer.concat([label, data])));
    return Buffer.concat([header, data, checksum]);
  }
  const width = 96;
  const height = 64;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const bytes = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = y * (width * 3 + 1) + 1 + x * 3;
      bytes.set((x + y) % 13 < 4 ? [245, 248, 255] : color, offset);
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', deflateSync(bytes)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

function pdf() {
  const stream = 'BT /F1 24 Tf 30 85 Td (Linub P0-T fixture) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 150] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let result = '%PDF-1.4\n';
  const offsets = [];
  for (const [index, object] of objects.entries()) {
    offsets.push(result.length);
    result += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
  }
  const start = result.length;
  result += 'xref\n0 6\n0000000000 65535 f \n' + offsets.map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('');
  return Buffer.from(result + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
}

export const fixtures = {
  blue: png([37, 96, 170]),
  orange: png([204, 91, 27]),
  public: png([28, 129, 80]),
  pdf: pdf(),
  text: Buffer.from('Linub P0-T 로컬 파일\n'),
};

function json(response, status, value) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(value));
}

function binary(response, mime, bytes, filename, slow = false, cache = 'no-store') {
  const headers = { 'content-type': mime, 'content-length': bytes.length, 'cache-control': cache, 'x-content-type-options': 'nosniff' };
  if (filename) headers['content-disposition'] = "attachment; filename=\"fixture\"; filename*=UTF-8''" + encodeURIComponent(filename);
  response.writeHead(200, headers);
  if (!slow) {
    response.end(bytes);
    return;
  }
  response.write(bytes.subarray(0, 96));
  const timer = setTimeout(() => response.end(bytes.subarray(96)), 2400);
  response.on('close', () => clearTimeout(timer));
}

async function readBody(request, maxBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= maxBytes) chunks.push(chunk);
  }
  return size <= maxBytes ? Buffer.concat(chunks) : undefined;
}

function partsFrom(body, boundary) {
  const parts = new Map();
  const delimiter = Buffer.from('--' + boundary);
  const nextPart = Buffer.from('\r\n--' + boundary);
  let cursor = 0;
  while (body.subarray(cursor, cursor + delimiter.length).equals(delimiter)) {
    cursor += delimiter.length;
    if (body.subarray(cursor, cursor + 2).toString() === '--') return parts;
    if (body.subarray(cursor, cursor + 2).toString() !== '\r\n') break;
    cursor += 2;
    const headersEnd = body.indexOf('\r\n\r\n', cursor);
    const end = body.indexOf(nextPart, headersEnd + 4);
    if (headersEnd < 0 || end < 0) break;
    const headers = body.subarray(cursor, headersEnd).toString('utf8');
    const disposition = /^content-disposition:\s*form-data;([^\r\n]*)/im.exec(headers)?.[1] ?? '';
    const field = /(?:^|;)\s*name="([^"]+)"/i.exec(disposition)?.[1];
    const rawFilename = /(?:^|;)\s*filename="([^"]+)"/i.exec(disposition)?.[1];
    const mime = /^content-type:\s*([^\r\n]+)/im.exec(headers)?.[1];
    if (!field || parts.has(field)) break;
    parts.set(field, { rawFilename, mime, bytes: body.subarray(headersEnd + 4, end) });
    cursor = end + 2;
  }
  return undefined;
}

async function upload(request, response, route) {
  const header = request.headers['content-type'] ?? '';
  const boundary = /^multipart\/form-data\s*;\s*boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(header);
  if (!boundary || (boundary[1] ?? boundary[2]).length > 100) return json(response, 400, { error: 'multipart-boundary' });
  if (Number(request.headers['content-length']) > limit) {
    request.resume();
    return json(response, 413, { error: 'multipart-total' });
  }
  const body = await readBody(request, limit);
  if (!body) return json(response, 413, { error: 'multipart-total' });
  const parts = partsFrom(body, boundary[1] ?? boundary[2]);
  const part = parts?.get(route.includes('image') ? 'image' : 'file');
  if (!part?.rawFilename || !part.mime || parts?.get('title')?.bytes.toString() !== 'Linub P0-T') {
    return json(response, 400, { error: 'multipart-parts' });
  }
  if (!(route.includes('image') ? imageTypes : attachmentTypes).includes(part.mime)) {
    return json(response, 415, { error: 'unsupported-mime' });
  }
  let filename = part.rawFilename;
  try { filename = decodeURIComponent(filename); } catch { /* Literal percent in a native filename. */ }
  const result = { boundary: true, filename, filenameEncoding: filename === part.rawFilename ? 'raw' : 'percent', mime: part.mime, fileBytes: part.bytes.length, bodyBytes: body.length };
  if (route.endsWith('/slow')) await new Promise(resolveRequest => setTimeout(resolveRequest, 1500));
  if (!response.destroyed) json(response, 200, result);
}

export function createMockServer() {
  const hits = { privateGet: 0, inquiryPost: 0, publicGet: 0, download: 0, upload: 0 };
  return createServer(async (request, response) => {
    const route = new URL(request.url ?? '/', 'http://' + host).pathname;
    const method = request.method;
    try {
      if (method === 'GET' && route === '/health') return json(response, 200, { service: 'linub-p0t', hits });
      if (method === 'POST' && /^\/mock\/upload\/(file|image)(?:\/slow)?$/.test(route)) {
        hits.upload++;
        return await upload(request, response, route);
      }
      if (method === 'GET' && route === '/images/spike.png') {
        hits.publicGet++;
        return binary(response, 'image/png', fixtures.public, undefined, false, 'public, max-age=300');
      }
      if (method === 'POST' && route === '/api/v1/supports/p0t-fixture/image') {
        hits.inquiryPost++;
        const body = await readBody(request, 1024);
        if (!body || request.headers['content-type'] !== 'application/json') return json(response, 400, { error: 'json-body' });
        let parsed;
        try { parsed = JSON.parse(body.toString()); } catch { return json(response, 400, { error: 'json-body' }); }
        if (parsed?.password !== 'p0t-synthetic-inquiry') return json(response, 403, { error: 'inquiry' });
        return binary(response, 'image/png', fixtures.orange);
      }
      const certification = /^\/api\/v1\/media\/private\/certification\/([1-6])$/.exec(route);
      const attachment = /^\/api\/v1\/posts\/([1-5])\/file\/download$/.exec(route);
      const exam = /^\/api\/v1\/exam-pdfs\/([1-5])\/file\/download$/.exec(route);
      if (method !== 'GET' || (!certification && !attachment && !exam)) return json(response, 404, { error: 'missing' });
      if (certification) hits.privateGet++;
      else hits.download++;
      const auth = request.headers.authorization;
      const ownerA = auth === 'Bearer p0t-mock-fixture-a';
      if (!ownerA && auth !== 'Bearer p0t-mock-fixture-b') return json(response, 401, { error: 'auth' });
      if (certification) {
        const id = certification[1];
        if (id === '2') return binary(response, 'text/html', Buffer.from('<html>not an image</html>'));
        if (id === '3') return json(response, 403, { error: 'forbidden' });
        if (id === '4') return json(response, 404, { error: 'missing' });
        if (id === '6') return binary(response, 'image/png', Buffer.from('<html>not an image</html>'));
        return binary(response, 'image/png', ownerA ? fixtures.blue : fixtures.orange, undefined, id === '5');
      }
      const id = (attachment ?? exam)[1];
      if (id === '4') return json(response, 404, { error: 'missing' });
      if (id === '5') return binary(response, 'application/octet-stream', Buffer.from('<!doctype html><html>error</html>'), '잘못된 파일.txt');
      const bytes = exam ? fixtures.pdf : id === '2' ? fixtures.blue : fixtures.text;
      const filename = exam ? '리눅스 시험지.pdf' : id === '2' ? '리눅스 이미지.png' : '리눅스 첨부.txt';
      return binary(response, 'application/octet-stream', bytes, filename, id === '3');
    } catch {
      if (!response.headersSent && !response.destroyed) json(response, 400, { error: 'request' });
      else response.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv[2] === '--fixtures' && process.argv[3]) {
    const directory = resolve(process.argv[3]);
    await mkdir(directory, { recursive: true });
    await Promise.all([
      ['리눅스 샘플.png', fixtures.blue], ['리눅스 시험지.pdf', fixtures.pdf], ['리눅스 첨부.txt', fixtures.text],
      ['unsupported.linub', Buffer.from([0, 1, 2])], ['multipart-limit.txt', Buffer.alloc(limit, 65)],
      ['file-too-large.txt', Buffer.alloc(limit + 1, 65)],
    ].map(([name, bytes]) => writeFile(join(directory, name), bytes)));
  } else {
    createMockServer().listen(8765, host, () => console.log('Linub P0-T mock on http://127.0.0.1:8765'));
  }
}
