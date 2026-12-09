# 선물 취향표. 요리 이름이 목록에 있는지 검사하고 docs/취향.md 와 js/tastes.js(게임이 읽는 표)를 만든다.  python3 tools/tastes.py
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dishes import load
from dish_desc import DESC
import re
rows,names=load()
ING={n:set(a.split(' + ')) for k in rows for a,n in rows[k]}; SL={n:len(v) for n,v in ING.items()}
has=lambda n,*x: any(i in ING[n] for i in x)
d=lambda n,pat: bool(re.search(pat,DESC[n])) ; nm=lambda n,pat: bool(re.search(pat,n))
ALL=sorted(names)
pick=lambda f: {n for n in ALL if f(n)}
L=lambda t: {x.strip() for x in t.split(',') if x.strip()}
# 갈래
POISON0=pick(lambda n: has(n,'얼룩버섯')); SPICY=pick(lambda n: has(n,'불씨열매')); LEMON=pick(lambda n: has(n,'레몬')); TOMATO=pick(lambda n: has(n,'토마토'))
SOUR=LEMON|pick(lambda n: d(n,'새콤'))|L('순무 절임')
# 허자운: 레몬은 입에도 못 댄다. 그 밖에는 확실히 신 것만(새콤달콤한 딸기 디저트 같은 애매한 것은 뺀다)
HSOUR=(LEMON|pick(lambda n: d(n,'새콤') and not d(n,'새콤달콤|매콤새콤') and not has(n,'딸기'))|L('순무 절임'))-L('구운 토마토, 마르게리타, 미네스트로네, 토마토 리소토, 브루스케타, 깍두기')
# 시온: 딱 봐도 혈당이 오를 것. 과일이 든 것은 애매해서 뺀다
SUGARY=pick(lambda n: has(n,'설탕','초콜릿') and not has(n,'딸기','레몬','토마토','불씨열매','고기','쌀','바위박'))
# 헌터 아카샤: 설명에 맵다고 적힌 것만
HOT=pick(lambda n: has(n,'불씨열매') and d(n,'매운|맵게|맵고|얼큰|매콤(?!새콤)'))-POISON0
MEALSWEET=L('고기감자조림, 토마토 달걀볶음, 하야시라이스, 떡볶이, 닭강정')          # 밥인데 단맛
SWEET=pick(lambda n: has(n,'설탕','초콜릿') or d(n,'디저트|달콤|달게|단 '))-L('떡볶이, 닭강정')                    # 딱 봐도 단것
FRUITY=pick(lambda n: has(n,'레몬','딸기') and (has(n,'설탕','우유','초콜릿','이삭밀','빵') or SL[n]==1))-L('리코타 치즈')|L('설탕 토마토, 리코타 치즈')   # 상큼한 디저트
FRIED=pick(lambda n: d(n,'튀긴|튀김|기름에 튀긴|기름에 부친|기름진|기름지'))-L('유부우동, 유부초밥, 아게다시도후, 달걀프라이')
MEAT=pick(lambda n: has(n,'고기')); SEA=pick(lambda n: has(n,'해산물')); LUX=pick(lambda n: has(n,'송로','참치'))
ONE=pick(lambda n: SL[n]==1); POISON=pick(lambda n: has(n,'얼룩버섯')); CLOUD=pick(lambda n: has(n,'구름버섯'))
SALTY=pick(lambda n: d(n,'짭짤|짠 |짭조름|소금'))
SOFT=pick(lambda n: d(n,'쫄깃|말랑|부드럽|부드러운|으깬|폭신'))|L('찐 감자, 딸기 찹쌀떡, 초콜릿 무스')
RAWVEG=L('샐러드, 두부 샐러드, 쌈밥, 판차넬라, 참치 샐러드')
# 사람마다: 한 줄 취향(사용자), 가장 좋아하는 것, 좋아하는 것, 싫어하는 것. 좋아함과 싫어함이 겹치면 싫어함이 이긴다(노아만 고기가 이긴다)
ENJEO_LIKE=L('탕후루, 초코 딸기, 딸기 타르트, 크렘 브륄레, 마르게리타, 얼룩 리소토, 초코 딸기 파르페, 과일 산도, 딸기 케이크, 레몬 머랭, 딸기 빙수, 딸기 찹쌀떡, 박 정과, 칠리 초콜릿')
P=[
("박다니엘","산뜻하고 가볍게 들고 먹는 것. 더부룩한 것, 밥인데 단맛이 나는 것은 싫어한다. 오므라이스는 인우가 좋아하던 것","오므라이스",
 pick(lambda n: d(n,'산뜻'))|pick(lambda n: nm(n,'샌드|초밥') and n not in SWEET)|L('솥밥, 판차넬라, 케밥, 타코, 발륵 에크멕, 송로 에그 토스트')-L('과일 산도, 유부초밥'),
 MEALSWEET|L('치즈버거, 버거 세트, 셰퍼드 파이, 도리아, 슈니첼, 피시 앤 칩스')),
("가이츠","상큼한 디저트. 담백하거나 맛에 변주가 있는 고기는 괜찮다. 기름진 건 싫어한다","레몬 타르트",
 FRUITY|L('샤브샤브, 유린기, 세비체, 레몬 생선구이'),
 FRIED-LEMON),
("소시아","맵고 자극적인 것. 생채소는 싫어한다","탄탄면", SPICY-POISON, RAWVEG),
("허자운","속을 데우는 싱겁고 부드러운 수프·국물. 신맛은 못 먹는다","버섯 수프",
 L('감자 수프, 클램 차우더, 채소 포타주, 순두부찜, 박죽, 데운 우유, 박국, 생선 맑은탕, 스튜, 국밥, 쌀국수, 샤브샤브, 오트밀, 통밀 죽, 채소 전골, 유부우동, 아게다시도후, 두부 달걀덮밥, 버섯 오믈렛'),
 HSOUR),
("방주환","까는 재미가 있는 것, 으깨지거나 쫄깃한 식감. 고급스러운 건 별로","해물찜", SEA|SOFT, LUX),
("헌터 아카샤","가리는 건 없고 당 떨어지면 단것. 매운 건 못 먹는다","브라우니", SWEET, HOT),
("노아","고기면 다 좋다. 질보다 양. 양이 적은 건 싫어한다","슈니첼", MEAT,
 L('삶은 달걀, 달고나, 러스크, 초콜릿 조각, 쿠키, 초코칩 쿠키, 탕후루, 레몬 절임, 순무 절임, 딸기 한 접시, 초코 딸기, 구운 불씨열매, 송로 구이, 박 정과, 칠리 초콜릿, 설탕 토마토, 브루스케타, 초밥, 참치 초밥')-MEAT),
("엔저","눈으로 보기에 즐거운 것. 재료 하나짜리는 다 별로","퐁당 오 쇼콜라", ENJEO_LIKE, ONE),
("시온","신선한 채소, 재료 본연의 맛. 딱 봐도 혈당이 오를 것은 싫어한다","사찰 정식",
 L('샐러드, 두부 샐러드, 채소 포타주, 박나물, 죽순밥, 라타투이, 채소찜, 채소 전골, 쌈밥, 판차넬라, 참치 샐러드, 죽순 구이, 버섯 구이, 구운 토마토, 미네스트로네, 회덮밥, 샤브샤브, 세비체, 참치 타다키'),
 SUGARY),
("아인","짭짤한 것, 든든한 고기. 엔저를 떠올리게 하는 것은 싫어한다","생선조림",
 SALTY|pick(lambda n: n in MEAT and d(n,'든든'))|L('구운 생선, 스테이크, 버섯 불고기, 고기만두, 라멘, 가라아게, 스키야키, 미트로프'),
 ENJEO_LIKE|L('퐁당 오 쇼콜라')),
("박주호","토마토·식초처럼 시큼한 맛. 간이 약한 건 싫어한다","아쿠아 파차", SOUR,
 L('흰밥, 통밀 죽, 삶은 국수, 오트밀, 콩국수, 데운 우유, 찐 감자, 삶은 달걀, 두부 부침, 박죽')),
("테오도르","가이츠와 같다(같은 사람이라는 단서)","=가이츠",set(),set()),
("연보레","재료 하나짜리 단순한 음식. 건더기 없는 죽과 흰 스튜는 싫어한다","찐 감자", ONE,
 L('감자 수프, 버섯 수프, 토마토 수프, 박죽, 통밀 죽, 오트밀, 채소 포타주, 클램 차우더, 스튜')),
("젠","독이 든 것, 자극적인 것. 딱딱해서 와드득 씹어야 하는 건 싫어한다","독버섯 마파두부", POISON|SPICY|L('버섯 불고기'),
 L('러스크, 쿠키, 토스트, 달고나, 초코칩 쿠키, 초콜릿 조각, 탕후루')),
]
T=[]; used=set()
md=["# 선물 취향","","구조는 `docs/기획.md`의 「호감이 오르는 양」을 따른다. 이 글은 `tools/tastes.py`가 만든다(요리 이름이 `docs/요리.md`에 있는지 검사한다).",
"한 줄 취향은 사용자가 정했다(2026-12-10에 자세히 다시 받았다). 좋아하는 것·싫어하는 것은 개수를 맞추지 않고, 그 취향에 걸리는 요리를 전부 넣는다(사용자). 갈래 규칙은 `tools/tastes.py` 위쪽에 있다.","",
"| 사람 | 취향 | 가장 좋아하는 것 (10) | 좋아하는 것 (4) | 싫어하는 것 (0) |","|---|---|---|---|---|"]
for who,note,best,like,hate in P:
    if best.startswith('='):
        md.append(f"| {who} | {note} | 가이츠와 같음 | 가이츠와 같음 | 가이츠와 같음 |"); T.append((who,best,[],[])); continue
    for n in {best}|like|hate: assert n in names,(who,n)
    hate=set(hate)-{best}; like=set(like)-{best}-hate; assert len(hate)<=20 or who=='엔저',(who,len(hate))   # 싫어하는 것은 스물을 안 넘긴다(사용자). 엔저만 한 칸 요리 전부라는 규칙이라 넘는다
    used|=like|{best}
    T.append((who,best,sorted(like),sorted(hate)))
    md.append(f"| {who} | {note} | {best} | ({len(like)}) {', '.join(sorted(like))} | ({len(hate)}) {', '.join(sorted(hate))} |")
md+=["",f"- 누군가가 좋아하는 요리는 {len(used)}종, 아무도 안 좋아하는 요리는 {len(names)-len(used)}종.",
"- 틀 요리(평범한 ○○)는 누구에게나 그저 그런 것이다. 채소 요리만 시온이 좋아하고 소시아가 싫어한다(`js/data.js`의 `PLAIN`)."]
open('docs/취향.md','w',encoding='utf-8').write('\n'.join(md)+'\n'); print(len(used),len(names)-len(used))
for who,best,like,hate in T: print(who,best,len(like),len(hate))
# ---------- 게임용 표 (js/tastes.js). 요리는 js/dishes.js 의 열쇠로 적는다
import json
from dishes import js as _djs
KEY={r[3]['n']:r[3]['k'] for r in _djs()[0]}
PID={"박다니엘":"daniel","가이츠":"geiz","소시아":"sosia","허자운":"jaun","방주환":"juhwan","헌터 아카샤":"akasha","노아":"noah","엔저":"enjeo","시온":"sion","아인":"ain","박주호":"juho","테오도르":"theo","연보레":"bore","젠":"zen"}
TJ={}
for who,best,like,hate in T:
    if best.startswith('='): TJ[PID[who]]={'same':PID[best[1:]]}; continue
    TJ[PID[who]]=dict(best=KEY[best],like=[KEY[x] for x in like],hate=[KEY[x] for x in hate])

open('js/tastes.js','w',encoding='utf-8').write("'use strict';\n// tools/tastes.py 가 만든다. 손으로 고치지 않는다. best 가장 좋아하는 것, like 좋아하는 것, hate 싫어하는 것, hate1 재료 하나짜리 요리는 전부 싫어함, same 그 사람과 같음\nconst TASTE="+json.dumps(TJ,ensure_ascii=False,separators=(',',':'))+";\n")
