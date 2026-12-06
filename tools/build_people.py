"""장면에 서는 사람 도트를 조립한다. 쓰는 법: python3 tools/build_people.py   (저장소 맨 위에서. assets/people 에 쓴다)
부품 칸과 조합식은 claude.ai 프로젝트 문서 「도트 부품」「도트 외형」에서 필요한 것만 옮겨 왔다. 그리는 법도 그 문서를 따른다.
  차례: z0 부속 → 기본 몸 → 눈 → 뒷머리 → 앞머리 → z3 소품.  좌표는 (x, y), 기본 몸이 x 2~17, y 0~17.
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
 'theo': (1, 0, dict(a='#1a1216', b='#1a1a20', c='#2a1c14', d='#2a2c36', e='#30323c', f='#7a4a1c', g='#1983d1', h='#d8922e', i='#58b4f8', j='#f0c452', k='#dcae94', l='#c2c8d4', m='#fdf0b0', n='#fbe0cc', o='#eceff4', p='#ffffff'), """......aaaaaa......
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
...haoooddoooah...
....anloddolna....
.....aeeaaeea.....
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
}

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
    put(cv, *PARTS[front], hp)
    for n, dx, dy, z, col, *gl in props:   # gl = (유리색, 유리 진하기): 유리 칸 g 는 그 색을 그만큼 불투명하게 겹친다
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
