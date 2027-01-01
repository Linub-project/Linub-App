const messages = {
  authentication: '로그인이 필요합니다.',
  forbidden: '이 요청을 수행할 권한이 없습니다.',
  'not-found': '요청한 정보를 찾을 수 없습니다.',
  input: '입력한 정보를 확인해 주세요.',
  conflict: '현재 상태에서 이 요청을 처리할 수 없습니다.',
  'rate-limit': '잠시 후 다시 시도해 주세요.',
  server: '서버에서 요청을 처리하지 못했습니다.',
  http: '요청을 완료하지 못했습니다.',
  network: '연결을 확인한 뒤 다시 시도해 주세요.',
  timeout: '응답 시간이 초과되었습니다.',
  cancelled: '요청이 취소되었습니다.',
  format: '서버 응답 형식을 확인할 수 없습니다.',
  configuration: '서버 연결 설정을 확인해 주세요.',
} as const;

export type ApiErrorKind = keyof typeof messages;

type ErrorDetails = {
  status?: number;
  serverCode?: string;
  serverMessage?: string;
  configurationMessage?: string;
};

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  readonly serverCode?: string;
  readonly serverMessage?: string;

  constructor(kind: ApiErrorKind, details: ErrorDetails = {}) {
    super(kind === 'configuration' ? details.configurationMessage ?? messages[kind] : messages[kind]);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = details.status;
    this.serverCode = details.serverCode;
    this.serverMessage = details.serverMessage;
  }
}

export function httpError(status: number, body?: unknown) {
  let kind: ApiErrorKind;
  switch (status) {
    case 400:
    case 422: kind = 'input'; break;
    case 401: kind = 'authentication'; break;
    case 403: kind = 'forbidden'; break;
    case 404: kind = 'not-found'; break;
    case 409: kind = 'conflict'; break;
    case 429: kind = 'rate-limit'; break;
    default: kind = status >= 500 ? 'server' : 'http';
  }

  if (body && typeof body === 'object' && 'success' in body && body.success === false) {
    const serverCode = 'code' in body && typeof body.code === 'string' &&
      /^[A-Za-z0-9_:-]{1,80}$/.test(body.code) ? body.code : undefined;
    const serverMessage = 'message' in body && typeof body.message === 'string' &&
      !/<[^>]*>/.test(body.message) ? body.message.trim().slice(0, 300) : undefined;
    return new ApiError(kind, { status, serverCode, serverMessage });
  }

  return new ApiError(kind, { status });
}
