// 브라우저 없이 본체를 불러 대사 흐름만 돌려 본다(화면은 가짜)
const f = require('fs'), R = process.argv[2];
const dummy = () => new Proxy(function () { }, { get: (t, k) => k === 'style' || k === 'classList' || k === 'dataset' ? dummy() : k === 'length' ? 0 : k === Symbol.toPrimitive ? () => '' : k === 'width' || k === 'height' ? 16 : dummy(), set: () => true, apply: () => dummy(), construct: () => dummy() });
const g = globalThis;
g.NOWAIT = 1;   // 컷씬의 기다림을 건너뛴다
g.document = dummy(); g.window = g; g.localStorage = { getItem: () => null, setItem() { } }; g.requestAnimationFrame = () => 0; g.Image = function () { return dummy(); };
g.fetch = () => new Promise(() => { }); g.addEventListener = () => { }; g.history = { state: { w: 1 }, pushState() { }, back() { } }; g.location = { search: '' }; g.navigator = {}; g.innerWidth = 412; g.innerHeight = 860; g.devicePixelRatio = 2; g.performance = g.performance || { now: () => 0 }; g.matchMedia = () => ({ matches: false }); g.setTimeout = () => 0; g.clearTimeout = () => { };
const src = ['data', 'dishes', 'tastes', 'mapdata', 'people', 'talk', 'talk2', 'talk3', 'talk4', 'story', 'pl-files', 'places', 'main', 'mini'].map(n => f.readFileSync(R + '/js/' + n + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n');
const test = `
;(() => { const errs = [], seenLines = new Set(); let asks = 0, sts = 0, cures = 0, sps = 0;
  S = fresh(); newDay();
  const ids = Object.keys(PEOPLE), run = tag => { let g = 0; while (win === 'talk' && g++ < 30) { const l = talkS.line; seenLines.add(l); if (!l || l === '…' || /undefined|임시|\\{it\\}/.test(l)) errs.push([tag, String(l)]); if (talkS.ask && !talkS.q.length) { asks++; A.pick(String(ri(talkS.ask.o.length))); } else talkNext(); } if (win) { win = null; talkS = null; } };
  for (let day = 1; day <= 90; day++) {
    S.day = day; S.max = day < 20 ? 30 : day < 40 ? 100 : 500; S.mp = S.max;
    if (day > 30) ids.forEach(id => S.aff[id] = Math.min(affCap(id), (S.aff[id] || 0) + (day > 45 ? 40 : 8)));
    if (day === 35) ids.forEach(id => { S.best[id] = 1; tfOf(id).ring = 1; tfOf(id).hunt = 1; });
    for (const sc of Object.keys(PLACES)) { S.scene = sc;
      for (const p of whoAt(sc, day)) for (let k = 0; k < 3; k++) { if (k === 1 && TALK[p.id]) { if (!zapCheck(p.id)) statHtml(p.id); if (stSeen(p.id)) sts++; } meet(p.id); run(day + ' ' + sc + ' ' + p.id); } }
    const e = encToday(); for (const z in e) { win = null; encounter(+z); run('enc ' + e[z]); }
    genReqs(); S.req.filter(q => q.ty === 'ms').forEach(q => { if (!q.say || /임시/.test(q.say)) errs.push(['req', q.id]); });
    W.pawn('b'); W.pawn('s'); win = null;
    // 상태에 맞는 포션
    ids.forEach(id => { const c = stateNow(id), st = c && TALK[id].st[c]; if (st && st.ans) { const a = st.ans[0], k = a[0] === 'm' ? a[1] + '.1..0' : a[0] + '.1.' + a + '.1'; S.pot = { [k]: 1 }; S.gifted = {}; const b = affOf(id); giveTo(id, k); if (!st.ok.includes(talkS && talkS.line)) errs.push(['cure', id, c, k, talkS && talkS.line]); else cures++; run('cure'); } });
  }
  S.day = 91; S.scene = 'park';
  for (const id of ids) { S.dish = { burnt: 1 }; S.gifted = {}; giveTo(id, 'd:burnt'); run('x ' + id); const T = tasteOf(id); for (const k of [T.best, T.like[0]]) { S.dish = { [k]: 1 }; S.gifted = {}; giveTo(id, 'd:' + k); run('dish ' + id); }
    S.gifted = {}; S.pot = { '2.1..0': 1 }; giveTo(id, '2.1..0'); run('p ' + id); Object.keys(TALK[id].gift.sp || {}).forEach(sk => { for (let r = 0; r < 2; r++) { S.gifted = {}; let k; if (sk !== 'mix' && sk !== 'burnt' && sk[0] === 'c') { k = sk[1] + '.1.' + sk.slice(1) + '.1'; S.pot = { [k]: 1 }; } else if (sk !== 'mix' && sk[0] === 'm') { k = sk[1] + '.1..0'; S.pot = { [k]: 1 }; } else { const dk = sk === 'burnt' || sk === 'mix' ? sk : (DISHES.find(d => d.n === sk.slice(2)) || {}).k; if (!dk) { errs.push(['없는 요리', id, sk]); return; } k = 'd:' + dk; S.dish = { [dk]: 1 }; } S.day = 200 + r; S.stcure = { d: S.day, id: { [id]: 1 } };   /* 그날 상태에 맞는 포션이면 상태 대사가 먼저라, 이 검사에서는 상태를 꺼 둔다 */
    giveTo(id, k); const v = TALK[id].gift.sp[sk], want = v.first ? (r ? v.again : v.first) : v.up ? (v.low || []).concat(v.up, TALK[id].gift.p.map(x => Array.isArray(x) ? x[0] : x)) : v; if (!want.includes(talkS && talkS.line)) errs.push(['sp', id, sk, talkS && talkS.line]); else sps++; run('sp ' + id); } }); S.extra = {}; S.art = { ring: 1 }; giveArt(id, 'ring'); run('ring ' + id); S.extra = {}; S.art = { pin: 1 }; giveArt(id, 'pin'); run('art ' + id); }
  for (const id of Object.keys(KEEP)) for (let d = 91; d < 120; d++) { S.day = d; S.scene = KEEP[id].home[0]; meetKeep(id); run('keep ' + id); if (win) win = null; }
  // 조건 검사: 대사에 적힌 장면·사람이 실제로 있는지
  Object.keys(TALK).forEach(id => ['hi', 'end', 'day'].forEach(key => (TALK[id][key] || []).forEach(L => cnd(L).split(' ').filter(Boolean).forEach(k => {
    if (k[0] === '@' && !(PEOPLE[id].fix === k.slice(1) || (PEOPLE[id].at || []).some(a => a[0] === k.slice(1)))) errs.push(['장면 안 섬', id, k]);
    if (k[0] === '+' && !PEOPLE[k.slice(1)]) errs.push(['없는 사람', id, k]);
    if (!/^(a[12]|b[01]|h\\d+|@\\w+|\\+\\w+|#(best|ring|hate|cure|hunt|req|zap|charm)|\\$(rank[1-5]|fail|res|chip))$/.test(k)) errs.push(['모르는 조건', id, k]); }))));
  // 한 번짜리 말: 칸 이름, 조건, 그리고 마력량과 호감이 다 찼을 때 엔저의 나이만 빼고 전부 열리는지
  Object.keys(TALK).forEach(id => { (TALK[id].info || []).forEach(L => { L[1].split(' ').forEach(c => { if (!['name', 'age', 'org', 'rank', 'abil'].includes(c)) errs.push(['모르는 칸', id, c]); }); });
    const all = new Set((TALK[id].fo || '').split(' ').filter(Boolean)); (TALK[id].info || []).forEach(L => L[1].split(' ').forEach(c => all.add(c)));
    const want = id === 'enjeo' ? ['name', 'org', 'rank', 'abil'] : id === 'theo' ? ['name', 'org', 'age'] : ['name', 'age', 'org', 'rank', 'abil']; want.forEach(c => { if (!all.has(c)) errs.push(['안 열리는 칸', id, c]); });
    const o = S.open[id] || {}; want.forEach(c => { if (!o[c]) errs.push(['90일 뒤에도 닫힌 칸', id, c]); }); if (!/나이|소속/.test(statHtml(id))) errs.push(['상태창', id]); });
  Object.keys(KEEP).forEach(id => { if (/undefined/.test(statHtml(id))) errs.push(['가게 주인 상태창', id]); });
  let total = 0; Object.keys(TALK).forEach(id => { const T = TALK[id]; total += ['first', 'hi', 'end', 'day', 'req', 'thx', 'call', 'won', 'lost', 'enc', 'hand'].reduce((a, k) => a + (T[k] || []).length, 0) + (T.ask || []).length + Object.values(T.gift).reduce((a, v) => a + (Array.isArray(v) ? v.length : Object.values(v).reduce((b, w) => b + (w.first ? w.first.length + w.again.length : w.length), 0)), 0); });
  console.log(JSON.stringify({ n: errs.length, errs: errs.slice(0, 25), asks, sts, cures, sps, said: seenLines.size, total }, null, 1));
})();`;
try { new Function(src + test)(); } catch (e) { console.log('EXC', e.stack.split('\n').slice(0, 6).join('\n')); }
