# 호감 스토리 대본(docs/스토리/*.txt)을 js/story.js 로 바꾼다. 대본을 고친 뒤 python3 tools/story_build.py
import re, json, sys
ID = {'박다니엘':'daniel','가이츠':'geiz','소시아':'sosia','허자운':'jaun','방주환':'juhwan','헌터 아카샤':'akasha','노아':'noah','시온':'sion','박주호':'juho','테오도르':'theo','젠':'zen','연보레':'bore','아인':'ain','엔저':'enjeo'}
# 효과 줄 → 엔진 부호. 없는 줄이 나오면 멈춘다
FX = {
 '화면의 색이 빠진다':'gray1','색이 돌아온다':'gray0','화면이 흔들린다':'shake','대사창이 지직거린다':'glitch1','지직거림이 멈춘다':'glitch0',
 '어두워졌다 밝아지면 수련실':'fade gym','어두워졌다 밝아진다':'fade','지직거린 뒤 변조가 꺼진다. 지정 스탠딩으로 변경. 이름은 그대로.':'zap stand:geizoff',
 '쿵 소리, 화면이 흔들린다. 변조가 다시 켜진다':'thud stand:',"이름표가 '서시온'으로 바뀐다. 스탠딩은 소시아 그대로":'name:서시온','이름표가 돌아온다':'name:',
 '어두워짐':'dark1','밝아짐':'dark0','화면이 어두워진다':'dark1','밝기가 돌아온다':'dark0','화면 어두워짐':'dark1',
 '이름표가 ???에서 소시아로 바뀐다. 스탠딩은 시온 그대로':'name:','스탠딩이 소시아로 돌아온다':'stand:sosiacoat','비가 내린다':'rain',
 '화면이 번쩍인다':'flash','다음 세 창은 글자가 평소보다 빨리 찍힌다':'fast3','화면이 잠시 밝아진다. 마력이 꽉 찬다':'flash mpfull','글자가 아주 빠르게 찍힌다':'fast1',
 '이름표가 ???에서 연보레로 바뀐다':'openname','화면이 한 번 빛난다':'flash',
}
TAG = {'상태창 이름 칸이 바뀐다':'realname','획득 알림: 조리법':'recipe','균열 절단 단추가 뜬다. 균열을 고르면 이어진다':'cut','균열 절단 효과: 화면이 한 번 하얗게 갈라진다':'flash'}
out = {}; names = {}
def line(t):
    t = t.strip()
    if t.startswith('(지문)'): return ['', t[4:].strip()]
    m = re.match(r'^([^:]{1,10}): (.*)$', t); assert m, t
    return [m.group(1), m.group(2)]
for f in ['메인', '서브']:
    cur = None; mode = None
    for raw in open('docs/스토리/%s.txt' % f, encoding='utf8').read().split('\n'):
        l = raw.rstrip()
        m = re.match(r'^■ (.+) (\d+) 「(.+)」$', l)
        if m: cur = {'t': m.group(3), 'L': []}; out.setdefault(ID[m.group(1)], {})[m.group(2)] = cur; who = m.group(1); mode = None; continue
        if l.startswith('====') : cur = None; continue
        if cur is None or not l.strip(): continue
        if re.match(r'^(조건|보상):|^끝나면', l): continue
        if l.startswith('종료 후'): cur['end'] = l.split(': ', 1)[1]; cur = None; continue
        if l == '[선택지]': mode = {'o': []}; cur['L'].append(mode); continue
        if l == '(테오도르 60에서 고른 질문에 따라 하나)': mode = {'by': 'theoq', 'o': []}; cur['L'].append(mode); continue
        if l.startswith(' ·'):
            a, b = l[2:].split('→', 1); a = a.strip().rstrip('.')
            fx = re.search(r'\s*\[효과: (.+)\]\s*$', b)   # 갈래 줄 끝에 붙은 효과는 그 창이 뜰 때 건다
            if fx: b = b[:fx.start()]
            mode['o'].append([a, line(b)] + ([FX[fx.group(1)]] if fx else [])); continue
        if l.startswith(' ') or (l.startswith('(') and not l.startswith('(지문)')): continue   # 적어 둔 말. (지문) 줄은 대본이다
        m = re.match(r'^\[효과: (.+)\]$', l)
        if m: cur['L'].append({'fx': FX[m.group(1)]}); continue
        m = re.match(r'^\[(.+)\]$', l)
        if m:
            if m.group(1) in TAG: cur['L'].append({'fx': TAG[m.group(1)]})
            continue   # 단추가 뜬다는 줄은 60 보상을 만들 때 쓴다
        x = line(l); cur['L'].append(x)
        if x[0] and x[0] != who: names.setdefault(x[0], set()).add(who)
for id in out:
    for lv in out[id]:
        for x in out[id][lv]['L']:
            if isinstance(x, dict) and 'o' in x and 'by' not in x and id == 'theo' and any('등급' in o[0] for o in x['o']): x['key'] = 'theoq'
open('js/story.js', 'w', encoding='utf8').write('// 호감 스토리 대본. docs/스토리/*.txt 에서 tools/story_build.py 가 만든다. 여기를 직접 고치지 않는다\n// L: [이름, 대사](이름이 비면 지문) / {o: 선택지} / {fx: 효과}. end: 그날 다시 말을 걸면 하는 말\nconst STORY = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + ';\n')
print(sum(len(v) for v in out.values()), '편'); print(names)
