// Curated multi-day trip guides. Images are referenced by English Wikipedia
// article title and resolved to photo URLs via src/data/wiki-images.json
// (regenerate with scripts/fetch-wiki-images.mjs).

export interface GuidePlace {
  name: string;
  /** Search text that Google Maps resolves to the right place. */
  query: string;
  /** Minutes. */
  stay: number;
  note: string;
}

export interface GuideStay {
  kind: 'hotel' | 'train' | 'ship';
  name: string;
  note?: string;
  /** Google Maps link; when missing, the name is searched. */
  mapsUrl?: string;
}

export interface GuideDay {
  title: string;
  city: string;
  places: GuidePlace[];
  /** Where the night is spent. */
  stay?: GuideStay;
}

export interface Guide {
  id: string;
  title: string;
  subtitle: string;
  country: string;
  flag: string;
  days: number;
  bestSeason: string;
  budget: string;
  pace: '輕鬆' | '適中' | '緊湊';
  tags: string[];
  /** Who wrote it, for guides written from a trip the author actually took. */
  author?: string;
  /** When the author travelled this route, e.g. "2026 年 10 月". */
  travelledOn?: string;
  /** The real trip (schedule id) this guide was written from; its members travelled it. */
  tripId?: string;
  /** Wikipedia article titles for the cover and gallery photos. */
  cover: string;
  gallery: string[];
  intro: string;
  route: string[];
  itinerary: GuideDay[];
  tips: string[];
}

const GUIDES: Guide[] = [
  {
    id: 'nordic-13',
    title: '北歐五國 13 天：自駕峽灣、北極夜車、郵輪跨海',
    subtitle: '丹麥、挪威、芬蘭、瑞典，最後一路玩到倫敦',
    country: '丹麥 · 挪威 · 芬蘭 · 瑞典 · 英國',
    flag: '🇩🇰🇳🇴🇫🇮🇸🇪🇬🇧',
    days: 13,
    bestSeason: '9 – 10 月（秋色、極光季開始）',
    budget: '約 NT$ 15–20 萬 / 人（含機票）',
    pace: '緊湊',
    tags: ['自駕', '峽灣', '夜車', '郵輪', '北極圈', '家族旅行'],
    author: 'Weiwei',
    travelledOn: '2026 年 10 月',
    tripId: 'apmuCp1DWXUF1myUh9Nn',
    cover: 'Nærøyfjord',
    gallery: ['Nyhavn', 'Vøringsfossen', 'Bryggen', 'Santa Claus Village'],
    intro: '這是我們一家人 2026 年 10 月實際走過的路線。從哥本哈根半日散步開始，飛到奧斯陸租九人座，花三天自駕橫越高原、峽灣與瀑布到卑爾根；再飛赫爾辛基，搭夜車一路北上跨進北極圈，回程搭郵輪橫越波羅的海到斯德哥爾摩，最後在倫敦收尾。交通方式很多元，夜車和郵輪各省一晚住宿，行程緊湊但每天都有亮點。',
    route: ['哥本哈根', '奧斯陸', '艾德峽灣', '弗洛姆', '卑爾根', '赫爾辛基', '羅瓦涅米', '斯德哥爾摩', '倫敦'],
    itinerary: [
      {
        title: '深夜出發，經布拉格轉機',
        city: '桃園',
        places: [
          {
            name: '桃園國際機場 第一航廈', query: 'Taoyuan International Airport Terminal 1', stay: 90, note: '深夜航班飛布拉格（約 13 小時），隔天一早轉機到哥本哈根。',
          },
        ],
      },
      {
        title: '半日哥本哈根：運河、麵包與購物街',
        city: '哥本哈根',
        places: [
          {
            name: '阿馬林堡宮', query: 'Amalienborg Palace', stay: 20, note: '先把行李寄在機場飯店，搭地鐵 M2 到 Kongens Nytorv 約 25 分鐘。皇宮廣場全天免費。',
          },
          {
            name: '新港 Nyhavn', query: 'Nyhavn Copenhagen', stay: 30, note: '彩色排屋運河街，拍照必去，旁邊就是國王新廣場。',
          },
          {
            name: 'Hart Bageri 丹麥麵包', query: 'Hart Bageri Gammel Mønt Copenhagen', stay: 30, note: 'Noma 團隊開的麵包坊，肉桂捲和可頌常中午前就賣光。',
          },
          {
            name: 'Strøget 斯楚格購物街', query: 'Strøget Copenhagen', stay: 60, note: '歐洲最長的徒步購物街之一，Flying Tiger 總店也在這條街上。',
          },
          {
            name: 'DØP 丹麥熱狗', query: 'DØP Amagertorv Copenhagen', stay: 30, note: '有機丹麥熱狗當晚餐；想吃漢堡可以改去 Gasoline Grill，賣完就收。',
          },
          {
            name: '市政廳廣場 & 安徒生雕像', query: 'Hans Christian Andersen statue City Hall Square Copenhagen', stay: 15, note: 'Strøget 走到底就是。回機場飯店搭地鐵 M3 轉 M2 約 30 分鐘。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Comfort Hotel Copenhagen Airport',
          note: '就在機場旁，搭地鐵直達市區。含早餐，凌晨就有外帶早餐盒，適合隔天的早班機。',
          mapsUrl: 'https://maps.app.goo.gl/KndVULbt93rexZ3x6',
        },
      },
      {
        title: '飛奧斯陸、取車，逛峽灣邊的新城區',
        city: '奧斯陸',
        places: [
          {
            name: 'Barcode Street Food', query: 'Barcode Street Food Oslo', stay: 50, note: '早班機飛奧斯陸約 1 小時 10 分，在機場取車開進市區約 40 分鐘。午餐選擇很多。',
          },
          {
            name: '孟克博物館 MUNCH', query: 'MUNCH Museum Oslo', stay: 90, note: '必看《吶喊》《聖母》《吸血鬼》，門票是預約時段入場。',
          },
          {
            name: '奧斯陸歌劇院', query: 'Oslo Opera House', stay: 45, note: '走上斜坡屋頂看奧斯陸峽灣，免費。',
          },
          {
            name: 'Deichman Bjørvika 圖書館', query: 'Deichman Bjørvika Oslo', stay: 45, note: '挪威最美的公共圖書館之一，有漂亮文具，高樓層能看港灣。',
          },
          {
            name: 'WayNor 紀念品店', query: 'WayNor Lille Grensen 7 Oslo', stay: 45, note: '買挪威伴手禮。之後散步回飯店，路上吃鮭魚湯、逛超市。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Comfort Hotel Xpress Youngstorget',
          note: '奧斯陸市中心，走路到歌劇院一帶。不含早餐、房內沒有廚房，對面就是 Onepark 停車場。',
          mapsUrl: 'https://maps.app.goo.gl/3oopkAghGUrjVMnW6',
        },
      },
      {
        title: '自駕橫越高原，看沃靈瀑布',
        city: '艾德峽灣',
        places: [
          {
            name: '霍勒維恩觀景台 Holeveien utsikt', query: 'Holeveien utsikt Krokkleiva', stay: 20, note: '出城半小時的第一站，俯瞰 Tyrifjorden 湖區，停車後走幾步就到。',
          },
          {
            name: '內斯比恩小鎮 Nesbyen', query: 'Nesbyen', stay: 60, note: '中途午餐、加油、伸展。週日餐廳可能休息，加油站熱食是備案。',
          },
          {
            name: 'Vøringsfossen 沃靈瀑布', query: 'Vøringsfossen', stay: 60, note: '落差約 145 公尺，2020 年啟用的觀景步橋很壯觀，路邊停車走幾步就到。',
          },
          {
            name: '艾德峽灣小鎮 Eidfjord', query: 'Vøringfossen Hotel Eidfjord', stay: 30, note: '住 Vøringfossen Hotel，走 2 分鐘到超市。週日 Coop 可能沒開，Joker 17:00 就關。全天車程約 4 小時 50 分。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Vøringfossen Hotel',
          note: '艾德峽灣鎮上，含早餐，離沃靈瀑布約 20 分鐘車程，走幾步就到峽灣邊。',
          mapsUrl: 'https://maps.app.goo.gl/LdijqguDFAtmNyfbA',
        },
      },
      {
        title: 'Nærøyfjord 峽灣遊船',
        city: '弗洛姆',
        places: [
          {
            name: 'Flåm 碼頭', query: 'Flåm Port', stay: 20, note: '從 Eidfjord 開約 1 小時 45 分，中午搭船。',
          },
          {
            name: 'Nærøyfjord 峽灣遊船', query: 'Nærøyfjord', stay: 120, note: 'UNESCO 世界遺產、全挪威最窄的峽灣之一，約 2 小時開到 Gudvangen。',
          },
          {
            name: 'Gudvangen', query: 'Gudvangen', stay: 90, note: '小鎮不大，在碼頭附近慢慢逛，再搭接駁巴士 20 分鐘回 Flåm。',
          },
          {
            name: 'Flåm 小鎮', query: 'Flåm', stay: 45, note: '逛紀念品店、超市採買晚餐，開 10 分鐘到艾于蘭的 Wangen Apartments（有廚房）。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Wangen Apartments',
          note: '艾于蘭峽灣邊的公寓，有廚房可以自己煮，離 Flåm 約 10 分鐘車程。',
          mapsUrl: 'https://maps.app.goo.gl/jVTzswiMCYMyRw8n6',
        },
      },
      {
        title: 'Stegastein 觀景台，開進卑爾根',
        city: '卑爾根',
        places: [
          {
            name: 'Stegastein 觀景台', query: 'Stegastein Viewpoint Aurland', stay: 40, note: '早上開 20 分鐘上山，玻璃盡頭的平台俯瞰 Aurlandsfjord。',
          },
          {
            name: 'Tvindefossen 瀑布', query: 'Tvindefossen', stay: 20, note: '停車走 2 分鐘就到，是自駕途中最方便的拍照休息點。',
          },
          {
            name: '卑爾根魚市場', query: 'Bergen Fish Market', stay: 50, note: '車停 Munkebryggen 露天停車場（無限高，走 7 分鐘），午餐吃海鮮。',
          },
          {
            name: '布呂根 Bryggen', query: 'Bryggen Bergen', stay: 60, note: '漢薩同盟時代的彩色木造商行，UNESCO 世界遺產。',
          },
          {
            name: 'Fløibanen 纜車 & Fløyen 山', query: 'Fløibanen', stay: 90, note: '百年登山纜車幾分鐘到山頂，俯瞰城市與港灣。',
          },
          {
            name: 'Vågen 港邊', query: 'Vågen Bergen', stay: 60, note: '港邊散步、吃晚餐。之後開到機場飯店，加滿油在卑爾根機場還車（22:00 前，先拍油表與車況）。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Comfort Hotel Bergen Airport',
          note: '卑爾根機場旁，含早餐（04:30 起冷食、06:00 起熱食），方便還車和隔天早班機。',
          mapsUrl: 'https://maps.app.goo.gl/sDfTMcjUHiL5C2u68',
        },
      },
      {
        title: '飛赫爾辛基，搭北極夜車北上',
        city: '赫爾辛基',
        places: [
          {
            name: 'Kappeli Café', query: 'Kappeli Helsinki', stay: 55, note: '卑爾根飛赫爾辛基約 2.5 小時（時差 +1）。行李寄中央車站置物櫃，午餐吃鮭魚湯 buffet。',
          },
          {
            name: '老農貿市集 Old Market Hall', query: 'Old Market Hall Helsinki', stay: 25, note: '百年室內市場，小吃、甜點和伴手禮。',
          },
          {
            name: '烏斯佩斯基大教堂', query: 'Uspenski Cathedral', stay: 25, note: '北歐最大的東正教教堂，紅磚配金色洋蔥圓頂。',
          },
          {
            name: '赫爾辛基主教座堂', query: 'Helsinki Cathedral', stay: 25, note: '參議院廣場上的白色教堂。',
          },
          {
            name: 'Esplanadi 公園 & Moomin Shop', query: 'Esplanadi Helsinki', stay: 30, note: '林蔭大道兩旁有 Moomin、Iittala、Arabia 等芬蘭品牌。',
          },
          {
            name: 'Stockmann 百貨', query: 'Stockmann Helsinki', stay: 25, note: 'Marimekko、Fazer 巧克力一次買齊。',
          },
          {
            name: '赫爾辛基中央車站', query: 'Helsinki Central Station', stay: 15, note: '取行李搭 VR 夜車，19:29 出發、隔天 07:20 到羅瓦涅米。先在車站旁超市買零食和早餐。',
          },
        ],
        stay: {
          kind: 'train',
          name: 'VR 夜車（北極特快車）',
          note: '19:29 從赫爾辛基出發、隔天 07:20 到羅瓦涅米，在車上臥舖過夜。',
        },
      },
      {
        title: '羅瓦涅米：一腳跨進北極圈',
        city: '羅瓦涅米',
        places: [
          {
            name: '北極圈線 Arctic Circle', query: 'Arctic Circle Santa Claus Village Rovaniemi', stay: 30, note: '下夜車搭飯店接駁 8 分鐘到聖誕老人村，地上就是 66°33′N 緯線，可買跨越證書。',
          },
          {
            name: '聖誕老人辦公室', query: 'Santa Claus Office Rovaniemi', stay: 45, note: '全年都能見到聖誕老人，照片要另外付費，早點去人比較少。',
          },
          {
            name: '聖誕老人主郵局', query: 'Santa Claus Main Post Office', stay: 30, note: '寄一張蓋北極圈郵戳的明信片，還能選聖誕節當天寄達。',
          },
          {
            name: "Santa's Salmon Place", query: "Santa's Salmon Place Rovaniemi", stay: 60, note: '拉普蘭經典的明火炭烤鮭魚（loimulohi）。',
          },
          {
            name: '馴鹿園', query: 'Santa Claus Reindeer Rovaniemi', stay: 45, note: '近距離看馴鹿、餵食拍照。',
          },
          {
            name: 'Glass Resort 玻璃屋', query: 'Glass Resort Rovaniemi', stay: 60, note: '就在村裡，有廚房和私人桑拿。10 月已是極光季，天氣好躺在床上就能等。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Glass Resort',
          note: '聖誕老人村裡的玻璃屋，含早餐、有廚房和私人桑拿，天氣好躺在床上就能等極光。',
          mapsUrl: 'https://maps.app.goo.gl/1koF82oNxW1g5MkLA',
        },
      },
      {
        title: '回赫爾辛基，搭郵輪過夜',
        city: '赫爾辛基',
        places: [
          {
            name: 'Kamppi 購物中心', query: 'Kamppi Shopping Centre Helsinki', stay: 60, note: '早上飛回赫爾辛基（國內線），行李寄中央車站，在 Kamppi 吃午餐或喝咖啡。',
          },
          {
            name: 'Oodi 中央圖書館', query: 'Oodi Helsinki Central Library', stay: 40, note: '三樓「雲朵」閱覽層採光極美，可以看國會大廈，免費。',
          },
          {
            name: 'Olympia 郵輪碼頭', query: 'Olympia Terminal Helsinki', stay: 30, note: '搭 3 號電車約 15 分鐘。Tallink Silja 16:45 開船、隔天 10:00 到斯德哥爾摩，船上看波羅的海日落。',
          },
        ],
        stay: {
          kind: 'ship',
          name: 'Tallink Silja Symphony 郵輪',
          note: '海景艙房，16:45 開船、隔天 10:00 到斯德哥爾摩。不含餐，船上有自助餐可以看波羅的海日落。',
        },
      },
      {
        title: '斯德哥爾摩老城一日',
        city: '斯德哥爾摩',
        places: [
          {
            name: '斯德哥爾摩王宮', query: 'Stockholm Palace', stay: 35, note: '下船搭 Silja 接駁巴士進市區，行李寄中央車站。廣場約 12:15 有衛兵交接。',
          },
          {
            name: '大教堂 Storkyrkan', query: 'Storkyrkan Stockholm', stay: 25, note: '斯德哥爾摩最古老的教堂，有名作「聖喬治屠龍」木雕。',
          },
          {
            name: '諾貝爾博物館', query: 'Nobel Prize Museum Stockholm', stay: 45, note: '在老城大廣場 Stortorget 旁。',
          },
          {
            name: 'Meatballs for the People', query: 'Meatballs for the People Stockholm', stay: 60, note: 'Södermalm 的人氣肉丸店，有麋鹿肉丸，週末建議先訂位。',
          },
          {
            name: 'IKEA City @ Gallerian', query: 'IKEA City Gallerian Stockholm', stay: 60, note: '市中心版 IKEA。傍晚搭 Arlanda Express 20 分鐘到機場旁的 Clarion Hotel。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Clarion Hotel Arlanda Airport',
          note: '就在 Arlanda 航廈旁，不含早餐，隔天早班機走過去就能報到。',
          mapsUrl: 'https://maps.app.goo.gl/UiQWMqTJ6sbPCeyS7',
        },
      },
      {
        title: '飛倫敦，泰晤士河地標',
        city: '倫敦',
        places: [
          {
            name: 'Paddington 炸魚薯條', query: 'Fish and chips Paddington London', stay: 60, note: '早班機飛倫敦，英國非申根要排隊入境。Heathrow Express 15 分鐘到 Paddington，住海德公園旁的公寓。',
          },
          {
            name: '倫敦塔橋', query: 'Tower Bridge', stay: 60, note: '走上橋拍照，一旁就是倫敦塔。',
          },
          {
            name: '西敏區 & 大笨鐘', query: 'Big Ben', stay: 60, note: '國會大廈、西敏寺，西敏橋上能一起拍到對岸的倫敦眼。',
          },
          {
            name: 'Selfridges 百貨', query: 'Selfridges Oxford Street', stay: 60, note: 'Jellycat 旗艦店在這，週日約 18:00 打烊。',
          },
          {
            name: 'Shake Shack 牛津街', query: 'Shake Shack Argyll Street London', stay: 60, note: '晚餐吃漢堡和奶昔，吃完回飯店休息。',
          },
        ],
        stay: {
          kind: 'hotel',
          name: 'Native Hyde Park',
          note: '海德公園旁的公寓式飯店，有廚房、空間大，靠近 Paddington 車站。',
          mapsUrl: 'https://maps.app.goo.gl/mSt6W1VjresVuwg17',
        },
      },
      {
        title: '衛兵交接、大英博物館、9¾ 月台',
        city: '倫敦',
        places: [
          {
            name: '白金漢宮衛兵交接', query: 'Buckingham Palace', stay: 90, note: '11:00 開始約 45 分鐘，10:30 前到。2026 年不是每天都有，出發前先查 Household Division 官網。',
          },
          {
            name: '大英博物館', query: 'British Museum', stay: 90, note: '羅塞塔石碑、木乃伊、帕德嫩神廟石雕，免費入場。',
          },
          {
            name: '國王十字車站 9¾ 月台', query: "Platform 9¾ King's Cross", stay: 60, note: '推行李車拍照，旁邊就是哈利波特官方商店。',
          },
          {
            name: "King's Cross 晚餐", query: "King's Cross St Pancras London", stay: 60, note: '車站周邊 Nando’s、Flat Iron 都方便。再搭 Heathrow Express 去機場，晚班機至少提早 3 小時。',
          },
        ],
      },
      {
        title: '回到台灣',
        city: '桃園',
        places: [
          {
            name: '桃園國際機場 第一航廈', query: 'Taoyuan International Airport Terminal 1', stay: 30, note: '倫敦直飛約 13 小時 40 分，傍晚回到台灣。',
          },
        ],
      },
    ],
    tips: [
      '挪威段租九人座自駕，奧斯陸機場取車、卑爾根機場還車；進停車場前先看限高，卑爾根的 Munkebryggen 露天停車場沒有限高。',
      '夜車和郵輪各過一晚，省兩晚住宿也省交通時間；上車上船前先在超市買好零食和早餐。',
      '大城市都用「中央車站寄行李 → 輕裝逛 → 回來取」的方式，取行李和趕車要多留緩衝。',
      '退稅：丹麥在哥本哈根機場、挪威在卑爾根機場、芬蘭和瑞典在斯德哥爾摩 Arlanda 機場辦（櫃台在第五航廈）。',
      '週日很多超市和餐廳提早關或不開，峽灣小鎮尤其要先確認，加油站熱食是好備案。',
      '連續幾天住機場飯店，隔天搭早班機很從容，也不用擔心塞車。',
      '卑爾根到赫爾辛基有 1 小時時差；英國不在申根區，入境要排隊。',
    ],
  },
  {
    id: 'turkey-10',
    title: '土耳其 10 天攻略',
    subtitle: '伊斯坦堡、熱氣球、白色棉堡',
    country: '土耳其',
    flag: '🇹🇷',
    days: 10,
    bestSeason: '4 – 6 月、9 – 10 月',
    budget: '約 NT$ 6–9 萬 / 人',
    pace: '適中',
    tags: ['歷史', '熱氣球', '美食', '世界遺產'],
    cover: 'Cappadocia',
    gallery: ['Hagia Sophia', 'Pamukkale', 'Ephesus', 'Sultan Ahmed Mosque'],
    intro: '橫跨歐亞的伊斯坦堡、奇岩林立的卡帕多奇亞、像雪一樣的棉堡石灰華梯田，再到保存最完整的古羅馬城市以弗所。國內線航班便宜，用飛機串起來最省時間。',
    route: ['伊斯坦堡', '卡帕多奇亞', '棉堡', '以弗所', '伊斯坦堡'],
    itinerary: [
      {
        title: '蘇丹艾哈邁德區：千年古都初見面',
        city: '伊斯坦堡',
        places: [
          {
            name: '聖索菲亞大教堂', query: 'Hagia Sophia Istanbul', stay: 90, note: '現為清真寺，進入需脫鞋，女性需包頭巾。',
          },
          {
            name: '藍色清真寺', query: 'Blue Mosque Istanbul', stay: 60, note: '避開禮拜時間參觀，內部兩萬多片藍色磁磚。',
          },
          {
            name: '地下水宮殿', query: 'Basilica Cistern', stay: 60, note: '找到倒著的梅杜莎頭像。',
          },
        ],
      },
      {
        title: '皇宮與大市集',
        city: '伊斯坦堡',
        places: [
          {
            name: '托普卡匹皇宮', query: 'Topkapi Palace', stay: 180, note: '後宮需另外買票，但很值得。',
          },
          {
            name: '大巴扎', query: 'Grand Bazaar Istanbul', stay: 120, note: '四千多間店，殺價是基本禮儀。',
          },
          {
            name: '香料市集', query: 'Spice Bazaar Istanbul', stay: 60, note: '買土耳其軟糖和番紅花當伴手禮。',
          },
        ],
      },
      {
        title: '博斯普魯斯海峽與新城區',
        city: '伊斯坦堡',
        places: [
          {
            name: '博斯普魯斯海峽遊船', query: 'Eminönü ferry Bosphorus', stay: 120, note: '搭公營渡輪就能看到兩岸豪宅與堡壘。',
          },
          {
            name: '加拉達塔', query: 'Galata Tower', stay: 60, note: '黃昏上塔看金角灣，排隊時間長要提早。',
          },
          {
            name: '獨立大街', query: 'İstiklal Avenue', stay: 90, note: '坐復古紅色電車，晚上很熱鬧。',
          },
        ],
      },
      {
        title: '飛往卡帕多奇亞',
        city: '卡帕多奇亞',
        places: [
          {
            name: '格雷梅', query: 'Göreme', stay: 120, note: '住洞穴飯店，傍晚上日落觀景點。',
          },
          {
            name: '格雷梅露天博物館', query: 'Göreme Open Air Museum', stay: 120, note: '岩洞教堂裡的拜占庭壁畫。',
          },
        ],
      },
      {
        title: '日出熱氣球與奇石谷',
        city: '卡帕多奇亞',
        places: [
          {
            name: '熱氣球', query: 'Göreme Historical National Park', stay: 180, note: '凌晨四點集合，天候不佳可能取消，建議排在第一天早上以便延期。',
          },
          {
            name: '帕夏貝谷（精靈煙囪）', query: 'Paşabağ', stay: 60, note: '蘑菇狀的岩柱，童話感滿分。',
          },
          {
            name: '烏奇薩城堡', query: 'Uçhisar Castle', stay: 60, note: '整座山挖空的岩石城堡，可以看到整個谷地。',
          },
        ],
      },
      {
        title: '地下城與玫瑰谷健行',
        city: '卡帕多奇亞',
        places: [
          {
            name: '代林庫尤地下城', query: 'Derinkuyu underground city', stay: 90, note: '深達八層，可容納兩萬人避難。',
          },
          {
            name: '玫瑰谷', query: 'Rose Valley Cappadocia', stay: 150, note: '下午健行，夕陽把岩壁染成粉紅色。',
          },
        ],
      },
      {
        title: '移動到棉堡',
        city: '棉堡',
        places: [
          {
            name: '棉堡石灰華梯田', query: 'Pamukkale travertines', stay: 150, note: '需赤腳行走，傍晚光線最美。',
          },
          {
            name: '希拉波利斯古城', query: 'Hierapolis', stay: 90, note: '就在梯田上方，羅馬劇場保存很好。',
          },
          {
            name: '克麗奧佩特拉古泳池', query: 'Cleopatra Pool Pamukkale', stay: 60, note: '泡在古羅馬石柱之間的溫泉。',
          },
        ],
      },
      {
        title: '以弗所古城',
        city: '塞爾丘克',
        places: [
          {
            name: '以弗所古城', query: 'Ephesus Ancient City', stay: 180, note: '塞爾瑟斯圖書館正面是經典畫面，早上去避開人潮與烈日。',
          },
          {
            name: '聖母瑪利亞之家', query: 'House of the Virgin Mary', stay: 60, note: '相傳聖母晚年居所。',
          },
        ],
      },
      {
        title: '愛琴海小鎮',
        city: '塞爾丘克',
        places: [
          {
            name: '希林傑村', query: 'Şirince', stay: 150, note: '山城小村，試試水果酒和手工肥皂。',
          },
          {
            name: '阿爾特米斯神殿遺址', query: 'Temple of Artemis', stay: 30, note: '古代七大奇蹟之一，只剩一根柱子。',
          },
        ],
      },
      {
        title: '飛回伊斯坦堡，亞洲岸散步',
        city: '伊斯坦堡',
        places: [
          {
            name: '卡德柯伊市場', query: 'Kadıköy Market', stay: 120, note: '亞洲岸的在地生活，海鮮和甜點便宜好吃。',
          },
          {
            name: '少女塔', query: "Maiden's Tower", stay: 60, note: '傍晚從岸邊看夕陽與塔的剪影。',
          },
        ],
      },
    ],
    tips: [
      '熱氣球建議提前一個月預約，並把卡帕多奇亞排兩晚以上以備天候延誤。',
      '清真寺參觀需穿過膝衣物，女性準備一條披巾。',
      '國內線（伊斯坦堡 ⇄ 開塞利 / 代尼茲利 / 伊茲密爾）提早買常有很便宜的票。',
      '必吃：烤肉、土耳其早餐、巴克拉瓦、現擠石榴汁。',
    ],
  },
  {
    id: 'iceland-8',
    title: '冰島 8 天南岸自駕',
    subtitle: '瀑布、冰河湖、黑沙灘，冬天追極光',
    country: '冰島',
    flag: '🇮🇸',
    days: 8,
    bestSeason: '9 – 3 月（極光）、6 – 8 月（健行）',
    budget: '約 NT$ 10–14 萬 / 人',
    pace: '輕鬆',
    tags: ['自駕', '極光', '自然', '攝影'],
    cover: 'Jökulsárlón',
    gallery: ['Seljalandsfoss', 'Skógafoss', 'Reynisfjara', 'Þingvellir'],
    intro: '沿著 1 號公路往東開到冰河湖再折返，路線單純、景點密集，冬天也能安全自駕。每天車程控制在 3 小時內，留時間等光線和極光。',
    route: ['雷克雅維克', '黃金圈', '維克', '冰河湖', '雷克雅維克'],
    itinerary: [
      {
        title: '抵達雷克雅維克',
        city: '雷克雅維克',
        places: [
          {
            name: '哈爾格林姆教堂', query: 'Hallgrímskirkja', stay: 60, note: '上塔頂看彩色屋頂的首都。',
          },
          {
            name: '哈帕音樂廳', query: 'Harpa Reykjavík', stay: 45, note: '玻璃帷幕在陰天也很好拍。',
          },
        ],
      },
      {
        title: '黃金圈',
        city: '黃金圈',
        places: [
          {
            name: '辛格韋德利國家公園', query: 'Þingvellir National Park', stay: 120, note: '北美與歐亞板塊的裂縫，可以浮潛。',
          },
          {
            name: '蓋錫爾間歇泉', query: 'Geysir', stay: 60, note: '史托克間歇泉每 5–10 分鐘噴發一次。',
          },
          {
            name: '黃金瀑布', query: 'Gullfoss', stay: 60, note: '冬天部分步道結冰，穿冰爪。',
          },
        ],
      },
      {
        title: '南岸瀑布巡禮',
        city: '維克',
        places: [
          {
            name: '塞里雅蘭瀑布', query: 'Seljalandsfoss', stay: 60, note: '可以走到瀑布後面，帶雨衣。',
          },
          {
            name: '斯科加瀑布', query: 'Skógafoss', stay: 60, note: '晴天常有彩虹，旁邊階梯可上到瀑布頂。',
          },
          {
            name: '雷尼斯黑沙灘', query: 'Reynisfjara', stay: 75, note: '瘋狗浪非常危險，不要背對海浪。',
          },
        ],
      },
      {
        title: '前往冰河湖',
        city: '冰河湖',
        places: [
          {
            name: '斯卡夫塔山', query: 'Skaftafell', stay: 120, note: '健行到黑瀑布，或參加冰河健行團。',
          },
          {
            name: '傑古沙龍冰河湖', query: 'Jökulsárlón', stay: 120, note: '浮冰在湖裡慢慢漂向大海。',
          },
        ],
      },
      {
        title: '鑽石沙灘與藍冰洞',
        city: '冰河湖',
        places: [
          {
            name: '鑽石沙灘', query: 'Diamond Beach Iceland', stay: 60, note: '日出時冰塊在黑沙上閃閃發光。',
          },
          {
            name: '藍冰洞（冬季限定）', query: 'Vatnajökull ice cave', stay: 180, note: '只能跟團，11–3 月才有。',
          },
        ],
      },
      {
        title: '往回開，維克住一晚',
        city: '維克',
        places: [
          {
            name: '迪霍拉里海岬', query: 'Dyrhólaey', stay: 60, note: '夏天有海鸚鵡，冬天看海蝕拱門。',
          },
          {
            name: '維克教堂', query: 'Víkurkirkja', stay: 30, note: '山坡上的紅頂小教堂，晚上可能看到極光。',
          },
        ],
      },
      {
        title: '藍湖溫泉放鬆',
        city: '雷克雅內斯半島',
        places: [
          {
            name: '藍湖', query: 'Blue Lagoon Iceland', stay: 180, note: '一定要預約時段，泥面膜免費。',
          },
          {
            name: '雷克雅維克老港', query: 'Old Harbour Reykjavík', stay: 90, note: '吃龍蝦湯，或參加賞鯨船。',
          },
        ],
      },
      {
        title: '回程',
        city: '雷克雅維克',
        places: [
          {
            name: '凱夫拉維克機場', query: 'Keflavík International Airport', stay: 120, note: '從市區開車約 45 分鐘，還車預留時間。',
          },
        ],
      },
    ],
    tips: [
      '冬天租四輪驅動並查 road.is 路況與 vedur.is 天氣，風大時開車門要抓緊。',
      '極光看 aurora 預報（KP 值）與雲量，越暗的地方越好。',
      '加油站需要信用卡 PIN 碼。',
      '超市 Bónus 最便宜，自備保溫瓶。',
    ],
  },
  {
    id: 'kansai-7',
    title: '日本關西 7 天',
    subtitle: '京都寺社、奈良小鹿、大阪美食',
    country: '日本',
    flag: '🇯🇵',
    days: 7,
    bestSeason: '3 – 4 月（櫻花）、11 月（紅葉）',
    budget: '約 NT$ 3.5–5 萬 / 人',
    pace: '適中',
    tags: ['寺社', '美食', '親子友善', '新手'],
    cover: 'Kiyomizu-dera',
    gallery: ['Fushimi Inari-taisha', 'Arashiyama', 'Tōdai-ji', 'Osaka Castle'],
    intro: '以京都為主、奈良和大阪為輔，用 ICOCA 搭電車就能玩遍。早起避開人潮是京都的關鍵，晚上回大阪大吃。',
    route: ['京都', '奈良', '大阪'],
    itinerary: [
      {
        title: '東山散步',
        city: '京都',
        places: [
          {
            name: '清水寺', query: 'Kiyomizu-dera', stay: 90, note: '早上七點前到，清水舞台只有你和晨光。',
          },
          {
            name: '二年坂・三年坂', query: 'Sannenzaka Kyoto', stay: 75, note: '石坂老街，吃抹茶霜淇淋。',
          },
          {
            name: '八坂神社', query: 'Yasaka Shrine', stay: 45, note: '晚上點燈後很有氣氛。',
          },
          {
            name: '花見小路', query: 'Hanamikoji Street', stay: 45, note: '祇園的木造茶屋街，勿追拍藝伎。',
          },
        ],
      },
      {
        title: '千本鳥居與錦市場',
        city: '京都',
        places: [
          {
            name: '伏見稻荷大社', query: 'Fushimi Inari-taisha', stay: 150, note: '爬到四辻展望台，人潮少一半。',
          },
          {
            name: '錦市場', query: 'Nishiki Market', stay: 90, note: '京都的廚房，邊走邊吃。',
          },
        ],
      },
      {
        title: '嵐山一日',
        city: '京都',
        places: [
          {
            name: '竹林小徑', query: 'Arashiyama Bamboo Grove', stay: 45, note: '八點前到才拍得到空景。',
          },
          {
            name: '天龍寺', query: 'Tenryū-ji', stay: 75, note: '曹源池庭園四季都美。',
          },
          {
            name: '渡月橋', query: 'Togetsukyō Bridge', stay: 45, note: '旁邊的蕎麥麵店吃午餐。',
          },
        ],
      },
      {
        title: '金閣寺與哲學之道',
        city: '京都',
        places: [
          {
            name: '金閣寺', query: 'Kinkaku-ji', stay: 60, note: '晴天水面倒影最漂亮。',
          },
          {
            name: '銀閣寺', query: 'Ginkaku-ji', stay: 60, note: '侘寂美學，枯山水很耐看。',
          },
          {
            name: '哲學之道', query: "Philosopher's Path", stay: 60, note: '櫻花季是隧道，平時也很安靜。',
          },
        ],
      },
      {
        title: '奈良小鹿',
        city: '奈良',
        places: [
          {
            name: '奈良公園', query: 'Nara Park', stay: 90, note: '鹿仙貝要收好，小鹿會頂人。',
          },
          {
            name: '東大寺', query: 'Tōdai-ji', stay: 75, note: '世界最大木造建築之一裡的大佛。',
          },
          {
            name: '春日大社', query: 'Kasuga-taisha', stay: 60, note: '三千盞石燈籠。',
          },
        ],
      },
      {
        title: '大阪城與道頓堀',
        city: '大阪',
        places: [
          {
            name: '大阪城', query: 'Osaka Castle', stay: 90, note: '天守閣裡是博物館，公園賞櫻也很棒。',
          },
          {
            name: '黑門市場', query: 'Kuromon Market', stay: 75, note: '海鮮和和牛串燒。',
          },
          {
            name: '道頓堀', query: 'Dōtonbori', stay: 120, note: '固力果看板、章魚燒、大阪燒一次吃。',
          },
        ],
      },
      {
        title: '新世界與回程',
        city: '大阪',
        places: [
          {
            name: '通天閣', query: 'Tsūtenkaku', stay: 60, note: '新世界的炸串老店很便宜。',
          },
          {
            name: '關西國際機場', query: 'Kansai International Airport', stay: 120, note: '搭南海電鐵 Rapi:t 約 40 分鐘。',
          },
        ],
      },
    ],
    tips: [
      '京都公車很擠，盡量搭電車＋步行；熱門寺社早上 8 點前去。',
      '住宿可以分兩段：京都 4 晚、大阪 2 晚，省去奈良住宿。',
      '紅葉、櫻花季住宿要提前三個月以上預訂。',
    ],
  },
  {
    id: 'italy-10',
    title: '義大利 10 天經典路線',
    subtitle: '羅馬、佛羅倫斯、五漁村、威尼斯',
    country: '義大利',
    flag: '🇮🇹',
    days: 10,
    bestSeason: '4 – 6 月、9 – 10 月',
    budget: '約 NT$ 8–12 萬 / 人',
    pace: '緊湊',
    tags: ['藝術', '歷史', '美食', '火車'],
    cover: 'Manarola',
    gallery: ['Colosseum', 'Florence Cathedral', 'Grand Canal (Venice)', 'Trevi Fountain'],
    intro: '高鐵串起四座最具代表性的城市：羅馬的古蹟、佛羅倫斯的文藝復興、五漁村的彩色懸崖、威尼斯的水上迷宮。熱門景點都要預約，排好時段就能少排很多隊。',
    route: ['羅馬', '佛羅倫斯', '五漁村', '威尼斯'],
    itinerary: [
      {
        title: '古羅馬一日',
        city: '羅馬',
        places: [
          {
            name: '羅馬競技場', query: 'Colosseum Rome', stay: 120, note: '和古羅馬廣場、帕拉提諾山同一張票。',
          },
          {
            name: '古羅馬廣場', query: 'Roman Forum', stay: 120, note: '帶水和帽子，幾乎沒有遮蔭。',
          },
        ],
      },
      {
        title: '許願池與萬神殿',
        city: '羅馬',
        places: [
          {
            name: '特雷維噴泉', query: 'Trevi Fountain', stay: 30, note: '背對噴泉丟硬幣，早上七點最清幽。',
          },
          {
            name: '萬神殿', query: 'Pantheon Rome', stay: 45, note: '圓頂天窗的光柱隨時間移動。',
          },
          {
            name: '納沃納廣場', query: 'Piazza Navona', stay: 45, note: '巴洛克噴泉與街頭畫家。',
          },
        ],
      },
      {
        title: '梵蒂岡',
        city: '羅馬',
        places: [
          {
            name: '梵蒂岡博物館', query: 'Vatican Museums', stay: 180, note: '西斯汀禮拜堂禁止拍照，務必預約。',
          },
          {
            name: '聖彼得大教堂', query: "St. Peter's Basilica", stay: 90, note: '可爬上圓頂看整個羅馬。',
          },
        ],
      },
      {
        title: '高鐵到佛羅倫斯',
        city: '佛羅倫斯',
        places: [
          {
            name: '聖母百花大教堂', query: 'Florence Cathedral', stay: 120, note: '爬 463 階上圓頂需預約時段。',
          },
          {
            name: '老橋', query: 'Ponte Vecchio', stay: 30, note: '橋上全是金飾店，傍晚最美。',
          },
          {
            name: '米開朗基羅廣場', query: 'Piazzale Michelangelo', stay: 60, note: '看夕陽下的紅色屋頂。',
          },
        ],
      },
      {
        title: '文藝復興藝術',
        city: '佛羅倫斯',
        places: [
          {
            name: '烏菲茲美術館', query: 'Uffizi Gallery', stay: 180, note: '《維納斯的誕生》在這裡。',
          },
          {
            name: '學院美術館', query: 'Galleria dell’Accademia Florence', stay: 75, note: '米開朗基羅的大衛像真跡。',
          },
          {
            name: '中央市場', query: 'Mercato Centrale Florence', stay: 60, note: '牛肚包和松露義大利麵。',
          },
        ],
      },
      {
        title: '五漁村：馬納羅拉與維納札',
        city: '五漁村',
        places: [
          {
            name: '馬納羅拉', query: 'Manarola', stay: 120, note: '經典明信片角度在步道轉角。',
          },
          {
            name: '韋爾納扎', query: 'Vernazza', stay: 120, note: '小港口游泳，吃炸海鮮杯。',
          },
        ],
      },
      {
        title: '五漁村健行',
        city: '五漁村',
        places: [
          {
            name: '蒙特羅索', query: 'Monterosso al Mare', stay: 120, note: '五漁村中唯一有大片沙灘的村子。',
          },
          {
            name: '藍色步道', query: 'Sentiero Azzurro', stay: 150, note: '韋爾納扎到蒙特羅索約 2 小時，需買健行卡。',
          },
        ],
      },
      {
        title: '前往威尼斯',
        city: '威尼斯',
        places: [
          {
            name: '大運河水上巴士', query: 'Grand Canal Venice', stay: 60, note: '搭 1 號線慢慢晃到聖馬可。',
          },
          {
            name: '聖馬可廣場', query: 'Piazza San Marco', stay: 90, note: '晚上的露天咖啡館有現場演奏。',
          },
        ],
      },
      {
        title: '彩色島與玻璃島',
        city: '威尼斯',
        places: [
          {
            name: '布拉諾島', query: 'Burano', stay: 150, note: '每棟房子顏色都不一樣，蕾絲工藝。',
          },
          {
            name: '慕拉諾島', query: 'Murano', stay: 90, note: '看玻璃吹製示範。',
          },
        ],
      },
      {
        title: '在小巷裡迷路',
        city: '威尼斯',
        places: [
          {
            name: '里亞托橋', query: 'Rialto Bridge', stay: 45, note: '旁邊的魚市早上最熱鬧。',
          },
          {
            name: '總督宮', query: "Doge's Palace", stay: 120, note: '嘆息橋就在旁邊。',
          },
        ],
      },
    ],
    tips: [
      '羅馬競技場、梵蒂岡、烏菲茲、大衛像、聖母百花圓頂都要提早預約時段。',
      '高鐵（Frecciarossa / Italo）提早買票價差很大。',
      '進教堂需遮肩膝；夏天中午很熱，行程排早晚。',
      '咖啡站著喝比坐著便宜，晚餐通常 19:30 後才開。',
    ],
  },
  {
    id: 'portugal-8',
    title: '葡萄牙 8 天慢旅',
    subtitle: '里斯本電車、辛特拉城堡、波多酒窖',
    country: '葡萄牙',
    flag: '🇵🇹',
    days: 8,
    bestSeason: '4 – 6 月、9 – 10 月',
    budget: '約 NT$ 5–7 萬 / 人',
    pace: '輕鬆',
    tags: ['城市散步', '海景', '甜點', 'CP 值高'],
    cover: 'Belém Tower',
    gallery: ['Pena Palace', 'Dom Luís I Bridge', 'Trams in Lisbon', 'Livraria Lello'],
    intro: '西歐物價最友善的國家之一。里斯本的坡道與電車、辛特拉的童話城堡、波多的河岸與酒窖，節奏慢一點才吃得到每天的蛋塔。',
    route: ['里斯本', '辛特拉', '波多'],
    itinerary: [
      {
        title: '28 號電車與阿法瑪',
        city: '里斯本',
        places: [
          {
            name: '28 號電車', query: 'Tram 28 Lisbon Martim Moniz', stay: 60, note: '從起點站上車才有座位，小心扒手。',
          },
          {
            name: '阿法瑪區', query: 'Alfama Lisbon', stay: 120, note: '迷宮般的巷弄，晚上聽法朵。',
          },
          {
            name: '聖露西亞觀景台', query: 'Miradouro de Santa Luzia', stay: 30, note: '藍白磁磚與河景。',
          },
        ],
      },
      {
        title: '貝倫區與蛋塔',
        city: '里斯本',
        places: [
          {
            name: '貝倫蛋塔老店', query: 'Pastéis de Belém', stay: 45, note: '內用排隊比外帶快，撒肉桂粉。',
          },
          {
            name: '傑羅尼莫斯修道院', query: 'Jerónimos Monastery', stay: 90, note: '曼努埃爾式建築的極致。',
          },
          {
            name: '貝倫塔', query: 'Belém Tower', stay: 45, note: '大航海時代的出發點。',
          },
        ],
      },
      {
        title: '辛特拉童話城堡',
        city: '辛特拉',
        places: [
          {
            name: '佩納宮', query: 'Pena Palace', stay: 150, note: '彩色城堡，一早第一個時段入場。',
          },
          {
            name: '雷加萊拉宮', query: 'Quinta da Regaleira', stay: 120, note: '倒置的井是必拍。',
          },
        ],
      },
      {
        title: '歐洲最西端',
        city: '辛特拉',
        places: [
          {
            name: '羅卡角', query: 'Cabo da Roca', stay: 60, note: '「陸止於此，海始於斯」。風很大。',
          },
          {
            name: '卡斯凱什', query: 'Cascais', stay: 150, note: '海邊小鎮，搭火車回里斯本。',
          },
        ],
      },
      {
        title: '火車北上波多',
        city: '波多',
        places: [
          {
            name: '聖本篤車站', query: 'São Bento railway station', stay: 30, note: '大廳兩萬片藍磁磚描繪葡萄牙歷史。',
          },
          {
            name: '萊羅書店', query: 'Livraria Lello', stay: 45, note: '先上網買票，可折抵購書。',
          },
          {
            name: '克萊瑞格斯塔', query: 'Clérigos Tower', stay: 45, note: '波多的天際線地標。',
          },
        ],
      },
      {
        title: '河岸與酒窖',
        city: '波多',
        places: [
          {
            name: '路易一世大橋', query: 'Dom Luís I Bridge', stay: 45, note: '走上層橋面看河岸全景。',
          },
          {
            name: '加亞新城酒窖', query: 'Vila Nova de Gaia wine cellars', stay: 120, note: '參加波特酒品酒導覽。',
          },
          {
            name: '里貝拉區', query: 'Ribeira Porto', stay: 90, note: '河畔餐廳吃烤沙丁魚。',
          },
        ],
      },
      {
        title: '杜羅河谷一日遊',
        city: '杜羅河谷',
        places: [
          {
            name: '杜羅河谷', query: 'Douro Valley Pinhão', stay: 360, note: '跟團或搭火車到皮尼揚，梯田葡萄園一望無際。',
          },
        ],
      },
      {
        title: '最後一份法蘭西斯奇娜',
        city: '波多',
        places: [
          {
            name: '波亞良市場', query: 'Mercado do Bolhão', stay: 60, note: '買沙丁魚罐頭當伴手禮。',
          },
          {
            name: '波多機場', query: 'Porto Airport', stay: 120, note: '地鐵直達，約 30 分鐘。',
          },
        ],
      },
    ],
    tips: [
      '里斯本坡多，穿好走的鞋；買 Viva Viagem 卡搭電車與火車。',
      '辛特拉週末人潮多，建議平日去並預約佩納宮時段。',
      '必吃：蛋塔、烤沙丁魚、鱈魚料理、法蘭西斯奇娜（波多三明治）。',
    ],
  },
];

export default GUIDES;

// Old ids that still have links pointing at them.
const RENAMED: Record<string, string> = { 'nordic-12': 'nordic-13' };

export function findGuide(id: string | null | undefined) {
  const current = (id && RENAMED[id]) || id;
  return GUIDES.find((guide) => guide.id === current);
}
