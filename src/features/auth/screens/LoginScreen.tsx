import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Input, type InputRef } from '@/components/ui/Input';

import type { LoginResult } from '../application';
import { loginMessage } from '../authMessages';
import { AuthRecovery } from '../components/AuthAccessPanel';
import { AuthForm, AuthNotice } from '../components/AuthForm';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthProvider';
import { canFinishLogin } from '../navigation/returnPath';
import { isEmailInput, isLoginInput } from '../validation/authValidation';

export function LoginScreen({ onBack, onSignup, onComplete, onAlreadySignedIn }: {
  onBack: () => void; onSignup: () => void; onComplete: () => void;
  onAlreadySignedIn: () => void;
}) {
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [result, setResult] = useState<LoginResult>();
  const [busy, setBusy] = useState(false);
  const focus = useRef(false);
  const passwordInput = useRef<InputRef>(null);
  const request = useRef<AbortController | null>(null);
  const destinationLease = useRef<{ generation: number; completed: boolean } | null>(null);

  useFocusEffect(useCallback(() => {
    focus.current = true;
    return () => {
      focus.current = false;
      destinationLease.current = null;
      request.current?.abort();
      request.current = null;
      setEmail('');
      setPassword('');
      setBusy(false);
      setResult(undefined);
      setShowErrors(false);
    };
  }, []));

  useEffect(() => {
    if (!focus.current || !auth.scope || !auth.canCommitProtected(auth.scope)) return;
    const lease = destinationLease.current;
    if (lease && !lease.completed && (result?.outcome === 'authenticated' || result?.outcome === 'recoverable') &&
      canFinishLogin(lease.generation, auth.generation, auth.canAccessProtected)) {
      lease.completed = true;
      onComplete();
    } else if (!lease) {
      onAlreadySignedIn();
    }
  }, [auth, onAlreadySignedIn, onComplete, result]);

  async function submit() {
    if (request.current || !focus.current || !auth.registration || auth.isBooting) return;
    setShowErrors(true);
    setResult(undefined);
    if (!isLoginInput({ email, password })) return;

    const controller = new AbortController();
    request.current = controller;
    destinationLease.current = { generation: auth.generation + 1, completed: false };
    setBusy(true);
    Keyboard.dismiss();
    try {
      const outcome = await auth.login({ email, password }, controller.signal);
      if (!focus.current || request.current !== controller) return;
      setResult(outcome);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPassword('');
        setBusy(false);
      }
    }
  }

  const unavailable = auth.reason === 'configuration';
  const canRecover = auth.canRetryRecovery && auth.reason !== 'offline';
  const message = result && loginMessage(result);
  return (
    <AuthForm title="로그인" description="Linub 계정으로 로그인해 주세요." onBack={onBack} testID="login-screen">
      {auth.needsReauthentication && !message ? <AuthNotice>{loginMessage({
        outcome: 'reauthRequired', reason: auth.reason ?? 'rejected',
      })}</AuthNotice> : null}
      {unavailable || canRecover ? <AuthRecovery omitLogin /> : null}
      <Input label="이메일" testID="login-email" value={email} onChangeText={setEmail}
        keyboardType="email-address" autoComplete="email" autoCorrect={false} autoCapitalize="none"
        maxLength={254} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => passwordInput.current?.focus()}
        disabled={busy || unavailable} error={showErrors && !isEmailInput(email) ? '이메일 형식을 확인해 주세요.' : undefined} />
      <PasswordInput label="비밀번호" testID="login-password" value={password} onChangeText={setPassword}
        ref={passwordInput} maxLength={128} returnKeyType="done" onSubmitEditing={() => void submit()}
        disabled={busy || unavailable} error={showErrors && !password.trim() && !result && !busy ? '비밀번호를 입력해 주세요.' : undefined} />
      {message && !canRecover && !unavailable ? <AuthNotice>{message}</AuthNotice> : null}
      <Button label="로그인" testID="login-submit" loading={busy} onPress={() => void submit()}
        disabled={unavailable || auth.isBooting || auth.canAccessProtected} />
      <Button label="회원가입" variant="outline" onPress={onSignup} disabled={unavailable} />
    </AuthForm>
  );
}
