// 얼리 골드 개편(2026-12-12) 검사: 게임 흐름, 배당, 투시·행운, 퇴장, 환수(몬테카를로). 쓰기: node tools/casino_test.js .
const f = require('fs'), R = process.argv[2] || '.';
const dummy = () => new Proxy(function () { }, { get: (t, k) => k === 'style' || k === 'classList' || k === 'dataset' ? dummy() : k === 'length' ? 0 : k === Symbol.toPrimitive ? () => '' : k === 'width' || k === 'height' ? 0 : dummy(), set: () => true, apply: () => dummy(), construct: () => dummy() });
const g = globalThis;
g.NOWAIT = 1;
g.document = dummy(); g.window = g; g.localStorage = { getItem: () => null, setItem() { } }; g.requestAnimationFrame = () => 0; g.Image = function () { return dummy(); };
g.fetch = () => new Promise(() => { }); g.addEventListener = () => { }; g.history = { state: { w: 1 }, pushState() { }, back() { } }; g.location = { search: '' }; g.navigator = {}; g.innerWidth = 412; g.innerHeight = 860; g.performance = g.performance || { now: () => 0 };
g.setTimeout = fn => { fn(); return 0; }; g.setInterval = () => 0; g.clearInterval = () => { }; g.clearTimeout = () => { };
const src = ['data', 'dishes', 'tastes', 'mapdata', 'people', 'talk', 'talk2', 'talk3', 'talk4', 'story', 'pl-files', 'places', 'main', 'mini'].map(n => f.readFileSync(R + '/js/' + n + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n;');
const test = `
;(() => { const bad = []; const ok = (c, t) => { if (!c) bad.push(t); }; say = () => { }; save = () => { }; hud = () => { }; let lastHtml = ''; const open0 = open; open = (n, h, s) => { lastHtml = h; return open0(n, h, s); };
  S = fresh(); newDay(); S.scene = 'casino'; betV = 10; const R0 = Math.random; let q = []; const fix = (...a) => { q = a; Math.random = () => q.length ? q.shift() : R0(); }, free = () => { q = []; Math.random = R0; };
  const C = r => [r, 0];
  // 블랙잭: 비기면 환급, 21은 2배, 다음 장은 미리 엎어 둔다
  S.chip = 100; BJA.deal(); S.bj = { bet: 10, p: [C(10), C(8)], d: [C(10), C(8)], nx: C(5), st: 'play' }; BJA.stand(); ok(S.bj.res === 'push' && S.bj.pay === 10, '블랙잭 비김 ' + S.bj.res);
  S.bj = { bet: 10, p: [C(5), C(6)], d: [C(10), C(7)], nx: C(10), st: 'play' }; BJA.hit(); ok(S.bj.res === 'bj' && S.bj.pay === 20, '다음 장을 받는다 · 21은 2배 ' + S.bj.res + S.bj.pay);
  S.bj = { bet: 10, p: [C(10), C(9)], d: [C(10), C(6)], nx: C(5), st: 'play' }; BJA.stand(); ok(S.bj.d.length === 3 && S.bj.d[2][0] === 5 && S.bj.res === 'lose', '멈추면 딜러가 그 장을 받는다');
  S.bj = { bet: 10, p: [C(10), C(9)], d: [C(10), C(6)], nx: C(5), st: 'play' }; S.see = 0; W.bj(); ok(!/card see/.test(lastHtml), '평소엔 안 비친다'); S.see = S.day; W.bj(); ok((lastHtml.match(/card see/g) || []).length === 2, '투시: 엎은 패와 다음 장'); S.see = 0; S.bj.st = 'done';
  // 카지노 워
  S.chip = 100; S.war = { bet: 10, p: C(9), d: C(4), st: 'play' }; WARA.go(); ok(S.war.res === 'win' && S.chip === 120, '워 승 ' + S.chip);
  S.chip = 100; S.war = { bet: 10, p: C(1), d: C(13), st: 'play' }; WARA.go(); ok(S.war.res === 'win', 'A가 가장 높다');
  S.chip = 100; S.war = { bet: 10, p: C(7), d: C(7), st: 'play' }; WARA.go(); ok(S.war.res === 'lose' && S.chip === 100, '같으면 진다');
  S.chip = 100; S.war = { bet: 10, p: C(7), d: C(7), st: 'play' }; WARA.tie(); ok(S.war.res === 'tie' && S.chip === 150, '무승부 6배 ' + S.chip);
  S.chip = 100; S.war = { bet: 10, p: C(9), d: C(7), st: 'play' }; WARA.tie(); ok(S.war.res === 'win' && S.chip === 110, '무승부를 걸고 이기면 본 판만 ' + S.chip);
  S.chip = 100; S.war = { bet: 10, p: C(2), d: C(7), st: 'play' }; WARA.fold(); ok(S.chip === 104, '포기 40% ' + S.chip);
  S.jp = null; S.ban = 0; for (let i = 0; i < 9; i++) { S.war = { bet: 10, p: C(9), d: C(4), st: 'play' }; WARA.go(); S.war = { bet: 10, p: C(2), d: C(4), st: 'play' }; WARA.fold(); } ok(!banned(), '아홉 판'); S.war = { bet: 10, p: C(9), d: C(4), st: 'play' }; WARA.go(); ok(banned(), '포기를 끼워도 열 판 연승이면 퇴장'); S.ban = 0; S.jp = null; win = null; talkS = null; S.scene = 'casino';
  // 골드 빙고
  const gb = (g, t, f) => { S.chip = 100; S.gb = { bet: 10, g, t, f: [], st: 'play' }; f.forEach(i => GBA.flip(i)); return S.gb; };
  let g = gb(9, [1, 2, 3, 5, 8], [0, 1, 2, 3]); ok(g.res === 'line' && S.chip === 115, '빙고 1.5배 ' + g.res + S.chip);
  g = gb(2, [1, 2, 3, 5, 8], [0, 1, 2, 3]); ok(g.res === 'both' && S.chip === 125, '골드 빙고 2.5배');
  g = gb(5, [1, 2, 3, 5, 8], [0, 1, 2, 3]); ok(g.res === 'line', '줄 밖의 골드 넘버는 빙고만');
  g = gb(8, [1, 2, 4, 5, 8], [0, 1, 2, 4]); ok(g.res === 'gold' && S.chip === 110, '골드 넘버만 본전 ' + g.res);
  g = gb(9, [1, 2, 4, 5, 8], [0, 1, 2, 3]); ok(g.res === 'none' && S.chip === 100, '꽝');
  S.gb = { bet: 10, g: 1, t: [1, 2, 3, 5, 8], f: [0], st: 'play' }; S.see = S.day; W.gbingo(); ok((lastHtml.match(/card see/g) || []).length === 4, '투시: 엎은 네 장'); S.see = 0; W.gbingo(); ok(!/card see/.test(lastHtml), '평소'); S.gb.st = 'done'; S.jp = null; S.ban = 0;
  // 셧 더 박스
  S.chip = 100; SBA.deal(); ok(S.chip === 90 && BLINES.every(l => l.reduce((a, i) => a + S.sb.n[i], 0) === 15), '마방진 판');
  S.sb.n = SHUT.sq.slice(); fix(0, 5 / 6); SBA.roll(); ok(S.sb.roll[0] + S.sb.roll[1] === 7 && S.sb.need, '굴림 7'); SBA.pick(1); SBA.cover(); ok(S.sb.m[1] === 1 && !S.sb.need, '7을 덮는다');
  fix(1 / 6, 5 / 6); SBA.roll(); SBA.pick(0); SBA.pick(2); SBA.cover(); ok(S.sb.st === 'done' && S.sb.pay === 22 && S.chip === 112, '2·7·6 한 줄 2.2배 ' + S.chip); free();
  // 룰렛
  S.chip = 100; rlBet = { t: 'odd', n: 0 }; fix(7.5 / 13); rlSpin(); ok(rlS.last.r === 7 && S.chip === 110, '홀 ' + S.chip); fix(.01); rlSpin(); ok(rlS.last.r === 0 && S.chip === 105, '0이면 절반'); rlBet = { t: 'n', n: 4 }; fix(4.5 / 13); rlSpin(); ok(S.chip === 215, '숫자 12배 ' + S.chip); free(); S.jp = null; S.ban = 0;
  // 환수(몬테카를로)
  W.roul = W.shut = W.gbingo = W.war = () => { }; sfx = () => { }; sfxTicks = () => { }; rlDraw = () => { }; const memo = {}, wn = t => memo[t.n.join('') + t.m.join('')] ??= (() => { let w = 0; for (let x = 1; x <= 6; x++) for (let y = 1; y <= 6; y++) if (sbWins(t, x + y)) w++; return w; })();
  const mc = (n, f) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const [st, pay] = f(); a += st; b += pay; } return b / a; };
  const near = (v, lo, hi, t) => ok(v > lo && v < hi, t + ' ' + (v * 100).toFixed(1));
  const lv = l => { S.lure = l ? { d: S.day, lv: l } : null; };
  [[0, .94, .98], [2, 1.03, 1.07], [3, 1.08, 1.12], [4, 1.17, 1.23]].forEach(([l, lo, hi]) => { lv(l);
    near(mc(400000, () => [1, slotRoll().mul]), lo, hi, '슬롯 행운 ' + l);
    rlBet = { t: 'odd', n: 0 }; near(mc(60000, () => { S.chip = 1000; rlS.busy = 0; rlSpin(); return [10, S.chip - 990]; }), lo, hi, '홀짝 행운 ' + l);
    rlBet = { t: 'n', n: 5 }; near(mc(120000, () => { S.chip = 1000; rlS.busy = 0; S.ban = 0; S.jp = null; rlSpin(); return [10, S.chip - 990]; }), lo - .02, hi + .02, '숫자 행운 ' + l);
    near(mc(30000, () => { S.chip = 1000; S.sb = null; SBA.deal(); SBA.roll(); let b = sbSets(S.sb, S.sb.roll[0] + S.sb.roll[1]), best = null, bw = -1;
      b.forEach(s => { const m = S.sb.m.slice(); s.forEach(i => m[i] = 1); const w = wn({ n: S.sb.n, m }); if (w > bw) { bw = w; best = s; } });
      if (best) { best.forEach(i => SBA.pick(i)); SBA.cover(); } SBA.roll(); if (S.sb.st === 'play' && S.sb.need) { const s = sbSets(S.sb, S.sb.roll[0] + S.sb.roll[1]).find(s => { const m = S.sb.m.slice(); s.forEach(i => m[i] = 1); return bgLine(m); }) || sbSets(S.sb, S.sb.roll[0] + S.sb.roll[1])[0]; s.forEach(i => SBA.pick(i)); SBA.cover(); }
      return [10, S.chip - 990]; }), lo - .02, hi + .02, '셧 더 박스 행운 ' + l); });
  lv(0);
  near(mc(100000, () => { S.chip = 1000; S.gb = null; GBA.deal(); [0, 1, 2, 3].forEach(i => GBA.flip(i)); S.ban = 0; S.jp = null; return [10, S.chip - 990]; }), .95, 1, '골드 빙고 평소');
  near(mc(100000, () => { S.chip = 1000; S.gb = null; GBA.deal(); const g = S.gb; let best = [0, 1, 2, 3], bv = -1; for (let o = 0; o < 5; o++) { const f = [0, 1, 2, 3, 4].filter(i => i !== o), cov = f.map(i => g.t[i]); const ls = BLINES.filter(l => l.every(i => cov.includes(i + 1))); const v = ls.some(l => l.includes(g.g - 1)) ? 2.5 : ls.length ? 1.5 : cov.includes(g.g) ? 1 : 0; if (v > bv) { bv = v; best = f; } } best.forEach(i => GBA.flip(i)); S.ban = 0; S.jp = null; return [10, S.chip - 990]; }), 1.56, 1.62, '골드 빙고 투시');
  const warPlay = see => () => { S.chip = 1000; S.war = null; WARA.deal(); const h = S.war, p = warV(h.p), d = warV(h.d); let st = 10; if (see) { if (p > d) WARA.go(); else if (p === d) { WARA.tie(); st = 20; } else WARA.fold(); } else (p - 2) / 13 * 2 > .4 ? WARA.go() : WARA.fold(); S.ban = 0; S.jp = null; return [10, S.chip - 990]; };
  near(mc(100000, warPlay(0)), .96, 1, '카지노 워 평소'); near(mc(100000, warPlay(1)), 1.44, 1.54, '카지노 워 투시');
  console.log(bad.length ? 'FAIL\\n' + bad.join('\\n') : 'ok');
})();
`;
(0, eval)(src + test);
