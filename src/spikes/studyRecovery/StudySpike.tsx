import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { Action, Result, Row } from '../SpikeControls';
import { createDraftStore, draftSlot, type Draft, type Mode, type StudyScope } from './drafts';

const store = createDraftStore(AsyncStorage);
const owners = ['fixture-a', 'fixture-b'];
const modes = ['free', 'review'] as const;

function makeDraft(scope: StudyScope): Draft {
  const base = scope.mode === 'free' ? 100 : 200;
  const orderedQuestionIds = [base + 1, base + 2, base + 3];
  const now = Date.now();
  return {
    ...scope, schemaVersion: 1, revision: 1, createdAt: now, savedAt: now, expiresAt: now + 86_400_000,
    currentQuestionId: orderedQuestionIds[0], orderedQuestionIds,
    orderedOptionIds: Object.fromEntries(orderedQuestionIds.map(id => [id, [id * 10 + 2, id * 10 + 1]])),
    selectedOptions: {}, elapsedSeconds: 0,
  };
}

function StudyScopeSpike({ userId, mode }: StudyScope) {
  const [status, setStatus] = useState('복구 확인 중');
  const [view, setView] = useState<Draft>();
  const [busy, setBusy] = useState(true);
  const draft = useRef<Draft | undefined>(undefined);
  const anchor = useRef(0);
  const action = useRef(0);
  const invalidate = useCallback(() => { ++action.current; }, []);

  const save = useCallback((next: Draft, label: string) => {
    const operation = ++action.current;
    draft.current = next;
    setView(next);
    void store.save(next).then(
      saved => { if (operation === action.current) setStatus((saved ? label : '저장 건너뜀') + ' r' + next.revision); },
      () => { if (operation === action.current) setStatus('저장 실패'); },
    );
  }, []);

  const updated = useCallback((previous: Draft): Draft => {
    const now = Date.now();
    const elapsed = Math.max(0, Math.floor((now - anchor.current) / 1000));
    anchor.current += elapsed * 1000;
    return { ...previous, savedAt: Math.max(now, previous.savedAt), revision: previous.revision + 1, elapsedSeconds: previous.elapsedSeconds + elapsed };
  }, []);

  const restore = useCallback(async () => {
    const operation = ++action.current;
    try {
      const result = await store.restore({ userId, mode });
      if (operation !== action.current) return;
      const restored = result.status === 'ready' ? result.draft : undefined;
      draft.current = restored;
      anchor.current = Date.now();
      setView(restored);
      setStatus('restore ' + result.status + (restored ? ' r' + restored.revision : ''));
    } catch {
      if (operation === action.current) setStatus('복구 실패');
    } finally {
      if (operation === action.current) setBusy(false);
    }
  }, [userId, mode]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => { void restore(); });
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') anchor.current = Date.now();
      if (state === 'background' && draft.current) save(updated(draft.current), 'background 저장');
    });
    return () => {
      cancelAnimationFrame(frame);
      invalidate();
      subscription.remove();
    };
  }, [invalidate, restore, save, updated]);

  function advance(label = '이동 저장') {
    const previous = draft.current;
    if (!previous) return;
    const index = previous.orderedQuestionIds.indexOf(previous.currentQuestionId);
    const currentQuestionId = previous.orderedQuestionIds[(index + 1) % previous.orderedQuestionIds.length];
    save({ ...updated(previous), currentQuestionId }, label);
  }

  function select() {
    const previous = draft.current;
    if (!previous) return;
    const id = previous.currentQuestionId;
    const options = previous.orderedOptionIds[id];
    const selected = previous.selectedOptions[id] === options[0] ? options[1] : options[0];
    save({ ...updated(previous), selectedOptions: { ...previous.selectedOptions, [id]: selected } }, '선택 저장');
  }

  async function logout() {
    const operation = ++action.current;
    draft.current = undefined;
    setView(undefined);
    setBusy(true);
    try {
      await Promise.all(modes.map(nextMode => store.clear({ userId, mode: nextMode })));
      if (operation === action.current) setStatus('삭제 완료');
    } catch {
      if (operation === action.current) setStatus('삭제 실패');
    } finally {
      if (operation === action.current) setBusy(false);
    }
  }

  async function inject(kind: 'corrupt' | 'expired' | 'unsupported') {
    const scope = { userId, mode };
    const operation = ++action.current;
    setBusy(true);
    draft.current = undefined;
    setView(undefined);
    try {
      await store.clear(scope);
      if (operation !== action.current) return;
      const sample = makeDraft(scope);
      const raw = kind === 'corrupt' ? '{invalid' : JSON.stringify(kind === 'unsupported'
        ? { ...sample, schemaVersion: 99 }
        : { ...sample, createdAt: 1, savedAt: 2, expiresAt: 3 });
      await AsyncStorage.setItem(draftSlot(scope, 1), raw);
      if (operation === action.current) await restore();
    } catch {
      if (operation === action.current) {
        setStatus('fixture 기록 실패');
        setBusy(false);
      }
    }
  }

  return (
    <>
      <Result testID="study-status">{userId} / {mode} · {status}</Result>
      <Result testID="study-metadata">{view
        ? 'r' + view.revision + ' · 문항 ' + view.currentQuestionId + ' · 선택 ' + JSON.stringify(view.selectedOptions) + ' · ' + view.elapsedSeconds + '초'
        : '진행 기록 없음'}</Result>
      <Row>
        <Action label="시작" disabled={busy || Boolean(view)} onPress={() => { anchor.current = Date.now(); save(makeDraft({ userId, mode }), '시작 저장'); }} />
        <Action label="다음 문항" disabled={!view} onPress={() => advance()} />
        <Action label="답 변경" disabled={!view} onPress={select} />
        <Action label="연속 8회" disabled={!view} onPress={() => { for (let index = 0; index < 8; index++) advance('연속 저장'); }} />
        <Action label="복구 읽기" disabled={busy} onPress={() => { setBusy(true); void restore(); }} />
      </Row>
      <Row>
        <Action label="연속 저장 후 삭제" disabled={!view} onPress={() => { advance(); advance(); void logout(); }} />
        <Action label="로그아웃 삭제" disabled={busy} onPress={() => void logout()} />
        <Action label="손상" disabled={busy} onPress={() => void inject('corrupt')} />
        <Action label="만료" disabled={busy} onPress={() => void inject('expired')} />
        <Action label="버전 변경" disabled={busy} onPress={() => void inject('unsupported')} />
      </Row>
    </>
  );
}

export function StudySpike() {
  const [userId, setUserId] = useState(owners[0]);
  const [mode, setMode] = useState<Mode>('free');
  return (
    <>
      <Row>
        {owners.map(owner => <Action key={owner} label={owner} active={owner === userId} onPress={() => setUserId(owner)} />)}
        {modes.map(item => <Action key={item} label={item} active={item === mode} onPress={() => setMode(item)} />)}
      </Row>
      <StudyScopeSpike key={userId + '/' + mode} userId={userId} mode={mode} />
    </>
  );
}
