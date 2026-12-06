"""스탠딩 원본(assets/src/stand, 한 칸 4픽셀)을 원래 도트 크기로 줄이고, 배경색 덩어리를 바깥과 이어진 것(자홍)과 갇힌 것(초록)으로 나눠 그림으로 보여 준다.
쓰는 법: python3 tools/stand_an.py <내보낼 폴더>   갇힌 덩어리 번호와 자리가 찍힌다. 배경으로 칠 번호를 stand_cut.py 의 BGIDS 에 적는다"""
import numpy as np, sys
from PIL import Image, ImageDraw
from scipy import ndimage
BG={'daniel':[(254,254,254)],'geiz':[(254,254,254),(255,255,255),(233,233,233),(255,254,254)],'theo':[(254,254,254)],'jaun':[(254,253,253),(255,255,255)],'sosia':[(253,253,253)],
    'juhwan':[(254,254,254)],'akasha':[(253,253,253)],'noah':[(255,255,255)],'enjeo':[(254,254,254)],'sion':[(254,254,254)],'ain':[(254,254,254)],'juho':[(254,254,254)],'bore':[(255,255,255)],'zen':[(255,255,254)],'bernard':[(255,255,255)]}
def native(n):
    a=np.array(Image.open('assets/src/stand/%s.png'%n).convert('RGB'))
    # majority per 4x4 block
    H,W=a.shape[0]//4,a.shape[1]//4
    b=a[:H*4,:W*4].reshape(H,4,W,4,3)
    c=b[:,1,:,1]; d=b[:,2,:,2]
    print(n,'block mismatch',(np.abs(c.astype(int)-d).sum(2)>0).mean())
    return c.copy()
def bgmask(n,c):
    m=np.zeros(c.shape[:2],bool)
    for col in BG[n]: m|=(np.abs(c.astype(int)-np.array(col)).sum(2)<=3)
    return m
if __name__=='__main__':
    for n in (sys.argv[2:] or BG):
        c=native(n); m=bgmask(n,c)
        lab,k=ndimage.label(m)   # 4-neigh
        border=set(lab[0].tolist())|set(lab[-1].tolist())|set(lab[:,0].tolist())|set(lab[:,-1].tolist()); border.discard(0)
        enc=[i for i in range(1,k+1) if i not in border]
        print(n,c.shape,'comps',k,'border',len(border),'enclosed',len(enc))
        vis=Image.fromarray(c).convert('RGB'); v=np.array(vis)
        for i in border: v[lab==i]=(255,0,255)
        info=[]
        for i in enc:
            ys,xs=np.where(lab==i); info.append((len(ys),i,xs.min(),ys.min(),xs.max(),ys.max()))
            v[lab==i]=(0,255,0) if len(ys)>=3 else (255,255,0)
        info.sort(reverse=True)
        for t in info[:40]: print('   size %d id %d box %d,%d-%d,%d'%t)
        print('   small(<3):',sum(1 for t in info if t[0]<3),' total enclosed px',sum(t[0] for t in info))
        Image.fromarray(v).resize((c.shape[1]*3,c.shape[0]*3),Image.NEAREST).save('%s/%s-vis.png'%(sys.argv[1],n))
