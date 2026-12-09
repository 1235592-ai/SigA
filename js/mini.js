'use strict';
// 수련 미니게임 (2026-12-07). 가구마다 하나: 샌드백 타이밍 / 허수아비 방향 치기 / 과녁 멈추기 / 수정 받침 순서 외우기 / 각인판 짝 찾기 / 수정구 흔들림 잡기.
// 결과는 잘함 1, 어중간 0.5, 망침 0. 얻는 양 = 수련 기본량 × 마력 효율 × 결과. 한 판은 10초 안에 끝난다. 숫자는 js/data.js 의 MINI (임시)
// 규칙 설명은 화면에 없다. 창이 조작 단추를 가려서 단추를 창 안에 따로 둔다. 글쇠: 방향키, Z(치기), 숫자 1~5(수정)
let MG = null, mgRaf = 0;
const mgNow = () => performance.now();
const mgBtn = t => `<button class="box gold big" data-a="mga">${K}${t}</button>`;
function mgStart(k, g) {
  const e = spend(trainCost()); hud(); save(); $('#toast').style.display = 'none'; MGSND.forEach(n => sfxLoad(n).catch(() => { }));
  MG = { k, g, e, t0: mgNow(), done: 0 }; Object.assign(MG, MGAME[g].init());
  open('mg', `${ttl(MINI[g].n)}<div class="mgbox"${MGAME[g].nocv ? ' style="display:none"' : ''}><canvas id="mgc" width="192" height="128"></canvas></div><div id="mgui">${MGAME[g].ui ? MGAME[g].ui() : ''}</div>`, true);
  if (MGAME[g].bind) MGAME[g].bind(); if (MGAME[g].start) MGAME[g].start();
  cancelAnimationFrame(mgRaf); mgLoop();
}
function mgLoop() { if (win !== 'mg' || !MG || MG.done) return mgHum(0); MGAME[MG.g].tick(mgNow()); if (!MG.done) mgRaf = requestAnimationFrame(mgLoop); }
// gr: 1 잘함 / .5 어중간 / 0 망침
function mgEnd(gr) {
  if (!MG || MG.done) return; MG.done = 1; const { k, g } = MG, T = TRAIN[k]; const g2 = rw2('geiz');
  if (gr === .5 && (k === 'body' ? rw('theo') : g2)) gr = 1; else if (gr === 0 && g2) gr = .5;   // 테오도르 60: 신체 수련의 어중간이 잘함으로. 가이츠 120: 마력 수련도 그렇고, 망침은 어중간으로(거기서 더 오르지는 않는다)
  const gain = r1(trainGain(T) * MG.e * gr * (1 + TRAIN.zeal[zealNow()]) * (swOn('ham') ? SWV.ham : 1)); S[T.stat] = r1(S[T.stat] + gain); if (gr === 1) cnt('train', 1); hud(); save();
  mgHum(0); sfx(gr === 1 ? 'cook-ok' : gr ? 'result' : 'bg-lose', .2, gr === 1 ? .8 : .7);   // 마지막 타격음과 안 겹치게 조금 늦춘다
  setTimeout(() => { if (win !== 'mg') return; W.train(k, g); const e = $('#toast'); e.innerHTML = gain ? `${T.label} +${gain}` : '얻은 것이 없다.'; e.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => e.style.display = 'none', 2600); }, 650);
}
// 소리: 받아 온 CC0 효과음(assets/snd/mg-*.mp3). 수정구의 웅웅거림만 이어 돌린다
const MGSND = ['mg-punch', 'mg-wood', 'mg-thunk', 'mg-miss', 'mg-bell0', 'mg-bell1', 'mg-bell2', 'mg-bell3', 'mg-bell4', 'mg-hum', 'card-place', 'bg-mark', 'cook-ok', 'result', 'bg-lose'];
let mgHumN = null;
function mgHum(on) {
  if (!on) { if (mgHumN) { try { mgHumN.stop(); } catch (e) { } mgHumN = null; } return; }
  if (S.mute || mgHumN) return; const my = MG;
  sfxLoad('mg-hum').then(b => { if (MG !== my || MG.done || win !== 'mg' || mgHumN) return; const o = AC.createBufferSource(), g = AC.createGain(); o.buffer = b; o.loop = true; g.gain.value = .3; o.connect(g); g.connect(AC.destination); o.start(); mgHumN = o; }).catch(() => { });
}
const mgGrade = (v, m) => v >= m.good ? 1 : v >= m.ok ? .5 : 0;
function mgPress(k) { if (MG && !MG.done && k === 'a' && MGAME[MG.g].a) MGAME[MG.g].a(mgNow()); }
function mgKey(e) {
  if (!MG || MG.done || e.repeat) return;
  const G = MGAME[MG.g];
  if (e.key in KD && G.dir) G.dir(KD[e.key], mgNow());
  else if (G.pick && e.key >= '1' && e.key <= '9') G.pick(+e.key - 1, mgNow());
}
// ----- 그리기
const mgX = () => { const c = $('#mgc'); if (!c) return null; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; };
function mgBg(x) { x.fillStyle = '#0b1220'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#101b33'; x.fillRect(0, 96, 192, 32); x.fillStyle = '#27344c'; x.fillRect(0, 95, 192, 1); }
const MGC = ['#3a4a66', '#7fe08a', '#ffd978', '#ff7a6a'];   // 아직 / 잘함 / 어중간 / 놓침
function mgDots(x, list, n) { for (let i = 0; i < n; i++) { x.fillStyle = MGC[list[i] === undefined ? 0 : list[i] === 1 ? 1 : list[i] ? 2 : 3]; x.fillRect(6 + i * 8, 6, 6, 6); } }
function mgBar(x, y, f, col) { x.fillStyle = '#17233a'; x.fillRect(16, y, 160, 4); x.fillStyle = col || '#6fb0ff'; x.fillRect(16, y, Math.round(160 * Math.max(0, Math.min(1, f))), 4); }
function mgArrow(x, d, cx0, cy0, s, col) {   // d: 0 아래 1 왼쪽 2 오른쪽 3 위
  x.save(); x.translate(cx0, cy0); x.rotate([Math.PI, -Math.PI / 2, Math.PI / 2, 0][d]); x.fillStyle = col;
  for (let i = 0; i < s; i++) x.fillRect(-i, -s + i, i * 2 + 1, 1);           // 세모 머리
  x.fillRect(-Math.floor(s / 3), 0, Math.floor(s / 3) * 2 + 1, s); x.restore();
}
const MGAME = {
  // 샌드백: 흔들리는 샌드백이 가운데로 돌아오는 순간에 친다. 세 번
  bag: {
    init: () => ({ r: [], ts: mgNow(), per: MINI.bag.per, hold: 0, px: 1 }),
    ui: () => mgBtn('친다'),
    pos(now) { return MG.hold ? MG.px : Math.cos((now - MG.ts) / MG.per * 2 * Math.PI); },
    a(now) {
      if (MG.hold) return; const m = MINI.bag, p = this.pos(now), d = Math.abs(p);
      MG.px = p; MG.r.push(d <= m.hit ? 1 : d <= m.near ? .5 : 0); this.next(now, d <= m.near);
    },
    next(now, ok) { MG.hold = now + 320; ok ? sfx('mg-punch') : sfx('mg-miss', 0, .6); if (ok) fxOn('.mgbox', 'fx-bump'); },
    tick(now) {
      const m = MINI.bag;
      if (MG.hold && now >= MG.hold) { MG.hold = 0; if (MG.r.length >= m.cnt) return mgEnd(mgGrade(MG.r.reduce((a, b) => a + b, 0), m)); MG.per *= m.fast; MG.ts = now; }
      if (!MG.hold && now - MG.ts > m.wait) { MG.px = this.pos(now); MG.r.push(0); this.next(now, false); }
      const x = mgX(); if (!x) return; const p = this.pos(now), im = IMG['objects/pl/sandbag'];
      mgBg(x); mgDots(x, MG.r, m.cnt);
      x.save(); x.translate(96, 4); x.rotate(-p * .55); if (im) x.drawImage(im, -im.width, 0, im.width * 2, im.height * 2); x.restore();
      x.fillStyle = '#17233a'; x.fillRect(16, 108, 160, 8); x.fillStyle = '#5a4a1c'; x.fillRect(96 - m.near * 80, 108, m.near * 160, 8); x.fillStyle = '#ffd978'; x.fillRect(96 - m.hit * 80, 108, m.hit * 160, 8);
      x.fillStyle = '#fff'; x.fillRect(Math.round(96 + p * 80) - 1, 104, 3, 16);
    }
  },
  // 허수아비: 뜨는 방향대로 빠르게 누른다. 여덟 번
  dummy: {
    init: () => ({ q: Array.from({ length: MINI.dummy.cnt }, () => ri(4)), i: 0, hit: 0, r: [], ts: mgNow() + 400, fl: null }),
    ui: () => `<div class="mgpad"><button data-a="mgd" data-x="3" style="grid-area:u" aria-label="위">▲</button><button data-a="mgd" data-x="1" style="grid-area:l" aria-label="왼쪽">◀</button><button data-a="mgd" data-x="2" style="grid-area:r" aria-label="오른쪽">▶</button><button data-a="mgd" data-x="0" style="grid-area:d" aria-label="아래">▼</button></div>`,
    judge(ok, now) { MG.r.push(ok ? 1 : 0); if (ok) { MG.hit++; sfx('mg-wood'); fxOn('.mgbox', 'fx-bump'); } else sfx('mg-miss', 0, .6); MG.fl = [ok, MG.q[MG.i]]; MG.i++; MG.ts = now + MINI.dummy.gap; },
    dir(d, now) { if (now < MG.ts || MG.i >= MG.q.length) return; this.judge(d === MG.q[MG.i], now); },
    tick(now) {
      const m = MINI.dummy;
      if (MG.i >= m.cnt) { if (now >= MG.ts) return mgEnd(mgGrade(MG.hit, m)); }
      else if (now - MG.ts > m.lim) this.judge(false, now);
      const x = mgX(); if (!x) return; const im = IMG['objects/pl/dummy'];
      mgBg(x); mgDots(x, MG.r, m.cnt);
      if (im) x.drawImage(im, 36, 30, im.width * 2, im.height * 2);
      if (now < MG.ts) { if (MG.fl) mgArrow(x, MG.fl[1], 132, 58, 18, MGC[MG.fl[0] ? 1 : 3]); }
      else if (MG.i < m.cnt) { mgArrow(x, MG.q[MG.i], 132, 58, 18, '#fff'); mgBar(x, 112, 1 - (now - MG.ts) / m.lim); }
    }
  },
  // 과녁: 떠다니는 조준점을 가운데에서 멈춘다. 세 번
  target: {
    init: () => ({ r: [], ts: mgNow(), sp: 1, hold: 0, at: [0, 0], ph: 300 + Math.random() * 1800 }),
    ui: () => mgBtn('쏜다'),
    pos(now) { if (MG.hold) return MG.at; const t = (now - MG.ts) * MG.sp, m = MINI.target; return [72 * Math.sin((t + MG.ph) / m.px * 2 * Math.PI), 40 * Math.sin((t + MG.ph) / m.py * 2 * Math.PI)]; },
    shot(now, miss) {
      const m = MINI.target, p = this.pos(now), d = Math.hypot(p[0], p[1]), v = miss ? 0 : d <= m.hit ? 1 : d <= m.near ? .5 : 0;
      MG.at = p; MG.r.push(v); MG.hold = now + 380; v ? sfx('mg-thunk', 0, v === 1 ? 1 : .55) : sfx('mg-miss', 0, .6);
    },
    a(now) { if (!MG.hold) this.shot(now); },
    tick(now) {
      const m = MINI.target;
      if (MG.hold && now >= MG.hold) { MG.hold = 0; if (MG.r.length >= m.cnt) return mgEnd(mgGrade(MG.r.reduce((a, b) => a + b, 0), m)); MG.sp *= m.fast; MG.ts = now; MG.ph = 300 + Math.random() * 1800; }
      if (!MG.hold && now - MG.ts > m.wait) this.shot(now, true);
      const x = mgX(); if (!x) return; const p = this.pos(now);
      x.fillStyle = '#0b1220'; x.fillRect(0, 0, 192, 128); mgDots(x, MG.r, m.cnt);
      [[40, '#e9e2d0'], [28, '#c8473c'], [m.near, '#e9e2d0'], [m.hit, '#c8473c']].forEach(([r, c]) => { x.beginPath(); x.arc(96, 66, r, 0, 7); x.fillStyle = c; x.fill(); });
      const cx0 = Math.round(96 + p[0]), cy0 = Math.round(66 + p[1]); x.fillStyle = MG.hold ? '#ffd978' : '#fff';
      x.fillRect(cx0 - 7, cy0, 5, 1); x.fillRect(cx0 + 3, cy0, 5, 1); x.fillRect(cx0, cy0 - 7, 1, 5); x.fillRect(cx0, cy0 + 3, 1, 5); x.fillRect(cx0, cy0, 1, 1);
    }
  },
  // 수정 받침: 수정이 켜지는 차례를 보고 그대로 누른다. 틀리면 거기서 끝난다
  seq: {
    col: ['#6fb0ff', '#86ead6', '#eaa4f0', '#ffd978', '#ff8f80'],
    at: i => { const a = (-90 + 72 * i) * Math.PI / 180; return [96 + 64 * Math.cos(a), 66 + 30 * Math.sin(a)]; },
    init() { const m = MINI.seq, L = m.len + m.grow.filter(v => S.max >= v).length, q = []; while (q.length < L) { const v = ri(5); if (v !== q[q.length - 1]) q.push(v); } return { q, i: 0, ts: mgNow() + 500, lit: [-1, 0], t1: 0 }; },
    bind() { $('#mgc').addEventListener('pointerdown', e => { const r = e.currentTarget.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * 192, py = (e.clientY - r.top) / r.height * 128; let b = -1, bd = 24; for (let i = 0; i < 5; i++) { const [ax, ay] = this.at(i), d = Math.hypot(px - ax, py - (ay - 10)); if (d < bd) { bd = d; b = i; } } if (b >= 0) this.pick(b, mgNow()); e.preventDefault(); }); },
    pick(j, now) {
      if (j > 4 || !MG.t1 || MG.done) return; MG.lit = [j, now + 200];
      if (j === MG.q[MG.i]) { sfx('mg-bell' + j, 0, .8); if (++MG.i >= MG.q.length) { this.draw(now); mgEnd(1); } }
      else { sfx('mg-miss', 0, .6); this.draw(now); mgEnd(mgGrade(MG.i / MG.q.length, MINI.seq)); }
    },
    draw(now, show) {
      const x = mgX(); if (!x) return; x.fillStyle = '#0b1220'; x.fillRect(0, 0, 192, 128);
      x.beginPath(); x.ellipse(96, 72, 84, 40, 0, 0, 7); x.fillStyle = '#2b2f3d'; x.fill(); x.beginPath(); x.ellipse(96, 69, 84, 40, 0, 0, 7); x.fillStyle = '#4a4f60'; x.fill();
      [0, 1, 2, 3, 4].sort((a, b) => this.at(a)[1] - this.at(b)[1]).forEach(i => {
        const [ax, ay] = this.at(i), on = show === i || (MG.lit[0] === i && now < MG.lit[1]), X = Math.round(ax), Y = Math.round(ay);
        x.fillStyle = '#12161f'; x.fillRect(X - 7, Y - 27, 14, 30); x.fillRect(X - 5, Y - 30, 10, 3); x.fillRect(X - 2, Y - 32, 4, 2);
        x.globalAlpha = on ? 1 : .32; x.fillStyle = this.col[i]; x.fillRect(X - 5, Y - 26, 10, 27); x.fillRect(X - 3, Y - 29, 6, 3); x.globalAlpha = 1;
        if (on) { x.fillStyle = '#fff'; x.fillRect(X - 4, Y - 25, 3, 20); }
      });
      if (MG.t1) mgBar(x, 120, 1 - (now - MG.t1) / this.lim());
    },
    lim: () => Math.min(MINI.seq.max, MINI.seq.per * MG.q.length + 800),
    tick(now) {
      const m = MINI.seq, t = now - MG.ts, n = MG.q.length;
      if (!MG.t1) {
        if (t < 0) return this.draw(now);
        const k = Math.floor(t / (m.on + m.off));
        if (k >= n) { MG.t1 = now; return this.draw(now); }
        const on = t - k * (m.on + m.off) < m.on; if (on && MG.beep !== k) { MG.beep = k; sfx('mg-bell' + MG.q[k], 0, .8); }
        return this.draw(now, on ? MG.q[k] : -1);
      }
      if (now - MG.t1 > this.lim()) return mgEnd(mgGrade(MG.i / n, m));
      this.draw(now);
    }
  },
  // 각인판: 잠깐 보여 준 문양을 뒤집은 뒤 짝을 맞춘다
  pair: {
    nocv: 1,
    init() { const m = MINI.pair, ds = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5).slice(0, m.pairs), c = ds.concat(ds).sort(() => Math.random() - .5); return { c, up: [], ok: {}, miss: 0, lock: 0, t1: 0 }; },
    ui() { return `<div class="mgbar"><i id="mgt"></i></div><div class="mgcards" id="mgcards">${this.cards(true)}</div>`; },
    cards(all) { return MG.c.map((d, i) => { const f = all || MG.ok[i] || MG.up.includes(i); return `<button data-a="mgc" data-x="${i}" class="${f ? 'f' : ''}${MG.ok[i] ? ' m' : ''}">${f ? dvec(d, 30) : ''}</button>`; }).join(''); },
    redraw() { const e = $('#mgcards'); if (e) e.innerHTML = this.cards(false); },
    pick(i, now) {
      if (!MG.t1 || MG.lock || MG.ok[i] || MG.up.includes(i) || i >= MG.c.length) return; MG.up.push(i); sfx('card-place', 0, .6);
      if (MG.up.length === 2) {
        const [a, b] = MG.up;
        if (MG.c[a] === MG.c[b]) { MG.ok[a] = MG.ok[b] = 1; MG.up = []; sfx('bg-mark', .08); if (Object.keys(MG.ok).length === MG.c.length) { this.redraw(); const m = MINI.pair; return mgEnd(MG.miss <= m.good ? 1 : MG.miss <= m.ok ? .5 : 0); } }
        else { MG.miss++; MG.lock = now + 380; }
      }
      this.redraw();
    },
    tick(now) {
      const m = MINI.pair, e = $('#mgt');
      if (!MG.t1) { if (now - MG.t0 >= m.show) { MG.t1 = now; this.redraw(); } if (e) e.style.width = '100%'; return; }
      if (MG.lock && now >= MG.lock) { MG.lock = 0; MG.up = []; this.redraw(); }
      const f = 1 - (now - MG.t1) / m.lim; if (e) e.style.width = Math.max(0, f * 100) + '%';
      if (f <= 0) mgEnd(Object.keys(MG.ok).length / 2 >= m.pairs - 1 ? .5 : 0);   // 시간이 다 됐을 때 한 쌍만 남았으면 어중간
    }
  },
  // 수정구: 저절로 밀리는 마력을 가운데에 붙들어 둔다
  hold: {
    init: () => ({ x: 0, v: 0, f: 0, fn: 0, in: 0, n: 0, last: mgNow(), d: 0 }),
    start() { mgHum(1); },
    ui: () => `<div class="mghold"><button id="mgl" aria-label="왼쪽">◀</button><button id="mgr" aria-label="오른쪽">▶</button></div>`,
    bind() { [['#mgl', 1], ['#mgr', 2]].forEach(([s, d]) => { const b = $(s); b.addEventListener('pointerdown', e => { MG.d = d; try { b.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault(); }); ['pointerup', 'pointercancel'].forEach(n => b.addEventListener(n, () => { if (MG && MG.d === d) MG.d = 0; })); b.addEventListener('contextmenu', e => e.preventDefault()); }); },
    tick(now) {
      const m = MINI.hold, dt = Math.min(.05, (now - MG.last) / 1000), t = now - MG.t0; MG.last = now;
      if (now >= MG.fn) { MG.f = (Math.random() * 2 - 1); if (Math.abs(MG.f) < .35) MG.f = MG.f < 0 ? -.35 : .35; MG.fn = now + 450 + Math.random() * 500; }
      const d = MG.d || (held === 1 || held === 2 ? held : 0), inp = d === 1 ? -1 : d === 2 ? 1 : 0;
      MG.v += (MG.f * m.push + inp * m.pull) * dt; MG.v *= 1 - m.drag * dt; MG.x += MG.v * dt;
      if (MG.x > 1) { MG.x = 1; MG.v = 0; } if (MG.x < -1) { MG.x = -1; MG.v = 0; }
      const ok = Math.abs(MG.x) <= m.zone; if (t > 600) { MG.n += dt; if (ok) MG.in += dt; }
      if (t >= m.dur) return mgEnd(mgGrade(MG.in / Math.max(.001, MG.n), m));
      const x = mgX(); if (!x) return; x.fillStyle = '#0b1220'; x.fillRect(0, 0, 192, 128);
      x.beginPath(); x.arc(96, 52, 36, 0, 7); x.fillStyle = '#1a1c3a'; x.fill(); x.beginPath(); x.arc(96, 52, 34, 0, 7); x.fillStyle = ok ? '#4a3fb0' : '#2c2a66'; x.fill();
      const ox = 96 + MG.x * 24, oy = 52 + Math.sin(now / 260) * 3;
      [[16, ok ? '#7a6cf0' : '#4a45a0'], [10, ok ? '#b9a8ff' : '#6f68c8'], [4, '#fff']].forEach(([r, c]) => { x.beginPath(); x.arc(ox, oy, r, 0, 7); x.fillStyle = c; x.fill(); });
      x.fillStyle = '#fff'; x.fillRect(78, 26, 6, 3); x.fillRect(74, 30, 3, 5);
      x.fillStyle = '#17233a'; x.fillRect(16, 100, 160, 8); x.fillStyle = '#5a4a1c'; x.fillRect(96 - m.zone * 80, 100, m.zone * 160, 8);
      x.fillStyle = ok ? '#ffd978' : '#fff'; x.fillRect(Math.round(96 + MG.x * 80) - 1, 96, 3, 16);
      mgBar(x, 120, 1 - t / m.dur);
    }
  }
};
