// 포션 개편(2026-12-11) 검사: 솥 판정, 마시기, 밭에 뿌리기, 결실, 웃돈, 개안, 회상, 퇴장. 쓰기: node tools/potion_test.js .
const f = require('fs'), R = process.argv[2] || '.';
const dummy = () => new Proxy(function () { }, { get: (t, k) => k === 'style' || k === 'classList' || k === 'dataset' ? dummy() : k === 'length' ? 0 : k === Symbol.toPrimitive ? () => '' : k === 'width' || k === 'height' ? 0 : dummy(), set: () => true, apply: () => dummy(), construct: () => dummy() });
const g = globalThis;
g.NOWAIT = 1;
g.document = dummy(); g.window = g; g.localStorage = { getItem: () => null, setItem() { } }; g.requestAnimationFrame = () => 0; g.Image = function () { return dummy(); };
g.fetch = () => new Promise(() => { }); g.addEventListener = () => { }; g.history = { state: { w: 1 }, pushState() { }, back() { } }; g.location = { search: '' }; g.navigator = {}; g.innerWidth = 412; g.innerHeight = 860; g.performance = g.performance || { now: () => 0 };
g.setTimeout = fn => { fn(); return 0; }; g.setInterval = () => 0; g.clearInterval = () => { }; g.clearTimeout = () => { };
const src = ['data', 'dishes', 'tastes', 'mapdata', 'people', 'talk', 'talk2', 'talk3', 'talk4', 'story', 'pl-files', 'places', 'main', 'mini'].map(n => f.readFileSync(R + '/js/' + n + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n;');
const test = `
;(() => { const bad = []; const ok = (c, t) => { if (!c) bad.push(t); }; let last = ''; const say0 = say; say = t => { last = t; };
  S = fresh(); newDay(); S.sk = 0; S.max = 100; S.mp = 100;
  // 솥: 순수한 값으로 판정만 본다
  const fake = v => { ITEMS.__t = { n: 't', d: 0, v }; const r = mix(['__t'], 1); delete ITEMS.__t; return r; };
  let r = fake([0, 17.7, 5.9, 0, 0, 0]); ok(!r.c && r.m === 1 && r.t === 4, '바람 17.7 + 물 5.9 는 바람 최상급 단독 ' + JSON.stringify(r));
  r = fake([0, 10, 6, 0, 0, 0]); ok(r.c === '12' && r.ct === 2, '바람 10 + 물 6 은 마력 회복 중급');
  r = fake([18, 0, 17, 0, 6.5, 0]); ok(r.c === '02' && r.ct === 4, '대지가 조금 섞여도 개안 ' + r.c + r.ct);
  r = fake([12, 0, 11, 0, 10, 0]); ok(r.c === '024' && r.ct === 3, '삼각 단련 상급');
  r = fake([5, 0, 5, 0, 5, 0]); ok(r.c !== '024', '삼각은 하급이 없다 ' + r.c);
  // 마시기
  const dr = (c, ct) => { const k = pk({ m: +c[0], t: ct, c, ct }); S.pot = { [k]: 1 }; drink(k); return last; };
  S.mp = 10; dr('12', 4); ok(S.mp === 70, '마력 회복 최상급: 60 과 통의 절반 가운데 큰 쪽 ' + S.mp); S.max = 400; S.mp = 0; dr('12', 4); ok(S.mp === 200, '통이 크면 절반 ' + S.mp); S.max = 100;
  ok(/힘이 솟는다/.test(dr('01', 2)) && zealNow() === 2, '투지');
  S.mp = 50; ok(/입안에서 터졌다. 마력 −5/.test(dr('05', 1)) && hairNow() >= 1 && hairNow() <= 5 && S.mp === 45, '폭발 머리'); { const h = hairNow(); dr('05', 1); ok(hairNow() !== h, '또 마시면 다른 머리'); }
  ok(/별 효과가 없다/.test(dr('04', 3)) && !seeOn(), '투시 상급은 안 듣는다'); ok(/가려진 것들이 보인다/.test(dr('04', 4)) && seeOn(), '투시 최상급');
  { const a = [S.cp, S.max, S.sk]; const t = dr('024', 2); ok(S.cp === a[0] + 2 && S.max === a[1] + 2 && S.sk === a[2] + 2 && /온몸에 힘이 차오른다. 전투력 \\+2/.test(t), '단련 ' + t); }
  ok(/어쩐지 운이 좋을 것 같다/.test(dr('135', 3)) && luckNow() === 3, '행운');
  { const c = S.cp; const t = dr('03', 4); ok(/몸 깊은 곳에서 힘이 솟는다. 전투력 \\+/.test(t) && S.cp > c, '극 ' + t); }
  dr('23', 1); { const k = pk({ m: 2, t: 1, c: '23', ct: 1 }); S.pot = { [k]: 1 }; drink(k); ok(S.pot[k] === 1 && /별 효과가 없다/.test(last), '아는 생장은 마셔도 안 준다'); }
  // 밭
  const pot = (c, ct) => { const k = pk({ m: +c[0], t: ct, c, ct }); S.pot = { [k]: 1 }; return k; }, pl = S.plots[0];
  pl.id = 'fberry'; pl.st = 0; pl.lv = 0; spray(0, pk({ m: 3, t: 4, c: null, ct: 0 })); ok(pl.st === 0, '식물 단독은 밭에 안 듣는다');
  spray(0, pot('23', 1)); ok(pl.st === 1, '생장 하급 하루치'); pl.st = 0; spray(0, pot('23', 2)); ok(ripe(pl), '생장 중급 바로');
  const deep = Object.keys(ITEMS).find(x => ITEMS[x].k === 'd'); pl.id = deep; pl.st = 0; spray(0, pot('23', 1)); ok(pl.st === 0 && /더 센 것/.test(last), '진한 것에 하급'); spray(0, pot('23', 2)); ok(pl.st === 1, '진한 것에 중급');
  S.known['34'] = 1; ok(!plotFx(pp(pot('34', 1)), pl).length, '지력은 심긴 칸에 안 뜬다'); pl.id = null; spray(0, pot('34', 1)); ok(pl.lv === 1, '지력은 빈 칸에');
  pl.id = 'fberry'; pl.st = 1; spray(0, pot('35', 1)); ok(pl.id !== 'fberry' && ITEMS[pl.id].k === 'b' && ITEMS[pl.id].d !== 0 && pl.st === 1, '변이 ' + last);
  pl.id = deep; pl.st = 0; spray(0, pot('35', 2)); ok(pl.id === deep && /더 센 것/.test(last), '변이 중급은 진한 것에 안 듣는다'); spray(0, pot('35', 3)); ok(pl.id !== deep && ITEMS[pl.id].k === 'd', '변이 상급');
  pl.id = 'gold'; ok(!plotFx(pp(pot('35', 4)), pl).length, '황금순에는 변이가 안 뜬다');
  pl.id = 'fberry'; pl.st = 9; ok(!plotFx(pp(pot('35', 4)), pl).length, '다 자란 것에는 변이가 안 뜬다');
  // 결실
  S.seed = {}; S.fruit = { d: S.day, lv: 4 }; pl.id = 'fberry'; pl.st = 9; harvest(0); ok(S.seed.fberry === 1 && /씨앗 1/.test(last), '결실 최상급 ' + last);
  S.fruit = null; pl.id = 'fberry'; pl.st = 9; harvest(0); ok(S.seed.fberry === 1, '안 마신 날은 씨앗이 안 나온다');
  // 마켓: 매혹, 웃돈
  const ck = pk({ m: 1, t: 1, c: '15', ct: 1 }); ok(prob({ k: ck, g: lval(ck) * 2 }) === 1 && prob({ k: ck, g: lval(ck) * 2 + 1 }) < 1, '매혹은 두 배까지 확정');
  S.list = [{ k: ck, g: 100 }]; S.lure = { d: S.day, lv: 3 }; const g0 = S.gold; settle(); ok(S.gold - g0 === 135, '행운 상급 웃돈 35% ' + (S.gold - g0)); win = null;
  // 개안
  S.max = 1; const who = Object.keys(PEOPLE).filter(id => TALK[id] && TALK[id].st && Object.keys(TALK[id].st).some(k => !TALK[id].st[k].perm));
  who.forEach(id => { S.met[id] = 1; }); let before = who.filter(id => { const c = stateNow(id); return c && stSees(id, c); }).length;
  S.eye = { d: S.day, lv: 2, id: {} }; who.forEach(id => statHtml(id)); const n2 = Object.keys(S.eye.id).length; ok(n2 === 2, '개안 중급은 두 사람 ' + n2);
  Object.keys(S.eye.id).forEach(id => { const c = stateNow(id); ok(c && stSees(id, c), '개안으로 뜬 상태 ' + id); });
  // 회상
  S.dream = S.day; S.story = { daniel: { 30: 1 } }; const d0 = S.day; W.dream(); W.dream('daniel'); dreamPlay('daniel', '30'); ok(win === 'talk' && talkS.story.re, '회상 시작');
  let n = 0; while (win === 'talk' && n++ < 300) { if (talkS.ch) { talkS.chw = 0; storyPick(0); } else talkNext(); } ok(S.day === d0 + 1 && win === 'settle', '회상이 끝나면 정산 ' + win + ' ' + n); ok(S.story.daniel[30] === 1, '회상은 기록을 안 바꾼다'); win = null;
  // 퇴장
  S.scene = 'casino'; ok(!jpHit('slot', 1) && !jpHit('slot', 1) && !jpHit('rl', 1) && !jpHit('slot', 1) && !jpHit('slot', 1) && jpHit('slot', 1) && banned(), '슬롯 연달아 다섯 번'); S.ban = 0; S.jp = null; ok(!jpHit('rl', 1) && jpHit('rl', 1), '룰렛 숫자 두 번'); S.ban = 0; S.jp = null;
  jpHit('bj', 1); jpHit('bj', 0); jpHit('bj', 1); ok(!jpHit('bj', 1), '끊기면 다시 센다'); ok(jpHit('bj', 1), '21 세 번');
  eject(); ok(win === 'talk' && talkS.line === KTALK.bernard.out[0], '베르나르'); talkNext(); talkNext(); ok(S.scene === 'strip' && !win, '밖으로 ' + S.scene + win);
  go('casino', 8, 10, 3); ok(S.scene === 'strip' && /들어갈 수 없다/.test(last), '그날은 못 들어간다'); S.day++; go('casino', 8, 10, 3); ok(S.scene === 'casino', '다음 날은 들어간다');
  // 머리 반응
  S.scene = 'park'; S.hair = { d: S.day, k: 4 }; Object.keys(PEOPLE).forEach(id => { ok(TALK[id].hair, '머리 대사 ' + id); });
  S.met.sosia = 1; S.aff = S.aff || {}; meet('sosia'); let seen = []; n = 0; while (win === 'talk' && n++ < 20) { seen.push(talkS.line); if (talkS.ch || talkS.ask) break; talkNext(); } ok(seen.includes(TALK.sosia.hair4), '소시아 머리 반응 ' + seen.join('|')); win = null; talkS = null;
  console.log(bad.length ? 'FAIL\\n' + bad.join('\\n') : 'ok');
})();`;
(0, eval)(src + test);
