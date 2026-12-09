# stack-dojo

블록 쌓기(가이드라인 규칙) 실력 향상을 위한 훈련 프로그램 — 파이네스·오프너·T-스핀·올 스핀 드릴.
웹 화면으로 만들고, [Tauri](https://tauri.app)로 감싸 서버 없이 실행되는 Windows exe로 배포한다.

설계와 레벨 구성은 [DESIGN.md](DESIGN.md)를 보세요.

## 개발

```bash
npm install
npm run dev        # 개발 서버
npm test           # 규칙 테스트
npm run typecheck  # 타입 검사
```

## exe 만들기 (Windows)

필요한 것: Node, Rust(stable, MSVC), Visual Studio C++ 빌드 도구. 실행하는 컴퓨터에는 WebView2만 있으면 된다 (Windows 10·11에 기본으로 들어 있음).

```bash
npm run app:dev        # 개발 서버를 앱 창으로 띄우기
npm run app:build      # src-tauri/target/release/stack-dojo.exe (이 파일 하나만 옮기면 실행됨)
npm run app:installer  # 설치 파일(NSIS) — 처음 한 번 NSIS 도구를 내려받는다
```

- 화면 파일(`dist`)은 exe 안에 들어가고, 실행 중에 인터넷·서버에 연결하지 않는다 (CSP로 외부 요청을 막음).
- 설정·기록은 `%LOCALAPPDATA%\io.github.lofez0.stackdojo` 아래 WebView2 저장소에 남는다. 웹으로 열 때(브라우저)와는 따로 저장된다.

## 구조

| 폴더 | 내용 |
|---|---|
| `src/core` | 게임 규칙 엔진 (DOM 없는 순수 함수) |
| `src/analysis` | 탐색기 (도달 가능한 자리, 스핀 검증, 파이네스 최소 입력, T-스핀 퍼즐 검증) |
| `src/content` | 외부 자료 읽기 (fumen `v115@…` 디코더), T-스핀 퍼즐 129개 |
| `src/data` | 오프너 61개 판 그림 (출처 fumen 포함) |
| `src/levels` | 레벨 데이터(파이네스·오프너·T-스핀)·별 계산·기록 저장 |
| `src/modes` | 훈련 모드 진행·판정 (파이네스, 오프너 쌓기, T-스핀 퍼즐) |
| `src/runtime` | 시간·키 입력 → 엔진 동작 (DAS·ARR·SDF·락 딜레이) |
| `src/ui` | Canvas 렌더러·블록·메뉴 그림, 화면(메뉴·자유 연습·파이네스·오프너·T-스핀·설정) |
| `src-tauri` | exe 껍데기 (Tauri 설정·아이콘·Rust 시작 코드) |
| `src/settings.ts` | 핸들링·키 배치·규칙 설정과 저장 |
| `tests` | 규칙·입력·문구·fumen 대조·오프너 판정·T-스핀 퍼즐 검증 테스트 (Vitest) |

## 기본 조작 (TETR.IO 기본 배치와 같음)

| 동작 | 키 |
|---|---|
| 이동 | ← → |
| 소프트 / 하드 드롭 | ↓ / Space |
| 회전 (반시계 / 시계 / 180) | Z / ↑·X / A |
| 홀드 | C, Shift |
| 되돌리기 / 다시 시작 | Ctrl+Z / R |

설정에서 키와 DAS·ARR·SDF·DCD를 바꿀 수 있고, 값은 바로 저장된다.
