import { EnvironmentError, type Environment } from '../config/environment.ts';
import { contentType } from '../utils/files.ts';
import { ApiError, httpError } from './errors.ts';
import { buildApiUrl, readJson, writeJson, type JsonValue, type Query } from './serialization.ts';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type ResponseFormat = 'json' | 'text' | 'void';
type RequiredSession = {
  generation: number;
  accessToken: string | null;
  accessVersion?: number;
  generationSignal?: AbortSignal;
};

export type ApiSessionAdapter = {
  getSession: () => RequiredSession | null;
  onUnauthorized?: (result: {
    generation: number;
    accessVersion?: number;
    replayAllowed: boolean;
    signal: AbortSignal;
  }) => 'retry' | void | Promise<'retry' | void>;
};

export type ApiRequestOptions<T = unknown> = {
  method?: Method;
  query?: Query;
  body?: JsonValue;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
  response?: ResponseFormat;
  decode?: (value: unknown) => T;
  auth?: 'public' | 'required';
  replay?: 'safe-read';
  expectedStatus?: number;
  // Synchronous notification at the transport boundary. Callers use it to track ambiguous writes.
  onDispatch?: () => void;
};

function apiOrigin(resolve: () => Environment) {
  try {
    return resolve().apiOrigin;
  } catch (error) {
    throw new ApiError('configuration', {
      configurationMessage: error instanceof EnvironmentError ? error.message : undefined,
    });
  }
}

function isJson(mime: string) {
  return mime === 'application/json' || (mime.startsWith('application/') && mime.endsWith('+json'));
}

function readErrorBody(raw: string, mime: string) {
  if (!raw.trim() || (!isJson(mime) && !raw.trimStart().startsWith('{'))) return undefined;
  try { return readJson(raw); } catch { return undefined; }
}

export function createApiClient(resolveEnvironment: () => Environment, dependencies: {
  fetch?: typeof fetch;
  session?: ApiSessionAdapter;
} = {}) {
  const { session } = dependencies;

  return {
    async request<T = unknown>(path: string, options: ApiRequestOptions<T> = {}): Promise<T | undefined> {
      const origin = apiOrigin(resolveEnvironment);
      const url = buildApiUrl(origin, path, options.query);
      const method = options.method ?? 'GET';
      const timeoutMs = options.timeoutMs ?? 15_000;
      const format = options.response ?? 'json';
      if (!Number.isInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > 120_000) throw new ApiError('input');
      if (method === 'GET' && options.body !== undefined) throw new ApiError('input');
      if (options.signal?.aborted) throw new ApiError('cancelled');

      let headers: Headers;
      try {
        headers = new Headers(options.headers);
      } catch {
        throw new ApiError('input');
      }
      if (headers.has('authorization') || headers.has('cookie') || headers.has('proxy-authorization')) {
        throw new ApiError('configuration');
      }
      if (!headers.has('accept')) headers.set('Accept', 'application/json, text/plain');
      const body = options.body === undefined ? undefined : writeJson(options.body);
      if (body !== undefined) headers.set('Content-Type', 'application/json');

      const authenticated = options.auth === 'required';
      const initialSession = authenticated ? session?.getSession() : undefined;
      if (authenticated && !initialSession?.accessToken) throw new ApiError('authentication');
      const cancellationSources = [options.signal, initialSession?.generationSignal];
      if (cancellationSources.some(source => source?.aborted)) throw new ApiError('cancelled');

      const controller = new AbortController();
      const signal = controller.signal;
      let stopped: ApiError | undefined;
      let rejectStop: (error: ApiError) => void = () => {};
      const stopPromise = new Promise<never>((_, reject) => { rejectStop = reject; });
      function stop(kind: 'cancelled' | 'timeout') {
        if (stopped) return;
        stopped = new ApiError(kind);
        controller.abort();
        rejectStop(stopped);
      }

      const cancel = () => stop('cancelled');
      const timer = setTimeout(() => stop('timeout'), timeoutMs);
      for (const source of cancellationSources) source?.addEventListener('abort', cancel);

      function ensureActive() {
        if (stopped) throw stopped;
        if (authenticated && session?.getSession()?.generation !== initialSession?.generation) {
          throw new ApiError('cancelled');
        }
      }

      async function send(token?: string) {
        ensureActive();
        const requestHeaders = new Headers(headers);
        if (token) {
          if (!/^[A-Za-z0-9._~+/-]+=*$/.test(token)) throw new ApiError('authentication');
          requestHeaders.set('Authorization', 'Bearer ' + token);
        }
        let response: Response;
        options.onDispatch?.();
        try {
          const transport = dependencies.fetch ?? globalThis.fetch;
          response = await transport(url.toString(), {
            method, headers: requestHeaders, body, signal, redirect: 'error', credentials: 'omit',
          });
        } catch {
          ensureActive();
          throw new ApiError('network');
        }
        ensureActive();
        if (response.redirected || (response.url && new URL(response.url).origin !== origin)) {
          throw new ApiError('configuration');
        }
        if (response.ok && options.expectedStatus !== undefined && response.status !== options.expectedStatus) {
          void response.body?.cancel().catch(() => {});
          throw new ApiError('format', { status: response.status });
        }

        if (response.ok && (format === 'void' || response.status === 204 || response.status === 205)) {
          void response.body?.cancel().catch(() => {});
          return undefined;
        }
        let raw: string;
        try { raw = await response.text(); } catch {
          ensureActive();
          throw new ApiError('network');
        }
        ensureActive();
        const mime = contentType(response.headers.get('content-type'));
        if (!response.ok) throw httpError(response.status, readErrorBody(raw, mime));
        if (!raw.trim()) return undefined;
        if (format === 'json' && (!isJson(mime) && mime !== '')) throw new ApiError('format', { status: response.status });
        if (format === 'text' && (mime.includes('html') || /^\s*(?:<!doctype\s+html|<html\b)/i.test(raw))) {
          throw new ApiError('format', { status: response.status });
        }

        const value = format === 'text' ? raw : readJson(raw);
        if (!options.decode) return value as T;
        try { return options.decode(value); } catch {
          throw new ApiError('format', { status: response.status });
        }
      }

      async function perform() {
        try {
          return await send(initialSession?.accessToken ?? undefined);
        } catch (error) {
          if (!initialSession || !session?.onUnauthorized || !(error instanceof ApiError) ||
            error.kind !== 'authentication' || error.status !== 401) throw error;

          ensureActive();
          const replayAllowed = method === 'GET' && options.replay === 'safe-read';
          let decision: 'retry' | void;
          try {
            decision = await session.onUnauthorized({
              generation: initialSession.generation, accessVersion: initialSession.accessVersion, replayAllowed, signal,
            });
          } catch {
            ensureActive();
            throw error;
          }
          ensureActive();
          const token = session.getSession()?.accessToken;
          if (replayAllowed && decision === 'retry' && token) return send(token);
          throw error;
        }
      }

      try {
        return await Promise.race([perform(), stopPromise]);
      } finally {
        clearTimeout(timer);
        for (const source of cancellationSources) source?.removeEventListener('abort', cancel);
      }
    },
  };
}
