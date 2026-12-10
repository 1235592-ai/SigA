// 호감 120 보상 넷(박다니엘·가이츠·소시아·허자운)을 브라우저 없이 돌려 본다. node tools/rw120_test.js <저장소>   (전부 true 여야 한다)
const f = require('fs'), R = process.argv[2] || '.';
const dummy = () => new Proxy(function () { }, { get: (t, k) => k === 'style' || k === 'classList' || k === 'dataset' ? dummy() : k === 'length' ? 0 : k === Symbol.toPrimitive ? () => '' : k === 'width' || k === 'height' ? 16 : dummy(), set: () => true, apply: () => dummy(), construct: () => dummy() });
const g = globalThis; g.NOWAIT = 1;
g.document = dummy(); g.window = g; g.localStorage = { getItem: () => null, setItem() { } }; g.requestAnimationFrame = () => 0; g.cancelAnimationFrame = () => 0; g.Image = function () { return dummy(); };
g.fetch = () => new Promise(() => { }); g.addEventListener = () => { }; g.history = { state: { w: 1 }, pushState() { }, back() { } }; g.location = { search: '' }; g.navigator = {}; g.innerWidth = 412; g.innerHeight = 860; g.devicePixelRatio = 2; g.performance = g.performance || { now: () => 0 }; g.matchMedia = () => ({ matches: false, addEventListener() { } }); g.setTimeout = () => 0; g.clearTimeout = () => 0; g.setInterval = () => 0; g.Audio = function () { return dummy(); }; g.AudioContext = function () { return dummy(); };
const src = ['data', 'dishes', 'tastes', 'mapdata', 'people', 'talk', 'talk2', 'talk3', 'talk4', 'story', 'pl-files', 'places', 'main', 'mini'].map(n => f.readFileSync(R + '/js/' + n + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n');
const test = `
;(() => { const out = {}, rnd = Math.random;
  const base = (ids, day) => { S = fresh(); newDay(); S.day = day || 30; S.max = 100; S.mp = 100; S.story = {}; ids.forEach(id => S.story[id] = { 30: 1, 60: 1, 90: 1, 120: 20 }); S.aff = {}; ids.forEach(id => S.aff[id] = 120); S.g90 = { daniel: 1, geiz: 1, sosia: 1, jaun: 1 }; talkS = null; win = null; };
  // 가이츠
  const tr = (ids, k, gr, sw) => { base(ids); S.max = S.mp = 30; if (sw) S.sw = { k: sw, d: S.day }; MG = { k, g: k === 'body' ? 'bag' : 'seq', e: 1, done: 0 }; const b0 = S[TRAIN[k].stat]; mgEnd(gr); return r1(S[TRAIN[k].stat] - b0); };
  out['가이츠: 마력 수련 어중간이 잘함만큼'] = tr(['geiz'], 'mana', .5) === 1;
  out['가이츠: 신체 어중간은 테오도르 없이는 절반'] = tr(['geiz'], 'body', .5) === .5;
  out['가이츠: 망침이 어중간으로(신체·마력), 더 오르지 않는다'] = tr(['geiz'], 'body', 0) === .5 && tr(['geiz'], 'mana', 0) === .5 && tr(['geiz', 'theo'], 'body', 0) === .5;
  base(['geiz'], 20); MG = { k: 'mana', g: 'seq', e: 1, done: 0 }; const m0 = S.max; mgEnd(0); out['가이츠: 120을 본 날에는 아직 안 듣는다'] = S.max === m0;
  // 수련 계단, 극, 90 장비 (2026-12-10)
  const tg = v => { base([]); S.cp = v; MG = { k: 'body', g: 'bag', e: 1, done: 0 }; mgEnd(1); return r1(S.cp - v); };
  out['수련: 59까지 1, 60에 1.5, 90에 2, 150에 3'] = tg(0) === 1 && tg(59) === 1 && tg(60) === 1.5 && tg(90) === 2 && tg(150) === 3;
  base([]); S.story = { daniel: { 90: S.day } }; S.g90 = {}; S.scene = 'park'; S.met.daniel = 1; meet('daniel'); const g0 = !(S.gear && S.gear.g90tag);
  talkS = null; win = null; S.day++; meet('daniel'); const g1 = S.gear && S.gear.g90tag === 1 && talkS && talkS.q.length + 1 >= 2; talkS = null; win = null; meet('daniel'); const g2 = S.gear.g90tag === 1;
  const c0 = S.cp; A.gearuse('g90tag'); out['90 장비: 본 날은 안 주고, 다음 날 처음 걸면 한 번만 준다. 쓰면 전투력 +30'] = g0 && g1 && g2 && r1(S.cp - c0) === 30 && !S.gear.g90tag;
  out['90 장비: 넷 다 장비로 찾아진다'] = Object.values(G90).every(o => GEAR(o.k) === o && o.say.length === 2);
  // 햄치즈
  out['햄치즈: 수련 1.5배'] = tr([], 'body', 1, 'ham') === 1.5 && tr([], 'mana', 1, 'jam') === 1;
  // 연어
  base([]); S.sw = { k: 'salmon', d: S.day }; out['연어: 마력 통 +20% (100 → ' + cap() + ')'] = cap() === 120 && S.max === 100; S.day += 6; const c6 = cap(); S.day += 1; out['연어: 이레째까지 가고 여드레째에 끝난다'] = c6 === 120 && cap() === 100;
  base([]); S.max = 30; S.sw = { k: 'salmon', d: S.day }; out['연어: 적어도 10'] = cap() === 40;
  // 딸기잼
  base([]); S.seed = { wflower: 5 }; sow(0, 'wflower'); S.sw = { k: 'jam', d: S.day }; sow(1, 'wflower'); out['딸기잼: 먹은 뒤 심은 것만 하루 덜 걸린다 (' + need(S.plots[0]) + ' / ' + need(S.plots[1]) + ')'] = need(S.plots[0]) === days('wflower') && need(S.plots[1]) === days('wflower') - 1;
  // 박다니엘: 일요일 공원
  base(['daniel'], 28); S.scene = 'park'; S.met.daniel = 1; openUp('daniel', 'name'); meet('daniel'); const a1 = !!(talkS && talkS.sw); A.sw('ham'); const a2 = S.sw && S.sw.k === 'ham' && S.swd === 28; talkNext(); meet('daniel'); const a3 = !(talkS && talkS.sw) && S.met.daniel === 28;
  out['박다니엘: 일요일 공원에서 샌드위치부터 고르고, 다시 걸면 여느 대화'] = a1 && a2 && a3;
  base(['daniel'], 27); S.scene = 'park'; S.met.daniel = 1; meet('daniel'); out['박다니엘: 다른 요일에는 안 뜬다'] = !(talkS && talkS.sw);
  // 허자운
  base([]); const s0 = chipSell(); base(['jaun']); out['허자운: 칩 되바꾸는 값 ' + s0 + ' → ' + chipSell()] = s0 === 20 && chipSell() === 10;
  // 소시아: 400주
  let bad = [], n = 0, seen = {}, scs = {};
  for (let w = 3; w < 403; w++) { base(['sosia'], w * 7 + 1); S.rs = 1 + w % 5; const z = dzToday(); if (!z) { bad.push('없음 ' + w); continue; } n++; seen[z.as] = 1; scs[z.sc] = 1;
    const all = {}; Object.keys(PLACES).forEach(k => whoAt(k, S.day).forEach(p => all[p.id] = 1));
    if (all[z.as]) bad.push('나온 사람 ' + z.as); if (PLACES[z.sc].at === 13) bad.push('13구역'); if (whoAt(z.sc, S.day).some(p => p.id !== 'sosia' && p.x === z.x && p.y === z.y)) bad.push('겹침');
    const cnt2 = Object.keys(PLACES).reduce((a, k) => a + whoNow(k).filter(p => p.id === 'sosia').length, 0); if (cnt2 !== 1) bad.push('소시아 ' + cnt2 + '명'); if (!z.line) bad.push('대사 없음'); }
  out['소시아: 월요일 ' + n + '번, 변장 ' + Object.keys(seen).length + '명, 장소 ' + Object.keys(scs).length + '곳, 어긋남 ' + bad.length] = n === 400 && !bad.length; if (bad.length) out.bad = bad.slice(0, 8);
  base(['sosia'], 30); out['소시아: 월요일이 아니면 없다'] = dzToday() === null;
  base(['sosia'], 29); { const z = dzToday(); S.scene = z.sc; meet('sosia'); const t1 = talkS && talkS.name && talkS.line === z.line && !talkS.menu; talkS = null; win = null; const i0 = Object.keys(S.inv).length; dzFound();
    const got = ['flamefruit', 'floatstone', 'venompearl'].filter(k => S.inv[k]).length; out['소시아: 한 마디만 하고, 상태창으로 찾으면 묵린만 재료 하나'] = !!t1 && got === 1 && S.dzf === 29 && !dzOn() && whoNow(z.sc).some(p => p.id === 'sosia' && !p.as); }
  // 알림
  base(['geiz', 'jaun'], 30); go('gym', 5, 9, 0); const n1 = talkS && talkS.who === 'munhyuk'; talkS = null; win = null; go('gym', 5, 9, 0); const n2 = !talkS; go('casino', 5, 9, 0); const n3 = talkS && talkS.who === 'bernard';
  out['주문혁·베르나르: 처음 들어갈 때 한 번만 말한다'] = !!n1 && n2 && !!n3;
  console.log(JSON.stringify(out, null, 1)); })();`;
new Function(src + test)();
