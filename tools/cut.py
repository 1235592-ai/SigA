"""생성 그림(자홍 배경에 물건이 떨어져 놓인 장)을 게임용 도트로 자른다.
쓰는 법: python3 tools/cut.py <그림> <줄임 배수> <내보낼 폴더> [색 수]
- 배경: 테두리 색과 색조가 같은 칸(그림자 포함)
- 물건: 배경이 아닌 덩어리. 작은 것(글자, 표식)은 버린다
- 줄인 뒤 배경이 섞인 가장자리 칸은 외곽선 색으로 바꾼다
"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

OUTLINE = (26, 18, 22, 255)

def bg_mask(a, tol=0.17):
    s = a.sum(2).astype(float) + 1e-6
    ch = a / s[:, :, None]
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    c0 = np.median(border, 0); c0 = c0 / c0.sum()
    d = np.abs(ch - c0).sum(2)
    return (d < tol) & (s > 90)

def boxes_of(bg, min_size=70, merge=5):
    fg = ndimage.binary_dilation(~bg, iterations=merge)
    lab, n = ndimage.label(fg)
    out = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if w < min_size or h < min_size: continue
        out.append((max(0, s[1].start + merge), max(0, s[0].start + merge), s[1].stop - merge, s[0].stop - merge, i + 1))
    rows = sorted(out, key=lambda b: b[1])
    # 줄 단위로 묶어 왼쪽부터
    res, cur = [], []
    for b in rows:
        if cur and b[1] > max(c[3] for c in cur) - 40: res += sorted(cur); cur = []
        cur.append(b)
    return res + sorted(cur), lab

def cut(src, bg, lab, box, f, colors, mesh=False):
    """box = (x0, y0, x1, y1, 덩어리 번호 또는 None). mesh=True 는 철망처럼 구멍이 촘촘한 물건용."""
    x0, y0, x1, y1, idx = box
    c = src.crop((x0, y0, x1, y1)); m = bg[y0:y1, x0:x1].copy()
    if idx is not None and lab is not None: m |= (lab[y0:y1, x0:x1] != idx)
    w, h = c.size; nw, nh = max(1, round(w / f)), max(1, round(h / f))
    cov = np.array(Image.fromarray((~m * 255).astype('uint8')).resize((nw, nh), Image.BOX))
    out = np.zeros((nh + 2, nw + 2, 4), 'uint8')
    S = np.zeros((nh + 2, nw + 2), bool); E = np.zeros_like(S)
    if mesh:
        # 배경을 뺀 색만 평균 내고, 절반 가까이 덮인 칸을 살린다. 안쪽 구멍은 비워 둔다
        arr = np.array(c).astype(float) * (~m)[:, :, None]
        num = np.array([np.array(Image.fromarray(arr[:, :, k]).resize((nw, nh), Image.BOX)) for k in range(3)])
        den = np.maximum(cov / 255.0, 1e-3)
        rgb = np.clip(num / den, 0, 255).transpose(1, 2, 0).astype('uint8')
        q = np.array(Image.fromarray(rgb).quantize(colors, dither=Image.NONE).convert('RGBA'))
        out[1:-1, 1:-1] = q; S[1:-1, 1:-1] = cov >= 105
        out[~S] = 0
        sil = ndimage.binary_fill_holes(ndimage.binary_closing(S, iterations=2) | S)
        ring = ndimage.binary_dilation(S, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]]) & ~S & ~sil
        out[ring] = OUTLINE
        return Image.fromarray(out)
    q = np.array(c.resize((nw, nh), Image.BOX).quantize(colors, dither=Image.NONE).convert('RGBA'))
    solid = cov >= 250; edge = (cov >= 90) & ~solid
    out[1:-1, 1:-1] = q; S[1:-1, 1:-1] = solid; E[1:-1, 1:-1] = edge
    out[~S] = 0; out[E] = OUTLINE
    ring = ndimage.binary_dilation(S, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]]) & ~S & ~E
    out[ring] = OUTLINE
    return Image.fromarray(out)

def main(path, f, outdir, colors=24):
    src = Image.open(path).convert('RGB'); a = np.array(src).astype(int)
    bg = bg_mask(a); boxes, lab = boxes_of(bg)
    os.makedirs(outdir, exist_ok=True)
    stem = os.path.splitext(os.path.basename(path))[0]
    for k, b in enumerate(boxes):
        im = cut(src, bg, lab, b, f, colors); im.save(os.path.join(outdir, '%s-%02d.png' % (stem, k)))
        print(k, b[:4], im.size)

if __name__ == '__main__':
    main(sys.argv[1], float(sys.argv[2]), sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 24)
