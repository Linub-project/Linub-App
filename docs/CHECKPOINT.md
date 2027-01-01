# Linub 앱 분석 체크포인트

전체 분석 상태 **COMPLETED**  
마지막 갱신 2026-12-31T05:25:39.702Z

## 작업 기준

Linub의 웹 사용자 기능과 서버 계약을 정적 소스에서 대조하고, Expo 네이티브 앱 개발 설계를 한국어로 작성했다. 요청 §1–13과 세 저장소의 기준 커밋을 적용했다. 이번 변경 허용 범위는 Linub-App/docs의 지정 Markdown 7개다. 실제 앱 구현, 운영 호출, 의존성 변경과 커밋은 후속 작업 범위다.

| 프로젝트 | 브랜치 | 시작 및 종료 HEAD | 시작 작업 트리 | 종료 작업 트리 | 분석 |
| --- | --- | --- | --- | --- | --- |
| Linub-App | master | `c8df767afad7fcb0c720c5177c6e63a8b939a39a` | 깨끗함 | 지정 docs 7개 추가 | COMPLETED |
| Linub-FE | feat/admin | `3c3bae8d9bf2dc764882b0209239002b3322679c` | 깨끗함 | 깨끗함 | COMPLETED |
| Linub-BE | feat/admin | `069558f66428c0ae62e5f55c7f9c76a1a1184e04` | 깨끗함 | 깨끗함 | COMPLETED |

세 저장소는 `C:/junsu/spacework/Linub/` 아래에 있다. 시작 시 앱 루트에 AGENTS.md가 있었고 docs는 없었다. 루트 지침의 관리 블록을 유지했다.

## 단계와 검증 상태

| 단계 | 상태 | 산출물 및 확인 |
| --- | --- | --- |
| 1 접근·상태 | COMPLETED | 실제 경로 및 Git 확인 |
| 2 초기 앱 환경 | COMPLETED | `package.json`, lock 및 설치본, `app.json`, `tsconfig.json`, Router 예제, AGENTS. [ARCHITECTURE](03-ARCHITECTURE.md#코드-기준점) |
| 3 FE 라우팅과 사용자 기능 | COMPLETED | `RouterList.jsx`, `main.jsx`, layouts·pages·components·contexts·apis·constants·styles. 관리자/Lab은 분리 범위와 진입점 조사 완료 |
| 4 BE 구성과 API | COMPLETED | `build.gradle`, `application.properties`, Controller의 소스 매핑, Flow·Service·DTO·Security·스케줄 및 이벤트 추적. REST 매핑 108개와 리소스/소켓 3개 |
| 5–6 FE/BE 대조·범위 판정 | COMPLETED | [FEATURES](01-FEATURES.md), [INTEGRATION](02-INTEGRATION.md)의 함수/경로/권한 대조 |
| 7–8 네이티브 호환성과 기술 선정 | COMPLETED | [INTEGRATION](02-INTEGRATION.md#신규-api-및-기존-api-보강-설계), [ARCHITECTURE](03-ARCHITECTURE.md#기술-스택-선정) |
| 9–10 아키텍처·디자인·라우트 | COMPLETED | [ARCHITECTURE](03-ARCHITECTURE.md), [DESIGN](04-DESIGN.md) |
| 11–12 로드맵·지침 | COMPLETED | [ROADMAP](05-ROADMAP.md), [AGENTS 초안](AGENTS-DRAFT.md) |
| 13–14 교차 검증 | COMPLETED | 35개 웹 path 선언, 42개 기능 행, 108 REST 및 3 기타 매핑, 128 DTO 경로, 문서 링크·ID·중복 점검. 문서의 범위·계약 기준은 각 담당 파일 |
| 15–16 작업 경계와 최종 보고 | COMPLETED | 세 HEAD·staging·tracked 변경 확인, 앱의 문서 7개만 추가, FE/BE 작업 트리 깨끗함 |

핵심 검증은 웹 라우트–앱 매핑–로드맵의 완결성, FE 소스 경로·BE DTO/Controller 매핑의 존재, ID 범위와 상대 링크 해소다. 앱에 이미 설치된 TypeScript로 `tsc --noEmit --incremental false`를 실행해 초기 코드의 타입 검사가 통과했다. Expo Agent CLI/ESLint는 앱 로컬 설치에서 확인되지 않아 설치를 요구하는 lint 절차는 실행하지 않았다. 실제 기기·릴리스 빌드·API 요청은 수행하지 않았다.

## 열린 검증과 재개

| 항목 | 상태 | 재개 시 확인 |
| --- | --- | --- |
| 양 플랫폼 인증 쿠키와 세션, 파일/시험 상태 | NOT_STARTED | [ROADMAP](05-ROADMAP.md#플랫폼과-빌드-매트릭스), [INTEGRATION](02-INTEGRATION.md)의 R-INT 항목. HTTPS 격리 환경 확보 후 검증 |
| iOS 실제 실행 | BLOCKED | 현재 Windows 환경에서 iOS 기기/시뮬레이터 증적 없음. 검증 환경 또는 기기 제공 필요 |
| 운영 정책 및 사용자 승인 | NOT_STARTED | [사용자 검토 사항](05-ROADMAP.md#사용자-검토-사항)과 B-01–06. 기존 코드 및 서버 변경은 승인된 범위에서 수행 |
| 앱 개발 | NOT_STARTED | 분석 검토와 사용자의 별도 착수 지시 후 P0에서 시작 |

재개할 때 이 파일과 담당 설계를 읽고 세 저장소 HEAD·작업 트리를 위 기준과 비교한다. 변경된 소스는 담당 기능·API ID만 재검증하고 실제 문서 내용과 상태를 대조한다. 사용자가 수정한 기존 문서는 유지한다.
## 후속 작업 · 최종 설계 확정

상태 **COMPLETED** · 시작 2026-12-31T05:44:35.649Z

세 저장소의 HEAD와 작업 트리를 위 완료 이력과 대조했다. BE/FE는 변경 없음, App은 같은 HEAD에서 기존 docs 7개가 미추적 상태이며 루트 AGENTS.md는 추적본과 일치한다. 허용 범위는 지정 문서 7개와 루트 AGENTS.md다. Expo 관리 블록은 보존한다.

승인 결정 12개는 아래 점검 기록과 최종 검증 표를 통해 담당 문서로 이어진다. 앱 구현·실행 및 서버 호출은 이번 작업 범위 밖이다.
### 점검 기록 · 기능과 인벤토리

갱신 2026-12-31T05:46:24.602Z. 동일 이름 비교 DTO 두 파일의 패키지·Controller·Service·FE 호출 분리를 확인했고 북마크 상세의 실제 필드와 렌더링을 대조해 [FEATURES](01-FEATURES.md), [INTEGRATION](02-INTEGRATION.md)을 수정했다. 132개 선언 DTO 행의 경로·필드를 기계 비교했으며 잘못 중복 지정한 비교 DTO 한 행을 정정했다. 초기 신규 기능 ID와 운영 ID를 등록했다. 다음은 보안 소스 근거와 신규 인증 계약을 기록하는 단계다.
### 점검 기록 · 인증과 보안

갱신 2026-12-31T05:47:48.737Z. [INTEGRATION](02-INTEGRATION.md#b-01-모바일-인증-계약)에 웹과 독립인 A-MOB-01–04 및 회전·폐기 모델, [조기 보강](02-INTEGRATION.md#기존-보안-재검증과-조기-보강)에 관리자·알림·민감 파일·메모·기존 토큰 용도/상태 문제를 기록했다. 신규 인증 및 기존 보안은 정적 소스까지만 확인했다. 다음은 삭제 정책과 커뮤니티 안전 계약, 학습 복구 API다.
### 점검 기록 · 삭제와 커뮤니티 안전, 학습 연동

갱신 2026-12-31T05:49:07.875Z. [INTEGRATION](02-INTEGRATION.md#신규-api-및-기존-api-보강-설계)에 계정 삭제와 보존 정책, 신고·차단 및 운영 접근, 읽기 전용 학습 복구 계약을 추가했다. Apple과 Google Play의 공식 계정 삭제·UGC 문서를 확인했다. `ProblemWrongViewFlow.review`의 학습 카운트 변경을 확인해 A-STUDY-03을 분리했다. 중대한 기존 보안 문제의 운영 노출 확인 및 구현은 미실행이다. 다음은 앱 인증 상태·로컬 복구·그래프·환경과 화면 설계 확정이다.
### 점검 기록 · 앱 기술 설계

갱신 2026-12-31T05:50:27.338Z. [ARCHITECTURE](03-ARCHITECTURE.md)에 승인 스택, 모바일 인증 상태 전이, 학습 메타데이터 저장·복구, SVG+d3-force 네이티브 그래프와 로컬→스테이징 환경을 반영했다. Expo SDK 58 공식 자료 및 설치된 bundled 모듈을 대조했다. 실제 라이브러리 설치, 디바이스 성능과 iOS 검증은 개발 작업으로 남겼다. 다음은 확정 화면 구성·라우트와 단계별 승인/검증 규칙이다.
### 점검 기록 · UI 확정

갱신 2026-12-31T05:50:59.732Z. [DESIGN](04-DESIGN.md#확정-테마-및-신규-사용자-흐름)에 라이트 테마, 5탭, 계정 삭제·신고·차단·진행 복구, 모의 제출 기록 복귀를 반영했다. Pretendard·JetBrains Mono의 공식 라이선스 확인과 플랫폼 검증 조건을 기록했다. 다음은 P0–P6를 세분화하고 루트 AGENTS.md에 정식 지침을 통합하는 작업이다.
### 점검 기록 · 로드맵과 정식 지침

갱신 2026-12-31T05:53:16.494Z. P0–P6와 BE/App 하위 작업 및 출시 차단 기준을 [ROADMAP](05-ROADMAP.md)에 반영했다. 루트 Expo 지침 바이트 접두부를 유지하고 관리 블록 밖에 [Linub 개발 지침](../AGENTS.md#linub-프로젝트-지침)을 추가했다. 기존 초안을 이전 턴 작성본과 비교해 동일함을 확인하고 루트 지침 참조로 정리했다. 현재는 문서 ID·링크·API 인벤토리와 변경 경계 종료 검증 단계다.
### 최종 검증 및 재개 지점

후속 설계 상태 **COMPLETED** · 마지막 갱신 2026-12-31T05:54:42.658Z

| 작업 단위 | 상태 | 기준 및 증적 |
| --- | --- | --- |
| 기준선·기존 문서·FE/BE 변경 여부 | COMPLETED | 세 HEAD와 작업 트리 대조. 기존 Expo 지침 및 초안을 이전 작성본과 비교 |
| 잔여 정합성 검증 | COMPLETED | 비교 DTO, 북마크 상세, A-PROB-15 집계 동작, 108개 REST 및 132개 DTO 대조 |
| 인증과 보안 | COMPLETED | [모바일 인증](02-INTEGRATION.md#b-01-모바일-인증-계약), [조기 보강](02-INTEGRATION.md#기존-보안-재검증과-조기-보강). 운영 노출 및 실데이터 검증은 미수행 |
| 삭제·신고·차단 | COMPLETED | [신규 계약](02-INTEGRATION.md#신규-api-및-기존-api-보강-설계), 공식 정책 및 운영 수단, 확인 필요 정책 기록 |
| 스택·복구·그래프·환경 | COMPLETED | [ARCHITECTURE](03-ARCHITECTURE.md), SVG/d3 선택과 후속 역량 검증 |
| UI·로드맵·지침 | COMPLETED | [DESIGN](04-DESIGN.md), [ROADMAP](05-ROADMAP.md), [AGENTS](../AGENTS.md#linub-프로젝트-지침) |
| 변경 범위·참조 | COMPLETED | App 문서 8개 범위. 48개 기능·운영 ID, 기존 매핑 111개, 신규 API 25개와 독립 브라우저 3개. 로컬 링크/ID, 동일 장문 라인과 Expo 블록 원문 보존 확인 |
| 실제 개발·릴리스 | NOT_STARTED | 사용자 별도 구현 지시, 첫 단계 P0-L1. iOS 실제 검증은 환경 제공 전 BLOCKED |

승인 결정 §3.1–3.2와 §3.10–3.12는 [ARCHITECTURE](03-ARCHITECTURE.md), §3.3과 §3.7–3.9는 [INTEGRATION](02-INTEGRATION.md), §3.4–3.6은 [DESIGN](04-DESIGN.md)에 기록했다. [FEATURES](01-FEATURES.md)와 [ROADMAP](05-ROADMAP.md)의 ID는 이를 연결한다. 미해결 정책은 [사용자 검토 사항](05-ROADMAP.md#사용자-검토-사항)을 따르고, 선택과 구현 상태를 혼동하지 않는다.

종료 기준선은 위 이전 분석 표의 HEAD와 동일하다. Linub-App은 루트 AGENTS.md 및 기존 지정 docs 7개가 변경 범위이고, 기존 docs 7개의 미추적 상태는 유지했다. Linub-FE와 Linub-BE는 작업 트리가 깨끗하다. 기존 설치본의 TypeScript noEmit 검사는 통과했다. 실행 빌드·lint 설치·운영 요청·Android/iOS 기기 검증은 이번 변경에서 수행하지 않았다. 최초 재개점은 P0-L1의 SDK·ADB·격리 BE/DB·메일·테스트 계정 확인이다.
## P0-S2 웹 비공개 이미지 연동

상태 **COMPLETED (FE)** · 실제 BE 통합 검증 대기

이번 지시의 범위는 Linub-FE의 비공개 이미지 API·표시·검증과 Linub-App의 지정 문서 4개다. Linub-BE는 읽기 전용으로 참조한다. 데이터 마이그레이션은 생략한다.

| 저장소 | 시작 HEAD / 브랜치 | 시작 작업 트리 |
| --- | --- | --- |
| Linub-FE | `3c3bae8d9bf2dc764882b0209239002b3322679c` / feat/admin | 깨끗함 |
| Linub-BE | `dea5dda14c1c8cc7f67c64dba1739c4df906303f` / feat/pdf | 깨끗함. 사용자 P0-S1/P0-S2 변경 포함 |
| Linub-App | `c8df767afad7fcb0c720c5177c6e63a8b939a39a` / master | 선행 루트 AGENTS.md 변경·미추적 docs 7개 |

**P0-S2-FE.1 COMPLETED.** `PrivateImageController`, `PrivateImageViewFlow`, `PrivateImageResponse`, `ImageService`, `FileUtil`, `WebConfig`, `SecurityConfig`와 FE 이미지 렌더링·URL 생성·첨부 미리보기를 확인했다. 실제 교체는 사용자 자격 인증 내역·관리자 자격 심사·관리자 문의 상세 3곳이다. 비회원 문의 상세에는 첨부 렌더링이 없고 출제 요청은 public 분류다. 다음은 P0-S2-FE.2의 API 함수 4개다.
- **P0-S2-FE.2 COMPLETED** · 2026-12-31T12:43:44.887Z · `certification.js`, `problemRequest.js`, `support.js`, `admin.js`에 실제 계약의 Blob API를 추가했다. 다음은 공통 이미지 렌더러의 URL 재사용과 요청·인증 수명 관리다.
- **P0-S2-FE.3 COMPLETED** · 2026-12-31T12:44:04.579Z · `PrivateImage`의 Blob URL 수명, 로딩·기존 fallback, 인증 전환·취소 및 공통 확대 UI 재사용 구현 완료. 기존 스타일 파일 변경 없음. 다음은 3개 사용자 화면 연결이다.
- **P0-S2-FE.4 COMPLETED** · 2026-12-31T12:44:46.599Z · 사용자 자격 인증, 관리자 자격 인증과 관리자 문의의 기존 렌더링을 교체했다. 세 곳의 width·height 전달과 주변 요소, 확대 모달 및 공개 이미지 스타일은 유지했다. P0-S2-FE.5는 격리 모의 서버의 브라우저 동작과 변경 전후 배치를 검증한다.
- **P0-S2-FE.5 COMPLETED** · 2026-12-31T12:52:11.142Z · 분리된 로컬 모의 서버와 Chrome으로 자격 인증 회원·관리자·관리자 문의의 조회 및 1280px/390px 썸네일·확대 이미지 스크린샷, 모달/주변 요소의 크기·computed style을 비교했다. 기존과 일치했다. 비회원 비밀번호 성공/실패, 401 갱신, 403/404·손상·비이미지·네트워크 오류, 대상/리비전 변경, 화면 이탈·계정 전환·로그아웃에서 취소·늦은 응답 무시·URL 해제, 렌더링 중복 요청, 공개 이미지, 게시글 첨부·PDF 저장을 검증했다. FE 빌드 통과. 전체 lint는 시작 전과 같은 오류 160개·경고 40개이며 새 진단이 없다. 실제 BE 통합 검증은 대기다.
- **P0-S2-FE.6 COMPLETED** · 2026-12-31T12:53:25.557Z · [기능 명세](01-FEATURES.md), [연동 계약](02-INTEGRATION.md), [로드맵](05-ROADMAP.md) 및 이 문서를 갱신했다. 활성 114개 중 REST 112개, 신규 미구현 API 23개, 독립 외부 경로 3개를 대조했다. A-FILE-04는 종료 이력으로 보존했다. P0-S1의 단건 알림 인가와 401/403 개선은 사용자 BE 구현 확인, 나머지 권한·토큰 보강은 해당 단계에 남겼다.

**종료 상태** FE 구현·모의 브라우저 검증과 이번 문서 갱신을 완료했다. 실제 격리 BE/DB에서 권한, 저장 루트, 응답 MIME·헤더 및 공개 경로의 분리를 확인해야 P0-S2 통합 검증을 완료로 기록할 수 있다. A-MEDIA-03의 현재 업로드 경로와 조회 접두어 차이는 [실제 계약](02-INTEGRATION.md#파일-접근-제어-계약)에 남겼다. 세 HEAD는 시작 기준과 동일하며 Linub-BE 작업 트리는 깨끗하다. 이번 변경은 Linub-FE 이미지 관련 파일 9개와 Linub-App 지정 문서 4개다. App의 기존 AGENTS.md/기타 문서 변경 상태, FE의 스타일·의존성, 업로드 및 다운로드 코드는 기존 상태를 유지했다. 운영 요청과 파일 이관은 수행하지 않았다.

## P0-T 네이티브 핵심 기술 검증

상태 **COMPLETED** · 시작 2026-12-31T13:16:26.134Z · 최종 갱신 2026-12-31 13:56:08 UTC

App `66cf23ac16563a2a49834c8aec5f5687b32ca721` (master), BE `dea5dda14c1c8cc7f67c64dba1739c4df906303f` (feat/pdf), FE `fec93cd507b3d6aeca358503ee7e09effb4246c8` (develop) 모두 작업 시작 시 깨끗했다. 소스·패키지·개발 설정 변경은 App에서만 수행한다. P0-S1/P0-S2 실제 BE 통합 검증 상태는 대기다. P1은 별도 승인 범위다.

| 단계 | 작업 | 초기 상태 |
| --- | --- | --- |
| P0-T.0 | SDK·패키지·기기 확인 | IN_PROGRESS |
| P0-T.1–6 | 그래프, 학습 복구, SecureStore, 선택, 전송, 보호 이미지 | NOT_STARTED |
| P0-T.7–8 | 검증·결과 문서화 | NOT_STARTED |

Windows Android SDK/ADB 경로와 기존 AVD `Medium_Phone`을 찾았다. 첫 검사에서 연결된 Android 대상은 없었다. 다음은 SDK 58 호환 도구와 기존 에뮬레이터 실행 가능 여부 확인이다.
### P0-T.0 및 P0-T.1 구현 체크포인트

- P0-T.0 COMPLETED. Agent CLI `install`로 SDK 58 모듈 7개와 `d3-force`, `install --dev`로 `@types/d3-force`를 추가했다. `package.json`, `package-lock.json`, `app.json`의 SecureStore 및 Sharing config plugin만 설치로 변경됐다. SDK 58.1.5 `status`에서 Expo Go 호환을 확인했다.
- Android `Medium_Phone` API 37, `emulator-5554` 부팅 완료. 자동 할당은 기존 AVD 중복 실행으로 실패하여 `dev --android --device emulator-5554`로 지정했다.
- P0-T.1 IN_PROGRESS. `src/spikes/graph/data.ts`, `GraphSpike.tsx`, `src/spikes/SpikeControls.tsx` 작성. 노드·간선 fixture와 clone, RAF tick·해제, SVG 및 UI 측정 코드를 추가했다. 타입·런타임·실측은 대기 중이다.
- 다음 P0-T.2 AsyncStorage 진행 상태 및 검증 화면을 작성한다.
### P0-T.2 구현 체크포인트

- IN_PROGRESS. `src/spikes/studyRecovery/drafts.ts`, `StudySpike.tsx`에 버전과 메타데이터 검증, 사용자·모드별 두 슬롯, 저장 직렬화·revision 순서·삭제 세대 검사, AppState 저장 및 손상·만료·버전 fixture를 작성했다. AsyncStorage는 P0-T.0에서 설치했다.
- 재개 시 `node --test` 순수 저장 테스트와 Android 실제 프로세스 종료 시험을 이어서 실행한다. A-STUDY-01–03은 fixture 상태를 유지한다. 다음 P0-T.3 SecureStore 레코드.
### P0-T.3 구현 체크포인트

- IN_PROGRESS. `src/spikes/secureStorage/record.ts`, `SecureSpike.tsx`에서 단일 SDK SecureStore 레코드의 fixture 쓰기·읽기·교체·삭제, 사용자 전환·잘못된 레코드·어댑터 오류를 구현했다. 표시에는 사용자 fixture 별칭과 pending 존재 여부만 사용한다.
- Android 프로세스 종료와 Expo Go native 확인 대기. 재설치 및 백업은 실제 계정 데이터에 영향을 줄 수 있는 작업 없이 별도 검증으로 남긴다. 다음 P0-T.4 Picker와 loopback mock.
### P0-T.4 구현 체크포인트

- IN_PROGRESS. `src/spikes/fileTransfer/PickerSpike.tsx`, `policy.ts`, `src/spikes/fixtures/mock.ts`, `scripts/p0t-server.mjs`를 추가했다. 사진·문서 선택, 원본 URI/캐시 사본, 지원 형식과 파일 크기, RN FormData 및 loopback 서버 전체 multipart 5 MiB 확인을 구현했다.
- 로컬 mock은 `127.0.0.1:8765` 전용이다. Android Expo Go의 초기 템플릿 진입까지 `dev --android --device emulator-5554 --localhost --detach --wait-ready`로 확인했다. 첫 typecheck에 있던 RN `absoluteFillObject` 사용은 `absoluteFill`로 교체했다. 다음 P0-T.5 SDK 58 파일 다운로드 및 공유 후 실제 Android picker를 실행한다.
### P0-T.5 구현 체크포인트

- IN_PROGRESS. `src/spikes/fileTransfer/tempFiles.ts`, `DownloadSpike.tsx` 구현. `expo/fetch`와 SDK 58 `Directory`, `File`, `FileHandle`로 HTTP·MIME·파일 선두 바이트와 실제 크기를 확인한다. UTF-8 파일명, 동일 이름 분리, 취소/오류/계정 전환 정리와 Android 공유 시트를 연결했다.
- loopback mock이 8765에서 시작됐고 시험용 PNG·PDF·텍스트 fixtures를 임시 폴더에 생성했다. 로컬 모의 검증, 기기에서 스트림 취소 및 공유 대상 확인은 P0-T.7에서 진행한다. 다음 P0-T.6 보호 이미지 방식 비교와 개발 진입점.
### P0-T.6 구현 체크포인트

- IN_PROGRESS. `src/spikes/privateImage/PrivateImageSpike.tsx`에서 GET `expo-image` 전달 경로와 검증 후 임시 파일 경로를 같은 fixture에 연결했다. POST 문의 mock은 JSON 본문만 사용한다. 이미지 전환에서는 keyed view, 활성 요청/파일 정리, `cachePolicy=none`을 적용했다. 공개 fixture는 독립 버튼으로 진입한다.
- `src/spikes/SpikeHome.tsx`와 기존 `src/app/index.tsx`의 개발 조건(`__DEV__`, opt-in, native)을 연결했다. 앱 라우트 추가는 없다. A-MEDIA-03의 공개 정책과 A-MEDIA-04 앱 제외는 기존 계약을 사용한다.
- 다음 P0-T.7 타입·lint·SDK, release bundle guard, Node 테스트, Android 시나리오 및 그래프 측정을 실행한다.
### P0-T.7 실행 중간 체크포인트

- IN_PROGRESS. `scripts/p0t.test.mjs`의 9개 Node 테스트, Expo Agent CLI `typecheck`, `lint`, `install --check`를 통과했다. `lint` 초기 구성에서 `eslint.config.js`, `eslint`, `eslint-config-expo`가 추가됐다. 개발 플래그를 켠 채 `npx.cmd expo export --platform android --no-bytecode`를 실행했고 release JS에 P0-T 홈·문의·캐시 표식이 없었다. 현재 소스의 최종 재검사는 종료 전에 한다.
- Android Expo Go 58.0.7, API 37에서 학습 시작·문항·답 변경·연속 8회 후 r11, AppState background 저장 r12, 사용자·모드 분리, SecureStore 쓰기·교체·사용자 전환·손상·모의 오류를 확인했다. `am force-stop host.exp.exponent`의 실행 PID 변경을 확인했고, 이후 상태 읽기 시험 중이다.
- 그래프 최초 진입과 뷰포트 재계산을 보강했다. 소형 최초 확인은 layout 250 ms, CPU 92 ms, 첫 렌더 대리값 423 ms였다. 동일 기기의 세 규모 반복 시나리오와 picker·파일·보호 이미지 시험이 남아 있다.
### P0-T.1–P0-T.6 Android 실행 증적 중간 저장

- P0-T.1 실제 Expo Go에서 세 규모와 위치 초기화, 이동 `adb shell input swipe`, 두 포인터 `MotionEvent` 핀치 및 대형 타입 교체를 확인했다. 레이아웃·first·p95·PSS는 [아키텍처 측정 표](03-ARCHITECTURE.md#android-그래프-측정)에 기록했다. 노드 선택 및 중형 반복 측정을 남겼다.
- P0-T.2 `am force-stop` 전 Expo Go PID 8700, 종료 직후 PID 없음, 재실행 PID 9366. 자유 풀이 r12의 문항 101/선택 ID 1012/2초, 복습 r1의 문항 201이 복구됐다. r11 이후 AppState에서 r12 저장, 사용자·모드 분리, 대기 쓰기 직후 로그아웃 후 두 모드 empty, 만료·미지원 버전 처리를 확인했다. 손상은 Node 검증을 통과했으며 Android 버튼 재시험이 남았다.
- P0-T.3 동일 프로세스 재시작에서 fixture-b 및 pending 표시가 복구됐고 삭제 후 missing이었다. 잘못된 레코드 및 강제 어댑터 오류도 확인했다. 실제 인증 정보나 인증 서비스는 사용하지 않았다.
- P0-T.5 PDF 592 B/PNG 303 B/TXT 25 B, 한글 파일명, 동일 PDF 두 위치, 401/404·잘못된 octet-stream 거절, 지연 취소 후 임시 폴더 수 유지, 사용자 변경 시 초기화와 공유 시트를 확인했다. SDK 58 `File.preview`로 외부 PDF 뷰어에서 `리눅스 시험지.pdf`가 열렸다.
- P0-T.6 계정 보호 GET·문의 POST 파일 렌더, 401/403/404·잘못된 MIME/시그니처 거절 시 폴더 0, 명시적 공개 이미지와 header GET을 확인했다. 같은 URL의 재요청이 mock GET 횟수 8→9였고 `cacheType none`, `getCachePathAsync` 키 없음이었다. header source는 403 상태/MIME을 구조화하지 못했고 POST를 표현할 수 없었다. 지연 응답 전환 재시험과 Picker 검증을 진행 중이다.
### P0-T.4 multipart 호환성 수정 및 P0-T.6 계정 경합 확인

- Android에서 사진 선택·303 B PNG 미리보기와 취소, 사라진 파일의 읽기 오류를 확인했다. 기존 `{ uri, name, type }` + 전역 `fetch` 조합은 송신 전 실패했다. `expo` 58의 `runtime.native.ts` 및 SDK 문서로 전역 fetch 교체를 확인했다. 비교 경로를 `expo/fetch` + 이름 있는 SDK File 사본과 RN XHR + URI FormData로 조정했다. SDK·전역 환경 설정 변경이 없으며 양쪽 Android 재시험 중이다.
- 보호 이미지의 동일 URL에서 fixture-b 주황색을 표시한 뒤 지연 요청 중 fixture-a로 전환했다. 전환 후 3초가 지나도 화면에 fixture-a 파란색만 남았다. `tempFiles.ts`와 `SpikeHome.tsx`에 새 실행 시 전용 캐시 폴더 정리를 연결했다.

### P0-T 최종 검증표

| 단계 | 상태 | 실행 결과 및 후속 검증 |
| --- | --- | --- |
| P0-T.0 | COMPLETED | Windows · Node 26.13.0 · npm 11.20.0 · Expo 58.1.5 · React 19.3.0 · RN 0.88.2 · Router 58.1.2. 기존 Android AVD `Medium_Phone` x86_64 API 37/Android 17, 1080×2400, Expo Go 58.0.7에서 실행했다. |
| P0-T.1 | COMPLETED | 세 규모에서 SVG, 데이터/유형 변경, 이동·핀치·위치 초기화 및 노드 탭을 확인했다. 중형 first는 4회 722–909 ms, 제스처 p95는 16.7 ms였다. 대형의 수렴 지연과 PSS 표본은 [그래프 측정](03-ARCHITECTURE.md#android-그래프-측정)에 기록했다. 실기기와 메모리 회수 프로파일링은 P3로 추적한다. |
| P0-T.2 | COMPLETED | 앱 프로세스 실제 재실행에서 자유 풀이 r12와 복습 r1을 복구했다. Android에서 사용자·모드 분리, 빠른 저장, AppState flush, 로그아웃 전 대기 쓰기, 손상·만료·버전을 확인했다. iOS 저장과 A-STUDY-01–03 서버 연동은 후속 검증이다. |
| P0-T.3 | COMPLETED | Expo Go PID 8700→종료→9366에서 단일 SecureStore 레코드가 복구됐다. 생성·읽기·교체·사용자 전환·삭제·빈 값·손상·모의 오류를 확인했다. Android의 실제 저장소 장애와 재설치·백업, iOS Keychain·재설치는 미실행이다. |
| P0-T.4 | COMPLETED | Android 사진 96×64 PNG 303 B 선택·미리보기와 선택 취소, 원본 content URI·캐시 사본, 사라진 파일·비허용 MIME 및 네트워크 오류를 확인했다. RN URI 전송은 원본 및 사본의 한글 TXT 25 B를 multipart 441 B로 보냈고 업로드 취소를 확인했다. 정확히 5,242,880 B의 파일을 선택한 뒤 전체 요청에서 413, 5,242,881 B는 클라이언트에서 제한했다. SDK `File`은 PNG 303 B를 multipart 594 B로 보냈으며 한글 TXT 사본은 25 B였고 `File.type`이 비었다. |
| P0-T.5 | COMPLETED | 인증 헤더, UTF-8 이름, 정상 파일 길이, 같은 이름 분리, 401/404·HTML 응답 거절, 취소·계정 변경·임시 자원 정리를 확인했다. Android 공유 시트와 외부 PDF 뷰어를 각각 확인했다. |
| P0-T.6 | COMPLETED | 인증 GET 및 문의 JSON POST, 실패·MIME 검증 이전의 파일 미생성, 지연 응답의 계정 교체 격리, 명시적 공개 표시를 확인했다. GET `source.headers`는 같은 항목을 다시 받아 cacheType none, URL 디스크 키 없음이었다. 보호 이미지 권장안은 [연동 계약](02-INTEGRATION.md#파일-접근-제어-계약)의 명시적 fetch·검증·계정 범위 임시 파일이다. |
| P0-T.7 | COMPLETED | Node 테스트 9/9, 타입·lint·SDK 매칭, Android Expo Go smoke에서 최신 번들 재로딩·런타임 확인·5초 오류 창 0건, Android release JS export를 확인했다. Android 실기기·전용 Development Build·서명된 release 실행은 미실행이다. Windows 환경의 iOS 실행은 BLOCKED로 관리한다. |
| P0-T.8 | COMPLETED | [연동](02-INTEGRATION.md), [아키텍처](03-ARCHITECTURE.md), [디자인](04-DESIGN.md), [로드맵](05-ROADMAP.md) 및 이 체크포인트를 반영했다. 세 Git HEAD와 변경 파일 26개, `git diff --check` 및 P0-T 교차 참조 링크 6개를 대조했다. |

**추가 의존성** `@react-native-async-storage/async-storage` 2.2.0, `d3-force` 3.0.1, `react-native-svg` 15.16.0, `expo-document-picker` 58.0.5, `expo-image-picker` 58.0.10, `expo-secure-store` 58.0.4, `expo-sharing` 58.0.25. 기존 전이 의존성 `expo-file-system` 58.0.18을 직접 선언했다. 개발 의존성은 `@types/d3-force` 3.0.10, Expo lint 초기 구성의 `eslint` 9.39.5, `eslint-config-expo` 58.0.4다. 기존 `expo-image` 58.0.19, Gesture Handler 3.3.0, Reanimated 4.7.1, Worklets 0.13.3을 사용했다.

**주요 검증 명령** `npx.cmd --yes @expo/agent-cli install --check`, `typecheck`, `lint`, `smoke --android`, `node --test scripts/p0t.test.mjs`, `npx.cmd expo export --platform android --no-bytecode`, `adb reverse`, `adb shell am force-stop`, `adb shell am start`, `adb shell input swipe`, 두 포인터 `MotionEvent`, `adb shell dumpsys meminfo`를 실행했다. `EXPO_PUBLIC_LINUB_SPIKES=1`로 내보낸 release JS에 개발 진입점과 fixture 마커가 없는 것을 확인했다. Node 테스트의 ES 모듈 감지 안내와 Node 자식 프로세스 deprecation 안내는 실행을 막지 않았다. npm 설치 시 의존성 감사 경고 7건을 보고했다.

**변경 파일 26개**

- `app.json`, `package.json`, `package-lock.json`, `eslint.config.js`, `src/app/index.tsx`
- `scripts/p0t-server.mjs`, `scripts/p0t.test.mjs`
- `src/spikes/SpikeHome.tsx`, `src/spikes/SpikeControls.tsx`, `src/spikes/fixtures/mock.ts`
- `src/spikes/graph/GraphSpike.tsx`, `src/spikes/graph/data.ts`, `src/spikes/studyRecovery/StudySpike.tsx`, `src/spikes/studyRecovery/drafts.ts`
- `src/spikes/secureStorage/SecureSpike.tsx`, `src/spikes/secureStorage/record.ts`, `src/spikes/privateImage/PrivateImageSpike.tsx`
- `src/spikes/fileTransfer/PickerSpike.tsx`, `src/spikes/fileTransfer/DownloadSpike.tsx`, `src/spikes/fileTransfer/policy.ts`, `src/spikes/fileTransfer/tempFiles.ts`
- `docs/02-INTEGRATION.md`, `docs/03-ARCHITECTURE.md`, `docs/04-DESIGN.md`, `docs/05-ROADMAP.md`, `docs/CHECKPOINT.md`

**재개 지점** P1 공통 기반은 별도 승인 후 시작할 수 있다. 코드 재사용 및 스파이크 제거 계획은 [아키텍처](03-ARCHITECTURE.md#p0-t에서-검증한-코드의-적용-범위)에 기록했다. P0-S1·P0-S2 실제 격리 BE 통합, A-STUDY-01–03, A-MEDIA-03 활성화 시 경로 검토, Android 실기기와 iOS, `@ModelAttribute` 및 실제 사용자 권한은 각 단계에서 확인한다. 재현은 [로드맵](05-ROADMAP.md#p0-t-실행과-후속-검증)을 따른다.

**최종 Git** 세 HEAD는 위 시작 기준과 일치한다. Linub-FE 0개, Linub-BE 0개, Linub-App 26개가 최종 작업 트리 변경 수다. P0-S1·P0-S2의 실제 격리 서버 검증 상태는 대기다.

## P1 애플리케이션 공통 기반

**공통 기반 COMPLETED** · 최종 갱신 2027-01-01T05:20:16+09:00. 실행 검증의 기준은 Android 에뮬레이터의 Expo Go다. Development Build, Android 실기기, iOS 및 격리 백엔드 연동은 아래 상태를 따로 관리한다.

### P1 단계별 결과

| 단계 | 코드 상태 | 작업 결과와 근거 |
| --- | --- | --- |
| P1.0 | COMPLETED | `src/app`과 `src/features`의 책임을 분리하고 참조를 확인한 Expo 템플릿을 정리했다. [실제 구조](03-ARCHITECTURE.md#p1에서-구현한-구조) |
| P1.1 | COMPLETED | FE 색상 기반 의미 토큰, 라이트 테마, 간격과 레이아웃 기준. 명암 대비 단위 시험과 좁은 화면 시각 검증. [UI 규칙](04-DESIGN.md#p1-공통-ui-사용-규칙) |
| P1.2 | COMPLETED | FE SVG 원본과 앱·adaptive·splash PNG, 공식 TTF 5개 및 라이선스. Expo Go에서 5/5 로드, 한글·영문·숫자·고정폭 예시, 앱 정보에서 고지 열기를 확인했다. 독립 앱의 론처·스플래시는 Development Build나 서명 빌드에서 확인한다. |
| P1.3 | COMPLETED | `components/ui`의 공통 컨트롤 15개. Showcase의 입력·선택 전환, 버튼 loading의 추가 동작 억제와 disabled 상태를 확인했다. |
| P1.4 | COMPLETED | `components/feedback`의 로딩·스켈레톤·빈 상태·오류·오프라인·Toast·확인 대화창. Toast 발행과 자동 종료, Android Back과 버튼을 통한 Dialog 닫기를 확인했다. |
| P1.5 | COMPLETED | `Screen`, `ScrollScreen`, `AppHeader`와 tab landing. 실제 Android 키보드에서 입력과 오류가 보이고 콘텐츠·탭·시스템 inset이 겹치지 않음을 확인했다. |
| P1.6 | COMPLETED | Root Stack과 JS Tabs 5개, `/about`, `+not-found`. 탭과 Stack 전환, 시스템 Back, 잘못된 딥링크의 홈 복귀를 Android에서 확인했다. |
| P1.7 | COMPLETED | `.env.example`, Local/Staging/Production origin 검사와 명시적 설정 오류. 실제 서비스 origin은 상위 공개 환경에서 지정한다. |
| P1.8 | COMPLETED | `expo/fetch`의 JSON 클라이언트, `ApiError`, AbortSignal·timeout·Spring 응답·인증 주입 계약. Node 단위 시험과 Expo Go 루프백 정상 응답·302 차단을 확인했다. [연동 계약](02-INTEGRATION.md#p1-환경과-http-client) |
| P1.9 | COMPLETED | Query v5의 캐시·재시도·취소, NetInfo와 AppState, 공개·세션 키. 실제 연결 해제·복구에서 조회 캐시 유지와 갱신을 확인했다. |
| P1.10 | COMPLETED | `utils/format.ts`의 서울 시간·숫자·크기, `utils/files.ts`의 P0-T 공유 정책, `api/page.ts`의 Spring Page. 기존 P0-T 단위 9개를 함께 통과했다. |
| P1.11 | COMPLETED | Home에서 opt-in Showcase, P0-T 모달과 그래프 진입 회귀, Android 릴리스 JS에서 개발 도구와 fixture 제외를 확인했다. |
| P1.12 | COMPLETED | Node 25개, 타입·lint·SDK 검사, 라우트 및 import 구조, Android Expo Go·release JS·CNG, 감사 결과와 문서·Git 변경 범위를 확인했다. |

**추가 의존성** `@tanstack/react-query@5.109.0`는 서버 상태, `@react-native-community/netinfo@12.0.1`은 연결 신호, `expo-navigation-bar@58.0.4`는 Android 시스템 바와 CNG 설정에 사용한다. [의존성 감사 7건](05-ROADMAP.md#p1-의존성-감사)

**설계 조정** Expo Router 58의 생성 타입에서 그룹 홈이 `/index`로 표시돼 `src/config/navigation.ts`에 실제 경로 `/`를 한곳에 정의했다. Stack 동작용 `/about`에 앱 버전과 폰트 고지를 배치했다. 320dp 화면과 Android 글자 1.75배 조합에서 확인한 아이콘과 탭명 잘림은 Material Symbol 고정 크기 이미지와 폭 기준의 탭 라벨 배율로 처리했다. [라우트 및 공통 UI](04-DESIGN.md#p1-공통-ui-사용-규칙)

### P1 검증과 증적

- Node 26.13.0, npm 11.20.0, Expo 58.1.5, React Native 0.88.2, React 19.3.0, Router 58.1.2에서 검증했다. `npm.cmd test`는 신규 P1 16개와 기존 P0-T 9개를 통과했다. Expo Agent CLI의 `typecheck`, `lint`, `install --check`가 통과했다. 소스의 TypeScript 62개에서 순환 의존성과 공통 컴포넌트의 feature 역참조를 검사했다. 라우트 파일의 공개 경로 6개와 Markdown 참조를 점검했다.
- Android 17/API 37의 `Medium_Phone` x86_64, Expo Go 58.0.7에서 실행했다. 지연·오프라인 동안 기존 데이터를 유지하고 재연결 뒤 읽기를 갱신했다. 복구 뒤 `expo/fetch`의 로컬 302를 별도로 검증했다. 원래 fixture 경로에 초기 요청과 1회 재시도가 도착했고 목적지 요청은 0건이었다. Expo Agent CLI smoke는 번들 검사까지 통과했으며 JS 디버거 attach에서 판단 불가 상태로 종료했다. 실제 동작은 ADB UI 조작과 스크린샷으로 확인했다.
- Android 기본 화면과 UI 증적은 [홈과 개발용 진입점](screenshots/p1-home.png), [앱 정보](screenshots/p1-about.png), [좁은 화면·큰 글자·기기 다크 모드](screenshots/p1-narrow-dark.png), [토큰](screenshots/p1-showcase-tokens.png), [입력과 오류](screenshots/p1-showcase-input.png), [확인 Dialog](screenshots/p1-showcase-dialog.png)에 담았다.
- Android release JS export에 production 환경 구분과 두 개발 opt-in을 동시에 주입했다. JS와 소스 맵에서 개발 진입점, fixture 표식, 로컬 mock 주소 및 감사 대상의 전이 모듈을 검사했다. 폰트 라이선스가 포함됐고 검사한 토큰·개인 키 표식은 발견되지 않았다. [재현 명령](05-ROADMAP.md#p1-재현-절차)
- 격리 사본의 CNG는 통과했다. 임시 앱 ID와 `expo-dev-client` 설치를 격리 사본에 적용했고, Gradle이 기존 Android SDK에 NDK 27.1.12297006을 설치했다. `:app:assembleDebug`는 `expo-constants@58.0.16`의 `get-app-config-android.gradle:19`에서 `project.android.libraryVariants` 평가 오류로 중단됐다. APK 설치와 독립 앱 실행은 **BLOCKED**다.

**검증 대기** Android 실기기·앱 자체 splash 및 launcher·서명 배포 빌드, iOS 시뮬레이터와 실기기, VoiceOver/TalkBack, 격리 BE의 실제 API·세션·파일 계약. P0-S1·P0-S2의 실제 격리 BE 검증도 대기 상태다.

**재개 지점** P2-B는 별도 착수 승인을 받은 뒤 [B-01](02-INTEGRATION.md#b-01-모바일-인증-계약)과 [로드맵](05-ROADMAP.md)에 따라 시작할 수 있다. P2-A에서는 `ApiSessionAdapter`를 연결하고 이전 세대 캐시를 정리한다. EAS와 환경별 origin 및 정식 앱 ID·서명은 사용자 결정 후 적용한다. 로컬 Development Build의 원인 확인과 iOS 실행 환경 확보는 출시 검증에서 추적한다.

### P1 Git 확인

시작과 종료 Git HEAD를 비교했다. Linub-FE와 Linub-BE 작업 트리는 모두 깨끗하다. Linub-App의 변경은 아래 범위다. Git index와 원격 브랜치에 작업을 반영하지 않았다.

| 프로젝트 | HEAD | 변경 수 |
| --- | --- | ---: |
| Linub-App | `b9ccabe9a29c95ff1e514485adf6c5c1e2d598ae` | 98 |
| Linub-FE | `fec93cd507b3d6aeca358503ee7e09effb4246c8` | 0 |
| Linub-BE | `dea5dda14c1c8cc7f67c64dba1739c4df906303f` | 0 |

### P1 변경 파일 98개

`M` 수정 14개, `D` 예제 삭제 19개, `??` 신규 65개.

```text
 M .gitignore
 M README.md
 M app.json
 M docs/02-INTEGRATION.md
 M docs/03-ARCHITECTURE.md
 M docs/04-DESIGN.md
 M docs/05-ROADMAP.md
 M docs/CHECKPOINT.md
 M package-lock.json
 M package.json
 D scripts/reset-project.js
 M src/app/_layout.tsx
 D src/app/explore.tsx
 D src/app/index.tsx
 D src/components/animated-icon.module.css
 D src/components/animated-icon.tsx
 D src/components/animated-icon.web.tsx
 D src/components/app-tabs.tsx
 D src/components/app-tabs.web.tsx
 D src/components/external-link.tsx
 D src/components/hint-row.tsx
 D src/components/themed-text.tsx
 D src/components/themed-view.tsx
 D src/components/ui/collapsible.tsx
 D src/components/web-badge.tsx
 D src/constants/theme.ts
 D src/global.css
 D src/hooks/use-color-scheme.ts
 D src/hooks/use-color-scheme.web.ts
 D src/hooks/use-theme.ts
 M src/spikes/SpikeHome.tsx
 M src/spikes/fileTransfer/policy.ts
 M tsconfig.json
?? .env.example
?? assets/brand/adaptive-icon.png
?? assets/brand/app-icon.png
?? assets/brand/logo.svg
?? assets/brand/splash-mark.png
?? assets/fonts/jetbrains-mono/JetBrainsMono-Bold.ttf
?? assets/fonts/jetbrains-mono/JetBrainsMono-Regular.ttf
?? assets/fonts/licenses.json
?? assets/fonts/pretendard/Pretendard-Bold.ttf
?? assets/fonts/pretendard/Pretendard-Regular.ttf
?? assets/fonts/pretendard/Pretendard-SemiBold.ttf
?? docs/screenshots/p1-about.png
?? docs/screenshots/p1-home.png
?? docs/screenshots/p1-narrow-dark.png
?? docs/screenshots/p1-showcase-dialog.png
?? docs/screenshots/p1-showcase-input.png
?? docs/screenshots/p1-showcase-tokens.png
?? scripts/p1.test.mjs
?? src/api/client.ts
?? src/api/errors.ts
?? src/api/page.ts
?? src/api/runtimeClient.ts
?? src/api/serialization.ts
?? src/app/(tabs)/_layout.tsx
?? src/app/(tabs)/account.tsx
?? src/app/(tabs)/community.tsx
?? src/app/(tabs)/dictionary.tsx
?? src/app/(tabs)/exam.tsx
?? src/app/(tabs)/index.tsx
?? src/app/+not-found.tsx
?? src/app/about.tsx
?? src/components/feedback/ConfirmDialog.tsx
?? src/components/feedback/States.tsx
?? src/components/feedback/Toast.tsx
?? src/components/layout/AppHeader.tsx
?? src/components/layout/Screen.tsx
?? src/components/layout/TabLanding.tsx
?? src/components/ui/Button.tsx
?? src/components/ui/Icon.tsx
?? src/components/ui/Input.tsx
?? src/components/ui/Selection.tsx
?? src/components/ui/Surface.tsx
?? src/components/ui/Text.tsx
?? src/config/environment.ts
?? src/config/navigation.ts
?? src/config/runtime.ts
?? src/dev/ControlShowcase.tsx
?? src/dev/DevTools.tsx
?? src/dev/FeedbackShowcase.tsx
?? src/dev/Showcase.tsx
?? src/features/account/AboutScreen.tsx
?? src/features/account/AccountScreen.tsx
?? src/features/account/aboutReturnPath.ts
?? src/features/community/CommunityScreen.tsx
?? src/features/dictionary/DictionaryScreen.tsx
?? src/features/exam/ExamScreen.tsx
?? src/features/home/HomeScreen.tsx
?? src/hooks/useReducedMotion.ts
?? src/providers/AppProviders.tsx
?? src/query/client.ts
?? src/query/connectivity.ts
?? src/theme/tokens.ts
?? src/theme/typography.ts
?? src/utils/files.ts
?? src/utils/format.ts
```
