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
| 2 초기 앱 환경 | COMPLETED | `package.json`, lock 및 설치본, `app.json`, `tsconfig.json`, Router 예제, AGENTS. [ARCHITECTURE](03-ARCHITECTURE.md#초기-분석-기준점) |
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

## P2-B 인증 구현 검토

갱신 2027-01-01T11:48:44+09:00 · **P2-B.12–13 검토 및 문서화 COMPLETED.** 백엔드의 A-MOB-01–04 구현을 확인했다. 격리 검증에서 발견한 실패와 운영·플랫폼 게이트는 아래에 남긴다. 사용자의 기존 기본 API 호출 이력은 이 세션의 실행 증적과 별개다.

### 단계별 판정

| 단계 | 상태 및 근거 |
| --- | --- |
| P2-B.12.0 | 정적 소스 확인. BE Controller → Flow → Service → Repository → Entity와 FE·App 호출 경계를 추적했다. |
| P2-B.12.1–.12.2 | 4 API와 검증·응답·JWT·opaque 형식 확인. 격리 HTTP의 날짜, no-store, Cookie 부재, 실제 발급한 정상·만료 Access와 토큰 유형 분리를 검증했다. |
| P2-B.12.3 | 격리 MySQL 경합 통과. 단일 회전, 폐기 커밋, logout 순서, 상한, rollback을 별도 연결로 확인했다. |
| P2-B.12.4 | 일반 회원 me 200, 관리자 보호 경로와 Lab REST·웹 전용 접근 403, 필터 DB 실패 503을 확인했다. 공개 모바일 POST의 DB 실패 매핑은 실패로 기록했다. Lab WebSocket은 소스 확인이다. |
| P2-B.12.5 | 격리 SMTP와 MySQL에서 발급·검증·가입·로그인, 오입력 누적·동시 가입·증명 롤백을 확인했다. 격리 생성 스키마의 `user.email` UNIQUE 부재 확인. |
| P2-B.12.6 | 정리 및 FK 삭제 순서, 한 세션 정리 실패 뒤 다음 세션 처리·추후 재정리를 격리 검증했다. 계정 이벤트와 전체 폐기 연결은 사용자 승인 보류다. |
| P2-B.12.7 | Windows, JDK 21.0.5, Gradle 9.7.1, 별도 데이터 디렉터리의 MySQL 8.0.38 InnoDB · `REPEATABLE-READ`, Python 3.13.5, Node 26.13.0. 원본 BE 설정을 배제한 임시 보관본, 독립 루프백 포트와 SMTP 수신기만 사용했다. |
| P2-B.12.8–.12.9 | 실제 HTTP·동시성 실행 완료. 아래 실패 및 미실행 항목은 별도 추적. |
| P2-B.12.10 | 기존 웹 HTTP 쿠키 계약과 Edge의 localhost 브라우저 회귀 통과. 실제 스테이징 HTTPS 및 서비스 도메인 검증은 미실행. |
| P2-B.12.11 | P1 인증 확장·오류·캐시 소스 및 관련 Node 7개, App 타입·lint 통과. |
| P2-B.13.0–.13.2 | B-01·API 집계와 P2-A 상태 전이를 갱신했다. 변경 범위와 문서 참조를 대조했다. |

### 실제 실행 결과

- 격리 BE에서 `.\gradlew.bat --offline --console=plain bootJar`를 통과했다. 원본 `application.properties`와 `.env`를 읽지 않는 임시 설정으로 신규 DB, dummy JWT 키, 임시 파일 디렉터리 및 루프백 메일 수신기를 지정했다. 정리 검증은 interval 3초, 보조 인스턴스의 실제 Access 만료 시험은 TTL 3초와 MySQL 연결별 잠금 대기 1초를 사용했다. 다른 수명·정리 정책값은 소스 기본값 기반이다. 테스트는 실제 사용자·운영 연결·외부 메일 없이 수행했다.
- `py -3 -u verify.py`의 14그룹 중 13 통과, 1 실패. 정상 가입·메일·me, 로그인 상태·형식, 만료 credential·세션·비활성, 회전·재사용, 세션 제한, 동시 signup·verify, 정리·웹 HTTP가 통과했다. SQL로 유도한 사용자 저장 실패는 기대 500 대신 **빈 401**이라 실패했다.
- 서로 다른 HTTP 연결을 동시 해제해 같은 refresh에 `200/401`과 둘째 요청 후 `REVOKED` 커밋, credential 총 2개와 소비 1개, 승자의 신규 Access/Refresh 거절을 확인했다. Refresh·Logout은 8회 경합에서 둘 다 앞서는 결과를 관찰했고 최종은 항상 폐기였다. 로그인 6개를 기존 1개가 있는 사용자에 병행해 최종 ACTIVE 5, REVOKED 2를 확인했다. 동일 proof의 모바일끼리와 웹·모바일의 동시 가입은 각각 한 건만 성공했다. 이메일 오입력 5건 동시 호출 후 실패 횟수 5를 확인했다.
- `py -3 -u diagnostics.py`는 장애 진단 5그룹 중 4 통과. User 저장, Credential 삽입, Session 삽입 실패 후 기존 데이터가 롤백되고 정상 호출로 복구됐다. 보호 회원 조회의 실제 DB 실패는 빈 503이었다. 다중문 MySQL trigger의 테스트 작성 오류로 정리 부분 실패 항목은 첫 실행에서 실행되지 않았다. 트리거 구분자를 정정한 `py -3 -u followup.py`는 3/3 통과했고, 개별 정리 실패 격리, 보호 범위·자격 유형, refresh/logout의 Bearer 무관 동작을 확인했다.
- `py -3 -u time-boundaries.py` 2/2 통과. 발급받은 Access의 자연 만료 후 me 401과 Refresh·Logout 성공을 확인했다. 별도 SQL 연결이 User 행 잠금을 유지할 때 MySQL 잠금 시간 초과로 빈 401이 관찰됐다. 별도 조회에서 credential 미소비 상태, 잠금 해제 후 정상 회전을 확인했다. 운영 환경에서 장애 시 코드를 분리할 과제는 [R-INT-MOB-01](02-INTEGRATION.md#p2-b-결함-및-출시-조건)이다.
- 기존 FE 스냅숏을 `vite build --mode test`로 임시 빌드했다. `node browser-regression.mjs`는 Edge headless의 localhost에서 로그인/me, Secure·HttpOnly·SameSite=None·Path=/ 저장 속성, 페이지 재진입 후 cookie reissue/me, 로그아웃과 쿠키 제거까지 통과했다. 테스트 origin만 브라우저에서 허용했다. 실제 HTTPS cross-site 배포 도메인 검증은 열려 있다.
- App은 기존 `scripts/p1.test.mjs` 중 환경·Bearer·401·취소·세대·Query 7개, Expo Agent CLI `typecheck` 및 `lint`가 통과했다. P0-T·P1 전수 재실행은 이번 검토 범위 밖이다.

### 미실행·사용자 보류 및 재개

- 개별 JWT 클레임 불일치 경계와 키 초기화 검사는 소스 확인. 독립 Scheduler 다중 인스턴스 및 정리·활성 요청의 동시 겹침, 실운영형 데이터로 마이그레이션과 성능, 실제 응답 패킷 유실, 운영 주입값·HTTPS 검증은 미실행이다. 이전 refresh 재사용과 롤백은 별도 실행 결과로 관리한다.
- P0-S1 전체와 P0-S2 보호 파일의 실제 통합 완료 상태는 대기다. 기존 인증 위험과 P2-B.11.3/11.4 승인 보류는 [로드맵](05-ROADMAP.md#p2-b-검증과-p2-a-진입-조건)을 따른다. Android Development Build는 P1의 `expo-constants@58.0.16` Gradle 오류로 차단된 상태다. 실기기, iOS, 앱 자체 SecureStore·설치 표식 검증도 대기다.
- **P2-A는 별도 승인 후 fixture 기반 개발 가능.** `features/auth`와 `ApiSessionAdapter` 연결, 오류·세대·pending 및 `/me` 설계는 [아키텍처](03-ARCHITECTURE.md#모바일-인증-상태와-http-client)를 따른다. 실제 회원 인증 통합은 BE 오류 응답·DB 이메일 제약 교정과 격리 HTTPS 확인 후, 공용 운영은 기존 보안 보류 해결 및 플랫폼 검증 후 판정한다.

**Git 기준과 변경 범위** App `676c8bff07c6529b21734894f77f055110fea1df`, BE `346a91802bcd08bf34479efcc9c77bd9f13a0742`, FE `fec93cd507b3d6aeca358503ee7e09effb4246c8`. 시작과 종료 HEAD가 동일하다. App에서 `docs/01-FEATURES.md`, `docs/02-INTEGRATION.md`, `docs/03-ARCHITECTURE.md`, `docs/04-DESIGN.md`, `docs/05-ROADMAP.md`, `docs/CHECKPOINT.md`를 수정했다. BE·FE 작업 트리는 깨끗하다. 검증 스크립트는 저장소 밖 임시 디렉터리에 작성했다.

**격리 환경 종료** 이번에 띄운 BE·MySQL·루프백 SMTP 및 브라우저 검증을 종료했다. 임시 데이터와 프로필, fixture 설정 파일을 삭제하는 명령은 자동 정책 검토에서 차단되어 작업 디렉터리 밖 임시 폴더에 실행 자료가 남아 있다. 기존 MySQL 서비스와 원본 저장소에는 이 정리 작업을 적용하지 않았다.
## P2-A-I 인증 기반과 세션 엔진

2027-01-01T13:05:00+09:00 · **P2-A-I COMPLETED.** 인증 엔진 구현·검증 완료. 격리 Android Development Build도 실행을 확인했다. Expo Go와 로컬 fixture가 App의 운영 HTTPS 통합을 대체하지 않는다.

| 작업 | 결과 |
| --- | --- |
| P2-A.0 | 사용자 BE 수정의 격리 회귀 통과. 현재 운영 DB 적용 여부는 미확인. |
| P2-A.1 | 기존 오류 원인 확인, CNG 및 Android SDK 보완. 짧은 경로·임시 CMake 경로 제한으로 독립 x86_64 APK 빌드·설치·실행 및 저장소 검증 통과. |
| P2-A.2.1–.2.2 | API 7개, 입력·응답 검증, 기존 P1 Client의 상태·디스패치 표시와 Access version 연결 완료. |
| P2-A.3.1–.3.3 | SecureStore 레코드와 AsyncStorage 설치 표식, 환경·origin·namespace, 저장 FIFO와 로컬 차단 완료. |
| P2-A.4.1–.4.3 | 상태 모델, 순수 SessionCoordinator, 세대·Access version 및 계정 확인 완료. |
| P2-A.5.1–.5.3 | 회전·세대별 single-flight·pending·응답 유실 및 저장·폐기 경합 완료. |
| P2-A-I.6 | 기존 25개와 신규 26개 Node, loopback fixture, Expo Go, 독립 Android 앱 및 release JS 검증 통과. |
| P2-A-I.7 | 설계 문서와 Git 변경 범위를 검증했다. 아래에 실행 결과와 재개 지점을 기록한다. |

### BE 수정 재검증

BE의 시작 시점 작업 트리에 있던 Java 수정 4개를 별도 사본에 복제했다. 빈 원본 설정과 테스트 전용 설정, 임시 데이터 디렉터리의 MySQL 8.0.38 InnoDB `REPEATABLE-READ`, JDK 21을 사용했다. 실제 서버·사용자·외부 메일은 사용하지 않았다. `gradlew.bat --offline --console=plain bootJar`, 루프백 `regressions.py` 6개, `time-retest.py` 2개, 별도 CHECK 제약 1개를 실행했다.

- R-INT-MOB-01은 가입·갱신·로그인 저장 실패에서 500과 롤백을 확인했다. 행 잠금 시간 초과는 `503 MOBILE_AUTH_005`와 `no-store`, 보호 세션 조회 중 DB 실패는 빈 503이었다. 직접 `/error`·미인증은 401, 모바일 자격의 관리자 보호 경로는 403이었다. 토큰과 가입 증명은 실패에서 소비되지 않았고 장애 제거 후 정상 동작했다.
- R-INT-MOB-02는 `information_schema.statistics`에서 `uk_user_email`이 단일 email UNIQUE인 점을 확인했다. 실제 제약 위반에서 모바일·웹 가입 모두 `409 USER_004`, 가입 증명 미소비와 정상 재시도가 확인됐다. 별도 이름의 실제 CHECK 위반은 500이었다. 운영 DB 스키마·마이그레이션은 검증 대기다. [현재 계약](02-INTEGRATION.md#p2-b-결함-및-출시-조건)

### 앱 및 네이티브 증적

- `npm.cmd test` 51/51. 기존 P0-T 9개와 P1 16개, 신규 P2-A-I 26개다. 동일 세대 동시 12개에서 API는 한 번 호출됐고, 지연 401·취소·저장 승인 누락·양 저장소 장애·세대 교체를 통과했다. 실제 루프백 HTTP fixture에서는 가입/메일/me·회전과 서버 처리 후 연결 유실, 재접속 후 pending 차단, 소비 토큰 재사용의 세션 폐기를 확인했다. fixture는 단일 가상 계정과 메모리 세션을 사용하며 실제 MySQL·메일 정책은 BE 테스트 증적을 따른다.
- Expo SDK 58.1.5, RN 0.88.2에서 `@expo/agent-cli typecheck`·`lint`·`install --check` 통과. TS 모듈 74개의 순환 의존성과 공통 컴포넌트의 feature 역참조, 기존 라우트 동일성 및 `git diff --check`를 검사했다. 두 개발 opt-in을 켠 Android release JS와 소스 맵에 인증·P0-T 개발 도구와 fixture 표식·origin은 없었다.
- Android `Medium_Phone`의 Expo Go에서 SecureStore 저장·읽기·교체와 AsyncStorage 표식 사용, 실제 force-stop/PID 교체 이후 정상 레코드 복구, pending 재실행 차단, 계정 B 교체 및 삭제 이후 다시 시작해 레코드 없음까지 확인했다. P1 다섯 탭과 기존 Showcase·P0-T 개방도 확인했다. Expo Agent CLI smoke의 번들·runtime·5초 오류 창을 통과했다. 개인 데이터나 토큰 원문은 표시하지 않았다.

### Android Development Build 진단

Gradle wrapper 9.4.1, AGP 9.2.1, Kotlin plugin 2.2.10, New Architecture, NDK 27.1.12297006, 별도 사본의 SDK 호환 `expo-dev-client ~58.0.23` 조합이다. PowerShell에서 인용하지 않은 점 포함 인수를 실제 argv에서 `-Pandroid`와 나머지로 분리하는 것을 확인했다. `project.android`를 문자열 프로퍼티로 가리는 결과 `expo-constants`의 `libraryVariants` 오류가 났다. 인수를 인용하면 이 오류를 넘는다.

CNG 재생성과 SecureStore 백업 제외 XML/Manifest 참조 확인을 완료했다. 기존 SDK 라이선스로 Gradle이 SDK Platform 37.0, Build Tools 37.0.0, CMake 3.22.1을 설치했다. 긴 격리 경로는 Worklets Ninja 디렉터리 생성에서 실패했고, 짧은 경로는 Gesture Handler codegen에서 Windows의 260자 한계 오류를 확인했다. 경로 제한 200은 CMake가 필요한 오브젝트 이름을 줄일 여유가 없어 실패했다. 격리 CNG 사본의 app Gradle에 `-DCMAKE_OBJECT_PATH_MAX=245`를 진단용으로 적용하고 x86_64 `assembleDebug`를 성공했다. APK를 기존 AVD의 신규 테스트 ID `dev.linub.p1verification`에 설치했다. 그 프로세스에서 다섯 탭, SecureStore의 저장·읽기·교체, AsyncStorage 설치 표식과 실제 강제 종료와 PID 교체 후 정상 레코드 유지, 별도 재실행에서 pending 재인증 판정, 계정 전환과 SecureStore 삭제까지 확인했다. APK는 `C:/junsu/l2-67b56/android/app/build/outputs/apk/debug/app-debug.apk`다. CMake 제한은 격리 사본의 생성 Gradle에만 적용했다. [CMake 오브젝트 경로 제한](https://cmake.org/cmake/help/v3.22/variable/CMAKE_OBJECT_PATH_MAX.html)

### 재개 지점과 승인

- P2-A-II는 별도 승인 후 `getRuntimeAuth().session`·`api.me`·`sessionAdapter`를 AuthProvider와 보호 HTTP Client에 조립하고, 세대 변경 시 Query 및 화면·앱 생명주기를 연결한다. [코드와 연결 계약](03-ARCHITECTURE.md#p2-a-i-구현과-p2-a-ii-연결점)
- P2-A-III의 화면, P2-A-IV의 실제 HTTPS 연동, Android 실기기·iOS·출시, iOS Keychain 재설치와 백업 복구, P0-S1·P0-S2 전체 실제 통합 및 사용자 승인 보류 항목을 분리한다. [로드맵](05-ROADMAP.md#p2-b-검증과-p2-a-진입-조건)
- App 기준 `676c8bff07c6529b21734894f77f055110fea1df`, FE `fec93cd507b3d6aeca358503ee7e09effb4246c8`, BE `346a91802bcd08bf34479efcc9c77bd9f13a0742`. FE는 깨끗하고 BE 시작 시점 Java 4개 diff와 현재가 일치한다. App 변경은 24개다. 기존 설계 문서 6개, `package.json` 테스트 등록, P1 API 2개와 `DevTools.tsx`, 신규 스크립트 2개와 `AuthStorageProbe.tsx`, `src/features/auth` 11개를 포함한다. 기존 P2-B 문서의 내용을 유지하고 변경 문서 링크 19개를 확인했다. 추가 의존성이나 lock 변경은 없다.

## P2-A-II 애플리케이션 인증 통합

COMPLETED · 2027-01-01 KST. 앱 인증 구현, 로컬 fixture 연동 및 Android 에뮬레이터 검증을 완료했다. App HEAD `8ad16d7670047a2d026a0d8821767f7ed30c656c`는 깨끗하게 시작했다. BE `346a91802bcd08bf34479efcc9c77bd9f13a0742`의 기존 Java 수정 4개는 시작·종료 diff 해시 `3230df61ce47404f175423a583c978bd004112bf`로 일치한다. FE `fec93cd507b3d6aeca358503ee7e09effb4246c8`는 시작·종료 모두 깨끗하다. App에는 이 단계의 27개 변경 파일이 있다. 커밋과 푸시는 수행하지 않았다.

- P2-A.6.0–.9의 구현을 루트에 연결했다. P2-A-II.10의 루프백 서버·개발 모달을 연결했다. [앱 조립 및 후속 공개 인터페이스](03-ARCHITECTURE.md#p2-a-ii-appproviders와-인증-경계)
- Expo Go에서 Fast Refresh 후 화면이 기존 Runtime을 구독하고 HTTP Client가 새 Runtime을 읽는 결함을 재현했다. `runtimeState.ts`에 공용 인스턴스와 연결 준비 상태를 보관하고 양쪽 조립 경로를 통일했다.
- P2-A-II.11에서 Node 26.13.0 `npm.cmd test` 73/73을 확인했다. P0-T·P1·P2-A-I 회귀 51개와 신규 22개다. 실제 React 테스트에서 StrictMode 효과 재실행·구독 해제·재마운트·Runtime 교체·세대별 보호 콘텐츠를 확인했다. 신규 의존성은 React와 동일한 버전으로 고정한 개발 전용 `react-test-renderer@19.3.0` 한 개다. 패키지의 deprecation 안내를 확인했고, 실제 Android 렌더링은 에뮬레이터에서 별도로 검증했다.
- Expo SDK 58.1.5, RN 0.88.2에서 Agent CLI typecheck·lint·`install --check`를 통과했다. 세 개발 opt-in을 켠 Android release JS·source map에서 개발 모듈과 fixture origin·표식을 검사했다. P2-A-II.12에서 TS 모듈 79개의 실행 시점 의존성과 기존 앱 라우트, 문서의 상대 링크 및 `git diff --check`를 점검했다. 바인딩 경합은 실행 중인 API 37 `emulator-5554`를 명시해 해결했다.
- Expo Go에서 다섯 탭·로그인·보호 조회, `/me` 503 뒤 같은 Access 재조회, 일반 503 뒤 회원 유지, 401 세 건과 지연 401에서 각각 회전 1회, 짧은 Access의 포그라운드 회전 1회, 실제 Wi-Fi/모바일 네트워크 단절·복구에서 `/me` 1회와 회전 0회를 확인했다. A→B 전환에서 늦은 개인 조회·쓰기 결과를 버렸고 공개 캐시 1건이 유지됐다. Fast Refresh 재현 후 같은 generation·Access version으로 공통 HTTP 보호 조회가 성공했고 추가 회전은 없었다. 온라인 로그아웃은 `cleared/confirmed`였다.
- 독립 APK의 첫 실행에서 테스트 A를 저장하고 강제 종료 후 PID 변경과 회전 1회·`/me` 1회로 복구했다. 늦은 A 조회·쓰기와 B 전환도 확인했다. 기존 APK의 소켓 유실 시험에서는 동일 Refresh POST를 서버가 두 번 받았다. `app.json`에 본문 재전송을 막는 로컬 CNG 플러그인을 추가하고, 동일 SDK와 테스트 앱 ID `dev.linub.p1verification`로 CNG와 x86_64 `assembleDebug`를 다시 실행했다. 새 격리 APK는 `C:/junsu/l2-67b56/android/app/build/outputs/apk/debug/app-debug.apk`에 있다. 최신 Metro JS를 연결한 새 APK에서 Agent CLI smoke의 bundle·reload·runtime·오류 감시 5초를 통과했다. Expo Go의 CLI smoke는 프로젝트에 네이티브 플러그인이 있어 app 항목이 inconclusive였다. Expo Go의 직접 fixture 시나리오는 해당 런타임에서 실행해 확인했다. [전송 계층 제약](02-INTEGRATION.md#p2-a-ii-앱-인증-전송)
- 새 x86_64 APK에서 소비 이후 실제 소켓 절단을 다시 시험했다. 보호 GET 세 건에서 서버가 받은 Refresh POST는 1건이었다. `refresh-uncertain`으로 보호 콘텐츠를 닫았고 강제 종료 후 재실행과 수동 복구에서 추가 호출은 없었다. 같은 SDK/API 37의 독립 APK에서 오프라인 콜드 스타트는 보호 차단과 회전 0회를 확인했다. 오프라인 로그아웃은 `cleared/unconfirmed`였고 서버 폐기 호출은 0회였다. 네트워크 설정 복원 후 프로세스를 다시 시작해도 익명 상태와 회전 0회를 확인했다. `/about` 진입과 Android 시스템 Back으로 홈 복귀를 확인했다.

fixture 재현은 `node scripts/p2aii-fixture.mjs`로 시작한다. ADB에서 `tcp:8871`을 reverse하고 `EXPO_PUBLIC_APP_ENV=local`과 `EXPO_PUBLIC_LINUB_AUTH_FIXTURE=1`을 설정한 Metro를 로드한다. Home의 Auth Integration 모달에서 서버 통계를 확인할 수 있다. 네이티브 모드 변경은 격리 APK에 재빌드해 적용한다.

P2-A-III는 별도 승인 후 `context/AuthProvider.ts`의 `useAuth`·`ProtectedContent`, `application.ts`의 작업 결과 타입과 `PrivateQueryScope`로 시작한다. 실제 격리 HTTPS, Android 실기기, iOS·Keychain 및 네이티브 전송, 재설치·백업, 운영 DB, 서명 빌드 및 기존 보안 보류 항목은 [로드맵](05-ROADMAP.md#p2-b-검증과-p2-a-진입-조건)에서 관리한다.

## P2-A-III 인증 UI와 내 정보

COMPLETED · 2027-01-01 22:55 KST. 앱 인증 UI, 로컬 fixture 연동과 Android 에뮬레이터 검증을 완료했다. 실제 HTTPS·iOS·출시 검증은 별도 단계다.

| 작업 | 상태와 결과 |
| --- | --- |
| P2-A-III.0 | 기존 엔진·공통 UI·라우터·B-01·웹 약관 원문 확인 |
| P2-A-III.1–.4 | `(auth)` 그룹, 로그인, 코드 기반 가입, v0.1 약관·개인정보처리방침과 필수 동의 연결 |
| P2-A-III.5–.8 | `(member)`의 실제 `/account/profile` 보호, 허용 경로 복귀, 시험·커뮤니티 탭의 진입 안내, 내 정보, 로그아웃·재인증·오프라인 상태 연결 |
| P2-A-III.9 | Node·React, Expo Go와 독립 APK, Android JS export와 공통 검사 통과 |
| P2-A-III.10 | 기능·연동·아키텍처·디자인·로드맵·체크포인트 갱신과 세 저장소 비교 |

- `npm.cmd test` 87/87(이전 73개, 신규 14개), Expo Agent CLI typecheck·lint·`install --check` 통과. 이메일 변경·재발송 경합, 코드 만료·횟수 제한, 응답 유실 이후 가입 재제출 금지, 로그인 중 화면 이탈과 세션 무효화를 확인했다. TS 실행 시점 모듈 98개에서 순환과 공통 UI의 feature 역참조를 검사했고, 9개 route, 문서 링크 및 `git diff --check`를 확인했다. Android release JS·source map에서 개발 fixture 모듈과 origin·표식이 제외됐다.
- Expo Go에서 실제 화면으로 비회원 내 정보, 입력 오류·로그인 실패·비밀번호 표시 전환·완료 키, 코드 발송 및 확인, 필수 미동의 차단, 약관 열람 후 입력 유지, 가입 201과 신규 계정 로그인, 시험 탭 복귀 및 취소 Back, 회원 내 정보와 로그아웃 확인·취소를 확인했다. 웹 약관 원문과 앱의 텍스트 509개 조각, 구조 요소 703개를 대조했다.
- 독립 APK `dev.linub.p1verification`은 P2-A-II의 CNG 플러그인이 포함된 기존 x86_64 파일을 재사용했다. SHA-256 `67ED04EAEF183D0AA5046A0EAAD512AFA68E339903C61B5D1CB09EA14093B030`. 최신 Metro의 실제 로그인 화면에서 테스트 B를 저장하고 새 PID로 시작했다. 오프라인 콜드 스타트에서 보호 정보 차단과 회전 0회, 재연결 후 `/me` 503과 수동 재조회 성공, 이 경로의 회전 1회를 확인했다. 독립 APK에서 Agent CLI smoke의 부팅·reload·runtime·오류 감시 5초를 통과했다.
- 독립 APK의 오프라인 로그아웃에서 기기 종료·서버 종료 미확인 안내 및 원격 POST 0회, 재실행 후 익명 상태를 확인했다. 초기 AVD에서 시스템 설정까지 ADB 입력이 응답하지 않아 스냅숏을 로드하지 않는 콜드 부팅으로 해결했다. 이후 테스트 A로 전환해 이전 정보 차단과 이미지 조회 실패의 기본 Avatar를 확인했다. 보호 프로필에서 백그라운드 전환 뒤 세션이 거절된 같은 PID에서 재로그인 안내와 Android Back의 이전 프로필 제거, 테스트 B 재로그인을 확인했다. Android 시스템 Back으로 앱 정보에서 내 정보 복귀도 확인했다. 복구 화면의 로그인 진입에서도 탭 복귀 대상을 유지하도록 맞췄고 이미 확인된 회원이 시험 복귀 대상의 로그인 링크를 열 때 독립 APK에서 시험 탭으로 돌아갔다.
- 840×1900, 1.5배 글자와 시스템 다크 모드에서 로그인 화면의 문구·입력·버튼 및 앱 라이트 모드를 확인했다. 설정은 시험 전 값으로 복원했다. 스크린샷 12장은 `docs/screenshots/p2aiii/`에 보관한다. [화면 증적](04-DESIGN.md#p2-a-인증-화면-흐름)
- App `2e31c06d1dedacfcc132069695691a0ea7f2a677` (master)는 깨끗하게 시작했고 이번 단계 변경 47개가 작업 트리에 있다. BE `346a91802bcd08bf34479efcc9c77bd9f13a0742` (mobile)의 기존 Java 파일 4개 diff 해시는 시작·종료 모두 `3230df61ce47404f175423a583c978bd004112bf`다. FE `fec93cd507b3d6aeca358503ee7e09effb4246c8` (develop)는 깨끗하다. Agent CLI가 `--go`에서도 자동으로 추가한 네이티브 설정과 의존성은 시작 상태로 돌리고, Metro와 기존 APK를 사용했다. App의 `app.json`, lock, CNG 플러그인은 기준과 일치하며 신규 의존성은 없다. 커밋과 푸시는 수행하지 않았다.

로컬 재현은 `node scripts/p2aii-fixture.mjs`, ADB의 `tcp:8871`·`tcp:8083` reverse, `EXPO_PUBLIC_APP_ENV=local` 및 `EXPO_PUBLIC_LINUB_AUTH_FIXTURE=1`의 `expo start --go --offline --port 8083`을 사용한다. 다음 작업은 별도 승인 후 P2-A-IV에서 격리 HTTPS·DB·메일 수신함을 준비하고 실제 로그인·가입·회전·폐기를 확인하는 것이다. Android 실기기, iOS·Keychain, 백업·재설치, 서명 빌드, 한국어 IME 조합과 Web는 이번 실행 범위에서 각각 미검증 또는 제외로 관리한다. [후속 조건](05-ROADMAP.md#p2-b-검증과-p2-a-진입-조건)


## P2-A-IV 실제 백엔드 인증 통합

갱신 2027-01-02 09:28:06 +09:00. 전체 COMPLETED. Android 에뮬레이터의 실제 인증 통합 조건을 충족했다. P2-A-III의 증적은 위에 보존한다.

| 작업 | 상태 | 근거 또는 다음 작업 |
| --- | --- | --- |
| P2-A-IV.0 | COMPLETED | 실제 App 인증 모듈과 BE 작업 트리의 연동 경계를 확인했다. 시작 회귀 87/87, 이전 APK SHA-256 일치. |
| P2-A-IV.1.1 | COMPLETED | BE 작업 트리의 격리 사본을 JDK 21에서 `bootJar --offline`으로 빌드했다. MySQL 8.0.38 REPEATABLE-READ, 빈 `linub_verify`, 수신 전용 SMTP, 임시 JWT·파일 경로를 사용한다. |
| P2-A-IV.1.2 | COMPLETED | API 37에서 fixture를 끄고 staging의 service namespace로 TLS 접속과 `/me`를 확인했다. 호스트 TLS는 신뢰하지 않은 CA와 불일치 SAN을 거부했다. |
| P2-A-IV.2.1 | COMPLETED | Android 정상 로그인·시험 탭 복귀·회원 상세와 SecureStore를 확인했다. 잘못된 형식·자격·계정 상태·연결 실패·503·로그인 커밋 후 응답 유실의 안내와 재시도 횟수를 확인했다. |
| P2-A-IV.2.2 | COMPLETED | 실제 SMTP 계약, 코드 오류·기간·소비·409, Android의 발송·재발송·입력 오류·약관·가입 후 로그인, 메일 발송과 가입 커밋 이후 응답 유실을 확인했다. |
| P2-A-IV.3.1 | COMPLETED | 같은 세대의 실제 보호 401 4개, refresh POST 1회, 재조회 성공 3개와 요청 취소 1개, 새 Credential 1개, Access Version +1. |
| P2-A-IV.3.2 | COMPLETED | 재사용·access, idle, absolute 만료·5세션 상한·다른 세션 유지를 격리 TLS와 DB에서 확인했다. Android에서 폐기된 세션의 접근 거절과 재로그인 안내를 확인했다. |
| P2-A-IV.4 | COMPLETED | Android PID 변경 및 복구·503·연결 유실·오프라인 콜드 스타트·정상 및 오프라인 로그아웃을 확인했다. A의 늦은 /me·보호 조회·PATCH 뒤 B의 데이터만 표시됐고 공개 Query는 유지됐다. |
| P2-A-IV.5 | COMPLETED | 기존 웹 로그인·가입·Secure 쿠키·재발급·로그아웃, 모바일 구분, 미인증 401·인가 403·알림 행 소유권을 HTTPS API로 확인했다. |
| P2-A-IV.6 | COMPLETED | 실제 커밋 후 HTTPS 응답을 끊었다. refresh POST 1건, 소비·새 Credential 각 1건, Android와 프록시 자동 재전송 0건, PID 변경 및 수동 복구 후 추가 전송 0건. 다른 origin 리다이렉트는 요청 전달 0건. |
| P2-A-IV.7 | COMPLETED | Android SecureStore 암호문·설치 표식·분리된 fixture 저장 영역, 환경·origin 변경, 불일치 SAN을 확인했다. 전용 앱 ID에서 삭제·재설치 후 익명과 이전 refresh 전송 0건을 확인했다. |
| P2-A-IV.8.1 | COMPLETED | 서비스 코드 결함은 재현되지 않았다. 실제 API·UI 검증 도구를 추가했고 기존 87/87, TypeScript, lint, SDK 호환성, 순환 의존성·평문 저장 검사 및 Android smoke를 통과했다. |
| P2-A-IV.8.2 | COMPLETED | Android Hermes export와 소스맵 및 Gradle release 리소스에서 fixture·검증 도구·CA 제외를 확인했다. 문서와 Git 범위를 확인하고 전용 프로세스와 테스트 앱을 종료했다. |

시작 기준은 App f720ef926848fd39d680e60b04f5f65852163eca (master) clean, FE fec93cd507b3d6aeca358503ee7e09effb4246c8 (develop) clean, BE 346a91802bcd08bf34479efcc9c77bd9f13a0742 (mobile) 기존 수정 4개다. BE diff 식별값은 3230df61ce47404f175423a583c978bd004112bf이며 index는 clean이다.

검증 중 BE의 `2f772b4edc8cc2e901ec3d414b1eb9a9a9d715b1` (`security`) 커밋을 확인했다. 해당 커밋과 시작 시 기존 수정의 diff 식별값이 일치한다. 격리 빌드에 사용한 Java 사본과 현재 원본 Java를 파일별 SHA-256으로 비교했고 차이는 0개였다.

- Android 재현 APK는 `dev.linub.p2aiv`, x86_64, API 37 에뮬레이터용이며 SHA-256은 `078F000987DFC0209C644FDA7B026E862F9F5B668D82C1B4BE800CE0FC6B7F7C`이다. 신규 CA를 신뢰하기 위해 기존 APK의 검증용 사본에서 Expo CNG로 새 debug 바이너리를 생성했다.
- `npm.cmd test` 87/87, `contracts.py` 9개 검증 묶음, `android.py` 18개 실제 Android 시나리오가 통과했다. 별도의 새 DB에서 프로필 이미지 전환, 가입 증명 만료·소비·409와 인증 POST 중복 탭을 확인했다. `npx.cmd --yes @expo/agent-cli typecheck`, `lint`, `install --check`, `smoke --android --no-start --no-reload --no-screenshot`, `git diff --check`를 통과했다. Android Metro는 기존 `unstable_settings.initialRouteName`에 대해 사용 중단 예정 경고를 냈다. 해당 라우트들의 실제 앱 동작과 통합 검증은 통과했다.
- 원본 App `f720ef9`의 변경은 설계 문서 6개와 `scripts/p2aiv/`로 한정한다. 앱 런타임, 의존성·lock, CNG 및 배포 설정의 diff는 없다. BE는 `2f772b4`, FE는 `fec93cd5`에서 clean이다. 이번 작업에서 BE·FE 편집, 커밋 및 푸시는 수행하지 않았다.
- 격리 Spring·MySQL·SMTP·HTTPS 프록시, Metro, 에뮬레이터와 전용 ADB를 종료했다. 자동 승인 검토에서 격리 디렉터리 전체의 재귀 삭제가 차단됐다. 임시 서명 키와 자격 설정 파일은 개별로 삭제했으며 `C:/junsu/liv-ef1cf/`에는 정지된 합성 DB, 인증서 공개 파일, 빌드와 로그가 남아 있다.
- 다음 단계는 사용자 승인 후 P3다. P3 회원 기능의 권한과 공용 출시 조건은 [로드맵](05-ROADMAP.md#p2-b-검증과-p2-a-진입-조건)을 따른다. 운영 DB, Android 실기기·정식 ABI, iOS·Keychain·POST 전송, 실제 백업 복원, 서명 Preview/Release와 웹 브라우저 UI는 후속 검증 항목이다.

재현 도구는 [scripts/p2aiv](../scripts/p2aiv/)에 둔다.

1. 원본 BE의 작업 트리를 짧은 별도 경로에 복사하고 사본의 `application.properties`를 비운다. JDK 21로 `gradlew.bat bootJar --offline`을 실행한다. `sandbox.py <run-dir> <jar> <java> <mysql-directory> --openssl <openssl.exe>`는 빈 DB, 로컬 SMTP, 루프백 TLS와 제어 포트를 연다. API 19443, 잘못된 SAN 19444, 리다이렉트 관측기 19445를 사용하며 backend 18782, MySQL 33318, SMTP 11026, 제어 19880은 호스트 루프백에 한정한다.
2. 별도 앱 사본은 `dev.linub.p2aiv`와 Expo SDK 58용 Expo Dev Client를 사용한다. 사본 config에 기존 재전송 플러그인과 검증용 `debug-trust.cjs`를 추가하고 `LINUB_P2AIV_CA`로 생성한 CA의 공개 파일을 지정한다. `npx.cmd expo prebuild --platform android --no-install` 후 격리 Android 디렉터리에서 `gradlew.bat ':app:assembleDebug' '-PreactNativeArchitectures=x86_64' '-Pandroid.builder.sdkDownload=false' --offline --console=plain`으로 빌드한다.
3. `prepare_metro.py <isolated-app>`를 실행하고 사본의 `.env.local`에 `EXPO_PUBLIC_APP_ENV=staging`, `EXPO_PUBLIC_API_BASE_URL=https://127.0.0.1:19443`, `EXPO_PUBLIC_LINUB_AUTH_FIXTURE=0`, `EXPO_PUBLIC_LINUB_SERVICE_AUTH_CHECK=1`을 지정한다. 독립 앱에 8083, 19443, 19444, 19445만 ADB reverse로 연결하고 Metro는 `npx.cmd expo start --dev-client --localhost --port 8083`으로 실행한다. 실제 계정은 `contracts.py`가 합성한다. ADB 대상은 이 검증의 `emulator-5554`, 전용 서버 포트는 5038이다.
4. `android.py <run-dir> <scenarios...>`는 지정한 순서대로 실행한다. `login`은 익명 화면에서 A로 로그인한다. `rotation`, `restore`, `offline`은 로그인된 A를 사용하고, `login-errors`, `signup`, `signup-loss`, `signup-email-errors`, `signup-proof-errors`, `late-profile`, `profile-image`는 익명 상태에서 시작한다. `account-switch`, `rotation-loss`, `revoked`, `at-rest`, `reinstall`은 A 로그인 뒤 개별 실행한다. `wrong-origin`과 `environment-scope`는 준비한 A의 저장 레코드를 두고 Metro의 환경을 바꾼 경우에 실행한다. 완료 후 격리 디렉터리에 `stop` 파일을 만들어 Spring과 MySQL, SMTP 및 프록시를 종료한다.
