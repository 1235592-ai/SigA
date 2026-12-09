"""장소 장면용 그림을 원본(assets/src)에서 다시 뽑아 assets/objects/pl, assets/tiles 에 넣는다.
쓰는 법: python3 tools/build_places.py        (저장소 맨 위에서)
- 물건은 snap.py 로 격자에 맞춰 딴다. 방에 비해 큰 것은 칸 크기를 고정해 더 작게 딴다
- 바닥·벽 타일은 평균으로 줄인 뒤 줄눈을 눌러 쓴다
- 끝에 js/pl-files.js (불러올 그림 목록) 를 쓴다
"""
import os, sys, colorsys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import snap
from scipy import ndimage
from thin import thin

SRC, OBJ, TIL = 'assets/src/', 'assets/objects/pl/', 'assets/tiles/'
os.makedirs(OBJ, exist_ok=True)
made = []

# 원본 → [(번호, 이름, 옵션)]  옵션: colors=격자로 딸 때 물건 하나에 쓰는 색 수(기본 40. 색 많은 물건은 200), g=그 장의 실제 도트 한 칸 크기(픽셀). avg 의 크기를 격자 그림 대신 이 값으로 잰다(격자 찾기가 한쪽 축에서 빗나가는 물건용), half=실제 도트 격자(큰 격자의 절반)로 딴다, avg=(a, b) 실제 격자로 딴 크기의 a/b 배로 원본을 평균으로 줄이고 섞인 색을 격자 그림의 색으로 되돌린다(표의 ⑥ "평균 + 또렷하게". 사용자가 가게·좌판은 이 방식으로 정했다), s=(a, b) 격자대로 딴 그림을 a/b 배로 줄이거나 늘린다(먼저 제대로 따고 크기는 그다음에 맞춘다. 사용자 지시), p=칸 크기 고정(격자를 안 찾는다. 예전 것만 쓴다), bands=위아래 나눠 따기(지금은 안 쓴다. 통째로 따는 쪽이 더 반듯했다), crop=(x0,y0,x1,y1 비율)로 상자 줄이기
SHEETS = {
    'plaza-a': [(2, 'gate', {}), (5, 'lamp', {}), (6, 'planter', {}), (7, 'bench', {})],
    'plaza-b': [(0, 'billboard', {}), (1, 'fountain', {}), (5, 'planter2', {})],
    'lobby-a': [(0, 'counter', {'p': 11}), (1, 'screen', {'p': 10}), (2, 'desk', {'p': 11}), (3, 'checkup', {'p': 10})],
    'lobby-b': [(0, 'chairs', {'p': 11}), (1, 'ticket', {'p': 10}), (2, 'plant', {'p': 10}), (3, 'sign', {'p': 10}), (4, 'elevator', {})],
    'park-a': [(0, 'subway', {}), (1, 'bench-wood', {}), (2, 'lamp-round', {}), (3, 'tree', {}), (4, 'planter-flower', {}), (5, 'drink', {})],
    'gym-a': [(0, 'sandbag', {}), (1, 'dummy', {}), (2, 'target', {}), (3, 'rack', {}), (4, 'case-sword', {}), (5, 'case-ring', {}), (6, 'case-orb', {}), (7, 'locker', {})],
    'gym-b': [(0, 'm-crystal', {}), (3, 'm-tablet', {}), (4, 'm-cushion', {}), (5, 'm-incense', {'top': 1}), (6, 'm-orb', {})],   # 마력 수련 가구(2026-12-07 받음). 수정 받침과 각인판은 비슷한 것이 둘씩이라 하나씩만 쓴다
    'market-b': [(0, 'stall', {}), (1, 'cart', {}), (2, 'lantern', {}), (3, 'table-plastic', {}), (4, 'boxes', {}), (5, 'drum', {})],
    'tavern-a': [(0, 'bar-a', {}), (1, 'bottles-a', {}), (2, 'table-a', {}), (3, 'barrel-a', {}), (4, 'board-a', {}), (5, 'walllamp-a', {})],
    'tavern-b': [(0, 'bar-b', {}), (1, 'bottles-b', {}), (2, 'table-b', {}), (3, 'barrel-b', {}), (4, 'board-b', {}), (5, 'walllamp-b', {})],
    'shop-a': [(1, 'toolshelf-a', {'s': (3, 4)}), (2, 'seedstall', {'s': (3, 4)}), (3, 'shop-a', {}), (4, 'shop-shut', {})],
    'shop-d': [(0, 'toolshelf', {'s': (3, 4)})],   # 상점가 소품은 기능이 없어서 작게 딴다(사용자 지시)
    'shop-e': [(0, 'forge', {'s': (3, 4)}), (1, 'anvil', {'s': (3, 4)})],
    'shop-f': [(0, 'stall-empty', {'s': (3, 4)}), (1, 'sack-bean', {'p': 24}), (2, 'sack-flower', {'p': 24}), (3, 'sack-leaf', {'p': 24}), (4, 'seedlings', {'s': (3, 4)})],
    'shop-g': [(0, 'shop-g', {})],
    'shop-h': [(0, 'stall-shut', {})],
    'shop-i': [(0, 'shop-vulcan', {'half': 1, 'avg': (3, 4)}), (1, 'shop-jewel', {'half': 1, 'avg': (3, 4)}), (2, 'shop-witch', {'half': 1, 'avg': (3, 4)}), (3, 'shop-farm', {'half': 1, 'avg': (3, 4)})],   # 가게는 실제 격자로 딴 뒤 4분의 3으로 줄여 가로 4칸쯤. 사용자: 가게니까 크고 굵어도 된다   # 10구역 가게 넷: 벌컨 공방, 지도윤 세공점, 마녀 포션 가게, 곽상길 농자재상
    # 물건을 파는 자리(2026-12-07 받음). 가게처럼 크게 딴다. 여러 장 가운데 물건마다 나은 쪽을 골랐다
    'market-e': [(0, 'stall-grocer', {'half': 1, 'avg': (1, 2)}), (1, 'stall-rift', {'half': 1, 'avg': (1, 2)}), (2, 'stall-food', {'half': 1, 'avg': (1, 2)})],   # 3분의 2 에서 2분의 1 로 더 줄였다(사용자: 너무 크다, 2026-12-07)
    'market-d': [(3, 'mat-goods', {'half': 1, 'avg': (1, 2)})],
    'casino-b': [(3, 'bingo', {'half': 1, 'avg': (1, 2)})],   # 자리를 넓히려고 줄였다(사용자 지시)
    'casino-c': [(0, 'pawn-front', {'half': 1, 'avg': (3, 4)}), (1, 'chipper-a', {'half': 1, 'avg': (1, 2)})],
    'casino-d': [(1, 'chipper-b', {'half': 1, 'avg': (1, 2)}), (2, 'prize', {'half': 1, 'avg': (1, 2)})],
    # 얼리 골드 바와 벽 장식(2026-12-07 받음). g 는 그 장의 실제 도트 한 칸(픽셀). 크기를 이 값으로 잰다
    'casino-e': [(0, 'c-shelf-a', {'half': 1, 'g': 5.15, 'avg': (3, 7)}), (1, 'c-shelf-b', {'half': 1, 'g': 5.15, 'avg': (3, 7)}), (2, 'c-emblem', {'half': 1, 'g': 5.15, 'avg': (3, 7)}),
                 (3, 'c-bar', {'half': 1, 'g': 5.15, 'avg': (3, 8)}), (4, 'c-stool', {'half': 1, 'g': 5.15, 'avg': (3, 7)})],
    'casino-f': [(0, 'c-banner', {'half': 1, 'g': 5.15, 'avg': (1, 2)}), (1, 'c-sconce', {'half': 1, 'g': 5.15, 'avg': (1, 2)}), (2, 'c-painting', {'half': 1, 'g': 5.15, 'avg': (1, 2)})],
    # 만물상(2026-12-07 받음). 두 장에서 물건마다 고르고, 여럿 놓는 게 자연스러운 것은 둘 다 쓴다
    'junk-b': [(0, 'j-counter', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (1, 'j-case', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (2, 'j-scale', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (3, 'j-shelf', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (4, 'j-hang-a', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (5, 'j-pile-a', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (6, 'j-chest-a', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (7, 'j-mask-a', {'half': 1, 'g': 5.3, 'avg': (1, 2)}), (8, 'j-mask-b', {'half': 1, 'g': 5.3, 'avg': (1, 2)})],
    'junk-c': [(3, 'j-wallshelf', {'half': 1, 'g': 4.9, 'avg': (1, 2)}), (4, 'j-hang-b', {'half': 1, 'g': 4.9, 'avg': (1, 2)}), (5, 'j-pile-b', {'half': 1, 'g': 4.9, 'avg': (1, 2)})],   # 가면과 궤짝은 비슷한 것이 겹쳐서 첫 장 것만 쓴다(사용자 지시)
    'casino-junk-a': [(0, 'slot', {}), (1, 'blackjack', {}), (2, 'cardtable', {}), (3, 'roulette', {}), (4, 'column', {}), (5, 'stool', {}),
                      (8, 'planks', {}), (9, 'firedrum', {}), (10, 'junk-a', {}), (11, 'junk-b', {}), (12, 'register', {'crop': (.49, 0, 1, 1)}),
                      (13, 'hanging', {}), (14, 'pots', {}), (15, 'rug', {}), (6, '_carpet', {}), (7, '_darkwall', {})],
    'night-a': [(2, 'neon-spiral', {}), (4, 'barred', {}), (5, 'trash-a', {}), (12, 'planks-b', {}), (13, 'firedrum-b', {}), (10, 'pots-b', {}), (0, 'neon-dia', {})],
    'night-c': [(4, 'junkdoor', {'p': 7.8}), (1, 'neon-gem', {}), (2, 'neon-bolt', {}), (3, 'planks-s', {}), (0, 'casino-front', {})],
    'night-b': [(2, 'neon-moon', {}), (4, 'gate-gold', {}), (5, 'pawn', {}), (7, 'trash-b', {}), (11, 'planks-c', {}), (12, 'burnbarrel', {})],
}

def save(im, name):
    im.save(OBJ + name + '.png'); made.append('objects/pl/' + name); return im

def hue(im, deg, rows=None, sat=.35):
    a = np.array(im.convert('RGBA')).astype(float) / 255; o = a.copy()
    for y in range(a.shape[0] if rows is None else rows):
        for x in range(a.shape[1]):
            r, g, b, al = a[y, x]
            if al == 0: continue
            h, s, v = colorsys.rgb_to_hsv(r, g, b)
            if s > sat and (h < .06 or h > .92): o[y, x, :3] = colorsys.hsv_to_rgb((h + deg / 360) % 1, s * .9, v)
    return Image.fromarray((o * 255).round().astype(np.uint8))

def tone(im, mul=1.0, sat=1.0, tint=None, k=.2):
    a = np.array(im.convert('RGBA')).astype(float); g = a[..., :3].mean(2, keepdims=True); a[..., :3] = (g + (a[..., :3] - g) * sat) * mul
    if tint is not None: a[..., :3] = a[..., :3] * (1 - k) + np.array(tint) * k
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))

def woodmask(a):
    r, g, b, al = [a[..., i].astype(float) for i in range(4)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    return (al > 0) & (mx > 70) & (r > g) & (g > b) & ((mx - mn) / np.maximum(mx, 1) > .3)

def match(im, ref, lift=1.08):
    """나무색만 ref 의 색조로 옮긴다. 밝고 어두운 차이는 남긴다."""
    a = np.array(im.convert('RGBA')).astype(float); r = np.array(ref.convert('RGBA')).astype(float)
    ma, mr = woodmask(a), woodmask(r)
    if ma.sum() < 8 or mr.sum() < 8: return im
    la, lr = a[ma][:, :3].sum(1), r[mr][:, :3].sum(1)
    qa, qr = np.quantile(la, [.1, .5, .9]), np.quantile(lr, [.1, .5, .9])
    ca = np.array([np.median(a[ma][np.abs(la - q) < 30][:, :3], 0) for q in qa]); cr = np.array([np.median(r[mr][np.abs(lr - q) < 30][:, :3], 0) for q in qr])
    out = a.copy(); l = a[..., :3].sum(2)
    for c in range(3):
        d = np.interp(l, qa, cr[:, c] - ca[:, c]); out[..., c] = np.where(ma, (a[..., c] + d) * lift, a[..., c])
    return Image.fromarray(out.clip(0, 255).round().astype(np.uint8))

# ---------- 물건
got = {}
for sheet, items in SHEETS.items():
    src, bg, boxes, lab, p0 = snap.load(SRC + sheet + '.png')
    for i, name, o in items:
        b = list(boxes[i])
        if 'crop' in o:
            x0, y0, x1, y1 = b[:4]; f = o['crop']; w, h = x1 - x0, y1 - y0
            b[:4] = [int(x0 + w * f[0]), int(y0 + h * f[1]), int(x0 + w * f[2]), int(y0 + h * f[3])]
        im, px, py = snap.snap(src, bg, tuple(b), o.get('p', 10 if o.get('half') else p0), lab, colors=o.get('colors', 40), fixed='p' in o, bands=o.get('bands', ()), keep=.34, half=bool(o.get('half')))   # 가는 선 지키기(사용자가 표에서 고름)
        if 'avg' in o:
            ref = snap.snap(src, bg, tuple(b), 10, lab, colors=200, keep=.34, half=True)[0]; n, dn = o['avg']
            sz = (round((b[2] - b[0]) / o['g'] * n / dn), round((b[3] - b[1]) / o['g'] * n / dn)) if 'g' in o else (round(ref.width * n / dn), round(ref.height * n / dn))
            im = snap.crisp(snap.average(src, bg, tuple(b), lab, sz), ref)
        elif 's' not in o: im = thin(im)
        z = np.array(im); mg = (z[..., 0] > 190) & (z[..., 2] > 190) & (z[..., 1] < 70) & (np.abs(z[..., 0].astype(int) - z[..., 2]) < 50); z[mg] = 0; im = Image.fromarray(z)   # 남은 자홍 얼룩. 배경색에 아주 가까운 것만 지운다(밝은 보라 천막을 배경으로 잘못 지운 적이 있다)
        tp = np.pad(z[..., 3] == 0, 1, constant_values=True); out = tp[:-2, 1:-1] | tp[2:, 1:-1] | tp[1:-1, :-2] | tp[1:-1, 2:]   # 빈칸에 맞닿은 분홍 점은 배경 찌꺼기다. 외곽선 안쪽의 보라·분홍은 건드리지 않는다
        z[(z[..., 0] > 150) & (z[..., 2] > 150) & (z[..., 1] < 100) & out & (z[..., 3] > 0)] = 0; im = Image.fromarray(z)
        z = np.array(im)                                            # 가장자리에 한두 점만 삐져나온 줄은 잘라 낸다
        while z.shape[0] > 4 and (z[-1, :, 3] > 0).sum() < 3: z = z[:-1]
        while z.shape[0] > 4 and (z[0, :, 3] > 0).sum() < 2 and not o.get('top'): z = z[1:]   # top: 위로 솟은 가는 것(향)이 있는 물건은 안 자른다
        im = Image.fromarray(z)
        if 's' in o: im = thin(snap.rescale(im, *o['s']))
        got[name] = im; print('%-14s %-16s %3dx%-3d 칸 %.1f' % (sheet, name, im.width, im.height, px))

# 색 맞추기와 변형
for n in ('bar', 'bottles', 'table', 'barrel', 'board'):
    got[n + '-b'] = match(got[n + '-b'], got['bar-a'])
k = int(got['stall'].height * .46)
got['stall-blue'] = hue(got['stall'], 215, k); got['stall-green'] = hue(got['stall'], 120, k)
got['slot-blue'] = hue(got['slot'], 215, sat=.5)
got['neon-moon-off'] = tone(got['neon-moon'], .4, .2)
got['shop-g-dim'] = tone(got['shop-g'], .62, .5)
got['pawn-front-dim'] = tone(got['pawn-front'], .5, .3, (30, 34, 60), .25)   # 전당포 쉬는 날
for n in ('vulcan', 'jewel', 'witch', 'farm'): got['shop-%s-dim' % n] = tone(got['shop-' + n], .55, .45, (40, 48, 80), .25)   # 쉬는 날: 불 꺼진 모습
def strip_edge(im, frac=.8, passes=1, thr=62):
    """벽 조각의 둘레 외곽선을 지운다(위쪽 frac 만큼만). 벽에 박힌 것처럼 보이게."""
    a = np.array(im.convert('RGBA')); h = int(a.shape[0] * frac)
    for _ in range(passes):
        op = np.pad(a[..., 3] > 0, 1); edge = ~(op[:-2, 1:-1] & op[2:, 1:-1] & op[1:-1, :-2] & op[1:-1, 2:])
        dark = (a[..., 3] > 0) & (a[..., :3].astype(int).sum(2) / 3 < thr); k = dark & edge; k[h:] = False; a[k] = 0
    return Image.fromarray(a)
# 문·창문(2026-12-07). 따서 사용자에게 넘긴 것을 사용자가 손으로 다듬어 돌려준 10배 그림이다. 칸 400×400 에서 그대로 줄여 쓴다. 유리를 지운 창은 뒤가 비친다
ds = np.array(Image.open(SRC + 'door-set.png').convert('RGBA'))[5::10, 5::10]
for k, name in enumerate(['door-wood', 'door-steel', 'door-white', 'win-wood', 'win-bars', 'win-paper', 'junk-door', 'win-bars-b', 'win-grid', 'win-nine', 'crates']):
    c = ds[k // 6 * 40:k // 6 * 40 + 40, k % 6 * 40:k % 6 * 40 + 40].copy()
    if name == 'junk-door': c[(c[..., :3] > 250).all(2)] = 0   # 등불 꼭대기에 남은 흰 점 하나(사용자: 지워라)
    ys, xs = np.where(c[..., 3] > 0)
    got[name] = Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]); print('%-14s %-16s %3dx%-3d' % ('door-set', name, got[name].width, got[name].height))
z = np.array(got['door-steel']); hole = ndimage.binary_fill_holes(z[..., 3] > 0) & (z[..., 3] == 0); z[hole] = (14, 13, 20, 255)   # 레이븐 바 문: 비워 둔 창은 일단 검게(사용자). 문은 3분의 4 로 키운다(점이 커져도 된다고 함)
got['door-raven'] = snap.rescale(Image.fromarray(z), 4, 3)
z = np.array(got['win-nine']).astype(float); rgb = z[..., :3]; lum = rgb.mean(2); on = z[..., 3] > 0   # 만물상 창: 창살을 나무색으로, 유리는 따뜻한 불빛으로, 둘레에 빛이 번진다
glass = on & (rgb[..., 2] > rgb[..., 0] + 25); frame = on & ~glass & (lum > 45)
rgb[frame] = (lum[frame] / lum[frame].max())[:, None] * np.array([150, 96, 58]) + np.array([20, 10, 6])
t = ((lum[glass] - lum[glass].min()) / max(1, np.ptp(lum[glass])))[:, None]; rgb[glass] = (1 - t) * np.array([238, 158, 66]) + t * np.array([255, 232, 160])
P_ = 11; big = np.zeros((z.shape[0] + P_ * 2, z.shape[1] + P_ * 2, 4)); gm = np.zeros(big.shape[:2]); gm[P_:-P_, P_:-P_] = glass
gl = ndimage.gaussian_filter(gm, 4.6); gl = np.round(np.minimum(1, gl / gl.max() * 1.5) * 6) / 6      # 다섯 단으로 끊어 도트처럼 번지게
big[..., :3] = (255, 196, 110); big[..., 3] = gl * 150
sub = big[P_:-P_, P_:-P_]; sub[on] = np.concatenate([rgb, z[..., 3:]], 2)[on]
got['win-warm'] = Image.fromarray(big.clip(0, 255).astype(np.uint8))
z = np.array(got['junk-door']).astype(float); lamp = (np.abs(z[..., :3] - (185, 173, 156)).sum(2) < 12) & (z[..., 3] > 0); lamp[:, :21] = False
for n in ('junk-door', 'win-bars-b'): got[n] = tone(got[n], .95, .7, (120, 128, 122), .12)      # 13구역에 놓는 것
z = np.array(got['junk-door']).astype(float)   # 만물상 문 옆 등불에도 따뜻한 빛(사용자). 안개 빛으로 물들인 뒤에 켠다
z[lamp, :3] = (255, 214, 130); Q_ = 8; big = np.zeros((z.shape[0] + Q_ * 2, z.shape[1] + Q_ * 2, 4)); gm = np.zeros(big.shape[:2]); gm[Q_:-Q_, Q_:-Q_] = lamp
gl = ndimage.gaussian_filter(gm, 3.4); gl = np.round(np.minimum(1, gl / gl.max() * 1.5) * 5) / 5; gl[-Q_:] = 0      # 바닥선 아래로는 안 번진다
big[..., :3] = (255, 196, 110); big[..., 3] = gl * 185; sub = big[Q_:-Q_, Q_:-Q_]; sub[z[..., 3] > 0] = z[z[..., 3] > 0]
got['junk-door'] = Image.fromarray(big[:-Q_].clip(0, 255).astype(np.uint8))
got['junkdoor'] = strip_edge(got['junkdoor'])
got['junkdoor'] = tone(got['junkdoor'], .95, .7, (120, 128, 122), .12)      # 13구역 안개 빛에 맞춘다. 창의 불빛은 남긴다

# ---------- 레이븐 바 까마귀 (사용자가 준 도트. 흰 배경, 한 칸 20.82픽셀이라 칸 그대로 옮긴다)
def raven_px():
    a = np.array(Image.open(SRC + 'raven-a.jpg').convert('RGB')).astype(int); p, fx, fy = 20.82, 6.5, 7.5
    xs = np.arange(fx - p, a.shape[1] + p, p); ys = np.arange(fy - p, a.shape[0] + p, p)
    out = np.zeros((len(ys) - 1, len(xs) - 1, 4), np.uint8)
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            c = a[max(int(ys[j] + p * .25), 0):int(ys[j + 1] - p * .25), max(int(xs[i] + p * .25), 0):int(xs[i + 1] - p * .25)].reshape(-1, 3)
            if len(c) == 0: continue
            m = np.median(c, 0)
            if m.sum() > 690: continue
            g = int(round(m.mean() / 8) * 8); out[j, i] = (g, g, g, 255)
    op = out[..., 3] > 0; r = np.flatnonzero(op.any(1)); c = np.flatnonzero(op.any(0))
    return out[r[0]:r[-1] + 1, c[0]:c[-1] + 1]

def raven_sign(rv, board, line, fill, frame=(26, 18, 22), glow=None):
    """까마귀를 반으로 줄여 윤곽선만 딴 걸 판에 얹은 매다는 간판."""
    m = rv[..., 3] > 0; lt = m & (rv[..., 0] >= 104)
    m = np.pad(m, ((0, m.shape[0] % 2), (0, m.shape[1] % 2))); lt = np.pad(lt, ((0, lt.shape[0] % 2), (0, lt.shape[1] % 2)))
    h, w = m.shape[0] // 2, m.shape[1] // 2
    hm = m.reshape(h, 2, w, 2).sum((1, 3)) >= 2; hl = lt.reshape(h, 2, w, 2).sum((1, 3)) >= 2
    pd = np.pad(hm, 1); edge = hm & ~(pd[:-2, 1:-1] & pd[2:, 1:-1] & pd[1:-1, :-2] & pd[1:-1, 2:])
    W, H, top = w + 6, h + 6, 5
    o = np.zeros((H + top, W, 4), np.uint8)
    o[0:2, 1:W - 1] = (*frame, 255)                                   # 가로대
    for x in (4, W - 5): o[2:top, x] = (*frame, 255)                  # 고리
    o[top:, :] = (*frame, 255); o[top + 1:-1, 1:-1] = (*board, 255)
    for cy, cx in ((top, 0), (top, W - 1), (H + top - 1, 0), (H + top - 1, W - 1)): o[cy, cx] = 0
    y0, x0 = top + 3, 3
    if glow is not None:
        g = np.pad(hm, 1); near = (g[:-2, 1:-1] | g[2:, 1:-1] | g[1:-1, :-2] | g[1:-1, 2:]) & ~hm
        for y, x in zip(*np.where(near)):
            if 0 <= y0 + y < H + top - 1 and 0 < x0 + x < W - 1: o[y0 + y, x0 + x] = (*glow, 255)
    for y, x in zip(*np.where(hm)): o[y0 + y, x0 + x] = (*fill, 255)
    for y, x in zip(*np.where(edge | hl)): o[y0 + y, x0 + x] = (*line, 255)
    return Image.fromarray(o)


def raven_wall(line=(232, 190, 92)):
    """벽에 거는 나는 까마귀(사용자가 준 도트, 베이지 배경). 칸 그대로 옮기고 문양처럼 보이게 둘레에 한 줄을 두른다."""
    a = np.array(Image.open(SRC + 'raven-b.jpg').convert('RGB')).astype(int); p, fx, fy = 20.8, 9.5, 19.5; bgc = a[5, 5]
    xs = np.arange(fx - p, a.shape[1] + p, p); ys = np.arange(fy - p, a.shape[0] + p, p)
    out = np.zeros((len(ys) - 1, len(xs) - 1, 4), np.uint8)
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            c = a[max(int(ys[j] + p * .25), 0):int(ys[j + 1] - p * .25), max(int(xs[i] + p * .25), 0):int(xs[i + 1] - p * .25)].reshape(-1, 3)
            if len(c) == 0: continue
            m = np.median(c, 0)
            if np.abs(m - bgc).sum() < 90: continue
            out[j, i] = (*(np.round(m / 8) * 8).clip(0, 255).astype(int), 255)
    op = out[..., 3] > 0; r = np.flatnonzero(op.any(1)); c = np.flatnonzero(op.any(0)); out = out[r[0]:r[-1] + 1, c[0]:c[-1] + 1]
    out = np.pad(out, ((1, 1), (1, 1), (0, 0))); op = out[..., 3] > 0; g = np.pad(op, 1)
    near = (g[:-2, 1:-1] | g[2:, 1:-1] | g[1:-1, :-2] | g[1:-1, 2:]) & ~op
    out[near] = (*line, 255)
    return Image.fromarray(out)

# ---------- 관리청 로비 물건(2026-12-09). 격자대로 따서 넘긴 것을 사용자가 다듬어 돌려준 10배 그림. 덩어리를 왼쪽 위부터 차례로 읽는다
ls = np.array(Image.open(SRC + 'lobby-set.png').convert('RGBA'))[5::10, 5::10]; lon = ls[..., 3] > 0
llab, _ = ndimage.label(ndimage.binary_dilation(lon, iterations=2))
LB = ['counter-glass', 'counter-glass-b', 'counter-desk', 'desk-small', 'plaque', 'bench', 'carpet', 'clock', 'board', 'umbrella', 'board-b', 'chairs-side', 'rope', 'rope-s', 'cooler', 'umbrella-l', 'cabinet', 'cooler-s']
lsl = ndimage.find_objects(llab); assert len(lsl) == len(LB), len(lsl)
for k, sl in enumerate(lsl):
    c = ls[sl].copy(); c[(llab[sl] != k + 1) | ~lon[sl]] = 0; ys, xs = np.where(c[..., 3] > 0); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    if LB[k].startswith('counter-glass'):      # 유리는 비치게 한다(뒤에 선 사람이 보이도록. 임시)
        f = c.astype(int); gl = (f[..., 2] > f[..., 0] + 40) & (f[..., 2] > f[..., 1] + 40) & (f[..., :3].sum(2) > 420); c[gl, 3] = 70
    got['lb-' + LB[k]] = Image.fromarray(c) if LB[k] not in ('bench', 'board') else snap.rescale(Image.fromarray(c), 3, 4); print(   # 큰 의자와 큰 게시판은 4분의 3으로 줄여 쓴다(사용자)
        '%-14s %-16s %3dx%-3d' % ('lobby-set', LB[k], c.shape[1], c.shape[0]))
got['raven-wall'] = raven_wall()
rv = raven_px()
got['raven-sign'] = raven_sign(rv, (196, 150, 96), (20, 14, 22), (20, 14, 22), (70, 42, 24))   # 나무 판에 검은 그림자(사용자가 표에서 고름)
for n, im in got.items():
    if not n.startswith('_'): save(im, n)

# ---------- 타일
def stile(sheet, box, trim=8, n=32, soft=1.0, mul=1.0, colors=12):
    s = Image.open(SRC + sheet + '.png').convert('RGB'); x0, y0, x1, y1 = box
    a = np.array(s.crop((x0 + trim, y0 + trim, x1 - trim, y1 - trim)).resize((n, n), Image.BOX).quantize(colors).convert('RGB')).astype(float)
    b = np.median(a.reshape(-1, 3), 0); a = (b + (a - b) * soft) * mul
    return Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert('RGBA')

def tsave(im, name):
    im.save(TIL + name + '.png'); made.append('tiles/' + name); return im

def slabs(base, d=9, n=32):
    t = np.tile(np.array(base, float), (n, n, 1)); t[n - 1, :] -= d; t[:, n - 1] -= d; t[0, :] += 4; t[:, 0] += 4
    return Image.fromarray(t.clip(0, 255).astype(np.uint8)).convert('RGBA')

def unframe(im, t=2):
    a = np.array(im)
    for k in range(t - 1, -1, -1):
        a[:, k] = a[:, k + 1]; a[:, -1 - k] = a[:, -2 - k]; a[k] = a[k + 1]; a[-1 - k] = a[-2 - k]
    return Image.fromarray(a)

F = 'street-floor-a'
# 광장 판석: 한 장만 잘라 줄눈을 보일 듯 말 듯
s32 = np.array(stile(F, (813, 185, 1078, 453), trim=6, colors=16)).astype(float)[1:17, 1:17]
b = np.median(s32[2:13, 2:13, :3].reshape(-1, 3), 0); s32[..., :3] = b + (s32[..., :3] - b) * .22
tsave(Image.fromarray(s32.round().astype(np.uint8)), 'pl-slab')
# 실내 벽(로비·수련실): 위 띠, 몸통, 굽도리를 세로 48칸으로
wa = np.array(Image.open(SRC + F + '.png').convert('RGB').crop((119, 187, 366, 450)).resize((32, 34), Image.BOX).quantize(16).convert('RGB'))
col = np.concatenate([wa[0:3, 16], np.repeat(wa[10:11, 16], 40, 0), wa[29:34, 16]])
tsave(Image.fromarray(np.repeat(col[:, None, :], 16, 1).astype(np.uint8)).convert('RGBA'), 'pl-wall-in')
tsave(slabs([201, 196, 198]), 'pl-floor-lobby'); tsave(slabs([190, 186, 190]), 'pl-floor-gym'); tsave(slabs((75, 117, 198), 14), 'pl-mat')
tsave(stile(F, (1165, 566, 1424, 836), soft=.6), 'pl-asph'); tsave(stile(F, (1165, 566, 1424, 836), soft=.6, mul=.85), 'pl-asph-dark')
tsave(stile(F, (1165, 184, 1425, 452), soft=.7, mul=.8), 'pl-brick'); tsave(stile(F, (1165, 184, 1425, 452), soft=.8, mul=.55), 'pl-brick-dark')
tsave(stile(F, (813, 566, 1078, 836), soft=.45, mul=1.12), 'pl-cobble'); tsave(stile(F, (113, 566, 372, 836), soft=.6, mul=.92), 'pl-conc')
# 공원 벽돌 길
br = np.array(Image.open(SRC + 'park-a.png').convert('RGB').crop((1062, 708, 1278, 900)).resize((27, 24), Image.BOX).quantize(12).convert('RGB')).astype(float)[2:18, 2:18]
b = np.median(br.reshape(-1, 3), 0); tsave(Image.fromarray((b + (br - b) * .55).round().astype(np.uint8)).convert('RGBA'), 'pl-brickpath')
# 광장 건물 벽 두 종(48칸): 평균으로 줄이고 둘레를 걷어 낸다
import cut as cutm
ps = Image.open(SRC + 'plaza-a.png').convert('RGB'); pa = np.array(ps).astype(int); pbg = cutm.bg_mask(pa); pbx, plab = cutm.boxes_of(pbg)
for i, name in ((3, 'pl-bwall-win'), (4, 'pl-bwall')):
    x0, y0, x1, y1 = pbx[i][:4]
    t = ps.crop((x0 + 8, y0 + 8, x1 - 8, y1 - 8)).resize((48, 48), Image.BOX).quantize(24).convert('RGBA')
    tsave(unframe(t, 1), name)
# 얼리 골드 카펫과 무늬 벽
for n, name in (('_carpet', 'pl-carpet'), ('_darkwall', 'pl-darkwall')):
    im = got[n]; tsave(im.crop((2, 2, im.width - 2, im.height - 2)), name)
# 13구역: 색을 죽인 바닥과 벽, 어둡게 한 공방 벽·바닥(만물상)
tsave(tone(Image.open(TIL + 'pl-asph-dark.png'), .95, .4, (120, 128, 122)), 'pl-asph-fog'); # 13구역 벽은 만물상 문이 박힌 푸른 벽돌 조각과 같은 색으로 물들여서 조각이 벽에 묻히게 한다
jd = np.array(got['junkdoor']).astype(float); m = (jd[..., 3] > 0) & (jd[..., 2] > jd[..., 0] + 8) & (jd[..., :3].sum(2) < 330) & (jd[..., :3].sum(2) > 90)
target = np.median(jd[m][:, :3], 0)
bt = np.array(Image.open(TIL + 'pl-brick-dark.png').convert('RGBA')).astype(float); lum = bt[..., :3].mean(2, keepdims=True)
bt[..., :3] = target * (.55 + .45 * lum / lum.mean())
tsave(Image.fromarray(bt.clip(0, 255).astype(np.uint8)), 'pl-brick-fog')
tsave(tone(Image.open(TIL + 'pl-cobble.png'), .6, .8), 'pl-cobble-dark'); tsave(tone(Image.open(TIL + 'pl-cobble.png'), .68, .4, (120, 128, 122)), 'pl-cobble-fog')   # 11·13구역 걷는 길
tsave(tone(Image.open(TIL + 'wall.png'), .62), 'pl-wall-dim'); tsave(tone(Image.open(TIL + 'wood.png'), .72), 'pl-wood-dim')

open('js/pl-files.js', 'w').write('// tools/build_places.py 가 만든다. 손으로 고치지 않는다\nconst PLFILES = ' + json.dumps(sorted(set(made)), ensure_ascii=False) + ';\n')
print(len(made), '개')
