# 기존 서비스 기능 명세

기준 커밋과 작업 범위는 [CHECKPOINT](CHECKPOINT.md)를 참조한다. 경로는 별도 표기가 없으면 Linub-FE 기준이다. 표는 화면 수가 아니라 독립적으로 검수할 동작을 세는 기준이다. 각 행의 마지막 열은 후속 검증 항목이다. API 계약은 [02-INTEGRATION](02-INTEGRATION.md), 화면 경로와 UX는 [04-DESIGN](04-DESIGN.md)의 기준을 따른다.

## 서비스 구조와 권한

`src/RouterList.jsx`의 React Router 브라우저 라우트는 AuthenticationLayout(로그인·가입), MainLayout(헤더·비교 큐·토스트), AdminLayout(관리자 확인)으로 나뉜다. `src/App.jsx`는 RouterProvider를 바인딩한다. 로그인·회원가입은 직접 진입할 수 있고 MainLayout에는 일괄 인증 가드가 없다. 인증이 필요한 화면은 각 컴포넌트의 사용자 확인과 BE 정책을 대조한다. 관리자 레이아웃은 초기 인증 확인 이후 미로그인을 로그인으로, 비관리자를 홈으로 보낸다. 인증받은 문제 검토자는 별도 사용자 기능으로 포함한다.

## 계정과 약관

| ID | 기능과 확인된 동작 | 권한 | API | 범위 | FE 근거 | 네이티브 검토 |
| --- | --- | --- | --- | --- | --- | --- |
| F-AUTH-01 | 이메일·비밀번호 로그인, 빈 값 제출 제한, Enter 제출, 실패 토스트, 성공 후 홈 | 공개 | A-MOB-01, A-USER-04 | 이전 | `src/pages/authentication/login/index.jsx` LoginPage, `src/contexts/authContext.jsx` | 키보드 완료, 로그인 복귀 대상, 로딩 중 중복 제출 |
| F-AUTH-02 | 가입 이메일 코드 요청·재요청, 인증 성공 시 입력 잠금, 닉네임·비밀번호·확인, 약관·개인정보 열람 모달과 필수 동의, 가입 성공 안내 및 로그인 이동 | 공개 | A-MAIL-02, A-MAIL-01, A-MOB-04 | 이전 | `src/pages/authentication/signup/index.jsx` SignupPage | 코드 실패 후 재요청, 편집 시 확인 초기화, 가입 완료 후 로그인 진입 및 웹 쿠키 비의존 |
| F-AUTH-03 | 새로고침 세션 복구, 현재 사용자 로드, 헤더 로그아웃과 인증 상태 초기화 | 회원/복구 중 | A-MOB-02, A-MOB-03, A-USER-04 | 이전 | `src/contexts/authContext.jsx` AuthProvider, `src/apis/instance.js`, `src/components/common/header/index.jsx` | 콜드 스타트·포그라운드·계정 전환·만료 |
모바일 인증의 A-MOB-01–04는 BE 코드 구현을 확인했다. F-AUTH-01은 A-MOB-01 뒤 A-USER-04로 사용자 상태를 확인한다. F-AUTH-02에서 A-MAIL-02로 REGISTER 코드를 발송하고 A-MAIL-01로 검증한 뒤, 같은 코드를 A-MOB-04에 전달한다. 가입 완료 후에는 로그인 화면으로 이동한다. F-APP-01의 갱신과 로그아웃은 A-MOB-02/03을 사용한다. 기존 웹 쿠키 인증의 A-AUTH-01–03/06과 별개다. P2-A-I의 앱 인증 API와 세션 엔진은 구현했다. 로그인·가입·내 정보 화면, 전체 앱 연결, 실제 HTTPS 통합과 플랫폼 검증은 [로드맵](05-ROADMAP.md#p2-b-검증과-p2-a-진입-조건)을 따른다.

## 홈, 공개 탐색과 사전

| ID | 기능과 확인된 동작 | 권한 | API | 범위 | FE 근거 | 네이티브 검토 |
| --- | --- | --- | --- | --- | --- | --- |
| F-HOME-01 | 홈 소개, 통합 검색 진입, 사전·자유 풀이·모의시험 빠른 시작, 학습 가이드 연결 | 공개 | — | 이전 | `src/components/home/{intro,dashboard/fastStart,dashboard/studyFlow}/index.jsx`, `src/constants/fastStart.js` | Lab 카드와 관련 문구 편집 |
| F-HOME-02 | 인기·최근 사전, 최근 글과 서비스 건수 카드, 각 항목 상세 진입, 초기 스켈레톤 | 공개, 게시글 상세는 회원 | A-DICT-03, A-SAFE-09, A-STAT-01 | 이전 | `src/components/home/dashboard/{popularDictionary,recentDictionary,recentCommunity,statistic}/index.jsx` | 카드별 실패와 접근 제한을 구분 |
| F-DICT-01 | 목록 개요 및 계층 카테고리, 유형 필터, 태그와 요약, 20개씩 페이지 이동과 항목 상세 | 공개 | A-DICT-02 | 이전 | `src/components/dictionary/{list,sidebar}/index.jsx`, `src/constants/dictionaryCategory.js` | 목록의 searchText는 요청에 쓰이나 입력 UI는 통합 검색에서 제공. 조건 변경 시 페이지 초기화 검증 |
| F-DICT-02 | 개념·명령어·파일 상세, 조건부 목차, 관련 항목 이동, 설명·예시·태그, 명령 구문·옵션·인자·단축키, 파일 경로·형식 | 공개 | A-DICT-04 | 이전 | `src/components/item/{index.jsx,itemSection/index.jsx,itemIndex/index.jsx}`, `src/constants/sectionConfig.js` | 데이터 빈 섹션, 긴 표와 코드를 검증. TerminalBG는 표시용 |
| F-DICT-03 | 하위 명령 선택 시 상세 옵션·인자 로드, 실패 토스트 | 공개 | A-DICT-05 | 이전 | `src/components/item/command/subcommandSection/index.jsx` | 탭 경합, 참조 항목 표현 |
| F-DICT-04 | 목록·상세에서 비교 큐 추가, 큐 펼치기·개별 제거, 같은 유형 최대 2개, 중복 토픽 거절, 비교 시작 시 큐 초기화 | 공개 | A-DICT-04, A-DICT-08 | 이전 | `src/contexts/compareQueueContext.jsx`, `src/components/common/compareQueue/index.jsx`, `src/components/item/common/headerSection/index.jsx`, `src/components/dictionaryCompare/index.jsx` | 비교 짝 미등록/직접 진입과 화면 복귀 |
| F-DICT-05 | 항목 개인 메모 조회·수정·저장과 내 메모 페이지 목록에서 항목의 메모 위치로 이동 | 회원 | A-DICT-01, A-DICT-06, A-DICT-07 | 이전 | `src/components/item/common/memoSection/index.jsx`, `src/components/my/dashboard/memo/index.jsx` | 빈 메모, 실패 후 저장 버튼 회복, 계정 간 캐시 격리 |
| F-DICT-06 | 전체 또는 개념·명령어·파일 관계 그래프와 노드 선택, 파일 경로 계층 펼치기·항목 진입 | 공개 | A-DICT-09, A-DICT-10 | 이전 | `src/components/total/{index.jsx,graph/index.jsx,file/index.jsx}` | 시각 그래프와 파일 트리 유지. 유형별 fixture·제스처·보조 관계 목록 검증 |
| F-SEARCH-01 | 홈·헤더 검색, 전체 미리보기/사전/게시글 탭, 빈 검색어 차단, 검색어·탭 변경 시 페이지 초기화, 결과·무결과·오류에서 상세 이동 | 공개, 게시글 상세는 회원 | A-SEARCH-02, A-SAFE-10 | 이전 | `src/components/search/{index.jsx,dictionarySection/index.jsx,postSection/index.jsx}`, `src/components/common/header/index.jsx` | 한국어 IME와 URL 파라미터 인코딩, 요청 역전 |
 
## 시험, 오답 및 시험지

| ID | 기능과 확인된 동작 | 권한 | API | 범위 | FE 근거 | 네이티브 검토 |
| --- | --- | --- | --- | --- | --- | --- |
| F-EXAM-01 | 자유·모의 진입 전환, 자유 모드 과목 그룹/과목 선택 및 초기화·문항 수(10–100, 10단위), 모의 시험 선택과 이용 불가 시험 비활성 표시, 요약과 시작 | 회원 | A-EXAM-01, A-EXAM-02, A-STUDY-01, A-EXAM-07 | 이전 | `src/components/examEntry/{index.jsx,scopeSection/index.jsx,examSection/index.jsx,countSection/index.jsx,summarySection/index.jsx}` | 카테고리·사전 범위는 FE에서 비활성, eligibility 서버/클라이언트 대조 |
| F-EXAM-02 | 자유 풀이 선택지, 문항 점프·앞뒤 이동, 진행 상태·경과 시간, 정답·해설·정답률 토글, 종료 | 회원 | A-STUDY-01–02 | 이전 | `src/pages/exam/free/index.jsx`, `src/contexts/examFreeContext.jsx`, `src/components/examProcess/examFree{Header,Problem,Answer,Sidebar}/index.jsx` | 프로세스 종료 복원은 F-APP-05, 직접 진입에서 데이터 없을 때 진입 화면 복귀 |
| F-EXAM-03 | 모의 세션·문항 병렬 조회, 답 선택 서버 저장, 문항별 상태·점프·경과 표시, 비활성 세션 차단 | 회원 소유자 | A-EXAM-08, A-EXAM-09, A-EXAM-11 | 이전 | `src/pages/exam/mock/index.jsx`, `src/components/examProcess/examMock{Header,Problem,Sidebar}/index.jsx` | 최신 선택 보존, 순서 역전, 복귀 시 상태 재조회 |
| F-EXAM-04 | 중단·재개·제출, 기록 목록의 상태·시간·점수·페이지, 채점 및 오답 생성 | 회원 소유자 | A-EXAM-09, A-EXAM-10, A-EXAM-12, A-EXAM-13 | 이전 | `src/components/examProcess/examMock{Header,Sidebar}/index.jsx`, `src/components/my/dashboard/session/index.jsx` | 서버 제출 확인과 완료 안내 후 시험 기록 이동. 실패·응답 유실 때는 세션 확인 |
| F-EXAM-05 | 제출 후 결과 경로 진입점. `ExamResultPage`는 인증 가드와 Footer만 렌더하며 헤더·사이드바 이동 경로가 서로 다름 | 회원 | — | 제외 | `src/pages/exam/result/index.jsx`, `src/components/examProcess/examMock{Header,Sidebar}/index.jsx` | 제출 후 시험 기록으로 이동한다(F-EXAM-04). 초기 전용 결과 라우트는 범위 밖 |
| F-LEARN-01 | 자유·모의·복습에서 북마크 추가, 내 목록·문항 상세·선택 삭제. 상세는 질문과 섞인 보기, 데이터의 이미지·소스코드 분기를 사용하며 정답·해설 조회가 없다 | 회원 소유자 | A-PROB-01, A-PROB-02, A-PROB-03, A-PROB-04 | 이전 | `src/components/examProcess/exam{Free,Mock}Problem/index.jsx`, `src/components/problemReview/problemSection/index.jsx`, `src/components/my/dashboard/{bookmark,bookmarkDetail}/index.jsx` | 중복 북마크, 일괄 삭제 이후 목록 갱신. 웹 상세의 Image·TerminalBG import 누락은 앱 이식 때 바로잡는다 |
| F-LEARN-02 | 내 오답 목록, 최근/오답 횟수 정렬·페이지·선택 후 복습, 선택 문항 진행·해설 확인 | 회원 소유자 | A-PROB-13, A-PROB-15, A-STUDY-03 | 이전 | `src/components/my/dashboard/wrong/index.jsx`, `src/pages/problem/review/index.jsx`, `src/contexts/problemReviewContext.jsx`, `src/components/problemReview/` | 다중 ID 직렬화, 프로세스 종료 복원은 F-APP-05, 경계 문항 및 오답 ID 확인 |
| F-LEARN-03 | 자유·모의 설정 또는 선택 오답으로 PDF 생성, 내 시험지 목록, 파일 다운로드 | 회원 소유자 | A-EXAM-04, A-EXAM-05, A-FILE-02 | 이전 | `src/components/examEntry/pdfSection/index.jsx`, `src/components/my/dashboard/{wrong,pdf}/index.jsx`, `src/apis/file.js` | 생성 제한, 다운로드 실패, 파일명·공유·보관 |
## 커뮤니티와 알림

| ID | 기능과 확인된 동작 | 권한 | API | 범위 | FE 근거 | 네이티브 검토 |
| --- | --- | --- | --- | --- | --- | --- |
| F-COM-01 | 게시판 전체·공지·자유·QNA·건의/신고 탭, 페이징, 빈 상태, 글 상세 및 글쓰기 이동 | 회원 | A-SAFE-05 | 이전 | `src/pages/community/list/index.jsx`, `src/components/communityList/{index.jsx,headerSection/index.jsx}` | 탭 전환 및 뒤로가기 때 목록 위치 |
| F-COM-02 | 게시글 유형별 상세와 작성자·시간·조회수·상태 표시, 첨부 파일 저장 | 회원 | A-SAFE-06, A-FILE-01 | 이전 | `src/components/communityPost/{index.jsx,announcement,free,qna,complaint}/`, `src/components/common/file/index.jsx` | 문서 열기, 오류 재시도, 닫힌 질문 상태 |
| F-COM-03 | 자유·질문·건의/신고 작성, 제목·본문·선택 파일 제출 및 상세 이동 | 회원 | A-COM-08 | 이전 | `src/components/communityWrite/index.jsx`, `src/constants/communityWriteBoard.js` | 건의 enum 불일치, 파일 취소, 편집 후 이탈 확인 |
| F-COM-04 | 댓글 페이지 열람·작성 및 목록 갱신, 빈 상태. 서버는 닫힌 QNA 댓글을 거절 | 회원 | A-SAFE-07, A-SAFE-08 | 이전 | `src/components/communityPost/comment/index.jsx` | 게시글 유형·댓글 노출 조합 검증. 수정/삭제와 채택 UI 근거 없음 |
| F-COM-05 | 내 게시글·댓글 목록과 해당 글로 이동, 페이지 및 빈 화면 | 회원 본인 | A-COM-01, A-SAFE-05 | 이전 | `src/components/my/dashboard/{posts,comment}/index.jsx` | 목록 복귀와 닫힌/삭제된 글 |
| F-NOTE-01 | 헤더 서비스 알림, 미읽음 표시, 새로고침, 시간 순 목록·빈/실패 상태, 개별·전체 읽음 | 회원 | A-SAFE-11, A-NOTE-02, A-NOTE-03 | 이전 | `src/components/common/header/{index.jsx,notification/index.jsx}` | 계정 전환과 읽기 실패. A-NOTE-02 권한 검토 필요 |

## 마이페이지와 출제 기여

| ID | 기능과 확인된 동작 | 권한 | API | 범위 | FE 근거 | 네이티브 검토 |
| --- | --- | --- | --- | --- | --- | --- |
| F-MY-01 | 내 프로필·자격 현황과 활동 집계/학습 기록 표시, 프로필 사진 선택·미리보기, 닉네임·소개 수정, 로그아웃 | 회원 본인 | A-USER-03, A-USER-04, A-USER-05, A-USER-07, A-USER-08, A-MOB-03 | 이전 | `src/components/my/intro/{profile,aggregation,record}/index.jsx`, `src/pages/my/index.jsx` | 사진 MIME/용량·편집 취소·무통계 상태 |
| F-MY-02 | 주간 학습 목표 값 수정과 통계 갱신, 서버는 월요일 변경만 허용 | 회원 본인 | A-USER-08, A-USER-09 | 이전 | `src/components/my/intro/record/index.jsx` | 서울 기준 검증, 실패 시 기존 값 유지 |
| F-MY-03 | 마이페이지 개요의 통계, 최근 시험/재개, 추천 오답에서 즉시 복습, 최근 문제 요청·심사 개요 | 회원 본인 | A-USER-06, A-EXAM-10, A-EXAM-13, A-PROB-08, A-PROB-12, A-PROB-15, A-STUDY-03 | 이전 | `src/components/my/dashboard/intro/index.jsx` | 섹션별 로딩·실패, 추천 비어 있음 |
| F-MY-04 | 자격 인증 요청, 종류·증빙 이미지 필수·미리보기, 심사 상태/기록 및 인증 배지 | 회원 본인 | A-USER-01, A-USER-02, A-USER-03, A-MEDIA-01 | 이전 | `src/components/my/dashboard/certification/index.jsx`, `src/components/my/intro/profile/index.jsx` | 웹의 업로드 전 선택 UI 유지, 제출 증빙 펼치기는 PrivateImage 사용 |
| F-CONTRIB-01 | 문제 요청 도입과 1–5단계, 제목·질문, 이미지/코드·언어, 객관식 보기 또는 단답, 과목, 해설·미리보기 후 제출 | 회원 | A-EXAM-02, A-PROB-11 | 이전 | `src/components/problemRequest/{index.jsx,sequence1,sequence2,sequence3,sequence4,sequence5,preview}/` | 편집값을 경로에 담지 않기, multipart 구성, 중도 이탈 |
| F-CONTRIB-02 | 내 문제 요청 기록 및 심사 진행·결과/의견 펼치기, 요청 작성으로 이동 | 회원 본인 | A-PROB-05, A-PROB-08 | 이전 | `src/components/my/dashboard/request/index.jsx` | 심사 미완료 및 없는 의견 |
| F-CONTRIB-03 | 인증 사용자 심사 대상 페이지, 상세 문항/답안/과목/리뷰, 적합·부적합 및 사유 제출 | 자격 인증 사용자 | A-PROB-06, A-PROB-09, A-PROB-10 | 이전 | `src/components/my/dashboard/{sidebar,judge,judgeDetail}/index.jsx` | 내 요청·기심사·종료·인증 변동. 역할이 USER여도 자격 조건으로 이용 가능 |

## 가이드, 지원과 정적 문서

| ID | 기능과 확인된 동작 | 권한 | API | 범위 | FE 근거 | 네이티브 검토 |
| --- | --- | --- | --- | --- | --- | --- |
| F-HELP-01 | 가이드 홈의 시작 유형·학습 흐름·기능 탐색, 상세의 이전·다음/관련 가이드 및 기능 링크, 로드맵 학습 대상 선택 | 공개 | — | 이전 | `src/components/guide/{intro,dashboard}/`, `src/components/guideContent/{index.jsx,sidebar/index.jsx}`, `src/constants/guideCategory.js` | Lab 제외 영향 반영. 설명 텍스트가 구현 근거를 대체하지 않음 |
| F-HELP-02 | 가이드 홈 FAQ 6개 및 전체 FAQ의 카테고리·검색·질문 펼침 및 관련 기능 링크 | 공개 | — | 이전 | `src/components/guide/dashboard/faq/index.jsx`, `src/components/guideContent/faq/index.jsx`, `src/constants/{faqList,faqCategory}.js` | 빈 검색, 키보드와 펼침 상태, Lab FAQ 노출 정책 |
| F-HELP-03 | 고객지원 홈, 문의 유형·제목·내용·이메일·비밀번호 확인·선택 이미지, 제출 후 이메일로 문의번호 안내 | 공개 | A-SUP-01 | 이전 | `src/components/support/{intro,dashboard}/index.jsx`, `src/components/supportWrite/index.jsx` | 계정 인증과 별개, 메일 지연 및 응답 불명확 시 중복 방지 |
| F-HELP-04 | 문의번호와 문의 비밀번호로 조회, 상태·본문·답변 확인과 새 문의/지원 홈 이동. 조회 결과의 첨부 이미지를 렌더하는 UI 근거 없음 | 공개, 문의 접근 정보 필요 | A-SUP-02 | 이전 | `src/components/supportView/{index.jsx,inquiry/index.jsx}` | 비회원 첨부 A-MEDIA-02의 FE 함수만 추가. 기존 상세의 표시 범위 유지 |
| F-HELP-05 | 개인정보·이용약관·책임의 한계·법적 고지, 버전 스냅숏과 문의/외부 링크, 연락 이메일 복사 | 공개 | — | 이전 | `src/components/static/{index.jsx,privacy,terms,responsibility,legal}/`, `src/components/common/footer/index.jsx`, `src/constants/footerMenu.js` | 법적 본문 편집 권한과 등록 버전 확인 |
| F-HELP-06 | 존재하지 않거나 잘못된 항목 안내·홈 및 이전 이동 | 공개 | — | 이전 | `src/pages/wrong/index.jsx`, `src/components/common/wrong/index.jsx`, `src/RouterList.jsx` | 단일 세그먼트 catch 오류와 네이티브 딥링크 fallback 검증 |

## 초기 제외와 영향

| ID | 기능 | 권한 | API | 범위 | FE 근거 | 확인 항목 |
| --- | --- | --- | --- | --- | --- | --- |
| F-X-01 | Linux Lab 시작 전 환경·사양·수용량·주의사항, 실습 세션 및 상태·종료, 실습 중 사전·추천·팁 | 실습 회원 | A-LAB-01–09 | 제외 | `src/pages/lab/{entry,practice}/index.jsx`, `src/components/{labEntry,labPractice}/`, `src/hooks/useLab*.js` | Lab 앱 경로 없음. 사전·시험의 표시용 TerminalBG 유지 |
| F-X-02 | 관리자 대시보드·통계 재집계, 사용자/사전/문제/등록요청 관리, 인증 승인, 문의 처리, 알림 방송 및 Lab 운영 | 관리자 | A-ADM-01–24, A-MEDIA-01, A-MEDIA-04 | 제외 | `src/pages/admin/index.jsx`, `src/layouts/adminLayout/index.jsx`, `src/components/admin/`, `src/constants/adminSidebar.js` | 앱에서 관리자 화면 제외. 기존 관리자 웹의 자격 증빙·문의 첨부는 PrivateImage 사용 |
| F-X-03 | 공지 글쓰기 및 공지 유형 | 관리자 | A-COM-08 | 제외 | `src/constants/communityWriteBoard.js`, `src/components/communityWrite/index.jsx` | 공지 게시물 표시와 일반 글쓰기 유지. BE AnnouncementCreateStrategy가 역할 검사 |

Lab 참조 점검은 헤더·메뉴(`menu.js`), 홈 빠른 시작/학습 흐름, 푸터, 가이드 분류·소개·경로·학습 콘텐츠·FAQ, 사전 옵션·하위명령 안내, 문의 타입, 약관/책임 문서에서 확인했다. 앱에서 실행을 약속하는 링크·문구는 비활성/제외하고, 공용 문의 타입과 법적 스냅숏의 처리 결정은 [05-ROADMAP](05-ROADMAP.md#사용자-검토-사항)을 따른다. 사전 항목과 일반 인증·이미지·토스트를 Lab도 이용한다. `src/components/common/terminal/index.jsx`의 출력은 사전·시험·출제에도 쓰이며 xterm 세션과 독립적이다. 향후 Lab은 별도 기능 라우트로 추가 가능하다.

## 기능 인벤토리 교차 검증

`RouterList`의 35개 path 선언과 28개 `src/pages/**/index.jsx` 진입을 기준으로 로그인·가입, MainLayout의 홈·사전·시험·Lab·문제·내 정보·커뮤니티·검색·가이드·전체 사전·지원·정적 문서·fallback, AdminLayout의 세 진입 패턴을 [라우트 매핑](04-DESIGN.md#웹과-앱-라우트-매핑)과 대조한다. `MYPAGE_SIDEBAR` 11개와 북마크/심사 상세, `GUIDE_CATEGORY`의 모든 콘텐츠 분기, `COMMUNITY_BOARD` 5개, 공통 헤더·푸터·비교 큐도 ID 행에 귀속한다. API만 있거나 호출하지 않는 비밀번호 재설정·탈퇴·댓글 고정·통합 조회 등은 [02-INTEGRATION](02-INTEGRATION.md)에 근거를 남긴다. 푸시·생체인증·위젯은 추후 검토 대상이며 인벤토리 수에 포함하지 않는다.
## 기능 수와 판정 기준

기존 인벤토리 42개 중 이전 38개, 제외 4개다. 제외에는 모의시험 화면 골격 1개와 이전 분석의 Lab·관리자 범위 3개가 포함된다. 여러 화면에서 쓰는 동일 기능은 하나의 ID로 센다. 앱에는 신규 5개를 추가해 초기 대상이 43개이며, 운영 기능 1개는 앱 화면 수에 포함하지 않는다. 전체 문서 ID는 48개다.
## 초기 앱 신규 기능과 출시 운영 요건

| ID | 목적과 사용자 동작 | 권한 | API | 범위 | 근거 | 검증 |
| --- | --- | --- | --- | --- | --- | --- |
| F-APP-01 | 모바일 세션 발급·보관·회전·폐기 및 앱 재실행 복구. 이메일 로그인/가입 화면은 F-AUTH-01–03에 연결 | 공개 진입, 세션 자격증명 또는 회원 | A-MOB-01–04, A-USER-04 | 신규 | 기존 웹 AuthContext 및 cookie 기반 계약과 분리, 승인 §3.3 | 양 플랫폼 복구, 동시 갱신과 계정 전환 |
| F-APP-02 | 내 정보에서 재인증하고 계정 삭제를 요청, 접수·완료/실패 안내와 로그아웃. 앱 외 경로도 제공 | 계정 소유자 | A-DEL-01–02, W-DEL-01–03 | 신규 | 기존 탈퇴는 INACTIVE 전이, 승인 §3.8 | 재인증, 파일·연관 데이터, 외부 경로 및 스토어 검증 |
| F-APP-03 | 글·댓글·사용자를 유형과 사유로 신고, 중복 접수 안내, 신고자 정보 보호 | 회원 | A-SAFE-01, A-SAFE-05–07 | 신규 | 건의/신고 게시판 및 문의는 대상 참조형 신고 기능과 별개 | 존재하지 않는/숨긴 대상, 중복 및 권한 |
| F-APP-04 | 글/댓글 작성자 차단, 차단 목록 조회 및 해제, 대상 콘텐츠 및 상호작용 제한 | 회원 | A-SAFE-02–11 | 신규 | 기존 BE/FE에 회원 간 차단 기능 미확인 | 직접 링크, 검색·홈·알림·캐시와 계정 전환 |
| F-APP-05 | 자유 풀이와 오답 복습의 마지막 저장 지점 복구·폐기 | 회원 본인 | A-STUDY-01–03, A-PROB-15 | 신규 | 기존 FE Context는 메모리, 승인 §3.10 | 강제 종료·데이터 파손·만료·사용자 격리 |
| F-OPS-01 | 신고 접수 후 운영자 검토, 결정과 근거 기록, 콘텐츠·사용자 조치 | 운영자 | A-MOD-01–03 | 출시 운영 | 기존 웹 지원 답변 및 사용자 관리 기능 재사용 가능 범위를 검토 | 운영 수단·권한·감사 기록과 처리 책임자 |

신규 API와 모델은 [INTEGRATION](02-INTEGRATION.md#신규-api-및-기존-api-보강-설계), 화면 동선은 [DESIGN](04-DESIGN.md#웹과-앱-라우트-매핑)에서 확인한다.
