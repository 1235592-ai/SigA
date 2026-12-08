"""밭에 심긴 씨앗 도트를 등급 모양 셋 × 방향 색 여섯으로 만든다. 쓰는 법: python3 tools/seed_tint.py
원본은 assets/src/seed-grade.png (사용자가 다시 찍은 것, 2026-12-08. 10배, 칸 400×400, 왼쪽부터 일반·섞인 것·진한 것·황금순).
→ assets/objects/crops/seed-<b|m|d>-<방향 0~5>.png  (외곽선은 그대로 두고 속만 방향 색의 밝기 단계로 칠한다), 황금순은 찍은 그대로 seed-8.png
작은 것(일반)일수록 연하고 큰 것(진한 것)일수록 진하다: TONE = 등급마다 (가장 어두운 밝기, 밝기 폭, 채도 배수)
crop_cut.py 를 다시 돌리면 seed-8.png 가 옛 그림으로 돌아가니 이것을 뒤에 한 번 더 돌린다"""
import re, colorsys
from PIL import Image
SHAPE = {'b': 0, 'm': 1, 'd': 2}   # 원본 시트에서 몇째 칸인지
TONE = {'b': (.66, .22, .55), 'm': (.50, .28, .8), 'd': (.30, .30, 1.1)}
src = open('js/data.js', encoding='utf8').read()
COL = re.findall(r"c: '(#[0-9a-fA-F]{6})'", src[src.index('const DIRS'):src.index('];', src.index('const DIRS'))])
assert len(COL) == 6, COL
SRC = Image.open('assets/src/seed-grade.png').convert('RGBA')
def cell(n):   # n째 칸을 10분의 1로 줄여(칸 가운데 점을 읽는다) 그림이 있는 데만 남긴다
    c = Image.new('RGBA', (40, 40)); c.putdata([SRC.getpixel((n * 400 + x * 10 + 5, y * 10 + 5)) for y in range(40) for x in range(40)]); return c.crop(c.getbbox())
cell(3).save('assets/objects/crops/seed-8.png')
lum = lambda p: .299 * p[0] + .587 * p[1] + .114 * p[2]
for k, n in SHAPE.items():
    im = cell(n); px = [im.getpixel((x, y)) for y in range(im.height) for x in range(im.width)]
    body = [lum(p) for p in px if p[3] > 0 and lum(p) > 70]; lo, hi = min(body), max(body)
    for d, c in enumerate(COL):
        h, l, s = colorsys.rgb_to_hls(*[int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])
        out = []
        for p in px:
            if p[3] == 0 or lum(p) <= 70: out.append(p); continue   # 투명한 곳과 외곽선
            t = (lum(p) - lo) / (hi - lo or 1); r, g, b = colorsys.hls_to_rgb(h, TONE[k][0] + TONE[k][1] * t, min(1, s * TONE[k][2]))
            out.append((round(r * 255), round(g * 255), round(b * 255), p[3]))
        o = Image.new('RGBA', im.size); o.putdata(out); o.save('assets/objects/crops/seed-%s-%d.png' % (k, d))
print('씨앗 도트', len(SHAPE) * len(COL))
