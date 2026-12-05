"""생성 그림을 도트 격자에 맞춰 선명하게 딴다. cut.py 는 평균을 내서 줄이기 때문에 색 경계가 번진다.
쓰는 법: python3 tools/snap.py <그림> <내보낼 폴더> [도트 한 칸 크기 어림값]
- 물건마다 그림 속 도트 격자(한 칸 크기와 시작 위치)를 찾는다: 색이 바뀌는 자리가 격자선에 가장 많이 걸리는 값
- 칸마다 가운데 쪽에서 가장 많이 나온 색 하나로 그 칸을 칠한다. 섞인 색을 만들지 않는다
- 배경이 절반 넘는 칸은 비운다. 외곽선을 따로 덧그리지 않는다
- 글자 딱지 같은 작은 덩어리는 먼저 지운다
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import bg_mask, boxes_of

def edges(rgb, axis):
    d = np.abs(np.diff(rgb.astype(int), axis=axis)).sum(2) > 50
    return d.sum(1 - axis).astype(float)          # 길이 n-1, i 와 i+1 사이 경계

def fit(e, p0):
    best = (-1, p0, 0.0)
    for p in np.arange(p0 * .8, p0 * 1.3, .02):
        for ph in np.arange(0, p, .5):
            pos = np.round(np.arange(ph, len(e), p)).astype(int) - 1
            pos = pos[(pos >= 0) & (pos < len(e))]
            if len(pos) < 3: continue
            s = (e[pos].sum() + .5 * e[np.clip(pos - 1, 0, len(e) - 1)].sum() + .5 * e[np.clip(pos + 1, 0, len(e) - 1)].sum()) / len(pos)
            if s > best[0]: best = (s, p, ph)
    return best[1], best[2]

def fit_phase(e, p):
    """칸 크기는 그대로 두고 시작 위치만 맞춘다."""
    best = (-1, 0.0)
    for ph in np.arange(0, p, .25):
        pos = np.round(np.arange(ph, len(e), p)).astype(int) - 1
        pos = pos[(pos >= 0) & (pos < len(e))]
        if len(pos) < 2: continue
        sc = (e[pos].sum() + .5 * e[np.clip(pos - 1, 0, len(e) - 1)].sum() + .5 * e[np.clip(pos + 1, 0, len(e) - 1)].sum()) / len(pos)
        if sc > best[0]: best = (sc, ph)
    return best[1]

def guess_pitch(rgb):
    runs = []
    for row in rgb[::5].astype(int):
        ch = np.flatnonzero(np.abs(np.diff(row, axis=0)).sum(1) > 60)
        runs += [d for d in np.diff(ch) if 3 < d < 80]
    if not runs: return 8.0
    h = np.bincount(runs); p = h.argmax()
    near = [r for r in runs if abs(r - p) <= 1]
    return float(np.mean(near))

def snap(src, bg, box, p0, lab=None, colors=40, fixed=False, bands=(), keep=0):
    """fixed=True: 격자를 찾지 않고 p0 칸으로 그대로 딴다(일부러 더 작게 딸 때).
    bands=(0.45,): 높이의 그 비율에서 위아래로 나눠 가로 격자를 따로 맞춘다(천막과 좌판처럼 위아래가 어긋난 물건).
    keep=0.34: 칸 전체에서 어두운 선 색이 그 비율을 넘으면 선으로 남긴다(한 칸보다 가는 선이 끊기지 않게)."""
    x0, y0, x1, y1, k = box
    c = src.crop((x0, y0, x1, y1)); m = bg[y0:y1, x0:x1].copy()
    if k is not None and lab is not None: m |= lab[y0:y1, x0:x1] != k
    q = c.quantize(colors, dither=Image.NONE); pal = np.array(q.getpalette()[:colors * 3]).reshape(-1, 3)
    idx = np.array(q).astype(int); idx[m] = colors                      # 배경은 따로 한 색
    rgb = np.array(c).copy(); rgb[m] = (255, 0, 255)
    H, Wd = idx.shape
    isdark = np.append(pal.sum(1) / 3 < 75, False)
    if fixed: px = py = p0; fx = fy = 0.0
    else: px, fx = fit(edges(rgb, 1), p0); py, fy = fit(edges(rgb, 0), p0)
    ys = np.arange(fy - py, H + py, py)
    cuts = [0] + [int(np.argmin(np.abs(ys - H * f))) for f in bands] + [len(ys) - 1]
    rows = []
    for bi in range(len(cuts) - 1):
        ja, jb = cuts[bi], cuts[bi + 1]
        if jb <= ja: continue
        if bands and not fixed:
            ra, rb = max(0, int(ys[ja])), min(H, int(ys[jb]))
            bx, bf = (px, fit_phase(edges(rgb[ra:rb], 1), px)) if rb - ra > 3 * px else (px, fx)
        else: bx, bf = px, fx
        if bf - fx > px / 2: bf -= px          # 띠끼리 한 칸 넘게 어긋나지 않게 가장 가까운 시작 위치로
        elif fx - bf > px / 2: bf += px
        xs = np.arange(bf - bx, Wd + bx, bx)
        out = np.zeros((jb - ja, len(xs) - 1, 4), np.uint8)
        for j in range(ja, jb):
            a, b = ys[j], ys[j + 1]; ya, yb = int(round(a + (b - a) * .2)), int(round(b - (b - a) * .2))
            ya, yb = max(ya, 0), min(max(yb, ya + 1), H)
            if ya >= H or yb <= 0: continue
            for i in range(len(xs) - 1):
                a, b = xs[i], xs[i + 1]; xa, xb = int(round(a + (b - a) * .2)), int(round(b - (b - a) * .2))
                xa, xb = max(xa, 0), min(max(xb, xa + 1), Wd)
                if xa >= Wd or xb <= 0: continue
                cell = idx[ya:yb, xa:xb].ravel()
                if cell.size == 0: continue
                cnt = np.bincount(cell, minlength=colors + 1)
                if cnt[colors] * 2 > cell.size: continue
                v = cnt[:colors].argmax()
                if keep and not isdark[v]:
                    full = idx[max(int(round(ys[j])), 0):min(int(round(ys[j + 1])), H), max(int(round(xs[i])), 0):min(int(round(xs[i + 1])), Wd)].ravel()
                    fc = np.bincount(full, minlength=colors + 1); solid = full.size - fc[colors]
                    dk = fc[:colors] * isdark[:colors]
                    if solid and dk.sum() >= keep * solid: v = dk.argmax()
                out[j - ja, i, :3] = pal[v]; out[j - ja, i, 3] = 255
        rows.append(out)
    w = max(r.shape[1] for r in rows)
    out = np.concatenate([np.pad(r, ((0, 0), (0, w - r.shape[1]), (0, 0))) for r in rows])
    op = out[..., 3] > 0
    if not op.any(): return Image.fromarray(out), px, py
    r = np.flatnonzero(op.any(1)); cc = np.flatnonzero(op.any(0))
    return Image.fromarray(out[r[0]:r[-1] + 1, cc[0]:cc[-1] + 1]), px, py

def load(path, drop_small=True):
    """그림을 읽어 (그림, 배경 마스크, 물건 상자들, 덩어리 번호판, 도트 한 칸 어림값)을 준다."""
    src = Image.open(path).convert('RGB'); a = np.array(src).astype(int)
    scale = max(1, round(max(a.shape[:2]) / 1500))
    bg = bg_mask(a)
    if drop_small:
        a = clean(a, bg, 26 * scale, 60 * scale); src = Image.fromarray(a.astype(np.uint8)); bg = bg_mask(a)
    boxes, lab = boxes_of(bg, min_size=70 * scale)
    return src, bg, boxes, lab, guess_pitch(np.array(src))

def clean(a, bg, maxh=26, maxw=60):
    lab, n = ndimage.label(~bg)
    c0 = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    for i, s in enumerate(ndimage.find_objects(lab)):
        if s[0].stop - s[0].start <= maxh and s[1].stop - s[1].start <= maxw:
            sub = a[s]; sub[lab[s] == i + 1] = c0
    return a

def main(path, outdir, p0=None, drop_small=True):
    src = Image.open(path).convert('RGB'); a = np.array(src).astype(int)
    scale = max(1, round(max(a.shape[:2]) / 1500))                       # 큰 그림은 덩어리 기준을 키운다
    bg = bg_mask(a)
    if drop_small:
        a = clean(a, bg, 26 * scale, 60 * scale); src = Image.fromarray(a.astype(np.uint8)); bg = bg_mask(a)
    boxes, lab = boxes_of(bg, min_size=70 * scale)
    if p0 is None:
        p0 = guess_pitch(np.array(src))
    os.makedirs(outdir, exist_ok=True); stem = os.path.splitext(os.path.basename(path))[0]
    print('pitch guess %.2f' % p0)
    for k, b in enumerate(boxes):
        im, px, py = snap(src, bg, b, p0, lab)
        im.save(os.path.join(outdir, '%s-%02d.png' % (stem, k))); print(k, im.size, 'pitch %.2f %.2f' % (px, py))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else None)
