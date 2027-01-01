import { imageExtension } from '../../utils/files.ts';

export { contentType, downloadName, imageExtension, multipartLimit, safeFilename, uploadIssue } from '../../utils/files.ts';

export type FileKind = 'pdf' | 'attachment-image' | 'text' | 'private-image';

export function resolvedMime(kind: FileKind, mime: string) {
  if (kind === 'pdf' && (mime === 'application/pdf' || mime === 'application/octet-stream')) return 'application/pdf';
  if (kind === 'text' && (mime === 'text/plain' || mime === 'application/octet-stream')) return 'text/plain';
  if (kind === 'attachment-image' && mime === 'application/octet-stream') return 'image/png';
  if ((kind === 'attachment-image' || kind === 'private-image') && imageExtension(mime)) return mime;
  throw new Error('mime');
}

export function validPrefix(bytes: Uint8Array, mime: string) {
  const ascii = Array.from(bytes, byte => String.fromCharCode(byte)).join('');
  switch (mime) {
    case 'application/pdf': return ascii.startsWith('%PDF-');
    case 'image/png': return bytes[0] === 137 && ascii.slice(1, 8) === 'PNG\r\n\x1a\n';
    case 'image/jpeg': return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case 'image/gif': return ascii.startsWith('GIF87a') || ascii.startsWith('GIF89a');
    case 'image/webp': return ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP';
    case 'text/plain': return bytes.length > 0 && !bytes.includes(0) &&
      !/^\s*(?:<!doctype\s+html|<html\b)/i.test(ascii.replace(/^\xef\xbb\xbf/, ''));
    default: return false;
  }
}
