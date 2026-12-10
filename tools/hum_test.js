// 허밍버드 귀띔 규칙을 브라우저 없이 돌려 본다. node tools/hum_test.js <저장소>   (전부 true 여야 한다)
const f = require('fs'), R = process.argv[2] || '.';
const dummy = () => new Proxy(function () { }, { get: (t, k) => k === 'style' || k === 'classList' || k === 'dataset' ? dummy() : k === 'length' ? 0 : k === Symbol.toPrimitive ? () => '' : k === 'width' || k === 'height' ? 16 : dummy(), set: () => true, apply: () => dummy(), construct: () => dummy() });
const g = globalThis; g.NOWAIT = 1;
g.document = dummy(); g.window = g; g.localStorage = { getItem: () => null, setItem() { } }; g.requestAnimationFrame = () => 0; g.cancelAnimationFrame = () => 0; g.Image = function () { return dummy(); };
g.fetch = () => new Promise(() => { }); g.addEventListener = () => { }; g.history = { state: { w: 1 }, pushState() { }, back() { } }; g.location = { search: '' }; g.navigator = {}; g.innerWidth = 412; g.innerHeight = 860; g.devicePixelRatio = 2; g.performance = g.performance || { now: () => 0 }; g.matchMedia = () => ({ matches: false, addEventListener() { } }); g.setTimeout = () => 0; g.clearTimeout = () => 0; g.setInterval = () => 0; g.Audio = function () { return dummy(); }; g.AudioContext = function () { return dummy(); };
const src = ['data', 'dishes', 'tastes', 'mapdata', 'people', 'talk', 'talk2', 'talk3', 'talk4', 'story', 'pl-files', 'places', 'main', 'mini'].map(n => f.readFileSync(R + '/js/' + n + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n');
const test = `
;(() => { const out = {}; const ids = Object.keys(PEOPLE);
  const base = () => { S = fresh(); newDay(); S.aff = {}; S.best = {}; S.tried = {}; S.ht = {}; };
  base(); out['이름을 아는 사람이 없으면'] = humTip();
  base(); openUp('bore', ''); ['daniel', 'geiz'].forEach(id => openUp(id, 'name')); const seen = {}; for (let i = 0; i < 20; i++) { const t = humTip() || '없음'; seen[t.slice(0, 4)] = (seen[t.slice(0, 4)] || 0) + 1; } out['이름 연 두 사람만, 들은 줄은 다시 안 함'] = JSON.stringify(seen);
  // 종류 비율: 가장 좋아하는 것을 안 준 사람 하나
  let c = { b: 0, l: 0, h: 0 }; for (let i = 0; i < 4000; i++) { base(); openUp('noah', 'name'); const t = humTip(); c['blh'[KTALK.humming.tips.noah.indexOf(t)]]++; } out['안 줬을 때 첫 귀띔 b/l/h'] = JSON.stringify(c);
  c = { b: 0, l: 0, h: 0 }; for (let i = 0; i < 1000; i++) { base(); openUp('noah', 'name'); S.best.noah = 1; const t = humTip(); c['blh'[KTALK.humming.tips.noah.indexOf(t)]]++; } out['가장 좋아하는 것을 준 뒤'] = JSON.stringify(c);
  c = { b: 0, l: 0, h: 0 }; for (let i = 0; i < 1000; i++) { base(); openUp('noah', 'name'); S.aff.noah = 60; const t = humTip(); c['blh'[KTALK.humming.tips.noah.indexOf(t)]]++; } out['호감이 꽉 찼을 때'] = JSON.stringify(c);
  // 관문
  base(); ids.forEach(id => openUp(id, 'name')); S.aff.geiz = 60; S.aff.jaun = 60; const g1 = humTip(), g2 = humTip(), g3 = humTip(); out['60 관문 둘이 먼저, 그 뒤는 여느 귀띔'] = [g1, g2].every(t => Object.values(KTALK.humming.gate).includes(t)) && g1 !== g2 && !Object.values(KTALK.humming.gate).includes(g3);
  // 가중: 호감이 가장 높은·낮은 사람
  const cnt2 = {}; for (let i = 0; i < 14000; i++) { base(); ids.forEach((id, k) => { openUp(id, 'name'); S.aff[id] = 10 + k; }); S.aff[ids[0]] = 0; S.aff[ids[13]] = 50; S.best = {}; const t = humTip(); const id = ids.find(x => KTALK.humming.tips[x].includes(t)); cnt2[id] = (cnt2[id] || 0) + 1; }
  out['가중(맨 앞이 가장 낮음, 맨 뒤가 가장 높음)'] = ids.map(id => Math.round(cnt2[id] / 14) / 10 + '%').join(' ');
  base(); ids.forEach(id => openUp(id, 'name')); let n = 0; while (humTip() !== null && n < 200) n++; out['다 떨어질 때까지 들은 수'] = n;
  { ensureWeek(); const h = S.wk.hum, k = h.c ? '0.4.' + h.c + '.4' : h.d + '.4'; S.pot[k] = 1; const g0 = S.gold; humGive(); out['귀띔이 없으면 골드를 한 번 더(' + h.g + ')'] = S.gold - g0 === h.g * 2 && talkS.q.concat(talkS.line).join('').includes('들어온 정보가 없네') || [S.gold - g0, h.g, talkS.line]; }
  base(); S.flag = {}; S.aff = { bore: 30, juhwan: 30, daniel: 30, noah: 30 }; openUp('daniel', 'name'); { const got = [humTip(), humTip(), humTip(), humTip()], L = Object.values(KTALK.humming.s30); out['30 조건 귀띔: 연보레·방주환은 이름 없이도, 노아는 없음'] = got.filter(t => L.includes(t)).length === 3 && !L.includes(got[3]) && got.includes(KTALK.humming.s30.bore); }
  base(); S.flag = {}; S.day = 6; S.scene = 'tavern'; const z0 = SCOND.zen30(); overTalk = true; meetKeep('humming'); const o1 = win === 'talk' && KTALK.humming.ask.concat(KTALK.humming.next).some(t => (talkS.line || '').includes(t.slice(0, 5))) || win; talkS = null; win = null;
  overTalk = false; meetKeep('humming'); const zl = talkS && talkS.line; out['토요일 카운터 안쪽: 젠 얘기를 반드시 하고 젠 30이 열린다'] = !z0 && zl === KTALK.humming.about.zen && SCOND.zen30() || [z0, zl, hereWith('humming')]; talkS = null; win = null;
  S.day = 4; S.cab = null; overTalk = false; meetKeep('humming'); out['목요일 카운터 안쪽: 여느 대사'] = KTALK.humming.back.concat(KTALK.humming.rest).includes(talkS.line) || talkS.line; talkS = null; win = null;
  S.day = 3; out['수요일 스탠딩'] = standOn('humming') + ' / 다른 날 ' + (S.day = 4, standOn('humming')) + ' / 박다니엘 ' + standOn('daniel');
  console.log(JSON.stringify(out, null, 1)); })();`;
new Function(src + test)();
