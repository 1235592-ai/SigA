"""스탠딩 그림의 배경을 투명하게 딴다. 바깥과 이어진 배경색은 전부 배경.
갇힌 배경색 덩어리는 눈으로 보고 정한 번호(BGIDS)와 크기 기준(MINBG)만 배경으로 하고, 나머지(눈 흰자, 이, 렌즈 반사, 소매 끝)는 남긴다.
쓰는 법: python3 tools/stand_cut.py   (저장소 맨 위에서. assets/stand 에 쓴다)
배경 바로 옆(2칸 안)에 붙은 작은 점은 배경으로 친다."""
import numpy as np, sys
from PIL import Image
from scipy import ndimage
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stand_an import native, bgmask, BG
BGIDS={'daniel':[4,8,6,5,11],'geiz':[58,60,74,73],'theo':[7,9],'jaun':[],'sosia':[3,14,15]}
# 서브 아홉은 갇힌 덩어리가 5칸 이상이면 전부 머리카락 사이나 팔과 몸 사이였다. 아닌 것만 KEEP 에 적는다
MINBG={'jaun':5,'juhwan':5,'akasha':6,'noah':5,'enjeo':6,'sion':5,'ain':5,'juho':5,'bore':5,'zen':5}
KEEP={'juhwan':[29],'ain':[23]}   # 방주환 오른눈 흰자, 아인 소매 끝
# 머리카락 색들, 손대지 않을 얼굴 상자(원래 도트 좌표), 눌러 칠할 색
HAIRFIX={'jaun':([(90,54,38),(12,7,6),(106,64,44),(72,43,30),(53,32,22),(33,20,14),(132,80,55)],(92,40,166,122),(12,7,6))}
out=sys.argv[1] if len(sys.argv)>1 else 'assets/stand'
for n in BG:
    c=native(n); m=bgmask(n,c); lab,k=ndimage.label(m)
    BGIDS.setdefault(n,[])
    border=set(lab[0].tolist())|set(lab[-1].tolist())|set(lab[:,0].tolist())|set(lab[:,-1].tolist()); border.discard(0)
    sizes=ndimage.sum(m,lab,range(1,k+1))
    bg=np.isin(lab,list(border)+BGIDS[n])
    if n in MINBG: bg|=np.isin(lab,[i for i in range(1,k+1) if sizes[i-1]>=MINBG[n] and i not in KEEP.get(n,[])])
    for _ in range(3):
        near=ndimage.binary_dilation(bg,iterations=2)
        add=[i for i in range(1,k+1) if sizes[i-1]<=6 and i not in KEEP.get(n,[]) and (near&(lab==i)).any() and not bg[lab==i].all()]
        if not add: break
        bg|=np.isin(lab,add)
    lt=(c.min(2)>200)&~bg; l2,k2=ndimage.label(lt,structure=np.ones((3,3))); s2=ndimage.sum(lt,l2,range(1,k2+1)); nb=ndimage.binary_dilation(bg)
    fr=[i for i in range(1,k2+1) if s2[i-1]<=4 and (nb&(l2==i)).any()]
    bg|=np.isin(l2,fr); print('   밝은 찌꺼기',len(fr))
    op=~bg; l4,k4=ndimage.label(op,structure=np.ones((3,3)))                 # 그림 맨 아래에 따로 떨어진 띠 찌꺼기
    for i,sl in enumerate(ndimage.find_objects(l4),1):
        if sl[0].start>=op.shape[0]-8: bg|=(l4==i)
    kept=m&~bg
    print(n,'배경',int(bg.sum()),'남긴 흰 칸',int(kept.sum()))
    if n in HAIRFIX:                                                  # 머리카락 가장자리에 붙은 밝은 점을 선 색으로 눌러 버린다(사용자 지시)
        hair,(fx0,fy0,fx1,fy1),ink=HAIRFIX[n]
        ish=np.zeros(bg.shape,bool)
        for col in hair: ish|=(np.abs(c.astype(int)-np.array(col)).sum(2)<=3)
        oth=~bg&~ish; l3,k3=ndimage.label(oth,structure=np.ones((3,3))); s3=ndimage.sum(oth,l3,range(1,k3+1)); nb=ndimage.binary_dilation(bg,iterations=3)
        yy,xx=np.mgrid[:bg.shape[0],:bg.shape[1]]; face=(xx>=fx0)&(xx<fx1)&(yy>=fy0)&(yy<fy1)
        fix=[i for i in range(1,k3+1) if s3[i-1]<=12 and (nb&(l3==i)).any() and not (face&(l3==i)).any()]
        sel=np.isin(l3,fix)|(m&~bg); c[sel]=ink; print('   머리카락 밝은 점',int(sel.sum()),'칸')
    rgba=np.dstack([c,np.where(bg,0,255).astype(np.uint8)]); rgba[bg]=0
    ys,xs=np.where(~bg); rgba=rgba[ys.min():ys.max()+1, xs.min():xs.max()+1]
    Image.fromarray(rgba).save('%s/%s.png'%(out,n)); print('  ',rgba.shape[1],'x',rgba.shape[0])
