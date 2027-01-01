import { useCallback, useEffect, useRef, useState } from 'react';

import type { AuthApi } from '../api/authApi.ts';
import { registrationFailure } from '../authMessages.ts';
import { isEmailInput, isSignupNickname, isSignupPassword, isVerificationCode } from '../validation/authValidation.ts';

type Registration = Pick<AuthApi, 'sendSignupEmail' | 'verifySignupEmail' | 'signup'>;
type Phase = 'idle' | 'sending' | 'sent' | 'send-uncertain' | 'verifying' | 'verified' | 'expired' |
  'submitting' | 'signup-uncertain' | 'succeeded';
type Field = 'nickname' | 'password' | 'confirmPassword';
type Errors = Partial<Record<'email' | 'code' | Field | 'agreements', string>>;

const codeLifetime = 10 * 60_000;
const proofLifetime = 30 * 60_000;
const emptyFields = { nickname: '', password: '', confirmPassword: '' };

export function useSignup(api: Registration | null, clock: () => number = Date.now) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [fields, setFields] = useState(emptyFields);
  const [proof, setProof] = useState<{ email: string; code: string; expires: number }>();
  const [expires, setExpires] = useState<number>();
  const [remaining, setRemaining] = useState<number>();
  const [agreed, setAgreed] = useState({ terms: false, privacy: false });
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string>();
  const [offerLogin, setOfferLogin] = useState(false);
  const action = useRef<{ controller: AbortController; step: 'send' | 'verify' | 'signup' } | null>(null);

  const abort = useCallback(() => {
    action.current?.controller.abort();
    action.current = null;
  }, []);
  const reset = useCallback(() => {
    abort();
    setEmail('');
    setPhase('idle');
    setCode('');
    setProof(undefined);
    setFields(emptyFields);
    setAgreed({ terms: false, privacy: false });
    setExpires(undefined);
    setRemaining(undefined);
    setErrors({});
    setMessage(undefined);
    setOfferLogin(false);
  }, [abort]);

  useEffect(() => abort, [abort]);
  useEffect(() => {
    if (expires === undefined) return;
    const update = () => setRemaining(Math.max(0, Math.ceil((expires - clock()) / 1000)));
    const interval = setInterval(update, 15_000);
    return () => clearInterval(interval);
  }, [expires, clock]);

  const begin = (step: 'send' | 'verify' | 'signup') => {
    const controller = new AbortController();
    action.current = { controller, step };
    setMessage(undefined);
    setOfferLogin(false);
    return controller;
  };
  const finish = (controller: AbortController) => {
    if (action.current?.controller === controller) action.current = null;
  };
  const isCurrent = (controller: AbortController) => action.current?.controller === controller && !controller.signal.aborted;

  function clearProof() {
    setCode('');
    setProof(undefined);
    setFields(emptyFields);
    setExpires(undefined);
    setRemaining(undefined);
    setAgreed({ terms: false, privacy: false });
  }

  function editEmail(next: string) {
    if (next === email || phase === 'submitting' || phase === 'succeeded') return;
    abort();
    clearProof();
    setEmail(next);
    setErrors({});
    setMessage(undefined);
    setOfferLogin(false);
    setPhase('idle');
  }

  function unlockEmail() {
    if (phase === 'submitting' || phase === 'succeeded') return;
    abort();
    clearProof();
    setPhase('idle');
    setErrors({});
    setMessage(undefined);
    setOfferLogin(false);
  }

  async function send() {
    if (!api || phase === 'submitting' || phase === 'succeeded') return;
    if (action.current && action.current.step !== 'verify') return;
    if (!isEmailInput(email)) {
      setErrors({ email: '이메일 형식을 확인해 주세요.' });
      return;
    }
    abort();
    clearProof();
    setErrors({});
    const controller = begin('send');
    setPhase('sending');
    try {
      await api.sendSignupEmail({ email }, controller.signal);
      if (!isCurrent(controller)) return;
      setExpires(clock() + codeLifetime);
      setRemaining(codeLifetime / 1000);
      setPhase('sent');
    } catch (error) {
      if (!isCurrent(controller)) return;
      const failure = registrationFailure(error, 'send');
      setMessage(failure.message);
      setOfferLogin(failure.offerLogin);
      setPhase(failure.uncertain ? 'send-uncertain' : 'idle');
    } finally { finish(controller); }
  }

  async function verify() {
    if (!api || action.current || (phase !== 'sent' && phase !== 'send-uncertain')) return;
    if (!isVerificationCode(code)) {
      setErrors({ code: '인증 코드는 숫자 6자리예요.' });
      return;
    }
    setErrors({});
    const controller = begin('verify');
    setPhase('verifying');
    try {
      await api.verifySignupEmail({ email, code, purpose: 'REGISTER' }, controller.signal);
      if (!isCurrent(controller)) return;
      const validUntil = clock() + proofLifetime;
      setProof({ email, code, expires: validUntil });
      setCode('');
      setExpires(validUntil);
      setRemaining(proofLifetime / 1000);
      setPhase('verified');
    } catch (error) {
      if (!isCurrent(controller)) return;
      const failure = registrationFailure(error, 'verify');
      setMessage(failure.message);
      setOfferLogin(failure.offerLogin);
      if (failure.requiresResend) clearProof();
      setPhase(failure.requiresResend ? 'expired' : phase);
    } finally { finish(controller); }
  }

  async function signup() {
    if (!api || action.current || phase !== 'verified' || !proof || proof.email !== email) return false;
    if (proof.expires <= clock()) {
      clearProof();
      setPhase('expired');
      setMessage('가입 인증 시간이 지났어요. 새 코드를 발송해 주세요.');
      return false;
    }
    const invalid: Errors = {};
    if (!isSignupNickname(fields.nickname)) invalid.nickname = '한글·영문·숫자·공백으로 2~20자를 입력해 주세요.';
    if (!isSignupPassword(fields.password)) invalid.password = '영문·숫자·허용 특수문자를 포함해 8~20자를 입력해 주세요.';
    if (!fields.confirmPassword || fields.password !== fields.confirmPassword) invalid.confirmPassword = '비밀번호를 동일하게 입력해 주세요.';
    if (!agreed.terms || !agreed.privacy) invalid.agreements = '두 필수 항목에 모두 동의해 주세요.';
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) return false;
    const controller = begin('signup');
    setPhase('submitting');
    try {
      await api.signup({ email, ...fields, verificationCode: proof.code }, controller.signal);
      if (!isCurrent(controller)) return false;
      clearProof();
      setPhase('succeeded');
      return true;
    } catch (error) {
      if (!isCurrent(controller)) return false;
      const failure = registrationFailure(error, 'signup');
      setMessage(failure.message);
      setOfferLogin(failure.offerLogin);
      if (failure.uncertain || failure.requiresResend) clearProof();
      setPhase(failure.uncertain ? 'signup-uncertain' : failure.requiresResend ? 'expired' : 'verified');
      return false;
    } finally { finish(controller); }
  }

  return {
    phase, email, code, fields, agreed, errors, message, offerLogin, remaining,
    editEmail, unlockEmail, send, verify, signup, reset,
    changeCode(value: string) { setCode(value); },
    changeField(field: Field, value: string) { setFields(previous => ({ ...previous, [field]: value })); },
    changeAgreement(key: keyof typeof agreed, value: boolean) { setAgreed(previous => ({ ...previous, [key]: value })); },
  };
}
