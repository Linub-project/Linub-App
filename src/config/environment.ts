export type AppEnvironment = 'local' | 'staging' | 'production';

export type Environment = {
  name: AppEnvironment;
  apiOrigin: string;
  allowMocks: boolean;
};

export class EnvironmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvironmentError';
  }
}

const localHttpHosts = new Set(['localhost', '127.0.0.1', '[::1]', '10.0.2.2']);

export function readEnvironment(name: string | undefined, rawOrigin: string | undefined, development: boolean): Environment {
  if (name !== 'local' && name !== 'staging' && name !== 'production') {
    throw new EnvironmentError('EXPO_PUBLIC_APP_ENV에 local, staging 또는 production을 설정하세요.');
  }
  if (name === 'local' && !development) {
    throw new EnvironmentError('배포용 앱의 실행 환경은 staging 또는 production이어야 합니다.');
  }
  if (!rawOrigin || !/^https?:\/\/[^/?#\\\s]+\/?$/i.test(rawOrigin)) {
    throw new EnvironmentError('EXPO_PUBLIC_API_BASE_URL에 HTTP(S) 서버 origin을 설정하세요.');
  }

  let url: URL;
  try {
    url = new URL(rawOrigin);
  } catch {
    throw new EnvironmentError('API origin의 호스트 또는 포트가 잘못되었습니다.');
  }

  if (url.username || url.password || !url.hostname || url.pathname !== '/' || rawOrigin.includes('@')) {
    throw new EnvironmentError('API origin에는 호스트와 선택적 포트만 사용할 수 있습니다.');
  }
  if (url.protocol !== 'https:' &&
    (url.protocol !== 'http:' || name !== 'local' || !localHttpHosts.has(url.hostname))) {
    throw new EnvironmentError('HTTPS를 사용하세요. HTTP는 개발 환경의 루프백 주소에서만 사용할 수 있습니다.');
  }

  return { name, apiOrigin: url.origin, allowMocks: name === 'local' && development };
}
