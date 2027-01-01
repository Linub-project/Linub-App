import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Input, type InputRef } from '@/components/ui/Input';
import { Checkbox } from '@/components/ui/Selection';
import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/theme/tokens';

import { unavailableMessage } from '../authMessages';
import { AuthForm, AuthNotice } from '../components/AuthForm';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthProvider';
import { SignupPolicyModal, type SignupPolicy } from '../policy/SignupPolicyModal';
import { useSignup } from '../signup/useSignup';

export function SignupScreen({ onBack, onLogin, onJoined }: {
  onBack: () => void; onLogin: () => void; onJoined: () => void;
}) {
  const auth = useAuth();
  const form = useSignup(auth.registration);
  const [policy, setPolicy] = useState<SignupPolicy>();
  const focused = useRef(false);
  const generation = useRef(auth.generation);
  const nicknameRef = useRef<InputRef>(null);
  const passwordRef = useRef<InputRef>(null);
  const confirmRef = useRef<InputRef>(null);
  const codeRef = useRef<InputRef>(null);
  const { reset } = form;

  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => {
      focused.current = false;
      reset();
      setPolicy(undefined);
    };
  }, [reset]));

  useEffect(() => {
    if (generation.current !== auth.generation) {
      generation.current = auth.generation;
      reset();
      setPolicy(undefined);
    }
  }, [auth.generation, reset]);

  async function submit() {
    Keyboard.dismiss();
    const startingGeneration = generation.current;
    if (await form.signup() && focused.current && generation.current === startingGeneration) onJoined();
  }

  const { phase } = form;
  const unavailable = !auth.registration;
  const verified = phase === 'verified' || phase === 'submitting';
  const codeVisible = phase === 'sent' || phase === 'verifying' || phase === 'send-uncertain';
  const finished = phase === 'signup-uncertain' || phase === 'succeeded';
  const resend = codeVisible || phase === 'expired' || verified;
  return (
    <AuthForm title="회원가입" description="이메일을 확인하고 Linub에서 학습을 시작해 보세요." onBack={onBack} testID="signup-screen">
      {unavailable ? <AuthNotice>{unavailableMessage}</AuthNotice> : null}
      <Input label="이메일" testID="signup-email" value={form.email} onChangeText={form.editEmail}
        error={form.errors.email} disabled={verified || unavailable || finished}
        autoComplete="email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" maxLength={254}
        returnKeyType="next" submitBehavior="submit"
        onSubmitEditing={() => codeVisible ? codeRef.current?.focus() : void form.send()} />
      {verified ? (
        <View style={styles.actions}>
          <AuthNotice tone="info">이메일을 확인했어요.</AuthNotice>
          <Button label="이메일 변경" variant="outline" disabled={phase === 'submitting'} onPress={form.unlockEmail} />
          <Button label="코드 다시 발송" variant="ghost" disabled={phase === 'submitting'} onPress={() => void form.send()} />
        </View>
      ) : !finished ? (
        <Button label={resend ? '코드 다시 발송' : '인증 코드 발송'} variant="outline" testID="signup-send"
          loading={phase === 'sending'} disabled={unavailable} onPress={() => void form.send()} />
      ) : null}
      {codeVisible ? (
        <View style={styles.actions}>
          <Input label="인증 코드" testID="signup-code" value={form.code} onChangeText={form.changeCode}
            ref={codeRef} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6}
            error={form.errors.code} disabled={phase === 'verifying'} returnKeyType="done" onSubmitEditing={() => void form.verify()} />
          <Button label="코드 확인" testID="signup-verify" loading={phase === 'verifying'} onPress={() => void form.verify()} />
        </View>
      ) : null}
      {(codeVisible || verified) && form.remaining !== undefined ? (
        <Text variant="caption" color={colors.textMuted}>
          {form.remaining > 0
            ? (verified ? '가입 인증' : '인증 코드') + ' 남은 시간 약 ' + Math.ceil(form.remaining / 60) + '분'
            : verified ? '가입 인증 시간이 지났을 수 있어요. 코드를 다시 발송해 주세요.'
              : '코드 시간이 지났을 수 있어요. 서버가 최종 확인해요.'}
        </Text>
      ) : null}
      {verified ? (
        <>
          <Input label="닉네임" testID="signup-nickname" value={form.fields.nickname}
            onChangeText={value => form.changeField('nickname', value)} error={form.errors.nickname}
            ref={nicknameRef} maxLength={20} returnKeyType="next" submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()} disabled={phase === 'submitting'} />
          <PasswordInput label="비밀번호" testID="signup-password" value={form.fields.password}
            onChangeText={value => form.changeField('password', value)} newPassword
            ref={passwordRef} maxLength={20} returnKeyType="next" submitBehavior="submit"
            onSubmitEditing={() => confirmRef.current?.focus()} error={form.errors.password}
            helperText="영문·숫자·특수문자(@$!%*?&)를 포함해 8~20자" disabled={phase === 'submitting'} />
          <PasswordInput label="비밀번호 확인" testID="signup-confirm" value={form.fields.confirmPassword}
            onChangeText={value => form.changeField('confirmPassword', value)} newPassword
            ref={confirmRef} maxLength={20} returnKeyType="done" onSubmitEditing={Keyboard.dismiss}
            error={form.errors.confirmPassword} disabled={phase === 'submitting'} />
        </>
      ) : null}
      {!finished ? (
        <View style={styles.agreements}>
          <Text variant="label" accessibilityRole="header">필수 약관</Text>
          <View style={styles.item}>
            <View style={styles.choice}>
              <Checkbox label="이용약관에 동의합니다" testID="signup-agree-terms" checked={form.agreed.terms}
                disabled={!verified || phase === 'submitting'} onChange={value => form.changeAgreement('terms', value)} />
            </View>
            <Button label="이용약관 보기" variant="ghost" onPress={() => { Keyboard.dismiss(); setPolicy('terms'); }} />
          </View>
          <View style={styles.item}>
            <View style={styles.choice}>
              <Checkbox label="개인정보처리방침에 동의합니다" testID="signup-agree-privacy" checked={form.agreed.privacy}
                disabled={!verified || phase === 'submitting'} onChange={value => form.changeAgreement('privacy', value)} />
            </View>
            <Button label="개인정보처리방침 보기" variant="ghost" onPress={() => { Keyboard.dismiss(); setPolicy('privacy'); }} />
          </View>
          {form.errors.agreements ? <AuthNotice>{form.errors.agreements}</AuthNotice> : null}
        </View>
      ) : null}
      {form.message ? <AuthNotice>{form.message}</AuthNotice> : null}
      {!finished ? <Button label="회원가입 완료" testID="signup-submit" loading={phase === 'submitting'}
        disabled={!verified || unavailable} onPress={() => void submit()} /> : null}
      <Button label={form.offerLogin ? '로그인 확인하기' : '로그인으로 이동'} variant="ghost" onPress={onLogin} />
      {policy ? <SignupPolicyModal policy={policy} onClose={() => setPolicy(undefined)} /> : null}
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md },
  agreements: { gap: spacing.sm, borderTopWidth: 1, borderColor: colors.border, paddingTop: spacing.lg },
  item: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  choice: { flexGrow: 1, flexBasis: 140 },
});
