// 브라우저 없이 호감 스토리 36편을 갈래마다 끝까지 넘겨 본다. node tools/story_test.js <저장소>   (errs 가 비어야 한다)
const f = require('fs'), R = process.argv[2] || '.';
const dummy = () => new Proxy(function () { }, { get: (t, k) => k === 'style' || k === 'classList' || k === 'dataset' ? dummy() : k === 'length' ? 0 : k === Symbol.toPrimitive ? () => '' : k === 'width' || k === 'height' ? 16 : dummy(), set: () => true, apply: () => dummy(), construct: () => dummy() });
const g = globalThis;
g.NOWAIT = 1;   // 컷씬의 기다림을 건너뛴다
g.document = dummy(); g.window = g; g.localStorage = { getItem: () => null, setItem() { } }; g.requestAnimationFrame = () => 0; g.Image = function () { return dummy(); };
g.fetch = () => new Promise(() => { }); g.addEventListener = () => { }; g.history = { state: { w: 1 }, pushState() { }, back() { } }; g.location = { search: '' }; g.navigator = {}; g.innerWidth = 412; g.innerHeight = 860; g.devicePixelRatio = 2; g.performance = g.performance || { now: () => 0 }; g.matchMedia = () => ({ matches: false, addEventListener() { } }); g.setTimeout = () => 0; g.setInterval = () => 0; g.Audio = function () { return dummy(); }; g.AudioContext = function () { return dummy(); };
const src = ['data', 'dishes', 'tastes', 'mapdata', 'people', 'talk', 'talk2', 'talk3', 'talk4', 'story', 'pl-files', 'places', 'main', 'mini'].map(n => f.readFileSync(R + '/js/' + n + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n');
const test = `
;(() => { const errs = [], out = {};
  for (const id of Object.keys(STORY)) for (const lv of Object.keys(STORY[id])) { const cnt = [];
    for (let pick = 0; pick < 3; pick++) { S = fresh(); newDay(); S.day = 20; S.scene = 'park'; S.pot = { '2.2..0': 3, '12.2.12.1': 3 }; let n = 0, nar = 0, g = 0;
      try { storyPlay(id, +lv);
        while (win === 'talk' && talkS && g++ < 80) { const l = talkS.line; n++; if (talkS.sp === '') nar++;
          if (!l || /undefined|\\[효과|\\(지문\\)|^\\(/.test(l)) errs.push([id, lv, pick, String(l)]);
          if (talkS.ch && !talkS.chw) storyPick(String(Math.min(pick, talkS.ch.o.length - 1))); else talkNext(); }
        if (g >= 80) errs.push([id, lv, pick, '안 끝남']); if (!stLv(id, +lv)) errs.push([id, lv, pick, '본 것으로 안 적힘']);
      } catch (e) { errs.push([id, lv, pick, String(e)]); }
      win = null; talkS = null; cnt.push(n + '(' + nar + ')'); }
    out[id + lv] = cnt.join(' '); }
  console.log(JSON.stringify({ errs, 창수_지문: out }, null, 1)); })();`;
new Function(src + test)();
