# 포션 병 그림(assets/src/potion-bottles.png, 4줄×3칸 검은 선화)을 색 입히는 아이콘으로 바꾼다.
# 줄마다 같은 비율로 줄여서 작은 병·큰 병 크기 차이는 남긴다. 바닥을 맞춘다.
import sys, numpy as np, cv2
from PIL import Image
root = sys.argv[1] if len(sys.argv) > 1 else '.'
a = np.array(Image.open(root + '/assets/src/potion-bottles.png'))[..., 3]
ink = (a > 128).astype(np.uint8)
def runs(v, gap=20):
    r, s, p = [], v[0], v[0]
    for x in v[1:]:
        if x - p > gap: r.append((s, p)); s = x
        p = x
    return r + [(s, p)]
BOX, PAD = 512, 26
for ri, (y0, y1) in enumerate(runs(np.where(ink.any(1))[0])):
    band = ink[y0:y1 + 1]
    cells = []
    for x0, x1 in runs(np.where(band.any(0))[0]):
        c = band[:, x0:x1 + 1]; ys = np.where(c.any(1))[0]
        cells.append(c[ys[0]:ys[-1] + 1])
    sc = (BOX - PAD * 2) / max(max(c.shape) for c in cells)
    for ci, c in enumerate(cells):
        h, w = c.shape
        big = cv2.resize(c * 255, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        big = (cv2.GaussianBlur(big, (5, 5), 0) > 127).astype(np.uint8)
        cs, _ = cv2.findContours(big, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        ox, oy = (BOX - w * sc) / 2, BOX - PAD - h * sc
        d = []
        for k in cs:
            k = cv2.approxPolyDP(k, 1.2, True).reshape(-1, 2)
            if len(k) < 3: continue
            d.append('M' + 'L'.join(f'{x / 2 * sc + ox:.1f} {y / 2 * sc + oy:.1f}' for x, y in k) + 'Z')
        open(f'{root}/assets/icons/potion/b{ri + 1}{ci + 1}.svg', 'w').write(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {BOX} {BOX}"><path fill="currentColor" fill-rule="evenodd" d="{"".join(d)}"/></svg>')
        print(f'b{ri + 1}{ci + 1}', w, h, len(d))
