const fs = require('fs'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8') + ';this.X={PEOPLE,week,WD}', ctx);
const { PEOPLE, week, WD } = ctx.X;
let bad = 0;
for (let w = 0; w < 400; w++) {
  const d = week(w), days = {}; Object.keys(PEOPLE).forEach(id => days[id] = 0);
  d.forEach((t, i) => {
    Object.keys(t).forEach(id => days[id]++);
    if (t.geiz && t.theo) { bad++; console.log('가이츠+테오도르', w, i); }
    const c = {}; Object.values(t).forEach(s => c[s] = (c[s] || 0) + 1);
    Object.entries(c).forEach(([s, n]) => { if (n > 3) { bad++; console.log('세 명 초과', w, i, s, n); } });
  });
  Object.entries(days).forEach(([id, n]) => { const want = PEOPLE[id].fix ? 0 : PEOPLE[id].t === 'm' ? 4 : 2; if (n !== want) { bad++; console.log('날수', w, id, n); } });
  // 지정 요일과 장소별 날수
  Object.keys(PEOPLE).forEach(id => (PEOPLE[id].at || []).forEach(([sc, fx, n]) => { const got = d.filter(t => t[id] === sc).length; if (got !== fx.length + n) { bad++; console.log('장소 날수', w, id, sc, got); } fx.forEach(k => { if (d[k][id] !== sc) { bad++; console.log('지정', w, id); } }); }));
}
console.log('위반', bad);
for (const w of [0, 1]) { console.log('--', w + 1, '주'); week(w).forEach((t, i) => console.log(WD[i], Object.entries(t).map(([k, v]) => PEOPLE[k].n + '@' + v).join(', '))); }
