// 사람: 누가 어느 요일에 어느 장면에 서는지. 자리 배치는 사용자가 정한 표 그대로다(docs/기획.md '자리 배치').
// 요일은 0 월 ~ 6 일. 1일차가 월요일이다.
// at: [장면, 지정 요일들, 주마다 새로 뽑는 날 수]
const WD = '월화수목금토일';
const PEOPLE = {
  daniel: { n: '박다니엘', t: 'm', at: [['park', [6], 1], ['plaza', [1], 0], ['fog', [], 1]] },
  geiz:   { n: '가이츠',   t: 'm', at: [['market', [], 2], ['strip', [], 1], ['lobby', [2], 0]] },
  sosia:  { n: '소시아',   t: 'm', at: [['lobby', [0, 3], 0], ['gym', [5], 0], ['market', [], 1]] },
  jaun:   { n: '허자운',   t: 'm', at: [['shops', [], 2], ['strip', [], 1], ['tavern', [4], 0]] },
  juhwan: { n: '방주환',   t: 's', at: [['shops', [6], 0], ['plaza', [], 1]] },
  akasha: { n: '헌터 아카샤', t: 's', at: [['casino', [4], 0], ['fog', [0], 0]] },
  noah:   { n: '노아',     t: 's', at: [['gym', [3], 0], ['market', [], 1]] },
  sion:   { n: '시온',     t: 's', at: [['lobby', [1], 0], ['park', [6], 0]] },
  ain:    { n: '아인',     t: 's', at: [['tavern', [], 1], ['junk', [2], 0]] },
  juho:   { n: '박주호',   t: 's', at: [['park', [6], 0], ['plaza', [], 1]] },
  theo:   { n: '테오도르', t: 's', at: [['plaza', [], 1], ['casino', [], 1]] },
  bore:   { n: '연보레',   t: 's', at: [['strip', [], 1], ['shops', [], 1]] },
  zen:    { n: '젠',       t: 's', at: [['fog', [], 1], ['tavern', [5], 0]] },
  enjeo:  { n: '엔저',     t: 's', fix: 'junk' }   // 만물상 안에 매일 있고 움직이지 않는다
};
// 장면마다 사람이 서는 칸. 한 장면에 하루 최대 세 명이라 셋씩(만물상은 엔저 자리가 맨 앞). 세트가 아닌 사람끼리는 세 칸 이상 떨어뜨린다(가게 주인·조연 자리와도)
const SPOTS = {
  shops: [[4, 8], [7, 8], [11, 8]], plaza: [[2, 3], [12, 3], [16, 3]], lobby: [[3, 3], [12, 3], [5, 3]],
  park: [[10, 3], [15, 3], [5, 2]], gym: [[6, 3], [12, 3], [15, 3]], market: [[7, 5], [12, 5], [19, 6]],
  tavern: [[6, 3], [9, 3], [12, 3]], strip: [[1, 5], [12, 5], [17, 5]], casino: [[3, 4], [17, 5], [6, 8]],
  fog: [[4, 5], [14, 5], [17, 5]], junk: [[3, 5], [8, 4], [4, 8]]
};
// 주 번호로 씨앗을 정해 뽑는다. 같은 주는 몇 번을 불러도 같은 결과
function rng(seed) { let a = (seed * 2654435761 + 97) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// 판마다 다른 씨앗(S.rs, 새 판을 시작할 때 뽑아 저장한다). 날짜로 뽑는 것 전부에 섞는다. 이것이 생기기 전에 하던 판은 0
const sd = () => (typeof S !== 'undefined' && S && S.rs) || 0;
const WEEK = {};
// 뽑는 차례: 지정 칸 → 가이츠 → 테오도르(가이츠가 없는 날에서) → 이틀짜리 칸 → 나머지. 한 장면에 하루 세 명까지(엔저 빼고)
function week(w) {
  const wk = sd() + ':' + w; if (WEEK[wk]) return WEEK[wk];
  const R = rng(w + 1 + sd()), day = Array.from({ length: 7 }, () => ({})), cnt = (d, sc) => Object.values(day[d]).filter(s => s === sc).length;
  Object.keys(PEOPLE).forEach(id => (PEOPLE[id].at || []).forEach(([sc, fx]) => fx.forEach(d => day[d][id] = sc)));
  const draw = (id, sc, ban) => {
    let c = [0, 1, 2, 3, 4, 5, 6].filter(d => !day[d][id] && !(ban && day[d][ban])), ok = c.filter(d => cnt(d, sc) < 3);
    if (ok.length) c = ok; if (!c.length) return;
    day[c[Math.floor(R() * c.length)]][id] = sc;
  };
  const slots = id => PEOPLE[id].at.filter(a => a[2]).sort((a, b) => b[2] - a[2]);
  const run = (id, ban, only2) => slots(id).forEach(([sc, , n]) => { if (only2 === undefined || (n > 1) === only2) for (let i = 0; i < n; i++) draw(id, sc, ban); });
  run('geiz'); run('theo', 'geiz');
  const rest = Object.keys(PEOPLE).filter(id => PEOPLE[id].at && id !== 'geiz' && id !== 'theo');
  rest.forEach(id => run(id, null, true)); rest.forEach(id => run(id, null, false));
  return WEEK[wk] = day;
}
// 가게 주인(조연): 주 6일 자기 가게 앞에 서고, 쉬는 날(REST, data.js)에는 그날 자리가 남는 다른 장면에 가 있다. 호감은 없다
const KEEP = {
  vulcan: { n: '벌컨', home: ['shops', 3, 5] }, doyun: { n: '지도윤', home: ['shops', 8, 5] }, witch: { n: '마녀', home: ['shops', 11, 5] }, gwak: { n: '곽상길', home: ['shops', 16, 5] },
  banji: { n: '반지', home: ['strip', 5, 5] }, humming: { n: '허밍버드', home: ['tavern', 3, 4] }   // 허밍버드는 바 뒤. 카운터 너머로 말을 건다
};
const KROAM = ['plaza', 'lobby', 'park', 'gym', 'market', 'tavern', 'strip', 'casino', 'shops'], KDAY = {};
// 쉬는 날 가 있는 장면: 날짜로 정해져서 다시 불러도 같다. 그날 손님이 셋 찬 장면과 자기 가게가 있는 장면은 뺀다
function keepRest(dayN) {
  const dk = sd() + ':' + dayN; if (KDAY[dk]) return KDAY[dk];
  const d = (dayN - 1) % 7, t = week(Math.floor((dayN - 1) / 7))[d], R = rng(dayN * 31 + 7 + sd()), out = {};
  let free = KROAM.filter(sc => Object.values(t).filter(v => v === sc).length < 3);
  Object.keys(KEEP).filter(id => REST[id] === d).forEach(id => { const c = free.filter(sc => sc !== KEEP[id].home[0]); if (!c.length) return; out[id] = c[Math.floor(R() * c.length)]; free = free.filter(sc => sc !== out[id]); });
  return KDAY[dk] = out;
}
// 조연: 호감이 없다. 역할이 있는 사람(d 없음)은 매일 그 자리에 서고, 나머지는 일주일에 하루(d: 0 월 ~ 6 일)만 나온다. 같이 다니는 사람(w: 짝)은 같은 날 옆 칸에 선다. 짝이 아니면 세 칸 이상 떨어져 선다.
// 누가 어디에 무슨 요일에 서는지는 전부 임시다(Claude가 정했다). 자리는 메인·서브 자리(SPOTS)와 겹치지 않게 따로 잡았다. 앞에 그려지는 물건에 안 가리는 칸으로 골랐다(탁자 뒤에 앉은 킹피셔만 발끝이 가린다)
const CAST = {
  unha: { n: '서운하', at: ['lobby', 14, 6] }, munhyuk: { n: '주문혁', at: ['gym', 9, 5] }, bernard: { n: '베르나르', at: ['casino', 10, 6] },
  magpie: { n: '매그파이', at: ['tavern', 12, 7], w: 'kingfisher' }, kingfisher: { n: '킹피셔', at: ['tavern', 13, 7] },
  satya: { n: '사티야', at: ['plaza', 6, 5], d: 0 }, hornet: { n: '호넷', at: ['plaza', 6, 5], d: 2, w: 'papili' }, papili: { n: '파필리', at: ['plaza', 7, 5], d: 2 },
  jinha: { n: '진하', at: ['plaza', 6, 5], d: 4, w: 'pungwol' }, pungwol: { n: '추풍월', at: ['plaza', 7, 5], d: 4 },
  siyeol: { n: '천시열', at: ['lobby', 5, 8], d: 4 }, seol: { n: '서문 설', at: ['lobby', 5, 8], d: 5 },
  wicheon: { n: '위천', at: ['park', 7, 7], d: 1, w: 'gakyul' }, gakyul: { n: '각율', at: ['park', 8, 7], d: 1 }, kan: { n: '칸', at: ['park', 7, 7], d: 3 }, hakyung: { n: '길하경', at: ['park', 7, 7], d: 5 },
  sihan: { n: '안시한', at: ['gym', 6, 8], d: 0 }, hwan: { n: '남궁 환', at: ['gym', 6, 8], d: 1, w: 'lvlong' }, lvlong: { n: '뤼롱', at: ['gym', 7, 8], d: 1 },
  horan: { n: '유호란', at: ['gym', 6, 8], d: 2 }, garam: { n: '연가람', at: ['gym', 10, 8], d: 2 }, haris: { n: '하리스 하이른', at: ['gym', 6, 8], d: 3, w: 'maro' }, maro: { n: '마로', at: ['gym', 7, 8], d: 3 },
  capri: { n: '카프리치오', at: ['gym', 6, 8], d: 4 }, yeonho: { n: '최연호', at: ['gym', 6, 8], d: 5 }, sol: { n: '독고 솔', at: ['gym', 10, 8], d: 5 }, junhyung: { n: '표준형', at: ['gym', 6, 8], d: 6 },
  eagle: { n: '이글', at: ['tavern', 9, 6], d: 0 }, gyeolok: { n: '강결옥', at: ['tavern', 8, 6], d: 5, w: 'kenji' }, kenji: { n: '켄지', at: ['tavern', 9, 6], d: 5 },
  baekju: { n: '백주', at: ['market', 5, 8], d: 6, w: 'heukya' }, heukya: { n: '흑야', at: ['market', 6, 8], d: 6 },
  mitra: { n: '미트라', at: ['shops', 19, 7], d: 2 }, hoeju: { n: '상회주', at: ['casino', 12, 9], d: 4 }, narada: { n: '나라다', at: ['fog', 7, 6], d: 3 },
  pino: { n: '피노', at: ['market', 5, 8], d: 1 },   // 요일은 임시
  uyeon: { n: '정우연', at: ['park', 7, 7], dyn: 1 }   // 요일이 없다. 그 주에 공원에 아무도 없는 날 하루(uyDay)
};
const nameOf = id => (PEOPLE[id] || KEEP[id] || CAST[id]).n;
// 그날 그 장면에 서는 사람과 칸
// 그날의 표. 초대장(S.invite = { d 오는 날, id })을 썼으면 그 사람은 그날 집 앞에 온다(다른 장면에서는 빠지고, 마주침이나 의뢰에도 안 나온다)
function dayTab(dayN) {
  const t = week(Math.floor((dayN - 1) / 7))[(dayN - 1) % 7], iv = typeof S !== 'undefined' && S && S.invite;
  if (!iv || iv.d !== dayN) return t; const o = Object.assign({}, t); o[iv.id] = 'yard'; return o;
}
// 정우연이 나오는 요일: 그 주에 공원에 메인·서브도, 조연도, 쉬는 날 떠도는 가게 주인도 없는 날 가운데 하루. 그런 날이 없는 주에는 안 나온다
const UYD = {};
function uyDay(w) {
  const k = sd() + ':' + w; if (UYD[k] !== undefined) return UYD[k];
  const t = week(w), free = [0, 1, 2, 3, 4, 5, 6].filter(d =>
    !Object.values(t[d]).includes('park') &&
    !Object.keys(CAST).some(id => !CAST[id].dyn && CAST[id].at[0] === 'park' && (CAST[id].d === undefined || CAST[id].d === d)) &&
    !(typeof REST !== 'undefined' && Object.values(keepRest(w * 7 + d + 1)).includes('park')));
  return UYD[k] = free.length ? free[Math.floor(rng(w * 53 + 11 + sd())() * free.length)] : -1;
}
function whoAt(sc, dayN) {
  const d = (dayN - 1) % 7, t = dayTab(dayN), L = [];
  Object.keys(PEOPLE).forEach(id => { if ((PEOPLE[id].fix === sc && t[id] === undefined) || t[id] === sc) L.push(id); });
  L.sort((a, b) => (PEOPLE[b].fix ? 1 : 0) - (PEOPLE[a].fix ? 1 : 0));
  const sp = SPOTS[sc] || [], off = sc === 'junk' && !L.some(id => PEOPLE[id].fix) ? 1 : 0;
  const out = L.map((id, i) => ({ id, x: (sp[i + off] || sp[0])[0], y: (sp[i + off] || sp[0])[1] }));
  if (typeof REST === 'undefined') return out;
  const rest = keepRest(dayN);
  Object.keys(KEEP).forEach(id => { const h = KEEP[id].home;
    if (REST[id] !== d) { if (h[0] === sc) out.push({ id, x: h[1], y: h[2] }); }
    else if (rest[id] === sc && sp[L.length]) out.push({ id, x: sp[L.length][0], y: sp[L.length][1] }); });
  Object.keys(CAST).forEach(id => { const c = CAST[id]; if (c.at[0] === sc && (c.dyn ? uyDay(Math.floor((dayN - 1) / 7)) === d : c.d === undefined || c.d === d)) out.push({ id, x: c.at[1], y: c.at[2] }); });
  return out;
}
