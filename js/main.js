'use strict';
const $ = s => document.querySelector(s);
const cv = $('#cv'), cx = cv.getContext('2d');
const DX = [0, -1, 1, 0], DY = [1, 0, 0, -1], KEY = 'siga1';
const ri = n => Math.floor(Math.random() * n);
const r1 = x => Math.round(x * 10) / 10;
let gas = null;   // 내성 없이 13구역에 간 동안: { t0, back: [장면, x, y, 방향] }
const GASMS = 3200;
let S, IMG = {}, CR = {}, SVG = {}, IC = {}, win = null, held = null, anim = null, C = { s: [], f: [], mode: 'p' }, sel = null, lastHint = '', stepN = 0, lastGold = null, AC;

// ---------- 상태
function fresh() {
  return {
    v: 1, rs: 1 + Math.floor(Math.random() * 1e6), day: 1, gold: 60, mp: 30, max: 30, cp: 0, sk: 0, over: 0, inv: { wflower: 2, vine: 2 }, seed: { wflower: 3, vine: 3 }, mute: 0, pot: {},
    plots: Array.from({ length: 40 }, () => ({ id: null, st: 0, wet: false, lv: 0, mul: 0 })),
    food: {}, dish: {}, cook: {}, junk: {}, chip: 0, pzbuy: {}, bj: null, bg: null, aff: {}, met: {}, gifted: {}, extra: {}, tried: {}, best: {}, art: {}, artbuy: {}, flag: {}, up: {}, known: {}, seen: {}, tol: { max: 0, cp: 0, sk: 0 }, drank: {}, boost: 0, list: [], req: [], dem: [1, 1, 1, 1, 1, 1],
    scene: 'room', px: 5, py: 8, dir: 0
  };
}
const nplot = () => S.up.p40 ? 40 : S.up.p12 ? 30 : S.up.p8 ? 20 : 10;
const nslot = () => S.up.s4 ? 4 : S.up.s3 ? 3 : 2;
// 저장 슬롯 셋: 1번은 예전 열쇠 그대로, 2·3번은 뒤에 번호를 붙인다. 지금 슬롯은 siga-slot 에 적어 둔다
let saveN = 1; try { saveN = Math.min(3, Math.max(1, +localStorage.getItem('siga-slot') || 1)); } catch (e) { }
const keyOf = n => n === 1 ? KEY : KEY + '-' + n;
const peek = n => { try { const t = localStorage.getItem(keyOf(n)); return t ? JSON.parse(t) : null; } catch (e) { return null; } };
function save() { try { localStorage.setItem(keyOf(saveN), JSON.stringify(S)); } catch (e) { } }
// 예전 저장은 밭이 12칸이다. 모자란 칸을 채운다
function fixOpen() { if (S.open) return; S.open = {}; Object.keys(PEOPLE).forEach(id => { if (S.met[id] !== undefined) { S.open[id] = { name: 1 }; (TALK[id].fo || '').split(' ').filter(Boolean).forEach(c => S.open[id][c] = 1); } }); }   // 예전 저장: 이미 만난 사람은 이름과 첫 만남에 듣는 칸을 연다
function fixPlots() {
  while (S.plots.length < 40) S.plots.push({ id: null, st: 0, wet: false, lv: 0, mul: 0 });
  // 예전 이름을 새 이름으로. 없어진 재료는 버린다
  const ren = o => { if (!o) return; Object.keys(o).forEach(k => { const n = OLDID[k] || k; if (n !== k) { o[n] = (o[n] || 0) + o[k]; delete o[k]; } else if (!ITEMS[k]) delete o[k]; }); };
  ren(S.inv); ren(S.seed);
  Object.keys(PLOLD).forEach(o => { const n = PLOLD[o]; if (S.dish && S.dish[o]) { S.dish[n] = (S.dish[n] || 0) + S.dish[o]; delete S.dish[o]; } if (S.plain) Object.keys(S.plain).forEach(k => { if (S.plain[k] === o) S.plain[k] = n; });
    (S.list || []).forEach(l => { if (l.k === 'd:' + o) l.k = 'd:' + n; }); Object.values(S.tried || {}).forEach(t => { if (t[o]) { t[n] = t[o]; delete t[o]; } }); });
  if (S.seen) Object.keys(S.seen).forEach(k => { if (OLDID[k]) { S.seen[OLDID[k]] = S.seen[k]; delete S.seen[k]; } });
  S.plots.forEach(p => { if (p.id && OLDID[p.id]) p.id = OLDID[p.id]; if (p.id && !ITEMS[p.id]) { p.id = null; p.st = 0; } });
}
// 밭: st 는 자란 날수. 종류마다 다 자라는 날수가 다르다
const days = id => KIND[ITEMS[id].k].day;
const need = p => Math.max(1, days(p.id) - (p.j ? 1 : 0));   // 딸기잼 샌드위치를 먹은 주에 심은 것은 하루 덜 걸린다
const ripe = p => !!p.id && p.st >= need(p);
// 진한 것은 중급, 금빛은 상급 이상의 생장 포션을 뿌려야만 자란다(뿌릴 때마다 하루치). 기름진 칸(진한 것 2단계, 금빛 4단계)에서는 물만으로 자란다
const hungry = p => { const n = p.id && GROWNEED[ITEMS[p.id].k]; return n && p.lv < n[1] ? n[0] : 0; };
const yieldOf = p => { const k = ITEMS[p.id].k; return (k === 'g' ? 1 : k === 'd' ? 1 + (p.lv >> 1) : YIELD + KIND[k].y + p.lv) * (1 + p.mul); };
const seedG = id => KIND[ITEMS[id].k].seed;
function load() {
  try { const t = localStorage.getItem(keyOf(saveN)); if (t) { const o = JSON.parse(t); S = Object.assign(fresh(), o); if (o.rs === undefined) S.rs = 0; cutBack(); fixPlots(); fixOpen(); return; } } catch (e) { }
  S = fresh(); newDay();
}
function newDay() {
  S.dem = [1, 1, 1, 1, 1, 1]; S.hcp = S.cp;   // 그날 뜨는 균열 색은 아침의 전투력으로 정한다(낮에 수련해도 안 바뀌게)
  const h = ri(6); let c = ri(6); if (c === h) c = (c + 3) % 6;
  S.dem[h] = 1.3; S.dem[c] = .7;
  genReqs(); ensureWeek();
}
// ---------- 의뢰. 일일 다섯은 날마다 새로 뽑고(안 낸 것은 사라진다), 주간 셋은 월요일에 바뀐다
const reqG = (d, t) => Math.round(BASE[t] * REQ.pay * (d === 1 ? 1.4 : 1));
const reqTop = () => 1 + (S.max >= REQ.mp[0]) + (S.max >= REQ.mp[1]) + (S.max >= REQ.mp[2]);   // 일반 의뢰가 부를 수 있는 가장 높은 등급
function msReq(id) {
  const k = ri(3), q = { ty: 'ms', id, say: pickOf(TALK[id].req) };
  if (k === 0) { q.d = ri(6); q.t = 3; q.g = Math.round(BASE[3] * (q.d === 1 ? 1.4 : 1) * REQ.msPay); }
  else if (k === 1) { q.c = ADJ[ri(ADJ.length)]; q.ct = 2; q.g = Math.round(BASE[2] * 2 * REQ.msPay); }
  else { q.c = TRI[ri(TRI.length)]; q.ct = 2; q.g = Math.round(BASE[2] * 4 * REQ.msPay); }
  return q;
}
const genG = () => { const d = ri(6), t = 1 + ri(reqTop()); return { ty: 'g', nick: NICKS[ri(NICKS.length)], d, t, g: reqG(d, t) }; };
function genReqs() {
  const gen = genG;
  const rk = S.rank || 0, gt = REQ.govT[rk], L = [gen(), gen(), { ty: 'gov', d: ri(6), t: gt, g: Math.round(BASE[gt] * REQ.govPay), rate: REQ.govRate[rk] }];
  const t = dayTab(S.day), free = Object.keys(PEOPLE).filter(id => !PEOPLE[id].fix && !t[id]);   // 오늘 어느 장면에도 안 나온 메인·서브가 보낸다
  for (let i = 0; i < 2 && free.length; i++) L.push(msReq(free.splice(ri(free.length), 1)[0]));
  S.req = L;
}
// ---------- 헌터 랭킹. 열 명의 실적은 주가 바뀔 때마다 0~RANK.up 씩 따로 오른다
function rankTick() {
  const w = Math.floor((S.day - 1) / 7); if (!S.rk) S.rk = { w, v: RANK.list.map(r => r[1]) };
  for (; S.rk.w < w; S.rk.w++) S.rk.v = S.rk.v.map(v => v + ri(RANK.up / 5 + 1) * 5);
}
const rankRows = () => { rankTick(); const me = S.rate || 0, L = RANK.list.map((r, i) => ({ n: r[0], v: S.rk.v[i], id: r[2] })).sort((a, b) => b.v - a.v), at = L.findIndex(r => r.v < me);
  if (at >= 0) L.splice(at, 0, { n: '진위', v: me, me: 1 }); return { L: L.slice(0, 10), at: at < 0 ? 0 : at + 1, me }; };
// 넘은 사람이 처음 말을 걸었을 때 한 번 하는 말
function rankSay(id) {
  const i = RANK.list.findIndex(r => r[2] === id); if (i < 0 || (S.rkp && S.rkp[id])) return null; rankTick();
  if ((S.rate || 0) <= S.rk.v[i]) return null; (S.rkp = S.rkp || {})[id] = 1; save(); return RANK.say[id];
}
function ensureWeek() {
  const w = Math.floor((S.day - 1) / 7); if (S.wk && S.wk.w === w) return; rankTick();
  const top = reqTop(), bd = ri(6), bt = top > 1 && Math.random() < .5 ? 2 : 1, n = REQ.bulkN[0] + ri(REQ.bulkN[1] - REQ.bulkN[0] + 1);
  S.wk = { w, bulk: { d: bd, t: bt, n, g: Math.round(reqG(bd, bt) * n * REQ.bulkPay) }, dish: { k: DISHES[ri(DISHES.length)].k, g: reqG(0, top) * REQ.dishPay },
    hum: { c: REQ.hum[ri(REQ.hum.length)], ct: 1, g: BASE[1] * REQ.humPay, heard: 0 } };
}
const potFit = q => Object.keys(S.pot).filter(k => { const p = pp(k); return q.c ? p.c === q.c && p.ct >= (q.ct || 1) : p.m === q.d && p.t >= q.t; }).sort((a, b) => val(pp(a)) - val(pp(b)));
const qLabel = q => q.c ? cname(q.c) + (OPP.includes(q.c) ? '' : ' ' + TIER[q.ct || 1] + ' 이상') : `${DIRS[q.d].e} 포션 ${TIER[q.t]} 이상`;
// 허밍버드: 레이븐 바에서 직접 듣고 직접 건넨다. 건네면 귀띔을 하나 듣는다. 허밍버드가 이름을 말하니 이름 칸이 열린 사람 것만 나온다
// 60 관문에 걸린 메인이나 30 스토리 조건을 못 채운 사람이 있으면 그 얘기가 먼저다. 아니면 사람을 무작위로 고른다(호감이 안 찬 사람 가운데 가장 높은 사람과 가장 낮은 사람은 두 배. 임시)
// 사람마다 셋: b 가장 좋아하는 것(아직 안 줬을 때 30%) / l 좋아하는 쪽 / h 싫어하는 쪽(좋아하는 것을 다 줘 봤거나 호감이 꽉 찼을 때). 들은 줄은 다시 안 한다(S.ht)
function humTip() {
  const H = KTALK.humming, ht = S.ht = S.ht || {}, heard = (id, k) => !!(ht[id] && ht[id][k]), mark = (id, k) => { (ht[id] = ht[id] || {})[k] = 1; return k === 'g' ? H.gate[id] : k === 's' ? H.s30[id] : H.tips[id]['blh'.indexOf(k)]; };
  const ids = Object.keys(PEOPLE).filter(id => openOf(id).name && H.tips[id]), cap = id => PEOPLE[id].t === 'm' ? AFF.main : AFF.sub;
  const stuck = ids.filter(id => GATE60[id] && affOf(id) >= AFF.gate60 && !GATE60[id]() && !heard(id, 'g')).map(id => [id, 'g'])
    .concat(Object.keys(H.s30).filter(id => (openOf(id).name || H.s30n.includes(id)) && affOf(id) >= 30 && !stLv(id, 30) && !(SCOND[id + '30'] && SCOND[id + '30']()) && !heard(id, 's')).map(id => [id, 's']));   // 호감이 30을 넘었는데 30 스토리 조건을 못 채운 사람
  if (stuck.length) { const [id, k] = pickOf(stuck); return mark(id, k); }
  const kind = id => { const T = tasteOf(id), tr = S.tried[id] || {};
    if (affOf(id) >= cap(id) || T.like.every(k => tr[k])) return heard(id, 'h') ? null : 'h';
    const first = !S.best[id] && Math.random() < .3 ? 'b' : 'l', other = first === 'b' ? 'l' : S.best[id] ? null : 'b';
    return !heard(id, first) ? first : other && !heard(id, other) ? other : null; };
  const open = ids.map(id => [id, kind(id)]).filter(x => x[1]); if (!open.length) return null;
  const low = open.filter(([id]) => affOf(id) < cap(id)).map(([id]) => affOf(id)), hi = Math.max(...low), lo = Math.min(...low), bag = [];
  open.forEach(x => { bag.push(x); if (affOf(x[0]) < cap(x[0]) && (affOf(x[0]) === hi || affOf(x[0]) === lo)) bag.push(x); });
  const [id, k] = pickOf(bag); return mark(id, k);
}
function humTalk() {
  ensureWeek(); const h = S.wk.hum, n = KEEP.humming.n; if (S.met.humming !== S.day) S.met.humming = S.day;
  if (h.done) { save(); return talk('humming', n, [KTALK.humming.next[1]]); }
  if (!h.heard) { h.heard = 1; save(); return talk('humming', n, [KTALK.humming.ask[0], `${qLabel(h)} 한 병. ${KTALK.humming.ask2[0]}`]); }
  save(); W.hum();
}
function humGive() {
  const h = S.wk.hum, k = potFit(h)[0]; if (!k || h.done) return SND.no();
  give(S.pot, k, -1); S.gold += h.g; h.done = 1; cnt('hum', 1); const tip = humTip(), H = KTALK.humming; if (!tip) S.gold += h.g;   // 해 줄 귀띔이 없으면 의뢰 값만큼 골드를 더 준다
  hud(); save(); win = null; talk('humming', KEEP.humming.n, tip ? [H.done[0], H.tip[0], tip, H.next[0]] : [H.done[0], H.none[0], H.next[0]]);
}
const give = (o, k, n) => { o[k] = (o[k] || 0) + n; if (o[k] <= 0) delete o[k]; };
// 쌓아 세는 것(구역 장비가 뜨는 조건): train 수련 '잘함', chip 딴 칩, junk 만물상에서 바꾼 횟수, hum 허밍버드 의뢰
const cnt = (k, n) => { S.cnt = S.cnt || {}; if (n > 0) S.cnt[k] = (S.cnt[k] || 0) + n; return S.cnt[k] || 0; };
const nshelf = () => 5 + (S.shelf || 0);   // 마켓 진열 칸. 만물상에서 네 칸까지 늘린다
const knowD = k => S.cook[k] || (S.rec && S.rec[k]);   // 만들어 봤거나 조리법 쪽지로 안 요리

// ---------- 포션
const pk = p => [p.m, p.t, p.c || '', p.ct].join('.');
const pp = k => { const a = k.split('.'); return { m: +a[0], t: +a[1], c: a[2] || null, ct: +a[3] }; };
// 조합 효과가 붙은 포션은 조합 이름만 보인다(아직 모르는 조합은 ???). 바탕 방향 이름은 안 붙인다
const pname = p => p.c === 'all' ? (p.ct === 4 ? '엘릭서' : '만능 포션 · ' + TIER[p.ct]) : p.c ? (S.known[p.c] ? COMBO[p.c][0] + (OPP.includes(p.c) ? '' : ' · ' + TIER[p.ct]) : '???') : DIRS[p.m].e + ' 포션 · ' + TIER[p.t];
const ctext = () => '';
const val = p => Math.round((p.c === 'all' ? BASE[p.ct] * (p.ct === 4 ? 4 : 1.5) : BASE[p.t] * (p.m === 1 ? 1.4 : 1) + (p.c ? BASE[p.ct] * (p.c === '15' || p.c.length === 3 ? 3 : OPP.includes(p.c) ? 2 : 1) : 0)) * (1 + RANKVAL * (S.rank || 0)));
const tier = x => x >= TH[3] ? 4 : x >= TH[2] ? 3 : x >= TH[1] ? 2 : x >= TH[0] ? 1 : 0;
// 호감 120 보상. 박다니엘: 일요일 샌드위치 하나를 골라 먹으면 그 효과가 이레 간다(S.sw = { k, d }). 숫자는 임시
const SW = { jam: '딸기잼 샌드위치', ham: '햄치즈 샌드위치', salmon: '연어 샌드위치' }, SWV = { ham: 1.5, salmon: .2, min: 10 };
const rw2 = id => { const d = stLv(id, 120); return !!d && (id === 'jaun' || d < S.day); };   // 120 스토리를 본 다음 날부터(허자운의 교환비는 바로)
const swOn = (k, day) => !!S.sw && (day || S.day) < S.sw.d + 7 && S.sw.k === k;
const mpAdd = () => swOn('salmon') ? Math.max(SWV.min, Math.round(S.max * SWV.salmon)) : 0;   // 연어: 마력 통만 커진다. 상태창 문턱이나 수련 값에는 안 친다
const cap = () => S.max + mpAdd();
const effNow = cost => S.mp >= cost ? 1 : [.5, .25, .1][Math.min(S.over, 2)];
function spend(cost) { const e = effNow(cost); if (S.mp >= cost) S.mp -= cost; else { S.mp = 0; S.over++; } return e; }
function mix(ids, eff) {
  const v = [0, 0, 0, 0, 0, 0], own = [0, 0, 0, 0, 0, 0];   // own: 마주 보는 균열 재료의 몫. 한 재료라 맞은편을 깎지 않는다
  ids.forEach(id => ITEMS[id].v.forEach((x, i) => { v[i] += x; if (ITEMS[id].rf === 'o') own[i] += x; }));
  const b = (1 + S.sk * .01) * eff, cut = ids.some(id => ITEMS[id].nocut) ? 0 : 1 - Math.min(.7, S.sk * .01);
  const g = v.map(x => x * b);
  const net = g.map((x, i) => Math.max(0, r1(x - (g[(i + 3) % 6] - own[(i + 3) % 6] * b) * cut)));
  // 13구역 고유 재료: 깎임까지 끝난 값에 건다. 안개 결정은 전부 +1, 뒤집는 조각은 가장 높은 방향을 맞은편으로, 지우는 가루는 남은 것 가운데 가장 낮은 방향을 0으로
  const nfx = k => ids.filter(id => ITEMS[id].fx === k).length;
  for (let n = nfx('haze'); n--;) net.forEach((x, i) => net[i] = r1(x + 1));
  for (let n = nfx('flip'); n--;) { const hi = net.indexOf(Math.max(...net)), op = (hi + 3) % 6; if (net[hi] > 0) { net[op] = r1(net[op] + net[hi]); net[hi] = 0; } }
  for (let n = nfx('erase'); n--;) { const pos = net.filter(x => x > 0); if (pos.length) net[net.indexOf(Math.min(...pos))] = 0; }
  let m = -1; net.forEach((x, i) => { if (x >= TH[0] && (m < 0 || x > net[m])) m = i; });
  const ts = net.map(tier); if (ts[0] && ts.every(t => t === ts[0])) return { net, m, t: ts[0], c: 'all', ct: ts[0] };   // 여섯이 전부 같은 등급: 만능. 전부 최상급이면 엘릭서
  let c = null, cm = 0;
  // 조합은 낮은 쪽이 높은 쪽의 절반 이상일 때만 붙는다(두 방향·삼각. 2026-12-11). 한쪽만 높으면 그 방향 단독 포션이 된다
  const best = (L, th, half) => L.forEach(k => { const xs = [...k].map(i => net[+i]), q = Math.min(...xs); if (q >= th && q > cm && (!half || q >= Math.max(...xs) * HALF)) { cm = q; c = k; } });
  best(OPP, TH[3]); if (!c) best(TRI, TH[1], 1); if (!c) best(PAIRS, TH[0], 1);   // (엘릭서 >) 극 > (만능 >) 삼각 > 두 방향. 등급은 가장 낮은 방향을 따른다
  return { net, m, t: m < 0 ? 0 : tier(net[m]), c, ct: c ? tier(cm) : 0 };
}

// ---------- 요리
// 식재료는 가게 것(FOODS, S.food)과 밭 작물 일부(FARMFOOD, S.inv). 요리는 재료 이름표를 가나다순으로 이은 열쇠로 찾는다
const DISH = Object.assign({}, DISHX, PLAIN); DISHES.forEach(d => DISH[d.k] = d);
const fname = id => (FOODS[id] || ITEMS[id]).n;
const fhave = id => (FOODS[id] ? S.food[id] : S.inv[id]) || 0;
const fgive = (id, n) => give(FOODS[id] ? S.food : S.inv, id, n);
const fcost = id => FOODS[id] ? FOODG[id] : ITEMS[id].g;
const fleft = id => fhave(id) - C.f.filter(x => x === id).length;
const dkey = ids => ids.slice().sort().join('+');
const failP = n => COOK.fail * n * Math.max(COOK.floor, 1 - S.sk * COOK.skcut);
const dval = k => k === 'burnt' ? COOK.burnt : k === 'mix' ? COOK.mix : PLAIN[k] ? COOK.plain : Math.round(k.split('+').reduce((a, id) => a + fcost(id), 0) * COOK.markup) + COOK.plus;
function cook() {
  if (!C.f.length) return;
  const key = dkey(C.f), p = failP(C.f.length); let got, m;
  C.f.forEach(id => fgive(id, -1)); SND.brew();
  if (key === 'oil' || Math.random() < p) { got = 'burnt'; m = '새까맣게 탔다. <b>탄 요리</b>가 남았다.'; sfx('cook-bad', 1); }
  else if (DISH[key]) { got = key; m = `<b>${DISH[key].n}</b> — ${DISH[key].d}` + (S.cook[key] ? '' : ' 도감에 적었다.'); S.cook[key] = 1; sfx('cook-ok', 1); }
  else if (plainOf(C.f)) { got = plainOf(C.f); (S.plain = S.plain || {})[key] = got; m = `<b>${PLAIN[got].n}</b> — ${PLAIN[got].d}`; sfx('cook-ok', 1); }   // 틀 요리: 도감에 안 오른다
  else { got = 'mix'; S.junk[key] = 1; m = '<b>잡탕</b>이 됐다. 이 조합은 요리가 아니다.'; sfx('plop2', 1); }
  give(S.dish, got, 1);
  C.f = C.f.filter(id => fhave(id) > 0);
  save(); W.cook(got); say(m);
}

// ---------- 호감과 선물
const affCap = id => PEOPLE[id].t === 'm' ? AFF.main : AFF.sub;
const affOf = id => S.aff[id] || 0;
// 오른 만큼을 돌려준다. 메인은 90에서 가장 좋아하는 음식을 준 적이 있어야 넘어가고, 소시아는 60에서 C급이어야 넘어간다(등급은 아직 없다)
// 메인의 60 관문: 가이츠는 테오도르 호감 60, 박다니엘은 상태창에서 이름이 ???(박다니엘)로 바뀐 것을 본 적, 소시아는 C급, 허자운은 매혹 포션을 준 적
const GATE60 = { geiz: () => affOf('theo') >= AFF.sub, daniel: () => !!tfOf('daniel').alias, sosia: () => S.rank >= 2, jaun: () => !!S.flag.charm };
// 관문에 막힌 하트 자리(0부터). 조건을 못 채운 동안 그 관문 바로 다음 하트가 자물쇠로 뜬다. 닿기 전부터 뜨고 조건을 채우면 사라진다
const affLock = id => PEOPLE[id].t !== 'm' ? [] : [GATE60[id] && !GATE60[id]() ? AFF.gate60 / 10 : -1, !S.best[id] ? AFF.gate90 / 10 : -1].filter(i => i >= 0);
function addAff(id, n) {
  const cur = affOf(id); let v = Math.min(affCap(id), cur + n);
  if (PEOPLE[id].t === 'm') { if (!S.best[id]) v = Math.min(v, Math.max(cur, AFF.gate90)); if (GATE60[id] && !GATE60[id]()) v = Math.min(v, Math.max(cur, AFF.gate60)); }
  [30, 60, 90, 120].forEach(L => { if (cur < L && v >= L) ((S.affd = S.affd || {})[id] = S.affd[id] || {})[L] = S.day; }); S.aff[id] = v; return { got: v - cur, stuck: v < cur + n && v < affCap(id), half: Math.floor(v / 5) > Math.floor(cur / 5) };
}
const tasteOf = id => TASTE[id].same ? TASTE[TASTE[id].same] : TASTE[id];
// 그 사람에게 이 요리가 어떤지: * 가장 좋아함, h 좋아함, - 그저 그럼, x 싫어함
function grade(id, k) {
  const t = tasteOf(id);
  if (k === 'burnt') return 'x'; if (k === 'mix') return '-'; if (PLAIN[k]) return (PLAIN[k].like || []).includes(id) ? 'h' : (PLAIN[k].hate || []).includes(id) ? 'x' : '-';
  return t.best === k ? '*' : t.like.includes(k) ? 'h' : t.hate.includes(k) || (t.hate1 && !k.includes('+')) ? 'x' : '-';
}
const MARK = { '*': ['★', '#ffd978', '가장 좋아하는 것'], h: ['♥', '#ff6fa0', '좋아하는 것'], '-': ['–', '#8ba3c7', '그저 그런 것'], x: ['✕', '#ff8f80', '싫어하는 것'] };
const mark = g => g ? `<b class="mark" style="color:${MARK[g][1]}" aria-label="${MARK[g][2]}">${MARK[g][0]}</b>` : '<b class="mark"></b>';
// ---------- 대사 (js/talk.js, js/talk2.js). 규칙은 docs/기획.md 「대사」
const pickOf = a => a[ri(a.length)], txt = L => Array.isArray(L) ? L[0] : L, cnd = L => Array.isArray(L) ? L[1] : '';
const tierOf = id => { const v = affOf(id); return PEOPLE[id].t === 'm' ? (v >= 120 ? 2 : v >= 60 ? 1 : 0) : v >= 60 ? 1 : 0; };   // 호감 단계: 메인 기본·60·120, 서브 기본·60
const tfOf = id => { S.tf = S.tf || {}; return S.tf[id] || (S.tf[id] = {}); };   // 사람마다 있었던 일
const flagOn = (id, f) => f === 'best' ? !!S.best[id] : f === 'charm' ? !!S.flag.charm : !!tfOf(id)[f];
const nowIs = f => f.slice(0, 4) === 'rank' ? (S.rank || 0) >= +f[4] : f === 'fail' ? S.fail === S.day - 1 : f === 'res' ? resistOn() : f === 'chip' ? S.chip >= 1000 : false;   // 지금 형편
// 소시아 120 보상: 월요일마다 그날 안 나온 사람 하나로 변장해 13구역 밖 어딘가에 서 있다. 도트만 바뀌고 스탠딩은 안 뜬다. 상태창을 열면 들킨다
let DZC = null;
function dzToday() {
  const d0 = stLv('sosia', 120); if (!d0 || d0 >= S.day || (S.day - 1) % 7 !== 0) return null;
  if (DZC && DZC.d === S.day && DZC.rs === S.rs) return DZC.v;
  const R = rng(sd() + S.day * 31 + 7), here = {}, occ = {}, lines = id => PEOPLE[id] ? TALK[id].day.filter(x => typeof x === 'string') : CTALK[id].hi;   // 조건 없는 대사만
  Object.keys(PLACES).forEach(k => whoAt(k, S.day).forEach(p => { here[p.id] = 1; if (p.id !== 'sosia') (occ[k] = occ[k] || []).push(p.x + ',' + p.y); }));
  const pool = Object.keys(PEOPLE).concat(Object.keys(CAST)).filter(id => id !== 'sosia' && !here[id] && lines(id).length), spots = [];
  KROAM.forEach(k => (SPOTS[k] || []).forEach(([x, y]) => { if (!(occ[k] || []).includes(x + ',' + y)) spots.push([k, x, y]); }));
  let v = null; if (pool.length && spots.length) { const as = pool[Math.floor(R() * pool.length)], sp = spots[Math.floor(R() * spots.length)], L = lines(as); v = { as, sc: sp[0], x: sp[1], y: sp[2], line: L[Math.floor(R() * L.length)] }; }
  DZC = { d: S.day, rs: S.rs, v }; return v;
}
function whoNow(key) {
  const L = whoAt(key, S.day), z = dzToday(); if (!z) return L;
  const out = L.filter(p => p.id !== 'sosia'); if (z.sc === key) out.push({ id: 'sosia', x: z.x, y: z.y, as: S.dzf === S.day ? null : z.as }); return out;   // 들킨 뒤로는 그 자리에 제 모습으로 서 있다
}
const dzOn = () => { const z = dzToday(); return z && S.dzf !== S.day && S.scene === z.sc ? z : null; };
function dzFound() {
  const k = pickOf(['flamefruit', 'floatstone', 'venompearl']); S.dzf = S.day; give(S.inv, k, 1); save();
  talk('sosia', 'sosia', ['우와, 이번에도 찾아내셨네요! 이번에는 정말 자신 있었는데, 진위 님 앞에서는 역시 안 통하나 봐요.', '오늘도 교육 자료에 협조해 주셨으니까 답례를 드릴게요. 이거 받아 주세요!'], 1); talkS.stat = 1; talkDraw(); sfx('gift-best'); say(`<b>${ITEMS[k].n}</b>을(를) 받았다.`);
}
const hereWith = id => PLACES[S.scene] ? whoNow(S.scene).filter(p => !p.as).map(p => p.id).filter(k => k !== id) : [];
// 조건: a1·a2 호감 단계 이상, b0·b1 이하, @장면, +같은 장면의 사람, #있었던 일. away 면 장면 밖(마주치기)이라 @·+ 줄은 안 쓴다
function condOk(id, c, away) {
  if (!c) return true; const t = tierOf(id);
  return c.split(' ').every(k => k[0] === '@' ? !away && S.scene === k.slice(1) : k[0] === '+' ? !away && hereWith(id).includes(k.slice(1)) : k[0] === '#' ? flagOn(id, k.slice(1)) : k[0] === '$' ? nowIs(k.slice(1)) && !(k === '$fail' && S.failc === id) : k[0] === 'h' ? affOf(id) >= +k.slice(1) : k[0] === 'a' ? t >= +k[1] : k[0] === 'b' ? t <= +k[1] : true);
}
const lineOf = (id, L, away) => { const c = (L || []).filter(x => condOk(id, cnd(x), away)), top = c.filter(x => /a\d/.test(cnd(x))); return c.length ? txt(pickOf(top.length && Math.random() < .6 ? top : c)) : '…'; };
// 일상 대사: 한 번 한 말은 다 돌 때까지 다시 안 한다. 지금 여기·옆 사람·있었던 일에 걸린 줄을 먼저 꺼낸다
function dayLines(id, n) {
  S.said = S.said || {}; S.once = S.once || {}; const said = S.said[id] || (S.said[id] = []), once = S.once[id] || (S.once[id] = []), all = TALK[id].day.map((L, i) => [i, L]).filter(x => condOk(id, cnd(x[1])) && !once.includes(x[0]));   // 승급 소식($rank)은 한 번만 말한다
  let c = all.filter(x => !said.includes(x[0])); if (c.length < n) { said.length = 0; c = all; }
  const out = [];
  for (let k = 0; k < n && c.length; k++) { const sp = c.filter(x => /[@+#$]|[ah]\d/.test(cnd(x[1]))), j = pickOf(sp.length && Math.random() < .65 ? sp : c); out.push(txt(j[1])); said.push(j[0]); if (/\$rank/.test(cnd(j[1]))) once.push(j[0]); c = c.filter(x => x !== j); }
  return out;
}
function pickAsk(id) {
  const A0 = TALK[id].ask; if (!A0) return null; S.asked = S.asked || {}; const done = S.asked[id] || (S.asked[id] = []);
  let c = A0.map((a, i) => [i, a]).filter(x => condOk(id, x[1].if)), f = c.filter(x => !done.includes(x[0])); if (!f.length) { done.length = 0; f = c; }
  if (!f.length) return null; const j = pickOf(f); done.push(j[0]); return j[1];
}
// 상태: 드물게 하루 하나가 뜬다(날짜로 정해진다). perm 은 늘 떠 있다. 보이는지는 마력량에 달렸다
function stateNow(id) {
  const T = TALK[id]; if (!T || !T.st || (S.stcure && S.stcure.d === S.day && S.stcure.id[id])) return null; const ks = Object.keys(T.st).filter(k => !T.st[k].perm); if (!ks.length) return null;
  const R = rng(sd() + S.day * 53 + Object.keys(TALK).indexOf(id) * 7 + 11), k0 = R() < STATE.p ? ks[Math.floor(R() * ks.length)] : null, k = k0 || (eyeOn(id) ? ks[Math.floor(R() * ks.length)] : null); return k && T.st[k].stick && tfOf(id)['see:' + k] && !(S.stsee && S.stsee.d === S.day && S.stsee.id[id]) ? null : k;   // stick: 한 번 본 뒤로는 늘 떠 있는 상태라 날마다 뽑지 않는다(본 그날은 그대로 둔다)
}
const stPerm = (id, k) => TALK[id].st[k].perm || !!(TALK[id].st[k].stick && tfOf(id)['see:' + k]);
// 개안 포션: 마신 날 처음 살핀 몇 사람(등급에 따라 EYEN)은 숨은 상태가 뜬다. 없던 상태는 생기고, 마력량이 모자라 안 보이던 것은 보인다. 이미 보이는 사람은 횟수를 안 쓴다
function eyeTry(id) {
  const e = S.eye, T = TALK[id]; if (!eyeLv() || e.id[id] || Object.keys(e.id).length >= EYEN[e.lv] || !PEOPLE[id] || !T || !T.st) return;
  if ((S.stcure && S.stcure.d === S.day && S.stcure.id[id]) || !Object.keys(T.st).some(k => !T.st[k].perm)) return;
  const cur = stateNow(id); if (cur && stSees(id, cur)) return;
  e.id[id] = 1; save();
}
const stSees = (id, k) => { const s = TALK[id].st[k], g = STATG[STAT[id][0]]; return (eyeOn(id) && !s.perm) || S.max >= (s.need !== undefined ? s.need : isFinite(g) ? g * STATE.half : 0); };
const stSeen = id => S.stsee && S.stsee.d === S.day && S.stsee.id[id], stSaid = id => S.stsaid && S.stsaid.d === S.day && S.stsaid.id[id];
const stHit = (ans, p) => ans.some(a => a[0] === 'm' ? !p.c && p.m === +a[1] : p.c === a);
// {it} 자리에 물건 이름을 넣고 뒤의 조사를 받침에 맞춘다(나무딱지예요 / 열독침이에요)
const itLine = (L, n) => L.replace(/\{it\}(이에요|이래요|이래|이야|이다)?/, (m, j) => `<b>${n}</b>` + (!j ? '' : (n.charCodeAt(n.length - 1) - 0xAC00) % 28 ? j : { 이에요: '예요', 이래요: '래요', 이래: '래', 이야: '야', 이다: '다' }[j]));
// 상태창 칸: 메인·서브는 그 얘기를 들어야 열린다(S.open). 가게 주인과 조연은 마력량이 등급 문턱을 넘으면 전부 열린다
const openOf = id => { S.open = S.open || {}; return S.open[id] || (S.open[id] = {}); };
const openUp = (id, cells) => (cells || '').split(' ').filter(Boolean).forEach(c => openOf(id)[c] = 1);
const shown = id => PEOPLE[id] && !openOf(id).name ? '???' : nameOf(id);
const cellNeed = (id, c) => c === 'rank' ? STATG[STAT[id][0]] : c === 'abil' ? STATG[STAT[id][0]] * 1.5 : 0;
// 오늘 꺼낼 수 있는 한 번짜리 말: 아직 안 열린 칸이 있고, 조건과 마력량이 맞는 것
const infoNow = id => (TALK[id].info || []).filter(L => L[1].split(' ').some(c => !openOf(id)[c]) && condOk(id, L[2]) && L[1].split(' ').every(c => S.max >= cellNeed(id, c)));
// 선물·선택지 반응 소리: 가장 좋아함 * / 좋아함 h / 그저 그럼 - / 싫어함 x. 하트가 반 칸 차면 하트 소리가 먼저 난다. sfx 는 (이름, 몇 초 뒤, 크기)
const REACT = { '*': 'gift-best', h: 'gift-like', '-': 'gift-ok', x: 'gift-bad' };
const affSnd = (r, g) => { let w = .2; if (r.half) { sfx('heart', w, .5); w += .4; } sfx(REACT[g || (r.got > 0 ? 'h' : '-')], w, .5); };
const talkSnd = r => { if (r.half) sfx('heart', .2, .4); };   // 말만 걸었을 때는 하트가 반 칸 찰 때만
// 박다니엘: 처음 만나 경고를 들은 뒤 상태창을 열면 한 번, 마력이 전부 빠지고 창이 닫힌다. 다시 말을 걸면 돌려준다
function zapCheck(id) {
  if (id !== 'daniel' || S.met.daniel === undefined || tfOf(id).zap) return false;
  tfOf(id).zap = 1; S.zmp = S.mp; S.mp = 0; hud(); save(); sfx('zap', 0, .8); fxOn('#app', 'fx-big'); return true;
}
let overTalk = false;   // 방금 건 말이 카운터 너머로 건 것인지
function meetKeep(id) {
  const off = (S.day - 1) % 7 === REST[id], T = KTALK[id];
  const side = id === 'humming' && !off && !overTalk;   // 허밍버드: 카운터 너머로 걸면 의뢰, 카운터를 돌아 들어가 걸면 여느 대화
  if (id === 'humming' && !off && !side) return humTalk();
  if (S.met[id] !== S.day) { S.met[id] = S.day; save(); }   // 말을 걸면 이름을 듣는다(상태창에 이름이 뜬다)
  const ab = aboutLeft(id, T), zen = id === 'humming' && ab.includes('zen') && !S.flag.zen;   // 젠 얘기는 아직 안 했으면 반드시 한다
  const line = zen ? aboutSay(id, T, 'zen') : ab.length && Math.random() < .4 ? aboutSay(id, T, pickOf(ab)) : off ? pickOf(T.off) : Math.random() < .25 ? pickOf(T.rest) : pickOf(side ? T.back : T.hi);
  save(); talk(id, KEEP[id].n, [line]);
}
// 조연: 한 번에 한 줄. 가진 대사를 차례로 돌려 말하고, 옆에 아는 메인·서브가 와 있으면 가끔 그 사람 얘기를 한다
// 옆에 있는 사람 얘기는 하루에 한 사람당 한 번만 한다
const aboutLeft = (id, T) => Object.keys(T.about || {}).filter(k => hereWith(id).includes(k) && !(S.cab && S.cab.d === S.day && S.cab.k[id + ':' + k]));
const aboutSay = (id, T, k) => { if (!S.cab || S.cab.d !== S.day) S.cab = { d: S.day, k: {} }; S.cab.k[id + ':' + k] = 1; if (id === 'humming' && k === 'zen') S.flag.zen = 1; return T.about[k]; };   // 허밍버드의 젠 얘기를 들으면 젠 30이 열린다
function meetCast(id) {
  if (id === 'unha' && overTalk) { if (S.met[id] !== S.day) { S.met[id] = S.day; save(); } return W.desk(); }   // 서운하: 창구 너머로 걸면 민원 창구, 옆으로 돌아가 걸면 여느 대사
  { const r = S.met[id] !== undefined && rankSay(id); if (r) return talk(id, CAST[id].n, [r]); }
  const T = CTALK[id], ab = aboutLeft(id, T); if (!S.cn) S.cn = {};
  const n = S.cn[id] || 0; let line;
  if (ab.length && n && Math.random() < .4) line = aboutSay(id, T, pickOf(ab)); else { line = T.hi[n % T.hi.length]; S.cn[id] = n + 1; }
  S.met[id] = S.day; save(); talk(id, CAST[id].n, [line]);
}
// 말 걸기: 하루 첫 대화에 호감이 오르고 인사 하나와 대사 하나를 말한다. 그 뒤로는 종료 대사만 나온다
function meet(id) {
  if (KEEP[id]) return meetKeep(id);
  if (CAST[id]) return meetCast(id);
  if (id === 'sosia' && dzOn()) { const z = dzOn(); return talk(id, shown(z.as), [z.line]); }   // 변장 중: 그 사람의 대사 한 마디만 되풀이한다
  if (id === 'enjeo' && S.scene === 'junk' && S.met[id] !== undefined) { const E = TALK.enjeo;
    // 선물도 줬고 의뢰 갈기도 다 썼는데 자꾸 말을 걸면: 그날 셋째부터 네 줄을 차례로 하고, 그 뒤는 여느 대사로 돌아간다
    if (S.gifted[id] === S.day && S.rrq && S.rrq.d === S.day && S.rrq.n >= JUNK.reqmax) { const g = S.ennag && S.ennag.d === S.day ? S.ennag : (S.ennag = { d: S.day, n: 0 }); g.n++; save();
      if (g.n >= 3 && g.n - 3 < E.nag.length) return talk(id, id, [E.nag[g.n - 3]], 1); }
    if (!overTalk) {   // 계산대를 돌아 옆에서 말을 걸면: 옆 대사를 차례로 한 줄씩. 조건이 안 맞는 줄은 건너뛴다
      let k = S.flag.ensi || 0, line = E.side[0][0];
      for (let c = 0; c < E.side.length; c++, k++) { const x = E.side[k % E.side.length]; if (!x[1] || x[1]()) { line = x[0]; k++; break; } }
      S.flag.ensi = k % E.side.length; save(); return talk(id, id, [line], 1);
    }
  }
  const T = TALK[id], n = id, tf = tfOf(id), ever = S.met[id] !== undefined, first = S.met[id] !== S.day;
  if (stEnd(id)) return talk(id, n, [STORY[id][stEnd(id)].end], 1);   // 스토리를 본 날은 그 스토리의 종료 대사만
  if (disg(id)) { const again = S.dsg === S.day; S.dsg = S.day; save(); return talk(id, n, [again ? DISG2 : pickOf(DISG)]); }
  if (G90[id] && S.story && S.story[id] && S.story[id][90] < S.day && !(S.g90 && S.g90[id])) {   // 메인 90 장비: 90 스토리를 본 다음 날부터 처음 걸 때 한 번
    const o = G90[id]; (S.g90 = S.g90 || {})[id] = 1; give(S.gear = S.gear || {}, o.k, 1); save(); talk(id, n, o.say, 1); sfx('gift-best'); say(`<b>${o.n}</b>을(를) 받았다.`); return; }
  { const lv = storyReady(id); if (lv) { if (first) { S.met[id] = S.day; talkSnd(addAff(id, AFF.talk)); } return storyPlay(id, lv); } }
  { const r = ever && rankSay(id); if (r) return talk(id, n, [r], 1); }   // 랭킹에서 진위에게 밀린 뒤 처음 걸면 한마디
  if (id === 'daniel' && tf.zap && !tf.zapfix) { tf.zapfix = 1; S.mp = Math.max(S.mp, S.zmp || 0); delete S.zmp; hud(); save(); return talk(id, n, T.zap, 1); }
  if (id === 'daniel' && rw2(id) && (S.day - 1) % 7 === 6 && S.scene === 'park' && S.swd !== S.day) { talk(id, n, ['왔냐. 하나 골라서 먹어라.']); talkS.sw = 1; talkS.chw = 1; return talkDraw(); }   // 박다니엘 120: 일요일 공원에서는 샌드위치부터 고른다. 다시 걸면 여느 대화다
  // 상태 대사는 덤이다: 상태창에서 상태를 본 뒤 말을 걸면 나오고, 맞는 포션을 받을 때까지 다시 걸 때마다 나온다. 늘 있는 상태(perm)는 한 번만 말한다
  const cur = stateNow(id), stl = cur && stSeen(id) && !(S.stcure && S.stcure.d === S.day && S.stcure.id[id]), pm = Object.keys(T.st || {}).find(k => stPerm(id, k) && tf['see:' + k] && !tf['said:' + k]);
  const stLine = () => { if (pm) { tf['said:' + pm] = 1; return pickOf(T.st[pm].say); } return pickOf(T.st[cur].say); };
  // 폭발 포션으로 머리가 바뀐 날: 메인·서브가 한 번씩 한마디 한다(초면에는 안 한다). 소시아는 제 머리와 같은 모양이면 다른 말을 한다
  const hk = hairNow(), hsay = ever && hk && T.hair && !(S.hairsaid && S.hairsaid.d === S.day && S.hairsaid.id[id]);
  const hairLine = () => { if (!S.hairsaid || S.hairsaid.d !== S.day) S.hairsaid = { d: S.day, id: {} }; S.hairsaid.id[id] = 1; return hk === 4 && T.hair4 ? T.hair4 : T.hair; };
  let L = [], ask = null;
  if (first) {
    S.met[id] = S.day; talkSnd(addAff(id, AFF.talk));
    if (!ever) { L = T.first.slice(); openUp(id, T.fo); if (L.length <= 2) L = L.concat(dayLines(id, 1)); }   // 초면: 첫인사와 일상 하나. 첫인사가 두 줄을 넘으면 일상은 뺀다
    else {   // 그 뒤: 인사 하나와 대사 하나. 대사 자리는 칸을 여는 말이 먼저고, 없으면 가끔 선택지, 아니면 일상
      L.push(S.scene === 'yard' && T.inv ? pickOf(T.inv) : tf.thx ? pickOf(T.thx) : lineOf(id, T.hi)); if (S.scene !== 'yard') delete tf.thx;   // 초대장으로 집 앞에 온 날은 인사가 그 대사다. 그 뒤 대사는 장소나 옆 사람을 타지 않는 것만 나온다(조건이 알아서 걸러진다)
      if (hsay) L.push(hairLine());
      if (pm || stl) L.push(stLine());
      const inf = infoNow(id);
      if (inf.length) { const I = pickOf(inf); L.push(I[0]); openUp(id, I[1]); }
      else if (Math.random() < STATE.ask && (ask = pickAsk(id))) L = L.concat(ask.q);
      else L = L.concat(dayLines(id, 1));
    }
  } else L = [pm || stl ? stLine() : hsay ? hairLine() : lineOf(id, T.end)];   // 같은 날 다시 걸면 종료 대사만
  save(); talk(id, n, L, 1, ask);
}
function giveTo(id, k) {
  if (S.gifted[id] === S.day) return;
  const T = TALK[id], tf = tfOf(id); let n, line, sk, rg, pg = 0;   // rg: 반응 소리, pg: 준 포션의 등급
  if (isD(k)) { const dk = k.slice(2), g = grade(id, dk); rg = g; n = AFF.gift[g]; line = dk === 'burnt' ? txt(T.gift.x[0]) : lineOf(id, T.gift[g]);   // 탄 요리에는 싫어함의 첫 줄만 쓴다(둘째 줄부터는 그 사람이 싫어하는 맛 얘기라서)
    (S.tried[id] = S.tried[id] || {})[dk] = g; if (g === '*') S.best[id] = 1; if (g === 'x') tf.hate = 1; sk = dk === 'burnt' || dk === 'mix' ? dk : 'd:' + DISH[dk].n; }
  else { const p = pp(k), cur = stateNow(id), st = cur && T.st[cur];
    if (st && st.ans && stHit(st.ans, p)) { n = STATE.aff; rg = '*'; line = pickOf(st.ok); tf.cure = 1; if (!S.stcure || S.stcure.d !== S.day) S.stcure = { d: S.day, id: {} }; S.stcure.id[id] = 1; }   // 상태에 맞는 포션: 하급이어도 크게 오른다
    else { n = AFF.potion[Math.max(p.t, p.ct || 0)]; line = lineOf(id, T.gift.p); sk = p.c ? 'c' + p.c : 'm' + p.m; pg = p.c ? p.ct : p.t; }
    if (id === 'jaun' && p.c === '15') S.flag.charm = 1; }
  const sv = sk && T.gift.sp && T.gift.sp[sk]; let L = [line];   // 그 물건을 받았을 때만 하는 말
  // { low, up, t, aff }: 등급이 t 이상이거나 호감이 aff 이상이면 up, 아니면 low(없으면 여느 포션 대사). js/talk4.js
  if (sv) { L = sv.first ? (tf['sp:' + sk] ? [pickOf(sv.again)] : sv.first.slice()) : sv.up ? ((sv.t && pg >= sv.t) || (sv.aff && affOf(id) >= sv.aff) ? [pickOf(sv.up)] : sv.low ? [pickOf(sv.low)] : L) : [pickOf(sv)]; tf['sp:' + sk] = 1; }
  lgive(k, -1); S.gifted[id] = S.day; affSnd(addAff(id, n), rg); save();
  win = null; talk(id, PEOPLE[id].n, L, 1);
}
function giveArt(id, a) {
  if (S.extra[id] === S.day || !S.art[a]) return;
  give(S.art, a, -1); S.extra[id] = S.day; affSnd(addAff(id, ARTS[a].aff), 'h'); if (a === 'ring') tfOf(id).ring = 1; save();
  win = null; talk(id, PEOPLE[id].n, [lineOf(id, TALK[id].gift[a === 'ring' ? 'ring' : 'art'])], 1);
}
const artLeft = a => ARTS[a].per === 'w' ? S.artbuy[a] !== 'w' + Math.floor((S.day - 1) / 7) : S.artbuy[a] !== S.day;

// ---------- 그림 조각
// 아이콘: game-icons.net 그림을 줄이지 않고 색만 입혀 그대로 띄운다(도트로 줄이면 깨져서 사용자가 이쪽을 골랐다)
function pixIcon(path, color) {
  const key = path + color; if (IC[key]) return IC[key];
  const t = SVG[path]; if (!t) return '';
  if (color === 'rainbow') return IC[key] = 'data:image/svg+xml,' + encodeURIComponent(t.replace(/currentColor/g, 'url(#rb)').replace(/(<svg[^>]*>)/, '$1<defs><linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6a6a"/><stop offset=".25" stop-color="#ffd24a"/><stop offset=".5" stop-color="#6fe07a"/><stop offset=".75" stop-color="#5fb4ff"/><stop offset="1" stop-color="#c58bff"/></linearGradient></defs>'));
  return IC[key] = 'data:image/svg+xml,' + encodeURIComponent(t.replace(/currentColor/g, color));
}
const ic = (path, color, px) => `<img class="icn" src="${pixIcon(path, color)}" alt="" style="width:${px}px;height:${px}px">`;
const dvec = (i, px) => `<svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="${DIRS[i].c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${DVEC[DIRS[i].k]}</svg>`;
const icol = id => ITEMS[id].col || DIRS[ITEMS[id].d].c;
const sic = (id, px) => stars(ic('misc/plant-seed', ITEMS[id].k === 'g' ? icol(id) : DIRS[ITEMS[id].d].c, px), matStar(id), px);   // 씨앗은 늘 방향 색(이삭밀은 열매만 누렇다)
// 성급(별): 아이콘 왼쪽 아래에 뜬다. 도트가 아니라 매끈한 별이다(7픽셀, 사이를 따로 안 띄운다. 별 모양이라 붙여도 틈이 보인다). 초반에 방향을 잡아 주는 표시라 대강 나눈다(사용자, 2026-12-08). 너무 작은 아이콘(28 미만)에는 안 붙인다
// 재료와 씨앗 1~4: 1 일반 작물·백색급·가게 한 방향짜리 / 2 섞인 작물·가게 두 방향짜리 / 3 진한 작물·균열 부산물 / 4 묵린만 재료·삼각 재료. 황금순은 5. 고유 재료는 별이 없다
const matStar = id => { const it = ITEMS[id]; return it.fx ? 0 : it.k === 'g' ? 5 : it.rf === 'o' || it.rf === 't' ? 4 : it.rift || it.k === 'd' ? 3 : it.rf === 'w' ? 1 : it.crop ? (it.k === 'm' ? 2 : 1) : it.g >= 30 ? 2 : 1; };
// 포션 1~5: 하급·중급·상급·최상급 = 1~4, 극 = 5. 만능은 제 등급보다 하나 더, 엘릭서는 무지개 별 다섯. 조합 포션은 낮은 쪽 등급을 따른다
const potStar = p => p.c === 'all' ? (p.ct === 4 ? 5 : p.ct + 1) : p.c ? (OPP.includes(p.c) ? 5 : p.ct) : p.t;
const stars = (html, n, px, rb) => !n || px < 28 ? html : `<span style="position:relative;display:inline-flex;flex:none">${html}<span style="position:absolute;left:-1px;bottom:-3px;display:flex;pointer-events:none${rb ? ';animation:starhue 2.4s linear infinite' : ''}">${`<svg viewBox="0 0 24 24" style="width:7px;height:7px;flex:none"><path fill="#ffb700" d="M12 1.2l3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L12 18l-6.6 3.6 1.4-7.4L1.3 9l7.5-.9z"/></svg>`.repeat(n)}</span></span>`;
// 가방 정렬: 솥의 방향 순서(불부터 시계 방향)가 먼저, 같은 방향 안에서는 별이 적은 것부터. 방향이 없는 것(황금순, 만물상 것)은 맨 뒤
const matDir = id => ITEMS[id].fx || ITEMS[id].k === 'g' ? 9 : ITEMS[id].d, matSort = (a, b) => matDir(a) - matDir(b) || matStar(a) - matStar(b);
const iic = (id, px) => stars(ic(ITEMS[id].ic, icol(id), px), matStar(id), px);
const bottle = p => { if (p.c === 'all') return 'b23'; if (p.c && OPP.includes(p.c)) return 'b22'; const t = (p.c ? p.ct : p.t) || 1; return t >= 4 ? 'b21' : 'b' + (!p.c ? 1 : p.c.length === 3 ? 4 : 3) + t; };
const pic = (p, px) => stars(ic('potion/' + bottle(p), p.c === 'all' ? (p.ct === 4 ? 'rainbow' : '#f4f6fb') : DIRS[p.m].c, px), potStar(p), px, p.c === 'all' && p.ct === 4);
const fic = (id, px) => FOODS[id] ? ic(FOODS[id].ic, FOODS[id].c, px) : iic(id, px);
const dic = (k, px) => ic(DISH[k].ic, DISH[k].c, px);
const aic = (a, px) => ic(ARTS[a].ic, ARTS[a].c, px);
// 마켓 진열: 포션은 포션 열쇠, 요리는 'd:' + 요리 열쇠
const isD = k => k.slice(0, 2) === 'd:';
const lname = k => isD(k) ? DISH[k.slice(2)].n : pname(pp(k)) + ctext(pp(k));
const lic = (k, px) => isD(k) ? dic(k.slice(2), px) : pic(pp(k), px);
const lval = k => isD(k) ? dval(k.slice(2)) : val(pp(k));
const ldem = k => isD(k) ? 1 : S.dem[pp(k).m];
const lgive = (k, n) => isD(k) ? give(S.dish, k.slice(2), n) : give(S.pot, k, n);
const potTabs = m => `<div class="tabs"><button class="${m === 'p' ? 'on' : ''}" data-a="potmode" data-x="p">포션 솥</button><button class="${m === 'c' ? 'on' : ''}" data-a="potmode" data-x="c">요리 솥</button></div>`;
const K = '<i class="k a"></i><i class="k b"></i><i class="k c"></i><i class="k d"></i>';
const tag = (i, t) => `<span class="tag" style="color:${DIRS[i].c}" aria-label="${DIRS[i].n} ${t}">${dvec(i, 14)}${t}</span>`;
const ttl = t => `<div class="ttl">${t}<button class="x" data-a="close" aria-label="닫기">✕</button></div>`;
function itags(id) {
  const it = ITEMS[id];
  return it.v.map((x, i) => !x ? '' : i === it.d || S.seen[id] ? tag(i, x) : '<span class="tag unk" style="padding:1px 6px">? ?</span>').join(' ');
}

// ---------- 화면 위쪽, 알림
// 위쪽 줄의 골드·칩은 100만부터 M·B·T로 줄여 쓴다(사용자, 2026-12-12). 유효 숫자 셋, 내림. 창 안의 숫자는 그대로 다 쓴다
const big = n => { if (!(n >= 1e6)) return '' + n; const u = n >= 1e12 ? 1e12 : n >= 1e9 ? 1e9 : 1e6, v = n / u, d = v >= 100 ? 0 : v >= 10 ? 1 : 2, f = 10 ** d; return (Math.floor(n / (u / f)) / f).toFixed(d) + (u === 1e12 ? 'T' : u === 1e9 ? 'B' : 'M'); };
function hud() {
  const on = Math.ceil(S.mp / cap() * 10);
  let seg = ''; for (let i = 0; i < 10; i++) seg += `<span class="${i < on ? 'on' : S.mp <= 0 ? 'low' : ''}"></span>`;
  const pop = lastGold !== null && lastGold !== S.gold; if (pop) S.gold < lastGold ? SND.buy() : SND.coin(); lastGold = S.gold;
  $('#hud').innerHTML = `<b class="num" style="white-space:nowrap">${S.day}일차 ${WD[(S.day - 1) % 7]}</b><span style="flex:1"></span><span class="coin"></span><span class="num${pop ? ' pop' : ''}" style="color:#ffd978">${big(S.gold)}</span>
${S.chip ? `<span class="chipc" style="margin-left:4px"></span><span class="num" style="color:#ffb0a8">${big(S.chip)}</span>` : ''}<span class="sub" style="margin-left:6px">MP</span><span class="seg" role="img" aria-label="마력 ${Math.floor(cap())} 중 ${Math.floor(S.mp)}">${seg}</span><span class="num">${Math.floor(S.mp)}<span style="color:#4d6f9f">/${Math.floor(cap())}</span></span>`;
}
let tt;
function say(t) { if (performance.now() - sndT > 150) SND.note(); const e = $('#toast'); e.innerHTML = t; e.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => e.style.display = 'none', 2600); }
// 같은 창을 다시 그릴 때(사고팔기 등)는 내려 둔 자리를 지킨다
function open(name, html, solid) { const e = $('#win'), ob = e.querySelector('.wbody'), keep = win === name && e.style.display !== 'none' && ob ? ob.scrollTop : 0; win = name; $('#mm').classList.remove('on'); e.className = solid ? 'solid' : ''; e.innerHTML = `<div class="wbody">${html}</div><button class="wclose" data-a="close">닫기</button>`; e.style.display = 'flex'; if (keep) e.querySelector('.wbody').scrollTop = keep; held = null;
  if (!(history.state && history.state.w)) history.pushState({ w: 1 }, ''); }
// 토벌에 실패한 날: 화면이 어두워지고 집 침대 옆으로 옮겨진 뒤 평소 잘 때처럼 정산이 뜬다
const failHome = () => { S.scene = 'room'; S.px = 8; S.py = 6; S.dir = 2; anim = null; };
function failOut() { const e = $('#win'); win = 'fading'; e.className = 'solid'; e.innerHTML = '<div style="flex:1;background:#000;opacity:0;transition:opacity .8s"></div>'; e.style.display = 'flex';
  requestAnimationFrame(() => requestAnimationFrame(() => { const d = e.firstChild; if (d) d.style.opacity = 1; })); setTimeout(() => { failHome(); settle(); }, 1100); }
let meBack = null;   // 메뉴 상태창 목록에서 사람을 열었을 때 그 목록의 스크롤 자리
let mapBack = null;   // 지도에서 탐색·토벌·마주침으로 들어갔으면, 끝나고 창을 닫을 때 그 구역 지도를 다시 연다
function close() { meBack = null; mapPick = null; const aft = win === 'talk' && talkS && !talkS.story ? talkS.after : null; if (aft) { talkS.after = null; talkS = null; } if (win === 'talk') cutBack(); if (win === 'codex' && C.back) { const b = C.back; C.back = 0; return b === 2 ? W.pot() : W.cook(); } if (!win) return;
  if (win === 'fading') return;
  if (win === 'hunted' && S.fail === S.day) { mapBack = null; return failOut(); }   // 토벌에 실패한 날은 여기서 끝난다
  if (mapBack !== null && win !== 'map' && win !== 'hunting') { const z = mapBack; mapBack = null; talkS = null; $('#mm').style.display = ''; W.map(z); return; }
    // 이미 닫혀 있으면 아무것도 안 한다(뒤로가기를 두 번 부르지 않게)
  win = null; sel = null; $('#mm').style.display = ''; $('#win').style.display = 'none'; hud(); save(); setTimeout(() => { if (!win && history.state && history.state.w) history.back(); }, 0); if (aft) aft(); }
// 대화 화면: 장면을 가라앉히고 그 위에 스탠딩을 세운다. 그림은 assets/stand (한 칸이 화면 1픽셀). STAND 에 없는 사람은 스탠딩 없이 대사만 뜬다
const STAND = { daniel: '박다니엘', geiz: '가이츠', theo: '테오도르', jaun: '허자운', sosia: '소시아',
  juhwan: '방주환', akasha: '헌터 아카샤', noah: '노아', enjeo: '엔저', sion: '시온', ain: '아인', juho: '박주호', bore: '연보레', zen: '젠', humming: '허밍버드', unha: '서운하', papili: '파필리', hornet: '호넷' };
const standOn = id => !!STAND[id] && !(KEEP[id] && (S.day - 1) % 7 === REST[id]);   // 가게 주인은 쉬는 날에 스탠딩이 안 뜬다(허밍버드)
let talkS = null;
function talk(who, name, lines, menu, ask) { if (PEOPLE[who] && !(who === 'sosia' && dzOn())) name = null; talkS = { who, name, q: lines.slice(), menu: PEOPLE[who] ? menu : 0, ask: ask || null }; win = 'talk'; $('#mm').classList.remove('on'); $('#mm').style.display = 'none'; held = null; if (!(history.state && history.state.w)) history.pushState({ w: 1 }, ''); talkNext(); }
function talkNext() {
  if (talkS && talkS.lock) return;
  if (talkS && talkS.chw) { talkS.chw = 0; return talkDraw(); }   // 선택지는 대사를 먼저 읽고 한 번 더 눌러야 뜬다(사용자, 2026-12-10)
  if (talkS && (talkS.ch || talkS.sw)) return;
  if (talkS && talkS.ask && talkS.line !== undefined && !talkS.q.length) return;   // 선택지가 떠 있으면 골라야 넘어간다
  if (talkS && talkS.story) return talkS.q.length ? storyNext() : storyOut();
  if (!talkS || !talkS.q.length) { if (!(talkS && talkS.after)) talkS = null; return close(); }
  talkS.line = talkS.q.shift(); talkS.stat = 0; if (talkS.ask && !talkS.q.length) talkS.chw = 1; talkDraw();
}
function talkDraw() {
  const e = $('#win'), id = talkS.who, line = talkS.line, last = !talkS.q.length; e.className = 'talk';
  let acts = '';
  const st = talkS.story, sp = st ? talkS.sp : null, own = !st || sp === PEOPLE[id].n || sp === '???' || sp === talkS.nm, nar = st && sp === '';
  const dzt = !st && id === 'sosia' && !!dzOn();
  const img = nar || dzt ? '' : talkS.img || (st && !own ? SPK[sp] || '' : disg(id) && !talkS.und ? 'sion' : standOn(id) ? id : ''), nm = nar ? '' : dzt ? talkS.name : st && !own ? sp : talkS.nm || (sp === '???' || (disg(id) && !st) ? '???' : talkS.name || shown(id));
  // 선택지는 스탠딩 가슴팍(상태창이 뜨는 자리)에 뜬다. 선물·특수 단추·떠나기는 대화 상자 아래 그대로
  let pick = '';
  if (talkS.chw) acts = '';
  else if (talkS.ch) pick = talkS.ch.o.map((o, i) => `<button class="btn" data-a="spick" data-x="${i}">${o[0]}</button>`).join('');
  else if (st && !last) acts = '';
  else if (talkS.sw) pick = Object.keys(SW).map(k => `<button class="btn" data-a="sw" data-x="${k}">${SW[k]}</button>`).join('');
  else if ((disg(id) || dzt) && !st) acts = `<div class="tacts"><button class="btn" data-a="talkend">떠나기</button></div>`;
  else if (talkS.ask && last) pick = talkS.ask.o.map((o, i) => `<button class="btn" data-a="pick" data-x="${i}">${o[0]}</button>`).join('');
  else if (talkS.menu === 'enc' && last) acts = `<div class="tacts"><button class="btn" data-a="talkend">돌아가기</button></div>`;
  else if (talkS.menu && last) acts = `<div class="tacts">${S.gifted[id] !== S.day ? `<button class="btn y" data-a="gift" data-x="${id}">선물</button>` : S.extra[id] !== S.day && Object.keys(S.art).length ? `<button class="btn y" data-a="gift" data-x="${id}">장신구</button>` : '<button class="btn" disabled>선물함</button>'}${id === 'enjeo' && S.scene === 'junk' ? `<button class="btn" data-a="rereq">의뢰 갈기 <span class="num" style="color:#ffd978">${JUNK.req}</span></button>` : ''}${RWB[id] && rw(id) ? `<button class="btn" data-a="rw" data-x="${id}">${RWB[id]}</button>` : ''}<button class="btn" data-a="talkend">떠나기</button></div>`;
  // B 단추는 대화 상자에 가려서 안 눌리니 상자 모서리에 같은 일을 하는 단추를 둔다
  const once = talkS.once || ''; talkS.once = '';
  e.innerHTML = `<div class="tstage${talkS.gray ? ' gray' : ''}"${talkS.dark ? ' style="background:#05080f"' : ''}>${img ? `<img class="px" src="assets/stand/${img}.png" alt="">` : ''}${talkS.rain ? '<i class="tov rain"></i>' : ''}<i class="tov${talkS.dk ? ' dk' : ''}${once ? ' ' + once : ''}"></i>${st ? `<i class="bar t ${talkS.bar}"></i><i class="bar b ${talkS.bar}"></i>` : ''}${talkS.stat ? statHtml(id) : pick ? `<div class="tpick">${pick}</div>` : ''}</div><div class="tbox${talkS.gl ? ' glitch' : ''}"><b class="tname"${nm ? '' : ' style="visibility:hidden"'}>${nm || '-'}</b>${st ? '' : '<button class="tb" data-k="b" aria-label="상태창">B</button>'}<button class="ttext" data-a="talknext"><span${nar ? ' class="nar"' : ''}>${talkS.typ ? '' : line}</span>${acts || pick ? '' : '<i class="tnext">▼</i>'}</button>${acts}</div>`;
  e.style.display = 'flex'; if (st && talkS.bar === 'in') talkS.bar = 'on';
  if (talkS.typ) { talkS.typ--; const sp2 = e.querySelector('.ttext span'), tx = line, me = talkS; let i = 0; clearInterval(typT);
    // 아직 안 찍힌 글자도 안 보이게 자리를 잡아 둔다(찍히던 낱말이 다음 줄로 튀지 않게)
    const rest = document.createElement('i'); rest.style.cssText = 'visibility:hidden;font-style:normal'; rest.textContent = tx; const done = document.createTextNode(''); sp2.textContent = ''; sp2.append(done, rest);
    typT = setInterval(() => { i += 2; if (talkS !== me || me.line !== tx || !sp2.isConnected) return clearInterval(typT); done.data = tx.slice(0, i); rest.textContent = tx.slice(i); if (i >= tx.length) clearInterval(typT); }, 16); }
}
// ---------- 호감 스토리. 대본은 js/story.js (docs/스토리/*.txt 에서 만든다). 호감이 30·60·90·120에 닿고 조건이 맞을 때 말을 걸면 시작한다. 숫자는 전부 임시
let typT = 0;
const SPK = { 박주호: 'juho' };   // 스토리에 끼는 다른 사람의 스탠딩. 없는 사람은 이름표만 뜬다
const stLv = (id, lv) => (S.story && S.story[id] && S.story[id][lv]) || 0;   // 그 스토리를 본 날
const potFind = f => Object.keys(S.pot).find(k => S.pot[k] > 0 && f(pp(k)));
const SCOND = {
  daniel30: () => S.scene === 'park' && hereWith('daniel').includes('juho'), daniel60: () => cnt('hin') >= 1, daniel90: () => !!tfOf('daniel').alias, daniel120: () => S.scene === 'park',
  geiz30: () => S.scene === 'market', geiz60: () => cnt('hfail') >= 1 || !!S.fail, geiz120: () => !!stLv('theo', 60),
  sosia30: () => S.scene === 'lobby' && Object.keys(PEOPLE).filter(k => S.met[k] !== undefined).length >= 5, sosia60: () => S.scene === 'lobby' && cnt('gov') >= 3, sosia90: () => S.scene === 'lobby', sosia120: () => S.scene === 'lobby' && [0, 3].includes((S.day - 1) % 7),
  jaun30: () => S.scene === 'shops' && (S.day - 1) % 7 !== REST.gwak, jaun60: () => cnt('shop') >= 5,
  juhwan30: () => !!(S.zg && S.zg.spoon), juhwan60: () => S.sk >= 10, akasha30: () => !!tfOf('akasha').cure, noah30: () => S.scene === 'gym', noah60: () => !!tfOf('noah').cure,
  sion30: () => !!potFind(p => p.c === '12'), sion60: () => S.mp < 1, juho30: () => !!(S.read && S.read.daniel), juho60: () => cnt('hwin') >= 1, theo30: () => ((S.cn && S.cn.pino) || 0) >= 2, theo60: () => !!stLv('geiz', 30),
  zen30: () => !!S.flag.zen, zen60: () => !!potFind(p => !p.c && p.m === 2 && p.t >= 2), bore30: () => S.met.garam !== undefined, bore60: () => !!tfOf('bore')['see:wash'] && !!potFind(p => stHit(TALK.bore.st.wash.ans, p)),
  ain30: () => S.scene === 'tavern', ain60: () => cnt('hwin') >= 3, enjeo30: () => !!S.jsc, enjeo60: () => cnt('junkd') >= 13
};
// 지금 볼 수 있는 스토리의 단계(없으면 0). 앞 단계를 본 다음 날부터 다음 단계가 열린다. 집 앞에서는 안 한다
function storyReady(id) {
  const D = typeof STORY !== 'undefined' && STORY[id]; if (!D || !PEOPLE[id] || S.scene === 'yard') return 0;
  const lv = [30, 60, 90, 120].find(v => D[v] && !stLv(id, v)); if (!lv || affOf(id) < lv || (lv > 30 && stLv(id, lv - 30) >= S.day) || ((S.affd && S.affd[id] && S.affd[id][lv]) || 0) >= S.day) return 0;   // 호감이 그 단계에 닿은 다음 날부터
  const c = SCOND[id + lv]; return !c || c() ? lv : 0;
}
const storyAt = (k, id) => { const sc = S.scene; S.scene = k; const r = storyReady(id); S.scene = sc; return r; };   // 그 장소에 가면 볼 수 있는가(지도 말풍선)
const stEnd = id => S.stend && S.stend.d === S.day && S.stend.id[id];
// 소시아 120: 월·목 로비에 시온의 모습으로 서 있다. 상태창을 열어야 스토리가 시작된다
const disg = id => id === 'sosia' && S.scene === 'lobby' && !stEnd(id) && storyReady(id) === 120;
const DISG = ['접수 창구는 안쪽입니다.', '외래 진료입니까. …오늘은 진료가 없습니다.', '건강을 챙기십시오, 진위… 서포터님.'], DISG2 = '사적인 진료는 보지 않습니다.';
const huntsLeft = () => Object.keys(huntsToday()).filter(z => +z && huntOpen(z));
// 스토리에 쓸 색 균열이 하나도 없으면 하나를 띄운다(박다니엘 60, 아인 60)
function huntSpawn(force) {
  if (!force && huntsLeft().length) return; const wr = riftsToday(), cur = huntsToday(), z = Object.keys(WHITE).map(Number).filter(k => !wr.includes(k) && !cur[k]); if (!z.length) return;
  const cp = S.hcp === undefined ? S.cp : S.hcp, own = Math.max(0, HUNT.colors.map(c => cp >= HUNT[c].cp * HUNT.step[0]).lastIndexOf(true)), a = ri(SIT.rift.length); let b = ri(SIT.team.length);
  while (SIT.team[b][1] === SIT.rift[a][1]) b = (b + 1) % SIT.team.length;
  S.xh = { d: S.day, z: z[ri(z.length)], o: { col: HUNT.colors[own], mob: MOBS[ri(MOBS.length)], sit: [SIT.rift[a], SIT.team[b]] } }; save();
}
function storyPlay(id, lv, stat) {   // stat: 상태창을 연 채로 시작한다(소시아 120)
  if (lv === 60 && (id === 'daniel' || id === 'ain')) huntSpawn();
  const ts = talkS = { who: id, name: null, q: STORY[id][lv].L.slice(), menu: 1, ask: null, story: { id, lv }, und: id === 'sosia' && lv === 120 ? 0 : 1, lock: 1, bar: 'in' };
  if (id === 'sosia' && lv === 120) talkS.img = 'sion';
  win = 'talk'; $('#mm').classList.remove('on'); $('#mm').style.display = 'none'; held = null; if (!(history.state && history.state.w)) history.pushState({ w: 1 }, '');
  // 컷씬 들어가기: 화면이 어두워졌다가, 밝아지면서 위아래 검은 띠가 내려온다. 그동안은 눌러도 반응이 없다
  cutOn(1); later(() => { if (talkS !== ts || win !== 'talk') return cutOn(0); storyNext(); if (stat) { ts.stat = 1; talkDraw(); } cutOn(0); later(() => { ts.lock = 0; }, 450); }, 330);
}
// 회상 포션을 마신 날 잠자리에 들면 본 스토리 하나를 꿈으로 다시 본다. 어두운 화면 위에서 흐르고, 끝나면 여느 날처럼 정산으로 간다
const dreamOn = () => S.dream === S.day, ORD = ['첫', '두', '세', '네', '다섯', '여섯'];
function dreamPlay(id, lv) {
  const ts = talkS = { who: id, name: null, q: STORY[id][lv].L.slice(), menu: 1, ask: null, story: { id, lv, fin: 1, re: 1 }, und: id === 'sosia' && lv === 120 ? 0 : 1, lock: 1, bar: 'in', dark: 1 };
  if (id === 'sosia' && lv === 120) talkS.img = 'sion';
  win = 'talk'; $('#mm').classList.remove('on'); $('#mm').style.display = 'none'; held = null; if (!(history.state && history.state.w)) history.pushState({ w: 1 }, '');
  cutOn(1); later(() => { if (talkS !== ts || win !== 'talk') return cutOn(0); storyNext(); cutOn(0); later(() => { ts.lock = 0; }, 450); }, 330);
}
// 컷씬 안에서만 장소를 옮긴다. 원래 자리는 S.cutb 에 적어 두고 스토리가 끝나면(중간에 닫아도) 돌아온다. 옮겨 간 곳에는 사람을 세우지 않는다
function cutGo(sc, x, y, d) { if (!S.cutb) S.cutb = [S.scene, S.px, S.py, S.dir]; S.scene = sc; S.px = x; S.py = y; S.dir = d; anim = null; }
function cutBack() { if (!S.cutb) return; [S.scene, S.px, S.py, S.dir] = S.cutb; delete S.cutb; anim = null; }
const later = (f, ms) => typeof NOWAIT !== 'undefined' ? f() : setTimeout(f, ms);   // 검사 도구에서는 기다리지 않는다
const cutOn = on => { const c = $('#cut'); if (c) c.classList.toggle('on', !!on); };
// 컷씬 나가기: 띠가 걷히고, 어두워졌다 밝아지면 원래 자리다
function storyOut() {
  const ts = talkS; if (!ts || ts.lock) return; ts.lock = 1; ts.bar = 'out'; talkDraw();
  later(() => { if (talkS !== ts || win !== 'talk') return; cutOn(1); later(() => { if (talkS === ts && win === 'talk') { talkS = null; cutBack(); close(); if (ts.story.re) settle(); } cutOn(0); }, 330); }, 380);
}
function storyFx(code) {
  const re = talkS.story && talkS.story.re;   // 회상: 장소는 안 옮기고(어두워졌다 밝아지기만), 기록을 남기는 효과는 다시 안 일어난다
  code.split(' ').forEach(c => {
    if (re && (c === 'mpfull' || c === 'openname' || c === 'realname' || c === 'recipe')) return;
    if (c === 'shake') fxOn('#app', 'fx-shake'); else if (c === 'thud') { sfx('anvil', 0, .8); fxOn('#app', 'fx-big'); } else if (c === 'zap') { sfx('zap', 0, .6); talkS.once = 'flash'; }
    else if (c === 'gym') { if (re) talkS.once = 'fade'; else cutGo('gym', 7, 7, 3); } else if (c === 'flash' || c === 'fade') talkS.once = c; else if (c === 'dark1' || c === 'dark0') talkS.dk = c === 'dark1'; else if (c === 'gray1' || c === 'gray0') talkS.gray = c === 'gray1';
    else if (c === 'glitch1' || c === 'glitch0') { talkS.gl = c === 'glitch1'; if (talkS.gl) sfx('zap', 0, .35); } else if (c === 'rain') talkS.rain = 1; else if (c.slice(0, 4) === 'fast') talkS.typ = +c[4];
    else if (c.slice(0, 5) === 'name:') talkS.nm = c.slice(5) || null; else if (c.slice(0, 6) === 'stand:') talkS.img = c.slice(6) || null;
    else if (c === 'mpfull') { S.mp = cap(); hud(); } else if (c === 'openname') openUp('bore', 'name'); else if (c === 'realname') tfOf('daniel').real = 1; else if (c === 'recipe') storyRecipe(talkS.who);
  });
}
function storyNext() {
  let it = talkS.q.shift();
  while (it && it.fx) { storyFx(it.fx); it = talkS.q.shift(); }
  if (it && it.by) it = (it.o[(talkS.sv || S.sv || {})[it.by] | 0] || it.o[0])[1];
  if (!it) { storyDone(); return storyOut(); }
  talkS.sp = it[0]; talkS.line = it[1]; talkS.stat = 0; const nx = talkS.q[0];
  if (nx && nx.o && !nx.by) talkS.ch = talkS.q.shift();
  else if (nx && nx.fx === 'cut') { talkS.q.shift(); const zs = talkS.story.re ? [] : huntsLeft(); if (zs.length) talkS.ch = { cut: zs, o: zs.map(z => [zname(z) + ' ' + huntsToday()[z].col + '색급', null]) }; }
  if (talkS.ch) talkS.chw = 1;
  if (!talkS.q.length && !talkS.ch) storyDone();
  talkDraw();
}
// 선택지: 호감은 안 움직인다. 고른 것에 따라 바로 다음 창 하나만 다르다
function storyPick(i) {
  const c = talkS && !talkS.lock && !talkS.chw && talkS.ch; if (!c) return; talkS.ch = null;
  if (c.cut) { const z = c.cut[+i]; if (!S.hunted || S.hunted.d !== S.day) S.hunted = { d: S.day, z: {} }; S.hunted.z[z] = 1; }
  else { if (c.key) (talkS.story.re ? (talkS.sv = talkS.sv || Object.assign({}, S.sv)) : (S.sv = S.sv || {}))[c.key] = +i; talkS.q.unshift(c.o[+i][1]); if (c.o[+i][2]) talkS.q.unshift({ fx: c.o[+i][2] }); }
  save(); storyNext();
}
// ---------- 호감 60 보상: 60 스토리를 본 뒤로 켜진다. 단추형 일곱(대화 창 단추), 규칙형 일곱. 숫자는 전부 임시(기획 「호감 60 보상」)
const rw = id => !!stLv(id, 60);
const RWB = { daniel: '인솔 요청', juhwan: '재연금', akasha: '정보', sion: '검진', jaun: '공동 구매', ain: '균열 절단', juho: '각연 지원' };
const RWDAY = { daniel: 1, sion: 1, jaun: 1, ain: 1 };   // 하루 한 번
const rwUsed = id => RWDAY[id] && S.rwd && S.rwd.d === S.day && S.rwd.id[id];
const rwUse = id => { if (!S.rwd || S.rwd.d !== S.day) S.rwd = { d: S.day, id: {} }; S.rwd.id[id] = 1; };
const dc = g => S.disc === S.day ? Math.max(1, Math.round(g * .8)) : g;   // 허자운 공동 구매: 그날 골드로 사는 가게 값 20% 내림
const RWL = {
  daniel: { ask: '산책 갈 곳은 골랐나. 어디로 걸을지 말해라.', used: '산책은 하루에 한 번이다. 내일 다시 말해라.', none: '오늘은 걸어 볼 만한 균열이 없군. 다음에 말해라.' },
  ain: { ask: '남는 허가가 있어. 어느 걸 가를지 골라.', used: '오늘 허가는 이미 썼어. 내일 남으면 말해.', none: '지금은 가를 게 없어. 균열이 뜨면 말해.', done: '됐어. 조금 있으면 다른 곳에서 뜰 거야.' },
  juhwan: { ask: '재료로 돌릴 포션 가져왔어? 어느 병인지 골라 봐.', none: '돌릴 포션이 한 병도 없잖아. 가져오면 돌려 줄게.' },
  akasha: { ask: '누가 궁금해요? 카드에서 찾아볼게요.', none: '아는 사람은 오늘 다 나와 있네요. 찾아볼 카드가 없어요.' },
  sion: { done: '검진을 해 드리겠습니다. 손을 주십시오. …됐습니다. 마력이 다 찼을 겁니다.', used: '검진은 하루에 한 번입니다. 내일 다시 오십시오.' },
  jaun: { done: '오늘 주문에 진위 씨 것도 같이 올려 둘게요. 오늘 하루는 가게 값이 내려갈 거예요.', used: '오늘 주문에는 이미 올려 뒀어요. 가게에 가시면 내려간 값으로 나올 거예요.' },
  juho: { done: '다음 균열에 맞춰 길드원 한 명을 보내 두겠습니다.', used: '보낸 사람이 아직 대기 중입니다. 균열에 다녀오신 뒤에 다시 말씀해 주십시오.' }
};
const GAK = { 자: '문단세: 각연의 부길드장 문단세입니다. 길드장님의 요청을 받고 왔습니다.', 적: '명요한: 서쳐 명요한입니다. 앞장서겠습니다.', 황: '윤 강: 지원 필요하다며? 윤 강이다. 난 이미 준비 끝이야!', 녹: '구검성: 구검성입니다. 길을 여는 건 맡겨주십시오.', 청: '류서혈: 류서혈. 간다.' };
const GAKID = { 자: 'dansae', 적: 'yohan', 황: 'kang', 녹: 'geomseong', 청: 'seohyeol' };
let mapPick = null;   // 인솔 요청·균열 절단: 지도에서 균열을 고르는 중이면 그 사람
const DAYN = '월화수목금토일';
// 아카샤 정보: 그 사람이 가장 빨리 나오는 날과 장소(내일부터 두 주 안)
function whenOut(id) { for (let d = S.day + 1; d <= S.day + 14; d++) for (const k in PLACES) if (whoAt(k, d).some(p => p.id === id)) return `${d - S.day === 1 ? '내일' : DAYN[(d - 1) % 7] + '요일에'} ${PLACES[k].name}`; return null; }
// 재연금: 포션 등급에 따라 그 방향의 재료가 한두 개 나온다
function recycle(k) {
  const p = pp(k), t = Math.min(4, Math.max(1, p.t, p.ct || 0)), dirs = p.c === 'all' ? [0, 1, 2, 3, 4, 5] : p.c ? p.c.split('').map(Number) : [p.m], out = [];
  const pool = (kind, d) => Object.keys(ITEMS).filter(i => !ITEMS[i].rift && ITEMS[i].k === kind && ITEMS[i].v && ITEMS[i].v[d]), rift = Object.keys(RIFTMAT).filter(i => RIFTMAT[i].rf === 'w' || RIFTMAT[i].rf === 't'), gold = Object.keys(ITEMS).find(i => ITEMS[i].k === 'g');
  const add = i => { if (i) { give(S.inv, i, 1); out.push(ITEMS[i].n); } }, one = tier => { const d = pickOf(dirs); for (let q = tier; q >= 0; q--) { const c = q === 3 ? rift : pool('bmd'[q], d); if (c.length) return add(pickOf(c)); } };
  if (p.c && OPP.includes(p.c)) { add(gold); one(2); } else if (p.c === 'all' && p.ct === 4) { add(gold); add(pickOf(rift)); add(pickOf(rift)); }
  else { const W = [[1, 0, 0, 0], [.6, .4, 0, 0], [.3, .4, .3, 0], [0, .3, .5, .2]][t - 1], n = t === 1 ? 1 : t === 2 ? 1 + ri(2) : 2; for (let j = 0; j < n; j++) { let r = Math.random(), q = 0; while (q < 3 && r >= W[q]) r -= W[q++]; one(q); }
    if (p.c && TRI.includes(p.c) && t >= 3 && out.length && Math.random() < .1) { const last = Object.keys(ITEMS).find(i => ITEMS[i].n === out[out.length - 1]); give(S.inv, last, -1); out.pop(); add(p.c === '024' ? 'steamrock' : 'venomquill'); } }   // 삼각 포션은 상급부터 10%로 재료 하나가 삼각 재료로 바뀐다
  give(S.pot, k, -1); sfx('plop'); save(); return out;
}
const rwRow = (label, x, sub) => `<div class="row"><span class="g">${label}${sub ? `<small>${sub}</small>` : ''}</span><button class="btn y" data-a="rwgo" data-x="${x}">고른다</button></div>`;
function rwOpen(id) {
  const L = RWL[id], nm = PEOPLE[id].n, tell = t => { win = null; talk(id, nm, [t], 1); };
  if (rwUsed(id)) return tell(L.used);
  if (id === 'sion') { S.mp = cap(); S.over = 0; rwUse(id); sfx('potion-ok'); hud(); save(); return tell(L.done); }
  if (id === 'jaun') { S.disc = S.day; rwUse(id); save(); return tell(L.done); }
  if (id === 'juho') { if (S.gak) return tell(L.used); S.gak = 1; save(); return tell(L.done); }
  let rows = '';
  if (id === 'daniel' || id === 'ain') { const zs = huntsLeft(); if (!zs.length) return tell(L.none); talkS = null; mapPick = id; return W.map(+zs[0]); }
  if (id === 'juhwan') rows = Object.keys(S.pot).map(k => rwRow(pname(pp(k)), id + '|' + k, '가진 것 ' + S.pot[k])).join('');
  else if (id === 'akasha') { const here = {}; Object.keys(PLACES).forEach(k => whoNow(k).forEach(p => { if (!p.as) here[p.id] = 1; })); rows = Object.keys(PEOPLE).filter(k => k !== 'enjeo' && S.met[k] !== undefined && !here[k]).map(k => rwRow(shown(k), id + '|' + k)).join(''); }
  if (!rows) return tell(L.none);
  talkS = null; open('rw', `${ttl(RWB[id])}<div class="sub">${nm}: ${L.ask}</div>${rows}`);
}
function rwGo(x) {
  const [id, a] = x.split('|'), nm = PEOPLE[id].n, tell = t => { win = null; talk(id, nm, [t], 1); };
  mapPick = null;
  if (id === 'daniel') { if (!huntOpen(a)) return; rwUse(id); huntS = { z: +a, pot: [null, null], comp: 'daniel', lead: 1 }; return hunt(); }
  if (id === 'ain') { if (!huntOpen(a)) return; rwUse(id); if (!S.hunted || S.hunted.d !== S.day) S.hunted = { d: S.day, z: {} }; S.hunted.z[a] = 1; delete S.xh; huntSpawn(1); sfx('zap', 0, .6); save(); return tell(RWL.ain.done); }
  if (id === 'juhwan') { if (!S.pot[a]) return; const out = recycle(a); rwOpen(id); return say('나온 것: ' + (out.join(', ') || '없음')); }
  if (id === 'akasha') { const w = whenOut(a); return tell(w ? `${shown(a)} 씨는 ${w}에 가장 먼저 나올 거예요.` : `${shown(a)} 씨는 두 주 안에는 나오는 날이 안 보이네요.`); }
}
// 젠: 빌런 쪽 주간 대량 의뢰(환혹·치유·매혹·폭발). 값을 더 쳐 준다
function vilWeek() { if (!rw('zen') || !S.wk || S.wk.vil) return; const q = pickOf([{ d: 5, t: 1 }, { d: 2, t: 1 }, { c: '15', ct: 1 }, { c: '05', ct: 1 }]), n = REQ.bulkN[0] + ri(REQ.bulkN[1] - REQ.bulkN[0] + 1);
  S.wk.vil = Object.assign(q, { n, g: Math.round((q.c ? BASE[1] * REQ.pay * 2 : reqG(q.d, q.t)) * n * REQ.bulkPay * 1.3) }); save(); }
// 30 보상: 그 사람이 좋아하는 요리 가운데 아직 모르는 것 하나의 조리법. 다 알면 그 요리 하나
function storyRecipe(id) {
  const L = tasteOf(id).like.filter(k => DISH[k]), c = L.filter(k => !knowD(k)); if (!L.length) return;
  const k = pickOf(c.length ? c : L); if (c.length) { (S.rec = S.rec || {})[k] = 1; (S.tried[id] = S.tried[id] || {})[k] = 'h'; } else give(S.dish, k, 1);
  sfx('book', .1, .6); say((c.length ? '조리법: ' : '') + `<b>${DISH[k].n}</b>`);
}
function storyDone() {
  const st = talkS.story; if (!st || st.fin) return; st.fin = 1; const id = st.id, lv = st.lv, use = k => { if (k) give(S.pot, k, -1); return k; };
  ((S.story = S.story || {})[id] = S.story[id] || {})[lv] = S.day; if (!S.stend || S.stend.d !== S.day) S.stend = { d: S.day, id: {} }; S.stend.id[id] = lv;
  if (lv === 30 && id !== 'enjeo') storyRecipe(id);
  if (id === 'sion' && lv === 30) { const k = potFind(p => p.c === '12'); if (k) { S.gold += val(pp(k)); lastGold = S.gold; use(k); } }
  if (id === 'zen' && lv === 60) use(potFind(p => !p.c && p.m === 2 && p.t >= 2));
  if (id === 'bore' && lv === 60 && use(potFind(p => stHit(TALK.bore.st.wash.ans, p)))) { tfOf(id).cure = 1; if (!S.stcure || S.stcure.d !== S.day) S.stcure = { d: S.day, id: {} }; S.stcure.id[id] = 1; }
  hud(); save();
}
// ---------- 상태창. 여는 데 마력은 안 든다. 보이는 칸은 마력량에 달렸고, 못 여는 칸은 ??? 로만 뜬다(얼마나 필요한지는 안 알려 준다)
function statHtml(id) {
  const st = id === 'theo' && stLv('geiz', 120) ? STAT.geiz : STAT[id] || ['-', '', ''], need = id === 'theo' && st === STAT.geiz ? 0 : STATG[st[0]],   // 테오도르는 가이츠 120 스토리를 본 뒤 열린다
  q = '<b class="q">???</b>', P = PEOPLE[id];
  if (!S.read) S.read = {}; if (!S.read[id]) { S.read[id] = 1; save(); }
  const O = P ? openOf(id) : null, all = !P && S.max >= need, tg = id === 'theo' && st === STAT.geiz, seen = P ? !!O.name : all || !!S.met[id];   // 엑스트라는 말을 건 적이 있으면 이름이 뜬다
  let name = seen ? nameOf(id) : '???';
  const cell = c => P ? !!O[c] || (tg && (c === 'rank' || c === 'abil')) : all, age = STATAGE[id];
  if (id === 'sosia' && seen) name = '소지하';   // 이름 칸에는 본명이 뜬다(대화 이름표는 활동명 그대로)
  if (id === 'daniel' && tfOf(id).real) name = '박태정(박다니엘)'; else if (id === 'daniel' && seen && S.max >= STATE.alias) { name = '???(박다니엘)'; if (!tfOf(id).alias) { tfOf(id).alias = 1; save(); } }   // 본명이 따로 있다는 것만 보인다. 이것을 봐야 60을 넘는다   // 등급이 높으면 이름도 안 보인다. 말을 걸어 이름을 들으면 뜬다
  let hearts = '', food = '';
  if (P) { const cap = affCap(id) / 10, v = Math.floor(affOf(id) / 5); const lk = affLock(id); for (let i = 0; i < cap; i++) hearts += `<i class="ht ${lk.includes(i) ? 'lk' : v >= i * 2 + 2 ? 'f' : v >= i * 2 + 1 ? 'h' : ''}"></i>`;
    const t = S.tried[id] || {}, row = g => Object.keys(t).filter(k => t[k] === g && DISH[k]).map(k => DISH[k].n).join(', ');
    food = ['*', 'h', 'x'].filter(row).map(g => `<div class="sfood">${mark(g)}<span>${row(g)}</span></div>`).join('') || q;
    hearts = `<div class="shearts" role="img" aria-label="호감 하트 ${cap}개 중 ${v / 2}개">${hearts}</div>`; }
  let stl = '';
  if (TALK[id] && TALK[id].st) { eyeTry(id); const T = TALK[id].st, cur = stateNow(id), vis = Object.keys(T).filter(k => (stPerm(id, k) || k === cur) && stSees(id, k)), can = Object.keys(T).some(k => stSees(id, k));
    vis.forEach(k => { if (T[k].stick) tfOf(id)['see:' + k] = 1; if (T[k].perm) tfOf(id)['see:' + k] = 1; else if (k === cur) { if (!S.stsee || S.stsee.d !== S.day) S.stsee = { d: S.day, id: {} }; S.stsee.id[id] = 1; } }); if (vis.length) save();
    stl = `<div class="line"><span>상태</span>${vis.length ? `<b>${vis.map(k => T[k].n).join(' ')}</b>` : can ? '<b>–</b>' : q}</div>`; }
  return `<div class="stat"><div class="sname">${name}</div>${hearts}
${P || age ? `<div class="line"><span>나이</span>${age && cell('age') ? `<b class="num">${age}</b>` : q}</div>` : ''}<div class="line"><span>소속</span>${cell('org') ? `<b>${STATORG[id] || '무소속'}</b>` : q}</div><div class="line"><span>등급</span>${cell('rank') ? `<b>${st[1]}</b>` : q}</div><div class="line"><span>능력</span>${st[2] && cell('abil') ? `<b>${st[2]}</b>` : q}</div>${stl}
${P ? `<div class="line top"><span>선호하는 음식</span>${food.startsWith('<b') ? food : ''}</div>${food.startsWith('<b') ? '' : food}` : ''}</div>`;
}
// 휴대폰 뒤로가기로 창 닫기
addEventListener('popstate', () => { if (win) { SND.tap(); close(); } });

// ---------- 소리
let sndT = 0;
function beep(f, d, t, w, v) {
  if (S.mute) return;
  sndT = performance.now();
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + (w || 0);
    o.type = t || 'square'; o.frequency.setValueAtTime(f, t0); g.gain.setValueAtTime(v || .05, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + d);
  } catch (e) { }
}
// 녹음된 소리(assets/snd, Kenney CC0). 처음 쓸 때 받아서 풀어 둔다. w 는 몇 초 뒤, v 는 크기
const SFXN = ['tick', 'stop', 'lever', 'chip', 'card-fan', 'card-place', 'result', 'win-small', 'win', 'win-big1', 'win-big2', 'wheel-win', 'bg-win', 'bg-mark', 'bj-win', 'bj-21', 'bj-lose', 'wheel-lose', 'bg-lose',
  'plop', 'plop2', 'boil', 'potion-ok', 'potion-bad', 'cook-ok', 'cook-bad', 'sow', 'water', 'harvest', 'buy', 'coin', 'coins', 'heart', 'gift-best', 'gift-like', 'gift-ok', 'gift-bad', 'door', 'locked', 'sleep', 'bottle', 'book', 'anvil', 'zap', 'hunt-in', 'hunt-hit', 'hunt-win', 'hunt-lose'], sfxB = {};
function sfxLoad(n) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return Promise.reject(); }
  return sfxB[n] = sfxB[n] || fetch('assets/snd/' + n + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))); }
function sfx(n, w, v) {
  if (S.mute) return; const at = performance.now();
  sfxLoad(n).then(b => { if (AC.state === 'suspended') AC.resume(); const o = AC.createBufferSource(), g = AC.createGain(); o.buffer = b; g.gain.value = v || 1; o.connect(g); g.connect(AC.destination);
    o.start(AC.currentTime + Math.max(0, (w || 0) - (performance.now() - at) / 1000)); }).catch(() => { });
}
// 딸깍을 간격을 벌려 가며 깐다: dur 초 동안 간격 a 초에서 b 초로
function sfxTicks(dur, a, b, v) { let t = 0; while (t < dur) { sfx('tick', t, v); t += a + (b - a) * (t / dur) ** 2; } }
const fxOn = (sel, c) => { const e = document.querySelector(sel); if (!e) return; e.classList.remove('fx-shake', 'fx-bump', 'fx-big'); void e.offsetWidth; e.classList.add(c); };
const SND = {
  tap: () => beep(660, .04), act: () => beep(700, .08, 'triangle', 0, .3), note: () => { beep(880, .1, 'triangle', 0, .2); beep(1175, .16, 'triangle', .08, .2); },
  door: () => sfx('door'), put: () => sfx(Math.random() < .5 ? 'plop' : 'plop2'),
  brew: () => sfx('boil'),
  done: () => { beep(660, .08, 'square', .3); beep(880, .08, 'square', .39); beep(1320, .16, 'square', .48); },
  fail: () => beep(150, .3, 'sawtooth', .3, .07), coin: () => sfx('coin'), buy: () => sfx('buy'),
  plant: () => sfx('sow'), water: () => sfx('water'),
  pick: () => sfx('harvest'), no: () => beep(140, .12, 'sawtooth', 0, .06),
  sleep: () => sfx('sleep')
};

// ---------- 밭
const plotAt = (x, y) => PLOTS.findIndex(p => p[0] === x && p[1] === y);
const live = () => S.plots.slice(0, nplot());
// 결실 포션을 마신 날은 거둔 칸마다 씨앗이 같이 나올 수 있다(황금순 제외)
const fruitNow = () => S.fruit && S.fruit.d === S.day ? S.fruit.lv : 0;
const fruitSeed = id => { if (ITEMS[id].k === 'g' || Math.random() >= FRUITP[fruitNow()]) return 0; give(S.seed, id, 1); return 1; };
function harvest(i) {
  let out = [];
  (S.up.multi ? live() : [S.plots[i]]).forEach(p => {
    if (!ripe(p)) return;
    const n = yieldOf(p); give(S.inv, p.id, n); out.push(ITEMS[p.id].n + ' ' + n); if (fruitSeed(p.id)) out.push(ITEMS[p.id].n + ' 씨앗 1');
    p.id = null; p.st = 0; p.wet = false; p.mul = 0;
  });
  SND.pick(); say('거뒀다: ' + out.join(', ')); save();
}
function water(i) { (S.up.multi ? live() : [S.plots[i]]).forEach(p => { if (p.id) p.wet = true; }); SND.water(); say('물을 줬다.'); save(); }
function sow(i, id, m) {   // m: 심을 칸 수(1, 5, 'all'). 한 번에 심기를 샀을 때만 여러 칸. 누른 칸부터 번호 순으로 빈 칸을 채운다
  let n = 0; const P = live(), lim = !S.up.multi ? 1 : m === 'all' ? P.length : Math.max(1, +m || 1);
  P.map((p, k) => P[(i + k) % P.length]).forEach(p => { if (n < lim && !p.id && S.seed[id]) { p.id = id; p.st = 0; p.wet = false; p.d = S.day; p.j = swOn('jam') ? 1 : 0; give(S.seed, id, -1); n++; } });   // d: 심은 날. 그날 안에는 씨앗을 도로 거둘 수 있다
  close(); SND.plant(); say(`${ITEMS[id].n}을(를) ${n}칸에 심었다.`);
}
// 오늘 뿌린 씨앗은 도로 거둔다. 그 전에 심은 것은 갈아엎어야 하고 씨앗은 못 건진다(두 번 눌러야 한다)
let plowS = -1;
function unsow(i) { const p = S.plots[i]; if (!p.id || p.d !== S.day || p.st) return; give(S.seed, p.id, 1); const n = ITEMS[p.id].n; p.id = null; p.wet = false; p.mul = 0; SND.pick(); save(); close(); say(n + ' 씨앗을 도로 거뒀다.'); }
function plow(i) { const p = S.plots[i]; if (!p.id || ripe(p)) return; if (plowS !== i) { plowS = i; return W.plot(i); } plowS = -1; p.id = null; p.st = 0; p.wet = false; p.mul = 0; SND.plant(); save(); close(); say('갈아엎었다.'); }
// 밭에 뿌리는 포션(2026-12-11 개편): 생장(물+식물)은 자라게 하고, 지력(식물+대지)은 빈 칸을 기름지게 하고, 변이(식물+독)는 자라는 작물을 다른 방향의 같은 급 작물로 바꾼다. 식물 단독은 밭에 안 듣는다
const mutOk = pl => !!pl.id && !ripe(pl) && ITEMS[pl.id].k !== 'g';
function plotFx(p, pl) {
  const f = [];
  if (p.c && !S.known[p.c]) f.push('???');
  else if (p.c === '23' && pl.id && !ripe(pl)) f.push(hungry(pl) ? '' : '바로 자란다');
  else if (p.c === '34' && !pl.id && pl.lv < 4 && p.ct >= pl.lv + 1) f.push('칸 단계 +1');
  else if (p.c === '35' && mutOk(pl)) f.push(MUTK[p.ct].includes(ITEMS[pl.id].k) ? '다른 작물로 바뀐다' : '');
  return f;
}
function spray(i, k) {
  const p = pp(k), pl = S.plots[i], out = [], was = !p.c || S.known[p.c]; if (p.c) S.known[p.c] = 1;
  if (p.c === '23' && pl.id && !ripe(pl)) { const h = hungry(pl);
    if (h && p.ct < h) out.push('꿈쩍도 않는다. 더 센 것이 필요하다.');
    else { pl.st = !h && p.ct >= 2 ? need(pl) : pl.st + 1; out.push('쑥 자랐다.'); } }
  else if (p.c === '34' && !pl.id) { if (pl.lv < 4 && p.ct >= pl.lv + 1) { pl.lv++; out.push(`칸이 기름져졌다. ${pl.lv}단계.`); } else out.push('이 칸에는 더 센 것이 필요하다.'); }
  else if (p.c === '35' && mutOk(pl)) { const it = ITEMS[pl.id];
    if (!MUTK[p.ct].includes(it.k)) out.push('꿈쩍도 않는다. 더 센 것이 필요하다.');
    else { const to = pickOf(Object.keys(ITEMS).filter(x => ITEMS[x].crop && ITEMS[x].k === it.k && ITEMS[x].d !== it.d)); pl.id = to; out.push(`${it.n}이(가) ${ITEMS[to].n}(으)로 바뀌었다.`); } }
  else if (!was) out.push('흙에는 아무 일도 없다.');
  if (!was) out.push(`<b>${COMBO[p.c][0]}</b> — ${COMBO[p.c][1]}`);
  give(S.pot, k, -1); save(); SND.water(); W.plot(i); say(out.join(' '));
}

// ---------- 마시기, 분석
function grow(key, label, ct) {
  const g = r1(GAIN[ct] / (1 + S.tol[key])); S[key] = r1(S[key] + g); S.tol[key]++; S.drank[key] = 1;
  return `${label} +${g}`;
}
// ---------- 백색급 채집: 구역 지도에서 고른다. 하루에 뜨는 구역은 날짜로 정해진다
function riftsToday() { const R = rng(sd() + S.day * 13 + 5), z = Object.keys(WHITE).map(Number), n = 2 + (R() < .5 ? 1 : 0), out = []; for (let i = 0; i < n; i++) out.push(z.splice(Math.floor(R() * z.length), 1)[0]); return out; }
const riftOpen = z => riftsToday().includes(+z) && !(S.gone && S.gone.d === S.day && S.gone.z[z]);
function gather(z) {
  if (!riftOpen(z)) return; mapBack = +z;
  const e = spend(trainCost()), id = WHITE[z], n = Math.max(1, Math.round((GATHER.n[0] + ri(GATHER.n[1] - GATHER.n[0] + 1)) * e)), got = [[id, n, iic(id, 30), ITEMS[id].n]];
  give(S.inv, id, n);
  const dirs = ITEMS[id].v.map((v, i) => v ? i : -1).filter(i => i >= 0), pick = f => { const c = Object.keys(ITEMS).filter(k => f(ITEMS[k]) && dirs.includes(ITEMS[k].d)); return c[ri(c.length)]; };
  if (Math.random() < GATHER.deep) { const k = pick(it => it.k === 'd'); give(S.inv, k, 1); got.push([k, 1, iic(k, 30), ITEMS[k].n]); }   // 드물게 진한 작물이 완제로 나온다. 씨앗은 안 나온다
  if (Math.random() < GATHER.rare) { const k = pick(it => it.rift); give(S.inv, k, 1); got.push([k, 1, iic(k, 30), ITEMS[k].n]); }
  const gc = r1(GATHER.cp * e), gm = r1(GATHER.max * e); S.cp = r1(S.cp + gc); S.max = r1(S.max + gm);
  if (!S.gone || S.gone.d !== S.day) S.gone = { d: S.day, z: {} }; S.gone.z[z] = 1;
  sfx('door'); sfx('harvest', .5); hud(); save();
  open('gathered', `${ttl(z + '구역 백색급 균열')}<div class="sub">가져온 것</div>${got.map(g => `<div class="row">${g[2]}<span class="g">${g[3]}</span><b class="num">${g[1]}</b></div>`).join('')}
<div class="box"><div class="line"><span>전투력</span><b class="num">+${gc}</b></div><div class="line"><span>마력량</span><b class="num">+${gm}</b></div></div>`);
}
// ---------- 토벌: 색 균열. 들어가기 전에 사정 둘(균열 하나, 팀 하나)을 읽고 약과 동행을 고른다. 결과는 성공 아니면 실패
// 묵린만이 열리는 날이면 그 물때의 열쇠(토·일은 주 번호, 만물상에서 연 수·목은 주 번호 + 'm'), 아니면 null
function seaKey() { const dw = (S.day - 1) % 7, wk = Math.floor((S.day - 1) / 7); return SEA.days.includes(dw) ? wk : S.flag.sea2 && SEA.more.includes(dw) ? wk + 'm' : null; }
function huntsToday() {
  const R = rng(sd() + S.day * 19 + 3), wr = riftsToday(), z = Object.keys(WHITE).map(Number).filter(k => !wr.includes(k)), n = 1 + (R() < .5 ? 1 : 0), out = {};
  const cp = S.hcp === undefined ? S.cp : S.hcp, under = c => cp < HUNT[c].cp, own = Math.max(0, HUNT.colors.map(c => cp >= HUNT[c].cp * HUNT.step[0]).lastIndexOf(true));   // 제 전투력에 맞는 색: 권장 단계가 되는 가장 높은 색
  for (let i = 0; i < n && z.length; i++) {
    const zz = z.splice(Math.floor(R() * z.length), 1)[0];
    let w = HUNT.colors.map((c, j) => j === own ? HUNT.own : HUNT.far ** Math.abs(j - own)); const rest = w.reduce((a, b, j) => j === own ? a : a + b, 0); w = w.map((x, j) => j === own ? x : x / rest * (1 - HUNT.own));
    if (Object.values(out).some(o => under(o.col))) w = w.map((x, j) => under(HUNT.colors[j]) ? 0 : x);   // 미달이라 못 가는 균열은 하루에 하나까지만
    const sum = w.reduce((a, b) => a + b); if (!sum) break;
    let r = R() * sum, col = null;
    for (let j = 0; j < w.length; j++) { if (!w[j]) continue; col = HUNT.colors[j]; if (r < w[j]) break; r -= w[j]; }
    const a = Math.floor(R() * SIT.rift.length); let b = Math.floor(R() * SIT.team.length);
    while (SIT.team[b][1] === SIT.rift[a][1]) b = (b + 1) % SIT.team.length;   // 두 사정의 답이 같지 않게
    out[zz] = { col, mob: MOBS[Math.floor(R() * MOBS.length)], sit: [SIT.rift[a], SIT.team[b]] };
  }
  if (S.xh && S.xh.d === S.day && !out[S.xh.z]) out[S.xh.z] = S.xh.o;   // 스토리가 띄운 균열
  // 묵린만(지도 0번): 토·일 이틀 같은 균열이 떠 있다. 전투력이 모자라도 뜬다. 깨면 그 주에는 닫힌다
  const sk = seaKey();
  if (sk !== null && S.seaDone !== sk) { const Q = rng(sd() + Math.floor((S.day - 1) / 7) * 211 + 5 + (typeof sk === 'string' ? 77 : 0)), a = Math.floor(Q() * SIT.rift.length); let b = Math.floor(Q() * SIT.team.length);
    while (SIT.team[b][1] === SIT.rift[a][1]) b = (b + 1) % SIT.team.length;
    out[0] = { col: SEA.col, mob: MOBS[Math.floor(Q() * MOBS.length)], sit: [SIT.rift[a], SIT.team[b]], sea: 1 }; }
  return out;
}
const huntOpen = z => huntsToday()[z] && !(S.hunted && S.hunted.d === S.day && S.hunted.z[z]);
let huntS = null;
// 토벌 화면의 도트. 진위와 동행 둘이 선 모습이 기본이고(혼자면 옆자리가 빈다), 셋이 되면 조금 좁게 선다
function party(ids, z) { const im = (src, w, h) => `<img src="${src}" alt="" style="width:${w * z}px;height:${h * z}px;image-rendering:pixelated;flex:none">`, n = ids.length;
  return `<div style="display:flex;justify-content:center;align-items:flex-end;gap:${(n > 1 ? 3 : 6) * z}px;height:${23 * z}px">${im('assets/jinwi/0.png', 18, 19)}${n ? ids.map(id => im('assets/people/' + id + '.png', 24, 22)).join('') : `<span style="width:${24 * z}px;flex:none"></span>`}</div>`; }
const partyOf = c => (c ? [c] : []).concat(huntS && huntS.extra ? huntS.extra : []);
const zname = z => +z ? z + '구역' : '묵린만';
const called = id => S.called && S.called.d === S.day && S.called.id[id];
const compOk = (id, col) => GRANK[STAT[id][0]] <= GRANK[HUNT[col].g] && affOf(id) >= HUNT.aff[PEOPLE[id].t === 'm' ? 'm' : 's'] && !called(id);   // 자기 등급보다 낮은 균열에는 안 온다
const compList = col => COMP.fight.concat(COMP.gather).filter(id => compOk(id, col));
const huntCp = () => r1(S.cp + (huntS.comp && COMP.fight.includes(huntS.comp) ? HUNT.cpAdd[STAT[huntS.comp][0]] : 0) + (S.gak && !huntS.lead && !(huntS.comp && COMP.fight.includes(huntS.comp)) && huntsToday()[huntS.z] ? HUNT.cpAdd[HUNT[huntsToday()[huntS.z].col].g] || 0 : 0));   // 각연 지원: 기본은 전투, 동행이 전투면 채집으로 돈다
const huntStage = (h, cp) => cp < h.cp ? -1 : cp >= h.cp * HUNT.step[1] ? 2 : cp >= h.cp * HUNT.step[0] ? 1 : 0;
const sitHit = (ans, k, t) => { if (!k) return false; const p = pp(k); if (p.c === 'all') return p.ct < 4 && p.ct + 1 >= t;   // 만능은 어느 사정에나 맞고 한 등급 위로 쳐 준다
  return ans[0] === 'm' ? p.m === +ans[1] && p.t >= t : p.c === ans && p.ct >= t; };
// 종류는 맞는데 등급이 모자라서 안 들은 포션인지
const sitWeak = (ans, k, t) => !!k && !sitHit(ans, k, t) && (sitHit(ans, k, 0) || pp(k).c === 'all');
function hunt() {
  if (!huntS) return; const z = huntS.z, o = huntsToday()[z]; if (!huntOpen(z)) return; const h = HUNT[o.col];
  const lead = !!huntS.lead, gak = !!S.gak && !lead, st = huntStage(h, huntCp()); if (st < 0 && !lead) return SND.no();
  cnt('hin', 1); const e = spend(h.mp), hits = o.sit.map((s, i) => sitHit(s[1], huntS.pot[i], h.tier)), nh = hits.filter(Boolean).length;
  const usedPot = huntS.pot.filter(k => k && S.pot[k]); usedPot.forEach(k => give(S.pot, k, -1));
  const p = lead ? 1 : Math.min(1, HUNT.p[st] + nh * HUNT.potion) * e, won = lead || Math.random() < p, c = huntS.comp, got = [];   // 인솔은 반드시 성공한다
  if (!S.hunted || S.hunted.d !== S.day) S.hunted = { d: S.day, z: {} }; S.hunted.z[z] = 1;
  if (c) { if (!S.called || S.called.d !== S.day) S.called = { d: S.day, id: {} }; S.called.id[c] = 1; addAff(c, HUNT.affUp); tfOf(c).hunt = 1; }
  // 포션을 가져갔으면 결과 창에서 맞게 가져갔는지 한 줄로 알려 준다(성공·실패 각각 둘 다 맞음 / 하나 맞음 / 안 맞음)
  const nw = o.sit.filter((s, i) => sitWeak(s[1], huntS.pot[i], h.tier)).length;
  const potSay = !usedPot.length ? '' : nw ? HUNT.potweak[nh ? 0 : 1] : HUNT.potsay[won ? 0 : 1][nh >= 2 ? 0 : nh ? 1 : 2];
  let gc = 0;
  if (won) {
    const mul = (c && COMP.gather.includes(c) ? 1.5 : 1) * (lead ? 2 : 1) * (gak && c && COMP.fight.includes(c) ? 1.5 : 1), add = (id, n) => { n = Math.max(1, Math.round(n * mul)); give(S.inv, id, n); const q = got.find(g => g[0] === id); q ? q[1] += n : got.push([id, n, iic(id, 30), ITEMS[id].n]); };
    const any = f => { const a = Object.keys(RIFTMAT).filter(k => RIFTMAT[k].rf === f); return a[ri(a.length)]; };
    if (o.sea) { const n = SEA.n[0] + ri(SEA.n[1] - SEA.n[0] + 1) + nh; for (let i = 0; i < n; i++) add(any('o'), 1); S.seaDone = seaKey(); }   // 묵린만: 자색에서만 나는 재료뿐. 사정을 맞춘 만큼 더
    else { for (let i = 0; i < 2 + nh; i++) add(any('w'), 1 + ri(h.tier + 1));   // 사정을 맞춘 만큼 더 가져온다
      if (h.tier >= 3 || Math.random() < .12 * h.tier) add(any('t'), h.tier >= 3 ? 1 + ri(2) : 1);
      if (o.col === '자' && Math.random() < SEA.rare) add(any('o'), 1); }   // 다른 자색급에서는 드물게 하나
    if (Math.random() < .2 + .1 * h.tier) { const ks = Object.keys(ITEMS).filter(k => ITEMS[k].k === (h.tier >= 3 ? 'g' : 'd')); if (ks.length) { const k = ks[ri(ks.length)]; give(S.seed, k, 1); got.push([k, 1, sic(k, 30), ITEMS[k].n + ' 씨앗']); } }
    gc = h.up; cnt('hwin', 1); if (o.col === '자') cnt('hwinz', 1); S.cp = r1(S.cp + gc); S.rate = (S.rate || 0) + h.rate;
  } else { cnt('hfail', 1); if (rw('bore')) usedPot.forEach(k => give(S.pot, k, 1));   // 연보레: 실패해도 넣은 포션이 남는다
    if (rw('geiz')) delete S.hunted.z[z]; else { S.fail = S.day; S.failc = c || null; } }   // 가이츠: 실패해도 하루가 안 끝나고 그 균열에 다시 들어갈 수 있다
  if (gak) { delete S.gak; huntS.extra = [GAKID[o.col] || GAKID.청]; say(GAK[o.col] || GAK.청); }   // 실패하면 그날이 끝난다(결과 창을 닫으면 정산)
  const pt = party(partyOf(c), 3); hud(); save(); huntS = null; sfx('hunt-in'); sfx('hunt-hit', 1.1); sfx('hunt-hit', 1.9); sfx(won ? 'hunt-win' : 'hunt-lose', 2.9);
  open('hunting', `<div style="height:100%;display:flex;flex-direction:column;gap:26px;align-items:center;justify-content:center;background:#060a12"><div class="mobfx" style="filter:drop-shadow(0 0 5px ${RIFTC[o.col]})">${ic('mob/' + o.mob, '#0b0f18', 180)}</div><div class="partyfx">${pt}</div><div class="unk" style="font-size:13px;letter-spacing:4px;color:#8ba3c7">전투 중</div></div>`, true);
  [1100, 1900].forEach(t => setTimeout(() => { fxOn('.mobfx', 'fx-shake'); fxOn('.partyfx', 'fx-bump'); }, t));
  [600, 1500, 2400].forEach(t => setTimeout(() => fxOn('.partyfx', 'fx-bump'), t));
  setTimeout(() => open('hunted', `${ttl(zname(z) + ' ' + o.col + '색급 균열')}<div class="box" style="text-align:center;padding:14px 0"><div style="font-size:20px;letter-spacing:4px;color:${won ? '#fff0c4' : '#8ba3c7'}">${won ? '토벌 성공' : '토벌 실패'}</div></div>
${won ? `<div class="sub">가져온 것</div>${got.map(g => `<div class="row">${g[2]}<span class="g">${g[3]}</span><b class="num">${g[1]}</b></div>`).join('')}
${potSay ? `<div class="sub" style="padding:6px 0">${potSay}</div>` : ''}
<div class="box"><div class="line"><span>전투력</span><b class="num">+${gc}</b></div><div class="line"><span>실적</span><b class="num">+${h.rate}</b></div></div>` : `<div class="sub" style="padding:8px 0;line-height:1.8">탈출 스크롤로 빠져나왔다.<br>${rw('geiz') ? '가이츠가 어깨를 잡고 흔들어 깨웠다.' : '오늘은 더 움직일 수 없다.'}${potSay ? '<br>' + potSay : ''}</div>`}${c && TALK[c][won ? 'won' : 'lost'] ? `<div class="box" style="font-size:13px;line-height:1.6"><b style="color:#fff0c4">${nameOf(c)}</b><br>${pickOf(TALK[c][won ? 'won' : 'lost'])}</div>` : ''}${won ? '' : `<button class="box gold big" data-a="close">${K}돌아간다</button>`}`), 2900);
}
// ---------- 마주치기: 장면 없는 구역에 사람 표식이 뜬다. 가면 그날 어디에도 안 나온 메인·서브 하나를 만난다(마력 안 듦). 누가 어디에 뜨는지는 날짜로 정해진다
function encToday() {
  const R = rng(sd() + S.day * 17 + 9), t = dayTab(S.day), z = Object.keys(WHITE).map(Number), out = {};
  let free = Object.keys(PEOPLE).filter(id => !PEOPLE[id].fix && !t[id]);
  if (t.geiz) free = free.filter(id => id !== 'theo'); if (t.theo) free = free.filter(id => id !== 'geiz');   // 가이츠와 테오도르는 같은 날 나오지 않는다
  const n = 1 + (R() < .4 ? 1 : 0);
  for (let i = 0; i < n && free.length; i++) { const zz = z.splice(Math.floor(R() * z.length), 1)[0], id = free.splice(Math.floor(R() * free.length), 1)[0]; out[zz] = id; if (id === 'geiz' || id === 'theo') free = free.filter(k => k !== 'geiz' && k !== 'theo'); }
  return out;
}
const encOpen = z => encToday()[z] && !(S.enc && S.enc.d === S.day && S.enc.z[z]);
// 건네는 재료: 구역과 상관없이 ENCGIVE 비율로 갈래를 고르고 그 안에서 하나
function encItem() {
  let r = Math.random() * 100, kind = ENCGIVE[0][0]; for (const [k, w] of ENCGIVE) { if (r < w) { kind = k; break; } r -= w; }
  const I = Object.keys(ITEMS), f = { mat: i => !i.crop && !i.rift && !i.rf && !i.fx, crop: i => i.k === 'b' || i.k === 'm', white: i => i.rf === 'w', deep: i => i.k === 'd', by: i => i.rift }[kind];
  const a = I.filter(i => f(ITEMS[i])); return a[ri(a.length)];
}
function encounter(z) {
  if (!encOpen(z)) return; const id = encToday()[z]; mapBack = +z;
  if (!S.enc || S.enc.d !== S.day) S.enc = { d: S.day, z: {} }; S.enc.z[z] = 1;
  const T = TALK[id], ever = S.met[id] !== undefined; if (!ever) openUp(id, T.fo);
  if (S.met[id] !== S.day) { S.met[id] = S.day; talkSnd(addAff(id, AFF.talk)); }   // 호감은 대화와 똑같이 오른다
  const k = id === 'zen' && Math.random() < .2 ? 'venomquill' : encItem(); give(S.inv, k, 1); save();   // 젠은 가끔 독깃을 준다
  win = null; talk(id, PEOPLE[id].n, (ever ? [pickOf(T.enc)] : T.first.slice()).concat(itLine(pickOf(T.hand), ITEMS[k].n)), 'enc');   // 탐색 중 만남: 선물은 못 주고 돌아가기만
  talkS.dark = 1; talkDraw();   // 지금 선 장면이 아니라 다른 구역이라 배경은 검게 민다
}
// ---------- 수련
const trainCost = () => Math.max(TRAIN.min, Math.round(S.max * TRAIN.rate));
const luckNow = () => S.lure && S.lure.d === S.day ? S.lure.lv : 0;   // 행운(예전 호객. 저장 이름은 그대로 둔다)
const zealNow = () => S.zeal && S.zeal.d === S.day ? S.zeal.lv : 0;
const eyeLv = () => S.eye && S.eye.d === S.day ? S.eye.lv : 0, eyeOn = id => !!eyeLv() && !!S.eye.id[id];
const seeOn = () => S.see === S.day, hairNow = () => S.hair && S.hair.d === S.day ? S.hair.k : 0;
const NOFX = ['23', '34', '35', '15', 'all'];   // 마셔도 별일 없는 것. 이름을 아는 뒤로는 병이 줄지 않는다(잘못 눌러 버리지 않게)
// 마시면 뜨는 말은 사용자가 정한 것(2026-12-11). 무엇에 쓰는지는 말해 주지 않는다
function drink(k) {
  sfx('bottle');
  const p = pp(k);
  if (!p.c) return say('토벌 때 쓰는 약이다. 지금은 팔 수 있다.');
  if (p.c === 'all' && p.ct === 4) return say('아직 쓸 곳을 모른다.');
  const was = S.known[p.c]; let m = '별 효과가 없다.';
  if (NOFX.includes(p.c)) { if (was) return say(m); }
  else if (p.c === '12') { S.mp = Math.min(cap(), S.mp + Math.max(MPBACK[p.ct], Math.round(cap() * MPBACKR[p.ct]))); m = '마력이 회복되었다.'; }
  else if (p.c === '01') { S.zeal = { d: S.day, lv: Math.max(p.ct, zealNow()) }; m = '힘이 솟는다.'; }
  else if (p.c === '45') { S.resist = { d: S.day, lv: Math.max(p.ct, resistLv()) }; m = ['', '약한 독 내성', '독 내성', '강한 독 내성', '강한 독 내성'][p.ct] + '이 생겼다. 하루 동안 지속된다.'; }
  else if (p.c === '05') { S.mp = Math.max(0, S.mp - 5); let h; do h = 1 + ri(HAIRN); while (h === hairNow()); S.hair = { d: S.day, k: h }; m = '입안에서 터졌다. 마력 −5.'; }   // 그날 머리가 다섯 가운데 하나로 바뀐다. 또 마시면 다른 머리가 된다
  else if (p.c === '02') { S.eye = { d: S.day, lv: Math.max(p.ct, eyeLv()), id: eyeLv() ? S.eye.id : {} }; m = '눈이 밝아졌다. 보이지 않던 것이 보인다.'; }
  else if (p.c === '13') { S.dream = S.day; m = '옛 생각이 난다.'; }
  else if (p.c === '24') { S.fruit = { d: S.day, lv: Math.max(p.ct, fruitNow()) }; m = '어쩐지 수확이 기다려진다.'; }
  else if (p.c === '04') { if (p.ct >= SEET) { S.see = S.day; m = '가려진 것들이 보인다.'; } }
  else if (p.c === '024') { m = '온몸에 힘이 차오른다. ' + [grow('cp', '전투력', p.ct), grow('max', '마력량', p.ct), grow('sk', '기술력', p.ct)].join(' ') + (S.tol.cp > 1 ? ' (몰아 마셔서 덜 올랐다)' : ''); }
  else if (p.c === '135') { S.lure = { d: S.day, lv: Math.max(p.ct, luckNow()) }; m = '어쩐지 운이 좋을 것 같다.'; }
  else if (OPP.includes(p.c)) { const [key, label] = { '03': ['cp', '전투력'], '14': ['sk', '기술력'], '25': ['max', '마력량'] }[p.c], g = Math.max(.1, r1(S[key] * XGROW)); S[key] = r1(S[key] + g); m = `몸 깊은 곳에서 힘이 솟는다. ${label} +${g}`; }   // 성장: 극. 한 병에 5% 고정, 몰아 마셔도 줄지 않는다
  S.known[p.c] = 1;
  if (!was) m += ` <b>${COMBO[p.c][0]}</b> — ${COMBO[p.c][1]}`;
  give(S.pot, k, -1); sel = S.pot[k] ? k : null; save(); hud(); W.bag('p'); say(m);
}
function scan(c, back) {
  if (S.mp < COST.scan) return say('마력이 모자라다.');
  S.mp -= COST.scan; S.known[c] = 1; hud(); save(); back(); say(`<b>${COMBO[c][0]}</b> — ${COMBO[c][1]}`);
}

// ---------- 솥
function hexSVG(net) {
  const X = 195, Y = 72, R = 46, sc = Math.max(10, ...net);
  const pt = (r, i) => { const a = (-90 + 60 * i) * Math.PI / 180; return [X + r * Math.cos(a), Y + r * Math.sin(a)]; };
  const poly = f => [0, 1, 2, 3, 4, 5].map(i => pt(f(i), i).map(n => n.toFixed(1)).join(',')).join(' ');
  let s = `<circle cx="${X}" cy="${Y}" r="${R + 10}" fill="rgba(8,14,26,.74)"/><circle class="ring" cx="${X}" cy="${Y}" r="${R + 8}" fill="none" stroke="#6ea8ff" stroke-width="1.5" stroke-dasharray="2 7 14 7" opacity=".8"/>
<polygon points="${poly(() => R)}" fill="rgba(40,80,150,.16)" stroke="#8db8ff" stroke-width="1.5"/>`;
  TH.slice(0, 2).forEach(t => s += `<polygon points="${poly(() => R * t / sc)}" fill="none" stroke="#4d6f9f" stroke-dasharray="3 3"/>`);
  for (let i = 0; i < 6; i++) { const [x, y] = pt(R, i); s += `<line x1="${X}" y1="${Y}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#34507a"/>`; }
  s += `<polygon points="${poly(i => Math.max(3, R * net[i] / sc))}" fill="rgba(110,170,255,.42)" stroke="#cfe2ff" stroke-width="2"/>`;
  for (let i = 0; i < 6; i++) {
    const [x, y] = pt(R + 12, i), t = '' + net[i], w = t.length * 7, mid = i === 0 || i === 3;
    const ix = mid ? x - (14 + 3 + w) / 2 : x - 7, tx = mid ? ix + 17 : i < 3 ? x + 10 : x - 10;
    s += `<g transform="translate(${ix.toFixed(1)},${(y - 7).toFixed(1)}) scale(${14 / 24})" fill="none" stroke="${DIRS[i].c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><title>${DIRS[i].n}</title>${DVEC[DIRS[i].k]}</g>
<text x="${tx.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="${mid || i < 3 ? 'start' : 'end'}" fill="${DIRS[i].c}" font-size="12" stroke="#060a12" stroke-width="3" paint-order="stroke">${t}</text>`;
  }
  return `<svg viewBox="0 0 390 140" role="img" aria-label="여섯 방향 그래프">${s}</svg>`;
}
const left = id => (S.inv[id] || 0) - C.s.filter(x => x === id).length;
// 한 번에 달일 수 있는 횟수: 재료가 되는 만큼, 마력이 온전히 되는 만큼(마력이 모자라면 한 번만)
const brewMax = () => { if (!C.s.length) return 1; const c = {}; C.s.forEach(id => c[id] = (c[id] || 0) + 1); const mat = Math.min(...Object.keys(c).map(id => Math.floor((S.inv[id] || 0) / c[id]))); return Math.max(1, Math.min(mat, S.mp >= COST.brew ? Math.floor(S.mp / COST.brew) : 1)); };
function brew() {
  if (!C.s.length) return;
  const N = Math.max(1, Math.min(C.n || 1, brewMax())), got = {}; let bad = 0, made = null, luck = 0; SND.brew();
  for (let q = 0; q < N; q++) {
    const eff = spend(COST.brew), r = mix(C.s, eff);
    C.s.forEach(id => { give(S.inv, id, -1); S.seen[id] = 1; });
    S.sk = Math.round((S.sk + .2 * eff) * 100) / 100;
    if (r.m < 0) { bad++; continue; }
    const n = Math.random() < Math.min(.4, .05 + S.sk * .005) ? 2 : 1; if (n > 1) luck = 1;
    give(S.pot, pk(r), n); made = r; got[pk(r)] = (got[pk(r)] || 0) + n;
  }
  sfx(made ? 'potion-ok' : 'potion-bad', 1);
  const m = [Object.keys(got).map(k => `${pname(pp(k))} ${got[k]}병`).join(', '), bad ? (made ? `탁한 물 ${bad}번` : '탁한 물이 됐다. 버렸다.') : ''].filter(Boolean).join(' · ') + (luck ? ' — 잘 됐다!' : '');
  C.s = []; C.n = 1;   // 달이고 나면 솥이 빈다
  hud(); save(); W.pot(made || 'fail'); say(m);
}

// ---------- 창
const W = {
  pot(fx) {
    const eff = effNow(COST.brew), r = mix(C.s, eff), ns = nslot(), bn = C.n = Math.max(1, Math.min(C.n || 1, brewMax()));
    const hue = r.m < 0 ? 0 : DIRS[r.m].hue - 110, col = r.m < 0 ? '#9aa' : DIRS[r.m].c;
    let pv;
    if (!C.s.length) pv = '<div style="font-size:13px;color:#b9c6dc">가방에서 재료를 눌러 넣는다.</div>';
    else if (r.m < 0) pv = '<div style="font-size:15px;font-weight:700">탁한 물</div>';
    else pv = `<div style="font-size:17px;font-weight:700;color:#fff0c4">${pname(r)}${ctext(r)}</div>
<div style="font-size:12px;color:#b9c6dc;margin-top:2px">${r.c ? (S.known[r.c] ? COMBO[r.c][1] : '처음 보는 효과가 붙는다.') : '한 방향으로만 올라갔다.'}</div>`;
    let slots = '';
    for (let i = 0; i < ns; i++) slots += C.s[i] ? `<button class="cell" data-a="out" data-x="${i}" style="border-color:#d5e6ff" aria-label="${ITEMS[C.s[i]].n} 빼기">${iic(C.s[i], 40)}</button>` : '<div class="cell" style="border-style:dashed"></div>';
    if (ns < 4) slots += `<div class="cell" style="border-style:dashed;flex-direction:column;font-size:10px;color:#7f93b3"><span>잠김</span></div>`;
    const ids = Object.keys(ITEMS).filter(id => S.inv[id]).sort(matSort);
    const bag = ids.map(id => `<button class="cell" data-a="put" data-x="${id}" aria-label="${ITEMS[id].n}">${id === sel ? K : ''}${iic(id, 40)}<b class="num">${left(id)}</b></button>`).join('');
    open('pot', `<div class="pot"><div class="wall"></div><div class="floor"></div><div class="dim"></div>
<img src="assets/jinwi/1.png" alt="" style="left:calc(50% + 56px);top:158px;width:48px;height:57px">
<img src="assets/objects/room/cauldron.png" alt="솥" style="left:calc(50% - 46px);top:128px;width:93px;height:90px;filter:hue-rotate(${hue}deg) saturate(${r.m < 0 ? .3 : 1.25})" ${fx ? 'class="shake"' : ''}>
${fx && fx !== 'fail' ? `<div class="fly">${pic(fx, 40)}</div>` : ''}
${C.s.length ? [-18, 0, 14].map((x, i) => `<span style="left:calc(50% + ${x}px);top:${134 - i % 2 * 4}px;background:${col};animation-delay:${i * .8}s"></span>`).join('') : ''}
${hexSVG(r.net)}</div>${potTabs('p')}
<div class="box gold">${K}<div style="display:flex;gap:8px;align-items:center"><div style="flex:1"><div class="sub" style="color:#c9a65a">이대로 달이면</div>${pv}</div>
${r.c && !S.known[r.c] ? `<button class="btn" data-a="scanpv" data-x="${r.c}">분석<br><span class="num" style="font-size:10px">MP ${COST.scan}</span></button>` : ''}<button class="btn" data-a="formula">조합식<br><span class="num" style="font-size:10px">${FORM.filter(c => S.known[c]).length}/${FORM.length}</span></button></div></div>
<div style="display:grid;grid-template-columns:34px repeat(4,1fr) 52px;gap:6px;align-items:center;flex:none"><div class="sub">솥 안</div>${slots}${'<span></span>'.repeat(4 - Math.min(4, ns + 1))}<button class="btn" data-a="close" style="min-width:0;height:100%;padding:0;font-size:11px">나가기</button></div>
<div class="ttl">가방</div><div class="grid">${bag || '<div style="grid-column:1/-1;font-size:12px;color:#8ba3c7">비어 있다.</div>'}</div>
${sel && ITEMS[sel] ? `<div class="row" style="border-left:3px solid ${DIRS[ITEMS[sel].d].c}"><div class="g"><b>${ITEMS[sel].n}</b></div>${itags(sel)}</div>` : ''}
<div style="flex:1"></div>
<div class="stick" style="display:flex;gap:6px;align-items:stretch"><button class="btn" data-a="brewn" data-x="-1" style="min-width:40px" ${bn > 1 ? '' : 'disabled'} aria-label="한 번 덜">−</button><button class="box gold big" style="flex:1" data-a="brew" ${C.s.length ? '' : 'disabled'}>${K}달이기${bn > 1 ? ' ×' + bn : ''}<small class="num">MP ${COST.brew * bn} · 효율 ${Math.round(eff * 100)}%</small></button><button class="btn" data-a="brewn" data-x="1" style="min-width:40px" ${bn < brewMax() ? '' : 'disabled'} aria-label="한 번 더">+</button></div>`, true);
  },
  cook(fx) {
    const key = dkey(C.f), d = DISH[key], p = failP(C.f.length);
    let pv, big = '';
    if (!C.f.length) pv = '<div style="font-size:13px;color:#b9c6dc">가방에서 식재료를 눌러 넣는다. 세 칸까지.</div>';
        else if (d && knowD(key)) { pv = `<div style="font-size:17px;font-weight:700;color:#fff0c4">${d.n}</div><div style="font-size:12px;color:#b9c6dc;margin-top:2px">${d.d}</div>`; big = dic(key, 40); }
    else if (S.plain && S.plain[key]) { const g = PLAIN[S.plain[key]]; pv = `<div style="font-size:15px;font-weight:700">${g.n}</div><div style="font-size:12px;color:#b9c6dc">${g.d}</div>`; big = dic(g.k, 40); }
    else if (S.junk[key]) { pv = `<div style="font-size:15px;font-weight:700">잡탕</div><div style="font-size:12px;color:#b9c6dc">해 봤던 조합이다. 요리가 아니다.</div>`; big = dic('mix', 40); }
    else { pv = '<div class="unk num" style="font-size:17px">???</div><div style="font-size:12px;color:#b9c6dc;margin-top:2px">처음 만드는 요리</div>'; big = '<b class="unk num">?</b>'; }
    let slots = '';
    for (let i = 0; i < COOK.slot; i++) slots += C.f[i] ? `<button class="cell" data-a="fout" data-x="${i}" style="border-color:#d5e6ff" aria-label="${fname(C.f[i])} 빼기">${fic(C.f[i], 40)}</button>` : '<div class="cell" style="border-style:dashed"></div>';
    const ids = Object.keys(FOODS).concat(FARMFOOD).filter(id => fhave(id));
    const bag = ids.map(id => `<button class="cell" data-a="fput" data-x="${id}" aria-label="${fname(id)}">${id === sel ? K : ''}${fic(id, 40)}<b class="num">${fleft(id)}</b></button>`).join('');
    open('cook', `<div class="pot"><div class="wall"></div><div class="floor"></div><div class="dim"></div>
<img src="assets/jinwi/1.png" alt="" style="left:calc(50% + 56px);top:158px;width:48px;height:57px">
<img src="assets/objects/room/cauldron.png" alt="솥" style="left:calc(50% - 46px);top:128px;width:93px;height:90px;filter:hue-rotate(-75deg) saturate(${C.f.length ? 1.2 : .5})" ${fx ? 'class="shake"' : ''}>
${fx ? `<div class="fly">${dic(fx, 40)}</div>` : ''}
${C.f.length ? [-18, 0, 14].map((x, i) => `<span style="left:calc(50% + ${x}px);top:${134 - i % 2 * 4}px;background:#f3e6c4;animation-delay:${i * .8}s"></span>`).join('') : ''}
<svg viewBox="0 0 390 140" aria-hidden="true"><circle cx="195" cy="72" r="38" fill="rgba(8,14,26,.74)"/><circle class="ring" cx="195" cy="72" r="36" fill="none" stroke="#e0b060" stroke-width="1.5" stroke-dasharray="2 7 14 7" opacity=".8"/></svg>
<div class="dishpv">${big}</div></div>${potTabs('c')}
<div class="box gold">${K}<div style="display:flex;gap:8px;align-items:center"><div style="flex:1"><div class="sub" style="color:#c9a65a">이대로 만들면</div>${pv}</div>
<button class="btn" data-a="dex">도감<br><span class="num" style="font-size:10px">${Object.keys(S.cook).length}/${DISHES.length}</span></button></div></div>
<div style="display:grid;grid-template-columns:34px repeat(${COOK.slot},1fr) 1fr 52px;gap:6px;align-items:center;flex:none"><div class="sub">솥 안</div>${slots}<span></span><button class="btn" data-a="close" style="min-width:0;height:100%;padding:0;font-size:11px">나가기</button></div>
<div class="ttl">식재료</div><div class="grid">${bag || '<div style="grid-column:1/-1;font-size:12px;color:#8ba3c7">비어 있다.</div>'}</div>
${sel && (FOODS[sel] || ITEMS[sel]) ? `<div class="row"><div class="g"><b>${fname(sel)}</b></div></div>` : ''}
<div style="flex:1"></div>
<button class="box gold big stick" data-a="cook" ${C.f.length ? '' : 'disabled'}>${K}요리하기<small>${C.f.length ? ['', '손쉽다', '까다롭다', '어렵다'][Math.min(3, Math.max(1, Math.ceil(p / .26)))] : ''}</small></button>`, true);
  },
  gift(id) {
    const done = S.gifted[id] === S.day, xdone = S.extra[id] === S.day, tr = S.tried[id] || {};
    const last = k => k === 'mix' || k === 'burnt' ? 2 : PLAIN[k] ? 1 : 0;   // 잡탕과 탄 요리는 늘 요리 맨 아래
    const ds = Object.keys(S.dish).sort((a, b) => last(a) - last(b)).map(k => `<div class="row">${dic(k, 30)}<span class="g">${DISH[k].n}<small>${DISH[k].d} · ${S.dish[k]}개</small></span>${mark(tr[k])}<button class="btn y" data-a="give" data-x="${id},d:${k}" ${done ? 'disabled' : ''}>주기</button></div>`).join('');
    const ps = Object.keys(S.pot).map(k => { const p = pp(k); return `<div class="row">${pic(p, 30)}<span class="g">${pname(p)}${ctext(p)}<small>${S.pot[k]}병</small></span><b class="mark"></b><button class="btn y" data-a="give" data-x="${id},${k}" ${done ? 'disabled' : ''}>주기</button></div>`; }).join('');
    const as = Object.keys(S.art).map(a => `<div class="row">${aic(a, 30)}<span class="g">${ARTS[a].n}<small>${S.art[a]}개</small></span><button class="btn y" data-a="xgive" data-x="${id},${a}" ${xdone ? 'disabled' : ''}>주기</button></div>`).join('');
        open('gift', `${ttl(PEOPLE[id].n + '에게 선물')}<div class="sub">선물</div>${ds + (ds && ps ? '<div class="gcut"></div>' : '') + ps || '<div style="font-size:12px;color:#8ba3c7">줄 만한 요리나 포션이 없다.</div>'}
<div class="sub" style="margin-top:4px">장신구</div>${as || '<div style="font-size:12px;color:#8ba3c7">비어 있다.</div>'}`);
  },
  jewel() {
    open('jewel', `${ttl('지도윤의 세공점')}<div class="sub">가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div>` + Object.keys(ARTS).map(a => { const o = ARTS[a], ok = artLeft(a);
      return `<div class="row">${aic(a, 30)}<span class="g">${o.n}<small>${o.d} · 가진 것 ${S.art[a] || 0}</small></span>
<button class="btn y" data-a="abuy" data-x="${a}" ${ok && S.gold >= o.g ? '' : 'disabled'}>${ok ? o.g : '품절'}</button></div>`; }).join(''));
  },
  vulcan() {
    open('vulcan', `${ttl('벌컨의 공방')}<div class="sub">시설을 올린다 · 가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div>` + UPS.map(u => S.up[u.k] ? `<div class="row" style="opacity:.5"><span class="g">${u.n}</span>완료</div>` : u.need && !S.up[u.need] ? '' : `<div class="row"><span class="g">${u.n}</span><span class="coin"></span><b class="num" style="color:#ffd978">${u.g}</b><button class="btn y" data-a="up" data-x="${u.k}" ${S.gold < u.g ? 'disabled' : ''}>산다</button></div>`).join(''));
  },
  farmshop(t) {
    t = farmT = t || farmT;
    const tb = `<div class="sub">가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div><div class="tabs">${[['s', '씨앗'], ['f', '농작물']].map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-a="farmshop" data-x="${k}">${n}</button>`).join('')}</div>`;
    if (t === 'f') return open('farmshop', ttl('곽상길의 농자재상') + tb + FARMSELL.map(id => `<div class="row">${fic(id, 30)}<span class="g">${fname(id)}<small>가진 것 ${S.food[id] || 0}</small></span>
<button class="btn y" data-a="fbuy" data-x="${id},1" ${S.gold < dc(FOODG[id]) ? 'disabled' : ''}>${dc(FOODG[id])}</button><button class="btn y" data-a="fbuy" data-x="${id},5" ${S.gold < dc(FOODG[id]) * 5 ? 'disabled' : ''}>×5</button></div>`).join(''));
    open('farmshop', `${ttl('곽상길의 농자재상')}${tb}` + Object.keys(ITEMS).filter(id => ITEMS[id].crop && seedG(id) && ITEMS[id].k !== 'd').sort(matSort).map(id => `<div class="row">${sic(id, 30)}<span class="g">${ITEMS[id].n} 씨앗<small>${days(id)}일 · 가진 것 ${S.seed[id] || 0}</small></span>${tag(ITEMS[id].d, ITEMS[id].v[ITEMS[id].d])}
<button class="btn y" data-a="buy" data-x="s,${id},1" ${S.gold < dc(seedG(id)) ? 'disabled' : ''}>${dc(seedG(id))}</button><button class="btn y" data-a="buy" data-x="s,${id},5" ${S.gold < dc(seedG(id)) * 5 ? 'disabled' : ''}>×5</button></div>`).join(''));
  },
  witch(t) {
    t = t || 'm'; let b;
    if (t === 'm') b = Object.keys(ITEMS).filter(id => ITEMS[id].g && !ITEMS[id].rift && !ITEMS[id].crop && ITEMS[id].d >> 1 === WITCHDAY[(S.day - 1) % 7]).sort(matSort).map(id => `<div class="row">${iic(id, 30)}<span class="g">${ITEMS[id].n}<small>가진 것 ${S.inv[id] || 0}</small></span>${itags(id)}
<button class="btn y" data-a="buy" data-x="m,${id},1" ${S.gold < dc(ITEMS[id].g) ? 'disabled' : ''}>${dc(ITEMS[id].g)}</button><button class="btn y" data-a="buy" data-x="m,${id},5" ${S.gold < dc(ITEMS[id].g) * 5 ? 'disabled' : ''}>×5</button></div>`).join('') + WITCHFOOD.map(id => `<div class="row">${fic(id, 30)}<span class="g">${fname(id)}<small>가진 것 ${S.food[id] || 0}</small></span>
<button class="btn y" data-a="fbuy" data-x="${id},1" ${S.gold < dc(FOODG[id]) ? 'disabled' : ''}>${dc(FOODG[id])}</button><button class="btn y" data-a="fbuy" data-x="${id},5" ${S.gold < dc(FOODG[id]) * 5 ? 'disabled' : ''}>×5</button></div>`).join('');
    else if (t === 'p') b = [1, 2, 3].map(tr => `<div class="sub" style="margin-top:4px">${TIER[tr]}</div>` + DIRS.map((d, m) => { const p = { m, t: tr, c: null, ct: 0 }, g = wprice(p); return `<div class="row">${pic(p, 30)}<span class="g">${pname(p)}<small>가진 것 ${S.pot[pk(p)] || 0}</small></span><button class="btn y" data-a="wbuy" data-x="${m},${tr}" ${S.gold < g ? 'disabled' : ''}>${g}</button></div>`; }).join('')).join('');
    else b = (Object.keys(S.pot).map(k => { const p = pp(k); return `<div class="row">${pic(p, 30)}<span class="g">${pname(p)}${ctext(p)}<small>${S.pot[k]}병 · 마켓 기준 값 ${val(p)}</small></span><button class="btn y" data-a="wsell" data-x="${k}">${Math.round(val(p) * WITCH.buy)}에 팔기</button></div>`; }).join('') || '<div style="font-size:12px;color:#8ba3c7">팔 포션이 없다.</div>');
    open('witch', `${ttl('마녀의 포션 가게')}<div class="sub">가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div><div class="tabs">${[['m', '재료'], ['p', '포션 사기'], ['s', '포션 팔기']].map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-a="witch" data-x="${k}">${n}</button>`).join('')}</div>${b}`);
  },
  rift() {
    const L = riftToday().sort(matSort);
    open('rift', `${ttl('야시장 · 부산물 좌판')}<div class="sub">가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div>` + L.map(id => `<div class="row">${iic(id, 30)}<span class="g">${ITEMS[id].n}<small>가진 것 ${S.inv[id] || 0}</small></span>${itags(id)}
<button class="btn y" data-a="buy" data-x="m,${id},1" ${S.gold < dc(ITEMS[id].g) ? 'disabled' : ''}>${dc(ITEMS[id].g)}</button></div>`).join(''));
  },
  chipx(mode) {
    const rows = mode === 'in' ? [10, 100, 1000, 10000, 100000].map(g => `<div class="row"><span class="coin"></span><span class="g num">${g}</span>→ <span class="chipc"></span><b class="num" style="color:#ffb0a8">${g * CHIP.buy}</b><button class="btn y" data-a="chipx" data-x="in,${g}" ${S.gold < g ? 'disabled' : ''}>바꾼다</button></div>`)
      : [200, 2000, 20000, 200000, 2000000].map(c => `<div class="row"><span class="chipc"></span><span class="g num">${c}</span>→ <span class="coin"></span><b class="num" style="color:#ffd978">${c / chipSell()}</b><button class="btn y" data-a="chipx" data-x="out,${c}" ${S.chip < c ? 'disabled' : ''}>바꾼다</button></div>`);
    open('chipx', `${ttl(mode === 'in' ? '골드 → 칩' : '칩 → 골드')}<div class="sub" style="display:flex;gap:6px;align-items:center"><span class="coin"></span><span class="num" style="color:#ffd978">${S.gold}</span> ${chipTag()}</div>${rows.join('')}`);
    C.cx = mode;
  },
  pawn(t) {
    t = t || 'b'; const tb = [['b', '물건'], ['s', '팔기']].map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-a="pawn" data-x="${k}">${n}</button>`).join('');
    let b = '';
    if (t === 'b') b = pawnToday().map((o, i) => { const out = S.pwbuy && S.pwbuy.d === S.day && S.pwbuy.i[i];
      return `<div class="row">${o[0] === 'art' ? aic(o[1], 30) : o[0] === 'seed' ? sic(o[1], 30) : iic(o[1], 30)}<span class="g">${o[0] === 'art' ? ARTS[o[1]].n : ITEMS[o[1]].n + (o[0] === 'seed' ? ' 씨앗' : '')}</span><button class="btn y" data-a="pwbuy" data-x="${i}" ${out ? 'disabled' : ''}>${out ? '품절' : o[2]}</button></div>`; }).join('');
    else { const row = (k, id, icn, n, cnt) => `<div class="row">${icn}<span class="g">${n}<small>${cnt}개</small></span><button class="btn y" data-a="pwsell" data-x="${k},${id}">${pawnVal(k, id)}</button></div>`;
      b = Object.keys(S.inv).filter(id => pawnVal('inv', id)).sort(matSort).map(id => row('inv', id, iic(id, 30), ITEMS[id].n, S.inv[id])).join('') + Object.keys(S.food).map(id => row('food', id, fic(id, 30), FOODS[id].n, S.food[id])).join('') + Object.keys(S.art).map(a => row('art', a, aic(a, 30), ARTS[a].n, S.art[a])).join('')
        || '<div style="font-size:12px;color:#8ba3c7">내놓을 물건이 없다.</div>'; }
    open('pawn', `${ttl('반지의 전당포')}<div class="sub">가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div><div class="tabs">${tb}</div>${b}`);
  },
  prize() {
    open('prize', `${ttl('경품 진열대')}<div class="sub" style="display:flex;gap:6px;align-items:center">${chipTag()}</div>` + PRIZES.filter(o => !(o.to === 'gear' && S.gov && S.gov[o.k])).map(o => { const ok = !(o.per === 'd' && S.pzbuy[o.k] === S.day) && !(o.per === 'once' && S.pzbuy[o.k]), G = o.to === 'gear' && GEAR(o.k);
      return `<div class="row">${G ? ic(G.ic, G.c, 30) : o.to === 'seed' ? sic(o.k, 30) : fic(o.k, 30)}<span class="g">${o.n}<small>${G ? G.d : '가진 것 ' + ((o.to === 'seed' ? S.seed[o.k] : S.food[o.k]) || 0)}</small></span><span class="chipc"></span><button class="btn y" data-a="pzbuy" data-x="${o.k}" ${ok && S.chip >= o.c ? '' : 'disabled'}>${ok ? o.c : '품절'}</button></div>`; }).join(''));
  },
  slot(spin) {
    SFXN.forEach(n => sfxLoad(n).catch(() => { }));
    const L = slotS.last, bet = betNow();
    const reels = (spin || L || { reels: ['seven', 'seven', 'seven'] }).reels;
    const res = spin ? '' : !L ? '' : L.mul ? `<b style="color:#ffd978">${L.mul}배!</b>&nbsp;<span class="chipc"></span>&nbsp;<b class="num" style="color:#ffb0a8">+${L.bet * L.mul}</b>` : '<span style="color:#8ba3c7">꽝</span>';
    open('slot', `${ttl('슬롯머신')}<div class="sub" style="display:flex;gap:6px;align-items:center">${chipTag()}</div>
<div class="slotm"><img src="assets/ui/slot-${spin ? 'down' : 'up'}.png" alt="">${[30, 90, 150].map((x, i) => `<div class="reel" style="left:${x}px${i === 2 ? ';width:51px' : ''}"><div>${symHtml(reels[i])}</div></div>`).join('')}</div>
<div class="slotres">${res}</div>
${betRow(spin)}
<div style="flex:1"></div>
<button class="box gold big stick" data-a="slotpull" ${spin || !bet || S.chip < bet ? 'disabled' : ''}>${K}당긴다<small class="num">칩 ${bet}</small></button>`, true);
  },
  bj() {
    SFXN.forEach(n => sfxLoad(n).catch(() => { }));
    const h = S.bj, play = h && h.st === 'play', two = play && h.p.length === 2; if (play && !h.nx) h.nx = bjCard();
    const res = !h || play ? '' : { bj: '<b style="color:#ffd978">블랙잭</b>&nbsp;', win: '<b style="color:#97e676">이겼다</b>&nbsp;', push: '<span style="color:#cfe2ff">비겼다</span>&nbsp;', sur: '<span style="color:#8ba3c7">포기</span>&nbsp;', lose: '<span style="color:#ff8f80">졌다</span>' }[h.res] + (h.pay ? gain(h.pay) : '');
    const B = KTALK.bernard, dl = !h ? (S.flag.bj ? B.deal[0] : B.first[0]) : play ? '' : h.res === 'bj' ? B.bj[0] : h.res === 'win' ? B.lose[0] : B.deal[0];
    open('bj', `<div class="bjdealer"><img class="px" src="assets/stand/bernard.png" alt=""></div><div class="sub" style="text-align:center;min-height:16px">${dl}</div><div class="ttl" style="margin-top:6px">블랙잭<span style="order:2;display:flex;gap:5px;align-items:center">${chipTag()}</span></div>
<div class="felt"><div class="hand">${h ? h.d.map((c, i) => play && i ? seeCard(c) : cardHtml(c)).join('') : ''}${h && !play ? `<span class="tot num">${bjVal(h.d)}</span>` : ''}</div>
<div class="hand">${h ? h.p.map(cardHtml).join('') : ''}${play ? '<i style="width:8px"></i>' + seeCard(h.nx) : ''}${h ? `<span class="tot num">${bjVal(h.p)}</span>` : ''}</div></div>
<div class="slotres">${res}</div>
${play ? `<div class="acts4"><button class="btn y" data-a="bja" data-x="hit">받는다</button><button class="btn y" data-a="bja" data-x="stand">멈춘다</button><button class="btn" data-a="bja" data-x="dbl" ${two && S.chip >= h.bet ? '' : 'disabled'}>두 배</button><button class="btn" data-a="bja" data-x="sur" ${two ? '' : 'disabled'}>포기</button></div>`
      : betRow() + `<div style="flex:1"></div><button class="box gold big stick" data-a="bja" data-x="deal" ${!betNow() || S.chip < betNow() ? 'disabled' : ''}>${K}돌린다<small class="num">칩 ${betNow()}</small></button>`}`, true);
  },
  cards() {   // 카드 탁자: 하던 판이 있으면 그 판으로, 없으면 고른다
    if (S.bj && S.bj.st === 'play') return W.bj(); if (S.war && S.war.st === 'play') return W.war();
    open('cards', `<div class="bjdealer"><img class="px" src="assets/stand/bernard.png" alt=""></div>${ttl('카드 탁자')}
<button class="box big" data-a="cardsel" data-x="bj">${K}블랙잭</button><button class="box big" data-a="cardsel" data-x="war">${K}카지노 워</button>`, true);
  },
  war() {
    SFXN.forEach(n => sfxLoad(n).catch(() => { }));
    const h = S.war, play = h && h.st === 'play';
    const res = !h || play ? '' : { win: '<b style="color:#97e676">이겼다</b>&nbsp;', tie: '<b style="color:#ffd978">무승부</b>&nbsp;', fold: '<span style="color:#8ba3c7">포기</span>&nbsp;', lose: '<span style="color:#ff8f80">졌다</span>' }[h.res] + (h.pay ? gain(h.pay) : '');
    open('war', `<div class="bjdealer"><img class="px" src="assets/stand/bernard.png" alt=""></div><div class="ttl" style="margin-top:6px">카지노 워<span style="order:2;display:flex;gap:5px;align-items:center">${chipTag()}</span></div>
<div class="felt"><div class="hand">${h ? (play ? seeCard(h.d) : cardHtml(h.d)) : ''}</div><div class="hand">${h ? cardHtml(h.p) : ''}</div></div>
<div class="payline">승부 ×${WAR.win} · 무승부 ×${WAR.tie} · 포기 ×${WAR.fold}</div><div class="slotres">${res}</div>
${play ? `<div class="acts4" style="grid-template-columns:1fr 1fr 1fr"><button class="btn y" data-a="wara" data-x="go">승부</button><button class="btn" data-a="wara" data-x="tie" ${S.chip >= h.bet ? '' : 'disabled'}>무승부</button><button class="btn" data-a="wara" data-x="fold">포기</button></div>`
      : betRow() + `<div style="flex:1"></div><button class="box gold big stick" data-a="wara" data-x="deal" ${!betNow() || S.chip < betNow() ? 'disabled' : ''}>${K}돌린다<small class="num">칩 ${betNow()}</small></button>`}`, true);
  },
  btable() {   // 빙고 탁자: 골드 빙고와 셧 더 박스
    if (S.gb && S.gb.st === 'play') return W.gbingo(); if (S.sb && S.sb.st === 'play') return W.shut();
    open('btable', `<div class="bjdealer"><img class="px" src="assets/stand/bernard.png" alt=""></div>${ttl('빙고 탁자')}
<button class="box big" data-a="btsel" data-x="gb">${K}골드 빙고</button><button class="box big" data-a="btsel" data-x="shut">${K}셧 더 박스</button>`, true);
  },
  gbingo() {
    SFXN.forEach(n => sfxLoad(n).catch(() => { }));
    const g = S.gb, play = g && g.st === 'play', cov = g ? g.f.map(i => g.t[i]) : [];
    const cells = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="${cov.includes(n) ? 'on' : ''}${g && g.g === n ? ' gold' : ''}" disabled>${n}</button>`).join('');
    const tiles = g ? g.t.map((n, i) => g.f.includes(i) ? `<div class="card"><b>${n}</b></div>` : play ? `<button class="tile" data-a="gbflip" data-x="${i}">${seeOn() ? `<div class="card see"><b>${n}</b></div>` : '<div class="card bk"></div>'}</button>` : `<div class="card see"><b>${n}</b></div>`).join('') : '';
    const res = !g || play ? '' : { both: '<b style="color:#ffd978">골드 빙고</b>&nbsp;', line: '<b style="color:#97e676">빙고</b>&nbsp;', gold: '<span style="color:#ffd978">골드 넘버</span>&nbsp;', none: '<span style="color:#8ba3c7">꽝</span>' }[g.res] + (g.pay ? gain(g.pay) : '');
    open('gbingo', `<div class="bjdealer"><img class="px" src="assets/stand/bernard.png" alt=""></div><div class="ttl" style="margin-top:6px">골드 빙고<span style="order:2;display:flex;gap:5px;align-items:center">${chipTag()}</span></div>
<div class="felt"><div class="bgrid s" style="margin:0">${cells}</div><div class="hand" style="justify-content:center">${tiles}</div></div>
<div class="payline">빙고 ×${GBINGO.line} · 골드 넘버 ×${GBINGO.gold} · 골드 빙고 ×${GBINGO.both}</div><div class="slotres">${res}</div>
${play ? '' : betRow() + `<div style="flex:1"></div><button class="box gold big stick" data-a="gba" data-x="deal" ${!betNow() || S.chip < betNow() ? 'disabled' : ''}>${K}판을 받는다<small class="num">칩 ${betNow()}</small></button>`}`, true);
  },
  shut() {
    SFXN.forEach(n => sfxLoad(n).catch(() => { }));
    const g = S.sb, play = g && g.st === 'play', tot = g && g.roll ? g.roll[0] + g.roll[1] : 0, sum = g ? g.sel.reduce((a, i) => a + g.n[i], 0) : 0;
    const cells = g ? g.n.map((n, i) => `<button class="${g.m[i] ? 'on' : g.sel.includes(i) ? 'sel' : ''}" data-a="sbpick" data-x="${i}" ${play && g.need && !g.m[i] ? '' : 'disabled'}>${n}</button>`).join('') : SHUT.sq.map(n => `<button disabled>${n}</button>`).join('');
    const res = !g ? '' : play ? (g.roll && !g.need && !g.did ? '<span style="color:#8ba3c7">덮을 수 없다</span>' : '') : g.pay ? `<b style="color:#ffd978">한 줄</b>&nbsp;${gain(g.pay)}` : '<span style="color:#8ba3c7">꽝</span>';
    open('shut', `<div class="bjdealer"><img class="px" src="assets/stand/bernard.png" alt=""></div><div class="ttl" style="margin-top:6px">셧 더 박스<span style="order:2;display:flex;gap:5px;align-items:center">${chipTag()}</span></div>
<div class="felt"><div class="bgrid s" style="margin:0">${cells}</div><div class="hand" style="justify-content:center;min-height:48px">${g && g.roll ? dieHtml(g.roll[0]) + dieHtml(g.roll[1]) + `<span class="tot num" style="margin-left:10px">${tot}</span>` : ''}</div></div>
<div class="payline">두 번 안에 한 줄 ×${SHUT.pay}</div><div class="slotres">${res}</div>
${play ? (g.need ? `<button class="box gold big stick" data-a="sba" data-x="cover" ${sum === tot ? '' : 'disabled'}>${K}덮는다<small class="num">${sum} / ${tot}</small></button>` : `<button class="box gold big stick" data-a="sba" data-x="roll">${K}굴린다<small class="num">${g.k + 1} / ${SHUT.rolls}</small></button>`)
      : betRow() + `<div style="flex:1"></div><button class="box gold big stick" data-a="sba" data-x="deal" ${!betNow() || S.chip < betNow() ? 'disabled' : ''}>${K}판을 받는다<small class="num">칩 ${betNow()}</small></button>`}`, true);
  },
  roul(spin) {
    SFXN.forEach(n => sfxLoad(n).catch(() => { }));
    const L = rlS.last, b = rlBet, on = (t, n) => b.t === t && (t !== 'n' || b.n === n) ? ' y' : '';
    open('roul', `${ttl('미니 룰렛')}<div class="sub" style="display:flex;gap:6px;align-items:center">${chipTag()}</div>
<div class="roulbox"><canvas id="rl" width="250" height="250"></canvas></div>
<div class="slotres">${spin || !L ? '' : `<b class="num" style="color:${L.r ? (L.r % 2 ? '#ff8f80' : '#cfe2ff') : '#97e676'}">${L.r}</b>&nbsp;${L.pay ? gain(L.pay) : ''}`}</div>
<div class="rlbets"><button class="btn${on('odd')}" data-a="rlbet" data-x="odd" ${spin ? 'disabled' : ''}>홀 ×${ROUL.eo}</button><button class="btn${on('even')}" data-a="rlbet" data-x="even" ${spin ? 'disabled' : ''}>짝 ×${ROUL.eo}</button><span class="num">숫자 ×${ROUL.num}</span></div>
<div class="rlnums">${ROUL.ring.slice().sort((x, y) => x - y).map(n => `<button class="btn${on('n', n)}" data-a="rlbet" data-x="n,${n}" ${spin ? 'disabled' : ''}>${n}</button>`).join('')}</div>
${betRow(spin)}<div style="flex:1"></div>
<button class="box gold big stick" data-a="rlspin" ${spin || !betNow() || S.chip < betNow() ? 'disabled' : ''}>${K}굴린다<small class="num">칩 ${betNow()}</small></button>`, true);
    if (!spin) rlDraw($('#rl'), L ? rlAng(L.r) : null, RLR.in);
  },
  grocer(cart) {
    open(cart ? 'foodcart' : 'grocer', `${ttl(cart ? '야시장 · 먹거리 포장마차' : '야시장 · 식재료 좌판')}<div class="sub">가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div>` + (cart ? CARTSELL : Object.keys(FOODS).filter(id => !FOODS[id].chip && !FARMSELL.concat(CARTSELL, WITCHFOOD).includes(id))).map(id => `<div class="row">${fic(id, 30)}<span class="g">${fname(id)}<small>가진 것 ${S.food[id] || 0}</small></span>
<button class="btn y" data-a="fbuy" data-x="${id},1" ${S.gold < dc(FOODG[id]) ? 'disabled' : ''}>${dc(FOODG[id])}</button><button class="btn y" data-a="fbuy" data-x="${id},5" ${S.gold < dc(FOODG[id]) * 5 ? 'disabled' : ''}>×5</button></div>`).join(''));
  },
  bag(t) {
    t = t || 'm';
    const ids = Object.keys(ITEMS).filter(id => S.inv[id]).sort(matSort), ps = Object.keys(S.pot);
    let g, d = '';
    if (t === 'm') {
      g = ids.map(id => `<button class="cell" data-a="selm" data-x="${id}" aria-label="${ITEMS[id].n}">${id === sel ? K : ''}${iic(id, 40)}<b class="num">${S.inv[id]}</b></button>`).join('');
      if (sel && ITEMS[sel]) d = `<div class="box"><b>${ITEMS[sel].n}</b>${ITEMS[sel].ds ? ` <small style="color:#8ba3c7">${ITEMS[sel].ds}</small>` : ''} <div style="margin-top:6px">${itags(sel)}</div></div>`;
    } else if (t === 's') {
      g = Object.keys(S.seed).filter(id => S.seed[id]).sort(matSort).map(id => `<div class="cell" aria-label="${ITEMS[id].n} 씨앗">${sic(id, 40)}<b class="num">${S.seed[id]}</b></div>`).join('');
      d = '';
    } else if (t === 'f') {
      g = Object.keys(FOODS).filter(id => S.food[id]).map(id => `<button class="cell" data-a="self" data-x="${id}" aria-label="${fname(id)}">${id === sel ? K : ''}${fic(id, 40)}<b class="num">${S.food[id]}</b></button>`).join('');
      d = sel && FOODS[sel] ? `<div class="box"><b>${fname(sel)}</b></div>` : '';
    } else if (t === 'a') {   // 장비(쓰면 능력치가 오르고 사라진다)가 위, 장신구(선물용. 착용할 수 없다)가 아래
      const gs = Object.keys(S.gear || {}).filter(GEAR), G = GEAR;
      g = gs.map(k => `<button class="cell" data-a="selg" data-x="${k}" aria-label="${G(k).n}">${k === sel ? K : ''}${ic(G(k).ic, G(k).c, 40)}${S.gear[k] > 1 ? `<b class="num">${S.gear[k]}</b>` : ''}</button>`).join('') || '<div style="grid-column:1/-1;font-size:12px;color:#8ba3c7">가진 장비가 없다.</div>';
      const arts = Object.keys(S.art).map(a => `<button class="cell" data-a="sela" data-x="${a}" aria-label="${ARTS[a].n}">${a === sel ? K : ''}${aic(a, 40)}<b class="num">${S.art[a]}</b></button>`).join('');
      if (sel && G(sel) && S.gear && S.gear[sel]) { const o = G(sel); d = `<div class="box gold">${K}<b style="color:#fff0c4">${o.n}</b><div style="font-size:12px;color:#b9c6dc;margin:3px 0 8px">${o.d}.${o.st ? ` ${GOVST[o.st]} +${o.v}` : ''}</div><button class="btn y" data-a="gearuse" data-x="${sel}">쓴다</button></div>`; }
      else if (sel && ARTS[sel] && S.art[sel]) d = `<div class="box gold">${K}<b style="color:#fff0c4">${ARTS[sel].n}</b><div style="font-size:12px;color:#b9c6dc;margin-top:3px">${ARTS[sel].d}.</div></div>`;
      if (arts) d = `<div class="sub" style="margin-top:4px">장신구 · 선물용</div><div class="grid">${arts}</div>` + d;
    } else if (t === 'd') {
      g = Object.keys(S.dish).map(k => `<button class="cell" data-a="seld" data-x="${k}" aria-label="${DISH[k].n}">${k === sel ? K : ''}${dic(k, 40)}<b class="num">${S.dish[k]}</b></button>`).join('');
      if (sel && S.dish[sel]) {
        const o = DISH[sel];
        d = `<div class="box gold">${K}<div style="font-size:16px;font-weight:700;color:#fff0c4">${o.n}</div><div style="font-size:12px;color:#b9c6dc;margin:3px 0 6px">${o.d}</div>
${o.m ? `<div class="ings">${sel.split('+').map(id => fic(id, 20) + `<span style="font-size:12px;margin-right:6px">${fname(id)}</span>`).join('')}</div>` : ''}
<div style="font-size:12px;color:#b9c6dc;margin-top:6px">기준 값 <span class="num" style="color:#ffd978">${dval(sel)}</span></div></div>`;
      }
    } else {
      g = ps.map(k => { const p = pp(k); return `<button class="cell" data-a="selp" data-x="${k}" aria-label="${pname(p)}">${k === sel ? K : ''}${pic(p, 40)}<b class="num">${S.pot[k]}</b>${p.c ? `<em>${S.known[p.c] ? '+' : '?'}</em>` : ''}</button>`; }).join('');
      if (sel && S.pot[sel]) {
        const p = pp(sel);
        d = `<div class="box gold">${K}<div style="font-size:16px;font-weight:700;color:#fff0c4">${pname(p)}${ctext(p)}</div>
<div style="font-size:12px;color:#b9c6dc;margin:3px 0 8px">${p.c ? (S.known[p.c] ? COMBO[p.c][1] : '처음 보는 효과가 붙어 있다. 써 보거나 분석하면 안다.') : '토벌 때 쓰는 약이다.'} 기준 값 <span class="num" style="color:#ffd978">${val(p)}</span></div>
<div style="display:flex;gap:6px"><button class="btn y" data-a="drink" data-x="${sel}">마시기</button>${p.c && !S.known[p.c] ? `<button class="btn" data-a="scanbag" data-x="${p.c}">분석 MP ${COST.scan}</button>` : ''}</div></div>`;
      }
    }
    open('bag', `${ttl('가방')}<div class="tabs sm"><button class="${t === 'm' ? 'on' : ''}" data-a="bag" data-x="m">재료</button><button class="${t === 'p' ? 'on' : ''}" data-a="bag" data-x="p">포션</button><button class="${t === 's' ? 'on' : ''}" data-a="bag" data-x="s">씨앗</button><button class="${t === 'f' ? 'on' : ''}" data-a="bag" data-x="f">식재료</button><button class="${t === 'd' ? 'on' : ''}" data-a="bag" data-x="d">요리</button><button class="${t === 'a' ? 'on' : ''}" data-a="bag" data-x="a">장비</button></div>
<div class="grid">${g || '<div style="grid-column:1/-1;font-size:12px;color:#8ba3c7">비어 있다.</div>'}</div>${d}`);
  },
  seed(i) {
    const ids = Object.keys(S.seed).filter(id => S.seed[id]).sort(matSort);
    const row = id => S.up.multi ? `<div class="row">${sic(id, 30)}<span class="g">${ITEMS[id].n} 씨앗<small>${S.seed[id]}알</small></span>${tag(ITEMS[id].d, ITEMS[id].v[ITEMS[id].d])}<button class="btn sm" data-a="sow" data-x="${i},${id},1">심기</button><button class="btn sm" data-a="sow" data-x="${i},${id},5">5칸</button><button class="btn sm y" data-a="sow" data-x="${i},${id},all">전부</button></div>`
      : `<button class="row" data-a="sow" data-x="${i},${id},1" style="text-align:left;color:inherit">${sic(id, 30)}<span class="g">${ITEMS[id].n} 씨앗<small>${S.seed[id]}알</small></span>${tag(ITEMS[id].d, ITEMS[id].v[ITEMS[id].d])}</button>`;
    open('seed', `${ttl('심기')}${ids.length ? ids.map(row).join('') : '<div class="box">씨앗이 없다.</div>'}`);
  },
  // 씨앗 상자(심기 자동을 사면 밭에 생긴다): 넣어 둔 씨앗만, 넣은 순서대로, 자고 일어날 때 빈 칸에 심긴다
  sbox() {
    const B = S.sbox || [], ids = Object.keys(S.seed).filter(id => S.seed[id]).sort(matSort);
    const inb = B.length ? B.map(([id, n], k) => `<div class="row">${sic(id, 30)}<span class="g">${ITEMS[id].n} 씨앗<small>${n}알</small></span><button class="btn sm" data-a="sbout" data-x="${k}">꺼낸다</button></div>`).join('') : '<div class="sub" style="padding:8px 0">비어 있다.</div>';
    const bag = ids.map(id => `<div class="row">${sic(id, 30)}<span class="g">${ITEMS[id].n} 씨앗<small>${S.seed[id]}알</small></span><button class="btn sm" data-a="sbin" data-x="${id},1">1</button><button class="btn sm" data-a="sbin" data-x="${id},5">5</button><button class="btn sm y" data-a="sbin" data-x="${id},all">전부</button></div>`).join('');
    open('sbox', `${ttl('씨앗 상자')}<div class="sub">위쪽 씨앗부터 자동으로 심긴다.</div>${inb}${bag ? '<div class="sub" style="margin-top:6px">가방</div>' + bag : ''}`);
  },
  plot(i) {
    const pl = S.plots[i]; if (plowS !== i) plowS = -1;
    const rows = Object.keys(S.pot).map(k => { const p = pp(k), f = plotFx(p, pl); return f.length ? `<div class="row">${pic(p, 30)}<span class="g">${pname(p)}${ctext(p)}<small>${f.filter(Boolean).concat(S.pot[k] + '병').join(' · ')}</small></span><button class="btn y" data-a="spray" data-x="${i},${k}">뿌리기</button></div>` : ''; }).join('');
    open('plot', `${ttl('밭 살피기')}<div class="box"><div class="line"><span>심긴 것</span><b>${pl.id ? ITEMS[pl.id].n + (ripe(pl) ? ' · 다 자람' : (hungry(pl) ? ' · 자랄 기미가 없다' : pl.wet ? ' · 자라는 중' : ' · 물 필요') + ' (' + pl.st + '/' + days(pl.id) + '일)') : '빈 칸'}</b></div>
<div class="line"><span>칸 단계</span><b class="num">${pl.lv} / 4</b></div><div class="line"><span>한 번 거두면</span><b class="num">${pl.id ? yieldOf(pl) + '개' : '-'}</b></div></div>
${pl.id && !ripe(pl) ? (pl.d === S.day && pl.st === 0 ? `<button class="btn" data-a="unsow" data-x="${i}">씨앗 도로 거두기</button>` : `<button class="btn" data-a="plow" data-x="${i}">${plowS === i ? '한 번 더 누르면 갈아엎는다' : '갈아엎기'}</button>`) : ''}
<div class="sub">뿌릴 수 있는 포션</div>${rows || '<div style="font-size:12px;color:#8ba3c7">지금 이 칸에 쓸 포션이 없다.</div>'}`);
  },
  market(t) {
    t = t || 's';
    const hot = S.dem.indexOf(1.3), cold = S.dem.indexOf(.7);
    let b = '';
    if (t === 's') {
      b = `<div class="sub">진열 ${S.list.length}/${nshelf()}</div>` + S.list.map((o, i) => {
        return `<div class="row">${lic(o.k, 30)}<span class="g">${lname(o.k)}<small>팔릴 확률 <b class="num" style="color:#97e676">${Math.round(prob(o) * 100)}%</b></small></span>
<button class="btn" data-a="pr" data-x="${i},-1" style="min-width:34px" aria-label="값 내리기">−</button><b class="num" style="color:#ffd978;min-width:38px;text-align:center">${o.g}</b><button class="btn" data-a="pr" data-x="${i},1" style="min-width:34px" aria-label="값 올리기">+</button>
<button class="btn" data-a="unlist" data-x="${i}" style="min-width:40px">내림</button></div>`;
      }).join('') + '<div class="sub" style="margin-top:4px">가진 포션</div>' + (Object.keys(S.pot).map(k => { const p = pp(k); return `<div class="row">${pic(p, 30)}<span class="g">${pname(p)}${ctext(p)}<small>${S.pot[k]}병 · 기준 값 ${val(p)}</small></span>${S.pot[k] > 1 ? `<button class="btn" data-a="listall" data-x="${k}" ${S.list.length >= nshelf() ? 'disabled' : ''}>전부</button>` : ''}<button class="btn y" data-a="list" data-x="${k}" ${S.list.length >= nshelf() ? 'disabled' : ''}>올리기</button></div>`; }).join('') || '<div style="font-size:12px;color:#8ba3c7">팔 포션이 없다.</div>')
        + (Object.keys(S.dish).length ? '<div class="sub" style="margin-top:4px">가진 요리</div>' + Object.keys(S.dish).map(k => `<div class="row">${dic(k, 30)}<span class="g">${DISH[k].n}<small>${S.dish[k]}개 · 기준 값 ${dval(k)}</small></span>${S.dish[k] > 1 ? `<button class="btn" data-a="listall" data-x="d:${k}" ${S.list.length >= nshelf() ? 'disabled' : ''}>전부</button>` : ''}<button class="btn y" data-a="list" data-x="d:${k}" ${S.list.length >= nshelf() ? 'disabled' : ''}>올리기</button></div>`).join('') : '');
    } else if (t === 'r') {
      ensureWeek(); const wk = S.wk, pay = (g, r) => `<span class="coin"></span><b class="num" style="color:#ffd978">${g}</b>${r ? `<span class="sub">R</span><b class="num" style="color:#9cd0ff">${r}</b>` : ''}`;
      const btn = (x, ok) => `<button class="btn y" data-a="req" data-x="${x}" ${ok ? '' : 'disabled'}>납품</button>`;
      b = S.req.map((q, i) => { const ok = potFit(q)[0], ty = q.ty || 'g';
        const head = ty === 'gov' ? '헌터 관리청' : ty === 'ms' ? PEOPLE[q.id].n : q.nick;
        return `<div class="row"><span class="g"><b>${head}</b>${ty === 'ms' ? `<small>${q.say}</small>` : ''}<small>${qLabel(q)} 한 병</small></span>${pay(q.g, q.rate && Math.round(q.rate * (rw('sosia') ? 1.5 : 1)))}${btn(i, ok)}</div>`; }).join('') || '<div class="box">오늘 의뢰는 다 끝냈다.</div>';
      vilWeek(); const bn = potFit(wk.bulk).reduce((a, k) => a + S.pot[k], 0), dk = wk.dish.k, made = S.cook[dk];
      b += '<div class="sub" style="margin-top:4px">이번 주</div>'
        + (wk.bulk.done ? '' : `<div class="row"><span class="g"><b>대량 납품</b><small>${qLabel(wk.bulk)} ${wk.bulk.n}병</small></span>${pay(wk.bulk.g)}${btn('bulk', bn >= wk.bulk.n)}</div>`)
        + (wk.vil && !wk.vil.done ? `<div class="row"><span class="g"><b>젠의 대량 주문</b><small>${qLabel(wk.vil)} ${wk.vil.n}병</small></span>${pay(wk.vil.g)}${btn('vil', potFit(wk.vil).reduce((a, k) => a + S.pot[k], 0) >= wk.vil.n)}</div>` : '')
        + (wk.dish.done ? '' : `<div class="row">${made ? dic(dk, 30) : ic('misc/padlock', '#56688a', 30)}<span class="g"><b${made ? '' : ' style="color:#7f93b3"'}>${made ? DISH[dk].n : '???'}</b><small>${DISH[dk].d}</small></span>${pay(wk.dish.g)}${btn('dish', S.dish[dk])}</div>`)
        + (wk.hum.heard && !wk.hum.done ? `<div class="row"><span class="g"><b>허밍버드</b><small>${qLabel(wk.hum)} 한 병</small></span>${pay(wk.hum.g)}<span class="sub">직접</span></div>` : '');
    }
    const tb = [['s', '팔기'], ['r', '의뢰']].map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-a="market" data-x="${k}">${n}</button>`).join('');
    open('market', `${ttl('마켓')}<div class="box" style="font-size:12px">오늘 잘 나가는 것 <b style="color:${DIRS[hot].c}">${DIRS[hot].e}</b> · 안 나가는 것 <b style="color:${DIRS[cold].c}">${DIRS[cold].e}</b></div><div class="tabs">${tb}</div>${b}`);
  },
  // 야시장 돗자리 좌판: 조건을 채운 구역 장비가 깔린다. 조건은 안 적는다. 한 번 사면 없어진다
  backdeal() {
    const L = ZGEAR.filter(o => !(S.zg && S.zg[o.k]) && ZCOND[o.k]());
    if (!L.length) return say('낡은 천만 깔려 있다.');
    open('backdeal', `${ttl('야시장 · 돗자리 좌판')}<div class="sub">가진 골드 <span class="num" style="color:#ffd978">${S.gold}</span></div>` + L.map(o => `<div class="row">${ic(o.ic, o.c, 30)}<span class="g">${o.n}<small>${o.d}</small></span><span class="coin"></span><b class="num" style="color:#ffd978">${o.g}</b><button class="btn y" data-a="zbuy" data-x="${o.k}" ${S.gold < o.g ? 'disabled' : ''}>산다</button></div>`).join(''));
  },
  // 만물상 저울: 물건을 올리면 반대편에 급이 비슷한 재료 둘이 뜨고, 바꾸면 그 가운데 하나가 온다. 하루에 JUNK.scale 번
  jscale() {
    const T = ttl('만물상 · 저울'), used = jscUsed();
    if (jsel) { const [k, id] = jsel, c = jcand(k, id), nm = jname(k, id);
      return open('jscale', T + `<div class="box" style="text-align:center">${K}<div style="display:flex;align-items:center;justify-content:center;gap:10px;padding:6px 0">${jicon(k, id, 40)}<b class="num" style="color:#8ba3c7">→</b>${c.length ? c.map(o => `<span style="position:relative;display:inline-flex">${iic(o[0], 40)}<b class="num" style="position:absolute;right:-4px;bottom:-4px;font-size:12px">${o[1]}</b></span>`).join('<span class="sub">/</span>') : '<span class="sub">…</span>'}</div>
<div style="font-size:13px">${nm}</div><div class="sub">${c.length ? c.map(o => ITEMS[o[0]].n + ' ' + o[1]).join(' 또는 ') : '저울이 기울지 않는다.'}</div></div>
<div style="display:flex;gap:6px"><button class="btn y" style="flex:1" data-a="jswap" ${c.length && used < JUNK.scale ? '' : 'disabled'}>바꾼다</button><button class="btn" style="flex:1" data-a="jput" data-x="">내린다</button></div>`); }
    open('jscale', T + (used >= JUNK.scale ? '<div class="sub" style="padding:8px 0">저울이 더는 움직이지 않는다.</div>' : jrows((k, id) => `<button class="btn y" data-a="jput" data-x="${k}|${id}">올린다</button>`, ['inv'])));
  },
  // 만물상 유리 진열장: 내야 할 물건이 정해진 물물교환 창구
  jcase() {
    const row = (icn, n, sm, need, ok, x, out) => `<div class="row">${icn}<span class="g">${n}<small>${sm}</small></span>${out ? '<span class="sub">품절</span>' : `<span class="sub" style="text-align:right">${need}</span><button class="btn y" data-a="jcbuy" data-x="${x}" ${ok ? '' : 'disabled'}>바꾼다</button>`}</div>`;
    let b = JCASE.filter(o => !(o.once && ((S.jonce && S.jonce[o.k]) || (S.gov && S.gov[o.old])))).map(o => { const it = ITEMS[o.k] || GEAR(o.k); return row(ITEMS[o.k] ? iic(o.k, 30) : ic(it.ic, it.c, 30), it.n, it.ds || it.d + '.', `${JNEED[o.need]} ${o.n}<br>가진 것 ${jhave(o.need)}`, jhave(o.need) >= o.n, o.k); }).join('');
    const sh = S.shelf || 0, a = JUNK.shelf[sh], sea = ['flamefruit', 'floatstone', 'venompearl'];
    b += row(ic('misc/two-coins', '#ffd978', 30), '마켓 진열 칸', sh >= 4 ? `${nshelf()}칸` : `${nshelf()}칸 → ${nshelf() + 1}칸`, a ? `${ARTS[a].n} 1<br>가진 것 ${S.art[a] || 0}` : '', a && S.art[a], 'shelf', sh >= 4);
    b += row(ic('mob/sea-dragon', '#d07bff', 30), '묵린만의 물때', '수요일과 목요일에도 물이 열린다.', `${sea.map(id => ITEMS[id].n).join('·')}<br>하나씩`, sea.every(id => S.inv[id]), 'sea', S.flag.sea2);
    open('jcase', `${ttl('만물상 · 유리 진열장')}<div class="sub">골드는 받지 않는다</div>${b}`);
  },
  // 만물상 잡동사니 상자: 넣으면 다른 것이 아무렇게나 나온다
  jbox() {
    const got = jboxL ? `<div class="box"><div class="sub">나온 것</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">${jboxL.map(g => `<span style="display:inline-flex;align-items:center;gap:3px;font-size:12px">${g[2]}${g[3]} <b class="num">${g[1]}</b></span>`).join('')}</div></div>` : '';
    open('jbox', `${ttl('만물상 · 잡동사니 상자')}${got}` + jrows((k, id, n) => `${n > 1 ? `<button class="btn" data-a="jboxin" data-x="${k}|${id}|a">전부</button>` : ''}<button class="btn y" data-a="jboxin" data-x="${k}|${id}|1">넣는다</button>`, ['dish', 'food']));
  },
  train(k, g) {
    const T = TRAIN[k], c = trainCost();
    open('train', `${ttl(MINI[g].n)}<div class="box"><div class="line"><span>${T.label}</span><b class="num">${S[T.stat]}</b></div></div><div style="flex:1"></div>
<button class="box gold big stick" data-a="train" data-x="${g}">${K}수련한다<small class="num">MP ${c} · 효율 ${Math.round(effNow(c) * 100)}%</small></button>`);
  },
  stat(id) {
    win = 'stat'; $('#mm').classList.remove('on'); $('#mm').style.display = 'none'; held = null; if (!(history.state && history.state.w)) history.pushState({ w: 1 }, '');
    const e = $('#win'); e.className = 'talk statw'; e.innerHTML = `<div class="tstage">${standOn(id) ? `<img class="px" src="assets/stand/${id}.png" alt="">` : `<img class="px dot" src="assets/people/${id}.png" alt="" onerror="this.remove()">`}${statHtml(id)}</div>`; e.style.display = 'flex';
  },
  me() {
    const eff = [resistLv() ? ['', '약한 독 내성', '독 내성', '강한 독 내성'][resistLv()] : '', zealNow() ? '투지' : '', S.sw && S.day < S.sw.d + 7 ? SW[S.sw.k] : ''].filter(Boolean);
    const lab = id => PEOPLE[id] ? shown(id) : S.max >= STATG[STAT[id][0]] || S.met[id] ? nameOf(id) : '???';
    const srt = a => a.map(id => [id, lab(id)]).sort((x, y) => (x[1] === '???') - (y[1] === '???') || x[1].localeCompare(y[1], 'ko'));   // 가나다순, 이름 모르는 사람은 끝
    const rd = Object.keys(S.read || {}).filter(id => STAT[id]), ms = srt(rd.filter(id => PEOPLE[id])), ex = srt(rd.filter(id => !PEOPLE[id]));
    const btn = ([id, n]) => `<button class="row" data-a="statof" data-x="${id}" style="width:100%;text-align:left"><span class="g">${n}</span></button>`;
    open('me', `${ttl('상태창')}<div class="stat" style="position:static;width:auto;transform:none;max-height:none;flex:none;overflow:visible"><div class="sname">진위</div><div class="line"><span>소속</span><b>무소속</b></div><div class="line"><span>등급</span><b>${RANKS[S.rank || 0]}급 서포터(연금술사)</b></div><div class="line"><span>능력</span><b>상태창</b></div>
<div class="line"><span>마력량</span><b class="num">${S.max}</b></div><div class="line"><span>전투력</span><b class="num">${S.cp}</b></div><div class="line"><span>기술력</span><b class="num">${S.sk}</b></div><div class="line"><span>실적</span><b class="num">${S.rate || 0}</b></div>${eff.length ? `<div class="line"><span>상태</span><b>${eff.join(', ')}</b></div>` : ''}</div>
${rd.length ? '<div class="sub">살펴본 사람</div>' + ms.map(btn).join('') + (ms.length && ex.length ? '<div class="sep"></div>' : '') + ex.map(btn).join('') : ''}`);
  },
  codex(t) {
    if (win !== 'codex') sfx('book');
    t = t || 'c';
    const tb = `<div class="tabs"><button class="${t === 'c' ? 'on' : ''}" data-a="codex" data-x="c">조합식</button><button class="${t === 'd' ? 'on' : ''}" data-a="codex" data-x="d">요리 도감</button></div>`;
    if (t === 'd') {
      let h = '', last = null;
      DISHES.forEach(o => {
        const ok = knowD(o.k), ing = o.k.split('+');
        if (o.m !== last) { last = o.m; h += `<div class="sub" style="margin-top:6px;color:#c9a65a">${o.mn}</div>`; }
        h += `<div class="row"${ok ? ' style="border-color:#6f5a2a"' : ''}>${ok ? dic(o.k, 30) : ic('misc/padlock', '#56688a', 30)}<span class="g"><b${ok ? '' : ' style="color:#7f93b3"'}>${ok ? o.n : '???'}</b><small>${o.d}</small></span><span class="ings">${ing.map(id => ok ? fic(id, 20) : '<i class="q">?</i>').join('')}</span></div>`;
      });
      return open('codex', `${ttl('책장 · 요리 도감')}${tb}<div class="sub">만들어 본 요리 <span class="num" style="color:#ffd978">${Object.keys(S.cook).length}</span> / ${DISHES.length}</div>${h}`);
    }
    open('codex', `${ttl('책장 · 조합식')}${tb}<div class="sub">밝혀낸 조합 <span class="num" style="color:#ffd978">${FORM.filter(c => S.known[c]).length}</span> / ${FORM.length}</div>` + FORM.map(c => { const ok = S.known[c];
      return `<div class="row"${ok ? ' style="border-color:#6f5a2a"' : ''}><span style="display:flex;align-items:center;gap:3px;flex:none">${[...c].map(i => dvec(+i, 20)).join('<span class="num" style="color:#8ba3c7">+</span>')}<span class="num" style="color:#8ba3c7;margin:0 2px">=</span></span><span class="g">${ok ? `<b>${COMBO[c][0]}</b><small>${COMBO[c][1]}</small>` : '<b style="color:#7f93b3">???</b>'}</span></div>`; }).join(''));
  },
  sleep() {
    const dry = live().filter(p => p.id && !ripe(p) && !p.wet).length;
    open('sleep', `${ttl('침대')}<div class="box">오늘을 마감한다.<div class="line" style="margin-top:6px"><span>마켓 진열</span><b class="num">${S.list.length}개</b></div>
${dry && !S.up.water ? `<div class="line" style="color:#ff8f80"><span>물 안 준 칸</span><b class="num">${dry}칸</b></div>` : ''}</div>
<button class="box gold big" data-a="settle">${K}잔다</button><button class="btn" data-a="close" style="height:44px">더 한다</button>`);
  },
  dream(id) {   // 회상: 누구의 기억을 볼지, 어느 기억을 볼지. 안 본 기억은 ??? 이고 못 고른다
    const dark = h => { open('dream', `<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:6px">${h}</div>`, true); };
    if (!id) return dark(`<div class="ttl" style="justify-content:center">누구 생각을 하며 잠들까?</div>` + Object.keys(PEOPLE).filter(p => STORY[p] && S.met[p] !== undefined).map(p => `<button class="btn" data-a="dream" data-x="${p}" style="height:38px">${shown(p)}</button>`).join('') + `<button class="btn" data-a="dreamoff" style="height:38px;margin-top:8px">그냥 잔다</button>`);
    dark(`<div class="ttl" style="justify-content:center">${shown(id)}</div>` + Object.keys(STORY[id]).map((lv, i) => stLv(id, lv) ? `<button class="btn" data-a="dreamgo" data-x="${id},${lv}" style="height:38px">${ORD[i]} 번째 기억</button>` : `<button class="btn" disabled style="height:38px">???</button>`).join('') + `<button class="btn" data-a="dream" data-x="" style="height:38px;margin-top:8px">돌아가기</button>`);
  },
  settle(L, earn) {
    open('settle', `<div class="ttl" style="margin-top:6px">${S.day - 1}일차 정산</div><div class="box gold">${K}${L.map(l => `<div class="line"><span>${l[0]}</span><b class="num" style="color:${l[2] || '#e2e9f7'}">${l[1]}</b></div>`).join('')}
<div class="line" style="border:0;margin-top:6px;font-size:15px"><span>번 돈</span><b class="num" style="color:#ffd978">+${earn}</b></div></div>
<button class="box gold big" data-a="close">${K}${S.day}일차 아침</button>`);
  },
  hum() {
    const h = S.wk.hum, k = potFit(h)[0];
    open('hum', `${ttl('허밍버드')}<div class="row">${k ? pic(pp(k), 30) : '<i class="q">?</i>'}<span class="g">${qLabel(h)} 한 병<small>${k ? pname(pp(k)) + ctext(pp(k)) : '가진 것 없음'}</small></span><span class="coin"></span><b class="num" style="color:#ffd978">${h.g}</b></div>
<div style="flex:1"></div><button class="box gold big stick" data-a="humgive" ${k ? '' : 'disabled'}>${K}건넨다</button>`);
  },
  desk(t) {
    t = t || 'p'; const r = S.rank || 0, P = PROMO[r]; let b;
    if (t === 'p') {
      if (!P) b = '<div class="sub" style="padding:8px 0">더 오를 등급이 없다.</div>';
      else if ((S.rate || 0) < P.rate) b = `<div class="sub" style="padding:8px 0">실적 <b class="num">${S.rate || 0}</b> / 부족</div>`;   // 내 숫자만 보여 준다. 얼마가 필요한지는 안 알려 준다
      else { const pk0 = promoPick(P.need), full = pk0.every(Boolean);
        b = '<div class="sub">승급 심사 · 낸 것은 돌려받지 못한다</div>' + P.need.map((sl, i) => { const k = pk0[i], p = k && pp(k); return `<div class="row">${k ? pic(p, 30) : '<i class="q">?</i>'}<span class="g">${slotLabel(sl)}<small>${k ? pname(p) + ctext(p) : '가진 것 없음'}</small></span></div>`; }).join('')
          + `<div style="flex:1"></div><button class="box gold big stick" data-a="promo" ${full ? '' : 'disabled'}>${K}낸다</button>`; }
    } else if (t === 's') {   // 구매: 제 등급과 바로 다음 등급 것까지 보인다. 한 번 사면 품절
      const coin = g => `<span class="coin"></span><b class="num" style="color:#ffd978">${g}</b>`, got = S.gov || {};
      b = GOV.filter(o => o.r <= r + 1).map(o => `<div class="row"><span class="g"${o.r > r ? ' style="color:#7f93b3"' : ''}>${o.n}<small>${GOVST[o.st]} +${o.v}${o.r > r ? ' · ' + RANKS[o.r] + '급부터' : ''}</small></span>${got[o.k] ? '<span class="sub">품절</span>' : coin(o.g) + `<button class="btn y" data-a="govbuy" data-x="${o.k}" ${o.r > r || S.gold < o.g ? 'disabled' : ''}>산다</button>`}</div>`).join('');
      if (r + 1 >= INVITE.r) { const iv = S.invite && S.invite.d > S.day ? S.invite : null, lock = r < INVITE.r;
        b += `<div class="row"><span class="g"${lock ? ' style="color:#7f93b3"' : ''}>초대장<small>${iv ? `내일 집 앞: ${PEOPLE[iv.id].n}` : '고른 사람이 내일 집 앞에 온다' + (lock ? ' · ' + RANKS[INVITE.r] + '급부터' : '')}</small></span>${iv || S.invd === S.day ? '<span class="sub">오늘 삼</span>' : coin(INVITE.g) + `<button class="btn y" data-a="desk" data-x="i" ${lock || S.gold < INVITE.g ? 'disabled' : ''}>산다</button>`}</div>`; }
      if (!b) b = '<div class="sub" style="padding:8px 0">살 것이 없다.</div>';
    } else {   // 초대장: 사람 고르기(만난 사람만)
      b = '<div class="sub">누구를</div>' + (Object.keys(PEOPLE).filter(id => S.met[id] !== undefined && !PEOPLE[id].fix).map(id => `<button class="row" data-a="invite" data-x="${id}" style="width:100%;text-align:left"><span class="g">${shown(id)}</span></button>`).join('') || '<div class="sub" style="padding:8px 0">아는 사람이 없다.</div>');
    }
    const aid = t === 'p' && !S.flag.aid && S.gold <= AID.under ? `<div class="row"><span class="g">신입 서포터 지원금</span><span class="coin"></span><b class="num" style="color:#ffd978">${AID.g}</b><button class="btn y" data-a="aid">받는다</button></div>` : '';   // 골드가 바닥났을 때 한 번만 뜬다
    const tb = [['p', '심사'], ['s', '구매']].map(([k, n]) => `<button class="${(t === k || (k === 's' && t === 'i')) ? 'on' : ''}" data-a="desk" data-x="${k}">${n}</button>`).join('');
    open('desk', `${ttl('관리청 민원 창구')}<div class="box"><div class="line"><span>등급</span><b>${RANKS[r]}급</b></div></div><div class="tabs">${tb}</div>${aid}${b}`);
  },
  hunt(z, pick) {
    const o = huntsToday()[z], h = HUNT[o.col]; if (!huntS || huntS.z !== z) huntS = { z, pot: [null, null], comp: null };
    const col = RIFTC[o.col], T = ttl(zname(z) + ' ' + o.col + '색급 균열');
    if (pick !== undefined && pick !== 'c') {   // 약 고르기. 어느 것이 맞는지는 알려 주지 않는다
      const used = k => huntS.pot.filter((q, i) => q === k && i !== pick).length, ks = Object.keys(S.pot).filter(k => S.pot[k] - used(k) > 0);
      return open('hunt', T + `<div class="sub">${o.sit[pick][0]}</div>` + (ks.length ? ks.map(k => { const p = pp(k); return `<button class="row" data-a="huntpot" data-x="${pick}|${k}" style="width:100%;text-align:left">${pic(p, 30)}<span class="g">${pname(p)}${ctext(p)}<small>${S.pot[k]}병</small></span></button>`; }).join('') : '<div class="sub" style="padding:8px 0">가진 포션이 없다.</div>')
        + `<button class="row" data-a="huntpot" data-x="${pick}|" style="width:100%"><span class="g">비워 둔다</span></button>`, true);
    }
    if (pick === 'c') {   // 연락하기. 부를 수 있는 사람만 뜬다. 조건은 알려 주지 않는다
      const L = compList(o.col);
      return open('hunt', T + '<div class="sub">연락하기</div>' + (L.length ? L.map(id => `<button class="row" data-a="huntcomp" data-x="${id}" style="width:100%;text-align:left"><span class="g">${nameOf(id)}<small>${COMP.fight.includes(id) ? '전투' : '채집'}</small></span></button>`).join('') : '<div class="sub" style="padding:8px 0">부를 수 있는 사람이 없다.</div>')
        + '<button class="row" data-a="huntcomp" data-x="" style="width:100%"><span class="g">혼자 간다</span></button>', true);
    }
    const st = huntStage(h, huntCp()), word = st < 0 ? '미달' : HUNT.word[st], wc = ['#ff6a5a', '#ffb347', '#ffe14a', '#7dff9a'][st + 1];
    const slot = i => { const k = huntS.pot[i], p = k && pp(k); return `<div class="row"><div class="g">${o.sit[i][0]}<small>${k ? pname(p) + ctext(p) : '준비한 것 없음'}</small></div><button class="btn" data-a="huntpick" data-x="${i}">${k ? '바꾼다' : '포션'}</button></div>`; };
    open('hunt', T + `<div class="box" style="text-align:center;background:#060a12">${K}<div style="display:flex;justify-content:center;padding:6px 0;filter:drop-shadow(0 0 5px ${col}) drop-shadow(0 0 1px ${col})">${ic('mob/' + o.mob, '#0b0f18', 132)}</div>${party(partyOf(huntS.comp), 2)}<div style="font-size:15px;letter-spacing:3px;color:${wc};padding-top:6px">${word}</div><div class="num" style="font-size:12px;color:${st < 0 ? '#ff6a5a' : '#8ba3c7'};padding-top:3px">전투력 ${r1(huntCp())} / ${h.cp}</div></div>
<div class="mrows" style="margin-top:0">${slot(0)}${slot(1)}<div class="row"><div class="g">동행<small>${huntS.comp ? nameOf(huntS.comp) : '없음'}</small></div><button class="btn" data-a="huntpick" data-x="c">연락하기</button></div></div>
${st < 0 ? '<div class="sub" style="padding:8px 0;text-align:center">지원할 수 없다.</div>' : `<button class="box gold big" data-a="hunt">${K}들어간다<small class="num">MP ${h.mp} · 효율 ${Math.round(effNow(h.mp) * 100)}%</small></button>`}`, true);
  },
  map(sel) {
    const at = atNow(); if (sel === undefined) sel = at;
    const n = MAPN[sel], row = (t, s, to) => `<div class="row"><div class="g">${t}<small>${s}</small></div>${to ? `<button class="btn y" data-a="travel" data-x="${to}">가기</button>` : ''}</div>`;
    let h = '';
    if (mapPick) h = +sel && huntOpen(sel) ? `<div class="row"><div class="g" style="color:${RIFTC[huntsToday()[sel].col]}">${huntsToday()[sel].col}색급 균열</div><button class="btn y" data-a="rwgo" data-x="${mapPick}|${sel}">고른다</button></div>` : '<div class="sub" style="padding:8px 0">여기에는 고를 균열이 없다.</div>';
    else if (n.sea) h = huntOpen(0) ? `<div class="row"><div class="g" style="color:${RIFTC[SEA.col]}">수면 ${SEA.col}색급 균열<small class="num" style="color:${S.cp < HUNT[SEA.col].cp ? '#ff6a5a' : '#8ba3c7'}">전투력 ${r1(S.cp)} / ${HUNT[SEA.col].cp}</small></div><button class="btn y" data-a="huntsee" data-x="0">살핀다</button></div>` : '<div class="sub" style="padding:8px 0">지금은 갈 수 없다.</div>';
    else if (n.t === 'r') { const c = trainCost();
      h = riftOpen(sel) ? `<div class="row"><div class="g">백색급 균열</div><button class="btn y" data-a="gather" data-x="${sel}">들어간다<br><span class="num" style="font-size:10px">MP ${c} · 효율 ${Math.round(effNow(c) * 100)}%</span></button></div>`
        : riftsToday().includes(+sel) ? '<div class="sub" style="padding:8px 0">균열이 닫혔다.</div>' : '';
      if (huntOpen(sel)) { const hc = huntsToday()[sel].col; h += `<div class="row"><div class="g" style="color:${RIFTC[hc]}">${hc}색급 균열<small class="num" style="color:${S.cp < HUNT[hc].cp ? '#ff6a5a' : '#8ba3c7'}">전투력 ${r1(S.cp)} / ${HUNT[hc].cp}</small></div><button class="btn y" data-a="huntsee" data-x="${sel}">살핀다</button></div>`; }
      if (encOpen(sel)) h += '<div class="row"><div class="g">누군가 있다</div><button class="btn y" data-a="encounter" data-x="' + sel + '">가 본다</button></div>';
      if (!h) h = '<div class="sub" style="padding:8px 0">조용하다.</div>'; }
    else {
      if (n.t === 'h') h += row('집', '공방 · 밭', S.scene === 'yard' || S.scene === 'room' || S.scene === 'farm' ? '' : 'yard');
      h += row(n.n, sel === at && PLACES[S.scene] && PLACES[S.scene].at === sel && S.scene === n.to ? '지금 여기' : n.gas && !resistOn() ? '독기가 짙다. 버티기 어렵다.' : n.s, S.scene === n.to ? '' : n.to);
    }
    open('map', ttl(mapPick ? RWB[mapPick] : '구역 지도') + (mapPick ? `<div class="sub">${PEOPLE[mapPick].n}: ${RWL[mapPick].ask}</div>` : '') + `<div class="box mapbox">${K}<div class="mhead"><span><b>구역 관측</b> // 관제실 연동</span><span><em>■</em> 현위치</span></div><canvas id="mp" width="192" height="96"></canvas></div>
<div class="box gold">${K}<div class="dname">${sel ? sel + '구역' : '묵린만'}<small>${n.d}</small></div><div class="mrows">${h}</div></div>`, true);
    drawMap(sel, at);
    $('#mp').onclick = e => {
      const r = e.currentTarget.getBoundingClientRect(), X = (e.clientX - r.left) / r.width * 192, Y = (e.clientY - r.top) / r.height * 96; let best = null, bd = 1e9;
      Object.keys(MAPN).forEach(d => { const [a, b] = MAPN[d].p, D = (a - X) ** 2 + (b - Y) ** 2; if (D < bd) { bd = D; best = +d; } });
      if (bd < 260 && best !== sel) { SND.tap(); W.map(best); }
    };
  },
  menu() {
    open('menu', `${ttl('설정')}<div class="box"><div class="line"><span>마력량</span><b class="num">${S.max}</b></div><div class="line"><span>전투력</span><b class="num">${S.cp}</b></div><div class="line"><span>기술력</span><b class="num">${S.sk}</b></div><div class="line"><span>솥 칸</span><b class="num">${nslot()}</b></div></div>
<button class="btn" data-a="mute" style="height:40px">소리 ${S.mute ? '꺼짐' : '켜짐'}</button>
<div class="sub">저장 슬롯</div>${[1, 2, 3].map(n => { const o = n === saveN ? S : peek(n); return `<button class="row" data-a="slotgo" data-x="${n}" style="width:100%;text-align:left${n === saveN ? ';border-color:#d9a83e' : ''}"><b class="num" style="color:${n === saveN ? '#ffe2a0' : '#8ba3c7'}">${n}</b><span class="g">${o ? `${o.day}일차 · ${RANKS[o.rank || 0]}급<small>골드 ${o.gold}</small>` : '<span style="color:#8ba3c7">비어 있음</span>'}</span></button>`; }).join('')}
<div class="sub">저장 코드</div><textarea id="code" aria-label="저장 코드"></textarea>
<div style="display:flex;gap:6px"><button class="btn" data-a="exp" style="flex:1">코드 만들기</button><button class="btn" data-a="imp" style="flex:1">코드로 불러오기</button></div>
<button class="btn" data-a="reset" style="height:40px;color:#ff8f80;border-color:#a04a40">처음부터</button>
<div style="font-size:11px;color:#8ba3c7;line-height:1.5">아이콘: Lorc, Delapouite 외 (game-icons.net, CC BY 3.0), Lucide (ISC) · 글꼴: Galmuri (quiple, OFL)</div>`);
  }
};

// ---------- 칩과 도박
// 전당포: 사 주는 값, 그날 걸리는 물건(날짜로 정해진다)
// ---------- 13구역 만물상 (저울, 물물교환 창구, 잡동사니 상자, 조리법 쪽지, 의뢰 갱신)과 야시장 돗자리 좌판의 구역 장비
const ZCOND = { vest: () => cnt('hwin') >= ZG.hwin && !(S.gov && S.gov.vest), plate: () => cnt('hwinz') >= 1 && !(S.gov && S.gov.plate), spoon: () => true, orb: () => cnt('train') >= ZG.train, dice: () => cnt('chip') >= ZG.chip, relic: () => cnt('junk') >= ZG.junk, dagger: () => cnt('hum') >= ZG.hum,
  glove: () => UPS.every(u => S.up[u.k]), tubes: () => ZG.who.every(id => affOf(id) >= ZG.aff) };
let jsel = null, jboxL = null;
const matVal = id => { const it = ITEMS[id]; return it.g || (it.rf === 'w' ? PAWN.w : it.rf === 't' ? PAWN.t : it.rf === 'o' ? JUNK.o : 0); };
const jval = (k, id) => k === 'inv' ? matVal(id) : k === 'pot' ? val(pp(id)) : k === 'dish' ? dval(id) : FOODG[id] || 0;
const jbag = k => ({ inv: S.inv, pot: S.pot, dish: S.dish, food: S.food }[k]);
const jname = (k, id) => k === 'inv' ? ITEMS[id].n : k === 'pot' ? pname(pp(id)) : k === 'dish' ? DISH[id].n : FOODS[id].n;
const jicon = (k, id, px) => k === 'inv' ? iic(id, px) : k === 'pot' ? pic(pp(id), px) : k === 'dish' ? dic(id, px) : fic(id, px);
// 가진 것을 종류별로 늘어놓는다(저울과 상자가 같이 쓴다). 값이 없는 것(황금순, 고유 재료)은 뺀다
function jrows(btn, ks) {   // ks: 받는 갈래. 저울은 재료만, 상자는 요리와 식재료만. 포션은 어디에도 못 넣는다(팔면 되고, 재료로 바꾸는 것은 방주환의 60 보상과 겹쳐서)
  const sec = (t, k, ids) => { ids = ids.filter(id => jval(k, id) > 0); if (k === 'inv') ids.sort(matSort); return ids.length ? `<div class="sub" style="margin-top:4px">${t}</div>` + ids.map(id => `<div class="row">${jicon(k, id, 30)}<span class="g">${jname(k, id)}<small>${jbag(k)[id]}개</small></span>${btn(k, id, jbag(k)[id])}</div>`).join('') : ''; };
  return [['재료', 'inv'], ['요리', 'dish'], ['식재료', 'food']].filter(x => ks.includes(x[1])).map(x => sec(x[0], x[1], Object.keys(jbag(x[1])))).join('') || '<div class="sub" style="padding:8px 0">올릴 것이 없다.</div>';
}
const jscUsed = () => S.jsc && S.jsc.d === S.day ? S.jsc.n : 0;
const jpool = () => Object.keys(ITEMS).filter(id => matVal(id) && ITEMS[id].rf !== 'o' && !ITEMS[id].fx && !ITEMS[id].nocut);   // 받을 수 있는 재료. 묵린만 재료와 고유 재료는 안 나온다
const shash = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 99991; return h; };
// 저울 반대편에 뜨는 둘: 올린 것보다 비싸지 않은 재료 가운데 값이 높은 쪽 몇 개에서 날짜와 물건으로 뽑는다(다시 올려도 같다). 개수는 값이 맞게
function jcand(k, id) {
  const v = jval(k, id), R = rng(sd() + S.day * 23 + shash(k + id));
  const c = jpool().filter(m => !(k === 'inv' && m === id) && matVal(m) <= v * 1.2 && matVal(m) >= v * .2).sort((a, b) => matVal(b) - matVal(a)).slice(0, JUNK.top), out = [];
  for (let i = 0; i < 2 && c.length; i++) { const m = c.splice(Math.floor(R() * c.length), 1)[0]; out.push([m, Math.max(1, Math.round(v / matVal(m)))]); }
  return out;
}
const jpot = need => k => { const p = pp(k); return !p.c && p.t >= (need === 'x' ? 4 : 2); };   // p 중급 이상, x 최상급 한 방향 포션
const jhave = need => need === 'p' || need === 'x' ? Object.keys(S.pot).filter(jpot(need)).reduce((a, k) => a + S.pot[k], 0) : Object.keys(S.inv).filter(id => need === 'w' ? ITEMS[id].rf === 'w' : ITEMS[id].k === 'm').reduce((a, id) => a + S.inv[id], 0);
// 창구에 내기: 재료는 많이 가진 것부터, 포션은 싼 것부터 가져간다
function jpay(need, n) {
  if (need === 'p' || need === 'x') Object.keys(S.pot).filter(jpot(need)).sort((a, b) => val(pp(a)) - val(pp(b))).forEach(k => { const u = Math.min(n, S.pot[k]); give(S.pot, k, -u); n -= u; });
  else Object.keys(S.inv).filter(id => need === 'w' ? ITEMS[id].rf === 'w' : ITEMS[id].k === 'm').sort((a, b) => S.inv[b] - S.inv[a]).forEach(id => { const u = Math.min(n, S.inv[id]); give(S.inv, id, -u); n -= u; });
}
// 상자에서 나오는 것 하나: [주머니, 이름표]
function jboxOut(k, id) {
  const v = jval(k, id), cheap = Object.keys(FOODG).filter(f => FOODG[f] <= JUNK.cheap);
  if (k === 'dish' && (id === 'burnt' || id === 'mix')) return ['food', pickOf(cheap)];   // 탄 요리와 잡탕은 값싼 식재료로
  if (v >= JUNK.rich && Math.random() < JUNK.rare) return ['inv', pickOf(Object.keys(JUNKMAT))];
  const lo = v * JUNK.box[0], hi = v * JUNK.box[1], pool = jpool().filter(m => matVal(m) >= lo && matVal(m) <= hi).map(m => ['inv', m])
    .concat(Object.keys(FOODG).filter(f => FOODG[f] >= lo && FOODG[f] <= hi && !PRIZES.some(o => o.k === f)).map(f => ['food', f]),
      Object.keys(ITEMS).filter(m => ITEMS[m].crop && ITEMS[m].k !== 'g' && (ITEMS[m].k === 'd' ? PAWN.seed : seedG(m)) >= lo && (ITEMS[m].k === 'd' ? PAWN.seed : seedG(m)) <= hi).map(m => ['seed', m]));
  return pool.length ? pickOf(pool) : ['food', pickOf(cheap)];
}
// 조리법 쪽지: 하루 하나. 모르는 요리 하나의 조리법이 열린다. 다 열려 있으면 아무 요리나 다시 보여 주고 골드를 조금 준다
function rankWin() {
  const R = rankRows(), end = R.at ? `${R.at}위에 내 이름이 있다.` : R.me >= RANK.t50 ? '50위 정도에 내 이름이 보인다.' : R.me >= RANK.t100 ? '100위권에 내 이름이 보인다.' : '내 이름은 없다.';
  sfx('book'); open('rank', `${ttl('헌터 랭킹')}<div class="box">${R.L.map((r, i) => `<div class="line"${r.me ? ' style="color:#ffd978"' : ''}><span><b class="num" style="display:inline-block;width:22px">${i + 1}</b>${r.n}</span><b class="num">${r.v}</b></div>`).join('')}</div><div class="sub" style="padding:8px 0">${end}</div>`);
}
function guildWin() {
  sfx('book'); open('guild', `${ttl('이번 분기 길드 실적')}<div class="box">${RANK.guild.map((g, i) => `<div class="line"><span><b class="num" style="display:inline-block;width:22px">${i + 1}</b>${g}</span></div>`).join('')}</div>`);
}
function jnote() {
  if (S.jnote === S.day) return say('더는 손에 잡히는 것이 없다.');
  const lock = DISHES.filter(o => !knowD(o.k)), o = pickOf(lock.length ? lock : DISHES); S.jnote = S.day;
  if (lock.length) (S.rec = S.rec || {})[o.k] = 1; else { S.gold += JUNK.note; lastGold = S.gold; }
  sfx('book'); hud(); save();
  open('jnote', `${ttl('항아리 속 쪽지')}<div class="box gold" style="text-align:center">${K}<div class="sub">${lock.length ? '누가 적어 둔 조리법' : '오늘의 추천 요리'}</div><div style="display:flex;justify-content:center;padding:8px 0">${dic(o.k, 48)}</div><div style="font-size:17px;font-weight:700;color:#fff0c4">${o.n}</div><div style="font-size:12px;color:#b9c6dc;margin:3px 0 8px">${o.d}</div>
<div class="ings" style="justify-content:center">${o.k.split('+').map(id => fic(id, 20) + `<span style="font-size:12px;margin-right:6px">${fname(id)}</span>`).join('')}</div>${lock.length ? '' : `<div style="margin-top:8px"><span class="coin"></span> <b class="num" style="color:#ffd978">${JUNK.note}</b></div>`}</div>`);
}
const pawnVal = (k, id) => k === 'art' ? Math.round(ARTS[id].g * PAWN.art) : k === 'food' ? Math.max(1, Math.round(FOODG[id] * PAWN.buy)) : ITEMS[id].g ? Math.round(ITEMS[id].g * PAWN.buy) : PAWN.rf[ITEMS[id].rf] || 0;
function pawnToday() {
  const R = rng(sd() + S.day * 19 + 2), I = Object.keys(ITEMS), pool = I.filter(id => ITEMS[id].k === 'd').map(id => ['seed', id, PAWN.seed])
    .concat(I.filter(id => ITEMS[id].rift).map(id => ['inv', id, Math.round(ITEMS[id].g * PAWN.sale)]), I.filter(id => ITEMS[id].rf === 'w').map(id => ['inv', id, PAWN.w]), I.filter(id => ITEMS[id].rf === 't').map(id => ['inv', id, PAWN.t]),
      ['pin', 'pendant', 'brooch'].map(a => ['art', a, Math.round(ARTS[a].g * PAWN.sale)]));
  const out = []; for (let i = 0; i < PAWN.n; i++) out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]); return out;
}
const chipSell = () => stLv('jaun', 120) ? CHIP.buy : CHIP.sell;   // 허자운 120: 되바꾸는 값이 살 때와 같아진다
const chipTag = () => `<span class="chipc"></span><span class="num" style="color:#ffb0a8">${S.chip}</span>`;
let slotS = { last: null, busy: 0 }, farmT = 's';   // farmT: 농자재상에서 마지막으로 본 칸
// 슬롯 한 판: 결과를 먼저 정하고 칩을 주고받은 뒤 저장한다. 그다음에 릴을 돌려 보여 준다(되돌려 다시 뽑기 막기)
const slotRoll = () => { let r = slotRoll0(); if (!r.mul && Math.random() < LUCKP.slot[luckNow()]) r = slotRoll0(); return r; };   // 행운: 꽝이면 안에서 한 번 더 뽑는다
function slotRoll0() {
  let r = Math.random(), hit = null;
  for (const w of SLOT.win) { if (r < w[1]) { hit = w; break; } r -= w[1]; }
  const ks = Object.keys(SLOT.sym); let reels;
  if (hit) reels = [hit[0], hit[0], hit[0]];
  else do { reels = [0, 1, 2].map(() => ks[ri(ks.length)]); } while (reels[0] === reels[1] && reels[1] === reels[2]);
  return { reels, mul: hit ? hit[2] : 0 };
}
const symHtml = k => `<i>${SLOT.sym[k][0] ? ic(SLOT.sym[k][0], SLOT.sym[k][1], 40) : '7'}</i>`;
function slotPull() {
  const bet = betNow(); if (slotS.busy || !bet || S.chip < bet || banned()) return SND.no();
  const res = slotRoll(); S.chip += bet * res.mul - bet; cnt('chip', bet * res.mul - bet); save();
  slotS.busy = 1; slotS.last = null; W.slot(res);
  const ks = Object.keys(SLOT.sym);
  document.querySelectorAll('.slotm .reel>div').forEach((e, i) => {
    const n = 10 + i * 5; let h = ''; for (let k = 0; k < n; k++) h += symHtml(ks[ri(ks.length)]);
    e.innerHTML = h + symHtml(res.reels[i]); e.style.transition = 'none'; e.style.transform = 'translateY(0)';
    requestAnimationFrame(() => requestAnimationFrame(() => { e.style.transition = `transform ${700 + i * 450}ms cubic-bezier(.2,.7,.3,1)`; e.style.transform = `translateY(-${n * 120}px)`; }));
    setTimeout(() => { sfx('stop'); fxOn('.slotm', 'fx-bump'); }, 700 + i * 450);
  });
  sfx('lever'); fxOn('.slotm', 'fx-shake'); sfxTicks(1.55, .05, .12, .45);
  const out = jpHit('slot', res.mul > 0);
  setTimeout(() => { slotS.busy = 0; slotS.last = Object.assign(res, { bet }); if (win === 'slot') W.slot(); hud(); if (out) later(eject, 1400);
    if (res.mul) { sfx(res.mul >= 30 ? 'win-big2' : res.mul >= 10 ? 'win-big1' : 'win', .1); sfx('chip', .25); fxOn('.slotm', res.mul >= 10 ? 'fx-big' : 'fx-shake'); } }, 1750);
}

// 판돈 고르는 줄과 결과 줄 (도박 넷이 같이 쓴다)
let betV = 10;   // 판돈은 손으로 적는다. 숫자만 받고(소수점·부호는 지운다) 배당의 끝수는 버린다
const betNow = () => betV;
const betRow = off => `<label class="betin"><span class="chipc"></span><input id="bet" class="num" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="7" autocomplete="off" value="${betV || ''}" ${off ? 'disabled' : ''}></label>`;
document.addEventListener('input', e => {
  if (e.target.id !== 'bet') return;
  const v = e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 7); if (v !== e.target.value) e.target.value = v; betV = +v || 0;
  const b = document.querySelector('#win .stick'); if (b) { b.disabled = !betV || S.chip < betV; const sm = b.querySelector('small'); if (sm) sm.textContent = '칩 ' + betV; }
});
// 얼리 골드 퇴장(사용자, 2026-12-11·12): 게임마다 JPN 횟수만큼 연달아 따면 베르나르가 내보내고 그날은 못 들어간다. 슬롯 당첨 5, 블랙잭 21 3, 룰렛 숫자 적중 2, 카지노 워 승부한 판 10, 골드 빙고 6
const banned = () => S.ban === S.day;
function jpHit(g, hit) { if (!S.jp || S.jp.d !== S.day) S.jp = { d: S.day }; S.jp[g] = hit ? (S.jp[g] || 0) + 1 : 0; if (!JPN[g] || S.jp[g] < JPN[g]) return false; S.ban = S.day; save(); return true; }
function eject() {
  if (S.scene !== 'casino') return; if (win) { win = null; $('#win').style.display = 'none'; $('#mm').style.display = ''; }
  S.met.bernard = S.day; talk('bernard', CAST.bernard.n, KTALK.bernard.out); if (talkS) talkS.after = () => go('strip', 9, 5, 0);
}
const gain = n => `<span class="chipc"></span>&nbsp;<b class="num" style="color:#ffb0a8">+${n}</b>`;
// ----- 블랙잭. 손패는 S.bj 에 들어 있고 누를 때마다 저장한다(되돌려 다시 뽑기 막기). 카드는 [끗수 1~13, 무늬 0~3]
const bjCard = () => [1 + ri(13), ri(4)];
function bjVal(cs) { let t = 0, a = 0; cs.forEach(([r]) => { t += Math.min(r, 10); if (r === 1) a++; }); while (a && t + 10 <= 21) { t += 10; a--; } return t; }
function bjEnd(kind) {
  const h = S.bj; h.st = 'done'; h.res = kind;
  h.pay = Math.floor(h.bet * ({ bj: BJ.bj, win: BJ.win, push: BJ.push, sur: BJ.sur }[kind] || 0)); S.chip += h.pay; cnt('chip', h.pay - h.bet); save(); hud(); W.bj();
  sfx({ bj: 'bj-21', win: 'bj-win', push: 'result' }[kind] || 'bj-lose', .35); if (kind === 'bj' || kind === 'win') sfx('chip', .5);
  if (jpHit('bj', kind === 'bj')) later(eject, 1600);
}
const bjTake = h => { const c = h.nx || bjCard(); h.nx = null; return c; };   // 다음에 나올 장은 미리 뽑아 엎어 둔다(투시 날에는 비친다). 받는 쪽이 누구든 그 장부터 나간다
function bjDealer() { const h = S.bj; sfx('card-place'); while (bjVal(h.d) < BJ.stand) { h.d.push(bjTake(h)); sfx('card-place', (h.d.length - 2) * .16); } const p = bjVal(h.p), d = bjVal(h.d); bjEnd(d > 21 || p > d ? 'win' : p === d ? 'push' : 'lose'); }
function bjAfter() { const v = bjVal(S.bj.p); if (v > 21) return bjEnd('lose'); if (v === 21) return bjEnd('bj'); save(); W.bj(); }
const BJA = {
  deal() { const bet = betNow(); if (!bet || S.chip < bet || banned() || (S.bj && S.bj.st === 'play')) return SND.no(); S.chip -= bet; S.bj = { bet, p: [bjCard(), bjCard()], d: [bjCard(), bjCard()], nx: bjCard(), st: 'play' }; S.flag.bj = 1; sfx('chip'); sfx('card-fan', .12); hud(); bjAfter(); },
  hit() { const h = S.bj; h.p.push(bjTake(h)); h.nx = bjCard(); sfx('card-place'); bjAfter(); },
  stand() { bjDealer(); },
  dbl() { const h = S.bj; if (h.p.length !== 2 || S.chip < h.bet) return SND.no(); S.chip -= h.bet; h.bet *= 2; h.p.push(bjTake(h)); h.nx = bjCard(); sfx('chip'); sfx('card-place', .1); hud(); const v = bjVal(h.p); v > 21 ? bjEnd('lose') : v === 21 ? bjEnd('bj') : bjDealer(); },
  sur() { if (S.bj.p.length !== 2) return SND.no(); bjEnd('sur'); }
};
const seeCard = c => seeOn() ? cardHtml(c).replace('class="card', 'class="card see') : cardHtml(null);   // 엎은 패. 투시가 듣는 날에는 비친다
const cardHtml = c => c ? `<div class="card ${c[1] < 2 ? 'r' : ''}"><b>${['', 'A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][c[0]]}</b><small>${'♥◆♠♣'[c[1]]}</small></div>` : '<div class="card bk"></div>';
// ----- 미니 룰렛. 판 그림(assets/ui/roulette.png, 125칸)에 숫자 고리와 구슬을 그려 얹는다. 결과를 먼저 정해 저장하고 구슬을 굴린다
let rlS = { last: null, busy: 0 }, rlBet = { t: 'odd', n: 0 }, rlImg = null;
const RLR = { a: 52, b: 76, out: 90, in: 64 };   // 숫자 고리 안팎 반지름, 구슬이 도는 길, 칸에 앉는 자리(250칸 기준)
const rlAng = r => (ROUL.ring.indexOf(r) + .5) / ROUL.ring.length * 2 * Math.PI - Math.PI / 2;
function rlDraw(cv, ang, rad) {
  if (!cv) return; const x = cv.getContext('2d'), n = ROUL.ring.length;
  if (!rlImg) { rlImg = new Image(); rlImg.onload = () => { if (win === 'roul' && !rlS.busy) W.roul(); }; rlImg.src = 'assets/ui/roulette.png'; }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 250, 250); x.imageSmoothingEnabled = false; if (rlImg.complete && rlImg.width) x.drawImage(rlImg, 0, 0, 250, 250);
  x.translate(125, 125);
  ROUL.ring.forEach((v, i) => { const a0 = i / n * 2 * Math.PI - Math.PI / 2, a1 = (i + 1) / n * 2 * Math.PI - Math.PI / 2;
    x.beginPath(); x.arc(0, 0, RLR.b, a0, a1); x.arc(0, 0, RLR.a, a1, a0, true); x.closePath(); x.fillStyle = v ? (v % 2 ? '#b8302a' : '#1c1722') : '#2f8a52'; x.fill(); x.strokeStyle = '#e6ae48'; x.lineWidth = 1.5; x.stroke();
    x.save(); x.rotate((a0 + a1) / 2 + Math.PI / 2); x.fillStyle = '#fff'; x.font = '12px Galmuri'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v, 0, -(RLR.a + RLR.b) / 2); x.restore(); });
  if (ang != null) { const bx = Math.cos(ang) * rad, by = Math.sin(ang) * rad; x.beginPath(); x.arc(bx, by, 6, 0, 7); x.fillStyle = '#1a1216'; x.fill(); x.beginPath(); x.arc(bx, by, 4.5, 0, 7); x.fillStyle = '#fdf8ea'; x.fill(); }
}
const rlWin = (b, r) => b.t === 'n' ? r === b.n : r > 0 && (r % 2 === 1) === (b.t === 'odd');
function rlSpin() {
  const bet = betNow(), b = rlBet; if (rlS.busy || !bet || S.chip < bet || banned()) return SND.no();
  let r = ri(13); if (!rlWin(b, r) && Math.random() < LUCKP[b.t === 'n' ? 'num' : 'eo'][luckNow()]) r = ri(13);   // 행운: 빗나가면 안에서 한 번 더 굴린다
  const hit = rlWin(b, r), pay = Math.floor(bet * (hit ? (b.t === 'n' ? ROUL.num : ROUL.eo) : r === 0 ? ROUL.zero : 0));
  S.chip += pay - bet; cnt('chip', pay - bet); save(); const out = b.t === 'n' && jpHit('rl', hit);
  rlS.busy = 1; rlS.last = null; W.roul(1);
  const cv = $('#rl'), T = 3000, t0 = performance.now(), end = rlAng(r), from = end - (Math.PI * 2 * 5 + Math.random() * Math.PI * 2);
  const step = () => { if (!rlS.busy) return; const p = Math.min(1, (performance.now() - t0) / T), e = 1 - (1 - p) ** 3, q = Math.max(0, (p - .7) / .3);
    rlDraw(win === 'roul' ? $('#rl') : null, from + (end - from) * e, RLR.out + (RLR.in - RLR.out) * q * q * (3 - 2 * q)); if (p < 1) requestAnimationFrame(step); };
  rlDraw(cv, from, RLR.out); requestAnimationFrame(step); sfxTicks(2.85, .04, .42, .55);
  setTimeout(() => { rlS.busy = 0; rlS.last = { r, pay, hit }; hud(); if (win === 'roul') W.roul(); hit ? sfx(b.t === 'n' ? 'wheel-win' : 'win-small') : sfx(pay ? 'result' : 'wheel-lose'); if (pay > bet) sfx('chip', .2); if (out) later(eject, 1400); }, T + 150);
}
// ----- 카지노 워. 손패는 S.war. 내 패를 보고 승부 / 무승부(판돈만큼 더 걸고 승부) / 포기
const warV = c => c[0] === 1 ? 14 : c[0];
function warEnd(res, pay, played) {
  const h = S.war; h.st = 'done'; h.res = res; h.pay = Math.floor(pay); S.chip += h.pay; cnt('chip', h.pay - h.bet * (h.side ? 2 : 1)); save(); hud(); W.war();
  sfx(res === 'win' || res === 'tie' ? 'bj-win' : res === 'fold' ? 'result' : 'bj-lose', .25); if (h.pay > h.bet) sfx('chip', .4);
  if (played && jpHit('war', res === 'win' || res === 'tie')) later(eject, 1600);   // 포기한 판은 세지도 끊지도 않는다
}
const WARA = {
  deal() { const bet = betNow(); if (!bet || S.chip < bet || banned() || (S.war && S.war.st === 'play')) return SND.no(); S.chip -= bet; S.war = { bet, p: bjCard(), d: bjCard(), st: 'play' }; sfx('chip'); sfx('card-place', .12); hud(); save(); W.war(); },
  go(side) { const h = S.war, p = warV(h.p), d = warV(h.d); sfx('card-place'); warEnd(p > d ? 'win' : p === d && side ? 'tie' : 'lose', (p > d ? h.bet * WAR.win : 0) + (side && p === d ? h.bet * WAR.tie : 0), 1); },
  tie() { const h = S.war; if (S.chip < h.bet) return SND.no(); S.chip -= h.bet; h.side = 1; sfx('chip'); WARA.go(1); },
  fold() { warEnd('fold', S.war.bet * WAR.fold, 0); }
};
// ----- 골드 빙고. 판은 S.gb: g 골드 넘버, t 깔린 다섯 장, f 뒤집은 자리. 내 판은 1~9가 순서대로 놓여 있다
const BLINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const bgLine = m => BLINES.some(l => l.every(i => m[i]));
function gbEnd() {
  const g = S.gb, cov = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => g.f.some(i => g.t[i] === n)), ls = BLINES.filter(l => l.every(i => cov[i])), gl = ls.some(l => l.includes(g.g - 1));
  g.res = gl ? 'both' : ls.length ? 'line' : cov[g.g - 1] ? 'gold' : 'none'; g.st = 'done';
  g.pay = Math.floor(g.bet * ({ both: GBINGO.both, line: GBINGO.line, gold: GBINGO.gold }[g.res] || 0)); S.chip += g.pay; cnt('chip', g.pay - g.bet); save(); hud(); if (win === 'gbingo') W.gbingo();
  ls.length ? (sfx('bg-win', .3), sfx('chip', .45)) : sfx(g.pay ? 'result' : 'bg-lose', .3);
  if (jpHit('gb', ls.length > 0)) later(eject, 1600);
}
const GBA = {
  deal() { const bet = betNow(); if (!bet || S.chip < bet || banned() || (S.gb && S.gb.st === 'play')) return SND.no(); S.chip -= bet;
    const n = [1, 2, 3, 4, 5, 6, 7, 8, 9]; for (let i = 8; i > 0; i--) { const j = ri(i + 1); [n[i], n[j]] = [n[j], n[i]]; }
    S.gb = { bet, g: 1 + ri(9), t: n.slice(0, GBINGO.deal), f: [], st: 'play' }; hud(); sfx('chip'); sfx('card-fan', .12); save(); if (win === 'gbingo') W.gbingo(); },
  flip(i) { const g = S.gb; if (!g || g.st !== 'play' || g.f.includes(i) || !(i >= 0 && i < g.t.length)) return SND.no(); g.f.push(i); sfx('bg-mark', 0, .45); if (g.f.length >= GBINGO.flip) gbEnd(); else { save(); W.gbingo(); } }
};
// ----- 셧 더 박스. 판은 S.sb: n 숫자 배치(마방진을 돌리거나 뒤집은 것), m 덮은 칸, roll 주사위, k 굴린 횟수, need 덮을 차례, sel 고른 칸
const dieHtml = n => `<div class="die">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<i class="${[[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][n - 1].includes(i) ? 'o' : ''}"></i>`).join('')}</div>`;
const sbSets = (g, tot) => { const open = g.n.map((v, i) => g.m[i] ? -1 : i).filter(i => i >= 0), out = []; for (let b = 1; b < 1 << open.length; b++) { const s = open.filter((_, k) => b >> k & 1); if (s.reduce((a, i) => a + g.n[i], 0) === tot) out.push(s); } return out; };   // 합이 맞는 덮는 법 전부
const sbWins = (g, tot) => sbSets(g, tot).some(s => { const m = g.m.slice(); s.forEach(i => m[i] = 1); return bgLine(m); });
function sbEnd(won) { const g = S.sb; g.st = 'done'; g.need = 0; g.pay = won ? Math.floor(g.bet * SHUT.pay) : 0; S.chip += g.pay; cnt('chip', g.pay - g.bet); save(); hud(); if (win === 'shut') W.shut(); won ? (sfx('bg-win', .3), sfx('chip', .45)) : sfx('bg-lose', .3); }
const SBA = {
  deal() { const bet = betNow(); if (!bet || S.chip < bet || banned() || (S.sb && S.sb.st === 'play')) return SND.no(); S.chip -= bet;
    const T = [[0, 1, 2, 3, 4, 5, 6, 7, 8], [6, 3, 0, 7, 4, 1, 8, 5, 2], [8, 7, 6, 5, 4, 3, 2, 1, 0], [2, 5, 8, 1, 4, 7, 0, 3, 6], [2, 1, 0, 5, 4, 3, 8, 7, 6], [6, 7, 8, 3, 4, 5, 0, 1, 2], [0, 3, 6, 1, 4, 7, 2, 5, 8], [8, 5, 2, 7, 4, 1, 6, 3, 0]][ri(8)];
    S.sb = { bet, n: T.map(i => SHUT.sq[i]), m: [0, 0, 0, 0, 0, 0, 0, 0, 0], roll: null, k: 0, need: 0, sel: [], st: 'play' }; hud(); sfx('chip'); save(); if (win === 'shut') W.shut(); },
  roll() { const g = S.sb; if (!g || g.st !== 'play' || g.need) return SND.no();
    const dice = () => [1 + ri(6), 1 + ri(6)]; let d = dice(); g.k++;
    if (g.k >= SHUT.rolls && !sbWins(g, d[0] + d[1]) && Math.random() < LUCKP.shut[luckNow()]) d = dice();   // 행운: 마지막 굴림이 빗나가면 안에서 한 번 더 굴린다
    g.roll = d; g.sel = []; g.did = 0; g.need = sbSets(g, d[0] + d[1]).length ? 1 : 0; sfx('card-place'); sfx('card-place', .12);
    if (!g.need && g.k >= SHUT.rolls) return sbEnd(0); save(); W.shut(); },
  pick(i) { const g = S.sb; if (!g || g.st !== 'play' || !g.need || g.m[i]) return SND.no(); const at = g.sel.indexOf(i); at < 0 ? g.sel.push(i) : g.sel.splice(at, 1); sfx('bg-mark', 0, .3); W.shut(); },
  cover() { const g = S.sb; if (!g || g.st !== 'play' || !g.need || g.sel.reduce((a, i) => a + g.n[i], 0) !== g.roll[0] + g.roll[1]) return SND.no();
    g.sel.forEach(i => g.m[i] = 1); g.sel = []; g.need = 0; g.did = 1; sfx('bg-mark', 0, .45); if (bgLine(g.m)) return sbEnd(1); if (g.k >= SHUT.rolls) return sbEnd(0); save(); W.shut(); }
};

// ---------- 승급 납품: 칸마다 가진 포션을 하나씩 맞춘다. 되도록 많은 칸을 채우고, 같으면 싼 것부터 낸다
const slotOk = (sl, p) => sl.t ? p.t >= sl.t : (sl.c ? p.c === sl.c : sl.in.includes(p.c)) && p.ct >= (sl.ct || 1);
const FORM = PAIRS.concat(OPP, TRI);   // 조합식에 줄이 있는 것: 두 방향 열둘, 극 셋, 삼각 둘
const cname = c => c === 'all' ? '만능 포션' : S.known[c] ? COMBO[c][0] : [...c].map(i => dvec(+i, 14)).join('<span style="margin:0 2px">+</span>');
const slotLabel = sl => (sl.t ? TIER[sl.t] + ' 이상 포션' : sl.c ? cname(sl.c) + (sl.ct ? ' · ' + TIER[sl.ct] + ' 이상' : '') : (sl.in === ADJ ? '이웃한 두 방향을 함께 채운 포션' : '한 칸 건넌 두 방향을 함께 채운 포션') + (sl.ct ? ' · ' + TIER[sl.ct] + ' 이상' : '')) + (sl.g ? ' <small style="display:inline;color:#8ba3c7">겹치지 않게</small>' : '');
function promoPick(need) {
  const ks = Object.keys(S.pot).sort((a, b) => val(pp(a)) - val(pp(b))), used = {}, cur = need.map(() => null); let best = cur.slice(), bn = -1;
  const rec = (i, n) => {
    if (n + need.length - i <= bn) return;
    if (i === need.length) { bn = n; best = cur.slice(); return; }
    const sl = need[i];
    for (const k of ks) { const p = pp(k); if ((used[k] || 0) >= S.pot[k] || !slotOk(sl, p)) continue;
      if (sl.g && need.some((o, j) => j < i && o.g === sl.g && cur[j] && pp(cur[j])[sl.g] === p[sl.g])) continue;
      used[k] = (used[k] || 0) + 1; cur[i] = k; rec(i + 1, n + 1); used[k]--; cur[i] = null; if (bn === need.length) return; }
    rec(i + 1, n);
  };
  rec(0, 0); return best;
}
const PROMOFX = { wait: 2200, snd: 'win-big1' };   // 심사 중 화면이 떠 있는 시간과 결과 징글(임시: 카지노 큰 당첨 소리)
function promo() {
  const r = S.rank || 0, P = PROMO[r]; if (!P || (S.rate || 0) < P.rate) return SND.no();
  const pk0 = promoPick(P.need); if (!pk0.every(Boolean)) return SND.no();
  pk0.forEach(k => give(S.pot, k, -1)); S.rank = r + 1; save(); sfx('bottle'); sfx('book', .9); sfx(PROMOFX.snd, PROMOFX.wait / 1000);
  // 낸 포션을 심사하는 동안 잠깐 기다렸다가 징글과 함께 결과가 뜬다
  open('promoing', `<div style="height:100%;display:flex;flex-direction:column;gap:22px;align-items:center;justify-content:center;background:#060a12"><div style="display:flex;gap:10px">${pk0.map(k => pic(pp(k), 44)).join('')}</div><div class="unk" style="font-size:13px;letter-spacing:4px;color:#8ba3c7">심사 중…</div></div>`, true);
  setTimeout(() => open('promoed', `${ttl('승급 심사')}<div class="box gold" style="text-align:center;padding:18px 0"><div style="font-size:20px;letter-spacing:4px;color:#fff0c4">승급 성공</div><div style="margin-top:10px;font-size:15px"><b class="num">${RANKS[r]}</b>급 → <b class="num" style="color:#ffd978">${RANKS[S.rank]}</b>급</div></div>${S.rank === 2 ? '<div class="sub" style="padding:8px 0">헌터 라이선스를 받았다.</div>' : ''}<button class="box gold big" data-a="desk">${K}확인</button>`), PROMOFX.wait);
}

// ---------- 가게 셈
const wprice = p => dc(Math.round(BASE[p.t] * (p.m === 1 ? 1.4 : 1) * WITCH.sell));
// 부산물 좌판에 오늘 나온 것: 날짜로 정해져서 다시 열어도 같다
function riftToday() { const R = rng(sd() + S.day * 7 + 3), ids = Object.keys(ITEMS).filter(id => ITEMS[id].rift), a = ids.splice(Math.floor(R() * ids.length), 1); if (R() < .5) a.push(ids[Math.floor(R() * ids.length)]); return a; }
const reshop = () => ({ farmshop: W.farmshop, rift: W.rift, vulcan: W.vulcan }[win] || (() => W.witch('m')))();

// ---------- 마켓 셈
const prob = o => !isD(o.k) && pp(o.k).c === '15' && o.g <= lval(o.k) * CHARMX ? 1 : Math.max(.03, Math.min(.97, .7 * Math.pow(lval(o.k) / o.g, 1.5) * ldem(o.k) * (rw('noah') ? 1.25 : 1)));   // 매혹: 기준 값의 CHARMX 배까지는 굴리지 않고 팔린다
function settle() {
  const L = [], lk = LUCKG[luckNow()]; let earn = 0;   // 행운: 그날 팔린 것마다 웃돈이 붙는다
  S.list = S.list.filter(o => {
    const n = isD(o.k) ? lname(o.k) : pname(pp(o.k));
    if (Math.random() < prob(o)) { const g = Math.round(o.g * (1 + lk)); earn += g; L.push([n, '+' + g, '#ffd978']); return false; }
    L.push([n, '안 팔림', '#8ba3c7']); return true;
  });
  let grew = 0, nripe = 0, got = [];
  live().forEach(p => {
    if (!p.id) return;
    if (!ripe(p) && (p.wet || S.up.water) && !hungry(p)) { p.st++; grew++; }
    p.wet = false; if (ripe(p)) nripe++;
  });
  if (S.up.harv) live().forEach(p => {
    if (!ripe(p)) return;
    const id = p.id, n = yieldOf(p); give(S.inv, id, n); got.push(ITEMS[id].n + ' ' + n); if (fruitSeed(id)) got.push(ITEMS[id].n + ' 씨앗 1');   // 결실: 자고 일어날 때 거둔 것도 친다
    p.id = null; p.st = 0; p.mul = 0;
    p.j = 0;
  });
  if (S.up.plant && S.sbox) live().forEach(p => {   // 씨앗 상자: 넣은 순서대로 빈 칸을 앞에서부터 채운다. 자동 수확으로 방금 빈 칸에도 들어간다
    const e = S.sbox[0]; if (p.id || !e) return;
    p.id = e[0]; p.st = 0; p.wet = false; p.d = 0; p.j = swOn('jam', S.day + 1) ? 1 : 0; if (--e[1] <= 0) S.sbox.shift();
  });
  L.push(['밭', `${grew}칸 자람 · ${nripe}칸 다 자람`]);
  if (got.length) L.push(['거둔 것', got.join(', ')]);
  Object.keys(S.tol).forEach(k => { if (!S.drank[k]) S.tol[k] = Math.max(0, S.tol[k] - 1); });
  SND.sleep(); if (earn > 0) sfx('coins', .9); S.drank = {}; S.gold += earn; S.day++; S.mp = cap(); S.over = 0; newDay(); save(); lastGold = S.gold; hud();
  W.settle(L, earn);
}

// ---------- 단추
const A = {
  talknext() { talkNext(); }, talkend() { talkS = null; close(); }, sw(k) { if (!talkS || !talkS.sw || !SW[k]) return; S.sw = { k, d: S.day }; S.swd = S.day; if (k === 'salmon') S.mp = Math.min(cap(), S.mp + mpAdd()); talkS.sw = 0; talkS.q = ['주호가 다음 주에도 샌드위치를 세 개 챙길 모양이더군. 또 와라.']; sfx('cook-ok'); hud(); save(); talkNext(); say(`${SW[k]}를 먹었다.`); }, spick(i) { storyPick(i); }, rw(id) { rwOpen(id); }, rwgo(x) { rwGo(x); }, pick(i) { if (!talkS || !talkS.ask) return; const o = talkS.ask.o[+i], id = talkS.who; affSnd(o[1] ? addAff(id, AFF.ask - AFF.talk) : { got: 0 }); talkS.ask = null; talkS.q = [o[2]]; save(); talkNext(); }, promo, huntsee(z) { mapBack = +z; W.hunt(+z); }, huntpick(i) { W.hunt(huntS.z, i === 'c' ? 'c' : +i); }, huntpot(x) { const [i, k] = x.split('|'); huntS.pot[+i] = k || null; SND.put(); W.hunt(huntS.z); }, huntcomp(id) { huntS.comp = id || null; W.hunt(huntS.z); if (id && TALK[id].call) say(`<b>${nameOf(id)}</b> ${pickOf(TALK[id].call)}`); }, hunt() { hunt(); }, encounter(z) { encounter(z); }, gather(z) { gather(z); }, train(g) { mgStart(MINI[g].k, g); }, mga() { mgPress('a'); }, mgd(d) { if (MG && !MG.done) MGAME[MG.g].dir(+d, performance.now()); }, mgc(i) { if (MG && !MG.done) MGAME[MG.g].pick(+i, performance.now()); }, me() { W.me(); }, statof(id) { const b = $('#win .wbody'); meBack = b ? b.scrollTop : 0; W.stat(id); },
  mm() { const e = $('#mm'), on = e.classList.toggle('on'); e.firstChild.setAttribute('aria-expanded', on); },
  mute() { S.mute = S.mute ? 0 : 1; save(); W.menu(); },
  travel(sc) {
    const back = [S.scene, S.px, S.py, S.dir]; close(); const e = sc === 'yard' ? [5, 10, 3] : PLACES[sc].enter; go(sc, e[0], e[1], e[2]);
    // 내성 없이 13구역에 가면 장면만 보여 주고(누가 서 있는지 보이게 천천히 훑는다) 원래 있던 곳으로 돌려보낸다
    if (PLACES[sc] && MAPN[PLACES[sc].at].gas && !resistOn()) { gas = { t0: performance.now(), back }; SND.no(); }
  },
  close, bag: t => { if (!t) sel = null; W.bag(t); }, market: t => W.market(t), menu: () => W.menu(), brew, settle: () => dreamOn() ? W.dream() : settle(), dream: id => W.dream(id), dreamoff: () => settle(), dreamgo: x => { const [id, lv] = x.split(','); dreamPlay(id, lv); },
  potmode(m) { C.mode = m; sel = null; m === 'c' ? W.cook() : W.pot(); },
  cook, codex: t => W.codex(t), dex() { C.back = 1; W.codex('d'); }, formula() { C.back = 2; W.codex('c'); },
  fput(id) { sel = id; if (C.f.length < COOK.slot && !C.f.includes(id) && fleft(id) > 0) { C.f.push(id); SND.put(); } else SND.no(); W.cook(); },
  fout(i) { C.f.splice(+i, 1); W.cook(); },
  gift(id) { talkS = null; W.gift(id); },
  give(x) { const j = x.indexOf(','); giveTo(x.slice(0, j), x.slice(j + 1)); },
  xgive(x) { const [id, a] = x.split(','); giveArt(id, a); },
  abuy(a) { const o = ARTS[a]; if (!artLeft(a) || S.gold < o.g) return SND.no(); S.gold -= o.g; give(S.art, a, 1); S.artbuy[a] = o.per === 'w' ? 'w' + Math.floor((S.day - 1) / 7) : S.day; hud(); save(); W.jewel(); },
  sela(a) { sel = a; W.bag('a'); say('착용할 수 없다.'); },
  self(id) { sel = id; W.bag('f'); }, seld(k) { sel = k; W.bag('d'); },
  fbuy(x) { const [id, n] = x.split(','), g = dc(FOODG[id]) * n; if (S.gold < g) { SND.no(); return say('골드가 모자라다.'); } S.gold -= g; give(S.food, id, +n); hud(); save(); win === 'farmshop' ? W.farmshop() : win === 'witch' ? W.witch('m') : W.grocer(win === 'foodcart'); },
  put(id) { sel = id; const dup = ITEMS[id].rf === 'o' && C.s.some(x => ITEMS[x].rf === 'o');   // 마주 보는 균열 재료는 셋을 통틀어 하나만
    if (!dup && C.s.length < nslot() && left(id) > 0) { C.s.push(id); SND.put(); } else SND.no(); W.pot(); if (dup) say('같이 넣을 수 없다.'); },
  out(i) { C.s.splice(+i, 1); W.pot(); }, brewn(d) { C.n = (C.n || 1) + +d; W.pot(); },
  scanpv: c => scan(c, W.pot), scanbag: c => scan(c, () => W.bag('p')),
  selm(id) { sel = id; W.bag('m'); }, selp(k) { sel = k; W.bag('p'); }, drink,
  sow(x) { const [i, id, m] = x.split(','); sow(+i, id, m); },
  sbin(x) { const [id, m] = x.split(','), n = Math.min(S.seed[id] || 0, m === 'all' ? Infinity : +m); if (!S.up.plant || !n) return SND.no(); const B = S.sbox = S.sbox || [], last = B[B.length - 1]; give(S.seed, id, -n); if (last && last[0] === id) last[1] += n; else B.push([id, n]); SND.plant(); save(); W.sbox(); },
  sbout(k) { const B = S.sbox || [], e = B[+k]; if (!e) return SND.no(); give(S.seed, e[0], e[1]); B.splice(+k, 1); SND.plant(); save(); W.sbox(); }, unsow(i) { unsow(+i); }, plow(i) { plow(+i); },
  spray(x) { const j = x.indexOf(','); spray(+x.slice(0, j), x.slice(j + 1)); },
  list(k) { if (S.list.length >= nshelf()) return SND.no(); lgive(k, -1); S.list.push({ k, g: lval(k) }); save(); W.market('s'); },
  listall(k) { let n = isD(k) ? S.dish[k.slice(2)] : S.pot[k]; while (n-- > 0 && S.list.length < nshelf()) { lgive(k, -1); S.list.push({ k, g: lval(k) }); } save(); W.market('s'); },   // 같은 것을 남은 진열 칸만큼
  unlist(i) { const o = S.list.splice(+i, 1)[0]; lgive(o.k, 1); save(); W.market('s'); },
  pr(x) { const [i, d] = x.split(',').map(Number), o = S.list[i]; o.g = Math.max(1, o.g + d * Math.max(1, Math.round(lval(o.k) * .1))); save(); W.market('s'); },
  req(x) {
    if (x === 'bulk') { const q = S.wk.bulk; let n = q.n; if (q.done || potFit(q).reduce((a, k) => a + S.pot[k], 0) < n) return SND.no();
      potFit(q).forEach(k => { const u = Math.min(n, S.pot[k]); give(S.pot, k, -u); n -= u; }); S.gold += q.g; q.done = 1; }
    else if (x === 'vil') { const q = S.wk.vil; let n = q.n; if (q.done || potFit(q).reduce((a, k) => a + S.pot[k], 0) < n) return SND.no();
      potFit(q).forEach(k => { const u = Math.min(n, S.pot[k]); give(S.pot, k, -u); n -= u; }); S.gold += q.g; q.done = 1; }
    else if (x === 'dish') { const q = S.wk.dish; if (q.done || !S.dish[q.k]) return SND.no(); give(S.dish, q.k, -1); S.gold += q.g; q.done = 1; }
    else { const q = S.req[+x], k = potFit(q)[0]; if (!k) return SND.no(); let g = q.g; give(S.pot, k, -1);
      if (q.ty === 'ms') { if (PEOPLE[q.id].t === 'm' && affOf(q.id) >= AFF.gate90) g = Math.round(g * REQ.ms90); addAff(q.id, AFF.req); tfOf(q.id).thx = 1; tfOf(q.id).req = 1; }
      if (q.ty === 'gov') { S.rate = (S.rate || 0) + Math.round(q.rate * (rw('sosia') ? 1.5 : 1)); cnt('gov', 1); }
      S.gold += g; S.req.splice(+x, 1); }
    hud(); save(); W.market('r');
  },
  humgive: humGive,
  buy(x) { const [k, id, n] = x.split(','), g = dc(k === 's' ? seedG(id) : ITEMS[id].g) * n; if (S.gold < g) { SND.no(); return say('골드가 모자라다.'); } S.gold -= g; give(k === 's' ? S.seed : S.inv, id, +n); cnt('shop', 1); hud(); save(); reshop(); },
  up(k) { const u = UPS.find(u => u.k === k); if (S.gold < u.g) return; S.gold -= u.g; S.up[k] = 1; sfx('anvil', .3); hud(); save(); W.vulcan(); say(u.n + ' — 됐다.'); },
  witch: t => W.witch(t), farmshop: t => W.farmshop(t),
  chipx(x) { const [m, n] = x.split(','), v = +n; if (m === 'in') { if (S.gold < v) return SND.no(); S.gold -= v; S.chip += v * CHIP.buy; } else { if (S.chip < v) return SND.no(); S.chip -= v; S.gold += v / chipSell(); } sfx('chip'); lastGold = S.gold; hud(); save(); win === 'pawn' ? W.pawn(m) : W.chipx(m); },
  pawn: t => W.pawn(t),
  pwsell(x) { const [k, id] = x.split(','), o = k === 'inv' ? S.inv : k === 'food' ? S.food : S.art; if (!o[id]) return; give(o, id, -1); S.gold += pawnVal(k, id); SND.coin(); hud(); save(); W.pawn('s'); },
  pwbuy(i) { const o = pawnToday()[+i]; if (!o || (S.pwbuy && S.pwbuy.d === S.day && S.pwbuy.i[i])) return; if (S.gold < o[2]) { SND.no(); return say(KTALK.banji.poor[0]); }
    S.gold -= o[2]; give(o[0] === 'art' ? S.art : o[0] === 'seed' ? S.seed : S.inv, o[1], 1); if (!S.pwbuy || S.pwbuy.d !== S.day) S.pwbuy = { d: S.day, i: {} }; S.pwbuy.i[i] = 1; SND.buy(); hud(); save(); W.pawn('b'); },
  pzbuy(k) { const o = PRIZES.find(o => o.k === k); if (S.chip < o.c || (o.per === 'd' && S.pzbuy[k] === S.day) || (o.per === 'once' && S.pzbuy[k])) return SND.no(); S.chip -= o.c; give(o.to === 'gear' ? (S.gear = S.gear || {}) : o.to === 'seed' ? S.seed : S.food, k, 1); if (o.per) S.pzbuy[k] = S.day; hud(); save(); W.prize(); },
  slotpull: slotPull,
  bja(k) { if (k !== 'deal' && !(S.bj && S.bj.st === 'play')) return; BJA[k](); }, cardsel: k => (k === 'war' ? W.war : W.bj)(), btsel: k => (k === 'shut' ? W.shut : W.gbingo)(),
  wara(k) { if (k !== 'deal' && !(S.war && S.war.st === 'play')) return; WARA[k](); }, gba(k, x) { GBA[k](); }, gbflip: i => GBA.flip(+i), sba: k => SBA[k](), sbpick: i => SBA.pick(+i),
  rlbet(x) { const [t, n] = x.split(','); rlBet = { t, n: +n || 0 }; W.roul(); }, rlspin: rlSpin,
  wbuy(x) { const [m, t] = x.split(',').map(Number), p = { m, t, c: null, ct: 0 }, g = wprice(p); if (S.gold < g) return SND.no(); S.gold -= g; give(S.pot, pk(p), 1); cnt('shop', 1); hud(); save(); W.witch('p'); },
  wsell(k) { if (!S.pot[k]) return; S.gold += Math.round(val(pp(k)) * WITCH.buy); give(S.pot, k, -1); hud(); save(); W.witch('s'); },
  exp() { const t = $('#code'); t.value = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); t.select(); say('코드를 만들었다. 복사해 둔다.'); },
  imp() { try { const o = JSON.parse(decodeURIComponent(escape(atob($('#code').value.trim())))); S = Object.assign(fresh(), o); if (o.rs === undefined) S.rs = 0; cutBack(); fixPlots(); fixOpen(); save(); close(); say('불러왔다.'); } catch (e) { say('코드가 맞지 않다.'); } },
  slotgo(n) { n = +n; if (n === saveN) return; save(); saveN = n; try { localStorage.setItem('siga-slot', n); } catch (e) { } const had = !!peek(n); load(); if (!had) save();
    C.s = []; C.f = []; sel = null; anim = null; talkS = null; gas = null; huntS = null; lastGold = S.gold; hud(); close(); say(had ? n + '번 저장을 불러왔다.' : n + '번에서 새로 시작한다.'); },
  desk(t) { W.desk(t); },
  govbuy(k) { const o = GOV.find(x => x.k === k); if (!o || (S.gov && S.gov[k]) || (S.rank || 0) < o.r || S.gold < o.g) return SND.no(); S.gold -= o.g; (S.gov = S.gov || {})[k] = 1; (S.gear = S.gear || {})[k] = 1; sfx('buy'); lastGold = S.gold; hud(); save(); W.desk('s'); say(`${o.n}. 가방에 넣었다.`); },   // 산 것은 가방의 장비 칸으로
  gearuse(k) { const o = GEAR(k); if (!o || !S.gear || !S.gear[k]) return SND.no(); give(S.gear, k, -1);
    if (o.fx === 'detox') Object.keys(S.tol).forEach(t => S.tol[t] = 0); else S[o.st] = r1(S[o.st] + o.v);   // 해독 환: 성장 포션 내성을 바로 뺀다
    if (!S.gear[k]) sel = null; sfx('potion-ok'); hud(); save(); W.bag('a'); say(o.fx === 'detox' ? '몸에 밴 약기운이 빠졌다.' : `${GOVST[o.st]} +${o.v}`); },
  selg(k) { sel = k; W.bag('a'); },
  zbuy(k) { const o = ZGEAR.find(x => x.k === k); if (!o || (S.zg && S.zg[k]) || !ZCOND[k]() || S.gold < o.g) return SND.no(); S.gold -= o.g; (S.zg = S.zg || {})[k] = 1; give(S.gear = S.gear || {}, k, 1); sfx('buy'); lastGold = S.gold; hud(); save(); close(); say(`${o.n}. 가방에 넣었다.`); },
  jput(x) { jsel = x && x.slice(0, 4) === 'inv|' ? x.split('|') : null; W.jscale(); },
  jswap() { if (!jsel || jscUsed() >= JUNK.scale) return SND.no(); const [k, id] = jsel, c = jcand(k, id); if (!c.length || !jbag(k)[id]) return SND.no();
    const o = pickOf(c); give(jbag(k), id, -1); give(S.inv, o[0], o[1]); S.jsc = { d: S.day, n: jscUsed() + 1 }; cnt('junk', 1); jsel = null; sfx('coin'); save(); W.jscale(); say(`${ITEMS[o[0]].n} ${o[1]}`); },
  jcbuy(x) {
    if (x === 'shelf') { const a = JUNK.shelf[S.shelf || 0]; if (!a || !S.art[a]) return SND.no(); give(S.art, a, -1); S.shelf = (S.shelf || 0) + 1; }
    else if (x === 'sea') { const sea = ['flamefruit', 'floatstone', 'venompearl']; if (S.flag.sea2 || !sea.every(id => S.inv[id])) return SND.no(); sea.forEach(id => give(S.inv, id, -1)); S.flag.sea2 = 1; }
    else { const o = JCASE.find(q => q.k === x); if (!o || jhave(o.need) < o.n) return SND.no(); jpay(o.need, o.n); if (ITEMS[x]) give(S.inv, x, 1); else give(S.gear = S.gear || {}, x, 1); if (o.once) (S.jonce = S.jonce || {})[x] = 1; }
    cnt('junk', 1); sfx('buy'); save(); W.jcase();
  },
  jboxin(x) { const [k, id, m] = x.split('|'), bag = jbag(k); if (!['dish', 'food'].includes(k) || !bag[id]) return SND.no(); const n = m === 'a' ? bag[id] : 1, L = [];
    for (let i = 0; i < n; i++) { const [b, g] = jboxOut(k, id); give(b === 'inv' ? S.inv : b === 'seed' ? S.seed : S.food, g, 1); const nm = b === 'food' ? FOODS[g].n : ITEMS[g].n + (b === 'seed' ? ' 씨앗' : ''), q = L.find(e => e[0] === b + g); q ? q[1]++ : L.push([b + g, 1, b === 'food' ? fic(g, 22) : b === 'seed' ? sic(g, 22) : iic(g, 22), nm]); }
    give(bag, id, -n); jboxL = L; cnt('junk', 1); sfx('plop'); save(); W.jbox(); },
  // 의뢰 갱신: 엔저에게 수수료를 내면 일반 의뢰 둘이 새것으로 바뀐다. 이미 들어준 것이었어도 둘이 새로 온다
  rereq() { if (!talkS || talkS.who !== 'enjeo') return; if (!S.flag.rereq) { S.flag.rereq = 1; save(); talkS.q = [TALK.enjeo.rehow[0]]; return talkNext(); }   // 처음 누르면 돈을 안 받고 무엇인지 말해 준다
    const E = TALK.enjeo, r = S.rrq && S.rrq.d === S.day ? S.rrq : (S.rrq = { d: S.day, n: 0 });   // 하루 다섯 번까지(의뢰가 끝없는 돈벌이가 되지 않게)
    if (r.n >= JUNK.reqmax) { SND.no(); talkS.q = [E.remax[1]]; return talkNext(); }
    if (S.gold < JUNK.req) { SND.no(); return say('골드가 모자라다.'); }
    S.gold -= JUNK.req; r.n++; S.req = [genG(), genG()].concat(S.req.filter(q => (q.ty || 'g') !== 'g')); sfx('coin'); lastGold = S.gold; hud();
    talkS.q = r.n < JUNK.reqmax ? [pickOf(E.rereq)] : S.flag.remax ? [E.remax[1]] : E.remax.slice(); if (r.n >= JUNK.reqmax) S.flag.remax = 1;   // 다섯째를 처음 채운 날에만 두 줄을 다 한다
    save(); talkNext(); },
  invite(id) { if ((S.rank || 0) < INVITE.r || S.invd === S.day || S.gold < INVITE.g || !PEOPLE[id] || PEOPLE[id].fix) return SND.no(); S.gold -= INVITE.g; S.invd = S.day; S.invite = { d: S.day + 1, id }; sfx('buy'); lastGold = S.gold; hud(); save(); W.desk('s'); },
  aid() { if (S.flag.aid || S.gold > AID.under) return SND.no(); S.flag.aid = 1; S.gold += AID.g; sfx('coins'); lastGold = S.gold; hud(); save(); W.desk(); },
  reset() { if (A.reset.ok) { S = fresh(); newDay(); C.s = []; save(); close(); say('처음부터 시작한다.'); A.reset.ok = 0; } else { A.reset.ok = 1; say('한 번 더 누르면 전부 지운다.'); } }
};

// ---------- 장면
function tiles(n, x0, y0, x1, y1) { const t = IMG['tiles/' + n]; for (let y = y0; y < y1; y += 16) for (let x = x0; x < x1; x += 16) cx.drawImage(t, x % 32, y % 32, 16, 16, x, y, 16, 16); }
function box(x, y, w, h, c) { cx.strokeStyle = c || '#1a1216'; cx.lineWidth = 1; cx.strokeRect(x + .5, y + .5, w - 1, h - 1); }
const O = (p, x, b) => [IMG['objects/' + p], x, b];
const set = a => { const s = new Set(a); return (x, y) => s.has(x + ',' + y); };
// 밭에서 보이는 모습: 씨앗(심은 날) → 새싹 → 어린 것 → 다 자란 것
// 심긴 씨앗의 도트: 모양은 등급(일반·섞인 것·진한 것), 색은 방향. 황금순만 제 그림을 쓴다(tools/seed_tint.py)
const seedSpr = it => it.k === 'g' ? 'seed-' + it.sd : 'seed-' + it.k + '-' + it.d;
function cropImg(pl) {
  const it = ITEMS[pl.id], d = need(pl);
  const n = pl.st >= d ? it.crop + '-2' : pl.st === 0 ? seedSpr(it) : pl.st <= (d - 1) / 2 ? 'sprout-' + it.sp : it.crop + '-1';
  return IMG['objects/crops/' + n];
}
function hueShift(img, [lo, hi, add]) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  let d; try { d = x.getImageData(0, 0, c.width, c.height); } catch (e) { return img; }
  const a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    const r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
    if (dd < .08) continue;
    const s = dd / (1 - Math.abs(2 * l - 1));
    let h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h = (h * 60 + 360) % 360;
    if (!(lo <= hi ? h >= lo && h <= hi : h >= lo || h <= hi)) continue;
    h = (h + add + 360) % 360;
    const q = (1 - Math.abs(2 * l - 1)) * s, k = q * (1 - Math.abs((h / 60) % 2 - 1)), m = l - q / 2;
    const [R, G, B] = h < 60 ? [q, k, 0] : h < 120 ? [k, q, 0] : h < 180 ? [0, q, k] : h < 240 ? [0, k, q] : h < 300 ? [k, 0, q] : [q, 0, k];
    a[i] = (R + m) * 255; a[i + 1] = (G + m) * 255; a[i + 2] = (B + m) * 255;
  }
  x.putImageData(d, 0, 0); return c;
}
const yardSolid = set(['10,7', '1,5', '8,4']);
// 초대장으로 부른 사람은 그날 집 앞 이 칸에 서 있다
const GUEST = [7, 6], guest = () => S.invite && S.invite.d === S.day && PEOPLE[S.invite.id] ? S.invite.id : null, atGuest = (x, y) => guest() && x === GUEST[0] && y === GUEST[1];
const roomSolid = set(['3,6', '4,6', '3,7', '4,7', '9,5', '10,5', '9,6', '10,6', '9,7', '10,7']);
const farmSolid = set(['0,1', '1,1', '0,9', '1,9', '2,9', '0,10', '1,10', '2,10', '17,3', '18,3']);
const SC = {
  yard: {
    bg() {
      tiles('grass', 0, 0, 192, 192); tiles('path', 80, 64, 112, 192); tiles('path', 0, 128, 192, 160);
      tiles('wood', 16, 0, 176, 16); cx.fillStyle = 'rgba(40,18,10,.5)'; cx.fillRect(16, 0, 160, 16); box(16, 0, 160, 16);
      tiles('wall', 32, 16, 160, 64); box(32, 16, 128, 48);
      cx.drawImage(IMG['objects/house/window'], 42, 30); cx.drawImage(IMG['objects/house/window'], 127, 30);
    },
    objs() {
      const L = [O('room/door', 76, 65), O('farm/tree', 146, 122), O('farm/bush', 13, 94), O('farm/crate', 129, 80)];
      [0, 24, 48, 118, 142, 166].forEach(x => L.push(O('farm/fence-h', x, 190)));
      if (guest()) L.push([IMG['people/' + guest()], GUEST[0] * 16 - 4, GUEST[1] * 16 + 15]);
      return L;
    },
    solid: (x, y) => y < 4 || (y > 10 && !(y === 11 && (x === 5 || x === 6))) || yardSolid(x, y) || atGuest(x, y),
    who: (x, y) => atGuest(x, y) ? guest() : null,
    auto(x, y) { if (y === 3 && (x === 5 || x === 6)) go('room', x, 10, 3); },
    exit(x, y) { if (y === 12 && (x === 5 || x === 6)) { W.map(); return; }   // 울타리 틈 아래로 나가면 지도
      if (x < 0 && (y === 8 || y === 9)) return ['farm', 19, y, 1]; if (x > 11 && (y === 8 || y === 9)) return ['shops', 0, y - 3, 2]; },   // 왼쪽은 밭, 오른쪽은 상점가
    act(x, y) { if (atGuest(x, y)) return [shown(guest()), () => meet(guest())]; if (y === 12 && (x === 5 || x === 6)) return ['나가기', () => W.map()]; if (y === 3 && (x === 5 || x === 6)) return ['들어가기', () => go('room', x, 10, 3)]; }
  },
  room: {
    bg() {
      cx.fillStyle = '#100e16'; cx.fillRect(0, 0, 192, 192);
      tiles('wood', 16, 48, 176, 176); tiles('wall', 16, 16, 176, 48);
      cx.fillStyle = '#3a2a2a'; cx.fillRect(16, 46, 160, 2); box(15, 15, 162, 162, '#2c2630');
      cx.fillStyle = '#5c3247'; cx.fillRect(40, 100, 50, 32); box(40, 100, 50, 32, '#3c1e2e');
      cx.fillStyle = '#8c7a66'; cx.fillRect(80, 176, 32, 8);
    },
    objs: () => [O('room/bookshelf', 18, 70), O('room/potion-shelf', 53, 70), O('room/drawer', 90, 70), O('room/workbench', 126, 70), O('room/cauldron', 49, 127), O('room/bed', 141, 124)],
    solid: (x, y) => x < 1 || x > 10 || y < 4 || y > 10 || roomSolid(x, y),
    auto(x, y) { if (y === 11 && (x === 5 || x === 6)) go('yard', x, 4, 0); },
    exit() { },
    act(x, y) {
      if (y === 3) return x < 3 ? ['책장', () => W.codex()] : x < 5 ? ['선반', () => A.bag('p')] : x < 7 ? ['서랍', () => say('빈 병이 가득하다.')] : x < 10 ? ['작업대', () => say('막자와 저울이 놓여 있다.')] : null;
      if ((x === 3 || x === 4) && (y === 6 || y === 7)) return ['솥', () => { sel = null; C.mode === 'c' ? W.cook() : W.pot(); }];
      if (x >= 9 && y >= 5 && y <= 7) return ['침대', W.sleep];
    }
  },
  farm: {
    w: 20,
    bg() {
      tiles('grass', 0, 0, 320, 192); tiles('path', 48, 128, 320, 160);
      PLOTS.forEach(([x, y], i) => {
        if (i >= nplot()) { cx.strokeStyle = 'rgba(60,40,30,.5)'; cx.setLineDash([2, 2]); cx.strokeRect(x * 16 + 1.5, y * 16 + 1.5, 13, 13); cx.setLineDash([]); return; }
        const p = S.plots[i]; tiles(p.wet ? 'soil-wet' : 'soil', x * 16, y * 16, x * 16 + 16, y * 16 + 16); box(x * 16, y * 16, 16, 16, '#3a2418');
        cx.fillStyle = '#ffd978'; for (let k = 0; k < p.lv; k++) cx.fillRect(x * 16 + 2 + k * 3, y * 16 + 13, 2, 2);
      });
    },
    objs() {
      const L = [O('farm/tree', 0, 30), O('farm/well', 4, 174), O('farm/scarecrow', 266, 63), O('farm/watering-can', 284, 63)]; if (S.up.plant) L.push(O('farm/crate', 269, 111));   // 물뿌리개는 허수아비 팔 아래에 붙였다. 원래 있던 자리에는 심기 자동을 사면 씨앗 상자가 생긴다
      for (let x = 44; x < 308; x += 24) L.push(O('farm/fence-h', x, 15));
      live().forEach((p, i) => { if (p.id) { const im = cropImg(p); L.push([im, PLOTS[i][0] * 16 + 8 - (im.width >> 1), PLOTS[i][1] * 16 + 14]); } });
      return L;
    },
    solid: (x, y) => y < 1 || farmSolid(x, y) || plotAt(x, y) >= 0 || (S.up.plant && x === 17 && y === 6),
    auto() { },
    exit(x, y) { if (x > 19 && (y === 8 || y === 9)) return ['yard', 0, y, 2]; },
    act(x, y, k) {
      const i = plotAt(x, y);
      if (i < 0) return x < 3 && y > 8 ? ['우물', () => say('물이 맑다.')] : S.up.plant && x === 17 && y === 6 ? ['씨앗 상자', () => W.sbox()] : null;
      if (i >= nplot()) return ['빈 땅', () => say('아직 일구지 않은 땅이다.')];
      const p = S.plots[i];
      if (!p.id) return ['심기', () => W.seed(i)];
      if (ripe(p)) return ['거두기', () => harvest(i)];
      if (!p.wet) return ['물주기', () => water(i)];
      return ['살피기', () => say(hungry(p) ? '자라지 않는다.' : '잘 자라고 있다.')];   // 자세한 것은 B
    }
  }
};
// ---------- 장소 장면 (내용은 js/places.js)
function fillT(n, x0, y0, x1, y1) {
  if (n[0] === '#') { cx.fillStyle = { '#shade': 'rgba(20,16,36,.35)', '#mat': '#5a6078', '#gold': '#e6b43c', '#edge': 'rgba(50,30,34,.45)' }[n]; cx.fillRect(x0, y0, x1 - x0, y1 - y0); return; }
  const t = IMG['tiles/' + n]; if (!t) return;
  cx.save(); cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.clip();
  for (let y = y0; y < y1; y += t.height) for (let x = x0; x < x1; x += t.width) cx.drawImage(t, x, y);
  cx.restore();
}
// 장소의 물건에 붙는 일. places.js 의 물건 옵션 act 에 이름을 적는다
// rest: 쉬는 요일(0 월 ~ 6 일). 그날은 닫혀 있다
const ACTS = { grocer: ['식재료 좌판', () => W.grocer()], jewel: ['지도윤의 세공점', () => W.jewel(), REST.doyun, '문이 잠겨 있다.'],
  vulcan: ['벌컨의 공방', () => W.vulcan(), REST.vulcan, '문이 잠겨 있다.'],
  witch: ['마녀의 포션 가게', () => W.witch(), REST.witch, '문이 잠겨 있다.'],
  farm: ['곽상길의 농자재상', () => W.farmshop('s'), REST.gwak, '문이 잠겨 있다.'] };
Object.assign(ACTS, {
  desk: ['민원 창구', () => W.desk()], rift: ['부산물 좌판', () => W.rift()], eat: ['먹거리 포장마차', () => W.grocer(1)],
  backdeal: ['돗자리 좌판', () => W.backdeal()],
  pawn: ['전당포', () => W.pawn(), REST.banji, '창구가 닫혀 있다.'],
  chipin: ['교환 기계', () => W.chipx('in')], chipout: ['교환 기계', () => W.chipx('out')], slot: ['슬롯머신', () => { slotS.last = null; W.slot(); }], prize: ['경품 진열대', () => W.prize()],
  jcase: ['유리 진열장', () => W.jcase()], jtrade: ['물물교환 저울', () => { jsel = null; W.jscale(); }], jbox: ['잡동사니 상자', () => { jboxL = null; W.jbox(); }], jnote: ['항아리 더미', () => jnote()],
  trainbag: [MINI.bag.n, () => W.train(MINI.bag.k, 'bag')], traindummy: [MINI.dummy.n, () => W.train(MINI.dummy.k, 'dummy')], traintarget: [MINI.target.n, () => W.train(MINI.target.k, 'target')], trainseq: [MINI.seq.n, () => W.train(MINI.seq.k, 'seq')], trainpair: [MINI.pair.n, () => W.train(MINI.pair.k, 'pair')], trainhold: [MINI.hold.n, () => W.train(MINI.hold.k, 'hold')],
  rank: ['홀로그램 판넬', () => rankWin()], guild: ['전광판', () => guildWin()],
  bingo: ['빙고 탁자', () => W.btable()], bj: ['카드 탁자', () => W.cards()], wheel: ['룰렛', () => { rlS.last = null; W.roul(); }]
});
const shut = n => ACTS[n] && ACTS[n][2] !== undefined && (S.day - 1) % 7 === ACTS[n][2];
const actOf = a => a[2] !== undefined && (S.day - 1) % 7 === a[2] ? ['닫힌 가게', () => { sfx('locked'); say(a[3]); }] : a;
function place(d, key) {
  const npc = () => S.cutb ? [] : whoNow(key);   // 오늘 이 장면에 서는 사람
  const sol = new Set(d.solid || []), lk = {}, ac = {}, ov = new Map(); let built = false;
  (d.links || []).forEach(l => l[0].forEach(([x, y]) => { lk[x + ',' + y] = l; sol.add(x + ',' + y); }));
  (d.acts || []).forEach(a => a[0].forEach(([x, y]) => { ac[x + ',' + y] = ACTS[a[1]]; sol.add(x + ',' + y); }));
  // 물건이 막는 칸: 바닥 줄에서 그림 폭만큼. d:2 는 한 줄 더
  const build = () => { built = true; d.objs.forEach(([n, x, b, o = {}]) => {
    const im = IMG['objects/' + n]; if (!im || o.w || o.walk) return;
    const r = (b - 1) >> 4; for (let k = 0; k < (o.d || 1); k++) for (let tx = (x + 3) >> 4; tx <= (x + im.width - 4) >> 4; tx++) { sol.add(tx + ',' + (r - k)); if (o.act) ac[tx + ',' + (r - k)] = ACTS[o.act]; if (o.over) ov.set(tx + ',' + (r - k), o.over === 1 ? 3 : o.over); }
  }); };
  return {
    w: d.w || 12,
    bg() { d.bg.forEach(b => fillT(...b)); },
    objs: () => d.objs.map(([n, x, b, o = {}]) => [IMG['objects/' + n + (o.act && shut(o.act) ? '-dim' : '')] || IMG['objects/' + n], x, b - (o.up || 0), 0, o.up ? b : o.walk ? -1 : o.w ? 0 : b]).concat(npc().map(p => { if (!built) build(); const up = ov.get(p.x + ',' + (p.y + 1)) || 0; return [IMG['people/' + (disg(p.id) ? 'sion' : p.as || p.id)], p.x * 16 - 4, p.y * 16 + 15 - up, 0, p.y * 16 + 15]; })),   // 카운터 뒤에 선 사람은 올려 그린다(머리만 보이지 않게). over 값이 올리는 픽셀 수, 1 이면 3
    solid(x, y) { if (!built) build(); return y < d.wall || sol.has(x + ',' + y) || npc().some(p => p.x === x && p.y === y); },
    auto(x, y) { const l = lk[x + ',' + y]; if (l) go(l[1], l[2], l[3], l[4]); },
    exit(x, y) {
      if (y > 11 && d.out && (!d.outx || (x >= d.outx[0] && x <= d.outx[1]))) { if (d.out === true) { W.map(); return; } return d.out; }
      if (x < 0 && d.left && d.lefty.includes(y)) return d.left;
    },
    who(x, y) { if (!built) build(); const p = npc().find(p => p.x === x && (p.y === y || (p.y === y - 1 && ov.has(x + ',' + y)))); return p && p.id; },
    act(x, y) {
      if (!built) build();
      const p = npc().find(p => p.x === x && (p.y === y || (p.y === y - 1 && ov.has(x + ',' + y)))); if (p) return [shown(p.as || p.id), () => { overTalk = p.y !== y; meet(p.id); }];   // 카운터 너머의 사람에게도 말을 건다
      const l = lk[x + ',' + y]; if (l) return [l[5], () => go(l[1], l[2], l[3], l[4])];
      if (!built) build(); if (ac[x + ',' + y]) return actOf(ac[x + ',' + y]);
    }
  };
}
Object.keys(PLACES).forEach(k => SC[k] = place(PLACES[k], k));
// 독 내성: 그날 마신 내성 포션의 등급. 13구역은 중급(2) 이상이어야 버틴다
const resistLv = () => S.resist && S.resist.d === S.day ? S.resist.lv : 0;
const resistOn = () => resistLv() >= 2 || rw('enjeo');   // 엔저 60: 면역 장비
const atNow = () => (PLACES[S.scene] || { at: 10 }).at;
// 13구역 안개: 낮게 깔려 천천히 흐른다
function fog(now) {
  cx.fillStyle = 'rgba(186,194,188,.10)'; cx.fillRect(0, 0, 192, 192);
  for (let k = 0; k < 12; k++) { const y = 84 + k * 9, w = 70 + (k * 37) % 50, x = ((now / (90 + k * 13) + k * 61) % (192 + w)) - w; cx.fillStyle = `rgba(200,206,200,${.10 + (k % 3) * .04})`; cx.fillRect(Math.round(x), y, w, 4 + k % 3); }
}
// ---------- 구역 지도
const MFONT = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111' };
const MKIC = { d: ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'], m: ['.##.', '.##.', '####', '####', '#..#'], h: ['##.##', '#####', '#####', '.###.', '..#..'], b: ['.####.', '#....#', '#....#', '.##.#.', '...#..'], e: ['##', '##', '##', '..', '##'] };
const RIFTC = { 백: '#ffffff', 청: '#3fd0ff', 녹: '#5dff7a', 황: '#ffe14a', 적: '#ff5a4a', 자: '#d07bff' };
function drawMap(sel, at) {
  const c = $('#mp'); if (!c) return; const x = c.getContext('2d'), Wd = 192, H = 96;
  const g = (i, j) => i < 0 || j < 0 || i >= Wd || j >= H ? -1 : parseInt(MAPG[j][i], 16), p = (i, j, col) => { x.fillStyle = col; x.fillRect(i, j, 1, 1); };
  for (let j = 0; j < H; j++) for (let i = 0; i < Wd; i++) {
    const v = g(i, j), cut = v === 1 || v === 14 || v === 15; let col;
    if (v === 0) col = (i % 32 === 16 || j % 32 === 16) ? '#0d172a' : ((i + j * 3) % 11 === 0 && j % 4 === 1 ? '#0b1424' : '#070c18');
    else if (cut) col = (i + j) % 2 ? '#10141d' : '#141923';
    else if (v === 13) col = (i * 7 + j * 13) % 5 === 0 ? '#263247' : '#131d33';
    else col = '#101b33';
    if (v === sel && sel) col = (i + j) % 4 === 0 ? '#3f6fb3' : '#1a3560';
    if (v) {
      const n = [g(i - 1, j), g(i + 1, j), g(i, j - 1), g(i, j + 1)].filter(e => e >= 0);
      if (n.some(e => e === 0)) col = cut ? '#2f394d' : '#9cc0f0';
      else if (n.some(e => e !== v && e > v)) col = cut ? '#2f394d' : '#55749f';
      if (sel && !cut && ((v === sel && n.some(e => e !== v)) || n.some(e => e === sel && e !== v))) col = '#f2f7ff';
    }
    p(i, j, col);
  }
  const OV = ['..#######..', '.#aaaaaaa#.', '#aaaaaaaaa#', '.#aaaaaaa#.', '..#######..'], LK = ['.###.', '.#.#.', '#####', '##.##', '#####'], HT = ['.o.o.', 'o#o#o', 'o###o', '.o#o.', '..o..'];
  const art = (rows, ax, ay, pal) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) p(ax - (r.length >> 1) + i, ay - (rows.length >> 1) + j, pal[ch]); }));
  Object.keys(MAPN).forEach(d => {
    const o = MAPN[d], [a, b] = o.p, on = +d === sel, here = +d === at, dim = o.sea, col = on ? '#ffffff' : here ? '#ffb347' : dim ? '#3d4d68' : '#8fb4e8';
    art(OV, a, b, { '#': col, a: o.t === 'r' ? (on ? '#34598f' : '#0c1528') : col });
    // 표식은 사용자가 찍은 것(docs/시안/구역지도.html 과 같은 그림, 같은 자리): 점 위에 나란히. 마름모 = 균열(색이 등급), 하트 = 오늘 만날 사람이 있다
    const L = []; if (riftOpen(d)) L.push(['d', RIFTC.백]); if (huntOpen(d)) L.push(['d', RIFTC[huntsToday()[d].col]]); if (encOpen(d)) L.push(['m', '#e6f0ff']);
    if (Object.keys(PLACES).some(k => PLACES[k].at === +d && whoNow(k).some(p => !p.as && PEOPLE[p.id] && S.met[p.id] !== undefined)) || (MAPN[d].t === 'h' && guest())) L.push(['h', '#e6f0ff']);   // 아직 안 만난 사람은 안 뜬다
    if (Object.keys(PLACES).some(k => PLACES[k].at === +d && whoNow(k).some(p => PEOPLE[p.id] && storyAt(k, p.id)))) L.push(['b', '#ffe08a']);   // 말풍선: 전용 스토리가 준비됐다
    let mw = L.reduce((t, [k]) => t + MKIC[k][0].length + 2, -2), X = a - (mw >> 1);
    L.forEach(([k, c]) => { const r = MKIC[k], kw = r[0].length, hh = r.length, x0 = X, y0 = b - 5 - hh + 1; x.fillStyle = '#0a1426';
      r.forEach((q, j) => [...q].forEach((ch, i) => { if (ch === '#') x.fillRect(x0 + i - 1, y0 + j - 1, 3, 3); })); if (k === 'd' || k === 'b') x.fillRect(x0 + 1, y0 + 1, kw - 2, hh - 2);
      r.forEach((q, j) => [...q].forEach((ch, i) => { if (ch === '#') p(x0 + i, y0 + j, c); })); X += kw + 2; });
    if (+d) { const s = String(d), w = s.length * 4 - 1; x.fillStyle = '#0a1426'; x.fillRect(a - (w >> 1) - 1, b + 3, w + 2, 7);
      [...s].forEach((ch, k) => [...MFONT[ch]].forEach((bit, q) => { if (bit === '1') p(a - (w >> 1) + k * 4 + q % 3, b + 4 + (q / 3 | 0), on ? '#ffffff' : here ? '#ffb347' : dim ? '#56657f' : '#a9c0e2'); })); }
  });
}
function go(sc, x, y, d) { if (sc === 'casino' && banned()) { sfx('locked'); return say('오늘은 들어갈 수 없다.'); } SND.door(); if (sc === 'junk' && S.jday !== S.day) { S.jday = S.day; cnt('junkd', 1); } S.scene = sc; S.px = x; S.py = y; S.dir = d; anim = null; save(); enterNote(sc); }
// 120 보상을 알려 주는 말: 그 뒤 처음 들어갈 때 한 번
const NOTE = {
  gym: ['geiz', 'munhyuk', ['오셨습니까. 지난번에 줄이 끊어진 샌드백은 새것으로 바꿔 달았습니다.', '그 헌터가 배상금을 과하게 보냈지 뭡니까. 남은 돈으로 다른 기구까지 전부 새로 들였습니다.', '새 기구는 자세를 잡아 주니까 크게 틀리는 일은 줄어들 겁니다. 마력 수련 쪽 기구도 마찬가지입니다.']],
  casino: ['jaun', 'bernard', ['어서 오십시오. 교환 기계의 값이 바뀌어서 먼저 말씀드립니다.', '며칠 전에 구월의 서포터 한 분이 상회주님을 뵙고 가셨는데, 그 뒤로 손님의 칩은 살 때와 같은 값으로 되바꿔 드리라는 말이 내려왔습니다.', '무슨 얘기가 오갔는지는 저도 듣지 못했습니다. 기계는 이미 맞춰 두었으니 그대로 쓰시면 됩니다.']]
};
function enterNote(sc) {
  const n = NOTE[sc]; if (!n || !rw2(n[0]) || (S.note && S.note[n[0]])) return;
  later(() => { if (S.scene !== sc || win || S.cutb || (S.note && S.note[n[0]])) return; (S.note = S.note || {})[n[0]] = 1; S.met[n[1]] = S.day; save(); talk(n[1], CAST[n[1]].n, n[2]); }, 350);
}
function step(d) {
  S.dir = d; const nx = S.px + DX[d], ny = S.py + DY[d], sc = SC[S.scene], e = sc.exit(nx, ny);
  if (e) return go(...e);
  if (nx < 0 || ny < 0 || nx > (sc.w || 12) - 1 || ny > 11) return;
  if (sc.solid(nx, ny)) return sc.auto(nx, ny);
  anim = { fx: S.px, fy: S.py, t0: performance.now() }; S.px = nx; S.py = ny; stepN++;
}
function press(k) {
  if (win === 'talk') { if (talkS && talkS.lock) return; SND.tap(); if (k === 'b') { if (!talkS.stat && zapCheck(talkS.who)) return; if (!talkS.story && disg(talkS.who)) { return storyPlay('sosia', 120, 1); } if (!talkS.story && talkS.who === 'sosia' && dzOn()) return dzFound(); if (talkS.story) return; talkS.stat = !talkS.stat; talkDraw(); } else talkNext(); return; }   // 대화 중 B 는 상태창 열고 닫기
  if (win === 'stat') { SND.tap(); if (k === 'a' && meBack !== null) { const t = meBack; W.me(); $('#win .wbody').scrollTop = t; meBack = null; return; } meBack = null; close(); return; }   // 메뉴 상태창에서 연 사람은 A 로 목록에 돌아간다(스크롤 그대로), B 는 다 닫는다
  if (win === 'mg') { if (k === 'a') mgPress('a'); return; }   // 미니게임 중에는 B 로 안 닫힌다(닫기 단추로만)
  if (win) { if (k === 'b') { SND.tap(); close(); } return; }
  if (gas) return;
  if (k === 'b' && S.scene === 'farm') { const i = plotAt(S.px + DX[S.dir], S.py + DY[S.dir]); if (i >= 0 && i < nplot()) { SND.act(); return W.plot(i); } }   // 밭에서는 B 가 칸 살피기
  if (k === 'b') { const id = SC[S.scene].who && SC[S.scene].who(S.px + DX[S.dir], S.py + DY[S.dir]); if (id) { if (zapCheck(id)) return; SND.act(); if (disg(id)) return storyPlay('sosia', 120, 1); if (id === 'sosia' && dzOn()) return dzFound(); W.stat(id); } else say('살필 대상이 없다.'); return; }
  const a = SC[S.scene].act(S.px + DX[S.dir], S.py + DY[S.dir], k); if (a) { SND.act(); a[1](); }
}
function frame() {
  const now = performance.now();
  if (anim && now - anim.t0 >= 110) anim = null;
  if (gas && now - gas.t0 >= GASMS) { const b = gas.back; gas = null; go(...b); say(resistLv() ? '이 정도 내성으로는 버티지 못한다. 더 강한 것이 필요하다. 돌아왔다.' : '독기가 너무 강하다. 돌아왔다.'); }
  if (!anim && !win && !gas && held !== null) step(held);
  const sc = SC[S.scene];
  const k = anim ? Math.min(1, (now - anim.t0) / 110) : 1, x = anim ? anim.fx + (S.px - anim.fx) * k : S.px, y = anim ? anim.fy + (S.py - anim.fy) * k : S.py;
  // 12칸보다 넓은 장면은 주인공을 가운데 두고 가로로 따라간다
  const camMax = (sc.w || 12) * 16 - 192, gk = gas ? Math.min(1, Math.max(0, (now - gas.t0 - 500) / (GASMS - 1000))) : 0;
  const cam = gas ? Math.round(camMax * gk) : Math.round(Math.max(0, Math.min(camMax, x * 16 + 8 - 96)));
  cx.save(); cx.translate(-cam, 0); sc.bg();
  // 폭발 포션을 마신 날은 머리가 바뀌어 있다
  const j = IMG[hairNow() ? 'jinwi/hair' + hairNow() : 'jinwi/walk'] || IMG['jinwi/walk'], L = sc.objs(); L.push([j, Math.round(x * 16 - 4), Math.round(y * 16 + 15), 1]);
  L.sort((a, b) => (a[4] ?? a[2]) - (b[4] ?? b[2])).forEach(([im, ox, b, me]) => {
    if (!im) return;
    if (!me) return cx.drawImage(im, ox, b - im.height);
    // 걷는 그림: 가로 왼발·서기·오른발, 세로 방향. 한 칸에 한 장씩 넘기고 서기 장에서만 통째로 한 칸 든다
    const f = anim ? [0, 1, 2, 1][stepN % 4] : 1;
    cx.drawImage(im, f * 24, S.dir * 24, 24, 24, ox, b - 23 - (anim && f === 1 ? 1 : 0), 24, 24);
  });
  cx.restore();
  if (PLACES[S.scene] && PLACES[S.scene].fog) fog(now);
  const a = win || gas ? null : sc.act(S.px + DX[S.dir], S.py + DY[S.dir], 'a');
  const h = gas ? '독기가 너무 강하다 · 움직일 수 없다' : a && a[0] ? `A: ${a[0]}` + (S.scene === 'farm' && plotAt(S.px + DX[S.dir], S.py + DY[S.dir]) >= 0 && plotAt(S.px + DX[S.dir], S.py + DY[S.dir]) < nplot() ? ' · B: 자세히' : '') : ({ yard: '집 앞', room: '공방', farm: '밭' }[S.scene] || PLACES[S.scene].name);
  if (h !== lastHint) $('#hint').textContent = lastHint = h;
  requestAnimationFrame(frame);
  const st = new URLSearchParams(location.search).get('st'); if (st && STAND[st]) talk(st, STAND[st], ['(임시 대사) 대화 화면 시안이다. 누르면 다음으로 넘어간다.', '(임시 대사) 두 번째 줄.']);   // 확인용: ?st=사람
}

// ---------- 도트 단추
const NAVY = ['#05080f', '#5d82b5', '#22365a', '#121d33'], NAVA = ['#05080f', '#9cc4ff', '#345a96', '#1b2f52'];
const GL = {
  A: ['..#..', '.#.#.', '#...#', '#...#', '#####', '#...#', '#...#'], B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  3: ['...#...', '..###..', '.#####.', '#######'], 0: ['#######', '.#####.', '..###..', '...#...'],
  1: ['...#', '..##', '.###', '####', '.###', '..##', '...#'], 2: ['#...', '##..', '###.', '####', '###.', '##..', '#...']
};
function pix(w, h, round, P, g, gc, gs, down) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const ins = (i, j) => i >= 0 && j >= 0 && i < w && j < h && (round ? (i + .5 - w / 2) ** 2 + (j + .5 - h / 2) ** 2 <= (w / 2) ** 2 : Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) >= 2);
  const edge = (i, j) => !ins(i - 1, j) || !ins(i + 1, j) || !ins(i, j - 1) || !ins(i, j + 1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!ins(i, j)) continue;
    let k = 2;
    if (edge(i, j)) k = 0;
    else if (down) k = edge(i, j - 1) ? 3 : 2;
    else if (edge(i, j - 1)) k = 1;
    else if (edge(i, j + 1) || edge(i, j + 2)) k = 3;
    x.fillStyle = P[k]; x.fillRect(i, j, 1, 1);
  }
  if (g) {
    const gw = g[0].length * gs, gh = g.length * gs, ox = Math.round((w - gw) / 2), oy = Math.round((h - gh) / 2) - (down ? 0 : 1);
    x.fillStyle = gc; g.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') x.fillRect(ox + i * gs, oy + j * gs, gs, gs); }));
  }
  return `url(${c.toDataURL()})`;
}
function skin(e, w, h, round, P, g, gc, gs) { e.style.setProperty('--u', pix(w, h, round, P, g, gc, gs, 0)); e.style.setProperty('--d', pix(w, h, round, P, g, gc, gs, 1)); }
function skins() {
  document.querySelectorAll('.dpad .pb').forEach(e => skin(e, 15, 15, 0, NAVY, GL[e.dataset.d], '#cfe2ff', 1));
  skin($('.ab .a'), 26, 26, 1, NAVA, GL.A, '#e6f0ff', 2); skin($('.ab .b'), 13, 13, 1, NAVY, GL.B, '#9db4d6', 1);
  document.querySelectorAll('#mm .pb').forEach(e => skin(e, 29, 20, 0, NAVY));
  const fit = () => { const w = Math.min(innerWidth, 420); $('#pad').style.setProperty('--c', innerHeight - w - 70 >= 196 && w >= 356 ? '60px' : '45px'); };
  fit(); addEventListener('resize', fit);
}
skins();

// ---------- 시작
const FILES = ['tiles/grass', 'tiles/path', 'tiles/wood', 'tiles/wall', 'tiles/soil', 'tiles/soil-wet', 'jinwi/walk', 'jinwi/hair1', 'jinwi/hair2', 'jinwi/hair3', 'jinwi/hair4', 'jinwi/hair5',
  'objects/house/window', 'objects/room/door', 'objects/room/bookshelf', 'objects/room/potion-shelf', 'objects/room/drawer', 'objects/room/workbench', 'objects/room/cauldron', 'objects/room/bed',
  'objects/farm/tree', 'objects/farm/bush', 'objects/farm/crate', 'objects/farm/fence-gate', 'objects/farm/fence-h', 'objects/farm/well', 'objects/farm/scarecrow', 'objects/farm/watering-can',
  ...[...new Set(Object.values(ITEMS).filter(i => i.crop).flatMap(i => ['objects/crops/' + i.crop + '-1', 'objects/crops/' + i.crop + '-2', 'objects/crops/' + seedSpr(i), 'objects/crops/sprout-' + i.sp]))]];
// 창이 뜨기 전부터 대고 있던 손가락을 뗄 때 생기는 누름은 버린다(아래 키를 누른 채 지도가 뜨면 손을 떼는 순간 그 자리의 단추가 눌리던 것)
const downWin = {}; let swallowT = 0;
document.addEventListener('pointerdown', e => { downWin[e.pointerId] = win; }, true);
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, e => { const w = downWin[e.pointerId]; delete downWin[e.pointerId]; if (w !== undefined && win && w !== win) swallowT = performance.now() + 400; }, true));
document.addEventListener('click', e => {
  if (performance.now() < swallowT) { swallowT = 0; e.preventDefault(); return; }
  const b = e.target.closest('[data-a],[data-k]'); if (!b || b.disabled) return;
  if (b.dataset.k) press(b.dataset.k); else { if (!/^(put|brew|buy|settle|promo|cook|fput|fbuy|abuy|wbuy|wsell|slotpull|chipx|pzbuy|bja|wara|gba|gbflip|sba|sbpick|rlspin|train|gather|mga|mgd|mgc|brewn)$/.test(b.dataset.a)) SND.tap(); A[b.dataset.a](b.dataset.x); }
});
const pad = $('.dpad');
// 십자키: 한 번 누르면 손가락을 뗄 때까지 이어진다. 손가락이 단추 밖으로 나가도 멈추지 않고, 십자키 가운데에서 본 방향으로 바뀐다
let padId = null;
const padDir = e => { const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < r.width * .1) return held; return Math.abs(x) > Math.abs(y) ? (x < 0 ? 1 : 2) : (y < 0 ? 3 : 0); };
pad.addEventListener('pointerdown', e => { const b = e.target.closest('[data-d]'); padId = e.pointerId; try { pad.setPointerCapture(padId); } catch (_) { } held = b ? +b.dataset.d : padDir(e); e.preventDefault(); });
pad.addEventListener('pointermove', e => { if (e.pointerId === padId) held = padDir(e); });
['pointerup', 'pointercancel'].forEach(n => pad.addEventListener(n, e => { if (e.pointerId === padId) { padId = null; held = null; } }));
pad.addEventListener('contextmenu', e => e.preventDefault());
const KD = { ArrowDown: 0, ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3 };
addEventListener('keydown', e => { if (e.target.tagName === 'TEXTAREA') return; if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') e.target.blur(); return; } if (win === 'mg') mgKey(e); if (e.key in KD) { held = KD[e.key]; e.preventDefault(); } else if (e.key === 'z' || e.key === 'Enter' || e.key === ' ') press('a'); else if (e.key === 'x' || e.key === 'Escape') press('b'); });
addEventListener('keyup', e => { if (e.key in KD && held === KD[e.key]) held = null; });
const ICONS = [...new Set(Object.values(ITEMS).map(i => i.ic).concat(BOTTLE.map(b => 'potion/' + b), ['misc/plant-seed', 'misc/padlock'], MOBS.map(m => 'mob/' + m), Object.values(SLOT.sym).map(v => v[0]).filter(Boolean), GOV.map(o => o.ic), ZGEAR.map(o => o.ic), XGEAR.map(o => o.ic), [DETOX.ic, 'misc/two-coins'], Object.values(ARTS).map(a => a.ic), Object.values(FOODS).map(f => f.ic), DISHES.map(d => d.ic), Object.values(DISHX).map(d => d.ic), Object.values(PLAIN).map(d => d.ic), Object.values(G90).map(o => o.ic)))];
const loadIcon = p => fetch('assets/icons/' + p + '.svg').then(r => r.text()).then(t => { SVG[p] = t.replace('<svg ', '<svg width="256" height="256" '); }).catch(() => { });
load();
Promise.all(ICONS.map(loadIcon).concat(FILES.concat(PLFILES, Object.keys(PEOPLE).concat(Object.keys(KEEP), Object.keys(CAST)).map(k => 'people/' + k)).map(p => new Promise(r => { const i = new Image(); i.onload = () => { IMG[p.replace('objects/', 'objects/')] = i; r(); }; i.onerror = r; i.src = 'assets/' + p + '.png'; })))).then(() => {
  cx.imageSmoothingEnabled = false; hud();
  const q = new URLSearchParams(location.search).get('sc'); if (q && SC[q]) { const e = PLACES[q] ? PLACES[q].enter : [5, 8, 0]; S.scene = q; S.px = e[0]; S.py = e[1]; S.dir = e[2]; }   // 확인용: ?sc=장면
  if (!SC[S.scene]) { S.scene = 'room'; S.px = 5; S.py = 8; }
  if (PLACES[S.scene] && MAPN[PLACES[S.scene].at].gas && !resistOn()) { S.scene = 'shops'; [S.px, S.py, S.dir] = PLACES.shops.enter; }   // 내성 없이 13구역에서 끝난 저장
  requestAnimationFrame(frame);
  const st = new URLSearchParams(location.search).get('st'); if (st && STAND[st]) talk(st, STAND[st], ['(임시 대사) 대화 화면 시안이다. 누르면 다음으로 넘어간다.', '(임시 대사) 두 번째 줄.']);   // 확인용: ?st=사람
  S.known.all = 1; ensureWeek(); if (S.scene === 'casino' && banned()) { S.scene = 'strip'; S.px = 9; S.py = 5; S.dir = 0; } if (S.fail === S.day) { failHome(); settle(); }   // 토벌에 실패하고 창을 안 닫은 채 나갔던 저장
  if (S.scene === 'room' && !S.seen.intro && S.day === 1 && !Object.keys(S.pot).length && !S.seen.wflower) { S.seen.intro = 1; save(); say('공방이다. 솥 앞에서 A를 누르면 달인다. 침대에서 자면 하루가 넘어간다.'); }   // 새 게임을 처음 열었을 때 공방에서 한 번만
});
SFXN.forEach(n => sfxLoad(n).catch(() => { }));   // 효과음은 처음에 한꺼번에 받아 둔다
