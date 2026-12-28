"""스탠딩 그림의 배경을 투명하게 딴다. 바깥과 이어진 배경색은 전부 배경.
갇힌 배경색 덩어리는 눈으로 보고 정한 번호(BGIDS)와 크기 기준(MINBG)만 배경으로 하고, 나머지(눈 흰자, 이, 렌즈 반사, 소매 끝)는 남긴다.
이미 투명한 그림은 맨 아래 READY 에 이름만 적는다.
쓰는 법: python3 tools/stand_cut.py   (저장소 맨 위에서. assets/stand 에 쓴다)
배경 바로 옆(2칸 안)에 붙은 작은 점은 배경으로 친다."""
import numpy as np, sys
from PIL import Image
from scipy import ndimage
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stand_an import native, bgmask, BG
BGIDS={'daniel':[4,8,6,5,11],'geiz':[58,60,74,73],'jaun':[],'sosia':[3,14,15]}
# 서브 아홉은 갇힌 덩어리가 5칸 이상이면 전부 머리카락 사이나 팔과 몸 사이였다. 아닌 것만 KEEP 에 적는다
MINBG={'jaun':5,'akasha':6,'noah':5,'enjeo':6,'sion':5,'ain':5,'juho':5,'bore':5,'zen':5}
NOPRESS=['bernard']   # 흰 셔츠라 밝은 점 누르기를 안 한다. 갇힌 흰 덩어리는 손에 든 카드라 남긴다
FLIP=['bore']   # 좌우로 뒤집어 쓰는 그림(사용자 지시)
KEEP={'ain':[23]}   # 아인 소매 끝
# 머리카락 색들, 손대지 않을 얼굴 상자(원래 도트 좌표), 눌러 칠할 색
HAIRFIX={'jaun':([(90,54,38),(12,7,6),(106,64,44),(72,43,30),(53,32,22),(33,20,14),(132,80,55)],(92,40,166,122),(12,7,6))}
READY_=['humming','theo','geizoff','sosiacoat','unha','juhwan','papili','hornet']   # 맨 아래 READY 와 같다. 이 사람들은 배경 따기를 건너뛴다
out=sys.argv[1] if len(sys.argv)>1 else 'assets/stand'
for n in BG:
    if n in READY_: continue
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
    elif n not in NOPRESS:                                            # 다른 사람들: 가장자리(배경에서 3칸 안)의 작은 밝은 점 가운데 머리카락 색에 닿고 살색에는 안 닿는 것을 가장 어두운 색으로 누른다
        ci=c.astype(int); lum=ci.sum(2); op=~bg
        ys=np.where(op.any(1))[0]; top=op.copy(); top[ys[0]+70:]=False
        cols,cnt=np.unique(c[top&(c.min(2)<=200)].reshape(-1,3),axis=0,return_counts=True); hairc=cols[np.argsort(-cnt)[:5]]
        ish=np.zeros(bg.shape,bool)
        for col in hairc: ish|=(np.abs(ci-col).sum(2)<=3)
        skin=op&(ci[...,0]>180)&(ci[...,0]-ci[...,2]>15)&(c.min(2)<=235)
        ink=cols[np.argmin(cols.astype(int).sum(1))]
        lt=op&(c.min(2)>200)&~skin; l3,k3=ndimage.label(lt,structure=np.ones((3,3))); s3=ndimage.sum(lt,l3,range(1,k3+1)); nb=ndimage.binary_dilation(bg,iterations=3)
        sel=np.zeros(bg.shape,bool)
        for i in range(1,k3+1):
            if s3[i-1]>12: continue
            mm=l3==i
            if not (nb&mm).any(): continue
            ring=ndimage.binary_dilation(mm,structure=np.ones((3,3)))&~mm
            if (ring&ish).any() and not (ring&skin).any(): sel|=mm
        c[sel]=ink; print('   가장자리 밝은 점',int(sel.sum()),'칸')
    # 잔머리 끝의 밝은 점선: 배경에 닿아 있고, 둘레 여덟 칸 중 그림이 셋 이하인 가는 칸이 밝으면 가장 어두운 색으로 누른다(사용자 지시)
    op=~bg; ci=c.astype(int); dark=c[op][np.argmin(ci[op].sum(1))]
    cntn=ndimage.convolve(op.astype(int),np.ones((3,3),int),mode='constant')-op
    touch=ndimage.binary_dilation(bg,structure=np.ones((3,3)))&op
    thin=touch&(cntn<=3)&(ci.mean(2)>120); c[thin]=dark
    # 어두운 머리카락·옷 가장자리에 한 줄로 붙은 밝은 칸: 배경에 닿아 있고 둘레 그림의 6할 이상이 어두우면 누른다
    for _ in range(2):
        ci=c.astype(int); lumv=ci.mean(2); dk=(op&(lumv<110)).astype(int)
        nd=ndimage.convolve(dk,np.ones((3,3),int),mode='constant'); nn=ndimage.convolve(op.astype(int),np.ones((3,3),int),mode='constant')-op
        hug=touch&(lumv>150)&(nn>0)&(nd>=0.6*np.maximum(nn,1)); thin|=hug; c[hug]=dark
    print('   가는 밝은 점',int(thin.sum()),'칸')
    rgba=np.dstack([c,np.where(bg,0,255).astype(np.uint8)]); rgba[bg]=0
    ys,xs=np.where(~bg); rgba=rgba[ys.min():ys.max()+1, xs.min():xs.max()+1]
    if n in FLIP: rgba=rgba[:,::-1]
    pf='assets/src/stand/patch/%s.png'%n                               # 사용자가 손으로 칠한 칸. 자홍은 지우라는 뜻
    if os.path.exists(pf):
        pt=np.array(Image.open(pf)); rgba=np.ascontiguousarray(rgba)
        if pt.shape==rgba.shape:
            on=pt[...,3]>0; er=on&(pt[...,0]==255)&(pt[...,1]==0)&(pt[...,2]==255)
            rgba[on]=pt[on]; rgba[er]=0; print('   손으로 칠한 칸',int(on.sum()))
        else: print('   !! 덧칠 그림 크기가 안 맞음',pt.shape,rgba.shape)
    Image.fromarray(rgba).save('%s/%s.png'%(out,n)); print('  ',rgba.shape[1],'x',rgba.shape[0])
# 사용자가 이미 투명하게 따서 준 그림: 한 칸 4픽셀을 원래 도트 크기로 줄이고 빈 둘레만 잘라 낸다. 다른 손질은 안 한다
READY=['humming','theo','geizoff','sosiacoat','unha','juhwan','papili','hornet']   # papili 파필리, hornet 호넷(2026-12-29. 화면보다 긴 그림을 안 자르고 넣었다. 자르는 건 index.html 의 .tstage 줄). juhwan 방주환(2026-12-10, 사용자가 투명하게 딴 새 그림으로 바꿨다. 두 팔을 머리 뒤로 올린 것). unha 서운하(2026-12-09). 테오도르는 2026-12-08 에 사용자가 투명하게 딴 새 그림(파란 셔츠)으로 바꿨다. geizoff 방독면 벗은 가이츠, sosiacoat 가운 입은 소시아(2026-12-09, 스토리용)
# 서운하(2026-12-10): 스탠딩 머리가 따뜻한 회색이라 도트(푸른 기 도는 회색 #bbbbcc·#9191ac·#636375)와 차이가 커서, 푸른 기를 섞었다(사용자). 처음 것은 너무 밝은 파랑이라고 해서 조금 어둡게, 채도를 약간 눌렀다
HAIR={'unha':{(0xb4,0xaf,0xaa):(0x9c,0x9d,0xb0),(0x98,0x94,0x92):(0x80,0x81,0x97),(0x79,0x76,0x73):(0x62,0x63,0x79),(0x5a,0x54,0x50):(0x45,0x46,0x58)}}; HAIRMIN=40
for n in READY:
    a=np.array(Image.open('assets/src/stand/%s.png'%n).convert('RGBA')); H,W=a.shape[0]//4,a.shape[1]//4
    c=a[:H*4,:W*4].reshape(H,4,W,4,4)[:,1,:,1].copy(); c[c[...,3]<128]=0
    ys,xs=np.where(c[...,3]>0); c=c[ys.min():ys.max()+1, xs.min():xs.max()+1]
    if n in HAIR:   # 머리색을 도트와 비슷하게 바꾼다. 큰 덩어리만(눈동자처럼 갇힌 작은 덩어리는 그대로 둔다)
        m=np.zeros(c.shape[:2],bool)
        for k in HAIR[n]: m|=(c[...,:3]==np.array(k)).all(-1)&(c[...,3]>0)
        seen=np.zeros_like(m); big=np.zeros_like(m)
        for y0,x0 in zip(*np.where(m)):
            if seen[y0,x0]: continue
            st=[(y0,x0)]; seen[y0,x0]=True; comp=[]
            while st:
                y,x=st.pop(); comp.append((y,x))
                for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
                    yy,xx=y+dy,x+dx
                    if 0<=yy<m.shape[0] and 0<=xx<m.shape[1] and m[yy,xx] and not seen[yy,xx]: seen[yy,xx]=True; st.append((yy,xx))
            if len(comp)>=HAIRMIN:
                for y,x in comp: big[y,x]=True
        for k,v in HAIR[n].items(): c[big&(c[...,:3]==np.array(k)).all(-1),:3]=v
    Image.fromarray(c).save('%s/%s.png'%(out,n)); print(n,c.shape[1],'x',c.shape[0])
