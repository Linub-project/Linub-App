# 네이티브 디자인 및 내비게이션

## 확인한 웹 토큰과 앱 전환

기준은 FE `src/styles/{color,typography,font,global,transition,spacing}.css`, `src/styles/breakpoint.js` 및 각 컴포넌트의 `styles.jsx`다. 앱 테마와 내비게이션 구조는 확정했다. 세부 치수는 Android/iOS의 글자 확대와 명암 대비를 확인해 조정한다.

| 항목 | 웹 근거 | 앱 제안 |
| --- | --- | --- |
| 브랜드 | primary `#0F766E`, hover `#006A63`, pressed `#00504A`, disabled `#D5E9E7`, border `#80D5CB`, 배경 `#EBFFFC`. secondary `#0284C7/#E7F2FF` | 기본과 pressed 대비를 유지. 선택 상태에 라벨·아이콘 병행. 로고와 사전 유형/상태 칩의 기존 의미 유지 |
| 표면·중립 | 흰색 `#FFFFFF`, subtle `#F8FAFC`, hover `#F9F9F9`, border `#E2E8F0`, overlay 검정 30%. text primary `#283044`, default `#6F778E`, label `#A3ABC4`, disabled `#E2E8F0`, terminal `#0F172A` | 초기 앱은 라이트 모드로 고정한다. 필수 레이블은 대비 검증 후 `#565E74` 등 어두운 단계 사용. 시스템 상태바 아이콘과 배경 대비 맞춤 |
| 경고·위험 | warning `#E8B800/#FEF3C7/#92400E`, danger `#E24666/#FFEBEB/#C73D59/#ffcece` | 취소/파괴·실패·경고 의미 보존. 밝은 배경 위 작은 오류 글씨는 더 진한 색 검증 |
| 타이포 | display 36/32px 700, heading 22/18/16px 700/600/600, title 14/12px 600, content 14/12px 400·300 | display 32/28, heading 22/18/16, body 16, label 14, 보조 12–14 logical units 후보. 문단 1.4–1.5배의 기본 행간에서 큰 글씨 줄바꿈 확인 |
| 폰트 | Pretendard 웹 CDN, JetBrains Mono Regular/Bold 웹 WOFF2, BE PDF 자원은 TTF | 공식 배포 TTF/OTF와 OFL 고지로 Pretendard 400/600/700, JetBrains Mono 400/700을 로컬 번들. 한국어 fallback, 동일한 fontFamily 별칭 및 큰 글씨 확인. [Expo Font SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/font/) |
| 간격·모서리 | `spacing.css` 비어 있음. 버튼 gap 6px, 패딩 6×12/8×20, 필드 10×12, 표 행/셀 8×12 또는 12×16. 전역 3px, 버튼/필드/토스트/스켈레톤 6px | 토큰 4/6/8/12/16/20/24/32, 일반 화면 좌우 16/넓은 화면 24. 코너 6, 카드 8–12, 작은 시각 요소 터치 패딩 별도 |
| 그림자·전환 | 기본 검정 8% 12px, 강한 검정 16%, 입력 녹색 16%/오류 빨강 12%. transition 0.2s, 반응형 0.5s, 로딩 스핀 0.7s·스켈레톤 1.5s | 일반 리스트는 border, 겹침/모달에서만 boxShadow/elevation 확인. 입력 focus는 선과 라벨. 기본 전환 150–220ms, 시스템 애니메이션 감소에서는 정적 로딩 및 플랫폼 전환 |
| 아이콘 | `assets/logo.svg`, `assets/icon`의 벨·북마크·인증·코드·첨부·탭·시간·비교·선택 아이콘 | 브랜드·의미 핵심 SVG는 지원하는 이미지 또는 적절한 번들 포맷과 렌더 호환성을 검증. 공통 시스템 아이콘은 양 플랫폼에 동등 의미 제공. 아이콘 전용 버튼에는 이름 제공 |

## 웹 모바일 반응형 근거

| FE 근거 | 확인된 반응형 동작 | 앱 반영 |
| --- | --- | --- |
| `styles/breakpoint.js`, `common/header/styles.jsx`, `common/header/notification/styles.jsx` | 940/770/530px. 770 이하 데스크톱 메뉴·로고 텍스트·닉네임이 숨고 별도 모바일 메뉴·전폭 검색으로 전환. 알림 팝오버 배치도 변함 | 상단 검색·알림과 하단 메뉴. 이름과 배지의 접근성은 유지 |
| `home/dashboard/styles.jsx`, `home/dashboard/fastStart/styles.jsx`, `common/footer/styles.jsx` | 홈 두 열은 770 이하 세로, 빠른 시작은 940 이하 2열·530 이하 1열, 푸터는 940 이하 세로 | 좁은 폭·큰 글자에는 단일 열. 링크 그룹은 내 정보/가이드 진입점으로 이동 |
| `dictionary/styles.jsx`, `dictionary/sidebar/styles.jsx`, `item/{styles.jsx,itemIndex/styles.jsx}` | 사전 카테고리 상단 세로 스택, 상세 목차는 770 이하 숨김, 상세 영역 530 이하 세로 | 접히는 필터/카테고리와 상세 목차 시트로 탐색 유지 |
| `dictionaryCompare/{index.jsx,styles.jsx}`, `total/{styles.jsx,file/styles.jsx}` | 웹 비교는 940 이하 전용 안내로 대체, 파일 전체는 좁은 화면에서 그래프와 세로 배치 | 비교 내용을 섹션 단위 두 항목 순차 표시. 파일 트리는 SectionList 형태와 그래프 관계 탐색 연결 |
| `examEntry/styles.jsx`, `pages/exam/{mock,free}/styles.jsx`, `examProcess/exam{Mock,Free}{Sidebar,Header}/styles.jsx` | 770 이하 입력/요약과 실제 풀이/사이드바 세로, 530 이하 헤더 및 문항 그리드 간격 변경 | 단일 컬럼, 하단 행 이동/정답, 문항 전체 번호는 시트. 시간·중단·제출을 안전 영역에서 계속 접근 |
| `my/dashboard/{styles.jsx,sidebar/styles.jsx}`, `guideContent/styles.jsx`, `problemRequest/styles.jsx` | 770 이하 사이드바 위·콘텐츠 아래, 가이드 관련 카드는 940 이하 한 열, 출제 미리보기는 600 이하 전체 높이 | 내 정보 기능은 스택 목록, 가이드 목차는 접기, 출제 미리보기는 별도 네이티브 화면/모달 |
| `src/components/communityList/styles.jsx`, `communityWrite/styles.jsx`, `supportWrite/styles.jsx` | 한 열 컨테이너에 폭 제약·여백 중심. 이 파일에서 레이아웃 전용 브레이크포인트는 없음 | 키보드 대응 한 열 폼, 긴 목록과 첨부 UI를 별도 상호작용으로 제공 |

큰 화면 기준은 `useWindowDimensions`와 글자 배율로 처리한다. 웹 px 일괄 변환 대신 약 600 logical units의 카드 재배치 여부를 실측하고, 가로 방향이나 폴더블에서 safe area와 읽기 문단 폭을 검증한다. portrait는 현재 예제 설정이다. 범용 가로 모드는 검증 전 채택하지 않으며 넓은 화면과 시스템 UI 영향은 검증한다.

## 화면 구성과 인터랙션

| 구성 요소 | 네이티브 설계 |
| --- | --- |
| 버튼·입력 | `Pressable`의 disabled/pressed·busy·accessibilityState, `TextInput`의 키보드 타입/자동 완성/보안 입력, focus와 오류 상태. 이메일·비밀번호·인증코드와 가입 약관에서 키보드 완료/다음 이동. 오류는 인라인과 접근성 알림, 업로드 파일명·용량을 입력 근처에 표시 |
| 목록·필터 | FlatList/SectionList, 탭의 선택 상태와 페이지 이어 읽기. 공개 검색의 결과 탭은 최근 요청 취소를 적용. 리스트 복귀 시 위치·조건 보존, 스크롤 상단 또는 명시적 변경 때 초기화. Pull-to-refresh는 서버 조회 화면에 적용. 사전 카테고리·정렬·최대 2 비교 항목은 시트/칩 |
| 카드·테이블 | 웹 테이블형 사전 요약은 제목·본문·태그·작업의 카드 행. 명령 옵션·인자·법적 표는 목록/라벨 값 또는 읽기 가능한 수평 영역. 비교는 좁은 폭의 섹션 전환 또는 세로 카드, 넓은 화면에서 두 열. 왼쪽/오른쪽 항목 이름을 읽어주는 순서로 배치 |
| 모달 및 시트 | 짧고 명확한 확인은 Alert, 권한·약관·사진 미리보기는 Router modal 또는 RN Modal, 검색 필터와 문항 점프는 단순 시트. Android onRequestClose와 iOS swipe dismissal, VoiceOver/TalkBack focus 진입 및 복귀, 동작 완료 전 중복 확인 방지 |
| 콘텐츠 | 사전 `contentSection`은 ReactMarkdown/remark-gfm/remark-breaks, `TerminalBG`는 shell 앞에 `$` 표시하고 원문을 복사한다. 앱은 Markdown AST를 네이티브 heading/list/code/link/table로 렌더하고 raw HTML 실행을 금지, 허용 URL만 열기. 코드 가로 스크롤/줄바꿈과 별도 복사 버튼, 원문과 표시용 프롬프트를 분리. 이미지 실패 fallback/확대, 첨부별 다운로드 진행·공유 |
| 그래프 | FE ForceGraph2D/ResizeObserver와 파일 폴더가 근거. 앱은 노드 선택과 관계 접근을 보존하고 작은 데이터에서 양 플랫폼 렌더링을 먼저 검증. 비주얼 그래프와 같은 관계를 읽는 초점 가능한 리스트를 제공. 제스처·대형 그래프에서 기준을 만족하지 못하면 단계 출시 정책을 확인 |
| 상태·피드백 | 첫 로딩 skeleton/활동 표시, 데이터 없음·로그인 필요·갱신 실패·오프라인 구분. 기존 데이터가 있으면 유지하고 재시도 제공. 토스트는 safe area/키보드 위에 놓으며 확인이 필요한 실패는 인라인 표시. 시간·상태·정답을 색만으로 표현하지 않음 |
| 접근성 | iOS 44pt, Android 48dp 수준의 터치 목표. 스크린리더 이름·역할·선택/확장 여부, 한국어 줄바꿈, 시스템 글자 확대, 키보드와 외부 키보드 탐색, 애니메이션 감소. 문제 타이머는 매초 읽지 않고 상태 변화와 사용자 요청 시 제공. [RN Accessibility](https://reactnative.dev/docs/0.88/accessibility), [Android 접근성](https://developer.android.com/guide/topics/ui/accessibility/apps), [Apple HIG 접근성](https://developer.apple.com/design/human-interface-guidelines/accessibility) |

## 내비게이션 선정

| 후보 | Linub 적합성 | 트레이드오프 |
| --- | --- | --- |
| 하단 탭 + 루트 Stack | 홈·사전·시험·커뮤니티·내 정보의 반복 이동과 딥링크 상세를 모두 지원 | 다섯 탭의 작은 폭/큰 글씨 검증 필요. 시험 진행·상세 폼은 탭 바를 벗어난 루트 스택 사용 |
| Stack 중심 | 시험과 폼의 단계 흐름이 명료 | 홈 복귀 없이 사전/시험 왕복이 잦으므로 전역 진입점이 얕아야 함 |
| Drawer | 전체 사전, 가이드, 문의, 정책 메뉴 수용 | 빈번한 학습 기능이 한 단계 깊어지고 뒤로가기 제스처와 충돌할 수 있음 |
| 템플릿 NativeTabs | 플랫폼 스타일·기본 동작 유지 | 고정 표시·헤더 및 인증 플로우를 양쪽에서 검증해야 한다. 기존 템플릿은 두 예제 탭 구조 |

**확정** 루트 Stack과 Expo Router JS Tabs를 사용한다. 홈·사전·시험·커뮤니티·내 정보 5개를 탭에 두고, 검색은 헤더, 최근 알림은 로그인 후 헤더, 가이드·전체 사전·문의·정책은 해당 맥락과 내 정보의 링크에서 찾을 수 있게 한다. 일반 목록 → 상세는 push, 로그인 완료 또는 시험 완료는 안전하게 replace/dismiss 경로를 선택한다. 복귀 시 목록 위치와 필터를 복원한다. [JavaScript tabs](https://docs.expo.dev/router/advanced/tabs/), [Expo Linking](https://docs.expo.dev/linking/overview/)

- 복구 상태에는 부팅/재시도 화면을 사용한다. 보호 화면과 탭 진입은 회원 여부를 확인하고 로그인 완료 후 검증된 내부 경로로 되돌린다. CERTIFIED 심사는 `certificated`와 API 검사 결과가 일치해야 한다. 로그인 취소는 원래 탭 또는 홈으로 이동한다.
- 시스템 뒤로가기와 제스처는 스택 pop을 기본으로 하고, 제출 중·풀이·편집 이탈은 진행 중인 mutation 종료 및 확인 UX를 붙인다. 이미 정리된 세션, 공유 완료 후 복귀, Android Back과 iOS edge-swipe를 별도로 확인한다.
- 앱 링크는 알려진 내부 경로·타입·ID만 받는다. 서버 권한은 유지하고 초안이나 세션 데이터 원문은 URI에 두지 않는다. 기존 웹 URL ↔ 앱 라우트 매핑과 외부 HTTPS는 명시적 allowlist와 운영 도메인 승인 이후 연결한다. 외부 링크는 시스템 브라우저/메일을 사용한다. App Links/Universal Links는 서명 프로필에서 검증하며 커스텀 scheme만으로 완료 처리하지 않는다.

## 라우터 파일 구조

```text
src/app/
  _layout.tsx
  +not-found.tsx
  (tabs)/
    _layout.tsx
    index.tsx                         # 홈
    dictionary/index.tsx
    exam/index.tsx
    community/index.tsx
    account/index.tsx
  (auth)/
    _layout.tsx
    login.tsx
    signup.tsx
  dictionary/
    item/[id].tsx
    compare.tsx
    all/index.tsx
    all/[type].tsx
  (member)/
    _layout.tsx
    notifications.tsx
    exam/free.tsx
    exam/mock/[id].tsx
    problem/review.tsx
    problem/request/[step].tsx
    community/post/[id].tsx
    community/write.tsx
    account/profile.tsx
    account/delete-account.tsx
    account/blocked-users.tsx
    account/exam-history.tsx
    account/bookmarks/index.tsx
    account/bookmarks/[id].tsx
    account/wrong-problems.tsx
    account/memos.tsx
    account/problem-requests.tsx
    account/(certified)/_layout.tsx
    account/(certified)/judge/index.tsx
    account/(certified)/judge/[id].tsx
    account/certification.tsx
    account/posts.tsx
    account/comments.tsx
    account/pdfs.tsx
  search.tsx
  guide/index.tsx
  guide/[category].tsx
  support/index.tsx
  support/write.tsx
  support/view.tsx
  policy/[category].tsx
```

각 라우트 그룹은 URL에 나타나지 않으므로 `(tabs)`·`(member)` 파일 URL의 중복을 금지한다. 보호 탭의 루트는 로그인 안내 진입점을 허용하고 실제 개인 데이터는 인증 완료 이후 렌더한다. 라우트 typecheck는 Expo Router 생성 타입에서 확인한다. 세션 완료 경로는 `/account/exam-history`다. 신고·차단 확인은 작성자 및 콘텐츠 메뉴의 시트로 구성한다.

## 웹과 앱 라우트 매핑

| 웹 라우트 또는 파생 화면 | 앱 경로 제안 | 기능 ID |
| --- | --- | --- |
| `/`, 홈/공통 헤더와 푸터 | `/`, `/search`, `/notifications`, 내 정보·가이드·정책 링크 | F-HOME-01–02, F-SEARCH-01, F-NOTE-01, F-HELP-05 |
| `/login`, `/signup` | `/login`, `/signup` | F-AUTH-01–03, F-APP-01 |
| `/dictionary`, `/dictionary/:category` | `/dictionary?category=OVERVIEW` 또는 선택한 category/type/page | F-DICT-01 |
| `/dictionary/item/:itemId` | `/dictionary/item/[id]`, 선택 subcommand는 내부 상태 | F-DICT-02–03, F-DICT-05 |
| `/dictionary/compare` (left/right) | `/dictionary/compare?left=&right=` | F-DICT-04 |
| `/total/:category?` | `/dictionary/all`, `/dictionary/all/[type]`의 concept/command/file | F-DICT-06 |
| `/exam`, `/exam/entry/:mode?` | `/exam?mode=FREE` 또는 `MOCK` | F-EXAM-01, F-LEARN-03 |
| `/exam/free`, `/exam/mock/:sessionId` | `/exam/free`, `/exam/mock/[id]` | F-EXAM-02–04, F-LEARN-01, F-APP-05 |
| `/exam/result/:examSessionId` | `/account/exam-history`로 완료 피드백 후 복귀. 웹 결과 골격에 대응하는 전용 앱 화면은 제외 | F-EXAM-04–05 |
| `/problem/review`, `/problem/request`, `/problem/request/:page` | `/problem/review`, `/problem/request/[step]`의 intro/1–5 | F-LEARN-02, F-CONTRIB-01, F-APP-05 |
| `/mypage`, `/mypage/intro` | `/account`, `/account/profile` | F-MY-01–03, F-AUTH-03 |
| `/mypage/bookmark-problems/:id?`, `/mypage/wrong-problems` | `/account/bookmarks` 및 `/[id]`, `/account/wrong-problems` | F-LEARN-01–02 |
| `/mypage/exam-history`, `/mypage/memo`, `/mypage/pdfs` | `/account/exam-history`, `/account/memos`, `/account/pdfs` | F-EXAM-04, F-DICT-05, F-LEARN-03 |
| `/mypage/problem-requests`, `/mypage/judge/:id?`, `/mypage/certification` | `/account/problem-requests`, `/account/judge` 및 `/[id]`, `/account/certification` | F-CONTRIB-02–03, F-MY-04 |
| `/mypage/posts`, `/mypage/comments` | `/account/posts`, `/account/comments` | F-COM-05 |
| `/community`, `/community/post/:id`, `/community/write` | `/community` 및 게시판 query, `/community/post/[id]`, `/community/write` | F-COM-01–04, F-APP-03–04 |
| `/search` | `/search?keyword=&tab=&page=` | F-SEARCH-01 |
| `/guide`, `/guide/:category` | `/guide`, `/guide/[category]`의 INTRODUCTION, DICTIONARY, EXAM, COMMUNITY, MYPAGE, ROADMAP, CERTIFICATION, STUDY_METHOD, WRONG_PROBLEM, PDF, PROBLEM_CREATION, STATISTICS, FAQ, SERVICE_GUIDE, PRIVATE_SUPPORT | F-HELP-01–02 |
| `/support`, `/support/write`, `/support/view` | 동일 경로, 문의번호와 비밀번호는 폼에 입력 | F-HELP-03–04 |
| `/:category`의 privacy, terms, responsibility, legal-notice 및 `*` | `/policy/[category]`, `+not-found` | F-HELP-05–06 |
| `/lab`, `/lab/entry`, `/lab/practice`, `/guide/LINUX_LAB`, `/admin`, `/admin/:category/:action?` | 초기 앱 경로 제외, 공유 진입점 정리는 기능 인벤토리 기준 | F-X-01–03 |
| 웹 대응 화면 없음. 독립 외부 삭제 URL 포함 | `/account/delete-account`, 인증 후 재확인과 처리 안내 | F-APP-02 |
| 웹 대응 화면 없음. 커뮤니티 작성자 메뉴·차단 확인 | `/account/blocked-users`, 글/댓글의 신고·차단 시트 | F-APP-03–04 |
| 외부 운영 전용 접근 | 초기 앱 운영자 화면 제외 | F-OPS-01 |

## 검증이 필요한 디자인 위험

| ID | 관련 기능·원인 | 영향·우선순위 | 대응 및 검증 |
| --- | --- | --- | --- |
| R-UX-01 | F-DICT-04/06 웹 비교 폭·canvas 의존 | 좁은 화면, 그래프 조작과 노드 규모 P1 | 비교와 관계 리스트 동등성 확인, 중급 Android·iOS 기기에서 제스처·화면 낭독/데이터 규모 측정 |
| R-UX-02 | F-EXAM-02–04 F-CONTRIB-01 유지되는 입력·뒤로가기 | 팝/스와이프·IME로 진행 유실 P0 | 시험과 편집 흐름에서 탭 바 분리, 확인 절차, 진행 상태·복구와 뒤로 동작을 기기별 테스트 |
| R-UX-03 | F-DICT-02 F-HELP-05 코드·표·폰트·가로 배치 | 한국어 잘림 또는 정보 구조 소실 P1 | 자료 표현은 대표 fixture로 검증, 가장 큰 글자 크기·키보드와 safe area 테스트 |
| R-UX-04 | F-AUTH-01–03 F-HELP-03–04 키보드·화면 전환 | 입력 가림·오류 안내 실패 P1 | KeyboardAvoidingView/insets를 화면별 검증하고 submit focus와 재시도 상태 처리. 폼 제출 후 toast와 포커스의 복귀 위치 확인 |
## 확정 테마 및 신규 사용자 흐름

**라이트 모드** 구현 시 Expo config의 `userInterfaceStyle: light`, CNG에 대응하는 Android 설정, Router/React Navigation light 토큰과 시스템 상태바 아이콘 색, Android navigation bar 및 iOS modal·splash의 밝은 배경을 함께 맞춘다. 기존 `automatic` 예제와 플랫폼 색상 자동 선택 UI를 정리하는 작업은 승인 후 수행한다. 기기가 다크 모드일 때 앱 헤더·키보드와 safe area를 확인하고, 외부 시스템 picker/공유 시트의 OS 제어 영역은 기기 표준 접근성 동작을 따른다. [Expo App Config SDK 58](https://docs.expo.dev/versions/v58.0.0/config/app/)

### P1 공통 UI 사용 규칙

- `theme/tokens.ts`의 브랜드색은 FE의 `#0F766E`와 `#0284C7`을 유지한다. 본문은 `#283044`, 보조 읽기 문구는 `#565E74`를 사용한다. 밝은 파랑 면 위의 보조 버튼·정보 글자는 `#004B73`을 적용한다. 개념·명령어·파일 표시는 FE의 파랑·청록·금색 의미를 따른다. 버튼·필드 6dp, 카드 10dp, 확인 대화창 12dp, 터치 목표 최소 48dp, 화면 패딩 16dp와 600dp 이상 24dp다. 일반 텍스트와 주요 상태 조합은 4.5:1 이상의 명암 대비를 단위 시험한다.
- `Text`의 Display/Heading/Title/Body/Label/Caption/Code는 각각 36/28/21/16/14/12/14sp로 시작한다. Pretendard 1.3.9 TTF Regular/SemiBold/Bold와 JetBrains Mono 2.304 TTF Regular/Bold를 두 플랫폼에서 동일한 로컬 별칭으로 읽는다. 앱 시작 시 폰트 준비를 기다리고 로딩 오류에서는 시스템 폰트로 시작한다. 배포 고지 원문은 번들에 들어가는 `assets/fonts/licenses.json`에 담고, 앱 정보에서 읽을 수 있게 연결했다. [Pretendard 1.3.9](https://github.com/orioncactus/pretendard/releases/tag/v1.3.9), [JetBrains Mono 2.304](https://github.com/JetBrains/JetBrainsMono/releases/tag/v2.304)
- `assets/brand/logo.svg`는 기존 FE 로고와 동일한 원본이다. 앱 아이콘·Android adaptive foreground·splash에는 그 SVG의 PNG 렌더를 사용한다. 공통 동작·탭 아이콘은 Expo Symbols의 Android Material Symbols와 iOS SF Symbols 대응 한 세트를 사용한다. Android에서 시스템 글자를 확대하면 고정 영역 안의 glyph가 잘리지 않도록 Expo Symbols가 만든 고정 dp 이미지를 재사용한다. 탭 선택은 글자 굵기와 아이콘 배경으로도 표시한다. 탭 라벨의 확대 한도는 사용 가능한 폭과 가장 긴 탭명을 기준으로 계산하며 최대 1.6배다. 나머지 텍스트는 시스템 확대를 따른다. [Expo Symbols SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/symbols/)
- 기본 구성은 `Text`, `Button`, `IconButton`, `Input`, `TextArea`, `Checkbox`, `Radio`, `Switch`, `Badge`, `Chip`, `Card`, `Divider`, `SectionHeader`, `ListItem`, `Avatar`다. 버튼의 `loading`은 추가 동작을 받지 않는다. 입력의 label·오류·도움말은 필드와 연결되며 `leading`, `trailing`, ref를 조합할 수 있다.
- `LoadingIndicator`, `Skeleton`, `EmptyState`, `ErrorState`, `OfflineState`, `ToastProvider` 및 `ConfirmDialog`를 사용한다. Toast는 상단 안전 영역 안에서 닫거나 자동으로 사라진다. 오류는 서버 원문 대신 화면에서 선택한 안내를 사용한다. Skeleton과 Dialog는 시스템 모션 감소를 따른다.
- `Screen`은 일반 및 가상화 목록 화면에, `ScrollScreen`은 폼·도움말 같은 스크롤 콘텐츠에 사용한다. `AppHeader`는 SafeArea 안의 공통 헤더와 선택적인 동작 슬롯을 제공한다. 탭이 없는 화면만 `bottomInset`을 추가한다. 키보드 대응은 iOS의 선택적 `keyboardAware`와 Android의 resize를 사용한다.

`<Button label="저장" variant="primary" loading={saving} onPress={save} />`와 같이 실제 처리 상태를 넘긴다. `<Input label="검색어" value={query} onChangeText={setQuery} error={error} />`에 필요한 보조 UI를 슬롯으로 추가한다. 개발용 Showcase에서는 폰트·팔레트·입력·피드백의 상태 변화를 확인할 수 있다.

### P1에서 연결한 경로

루트 Stack 안에 홈 `/`, 사전 `/dictionary`, 시험 `/exam`, 커뮤니티 `/community`, 내 정보 `/account`의 JS Tabs를 순서대로 배치했다. 앱 정보 `/about`은 버전과 앱 안내를 표시하는 최소 Stack 화면이다. `from`의 허용 값은 복귀 기본값에만 사용하며 임의 내부·외부 경로를 받아들이지 않는다. `+not-found`는 홈과 가능한 경우 이전 화면을 안내한다. SDK 58의 생성 타입이 그룹 홈을 `/index`로 표기해 `config/navigation.ts`에서 실제 딥링크와 일치하는 `/`를 한곳에 정의했다. Android에서 잘못된 딥링크의 홈 복귀를 검증했다. 검색과 알림 슬롯은 해당 기능이 제공되는 시점에 연결한다.

**폰트** 공식 배포본의 Pretendard와 JetBrains Mono는 SIL Open Font License 1.1을 확인했다. 앱 번들에서는 배포본별 고지 및 라이선스 텍스트를 보존하고 재배포 파일명/변형 조건을 확인한다. 저장소의 BE PDF용 TTF나 웹 WOFF2는 배포 출처 및 버전이 동일하다고 가정하지 않는다. `expo-font`에 Android/iOS 패밀리·weight 매핑을 적용하는 개발 빌드에서 한글, 코드 혼용, 최소/최대 글자 확대와 초기 폴백을 검증한다. [Pretendard 라이선스](https://github.com/orioncactus/pretendard/blob/main/LICENSE), [JetBrains Mono 라이선스](https://github.com/JetBrains/JetBrainsMono/blob/master/OFL.txt), [Expo Font SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/font/)

| 흐름 | 화면 및 사용자 인터랙션 | 이탈 및 예외 |
| --- | --- | --- |
| 모바일 인증 F-AUTH-01–03, F-APP-01 | 보호 진입 전 짧은 복원 화면, 로그인/가입 시 키보드·오류 안내. 가입 성공 후 로그인으로 이동. 로그인 완료 시 인증 요청을 유발한 내부 경로 복귀 | 오프라인 복구는 재시도와 공개 홈 선택. 보호 화면 깜박임 방지, 재인증·로그아웃·계정 전환 뒤 보호 스택 제거 |
| 계정 삭제 F-APP-02 | 내 정보 하단의 계정 설정 → 계정 삭제 설명, 삭제/보존 범주와 처리 예상 안내 → 본인 확인 → 최종 확인 → 접수 결과 안내 후 비회원 홈 | 접수 진행 중 조작 잠금. 일시 실패 재시도와 서버 확인 필요 상태를 구분. 성공 시 이전 인증 화면 Back 복귀 없음. 앱 밖 링크도 읽기 쉬운 안내와 신원 확인 제공 |
| 신고 F-APP-03 | 글 메뉴·댓글 메뉴·작성자 메뉴에서 대상과 사유 시트, 선택 설명, 신고 완료 또는 기존 접수 안내. 신고자와 검토 내용은 상대에게 표시하지 않음 | 이미 제한되거나 사라진 대상에는 현재 상태를 안내하고 목록 복귀. 커뮤니티 이용규칙·연락처 진입 유지 |
| 차단 F-APP-04 | 작성자 메뉴의 차단 확인 및 결과, 내 정보에서 차단 목록/해제 확인. 차단 처리 후 영향받는 글과 댓글을 정리하고 포커스를 알맞은 목록 행에 반환 | 화면 이동과 검색·홈 요약·딥링크에도 정책 반영. 로딩/차단 해제/삭제된 사용자 상태 문구 제공 |
| 진행 복구 F-APP-05 | 시험 탭과 오답 복습 진입에서 마지막 진행 정보를 보이고 계속하기/새로 시작/삭제 선택. 저장 시점·문항 진행 위치를 간결하게 표시 | 오프라인·서버 검증 중 재시도를 제공. 만료·불일치는 새 시작 안내. 모의시험은 시험 기록의 서버 세션 재개를 사용 |
| 모의 제출 F-EXAM-04 | 제출 확인 → 보내는 중 버튼 중복 방지 → 서버 제출 확인 → 완료 메시지 → 시험 기록으로 이동. 시험 기록·오답·홈/내 정보 학습 통계를 갱신 | 제출 버튼 또는 뒤로가기 중에는 이탈을 안내한다. 응답 유실이면 세션을 조회해 완료 상태에서만 시험 기록으로 이동. 완료된 시험 route를 루트 스택에서 제거 |
| 시각 그래프 F-DICT-06 | 주요 그래프에서 이동·핀치·확대/축소 버튼과 초기 위치 복귀, 탭으로 노드 선택 및 요약·관련 항목·사전 상세 이동. 유형 선택과 파일 트리 진입 연계 | 핀치 중 노드 탭 오인 방지, 로딩/데이터 오류·고립 노드·긴 라벨 처리, 읽기 보조 관계 목록에 같은 노드·인접 정보 제공. 확대 전 라벨은 축약할 수 있고 선택한 항목의 전체 이름은 별도 영역에 표시한다. |

### P2-A 인증 화면 흐름

P2-A-III의 로그인과 회원가입 화면은 공통 로고 헤더, Safe Area, 키보드 대응 스크롤, 인라인 오류를 사용한다. 내 정보는 공개 이용 안내 또는 서버가 확인한 기본 프로필·자격 인증 상태를 표시한다. 로그아웃은 ConfirmDialog로 확인한다.

- 가입은 이메일 입력→REGISTER 코드 발송→코드 입력·확인→비밀번호·닉네임 입력→제출→로그인 순서로 안내한다. 확인한 코드는 화면 메모리에서 제출까지 유지하고 이메일 변경·재발송·화면 이탈·가입 완료 시 지운다. 이미 사용됨, 횟수 초과, 만료는 서버 코드에 따라 로그인 또는 코드 재발송 안내를 제공한다.
- 로그인은 서버 응답 뒤 기기 저장과 회원 정보 확인이 끝나면 성공으로 표시한다. 권한이 없는 화면은 로그인된 세션에서도 별도 안내한다. 보호 라우트는 복구 중에는 로딩 화면을 표시하고, 승인된 내부 경로만 로그인 이후 복귀 대상으로 사용한다.
- 일시 장애는 자격 거절과 구분해 재조회 또는 공개 홈 버튼을 제공한다. 갱신 결과가 불분명하면 이전 값으로 자동 갱신을 반복하지 않고 다시 로그인할 수 있게 안내한다. 로그아웃은 보호 화면을 닫고 기기 종료와 서버 폐기 미확인을 별도로 표시한다. [상태별 전환](03-ARCHITECTURE.md#모바일-인증-상태와-http-client)
- 공개 탭은 `booting`에도 열린다. 보호 화면은 미확인 복구 중 로딩을 표시하고, 재조회가 가능한 오류에는 다시 확인, 종료된 세션에는 재로그인 진입점을 제공한다. 시험과 커뮤니티에서는 비회원도 탭에서 로그인 안내까지 이동할 수 있다. [접근과 복귀](03-ARCHITECTURE.md#p2-a-iii-인증-화면과-보호-경로)
- 두 약관은 웹 `src/components/static/{terms,privacy}/snapshot/0.1.jsx`의 본문·목록·표·링크와 시행일을 네이티브 모달로 옮겼다. 표는 가로로 스크롤할 수 있고, 모달을 닫으면 입력과 동의가 유지된다. 웹·Linux Lab 조항의 모바일 출시 적합성과 동의 버전 기록은 사용자 검토 사항이다.
- API 37 에뮬레이터에서 보호 진입, 로그인·가입, 기본 회원 정보와 확인 창을 캡처했다. 모든 인증 입력은 로컬 fixture에서 시험했다. [로그인](screenshots/p2aiii/02-login.png), [가입](screenshots/p2aiii/04-signup.png), [이메일 확인](screenshots/p2aiii/05-email-verified.png), [이용약관](screenshots/p2aiii/06-terms.png), [내 정보](screenshots/p2aiii/08-member-account.png), [로그아웃](screenshots/p2aiii/10-logout-confirm.png), [재로그인 안내](screenshots/p2aiii/11-reauthentication.png)
- 840×1900 에뮬레이터에서 1.5배 글자와 시스템 다크 모드를 적용해 로그인 화면의 오류 안내·입력·버튼과 앱 라이트 모드를 확인했다. [좁은 화면과 큰 글자](screenshots/p2aiii/12-large-text-login.png)

P2-A-IV의 Android 실제 서비스 흐름에서 시험·커뮤니티 탭 로그인 복귀, 자격 인증 회원의 상세 표시, 실제 메일 재발송·코드 입력·두 약관 열람과 동의, 가입 성공 후 로그인 이동을 확인했다. 잘못된 코드, 횟수 초과, 만료, 등록된 이메일을 실제 서버 응답에 맞게 안내했다. 가입 결과를 알 수 없을 때에는 가입 폼의 재제출을 막고 로그인을 안내했다. 앱을 다시 연 뒤 회원 조회만 실패하면 사용자 정보 표시를 보류했다. 오프라인 로그아웃은 기기 종료와 서버 종료 미확인을 안내했다. [통합 증적](CHECKPOINT.md#p2-a-iv-실제-백엔드-인증-통합)

가입 증명 만료·소비와 가입 409는 실제 응답에 맞게 재발송·로그인 안내를 표시했다. 응답 전 제출 버튼을 두 번 눌렀을 때 가입 POST는 한 번만 도달했다. 별도 합성 계정으로 HTTPS 프로필 사진이 있는 회원에서 사진이 없는 회원으로 전환했다. 두 번째 회원의 기본 이미지가 표시됐고 첫 회원의 사진은 다시 요청되지 않았다.

### P0-T에서 확인한 화면 상태

- 사진·첨부 선택 취소 시 기존 선택을 유지한다. 읽기 불가, 비허용 형식, 파일 크기 초과, 요청 전체 크기 초과를 각각 입력 가까이 안내한다. 다운로드 공유는 저장 결과를 확인한 뒤 명시적으로 실행한다. PDF는 OS 미리보기에서 열고, 열기 대상이나 미리보기 사용이 어려운 경우 공유를 별도로 제공한다.
- 보호 이미지가 바뀌면 이전 이미지 영역을 비우고 새 요청의 로딩·오류를 표시한다. 보호 이미지의 권한 오류와 공개 이미지의 로딩은 각 흐름에서 처리한다. 통신과 캐시 정책은 [연동 계약](02-INTEGRATION.md#파일-접근-제어-계약)을 따른다.
- `src/spikes/SpikeHome.tsx`의 동작 버튼, fixture 별칭과 HUD는 개발 검증용이다. 실제 그래프의 관계 읽기 목록, 초점 이동, VoiceOver·TalkBack 및 글자 크기 검증은 F-DICT-06 구현 단계에 남긴다.

시험 진행·복습·출제와 인증·삭제 확인은 탭 밖 Root Stack으로 들어간다. 보호 화면에 도착하는 시스템 Back·제스처·딥링크는 새 사용자 세션의 권한에서 다시 확인한다.
