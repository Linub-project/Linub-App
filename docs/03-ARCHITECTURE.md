# Linub 앱 기술 설계

## 초기 분석 기준점

- **App 확인** `package.json`, npm `package-lock.json` 및 설치본이 일치한다. Expo 58.1.5, React Native 0.88.2, React 19.3.0, TypeScript 6.0.3, Expo Router 58.1.2, Expo Image 58.0.19, Safe Area Context 5.11.1이며 Node 26.13.0과 npm.cmd 11.20.0을 확인했다. 패키지 engines의 Node 교집합에 해당하는 LTS 24.x(24.3 이상)를 CI 후보로 두고 EAS 이미지와 검증한다.
- **App 확인** `app.json`은 portrait, 자동 UI 스타일, `linubapp` scheme, Expo Router·splash 플러그인, typedRoutes·React Compiler 실험, Android predictive back false, 예제 아이콘 및 웹 서버 출력이다. 네이티브 디렉터리, EAS 프로필, 앱 ID 및 인증/스토리지 패키지 직접 선언은 확인되지 않았다. `tsconfig.json`은 strict, `@/* → src/*`, `@/assets/* → assets/*`다. `src/app/_layout.tsx`에 splash/테마와 `components/app-tabs.tsx`의 Home/Explore NativeTabs 예제가 있고 웹 대응 파일도 있다. 실행 검증은 사용자 제공 상태이며 이번 조사에서 앱을 실행하지 않았다.
- **FE 확인** `Vite 6 / React 19 / JavaScript JSX / React Router 7 / styled-components 6 / Axios`를 `package.json`에서 확인했다. Vercel SPA rewrite, `vite.config.js`의 `@` 별칭과 global=window, `VITE_BACKEND_URL`을 사용한다. `src/main.jsx`가 Auth/Toast/CompareQueue/ExamFree/ProblemReview Context와 CSS를 연결하고, `pages`는 `components` 트리, `apis` 도메인 모듈과 `utils`·`constants`를 조립한다. 주요 API 함수는 동사+자원, 핸들러는 handle 접두사, 스타일은 `import * as S`를 사용한다. 서버 데이터는 화면별 effect/state에 대부분 위치한다. `localStorage`/sessionStorage 사용은 src 검색에서 발견되지 않았고 인증 영속성은 쿠키에 의존한다. 브라우저 결합 상세는 아래 재사용 표를 따른다.
- **작업 환경** PowerShell에서 npm.ps1 실행 정책 제한이 있어 npm.cmd로 버전을 확인했다. 현재 Windows는 iOS 네이티브 실행 검증 제약이 있으며 adb는 PATH에서 검출되지 않았다. Android는 기존 실행 환경을 재검증한 뒤 기준 기기로 사용한다. 실제 EAS credentials·환경 분기·기기 등록은 착수 후 확인한다.

## 기술 스택 선정

현재 SDK 기준 API·공식 지원과 저장소 릴리스 기록을 확인했다. 정확한 조합으로의 설치, New Architecture·React Compiler·기기 실행은 후속 단계의 검증 조건이다. Expo 패키지 버전 확인에는 설치된 `node_modules/expo/bundledNativeModules.json`도 사용했다.

| 역할 | 확정안 | 근거 및 대안 |
| --- | --- | --- |
| 앱 런타임 | 기존 RN 0.88 / Expo SDK 58 / React 19 / TS strict | 현재 템플릿과 CNG를 우선, SDK 변경은 필요성과 회귀 근거가 있을 때. [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) |
| 내비게이션 | 기존 Expo Router, Stack + JS Tabs | 파일 라우팅·typed routes, 시험 하단바 숨김 및 접근 제어 조합 지원. 템플릿 NativeTabs와 Drawer 비교는 [DESIGN](04-DESIGN.md#내비게이션-선정). [Router SDK](https://docs.expo.dev/versions/v58.0.0/sdk/router/), [Protected routes](https://docs.expo.dev/router/advanced/protected/) |
| 스타일 | RN StyleSheet와 타입이 있는 토큰 | CSS DOM 의존을 해소하고 별도 스타일 런타임을 줄인다. styled-components/native는 공식 RN 사용법과 릴리스가 확인되나 FE의 CSS 변수·미디어쿼리·표 CSS는 직접 가져올 수 없어 초기 비용 이득이 적다. [StyleSheet 0.88](https://reactnative.dev/docs/0.88/stylesheet), [styled-components Native](https://styled-components.com/docs/basics#react-native), [릴리스](https://github.com/styled-components/styled-components/releases) |
| 전역 UI 상태 | React Context·useReducer·화면 local state | 세션과 토스트만 전역, 비교 큐/풀이 드래프트는 기능 범위로 둔다. Zustand는 공식 문서와 릴리스가 확인되며 독립 셀렉터가 필요한 실제 병목 시에만 검토한다. [Zustand docs](https://zustand.docs.pmnd.rs/getting-started/introduction), [릴리스](https://github.com/pmndrs/zustand/releases) |
| 서버 상태 | TanStack Query v5 | paged lists, 요청 병합·취소, 시험/내 정보/알림 갱신에 사용. 앱 foreground와 연결 상태는 RN 연동을 구현한다. effect 단독은 화면별 경합 방어가 반복된다. [RN 가이드](https://tanstack.com/query/latest/docs/framework/react/react-native), [릴리스](https://github.com/TanStack/query/releases) |
| HTTP | `expo/fetch` + 앱 전용 클라이언트 | Base URL, status/empty/json 처리, AbortSignal, Bearer 갱신 조정이 한곳에 있다. 기존 Axios 인터셉터의 오류 분류와 동시 갱신 설계를 참고한다. 네이티브 multipart와 파일 전송은 해당 전송 계약을 따른다. [P1 연동](02-INTEGRATION.md#p1-환경과-http-client), [Axios 문서](https://axios-http.com/docs/intro), [릴리스](https://github.com/axios/axios/releases) |
| 보안 저장 | Access Token 메모리, Expo SecureStore | 승인된 B-01의 refresh와 갱신 진행 표시를 보관. Expo 58 권장 ~58.0.4. 플랫폼 백업·재설치 정책과 삭제 확인. [Expo SecureStore SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/) |
| 로컬 저장 | F-APP-05 진행 메타데이터용 AsyncStorage | 승인된 프로세스 종료 복구에 필요하다. 메타데이터만 저장하며 사용자 비밀과 비공개 원문은 영속 query cache에 넣지 않는다. Expo 목록 2.2.0. [AsyncStorage](https://react-native-async-storage.github.io/async-storage/docs/usage/), [릴리스](https://github.com/react-native-async-storage/async-storage/releases) |
| 파일·클립보드·연결 | 기존 expo-image, 필요한 단계에 SDK 호환 FileSystem, Sharing, ImagePicker, DocumentPicker, Clipboard, NetInfo | 적용 지점은 [INTEGRATION](02-INTEGRATION.md#파일-이미지-및-민감자료) 및 [DESIGN](04-DESIGN.md). NetInfo는 offline 표시 및 Query onlineManager, expo-image는 썸네일에 사용. [Expo NetInfo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/netinfo/), [Expo Image SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/image/), [Expo Clipboard SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/clipboard/) |
| 패키지·빌드 | npm lock + EAS Build/Submit + CNG | 현 lock 유지, native 요구를 app config/plugin으로 선언. 필요 시 로컬 Android Development Build와 EAS iOS 빌드, OTA는 호환 정책 확정 뒤. [EAS Build](https://docs.expo.dev/build/introduction/), [Development Builds](https://docs.expo.dev/develop/development-builds/introduction/) |

## 모듈과 상태 책임

### P1에서 구현한 구조

| 경로 | 책임 |
| --- | --- |
| `src/app/_layout.tsx`, `(tabs)`, `about.tsx`, `+not-found.tsx` | 로컬 폰트 준비와 루트 Stack, 다섯 탭 및 Stack 화면 조립 |
| `src/features/{home,dictionary,exam,community,account}` | 각 탭 진입 화면과 앱 버전 안내. 화면에서 입력값과 일시적인 UI 상태를 소유한다. |
| `src/components/{ui,layout,feedback}`, `src/theme` | RN 기반 공통 컴포넌트, 레이아웃, 상태 표현 및 토큰. 가상 목록이 필요한 화면은 `Screen`을 사용한다. |
| `src/providers/AppProviders.tsx`, `src/query` | 밝은 Navigation 테마, 시스템 바, QueryClient 및 화면 피드백 Provider. AppState와 NetInfo 구독을 루트의 수명에 맞춰 해제한다. |
| `src/config`, `src/api`, `src/utils` | 공개 환경 검사, fetch·공통 오류·Spring Page, 서울 시간 표시 및 파일 정책. 이전 P0-T 파일 정책의 소비자도 `utils/files.ts`를 사용한다. |
| `src/dev`, `src/spikes` | 네이티브 개발 모드의 명시적 opt-in 도구와 기존 P0-T 구현. Home에서 별도의 전체 화면 도구를 열며 하단 탭과 라우트 트리에는 도구 항목을 추가하지 않는다. |

`AppProviders`와 인증 런타임은 같은 `appQueryClient`를 사용한다. Toast는 React Context와 reducer의 짧은 대기열에 보관한다. 새 기능에서는 필요한 화면에서 인라인 상태와 Toast를 선택한다. 갱신 중인 화면은 기존 데이터를 보존하는 방향으로 구현한다. 화면 전환, 입력과 로딩 표시의 스타일은 [DESIGN](04-DESIGN.md#p1-공통-ui-사용-규칙)을 따른다.

`createQueryClient`는 기본 staleTime 60초로 시작하고 각 데이터의 갱신 주기를 화면에서 지정할 수 있다. Query와 Mutation의 재시도는 기본 비활성이다. 순수 조회에만 `safeReadRetry`를 넣어 네트워크·timeout·502/503/504에서 최대 한 번 다시 시도한다. 조회처럼 보이는 상태 변경 GET도 기본값을 유지한다. 포그라운드·연결 복구에서는 활성 stale 데이터가 갱신될 수 있다. Expo Go의 loopback 조회 fixture와 온라인 상태는 개발 Showcase에서 확인할 수 있다. [TanStack Query React Native](https://tanstack.com/query/v5/docs/framework/react/react-native)

`publicQueryKey`는 환경과 origin을, `privateQueryKey`는 그에 더해 userId와 generation을 포함한다. P2에서는 로그아웃·계정 전환에서 세대를 먼저 바꾸고 `removePrivateQueries`로 이전 세대의 요청을 취소·정리한다. 읽기 함수는 Query의 signal을 공통 HTTP Client까지 전달한다. query cache는 프로세스 메모리에 있다. 자격증명, 갱신 조정과 토큰 저장은 [P2 인증 계약](#모바일-인증-상태와-http-client)을 따른다.

### 단계별 목표 구조

```text
src/
  app/              # routes, layouts, route param / guard
  features/
    home/ auth/ dictionary/ search/ exam/ learning/
    community/ notifications/ account/ contribution/ support/ guide/
  components/ui/   # Input, Button, EmptyState, Screen, feedback
  components/content/ # Markdown, CodeBlock, image / attachment presentation
  api/              # request client, errors, paging/serialization
  theme/            # semantic colors, typography, spacing, metrics
  config/           # validated public environment
  utils/            # measured shared pure utilities
```

경로별 파일은 [DESIGN](04-DESIGN.md#라우터-파일-구조)에 둔다. 경로는 입력 파라미터 검사와 screen 조립만 수행한다. 기능 폴더에는 실제 필요한 화면·컴포넌트·query/mutation·타입·순수 규칙만 생성한다. auth가 session과 갱신을 소유한다. `api`는 auth의 요청 토큰/갱신 계약을 주입받되 화면을 import하지 않고, 개별 feature API는 DTO와 query key를 관리한다. UI 컴포넌트는 feature를 역참조하지 않는다. API DTO·enum과 view model을 경계에서 변환한다. 국소 DTO는 기능 모듈에 두고 공통 Page와 ApiError처럼 실제 공유 계약만 API 계층에 둔다.

| 상태 | 소유자 및 수명 | 갱신 기준 |
| --- | --- | --- |
| 인증 | 루트 AuthProvider와 reducer. [상태 전이](#모바일-인증-상태와-http-client) 참조 | session generation·userId별 요청, query 및 로컬 데이터를 분리 |
| 공개 정보 | Query 키 예시 `['dictionary','detail',id]`, `['search',type,keyword,page]` | AbortSignal, 조건 전환 시 stale 응답 격리, 조회만 재시도. 목록 staleTime은 초기 60초 제안. 정적 콘텐츠는 번들 |
| 개인 서버 정보 | `['user',userId,'notifications']`, 세션·메모·문의 등 기능별 키. 문의 비밀번호 조회는 메모리 요청 | mutation 성공 후 상세 갱신·관련 목록 invalidate. 알림은 화면 진입/수동 갱신, 시험 세션은 복귀 즉시 확인 |
| 화면/드래프트 | 입력값, 탭, 문제 번호와 로컬 선택은 화면. 비교 큐는 사전 흐름, 자유·복습은 시험 흐름에서 명시적 종료까지 | [학습 진행 복구](#학습-진행-복구)에서 저장 스키마와 수명 관리 |
| 표시 시간·연결 | AppState, 화면 포커스, NetInfo는 공통 wiring. 문항별 미반영 상태는 해당 화면 | foreground에서 경과 시간을 서버 세션으로 보정. 오프라인 중 서버 변경 버튼에 상태를 표시하고 요청을 자동 큐에 넣지 않는다 |

환경과 배포별 값의 검증은 [개발 및 배포 환경](#개발-및-배포-환경)에서 관리한다.

## 독립 재사용

| 수준 | FE 코드와 판단 |
| --- | --- |
| 거의 그대로 | `utils/scoreCalculator.js` 순수 점수 계산, `utils/stringUtil.js` 순수 문자열 확인, enum 표기의 상수 데이터. TS 타입과 실제 사용처 및 단위 테스트를 붙여 앱으로 독립 반영 |
| 일부 수정 | `utils/dateFormatter.js` 시간 포맷은 순수화 가능하며 날짜 파싱의 시간대는 수정. `contexts/compareQueueContext.jsx` 최대 2·동일 타입 정책을 순수 reducer로 이식. `examEntry/scopeSection`의 선택 규칙, `problemRequest`의 폼 모델과 검증을 TS로 재정리. `constants/sectionConfig.js`는 DOM 컴포넌트 결합을 제거하고 데이터별 조건을 참고 |
| 설계만 참고 | `apis/instance.js`의 single-flight, AuthContext의 부팅 시 복구 순서, 화면별 상태·문구, `utils/*Styler.js` 의미별 토큰 매핑. API ID와 필드는 [INTEGRATION](02-INTEGRATION.md)을 기준으로 작성 |
| 네이티브 재구현 | React Router history/DOM, styled CSS와 HTML 표, resize observer/canvas ForceGraph, Portal·document 이벤트, navigator.clipboard, file input·object URL, xterm(제외)과 `frameUtils.isEmbedded`. ReactMarkdown의 웹 렌더러 대신 문법 AST와 제한된 RN 컴포넌트 매핑. 안내·약관 JSX는 텍스트와 구조를 옮긴다. [remark 릴리스](https://github.com/remarkjs/remark/releases) |

## 성능, 운영 및 위험

- 페이지 기반 API는 FlatList/SectionList로 스크롤을 이어가고, refresh와 pagination 로딩을 구분한다. 긴 코드와 표는 본문 스크롤과 충돌하지 않게 제한한다. 이미지 디코딩·그래프 노드 상한을 실데이터 규모의 격리 fixture 및 중급 Android에서 프로파일링한다. 글리프·큰 글씨가 로딩 화면을 바꾸지 않게 폰트 준비 상태를 관리한다.
- 플랫폼 파일은 동일 계약에서 Native 차이가 발생하는 부분에만 `.android.ts`/`.ios.ts`로 분리한다. 양 플랫폼 공통 코드를 정상 진입 경로로 유지한다. Expo Go는 템플릿과 번들 모듈 smoke, Development Build는 앱 ID·네이티브 설정·실기기 통합, preview/release는 서명·권한·스토어 배포 동작에 사용한다.
- CNG는 `app.json`/config plugins 기준으로 설정한다. 개발 클라이언트, 내부 preview, production 3개 EAS 프로필을 설계하고 Android applicationId·iOS bundle identifier, signing, owner/projectId와 버전 증가 정책을 승인 후 설정한다. 기기 연결·딥링크·공유 검증은 [ROADMAP](05-ROADMAP.md)에서 추적한다.
- **R-ARCH-01 (P1)** SDK 패키지 해석과 새 네이티브 모듈은 Expo Go/Development/Release의 동작 차이를 만든다. 변경별 Expo 호환 체크와 플랫폼별 development build 확인을 완료 조건으로 둔다. RuntimeVersion을 정의하기 전 OTA 배포를 보류한다.
- **R-ARCH-02 (P1)** 앱 종료·연결 손실 때 자유 풀이/복습/출제 메모리가 사라지고 서버 작업이 중복될 수 있다. 자유·복습은 [학습 진행 복구](#학습-진행-복구)를 적용하고 서버 mutation 결과는 조회로 확인한다. 백그라운드 강제 종료와 계정 전환 fixture에서 UI 및 데이터 소유권을 검증한다.
- **R-ARCH-03 (P1)** 미인가 링크 및 계정 데이터 섞임은 앱 라우트와 Query 캐시 경계에서 발생할 수 있다. 인증 복구 전 보호 경로 렌더를 기다리고, logout 시 scope를 폐기하며 앱 링크/취소/만료 테스트를 한다. 통신·자료 위험은 [INTEGRATION](02-INTEGRATION.md)을 기준으로 한다.
## 모바일 인증 상태와 HTTP Client

`features/auth`가 세션 Coordinator, SecureStore 어댑터, 인증 API 호출과 single-flight를 소유한다. `AppProviders`는 `getRuntimeAuth()`와 공용 QueryClient를 루트에 연결한다. 서버 토큰·세션·전송·오류 계약은 [연동 문서](02-INTEGRATION.md#p2-a-ii-앱-인증-전송)를 따른다.

| 상태 | 전환과 처리 |
| --- | --- |
| `booting` | 설치 표식 확인 후 SecureStore 읽기. 신규 설치에서 이전 Keychain 값은 먼저 삭제한다. 자격 없음은 anonymous, 손상은 재로그인, 저장소 일시 장애는 recoverable. 저장된 idle 기한 만료 또는 pending 세션은 자동 재전송 없이 재인증으로 보낸다. 정상 레코드는 refresh 후 새 값 저장과 me 성공까지 보호 화면을 보류한다. |
| `anonymous` | 앱 회원가입은 A-MAIL-02→A-MAIL-01→A-MOB-04→로그인 순이다. 실제 코드·비밀번호는 화면 메모리에만 둔다. 최초 로그인에서 토큰 쌍을 검증하고 보안 저장을 완료한 뒤 Access를 메모리에 두고 me를 조회한다. me 성공 후 사용자와 세대가 맞으면 안전한 원래 경로 또는 홈으로 이동한다. 저장 실패는 자격을 게시하지 않고 수신한 refresh로 원격 폐기를 최선 노력하며 새 로그인을 안내한다. |
| `authenticated` | 현재 세대와 사용자 키로만 보호 화면·캐시를 연다. Access 만료가 임박하거나 서버에서 현재 세대의 보호 요청에 401이 오면 갱신을 평가한다. me가 일시 실패하면 서버 자격을 보존한 채 recoverable에서 me를 다시 확인한다. |
| `refreshing` | 세대별 하나의 Promise. 전송 전에 같은 보안 레코드에 pending을 저장한다. 성공 응답을 검증하고 새 refresh·만료 시각으로 단일 교체한 후 메모리 Access를 갱신한다. 동일 세대의 명시적 안전 GET만 한 번 재전송한다. 저장 실패·잘못된 성공 응답·요청 유실에서는 pending을 남기고 옛 자격을 재전송하지 않는다. |
| `recoverable` | 네트워크 미연결, 저장소 일시 장애, me의 5xx·빈 503을 안내한다. me 재조회와 토큰 회전을 구분한다. 확실한 전송 전 실패는 원래 레코드의 pending을 되돌릴 수 있지만 fetch 인계 이후 타임아웃·취소·네트워크 오류는 전송 여부 미확인으로 본다. |
| `reauthRequired` | `MOBILE_AUTH_002`, idle 만료, 해결되지 않은 pending 또는 교체 실패로 안전하게 자동 재개할 수 없는 상태. 모바일 refresh의 빈 401은 확정 폐기와 구분한다. 이 경우 이전 토큰을 재전송하지 않고 연결 오류/재로그인 동선을 제공한다. 사용자 재인증을 시작할 때 기존 레코드와 캐시를 안전하게 정리한다. |
| `signingOut`·`switching` | 먼저 세대를 증가시키고 이전 요청·갱신·저장 결과를 차단한다. 보호 콘텐츠와 개인 Query를 정리하고 SecureStore 삭제 결과를 확인한다. 읽어 둔 해당 세션의 refresh는 메모리에서만 제한된 시간 동안 원격 logout에 사용한다. 오프라인·타임아웃은 로컬 종료와 서버 폐기 미확인으로 나눈다. 새 계정은 이전 정리가 끝난 뒤 보호 범위를 연다. 보호 라우터와 기능별 개인 파일 정리는 해당 화면·기능 단계에 연결한다. |

### P1 인터페이스 적용

- `src/api/client.ts`의 `getSession`은 현재 세대와 메모리 Access를 반환한다. 앱의 로그인·가입·이메일·갱신·로그아웃을 공개 전송으로 호출해 Bearer 주입과 interceptor 재진입을 피한다. `/me`와 보호 API는 `auth: 'required'`다. `src/api/runtimeClient.ts`는 명명된 `expo/fetch`로 origin·리다이렉트·쿠키 정책을 유지한다.
- `onUnauthorized({generation,accessVersion,replayAllowed,signal})`는 보호 요청의 HTTP 401에서 발송 당시의 세대와 Access 버전을 사용한다. 이미 교체된 버전에서 온 401은 현재 Access로 안전 GET을 최대 한 번 재전송할 수 있다. 보호 경로의 빈 401은 후보지만 만료 전용 신호는 아니다. 비멱등 요청은 새 Access가 생겨도 자동 재전송하지 않는다. 개별 호출의 abort는 그 호출의 대기만 취소하며 공유 회전은 세션 수명에서 관리한다.
- `src/api/errors.ts`는 401·403·503을 각각 authentication·forbidden·server로 분류하고 `status`를 보존한다. `client.ts`의 network/timeout/cancelled에는 서버 도달 보장이 없다. `src/config/environment.ts`의 요청 전 설정 검사, offline 상태 및 디스패치 경계를 호출자가 따로 기록한다. `ApiError`에 raw headers, 토큰, 입력 원문을 저장하지 않는다.
- `src/query/client.ts`의 `privateQueryKey`는 환경·origin·userId·generation을 구분한다. 세대를 먼저 증가시킨 뒤 `removePrivateQueries`로 해당 prefix를 취소·제거한다. 공개 캐시는 유지하고 Query 캐시 영속 저장은 도입하지 않는다. `connectivity.ts`의 foreground/online 갱신은 자동 Refresh를 둘 이상 만들지 않도록 coordinator를 통한다.
- `src/spikes/secureStorage/record.ts`는 version·owner·refreshCredential·refreshPending의 검증 방식을 참고한다. P2-A 실제 단일 레코드에는 refresh와 검증한 UTC 만료, 스키마 버전, 설치·세션 연결 값, pending 표시를 둔다. 최초 로그인에서는 me 성공 전 임시 레코드로 관리한 뒤 확인한 사용자 ID를 연결한다. ID와 화면 권한은 서버 me로 확정한다. Access·비밀번호·이메일 코드를 AsyncStorage나 Query에 기록하지 않는다. 설치 표식은 비밀이 없는 별도 로컬 값이다. 독립 앱에서 삭제·재설치, 백업, iOS Keychain 잔존과 잠긴 저장소를 검증한다. [Expo SecureStore SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/)

### P2-A-I 구현과 P2-A-II 연결점

| 경로 및 인터페이스 | 실구현 |
| --- | --- |
| `features/auth/api`, `validation` | B-01 타입·입력·응답의 단일 계약. 범용 Client의 `expectedStatus/onDispatch/accessVersion`을 사용한다. [연동 계약](02-INTEGRATION.md#p2-a-i-앱-api-구현) |
| `storage/sessionRecord.ts` | `schemaVersion:1`, `installationId`, `environment`, `origin`, `sessionRecordId`, nullable `userId`, `refreshToken`, `refreshExpiresAt`, `refreshPending`. Access와 가입 증명은 저장하지 않는다. |
| `storage/installation.ts`, `sessionStorage.ts` | 비밀 없는 `{version,id,blocked}` 표식은 AsyncStorage. `service`와 `fixture` 키를 분리한다. 표식이 없으면 이전 SecureStore 삭제와 읽기 확인 후 설치 ID를 생성한다. 플랫폼 UUID는 기존 Expo `uuid.v4`를 이용한다. |
| `storage/nativeSessionStorage.ts` | `WHEN_UNLOCKED_THIS_DEVICE_ONLY` SecureStore 어댑터. iOS Keychain과 Android Auto Backup의 실제 재설치 검증은 플랫폼 게이트다. |
| `session/coordinator.ts` | React와 독립. `snapshot()`, `restore()`, `beginLogin()`·`rejectLogin()`·`acceptLogin()`, `profileAccess()`·`confirmUser()`·`profileUnavailable()`, `refresh()`·`signOut()`를 제공한다. |
| `features/auth/runtime.ts` | 현재 `getRuntimeAuth()`는 `application.ts`의 단일 `AuthApplication`을 보관한다. 환경에 따라 초기화가 불가능하면 `null`을 반환한다. [현재 연결](#p2-a-ii-appproviders와-인증-경계) |

한 저장소 인스턴스에서 쓰기·삭제를 FIFO로 수행하며 SecureStore와 표식의 쓰기·삭제는 다시 읽어 확인한다. 종료 시 세대를 먼저 바꾸고, 앞서 시작한 네이티브 쓰기 뒤에 차단 표식과 삭제가 이어진다. SecureStore 삭제가 실패해도 차단 표식이 남으면 재실행 시 해당 자격을 복구하지 않는다. 두 저장소가 동시에 실패해 지속 상태를 확인할 수 없으면 `unconfirmed`와 현재 프로세스 차단으로 표시한다. 저장소 간 원자적 커밋은 전제하지 않는다.

정상 회전은 같은 세대에서 Access version만 증가시킨다. 동일 세대에서 공유 Promise 한 개를 사용하고, 각 호출의 취소는 공유 갱신과 분리한다. 회전 전 pending 기록, 회전 후 레코드 교체 확인 순으로 Access를 게시한다. 로그인·로그아웃·사용자 변경 이후의 늦은 결과는 세대 또는 Access 버전 비교에서 제외한다. 응답 유실에서 pending은 콜드 스타트 재전송을 막는다.

### P2-A-II AppProviders와 인증 경계

`runtime.ts`는 실행당 `AuthApplication` 한 개를 지연 생성한다. 해당 모듈은 SDK의 fetch·보안 저장소·환경·기존 Query 생명주기만 조립한다. 런타임과 QueryClient는 생성 모듈에 대한 실행 시점 의존성이 없는 `runtimeState.ts`에 보관한다. Fast Refresh 중 생성 모듈이 다시 평가돼도 Provider와 공통 Client는 같은 인스턴스를 읽는다. `application.ts`는 React에 의존하지 않으며 로그인·복구·종료와 Query 정리를 실행한다. `context/AuthProvider.ts`는 루트에 한 번 마운트하고 `useSyncExternalStore`로 Coordinator의 불변 스냅샷을 구독한다. Coordinator의 `snapshot()`은 상태가 같으면 같은 참조를 반환한다. 효과 재실행 후에도 동일 런타임은 부팅 작업을 공유하며 마지막 연결이 해제되면 생명주기 구독을 제거한다.

- 콜드 스타트는 저장소 판정 뒤 필요한 회전과 `/me` 결과로 사용자를 확정한다. 유효한 준비 Access가 있으면 사용자 확인부터 재개한다. 로그인은 입력 확인 → `beginLogin` → 이전 캐시 정리 → 로그인 API → `acceptLogin` → 그 세대·Access version의 `/me` → `confirmUser` 순서다. 중복 제출은 `busy`로 반환한다. 글꼴·Splash 흐름과 공개 라우트는 독립적으로 시작한다.
- `connectivity.ts`의 기존 AppState·NetInfo 이벤트가 Query의 focus/online을 갱신한다. 첫 유효한 NetInfo 판정, 활성 상태 및 온라인이 동시에 충족되는 전환에서 복구를 평가한다. 정상 사용자의 Access는 만료까지 30초 이내인 경우만 선제 회전 후보로 삼는다. 30초는 모바일 요청 지연을 고려한 여유이며 서버 만료 판정을 바꾸지 않는다. 이미 시작한 회전은 기존 pending 순서를 사용하고 백그라운드 주기 작업은 두지 않는다. 수동·네트워크·화면 복귀의 복구가 겹칠 때도 Coordinator가 실제 회전을 하나로 제한한다.
- 세대가 바뀌면 Coordinator가 사용자를 지운 스냅샷을 게시하고 이전 AbortSignal을 종료한다. 동기 구독자는 이전 `PrivateQueryScope`의 Query 취소·제거를 시작한다. 새 로그인·복구는 정리가 끝난 뒤 보호 접근을 개방한다. Query 취소는 현재 인증 작업 완료에 의존하지 않는다. 공개 키는 그대로 유지한다. 이미 전달한 서버 변경의 성공 콜백·invalidate·Toast는 시작 시 캡처한 scope를 `canCommitProtected(scope)`로 확인하고 적용한다.

다음 화면 단계의 연결은 `context/AuthProvider.ts`의 `useAuth(): AuthContextValue`와 `ProtectedContent`에서 시작한다. `status: AuthStatus`, `reason`, `user: AuthUser | null`, `generation`과 `accessVersion`을 구독한다. UI 판정은 `isAuthenticated`, `canAccessProtected`, `isBooting`, `needsLogin`, `needsReauthentication`, `canRetryRecovery`, `isCertified`를 사용한다. `isCertified`는 서버 확인 `role === 'USER'`과 `certificated === true`가 필요하다. `scope: PrivateQueryScope | null`로 보호 Query를 열고 `ProtectedContent`는 세대별로 보호 트리를 언마운트한다. `login(input: MobileLoginRequest): Promise<LoginResult>`, `logout(): Promise<LogoutResult>`, `retryRecovery(): Promise<RecoveryResult>`로 인증 작업을 호출한다. 결과 타입은 `application.ts`에 있다. [후속 Router UX](04-DESIGN.md#p2-a-인증-화면-흐름)

### P2-A-III 인증 화면과 보호 경로

Root Stack의 `(auth)`는 `/login`·`/signup`을 탭 바 밖에서 연다. 공개 다섯 탭은 부팅 상태와 독립적으로 진입할 수 있다. `(member)`의 읽기 전용 `/account/profile`은 `Stack.Protected`의 가드가 꺼지면 활성 화면과 히스토리에서 제거된다. 시험·커뮤니티 탭과 내 정보 탭에는 회원 부분만 `ProtectedContent`로 조립한다. 해당 트리는 미확인 상태에서 마운트하지 않으며 세대 변경 시 해제된다. 화면 제한은 서버 인가에 더해 적용한다. [Expo Router 보호 라우트](https://docs.expo.dev/router/advanced/protected/)

`returnPath.ts`는 `/`, `/exam`, `/community`, `/account`, `/account/profile`의 정확한 문자열만 승인한다. 파라미터와 외부 주소·미구현 경로는 홈으로 대체한다. 로그인 화면은 요청 당시 시도에서 새로 확인한 세대와 현재 scope를 비교해 복귀를 한 번만 실행한다. 화면 이탈로 시작한 요청이 취소되면 해당 로그인 세대의 미확인 자격을 기존 종료 처리로 정리한다. 로그아웃 결과는 종료 세대의 내 정보 화면에서만 표시한다.

`useSignup`은 이메일마다 현재 작업의 AbortController를 보관한다. 이메일 변경·재발송·화면 이탈에서 작업을 끝내고 늦은 응답을 폐기한다. 검증한 가입 코드·비밀번호는 화면 메모리에만 두며 라우트, Query, 저장소에 넣지 않는다. 약관은 화면 위의 네이티브 모달에 표시해 가입 폼의 수명을 유지한다.

P2-A-IV에서 같은 조립을 사용해 서비스 origin과 테스트 저장소의 경계를 확인했다. 격리 빌드는 Android debug source set에서만 루프백 CA를 읽으며, 앱 환경은 staging·HTTPS·service namespace를 사용한다. 공통 Client와 Query로 실제 보호 조회와 로그인 흐름을 검증했다. iOS의 후속 검증은 `nativeSessionStorage.ts`의 `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, 설치 표식 경계와 Expo fetch의 URLSession 전송을 포함한다. [실행 증적](CHECKPOINT.md#p2-a-iv-실제-백엔드-인증-통합), [Android Network Security Configuration](https://developer.android.com/privacy-and-security/security-config), [Expo SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/)

P3의 공용 조회는 `apiClient`와 `publicQueryKey`를 사용한다. 회원 화면과 캐시 키는 `useAuth().scope`와 `privateQueryKey`를 사용하며, 재전송이 허용된 읽기만 `replay: 'safe-read'`로 표시한다. 변경 후 화면·캐시 반영에는 요청 당시 scope를 `canCommitProtected`로 확인한다. [권한·API 계약](02-INTEGRATION.md#p2-a-iv-실제-https-연동)

## 학습 진행 복구

**확정 범위** F-EXAM-02/F-LEARN-02의 선택 및 현재 위치는 F-APP-05가 프로세스 재시작 이후 복구한다. 자유 풀이와 복습 화면에 있던 문제 배열·보기 섞기와 Context 보관은 현재 정적 FE 구현이며, 복습 응답의 `ProblemReviewResponse`에서는 오답 기록 ID와 문항 ID가 다르다. 모의시험은 기존 서버 세션으로만 읽어온 상태를 표시한다.

- **저장 형식** AsyncStorage에서 설치·환경·userId·mode로 만든 버전 키를 쓴다(예시 `linub.study.v1:<env>:<userId>:FREE`와 REVIEW). 값에는 schemaVersion, revision, userId, mode, createdAt, savedAt, expiresAt, desiredState, 현재 stable questionId, orderedQuestionIds, orderedOptionIds, optionId 선택값, 열어 둔 해설 여부, 실제 전경 경과 및 freeSessionId/contentVersion 또는 review ProblemWrong IDs를 저장한다. scope 과목 ID/문항 수는 재진입 안내에 필요한 범위로 제한한다. 오답 복습 웹 화면은 선택과 채점 입력을 받지 않으므로 해당 모드는 현재 위치·노출 상태만 유지한다. 원문·정답 내용·개인정보 및 비밀번호를 저장하지 않는다. 초기 보관 제안은 마지막 정상 저장 후 최대 7일과 서버 만료 중 먼저 도달한 시점이다. [Expo AsyncStorage SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/async-storage/)
- **진행 저장** 시작 확정과 답안 변경·문항 이동·해설 전환에서 debounce하고 modal로 화면을 닫거나 AppState background 때 flush를 요청한다. 한 세대에서 단일 쓰기 큐로 revision 순직렬화하며 사용자/모드별 두 슬롯 중 한 슬롯에 스냅숏 전체를 갱신한다. 복구에서는 형식이 맞는 최신 revision을 채택한다. 강제 종료가 마지막 비동기 쓰기를 중단할 수 있어 마지막 정상 저장 지점을 복구한다. 보관 최대 1개/모드, 같은 사용자가 새 학습을 시작하면 기존 진행 계속/삭제 후 새로 시작을 선택한다.
- **읽기 및 정리** 로그인 복원과 userId 일치 확인 후 복구 선택을 표시한다. A-STUDY-02/03으로 원문·가시성·타입을 확인하고 서버 데이터의 ID로 옵션을 재정렬한다. 유실/변경된 선택지를 임의로 고르지 않고 안내한다. 서버 미응답이면 로컬 스냅숏 유지 및 재시도, 만료·소유 불일치·지원하지 않는 schema/손상은 삭제와 새로 시작 안내. 완료·명시 종료·로그아웃·계정 전환·탈퇴 때 이전 키를 제거하고 대기 쓰기/응답으로 되살아나지 않게 세대 경계를 적용한다. 같은 사용자 간 기기 동기화는 초기 범위 밖이다.
- **분리** SecureStore는 대용량 학습 상태를 보관하지 않는다. 서버 스냅숏과 순수 read 계약은 [INTEGRATION](02-INTEGRATION.md#학습-진행-복구-계약)에서 관리한다. 모의시험 복귀는 A-EXAM-08/09 기준으로 상태·응답·경과를 재검증하며, 모의 로컬 답안/타이머로 서버 상태를 덮어쓰지 않는다.

## 시각 관계 그래프 기술 선정

**소스 사실** FE `components/total/graph/index.jsx`는 ForceGraph2D와 ResizeObserver, canvas 라벨, 색상 분류, 드래그/줌/이동 및 노드 선택 후 사전 상세 라우팅을 사용한다. A-DICT-09는 nodes(id/topic/dictionaryType)와 links(source/target)를 제공하며 유형 미지정은 전체, 유형 지정은 DictionaryGraphFlow 및 DictionaryRelationRepository가 유형 노드와 같은 유형 간선을 조회한다. A-DICT-10은 파일 트리 별도 응답이다. 페이지 제한 없는 정적 코드이고 실제 데이터 규모는 미확인이다.

| 선택지 | SDK 및 양 플랫폼 | 판단 |
| --- | --- | --- |
| **채택** react-native-svg 15.16.0 + d3-force + 기존 Gesture Handler/Reanimated | SDK 58 bundled 목록과 공식 문서에서 SVG, Gesture Handler, Reanimated 지원 확인. d3-force의 레이아웃 계산은 JS에서 독립 사용. Expo Go 선언은 표준 모듈 기준이며 프로젝트 설치/네이티브 검증은 P0 | SVG의 읽기·브랜드 색·간선과 명시적 터치 목표가 초기 복잡도에 알맞다. SVG 노드 수와 JS layout이 병목이면 동일 위치 모델 유지 후 renderer를 재검토 |
| Skia 2.14.0 | SDK 58 bundled 목록 및 공식 페이지 확인. 양 플랫폼에서 빌드와 GPU/텍스트 동작은 미실행 | 많은 draw 명령에 유리할 수 있지만 hit-test·오버레이 접근성·텍스트 구현 비용 증가. P0 그래프 기준 실패 시 비교 |
| RN 특화 그래프 라이브러리, 웹 Canvas 패키지 | 선정 범위에 해당 SDK/신규 아키텍처 및 유지보수·접근성 근거를 충족한 패키지를 확인하지 못함. 기존 ForceGraph2D는 DOM/Canvas 의존 | 화면과 데이터 로직을 분리하고 기존 웹 그래프를 실제 RN 컴포넌트로 이식 |

유형·ID로 입력 정규화하고 중복 노드/알 수 없는 간선을 안전하게 다룬다. A-DICT-09 캐시에 원본을 보관하며 d3가 변형할 배열은 복사한다. d3 layout의 수동 tick을 작은 배치로 나누고 화면 이동/타입 변경 시 작업을 취소한다. layout 좌표는 데이터 버전/유형으로 메모이즈한다. frame마다 JS setState를 호출하지 않고 확대·이동 행렬을 제스처 계층에 둔다. 큰 데이터는 현재 뷰포트 밖 간선을 표시에서만 제외하고 축소 상태에서 라벨 밀도를 줄인다. 타입 영역·인접 관계를 탐색할 수 있도록 전체 논리 그래프 ID를 유지한다. hit test는 좌표를 역변환한 뒤 근접 노드를 구하고 사용자 확대에서 실제 터치 영역을 확보한다.

**검증용 가설** 60/250/1,000 노드와 간선 90/500/2,500의 연결·밀집·고립 fixture를 사용한다. 운영값이 확보되면 이름 길이·관계 분포를 익명화한 fixture 추가. 중급 Android에서 중형 최초 렌더 1초 내 목표, 지속 제스처의 p95 프레임 33ms 이내를 초기 목표로 두고 P0에서 baseline을 갱신한다. 대형은 한쪽 노드 밀집·전체 타입·데이터 교체·이탈 후 메모리/작업 회수, 레이아웃 시간과 첫 draw·min/max zoom·node hit·포커스 순서를 계측한다. iOS 렌더·제스처·VoiceOver는 실기기 게이트다. 시각 그래프는 초기 필수이고 관계 목록은 화면 읽기 보조다. 라이브러리 선택 확정과 실제 컴파일·성능 검증은 별도 상태로 기록한다. [Expo SVG SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/svg/), [Expo Skia SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/skia/), [d3-force](https://d3js.org/d3-force/simulation), [Expo Gesture Handler SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/gesture-handler/), [Expo Reanimated SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/)

Markdown은 기존 GFM·줄바꿈을 유지하는 remark AST 계열과 native renderer를 기본으로 하고 HTML 실행을 차단한다. 파일은 승인된 SDK 모듈을 기존 upload/download 계약에 붙인다. 테스트 도구는 jest-expo·RNTL과 Maestro를 단계별 채택한다. 새 의존성의 Hermes Metro 번들 및 React Compiler 호환은 P0/해당 단계에서 확인한다. [remark-gfm](https://github.com/remarkjs/remark-gfm), [Expo unit testing](https://docs.expo.dev/develop/unit-testing/)

### P0-T에서 검증한 코드의 적용 범위

| 코드 | 후속 적용 |
| --- | --- |
| `graph/data.ts`, `GraphSpike.tsx` | P3에서 DTO 복사 및 타입 필터, 배치 tick 취소, SVG 간선 합성, 역좌표 hit-test, UI 스레드 이동·핀치를 재사용한다. P0-T는 초기 좌표를 뷰포트에 맞추고 18개 라벨의 밀도만 제한한다. 실제 데이터의 화면 밖 간선 제외, 접근 가능한 관계 목록, 장치별 성능 검증은 P3 작업이다. |
| `studyRecovery/drafts.ts` | P4에서 schema 검사, 두 슬롯, 저장 순서와 삭제 세대 검사를 가져온다. 검증 화면은 변경마다 쓰고 24시간 fixture를 적용한다. 실제 앱의 debounce·즉시 flush, 서버 만료·스냅숏·복습 입력 범위는 위 학습 정책과 A-STUDY-01–03을 따른다. |
| `secureStorage/record.ts` | P2에서 단일 레코드의 검증 및 교체 방식을 사용한다. 설치 표시, 세션 상태, 갱신 single-flight와 실제 자격증명 수명은 P2에서 구현한다. |
| `fileTransfer/policy.ts`, `tempFiles.ts` | P1에서 필요할 때 파일명·MIME·5 MiB 요청 한도의 순수 검사를 공용 후보로 사용한다. 스트림 검증과 계정·요청 단위 파일 정리는 최초 다운로드/보호 이미지 소비 단계에 도입한다. API 경로와 형식은 [INTEGRATION](02-INTEGRATION.md#p0-t-파일-전송과-보호-이미지-계약-확인)을 따른다. |
| `SpikeHome.tsx`, 화면별 버튼·fixture, `scripts/p0t-server.mjs` | SDK 회귀 확인을 위한 개발 전용 도구다. 실제 기능으로 옮긴 코드의 호출·테스트가 안정되면 개발 진입점과 중복 코드를 제거한다. Home의 `__DEV__`와 `EXPO_PUBLIC_LINUB_SPIKES`가 동시에 켜진 native 실행에서만 보인다. |

Expo 58.1.5와 React Native 0.88.2에서 그래프용 `react-native-svg`, `d3-force`, `@types/d3-force`와 파일·저장소용 SDK 모듈을 설치했다. `expo-file-system`은 기존 전이 의존성을 직접 선언했다. `expo-image`, Gesture Handler, Reanimated 및 Worklets는 기존 버전을 사용했다. SDK 확인 명령과 실제 버전, 테스트 환경은 [P0-T 체크포인트](CHECKPOINT.md#p0-t-네이티브-핵심-기술-검증)에 기록한다.

### Android 그래프 측정

Windows의 Android 17/API 37 `Medium_Phone` x86_64, Expo Go 58.0.7 개발 번들, Hermes 및 React Compiler에서 계측했다. Layout은 fixture 생성부터 마지막 수동 tick과 경로 조립까지, CPU 열은 초기화와 tick 호출 중 JS에서 경과한 시간이다. First는 React 커밋 뒤 두 번째 RAF까지의 대리 지표다. GPU first draw나 출시 빌드의 프레임 시간과 분리해서 해석한다. 프레임은 UI 스레드의 동일 제스처 구간에서 수집했다. `adb shell input swipe`와 Android의 두 포인터 `MotionEvent`를 사용했다.

| 노드 / 간선 | Layout | CPU | First | 이동 p95 / 표본 | 핀치 p95 / 표본 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 60 / 90 | 231 ms | 82 ms | 335 ms | 16.7 ms / 51 | 16.7 ms / 57 |
| 250 / 500 | 746 ms | 575 ms | 904 ms | 16.7 ms / 49 | 16.7 ms / 58 |
| 1,000 / 2,500 | 2,929 ms | 2,608 ms | 3,395 ms | 16.7 ms / 37 | 16.7 ms / 56 |

중형의 first는 초기 904 ms와 반복 868/909/722 ms였고, 재시험의 이동·핀치 p95는 각각 16.7 ms였다(각 57프레임). 소형 `FILE #58` 탭은 JS 수신 이후 다음 RAF까지 51 ms였다. 대형의 초기 지연은 레이아웃 계산에서 주로 발생했다. P3에서 크기·유형별 입력 제한과 tick 예산을 먼저 검토하고 대상 Android/iOS 기기와 실제 관계 분포로 재측정한다. SVG를 유지하며 렌더 전환은 근거와 별도 승인이 필요하다. 큰 그래프의 유형 교체 중 이전 계산을 취소해 336/399 노드·간선으로 다시 렌더링했다. Expo Go 전체 PSS는 대형 표시 때 392,889 KiB, 이탈 직후 390,829 KiB, 반복 이탈 후 415,783 KiB였다. JS heap과 네이티브 할당의 회수는 장시간 실기기 프로파일링에서 확인한다.

## 개발 및 배포 환경

P1은 `.env.example`과 `config/environment.ts`를 기준으로 Local, Staging, Production의 공개 설정을 검증한다. 변수와 연결 방법은 [INTEGRATION](02-INTEGRATION.md#p1-환경과-http-client)에 기록한다. CNG의 밝은 표면·스플래시·Android 키보드 resize와 navigation bar는 `app.json`에서 관리한다. 정식 앱 ID와 EAS 프로젝트 연결은 이후에 확정한다.

| 환경 | Base URL / 데이터 | 검증 범위 |
| --- | --- | --- |
| Local | 개발 PC의 BE 격리 인스턴스와 fixture DB·테스트 메일. `EXPO_PUBLIC_API_BASE_URL`의 예 `http://10.0.2.2:8082`는 Android Emulator 호스트 루프백 별칭 및 BE 설정 포트 기준. Android 실기기는 신뢰 LAN의 테스트 HTTPS origin 또는 USB adb reverse(개발 전용) | 기능·단위 테스트, 기본 연동과 인증/파일 초기 검증. 로컬 HTTPS 우선. HTTP가 필요한 경우 dev build의 제한 개발 allowlist만 사용. 운영 비밀·DB·메일과 독립 |
| Staging | HTTPS 테스트 origin, 운영과 별개 DB·메일·파일·키·스테이징 계정. 개발 초기 강제하지 않으며 보안 보강·인증 대조가 필요한 P2 통합과 P6 전에 확보 | 실제 기기, TLS 인증서, 세션·파일·스토어 동선·회귀. iOS 환경이 없으면 공통/Android 구현 가능 상태와 iOS 검증 차단을 구분 |
| Production | 승인 HTTPS origin, 정식 앱 ID·서명·서비스 환경 | 배포 산출물 검사와 정상 운영용. 테스트용 우회/서버 구성·fixture 메일 계정이 번들에 없어야 함 |

iOS 시뮬레이터는 실행하는 Mac의 로컬 주소 또는 테스트 HTTPS에 접근하며, iOS 실기기는 테스트 HTTPS origin을 사용한다. 앱은 공개 `EXPO_PUBLIC_API_BASE_URL`의 스킴과 origin을 검증한다. Android cleartext 정책과 iOS ATS를 release에서 사용하고 개발 예외는 별도 dev 프로필에 한정한다. 스테이징/운영 빌드의 Android manifest, iOS Info.plist, JS bundle을 정적 검사해 cleartext 전역 허용, ATS 예외, localhost/사설 IP·fixture 주소가 섞이지 않았음을 확인한 뒤 서명한 기기에서 TLS·파일·인증을 검증한다. EAS development/preview/production 프로필마다 ID·환경 값을 분리한다. [Android Emulator networking](https://developer.android.com/studio/run/emulator-networking), [Android Network Security Configuration](https://developer.android.com/privacy-and-security/security-config), [Apple ATS](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity), [EAS 프로필](https://docs.expo.dev/build/eas-json/)
