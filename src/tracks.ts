/** 메인 메뉴에 보여줄 훈련 트랙 (DESIGN.md 5장) */
export interface TrackInfo {
  id: string;
  name: string;
  desc: string;
  levels: string;
  /** 열린 트랙이면 화면 id, 아니면 null */
  screen: 'free' | null;
  /** 몇 단계에서 열리는지 */
  stage: number;
}

export const TRACKS: TrackInfo[] = [
  { id: 'free', name: '자유 연습', desc: '되돌리기와 실시간 통계로 마음껏 쌓기', levels: '무제한', screen: 'free', stage: 2 },
  { id: 'finesse', name: '파이네스', desc: '최소 입력으로 놓는 손버릇 만들기', levels: '12레벨', screen: null, stage: 3 },
  { id: 'opener', name: '오프너', desc: 'TKI·PCO·DT 캐논 등 첫 가방 빌드 외우기', levels: '12레벨 × 3단계', screen: null, stage: 4 },
  { id: 'tspin', name: 'T-스핀', desc: 'TSD부터 DT 연속까지 슬롯 만들고 넣기', levels: '14레벨', screen: null, stage: 5 },
  { id: 'allspin', name: '올 스핀', desc: 'S·Z·L·J·I 스핀 모양 익히기', levels: '12레벨', screen: null, stage: 6 },
  { id: 'pc', name: '퍼펙트 클리어', desc: '판을 비우는 마무리 판단', levels: '10레벨', screen: null, stage: 7 },
  { id: 'downstack', name: '다운스택', desc: '쓰레기 줄을 빠르고 깔끔하게 정리', levels: '10레벨', screen: null, stage: 8 },
  { id: 'speed', name: '속도', desc: '40줄 스프린트와 페이스 연습', levels: '10레벨', screen: null, stage: 8 },
];
