import type { Environment } from '../../config/environment.ts';

export function publicProfileImage(environment: Environment | null, path: string | null): string | null {
  if (!environment || !path || /[\\?\s#%]/.test(path)) return null;

  const prefix = environment.apiOrigin + '/images/';
  const relative = path.startsWith(prefix) ? path.slice(prefix.length)
    : path.startsWith('/images/') ? path.slice('/images/'.length) : path;
  if (!/^profile\/[a-z\d_-]+\.(?:jpg|jpeg|png|webp|gif)$/i.test(relative)) return null;
  return prefix + relative;
}
