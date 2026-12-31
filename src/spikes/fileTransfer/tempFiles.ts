import { Directory, File, Paths } from 'expo-file-system';
import { fetch } from 'expo/fetch';

import { mockOrigin, type FixtureAccount } from '../fixtures/mock';
import { contentType, downloadName, imageExtension, multipartLimit, resolvedMime, validPrefix, type FileKind } from './policy';

export type TempFile = { file: File; folder: Directory; mime: string; bytes: number };
type Transfer = {
  path: string;
  kind: FileKind;
  signal: AbortSignal;
  headers?: Record<string, string>;
  body?: string;
};

let initialized = false;
let sequence = 0;

export function purgeAbandonedTransfers() {
  if (initialized) return;
  const root = new Directory(Paths.cache, 'linub-p0t-transfers');
  if (root.exists) root.delete();
  initialized = true;
}

export function tempScope(category: 'download' | 'media', owner: FixtureAccount) {
  const root = new Directory(Paths.cache, 'linub-p0t-transfers');
  const directory = new Directory(root, category + '-' + owner + '-' + ++sequence);
  let disposed = false;

  function ensureActive(signal: AbortSignal) {
    if (signal.aborted || disposed) throw new Error('cancelled');
  }

  async function save({ path, kind, signal, headers, body }: Transfer): Promise<TempFile> {
    purgeAbandonedTransfers();
    ensureActive(signal);
    if (!path.startsWith('/') || path.startsWith('//')) throw new Error('fixture-path');
    const response = await fetch(mockOrigin + path, {
      signal, headers, method: body === undefined ? 'GET' : 'POST', body, redirect: 'error', credentials: 'omit',
    });
    const folder = new Directory(directory, String(++sequence));
    const reader = response.body?.getReader();
    const cancelReader = () => { void reader?.cancel().catch(() => undefined); };
    signal.addEventListener('abort', cancelReader);
    let complete = false;
    let target: { file: File; handle: ReturnType<File['open']> } | undefined;
    try {
      ensureActive(signal);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      if (!reader) throw new Error('empty-body');
      const mime = resolvedMime(kind, contentType(response.headers.get('content-type')));
      const rawLength = response.headers.get('content-length');
      const length = rawLength && !response.headers.has('content-encoding') ? Number(rawLength) : undefined;
      if (length !== undefined && length > multipartLimit) throw new Error('too-large');

      const prefix = new Uint8Array(24);
      let prefixLength = 0;
      let total = 0;
      const extension = imageExtension(mime) ?? (mime === 'application/pdf' ? '.pdf' : '.txt');
      const fallback = 'fixture' + extension;
      const name = kind === 'private-image' ? fallback : downloadName(response.headers.get('content-disposition'), fallback);
      const filename = name.toLowerCase().endsWith(extension) ? name : fallback;

      function createTarget() {
        if (!validPrefix(prefix.subarray(0, prefixLength), mime)) throw new Error('invalid-payload');
        ensureActive(signal);
        folder.create({ intermediates: true });
        const file = new File(folder, filename);
        file.create();
        return { file, handle: file.open() };
      }

      while (true) {
        const { value, done } = await reader.read();
        ensureActive(signal);
        if (done) break;
        total += value.byteLength;
        if (total > multipartLimit) throw new Error('too-large');
        if (target) {
          await target.handle.writeBytes(value);
        } else {
          const copied = Math.min(value.byteLength, prefix.length - prefixLength);
          prefix.set(value.subarray(0, copied), prefixLength);
          prefixLength += copied;
          if (prefixLength === prefix.length) {
            target = createTarget();
            await target.handle.writeBytes(prefix);
            if (copied < value.byteLength) await target.handle.writeBytes(value.subarray(copied));
          }
        }
      }
      if (!total || (length !== undefined && length !== total)) throw new Error('incomplete-body');
      if (!target) {
        target = createTarget();
        await target.handle.writeBytes(prefix.subarray(0, prefixLength));
      }
      ensureActive(signal);
      const savedFile = target.file;
      target.handle.close();
      target = undefined;
      if (!savedFile.exists || savedFile.size !== total) throw new Error('file-write');
      complete = true;
      return { file: savedFile, folder, mime, bytes: total };
    } finally {
      signal.removeEventListener('abort', cancelReader);
      cancelReader();
      try {
        target?.handle.close();
      } finally {
        if (!complete && folder.exists) folder.delete();
      }
    }
  }

  return {
    save,
    remove(result: TempFile) {
      if (result.folder.exists) result.folder.delete();
    },
    pendingFiles() {
      return directory.exists ? directory.list().length : 0;
    },
    dispose() {
      disposed = true;
      if (directory.exists) directory.delete();
    },
  };
}

export function transferError(error: unknown, cancelled: boolean) {
  if (cancelled) return '취소 · 로컬 정리';
  const message = error instanceof Error ? error.message : '';
  return /^(?:HTTP \d{3}|mime|invalid-payload|too-large|incomplete-body|empty-body|file-write)$/.test(message)
    ? message : '네트워크 또는 파일 접근 오류';
}
