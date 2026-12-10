// 규칙형 60 보상 다섯(가이츠·연보레·테오도르·노아·소시아)을 브라우저 없이 돌려 본다. node tools/rw_test.js <저장소>   (전부 true 여야 한다)
const f = require('fs'), R = process.argv[2] || '.';
const dummy = () => new Proxy(function () { }, { get: (t, k) => k === 'style' || k === 'classList' || k === 'dataset' ? dummy() : k === 'length' ? 0 : k === Symbol.toPrimitive ? () => '' : k === 'width' || k === 'height' ? 16 : dummy(), set: () => true, apply: () => dummy(), construct: () => dummy() });
const g = globalThis; g.NOWAIT = 1;
g.document = dummy(); g.window = g; g.localStorage = { getItem: () => null, setItem() { } }; g.requestAnimationFrame = () => 0; g.cancelAnimationFrame = () => 0; g.Image = function () { return dummy(); };
g.fetch = () => new Promise(() => { }); g.addEventListener = () => { }; g.history = { state: { w: 1 }, pushState() { }, back() { } }; g.location = { search: '' }; g.navigator = {}; g.innerWidth = 412; g.innerHeight = 860; g.devicePixelRatio = 2; g.performance = g.performance || { now: () => 0 }; g.matchMedia = () => ({ matches: false, addEventListener() { } }); g.setTimeout = () => 0; g.clearTimeout = () => 0; g.setInterval = () => 0; g.Audio = function () { return dummy(); }; g.AudioContext = function () { return dummy(); };
const src = ['data', 'dishes', 'tastes', 'mapdata', 'people', 'talk', 'talk2', 'talk3', 'talk4', 'story', 'pl-files', 'places', 'main', 'mini'].map(n => f.readFileSync(R + '/js/' + n + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n');
const test = `
;(() => { const out = {}, rnd = Math.random, on = ids => { S.story = {}; ids.forEach(id => S.story[id] = { 60: 1 }); };
  const base = ids => { S = fresh(); newDay(); S.day = 9; S.cp = 500; S.max = 500; S.mp = 500; on(ids); };
  // 토벌에 일부러 진다
  const lose = ids => { base(ids); let z = null; for (let d = 9; d < 60 && z === null; d++) { S.day = d; const H = huntsToday(); z = Object.keys(H).find(k => !H[k].sea); if (z === undefined) z = null; }
    const o = huntsToday()[z], k = '0.' + HUNT[o.col].tier + '..0'; S.pot = { [k]: 2 }; huntS = { z: +z, pot: [k, null], comp: null }; Math.random = () => 1; hunt(); Math.random = rnd;
    return { fail: S.fail === S.day, open: huntOpen(+z), pot: S.pot[k] || 0, hfail: cnt('hfail') }; };
  const a = lose([]), b = lose(['geiz']), c = lose(['bore']), d = lose(['geiz', 'bore']);
  out['보상 없음: 하루가 끝나고 균열이 닫히고 포션이 한 병 줄어든다'] = a.fail && !a.open && a.pot === 1;
  out['가이츠: 하루가 안 끝나고 그 균열에 다시 들어갈 수 있다'] = !b.fail && b.open && b.pot === 1;
  out['연보레: 넣은 포션이 그대로 남는다(하루는 끝난다)'] = c.fail && c.pot === 2;
  out['가이츠+연보레: 둘 다 듣는다'] = !d.fail && d.open && d.pot === 2;
  // 수련
  const tr = (ids, k, gr) => { base(ids); S.cp = 10; S.max = 50; S.mp = 50; MG = { k, g: k === 'body' ? 'bag' : 'seq', e: 1, done: 0 }; const b0 = S[TRAIN[k].stat]; mgEnd(gr); return r1(S[TRAIN[k].stat] - b0); };
  out['테오도르 없음: 신체 어중간은 절반'] = tr([], 'body', .5) === .5;
  out['테오도르: 신체 어중간이 잘함만큼'] = tr(['theo'], 'body', .5) === 1;
  out['테오도르: 신체 망침은 그대로 0'] = tr(['theo'], 'body', 0) === 0;
  out['테오도르: 마력 수련 어중간은 그대로 절반'] = tr(['theo'], 'mana', .5) === .5;
  // 마켓
  base([]); const o = { k: '0.1..0', g: Math.round(lval('0.1..0') * 1.6) }, p0 = prob(o); on(['noah']); const p1 = prob(o);
  out['노아: 팔릴 확률 1.25배 (' + Math.round(p0 * 100) + '% → ' + Math.round(p1 * 100) + '%)'] = Math.abs(p1 / p0 - 1.25) < .001;
  on([]); const o2 = { k: '0.1..0', g: 1 }; out['노아: 위쪽 한도 97%는 그대로'] = prob(o2) === .97 && (on(['noah']), prob(o2) === .97);
  // 관리청 납품
  const gov = ids => { base(ids); genReqs(); const i = S.req.findIndex(q => q.ty === 'gov'), q = S.req[i]; S.pot = {}; for (let t = 1; t <= 4; t++) for (let m = 0; m < 6; m++) S.pot[m + '.' + t + '..0'] = 1; const r0 = S.rate || 0, want = q.rate; A.req(String(i)); return [(S.rate || 0) - r0, want]; };
  const g0 = gov([]), g1 = gov(['sosia']);
  out['소시아 없음: 납품 레이트 그대로 (' + g0[0] + ')'] = g0[0] === g0[1];
  out['소시아: 납품 레이트 1.5배 (' + g1[1] + ' → ' + g1[0] + ')'] = g1[0] === Math.round(g1[1] * 1.5);
  console.log(JSON.stringify(out, null, 1)); })();`;
new Function(src + test)();
