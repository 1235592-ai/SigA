"""물건마다 세 가지로 딴 결과를 나란히 놓은 표를 만든다: ① 평균으로 줄이기 ② 격자에 맞춰 따기 ③ 격자 + 가는 선 지키기
쓰는 법: python3 tools/pick_table.py <내보낼 폴더>
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snap, cut
from thin import thin
import importlib.util
src_txt = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_places.py')).read()
ns = {}; exec(src_txt[src_txt.index('SHEETS = {'):src_txt.index('def save(')], ns); SHEETS = ns['SHEETS']
GROUP = [('광장', ['plaza-a', 'plaza-b']), ('로비', ['lobby-a', 'lobby-b']), ('공원', ['park-a']), ('수련실', ['gym-a']), ('야시장', ['market-b']), ('선술집', ['tavern-a', 'tavern-b']),
         ('상점가', ['shop-a', 'shop-d', 'shop-e', 'shop-f', 'shop-g', 'shop-h']), ('얼리골드·만물상', ['casino-junk-a']), ('거리', ['night-a', 'night-b'])]
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
FONTS = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc']
font = next((ImageFont.truetype(f, 22) for f in FONTS if os.path.exists(f)), ImageFont.load_default())
Z, BGC = 4, (104, 102, 116, 255)
def clean(im):
    z = np.array(im.convert('RGBA')); mg = (z[..., 0] > 150) & (z[..., 2] > 150) & (z[..., 1] < 100); z[mg] = 0; return Image.fromarray(z)
for gname, sheets in GROUP:
    rows = []
    for sh in sheets:
        src, bg, boxes, lab, p0 = snap.load('assets/src/' + sh + '.png')
        for i, name, o in SHEETS[sh]:
            if name.startswith('_'): continue
            b = list(boxes[i])
            if 'crop' in o:
                x0, y0, x1, y1 = b[:4]; f = o['crop']; w, h = x1 - x0, y1 - y0
                b[:4] = [int(x0 + w * f[0]), int(y0 + h * f[1]), int(x0 + w * f[2]), int(y0 + h * f[3])]
            kw = dict(fixed='p' in o, bands=o.get('bands', ()))
            B, px, py = snap.snap(src, bg, tuple(b), o.get('p', p0), lab, **kw)
            C, _, _ = snap.snap(src, bg, tuple(b), o.get('p', p0), lab, keep=.34, **kw)
            A = cut.cut(src, bg, lab, tuple(b), (px + py) / 2, 24)
            rows.append((name, [clean(thin(A)), clean(thin(B)), clean(thin(C))]))
    cw = max(max(v.width for v in vs) for _, vs in rows) * Z + 16
    H = sum(max(v.height for v in vs) * Z + 44 for _, vs in rows) + 50
    im = Image.new('RGBA', (cw * 3 + 20, H), BGC); d = ImageDraw.Draw(im)
    for k, t in enumerate(('① 평균', '② 격자', '③ 격자+선')): d.text((10 + k * cw, 8), t, font=font, fill=(255, 255, 255))
    y = 50
    for n, (name, vs) in enumerate(rows):
        d.text((10, y), '%s %d' % (gname, n + 1), font=font, fill=(255, 226, 160)); y += 32
        h = max(v.height for v in vs)
        for k, v in enumerate(vs): im.alpha_composite(v.resize((v.width * Z, v.height * Z), Image.NEAREST), (10 + k * cw, y + (h - v.height) * Z))
        y += h * Z + 12
    im.convert('RGB').save(os.path.join(out, '도트 고르기 - %s.png' % gname)); print(gname, len(rows), im.size, [r[0] for r in rows])
