"""잘라 낸 물건의 바깥 외곽선이 두 줄 이상인 곳을 한 줄로 깎는다.
쓰는 법: python3 tools/thin.py <그림.png> [그림2.png ...]   (그 자리에 덮어쓴다)
- 투명과 맞닿은 어두운 칸 중, 안쪽 이웃도 어둡고 그 너머에 몸통이 있는 칸만 지운다
- 원래 두 줄 굵기인 가는 물건(줄, 다리)은 너머가 투명이라 건드리지 않는다
"""
import sys
import numpy as np
from PIL import Image

def thin(im, passes=1, thr=50):
    a = np.array(im.convert('RGBA'))
    for _ in range(passes):
        h, w = a.shape[:2]
        p = np.zeros((h + 4, w + 4, 4), a.dtype); p[2:-2, 2:-2] = a
        op = p[..., 3] > 0
        dark = op & (p[..., :3].astype(int).sum(2) / 3 < thr)
        kill = np.zeros_like(op)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            out = ~np.roll(op, (-dy, -dx), (0, 1))          # 바깥쪽 이웃이 투명
            in1 = np.roll(dark, (dy, dx), (0, 1))            # 안쪽 이웃이 어두움
            in2 = np.roll(op, (2 * dy, 2 * dx), (0, 1))      # 그 너머에 몸통
            kill |= dark & out & in1 & in2
        if not kill.any(): break
        p[kill] = 0; a = p[2:-2, 2:-2]
    return Image.fromarray(a)

if __name__ == '__main__':
    for f in sys.argv[1:]:
        thin(Image.open(f)).save(f)
