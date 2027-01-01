import { ApiError } from './errors.ts';

export type JsonValue = null | string | boolean | number | readonly JsonValue[] | { readonly [key: string]: JsonValue };
type QueryScalar = string | number | boolean;
type OptionalScalar = QueryScalar | null | undefined;
export type Query = Readonly<Record<string, OptionalScalar | readonly OptionalScalar[]>>;

function validNumber(value: number) {
  return Number.isFinite(value) && (!Number.isInteger(value) || Number.isSafeInteger(value));
}

export function serializeQuery(query: Query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      if (item == null) continue;
      if (typeof item === 'number' && !validNumber(item)) throw new ApiError('input');
      params.append(key, String(item));
    }
  }
  return params.toString();
}

export function buildApiUrl(origin: string, path: string, query?: Query) {
  if (!path.startsWith('/') || path.startsWith('//') || /[\\?#\u0000-\u0020\u007f]/.test(path)) {
    throw new ApiError('configuration');
  }
  const url = new URL(path, origin);
  if (url.origin !== origin || url.username || url.password) throw new ApiError('configuration');
  url.search = serializeQuery(query);
  return url;
}

export function writeJson(value: JsonValue) {
  try {
    return JSON.stringify(value, (_, item: unknown) => {
      if (typeof item === 'number' && !validNumber(item)) throw new ApiError('input');
      return item;
    });
  } catch {
    throw new ApiError('input');
  }
}

export function readJson(text: string): unknown {
  try {
    return JSON.parse(text, (_, item: unknown) => {
      if (typeof item === 'number' && !validNumber(item)) throw new ApiError('format');
      return item;
    });
  } catch {
    throw new ApiError('format');
  }
}
