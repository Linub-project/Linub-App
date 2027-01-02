# 기존 백엔드 연동 계약

기준 커밋은 [CHECKPOINT](CHECKPOINT.md)를 참조한다. Spring Boot 4.1.1, Java 21, Gradle, Spring Security/JPA, MySQL, 메일, Redis 통합, Docker/WebSocket, OpenPDF 의존성은 `Linub-BE/build.gradle` 기준이다. HTTP 진입점에서 Controller → Flow 또는 Service → Repository/도메인으로 이어진다. 다음 표와 본문의 BE 경로는 `Linub-BE/src/main/java/com/linub/`, FE 경로는 `Linub-FE/src/` 기준이다. 배포 설정값과 실제 세션은 정적 소스에서 확정할 수 없다.

## P1 환경과 HTTP Client

`.env.example`을 참고해 `EXPO_PUBLIC_APP_ENV`에 `local`, `staging` 또는 `production`을 설정한다. `EXPO_PUBLIC_API_BASE_URL`은 자격증명·경로·쿼리·fragment가 없는 HTTP(S) origin이다. BE `application.properties`의 포트는 8082이고, Android Emulator에서 호스트 서버에는 `http://10.0.2.2:8082`로 접근한다. Local HTTP는 개발 모드의 루프백 주소로 제한한다. Staging과 Production은 HTTPS를 사용한다. 설정 오류는 첫 요청 전에 `ApiError('configuration')`으로 전달하며 화면 탐색은 설정 없이 시작할 수 있다. `EXPO_PUBLIC_*`는 번들에 포함되는 공개 값이다. [Expo 환경 변수](https://docs.expo.dev/guides/environment-variables/)

일반 API는 `api/runtimeClient.ts`의 `apiClient.request`를 사용한다. Spring Pageable의 `page`는 0 기반이고 `sort`와 배열 값은 반복 키로 직렬화한다. 쿼리의 `null`·`undefined`를 생략한다. 성공 본문은 API별 DTO·목록·Spring Page·스칼라다. `204`와 빈 본문은 `undefined`, 명시적인 평문은 `response: 'text'`로 읽는다. 도메인 decoder를 사용해 필요한 형식으로 검증한다.

```ts
const page = await apiClient.request('/api/v1/dictionaries', {
  query: { page: 0, size: 20, sort: 'createdAt,desc' },
  signal,
  decode: value => readSpringPage(value, decodeDictionaryListItem),
});
```

`method`로 POST·PUT·PATCH·DELETE를 지정하고 `body`에 JSON 객체 또는 스칼라를 전달한다. Java Long의 안전 범위를 넘어가는 JSON 숫자는 저장하거나 전송하기 전에 거부한다. 서버의 문자열 계약을 사용하는 ID는 경로·쿼리에서 자릿수를 유지한다.

| 결과 | `ApiError.kind` |
| --- | --- |
| HTTP 400/422, 401, 403, 404 | `input`, `authentication`, `forbidden`, `not-found` |
| HTTP 409, 429, 5xx 및 기타 | `conflict`, `rate-limit`, `server`, `http` |
| 전송 실패, 15초 기본 deadline, 요청 취소 | `network`, `timeout`, `cancelled` |
| 잘못된 JSON·HTML 성공 응답·decoder 실패, 잘못된 설정 | `format`, `configuration` |

기본 오류 메시지는 클라이언트 안내 문구다. 구조화된 BE 오류의 `status`, `serverCode`, `serverMessage`는 기능이 필요한 경우 선택해 사용한다. `runtimeClient.ts`는 전역 설정과 무관하게 `expo/fetch`를 사용해 `credentials: 'omit'`과 `redirect: 'error'`를 적용한다. Authorization은 검증한 origin의 보호 요청에만 작성한다. 재시도는 요청의 의미를 아는 Query 호출부에서 관리한다. [Expo SDK 58 fetch](https://docs.expo.dev/versions/v58.0.0/sdk/expo/#expofetch-api)

P2는 `createRuntimeApiClient(session)`에 `ApiSessionAdapter`를 주입한다. `getSession`은 현재 세대와 메모리 Access Token을 반환한다. `auth: 'required'`에서 자격증명이 없으면 인증 오류를 반환한다. 보호 요청의 실제 401을 `onUnauthorized`가 받고, 동일 세대의 명시적 `replay: 'safe-read'` GET에서만 갱신된 자격증명으로 최대 한 번 재전송한다. 세대가 바뀐 뒤 도착한 결과는 취소 오류로 처리한다. Refresh 회전·복구·single-flight는 P2가 담당한다. 파일 전송은 [P0-T 파일 계약](#p0-t-파일-전송과-보호-이미지-계약-확인)을 따른다.

## 인증과 오류

- **확인** `apis/instance.js`는 `VITE_BACKEND_URL`을 읽고 publicApi, Bearer API, withCredentials 인증 API를 나눈다. `utils/tokenStore.js`의 Access Token은 메모리 값이며 `contexts/authContext.jsx`는 시작 시 reissue → me를 호출한다. 일반 API의 401에서 공유 refreshPromise로 갱신한 뒤 요청당 한 번 재시도한다. authApi에 같은 재시도 루프는 없다. `apis/error.js`는 서버 message/code에서 읽고 기본 메시지로 폴백한다.
- **확인** `controller/authentication/AuthController.java`, `flow/authentication/{Login,Signup,Logout,ReissueAccessToken,Withdraw}Flow.java`, `util/CookieUtil.java` 기준 가입·로그인은 `JwtResponse.token`과 별도 `Set-Cookie`를 반환한다. `refresh_token`은 HttpOnly, Secure, SameSite=None, Path=/이며 재발급은 그 쿠키만 바인딩한다. 재발급은 활성 사용자 여부를 검사하고 Access Token을 반환한다. 로그아웃/탈퇴는 Bearer 사용자로 처리하고 쿠키를 만료시킨다. 기존 서버 폐기와 토큰 용도는 R-INT-07에서 분석한다. FE 가입 완료 화면은 Access Token을 적용하지 않고 로그인으로 이동한다.
- **확인** `config/SecurityConfig.java`, `constant/SecurityConstant.java`, `util/JwtAuthenticationFilter.java` 기준 Bearer의 사용자 ID와 역할로 principal을 구성한다. 관리자 URL은 역할 검사, 공개 패턴 외는 인증이 필요하다. 공개 패턴은 일부 경로의 HTTP 메서드까지 한정하지 않으므로 사전 메모처럼 principal이 필요한 공개 패턴을 앱에서는 회원 기능으로 다룬다. P0-S1 이후 필터가 JWT 클레임을 직접 파싱하고 만료·형식 오류에서 인증 컨텍스트를 지우며 빈 401과 `WWW-Authenticate: Bearer`를 보낸다. Spring Security 진입점은 미인증 401, 권한 부족 403을 설정한다. 접근 차단, 빈 본문, 잘못된 JSON, 통신 실패를 별개로 처리한다. `response/exception/GlobalExceptionHandler.java`의 BaseException 계약은 인벤토리 공통 규칙을 따른다.
- **확정** 앱은 [B-01 모바일 인증](#b-01-모바일-인증-계약)을 사용한다. 네이티브 인증의 선행 검증은 SecureStore·세션 복구·폐기와 서버 응답 유실이다(R-INT-01). 브라우저 쿠키와 기존 웹 엔드포인트는 웹 계약을 유지한다.

## 시험과 사용자 격리

- **확인** `flow/exam/{ExamFreeCreateFlow,ExamMockCreateFlow,ExamSessionViewFlow,ExamSessionManipulateFlow,ExamSessionSubmitFlow}.java`에서 자유 풀이는 문제 배열을 만들고 모의는 DB 세션 ID를 만든다. 조회·선택·상태 변경·제출은 세션 소유자 기준 검사다. 선택은 세션 문항 및 옵션 소속을 검사하며, 제출은 IN_PROGRESS만 받아 채점 후 오답을 생성한다. `domain/exam/ExamSession.java`와 `scheduler/ExamScheduler.java`는 상태·만료·누적 시간의 원천이다. 중단의 amount는 경과량이고 resume는 누적 시간과 만료를 사용한다. 사용자 캐시의 시간·답안보다 서버 상태를 우선한다.
- **R-INT-02 (P0)** 중단 요청은 클라이언트 amount를 받으며 옵션 저장 시에도 서버가 마지막 선택 이후 경과량을 누적한다. 뒤로가기·네트워크 응답 유실·기기 시간대 변경·서버 스케줄러와 경합할 때 중복/누락 가능성이 있다. A-EXAM-09 DTO의 시간을 확인해 표시 기준을 정하고, 답안 저장을 문항별 순서 보장 후 상태 변경을 실행한다. 전송 결과가 불명확하면 재조회로 복구한다. 동일 계정 웹/앱 동시 변경과 정지 후 재개·제출을 검증 환경에서 비교한다. 기기 타이머로 자동 제출하는 기능은 별도 승인이 필요하다.
- **확인** 북마크 생성은 중복을 검사하고 상세와 삭제는 소유권을 검사한다(`flow/problem/ProblemBookmarkFlow.java`). A-PROB-03의 `ProblemViewResponse`는 질문·유형·보기·이미지·코드 데이터를 포함하나 정답·해설 조회는 없다. FE 상세의 조건부 이미지·코드 분기는 해당 컴포넌트 import가 누락되어 있다. 오답 복습은 ID 유효성과 소유권 검사 후 문항 데이터를 반환한다(`ProblemWrongViewFlow.java`). 사전 메모는 인증 사용자와 사전 ID 조합으로 처리한다(`flow/dictionary/DictionaryMemoFlow.java`, `DictionaryViewFlow.java`).

## 엔드포인트 전수 인벤토리

현재 BE에서는 116개 REST 매핑과 `WebConfig`의 정적 리소스 패턴 1개, `WebSocketConfig` 1개가 확인된다. 활성 진입점은 118개다. 웹 소스, 앱 전환과 로드맵의 API 참조는 이 표의 ID를 따른다. 권한은 정적 소스 기준이며 실제 Cloud/proxy 경로는 추후 확인한다. 왼쪽의 경로 변수는 명시된 URL 위치와 Controller 시그니처를 따른다. `Pageable`은 `page` 0 기반, `size`, `sort=필드,asc|desc`다. FE의 URL 페이지는 해당 화면에서 1 기반 표시한다. Spring Page의 `content,totalElements,totalPages,number,size,numberOfElements`를 adapter에서 읽고 직렬화 형식은 스테이징 fixture로 고정한다. 성공 응답은 DTO, 숫자, 목록, 파일 또는 빈 본문이다. BaseException은 `{success:false,code,message}`와 코드별 HTTP 상태다.

| 분류 | 뜻 | 수 |
| --- | --- | --- |
| 그대로 | 현재 계약 사용 | 46 |
| 앱 처리 | 네이티브 직렬화, 파일, 캐시, 클라이언트 흐름 수정 | 18 |
| 신규 계약 | 아래 신규 설계 인벤토리에서만 집계 | 0 |
| 수정 검토 | 보안/계약 검토 이후 사용 | 3 |
| 검증 | 실기기 또는 격리 환경에서 검증 후 채택 | 3 |
| 제외 | 관리자·Lab·웹 인증 전용·미연결/비이전 API | 48 |

FE 열의 함수는 `apis/<모듈>.js` 또는 명시한 Context/기능 기준이다. 함수가 있어도 UI 호출이 없는 경우 [대조 결과](#fe와-be-불일치-및-미연결-진입점)와 [파일 접근 제어 계약](#파일-접근-제어-계약)에 표시한다. JSON DTO와 관련 model은 아래 필드 표를 따른다. ¹ 사전 공개 URL 패턴과 회원 principal 요구가 겹친다.
### MobileAuthController

BE `controller/authentication/MobileAuthController.java`. [B-01 상세 계약](#b-01-모바일-인증-계약)

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-MOB-01 | POST `/api/v1/auth/mobile/login` | 공개 | `MobileLoginRequest` | 200 `MobileSessionResponse` | `login` / — | 앱 처리 |
| A-MOB-02 | POST `/api/v1/auth/mobile/refresh` | refresh 자격 | `MobileRefreshRequest` | 200 `MobileSessionResponse` | `refresh` / — | 앱 처리 |
| A-MOB-03 | POST `/api/v1/auth/mobile/logout` | refresh 자격 | `MobileLogoutRequest` | 204 | `logout` / — | 앱 처리 |
| A-MOB-04 | POST `/api/v1/auth/mobile/signup` | 공개 | `MobileSignupRequest` | 201 | `signup` / — | 앱 처리 |

### AdminCertificationController

BE `controller/admin/AdminCertificationController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-01 | GET `/api/v1/admin/certifications/requests/all` | 관리자 | `Pageable` | `Page<AdminCertificationRequestResponse>` | `getAllCertificationRequests` / `certification.getAllCertificationRequests` | 제외 |
| A-ADM-02 | PATCH `/api/v1/admin/certifications/requests/{id}` | 관리자 | `JSON AdminCertificationRequest` | 빈 본문 | `updateCertificationRequest` / `certification.updateCertificationRequest` | 제외 |
### AdminController

BE `controller/admin/AdminController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-03 | POST `/api/v1/admin/access-token` | 공개→서버 역할 확인 | `JSON LoginRequest` | `String` | `getAccessToken` / — | 제외 |
### AdminDictionaryController

BE `controller/admin/AdminDictionaryController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-04 | GET `/api/v1/admin/dictionaries/all` | 관리자 | — | `List<DictionarySimpleResponse>` | `getAllConcepts` / `admin.getAllDictionary` | 제외 |
| A-ADM-05 | POST `/api/v1/admin/dictionaries` | 관리자 | `JSON CreateDictionaryRequest` | 빈 본문 | `createDictionary` / `admin.createDictionary` | 제외 |
| A-ADM-06 | GET `/api/v1/admin/categories/all` | 관리자 | — | `List<CategoryResponse>` | `getAllCategories` / `admin.getAllCategories` | 제외 |
| A-ADM-07 | PUT `/api/v1/admin/dictionaries/{id}/relations` | 관리자 | `JSON UpdateRelatedInformationRequest` | 빈 본문 | `updateDictionaryRelations` / `admin.putRelatedInfo` | 제외 |
| A-ADM-08 | GET `/api/v1/admin/dictionaries/{id}/relatedInfo` | 관리자 | — | `RelatedInformationResponse` | `getRelatedInformation` / `admin.getAllRelatedInfo` | 제외 |
| A-ADM-09 | POST `/api/v1/admin/dictionaries/comparison` | 관리자 | `JSON DictionaryComparisonCreateRequest` | 빈 본문 | `createDictionaryComparison` / `admin.createDictionaryComparison` | 제외 |
| A-ADM-10 | GET `/api/v1/admin/dictionaries/comparison/all` | 관리자 | — | `List<admin.dictionary.DictionaryComparisonResponse>` | `getAllDictionaryComparisons` / `admin.getAllDictionaryComparison` | 제외 |
### AdminLabController

BE `controller/admin/AdminLabController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-11 | GET `/api/v1/admin/labs/sessions` | 관리자 | — | `AdminLabSessionResponse` | `getLabSessionsForAdmin` / `admin.getLabStatistics` | 제외 |
### AdminNotificationController

BE `controller/admin/AdminNotificationController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-12 | POST `/api/v1/admin/notifications/broadcast` | 관리자 | `JSON BroadcastMessageRequest` | 빈 본문 | `broadcastMessage` / `admin.broadcastMessage` | 제외 |
### AdminProblemController

BE `controller/admin/AdminProblemController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-13 | POST `/api/v1/admin/problems` | 관리자 | `바인딩 ProblemCreateRequest` | 빈 본문 | `createProblem` / `admin.createProblem` | 제외 |
| A-ADM-14 | POST `/api/v1/admin/problems/file` | 관리자 | `바인딩 MultipartFile` | 빈 본문 | `createProblemWithFile` / `admin.createProblemWithFile` | 제외 |
| A-ADM-15 | GET `/api/v1/admin/problems/all` | 관리자 | `Pageable` | `Page<AdminProblemListResponse>` | `getAllProblems` / `admin.getAllProblems` | 제외 |
| A-ADM-16 | GET `/api/v1/admin/problems/{id}` | 관리자 | — | `AdminProblemDetailResponse` | `getProblemDetail` / `admin.getProblemDetail` | 제외 |
| A-ADM-17 | PUT `/api/v1/admin/problems/{id}` | 관리자 | `바인딩 ProblemUpdateRequest` | 빈 본문 | `updateProblem` / `admin.updateProblem` | 제외 |
### AdminProblemRequestController

BE `controller/admin/AdminProblemRequestController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-18 | GET `/api/v1/admin/problem-requests/all` | 관리자 | `Pageable` | `Page<ProblemRequestDetailResponse>` | `getAllProblemRequests` / `admin.getAllProblemRequests` | 제외 |
### AdminStatisticController

BE `controller/admin/AdminStatisticController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-19 | GET `/api/v1/admin/statistics/all` | 관리자 | — | `AdminStatisticResponse` | `getAdminStatistics` / `admin.getDashboardStatistics` | 제외 |
| A-ADM-20 | POST `/api/v1/admin/statistics/refresh` | 관리자 | — | 빈 본문 | `forceCreateAdminStatistic` / `admin.refreshStatistics` | 제외 |
### AdminSupportController

BE `controller/admin/AdminSupportController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-21 | PATCH `/api/v1/admin/supports/{uuid}/process` | 관리자 | `JSON SupportProcessRequest` | 빈 본문 | `processInquiry` / `admin.processInquiry` | 제외 |
| A-ADM-22 | GET `/api/v1/admin/supports/all` | 관리자 | `Pageable` | `Page<SupportResponse>` | `getAllSupports` / `admin.getAllInquiry` | 제외 |
### AdminUserController

BE `controller/admin/AdminUserController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-ADM-23 | GET `/api/v1/admin/users/all` | 관리자 | `바인딩 UserSearchCondition + Pageable` | `Page<UserManagementResponse>` | `getUsersForAdmin` / `admin.getAllUsers` | 제외 |
| A-ADM-24 | PATCH `/api/v1/admin/users/status` | 관리자 | `JSON AdminUserUpdateStatusRequest` | `UserManagementResponse` | `updateUser` / — | 제외 |
### AuthController

BE `controller/authentication/AuthController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-AUTH-01 | POST `/api/v1/auth/signup` | 공개 | `JSON SignupRequest` | `JwtResponse` 및 Set-Cookie | `signup` / `auth.signup` | 제외 |
| A-AUTH-02 | POST `/api/v1/auth/login` | 공개 | `JSON LoginRequest` | `JwtResponse` 및 Set-Cookie | `login` / `contexts/authContext.login` | 제외 |
| A-AUTH-03 | POST `/api/v1/auth/logout` | 회원 | — | 빈 본문 및 쿠키 만료 | `logout` / `contexts/authContext.logout` | 제외 |
| A-AUTH-04 | POST `/api/v1/auth/reset` | 회원 | `JSON ResetPasswordRequest` | 빈 본문 | `resetPassword` / — | 제외 |
| A-AUTH-05 | PATCH `/api/v1/auth/withdraw` | 회원 | — | 빈 본문 | `withdraw` / — | 제외 |
| A-AUTH-06 | POST `/api/v1/auth/reissue` | 공개+쿠키 | `Cookie refresh_token` | `JwtResponse` | `reissueAccessToken` / `instance.reissueAccessToken` | 제외 |
### CommentController

BE `controller/community/CommentController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-COM-01 | GET `/api/v1/comments/me` | 회원 | `Pageable` | `Page<MyCommentListResponse>` | `getMyComments` / `community.getMyComments` | 그대로 |
| A-COM-02 | GET `/api/v1/posts/{id}/comments/all` | 회원 | `Pageable` | `Page<CommentDetailResponse>` | `getAllPostComments` / `community.getAllPostComments` | 그대로 |
| A-COM-03 | POST `/api/v1/posts/{id}/comments` | 회원 | `JSON CommentCreateRequest` | `Long` | `createComment` / `community.createComment` | 그대로 |
| A-COM-04 | PATCH `/api/v1/posts/{postId}/comments/{commentId}` | 회원 | `query fix:Boolean` | 빈 본문 | `updateComment` / `community.updateComment` | 제외 |
### PostsController

BE `controller/community/PostsController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-COM-05 | GET `/api/v1/posts` | 회원 | `바인딩 PostSearchCondition + Pageable` | `Page<PostListResponse<PostListData>>` | `getPostList` / `community.getPostList` | 그대로 |
| A-COM-06 | GET `/api/v1/posts/home` | 공개 | `Pageable` | `List<PostListSimpleResponse>` | `getPostList` / `community.getHomePostList` | 그대로 |
| A-COM-07 | GET `/api/v1/posts/{id}` | 회원 | — | `PostDetailResponse<PostDetailData>` | `getPost` / `community.getPost` | 그대로 |
| A-COM-08 | POST `/api/v1/posts` | 회원, 공지 관리자 | `바인딩 PostCreateRequest` | `Long` | `create` / `community.createPost` | 앱 처리 |
### DictionaryCreateController

BE `controller/dictionary/DictionaryCreateController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-DICT-01 | PUT `/api/v1/dictionaries/{id}/memo` | 회원¹ | `JSON DictionaryMemoPutRequest` | 빈 본문 | `patchUserMemo` / `dictionary.putDictionaryMemo` | 수정 검토 |
### DictionarySearchController

BE `controller/dictionary/DictionarySearchController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-DICT-02 | GET `/api/v1/dictionaries` | 공개 | `바인딩 DictionarySearchCondition + Pageable` | `Page<DictionaryListResponse>` | `getDictionaries` / `dictionary.getDictionaries` | 그대로 |
| A-DICT-03 | GET `/api/v1/dictionaries/home` | 공개 | `Pageable` | `Page<DictionaryListSimpleResponse>` | `getRecentDictionaries` / `dictionary.getHomeDictionaries` | 그대로 |
| A-DICT-04 | GET `/api/v1/dictionaries/{id}` | 공개 | — | `DictionaryDetailResponse<? extends DictionaryDetailData>` | `getDictionary` / `dictionary.getDictionary` | 그대로 |
| A-DICT-05 | GET `/api/v1/dictionaries/{id}/subcommands/{subcommandId}` | 공개 | — | `SubcommandDetailResponse` | `getSubcommand` / `dictionary.getSubcommand` | 그대로 |
| A-DICT-06 | GET `/api/v1/dictionaries/memos` | 회원¹ | `Pageable` | `Page<UserMemoResponse>` | `getUserDictionaryMemos` / `dictionary.getAllDictionaryMemos` | 수정 검토 |
| A-DICT-07 | GET `/api/v1/dictionaries/{id}/memo` | 회원¹ | — | `DictionaryMemoResponse` | `getDictionaryMemo` / `dictionary.getDictionaryMemo` | 수정 검토 |
| A-DICT-08 | GET `/api/v1/dictionaries/compare` | 공개 | `query leftId:Long, rightId:Long` | `dictionary.DictionaryComparisonResponse` 또는 빈 본문 | `getDictionaryComparison` / `dictionary.getDictionaryComparison` | 그대로 |
| A-DICT-09 | GET `/api/v1/dictionaries/total/graph` | 공개 | `query dictionaryType:DictionaryType?` | `DictionaryGraphResponse` | `getDictionaryGraphView` / `dictionary.getDictionaryGraph` | 그대로 |
| A-DICT-10 | GET `/api/v1/dictionaries/total/folder` | 공개 | — | `DictionaryFolderResponse` | `getDictionaryFolderView` / `dictionary.getDictionaryFolder` | 그대로 |
### EmailController

BE `controller/email/EmailController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-MAIL-01 | POST `/api/v1/email/verify` | 공개 | `JSON EmailVerificationRequest` | 빈 본문 | `verifyEmail` / `email.verifyCode` | 그대로 |
### EmailSendController

BE `controller/email/EmailSendController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-MAIL-02 | POST `/api/v1/email/send/signup` | 공개 | `JSON EmailSendRequest` | 빈 본문 | `sendVerifyCodeForSignup` / `email.sendMailForSignup, email.sendMailForReset, email.sendMailForWithdraw` | 그대로 |
| A-MAIL-03 | POST `/api/v1/email/send/reset` | 공개 | `JSON EmailSendRequest` | 빈 본문 | `sendVerifyCodeForResetPassword` / — | 제외 |
| A-MAIL-04 | POST `/api/v1/email/send/withdraw` | 회원 | `JSON EmailSendRequest` | 빈 본문 | `sendVerifyCodeForWithdraw` / — | 제외 |
### ExamController

BE `controller/exam/ExamController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-EXAM-01 | GET `/api/v1/exams/all` | 회원 | — | `List<ExamDetailResponse>` | `getAllExams` / `exam.getAllExams` | 그대로 |
| A-EXAM-02 | GET `/api/v1/exams/all/subjects/all` | 회원 | — | `List<ExamWithSubjectResponse>` | `getAllExamsWithSubjects` / `exam.getAllExamsWithSubjects` | 그대로 |
| A-EXAM-03 | GET `/api/v1/exams/subjects/all` | 회원 | — | `List<ExamSubjectSimpleResponse>` | `getAllSubjects` / `exam.getAllExamSubjects` | 제외 |
### ExamPdfController

BE `controller/exam/ExamPdfController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-EXAM-04 | POST `/api/v1/exam-pdfs` | 회원 | `JSON ExamPdfCreateRequest` | `Long` | `createExamPdf` / `exam.createExamPdf` | 그대로 |
| A-EXAM-05 | GET `/api/v1/exam-pdfs/all` | 회원 | — | `List<ExamPdfResponse>` | `getAllExamPdfs` / `exam.getAllExamPdfs` | 그대로 |
### ExamSessionController

BE `controller/exam/ExamSessionController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-EXAM-06 | POST `/api/v1/exams/sessions/free` | 회원 | `JSON ExamFreeCreateRequest` | `List<ProblemFreeResponse>` | `freeExam` / `exam.freeExam` | 그대로 |
| A-EXAM-07 | POST `/api/v1/exams/sessions/mock` | 회원 | `JSON Long` | `Long` | `mockExam` / `exam.mockExam` | 앱 처리 |
| A-EXAM-08 | GET `/api/v1/exams/sessions/problems/{id}` | 회원 | — | `List<ProblemMockResponse>` | `getExamSessionProblems` / `exam.getExamSessionProblems` | 그대로 |
| A-EXAM-09 | GET `/api/v1/exams/sessions/{id}` | 회원 | — | `ExamSessionResponse` | `getExamSession` / `exam.getExamSession` | 그대로 |
| A-EXAM-10 | PATCH `/api/v1/exams/sessions/{id}` | 회원 | `JSON ExamSessionUpdateRequest` | 빈 본문 | `updateExamSession` / `exam.updateExamSession` | 검증 |
| A-EXAM-11 | PATCH `/api/v1/exams/sessions/{id}/problems/{problemId}` | 회원 | `query optionId:Long` | 빈 본문 | `updateExamSessionProblems` / `exam.updateExamSessionProblems` | 앱 처리 |
| A-EXAM-12 | PATCH `/api/v1/exams/sessions/{id}/submit` | 회원 | — | 빈 본문 | `submitExamSession` / `exam.submitExamSession` | 검증 |
| A-EXAM-13 | GET `/api/v1/exams/sessions` | 회원 | `Pageable` | `Page<ExamSessionListResponse>` | `getExamSessions` / `exam.getExamSessions` | 그대로 |
### FileController

BE `controller/file/FileController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-FILE-01 | GET `/api/v1/posts/{id}/file/download` | 회원 | `query path:String` | `Resource` | `download` / `file.downloadPostFile` | 앱 처리 |
| A-FILE-02 | GET `/api/v1/exam-pdfs/{id}/file/download` | 회원 | — | `Resource` | `download` / `file.downloadPdfFile` | 앱 처리 |
### PrivateImageController

BE `controller/file/PrivateImageController.java`. 응답/인가는 [파일 접근 제어 계약](#파일-접근-제어-계약)을 참조한다.

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-MEDIA-01 | GET `/api/v1/media/private/certification/{id}` | 증빙 소유자 또는 관리자 | — | 이미지 `Resource` | `getCertificationImage` / `certification.getCertificationImage` | 앱 처리 |
| A-MEDIA-02 | POST `/api/v1/supports/{uuid}/image` | 공개+문의 비밀번호 | `JSON SupportSearchRequest` | 이미지 `Resource` | `getSupportImage` / `support.getSupportImage` | 앱 처리 |
| A-MEDIA-03 | GET `/api/v1/media/private/problem-request/{id}` | 요청자 또는 자격 인증 회원 | — | 이미지 `Resource` | `getProblemRequestImage` / `problemRequest.getProblemRequestImage` | 제외 |
| A-MEDIA-04 | GET `/api/v1/admin/supports/{uuid}/image` | 관리자 | — | 이미지 `Resource` | `getAdminSupportImage` / `admin.getAdminSupportImage` | 제외 |

### LabController

BE `controller/lab/LabController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-LAB-01 | GET `/api/v1/labs/capacity` | 회원 | — | `LabCapacityResponse` | `remain` / `lab.getLabCapacity` | 제외 |
| A-LAB-02 | GET `/api/v1/labs/config` | 회원 | — | `LabConfigResponse` | `getConfig` / `lab.getLabConfig` | 제외 |
### LabSessionController

BE `controller/lab/LabSessionController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-LAB-03 | POST `/api/v1/labs/sessions/me` | 회원 | `JSON LabStartRequest` | `LabSessionResponse` | `start` / `lab.startLabSession` | 제외 |
| A-LAB-04 | GET `/api/v1/labs/sessions/me` | 회원 | — | `LabSessionResponse` | `status` / `lab.getLabSession` | 제외 |
| A-LAB-05 | DELETE `/api/v1/labs/sessions/me` | 회원 | — | `String` | `stop` / `lab.stopLabSession` | 제외 |
| A-LAB-06 | POST `/api/v1/labs/sessions/me/ticket` | 회원 | — | `LabTicketResponse` | `issueTicket` / `lab.issueLabTicket` | 제외 |
### LabUsageController

BE `controller/lab/LabUsageController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-LAB-07 | GET `/api/v1/labs/usages/active` | 회원 | — | `LabUsageResponse` | `getActiveUsage` / — | 제외 |
| A-LAB-08 | GET `/api/v1/labs/usages/all` | 회원 | — | `List<LabUsageResponse>` | `getAllUsages` / — | 제외 |
### NotificationController

BE `controller/notification/NotificationController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-NOTE-01 | GET `/api/v1/notifications/all` | 회원 | — | `List<NotificationResponse>` | `getAllNotifications` / `notification.getAllMyNotification` | 그대로 |
| A-NOTE-02 | PATCH `/api/v1/notifications/read/{id}` | 회원 | — | 빈 본문 | `readNotification` / `notification.readNotification` | 검증 |
| A-NOTE-03 | PATCH `/api/v1/notifications/read/all` | 회원 | — | 빈 본문 | `readAllNotifications` / `notification.readAllNotifications` | 그대로 |
### ProblemBookmarkController

BE `controller/problem/ProblemBookmarkController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-PROB-01 | POST `/api/v1/problems/{id}/bookmarks` | 회원 | — | 빈 본문 | `addProblemBookmarkToUser` / `problem.addProblemBookmarkToUser` | 그대로 |
| A-PROB-02 | GET `/api/v1/problems/bookmarks/all` | 회원 | — | `List<ProblemBookmarkListResponse>` | `getAllProblemBookmarks` / `problem.getAllProblemBookmarks` | 그대로 |
| A-PROB-03 | GET `/api/v1/problems/bookmarks/{id}` | 회원 | — | `ProblemBookmarkResponse` | `getProblemBookmark` / `problem.getProblemBookmark` | 그대로 |
| A-PROB-04 | DELETE `/api/v1/problems/bookmarks` | 회원 | `JSON ProblemBookmarkDeleteRequest` | 빈 본문 | `deleteProblemBookmark` / `problem.deleteProblemBookmark` | 앱 처리 |
### ProblemJudgementController

BE `controller/problem/ProblemJudgementController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-PROB-05 | GET `/api/v1/problems/request/{requestId}/judgements/all` | 작성자 | — | `List<ProblemJudgementSimpleResponse>` | `getAllJudgements` / `problemJudge.getAllJudgements` | 그대로 |
| A-PROB-06 | POST `/api/v1/problems/request/{requestId}/judgements` | 인증 회원 | `JSON ProblemJudgementCreateRequest` | 빈 본문 | `addJudgement` / `problemJudge.addJudgement` | 그대로 |
### ProblemOptionController

BE `controller/problem/ProblemOptionController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-PROB-07 | GET `/api/v1/problems/{id}/options/all` | 회원 | — | `List<ProblemOptionResponse>` | `getAllProblemOptions` / — | 제외 |
### ProblemRequestController

BE `controller/problem/ProblemRequestController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-PROB-08 | GET `/api/v1/problems/request/me` | 회원 | `Pageable` | `Page<ProblemRequestListResponse>` | `getMyProblemRequest` / `problemRequest.getMyProblemRequest` | 그대로 |
| A-PROB-09 | GET `/api/v1/problems/request/judgable` | 인증 회원 | `Pageable` | `Page<ProblemRequestListResponse>` | `getJudgableProblemRequest` / `problemRequest.getJudgableProblemRequest` | 그대로 |
| A-PROB-10 | GET `/api/v1/problems/request/{id}` | 작성자/인증 회원 | — | `ProblemRequestDetailResponse` | `getProblemRequest` / `problemRequest.getProblemRequest` | 그대로 |
| A-PROB-11 | POST `/api/v1/problems/request` | 회원 | `바인딩 ProblemRequestCreateRequest` | 빈 본문 | `createProblemRequest` / `problemRequest.createProblemRequest` | 앱 처리 |
### ProblemWrongController

BE `controller/problem/ProblemWrongController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-PROB-12 | GET `/api/v1/problems/wrong/recommend` | 회원 | `query size:Integer` | `List<ProblemWrongListResponse>` | `getRecommendProblemWrongList` / `problem.getRecommendProblemWrongList` | 그대로 |
| A-PROB-13 | GET `/api/v1/problems/wrong` | 회원 | `Pageable` | `Page<ProblemWrongListResponse>` | `getProblemWrongList` / `problem.getAllProblemWrongs` | 그대로 |
| A-PROB-14 | GET `/api/v1/problems/wrong/{id}` | 회원 | — | `ProblemWrongDetailResponse` | `getProblemWrongListById` / — | 제외 |
| A-PROB-15 | GET `/api/v1/problems/wrong/review` | 회원 | `query ids:List<Long>` | `List<ProblemReviewResponse>` | `getProblemWrongListReview` / `problem.getProblemWrongListReview` | 앱 처리 |
### SearchController

BE `controller/search/SearchController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-SEARCH-01 | GET `/api/v1/search/all` | 공개 | `query keyword:String + Pageable` | `SearchResponse` | `search` / — | 제외 |
| A-SEARCH-02 | GET `/api/v1/search/dictionaries` | 공개 | `query keyword:String + Pageable` | `Page<DictionaryListResponse>` | `searchDictionaries` / `search.searchDictionaries` | 그대로 |
| A-SEARCH-03 | GET `/api/v1/search/posts` | 공개 | `query keyword:String + Pageable` | `Page<PostListResponse>` | `searchPosts` / `search.searchPosts` | 그대로 |
### StatisticController

BE `controller/statistic/StatisticController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-STAT-01 | GET `/api/v1/statistics/home` | 공개 | — | `HomeStatisticResponse` | `getHomeStatistics` / `statistic.getHomeStatistics` | 그대로 |
### SupportController

BE `controller/support/SupportController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-SUP-01 | POST `/api/v1/supports` | 공개 | `바인딩 SupportCreateRequest` | 빈 본문 | `createInquiry` / `support.createInquiry` | 앱 처리 |
| A-SUP-02 | POST `/api/v1/supports/{uuid}` | 공개+문의 비밀번호 | `JSON SupportSearchRequest` | `SupportResponse` | `getSupport` / `support.getInquiry` | 앱 처리 |
### UserCertificationController

BE `controller/user/UserCertificationController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-USER-01 | GET `/api/v1/users/certifications/requests/all` | 회원 | — | `List<UserCertificationRequestResponse>` | `getAllCertificationRequests` / `certification.getMyCertificationRequests` | 그대로 |
| A-USER-02 | POST `/api/v1/users/certifications` | 회원 | `바인딩 UserCertificationRequestRequest` | 빈 본문 | `createCertificationRequest` / `certification.createCertificationRequest` | 앱 처리 |
| A-USER-03 | GET `/api/v1/users/certifications/all` | 회원 | — | `List<UserCertificationResponse>` | `getMyCertifications` / `certification.getMyCertifications` | 그대로 |
### UserController

BE `controller/user/UserController.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-USER-04 | GET `/api/v1/users/me` | 회원 | — | `MeResponse` | `getCurrentUser` / `user.getMyInfo` | 그대로 |
| A-USER-05 | PATCH `/api/v1/users/profile` | 회원 | `바인딩 ProfileUpdateRequest` | `MeResponse` | `patchProfileInfo` / `user.updateProfile` | 앱 처리 |
| A-USER-06 | GET `/api/v1/users/me/statistics` | 회원 | — | `MeStatisticResponse` | `getDashboardStatistics` / `user.getMyStatistic` | 그대로 |
| A-USER-07 | GET `/api/v1/users/profile/statistics` | 회원 | — | `ProfileStatisticResponse` | `getProfileStatistics` / `user.getProfileStatistic` | 그대로 |
| A-USER-08 | GET `/api/v1/users/record/statistics` | 회원 | — | `RecordStatisticResponse` | `getRecordStatistics` / `user.getRecordStatistic` | 그대로 |
| A-USER-09 | PATCH `/api/v1/users/target` | 회원 | `JSON TargetUpdateRequest` | 빈 본문 | `updateTarget` / `user.updateTarget` | 그대로 |
### WebSocketConfig

BE `config/WebSocketConfig.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-LAB-09 | WS `/ws/lab` | 공개 업그레이드 + Lab 접근 검사 | 설정 기반 handshake | `LabHandshakeInterceptor → LabWebSocketHandler` | `lab/terminalConnection.js` | 제외 |
### WebConfig

BE `config/WebConfig.java`

| ID | 메서드와 경로 | 권한 | 요청 | 응답 | BE 메서드 / FE 호출 | 판정 |
| --- | --- | --- | --- | --- | --- | --- |
| A-FILE-03 | GET `/images/**` | 공개 | — | `공용 업로드 루트 Resource` | `common/image·profile` | 그대로 |

A-FILE-04는 삭제된 `/files/**` 정적 매핑의 이전 ID다. 현재 엔드포인트 집계에서 제외한다.
## DTO 필드 참조

아래는 `model/<경로>.java`에서 선언이 확인된 필드다. `Long` ID를 JS 숫자로 받으면 안전 정수 범위를 확인한다. 날짜 타입의 null 여부와 날짜 오프셋은 실제 JSON fixture에서 확인하고 가공 시점을 화면과 분리한다. 열거형은 같은 이름의 BE `domain/` 정의를 따르고, 표의 공용 제네릭 `data`는 서버 전략에 따라 타입이 달라진다.

### dictionary DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `admin/dictionary/CreateArgumentRequest` | `name:String; description:String; constraints:String; valueType:ValueType; referenceId:Long; sequence:Integer` |
| `admin/dictionary/CreateDictionaryRequest` | `topic:String; summary:String; content:String; dictionaryType:DictionaryType; examples:List<CreateExampleRequest>; categories:List<Long>; relations:List<Long>; tags:List<String>; syntax:List<String>; subcommands:List<CreateSubcommandRequest>; options:List<CreateOptionRequest>; arguments:List<CreateArgumentRequest>; path:String; format:String; fileFormatDescriptions:List<CreateFileFormatDescriptionRequest>` |
| `admin/dictionary/CreateExampleRequest` | `content:String; description:String` |
| `admin/dictionary/CreateFileFormatDescriptionRequest` | `name:String; description:String; position:Integer` |
| `admin/dictionary/CreateOptionRequest` | `name:String; longName:String; description:String; referenceId:Long` |
| `admin/dictionary/CreateSubcommandRequest` | `name:String; description:String; syntax:String; subcommandOptions:List<CreateOptionRequest>; subcommandArguments:List<CreateArgumentRequest>` |
| `admin/dictionary/DictionaryComparisonCreateRequest` | `leftId:Long; rightId:Long; content:String` |
| `admin/dictionary/DictionaryComparisonResponse` | `id:Long; first:DictionarySimpleResponse; second:DictionarySimpleResponse` |
| `admin/dictionary/DictionarySimpleResponse` | `id:Long; topic:String; type:DictionaryType` |
| `admin/dictionary/RelatedInformationResponse` | `categories:List<CategoryResponse>; relations:List<DictionaryRelationResponse>; tags:List<TagResponse>` |
| `admin/dictionary/UpdateRelatedInformationRequest` | `categories:List<Long>; relations:List<Long>; tags:List<String>` |
| `dictionary/CategoryResponse` | `id:Long; code:String` |
| `dictionary/DictionaryComparisonResponse` | `leftId:Long; rightId:Long; content:String` |
| `dictionary/DictionaryDetailResponse` | `id:Long; topic:String; summary:String; content:String; type:DictionaryType; updatedAt:LocalDateTime; examples:List<DictionaryExampleResponse>; relations:List<DictionaryRelationResponse>; tags:List<TagResponse>; data:T` |
| `dictionary/DictionaryExampleResponse` | `id:Long; content:String; description:String` |
| `dictionary/DictionaryListResponse` | `id:Long; topic:String; summary:String; type:DictionaryType; tags:List<TagResponse>; categories:List<CategoryResponse>` |
| `dictionary/DictionaryListSimpleResponse` | `id:Long; topic:String; summary:String; type:DictionaryType; updatedAt:LocalDateTime` |
| `dictionary/DictionaryMemoPutRequest` | `content:String` |
| `dictionary/DictionaryMemoResponse` | `id:Long; content:String` |
| `dictionary/DictionaryRelationResponse` | `id:Long; topic:String; type:DictionaryType` |
| `dictionary/DictionarySearchCondition` | `code:String; type:DictionaryType; keyword:String; tagId:Long` |
| `dictionary/UserMemoResponse` | `id:Long; content:String; updatedAt:LocalDateTime; dictionaryId:Long; topic:String; type:DictionaryType` |

### lab DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `admin/lab/AdminLabSessionResponse` | `max:int; current:int; available:int; labSessionResponses:List<LabSessionResponse>` |
| `lab/LabCapacityResponse` | `max:int; current:int; available:int` |
| `lab/LabConfigResponse` | `defaultEnvironment:String; defaultSpec:String; environments:List<LabEnvironmentResponse>; specs:List<LabSpecResponse>` |
| `lab/LabEnvironmentResponse` | `key:String; label:String; distribution:String; version:String; packageSet:String; shell:String; enabled:boolean; displayOrder:int` |
| `lab/LabSessionResponse` | `id:long; containerId:String; status:LabSessionStatus; useCnt:Integer; environmentKey:String; specKey:String; startedAt:LocalDateTime; expiresAt:LocalDateTime; createdAt:LocalDateTime; updatedAt:LocalDateTime` |
| `lab/LabSpecResponse` | `key:String; label:String; cpu:BigDecimal; memoryMib:long; diskMib:long; pidsLimit:long; enabled:boolean; displayOrder:int` |
| `lab/LabStartRequest` | `environment:String; spec:String` |
| `lab/LabTicketResponse` | `ticket:String` |
| `lab/LabUsageResponse` | `id:Long; startedAt:LocalDateTime; expiresAt:LocalDateTime; endedAt:LocalDateTime; environment:String; spec:String; image:String; cpu:BigDecimal; memoryMib:Long; pidsLimit:Long; shell:String; diskMib:Long` |

### notification DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `admin/notification/BroadcastMessageRequest` | `message:String` |
| `notification/NotificationResponse` | `id:Long; title:String; content:String; type:NotificationType; targetId:Long; isRead:Boolean; createdAt:LocalDateTime; updatedAt:LocalDateTime` |

### problem DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `admin/problem/AdminProblemDetailResponse` | `id:Long; question:String; explanation:String; type:ProblemType; solvedCnt:Long; correctCnt:Long; imageUrl:String; sourceCode:String; language:Language; options:List<ProblemOptionResponse>; answer:ProblemAnswerResponse; subjects:List<ExamSubjectSimpleResponse>` |
| `admin/problem/AdminProblemListResponse` | `id:Long; question:String; type:ProblemType; solvedCnt:Long; correctCnt:Long; existImage:Boolean; existSourceCode:Boolean` |
| `problem/ProblemAnswerResponse` | `id:Long; answerId:Long; shorts:List<ProblemAnswerShortResponse>` |
| `problem/ProblemAnswerShortCreateRequest` | `answer:String; ignoreCase:Boolean; type:ShortAnswerType` |
| `problem/ProblemAnswerShortResponse` | `id:Long; answer:String; type:ShortAnswerType; ignoreCase:Boolean` |
| `problem/ProblemAnswerShortUpdateRequest` | `answer:String; ignoreCase:Boolean; type:ShortAnswerType` |
| `problem/ProblemBookmarkDeleteRequest` | `ids:List<Long>` |
| `problem/ProblemBookmarkListResponse` | `id:Long; problemId:Long; question:String; createdAt:LocalDateTime` |
| `problem/ProblemBookmarkResponse` | `id:Long; memo:String; problem:ProblemViewResponse` |
| `problem/ProblemCreateRequest` | `question:String; explanation:String; file:MultipartFile; sourceCode:String; language:Language; type:ProblemType; examSubjectIds:List<Long>; tags:List<String>; options:List<ProblemOptionCreateRequest>; shorts:List<ProblemAnswerShortCreateRequest>` |
| `problem/ProblemFreeResponse` | `id:Long; question:String; explanation:String; type:ProblemType; solvedCnt:Long; correctCnt:Long; imageUrl:String; sourceCode:String; language:Language; options:List<ProblemOptionResponse>; answer:ProblemAnswerResponse` |
| `problem/ProblemMockResponse` | `id:Long; question:String; type:ProblemType; imageUrl:String; sourceCode:String; language:Language; selectedOptionId:Long; options:List<ProblemOptionResponse>; subject:String` |
| `problem/ProblemOptionCreateRequest` | `content:String; isAnswer:Boolean` |
| `problem/ProblemOptionResponse` | `id:Long; content:String` |
| `problem/ProblemOptionUpdateRequest` | `id:Long; content:String; isAnswer:Boolean` |
| `problem/ProblemRequestDetailResponse` | `id:Long; title:String; createdAt:LocalDateTime; status:ProblemRequestStatus; isJudged:Boolean; nickname:String; question:String; explanation:String; imageUrl:String; sourceCode:String; language:Language; type:ProblemType; subjects:List<ExamSubjectSimpleResponse>; options:List<ProblemOptionResponse>; answer:ProblemAnswerResponse; judges:List<ProblemJudgementDetailResponse>` |
| `problem/ProblemRequestListResponse` | `id:Long; title:String; createdAt:LocalDateTime; status:ProblemRequestStatus; judges:List<Boolean>` |
| `problem/ProblemReviewResponse` | `id:Long; memo:String; wrongCnt:Long; problem:ProblemFreeResponse; histories:List<ExamSessionProblemResponse>; tags:List<TagResponse>` |
| `problem/ProblemUpdateRequest` | `type:ProblemType; question:String; explanation:String; sourceCode:String; file:MultipartFile; removeImage:Boolean; examSubjectIds:List<Long>; options:List<ProblemOptionUpdateRequest>; shorts:List<ProblemAnswerShortUpdateRequest>` |
| `problem/ProblemViewResponse` | `id:Long; question:String; type:ProblemType; imageUrl:String; sourceCode:String; language:Language; options:List<ProblemOptionResponse>` |
| `problem/ProblemWrongDetailResponse` | `id:Long; wrongCnt:Long; memo:String; problem:ProblemFreeResponse; selectOptionIds:List<Long>` |
| `problem/ProblemWrongListResponse` | `id:Long; question:String; wrongCnt:Long; type:ProblemType; updatedAt:LocalDateTime` |

### statistic DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `admin/statistic/AdminStatisticResponse` | `totalUser:Long; activeUser:Long; inactiveUser:Long; banUser:Long; withdrawnUser:Long; certifiedUser:Long; problemRequest:Long; certificationRequest:Long; inquiry:Long` |
| `statistic/HomeStatisticResponse` | `concept:StatisticResponse; command:StatisticResponse; file:StatisticResponse; problem:StatisticResponse; exam:StatisticResponse; lab:StatisticResponse; updatedAt:LocalDateTime` |
| `statistic/StatisticResponse` | `id:Long; name:String; value:Long; createdAt:LocalDateTime` |

### support DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `admin/support/SupportProcessRequest` | `reply:String` |
| `support/SupportCreateRequest` | `email:String; password:String; title:String; content:String; image:MultipartFile; type:SupportType` |
| `support/SupportResponse` | `id:String; email:String; title:String; content:String; imageUrl:String; type:SupportType; status:SupportStatus; createdAt:LocalDateTime; updatedAt:LocalDateTime; processorName:String; reply:String` |
| `support/SupportSearchRequest` | `password:String` |

### user DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `admin/user/AdminCertificationRequest` | `status:CertificationStatus; reason:String` |
| `admin/user/AdminCertificationRequestResponse` | `id:Long; userId:Long; username:String; certification:Certification; imageUrl:String; reason:String; status:CertificationStatus; createdAt:LocalDateTime; updatedAt:LocalDateTime; admin:AdminResponse` |
| `admin/user/AdminResponse` | `id:Long; nickname:String; email:String` |
| `admin/user/AdminUserUpdateStatusRequest` | `status:UserStatus` |
| `admin/user/UserManagementResponse` | `id:Long; nickname:String; email:String; profileUrl:String; lastLoginAt:LocalDateTime; createdAt:LocalDateTime; status:UserStatus; role:Role; certificated:Boolean; withdrawnAt:LocalDateTime; introduce:String` |
| `admin/user/UserSearchCondition` | `certificated:Boolean; status:UserStatus; nickname:String` |
| `user/MeResponse` | `userId:Long; nickname:String; role:Role; certificated:Boolean; profileUrl:String; email:String; introduce:String` |
| `user/MeStatisticResponse` | `solveCnt:Long; wrongCnt:Long; memoCnt:Long; requireCnt:Long; problemCnt:Long; commentCnt:Long; labUseCnt:Long` |
| `user/ProfileStatisticResponse` | `totalSolveCnt:Long; increaseSolveCnt:Long; totalCorrectRate:String; latestCorrectRate:String; totalExamSession:Long; latestExamSessionScore:String; totalStudyDay:Long; thisMonthStudyDay:Long` |
| `user/ProfileUpdateRequest` | `nickname:String; introduce:String; file:MultipartFile; changeProfile:Boolean` |
| `user/RecordStatisticResponse` | `consecutiveDay:Integer; studyMaps:Boolean[]; targetCnt:Integer; currentCnt:Integer` |
| `user/TargetUpdateRequest` | `value:Integer` |
| `user/UserCertificationRequestRequest` | `certification:Certification; file:MultipartFile` |
| `user/UserCertificationRequestResponse` | `id:Long; certification:Certification; imageUrl:String; reason:String; status:CertificationStatus; createdAt:LocalDateTime; updatedAt:LocalDateTime` |
| `user/UserCertificationResponse` | `certification:String` |

### authentication DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `authentication/EmailSendRequest` | `email:String` |
| `authentication/JwtResponse` | `token:String` |
| `authentication/LoginRequest` | `email:String; password:String` |
| `authentication/ResetPasswordRequest` | `email:String; password:String; confirmPassword:String` |
| `authentication/SignupRequest` | `email:String; password:String; confirmPassword:String; nickname:String` |

### community DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `community/CommentCreateRequest` | `content:String` |
| `community/CommentDetailResponse` | `id:Long; content:String; nickname:String; profileUrl:String; fixed:Boolean; createdAt:LocalDateTime; updatedAt:LocalDateTime` |
| `community/MyCommentListResponse` | `id:Long; content:String; createdAt:LocalDateTime; postId:Long; title:String` |
| `community/PostCreateRequest` | `type:PostType; announcementType:AnnouncementType; fixed:Boolean; title:String; content:String; file:MultipartFile` |
| `community/PostDetailResponse` | `id:Long; nickname:String; title:String; content:String; fileUrl:String; viewCnt:Long; createdAt:LocalDateTime; mine:boolean; data:T` |
| `community/PostListResponse` | `id:Long; nickname:String; title:String; content:String; viewCnt:Long; createdAt:LocalDateTime; hasFile:boolean; data:T` |
| `community/PostListSimpleResponse` | `id:Long; postType:PostType; title:String` |
| `community/PostSearchCondition` | `userId:Long; type:PostType; keyword:String` |

### command DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `dictionary/command/SubcommandDetailResponse` | `syntax:String; arguments:List<SubcommandArgumentResponse>; options:List<SubcommandOptionResponse>` |

### folder DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `dictionary/folder/DictionaryFolderNodeResponse` | `id:Long; name:String; path:String; summary:String; type:FileNodeType; children:List<DictionaryFolderNodeResponse>` |
| `dictionary/folder/DictionaryFolderResponse` | `roots:List<DictionaryFolderNodeResponse>` |

### graph DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `dictionary/graph/DictionaryGraphLinkResponse` | `source:Long; target:Long` |
| `dictionary/graph/DictionaryGraphNodeResponse` | `id:Long; topic:String; dictionaryType:DictionaryType` |
| `dictionary/graph/DictionaryGraphResponse` | `nodes:List<DictionaryGraphNodeResponse>; links:List<DictionaryGraphLinkResponse>` |

### email DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `email/EmailVerificationRequest` | `email:String; code:String; purpose:EmailPurpose` |

### exam DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `exam/ExamDetailResponse` | `id:Long; title:String; description:String; duration:Integer; cutoff:Integer; problemCnt:Integer; isEligible:Boolean` |
| `exam/ExamFreeCreateRequest` | `scope:ExamFreeScope; type:ProblemType; ids:List<Long>; count:Integer` |
| `exam/ExamPdfCreateRequest` | `id:Long; scope:ExamFreeScope; type:ProblemType; ids:List<Long>; count:Integer; problemWrongIds:List<Long>; examPdfType:ExamPdfType` |
| `exam/ExamPdfResponse` | `id:Long; name:String; createdAt:LocalDateTime` |
| `exam/ExamSessionListResponse` | `id:Long; exam:String; startAt:LocalDateTime; endAt:LocalDateTime; expiresAt:LocalDateTime; updatedAt:LocalDateTime; status:ExamSessionStatus; correctAnswerCnt:Integer; wrongAnswerCnt:Integer; lastingSecond:Integer` |
| `exam/ExamSessionProblemResponse` | `id:Long; createdAt:LocalDateTime; selectOptionId:Long` |
| `exam/ExamSessionResponse` | `id:Long; exam:String; problemCnt:Integer; duration:Integer; startAt:LocalDateTime; endAt:LocalDateTime; expiresAt:LocalDateTime; lastingSecond:Integer; status:ExamSessionStatus` |
| `exam/ExamSessionUpdateRequest` | `status:ExamSessionStatus; amount:Integer` |
| `exam/ExamSimpleResponse` | `id:Long; title:String; isEligible:Boolean` |
| `exam/ExamSubjectSimpleResponse` | `id:Long; subject:String; code:ExamSubjectCode` |
| `exam/ExamWithSubjectResponse` | `exam:ExamSimpleResponse; subjects:List<ExamSubjectSimpleResponse>` |

### problemJudgement DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `problemJudgement/ProblemJudgementCreateRequest` | `judge:Boolean; reason:String` |
| `problemJudgement/ProblemJudgementDetailResponse` | `id:Long; judgeId:Long; judgeNickname:String; judge:Boolean; reason:String; createdAt:LocalDateTime` |
| `problemJudgement/ProblemJudgementSimpleResponse` | `id:Long; judge:Boolean; reason:String; createdAt:LocalDateTime` |

### problemRequest DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `problemRequest/ProblemRequestCreateRequest` | `title:String; question:String; type:ProblemType; options:List<ProblemOptionCreateRequest>; shortAnswers:List<ProblemAnswerShortCreateRequest>; image:MultipartFile; sourceCode:String; language:Language; explanation:String; subjects:List<Long>` |

### search DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `search/SearchResponse` | `dictionaries:Page<DictionaryListSimpleResponse>; posts:Page<PostListResponse>` |

### tag DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `tag/TagResponse` | `id:Long; name:String` |
## FE와 BE 불일치 및 미연결 진입점

| 구분 | 확인한 근거 | 처리 |
| --- | --- | --- |
| 공개 패턴과 principal | A-DICT-01/06/07은 `SecurityConstant.PERMIT_ENDPOINTS` 패턴에 포함되고 Controller에서 인증 principal을 읽는다 | 앱에서 회원 세션을 먼저 요구. 서버 공개 매처의 메서드 범위 및 오류는 격리된 BE 검증과 별도 검토 |
| 건의/신고 | FE `constants/communityWriteBoard.js`는 `SUGGESTION`, BE `domain/community/PostType.java`와 ComplaintCreateStrategy는 `COMPLAINT` | A-COM-08 클라이언트 매핑 수정으로 수용. 기존 웹은 현 상태 기록 |
| 댓글 고정 | A-COM-04는 query `fix`, FE `community.updateComment`는 `params`를 PATCH 본문에 전달하고 UI 호출처는 발견되지 않음 | 포팅 범위 제외 |
| 회원 속성 | A-USER-04/05는 `userId`, `certificated`. 알림 효과는 `user?.id`, 프로필 분기에는 `profile.isCertified`도 존재 | 앱 adapter 및 권한 체크는 서버 필드 사용. 알림·배지·심사 화면 동기화 검증 |
| 직접 호출 없음 | A-ADM-03/24, A-AUTH-04/05, A-MAIL-03/04, A-LAB-07/08, A-PROB-07/14, A-SEARCH-01 | 기존 사용자 화면 집계 제외. A-EXAM-03은 웹 관리자 화면 호출만 확인. 출제 과목은 현재 FE 상수이며 앱은 A-EXAM-02의 식별자와 동기화 |
| 가입 외 이메일 wrapper | `email.sendMailForReset` 및 `sendMailForWithdraw` 두 함수 모두 가입 경로로 연결되고 호출처 없음. 서버 A-AUTH-04와 A-MAIL-04는 공개 허용 목록 밖 | 재설정/탈퇴는 앱 출시 요구와 함께 사용자 결정 항목. 이메일 DTO와 인증 규칙 별도 검토 |
| 존재하지 않는 FE 후보 | `reference.getReferences`는 `/api/v1/references/{referenceId}`, `ReferenceController`는 빈 `/references` 선언. 참조 필드는 사전 데이터 구성에 포함 | 호출 없는 wrapper이며 실제 API 수 집계 제외. 사전 인자에서 별도 API를 가정하지 않음 |
| 폴더 요청 | `dictionary.getDictionaryFolder`가 dictionaryType 매개변수를 만들지만 BE A-DICT-10은 입력 없음. 파일 트리는 FILE 유형 기반 | 앱에서 파라미터 없이 파일 전체 보기에서만 호출 |
| 모의시험 출발/도착 | A-EXAM-01의 `isEligible`은 Exam 데이터로 매핑. `ExamMockCreateFlow`는 사용자 자격에 따른 새 조건을 검사하지 않음. A-EXAM-09는 개별 점수·정답 목록을 반환하지 않음 | 비활성 시험을 UI에서 구분. 서버 요구 여부 및 결과 화면 범위는 사용자 검토 |
| 날짜 | `application.properties`의 JDBC/Jackson 설정은 Asia/Seoul. `LocalDateTime.now()`, `LocalDate.now()`의 실제 서버 JVM 기본 시간대는 배포에서 별도 검증 | offset 없는 서버 일시를 기기 시간대로 직접 해석하지 않는다. 타입/UTC 변환을 단일 계층에서 처리하고 타임존과 주간 목표 테스트 |
| 알림 payload | `listener/NotificationEventListener.java`가 가입·출제·댓글·문의·인증·PDF 등 도메인 이벤트를 처리하고 NotificationResponse가 알림 DTO를 구성. FE는 시간·읽음·목록을 표시하고 클릭으로 읽음을 처리 | 시스템 푸시는 별개. 알림 표시에 존재하는 targetId만으로 다른 화면 이동을 자동화하지 않음 |
| 성공·오류와 중복 | 공통 idempotency 키나 전역 성공 envelope가 확인되지 않는다. 그룹별 API는 DTO 혹은 빈 본문 등으로 응답 | 조회만 보수적으로 재시도. 제출·생성·메일·업로드는 요청 결과가 불명확하면 관련 목록 조회 또는 사용자 확인 |

## 파일, 이미지 및 민감자료

**확인** `application.properties`는 단일 파일과 multipart 요청 모두 5MB 한도다. `service/image/ImageService.java`는 JPEG/PNG/WEBP/GIF, `service/file/FileService.java`의 게시글 첨부는 여기에 PDF/ZIP/plain text를 허용한다. `util/FileUtil.java`는 `profile`, `problem`, `post`, `problem-request`를 공개 루트, `certification`, `support`, `pdf`를 비공개 루트로 분류한다. `config/WebConfig.java`는 `/images/**`만 공개 루트에 매핑한다. 절대·비정규 경로와 지정 루트 밖 경로를 거절한다. `flow/file/FileDownloadFlow.java`는 게시글 첨부의 DB 저장 경로와 요청 참조를 비교하고, PDF는 소유자를 확인한다. 기존 예시 파일은 마이그레이션하지 않기로 했으며 비공개 조회에 실패하면 기존 공개 URL을 재요청하지 않는다. `FileController`는 octet-stream 및 UTF-8 attachment filename을 보낸다. 시험지 생성은 사용자 하루 10개 제한, `scheduler/ExamPdfScheduler.java`는 7일 기준 삭제/만료 알림을 스케줄한다.

**제안, R-INT-03 (P1)** `expo-image-picker`/DocumentPicker로 파일 메타데이터와 URI를 만든다. 총 전송 크기에 multipart 오버헤드가 들어가며 5MB 파일 자체만으로 허용을 판단하지 않는다. iOS HEIC, Android content URI, 정확한 MIME, 필요한 경우 사용자가 동의한 변환을 검증한다. `FormData`에 파일 이름과 MIME을 지정하고 네트워크 adapter가 boundary를 생성하게 한다. 출제 nested 필드 `subjects[i]`, `options[i].content`, `options[i].isAnswer`, `shortAnswers[i].{answer,ignoreCase,type}`를 유지한다. 프로필은 변경 여부와 파일을 함께 보낸다. `@ModelAttribute` 네이티브 POST/PATCH 바인딩을 mock 및 격리 BE에서 확인한다. [Expo ImagePicker SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/), [Expo DocumentPicker SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/document-picker/)

다운로드에서 `URL.createObjectURL`과 DOM 링크를 네이티브 파일 저장/공유로 전환한다. A-FILE-01/02에 현재 세션 Bearer를 붙여 전용 캐시 파일에 스트리밍하거나 저장한다. 상태·헤더 확인 후 사용자 제공 파일명에서 경로 구분자를 제거하고, 중복명과 취소·만료·부분 파일을 처리한다. 사용자 동작으로 시스템 열기 또는 공유를 제공한다. 로그인 세션에 결합된 임시 파일은 로그아웃/계정 전환에서 정리한다. 공개 이미지와 비공개 다운로드는 URL/캐시 정책을 구분한다. [Expo FileSystem SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/), [Expo Sharing SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/sharing/)

알림 소유권과 민감 파일의 위험 판정·출시 조건은 [조기 보강](#기존-보안-재검증과-조기-보강)에 둔다.

## 신규 API 및 기존 API 보강 설계

미구현 신규 설계 엔드포인트는 활성 매핑 114개 집계 밖에 있다. 서버 구현 착수는 사용자 지시 이후이며 범위와 출시 검증은 [ROADMAP](05-ROADMAP.md)을 따른다.

| 항목 | 최종 설계 상태 | 기존 웹 계약 |
| --- | --- | --- |
| B-01 | 모바일 전용 인증 A-MOB-01–04 구현 확인 | A-AUTH-01–03, A-AUTH-06의 웹 DTO·쿠키·경로 유지 |
| B-02 | 모의시험 시간·동시성의 격리 검증을 유지. 필요할 때 서버 기준 경과/버전·상태 계약을 별도 승인 | 신규 결과 API와 연결하지 않는다. 기존 A-EXAM-08–13 유지 |
| B-03 | 사용자 BE 변경으로 A-NOTE-02 소유자 검사 구현 | 정상 200 빈 본문 유지. 타인 403 `NOT_002`, 미존재 404. 격리 회귀 검증 대기 |
| B-04 | 사용자 BE 변경으로 저장 루트 분리와 A-MEDIA-01–04 구현. 기존 예시 파일 이관 생략 | FE는 [실제 계약](#파일-접근-제어-계약)에 맞춰 기존 비공개 표시를 전환. 공개 자산과 기존 보호 다운로드 계약 유지 |
| B-05 | F-APP-02 계정 삭제 초기 범위 확정 | A-AUTH-05의 의미 유지. A-DEL-01–02와 독립 W-DEL-01–03 설계. 삭제·보존 정책은 사용자 결정 |
| B-06 | 상세 결과 API는 초기 범위에서 제외. F-EXAM-04 시험 기록 복귀 구현 | 기존 계약 변경 없음 |

## 직렬화 및 실행 설정 근거

- **환경** `application.properties`는 DB를 `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, 메일을 `MAIL_USERNAME`, `MAIL_PASSWORD`, JWT·갱신 설정을 `JWT_SECRET_KEY`, `ACCESS_TOKEN_EXPIRATION`, `REFRESH_TOKEN_EXPIRATION`, `COOKIE_MAX_AGE`로 받는다. `PUBLIC_UPLOAD_DIR`, `PRIVATE_UPLOAD_DIR`, `FRONTEND_URL`도 환경 바인딩된다. Lab 설정은 `lab.properties` import를 확인했다. 로컬 dotenv 값, 배포된 값 및 운영 메일/DB는 조회하지 않았다.
- **사전 및 검색** A-DICT-02는 code/type/keyword/tagId를 DictionarySearchStrategyResolver가 조건에 맞춰 선택한다. `OVERVIEW`·`dictionary.topic,asc`·20개는 FE 사전 목록 값이다. A-DICT-03은 인기/최근에서 각각 `viewCnt,desc` 8개와 `updatedAt,desc` 5개을 보낸다. A-SEARCH-02/03은 검색어·page·size를 사용하고 전체 탭은 두 응답의 미리보기를 별도로 요청한다. 공지/게시글 목록은 createdAt DESC 위주, 사용자 요청 및 심사는 createdAt DESC/ASC, 시험 기록 startAt DESC, 오답 updatedAt/wrongCnt DESC다. A-DICT-06 FE 호출은 페이징 값을 전달하지 않아 첫 Page 범위 밖 데이터의 처리 정책을 앱에서 확인한다.
- **시험 직렬화** A-EXAM-06 자유 문제는 `scope=SUBJECT`, `type=MULTIPLE`, `ids`, `count`. A-EXAM-07 모의는 객체가 아닌 JSON Long이고 A-EXAM-11은 바디 없이 optionId query를 사용한다. A-EXAM-04는 `examPdfType=FREE|MOCK|WRONG` 전략에 따라 `ids/count/scope`, `id`, `problemWrongIds`를 사용한다. A-PROB-04의 DELETE는 JSON `{ids}`를 보낸다. A-PROB-15는 배열을 반복 query 값으로 보내고 괄호형 키를 피한다.
- **작성·심사·문의** `ProblemRequestCreateFlow`는 요청 저장·과목 연결 후 문제 타입 전략을 선택한다. `ProblemRequestViewFlow`는 신청자 본인 또는 자격 보유 조건을 상세에 적용하고 대기 심사 목록은 자기 요청과 이미 심사한 요청을 제외한다. `ProblemJudgementFlow`는 자격, 중복, 종료 및 본인 제한을 검사하며 부적합 사유 필수, 3건 중 2건 이상 찬성이 승인 기준이다. 문의 생성은 SupportCreateFlow가 증빙을 업로드하고 메일을 보낸 뒤, 조회는 UUID와 해시와 대조한 문의 비밀번호를 사용한다. 계정과 문의 비밀번호는 다른 입력 계약이다.
- **파일 선택 차이** FE `communityWrite`는 Office 확장자를 파일 picker에서 보여주지만 BE FileService 허용 MIME에 포함되지 않는다. 앱 선택 가능 유형과 오류 표시는 서버 허용 범위에 맞춘다. PDF를 여는 네이티브 기능은 B-04와 별개로 로컬 공유/미리보기 가능 여부를 확인한다.
- **스케줄러와 검증 환경** `scheduler/ExamScheduler.java`는 10분 간격으로 한 시간 이상 미선택 IN_PROGRESS를 중단하고, 만료된 STOPPED를 채점 처리 후 ABORTED로 전이한다. `src/test/java/com/linub/LinubBeApplicationTests.java`에서는 contextLoads를 확인했다. 본 분석은 DB/네트워크 연결 없이 정적 소스만 사용했으며 실제 스테이징 계약·회귀 테스트 결과는 [ROADMAP](05-ROADMAP.md)을 따른다.

### 다형 응답의 추가 DTO

| model 경로 | 선언 필드 |
| --- | --- |
| `community/AnnouncementDetailData` | `announcementType:AnnouncementType; fixed:Boolean; type:PostType; typeName:String` |
| `community/AnnouncementListData` | `announcementType:AnnouncementType; fixed:Boolean; type:PostType; typeName:String` |
| `community/ComplaintDetailData` | `type:PostType; typeName:String` |
| `community/ComplaintListData` | `type:PostType; typeName:String` |
| `community/FreeDetailData` | `type:PostType; typeName:String` |
| `community/FreeListData` | `type:PostType; typeName:String` |
| `community/QnaDetailData` | `type:PostType; typeName:String; isClosed:Boolean` |
| `community/QnaListData` | `type:PostType; typeName:String` |
| `dictionary/ConceptDetailData` | `추가 필드 없음` |
| `dictionary/FileDetailData` | `path:String; format:String; fileFormatDescriptionResponses:List<FileFormatDescriptionResponse>` |
| `dictionary/FileFormatDescriptionResponse` | `id:Long; name:String; description:String; position:Integer` |
| `dictionary/command/CommandArgumentResponse` | `추가 필드 없음` |
| `dictionary/command/CommandDetailData` | `syntax:List<CommandSyntaxResponse>; options:List<CommandOptionResponse>; arguments:List<CommandArgumentResponse>; subcommands:List<SubcommandListResponse>; hotkeys:List<CommandHotkeyGroupResponse>` |
| `dictionary/command/CommandHotkeyGroupResponse` | `id:Long; description:String; hotkeys:List<CommandHotkeyResponse>` |
| `dictionary/command/CommandHotkeyResponse` | `id:Long; keyType:KeyType; sequence:Integer; connectType:ConnectType` |
| `dictionary/command/CommandOptionResponse` | `추가 필드 없음` |
| `dictionary/command/CommandSyntaxResponse` | `id:Long; syntax:String` |
| `dictionary/command/SubcommandListResponse` | `id:Long; name:String; description:String` |
### B-01 모바일 인증 계약

기준은 `controller/authentication/MobileAuthController.java`, `flow/authentication/Mobile{Login,Refresh,Logout,Signup}Flow.java`, `model/authentication/Mobile*`다. 네 POST는 `JwtAuthenticationFilter`에서 Bearer 처리 전에 분기한다. Cookie가 필요 없고 `Set-Cookie`를 발급하지 않는다. 성공과 Controller에서 처리한 실패에 `Cache-Control: no-store`가 적용된다. 운영 주입값과 브라우저에서의 쿠키 동작은 검증 대기다. [P2-B HTTP 검증](CHECKPOINT.md#p2-b-인증-구현-검토), [P2-A-IV HTTPS 검증](#p2-a-iv-실제-https-연동)

| ID 및 경로 | 요청 JSON 및 인증 | 성공과 부수 효과 | 호출 정책 |
| --- | --- | --- | --- |
| A-MOB-01 POST `/api/v1/auth/mobile/login` | `MobileLoginRequest`. `email`은 nonblank·`@Email`·최대 254자, `password`는 nonblank·최대 128자. 원문 비밀번호를 그대로 전송한다. | 200 `MobileSessionResponse`, ACTIVE·USER만 발급. 최근 로그인 시각과 새 세션·credential 저장, 최대 세션 정책 적용 | 자동 재시도 0. 응답 유실 시 추가 세션이 생겼을 수 있다는 점을 고려해 명시적 로그인으로 복귀 |
| A-MOB-02 POST `/api/v1/auth/mobile/refresh` | `MobileRefreshRequest`. `refreshToken`은 `^[A-Za-z0-9_-]{43}$`. Bearer 없이 호출 | 200 `MobileSessionResponse`, 기존 credential 소비 및 새 토큰 쌍 발급. `refreshExpiresAt`은 새 idle 상한 | 자동 재시도 0. 도달 여부가 불명확하면 이전 값의 자동 전송을 금지 |
| A-MOB-03 POST `/api/v1/auth/mobile/logout` | `MobileLogoutRequest`, 같은 refresh 형식. Access 만료와 독립 | 204 빈 본문. 일치하는 credential의 세션을 폐기하며 소비된 credential도 허용한다. 미등록 형식 정상 값, 이미 폐기된 세션도 204 | 로컬 폐기가 우선. 원격 미확인과 204를 별도로 표시. 다른 세션과 웹 쿠키에는 영향 없음 |
| A-MOB-04 POST `/api/v1/auth/mobile/signup` | `MobileSignupRequest`. 로그인과 동일한 이메일 제약. `password` 8–20 ASCII 문자·숫자·`@$!%*?&` 중 각 한 종류 이상, 허용 문자 집합도 이 범위. `confirmPassword` nonblank·8–20자로 정확히 일치. `nickname` `^[가-힣a-zA-Z0-9 ]{2,20}$`·nonblank. `verificationCode` `^[0-9]{6}$` | 201 빈 본문. 가입 증명 소비 및 사용자 생성. 이후 별도 로그인 | 자동 재시도 0. 유실 후 가입 성공 가능성을 안내하고 명시적 로그인으로 유도 |
| A-MAIL-02 POST `/api/v1/email/send/signup` | `{email}`, 공개. `EmailSendController`는 `@Valid` 없이 역직렬화 | 200 빈 본문. 최신 REGISTER 요청 생성 및 코드 발송 | 메일 발송 재시도 0. 재발송 시 새 요청의 코드를 사용 |
| A-MAIL-01 POST `/api/v1/email/verify` | `{email,code,purpose:"REGISTER"}`, 공개. `EmailController`에 `@Valid` 없음 | 200 빈 본문. REGISTER 인증을 확인하고 기한을 성공 시점부터 30분으로 변경 | 입력 전환·시도 카운트가 있으므로 자동 재시도 0. 성공한 실제 코드를 가입 요청에 전달 |
| A-USER-04 GET `/api/v1/users/me` | `Authorization: Bearer <access>`, 본문 없음 | 200 `MeResponse`. 서버가 세션과 DB 사용자 상태를 검사 | 현재 세대의 안전 조회. 접근 실패의 상태별 처리는 [앱 상태 설계](03-ARCHITECTURE.md#모바일-인증-상태와-http-client) |

모바일 4개 DTO는 `@Valid @RequestBody`로 검증하고 필드가 모두 필수다. 빈 문자열, null, 누락 및 역직렬화 실패는 해당 제약에 따라 400이다. 비밀번호 Java 정규식은 `^(?=.*[a-zA-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$`다. 이메일의 자동 소문자화나 트림은 서버 계약에 없다. `EmailAddress.from`과 DB collation이 적용된다. A-MAIL-01의 enum 필드에 붙은 `@NotBlank`는 문자열용이고 현재 Controller에서는 Bean Validation 자체가 호출되지 않는다. 앱 입력 검증은 두 이메일 API에도 적용한다.

```ts
type MobileLoginRequest = { email: string; password: string };
type MobileRefreshRequest = { refreshToken: string };
type MobileLogoutRequest = { refreshToken: string };
type MobileSignupRequest = MobileLoginRequest & {
  confirmPassword: string;
  nickname: string;
  verificationCode: string;
};
type MobileSessionResponse = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
};
type SignupEmailSendRequest = { email: string };
type SignupEmailVerifyRequest = { email: string; code: string; purpose: 'REGISTER' };
type SignupEmailSendResponse = void;
type SignupEmailVerifyResponse = void;
type MobileLogoutResponse = void;
type MobileSignupResponse = void;
type MeResponse = {
  userId: number;
  nickname: string;
  role: 'USER' | 'ADMIN';
  certificated: boolean | null;
  profileUrl: string | null;
  email: string;
  introduce: string | null;
};
```

두 시각은 Java `Instant`이며 격리 HTTP에서 `Z` ISO-8601 문자열을 확인했다. Access는 초 단위 절삭, 회전한 Refresh의 시각은 소수 초가 포함될 수 있다. decoder에서 유효한 UTC 시각과 명시적인 토큰 형식을 확인한다. `MeResponse.userId`는 Java `Long` JSON 숫자이므로 양의 안전 정수만 문자열 캐시 키로 변환한다. 모바일 세션에서 정상 역할은 `USER`다. `profileUrl`이 없는 경우 null이며 profile 이미지는 파일 정책을 따른다.

#### P2-A-I 앱 API 구현

`src/features/auth/api/authApi.ts`가 위 7개 경로를 P1 Client의 동일 origin·`credentials: omit`·`redirect: error` 정책으로 전송한다. 인증 POST는 Bearer와 재전송 정책을 사용하지 않는다. 각 성공 상태와 응답 본문을 구분하고 `decoders.ts`에서 JWT 문자열 구조·43자 opaque token·UTC Instant·안전한 정수와 nullable 회원 필드를 확인한다. 디코더가 정상이라고 해도 사용자 확인은 `/me`가 담당한다. 입력은 필드별로 투영하여 확인 코드나 다른 요청 속성이 잘못된 경로에 포함되지 않게 한다. 로그아웃 요청만 원격 종료 대기를 제한하기 위해 4초 deadline을 사용한다.

`onDispatch`는 P1 transport를 실제로 호출하기 직전에 표시한다. 확인된 미전송은 pending을 되돌릴 수 있다. 전송 후 timeout·network·취소·유실·형식 오류·5xx·빈 401은 처리 여부가 불확실하므로 기존 refresh를 자동 재전송하지 않는다. `401 MOBILE_AUTH_002`는 확정 거절이다. 격리 BE 회귀와 앱 loopback fixture는 별개로 실행했다. [증적](CHECKPOINT.md#p2-a-i-인증-기반과-세션-엔진)

#### P2-A-II 앱 인증 전송

`runtimeClient.ts`의 기본 `apiClient.request()`는 한 앱 런타임의 `client`를 사용한다. 공개 호출은 기존 전송 정책을 유지한다. `auth: 'required'`는 현재 사용자를 확인한 세션의 Bearer만 사용한다. 환경 누락·오류는 전송 전에 configuration으로 반환하고 공개 화면의 진입은 유지한다. 로그인·가입·메일·갱신·폐기 POST는 전용 공개 전송을 이용한다. 준비 자격을 읽는 별도 어댑터는 `/me`에만 연결하고 이 어댑터에 자동 401 처리기를 주입하지 않는다.

발송 당시의 generation·Access version을 401 처리에 사용한다. 현재 Access의 401이면 같은 세대의 안전 GET이 한 번의 갱신을 공유한다. 늦은 이전 Access의 401에는 유효한 최신 Access를 사용한다. `replay: 'safe-read'`를 붙인 GET만 최대 한 번 재전송한다. Query 자동 재시도의 기본값은 비활성이다. 일반 보호 조회 403과 503은 회전이나 로컬 제거를 유발하지 않는다. caller signal과 세대 signal 모두 전송 취소에 연결한다. 늦은 응답은 세대가 바뀌면 거부된다.

Android의 SDK 58 `expo/fetch`는 OkHttp를 사용한다. 보호 조회가 일으킨 한 번의 Refresh를 서버가 소비한 뒤 응답 전에 연결을 끊자, 기존 APK에서 서버가 동일 POST를 두 번 받았다. CNG 플러그인 `plugins/withAndroidSingleUseRequestBodies.js`는 `/api/v1/`의 본문을 OkHttp `isOneShot()`으로 감싸 네이티브 본문 재전송을 막는다. 고정된 네이티브 런타임을 쓰는 Android Expo Go에서는 명시적으로 활성화한 로컬 fixture의 인증만 허용한다. 공개 요청은 기존 Client를 계속 사용한다. Android service 인증은 플러그인이 포함된 새 바이너리가 필요하다. iOS의 서버 처리 후 응답 절단 테스트는 별도 출시 조건이다. [Expo 개발 빌드](https://docs.expo.dev/develop/development-builds/introduction/) [OkHttp RequestBody.isOneShot](https://square.github.io/okhttp/5.x/okhttp/okhttp3/-request-body/is-one-shot.html)

| 인증 작업 결과 | 앱 처리 |
| --- | --- |
| 로그인 입력·잘못된 자격·서버·연결·성공 본문 오류 | `LoginResult`의 `input`, HTTP 오류 `kind/status/serverCode`, `network/timeout/format`으로 분기한다. 자동 제출은 없다. |
| 준비 자격의 `/me` 5xx·연결·본문 오류 | 준비 Access가 유효하면 같은 자격으로 `/me` 재조회. 만료 후에는 회전과 사용자 확인 순서로 진행한다. 현 실행에서 이미 확인된 회원은 일시 장애 동안 기존 사용자 범위를 유지할 수 있다. |
| 준비 자격의 `/me` 401·403 및 불일치 | 로그인 뒤 최초 401에는 명시적으로 회전을 최대 한 번 시도한다. 직전에 회전한 Access의 401과 `/me` 403, 사용자 ID·역할 불일치는 재인증으로 전환한다. 일반 서비스 403은 권한 오류로 처리한다. |
| 로그아웃 | `local: cleared/blocked/unconfirmed`와 `remote: confirmed/unconfirmed/skipped`를 별도로 반환한다. 네트워크 장애 후 서버 폐기를 다시 요청하기 위한 자격 보관은 없다. |

기존 B-01 API 요청·응답 계약을 사용한다. 검증 서버와 환경의 범위는 [실행 증적](CHECKPOINT.md#p2-a-ii-애플리케이션-인증-통합)에서 확인한다.

#### P2-A-III 인증 화면 연결

로그인은 `useAuth().login`으로 A-MOB-01과 A-USER-04 완료를 확인한다. 가입 화면은 기존 전송 모듈의 A-MAIL-02 → A-MAIL-01 → A-MOB-04를 호출한다. REGISTER 코드 확인 200에서 확인한 동일한 이메일과 코드를 메모리에 연결한다. 가입 201 뒤 로그인 화면으로 이동한다. 약관 동의는 가입 버튼의 UI 조건이며 서버 DTO에는 기존 다섯 필드만 보낸다.

발송 후 약 10분, 확인 후 약 30분을 기기에서 안내한다. 서버 판정을 기준으로 한다. `EMAIL_003`은 코드 수정, `EMAIL_005/007/009`는 새 코드 발송, `EMAIL_008/010` 및 `USER_004`는 로그인 진입을 안내한다. `EMAIL_004` 응답만으로 현재 화면에 입력한 코드를 확인하지 않는다. 발송·가입 응답이 불확실하면 메일함이나 로그인을 안내하고, POST 자동 재시도는 없도록 했다. 원격 logout 폐기 확인과 기기 내 세션 종료는 각각 표시한다.

프로필 사진은 BE의 공개 `profile/<filename>`을 검증한 API origin의 `/images/profile/`로 읽는다. Bearer, 임의 외부 origin, 비공개 파일 경로는 사용하지 않는다. 조회 실패 시 기본 이미지를 표시한다. API와 보안 저장·CNG 규칙은 [P2-A-II](#p2-a-ii-앱-인증-전송)를 유지한다. 시험은 명시적으로 활성화한 루프백 fixture 내부에서 수행한다.

#### 인증 응답과 오류 판정

| HTTP/코드 | 실제 출처 | P2-A 처리 |
| --- | --- | --- |
| 400 `GLOBAL_002` | 모바일 DTO·JSON 바인딩 오류. 정규식에 맞지 않는 refresh는 여기에서 걸린다. `MOBILE_AUTH_003`은 서비스의 형식 방어 | 필드 오류 또는 입력 오류. 자동 재시도 0 |
| 400 `AUTH_002` | 가입 비밀번호 확인 불일치 | 입력 수정 |
| 400 `EMAIL_001,003,004,005,006,007,009,010` | 목적, 불일치, 이미 인증, 횟수, 길이, 만료, 증명 없음, 이미 소비. 이 경로에서 정상적으로 도달 가능한 코드는 요청 단계에 따라 다름 | 코드 입력·재발송·로그인 동선으로 매핑. 이미 인증된 경우 같은 메모리 코드로 가입을 진행할 수 있음 |
| 409 `EMAIL_008`·`USER_004` | 발송 시 이미 등록됨·가입 중 사용자 중복 검사. 소비된 proof는 중복 검사보다 먼저 400 `EMAIL_010`이 될 수 있음 | 로그인 안내 |
| 401 `MOBILE_AUTH_001` | 로그인에서 미존재·암호·상태·역할을 일반화 | 입력 확인 |
| 401 `MOBILE_AUTH_002` | 만료·폐기·재사용·알 수 없는 자격 등. 재사용 전용 코드 없음 | 모바일 refresh 경로에서 받은 이 코드만 확정 세션 거절로 처리 |
| 빈 401 `WWW-Authenticate: Bearer` | Bearer 누락 또는 검증 실패 | 보호 요청은 제한된 갱신 후보. 모바일 POST의 예상 밖 빈 401은 원인 불명으로 분류하고 pending을 유지한다. |
| 빈 403 | 인증은 있으나 권한 거절 | 권한 안내. 토큰 갱신 금지 |
| 빈 503·`no-store` | `JwtAuthenticationFilter`의 모바일 세션 조회 DB/트랜잭션 오류 | 일시 장애. 자격 유지 및 사용자 요청으로 안전 조회 재시도 |
| 5xx·`EMAIL_002`·네트워크·timeout·취소·형식 오류 | 앱 client와 메일/서버 오류 | 상태와 전달 확실성으로 분기. refresh 발송 후 불확실하면 재전송 금지 |
| 503·`MOBILE_AUTH_005` | 모바일 POST의 `TransientDataAccessException`. 실제 잠금 시간 초과에서 JSON과 `no-store`를 확인 | 발송 후에는 회전 미처리를 추정하지 않고 pending을 유지 |
| 429·`MOBILE_AUTH_004` | enum 선언. 모바일 Rate Limiting은 사용자 보류 | 공통 오류 분류만 적용 |

도메인 오류 본문은 `{success:false,code,message}`다. 코드 없는 오류와 서버 메시지는 상태 기반 안내로 처리한다. 유효하지 않은 Bearer는 공개 경로에서도 필터가 401로 먼저 종료할 수 있다. 네 모바일 POST는 정확한 Method·경로에서 예외적으로 Bearer를 건너뛴다.

#### 토큰, 만료 및 트랜잭션

- `util/MobileTokenProvider.init/createTokenPair/parseClaims`가 Base64 디코딩 32-byte 모바일 키를 사용해 HS256으로 서명한다. 웹 UTF-8 실제 키 바이트와 일치하거나 길이·Access 수명이 부적합하면 초기화 실패다. `sub=userId`, `iss=linub-mobile`, 정확한 `aud={linub-api}`, `sid`, `purpose=MOBILE_ACCESS`, `role=USER`, `jti`, `iat`, `exp`를 발급한다. 서명·issuer·audience·purpose·role·만료 및 필수 `sub/exp/sid`를 검사한다. `jti/iat`의 존재는 별도로 강제하지 않는다. `MobileAccessTokenService`가 양수 사용자 ID, 실제 세션 소유자, ACTIVE 세션 및 ACTIVE·USER 상태를 확인한다.
- Refresh는 `SecureRandom` 32바이트, 패딩 없는 Base64URL 43자다. `digest`는 UTF-8 토큰 문자열의 SHA-256 소문자 hex 64자다. DB는 digest와 발급·소비·만료 시각만 credential에 저장한다. 모바일 인증 로그는 사용자 식별자·종류 위주이며 원문 토큰·비밀번호는 확인되지 않았다. 격리 테스트에서도 자격값은 출력하지 않았다.
- `application.properties` 기본값은 Access 15분, idle 14일, absolute 30일, 최대 사용 가능 세션 5개, absolute 이후 7일 보존, 정리 간격 1시간, 배치 200개다. idle 갱신과 Access 만료는 absolute를 초과하지 않는다. `now >= expiry`는 세션·credential 만료다. Access는 새 idle·absolute로도 상한을 둔다. 세션 상한에서 마지막 회전→발급→ID 순으로 오래된 세션을 폐기한다. 운영 주입값은 미확인이다.
- `MobileAuthSession`은 문자열 UUID PK, 사용자 FK, ACTIVE/REVOKED, 최초 발급·마지막 회전·idle·absolute·폐기 시각을 갖는다. `MobileRefreshCredential`은 digest PK와 세션 FK, 발급·소비·만료 시각을 갖는다. 격리 생성 MySQL에서 두 PK·FK, FK 인덱스를 확인했다. Entity에는 정리 조회용 absolute 복합 인덱스 선언이 없다. 지정 DB의 실제 스키마는 배포 전에 확인한다.
- `MobileLoginFlow.login`의 User 잠금 트랜잭션에 `createSession`이 `MANDATORY`로 합류한다. `lockCredential`은 먼저 ID projection을 읽고 User → Session → Credential 순서의 비관적 잠금에서 소유권을 재검증한다. refresh는 소비·세션 갱신·신규 credential을 같은 트랜잭션에 둔다. 사용 가능한 세션에서 소비된 credential은 자체 만료보다 먼저 감지하므로 이전 credential이 만료된 뒤라도 세션을 폐기한다. Service가 `Optional.empty()`로 반환해 폐기를 커밋하고, 트랜잭션 밖의 `MobileRefreshFlow`가 401을 만든다. 동시 회전 승자는 최대 한 명이며 뒤 요청의 재사용 감지로 승자의 새 토큰도 무효가 된다. `logout`과 `revokeAllSessions`도 User부터 잠근다. [MySQL locking reads](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html)
- `MobileAuthScheduler.cleanupExpiredSessions`는 absolute가 cutoff 이하인 ID를 오래된 순으로 조회한다. 개별 `purgeExpiredSession`에서 User→Session 잠금과 소유권·cutoff를 재확인한 뒤 credential 일괄 삭제 후 세션을 삭제한다. 개별 실패를 격리하고 다음 대상을 처리한다. 정리 전에도 만료 세션은 인증에 사용할 수 없다. `revokeAllSessions`는 구현됐고 계정 이벤트 연결은 사용자 보류다. 로그아웃 또는 `revoke` 이후 상태를 ACTIVE로 되돌리는 분기가 없다.

#### 웹과 모바일의 권한 경계

| 요청 | 실제 경계 |
| --- | --- |
| 공개 사전·검색·공지 진입과 가입 이메일 | 공개 matcher. 사전 메모는 광역 matcher 안에서 principal을 요구하는 기존 위험이 남는다. |
| 일반 회원 API·me·개인 PDF | 유효한 `AUTH_WEB` 또는 `AUTH_MOBILE`로 기존 `AuthenticatedUser` 전달. PDF는 별도 소유권 계약 적용. |
| 비공개 이미지 | GET은 인증 후 Flow 소유권 검사. 비회원 문의 이미지 POST는 기존 문의 비밀번호 확인 경로. |
| 웹 signup/login/reissue | 익명은 가능하되 인증된 `AUTH_MOBILE`은 403. reissue는 웹 쿠키의 토큰과 ACTIVE 검사. |
| 웹 logout/reset/withdraw 및 Lab REST | `AUTH_WEB` 필요. 모바일로 호출하지 않는다. 메일 withdraw 경로는 별도 공개 matcher에 포함되지 않는다. |
| 관리자 | `ROLE_ADMIN`. 모바일에서 `ROLE_USER`만 발급. 예외인 임시 관리자 토큰 진입은 익명 공개 위험이 남는다. |
| Lab WebSocket | HTTP GET matcher가 모바일 Authority를 배제한다. WebSocket `LabHandshakeInterceptor`는 별도 일회용 Lab ticket을 소비하며 직접 JWT를 인증하지 않는다. |

`SecurityConfig`는 Stateless, CORS credentials 허용 및 기존 origin 목록, CSRF·HTTP Basic 비활성이다. `FilterRegistrationBean`의 서블릿 중복 등록을 끄고 `UsernamePasswordAuthenticationFilter` 앞에 JWT 필터를 둔다. 검증된 웹 클레임에 `AUTH_WEB`, 모바일 세션에 `AUTH_MOBILE`을 부여한다. 모바일 키·클레임으로 웹 재발급을 받을 수 있는 계약은 없고, 웹 JWT는 모바일 refresh의 opaque 형식과 맞지 않는다. Opaque 값은 Bearer JWT로 처리되지 않는다. 정상 웹 로그인·me·수동 Cookie reissue·logout HTTP와 기존 FE의 Edge localhost 로그인·새로고침 복구·쿠키 제거를 확인했다. 실제 HTTPS CORS와 배포 도메인의 Cookie 정책은 별도다. [Spring Security HTTP 권한 규칙](https://docs.spring.io/spring-security/reference/servlet/authorization/authorize-http-requests.html)

#### 이메일 및 가입

`EmailCodeService.generateVerificationCode`는 SecureRandom으로 100000–999999를 만든다. 목적별 발급 기한은 REGISTER 10분, REISSUE 5분, WITHDRAWAL 3분이다. `Email.verify` 성공 후 +30분, 오입력 5회째 만료다. 최신 행을 createdAt와 PK 역순으로 선택해 잠그며, `EmailCodeService.verifyCode` 및 `MobileSignupFlow.signup`의 `noRollbackFor=EmailVerificationAttemptException`이 오입력 카운트를 커밋한다. 모바일 가입에서 암호 확인→REGISTER proof 검증→중복 검사→proof 소비→User 생성 순으로 처리한다. 실패 카운트 예외는 소비·생성보다 먼저 발생하고, User 저장 실패는 소비를 같이 롤백한다. `UserRegisteredEvent`는 `AFTER_COMMIT`에서 새로운 트랜잭션으로 가입 알림을 만든다. 웹도 동일 최신 proof를 잠그고 소비하지만 `SignupRequest`에 코드가 없어 가입 호출자와 앞선 이메일 확인을 결합하지 못한다. DB UNIQUE와 웹 증명 결합 보류는 아래 이슈를 따른다. [Spring 트랜잭션 롤백 규칙](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)

#### P2-A-IV 실제 HTTPS 연동

격리 Spring Boot 4.1.1과 MySQL 8.0.38의 현재 BE 작업 트리를 Android API 37 Development Build에 연결했다. 루프백 프록시는 테스트 CA의 IP SAN 인증서를 제시하고 Spring으로 한 번만 전달한다. 자격증명과 요청 본문은 증적에 남기지 않는다. 서버 상태 변경이나 외부 메일 발송은 격리 환경에 한정했다. 실제 실행 절차는 [체크포인트](CHECKPOINT.md#p2-a-iv-실제-백엔드-인증-통합)에 둔다.

| 계약 | 실제 검증 |
| --- | --- |
| A-MOB-01, A-USER-04 | 모바일 로그인 200은 `no-store`와 토큰·UTC 만료 시각을 반환했고 쿠키가 없었다. 앱은 저장 뒤 Bearer로 `/me`를 조회해 회원·자격 정보를 확인했다. DB에서 저장된 refresh digest와 세션을 확인했다. 잘못된 DTO는 `400 GLOBAL_002`, 미등록·비밀번호 불일치·비활성·정지·탈퇴·관리자 로그인은 모두 `401 MOBILE_AUTH_001`이었다. |
| A-MAIL-01–02, A-MOB-04 | 실제 SMTP의 6자리 코드를 사용했다. 잘못된 코드의 1–4회 `EMAIL_003`, 5회 `EMAIL_005`와 DB 누적, 최초 코드·가입 증명 각각 만료 `EMAIL_007`, 재발송 전 코드 거절과 이메일 변경 뒤 이전 증명의 사용 거절을 확인했다. 가입은 쿠키와 본문 없는 `201`, 증명 재사용은 `400 EMAIL_010`이다. 등록된 이메일 재발송은 `409 EMAIL_008`, DB UNIQUE 충돌에서 가입은 `409 USER_004`이며 증명 소비가 롤백됐다. |
| A-MOB-02 | Android의 실제 access 만료에서 같은 세대의 보호 조회 4건이 401을 받았다. 공유 refresh POST는 1건, 안전한 조회 재전송은 3건이었다. 대기 중 개별 취소한 요청은 재전송이 없었으며 늦은 401은 새 Access Version으로 복구했다. Credential은 한 건만 추가됐고 기존 한 건만 소비됐다. 별도 세션에서 소비된 refresh를 거절하고 `REVOKED`를 커밋했으며 후속 access·refresh도 거절했다. |
| 세션 수명 | 격리 테스트 access는 2분이었다. 정상 설정값은 access 15분, refresh idle 14일, absolute 30일, 최대 활성 5개다. 격리 DB에서 idle·absolute 만료와 초과 시 가장 오래 회전하지 않은 세션만 폐기되는 조건을 확인했다. |
| A-AUTH-01–03·06, A-USER-04 | HTTPS에서 기존 웹 가입·로그인·`/me`·`reissue`·로그아웃과 `HttpOnly; Secure; SameSite=None` 쿠키를 확인했다. 모바일 로그인·로그아웃 후 웹 세션이 유지됐고 웹 로그아웃 후 모바일 세션이 유지됐다. 모바일 Bearer는 웹 로그아웃·재발급 및 관리자 보호 API에서 403, 미인증 회원 조회·비공개 미디어는 401이었다. 웹 refresh를 모바일에서, 모바일 opaque refresh를 Bearer로 사용하면 거절됐다. 계정 상태 변경은 현재 모바일 보호 요청을 거절했고 이후 refresh 요청에서 해당 세션을 폐기했다. |
| A-NOTE-02 및 P0-S2 | 타인의 단건 알림 읽음 요청은 `403 NOT_002`이고 DB 값도 유지됐다. 본인 200 이후 DB에서 읽음이 확인됐다. 비공개 파일은 미인증 경계만 확인했다. 쿠키 검증은 HTTPS API 수준에서 수행했으며 브라우저 UI 검증은 대기한다. |

Android에서 보호 조회가 다른 루프백 origin으로 302를 반환하면 전송 계층이 차단하며 목적지에 요청이 도달하지 않았다. 서비스 인증 POST에 Cookie와 Bearer가 붙지 않는 것을 확인했다. 일반 보호 조회의 503은 세션 회전 없이 오류로 반환됐다. 콜드 스타트 회전 후 `/me`의 503와 연결 종료에서는 사용자 확인 전 보호 콘텐츠를 숨겼고 저장한 회전 값으로 `/me`만 다시 확인했다. 세부 앱 동작과 플랫폼별 검증 상태는 [로드맵](05-ROADMAP.md#p2-b-검증과-p2-a-진입-조건)을 참조한다.

프록시가 실제 BE의 refresh 성공 응답을 받은 뒤 Android에 바이트를 보내기 전에 HTTPS 연결을 종료했다. DB는 기존 Credential 소비와 신규 Credential 저장을 각 1건으로 기록했고 세션은 활성 상태였다. 최초 POST 1건 이후 Android·프록시 자동 재전송, PID를 바꾼 재실행 및 수동 재확인까지 추가 POST가 모두 0건이었다. SecureStore에는 pending이 남았고 보호 접근은 잠기며 재로그인을 안내했다. 로그인 200, 메일 발송 200과 가입 201의 커밋 후 응답 유실에서도 해당 POST는 각 1건이었다. 가입 결과를 확인할 수 없는 화면은 로그인 경로를 안내했고, 실제 생성된 회원으로 로그인했다.

같은 origin에서 앱 환경을 바꾸거나 다른 origin으로 전환해 시작하면 저장된 이전 세션을 전송하지 않았다. 신뢰하는 테스트 CA로 서명했으나 IP SAN이 다른 인증서에서 Android 로그인은 연결 오류를 표시했다. 해당 HTTPS 프록시의 API 요청 수는 0이었다. 호스트에서도 잘못된 SAN과 신뢰 목록 밖의 CA는 거절됐다. 정상 서버의 호스트 측 협상은 TLS 1.3이었다.

#### P2-B 결함 및 출시 조건

| 우선순위 | 근거·조건·영향 | 검증과 권장 수정 | P2-A·운영 판단 |
| --- | --- | --- | --- |
| Critical · R-INT-06 | `config/SecurityConfig.defaultSecurityFilterChain` 및 `controller/admin/AdminController.getAccessToken`. 임시 관리자 자격 발급 경계가 공개로 남아 공용 인증 위험 | 정적 확인. 공용 배포 전 경로 제거 또는 검증된 관리자 인증을 강제 | fixture 개발 가능, 공용 운영 차단, 사용자 보류 |
| R-INT-MOB-01 · 격리 재검증 통과 | 사용자 변경의 `SecurityConfig`는 ERROR 디스패치를 허용한다. `MobileAuthController`는 일시 DB 오류를 `503 MOBILE_AUTH_005`로 처리한다. | 격리 MySQL에서 저장 실패 500, 잠금 대기 503, 동작 전후 롤백과 정상 복구, 직접 `/error` 및 미인증 401, 권한 403, `no-store`를 확인했다. | 해당 회귀 통과. 현재 배포 환경의 설정과 실제 HTTPS 통합은 별도 |
| R-INT-MOB-02 · 격리 재검증 통과 | 사용자 변경의 `User`는 단일 `email` UNIQUE `uk_user_email`을 선언한다. `GlobalExceptionHandler`는 Hibernate에서 이 이름 또는 스키마가 붙은 이름을 확인한다. | 격리에서 인덱스가 단일 컬럼 unique임을 조회했다. 실제 DB 중복 위반이 모바일·웹에서 `409 USER_004`, 가입 증명 미소비, 재호출 성공으로 이어졌다. 별도 이름의 실제 CHECK 제약 위반은 500이었고, 가입 증명이 남아 제약 제거 뒤 가입에 성공했다. | 운영 DB 적용·중복 데이터·마이그레이션 상태는 별도 확인 |
| High · R-INT-MOB-03 | `SignupFlow.signup`이 웹 호출자가 제출한 코드에 proof를 바인딩하지 않음. `JwtTokenProvider`의 기존 웹 토큰은 용도와 폐기를 분리하지 않음 | 정적 확인. 웹 계약 이행을 승인한 뒤 증명과 토큰 용도·서버 폐기를 적용 | fixture 개발 가능, 공용 운영 승인 보류 |
| High · R-INT-MOB-04 | `revokeAllSessions`는 호출처가 없고 계정 변경과 연계하지 않는다. 비활성 계정의 access 거절과 영구 폐기 사이에 차이가 있다. `SecurityConfig`에 rate limiting 없음 | 정적 확인. 사용자 확정 보류 P2-B.11.3/11.4. 재활성·비번 변경·탈퇴, 호출 제한 정책을 운영 전 확정 | fixture 개발 가능, 운영 위험 보류 |
| Medium · R-INT-MOB-05 | `EmailController/EmailSendController`에 `@Valid` 없음. 미형식·누락 요청의 오류 계약이 모바일 DTO와 다르다. `MobileAuthSessionRepository.findExpiredSessions`에는 cutoff용 명시 인덱스 없음 | 소스·격리 인덱스 확인. 승인 후 메일 바인딩·권한 회귀와 데이터 규모에 맞는 인덱스 검토 | fixture 개발 가능, 유효 입력으로 연동하고 오류 매핑과 정리 성능 확인 |
| Low · R-INT-MOB-06 | `MobileTokenProvider.parseClaims`는 `iat/jti`의 존재를 필수화하지 않는다. 발급 값은 두 클레임을 채운다 | 정적 확인. 필수 여부를 계약에 명시하고 추후 정책 변경 시 표준 라이브러리 검증으로 강제 | P2-A 차단 없음 |

### 기존 보안 재검증과 조기 보강

정적 코드에서 확인한 동작이다. 운영 프록시 설정·배포 적용 여부·실제 노출·실데이터 영향은 확인하지 않았다. 아래 검증은 테스트 계정과 가상 파일 또는 저장소 단위 테스트에서만 실행한다.

| 위험/단계 | 정적 근거와 영향 | 보강 및 기존 계약 고려 | 검증과 출시 조건 |
| --- | --- | --- | --- |
| R-INT-01 · P0/P2 · P0 위험 | 기존 웹은 메모리 Bearer·갱신 쿠키, 모바일 인증은 다른 수명/저장 모델 | B-01 및 앱 세션 상태표 적용. 기존 FE 인증 흐름 유지 | 성공·만료·강제 종료·동시 요청·응답 유실·로그아웃·다중 기기와 웹 회귀. 각 플랫폼 출시 전 필수 |
| R-INT-06 · P0-S1 · 긴급 | `controller/admin/AdminController.getAccessToken`은 사용자 조회와 ADMIN 역할을 확인한다. 비밀번호·ACTIVE 상태 검증은 일반 LoginFlow와 다르며 `SecurityConfig`가 발급 경로를 공개 처리한다. 앱에서 관리자 화면을 제외해도 공용 BE 영향을 받는다 | 자격증명·ACTIVE·관리자 권한을 안전한 공통 검증기로 강제한다. 유효 관리자 성공의 문자열 응답·경로 유지, 잘못된 요청은 401/403 일반화와 감사 기록. 정적 FE 호출처 없음, 배포 담당자가 외부 관리 호출자와 노출을 확인 | 서비스 테스트에서 검증 실패에 토큰 발급 호출이 없음, 정상 관리자와 권한 제한을 검증. 공용 스테이징/운영 BE 배포 차단 |
| R-INT-04 · P0-S1 · 단건 소유권 검증 | `NotificationController.readNotification`이 principal의 userId를 전달하고 `NotificationUpdateService.read`가 알림 소유자를 검사한다. 전체 읽음의 사용자 범위 유지 | B-03의 정상 200·타인 403·미존재 404 계약 | [격리 HTTPS 단건 소유권](#p2-a-iv-실제-https-연동) |
| R-INT-05 · P0-S2 · 구현 확인 | `FileUtil`과 `WebConfig`의 루트 분리, `PrivateImageController`의 권한별 이미지 조회 확인 | B-04의 실제 계약, 기존 예시 마이그레이션 생략. 게시글 moderation·viewer 필터는 후속 운영 정책 범위 | 격리 서버 fixture로 실제 저장 위치, 환경별 루트 분리, 타인·비회원 접근 및 권한별 캐시 응답 확인 |
| R-INT-08 · P0-S1 · P1 위험 | `SecurityConstant`가 dictionaries 전체 공개 패턴을 등록. `DictionaryCreateController.patchUserMemo`와 `DictionarySearchController.getUserDictionaryMemos/getDictionaryMemo`는 principal 필수, Flow/저장소는 사용자/사전 쌍을 사용. 비회원 요청을 명시적으로 거절하는 보안 경계가 현재 패턴에 없음 | GET memos/개별 memo와 PUT 개별 memo matcher를 광역 공개보다 앞에 인증으로 등록. 공개 사전 GET 허용 범위를 구체화. 미인증/만료 401을 정형화, 본인 DTO·성공 유지. 앱 회원 화면 guard는 UX | Spring Security 규칙 테스트에서 공개 상세와 회원 메모 분리, 익명 요청이 Flow에 닿지 않음, 사용자 A/B 격리 확인. 메모 기능 출시 전 필수 |
| R-INT-07 · P0-S1 · 부분 구현 | JWT 파싱 오류와 인증 진입점 401/403을 사용자 BE 변경에서 정리했다. 기존 웹 토큰 용도 구분, 상태/역할 재확인 및 서버 세션 폐기는 보류 | 모바일 B-01과 별도로 웹 토큰 이행·재로그인·폐기 정책 승인 필요 | 정상 웹 로그인·갱신·로그아웃 및 만료 응답을 격리 검증. 계정 삭제 적용 전 전체 세션 무효화 필요 |

### 파일 접근 제어 계약

`PrivateImageViewFlow`는 URL의 자격 인증·출제요청 ID 또는 문의 UUID로 서버 레코드를 조회하고 `ImageService.getPrivateImage`에 저장 경로를 넘긴다. 네 엔드포인트 모두 `PrivateImageResponse(resource, mediaType)`를 내부 DTO로 쓰며 HTTP 200 본문은 이미지 바이너리다. `Content-Type`은 파일 확장자에 따른 JPEG, PNG, GIF, WebP이고 `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`를 사용한다. `Content-Disposition` 다운로드 동작은 A-FILE-01/02의 계약이다.

- A-MEDIA-01은 자격증 종류나 사용자 ID 대신 인증 요청 DTO의 `id`를 사용한다. 인증된 사용자 중 요청 소유자 또는 관리자가 조회한다. 타인 증빙은 404 `FILE_001`로 거절한다.
- A-MEDIA-02는 비회원 문의 상세와 같은 요청인 `{password}`를 POST 본문으로 전달한다. `SupportService.getBySearch`의 확인을 사용하며 비밀번호 불일치는 403, 없는 문의는 404다. FE API 함수는 구현했으며 비회원 상세에는 기존 첨부 표시가 없다.
- A-MEDIA-03은 `ProblemRequestViewFlow.getProblemRequestDetail`과 같은 본인/자격 검사를 거친다. 이름은 private이지만 `problem-request` 경로는 공개 루트에 두는 정책이다. FE의 기존 렌더링과 향후 초기 앱 렌더링은 공개 URL을 유지한다. 현재 FE는 API 함수만 제공한다. 현재 `ProblemRequestCreateFlow.create`는 `uploadProblemImage`를 사용해 `problem/` 경로를 저장하는 반면, A-MEDIA-03은 `problem-request/` 접두어를 요구한다. 따라서 현재 업로드분의 private 조회는 404가 될 수 있으며 사용을 전환하기 전에 경로 계약 확인이 필요하다.
- A-MEDIA-04는 `SupportResponse.id`를 UUID로 사용한다. Spring Security와 Flow가 관리자 역할을 검사한다. A-MEDIA-02와 별도이며 관리자 FE에만 연결한다.
- 인증 누락과 잘못된 Bearer는 401, 일반 접근 거절은 403이다. `imageUrl`이 비어 있거나 경로 규칙과 불일치하거나 파일이 없으면 `FILE_001` 404, 지원하지 않는 파일 형식은 400이다. 응답의 오류 본문은 빈 응답 또는 `GlobalExceptionHandler`의 JSON일 수 있다.

**웹 소비** 네 함수는 기존 Axios 인스턴스와 `responseType: "blob"`, 선택적 AbortSignal을 쓴다. `PrivateImage`는 리소스 ID·파일 참조·현재 사용자 경계에 따라 조회하며 공통 `Image`에 생성한 Blob URL을 전달한다. 로딩과 오류는 같은 이미지 컨테이너의 상태로 표시한다. JSON 오류 Blob은 기존 메시지 추출 방식으로 읽고, 빈 응답·네트워크 실패·손상 이미지에는 공통 실패 표시를 사용한다. 계정 전환·로그아웃·화면 이탈에서 요청과 Blob URL을 정리한다.

**React Native 소비** F-MY-04는 A-MEDIA-01에 현재 Bearer를 전달한다. 비회원 문의 이미지가 별도 승인될 경우 A-MEDIA-02 호출의 비밀번호는 현재 상세의 메모리 값으로만 전달한다. P0-T에서는 명시적 `expo/fetch`와 사용 범위를 제한한 캐시 디렉터리의 임시 파일을 기본안으로 삼는다. HTTP·MIME·파일 시그니처를 검사한 성공 응답만 `expo-image`의 `cachePolicy="none"`으로 렌더링한다. 대상 변경과 세션 전환에서는 렌더 키를 교체하고, 기존 요청을 취소하며 늦은 결과와 파일을 폐기한다. 시작 시 전 실행에서 남은 전용 임시 디렉터리를 제거한다. GET `source.headers`는 비교용이며 앱 연동에서는 상태 코드와 MIME 처리 및 POST 본문 전송이 필요하다. A-MEDIA-03에 의존하지 않고 기존 공개 출제 요청 이미지 계약을 사용하며 A-MEDIA-04는 앱 관리자 제외 범위를 유지한다. [Expo Image SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/image/)

### P0-T 파일 전송과 보호 이미지 계약 확인

- 선택기에서는 사진 라이브러리를 ImagePicker, 일반 첨부를 DocumentPicker로 연다. `copyToCacheDirectory: true`를 기준으로 즉시 읽을 수 있는 사본을 얻고 Android의 원본 `content://`는 선택한 공급자의 URI 접근 가능 여부를 확인한다. MIME은 BE 허용 목록에 맞추고, 크기를 알 수 없는 문서는 읽을 수 있는 사본 확보 후 검증한다. 파일 크기를 사전 검사하고 multipart 본문 전체에는 boundary·필드·헤더가 포함되므로 HTTP 413을 별도로 처리한다.
- SDK 58의 기본 `fetch`는 `expo/fetch`다. `{ uri, name, type }` 형태를 `FormData`에 전달한 첫 Android 요청은 서버에 도달하지 않았다. SDK `File` 전송은 선택 URI를 읽어 정제한 원본 이름으로 임시 사본을 만들고 MIME·크기를 확인한 뒤 `FormData`에 넣는다. 원본 URI·파일명·MIME을 직접 넣는 비교 경로는 RN `XMLHttpRequest`로 한정한다. 두 경로 모두 네트워크 계층이 `Content-Type`과 boundary를 생성한다. P5에서 실제 바인딩·MIME과 메모리 사용을 검증한 뒤 transport를 확정한다. [Expo SDK 58 fetch](https://docs.expo.dev/versions/v58.0.0/sdk/expo/#expofetch-api), [React Native 네트워킹](https://reactnative.dev/docs/network)
- Android에서는 RN URI 전송의 문서 원본 `content://`·캐시 사본 모두에서 한글 이름·`text/plain`·boundary를 확인했다. SDK `File`은 PNG를 전송했지만 한글 이름의 TXT 사본에서 `File.type`이 비어 해당 경로에서 전송을 중지했다. Expo Go에서 DocumentPicker가 반환한 일부 사본은 모듈의 `Paths.cache` 범위 밖에 있었다. 파일 존재 확인은 접근 권한이 있는 범위에서 적용하고, 공급자 원본·사본의 읽기 실패는 전송 오류로 처리한다. 초기 앱은 파일명과 MIME을 보존하는 URI multipart 경로를 우선 검토하고, 실제 `@ModelAttribute` 시험에서 한글 filename 인코딩과 API의 multipart 필드별 계약을 확인한다.
- 다운로드 형태인 A-FILE-01/02는 `application/octet-stream`을 사용할 수 있다. 보호 이미지 MIME과 분리해 파일 종류·선두 바이트·길이를 확인한 후 임시 폴더에 저장한다. 서버의 UTF-8 `filename*`를 우선하며 잘못된 이름은 정제 또는 대체한다. 같은 이름의 파일도 요청별 폴더를 사용한다. 사용자 의사에 따라 `File.canPreview`·`File.preview`로 Android의 외부 PDF 앱 또는 iOS Quick Look에 전달하거나 `Sharing.shareAsync`로 시스템 공유를 연다. 서버 자격증명은 Authorization 헤더로 전달한다. [Expo FileSystem SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/)
- 인증 및 파일 요청의 이번 검증은 loopback fixture를 사용한다. 실제 Spring `@ModelAttribute`의 바인딩, 사용자 권한, `Content-Disposition` 및 실데이터의 형식·크기 분포는 P0-S1/P0-S2 및 실제 기능 통합 시험에서 확인한다. 추가 BE 변경의 선행 조건이 되는 P0-T 신규 계약은 없다. A-MEDIA-03을 향후 활성화하려면 `ProblemRequestCreateFlow.create`, `ImageService.uploadProblemImage`, `PrivateImageViewFlow.getProblemRequestImage`의 저장 경로와 prefix 정책을 함께 검토한다.

### B-05 계정 삭제 계약과 데이터 처리

**기존 구현 확인** A-AUTH-05의 `WithdrawFlow.withdraw`는 ACTIVE 사용자에게 웹 쿠키 만료를 내려주고 `User.inactive()`만 호출한다. 이메일 A-MAIL-04는 WITHDRAWAL 코드를 만들지만, 탈퇴 Flow에서 이를 소비하지 않는다. `UserScheduler`는 매일 `lastLoginAt` 기준 한 달 전 임계점으로 비활성/탈퇴 처리한다. 탈퇴 처리 메서드의 주석/로그에는 일주일이 적혀 있으나 코드 임계점은 한 달이며 마지막 로그인 시각 기준이다. `User.withdraw()`는 상태를 WITHDRAWN으로 바꾸고 닉네임을 공용 문구로 교체하며 이메일·암호·프로필 참조 등 일부 필드를 비운다. 소개·관계 기록, 파일 내용 및 세션 일괄 폐기까지 처리하지 않는다. 웹 로그인은 BAN/WITHDRAWN만 사전에 거절하고 웹 reissue는 ACTIVE만 허용하므로 INACTIVE가 삭제 영수증이나 확실한 세션 차단 상태를 뜻하지 않는다.

**공식 정책 확인 2026-12-31** Apple은 앱에서 계정 생성을 제공하면 계정 삭제를 시작할 수 있는 접근 가능한 앱 경로와 계정·연관 데이터 삭제를 요구하며, 신원 확인 절차는 적절할 때 가능하다. Google Play는 앱 내 경로 외에 앱 재설치 없이 접근 가능한 웹 요청 링크 및 Data safety 신고를 요구한다. 법적/정당한 보존의 범위와 안내는 실제 운영 정책과 일치해야 한다. [Apple 계정 삭제 가이드](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion), [Google Play 계정 삭제 요건](https://support.google.com/googleplay/android-developer/answer/13327111)

| 신규 ID | 메서드와 경로 | 요청·자격 | 성공, 검증 및 오류 |
| --- | --- | --- | --- |
| A-DEL-01 | POST `/api/v1/users/me/deletion/reauth` | 회원, `AccountDeletionReauthRequest {password}` | 200 `{confirmationToken,expiresAt}`, 목적·현재 사용자·세션에 묶인 단기 일회용 검증. 잘못된 입력 400, 자격 실패 401/403, 시도 제한 429 |
| A-DEL-02 | POST `/api/v1/users/me/deletion` | 회원, `{confirmationToken,acknowledgedPolicyVersion}` 및 Idempotency-Key. 증명과 정책 버전 확인 | 202 `{requestId,status}`. 중복 키/활성 요청은 기존 접수를 반환하고 일회용 proof는 수락과 원자적으로 소비. 정책/요청 값 충돌 409, 만료/권한 401/403, 저장 실패 503 |
| W-DEL-01 | GET `/account-deletion` | 공개 브라우저 요청 | 200 Linub 식별 및 처리 단계가 있는 서버 제공 페이지. 앱 설치 불필요 |
| W-DEL-02 | POST `/account-deletion/request` | 이메일, CSRF 보호와 제한 | 존재 여부를 구분하지 않는 접수 안내, 등록 계정에는 단기 이메일 코드. 실패·제한 안내 |
| W-DEL-03 | POST `/account-deletion/confirm` | 브라우저 입력의 일회용 코드와 정책 확인, CSRF 보호 | 202 접수 또는 안전한 HTML 완료 페이지. 만료/오류 및 다시 요청 경로, 반복 요청은 이중 삭제 없이 처리 |

W-DEL은 별도 운영 경로/승인된 도메인에서 같은 삭제 서비스로 연결한다. 기존 일반 문의는 연락 채널로 활용 가능하나 삭제 의사·재인증·상태 추적이 필요하다. 독립 도메인 또는 BE 서버 렌더 페이지를 우선 제안하며 Linub-FE의 변경은 별도 승인이다. 삭제 요청은 `AccountDeletionRequest`(opaque receipt, owner, status, policyVersion, receivedAt/completedAt, 제한된 감사 상태)에 저장한다. 수락 트랜잭션이 계정의 활성 사용을 차단하고 전 기기의 모바일 세션을 폐기한다. 기존 웹이 해당 계정의 JWT로 사용자 데이터를 계속 읽거나 바꾸지 못하도록 R-INT-07 상태 검사를 선행한다. 검증 후 DB·파일 삭제와 익명화는 멱등 작업 단위로 실행한다. 세션 폐기와 즉시 로그아웃은 접수 의미이며, 실제 데이터 처리 완료 시점을 사용자 안내에서 분명히 구분한다. 응답이 유실되면 앱은 계정 상태를 조회하고 접수 확인 대기로 안내한다. 인증 차단만으로 접수를 확정하지 않는다. 202 응답이나 승인된 이메일 영수증에서 동일 요청이 확인되면 접수 완료로 안내한다. 자동으로 삭제 요청을 다시 보내지 않는다.

| 데이터와 JPA 근거 | 정책안 및 승인 항목 |
| --- | --- |
| `User`의 이메일·암호·닉네임·소개·프로필·로그인 시각, 사용자 인증 세션과 메일 코드 | 개인 식별/인증 값 제거, 계정 폐기. 기존 FK가 남으면 익명화한 tombstone으로 유지하며 로그인 주소 고유성과 재가입 정책 확인 |
| `Posts.user`, `Comment.user/posts`의 non-null FK, 작성자 DTO가 현재 User 닉네임을 읽음 | 게시물과 댓글의 삭제 또는 저자 익명화를 결정. 본문·첨부 속 개인 정보와 타인의 답글/스레드 무결성도 확인. 일괄 User 삭제는 FK 영향을 줌 |
| `ProblemRequest.user`, `ProblemJudgement.user`의 non-null FK 및 생성 문제 연결 | 공개 문항·검토 인용 보존 여부와 익명화 방법 승인. 검토자가 별도 계정인 점을 고려해 과거 감사 정보의 접근을 제한 |
| `DictionaryMemo`, `ProblemBookmark`, `ProblemWrong`, `ExamSession`·세션 문항, `Notification`, 자유 풀이 서버/앱 데이터 | 개인 학습·알림 데이터 삭제 후보. 자식 행 정리·다른 사용자 또는 집계 통계의 보존 여부와 작업 범위 확인 |
| `UserCertification/Request`, 문의 본문·이미지·답변, 역할별 `Support.processor` | 민감 증빙 삭제/비공개 격리, 문의는 이메일로 생성될 수도 있어 소유권 검증 없이 이메일 일치만으로 일괄 제거하지 않는다. 실제 보존·법적 근거 승인 |
| `ExamPdf` 파일, 게시글 첨부, 프로필 파일, Lab 연결 이력, 백업과 운영 로그 | DB 레코드와 실제 객체의 정합성 확인, 공동 참조 파일 삭제 주의. 백업 만료·복구 후 삭제 재적용, 감사 기록의 범위/보존 기간 승인 |

실제 schema와 DB 제약은 격리 환경에서 대조한다. 데이터 종류별 보존 기간과 법적 근거, 처리 시간과 만료 정책은 [사용자 검토 사항](05-ROADMAP.md#사용자-검토-사항)에서 승인받는다.

### 커뮤니티 신고·차단 및 운영 계약

**기존 코드 확인** A-COM-05/06/07/08과 A-COM-02/03은 게시글/댓글 읽기·작성, `PostType.COMPLAINT`는 일반 게시물 유형이다. 특정 대상·상태·처리자를 가진 신고 기록이 아니다. A-SUP-01/02와 A-ADM-21/22는 독립 문의 및 답변, A-ADM-23/24는 사용자 목록 및 상태 관리다. `PostsController`, `CommentController`, `PostViewFlow`, `CommentManipulateFlow`, 관리자 Controller와 도메인에서 차단 관계·신고 큐·콘텐츠 제한 동작을 확인하지 못했다. `PostListResponse`, `PostDetailResponse`, `CommentDetailResponse`의 닉네임 기반 표시만으로 작성자를 유일하게 판정할 수 없다. 기존 DTO를 재사용하되 앱용 projection에는 안정적인 authorId를 추가하고 사용자 이메일·인증정보는 전달하지 않는다.

**정책 확인 2026-12-31** Apple 1.2는 부적절한 내용의 필터링, 신고와 적시 대응, 악성 사용자 차단, 공개 연락 수단을 요구한다. Google Play UGC는 이용규칙 동의, 금지 행위 정의, 서비스에 맞는 moderation, 해당 유형의 사용자·콘텐츠 신고 및 사용자 차단을 요구한다. Linub는 공개 검색/홈에도 UGC를 표시하므로 앱 내부에서 신고·차단·검토·조치까지 운영 가능하게 설계한다. [Apple App Review Guidelines 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content), [Google Play UGC 정책](https://support.google.com/googleplay/android-developer/answer/9876937)

| 신규 ID | 메서드와 경로 | 요청·권한 및 응답 |
| --- | --- | --- |
| A-SAFE-01 | POST `/api/v1/mobile/community/reports` | 회원, `{targetType:POST/COMMENT/USER,targetId,reasonCode,detail?}`. 202 opaque 접수 ID·상태. 허용 유형, 대상 가시성/이미 조치 상태, 이유 코드, 설명 길이 검사. 동일 사용자·대상 미종결 신고는 같은 접수로 처리. 잘못된 요청 400, 없는/숨긴 대상 404, 제한 429 |
| A-SAFE-02 | GET `/api/v1/mobile/community/blocks` | 회원, Pageable. 200 본인의 차단 목록(사용자 ID, 표시명, 차단일) |
| A-SAFE-03 | PUT `/api/v1/mobile/community/blocks/{userId}` | 회원 자신이 타인에 대해 설정, 204 멱등. 자기 차단 400, 대상 없음 404, 요청 제한 429 |
| A-SAFE-04 | DELETE `/api/v1/mobile/community/blocks/{userId}` | 회원 자신의 방향성 관계, 존재하지 않아도 204 |
| A-SAFE-05 | GET `/api/v1/mobile/community/posts` | 회원, A-COM-05와 유사한 조건·Pageable. 200 가시 글과 authorId. 내 글의 userId 제한 유지. viewer가 볼 수 있는 문서에만 모수/정렬 계산 |
| A-SAFE-06 | GET `/api/v1/mobile/community/posts/{id}` | 회원, 200 가시 상세·authorId 또는 404. 직접 링크 및 캐시에서 숨겨진 대상 확인 |
| A-SAFE-07 | GET `/api/v1/mobile/community/posts/{id}/comments` | 회원, Pageable. 200 필터 적용 댓글·authorId, 글 비가시 404 |
| A-SAFE-08 | POST `/api/v1/mobile/community/posts/{id}/comments` | 회원, 기존 `CommentCreateRequest` 보존. 200 ID, 닫힌 질문·블록 제한·콘텐츠 정책 위반은 정형 코드, 대상 비가시 404 |
| A-SAFE-09 | GET `/api/v1/mobile/community/posts/home` | 선택적 인증, 200 최근 글 요약 및 가시성 적용. 비회원에는 승인/게시된 UGC 범위만 표시 |
| A-SAFE-10 | GET `/api/v1/mobile/search/posts` | 선택적 인증, keyword·Pageable. 200 검색 투영 및 차단/조치 결과 반영. 사전 검색은 A-SEARCH-02 유지 |
| A-SAFE-11 | GET `/api/v1/mobile/notifications` | 회원, 200 조회 가능 알림만. 가시성 차단 대상과 관련한 이벤트는 알림 본문까지 제외. 읽음 변경은 B-03 보강과 함께 기존 API 활용. 커뮤니티 이벤트에는 actor/content 참조를 저장하고, 기존 레코드에서 출처 확인이 불가능한 커뮤니티 본문은 정책 확인 전 앱 알림에 노출하지 않는다 |
| A-MOD-01 | GET `/api/v1/admin/moderation/reports` | 서버 운영 권한, status/targetType/Pageable. 200 최소 신고 큐 |
| A-MOD-02 | GET `/api/v1/admin/moderation/reports/{id}` | 운영 권한, 사건별 증적·조치 이력. 200/404. 개인 데이터는 담당자만 확인 |
| A-MOD-03 | PATCH `/api/v1/admin/moderation/reports/{id}` | 운영 권한, `{version,decision,reason}`. 200 상태와 새 버전, 409 중복·경합, 400 입력/전이 오류, 403 권한 없음. 가시성 변경과 감사 로그를 원자적으로 확정 |

인증 오류는 401, 금지 요청은 403/404를 정형 코드로 반환한다. A-COM-08의 앱 호출에는 필터와 게시 정책을 서버에서 적용하고, 운영 정책에 따른 전역 숨김이 양 채널에서 일관되도록 승인·회귀 검증한다. A-COM-01 내 댓글과 A-FILE-01에 대해서도 모바일 조회·다운로드 시 대상 글의 가시성을 먼저 확인하고, 공용 계약의 정상 호출을 유지한다. 모바일 전용 글쓰기 엔드포인트를 추가할 필요가 있으면 단일 정책 구현을 재사용한다. 현재 목록은 초기 계약 11개이며 이 후보의 최종 채택 여부는 별도 변경으로 관리한다.

**모델·효력** `ContentReport`는 reporterId, targetType/targetId, reasonCode/detail, status(OPEN, IN_REVIEW, ACTIONED, DISMISSED), version, timestamps, 담당자 참조를 보관한다. 동일 유형의 중복 신고는 열린 사건 기준으로 결정하며 다른 이용자 신고는 별개 기록으로 같은 사건 처리 결과와 연결할 수 있다. `UserBlock`의 (blockerId, blockedId)는 unique다. 제안은 차단 방향을 소유자가 관리하고 모바일의 양쪽 보기·상호작용에서 대상 관계를 서버가 반영하는 방식이다. 조회 SQL에서 먼저 제외하고 나서 페이지 정렬·total을 계산한다. 댓글·글 직접 URL, 홈·검색, 알림 내용, 첨부 다운로드, 작성 중 글의 댓글 허용까지 동일한 정책으로 처리한다. 숨긴/삭제한 대상을 보관한 앱 캐시는 즉시 purge하고 로그인 없이 남겨둔 개인 목록을 방지한다. 계정 삭제 시 차단 행, 필요한 신고 감사 보존과 PII 정리는 B-05 정책과 함께 처리한다.

**운영** 초기에는 기존 관리자의 사용자 권한과 지원 운영을 활용하며 신고 큐와 조치·감사 기록은 별도로 필요하다. 운영자 전용 인증에 R-INT-06 보강을 선행한다. 권한 있는 별도 내부 운영 화면 또는 승인된 내부 API 클라이언트에서 상태 분류→증적 확인→콘텐츠 숨김/복원·사용자 사용 제한→결정 사유 감사 순으로 처리한다. `ModerationAction`은 결정·담당자·대상·시각·case·승인 정책을 기록한다. 반복 위반과 긴급 건에는 승인된 운영 정책을 적용한다. 서버에서 제목·본문·첨부 입력 정책과 목록 가시성 검증을 두고, 필요하면 단순 규칙 기반 금지 콘텐츠 필터와 사람 검토를 함께 사용한다. 공개 약관, 신고/차단 버튼, 게시 전 정책 동의 버전 수집(예: 앱에서 동의 후 버전과 함께 서버 확인), 고객지원 연락처를 갖춘다. 운영 응답 기준·보관 기간·이의 처리·운영 도구는 사용자 결정으로 남긴다. 기존 웹에서의 차단 적용 범위 또는 전역 조치의 노출 방식은 승인 후 계약을 유지하는 정책으로 적용한다. 웹 관리자 페이지 수정이 필요하면 별도 승인 및 호환 검증이 필요하다.

### 학습 진행 복구 계약

A-EXAM-06은 무작위 문제 배열이고, A-PROB-07은 보기 목록, A-PROB-03은 북마크 상세다. 현재 공용 API 중 자유 풀이의 **동일한 문항·선택지 순서**를 사용자 scope로 재구성하는 계약을 확인하지 못했다. A-PROB-15는 GET이지만 `ProblemWrongViewFlow.review`의 트랜잭션에서 `user.increaseCurrentCnt`를 호출한다. 재실행 복구용으로 반복 사용하면 학습량을 다시 더할 수 있다. F-APP-05에는 아래의 읽기 전용 응답과 초기 세션 생성이 필요하다.

| 신규 ID | 메서드와 경로 | 입력·성공 | 오류·권한 |
| --- | --- | --- | --- |
| A-STUDY-01 | POST `/api/v1/mobile/study/free-sessions` | 회원, A-EXAM-06 범위 DTO와 Idempotency-Key. 201 `{id,expiresAt,contentVersion,problems}`. 과목 선택·정답 데이터 정책 재사용, 요청 ID당 학습 계수 최대 한 번 | 400 범위·수량, 409 다른 본문에 같은 키, 429 상한. 결과가 불명확하면 앱은 서버 정책에 따라 동일 키 외 중복 생성 금지 |
| A-STUDY-02 | GET `/api/v1/mobile/study/free-sessions/{id}` | 본인, 200 A-STUDY-01과 같은 문항 순서·보기 ID·스냅숏 버전. 집계 및 만료 연장 없음 | 미인증 401, ID 없음/비소유 404, 본인의 만료 410. 안전상의 문제 철회 시 해당 복구 불가 안내 |
| A-STUDY-03 | GET `/api/v1/mobile/study/wrong-review` | 회원, 반복 `ids`는 본인의 ProblemWrong ID. 200 A-PROB-15 모양, 입력 순서로 정렬. 새 상태 생성과 학습량 증가 없음 | 잘못된 ID·수량 400, 없음/비소유 404. 승인되지 않은 유형 및 캐시 강제 복구 금지 |

`MobileFreeStudySession`은 본인 userId·scope·만료·문항 순서·선택지 ID 순서 및 문항 버전 참조를 보유한다. 학습한 버전을 DB에서 참조할 수 없을 때만 복구 필요한 보기/본문의 보호된 서버 스냅숏을 사용한다. 변경된 복습 문항의 보기 ID가 없으면 그 선택만 무효화하고 명시한다. 앱 로컬에는 학습 원문과 이미지/정답 콘텐츠를 고정 저장하지 않는다. 데이터 수명·앱 복구 상태는 [ARCHITECTURE](03-ARCHITECTURE.md#학습-진행-복구)에 정의한다. 복습 시작에서 A-PROB-15의 원래 효과를 유지하고 자동 retry 및 foreground re-fetch를 사용하지 않는다.

### 인벤토리 최종 집계

실제 매핑은 REST 116개와 정적·소켓 2개로 총 118개다. A-MEDIA-01–04와 A-MOB-01–04 구현을 반영했고 A-FILE-04는 종료된 ID다. 미구현 신규 설계는 HTTP API 19개(A-DEL 2, A-SAFE 11, A-MOD 3, A-STUDY 3)와 독립 브라우저 진입 3개(W-DEL)다. 수정 또는 보강 검토는 기존 API 위에서 추적한다. 새 설계의 추가 픽스와 별도 요구가 생기면 새 ID의 신규 범주에 기록한다.
