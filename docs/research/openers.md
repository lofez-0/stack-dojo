# 오프너 조사 자료

오프너 훈련 단계에서 쓸 첫 가방(또는 세팅) 모양. 2026-12-06 조사.

- fumen 문자열은 four.lol의 `page-data.json`에서 스크립트로 뽑았다 (손으로 옮겨 적지 않음).
- 문자열 안의 `?`는 fumen의 줄바꿈 표시로, 디코딩할 때 무시한다.
- 격자는 fumen을 디코딩한 결과다. 위쪽 줄이 먼저, `.`은 빈칸, `X`는 회색 블록.
- harddrop 위키에도 같은 모양이 있으면 함께 대조했다 (TKI·PCO·MKO·알바트로스 일치).
- 구현할 때 fumen 디코더를 테스트로 검증한 뒤, 아래 격자와 디코딩 결과가 같은지 다시 확인한다.

## 레벨 배치 (안)

| 레벨 | 오프너 |
|---|---|
| 1 | TKI-3 (고정 순서) |
| 2 | TKI-3 (랜덤 가방), 산악 쌓기(Mountainous Stacking) |
| 3 | PCO, MKO, C-스핀 |
| 4 | DT 캐논, 알바트로스, 하치스핀, 스트레이 캐논 |
| 5 | 가방 순서 보고 오프너 고르기 |

---

## TKI-3 (TSD 오프너)
출처: https://four.lol/openers/tki · harddrop "Regular TKI 3 base"

- 기본, 3페이지 (1: 첫 가방, 2: TSD용 T 배치, 3: TSD 후)
  `v115@HhglBeBtAeQ4CeglCeBtR4RphlAezhQ4RpJeAgHShy?wHewwQeAAAvhAAAA`
  ```
  L..ZZ.S...
  L...ZZSSOO
  LL.IIIISOO
  ```
- 폰지(Fonzie) 변형, J 오른쪽: `v115@Ehg0BeglBeBtAeQ4i0glCeBtR4RphlAezhQ4RpJeAg?H`
- 후속 모양 (TSD 완료 후)
  - 폰지: `v115@Ehg0BeglBeBtAeQ4i0glywBtR4RphlwwzhQ4RpJeAg?H`
  - 평평한 윗면: `v115@Ahi0DeglBeBtg0Q4CeglywBtR4RphlwwzhQ4RpJeAg?H`
  - 캐슬 탑: `v115@8gg0Ieg0glBeBtAeQ4Aeh0glywBtR4RphlwwzhQ4Rp?JeAgH`

## PCO (퍼펙트 클리어 오프너)
출처: https://four.lol/perfect-clears/opener · harddrop `Perfect_Clear_Opener`

- 기본 6개 모양, I 홀드, PC 성공률 84.64%
  `v115@9gilEeR4glRpDeR4wwg0RpCeBtxwi0DeBtwwJeAgH`
  ```
  LLL.....SS
  LOO....SST
  JOO...ZZTT
  JJJ....ZZT
  ```
- I 세로 배치 (4열), 61.19%: `v115@9gilwhDeR4glRpwhCeR4wwg0RpwhBeBtxwi0whCeBt?wwJeAgH`
- I 가로 배치 변형
  - 맨 아래: `v115@9gg0RpglDeR4g0RpglCeR4wwh0hlBeBtxwzhCeBtww?JeAgH`
  - 맨 위: `v115@9gzhDeR4h0hlCeR4wwg0RpglBeBtxwg0RpglCeBtww?JeAgH`

## MKO 쌓기
출처: https://four.lol/openers/mko · harddrop `MKO_Stacking`

- 기본 (T 홀드): `v115@9gQ4EeAtBewhR4CeBtBewhg0Q4CeAtglRpwhi0Aeil?RpwhJeAgH`
  ```
  S.....Z..I
  SS...ZZ..I
  JS...ZLOOI
  JJJ.LLLOOI
  ```
- I 8열 · O 오른쪽 끝 변형: `v115@9gQ4EeAtwhBeR4CeBtwhBeg0Q4CeAtglwhRpi0Aeil?whRpJeAgH`

## DT 캐논
출처: https://four.lol/methods/dt-cannon ("DT Cannon as an Opener") · https://four.lol/openers/practical-openers

- 첫 가방, L·S가 빠를 때 (또는 J·L): `v115@3gwwHeywwhGeR4whBtAeRpAeR4glwhg0BtRpAeilwh?i0JeAgH`
  ```
  ....T.....
  ...TTTI...
  ....SSIZZ.
  OO.SSLIJZZ
  OO.LLLIJJJ
  ```
- 첫 가방, J·Z가 빠를 때: `v115@3gwwHeywwhGeAtg0whglQ4AeRpAeBtg0whglR4RpAe?Ath0whhlQ4JeAgH`
- 두 번째 가방까지 완성 (첫 가방은 회색), T 없음: `v115@hghlDeR4CeglBtAeR4whh0AeglA8BtRpwhg0BeD8Rp?whg0CeE8whB8AeI8AeG8JeAgH`
- 위와 같고 TSD용 T 배치: `v115@hghlDeR4CeglBtAeR4whh0AeglA8BtRpwhg0BeD8Rp?whg0ywE8whB8wwI8AeG8JeAgH`

## 알바트로스
출처: https://four.lol/openers/albatross · harddrop `Albatross_Special`

- 3페이지 (1: 첫 가방, 2: 공중 TSD용 T, 3: TSD 후)
  `v115@AhBtDewhQ4CeBti0whR4AeRpilg0whAeQ4AeRpglCe?whJeAgHIhywHewwaeAAAUhBtDeQ4AewhAexwg0CeQ4JeAAA?`
  ```
  ...ZZ....I
  S...ZZJJJI
  SS.OOLLLJI
  .S.OOL...I
  ```
- 두 번째 가방 TST, 3페이지: `v115@1ghlAeAtGeglBtDeh0AeglAtQ4zhg0BeB8R4RpA8g0?A8AeC8Q4RpA8JeAgHJhwwHexwIewwQeAAAThh0AeAtGeg0B?tNeAAA`

## 하치스핀 (TSS → TST → PC)
출처: https://four.lol/openers/hachispin

- 첫 가방, 3페이지 (1: 모양, 2: T 배치, 3: 줄 삭제 후): `v115@5gAtCewhDeBtCewhAei0AtDewhilg0RpAeR4whglCe?RpR4KeAgHNhywHewwVeAAAvhAAAA`

## C-스핀
출처: https://four.lol/openers/practical-openers

- T 배치 포함 1페이지: `v115@pgh0Heg0Ieg0AeywEeglBewwQ4CeRpglAeBtR4BeRp?hlAeBtQ4zhJeAgH`

## 스트레이 캐논 (fumen 없음, harddrop 격자)
출처: https://harddrop.com/w/index.php?title=Stray_Cannon&action=raw — 첫 가방, S 또는 Z 홀드

```
기본          미러
I.........    .........I
ILS.T..J..    ..L..T.ZJI
ILSSTT.JOO    OOL.TTZZJI
ILLST.JJOO    OOLL.TZJJI
```

## 산악 쌓기 (Mountainous Stacking, fumen 없음, harddrop 격자)
출처: harddrop `Mountainous_Stacking`

```
기본          미러
LS........    ........ZJ
LSS....T..    ..T....ZZJ
LLS.ZZTTOO    OOTTSS.ZJJ
IIII.ZZTOO    OOTSS.IIII
```

## 찾지 못했거나 다른 것
- **Jaws**: harddrop의 Jaws는 TSD 오프너가 아니라 4개짜리 ILSZ 퍼펙트 클리어 세팅이다.
- **STSD**: four.lol에는 첫 가방 오프너가 아니라 회색 일반 모양만 있다 → T-스핀 드릴 L4 자료로 쓴다.
  `v115@1gH8CeI8AeH8BeH8BeG8JeAglJhwwHexwIewwQeAAA?vhAAAe`
