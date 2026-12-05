// 장소 장면. 내용만 여기 있고 그리기와 걷기는 main.js 의 place() 가 한다.
// bg: [타일, x0, y0, x1, y1] 차례로 깐다. 타일은 assets/tiles 의 이름
// objs: [그림, x, 바닥 y, 옵션]  그림은 assets/objects 아래 경로
//   옵션 w:1 벽에 붙음(막지 않음)  walk:1 밟고 지나감(늘 발밑에 그림)  d:2 두 줄 깊이로 막음  up:n 그림만 n칸 올려 그림(좌판 위 물건)
// wall: 위에서 몇 줄이 막혔는지   name: 아래 안내줄에 뜨는 이름   at: 지도에서 속한 구역
// links: [[칸들], 가는 장면, x, y, 방향, 이름]  막힌 칸에 부딪히거나 A 를 누르면 넘어간다
// out: 아래로 나가면 지도(true) 또는 [장면, x, y, 방향]. outx: 나갈 수 있는 x 칸 범위
// left: 왼쪽으로 나가면 [장면, x, y, 방향], lefty: 나갈 수 있는 y 칸들
const P = n => 'pl/' + n;
const PLACES = {
  shops: {
    name: '10구역 상점가 · 왼쪽 길은 집', at: 10, wall: 3,
    bg: [['pl-cobble', 0, 0, 192, 192], ['pl-conc', 0, 0, 192, 64]],
    objs: [[P('shop-a'), 6, 60], [P('shop-g'), 72, 60], [P('shop-shut'), 140, 60], [P('lamp-round'), 124, 76],
      [P('forge'), 6, 124], [P('anvil'), 42, 124], [P('toolshelf'), 114, 126], [P('stall-shut'), 152, 124],
      [P('stall-empty'), 6, 186], [P('seedlings'), 22, 187, { up: 13, walk: 1 }], [P('sack-bean'), 46, 188], [P('sack-flower'), 62, 188], [P('sack-leaf'), 114, 188], [P('seedstall'), 134, 186]],
    left: ['yard', 5, 10, 3], lefty: [4, 5, 6], out: true, outx: [5, 6], enter: [5, 10, 3]
  },
  plaza: {
    name: '2구역 광장 · 관리청 앞', at: 2, wall: 3,
    bg: [['pl-slab', 0, 48, 192, 192], ['pl-bwall-win', 0, 0, 48, 48], ['pl-bwall', 48, 0, 144, 48], ['pl-bwall-win', 144, 0, 192, 48], ['#shade', 0, 48, 192, 51]],
    objs: [[P('gate'), 66, 50, { w: 1 }], [P('billboard'), 4, 100], [P('lamp'), 166, 100], [P('fountain'), 75, 140, { d: 2 }],
      [P('bench'), 22, 134], [P('bench'), 138, 134], [P('planter'), 4, 190], [P('planter2'), 134, 190]],
    links: [[[[5, 2], [6, 2]], 'lobby', 5, 10, 3, '관리청']], out: true, enter: [5, 10, 3]
  },
  lobby: {
    name: '관리청 로비', at: 2, wall: 3,
    bg: [['pl-floor-lobby', 0, 48, 192, 192], ['pl-wall-in', 0, 0, 192, 48], ['#shade', 0, 48, 192, 51], ['#mat', 80, 186, 112, 192]],
    objs: [[P('screen'), 10, 42, { w: 1 }], [P('elevator'), 138, 50, { w: 1 }], [P('counter'), 112, 102], [P('ticket'), 90, 102], [P('checkup'), 6, 106],
      [P('desk'), 10, 158], [P('chairs'), 126, 152], [P('plant'), 166, 190], [P('sign'), 8, 190]],
    out: ['plaza', 5, 3, 0], outx: [5, 6], enter: [5, 10, 3]
  },
  park: {
    name: '6구역 공원', at: 6, wall: 1,
    bg: [['grass', 0, 0, 192, 192], ['pl-brickpath', 0, 96, 192, 128], ['pl-brickpath', 80, 128, 112, 192], ['pl-brickpath', 16, 48, 64, 96]],
    objs: [[P('subway'), 12, 48, { w: 1 }], [P('tree'), 72, 58], [P('tree'), 130, 62], [P('drink'), 66, 94], [P('lamp-round'), 114, 94], [P('bench-wood'), 142, 92],
      [P('planter-flower'), 10, 162], [P('planter-flower'), 134, 162], ['farm/tree', 2, 192], ['farm/tree', 152, 192], ['farm/bush', 172, 30]],
    solid: ['0,2', '1,2', '2,2', '3,2', '0,1', '1,1', '2,1', '3,1'],
    links: [[[[1, 2], [2, 2]], 'gym', 5, 10, 3, '지하철 입구']], out: true, enter: [5, 10, 3]
  },
  gym: {
    name: '각원 수련실', at: 6, wall: 3,
    bg: [['pl-floor-gym', 0, 48, 192, 192], ['pl-mat', 48, 96, 144, 160], ['pl-wall-in', 0, 0, 192, 48], ['#shade', 0, 48, 192, 51], ['#mat', 80, 186, 112, 192]],
    objs: [[P('case-sword'), 8, 62], [P('case-ring'), 38, 62], [P('case-orb'), 68, 62], [P('sandbag'), 106, 64], [P('locker'), 152, 56],
      [P('dummy'), 162, 108], [P('target'), 162, 158], [P('rack'), 4, 124], [P('checkup'), 6, 186], [P('plant'), 166, 190]],
    out: ['park', 1, 3, 0], outx: [5, 6], enter: [5, 10, 3]
  },
  market: {
    name: '9구역 야시장', at: 9, wall: 3,
    bg: [['pl-asph', 0, 48, 192, 192], ['pl-brick', 0, 0, 192, 48], ['#shade', 0, 48, 192, 51]],
    objs: [[P('lantern'), 4, 30, { w: 1 }], [P('lantern'), 42, 30, { w: 1 }], [P('lantern'), 80, 30, { w: 1 }], [P('lantern'), 118, 30, { w: 1 }], [P('lantern'), 156, 30, { w: 1 }],
      ['room/door', 77, 51, { w: 1 }], [P('stall'), 8, 100], [P('stall-blue'), 148, 100], [P('stall-green'), 148, 150],
      [P('cart'), 12, 150], [P('table-plastic'), 66, 140], [P('table-plastic'), 60, 180], [P('boxes'), 124, 104], [P('drum'), 6, 190], [P('drum'), 24, 190]],
    links: [[[[5, 2], [6, 2]], 'tavern', 5, 10, 3, '선술집']], out: true, enter: [8, 10, 3]
  },
  tavern: {
    name: '선술집', at: 9, wall: 3,
    bg: [['wood', 0, 48, 192, 192], ['wall', 0, 0, 192, 48], ['#shade', 0, 48, 192, 51], ['#mat', 80, 186, 112, 192]],
    objs: [[P('walllamp-b'), 4, 30, { w: 1 }], [P('bottles-a'), 22, 44, { w: 1 }], [P('bottles-b'), 52, 44, { w: 1 }], [P('walllamp-a'), 90, 30, { w: 1 }],
      [P('board-a'), 114, 42, { w: 1 }], [P('board-b'), 150, 42, { w: 1 }], [P('bar-a'), 10, 88], [P('bar-b'), 52, 88],
      [P('barrel-a'), 172, 72], [P('barrel-b'), 154, 74], [P('barrel-b'), 172, 188],
      [P('table-a'), 20, 138], [P('table-b'), 116, 130], [P('table-b'), 24, 180], [P('table-a'), 124, 174]],
    out: ['market', 5, 3, 0], outx: [5, 6], enter: [5, 10, 3]
  },
  strip: {
    name: '11구역 거리 · 얼리 골드 앞', at: 11, wall: 4,
    bg: [['pl-asph-dark', 0, 80, 192, 192], ['pl-brick-dark', 0, 0, 192, 80], ['#shade', 0, 80, 192, 83]],
    objs: [[P('gate-gold'), 65, 80, { w: 1 }], [P('pawn'), 6, 80, { w: 1 }], [P('neon-moon'), 136, 38, { w: 1 }], [P('neon-dia'), 136, 70, { w: 1 }], [P('neon-spiral'), 164, 70, { w: 1 }],
      [P('lamp'), 44, 132], [P('lamp-round'), 132, 130], [P('trash-b'), 4, 126], [P('trash-a'), 150, 116], [P('burnbarrel'), 166, 172], [P('boxes'), 6, 188]],
    solid: ['0,4', '1,4', '2,4', '3,4', '4,4', '7,4', '8,4', '9,4', '10,4', '11,4', '5,4', '6,4'],
    links: [[[[5, 4], [6, 4]], 'casino', 5, 10, 3, '얼리 골드']], out: true, enter: [5, 10, 3]
  },
  casino: {
    name: '얼리 골드', at: 11, wall: 3,
    bg: [['pl-carpet', 0, 48, 192, 192], ['pl-darkwall', 0, 0, 192, 48], ['#gold', 0, 46, 192, 48], ['#shade', 0, 48, 192, 51], ['#mat', 80, 186, 112, 192]],
    objs: [[P('column'), 2, 54], [P('column'), 58, 54], [P('column'), 116, 54], [P('column'), 172, 54], [P('bottles-a'), 26, 40, { w: 1 }], [P('bottles-b'), 84, 40, { w: 1 }],
      [P('slot'), 6, 106], [P('slot-blue'), 40, 106], [P('slot'), 74, 106], [P('roulette'), 130, 102], [P('blackjack'), 66, 158, { d: 2 }], [P('cardtable'), 6, 172, { d: 2 }],
      [P('stool'), 134, 150], [P('stool'), 154, 150], [P('plant'), 166, 190]],
    out: ['strip', 5, 5, 0], outx: [5, 6], enter: [5, 10, 3]
  },
  fog: {
    name: '13구역 거리 · 만물상 앞', at: 13, wall: 4, fog: 1,
    bg: [['pl-asph-fog', 0, 80, 192, 192], ['pl-brick-fog', 0, 0, 192, 80], ['#shade', 0, 80, 192, 83]],
    objs: [[P('shop-g-dim'), 71, 80, { w: 1 }], [P('planks-b'), 10, 60, { w: 1 }], [P('planks-c'), 150, 62, { w: 1 }], [P('neon-moon-off'), 40, 34, { w: 1 }],
      [P('firedrum-b'), 42, 130], [P('burnbarrel'), 132, 128], [P('pots-b'), 4, 122], [P('trash-a'), 150, 178], [P('trash-b'), 4, 184]],
    solid: ['0,4', '1,4', '2,4', '3,4', '4,4', '5,4', '6,4', '7,4', '8,4', '9,4', '10,4', '11,4'],
    links: [[[[5, 4], [6, 4]], 'junk', 5, 10, 3, '만물상']], out: true, enter: [5, 10, 3]
  },
  junk: {
    name: '만물상', at: 13, wall: 3,
    bg: [['pl-wood-dim', 0, 48, 192, 192], ['pl-wall-dim', 0, 0, 192, 48], ['#shade', 0, 48, 192, 51], ['#mat', 80, 186, 112, 192]],
    objs: [[P('junk-a'), 4, 60], [P('junk-b'), 40, 58], [P('planks'), 78, 42, { w: 1 }], [P('junk-b'), 120, 58], [P('junk-a'), 154, 60],
      [P('hanging'), 16, 96, { w: 1 }], [P('register'), 8, 126], [P('rug'), 70, 156, { walk: 1 }], [P('pots'), 150, 122], [P('pots-b'), 4, 190], [P('barrel-a'), 142, 188], [P('boxes'), 162, 188]],
    out: ['fog', 5, 5, 0], outx: [5, 6], enter: [5, 10, 3]
  }
};
// 지도의 점. p: 지도 위 자리(192×96), t: p 장소 / h 집 / r 균열·탐색만, to: 가는 장면, lock: 잠김, sea: 묵린만
const MAPN = {
  2: { p: [22, 16], t: 'p', n: '관리청 앞', to: 'plaza', d: '헌터 행정 중심지' }, 3: { p: [14, 62], t: 'r', d: '연구 지구' }, 4: { p: [54, 24], t: 'r', d: '휴양지' },
  5: { p: [40, 78], t: 'r', d: '오피스 지구' }, 6: { p: [37, 50], t: 'p', n: '공원', to: 'park', d: '중산층 주거지' }, 7: { p: [72, 62], t: 'r', d: '오락 지구' },
  8: { p: [91, 38], t: 'r', d: '농경 지대' }, 9: { p: [118, 22], t: 'p', n: '야시장', to: 'market', d: '공장·물류 지구' }, 10: { p: [144, 39], t: 'h', n: '상점가', to: 'shops', d: '노동자 주거지' },
  11: { p: [124, 66], t: 'p', n: '얼리 골드 앞', to: 'strip', d: '유흥가' }, 12: { p: [166, 66], t: 'r', d: '빈민가' },
  13: { p: [178, 27], t: 'p', n: '만물상 앞', to: 'fog', d: '회색 안개', lock: 1 }, 0: { p: [101, 84], t: 'r', sea: 1, d: '7·8·9·11구역 사이의 만' }
};
