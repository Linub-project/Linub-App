import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import { mockOrigin } from '../fixtures/mock';
import { Action, Result, Row } from '../SpikeControls';
import { contentType, imageExtension, multipartLimit, safeFilename, uploadIssue } from './policy';
import { purgeAbandonedTransfers } from './tempFiles';

type Picked = {
  uri: string;
  name: string;
  mime?: string;
  size?: number;
  pixels?: string;
  imageOnly: boolean;
  copied: boolean;
};

type UploadResult = { status: number; body: string };
let uploadSequence = 0;

function postUriForm(url: string, form: FormData, signal: AbortSignal): Promise<UploadResult> {
  const xhr = new XMLHttpRequest();
  const abort = () => xhr.abort();
  return new Promise<UploadResult>((resolve, reject) => {
    if (signal.aborted) {
      reject(new Error('cancelled'));
      return;
    }
    xhr.open('POST', url);
    xhr.timeout = 15000;
    xhr.onload = () => resolve({ status: xhr.status, body: xhr.responseText });
    xhr.onerror = () => reject(new Error('network or unreadable URI'));
    xhr.ontimeout = () => reject(new Error('timeout'));
    xhr.onabort = () => reject(new Error('cancelled'));
    signal.addEventListener('abort', abort);
    xhr.send(form);
  }).finally(() => signal.removeEventListener('abort', abort));
}

function isScopedCacheUri(uri: string) {
  return uri.startsWith(Paths.cache.uri.replace(/\/+$/, '') + '/');
}

function discard(asset?: Picked) {
  if (!asset?.copied || !isScopedCacheUri(asset.uri)) return;
  try {
    const file = new File(asset.uri);
    if (file.exists) file.delete();
  } catch {
    // The native picker can evict a cache copy before this screen closes.
  }
}

export function PickerSpike() {
  const [asset, setAsset] = useState<Picked>();
  const [status, setStatus] = useState('이미지 또는 파일 선택 대기');
  const [choosing, setChoosing] = useState(false);
  const [sending, setSending] = useState(false);
  const request = useRef<AbortController | undefined>(undefined);
  const current = useRef<Picked | undefined>(undefined);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      request.current?.abort();
      discard(current.current);
      current.current = undefined;
    };
  }, []);

  function replace(next?: Picked) {
    if (current.current?.uri !== next?.uri) discard(current.current);
    current.current = next;
    setAsset(next);
  }

  async function select(kind: 'image' | 'copy' | 'original') {
    setChoosing(true);
    try {
      let picked: Picked | undefined;
      if (kind === 'image') {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
        if (!result.canceled) {
          const item = result.assets[0];
          picked = {
            uri: item.uri, name: item.fileName ?? new File(item.uri).name, mime: item.mimeType, size: item.fileSize,
            pixels: item.width + ' × ' + item.height, imageOnly: true, copied: true,
          };
        }
      } else {
        const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: kind === 'copy' });
        if (!result.canceled) {
          const item = result.assets[0];
          picked = { uri: item.uri, name: item.name, mime: item.mimeType, size: item.size, imageOnly: false, copied: kind === 'copy' };
        }
      }
      if (!mounted.current) {
        discard(picked);
        return;
      }
      if (!picked) {
        setStatus('picker 취소');
        return;
      }
      if (picked.size === undefined && picked.uri.startsWith('file://')) picked.size = new File(picked.uri).size;
      replace(picked);
      setStatus(uploadIssue(picked, picked.imageOnly) ?? 'picker 선택 완료');
    } catch {
      if (mounted.current) setStatus('picker 접근 오류');
    } finally {
      if (mounted.current) setChoosing(false);
    }
  }

  async function send(scenario: 'normal' | 'slow' | 'network' | 'sdk') {
    if (!asset || request.current) return;
    const issue = uploadIssue(asset, asset.imageOnly);
    if (issue) {
      setStatus(issue);
      return;
    }
    let accessible = true;
    try {
      // Expo Go's document picker can return a file outside its FileSystem module scope.
      if (isScopedCacheUri(asset.uri)) accessible = new File(asset.uri).exists;
    } catch {
      accessible = false;
    }
    if (!accessible) {
      setStatus('file-unavailable · 읽기 불가');
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setSending(true);
    setStatus('multipart 전송 중');
    let staged: Directory | undefined;
    try {
      const form = new FormData();
      form.append('title', 'Linub P0-T');
      const field = asset.imageOnly ? 'image' : 'file';
      const name = safeFilename(asset.name, 'fixture.bin');
      const mime = contentType(asset.mime ?? null);
      const origin = scenario === 'network' ? 'http://127.0.0.1:1' : mockOrigin;
      const path = '/mock/upload/' + (asset.imageOnly ? 'image' : 'file') + (scenario === 'slow' ? '/slow' : '');
      let response: UploadResult;
      if (scenario === 'sdk') {
        purgeAbandonedTransfers();
        staged = new Directory(Paths.cache, 'linub-p0t-transfers', 'upload-' + ++uploadSequence);
        staged.create({ intermediates: true });
        const named = new File(staged, name);
        await new File(asset.uri).copy(named);
        const stagedMime = contentType(named.type);
        if (named.size !== asset.size || stagedMime !== mime) {
          if (mounted.current) setStatus('SDK File 사본 불일치 · ' + named.size + ' B · ' + (stagedMime || 'MIME 없음'));
          return;
        }
        form.append(field, named);
        const fetched = await fetch(origin + path, { method: 'POST', body: form, signal: controller.signal, redirect: 'error' });
        response = { status: fetched.status, body: await fetched.text() };
      } else {
        // SDK 58's global fetch expects a File/Blob. RN's XHR handles its URI-based multipart part.
        form.append(field, { uri: asset.uri, name, type: mime } as unknown as Blob);
        response = await postUriForm(origin + path, form, controller.signal);
      }
      const result = JSON.parse(response.body);
      if (controller.signal.aborted) throw new Error('cancelled');
      if (mounted.current) setStatus(response.status === 200
        ? 'HTTP 200 · ' + result.filename + ' (' + result.filenameEncoding + ') · ' + result.mime + ' · file ' + result.fileBytes + ' B · multipart ' + result.bodyBytes + ' B · boundary ' + result.boundary
        : 'HTTP ' + response.status + ' · ' + result.error);
    } catch {
      if (mounted.current) setStatus(controller.signal.aborted ? '업로드 취소' : '업로드 네트워크 또는 URI 접근 오류');
    } finally {
      if (staged?.exists) staged.delete();
      if (request.current === controller) request.current = undefined;
      if (mounted.current) setSending(false);
    }
  }

  const busy = choosing || sending;
  const previewMime = asset && contentType(asset.mime ?? null);

  return (
    <>
      <Row>
        <Action label="사진 선택" disabled={busy} onPress={() => void select('image')} />
        <Action label="파일 복사 선택" disabled={busy} onPress={() => void select('copy')} />
        <Action label="원본 URI 선택" disabled={busy} onPress={() => void select('original')} />
        <Action label="사라진 파일 모의" disabled={busy} onPress={() => replace({
          uri: new File(Paths.cache, 'p0t-missing-file.png').uri,
          name: '없는 파일.png', size: 72, mime: 'image/png', imageOnly: true, copied: false,
        })} />
      </Row>
      <Result testID="picker-status">{status}</Result>
      {asset && (
        <>
          <Result testID="picker-metadata">{asset.name} · {asset.mime ?? 'MIME 미확인'} · {asset.size ?? '크기 미확인'} B {asset.pixels ?? ''}{'\n'}{asset.uri}</Result>
          {previewMime && imageExtension(previewMime) && (
            <Image key={asset.uri} source={asset.uri} cachePolicy="none" style={styles.preview} contentFit="contain"
              onError={() => setStatus('미리보기 읽기 오류')} />
          )}
          <Row>
            <Action label="업로드" disabled={busy} onPress={() => void send('normal')} />
            <Action label="SDK File 업로드" disabled={busy} onPress={() => void send('sdk')} />
            <Action label="지연 업로드" disabled={busy} onPress={() => void send('slow')} />
            <Action label="네트워크 오류" disabled={busy} onPress={() => void send('network')} />
            <Action label="업로드 취소" disabled={!sending} onPress={() => request.current?.abort()} />
            <Action label="선택 지우기" disabled={busy} onPress={() => { replace(); setStatus('선택 지움'); }} />
          </Row>
        </>
      )}
      <Result>파일 상한 {multipartLimit} B · mock은 multipart 전체 상한도 검사합니다.</Result>
    </>
  );
}

const styles = StyleSheet.create({ preview: { height: 110, width: 160, backgroundColor: '#e5eaf1' } });
