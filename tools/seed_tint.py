"""밭에 심긴 씨앗 도트를 등급 모양 셋 × 방향 색 여섯으로 만든다. 쓰는 법: python3 tools/seed_tint.py
모양(사용자가 고름, 2026-12-08): 일반 b = seed-7, 섞인 것 m = seed-6, 진한 것 d = seed-5. 황금순은 seed-8 그대로.
→ assets/objects/crops/seed-<b|m|d>-<방향 0~5>.png  (외곽선은 그대로 두고 속만 방향 색의 밝기 단계로 칠한다)"""
import re, colorsys
from PIL import Image
SHAPE = {'b': 7, 'm': 6, 'd': 5}
src = open('js/data.js', encoding='utf8').read()
COL = re.findall(r"c: '(#[0-9a-fA-F]{6})'", src[src.index('const DIRS'):src.index('];', src.index('const DIRS'))])
assert len(COL) == 6, COL
lum = lambda p: .299 * p[0] + .587 * p[1] + .114 * p[2]
for k, n in SHAPE.items():
    im = Image.open('assets/objects/crops/seed-%d.png' % n).convert('RGBA'); px = list(im.getdata())
    body = [lum(p) for p in px if p[3] > 0 and lum(p) > 70]; lo, hi = min(body), max(body)
    for d, c in enumerate(COL):
        h, l, s = colorsys.rgb_to_hls(*[int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])
        out = []
        for p in px:
            if p[3] == 0 or lum(p) <= 70: out.append(p); continue   # 투명한 곳과 외곽선
            t = (lum(p) - lo) / (hi - lo or 1); r, g, b = colorsys.hls_to_rgb(h, .38 + .44 * t, min(1, s * .95))
            out.append((round(r * 255), round(g * 255), round(b * 255), p[3]))
        o = Image.new('RGBA', im.size); o.putdata(out); o.save('assets/objects/crops/seed-%s-%d.png' % (k, d))
print('씨앗 도트', len(SHAPE) * len(COL))
