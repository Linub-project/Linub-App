# Linub 앱 개발 로드맵과 검증

구현 착수는 분석과 설계 검토 이후다. 기능 ID는 [FEATURES](01-FEATURES.md), 서버 계약과 B/R-INT 항목은 [INTEGRATION](02-INTEGRATION.md), 런타임과 상태는 [ARCHITECTURE](03-ARCHITECTURE.md), 라우트·UI와 R-UX는 [DESIGN](04-DESIGN.md)에서 관리한다.

## 개발 단계 및 완료 조건

| 단계 | 목적과 선행 | 기능 ID / API ID | 수정 프로젝트·BE 필요 | 검증 및 완료 조건 | 차단과 다음 작업 |
| --- | --- | --- | --- | --- | --- |
| P0-L1 | 첫 작업. 저장소 비교, SDK·Node·npm·ADB와 로컬 HTTPS/격리 DB·메일·테스트 계정 확인. 구현 지시가 선행 | 공통 기반, F-APP-01, F-APP-05, F-DICT-06 검증 환경 | App/BE 개발 환경, 서비스 API 변경 없음 | Android emulator 또는 기기 연결, 로컬 fixture 스모크, 비밀 분리, API 계약 fixture와 증적. P0에서 운영 요청 제외 | Android 확인 후 P1·기술 스파이크 진행. iOS 환경 대기는 별도 기록 |
| P0-S1 | 인증과 권한 조기 보강 | F-APP-01–02, F-NOTE-01, F-DICT-05 / A-ADM-03, A-NOTE-02–03, A-DICT-01, A-DICT-06–07, A-AUTH-01–06 | 사용자 BE 변경으로 단건 알림 소유권 및 401/403 응답 보강 구현 | [정적 대조](02-INTEGRATION.md#기존-보안-재검증과-조기-보강) 완료. 실제 테스트 계정/DB에서 웹 인증과 소유권 회귀 대기 | 관리자 자격·상태, 사전 메모 매처, 기존 웹 토큰 용도·폐기는 별도 BE 범위. 공용 배포의 보안 게이트 유지 |
| P0-S2 | 비공개 저장 및 기존 웹 조회 전환 | F-MY-04, F-HELP-03–04, F-LEARN-03, F-COM-02 / A-FILE-01–03, A-MEDIA-01–04 | 사용자 BE 구현 확인. 이번 승인 범위에서 FE 이미지 조회만 변경 | 기존 예시 이관 생략. FE.1–FE.6 및 검증 증적은 [CHECKPOINT](CHECKPOINT.md#p0-s2-웹-비공개-이미지-연동) | 실제 격리 BE에서 권한·MIME·저장 위치 포함 통합 검증 대기. 앱 소비는 P4/P5에서 검증 |
| P0-T | 그래프·복구·보안 저장·파일·보호 이미지 기술 스파이크. P0-L1 이후 병행 | F-DICT-06, F-APP-05, F-LEARN-03, F-MY-04 / A-DICT-09, A-STUDY-01–03, A-FILE-01–02, A-MEDIA-01–02 | App, fixture 및 loopback 계약 | [기기 및 정적 시험 증적](CHECKPOINT.md#p0-t-네이티브-핵심-기술-검증), [재현 절차](#p0-t-실행과-후속-검증) | Android 실기기와 iOS, 실제 BE 통합 대기는 해당 후속 단계에서 관리. P1 착수는 별도 승인 |
| P1 | 공통 기반. P0-L1 이후 | F-HELP-06 및 전체 UI / API client·fixture 공통 | App, BE API 개발 없음 | Root Stack/JS Tabs·라이트 모드·typed routes, tokens/accessible UI, fetch/Query·오류 모델. typecheck/lint와 Android dev smoke | P2-A/P3 진입. mock의 성공은 BE 계약 통과에 포함하지 않음 |
| P2-B | 모바일 전용 인증. P0-S1의 공용 권한 기준과 격리 DB | F-APP-01, F-AUTH-01–03 / A-MOB-01–04, A-MAIL-01–02, A-USER-04 | BE 신규 API/모델, 웹 회귀만 | 회전 원자성·응답 유실·재사용·폐기·다중 기기·상태 및 쿠키 없는 signup, 기존 웹 쿠키 계약 회귀 | 세션 계약 fixture와 유효한 권한 보강 통과 후 회원 기능 통합 가능 |
| P2-A | 앱 인증·부팅·권한. P1, P2-B contract fixture 이후 로컬 개발 | F-APP-01, F-AUTH-01–03 / A-MOB-01–04, A-MAIL-01–02, A-USER-04 | App, BE 계약 P2-B | SecureStore와 설치 표식, me 복구·세대/캐시·로그아웃·오프라인, Android 앱 강제 종료 실기기 테스트 | P2-B/P0-S1 및 HTTPS 통합 통과 후 일반 회원 기능. iOS 확인은 출시 게이트로 추적 |
| P3 | 홈페이지·사전·검색·가이드. 공개 부분 P1 후, 메모/회원 UGC는 P2 이후 | F-HOME-01–02, F-DICT-01–06, F-SEARCH-01, F-HELP-01–02, F-HELP-05 / A-DICT-01–10, A-SEARCH-02, A-STAT-01, A-SAFE-09–10 | App, BE의 메모 보강 및 공개 UGC 계약 P5-S1 참조 | 본문·코드/표/폰트·목차/비교/트리·시각 그래프, 노드 이동·프레임/접근성. 비공개 사용자 캐시 구분 | 그래프 구현과 기본 화면 완료 후 P4. UGC 통합/기본 필터는 P5 완료 전 출시 차단 |
| P4-B | 학습 복구 계약과 모의 검증. P2-B·P0-T | F-APP-05, F-EXAM-04, F-LEARN-02 / A-STUDY-01–03, A-PROB-15, A-EXAM-08–13 | BE 신규 학습 API, 시험 계약 B-02 검증. 추가 변경은 재현 및 승인 후 | 자유 풀이 재조회 결과 ID/순서 동등, 소유권, 복습 조회에서 학습 증가 없음, 시간/만료/응답 유실 회귀 | P4-A에 정형 응답·시간 정책 제공. 결과 전용 API는 범위 제외 |
| P4-A | 시험·복습·시험지·진행 저장. P2-A, P3 콘텐츠 및 P4-B | F-EXAM-01–04, F-LEARN-01–03, F-MY-02–03, F-APP-05 / A-EXAM-01–02, A-EXAM-04–13, A-PROB-01–04, A-PROB-12–13, A-PROB-15, A-STUDY-01–03, A-FILE-02, A-USER-06, A-USER-08–09 | App, 학습·파일 BE는 P4-B/P0-S2 | Android 프로세스 종료 후 복구, 세션 데이터 일치, 제출 성공/유실/이중 탭, 기록으로 교체 및 뒤로가기, 파일 저장·공유, 웹 갱신 일치 | 결과 라우트가 없고 관련 query 갱신. 보호 다운로드 및 각 플랫폼 검증 실패는 해당 기능 출시 차단 |
| P5-S1 | 신고·차단·권한 조회와 운영 수단. P0-S1, P2-B | F-APP-03–04, F-OPS-01, F-NOTE-01 / A-SAFE-01–11, A-MOD-01–03, A-NOTE-02–03, A-COM-08, A-FILE-01 | BE 신규 API/모델, 관리자용 별도 운영 도구. 기존 FE 수정은 별도 승인 | 신고 접수~조치, 권한·감사·중복, 공개 및 모바일 viewer 정책, 기존 API 정상 호출 회귀, 검토 담당자 준비 | 운영 담당·정책·사용 가능한 처리 수단 없으면 커뮤니티 출시 차단. P5-A에 승인된 계약 전달 |
| P5-D | 계정 삭제. P0-S1/R-INT-07과 P2-B, 데이터 보존 정책 확인 | F-APP-02 / A-DEL-01–02, W-DEL-01–03, A-AUTH-05 | BE/별도 운영 URL, FE 수정은 별도 승인 | 재인증, 멱등, 모든 기기 세션 차단, 연결 데이터와 파일·백업 정책 증적, 앱 없는 웹 동선 | 보존·처리·운영 URL 확정과 검증 없으면 스토어 제출 차단. 앱 화면은 fixture로 병행 가능 |
| P5-A | 커뮤니티·알림·지원·계정·출제. P2-A, 파일 및 각 P5 계약 | F-COM-01–05, F-NOTE-01, F-MY-01, F-MY-04, F-CONTRIB-01–03, F-HELP-03–04, F-APP-02–04 / A-COM-01, A-COM-08, A-SAFE-01–11, A-DEL-01–02, A-SUP-01–02, A-USER-01–05, A-USER-07–08, A-PROB-05–06, A-PROB-08–11, A-NOTE-02–03, A-FILE-01, A-MEDIA-01–02 | App, 선행 BE 계약 통합 | 자격계정 심사, 사진/첨부 POST/PATCH, 동일 계정에서 삭제/차단 반영, 운영 처리 E2E와 고객지원·정책 링크, 앱-웹 호환성 | 모듈별 완료 증적 후 P6. 서버 정책 확정 전 실운영 연결 금지 |
| P6 | 최종 회귀·Staging 및 양 플랫폼 출시 준비. P3–P5 구현·검증 및 결정 등록 | 이전·신규 전 범위, F-EXAM-05·F-X-01–03의 제외 진입점 및 F-OPS-01 운영 | App/BE 배포 준비, FE 회귀만 | Android emulator 및 실기기와 iOS 실제 기기·서명 candidate, 전체 권한/API 회귀, 스토어 삭제·UGC 증적, 바이너리 origin/권한/manifest | 미확인 iOS 또는 인증·민감 파일·삭제·UGC 운영 실패는 해당 출시 차단. 승인 후에만 EAS Submit |

P0-L1·P0-T·P1의 독립 작업과 테스트용 기반은 착수 지시 후 진행할 수 있다. 범위가 정해진 BE 작업과 앱 작업은 위 하위 단계로 분리해서 지시할 수 있다. 선행 통합을 통과하기 전에는 일반 회원 기능의 실제 연동 완료를 기록하지 않는다.

## P0-T 실행과 후속 검증

Windows에서 `Linub-App`을 작업 디렉터리로 사용한다. ADB 경로는 Android SDK의 `platform-tools`를 사용한다. 한 터미널에서 `node scripts/p0t-server.mjs`를 실행하고, 다른 터미널에서 다음 순서로 Expo Go를 연다. `emulator-5554`는 `adb devices -l`에서 확인한 대상 ID로 바꾼다.

```powershell
adb -s emulator-5554 reverse tcp:8765 tcp:8765
$env:EXPO_PUBLIC_LINUB_SPIKES = '1'
npx.cmd --yes @expo/agent-cli dev --android --device emulator-5554 --localhost --detach --wait-ready
node --test scripts/p0t.test.mjs
```

1. 그래프에서 세 규모를 선택하고 `다시 측정`, 1초 이상 이동·핀치, 노드 탭과 초기화를 실행한다. HUD의 layout·CPU·first 및 프레임 p95와 표본 수를 각각 기록한다. P3에서 중급 Android 실기기의 목표를 다시 측정하고 실제 데이터가 확보되면 밀집 분포와 크기를 함께 확인한다.
2. 학습에서 `시작 → 답 변경 → 다음 문항 → 연속 8회`를 수행하고 홈 키로 전환한다. 보안에서 저장과 교체를 실행한 뒤 `adb -s emulator-5554 shell am force-stop host.exp.exponent`와 `adb -s emulator-5554 shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8081 host.exp.exponent`를 실행한다. 앱이 보이면 학습의 마지막 완료 revision과 SecureStore의 소유자/갱신 표시를 확인한다. 로그아웃 직전 저장 경합과 계정·모드 분리도 확인한다.
3. `node scripts/p0t-server.mjs --fixtures <임시폴더>`로 파일을 만들고 Android 다운로드 폴더에 복사한다. 선택 화면에서 사진, 사본, 원본 URI, 취소 및 두 용량 경계를 실행하고 mock이 받은 크기와 한글 파일명을 확인한다. 다운로드/비공개 화면에서 HTTP·MIME 오류, 지연 및 사용자 변경, 공개 이미지, 공유와 정리 상태를 확인한다.
4. P2는 Android 개발 빌드에서 앱 자체 SecureStore·설치 표시·백업 정책과 읽기/쓰기 오류를 검증한다. P3는 실기기의 그래프 프레임과 메모리, TalkBack/VoiceOver를 측정한다. P4/P5는 앱 빌드에서 문서 제공자, 사진 권한·HEIC, 파일명·공유 대상, 보호 이미지의 임시 파일 수명과 캐시 전환, 실제 BE의 권한 및 바인딩을 검증한다. iOS는 실기기/시뮬레이터에서 네이티브 동작과 재설치 및 Keychain까지 확인한 뒤 각 플랫폼 검증을 통과 처리한다.

## 테스트 전략

| 수준 | 테스트 내용 | 실행 기준 |
| --- | --- | --- |
| 순수 로직 | 정수 점수/정답률, 날짜·서울 요일, 경과 시간, 비교 큐 중복과 타입, 필터·페이지 계산, 요청 직렬화, 문제 단계 입력 | jest-expo 또는 SDK 호환 러너. FE의 대응 경우와 경계값 fixture 확인 |
| UI/컴포넌트 | Button busy/비활성, Input error는 라벨과 연결, Empty/Retry, 이미지 실패, PDF 진행, 탭/모달의 role·focus | RNTL로 사용자 관점의 상태 확인, 글자 확대·스크린리더는 실기기 확인. [Expo unit testing](https://docs.expo.dev/develop/unit-testing/), [React Native Testing Library](https://oss.callstack.com/react-native-testing-library/) |
| API·통합 | JSON·빈 본문·파일·인증 예외 adapter, 다중 query, serializer, multipart, refresh 회전·폐기·유실/동시/재사용, 탈퇴·운영 상태·차단 페이징, 선택/제출·알림 mutation 및 SQL 계정 구분 | MSW 등 설치를 전제하지 않고 요청 클라이언트 핸들러 및 격리 서버 fixture 사용. 비밀번호·토큰·첨부를 로그/스크린샷에서 제외. 운영 환경 호출 금지 |
| E2E | 회원가입·재로그인·삭제, 사전/검색/비교/메모/그래프, 시험 선택→강제 종료→중단·재개·제출→기록과 오답/PDF, 자유/복습 복구, 커뮤니티 신고·차단·운영 조치, 출제·심사, 문의·알림 | Android 에뮬레이터에서 Maestro 후보의 smoke 구축. iOS 실행 가능 환경은 별도 확인. 생명주기·OS 공유는 실기기에서 수동 보완. [Expo EAS E2E](https://docs.expo.dev/eas/workflows/examples/e2e-tests/) |
| 웹·앱 상태 일치 | 동일 격리 DB 계정에서 웹 변경 → 앱 갱신, 앱 변경 → 웹 갱신. 시험/북마크/메모/인증·심사/알림·PDF와 문의 | 서로 다른 역할과 계정 fixture를 준비하고 서버 상태, 사용자 표시, 권한 오류를 비교. BE 변경 도입 시 기존 FE 계약 회귀 포함 |
| 실패 상황 | 지연 응답·전송 도중 끊김, 중복 탭·응답 순서, 401/403, 4xx/5xx, 만료된 대상, 잘못된 URL, 스토리지 부족, 회전/백그라운드/강제 종료 | 개발 빌드에서 정해진 시나리오를 고정. 서버 mutation은 조회 후 복구, 실패 때 상태와 UX의 일관성 확인 |

### 플랫폼과 빌드 매트릭스

| 빌드 범위 | Android | iOS |
| --- | --- | --- |
| Expo Go | 기존 템플릿·기본 뷰/라우트·번들 모듈 smoke | 가능 시 SDK 호환·기초 UI smoke 증적. 검증 한계 유지 |
| Development Build | 에뮬레이터와 최소 1대 실기기. emulator 하나로 URI 권한/키보드/edge-to-edge를 판정하지 않음 | macOS 시뮬레이터 또는 서명된 기기 빌드 확보. 시뮬레이터는 쿠키/입력·레이아웃 예비, 사진·공유·딥링크 및 앱 재실행은 기기 |
| 서명 Preview/Release | 실제 앱 ID와 HTTPS, SecureStore·삭제/재설치, Android 시스템 Back/공유/Files, 업로드·권한·업데이트 후 세션 | EAS 빌드와 TestFlight/기기 설치 후 시스템 브라우저 링크, Universal Links, 화면 스와이프·키보드·Photo Picker·저장/공유, VoiceOver·Dynamic Type와 앱 재시작·재설치 보안 저장 |

양쪽에서 확인할 우선 시나리오는 모바일 세션과 SecureStore(HTTPS, 콜드 스타트, 만료·계정 전환·재설치/백업), form-data POST/PATCH와 HEIC/content URI, PDF/UTF-8 파일명·공유, 답안 서버 재동기화, 약관 화면과 큰 글자, 톡백/VoiceOver 탐색이다. iOS 실기기/시뮬레이터가 제공되기 전에는 iOS 항목을 대기 또는 차단으로 둔다. EAS 빌드가 성공해도 기기 동작 검증을 별도로 기록한다.

### 완료 기록 양식

`기능 ID | 코드 상태 | Android Go | Android dev | Android release | iOS Go | iOS dev | iOS release | 기준 버전·기기/OS | 증적 | 이슈/담당`

코드 상태는 `대기/구현 중/구현 완료/차단/범위 제외`, 각 플랫폼·빌드 상태는 `미실행/통과/실패/차단/해당 없음`으로 기록한다. 기능 코드가 완료라도 필수 플랫폼·빌드가 미실행이면 출시 검증은 진행 중이다. Android 에뮬레이터, Android 실기기, iOS simulator와 iOS 실기기 증적은 기기/OS 열에서 각각 식별한다.

## 사용자 검토 사항

1. **인증 정책** B-01의 토큰 수명 제안, 다중 기기 최대 세션 수, 장기 비활성 사용자 재활성 및 웹 토큰 용도 전환의 기존 로그인 영향 승인.
2. **회원탈퇴 정책** B-05의 데이터별 삭제·익명화·보존 범위, 기간과 근거, 처리 SLA 및 사용자 공지, 백업 복구 기조, 이메일 재가입 및 독립 외부 삭제 URL/운영 책임 확정.
3. **커뮤니티 운영** 신고 분류·긴급/일반 처리 시간, 운영자와 감사 로그 보존, 제재/이의 절차, 기존 웹과의 차단 효력 및 전역 콘텐츠 조치·사용자 제한의 적용 정책. 기존 관리자 웹 변경 필요 시 별도 승인.
4. **민감 파일** 기존 예시 파일 이관 생략은 확정했다. 실제 배포 전 격리 환경에서 보호 이미지 권한·응답과 공개 루트 분리를 확인한다. 이후 운영 데이터의 전환은 별도 범위로 검토한다.
5. **시험** B-02는 격리 검증에서 재현될 때만 추가 계약을 검토한다. 목표 학습 복구/서버 스냅숏 만료 정책 및 만료/삭제된 문항 처리에서 사용자의 선택 범위를 확인한다.
6. **배포 및 플랫폼 자원** EAS owner/서명, 스테이징·Production HTTPS origin·링크 도메인, iOS 기기와 검증 담당, 스토어 메타데이터 및 운영 연락처를 지정한다.

## 배포 준비 기준

각 이전 ID가 코드·테스트·양 플랫폼 출시 상태를 갖고, P0 위험의 대응과 승인 기록을 남긴다. Preview와 프로덕션 공개 환경 변수를 대조하고 앱 ID·버전·서명, 스토어 메타데이터·권한 문구·개인정보 및 고객지원/계정 삭제 링크를 확인한다. 정책은 출시 시점의 스토어 문서를 다시 확인한다. 서버 데이터 일관성과 롤백 경로, 기능 차단 시 안전한 화면 상태, Git/lock 재현 가능성 및 아티팩트와 릴리스 노트를 확인한 뒤 배포를 요청한다. [EAS Build 설정](https://docs.expo.dev/build/eas-json/)
### 승인과 출시 상태의 구분

이번 문서 보완은 설계 완료를 의미한다. 실제 첫 작업 단위는 P0-L1이다. 구현 지시 후 P0-S1·P0-S2 보안 보강과 P0-T 스파이크를 해당 프로젝트 승인 범위에서 병행할 수 있다. iOS 환경 미확보는 공통 코드와 Android 개발을 차단하지 않으며, iOS 필수 시험 미실행 상태에서는 iOS 출시에 대한 승인을 보류한다. 테스트 증적에는 제시된 설계와 실제 구현의 차이, 승인 필요 변경, 테스트 환경/기기/빌드 종류를 남긴다.
