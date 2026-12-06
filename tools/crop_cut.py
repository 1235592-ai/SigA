"""번호표(assets/src/crop-pick.png)에서 작물·씨앗·새싹 도트를 꺼낸다. 표는 도트를 K배로 키워 그린 것이라 K칸마다 한 점씩 읽으면 원래 도트가 된다.
쓰는 법: python3 tools/crop_cut.py   → assets/objects/crops/<이름>-1.png(어린 것), -2.png(다 자란 것), seed-1..8.png, sprout-1..10.png"""
import numpy as np, os
from PIL import Image
from scipy import ndimage
import colorsys
NAMES=['breath','wflower','star','lavender','cloud','turnip','lantern','succulent','ashtwig','fberry','bamboo','hydrangea','glowbead','shroom','wheat','vine','gold','nightrose','gourd']
a=np.array(Image.open('assets/src/crop-pick.png').convert('RGB')).astype(int)
bg=a[100,100]; m=(np.abs(a-bg).sum(2)>24)
for yy,xx in ((100,261),(100,262),(100,260),(203,100),(204,100),(205,100)): m&=(np.abs(a-a[yy,xx]).sum(2)>12)   # 칸 테두리 색은 뺀다
K=6   # 표를 그릴 때 키운 배율
def cut(y0,y1,x0,x1):
    """상자 안에서 배경이 아닌 부분만 꼭 맞게 잘라 원래 도트로 줄인다."""
    mm=m[y0:y1,x0:x1]; ys=np.flatnonzero(mm.any(1)); xs=np.flatnonzero(mm.any(0))
    y0,y1,x0,x1=y0+ys[0],y0+ys[-1]+1,x0+xs[0],x0+xs[-1]+1
    H,W=round((y1-y0)/K),round((x1-x0)/K); out=np.zeros((H,W,4),np.uint8)
    for j in range(H):
        for x in range(W):
            yy,xx=min(y0+int(j*K+K/2),y1-1),min(x0+int(x*K+K/2),x1-1)
            if m[yy,xx]: out[j,x,:3]=a[yy,xx]; out[j,x,3]=255
    return out
def groups(y0,y1,x0,x1,gap):
    """가로로 gap 넘게 떨어진 덩어리들로 나눈다."""
    cols=np.flatnonzero(m[y0:y1,x0:x1].any(0)); out=[]; st=cols[0]; pv=cols[0]
    for c in cols[1:]:
        if c-pv>gap: out.append((x0+st,x0+pv+1)); st=c
        pv=c
    out.append((x0+st,x0+pv+1)); return out
def hue(im,src,dst,sat=1.0):
    o=im.copy()
    for p in o.reshape(-1,4):
        if not p[3]: continue
        h,s,v=colorsys.rgb_to_hsv(*(p[:3]/255.))
        if src[0]<=h*360<=src[1] and s>.25: p[:3]=[int(t*255) for t in colorsys.hsv_to_rgb(dst/360.,min(1,s*sat),v)]
    return o
os.makedirs('assets/objects/crops',exist_ok=True)
for n,name in enumerate(NAMES):
    cy,cx=n//5*204,n%5*264
    y0,y1,x0,x1=cy+60,cy+196,cx+8,cx+254          # 번호 글자 아래쪽만 본다
    if name=="wheat": x1=a.shape[1]
    if name=="hydrangea": x1=cx+284            # 옆 칸으로 조금 넘어가 있다
    g=sorted(sorted(groups(y0,y1,x0,x1,10),key=lambda t:t[0]-t[1])[:2])   # 넓은 둘만(옆 칸에서 넘어온 조각은 버린다)
    for st,(xa,xb) in enumerate(g,1):
        im=cut(y0,y1,xa,xb)
        if name=='star': im=hue(im,(35,65),24,1.1)      # 별불꽃은 주황으로
        Image.fromarray(im).save('assets/objects/crops/%s-%d.png'%(name,st))
for tag,y0,y1,cnt in (('seed',880,1000,8),('sprout',1055,1170,10)):
    g=groups(y0,y1,60,a.shape[1],24); assert len(g)==cnt,(tag,g)
    for n,(xa,xb) in enumerate(g,1): Image.fromarray(cut(y0,y1,xa,xb)).save('assets/objects/crops/%s-%d.png'%(tag,n))
print('ok')
