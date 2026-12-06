"""game-icons.net 아이콘을 받아 검은 바탕을 지우고 assets/icons/<폴더>/ 에 넣는다. 출처 표(CREDITS.md)에도 더한다.
쓰는 법: python3 tools/get_icons.py   (없는 것만 받는다)"""
import urllib.request, os, re, ssl
WANT={'fire':['tree-branch','salt-shaker','small-fire'],'wind':['mushroom','swap-bag','feathered-wing','heart-plus'],
 'water':['flowers','powder','fish-scales','glowing-artifact'],'plant':['vine-leaf','cactus','bamboo','mushrooms-cluster','moss'],
 'earth':['beet','pumpkin','wheat','volcano','turtle-shell'],'poison':['paper-lantern','rose','butterfly','poison-gas','snake-bite'],
 'misc':['sprout']}
AUTH=['delapouite','lorc','skoll','sbed','caro-asercion','cathelineau','darkzaitzev','faithtoken','john-colburn','guard13007','quoting','rihlsul','pierre-leducq','andymeneely','various-artists']
ctx=ssl.create_default_context(cafile=os.path.expanduser('~/.ccr/ca-bundle.crt')) if os.path.exists(os.path.expanduser('~/.ccr/ca-bundle.crt')) else None
got=[]
for d,names in WANT.items():
    os.makedirs('assets/icons/'+d,exist_ok=True)
    for n in names:
        f='assets/icons/%s/%s.svg'%(d,n)
        if os.path.exists(f): continue
        for au in AUTH:
            try:
                t=urllib.request.urlopen('https://raw.githubusercontent.com/game-icons/icons/master/%s/%s.svg'%(au,n),timeout=15,context=ctx).read().decode()
            except Exception: continue
            t=t.replace('<path d="M0 0h512v512H0z"/>','').replace('fill="#fff"','fill="currentColor"')
            open(f,'w').write(t); got.append((d,n,au)); break
        else: print('없음',d,n)
if got:   # 표 끝에 붙인다. 표 뒤에 다른 글이 있으면 손으로 옮긴다
    with open('assets/icons/CREDITS.md','a') as c:
        for d,n,au in got: c.write('| %s | %s | %s |\n'%(d,n,au))
print(got)
