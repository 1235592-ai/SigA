"""슬롯머신 틀을 사용자가 손으로 고칠 수 있게 내보내고, 고친 것을 다시 들인다.
내보내기: python3 tools/slot_paint.py out <폴더>      → <폴더>/slot-up-edit.png, slot-down-edit.png (한 칸 8픽셀, 빈 곳은 자홍)
들이기:   python3 tools/slot_paint.py in <고친 up> <고친 down>   → assets/ui/slot-up.png, slot-down.png 을 덮어쓴다
- 그림은 가로 46칸, 세로 56칸. 릴 창 세 칸과 바깥은 자홍(#FF00FF)으로 두면 뚫린다
- 들일 때는 칸 가운데 색을 읽는다. 크기가 달라도 46×56칸으로 나눠 읽는다
- 들인 뒤에 build_slot.py 를 다시 돌리면 손으로 고친 것이 사라진다. 고친 원본은 assets/src/slot-up-edit.png, slot-down-edit.png 에 남긴다
"""
import sys, os, shutil
import numpy as np
from PIL import Image
Z, W, H = 8, 46, 56
if sys.argv[1] == 'out':
    os.makedirs(sys.argv[2], exist_ok=True)
    for n in ('up', 'down'):
        a = np.array(Image.open('assets/ui/slot-%s.png' % n).convert('RGBA')); o = np.zeros((H, W, 3), np.uint8); o[:] = (255, 0, 255)
        m = a[..., 3] > 0; o[m] = a[m][:, :3]
        Image.fromarray(np.repeat(np.repeat(o, Z, 0), Z, 1)).save('%s/slot-%s-edit.png' % (sys.argv[2], n))
else:
    for n, f in zip(('up', 'down'), sys.argv[2:4]):
        a = np.array(Image.open(f).convert('RGB')); out = np.zeros((H, W, 4), np.uint8); ch, cw = a.shape[0] / H, a.shape[1] / W
        for j in range(H):
            for i in range(W):
                c = a[int((j + .5) * ch), int((i + .5) * cw)]
                if c[0] > 200 and c[2] > 200 and c[1] < 80: continue
                out[j, i, :3] = c; out[j, i, 3] = 255
        Image.fromarray(out).save('assets/ui/slot-%s.png' % n); shutil.copy(f, 'assets/src/slot-%s-edit.png' % n); print(n, (out[..., 3] > 0).sum())
