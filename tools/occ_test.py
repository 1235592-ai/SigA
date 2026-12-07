"""사람 그림이 앞에 그려지는 물건에 얼마나 가리는지 센다. 쓰는 법(저장소 맨 위에서):
  node -e "const f=require('fs');const s=['data','people','places'].map(n=>f.readFileSync('js/'+n+'.js','utf8')).join('\n');f.writeFileSync('/tmp/pl.json',JSON.stringify(new Function(s+';return {PLACES,SPOTS,KEEP,CAST}')()))" && python3 tools/occ_test.py
가린 비율이 2%를 넘는 자리만 찍는다. grid(장면)은 칸마다 가리는 정도(0~9, 점은 안 가림)를 찍는다."""
import json,sys
from PIL import Image
import numpy as np
o=json.load(open('/tmp/pl.json'))
def objs(sc):
    L=[]
    for it in o['PLACES'][sc]['objs']:
        n,x,b=it[0],it[1],it[2]; op=it[3] if len(it)>3 else {}
        if op.get('w') or op.get('walk'): continue
        im=np.array(Image.open('assets/objects/%s.png'%n).convert('RGBA'))[:,:,3]>40
        L.append((n,x,b-op.get('up',0),im,b))
    return L
def cover(sc,px,py,who='unha'):
    sp=np.array(Image.open('assets/people/%s.png'%who).convert('RGBA'))[:,:,3]>40
    H,W=sp.shape; X0=px*16-4; Y0=py*16+15-H; key=py*16+15
    cov=np.zeros_like(sp)
    for n,x,top_b,im,b in objs(sc):
        if b<=key: continue
        h,w=im.shape; ox,oy=x,top_b-h
        for j in range(H):
            for i in range(W):
                xx,yy=X0+i-ox,Y0+j-oy
                if 0<=xx<w and 0<=yy<h and im[yy,xx]: cov[j,i]=True
    return (cov&sp).sum()/sp.sum()
if __name__=='__main__':
    for k,c in o['CAST'].items():
        v=cover(c['at'][0],c['at'][1],c['at'][2],k)
        if v>.02: print('조연',k,c['at'],round(v,2))
    for sc,L in o['SPOTS'].items():
        for x,y in L:
            v=cover(sc,x,y)
            if v>.02: print('자리',sc,x,y,round(v,2))
    for k,c in o['KEEP'].items():
        v=cover(c['home'][0],c['home'][1],c['home'][2])
        if v>.02: print('가게',k,c['home'],round(v,2))
def grid(sc):
    d=o['PLACES'][sc]; w=d.get('w',12)
    for y in range(d.get('wall',0),12):
        print('%2d '%y+''.join('.' if cover(sc,x,y)<.02 else str(min(9,int(cover(sc,x,y)*10))) for x in range(w)))
