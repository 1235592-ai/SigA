"""슬롯머신 화면용 틀 두 장(손잡이 올린 것, 내린 것)과 카드 뒷면을 만든다. 슬롯 틀은 사용자가 손으로 고친 뒤에는 다시 만들지 않는다(slot_paint.py 참고. 이 파일을 돌리면 덮어쓴다). 쓰는 법: python3 tools/build_slot.py   (저장소 맨 위에서)
원본 assets/src/casino-slot-a.png → assets/ui/slot-up.png, slot-down.png
- 원본 도트 한 칸(12.9픽셀쯤)을 그림 한 칸으로 옮긴다. 두 장이 겹치게 같은 상자, 같은 격자로 딴다
- 릴 창 세 칸은 배경색이라 뚫린다. 화면에서는 틀 뒤에 릴을 깐다(js/main.js 의 W.slot)
- 칸마다 가운데 쪽에서 가장 많은 색 하나를 고른다(섞지 않는다)
"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import bg_mask

P = 12.9                      # 원본 도트 한 칸
BOX = {'down': (141, 134), 'up': (874, 134)}   # 몸통 왼쪽 위 모서리. 왼쪽 그림이 손잡이 내린 것
W, H = 46, 56                 # 칸 수
src = Image.open('assets/src/casino-slot-a.png').convert('RGB'); a = np.array(src); bg = bg_mask(a.astype(int))
os.makedirs('assets/ui', exist_ok=True)
for name, (x0, y0) in BOX.items():
    out = np.zeros((H, W, 4), np.uint8)
    for j in range(H):
        for i in range(W):
            xa, xb = int(round(x0 + (i + .25) * P)), int(round(x0 + (i + .75) * P)); ya, yb = int(round(y0 + (j + .25) * P)), int(round(y0 + (j + .75) * P))
            if xb > a.shape[1] or yb > a.shape[0]: continue
            if bg[ya:yb, xa:xb].mean() > .5: continue
            c = a[ya:yb, xa:xb].reshape(-1, 3) // 8 * 8; u, n = np.unique(c, axis=0, return_counts=True)
            v = u[n.argmax()]
            if v[0] > 180 and v[2] > 180 and v[1] < 90: continue          # 배경 찌꺼기
            out[j, i, :3] = v; out[j, i, 3] = 255
    Image.fromarray(out).save('assets/ui/slot-%s.png' % name); print(name, (out[..., 3] > 0).sum())

# 카드 뒷면(작은 것): assets/src/casino-card-a.png 의 첫 물건 → assets/ui/card-back.png. 블랙잭에서 엎어 둔 카드로 쓴다
import snap
csrc, cbg, cboxes, clab, cp0 = snap.load('assets/src/casino-card-a.png')
snap.snap(csrc, cbg, tuple(cboxes[0]), cp0, clab, keep=.34)[0].save('assets/ui/card-back.png')
