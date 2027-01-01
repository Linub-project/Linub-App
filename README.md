# Linub 앱

Expo SDK 58 기반 Android·iOS 앱입니다. 홈·사전·시험·커뮤니티·내 정보 진입점과 공통 UI를 제공합니다.

## 실행 및 검증

```powershell
npx.cmd --yes @expo/agent-cli install
npx.cmd --yes @expo/agent-cli dev --android --detach
npm.cmd test
```

환경별 API origin은 `.env.example`을 참고하세요. 모바일 개발 도구는 Metro 실행 전에 `EXPO_PUBLIC_LINUB_SHOWCASE=1` 또는 `EXPO_PUBLIC_LINUB_SPIKES=1`을 설정하면 홈에서 열 수 있습니다.

- [로컬 실행과 검증 재현](docs/05-ROADMAP.md#p1-재현-절차)
- [공통 UI 규칙](docs/04-DESIGN.md#p1-공통-ui-사용-규칙)
- [환경과 API 연동](docs/02-INTEGRATION.md#p1-환경과-http-client)
- [현재 작업과 검증 상태](docs/CHECKPOINT.md#p1-애플리케이션-공통-기반)
