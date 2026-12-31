import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { fixtureHeaders, mockOrigin, publicImageUrl, type FixtureAccount } from '../fixtures/mock';
import { Action, Result, Row } from '../SpikeControls';
import { tempScope, transferError, type TempFile } from '../fileTransfer/tempFiles';

type Scenario = 'protected' | 'POST' | '401' | '403' | '404' | 'MIME' | 'bytes' | 'slow' | 'public';
const scenarios: Scenario[] = ['protected', 'POST', '401', '403', '404', 'MIME', 'bytes', 'slow', 'public'];

function path(scenario: Scenario) {
  const ids = { protected: 1, '401': 1, '403': 3, '404': 4, MIME: 2, slow: 5, bytes: 6 };
  if (scenario === 'POST') return '/api/v1/supports/p0t-fixture/image';
  if (scenario === 'public') return '/images/spike.png';
  return '/api/v1/media/private/certification/' + ids[scenario];
}

export function PrivateImageSpike() {
  const [owner, setOwner] = useState<FixtureAccount>('fixture-a');
  const [strategy, setStrategy] = useState<'file' | 'header'>('file');
  const [scenario, setScenario] = useState<Scenario>('protected');
  const [attempt, setAttempt] = useState(0);
  const key = [owner, strategy, scenario, attempt].join('/');

  return (
    <>
      <Row>
        <Action label="fixture-a" active={owner === 'fixture-a'} onPress={() => setOwner('fixture-a')} />
        <Action label="fixture-b" active={owner === 'fixture-b'} onPress={() => setOwner('fixture-b')} />
        <Action label="임시 파일" active={strategy === 'file'} onPress={() => setStrategy('file')} />
        <Action label="GET 헤더" active={strategy === 'header'} onPress={() => setStrategy('header')} />
        <Action label="같은 항목 재요청" onPress={() => setAttempt(value => value + 1)} />
      </Row>
      <Row>
        {scenarios.map(item => <Action key={item} label={item} active={scenario === item} onPress={() => setScenario(item)} />)}
      </Row>
      {scenario === 'public' || strategy === 'header'
        ? <HeaderImage key={key} recyclingKey={key} owner={owner} scenario={scenario} />
        : <TemporaryImage key={key} recyclingKey={key} owner={owner} scenario={scenario} />}
    </>
  );
}

type ImageProps = { owner: FixtureAccount; scenario: Scenario; recyclingKey: string };

function HeaderImage({ recyclingKey, owner, scenario }: ImageProps) {
  const [status, setStatus] = useState('이미지 로딩');
  const [disk, setDisk] = useState('확인 대기');
  const isPublic = scenario === 'public';
  const uri = isPublic ? publicImageUrl : mockOrigin + path(scenario);
  const supported = scenario !== 'POST';
  return (
    <>
      <Result testID="private-status">{supported ? status + (isPublic ? '' : ' · 디스크 키 ' + disk) : 'GET 이미지 source에서 POST 본문 전송 불가'}</Result>
      {supported && (
        <Image
          source={{ uri, headers: isPublic || scenario === '401' ? undefined : fixtureHeaders(owner) }}
          cachePolicy={isPublic ? 'memory-disk' : 'none'}
          recyclingKey={recyclingKey}
          transition={0}
          style={styles.image}
          contentFit="contain"
          testID="private-preview"
          onLoad={event => {
            setStatus((isPublic ? '공개' : 'GET 헤더') + ' 표시 · cacheType ' + event.cacheType);
            if (!isPublic) void Image.getCachePathAsync(uri).then(
              cachePath => setDisk(cachePath ? '있음' : '없음'),
              () => setDisk('조회 실패'),
            );
          }}
          onError={() => setStatus('GET 이미지 오류 · 상태/MIME 미노출')}
        />
      )}
    </>
  );
}

function TemporaryImage({ recyclingKey, owner, scenario }: ImageProps) {
  const [asset, setAsset] = useState<TempFile>();
  const [status, setStatus] = useState('인증 응답 로딩');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const transfer = tempScope('media', owner);
    void transfer.save({
      path: path(scenario),
      kind: 'private-image',
      signal: controller.signal,
      headers: scenario === 'POST' ? { 'Content-Type': 'application/json' } : scenario === '401' ? undefined : fixtureHeaders(owner),
      body: scenario === 'POST' ? JSON.stringify({ password: 'p0t-synthetic-inquiry' }) : undefined,
    }).then(
      result => {
        if (!active) {
          transfer.remove(result);
          return;
        }
        setAsset(result);
        setStatus('파일 검증 완료 · ' + result.bytes + ' B');
      },
      error => { if (active) setStatus(transferError(error, controller.signal.aborted) + ' · 임시 폴더 ' + transfer.pendingFiles()); },
    );
    return () => {
      active = false;
      controller.abort();
      transfer.dispose();
    };
  }, [owner, scenario]);

  return (
    <>
      <Result testID="private-status">{status}</Result>
      {asset && (
        <Image
          source={{ uri: asset.file.uri }}
          recyclingKey={recyclingKey}
          cachePolicy="none"
          transition={0}
          style={styles.image}
          contentFit="contain"
          testID="private-preview"
          onLoad={event => setStatus('임시 파일 표시 · ' + asset.mime + ' · ' + asset.bytes + ' B · cacheType ' + event.cacheType)}
          onError={() => setStatus('로컬 이미지 표시 오류')}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  image: { width: 200, height: 125, backgroundColor: '#e5eaf1' },
});
