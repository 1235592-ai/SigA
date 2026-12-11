'use strict';
// 고치기 쉬우라고 내용과 숫자를 여기 모았다. 이름은 임시다.
const DIRS = [
  { k: 'fire', n: '불', e: '공격', c: '#ff8f80', hue: 5 },
  { k: 'wind', n: '바람', e: '향', c: '#86ead6', hue: 165 },
  { k: 'water', n: '물', e: '치유', c: '#9cc0ff', hue: 215 },
  { k: 'plant', n: '식물', e: '생장', c: '#97e676', hue: 110 },
  { k: 'earth', n: '대지', e: '방어', c: '#d8b384', hue: 35 },
  { k: 'poison', n: '독', e: '환혹', c: '#eaa4f0', hue: 295 }
];
// v: 불 바람 물 식물 대지 독. crop이 있으면 밭에 심을 수 있다(그 이름의 그림을 쓴다).
// k: b 기본 / m 섞인 것 / d 진한 것 / g 황금순. sd, sp: 씨앗·새싹 그림 번호. rift: 균열 부산물(마켓에서 안 판다). 값은 전부 임시
const KIND = { b: { day: 2, seed: 3, y: 0 }, m: { day: 3, seed: 6, y: -1 }, d: { day: 4, seed: 30 }, g: { day: 7 } };
// 균열 재료(2026-12-07). rf: w 백색급(이웃 두 방향 1.5씩) / t 황·적(삼각형 4씩) / o 자·묵린만(마주 보는 두 방향 6씩. 한 재료라 제 두 방향은 서로 안 깎는다. 셋을 통틀어 솥에 하나만 들어간다). ds 는 한 줄 설명
const RIFTMAT = {
  ashwing: { n: '잿날개', d: 0, v: [1.5, 1.5, 0, 0, 0, 0], ic: 'rift/bat-wing', rf: 'w', ds: '불티박쥐의 날개막.' },
  mistfeather: { n: '안개깃털', d: 1, v: [0, 1.5, 1.5, 0, 0, 0], ic: 'rift/feather', rf: 'w', ds: '물안개새의 젖은 깃.' },
  mossscale: { n: '이끼비늘', d: 2, v: [0, 0, 1.5, 1.5, 0, 0], ic: 'rift/dorsal-scales', rf: 'w', ds: '늪도마뱀의 비늘.' },
  barkshell: { n: '나무딱지', d: 3, v: [0, 0, 0, 1.5, 1.5, 0], ic: 'rift/beetle-shell', rf: 'w', ds: '숲딱정벌레의 등딱지.' },
  rustcog: { n: '녹톱니', d: 4, v: [0, 0, 0, 0, 1.5, 1.5], ic: 'rift/cog', rf: 'w', ds: '고철벌레의 이빨.' },
  hotsting: { n: '열독침', d: 5, v: [1.5, 0, 0, 0, 0, 1.5], ic: 'rift/wasp-sting', rf: 'w', ds: '불개미의 침.' },
  steamrock: { n: '증기암', d: 0, v: [4, 0, 4, 0, 4, 0], ic: 'rift/stone-pile', rf: 't', ds: '온천거북의 등껍질 조각.' },
  venomquill: { n: '독깃', d: 5, v: [0, 4, 0, 4, 0, 4], ic: 'rift/quill', rf: 't', ds: '가시새의 꽁지깃.' },
  flamefruit: { n: '화염과', d: 0, v: [6, 0, 0, 6, 0, 0], ic: 'rift/shiny-apple', rf: 'o', ds: '불나무 크리쳐의 열매.' },
  floatstone: { n: '부양석', d: 1, v: [0, 6, 0, 0, 6, 0], ic: 'rift/floating-crystal', rf: 'o', ds: '뜬바위 크리쳐의 핵.' },
  venompearl: { n: '독진주', d: 5, v: [0, 0, 6, 0, 0, 6], ic: 'rift/oyster-pearl', rf: 'o', ds: '독조개의 진주.' }
};
// 백색급 채집: 장면이 없는 구역 여섯에 하루 두세 개가 뜬다. 구역마다 나오는 재료가 정해져 있다. 숫자는 임시
// 마주치기에서 건네는 것의 비율(%): mat 가게 일반 재료 / crop 기본·섞인 것 작물 / white 백색급 재료(구역 상관없이) / deep 진한 작물 / by 한 방향 부산물
const ENCGIVE = [['mat', 40], ['crop', 35], ['white', 10], ['deep', 10], ['by', 5]];
const WHITE = { 3: 'hotsting', 4: 'mistfeather', 5: 'mossscale', 7: 'ashwing', 8: 'barkshell', 12: 'rustcog' };
const GATHER = { rate: .2, min: 6, n: [2, 3], cp: .3, max: .3, deep: .1, rare: .1 };   // 마력 비율, 재료 개수, 오르는 능력치, 진한 작물(완제)·부산물이 나올 확률. 씨앗은 백색급에서 안 나온다
const GROWNEED = { d: [2, 2], g: [3, 4] };   // 작물 종류: [생장 포션 등급, 물만으로 자라는 칸 단계] (임시)
const ITEMS = {
  // 불
  fberry: { n: '불씨열매', d: 0, v: [3, 1, 0, 0, 0, 0], ic: 'fire/chili-pepper', crop: 'fberry', k: 'b', sd: 6, sp: 1, g: 12 },
  star: { n: '별불꽃', d: 0, v: [3, 2, 0, 0, 0, 0], ic: 'fire/fire-flower', crop: 'star', k: 'm', sd: 6, sp: 5, g: 20 },
  ashtwig: { n: '잿가지', d: 0, v: [6, 0, 0, 0, 0, 0], ic: 'fire/tree-branch', crop: 'ashtwig', k: 'd', sd: 1, sp: 2, g: 45 },
  coal: { n: '숯가루', d: 0, v: [4, 0, 0, 0, 0, 1], ic: 'fire/coal-pile', g: 16 },
  salt: { n: '끓는 소금', d: 0, v: [3, 0, 2, 0, 0, 0], ic: 'fire/salt-shaker', g: 30 },
  flamesac: { n: '화염낭', d: 0, v: [8, 0, 0, 0, 0, 0], ic: 'fire/burning-embers', g: 90, rift: 1 },
  // 바람
  breath: { n: '숨결꽃', d: 1, v: [0, 3, 1, 0, 0, 0], ic: 'wind/dandelion-flower', crop: 'breath', k: 'b', sd: 5, sp: 3, g: 12 },
  cloud: { n: '구름버섯', d: 1, v: [0, 3, 2, 0, 0, 0], ic: 'wind/mushroom', crop: 'cloud', k: 'm', sd: 2, sp: 10, g: 20 },
  lavender: { n: '바람라벤더', d: 1, v: [0, 6, 0, 0, 0, 0], ic: 'wind/vanilla-flower', crop: 'lavender', k: 'd', sd: 3, sp: 7, g: 45 },
  feather: { n: '깃털', d: 1, v: [1, 4, 0, 0, 0, 0], ic: 'wind/feather', g: 16 },
  pollen: { n: '꽃가루 주머니', d: 1, v: [0, 3, 0, 2, 0, 0], ic: 'wind/swap-bag', g: 30 },
  gustquill: { n: '돌풍 깃', d: 1, v: [0, 8, 0, 0, 0, 0], ic: 'wind/feathered-wing', g: 90, rift: 1 },
  // 물
  wflower: { n: '물방울꽃', d: 2, v: [0, 1, 3, 0, 0, 0], ic: 'water/lotus-flower', crop: 'wflower', k: 'b', sd: 7, sp: 4, g: 12 },
  hydrangea: { n: '이슬수국', d: 2, v: [0, 0, 3, 2, 0, 0], ic: 'water/flowers', crop: 'hydrangea', k: 'm', sd: 7, sp: 8, g: 20 },
  glowbead: { n: '빛구슬풀', d: 2, v: [0, 0, 6, 0, 0, 0], ic: 'water/glowing-artifact', crop: 'glowbead', k: 'd', sd: 7, sp: 5, g: 45 },
  pearl: { n: '진주조개', d: 2, v: [0, 0, 4, 1, 0, 0], ic: 'water/oyster-pearl', g: 16 },
  clay: { n: '젖은 점토', d: 2, v: [0, 0, 3, 0, 2, 0], ic: 'water/powder', g: 30 },
  scale: { n: '수정 비늘', d: 2, v: [0, 0, 8, 0, 0, 0], ic: 'water/fish-scales', g: 90, rift: 1 },
  // 식물
  wheat: { n: '이삭밀', d: 3, v: [0, 0, 1, 3, 0, 0], ic: 'earth/wheat', crop: 'wheat', k: 'b', sd: 4, sp: 10, g: 12, col: DIRS[4].c },
  succulent: { n: '겹잎다육', d: 3, v: [0, 0, 0, 6, 0, 0], ic: 'plant/cactus', crop: 'succulent', k: 'd', sd: 4, sp: 9, g: 45 },
  bamboo: { n: '마디죽순', d: 3, v: [0, 0, 0, 3, 2, 0], ic: 'plant/bamboo', crop: 'bamboo', k: 'm', sd: 1, sp: 2, g: 20 },
  moss: { n: '이끼 뭉치', d: 3, v: [0, 0, 0, 4, 1, 0], ic: 'plant/herbs-bundle', g: 16 },
  sap: { n: '가시 진액', d: 3, v: [0, 0, 0, 3, 0, 2], ic: 'poison/thorny-vine', g: 30 },
  spore: { n: '포자 덩이', d: 3, v: [0, 0, 0, 8, 0, 0], ic: 'plant/mushrooms-cluster', g: 90, rift: 1 },
  // 대지
  turnip: { n: '돌순무', d: 4, v: [0, 0, 0, 1, 3, 0], ic: 'earth/beet', crop: 'turnip', k: 'b', sd: 2, sp: 3, g: 12 },
  gourd: { n: '바위박', d: 4, v: [0, 0, 0, 0, 3, 2], ic: 'earth/pumpkin', crop: 'gourd', k: 'm', sd: 2, sp: 8, g: 20 },
  vine: { n: '감김뿌리', d: 4, v: [0, 0, 0, 0, 6, 0], ic: 'earth/plant-roots', crop: 'vine', k: 'd', sd: 4, sp: 6, g: 45 },
  ore: { n: '광석 조각', d: 4, v: [0, 0, 0, 0, 4, 1], ic: 'earth/ore', g: 16 },
  ash: { n: '화산재', d: 4, v: [2, 0, 0, 0, 3, 0], ic: 'earth/volcano', g: 30 },
  carapace: { n: '갑각 조각', d: 4, v: [0, 0, 0, 0, 8, 0], ic: 'earth/turtle-shell', g: 90, rift: 1 },
  // 독
  shroom: { n: '얼룩버섯', d: 5, v: [0, 0, 0, 0, 1, 3], ic: 'poison/spotted-mushroom', crop: 'shroom', k: 'b', sd: 3, sp: 1, g: 12 },
  lantern: { n: '홀림초롱', d: 5, v: [2, 0, 0, 0, 0, 3], ic: 'poison/paper-lantern', crop: 'lantern', k: 'm', sd: 3, sp: 7, g: 20 },
  nightrose: { n: '밤장미', d: 5, v: [0, 0, 0, 0, 0, 6], ic: 'poison/rose', crop: 'nightrose', k: 'd', sd: 3, sp: 4, g: 45 },
  sting: { n: '전갈 꼬리', d: 5, v: [1, 0, 0, 0, 0, 4], ic: 'poison/scorpion-tail', g: 16 },
  mothdust: { n: '독나방 가루', d: 5, v: [0, 2, 0, 0, 0, 3], ic: 'poison/butterfly', g: 30 },
  venom: { n: '독샘', d: 5, v: [0, 0, 0, 0, 0, 8], ic: 'poison/fangs', g: 90, rift: 1 },
  // 황금순: 솥에 넣으면 마주 보는 방향끼리 깎이지 않는다. 씨앗은 칩으로만 산다(아직 얻는 곳이 없다)
  gold: { n: '황금순', d: 4, v: [0, 0, 0, 0, 0, 0], ic: 'misc/sprout', crop: 'gold', k: 'g', sd: 8, sp: 9, nocut: 1, col: '#ffd978' }
};
// 예전 저장에 남은 이름을 새 이름으로 바꾼다
const OLDID = { puff: 'lavender', pleaf: 'vine', eroot: 'turnip', fern: 'moss' };
// 방향 선 아이콘 (Lucide, ISC)
const DVEC = {fire: '<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>', wind: '<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>', water: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7"/>', plant: '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>', earth: '<path d="m8 3 4 8 5-5 5 15H2z"/>', poison: '<path d="m12.5 17-.5-1-.5 1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>'};
const TIER = ['', '하급', '중급', '상급', '최상급'];
const TH = [3, 6, 10, 15];           // 등급 문턱
const BASE = [0, 20, 60, 160, 400];  // 등급별 기준 값
// 포션 병(임시 배치): 줄 = 종류(1 한 방향, 3 두 방향 조합, 4 세 방향 조합), 칸 = 등급(하·중·상). 최상급 b21, 극 b22, 만능·엘릭서 b23
const BOTTLE = [11, 12, 13, 21, 22, 23, 31, 32, 33, 41, 42, 43].map(n => 'b' + n);
const PAIRS = ['01', '12', '23', '34', '45', '05', '02', '13', '24', '35', '04', '15'];
// 극(OPP, 성장: 극): 마주 보는 두 방향이 함께 맨 위 문턱(최상급)을 넘어야 나온다. 등급이 따로 없다. 삼각(TRI): 한 칸씩 건너뛴 세 방향이 모두 중급 문턱을 넘는다. 등급은 가장 낮은 방향을 따른다
// 솥은 극 > 삼각 > 두 방향 > 단일 순으로 본다(2026-12-07)
const OPP = ['03', '14', '25'], TRI = ['024', '135'];
const COMBO = {   // [이름, 설명]. 설명은 여느 물건 설명처럼만 적는다. 정확한 쓰임은 마셔 보거나 뿌려 보고 찾는다(2026-12-11 개편)
  '01': ['투지', '투지를 끌어올리는 포션.'],
  '12': ['마력 회복', '마력을 회복시키는 포션.'],
  '23': ['생장', '식물을 빨리 자라게 하는 포션.'],
  '34': ['지력', '땅의 힘을 끌어올리는 포션.'],
  '45': ['내성', '독을 견디게 해 주는 포션.'],
  '05': ['폭발', '충격을 받으면 터지는 포션.'],
  '15': ['매혹', '사람을 홀리는 향이 나는 포션.'],
  '02': ['개안', '보이지 않던 것이 보이게 만드는 포션.'],
  '13': ['회상', '지난 기억을 떠올리게 하는 포션.'],
  '24': ['결실', '열매를 맺게 돕는 포션.'],
  '35': ['변이', '생물의 성질을 뒤바꾸는 포션.'],
  '04': ['투시', '가려진 것 너머를 비춰 보는 포션.'],
  '024': ['단련', '몸과 마력을 함께 단련시키는 포션.'],
  '135': ['행운', '운이 따르게 하는 포션.'],
  '03': ['전투 극', '한계를 넘어서게 하는 포션.'], '14': ['기술 극', '한계를 넘어서게 하는 포션.'], '25': ['마력 극', '한계를 넘어서게 하는 포션.']   // 성장: 극
};
COMBO.all = ['만능', '어디에나 듣는 포션.'];   // 여섯 방향이 전부 같은 등급일 때. 전부 최상급이면 엘릭서(효과는 아직 없다)
const GAIN = [0, 1, 2, 4, 7];        // 성장 계열이 올려 주는 양
const MPBACK = [0, 10, 20, 35, 60], MPBACKR = [0, .1, .2, .3, .5];  // 마력 회복량: 고정량과 통의 비율 가운데 큰 쪽
const COST = { brew: 6, scan: 3 };
// 수련(6구역 각원 수련실): 한 번에 마력량의 rate 만큼(적어도 min) 마력을 쓰고 gain 만큼 오른다. 마력이 바닥나면 다른 일처럼 절반·4분의 1·10분의 1. 투지 포션은 등급만큼 더 얹는다. 숫자는 임시
const TRAIN = { body: { n: '신체 수련', stat: 'cp', label: '전투력', gain: 1 }, mana: { n: '마력 수련', stat: 'max', label: '마력량', gain: 1 }, rate: .2, min: 6, zeal: [0, .25, .5, 1, 1.5], from: 60, per: 30, add: .5 };   // 오르는 양: 그 능력치가 from부터 per마다 add씩 는다(60에 1.5, 90에 2. 사용자 확정 2026-12-10)
const trainGain = t => t.gain + TRAIN.add * Math.max(0, Math.floor((S[t.stat] - TRAIN.from) / TRAIN.per) + 1);
// 포션 개편(2026-12-11). 숫자는 Claude 안
const HALF = .5;                       // 조합은 낮은 쪽이 높은 쪽의 절반 이상일 때만 붙는다(두 방향·삼각)
const EYEN = [0, 1, 2, 4, 99];         // 개안: 그날 처음 살핀 몇 사람까지 상태가 뜨는지
const FRUITP = [0, .25, .5, .75, 1];   // 결실: 거둔 칸마다 씨앗이 같이 나올 확률
const MUTK = [[], ['b'], ['b', 'm'], ['b', 'm', 'd'], ['b', 'm', 'd']];   // 변이: 등급마다 듣는 작물 종류(일반 / 섞인 것 / 진한 것). 황금순에는 안 듣는다
const SEET = 4;                        // 투시: 최상급만 듣는다(사용자, 2026-12-12). 듣는 날에는 엎은 패가 전부 비친다
const LUCKG = [0, 0, .2, .35, .5];     // 행운: 그날 팔린 것에 붙는 웃돈(삼각이라 하급이 없다)
const CHARMX = 2;                      // 매혹: 기준 값의 이 배수까지는 반드시 팔린다
const HAIRN = 5;                       // 폭발: 그날 바뀌는 머리 가짓수(assets/jinwi/hair1~5.png)
const XGROW = .05;   // 성장: 극 한 병이 올리는 비율(고정. 사용자 확정 2026-12-10)
// 수련 미니게임(2026-12-07. 숫자는 전부 임시. 사용자가 해 보면서 맞춘다). 결과는 잘함 1 / 어중간 .5 / 망침 0. 한 판은 10초 안
// k: 어느 수련인지. good·ok: 잘함·어중간의 문턱(게임마다 재는 것이 다르다)
const MINI = {
  bag: { n: '샌드백', k: 'body', cnt: 3, per: 1500, fast: .88, hit: .22, near: .5, wait: 2800, good: 2.5, ok: 1.5 },          // 세 번. 한 번 흔들리는 시간(ms), 칠 때마다 빨라지는 배수, 가운데·언저리 폭(반쪽 폭에 대한 비율), 기다려 주는 시간. 점수는 가운데 1·언저리 .5 의 합
  dummy: { n: '허수아비', k: 'body', cnt: 8, lim: 850, gap: 130, good: 7, ok: 4 },                                             // 여덟 번. 하나에 주는 시간, 사이 쉼. 문턱은 맞힌 개수
  target: { n: '과녁', k: 'body', cnt: 3, px: 2400, py: 1600, fast: 1.15, hit: 9, near: 18, wait: 2900, good: 2.5, ok: 1.5 },   // 세 발. 가로·세로로 한 번 오가는 시간(3:2 라서 가로 한 번마다 한가운데를 지난다), 쏠 때마다 빨라지는 배수, 가운데·언저리 반지름(칸)
  seq: { n: '수정 받침', k: 'mana', len: 5, grow: [], on: 380, off: 140, per: 900, max: 5500, good: 1, ok: .5 },     // 길이(늘 다섯. grow 는 비워 둔다: 다른 수련이 안 어려워지는데 이것만 길어지지 않게), 켜진·꺼진 시간, 누르는 데 주는 시간(개당, 최대). 문턱은 맞힌 비율
  pair: { n: '각인판', k: 'mana', pairs: 4, show: 1500, lim: 7500, good: 1, ok: 3 },                                           // 네 쌍. 보여 주는 시간, 맞추는 시간. 문턱은 틀린 횟수(이하)
  hold: { n: '수정구', k: 'mana', dur: 7000, zone: .3, push: 2.4, pull: 4.2, drag: 1.6, good: .7, ok: .4 }                      // 버티는 시간, 가운데 폭, 밀리는 힘, 당기는 힘, 감쇠. 문턱은 가운데에 머문 비율
};
const SEED = 3;   // 씨앗 한 알 값
const YIELD = 3;  // 한 칸에서 나는 기본 개수
const UPS = [
  { k: 'p8', n: '밭 20칸', g: 150 },
  { k: 'p12', n: '밭 30칸', g: 600, need: 'p8' },
  { k: 'p40', n: '밭 40칸', g: 2000, need: 'p12' },
  { k: 'multi', n: '한 번에 심고 물주기', g: 200 },
  { k: 'water', n: '물주기 자동', g: 500, need: 'multi' },
  { k: 'harv', n: '수확 자동', g: 800, need: 'water' },
  { k: 'plant', n: '심기 자동', g: 1200, need: 'harv' },
  { k: 's3', n: '솥 3칸', g: 500 },
  { k: 's4', n: '솥 4칸', g: 2500, need: 's3' }
];
// 밭 40칸: 다섯 칸짜리 두 줄 두둑 넷. 두둑 사이는 한 칸 길. 열 칸씩 풀린다
const PLOTS = [];
[[4, 3], [4, 6], [10, 3], [10, 6]].forEach(([bx, by]) => { for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) PLOTS.push([bx + c, by + r]); });
const NICKS = ['새벽반D급', '포션없인못살아', '균열퇴근러', '10구역주민', '연합구함', '서포터지망', '물약수집가', '야시장단골'];
// ---------- 요리 (목록은 js/dishes.js, tools/dishes.py 가 만든다). 값은 전부 임시
// 9구역 야시장 좌판 값. 참치와 송로는 칩으로만 사서 좌판에 없다(여기 값은 요리 값 셈에만 쓴다)
// 곽상길 농자재상에서 파는 식재료(2026-12-07, 사용자: 식물성 원재료는 야시장 말고 여기서). 나머지는 야시장 식재료 좌판
const FARMSELL = ['rice', 'potato', 'tomato', 'strawberry', 'lemon', 'greens'];
const CARTSELL = ['noodle', 'bread', 'tofu'], WITCHFOOD = ['oil', 'sugar', 'choco'];   // 야시장 먹거리 포장마차 / 마녀 가게 재료 칸(늘 판다). 남은 다섯(고기·생선·해산물·달걀·우유)이 식재료 좌판
const FOODG = { meat: 14, fish: 10, seafood: 14, egg: 4, rice: 4, potato: 4, milk: 5, sugar: 4, tofu: 5, noodle: 5, bread: 5, oil: 4, tomato: 6, choco: 10, strawberry: 10, lemon: 8, greens: 5, tuna: 60, truffle: 60 };
const COOK = { slot: 3, fail: .25, skcut: .02, floor: .2, markup: 1.15, plus: 2, burnt: 1, mix: 5, plain: 8 };  // 재료 하나에 실패 25%. 기술력 1마다 2%씩 덜고, 원래의 5분의 1 밑으로는 안 내려간다
// 틀 요리(2026-12-10, 사용자 확정). 이름 붙은 요리는 아니지만 갈래가 맞는 조합은 잡탕 대신 이것이 나온다. 도감에 안 오르고, 누구에게나 그저 그런 선물이다. 이름·갈래·값은 임시
const PLAIN = {
  'g-bowl': { n: '평범한 덮밥', ic: 'food/bowl-of-rice', d: '밥에 이것저것 얹은 것' }, 'g-sand': { n: '평범한 빵 요리', ic: 'food/bread-slice', d: '빵에 이것저것 곁들인 것' },
  'g-stir': { n: '평범한 볶음요리', ic: 'food/wok', d: '이것저것 넣고 볶은 것' }, 'g-fry': { n: '평범한 튀김', ic: 'food/fried-fish', d: '기름에 튀긴 것' },
  'g-stew': { n: '평범한 크림 요리', ic: 'food/soup', d: '우유를 붓고 끓인 것' }, 'g-salad': { n: '평범한 채소 요리', ic: 'food/cabbage', d: '채소를 손질해 섞은 것', like: ['sion'], hate: ['sosia'] },   // 시온은 채소 요리면 다 좋아한다(사용자). 소시아는 생채소를 싫어한다
  'g-sweet': { n: '평범한 간식', ic: 'food/cookie', d: '달게 만든 것' }
};
Object.keys(PLAIN).forEach(k => { PLAIN[k].k = k; PLAIN[k].c = '#b8b2a2'; });
const PLOLD = { 'g-noodle': 'g-stir', 'g-potato': 'g-stir' };   // 2026-12-10에 잠깐 있던 틀. 저장에 남은 것은 볶음요리로 바꾼다
const PLK = { base: ['rice', 'bread', 'noodle', 'potato'], prot: ['meat', 'fish', 'seafood', 'egg', 'tofu', 'tuna'], veg: ['tomato', 'greens', 'turnip', 'gourd', 'bamboo', 'cloud', 'fberry', 'truffle', 'wheat'],
  sweet: ['sugar', 'choco', 'strawberry'], bake: ['milk', 'lemon', 'bread', 'egg', 'wheat'] };
// 그 재료들이 어느 틀에 드는지(없으면 null → 잡탕). 얼룩버섯이 끼거나, 단것과 짠것이 섞이거나, 밑재료끼리만이면 틀이 없다
function plainOf(ids) {
  const u = [...new Set(ids)], has = L => u.some(x => L.includes(x)), all = L => u.every(x => L.includes(x)); if (u.length < 2 || u.includes('shroom')) return null;
  if (has(PLK.sweet)) return all(PLK.sweet.concat(PLK.bake)) ? 'g-sweet' : null;
  const core = has(PLK.prot) || has(PLK.veg), oil = u.includes('oil');
  if (has(PLK.base)) return !(core || oil) ? null : u.includes('rice') ? 'g-bowl' : u.includes('noodle') || u.includes('potato') ? 'g-stir' : 'g-sand';   // 쌀 > 면·감자 > 빵
  if (!core) return null;
  return oil ? 'g-fry' : u.includes('milk') ? 'g-stew' : has(PLK.prot) ? 'g-stir' : 'g-salad';
}
// ---------- 호감과 선물 (기획 「호감이 오르는 양」). 취향표는 js/tastes.js
const AFF = { main: 120, sub: 60, talk: 2, ask: 4, req: 4, gift: { '*': 10, h: 4, '-': 2, x: 0 }, potion: [0, 2, 2, 4, 6], gate90: 90, gate60: 60 };
// 관상 아티팩트: 지도윤의 세공점(10 상점가). per d 하루 1개, w 주 1개. 값은 임시
const ARTS = {
  pin: { n: '진주 귀걸이', aff: 2, g: 200, per: 'd', ic: 'art/pearl-earring', c: '#f2f2e6', d: '어두운 데서 달빛처럼 은은하게 빛난다' },
  pendant: { n: '자수정 펜던트', aff: 4, g: 500, per: 'd', ic: 'art/gem-pendant', c: '#d6a4ff', d: '돌 속에 안개가 고인다' },
  brooch: { n: '묘안석 브로치', aff: 6, g: 1000, per: 'd', ic: 'art/fire-gem', c: '#ffd978', d: '빛줄이 보는 사람을 따라온다' },
  ring: { n: '금강석 반지', aff: 10, g: 3000, per: 'w', ic: 'art/diamond-ring', c: '#bfe6ff', d: '빛을 받으면 둘레에 작은 무지개가 뜬다' }
};
// 가게가 쉬는 요일 (0 월 ~ 6 일)
const WITCHDAY = [0, 1, 2, 0, 1, , 2];   // 마녀 재료 요일 묶음. 월·목 불·바람 / 화·금 물·식물 / 수·일 대지·독(토요일은 쉰다). 어느 짝이 어느 요일인지는 임시
const REST = { vulcan: 5, witch: 5, doyun: 6, gwak: 6, banji: 1, humming: 2 };
// 마녀의 포션 가게: 포션은 기준 값의 sell 배에 팔고, 내 포션은 buy 배에 그 자리에서 사 준다. 값은 임시
const WITCH = { sell: 2.5, buy: .5 };
// ---------- 칩과 도박 (기획 「칩」「도박」). 값은 임시
// 상태 칸(2026-12-07): p 하루에 상태가 뜰 확률, half 상태가 보이는 마력량 = 등급 문턱의 몇 배, aff 맞는 포션을 줬을 때 오르는 호감(확정 10), ask 메인의 첫 대화에 선택지가 뜰 확률. aff 말고는 임시
const AID = { under: 10, g: 100 };   // 신입 지원금(확정, 2026-12-07): 골드가 이 값 이하일 때 관리청 창구에서 한 번만 준다
const STATE = { p: .14, half: .5, aff: 10, ask: .35, alias: 150 };   // alias: 박다니엘의 이름이 ???(박다니엘)로 바뀌어 보이는 마력량(사용자 확정 2026-12-10)
// 전당포(2026-12-07, 숫자는 임시): 사 주는 값은 가게 값의 buy 배(장신구는 art 배), 값이 없는 균열 재료는 rf 표. 그날 걸리는 물건은 n 개, 가게 값의 sale 배. 진한 씨앗 seed, 백색급 재료 w, 삼각 재료 t
const PAWN = { buy: .4, art: .5, rf: { w: 5, t: 50, o: 120 }, n: 2, sale: .7, seed: 40, w: 14, t: 130 };
const CHIP = { buy: 10, sell: 20 };   // 1골드에 칩 10개, 칩 20개에 1골드
// 경품 진열대: 칩으로만 산다. per d 하루 1개
const PRIZES = [
  { k: 'gold', n: '황금순 씨앗', c: 2000, per: 'd', to: 'seed' },
  { k: 'tuna', n: '묵린만 참치', c: 600, to: 'food' },
  { k: 'truffle', n: '검은 송로', c: 600, to: 'food' },
  { k: 'suit', n: '관리청 지급 방호복', c: 100000, to: 'gear', per: 'once' }
];
// 슬롯: [무늬, 확률, 배수(돌려받는 총액)]. 나머지는 꽝. 기대값 96%(당첨 15.4%)
const SLOT = { sym: { bell: ['slot/ringing-bell', '#ffd978'], star: ['slot/round-star', '#9cd0ff'], seven: [null, '#ff6a5a'], bar: ['slot/gold-bar', '#ffb347'], cherry: ['slot/cherry', '#ff8fb0'] },
  win: [['bell', .10, 3], ['star', .046, 8], ['seven', .0075, 30], ['bar', .0007, 100]] };
// 블랙잭: 스플릿 없음. 딜러는 17에서 멈춘다. 받는 총액의 배수. 21(세 장 넘게, 두 배로 만든 것도)은 그 자리에서 이긴다. 비기면 판돈을 돌려받는다. 평소 98.4%
const BJ = { bj: 2, win: 2, push: 1, sur: .5, stand: 17 };
// 얼리 골드 개편(사용자, 2026-12-12). 평소 환수는 95~100%. 투시(최상급)는 카드 탁자와 골드 빙고의 엎은 패를 비추고, 행운(중·상·최상)은 슬롯·미니 룰렛·셧 더 박스에서 빗나간 결과를 안에서 한 번 더 뽑는다(화면에는 안 보인다)
// 미니 룰렛: 0~12 열세 칸. 홀짝 2배, 숫자 12배, 0이 나오면 진 판돈의 절반을 돌려받는다(96.2%)
const ROUL = { ring: [0, 7, 2, 11, 4, 9, 6, 1, 12, 5, 10, 3, 8], eo: 2, num: 12, zero: .5 };
// 카지노 워: 한 장씩 받아 높은 쪽이 이긴다(A가 가장 높다). 내 패를 보고 승부(2배) / 포기(40% 환급). 무승부는 판돈만큼 더 걸고 승부하는 것으로, 같은 숫자면 그 몫이 6배. 평소 98%
const WAR = { win: 2, fold: .4, tie: 6 };
// 골드 빙고: 내 판은 1~9 고정. 아홉 숫자 가운데 다섯 장이 엎어져 깔리고 네 장을 뒤집는다. 한 줄 1.5배, 골드 넘버만 1배, 골드 넘버가 든 한 줄 2.5배. 평소 97.4%
const GBINGO = { line: 1.5, gold: 1, both: 2.5, deal: 5, flip: 4 };
// 셧 더 박스: 마방진 판. 주사위 둘의 합만큼 열린 숫자를 덮고, 두 번 안에 한 줄이면 2.2배. 평소 97.6%
const SHUT = { pay: 2.2, rolls: 2, sq: [2, 7, 6, 9, 5, 1, 4, 3, 8] };
// 행운: 빗나갔을 때 다시 뽑을 확률. 칸은 행운 등급(0 없음, 2 중급, 3 상급, 4 최상급). 환수가 105 / 110 / 120%가 되게 맞춘 값
const LUCKP = { slot: [0, 0, .107, .18, .29], eo: [0, 0, .17, .27, .46], num: [0, 0, .10, .16, .27], shut: [0, 0, .2, .34, .62] };
// 퇴장: 게임마다 연달아 이 횟수면 그날은 나가야 한다. 홀짝과 셧 더 박스는 안 센다
const JPN = { slot: 5, bj: 3, rl: 2, war: 10, gb: 6 };


// 상태창: 사람마다 [문턱 열쇠, 등급, 능력] (「인물」 문서 그대로). 칸이 열리는 마력량 문턱은 등급으로 정한다(STATG, 임시). 능력 칸은 등급 칸의 1.5배
// 이 게임에서만 등급을 낮춘 사람(공식 설정 아님): 허자운 B, 연보레·시온 C, 헌터 아카샤 D. 마력량이 오를 때마다 열리는 칸이 고르게 있게 하려는 것
// X 는 지금은 못 여는 칸(테오도르는 각성을 숨기고 있다). 능력이 빈 사람은 능력 칸이 안 열린다(지도윤: 문서에 능력이 없다)
// 소속(「인물」 문서 그대로. 프리랜서와 빌런은 무소속). 이름이 보이면 같이 보인다
const STATORG = { daniel: '각연', juhwan: '각연', juho: '각연', sosia: '관리청', sion: '관리청', ain: '관리청', jaun: '구월', noah: 'LR', bore: '새천', akasha: '아카샤',
  geiz: '무소속', theo: '무소속', zen: '무소속', enjeo: '무소속', vulcan: '대연', doyun: '대연', gwak: '대연', witch: '무소속', banji: '묵린상회', humming: '무소속',
  unha: '관리청', siyeol: '관리청', hornet: '관리청', papili: '관리청', seol: '관리청', munhyuk: '각원', hakyung: '각원', maro: '각원', sihan: '각원', horan: '각원', junhyung: '각원', hwan: '각원', lvlong: '각원', garam: '각원', yeonho: '각원', haris: '각원', capri: '각원', sol: '각원', bernard: '묵린상회', hoeju: '묵린상회', satya: '아카샤', mitra: '아카샤', narada: '아카샤', jinha: '사계절', pungwol: '사계절', wicheon: '계일', gakyul: '계일', kan: '계일', gyeolok: '교도소', kenji: '교도소', eagle: '무소속', magpie: '무소속', kingfisher: '무소속', baekju: '단비', heukya: '단비', pino: '무소속', uyeon: '무소속' };
// 나이(「인물」 문서 그대로. 엔저는 끝까지 안 열린다. 없는 사람은 칸을 안 띄운다)
const STATAGE = { daniel: 51, geiz: 23, sosia: 21, jaun: 31, juhwan: 48, akasha: 36, noah: 26, sion: 30, ain: 31, juho: 27, theo: 23, bore: 24, zen: 28, vulcan: 22, doyun: 28, gwak: 36, humming: 31,
  munhyuk: 38, bernard: 39, unha: 23, siyeol: 29, hornet: 22, papili: 22, seol: 29, satya: 26, jinha: 25, pungwol: 35, wicheon: 36, gakyul: 34, kan: 21, hakyung: 64, sihan: 18, horan: 13, junhyung: 40, hwan: 17, lvlong: 17, garam: 16, yeonho: 19, haris: 15, capri: 18, maro: 32, sol: 17, eagle: 29, magpie: 34, kingfisher: 31, gyeolok: 55, kenji: 24, mitra: 44, narada: 29, baekju: 29, heukya: 29, pino: 23, uyeon: 52 };
const STATG = { '-': 0, F: 0, E: 0, D: 0, C: 40, B: 60, A: 90, S: 150, N: 300, X: Infinity };
const STAT = {
  daniel: ['N', 'N급', '공간 지배'], geiz: ['A', 'A급', '금강불괴'], sosia: ['D', 'D급 서포터(특수 서포터)', '외관 모방'], jaun: ['B', 'B급 서포터(특수 서포터)', '호감 증폭'],
  juhwan: ['B', 'B급 서포터(공작사)', '사이코메트리'], akasha: ['D', 'D급', '불러오기'], noah: ['A', 'A급', '중력 지배'], sion: ['C', 'C급 서포터(치유사)', '힐러'],
  ain: ['S', 'S급', '공간 절단'], juho: ['S', 'S급', '염동력'], theo: ['X', '', ''], bore: ['C', 'C급 서포터(결계사)', '영매사'], zen: ['B', 'B급', '독술사'], enjeo: ['N', 'N급', '소멸'],
  vulcan: ['C', 'C급 서포터(공작사)', '슬로우'], doyun: ['C', 'C급', ''], witch: ['E', 'E급 서포터(연금술사)', '재료에 담긴 마력량을 안다'], gwak: ['-', '비각성', '없음'], banji: ['F', 'F급', '없음'], humming: ['-', '비각성', '없음'],
  // 조연(「인물」 문서 그대로. 등급이 문서에 없는 사람은 등급 칸에 줄만 긋는다)
  unha: ['-', '–', ''], munhyuk: ['A', 'A급(은퇴)', '마력 억제장'], bernard: ['B', 'B급', '차음'], siyeol: ['A', 'A급', '마력 사슬'], hornet: ['A', 'A급', '마력 주입'], papili: ['A', 'A급', '마력 흡수'],
  seol: ['B', 'B급 서포터(탐지사)', '기척 감지'], satya: ['C', 'C급 서포터(특수 서포터)', '진위 판별'], jinha: ['B', 'B급', '온도 변환'], pungwol: ['A', 'A급', '바람'],
  wicheon: ['D', 'D급 서포터(특수 서포터)', '완전기억능력'], gakyul: ['B', 'B급', '의복 강화'], kan: ['B', 'B급 서포터(특수 서포터)', '비행 운반'], hakyung: ['A', 'A급(은퇴)', '마력 공명'],
  sihan: ['A', 'A급', '진동 조작'], horan: ['E', 'E급', '손에 든 물 한 잔 정도를 맑게 거른다'], junhyung: ['D', 'D급', '추적'], hwan: ['A', 'A급', '마력의 물질 구현'], lvlong: ['B', 'B급', '신체 변이'],
  garam: ['B', 'B급', '수호령 소환'], yeonho: ['A', 'A급', '마력을 가진 생명체를 소금 기둥으로 만든다'], haris: ['D', 'D급', '순간 가속'], capri: ['B', 'B급', '마력 찌꺼기를 빨아들여 쏘아낸다'],
  maro: ['B', 'B급(라이선스 반납)', '방향 감각'], sol: ['D', 'D급', '재료의 마력 숙성 속도를 조절한다'], eagle: ['A', 'A급', '관통'], magpie: ['-', '비각성', '없음'], kingfisher: ['B', 'B급 빌런(추정)', '그림자 사이를 이동한다'],
  gyeolok: ['B', 'B급 등록 각성자', '사물 각인'], kenji: ['B', 'B급', '결계 안 마력 침강'], mitra: ['B', 'B급 서포터(특수 서포터)', '계약'], hoeju: ['-', '–', ''], narada: ['E', 'E급 서포터(특수 서포터)', '마력 전언'],
  baekju: ['A', 'A급', '공간 정지'], heukya: ['A', 'A급', '사물 치환'],
  pino: ['-', '비각성', '없음'], uyeon: ['-', '비각성', '없음']   // 「인물」에 등급·능력이 없다. 비각성으로 뒀다(임시)
};

Object.assign(ITEMS, RIFTMAT);
// ---------- 13구역 만물상과 구역 장비 (2026-12-08. 구성은 확정, 숫자·내는 값·이름은 임시)
// 고유 재료: 방향 수치 대신 솥의 규칙을 건드린다(fx). erase 가장 낮은 방향을 지운다 / flip 가장 높은 방향을 맞은편으로 옮긴다 / haze 여섯 방향 전부 +1
const JUNKMAT = {
  erasedust: { n: '지우는 가루', d: 5, v: [0, 0, 0, 0, 0, 0], ic: 'junk/dust-cloud', col: '#c9d2e3', fx: 'erase', ds: '닿은 자리가 비어 버린다.' },
  flipshard: { n: '뒤집는 조각', d: 5, v: [0, 0, 0, 0, 0, 0], ic: 'junk/mirror-mirror', col: '#9fe0e6', fx: 'flip', ds: '비추면 반대로 보인다.' },
  hazegem: { n: '안개 결정', d: 5, v: [0, 0, 0, 0, 0, 0], ic: 'junk/crystal-growth', col: '#b9a8d6', fx: 'haze', ds: '13구역의 안개가 굳은 것.' }
};
Object.assign(ITEMS, JUNKMAT);
// scale 저울을 하루에 쓰는 횟수, top 저울이 값 높은 재료 몇 개 가운데서 둘을 뽑는지, o 마주 보는 균열 재료를 올렸을 때 치는 값
// box 상자에서 나오는 물건 값의 범위(넣은 값의 몇 배), rich·rare 이 값 이상을 넣으면 이 확률로 고유 재료, cheap 탄 요리·잡탕을 넣었을 때 나오는 식재료 값의 위쪽 한도
// req 의뢰 갱신 수수료, note 조리법이 다 열린 뒤 쪽지에서 나오는 골드, shelf 마켓 진열 칸을 늘릴 때 내는 장신구(차례대로)
const JUNK = { scale: 2, top: 6, o: 300, box: [.4, 1], rich: 60, rare: .08, cheap: 5, req: 10, reqmax: 5, note: 5, shelf: ['pin', 'pendant', 'brooch', 'ring'] };
// 물물교환 창구(유리 진열장). need: w 백색급 재료 / m 섞인 작물 / p 중급 이상 한 방향 포션, n 개
const JCASE = [
  { k: 'erasedust', need: 'w', n: 2 }, { k: 'flipshard', need: 'm', n: 3 }, { k: 'hazegem', need: 'p', n: 1 }, { k: 'detox', need: 'p', n: 2 }, { k: 'mscale', need: 'x', n: 3, once: 1, old: 'scale' }
];
const JNEED = { w: '백색급 재료', m: '섞인 작물', p: '중급 포션', x: '최상급 포션' };
const DETOX = { k: 'detox', n: '해독 환', fx: 'detox', ic: 'junk/pill', c: '#9be0b0', d: '몸에 밴 약기운을 씻어 낸다' };
// 구역 장비: 조건을 채우면 야시장 돗자리 좌판에 깔린다(조건은 main.js 의 ZCOND, 화면에 안 적는다). 1단계 수련·칩 / 2단계 만물상·허밍버드 / 3단계 벌컨·호감(중반에서 살짝 후반)
const ZGEAR = [
  { k: 'spoon', n: '서명 없는 계량 스푼', g: 2000, st: 'sk', v: 3, ic: 'gear/test-tubes', c: '#e8e2c8', d: '제작자 칸이 비어 있다' },   // 방주환 30 조건. 처음부터 깔려 있다
  { k: 'orb', n: '수련용 마력 구슬', g: 3500, st: 'max', v: 15, ic: 'gear/crystal-ball', c: '#9cd0ff', d: '각원 수련실에서 쓰다 흘러나온 것' },
  { k: 'dice', n: '황금 주사위', g: 3500, st: 'max', v: 15, ic: 'gear/perspective-dice-six', c: '#ffd978', d: '얼리 골드의 단골에게만 돈다는 물건' },
  { k: 'relic', n: '이름 없는 성유물', g: 8000, st: 'sk', v: 8, ic: 'gear/gem-chain', c: '#d6a4ff', d: '13구역에서 건너온 것. 쓰임새는 아무도 모른다' },
  { k: 'dagger', n: '출처 모를 단검', g: 8000, st: 'cp', v: 20, ic: 'gear/plain-dagger', c: '#b9c6dc', d: '레이븐 바에서 손을 탄 물건' },
  { k: 'glove', n: '벌컨제 연금 장갑', g: 18000, st: 'sk', v: 12, ic: 'gear/gloves', c: '#7fe0c8', d: '벌컨이 단골에게 준다고 만든 것이 어째선지 여기 있다' },
  { k: 'vest', n: '훈련용 보호 조끼', g: 5000, st: 'cp', v: 15, ic: 'gear/armor-vest', c: '#b9c6dc', d: '각원 적응반에서 쓰던 것이 흘러나왔다' },   // 관리청에서 옮겨 옴(2026-12-11). 균열을 몇 번 깨면 깔린다
  { k: 'plate', n: '특급 방호구', g: 200000, st: 'cp', v: 60, ic: 'gear/chest-armor', c: '#ffb347', d: '자색급 현장에서 쓰던 것. 어떻게 여기까지 왔는지는 아무도 모른다' },   // 관리청에서 옮겨 옴. 자색급을 한 번 깨면 깔린다
  { k: 'tubes', n: '검진실 눈금 시험관', g: 18000, st: 'sk', v: 12, ic: 'gear/test-tubes', c: '#bfe6ff', d: '관리청 검진실 비품. 폐기 딱지가 붙어 있다' }
];
const ZG = { train: 30, chip: 3000, junk: 20, hum: 4, hwin: 3, aff: 30, who: ['ain', 'sosia', 'sion'] };   // 뜨는 조건의 숫자(임시)
// 메인 호감 90 장비(2026-12-10, 사용자 확정). 90 스토리를 본 다음 날부터 처음 말을 걸면 두 줄을 하고 건넨다. 가방의 장비 칸에 들어간다. 대사는 사용자가 봤다
const G90 = {
  daniel: { k: 'g90tag', n: '연맹 시절 인식표', st: 'cp', v: 30, ic: 'gear/price-tag', c: '#b9c6dc', d: '박다니엘이 연맹 때 받은 것. 마력이 아직 남아 있다',
    say: ['왔냐. 지난번에 이름 얘기를 하다 보니 생각이 나서, 연맹 때 받은 인식표를 찾아봤다.', '나는 이제 쓸 일이 없는 물건인데, 마력이 아직 남아 있더군. 네가 가져가라.'] },
  geiz: { k: 'g90part', n: '고장 난 변조기 부품', st: 'max', v: 40, ic: 'gear/circuitry', c: '#8fd0ff', d: '가이츠의 변조기에서 뜯어낸 것. 마력이 고여 있다',
    say: ['진위! 저번에 지직거리던 변조기 있잖아, 그거 결국 통째로 바꿨어!', '고장 난 데를 뜯어 봤더니 이 부품에 마력이 잔뜩 고여 있더라고. 나는 쓸 줄 모르니까 네가 가져가!'] },
  sosia: { k: 'g90badge', n: '관리청 협조자 배지', st: 'cp', v: 30, ic: 'gear/police-badge', c: '#7d9bd6', d: '소시아가 신청해서 받아 준 것',
    say: ['진위 님! 저번에 축하를 제대로 못 해 드렸잖아요. 그게 계속 마음에 걸렸거든요.', '그래서 협조자 배지를 신청해 놨는데, 오늘 나왔어요! 현장에서 달고 계시면 도움이 될 거예요. 받아 주세요!'] },
  jaun: { k: 'g90pip', n: '구월 서포터용 피펫', st: 'sk', v: 15, ic: 'gear/eyedropper', c: '#7fe0c8', d: '구월에서 서포터에게 나눠 주는 것',
    say: ['진위 씨. 저번에는 제 얘기만 길게 했죠. 들어 주셔서 고마웠어요.', '구월에서 서포터한테 나눠 주는 피펫인데요, 저는 포션을 만들 일이 없어서 그대로 두고 있었거든요. 진위 씨가 쓰시면 좋을 것 같아요.'] }
};
const GEAR = k => GOV.find(o => o.k === k) || ZGEAR.find(o => o.k === k) || XGEAR.find(o => o.k === k) || Object.values(G90).find(o => o.k === k) || (k === 'detox' ? DETOX : null);

// ---------- 토벌 (2026-12-07. 숫자는 전부 임시)
// 색마다: 전투력 문턱, 약의 요구 등급, 드는 마력, 그 색에 부를 수 있는 동행 등급, 오르는 전투력, 실적
const HUNT = {
  potsay: [['포션 덕분에 아무도 다치지 않았다.', '약간이나마 포션 덕을 봤다.', '이 포션들은 별로 쓸모가 없었다.'], ['포션 덕분에 빠져나올 시간을 벌었다.', '포션 하나를 잘못 가져왔다.', '포션을 잘못 가져왔다.']],   // 포션을 가져간 토벌의 결과 한 줄: [성공, 실패] × [둘 다 맞음, 하나 맞음, 안 맞음]
  potweak: ['포션 하나는 너무 약해서 듣지 않았다.', '포션이 너무 약해서 듣지 않았다.'],   // 종류는 맞는데 등급이 모자란 포션이 있었을 때(2026-12-10, 문장은 임시): [다른 하나는 맞음, 맞은 것 없음]. 성공·실패 같은 문장
  colors: ['청', '녹', '황', '적', '자'],
  청: { cp: 5, tier: 1, mp: 10, g: 'D', up: .5, rate: 10 }, 녹: { cp: 15, tier: 2, mp: 20, g: 'C', up: 1, rate: 30 }, 황: { cp: 35, tier: 3, mp: 40, g: 'B', up: 1.5, rate: 100 },
  적: { cp: 70, tier: 4, mp: 70, g: 'A', up: 2, rate: 300 }, 자: { cp: 120, tier: 4, mp: 110, g: 'S', up: 3, rate: 1000 },
  own: .6, far: .5,   // 뜨는 색: 제 전투력에 맞는 색(권장 단계가 되는 가장 높은 색)이 own, 나머지는 한 칸 멀어질 때마다 far 배로 나눠 갖는다. 미달인 균열은 하루에 하나까지만 뜬다
  step: [1.3, 1.6], p: [.6, .75, .9], word: ['위험', '권장', '수월'], potion: .1,   // 문턱의 몇 배부터 권장·수월인지, 단계별 성공 확률, 약 하나를 맞추면 오르는 확률
  aff: { m: 30, s: 20 }, cpAdd: { D: 4, C: 10, B: 25, A: 50, S: 90 }, affUp: 3   // 동행: 필요한 호감(메인, 서브), 전투 갈래가 보태는 전투력, 다녀오면 오르는 호감
};
const GRANK = { '-': 0, F: 0, E: 1, D: 2, C: 3, B: 4, A: 5, S: 6, N: 7, X: 9 };
const COMP = { fight: ['sosia', 'bore', 'zen', 'noah', 'ain'], gather: ['akasha', 'sion', 'juhwan', 'jaun', 'geiz', 'juho'] };   // 동행 갈래: 전투력 보조 / 채집량 상승
// 사정: [문장, 답]. 답은 m0~m5(한 방향 포션: 불 공격, 바람 감각, 물 치유, 식물 생장, 대지 방어, 독 환혹) 또는 조합 번호. 답은 하나, 문장은 여럿
const SIT = {
  rift: [['이 균열에는 독 안개가 깔려 있어.', '45'], ['안쪽 공기가 탁해. 오래 마시면 쓰러질 거야.', '45'], ['이 개체는 폭발에 약하다더군.', '05'], ['껍질이 단단해. 안에서 터뜨려야 해.', '05'],
    ['알려진 게 적어. 약점을 빠르게 파악해야 해.', 'm1'], ['발이 빠른 놈이야. 눈이 따라가야 해.', 'm1'], ['균열 입구에서부터 냉기가 느껴져.', 'm4'], ['안에서 돌이 쏟아진다는 보고가 있어.', 'm4'],
    ['수가 너무 많아. 따돌릴 수단이 필요해.', 'm5'], ['무리를 지어 다녀. 흩어 놓아야 해.', 'm5'], ['안이 넓어서 오래 걸릴 거야.', 'm3'], ['며칠은 안에서 버텨야 할지도 몰라.', 'm3']],
  team: [['방어를 담당할 전위가 부족해.', 'm4'], ['앞에 설 사람이 없어.', 'm4'], ['공략대에 치유사가 없어서 곤란해.', 'm2'], ['치료 맡던 사람이 빠졌어.', 'm2'],
    ['토벌대 구성을 보니 공격력이 부족할 것 같네.', 'm0'], ['마무리를 지을 한 방이 없어.', 'm0'], ['마력이 부족할지도 모르겠어.', '12'], ['다들 연일 출동이라 마력이 바닥이야.', '12'],
    ['신입이 많아서 다들 얼어 있어.', '01'], ['사기가 영 안 올라.', '01'], ['다들 지쳐 있어.', 'm3']]
};
const MOBS = ['hydra', 'direwolf', 'evil-bat', 'scorpion', 'octopus', 'masked-spider', 'sea-dragon', 'lizardman', 'crab', 'jellyfish', 'worm-mouth', 'toad-teeth'];   // 실루엣으로만 쓴다. 이름과 속성은 없다

// ---------- 승급 (2026-12-07. 실적 문턱과 납품 내용은 임시). 실적이 문턱을 넘으면 관리청 로비 창구에 승급 납품이 뜬다. 보상 없이 가져가고 등급이 오른다
// 납품 칸: t 그 등급 이상의 포션(방향 무관) / c 그 조합(ct 등급 이상) / in 그 조합들 가운데 하나 / g 같은 g 칸끼리는 그 값(m 방향, c 조합)이 겹치면 안 된다
// 관리청 상점(창구의 구매 칸). r: 살 수 있는 등급(RANKS 번호). 한 번 사면 품절. 사면 가방의 장비 칸에 들어가고, 쓰면 그 능력치가 영구로 오르고 사라진다
// 팔찌의 2000골드·마력량 10만 사용자가 정했다. 나머지 이름·값은 Claude가 정한 임시 값(값은 그 등급에서 진열 다섯 칸을 스무날쯤 판 벌이). 오르는 양은 2026-12-10에 올렸다(그 시기에 수련만 한 일주일어치쯤. 사용자가 보고 넣으라고 함)
// 2026-12-11: 관리청 것은 전부 마력량으로 바꿨다(사용자). 토벌 → 실적 → 승급 → 마력 장비로 통이 커지게. 찾기 쉬운 목검만 남기고, 조끼·방호복·계량기·방호구는 좌판·얼리 골드·만물상으로 옮겼다
const GOV = [
  { k: 'band', n: '보급형 마력 띠', r: 0, g: 2000, st: 'max', v: 10, ic: 'gear/bracer', c: '#8fd0ff', d: '신입에게 권하는 관리청 보급품' },
  { k: 'wsword', n: '각원 적응반 목검', r: 0, g: 800, st: 'cp', v: 5, ic: 'gear/gladius', c: '#c9a06a', d: '각원 적응반에서 처음 쥐여 주는 것' },   // 청색 문턱을 돈으로 넘는 길
  { k: 'armband', n: '훈련용 축전 완장', r: 1, g: 5000, st: 'max', v: 15, ic: 'gear/arm-bandage', c: '#9cc0ff', d: '각원 훈련생이 차는 것과 같은 물건' },
  { k: 'belt', n: '관리청 지급 축전 벨트', r: 2, g: 12000, st: 'max', v: 25, ic: 'gear/belt-buckles', c: '#7d9bd6', d: '라이선스가 있어야 살 수 있다' },
  { k: 'mring', n: '정밀 축전 반지', r: 3, g: 30000, st: 'max', v: 40, ic: 'gear/ring', c: '#ffd978', d: '작아도 마력이 꽤 들어간다' },
  { k: 'cuff', n: '고농도 축전 팔찌', r: 4, g: 80000, st: 'max', v: 60, ic: 'gear/bracers', c: '#d6a4ff', d: '상급 헌터용. 마력을 따로 담아 둔다' },
  { k: 'mneck', n: '특급 축전 목걸이', r: 5, g: 200000, st: 'max', v: 100, ic: 'gear/double-necklace', c: '#ffb347', d: '자색급 현장에 들어가는 사람에게만 판다' }
];
// 관리청에서 옮겨 온 장비 둘: 방호복은 얼리 골드 경품(칩), 계량기는 만물상 물물교환. 한 번만 얻는다(관리청에서 이미 산 저장은 다시 안 뜬다). 칩 값과 내야 할 포션은 Claude 임시
const XGEAR = [
  { k: 'suit', n: '관리청 지급 방호복', st: 'cp', v: 30, ic: 'gear/kevlar-vest', c: '#7d9bd6', d: '누가 판돈 대신 맡기고 찾아가지 않은 것' },
  { k: 'mscale', n: '정밀 마력 계량기', st: 'sk', v: 15, ic: 'gear/weight-scale', c: '#ffd978', d: '눈금 하나가 마력 한 방울' },
  { k: 'scale', n: '정밀 마력 계량기', st: 'sk', v: 15, ic: 'gear/weight-scale', c: '#ffd978', d: '눈금 하나가 마력 한 방울' }   // 예전 저장의 가방에 남은 것(재료 scale 과 이름이 겹쳐 새 열쇠는 mscale)
];
const GOVST = { max: '마력량', cp: '전투력', sk: '기술력' };
const INVITE = { r: 3, g: 3000 };   // 초대장: B급부터, 하루 한 장. 고른 사람이 내일 집 앞에 온다. 값은 임시
const SEA = { col: '자', days: [5, 6], more: [2, 3], n: [2, 3], rare: .15 };   // 묵린만 수면 균열: 토·일 이틀. 자색 고정. 보상은 자색에서만 나는 재료(rf 'o')뿐이고 n 개(임시). rare: 다른 자색급에서 그 재료가 하나 섞여 나올 확률(임시)
const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'], ADJ = ['01', '12', '23', '34', '45', '05'], SKIP = ['02', '13', '24', '35', '04', '15'];
const PROMO = [
  { rate: 100, need: [{ t: 1, g: 'm' }, { t: 1, g: 'm' }, { t: 1, g: 'm' }] },
  { rate: 400, need: [{ t: 2, g: 'm' }, { t: 2, g: 'm' }, { in: ADJ, ct: 2 }] },
  { rate: 1500, need: [{ t: 3 }, { c: '45', ct: 2 }, { in: SKIP, g: 'c' }, { in: SKIP, g: 'c' }] },
  { rate: 5000, need: [{ t: 4 }, { c: '024' }, { c: '135' }] },
  { rate: 15000, need: [{ c: '03' }, { c: '14' }, { c: '25' }, { c: 'all', ct: 2 }] }
];
const RANKVAL = .1;   // 등급 하나에 내 포션 기준 값이 이만큼씩 오른다(임시)

// ---------- 의뢰 (2026-12-07. 구성은 확정, 숫자는 임시). 일일 다섯: 일반 둘, 관리청 실적 납품 하나, 메인·서브 둘. 주간 셋(월요일에 바뀜): 대량 납품, 요리, 허밍버드
const REQ = {
  pay: 1.6,                        // 일반 의뢰 값 = 기준 값의 몇 배
  mp: [40, 60, 90],                // 일반 의뢰가 중급·상급·최상급을 부르기 시작하는 마력량
  govT: [1, 2, 3, 4, 4, 4], govRate: [5, 15, 50, 150, 500, 500], govPay: .5,   // 관리청 납품: 등급별 요구 등급과 실적(제 색 균열 한 번의 절반), 보수는 기준 값의 절반
  msPay: 2, ms90: 1.5,             // 메인·서브 의뢰 값 = 부른 포션 기준 값의 몇 배. 메인은 호감 90부터 더 준다
  bulkN: [3, 5], bulkPay: 1.5,     // 대량 납품: 병 수, 낱개 의뢰 값의 몇 배
  dishPay: 10,                     // 요리 의뢰: 일반 포션 의뢰의 몇 배
  hum: ['15', '05', '02', '13', '24', '35', '04'], humPay: 2   // 허밍버드가 찾는 것(다른 데서 안 부르는 조합), 보수는 하급 기준 값의 몇 배
};

// 헌터 랭킹(광장 판넬)과 길드 실적(로비 전광판). 숫자는 실적이다. 주마다 열 명이 따로 조금씩 오른다(up: 0~300, 5 단위). 진위의 실적이 넘으면 그 자리에 이름이 뜬다
// t100·t50: 열 명 밖일 때 "100위권" "50위 정도"로 보이는 실적. id 가 있으면 넘은 뒤 처음 말을 걸 때 한마디 한다
const RANK = { up: 300, t100: 1500, t50: 5000,
  list: [['박주호', 121385, 'juho'], ['천뢰제', 118240], ['필그림', 74615], ['제로', 58970, 'ain'], ['노아', 40755, 'noah'], ['만빙하', 36820], ['윤 강', 25460], ['라오위', 20115], ['추풍월', 14625, 'pungwol'], ['명요한', 14340]],
  guild: ['각연', 'LR', '새천', '사계절', '구월', '단비', 'HIDE', '계일', '묵린상회', '아카샤'],
  say: { juho: '진위 씨. 헌터 랭킹을 보셨습니까? 제 이름 위에 진위 씨 이름이 올라가 있더군요. 길드장으로서는 아쉽지만, 덕분에 어깨가 조금 가벼워진 것 같습니다.',
    ain: '랭킹 봤는데 네 이름이 내 위에 있더라. …그래. 잘했네.',
    noah: '진위 씨. 랭킹에서 제 이름이 한 칸 내려갔는데, 그 위에 진위 씨 이름이 있더군요. 서포터가 거기까지 올라온 건 처음 봤습니다.',
    pungwol: '랭킹 봤어? 네 이름이 내 위에 있더라고. 누님이 알면 나보고 일 더 하라고 할 텐데, 큰일났네.' } };
