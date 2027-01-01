export const multipartLimit = 5 * 1024 * 1024;

const imageExtensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

const otherExtensions: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/zip': '.zip',
  'text/plain': '.txt',
};

export function contentType(header: string | null) {
  return (header ?? '').split(';', 1)[0].trim().toLowerCase();
}

export function imageExtension(mime: string): string | undefined {
  return Object.hasOwn(imageExtensions, mime) ? imageExtensions[mime] : undefined;
}

export function uploadIssue(item: { uri: string; size?: number; mime?: string }, imageOnly: boolean) {
  if (!/^(file|content):\/\//.test(item.uri) || item.size === undefined || !Number.isSafeInteger(item.size) || item.size <= 0) return 'file-unavailable';
  const mime = contentType(item.mime ?? null);
  if (!imageExtension(mime) && (imageOnly || !Object.hasOwn(otherExtensions, mime))) return 'unsupported-mime';
  if (item.size > multipartLimit) return 'file-too-large';
  return undefined;
}

export function safeFilename(name: string, fallback: string) {
  const stripped = name.normalize('NFC')
    .replace(/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]/g, '_')
    .replace(/^[.\s]+|[.\s]+$/g, '');
  if (!stripped || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(stripped)) return fallback;
  const characters = Array.from(stripped);
  if (characters.length <= 65) return stripped;
  const extension = /\.[a-z0-9]{1,8}$/i.exec(stripped)?.[0] ?? '';
  return characters.slice(0, 65 - extension.length).join('') + extension;
}

export function downloadName(disposition: string | null, fallback: string) {
  if (!disposition) return fallback;
  const utf8 = /(?:^|;)\s*filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i.exec(disposition);
  if (utf8) {
    try {
      return safeFilename(decodeURIComponent(utf8[1].trim()), fallback);
    } catch {
      // A malformed filename* can still accompany a valid filename.
    }
  }
  const plain = /(?:^|;)\s*filename\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;]+))/i.exec(disposition);
  if (!plain) return fallback;
  return safeFilename(plain[1]?.replace(/\\(["\\])/g, '$1') ?? plain[2].trim(), fallback);
}
