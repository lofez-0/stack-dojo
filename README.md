# stack-dojo

블록 쌓기(가이드라인 규칙) 실력 향상을 위한 훈련 웹 앱 — 파이네스·오프너·T-스핀·올 스핀 드릴.

설계와 레벨 구성은 [DESIGN.md](DESIGN.md)를 보세요.

## 개발

```bash
npm install
npm run dev        # 개발 서버
npm test           # 규칙 테스트
npm run typecheck  # 타입 검사
```

## 구조

| 폴더 | 내용 |
|---|---|
| `src/core` | 게임 규칙 엔진 (DOM 없는 순수 함수) |
| `src/analysis` | 탐색기 (도달 가능한 자리, 스핀 검증, 파이네스 최소 입력) |
| `src/levels` | 레벨 데이터·별 계산·기록 저장 |
| `src/modes` | 훈련 모드 진행·판정 (파이네스) |
| `src/runtime` | 시간·키 입력 → 엔진 동작 (DAS·ARR·SDF·락 딜레이) |
| `src/ui` | Canvas 렌더러·블록·메뉴 그림, 화면(메뉴·자유 연습·파이네스·설정) |
| `src/settings.ts` | 핸들링·키 배치·규칙 설정과 저장 |
| `tests` | 규칙·입력·문구 테스트 (Vitest) |

## 기본 조작 (TETR.IO 기본 배치와 같음)

| 동작 | 키 |
|---|---|
| 이동 | ← → |
| 소프트 / 하드 드롭 | ↓ / Space |
| 회전 (반시계 / 시계 / 180) | Z / ↑·X / A |
| 홀드 | C, Shift |
| 되돌리기 / 다시 시작 | Ctrl+Z / R |

설정에서 키와 DAS·ARR·SDF·DCD를 바꿀 수 있고, 값은 브라우저에 저장된다.
