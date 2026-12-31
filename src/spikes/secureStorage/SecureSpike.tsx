import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Action, Result, Row } from '../SpikeControls';
import { readRecord, type RefreshRecord } from './record';

const key = 'linub.p0t.refresh-fixture.v1';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
type StoreAction = 'read' | 'write' | 'replace' | 'delete' | 'switch' | 'invalid' | 'error';

export function SecureSpike() {
  const [status, setStatus] = useState('저장소 확인 중');
  const [busy, setBusy] = useState(true);
  const running = useRef(false);

  const run = useCallback(async (action: StoreAction) => {
    if (running.current) return;
    running.current = true;
    try {
      if (!await SecureStore.isAvailableAsync()) {
        setStatus('unavailable');
        return;
      }
      const read = async () => {
        if (action === 'error') throw new Error('fixture adapter error');
        return readRecord(await SecureStore.getItemAsync(key, options));
      };
      const previous = await read();
      if (action === 'delete' || action === 'switch') await SecureStore.deleteItemAsync(key, options);
      if (action === 'invalid') await SecureStore.setItemAsync(key, '{broken', options);
      if (action === 'write' || action === 'replace' || action === 'switch') {
        const owner = action === 'switch'
          ? previous.status === 'ready' && previous.record.owner === 'fixture-b' ? 'fixture-a' : 'fixture-b'
          : previous.status === 'ready' ? previous.record.owner : 'fixture-a';
        const replacement = action === 'replace';
        const record: RefreshRecord = {
          version: 1, owner, refreshPending: replacement,
          refreshCredential: 'p0t-synthetic-' + owner + (replacement ? '-next' : '-initial'),
        };
        await SecureStore.setItemAsync(key, JSON.stringify(record), options);
        const verified = await read();
        if (verified.status !== 'ready' || verified.record.refreshCredential !== record.refreshCredential ||
          verified.record.refreshPending !== record.refreshPending || verified.record.owner !== owner) {
          setStatus('값 확인 실패');
          return;
        }
      }
      const result = await read();
      setStatus(result.status === 'ready'
        ? action + ' · ready · ' + result.record.owner + ' · 갱신 표시 ' + (result.record.refreshPending ? '있음' : '없음')
        : action + ' · ' + result.status);
    } catch {
      setStatus(action === 'error' ? 'storage-error · fixture' : 'storage-error · native');
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => { void run('read'); });
    return () => cancelAnimationFrame(frame);
  }, [run]);

  function invoke(action: StoreAction) {
    setBusy(true);
    void run(action);
  }

  return (
    <>
      <Result testID="secure-status">{status}</Result>
      <Row>
        <Action label="저장" disabled={busy} onPress={() => invoke('write')} />
        <Action label="읽기" disabled={busy} onPress={() => invoke('read')} />
        <Action label="교체" disabled={busy} onPress={() => invoke('replace')} />
        <Action label="사용자 전환" disabled={busy} onPress={() => invoke('switch')} />
        <Action label="삭제" disabled={busy} onPress={() => invoke('delete')} />
        <Action label="잘못된 레코드" disabled={busy} onPress={() => invoke('invalid')} />
        <Action label="오류 모의" disabled={busy} onPress={() => invoke('error')} />
      </Row>
    </>
  );
}
