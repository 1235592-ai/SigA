// 장소 장면. 내용만 여기 있고 그리기와 걷기는 main.js 의 place() 가 한다.
// bg: [타일, x0, y0, x1, y1] 차례로 깐다. 타일은 assets/tiles 의 이름
// objs: [그림, x, 바닥 y, 옵션]  그림은 assets/objects 아래 경로
// acts: [[칸들], '이름']  벽에 붙은 물건처럼 칸을 따로 적어야 할 때. 그 칸 앞에서 A 를 누르면 ACTS[이름]
//   옵션 over:n 카운터처럼 그 너머(바로 뒤 칸)에 선 사람에게 말을 걸 수 있다. 그 사람을 n픽셀 올려 그린다(1 이면 3)
//   옵션 act:'이름' 그 물건 앞에서 A 를 누르면 main.js 의 ACTS[이름] 을 한다. 쉬는 요일에는 '-dim' 그림으로 바뀐다
//   옵션 w:1 벽에 붙음(막지 않음)  walk:1 밟고 지나감(늘 발밑에 그림)  d:2 두 줄 깊이로 막음  up:n 그림만 n칸 올려 그림(좌판 위 물건)
// w: 가로 칸 수(없으면 12). 12보다 넓으면 화면이 주인공을 따라 가로로 움직인다
// wall: 위에서 몇 줄이 막혔는지   name: 아래 안내줄에 뜨는 이름   at: 지도에서 속한 구역
// links: [[칸들], 가는 장면, x, y, 방향, 이름]  막힌 칸에 부딪히거나 A 를 누르면 넘어간다
// out: 아래로 나가면 지도(true) 또는 [장면, x, y, 방향]. outx: 나갈 수 있는 x 칸 범위
// left: 왼쪽으로 나가면 [장면, x, y, 방향], lefty: 나갈 수 있는 y 칸들
const P = n => 'pl/' + n;
// 걷는 길(T자): 가로 길 y0~y1 (가로 전체) + 거기서 아래 끝까지 내려가는 세로 길 x0~x1. 가장자리에 어두운 한 줄
const TPATH = (t, y0, y1, x0, x1, w = 320) => [[t, 0, y0, w, y1], [t, x0, y1, x1, 192], ['#edge', 0, y0, w, y0 + 1], ['#edge', 0, y1 - 1, x0, y1], ['#edge', x1, y1 - 1, w, y1], ['#edge', x0, y1, x0 + 1, 192], ['#edge', x1 - 1, y1, x1, 192]];
const PLACES = {
  shops: {
    name: '10구역 상점가', at: 10, wall: 3, w: 20,
    bg: [['pl-cobble', 0, 0, 320, 192], ['pl-conc', 0, 0, 320, 80], ...TPATH('pl-brickpath', 80, 112, 128, 192)],
    objs: [[P('shop-vulcan'), 1, 76, { act: 'vulcan', d: 2 }], [P('shop-jewel'), 81, 76, { act: 'jewel', d: 2 }], [P('lamp-round'), 160, 92], [P('shop-witch'), 177, 76, { act: 'witch', d: 2 }], [P('shop-farm'), 255, 76, { act: 'farm', d: 2 }],
      [P('forge'), 6, 158], [P('anvil'), 40, 158], [P('stall-empty'), 4, 190], [P('seedlings'), 10, 191, { up: 10, walk: 1 }], [P('sack-bean'), 44, 190], [P('sack-flower'), 66, 190], [P('sack-leaf'), 98, 190],
      [P('toolshelf'), 204, 160], [P('toolshelf-a'), 244, 158], [P('sack-leaf'), 290, 158], [P('seedstall'), 200, 190], [P('sack-bean'), 244, 190]],
    // 걷는 길: 집 앞(왼쪽, 집 앞에서는 오른쪽으로 나오면 여기) – 가게 앞 – 가운데 아래(지도). 길이 아닌 아래쪽 양옆은 소품으로 채웠다
    left: ['yard', 11, 8, 1], lefty: [5, 6], out: true, outx: [8, 11], enter: [10, 10, 3]
  },
  plaza: {
    name: '2구역 광장 · 관리청 앞', at: 2, wall: 3, w: 20,
    bg: [['pl-slab', 0, 48, 320, 192], ['pl-brickpath', 128, 48, 192, 96], ['pl-brickpath', 96, 96, 224, 192], ['pl-slab', 128, 112, 192, 160],
      ['#edge', 128, 48, 129, 96], ['#edge', 191, 48, 192, 96], ['#edge', 96, 96, 128, 97], ['#edge', 192, 96, 224, 97], ['#edge', 96, 96, 97, 192], ['#edge', 223, 96, 224, 192],
      ['#edge', 128, 112, 192, 113], ['#edge', 128, 159, 192, 160], ['#edge', 128, 112, 129, 160], ['#edge', 191, 112, 192, 160],
      ['pl-bwall', 0, 0, 320, 48], ['pl-bwall-win', 0, 0, 48, 48], ['pl-bwall-win', 240, 0, 288, 48], ['#shade', 0, 48, 320, 51]],
    objs: [[P('gate'), 131, 50, { w: 1 }], [P('billboard'), 22, 104, { act: 'rank' }], [P('lamp'), 72, 100], [P('lamp'), 228, 100], [P('fountain'), 139, 150, { d: 2 }],
      [P('bench'), 60, 142], [P('bench'), 232, 142], [P('planter'), 8, 190], [P('planter2'), 258, 190], [P('planter'), 268, 100]],
    links: [[[[9, 2], [10, 2]], 'lobby', 7, 10, 3, '관리청']], out: true, outx: [6, 13], enter: [7, 10, 3]
  },
  lobby: {
    name: '관리청 로비', at: 2, wall: 3, w: 16,
    bg: [['pl-floor-lobby', 0, 48, 256, 192], ['pl-wall-in', 0, 0, 256, 48], ['#shade', 0, 48, 256, 51], ['#mat', 112, 186, 144, 192]],
    // 2026-12-09 임시 배치: 쓸 수 있는 곳은 사람이 선 창구 하나. 나머지는 벽과 가장자리에 붙인 장식이다. 전광판은 길드 실적을 본다
    objs: [[P('screen'), 14, 42, { w: 1 }], [P('lb-clock'), 82, 28, { w: 1 }], [P('lb-plaque'), 110, 30, { w: 1 }], [P('lb-board'), 147, 36, { w: 1 }], [P('elevator'), 200, 50, { w: 1 }],
      [P('lb-carpet'), 127, 130, { walk: 1 }], [P('lb-counter-desk'), 141, 100, { act: 'desk', over: 9 }], [P('lb-rope-s'), 96, 124],
      [P('lb-cooler-s'), 3, 96], [P('lb-cabinet'), 19, 96], [P('lb-chairs-side'), 3, 150], [P('lb-bench'), 186, 158], [P('lb-umbrella'), 150, 190], [P('plant'), 232, 190], [P('plant'), 4, 190]],
    acts: [[[[1, 2], [2, 2], [3, 2], [4, 2]], 'guild']],
    out: ['plaza', 9, 3, 0], outx: [7, 8], enter: [7, 10, 3]
  },
  park: {
    name: '6구역 공원', at: 6, wall: 1, w: 20,
    bg: [['grass', 0, 0, 320, 192], ['pl-brickpath', 0, 96, 320, 128], ['pl-brickpath', 144, 128, 176, 192], ['pl-brickpath', 32, 48, 80, 96]],
    objs: [[P('subway'), 30, 48, { w: 1 }], [P('tree'), 110, 58], [P('tree'), 190, 62], [P('tree'), 264, 56], [P('drink'), 92, 94], [P('lamp-round'), 132, 94], [P('bench-wood'), 208, 92],
      [P('bench-wood'), 62, 158], [P('planter-flower'), 8, 162], [P('planter-flower'), 250, 162], [P('lamp-round'), 220, 160], ['farm/tree', 2, 192], ['farm/tree', 282, 192], ['farm/bush', 296, 94]],
    solid: ['1,2', '2,2', '3,2', '4,2', '1,1', '2,1', '3,1', '4,1'],
    links: [[[[2, 2], [3, 2]], 'gym', 7, 10, 3, '지하철 입구']], out: true, outx: [9, 10], enter: [9, 10, 3]
  },
  gym: {
    name: '각원 수련실', at: 6, wall: 3, w: 16,
    bg: [['pl-floor-gym', 0, 48, 256, 192], ['pl-mat', 80, 96, 176, 160], ['pl-wall-in', 0, 0, 256, 48], ['#shade', 0, 48, 256, 51], ['#mat', 112, 186, 144, 192]],
    objs: [[P('case-sword'), 10, 62], [P('case-ring'), 42, 62], [P('case-orb'), 74, 62], [P('sandbag'), 120, 64, { act: 'trainbag' }], [P('m-tablet'), 150, 64, { act: 'trainpair' }], [P('locker'), 208, 56],
      [P('dummy'), 216, 110, { act: 'traindummy' }], [P('target'), 216, 160, { act: 'traintarget' }], [P('m-crystal'), 6, 96, { act: 'trainseq' }], [P('m-cushion'), 46, 95, { walk: 1 }], [P('m-incense'), 67, 94], [P('m-orb'), 46, 112, { act: 'trainhold', up: -5 }], [P('checkup'), 8, 186], [P('plant'), 232, 190]],
    out: ['park', 2, 3, 0], outx: [7, 8], enter: [7, 10, 3]
  },
  market: {
    name: '9구역 야시장', at: 9, wall: 3, w: 20,
    bg: [['pl-asph', 0, 48, 320, 192], ['pl-cobble', 128, 48, 192, 112], ['#edge', 128, 48, 129, 112], ['#edge', 191, 48, 192, 112], ...TPATH('pl-cobble', 112, 144, 128, 192).slice(0, 2), ...TPATH('pl-cobble', 112, 144, 128, 192).slice(3),
      ['#edge', 0, 112, 128, 113], ['#edge', 192, 112, 320, 113], ['pl-brick', 0, 0, 320, 48], ['#shade', 0, 48, 320, 51]],
    objs: [[P('lantern'), 4, 30, { w: 1 }], [P('lantern'), 42, 30, { w: 1 }], [P('lantern'), 80, 30, { w: 1 }], [P('lantern'), 216, 30, { w: 1 }], [P('lantern'), 250, 30, { w: 1 }], [P('lantern'), 284, 30, { w: 1 }],
      [P('door-raven'), 146, 51, { w: 1 }], [P('raven-sign'), 183, 40, { w: 1 }],
      [P('lamp'), 4, 108], [P('stall-grocer'), 37, 110, { act: 'grocer', d: 2 }], [P('stall-rift'), 232, 110, { act: 'rift', d: 2 }],
      [P('cart'), 6, 188], [P('stall-food'), 44, 190, { act: 'eat', d: 2 }], [P('mat-goods'), 208, 176, { act: 'backdeal' }], [P('boxes'), 266, 172], [P('table-plastic'), 270, 152]],
    links: [[[[9, 2], [10, 2]], 'tavern', 7, 10, 3, '레이븐 바']], out: true, outx: [8, 11], enter: [9, 10, 3]
  },
  tavern: {
    name: '레이븐 바', at: 9, wall: 3, w: 16,
    bg: [['wood', 0, 48, 256, 192], ['wall', 0, 0, 256, 48], ['#shade', 0, 48, 256, 51], ['#mat', 112, 186, 144, 192]],
    objs: [[P('walllamp-b'), 8, 30, { w: 1 }], [P('bottles-a'), 30, 44, { w: 1 }], [P('bottles-b'), 62, 44, { w: 1 }], [P('walllamp-a'), 94, 30, { w: 1 }], [P('raven-wall'), 110, 45, { w: 1 }], [P('walllamp-a'), 152, 30, { w: 1 }],
      [P('board-a'), 170, 42, { w: 1 }], [P('board-b'), 200, 42, { w: 1 }], [P('walllamp-b'), 234, 30, { w: 1 }], [P('bar-a'), 20, 90, { over: 1 }], [P('bar-b'), 62, 90, { over: 1 }],
      [P('barrel-a'), 234, 72], [P('barrel-b'), 216, 74], [P('barrel-b'), 234, 188],
      [P('table-a'), 22, 142], [P('table-b'), 108, 134], [P('table-a'), 192, 142], [P('table-b'), 40, 184], [P('table-b'), 158, 182]],
    out: ['market', 9, 3, 0], outx: [7, 8], enter: [7, 10, 3]
  },
  strip: {
    name: '11구역 거리 · 얼리 골드 앞', at: 11, wall: 4, w: 20,
    bg: [['pl-asph-dark', 0, 80, 320, 192], ...TPATH('pl-cobble-dark', 80, 112, 128, 192), ['pl-brick-dark', 0, 0, 320, 80], ['#shade', 0, 80, 320, 83]],
    objs: [[P('pawn-front'), 8, 80, { w: 1, act: 'pawn' }], [P('gate-gold'), 130, 80, { w: 1 }], [P('neon-moon'), 216, 40, { w: 1 }], [P('neon-bolt'), 252, 38, { w: 1 }], [P('neon-gem'), 220, 70, { w: 1 }], [P('neon-spiral'), 248, 72, { w: 1 }], [P('barred'), 282, 72, { w: 1 }],
      [P('lamp'), 96, 134], [P('lamp-round'), 212, 134], [P('trash-b'), 8, 128], [P('trash-a'), 272, 120], [P('burnbarrel'), 292, 174], [P('boxes'), 8, 188]],
    solid: ['0,4', '1,4', '2,4', '3,4', '4,4', '5,4', '6,4', '7,4', '8,4', '11,4', '12,4', '13,4', '14,4', '15,4', '16,4', '17,4', '18,4', '19,4'],
    links: [[[[9, 4], [10, 4]], 'casino', 8, 10, 3, '얼리 골드']], acts: [[[[1, 4], [2, 4], [3, 4], [4, 4]], 'pawn']], out: true, outx: [8, 11], enter: [9, 10, 3]
  },
  casino: {
    name: '얼리 골드', at: 11, wall: 3, w: 18,
    bg: [['pl-carpet', 0, 48, 288, 192], ['pl-darkwall', 0, 0, 288, 48], ['#gold', 0, 46, 288, 48], ['#shade', 0, 48, 288, 51], ['#mat', 128, 186, 160, 192]],
    // 벽: 깃발, 술 선반 둘, 벽등, 칩 문양, 그림. 슬롯은 벽에 붙여 위쪽 절반이 벽에 걸친다
    objs: [[P('c-banner'), 4, 34, { w: 1 }], [P('c-shelf-a'), 28, 40, { w: 1 }], [P('c-shelf-b'), 66, 40, { w: 1 }], [P('c-sconce'), 104, 28, { w: 1 }], [P('c-emblem'), 130, 28, { w: 1 }], [P('c-painting'), 262, 38, { w: 1 }],
      [P('chipper-a'), -1, 72, { d: 2, act: 'chipout' }], [P('chipper-b'), 122, 72, { d: 2, act: 'chipin' }],   // 바 왼쪽 끝은 칩 → 골드, 오른쪽 끝은 골드 → 칩
      [P('c-bar'), 22, 90, { over: 1 }], [P('c-stool'), 30, 110, { walk: 1 }], [P('c-stool'), 52, 110, { walk: 1 }], [P('c-stool'), 74, 110, { walk: 1 }], [P('c-stool'), 96, 110, { walk: 1 }],   // 의자는 밟고 설 수 있다. 거기서 바 너머로 말을 건다
      [P('slot'), 166, 70, { d: 2, act: 'slot' }], [P('slot-blue'), 198, 70, { d: 2, act: 'slot' }], [P('slot'), 230, 70, { d: 2, act: 'slot' }],
      [P('blackjack'), 176, 128, { d: 2, act: 'bj' }], [P('roulette'), 238, 128, { d: 2, act: 'wheel' }],
      [P('bingo'), 6, 186, { d: 2, act: 'bingo' }], [P('prize'), 68, 188, { d: 2, act: 'prize' }], [P('plant'), 264, 190]],
    out: ['strip', 9, 5, 0], outx: [8, 9], enter: [8, 10, 3]
  },
  fog: {
    name: '13구역 거리 · 만물상 앞', at: 13, wall: 4, fog: 1, w: 20,
    bg: [['pl-asph-fog', 0, 80, 320, 192], ...TPATH('pl-cobble-fog', 80, 112, 128, 192), ['pl-brick-fog', 0, 0, 320, 80], ['#shade', 0, 80, 320, 83]],
    objs: [[P('junk-door'), 141, 83, { w: 1 }], [P('win-warm'), 136, 50, { w: 1 }], [P('win-bars-b'), 186, 62, { w: 1 }], [P('planks-b'), 30, 60, { w: 1 }], [P('neon-moon-off'), 82, 36, { w: 1 }], [P('planks-c'), 230, 62, { w: 1 }], [P('planks'), 278, 60, { w: 1 }],
      [P('firedrum-b'), 72, 132], [P('burnbarrel'), 222, 130], [P('pots-b'), 8, 124], [P('trash-a'), 262, 180], [P('trash-b'), 8, 186]],
    solid: ['0,4', '1,4', '2,4', '3,4', '4,4', '5,4', '6,4', '7,4', '8,4', '11,4', '12,4', '13,4', '14,4', '15,4', '16,4', '17,4', '18,4', '19,4'],
    links: [[[[9, 4], [10, 4]], 'junk', 6, 10, 3, '만물상']], out: true, outx: [8, 11], enter: [9, 10, 3]
  },
  junk: {
    name: '만물상', at: 13, wall: 3, w: 14,
    bg: [['pl-wood-dim', 0, 48, 224, 192], ['pl-wall-dim', 0, 0, 224, 48], ['#shade', 0, 48, 224, 51], ['#mat', 96, 186, 128, 192]],
    // 벽: 가면 둘(판자 창 양옆), 벽 선반. 계산대 뒤에 엔저가 서고 카운터 너머로 말을 건다
    objs: [[P('j-shelf'), 4, 64], [P('j-mask-a'), 72, 26, { w: 1 }], [P('planks'), 94, 42, { w: 1 }], [P('j-mask-b'), 134, 28, { w: 1 }], [P('j-wallshelf'), 178, 38, { w: 1 }],
      [P('j-hang-b'), 40, 62, { w: 1 }], [P('j-counter'), 24, 106, { over: 6 }], [P('j-hang-a'), 164, 70, { w: 1 }], [P('j-case'), 150, 106, { act: 'jcase' }], [P('j-scale'), 184, 106, { act: 'jtrade' }],
      [P('rug'), 86, 160, { walk: 1 }], [P('pots'), 4, 150, { act: 'jnote' }], [P('j-pile-b'), 4, 188], [P('j-pile-a'), 178, 152], [P('j-chest-a'), 150, 188, { act: 'jbox' }]],
    out: ['fog', 9, 5, 0], outx: [6, 7], enter: [6, 10, 3]
  }
};
// 지도의 점. p: 지도 위 자리(192×96), t: p 장소 / h 집 / r 균열·탐색만, to: 가는 장면, gas: 내성이 있어야 다닐 수 있는 곳(없이 가면 보여 주기만 하고 돌려보낸다), sea: 묵린만
const MAPN = {
  2: { p: [22, 16], t: 'p', n: '관리청', s: '헌터 등급 심사와 재심사를 담당한다.', to: 'plaza', d: '헌터 행정 중심지' }, 3: { p: [14, 62], t: 'r', d: '연구 지구' }, 4: { p: [54, 24], t: 'r', d: '휴양지' },
  5: { p: [40, 78], t: 'r', d: '오피스 지구' }, 6: { p: [37, 50], t: 'p', n: '공원', s: '지하철을 통해 수련장으로 이어지는 공원.', to: 'park', d: '중산층 주거지' }, 7: { p: [72, 62], t: 'r', d: '오락 지구' },
  8: { p: [91, 38], t: 'r', d: '농경 지대' }, 9: { p: [118, 22], t: 'p', n: '야시장', s: '끼니를 해결할 수 있는 야시장. 레이븐 바와 이어진다.', to: 'market', d: '공장·물류 지구' }, 10: { p: [144, 39], t: 'h', n: '상점가', s: '각종 물품을 구매할 수 있는 상점가.', to: 'shops', d: '노동자 주거지' },
  11: { p: [124, 66], t: 'p', n: '얼리 골드', s: '11구역에 위치한 대형 카지노.', to: 'strip', d: '유흥가' }, 12: { p: [166, 66], t: 'r', d: '빈민가' },
  13: { p: [178, 27], t: 'p', n: '만물상', s: '안개 속에 있는 가게. 물건을 물건으로 바꿔 준다.', to: 'fog', d: '회색 안개', gas: 1 }, 0: { p: [101, 84], t: 'r', sea: 1, d: '7·8·9·11구역 사이의 만' }
};
