"""game-icons.net 아이콘을 받아 검은 바탕을 지우고 assets/icons/<폴더>/ 에 넣는다. 출처 표(CREDITS.md)에도 더한다.
쓰는 법: python3 tools/get_icons.py [받아 둔 game-icons/icons 폴더]   (없는 것만 받는다. 폴더를 주면 거기서 읽는다)"""
import urllib.request, os, re, ssl, sys
LOCAL=sys.argv[1] if len(sys.argv)>1 else None
WANT={'fire':['tree-branch','salt-shaker','small-fire'],'wind':['mushroom','swap-bag','feathered-wing','heart-plus'],
 'water':['flowers','powder','fish-scales','glowing-artifact'],'plant':['vine-leaf','cactus','bamboo','mushrooms-cluster','moss'],
 'earth':['beet','pumpkin','wheat','volcano','turtle-shell'],'poison':['paper-lantern','rose','butterfly','poison-gas','snake-bite'],
 'misc':['sprout','padlock'],
 'mob':['hydra','direwolf','evil-bat','scorpion','octopus','masked-spider','sea-dragon','lizardman','crab','jellyfish','worm-mouth','toad-teeth'],
 'rift':['bat-wing','feather','dorsal-scales','beetle-shell','cog','wasp-sting','stone-pile','quill','shiny-apple','floating-crystal','oyster-pearl'],
 'art':['pearl-earring','gem-pendant','fire-gem','diamond-ring'],
 'slot':['ringing-bell','round-star','gold-bar','cherry','token'],
 'gear':['bracers','bracer','kevlar-vest','armor-vest','weight-scale','chest-armor','crystal-ball','plain-dagger','gloves','perspective-dice-six','gem-chain','test-tubes','gladius','price-tag','circuitry','police-badge','eyedropper','arm-bandage','belt-buckles','ring','double-necklace'],   # 관리청 상점 장비, 구역 장비
 'junk':['dust-cloud','mirror-mirror','crystal-growth','pill','chest','scroll-unfurled'],   # 13구역 만물상
 # 식재료와 요리 (tools/dishes.py 가 이 이름을 쓴다)
 'food':['meat','salmon','shrimp','big-egg','grain','potato','milk-carton','cubes','cube','noodle-ball','bread','jug','tomato','chocolate-bar','strawberry','lemon','cabbage','double-fish','mushrooms',
  'noodles','sushis','bowl-of-rice','cooking-pot','steak','kebab-spit','doner-kebab','tacos','chicken-leg','french-fries','fried-fish','hamburger','sandwich','butter-toast','bread-slice','full-pizza',
  'dumpling','dumpling-bao','cake-slice','cupcake','pie-slice','cookie','donut','pretzel','ice-cream-cone','ice-cream-scoop','jelly','spiral-lollipop','martini','coffee-cup','fish-cooked','berries-bowl',
  'fried-eggs','wok','meal','chili-pepper','bamboo','thrown-charcoal','bubbling-bowl','wrapped-sweet','stairs-cake']}
AUTH=['delapouite','lorc','willdabeast','rihlsul','various-artists','skoll','sbed','caro-asercion','cathelineau','darkzaitzev','faithtoken','john-colburn','guard13007','quoting','rihlsul','pierre-leducq','andymeneely']
ctx=ssl.create_default_context(cafile=os.path.expanduser('~/.ccr/ca-bundle.crt')) if os.path.exists(os.path.expanduser('~/.ccr/ca-bundle.crt')) else None
got=[]
for d,names in WANT.items():
    os.makedirs('assets/icons/'+d,exist_ok=True)
    for n in names:
        f='assets/icons/%s/%s.svg'%(d,n)
        if os.path.exists(f): continue
        for au in AUTH:
            try:
                t=open('%s/%s/%s.svg'%(LOCAL,au,n)).read() if LOCAL else urllib.request.urlopen('https://raw.githubusercontent.com/game-icons/icons/master/%s/%s.svg'%(au,n),timeout=15,context=ctx).read().decode()
            except Exception: continue
            t=t.replace('<path d="M0 0h512v512H0z"/>','').replace('fill="#fff"','fill="currentColor"')
            open(f,'w').write(t); got.append((d,n,au)); break
        else: print('없음',d,n)
if got:   # 표 끝에 붙인다. 표 뒤에 다른 글이 있으면 손으로 옮긴다
    with open('assets/icons/CREDITS.md','a') as c:
        for d,n,au in got: c.write('| %s | %s | %s |\n'%(d,n,au))
print(got)
