from functools import lru_cache
P={c:(4/13 if c==10 else 1/13) for c in range(1,11)}
def add(t,s,c):
    t+=c
    if c==1 and t+10<=21: t+=10; s=True
    elif s and t>21: t-=10; s=False
    if c==1 and not s and False: pass
    return t,s
def addc(t,s,c):
    # t: 현재 합(소프트면 11로 센 값), s: 소프트 여부
    if c==1:
        if t+11<=21: return t+11,True
        t+=1
    else: t+=c
    if t>21 and s: return t-10,False
    return t,s
def dealer(up,stand=17):
    @lru_cache(None)
    def go(t,s):
        if t>21: return {22:1.0}
        if t>=stand: return {t:1.0}
        d={}
        for c,p in P.items():
            for k,v in go(*addc(t,s,c)).items(): d[k]=d.get(k,0)+p*v
        return d
    t0,s0=addc(0,False,up)
    d={}; z=0
    for c,p in P.items():
        if (up==1 and c==10) or (up==10 and c==1): continue   # 블랙잭은 따로
        z+=p
        for k,v in go(*addc(t0,s0,c)).items(): d[k]=d.get(k,0)+p*v
    return {k:v/z for k,v in d.items()}, 1-z
def ev(bj=2.0, r21=False, r21dbl=False, tie=0.0, dstand=17, bjnum=21, five=None):
    tot=0
    for up,pu in P.items():
        D,pbj=dealer(up,dstand)
        def stand(t,n,mult=1):
            if t>21: return -1
            if r21 and t==21 and n>=3 and (mult==1 or r21dbl): return bj
            if five and n>=five: return five_pay
            e=0
            for k,v in D.items():
                e+=v*(1 if (k>21 or t>k) else tie if t==k else -1)
            return e
        @lru_cache(None)
        def play(t,s,n):
            if t>21: return -1
            if t==21: return stand(t,n)
            best=stand(t,n)
            h=sum(p*play(*addc(t,s,c),n+1) for c,p in P.items())
            best=max(best,h)
            if n==2:
                d=2*sum(p*stand(addc(t,s,c)[0],3,2) for c,p in P.items())
                best=max(best,d,-0.5)
            return best
        e=0
        for a,pa in P.items():
            for b,pb in P.items():
                t,s=addc(*addc(0,False,a),b)
                if t==21: x=bj      # 손님 블랙잭: 딜러 블랙잭이어도 받음
                else: x=pbj*(-1)+(1-pbj)*play(t,s,2)
                e+=pa*pb*x
        tot+=pu*e
    return tot
five_pay=1
print('보통 카지노(3:2, 스플릿 없음, 서렌더)', round(100*ev(bj=1.5),2))
print('블랙잭 이익 2배', round(100*ev(),2))
print('+ 세 장 넘는 21도(더블 뒤 제외)', round(100*ev(r21=True),2))
print('+ 더블 뒤 21도', round(100*ev(r21=True,r21dbl=True),2))
print('+ 비기면 손님 승', round(100*ev(r21=True,tie=1),2))
print('+ 비기면 절반 이김', round(100*ev(r21=True,tie=.5),2))
print('21류 이익 3배', round(100*ev(bj=3,r21=True),2))
print('21류 이익 2.5배', round(100*ev(bj=2.5,r21=True),2))
print('21류 2배 + 딜러 16에서 멈춤', round(100*ev(r21=True,dstand=16),2))
print('21류 2배 + 비기면 승 + 딜러16', round(100*ev(r21=True,tie=1,dstand=16),2))
print('21류 2.5 + 비기면 승', round(100*ev(bj=2.5,r21=True,tie=1),2))
