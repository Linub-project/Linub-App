import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';

import { fixtureHeaders, type FixtureAccount } from '../fixtures/mock';
import { Action, Result, Row } from '../SpikeControls';
import { tempScope, transferError, type TempFile } from './tempFiles';

type Scenario = 'pdf' | 'image' | 'text' | 'slow' | 'missing' | 'payload' | 'unauthorized';
type Download = TempFile & { id: number };

export function DownloadSpike() {
  const [owner, setOwner] = useState<FixtureAccount>('fixture-a');
  return (
    <>
      <Row>
        <Action label="fixture-a" active={owner === 'fixture-a'} onPress={() => setOwner('fixture-a')} />
        <Action label="fixture-b" active={owner === 'fixture-b'} onPress={() => setOwner('fixture-b')} />
      </Row>
      <DownloadScope key={owner} owner={owner} />
    </>
  );
}

function DownloadScope({ owner }: { owner: FixtureAccount }) {
  const [status, setStatus] = useState('다운로드 대기');
  const [downloads, setDownloads] = useState<Download[]>([]);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const scope = useRef<ReturnType<typeof tempScope> | undefined>(undefined);
  const request = useRef<AbortController | undefined>(undefined);
  const nextId = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    const transfer = tempScope('download', owner);
    scope.current = transfer;
    return () => {
      mounted.current = false;
      request.current?.abort();
      transfer.dispose();
    };
  }, [owner]);

  async function download(scenario: Scenario) {
    const transfer = scope.current;
    if (!transfer || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setStatus('다운로드 중');
    const pdf = scenario === 'pdf' || scenario === 'slow';
    const id = { pdf: 1, image: 2, text: 1, slow: 3, missing: 4, payload: 5, unauthorized: 1 }[scenario];
    const path = pdf ? '/api/v1/exam-pdfs/' + id + '/file/download' : '/api/v1/posts/' + id + '/file/download?path=p0t-fixture';
    try {
      const result = await transfer.save({
        path, kind: pdf ? 'pdf' : scenario === 'image' ? 'attachment-image' : 'text',
        headers: scenario === 'unauthorized' ? undefined : fixtureHeaders(owner), signal: controller.signal,
      });
      if (!mounted.current || controller.signal.aborted) {
        transfer.remove(result);
        return;
      }
      const entry = { ...result, id: ++nextId.current };
      setDownloads(previous => [...previous, entry]);
      setStatus('저장 완료 · ' + result.file.name + ' · ' + result.bytes + ' B');
    } catch (error) {
      if (mounted.current) setStatus(transferError(error, controller.signal.aborted));
    } finally {
      request.current = undefined;
      if (mounted.current) {
        setBusy(false);
        setCount(transfer.pendingFiles());
      }
    }
  }

  async function share(entry: Download) {
    setBusy(true);
    try {
      if (!entry.file.exists) throw new Error('file removed');
      if (!await Sharing.isAvailableAsync()) {
        setStatus('시스템 공유 사용 불가');
        return;
      }
      await Sharing.shareAsync(entry.file.uri, { mimeType: entry.mime, dialogTitle: 'Linub P0-T' });
      if (mounted.current) setStatus('시스템 공유 시트 반환');
    } catch {
      if (mounted.current) setStatus('공유 오류');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  async function preview(entry: Download) {
    setBusy(true);
    try {
      const options = { mimeType: entry.mime };
      if (!await entry.file.canPreview(options)) {
        if (mounted.current) setStatus('PDF 열기 대상 없음 · 시스템 공유 가능');
        return;
      }
      await entry.file.preview({ ...options, title: 'Linub P0-T' });
      if (mounted.current) setStatus('PDF 미리보기로 전달');
    } catch {
      if (mounted.current) setStatus('미리보기 오류 · 시스템 공유 가능');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  function clear() {
    for (const entry of downloads) scope.current?.remove(entry);
    setDownloads([]);
    setCount(scope.current?.pendingFiles() ?? 0);
    setStatus('임시 파일 정리');
  }

  return (
    <>
      <Row>
        {(['pdf', 'image', 'text', 'slow', 'missing', 'payload', 'unauthorized'] as const).map(item =>
          <Action key={item} label={item} disabled={busy} onPress={() => void download(item)} />
        )}
        <Action label="다운로드 취소" disabled={!busy} onPress={() => request.current?.abort()} />
        <Action label="임시 파일 삭제" disabled={busy} onPress={clear} />
      </Row>
      <Result testID="download-status">{status} · 임시 폴더 {count}</Result>
      {downloads.map(entry => (
        <Row key={entry.id}>
          <Result>{entry.id}. {entry.file.name} · {entry.bytes} B</Result>
          {entry.mime === 'application/pdf' && <Action label={'PDF 열기 ' + entry.id} disabled={busy} onPress={() => void preview(entry)} />}
          <Action label={'공유 ' + entry.id} disabled={busy} onPress={() => void share(entry)} />
        </Row>
      ))}
    </>
  );
}
