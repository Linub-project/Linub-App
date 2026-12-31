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
