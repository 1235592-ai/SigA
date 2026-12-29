# 스탠딩 모음

웹게임에 쓰는 인물 스탠딩. 게임 코드는 없다. `main`과 따로 노는 브랜치다.

- `stand/`: 바로 쓰는 그림. 투명 배경, 도트 한 칸이 1픽셀. 키울 때는 정수배로, `image-rendering: pixelated`
- `original/`: 도트로 줄이기 전 큰 그림(있는 사람만). 배경이 있다
- 자르지 않은 길이 그대로 둔다. 게임에서 머리를 위에 맞추고 아래를 가린다
- 키: `stand/show.json`에 적힌 사람은 그림 위에서부터 그 줄 수만 보여 주고, 잘린 밑을 화면 바닥에 맞춘다. 그러면 여럿이 서도 키 차이가 난다. 파일은 자르지 않는다. 안 적힌 사람은 위 방식 그대로
  ```js
  // img: 스탠딩 <img>, n: show.json 값, z: 확대 배수. 부모는 바닥 정렬
  if (n) Object.assign(img.style, { width: img.naturalWidth * z + 'px', height: n * z + 'px', objectFit: 'cover', objectPosition: '50% 0' });
  ```
- `show.json` 값: 박주호 396줄 기준, 1cm에 3.7줄(어림값). 방주환은 박주호보다 15cm 작고, 엔저는 방주환과 비슷하고, 아인은 박주호보다 조금 크다
- 새로 넣을 때: 한 칸 4픽셀, 24색 안으로 정리하고, 정수리에서 턱까지를 95~105칸으로 맞춘다(줄이기 전에 원본을 키우거나 줄여서). 외곽선은 모자랄 때만 덧댄다. 넣으면 아래 표에도 적는다

| 파일 | 인물 | 비고 | 크기 |
|---|---|---|---|
| `stand/daniel.png` | 박다니엘 |  | 256×395 |
| `stand/geiz.png` | 가이츠 | 방독면 쓴 것 | 249×389 |
| `stand/geizoff.png` | 가이츠 | 방독면 벗은 것 | 249×389 |
| `stand/theo.png` | 테오도르 |  | 253×391 |
| `stand/jaun.png` | 허자운 |  | 256×380 |
| `stand/sosia.png` | 소시아 | 노란 점프슈트 | 224×396 |
| `stand/sosiacoat.png` | 소시아 | 가운 | 250×368 |
| `stand/juhwan.png` | 방주환 | 두 팔을 머리 뒤로. 주황 점프슈트를 허리에 묶음. 보이는 높이 340 | 184×402 |
| `stand/akasha.png` | 헌터 아카샤 |  | 251×395 |
| `stand/noah.png` | 노아 |  | 213×396 |
| `stand/enjeo.png` | 엔저 | 턱에 손. 보이는 높이 340 | 200×402 |
| `stand/sion.png` | 시온 |  | 228×396 |
| `stand/ain.png` | 아인 | 목줄, 한 손은 주머니. 보이는 높이 402 | 240×402 |
| `stand/juho.png` | 박주호 |  | 235×396 |
| `stand/bore.png` | 연보레 |  | 211×400 |
| `stand/zen.png` | 젠 |  | 250×402 |
| `stand/humming.png` | 허밍버드 |  | 256×406 |
| `stand/bernard.png` | 베르나르 | 손에 카드 | 219×397 |
| `stand/unha.png` | 서운하 | 서류철 | 213×392 |
| `stand/papili.png` | 파필리 | 검은 드레스, 손끝에 나비 | 259×406 |
| `stand/hornet.png` | 호넷 | 흰 제복. 화면보다 길다 | 266×500 |
| `stand/cheonroeje.png` | 천뢰제 | 금색 코트, 팔짱, 번개 문신. | 272×447 |
| `stand/jinha.png` | 진하 | 회색 조끼, 넥타이 매만지는 손. 옅은 미소. | 228×406 |
| `stand/chupungwol.png` | 추풍월 | 베이지 재킷, 두 손 주머니. 활짝 웃음 | 258×475 |
| `stand/manbingha.png` | 만빙하 | 회청색 코트, 흰 목폴라, 두 손 주머니. 나른한 눈, 눈송이 동공 | 249×428 |
