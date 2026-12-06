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
| `src/analysis` | 탐색기 (도달 가능한 자리, 스핀 검증) |
| `tests` | 규칙 테스트 (Vitest) |
