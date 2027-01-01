import { ApiError } from '../../api/errors.ts';
import type { LoginResult, LogoutResult } from './application.ts';
import type { SessionReason } from './session/types.ts';

export const unavailableMessage = '서버 연결 설정을 확인해 주세요. Android 서비스 인증은 Development Build에서 이용할 수 있어요.';

export function recoveryMessage(reason?: SessionReason) {
  switch (reason) {
    case 'offline': return '인터넷에 연결한 뒤 다시 확인해 주세요.';
    case 'profile-unavailable': case 'profile-format':
      return '회원 정보를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.';
    case 'storage': return '이 기기에 로그인 정보를 안전하게 저장하지 못했어요. 다시 로그인해 주세요.';
    case 'local-invalidation': return '기기에서 세션 종료를 확인하지 못했어요. 다시 확인해 주세요.';
    case 'expired': return '로그인 시간이 만료됐어요. 다시 로그인해 주세요.';
    case 'refresh-uncertain': return '이전 세션의 갱신 결과를 확인할 수 없어요. 다시 로그인해 주세요.';
    case 'configuration': return unavailableMessage;
    default: return '현재 로그인 상태를 확인할 수 없어요. 다시 로그인해 주세요.';
  }
}

export function loginMessage(result: LoginResult): string | undefined {
  if (result.outcome === 'recoverable' || result.outcome === 'reauthRequired') return recoveryMessage(result.reason);
  if (result.outcome !== 'failed') return;
  if (result.serverCode === 'MOBILE_AUTH_001') return '이메일 또는 비밀번호를 확인해 주세요.';
  if (result.kind === 'forbidden') return '이 계정으로 로그인할 수 없어요.';
  if (result.kind === 'network' || result.kind === 'timeout') return '연결 상태를 확인한 뒤 다시 로그인해 주세요.';
  if (result.kind === 'server') return '서비스가 일시적으로 응답하지 않아요. 잠시 후 다시 시도해 주세요.';
  if (result.kind === 'format') return '로그인 처리 결과를 확인하지 못했어요. 다시 시도해 주세요.';
  if (result.kind === 'configuration') return unavailableMessage;
  return '로그인하지 못했어요. 입력을 확인한 뒤 다시 시도해 주세요.';
}

export type RegistrationStep = 'send' | 'verify' | 'signup';

const emailMessages: Record<string, string> = {
  GLOBAL_002: '입력한 값을 다시 확인해 주세요.',
  AUTH_002: '비밀번호 확인이 일치하지 않아요.',
  EMAIL_001: '가입 인증을 시작할 수 없어요. 코드를 다시 발송해 주세요.',
  EMAIL_002: '인증 메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.',
  EMAIL_003: '이메일에 받은 코드와 일치하지 않아요.',
  EMAIL_004: '이메일이 이미 확인됐지만, 이 화면에서 사용할 코드를 확인하지 못했어요. 코드를 다시 발송해 주세요.',
  EMAIL_005: '코드 확인 횟수를 초과했어요. 새 코드를 발송해 주세요.',
  EMAIL_006: '이메일로 받은 숫자 6자리를 확인해 주세요.',
  EMAIL_007: '인증 시간이 만료됐어요. 새 코드를 발송해 주세요.',
  EMAIL_008: '이미 가입한 이메일이에요.',
  EMAIL_009: '가입 인증을 확인할 수 없어요. 새 코드를 발송해 주세요.',
  EMAIL_010: '이 인증은 이미 사용됐어요. 가입했다면 로그인해 주세요.',
  USER_004: '이미 가입한 이메일이에요.',
};

export function registrationFailure(error: unknown, step: RegistrationStep) {
  const apiError = error instanceof ApiError ? error : undefined;
  const code = apiError?.serverCode ?? '';
  const uncertain = apiError === undefined || apiError.kind === 'network' || apiError.kind === 'format' || apiError.kind === 'timeout' ||
    (step === 'signup' && apiError.kind === 'server');
  const unknownOutcome = step === 'signup' ? '가입 결과를 확인할 수 없어요. 가입이 완료되었을 수 있으니 먼저 로그인해 보세요.'
    : step === 'send' ? '발송 결과를 확인할 수 없어요. 받은 메일함을 확인하거나 코드를 다시 발송해 주세요.'
    : '코드 확인 결과를 확인할 수 없어요. 코드를 다시 확인해 주세요.';
  return {
    message: Object.hasOwn(emailMessages, code) ? emailMessages[code]
      : uncertain ? unknownOutcome : '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
    uncertain,
    offerLogin: code === 'EMAIL_008' || code === 'USER_004' || code === 'EMAIL_010' || (step === 'signup' && uncertain),
    requiresResend: ['EMAIL_001', 'EMAIL_004', 'EMAIL_005', 'EMAIL_007', 'EMAIL_009', 'EMAIL_010'].includes(code),
  };
}

export function logoutMessage({ local, remote }: LogoutResult) {
  if (local === 'unconfirmed') return '세션 정보 삭제를 확인하지 못했어요. 이 기기의 저장소를 다시 확인해 주세요.';
  if (local === 'blocked') {
    return remote === 'confirmed'
      ? '서버 세션이 종료됐고 이 기기에서 이전 로그인의 자동 복구를 차단했어요.'
      : '이 기기에서 이전 로그인의 자동 복구를 차단했어요. 서버 세션 종료는 아직 확인되지 않았어요.';
  }
  if (remote === 'unconfirmed') return '이 기기에서는 로그아웃됐어요. 서버 세션 종료는 아직 확인되지 않았어요.';
  return '이 기기에서 로그아웃했어요.';
}
