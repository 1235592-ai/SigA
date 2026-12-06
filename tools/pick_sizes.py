"""크게 따는 물건(가게, 좌판, 카지노 물건)을 따는 방식 넷으로 나란히 놓은 번호 표를 만든다. 사용자와 같이 고를 때 쓴다.
쓰는 법: python3 tools/pick_sizes.py <내보낼 폴더> [예전에 딴 그림 폴더]
  ① 칸 크기를 손으로 고정해 딴 것(예전 그림 폴더에 있는 것. 없으면 빈칸)  ② 실제 격자로 딴 뒤 줄인 것(가는 선 지키기)
  ③ 원본을 평균으로 줄인 것(예전 방식)  ④ 실제 격자로 딴 그대로(안 줄임)
끝에 v2 를 붙이면 둘째 표: ② ③ 과, ⑤ 색 제한을 풀고 격자대로 딴 뒤 줄인 것, ⑥ 평균으로 줄인 뒤 색을 원본 도트 색으로 되돌려 또렷하게 한 것
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snap
from thin import thin

V2 = sys.argv[-1] == 'v2'
OUT = sys.argv[1]; OLD = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != 'v2' else None
os.makedirs(OUT, exist_ok=True)
FONT = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 22, index=1) if os.path.exists('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc') else ImageFont.load_default()
GROUPS = {
    '1-shops': [('shop-i', 0, 'shop-vulcan', '공방', (3, 4)), ('shop-i', 1, 'shop-jewel', '세공점', (3, 4)), ('shop-i', 2, 'shop-witch', '포션', (3, 4)), ('shop-i', 3, 'shop-farm', '농자재', (3, 4))],
    '2-market': [('market-e', 0, 'stall-grocer', '식재료', (3, 4)), ('market-e', 1, 'stall-rift', '부산물', (3, 4)), ('market-e', 2, 'stall-food', '먹거리', (3, 4)), ('market-d', 3, 'mat-goods', '돗자리', (2, 3))],
    '3-casino': [('casino-c', 0, 'pawn-front', '전당포', (3, 4)), ('casino-b', 3, 'bingo', '빙고', (3, 4)), ('casino-c', 1, 'chipper-a', '기계1', (2, 3)), ('casino-d', 1, 'chipper-b', '기계2', (2, 3)), ('casino-d', 2, 'prize', '경품', (2, 3))],
}
cache = {}
def sheet(n):
    if n not in cache: cache[n] = snap.load('assets/src/%s.png' % n)
    return cache[n]

def fringe(im):
    """빈칸에 맞닿은 분홍 점(배경 찌꺼기)만 지운다."""
    z = np.array(im); tp = np.pad(z[..., 3] == 0, 1, constant_values=True); out = tp[:-2, 1:-1] | tp[2:, 1:-1] | tp[1:-1, :-2] | tp[1:-1, 2:]
    z[(z[..., 0] > 150) & (z[..., 2] > 150) & (z[..., 1] < 100) & out & (z[..., 3] > 0)] = 0
    return Image.fromarray(z)

def true(n, i, colors=40):
    src, bg, boxes, lab, p0 = sheet(n)
    return fringe(snap.snap(src, bg, tuple(boxes[i]), 10, lab, colors=colors, keep=.34, half=True)[0])

crisp = snap.crisp

Z = 3
for g, items in GROUPS.items():
    rows = []
    for n, i, name, label, s in items:
        t = true(n, i); b = thin(snap.rescale(t, *s))
        old = OLD and os.path.exists('%s/%s.png' % (OLD, name)) and Image.open('%s/%s.png' % (OLD, name)).convert('RGBA')
        if V2: t2 = true(n, i, 200); a = avg(n, i, b.size); rows.append((label, [b, a, thin(snap.rescale(t2, *s)), crisp(a, t2)]))
        else: rows.append((label, [old or Image.new('RGBA', b.size), b, avg(n, i, b.size), t]))
    cw = [max(r[1][k].width for r in rows) * Z + 16 for k in range(4)]; rh = [max(im.height for im in r[1]) * Z + 14 for r in rows]
    m = Image.new('RGB', (96 + sum(cw), 70 + sum(rh)), (104, 100, 112)); d = ImageDraw.Draw(m); x = 96
    for k, (t, u) in enumerate([('②', '격자→줄임'), ('③', '평균'), ('⑤', '격자→줄임, 색 살림'), ('⑥', '평균 + 또렷하게')] if V2 else [('①', '칸 고정'), ('②', '격자대로 → 줄임'), ('③', '평균으로 줄임'), ('④', '격자대로(안 줄임)')]):
        d.text((x + 8, 4), t, font=FONT, fill=(255, 226, 140)); d.text((x + 8, 34), u, font=FONT, fill=(230, 230, 238)); x += cw[k]
    y = 70
    for (label, ims), h in zip(rows, rh):
        d.text((6, y + h // 2 - 14), label, font=FONT, fill=(255, 255, 255)); x = 96
        for k, im in enumerate(ims):
            big = im.resize((im.width * Z, im.height * Z), Image.NEAREST); m.paste(big, (x + 8, y + h - big.height - 7), big); x += cw[k]
        y += h
    m.save('%s/pick%s-%s.png' % (OUT, '2' if V2 else '', g)); print(g, m.size)
