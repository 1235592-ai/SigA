"""장면에 서는 사람 도트를 조립한다. 쓰는 법: python3 tools/build_people.py   (저장소 맨 위에서. assets/people 에 쓴다)
부품 칸과 조합식은 claude.ai 프로젝트 문서 「도트 부품」「도트 외형」에서 필요한 것만 옮겨 왔다. 그리는 법도 그 문서를 따른다.
  차례: z0 부속 → 기본 몸 → 눈 → 뒷머리 → z2 소품 → 앞머리 → z3 소품.  좌표는 (x, y), 기본 몸이 x 2~17, y 0~17.
옷은 문서에서 비워 둔 것이라 여기서 입힌다. 스탠딩이 있는 사람은 스탠딩의 옷 색을 따랐다.
그림은 가로 24, 세로 22칸. 기본 몸의 (0, 0)이 그림의 (2, 4)에 온다. 발이 맨 아랫줄."""
import os
import numpy as np
from PIL import Image

OX, OY, W, H = 2, 4, 24, 22
BODY = (2, 0, """.....KKKKKK.....
...KKssssssKK...
..KssssssssssK..
.KssssssssssssK.
KssssssssssssssK
KssssssssssssssK
KssssssssssssssK
KSssssssssssssSK
KSssssssssssssSK
KSssssssssssssSK
KSssssssssssssSK
.KssssssssssssK.
..KssssssssssK..
...KaaaiiaaaK...
...KsAaiiaAsK...
....KppKKppK....
....KbbKKbbK....
.....KK..KK.....""")

PARTS = {
 'E017': (5, 9, "KKK....KKK\n.eb....eb."),
 'E021': (5, 9, "KKK....KKK\n.wb....wb.\n.ee....ee."),
 'E025': (5, 8, "KKK....KKK\n.ab....ab.\n.wc....wc.\n.ee....ee."),
 'E061': (4, 9, "KKKK....KKKK\n..wb....wb..\n..ee....ee.."),
 'E073': (4, 9, "KKKK....KKKK\n.wab....wab.\n.ebe....ebe."),
 'E075': (4, 9, "KKKK....KKKK\nKwab....wabK\n.ebe....ebe."),
 'E079': (4, 8, "KKKK....KKKK\nKwab....wabK\n.cbc....cbc.\n.eee....eee."),
 'B063': (0, -1, """.......KK...K.K.....
.....KKhhKKKhK......
..K.KhhdhhdhhhKK.K..
..KdhhhhhhhhhhhhKK..
...KdhhhhhhhhhdhK.K.
.KKhhdhhhdhhhhhddK..
..KhdhhddhhddhhhhdK.
.Khdhhd......dhhhhhK
Khdhh..........hdhK.
.Kddd..........dddK.
..K.d..........d.K..
..K.d..........d.K.."""),
 'B065': (2, 0, """.....KKKKKK.....
...kkhhhhhhkk...
..khhhhhhhhhhk..
.KhhhhhhhhhhhhK.
Khhhdhhhhhhhhhhk
KhhhddhhhhhhdhhK
Khhd.......hdhhK
Khh..........dhK
Khd..........dhK
Khd..........dhK
Khd..........dhK
Khd..........dhK
Khd..........dhK
Khd.........dhhK
Khd.........ddhK
Khdd.......dddhK
Khdd...k....ddhK
Kddddkk....ddddK"""),
 'B089': (2, 0, """....KKKKKKh.....
...KhlllllhKK...
..KhllhlhllllK..
.KhhlhlhhhhhhhK.
KllhhhlhhhhhhhhK
KllhhhlhhhhhlhlK
Khhhl......lhlhK
Khh..........hhK
Khh..........hhK
Khh..........hhK
K.h..........h.K"""),
 'B092': (2, 0, """.......KKKK.....
...KKKKdhhhKK...
..KhhhdhhhhhhK..
.KhhhhhdhhhhhhK.
KllhlddddhhlhlhK
KlhlldlldhlhldhK
Khhhh......dhddK
Kdh..........hdK
Kdh..........hdK
Kdd..........dhK
K.d..........d.K"""),
 'B097': (1, 0, """......KKKKKK.....
....KKhhhhhdKK...
...KhhhhhhhhdhK..
..KhhhdhhddhdhhK.
.Khhhdhhddddhhhhd
Kdhhhdhhdllldhhhd
Khhhhd.......dddK
.Kdh..........ddK
.Kdd...........dK
.K..............K
.K..............K"""),
 'B128': (1, 0, """......KKKK........
....KKhhhhKKKK....
...KhhhhhhddhhK...
..KllhhhhhhdhhlK..
.KhhlllhhhdhhlhhK.
.KhhhhdlldddhhhhhK
Khdhhh......dhhhdK
Kdhh..........hhhK
.Khd..........dhdd
.Kdd...........dK.
.K..............K."""),
 'B130': (2, 0, """.....KKKKKK.....
...KKhhhdhhKK...
..KdlhldlhhhhK..
.KhdlhdlhhhhhhK.
KlhhdhdhhhhhddhK
KhlddddddddddldK
Khd..........dhK
Kd............dK
Kd............dK
Kd............dK
Kl.............K
.K.............."""),
 'B132': (0, 0, """.......KKKKKK.......
.....KKhhhdhhKK.....
....KhhhhhdhhhhK....
...KhhdhhhhdhhhhK...
..KhhdhddddhdhhhhK..
..KhdhdlllllldhhhK..
..Khdhd......dhhhK..
.Khhd..........hhhK.
.Khdh..........hhhK.
Kddhd..........dhhhK
Khdhd...........dhhK
Khdd............ddhK
Khhdd..........dddhK
.Khhd..........ddhK.
..Khd..........dhK..
.Khhdd........dddhK.
..KKKK........KKKK.."""),
 'B153': (1, -1, """......kkkkk.......
....kkhhhhhkkk....
..kkhhhhhhhhhhk...
.khhhdhhddhhdhhk..
.khhdhhhhhdhhhhhk.
khhhdhhdhddddhhhk.
khhdhhhdhdhhddhhhk
khhhdh.......dhdhk
khhd..........hdhk
khhd..........d.dk
khhd...........dk.
khd............dk.
.Kd............K..
..dK..........d..."""),
 'B190': (0, -1, """........l...........
.......KdK.KK.......
.....KKlhhKllKK.....
....KhlllhhhllhK....
...KhllhhhhlllldK...
..KdldlllhhllldlhK..
..KhlllhhlhlhdldlK..
.Khldld......ddlhK..
.Kdlh..........lhlK.
.Kldl..........hlhlK
Kllhh..........hllK.
Klhlh..........hlhK.
Klhlh..........hlhlK
.Khhlh........hlhhhK
..Khl..........lhhK.
.Khlh..........hlK..
...KKK........KKK..."""),
 'F007': (4, 2, ".hhhhhhhhhh.\nhhhhhhhhhlhh\nhhhhdhhdhhlh\nhhhdhddhdhhl\nhhd......dhh\n.d.......dh.\n.d........d."),
 'F022': (4, 2, ".hdhdddhhhh.\nhdddhhhdhhhh\nhhhddhhhhlhh\nhdddddhhlhhd\nd.....dhhhhh\n......dhdhh.\n.......d.dd."),
 'F026': (4, 2, ".hhddhhhhhh.\nhhdhhdhhhdhh\nhdhhdhhdhhdh\ndhhddddddhhl\ndh........lh\n.h........h."),
 'F083': (4, 2, ".hhhdhdhhhh.\nhhhhdhhhdlhh\nlhhdhhhhhdlh\nhhldllldlhll\ndhddhhhdhhll\n.hldhhdldhl.\n.d.ldhdl.dl.\n.....dd....."),
 'F092': (4, 2, ".hhhdhhhhhh.\nhhhhhdhhhhhh\nlhlddddhhlhl\nhlldlldhlhld\nhhhd..dhhdhd\n.dhd..dhddd.\n.dd....d.dd."),
 'F128': (4, 2, ".hhhhhhddhh.\nllhhhhhhdhhl\nhlllhhhdhhlh\nhhhdlldddhhh\nhhhdhhd..dhh\n.hd.dhd..dh.\n.dd.dhd...d.\n.....d......"),
 'F148': (4, 2, "hhdhddhhhhh.\nhhhdhhdhhhhh\nhhdddhhdhhdh\nhdddhdhdhhhd\nhd...dhdhhhd\n.d...dhddhh.\n......dd.dd.\n.......d...."),
 'F153': (4, 2, "hhdhhddhhdhh\nhdhhhhhdhhhh\nhdhhdhddddhh\ndhhhdhdhhddh\nhdhhdhd...dh\n.hhddhd...d.\n.hd.dhd.....\n....hd......\n....d......."),
 'F158': (4, 2, ".hhhhhhlhhhh\nhhllhhhhlhdh\nhhhhhhdhhhhd\nhdhdhdhhdhhh\ndhhdhdhhdhhd\n.hd.dhhd.dh.\n.d...dd...d.\n.....d......"),
 'F190': (4, 2, ".hlllhhhllh.\nhllhhhhlllld\nldlllhhllldl\nlllhhlhlhdld\ndld.h.hh.ddl\n.hh.hh.h..h.\n.d.........."),
 'F204': (4, 2, ".hhhhhhhhhh.\nhhdhhddhlhhh\nhhdhdhhdlhdh\nhhdhddhdhhdh\nhhddhhhdhhdh\n.hd.dhddddd.\n.dd.ddddddd."),
 'A013': (12, -2, """...KKK.....
..KhhhK....
.KddhhlK...
KddddhhhK..
.KddddhhK..
..KdddhhK..
..KdddhdK..
...KddhdK..
...KddddK..
....KdddK..
....KddK...
...KddhK...
...KddhK...
...KdhhK...
...KdhhK...
...KdhhK...
....KdhdK..
.....KdhdK.
......KKKdK"""),
 'P047': (12, 0, ".dd.dd.\ndhhdhhd\ndhlhhhd\n.dhhhd.\n..dhd..\n...d..."),
 # ---- 가게 주인 여섯(2026-12-07): 벌컨, 지도윤, 마녀, 곽상길, 반지, 허밍버드
 'E020': (5, 8, "...K..K...\nKKK....KKK\n.eb....eb."),
 'E030': (4, 8, "K..........K\n.KKK....KKK.\n.wab....wab."),
 'E058': (4, 8, "K..........K\nKKKK....KKKK\n..eb....eb.."),
 'E080': (4, 7, "....K..K....\nKKKK....KKKK\n.wab....wab.\n.cbc....cbc.\n.eee....eee."),
 'B171': (1, 0, """......KKKKKK.....
....KKhhhhdhKK...
...KhhhhhhhhhhK..
..KlhhhhhhhhhhlK.
.KhhllhhlhhdhlhhK
KhhhhhddhhhdhhhdK
.Khhhd......dhhdK
.Kdh..........hdK
.Kdd..........ddK
.K.d..........d.K
.K..............K"""),
 'B095': (2, 0, """.....KK..KK.....
...KKhhKKhhKK...
..KdhdddhddhdK..
.KhhdhhddhhhhdK.
KdhdhdddhddhhhdK
KhdhdhhhhhhdhdhK
Khdhd......dhddK
Kdh..........hdK
Kdh..........hdK
Khh..........hhK
Khd..........dhK
Kdd..........ddK
.Kd..........dK.
.Kh.........dhK.
.Kh.........dhK.
Khdd.......dddhK
.KKK........KKK."""),
 'B122': (0, -2, """.......h..KK........
......Kh.KhK..K.....
...K.KhdKhhdKKhK....
..KhKdhhdhhhhhhdKKK.
..KhhdhhhdhhhhdhhhK.
..KhhhdhhhdhhhhhhK..
KKddhhhdhhdhhddhhdK.
KhhhddddddddddhhdhhK
.Khhhd........ddhhK.
..Khd..........dhK..
..Kd............dK..
..Kd............dK..
..K..............K.."""),
 'B086': (2, 0, """.....KKKKKK.....
...KKhdddhhKK...
..KhhhhdhhhhhK..
.KhhhhlhhlhhhhK.
KhhhhlddddlhhhhK
KhhhldlllldlhhhK
Khhdl......ldhhK
Khh..........hhK
Khd..........dhK
Kd............dK
K..............K"""),
 'B021': (1, 0, """.....KKK..KKK.....
...KKhhhKKhhhKK...
..KhhhddddddhhhK..
..KlhdhhddhhdhlK..
.KhhlhldddhhlhlhK.
.KhhhhhdlldhllhhK.
Khhhhd......hhhhhK
Khhh..........hhhK
.Kh............hK.
.Kd............dK.
.K..............K."""),
 'B026': (0, 0, """.......KK..KK.......
.....KKhhKKhhKK.....
....KhhddhhhhhhK....
...KhhdhhdhhhdhhK...
..KhhdhhdhhdhhdhlK..
..KhdhhddddddhhlhK..
..Khdh........lhhK..
..Khd..........hhK..
..Kdh..........hhK..
.Khdh..........hhhK.
.Khhd..........dhhK.
Khhdd...........dhhK
Khhdd..........ddhhK
.Khdd..........ddhK.
..Khd..........dhK..
..Khdd........ddhK..
.Khhdd........ddhhK.
..KKKKK......KKKKK.."""),
 'F069': (4, 2, "hhhddhddhdhh\nhhdhhddhhhdh\nddhhdhdddhhh\nhhddhdlldddh\nhd..hd....dh\n.d.dd......."),
 'F195': (4, 2, ".ldlldllhdh.\nhldhhdhhdlld\ndhdhhdhhdhhd\nhdhdhdhdhhdh\nd..........d"),
 'F160': (4, 2, ".hhhdhhhllh.\ndhhdhddhhhhh\nhhddddddhdhh\nhdddddddhdhd\nhdd....dhdhd\n.d.....dhdh.\n........d.d."),
 'F076': (4, 2, ".hhhhhhhdhh.\nhhhhhhhhhhhh\nlhlhhhlhdhhl\nhlhldlldldlh\nhdhhdlhdldlh\n.hhdhhd...d.\n.hdddd....d."),
 'F048': (4, 2, ".hhhdhhhhhh.\nhhhhdhhhhhhh\nhhhdhhhhhhhh\nhdhdhhhdhhdh\ndhd.dhhhdhhd\n.h...dhd.dh.\n.d....dh..d."),
 'A002': (7, -4, ".KKKK.\nKhhhhK\nKhhdhK\n.KddK.\n..KK.."),
 'P018': (2, 7, ".KKKKKKKKKKKKKK.\nKggggggggggggggK\nKggggggggggggggK\nKggggggKKggggggK\n.KggggK..KggggK.\n..KKKK....KKKK.."),
 'P048': (12, 3, "..dd\n.dhd\ndhd.\ndd.."),
 'P015': (2, 1, "...KKK....KKK...\n..KhhhK..KhhhK..\n.KhggghKKhggghK.\nKdhggghddhggghdK\nKdhggghKKhggghdK\nKKKhhhK..KhhhKKK\n...KKK....KKK..."),
 'P029': (-1, -4, """..........KKKKK.......
.........KhhhhhK......
........KhhhddhhK.....
.......KhhhhhhdKKK....
......KhhllllhhK......
.....KdddlddldddK.....
.....KdddlddldddK.....
....KhhhhhhhhhhhhK....
..KKhhhhhhhhhhhhhhKK..
.KhhhKKKKKKKKKKKKhhhK.
KhKKK............KKKhK
KKg................gKK
.gg................gg."""),
}

# 통짜 도트: 「도트 외형」의 완성본 그대로 (x, y, 색, 칸)
WHOLE = {
 'geiz': (2, -1, dict(a='#010201', b='#292929', c='#791413', d='#404241', e='#a32321', f='#565656'), """.....aaaaaa.....
...aabbbbbbaa...
..abbbbbbbbbba..
.abbbbbbbbbbbba.
abbbaaaaaaaabbba
abbaddddddddabba
abadaaaddaaadaba
abaacccaacccaaba
abaaeeeaaeeeaaba
abaaeeaddaeeaaba
abadaadaadaaaaba
.abaddaffaaffaa.
..abadaddaafba..
...aaaaaaaaaa...
..ababababaaba..
..abaaaaaaaaba..
...aabbbbbbaa...
....abbaabba....
.....aa..aa....."""),
 'akasha': (2, 0, dict(a='#1a1216', b='#141838', c='#2a2020', d='#3a2c20', e='#1b214a', f='#2a2a38', g='#232a5c', h='#284244', i='#3a5a5c', j='#926e00', k='#5066a4', l='#7f92cc', m='#d6a892', n='#e8e2d0', o='#f6dccb', p='#f6f8fc'), """.....aaaaaa.....
...aaeeggggaa...
..aggeggggggga..
.agggegggggggga.
aggggbggggggggga
agggbobgggggggga
aggboobeggggbgga
agboooobeggggbga
aebddddobegggbga
amjokkoddbeggbga
amjolpoooolbgbga
aajolloooollbbaa
ajaooooooooooaa.
.abaiiinniiiaag.
.abaohinnihoa.a.
.aebaffaaffa.ag.
..aaaccaacca..a.
.....aa..aa....."""),
 # 옷은 문서 「도트 외형」의 통짜 도트와 다르다: 스탠딩 그림에 맞춰 테오도르만 파란 셔츠·흰 바지로 바꿨다(2026-12-08, 사용자 지적. 색은 같은 날 바뀐 새 스탠딩에서 뽑았다). 헌터 아카샤의 코트 안은 맨살이 아니라 크림색 티셔츠다(원래 도트 그대로)
 'theo': (1, 0, dict(a='#1a1216', b='#1a1a20', c='#2a1c14', d='#2a2c36', e='#30323c', f='#7a4a1c', g='#1983d1', h='#d8922e', i='#58b4f8', j='#f0c452', k='#dcae94', l='#c2c8d4', m='#fdf0b0', n='#fbe0cc', o='#eceff4', p='#ffffff', q='#057dbd', r='#095896', s='#f7f7f5'), """......aaaaaa......
....aahjjjjjaa....
...ajjjjjjjjjja...
..ajmjmmjjjjjjja..
.ajjjmjhjhjjjjjja.
.ajhjjhhhhhjjjhja.
ahhjjjhnnnhjhjjhja
ahhjhjhnnnhjhjjhha
afhhnhnnnnnhnhjhfa
.akhcccnnnnccchka.
.aknpignnnnpignka.
..fniignnnniignf..
..hfnnnnnnnnnnfh..
...haqqqrrqqqah...
....anrqrrqrna....
.....assaassa.....
.....abbaabba.....
......aa..aa......"""),
}

# (지도윤은 본인 기준 왼눈 주황, 오른눈 초록. 그림에서는 보는 쪽 왼쪽이 초록)
# 이름: 눈, 뒷머리, 앞머리, 부속[(번호, 가로, 세로, 뒤집기, 겹)], 소품[(번호, 가로, 세로, 겹, 색)], 머리 (밝음, 기본, 어두움), 홍채, 속눈썹, 하이라이트, 피부, 옷 (겉, 안, 바지, 신발)
PEOPLE = {
 'daniel': ('E017', 'B065', 'F026', [], [], ('#81818a', '#333442', '#23232d'), '#096c2a', None, '#f6fef9', '#a8725a', ('#6f7050', '#eeeae2', '#2a2420', '#1a1614')),
 'sosia':  ('E079', 'B132', 'F204', [], [('P047', -1, 1, 3, '#f141ab')], ('#7afcf1', '#29fae8', '#1caa9e'), '#e65cb5', None, '#7df7ed', '#fef0ea', ('#f5bd45', '#f5bd45', '#f5bd45', '#7a5a20')),
 'jaun':   ('E075', 'B190', 'F190', [], [], ('#5f472b', '#472e10', '#372003'), '#f28b6e', None, '#fbdad1', '#fbe3df', ('#dcaf84', '#dcaf84', '#6a5040', '#3a2a20')),
 'juhwan': ('E021', 'B063', 'F158', [], [], ('#a49589', '#6d5440', '#4a392c'), '#141414', None, '#fceded', '#f0c6a8', ('#f1efec', '#f1efec', '#f29c2c', '#3a2a20')),
 'noah':   ('E021', 'B089', 'F092', [], [], ('#6e6e70', '#151519', '#0e0e11'), '#293c75', None, None, '#fcd9be', ('#1c2433', '#0c0c10', '#23232b', '#101014')),
 'enjeo':  ('E025', 'B097', 'F083', [], [], ('#a38f80', '#6b4a32', '#493222'), '#c4c8cf', None, '#ecedf0', '#fbdcc8', ('#f2f0ee', '#f2f0ee', '#2a2622', '#1a1614')),
 'sion':   ('E073', 'B130', 'F022', [], [], ('#dee0e1', '#cacdce', '#a0a1a2'), '#080808', '#71797a', '#b0b0b0', '#fbe3df', ('#ededec', '#4f9bb0', '#4f9bb0', '#2a2a30')),
 'ain':    ('E061', 'B153', 'F153', [], [], ('#dadada', '#c2c1c8', '#858585'), '#454868', None, '#c3c4cf', '#fbe3df', ('#f2eeea', '#f2eeea', '#151515', '#0c0c0c')),
 'juho':   ('E061', 'B092', 'F148', [], [], ('#81818a', '#333442', '#23232d'), '#5f22b4', None, '#ccb8f5', '#fbe3df', ('#1c1c1e', '#ececec', '#161618', '#0c0c0c')),
 'bore':   ('E061', 'B128', 'F128', [], [], ('#616161', '#000000', '#000000'), '#000000', None, '#000000', '#fef0ea', ('#262629', '#f2f3f3', '#1e1e22', '#0c0c0c')),
 'zen':    ('E021', 'B092', 'F007', [('A013', 0, 0, 0, 0)], [], ('#7d9e82', '#2d6236', '#1f4325'), '#d11a1a', None, '#f0b6b6', '#a8725a', ('#c8b49e', '#0a0a0a', '#f0eeea', '#2a2622')),
 # 가게 주인. 옷은 「인물」 문서의 차림을 따랐다(지도윤 얼룩덜룩한 앞치마, 마녀 검은 로브). 적힌 게 없는 사람은 가게에 맞춰 골랐다
 'vulcan':  ('E021', 'B122', 'F160', [], [('P015', 0, 0, 3, '#954218', '#cfe8ff', .45)], ('#68af9c', '#0c7e60', '#085641'), '#9a901d', None, '#dfdbb7', '#fbdcc8', ('#6b4a32', '#3a3a40', '#2e2e34', '#1a1614')),
 'doyun':   ('E080', 'B095', 'F195', [], [('P048', 0, 0, 3, '#0aeb55')], ('#ffa16a', '#ff670f', '#ad460a'), ('#2aa84a', '#f52500'), None, None, '#fbdcc8', ('#e8dcc4', '#3d6fb0', '#2a2a34', '#1a1614')),
 'witch':   ('E075', 'B026', 'F048', [], [('P029', 0, 0, 3, '#270948', '#000000', .85)], ('#857eba', '#3b2f8f', '#282061'), '#ff2a2a', None, '#ffbbbb', '#fbe3df', ('#1c1822', '#3a2a52', '#1c1822', '#0e0c12')),
 'gwak':    ('E020', 'B171', 'F069', [], [('P018', 0, 0, 3, '#222222', '#1c1c1c', .85)], ('#9b92a4', '#5e4f6d', '#40364a'), '#2b5403', None, None, '#cd9470', ('#4f6a3a', '#e6dcc0', '#4f6a3a', '#3a2a1c')),
 'banji':   ('E030', 'B086', 'F026', [('A002', 0, 1, 0, 0)], [], ('#afb29f', '#7e8264', '#565844'), '#a28694', None, '#e1d8dd', '#dfa98a', ('#3a2e3e', '#c9b26a', '#26222a', '#141216')),
 'humming': ('E058', 'B021', 'F076', [], [], ('#6c9499', '#125943', '#0c383d'), '#141414', None, '#b4b4b4', '#fbdcc8', ('#1a1a1e', '#ece8e0', '#1a1a1e', '#0c0c0e')),
 # 조연(2026-12-07). 조합식은 「도트 외형」 그대로. 옷은 「인물」에 적힌 차림을 따랐다: 파필리 검은 드레스, 미트라 정장, 나라다 낡은 외투, 베르나르 셔츠.
 # 나머지 옷은 임시다: 관리청 실무진은 남색, 교도관은 회색, 학생 교복은 분원 이름의 색(본원 푸른 사자 파랑, 2구역 은빛 사슴 은색, 8구역 먹빛 거북 먹색, 10구역 붉은 늑대 붉은색)
 'unha':    ('E062', 'B110', 'F011', [], [], ('#bbbbcc', '#9191ac', '#636375'), '#553d16', None, '#c9c1b4', '#fbdcc8', ('#2b3a55', '#e8e8ea', '#2b3a55', '#1a1a22')),
 'munhyuk': ('E052', 'B029', 'F174', [], [('P063', 0, 0, 2, '#b39173')], ('#6c7272', '#121c1b', '#0c1312'), '#3d2b1f', None, '#c1bbb7', '#f2c49c', ('#3a4a3a', '#d8d4c8', '#2e2e30', '#1a1614')),
 'bernard': ('E057', 'B120', 'F120', [], [], ('#cdc7b9', '#afa48e', '#777061'), '#5b6276', None, '#cbcdd3', '#f0c6a8', ('#e8e4dc', '#e8e4dc', '#2a2a30', '#141418')),
 'siyeol':  ('E033', 'B171', 'F171', [], [], ('#8669c2', '#3c0d9c', '#29096a'), '#576d8e', None, '#c9d0db', '#f1cabf', ('#2b3a55', '#e8e8ea', '#2b3a55', '#1a1a22')),
 'hornet':  ('E061', 'B095', 'F133', [], [], ('#fbf3e3', '#f9ebd2', '#a9a08f'), '#588cf3', None, '#cadafb', '#fef0ea', ('#2b3a55', '#e8e8ea', '#2b3a55', '#1a1a22')),
 'papili':  ('E074', 'B052', 'F204', [], [('P044', 1, 2, 3, '#c0392b')], ('#727272', '#1c1c1c', '#131313'), '#d10a0a', None, None, '#fef0ea', ('#141416', '#141416', '#141416', '#0c0c0e')),
 'seol':    ('E002', 'B079', 'F039', [], [], ('#f9fef3', '#f6fdec', '#a7aca0'), '#747474', '#929694', None, '#fbe3df', ('#2b3a55', '#e8e8ea', '#2b3a55', '#1a1a22')),
 'satya':   ('E061', 'B072', 'F002', [('A010', -1, 6, 0, 0), ('A010', 1, 6, 1, 0)], [('P040', 0, 0, 3, '#902e23')], ('#a99b94', '#755e52', '#504038'), ('#a72039', '#6f7d8c'), None, None, '#f0c6a8', ('#5a4a44', '#e6dcc8', '#33302e', '#1a1614')),
 'jinha':   ('E033', 'B021', 'F190', [], [], ('#4c649e', '#31457c', '#1b3993'), '#1274a5', None, '#ffffff', '#fbdcc8', ('#27364f', '#e9e9ee', '#27364f', '#14141a')),
 'pungwol': ('E026', 'B060', 'F113', [], [], ('#8d7874', '#47261f', '#301a15'), '#f79159', None, '#fcdcca', '#f0c6a8', ('#b0623a', '#f0e6d8', '#3a2a22', '#1a1614')),
 'wicheon': ('E025', 'B170', 'F170', [], [('P055', 0, 0, 2, '#f1b40e')], ('#c2efc0', '#9de59a', '#6b9c69'), '#76e5aa', None, '#d3f7e4', '#fbdcc8', ('#4f7a5a', '#efe9dc', '#3a3a34', '#1a1a18')),
 'gakyul':  ('E023', 'B094', 'F094', [], [('P045', 0, -1, 3, '#3f8a5a')], ('#d2f0ed', '#b7e6e2', '#7c9c9a'), '#363636', None, None, '#fbdcc8', ('#6fa3a0', '#f4f4ee', '#39505a', '#1a1e22')),
 'kan':     ('E022', 'B169', 'F169', [], [('P053', 0, 3, 3, '#66add1')], ('#6993b5', '#0d5087', '#09365c'), '#cfcfcf', None, '#f0f0f0', '#f0c6a8', ('#3f6f9a', '#e8eef2', '#2a3340', '#14181c')),   # 머리 위 새는 그림 밖으로 나가서 세 칸 내렸다(임시)
 'hakyung': ('E023', 'B044', 'F126', [('A002', 0, 2, 0, 0)], [], ('#c6c9cd', '#a3a8ae', '#6f7276'), '#0c0754', None, '#b1b0c8', '#f0c6a8', ('#6a6f78', '#f0eee8', '#4a4d55', '#222226')),
 'sihan':   ('E023', 'B171', 'F023', [], [], ('#948e9c', '#524860', '#383141'), '#293b17', None, '#bbc0b5', '#fbdcc8', ('#2f4f8f', '#f2f2f2', '#27324a', '#15171c')),
 'horan':   ('E039', 'B033', 'F040', [('A017', 0, -2, 1, 0), ('A017', 0, -2, 0, 0)], [], ('#d6dfff', '#bdccff', '#818bad'), '#4d5c00', None, '#c6cbad', '#fef0ea', ('#2f4f8f', '#f2f2f2', '#27324a', '#15171c')),
 'junhyung':('E023', 'B085', 'F085', [], [], ('#7e7f83', '#2f3037', '#202125'), '#146371', None, '#b4cdd2', '#fef0ea', ('#5a5a52', '#dcd8cc', '#3a3a3a', '#1c1c1c')),
 'hwan':    ('E059', 'B163', 'F026', [('A032', 0, 0, 0, 0)], [], ('#dfdae1', '#cbc4cf', '#8a858d'), '#7b7960', None, '#d5d4cc', '#fbdcc8', ('#c9ccd4', '#ffffff', '#5a5f6c', '#22242a')),
 'lvlong':  ('E067', 'B058', 'F058', [], [('P054', 0, 0, 3, '#3a3a3a')], ('#daf9b3', '#c4f584', '#85a75a'), '#0f0f0f', None, '#b2b2b2', '#fef0ea', ('#c9ccd4', '#ffffff', '#5a5f6c', '#22242a')),
 'garam':   ('E022', 'B026', 'F042', [], [('P037', 0, 0, 3, '#34393d')], ('#737475', '#1d1f20', '#141516'), '#233761', None, '#b9bfcc', '#fbe3df', ('#c9ccd4', '#ffffff', '#5a5f6c', '#22242a')),
 'yeonho':  ('E073', 'B143', 'F046', [], [], ('#b2b5b5', '#828787', '#585c5c'), '#6b7a3a', None, '#d0d4c0', '#fbdcc8', ('#2a3136', '#e9e6dc', '#22282c', '#101214')),
 'haris':   ('E066', 'B148', 'F069', [], [], ('#ffa8a6', '#ff7370', '#ad4e4c'), '#70bc24', None, '#d1eab9', '#f1cabf', ('#8a2f2f', '#f0e8e0', '#2e2626', '#141010')),
 'capri':   ('E073', 'B016', 'F021', [('A010', 1, 0, 1, 0)], [], ('#f6fbf9', '#f1f8f5', '#a4a9a7'), '#b30f00', None, '#e7b2ad', '#6e4634', ('#8a2f2f', '#f0e8e0', '#2e2626', '#141010')),
 'maro':    ('E007', 'B046', 'F209', [], [('P038', 0, 0, 3, '#808bac')], ('#7a8c94', '#284653', '#1b3038'), '#763d3d', None, '#d3c1c1', '#fbdcc8', ('#4a3a34', '#b8a890', '#2e2a28', '#141210')),
 'sol':     ('E003', 'B070', 'F081', [], [('P003', 0, 0, 3, '#e59ab0')], ('#afcddd', '#7eafc8', '#567788'), '#2a2f3d', None, '#bbbcc1', '#fbdcc8', ('#2a3136', '#e9e6dc', '#22282c', '#101214')),
 'eagle':   ('E025', 'B067', 'F067', [], [], ('#f7f7f4', '#f2f2ee', '#b9b9b0'), '#c9a52a', None, '#eee2bb', '#fbdcc8', ('#3a3d44', '#8a8d94', '#2a2c30', '#121214')),
 'magpie':  ('E029', 'B028', 'F028', [], [], ('#e8e8e8', '#1a1a1e', '#121214'), '#141414', None, '#b4b4b4', '#fbdcc8', ('#2a2a2e', '#e4e0d8', '#2a2a2e', '#0e0e10')),
 'kingfisher': ('E017', 'B133', 'F133', [], [], ('#7a718d', '#291a47', '#1c1230'), '#2a2018', None, '#bbb8b5', '#f0c6a8', ('#1e1a2a', '#3a3550', '#1a1824', '#0a0a0e')),
 'gyeolok': ('E012', 'B120', 'F043', [('A018', -4, 4, 0, 0)], [], ('#1e1e1f', '#151519', '#0e0e11'), '#5e2e12', None, '#cbbcb3', '#cd9470', ('#5a6068', '#d0d0c8', '#3a3e44', '#1a1a1c')),
 'kenji':   ('E032', 'B158', 'F158', [], [], ('#727275', '#1c1c20', '#131316'), '#1d63bf', None, '#bcd5f5', '#f0c6a8', ('#5a6068', '#d0d0c8', '#3a3e44', '#1a1a1c')),
 'mitra':   ('E009', 'B195', 'F195', [], [], ('#8a8480', '#433832', '#2e2622'), '#00613a', None, '#adccc0', '#f2c49c', ('#2a2e36', '#f0f0f0', '#2a2e36', '#101012')),
 'hoeju':   ('E061', 'B085', 'F085', [], [('P059', 0, 0, 3, '#d9b24a')], ('#a99bd2', '#674dac', '#503f7c'), '#8e862f', None, '#dbd8bc', '#f2c49c', ('#3a2a4a', '#d9b24a', '#2a2034', '#120e16')),
 'narada':  ('E067', 'B202', 'F124', [], [], ('#bdb3a6', '#95846f', '#655a4b'), '#454545', None, '#c3c3c3', '#fbe3df', ('#7a6e58', '#b8ae98', '#4a443a', '#221e18')),
 # 2026-12-09 더함. 조합식은 「도트 외형」 그대로, 옷은 임시(피노: 검은 재킷에 흰 안쪽 옷, 정우연: 베이지 코트)
 'pino':    ('E042', 'B100', 'F019', [('A034', 0, -1, 1, 3)], [], ('#cd6775', '#ae0a20', '#760716'), '#747474', None, None, '#fbdcc8', ('#26262c', '#f0ece4', '#26262c', '#101014')),
 'uyeon':   ('E075', 'B167', 'F201', [], [], ('#b6a596', '#8a6e56', '#5e4b3a'), '#5f22b4', '#20093a', '#ccb8e7', '#fbe3df', ('#cdb89a', '#f4efe6', '#4a3f38', '#2a2220')),
 'baekju':  ('E021', 'B148', 'F148', [], [], ('#eee5d4', '#e4d5b9', '#9b917e'), '#bfb2ab', None, None, '#fef0ea', ('#e8e2d2', '#3a3a44', '#3a3a44', '#1a1a20')),
 'heukya':  ('E061', 'B152', 'F152', [], [], ('#776b8c', '#231145', '#180c2f'), '#000000', None, '#adadad', '#f0c6a8', ('#22203a', '#e4dcc8', '#22203a', '#0e0c16')),
 # 각연 지원 다섯(호감 60 보상). 조합식은 「도트 외형」 그대로. 옷 색은 스탠딩이 없어 임시(박주호의 검은 정장 계열)
 'dansae':  ('E023', 'B016', 'F016', [], [('P014', 0, 0, 3, '#4c4b29')], ('#b4b8b2', '#868c82', '#5b5f58'), '#47506c', None, '#ccd1e0', '#fbe3df', ('#24262c', '#ececec', '#1c1e22', '#0c0c0c')),
 'yohan':   ('E076', 'B098', 'F143', [], [('P021', 0, 1, 3, '#2f5fb3', '#cfe8ff', 0.45)], ('#dbd6be', '#c5bd96', '#868166'), '#15777a', None, '#bff3ee', '#fbdcc8', ('#24262c', '#ececec', '#1c1e22', '#0c0c0c')),
 'kang':    ('E045', 'B105', 'F105', [], [], ('#baab89', '#907841', '#62522c'), '#363636', None, '#9c9c9c', '#dfa98a', ('#24262c', '#ececec', '#1c1e22', '#0c0c0c')),
 'geomseong': ('E061', 'B086', 'F104', [], [], ('#798e8c', '#274946', '#1b3230'), '#3a1d1d', None, '#c0b7b7', '#f0c6a8', ('#24262c', '#ececec', '#1c1e22', '#0c0c0c')),
 'seohyeol': ('E075', 'B166', 'F166', [], [], ('#8f7878', '#4a2626', '#321a1a'), '#474747', None, '#c4c4c4', '#fbe3df', ('#24262c', '#ececec', '#1c1e22', '#0c0c0c')),
}

# 조연 부품: tools/parts_cast.txt (문서 「도트 부품」 형식 그대로)
def _cast_parts():
    import re
    t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'parts_cast.txt'), encoding='utf8').read()
    for m in re.finditer(r'### (\w+) \| x (-?\d+) y (-?\d+)\n```\n(.*?)\n```', t, re.S):
        rows = m.group(4); L = {len(r) for r in rows.split('\n')}
        assert len(L) == 1, '줄 길이가 다르다: ' + m.group(1)
        assert m.group(1) not in PARTS, '겹친 부품: ' + m.group(1)
        PARTS[m.group(1)] = (int(m.group(2)), int(m.group(3)), rows)
_cast_parts()

INK = (0x1a, 0x12, 0x16)
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
mul = lambda c, k: tuple(int(round(v * k)) for v in c)


def put(cv, x0, y0, rows, pal, flip=False, dx=0, dy=0):
    for j, row in enumerate(rows.split('\n')):
        for i, ch in enumerate(row):
            if ch == '.' or ch not in pal: continue
            x = x0 + i
            if flip: x = 19 - x
            x += dx + OX; y = y0 + j + dy + OY
            if 0 <= x < W and 0 <= y < H: cv[y, x] = (*pal[ch], 255)


def build(spec):
    eye, back, front, acc, props, hair, iris, lash, hl, skin, cloth = spec
    l, h, d = map(hx, hair); sk = hx(skin); ir2 = hx(iris[1]) if isinstance(iris, tuple) else None; ir = hx(iris[0] if ir2 else iris)   # 홍채가 (보는 쪽 왼눈, 오른눈)이면 오드아이
    hp = dict(l=l, h=h, d=d, k=mul(d, .5), K=INK)
    a, i, p, b = map(hx, cloth)
    bp = dict(K=INK, s=sk, S=(int(sk[0] * .87), int(sk[1] * .77), int(sk[2] * .72)), a=a, A=mul(a, .75), i=i, p=p, b=b)
    ep = dict(K=hx(lash) if lash else (0x14, 0x14, 0x14), e=ir, c=mul(ir, .89), b=mul(ir, .72), a=mul(ir, .6), w=hx(hl) if hl else (0xce, 0xce, 0xce))
    cv = np.zeros((H, W, 4), np.uint8)
    for n, dx, dy, fl, z in acc:
        if z == 0: put(cv, *PARTS[n], hp, fl, dx, dy)
    put(cv, *BODY, bp)
    put(cv, *PARTS[eye], ep)
    if ir2:
        ex, ey, er = PARTS[eye]; half = len(er.split('\n')[0]) // 2
        put(cv, ex + half, ey, '\n'.join(r[half:] for r in er.split('\n')), dict(ep, e=ir2, c=mul(ir2, .89), b=mul(ir2, .72), a=mul(ir2, .6)))
    put(cv, *PARTS[back], hp)
    for n, dx, dy, z, col, *gl in props:   # z2: 얼굴 앞, 앞머리 뒤(흉터, 귀걸이)
        if z == 2: c = hx(col); put(cv, *PARTS[n], dict(h=c, l=tuple(int(c[k] * .62 + 255 * .38) for k in range(3)), d=mul(c, .68), k=mul(c, .34), K=INK), False, dx, dy)
    put(cv, *PARTS[front], hp)
    for n, dx, dy, fl, z in acc:   # z3: 맨 앞에 오는 부속(피노의 땋은 가닥)
        if z == 3: put(cv, *PARTS[n], hp, fl, dx, dy)
    for n, dx, dy, z, col, *gl in props:
        if z == 2: continue   # gl = (유리색, 유리 진하기): 유리 칸 g 는 그 색을 그만큼 불투명하게 겹친다
        c = hx(col); pp = dict(h=c, l=tuple(int(c[k] * .62 + 255 * .38) for k in range(3)), d=mul(c, .68), k=mul(c, .34), K=INK)
        put(cv, *PARTS[n], pp, False, dx, dy)
        if gl:
            g, al = hx(gl[0]), gl[1]; x0, y0, rows = PARTS[n]
            for j, row in enumerate(rows.split('\n')):
                for i, ch in enumerate(row):
                    x, y = x0 + i + dx + OX, y0 + j + dy + OY
                    if ch == 'g' and 0 <= x < W and 0 <= y < H:
                        base = cv[y, x, :3] if cv[y, x, 3] else np.array(g)
                        cv[y, x] = (*[int(round(base[k] * (1 - al) + g[k] * al)) for k in range(3)], 255 if cv[y, x, 3] else int(255 * al))
    return cv


if __name__ == '__main__':
    os.makedirs('assets/people', exist_ok=True)
    out = {}
    for n, spec in PEOPLE.items(): out[n] = build(spec)
    for n, (x, y, pal, rows) in WHOLE.items():
        cv = np.zeros((H, W, 4), np.uint8); put(cv, x, y, rows, {k: hx(v) for k, v in pal.items()}); out[n] = cv
    for n, cv in out.items(): Image.fromarray(cv).save('assets/people/%s.png' % n)
    print(len(out), '명')
