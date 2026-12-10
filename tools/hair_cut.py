"""폭발 포션으로 바뀌는 진위 머리. 사용자가 보낸 표(머리 넷 x 방향 넷, 한 칸 = 10px)를 따서 걷는 그림 시트로 만든다.
쓰기: python3 tools/hair_cut.py 표.png   ->  assets/jinwi/hair1~5.png (72x96, walk.png 과 같은 틀)
1 올백 / 2 뽀글 곱슬 / 3 헝클어진 숏컷 / 4 소시아 머리 / 5 기본머리 좌우반전
걷는 장(왼발·오른발)은 서 있는 장에 원래 걷는 그림의 다리 차이만 옮긴다(새 머리가 덮은 자리는 건드리지 않는다)."""
import sys
from PIL import Image
from collections import Counter
SRC = sys.argv[1]; OUT = 'assets/jinwi/hair%d.png'
base = Image.open('assets/jinwi/walk.png').convert('RGBA')
cell = lambda im, f, d: im.crop((f * 24, d * 24, f * 24 + 24, d * 24 + 24))
u = Image.open(SRC).convert('RGB'); W, H = u.size; BG = u.getpixel((W - 5, H // 2))
near = lambda a, b, t=18: sum(abs(x - y) for x, y in zip(a, b)) <= t
def snap(x0, y0, x1, y1):
    # 칸 안에서 배경이 아닌 범위를 찾고 10px 격자로 딴다(칸마다 가장 많은 색)
    px = u.load(); xs = [x for x in range(x0, x1) for y in range(y0, y1, 3) if not near(px[x, y], BG)]; ys = [y for y in range(y0, y1) for x in range(x0, x1, 3) if not near(px[x, y], BG)]
    ax, bx, ay, by = min(xs), max(xs) + 1, min(ys), max(ys) + 1; w, h = round((bx - ax) / 10), round((by - ay) / 10)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for j in range(h):
        for i in range(w):
            c = Counter(px[ax + i * 10 + dx, ay + j * 10 + dy] for dx in range(2, 9, 2) for dy in range(2, 9, 2)).most_common(1)[0][0]
            if not near(c, BG): im.putpixel((i, j), c + (255,))
    return im
def fit(sp, ref):
    # 원래 서 있는 장과 가장 많이 겹치는 자리에 놓는다(몸·눈은 그대로라 거기서 맞는다)
    best = None; rp = ref.load()
    for ox in range(-4, 24 - sp.width + 5):
        for oy in [23 - sp.height]:   # 발끝은 늘 같은 줄이다(뒷모습은 겹치는 것이 적어 세로를 못 맞춘다)
            s = 0; q = sp.load()
            for j in range(sp.height):
                for i in range(sp.width):
                    x, y = ox + i, oy + j
                    if 0 <= x < 24 and 0 <= y < 24 and q[i, j][3] and rp[x, y][3] and near(q[i, j][:3], rp[x, y][:3], 6): s += 2 if y >= 12 else 1
            if best is None or s > best[0]: best = (s, ox, oy)
    c = Image.new('RGBA', (24, 24), (0, 0, 0, 0)); c.alpha_composite(sp, (max(0, best[1]), max(0, best[2])), (max(0, -best[1]), max(0, -best[2]))); return c, best
def sheet(stand):   # stand: 방향 넷의 서 있는 장
    out = Image.new('RGBA', (72, 96), (0, 0, 0, 0))
    for d in range(4):
        b1 = cell(base, 1, d)
        for f in range(3):
            c = stand[d].copy(); bf = cell(base, f, d)
            if f != 1:
                for y in range(24):
                    for x in range(24):
                        if bf.getpixel((x, y)) != b1.getpixel((x, y)) and c.getpixel((x, y)) == b1.getpixel((x, y)): c.putpixel((x, y), bf.getpixel((x, y)))
            out.paste(c, (f * 24, d * 24))
    return out
COLS = [(200, 460), (460, 720), (720, 980), (980, 1240)]; ROWS = [(80, 320), (340, 580), (590, 830), (860, 1090)]
DIR = [0, 1, 2, 3]   # 표의 열: 정면, 왼쪽, 오른쪽, 뒤 = 게임 방향 0 아래, 1 왼쪽, 2 오른쪽, 3 위
for r, (y0, y1) in enumerate(ROWS):
    st = [None] * 4
    for cidx, (x0, x1) in enumerate(COLS):
        sp = snap(x0, y0, x1, y1); st[DIR[cidx]], b = fit(sp, cell(base, 1, DIR[cidx])); print(r + 1, cidx, sp.size, b)
    sheet(st).save(OUT % (r + 1))
# 5: 기본머리 좌우반전. 왼쪽·오른쪽 그림은 서로 바꿔서 뒤집고, 걷는 장은 왼발·오른발을 맞바꾼다
m = Image.new('RGBA', (72, 96), (0, 0, 0, 0))
for d in range(4):
    for f in range(3): m.paste(cell(base, 2 - f, [0, 2, 1, 3][d]).transpose(Image.FLIP_LEFT_RIGHT), (f * 24, d * 24))
m.save(OUT % 5)
