// Demo content for scripts/seed-stories.mjs: traveller personas and their stories.
// `wiki` is an English Wikipedia article title whose lead photo illustrates the place.

const AVATAR = (n) => `https://firebasestorage.googleapis.com/v0/b/bonvoyage-f5e7d.appspot.com/o/profileImages%2Fmember${n}.png?alt=media`;

export const PERSONAS = [
  { key: 'lulu', name: '小鹿 Lulu', email: 'lulu.slowtravel@bonvoyage.test', photo: AVATAR(2) },
  { key: 'jay', name: '背包客阿傑', email: 'jay.backpacker@bonvoyage.test', photo: AVATAR(3) },
  { key: 'mia', name: 'Mia & Leo', email: 'mia.leo@bonvoyage.test', photo: AVATAR(5) },
  { key: 'mom', name: '王媽媽帶小孩去旅行', email: 'wang.family@bonvoyage.test', photo: AVATAR(6) },
  { key: 'kenji', name: 'Kenji 的底片日記', email: 'kenji.film@bonvoyage.test', photo: AVATAR(7) },
];

export const STORIES = [
  {
    author: 'lulu',
    date: '2026-11-18',
    title: '京都紅葉慢旅：四天只排八個點也很好',
    summary: '第三次去京都，這次決定不趕行程，每天只去兩個地方，剩下的時間留給咖啡和散步。結果反而看到最美的紅葉——在沒人知道的小寺院裡。',
    cover: 'Eikan-dō Zenrin-ji',
    days: [
      [
        { title: '永觀堂', wiki: 'Eikan-dō Zenrin-ji', desc: '「紅葉的永觀堂」名不虛傳。早上八點半一開門就進去，多寶塔被整片楓紅包圍，坐在迴廊上發呆了快一小時。' },
        { title: '哲學之道', wiki: "Philosopher's Walk", desc: '沿著水道往銀閣寺走，落葉鋪滿小路。中途在一間只有六個座位的咖啡店喝了手沖，老闆說今年紅葉比去年晚一週。' },
      ],
      [
        { title: '東福寺', wiki: 'Tōfuku-ji', desc: '通天橋的人潮真的很驚人，但從方丈庭園的格子苔看出去，安靜得像另一個世界。' },
        { title: '伏見稻荷大社', wiki: 'Fushimi Inari-taisha', desc: '傍晚才上山，鳥居在夕陽下一路紅到山頂。越往上人越少，最後只聽得到自己的腳步聲。' },
      ],
      [
        { title: '嵐山竹林', wiki: 'Arashiyama', desc: '七點半到竹林，只有我和兩個晨跑的人。風一吹竹葉沙沙響，這個聲音是照片拍不出來的。' },
        { title: '嵯峨野觀光小火車', wiki: 'Sagano Scenic Railway', desc: '從嵐山坐小火車沿著保津川峽谷慢慢開，車窗外整片紅葉，開窗的車廂冷但值得。' },
      ],
      [
        { title: '錦市場', wiki: 'Nishiki Market', desc: '最後一天帶了漬物和柚子七味粉回家。玉子燒現煎現吃，燙口但很值得。' },
      ],
    ],
  },
  {
    author: 'mia',
    date: '2026-10-02',
    title: '土耳其蜜月：在熱氣球上求婚成功了！',
    summary: 'Leo 偷偷在卡帕多奇亞的熱氣球上準備了戒指，我哭到妝都花了。這篇記錄我們十天的土耳其蜜月，還有怎麼挑熱氣球公司、洞穴飯店。',
    cover: 'Cappadocia',
    days: [
      [
        { title: '聖索菲亞大教堂', wiki: 'Hagia Sophia', desc: '一走進去就被穹頂震撼到說不出話。記得帶披巾，現在是清真寺，女生要包頭髮。' },
        { title: '藍色清真寺', wiki: 'Sultan Ahmed Mosque', desc: '就在聖索菲亞對面，傍晚喚拜聲響起的時候，整個廣場的鴿子一起飛起來。' },
      ],
      [
        { title: '大巴扎', wiki: 'Grand Bazaar, Istanbul', desc: '殺價殺到老闆請我們喝蘋果茶，最後買了兩盞馬賽克燈，用了快兩小時。' },
        { title: '加拉達塔', wiki: 'Galata Tower', desc: '排隊四十分鐘上塔，夕陽下的金角灣美到 Leo 一直說值得。' },
      ],
      [
        { title: '卡帕多奇亞熱氣球', wiki: 'Cappadocia', desc: '凌晨四點半集合，升空的時候太陽剛好出來，上百顆熱氣球一起飄在奇岩上面。然後 Leo 就跪下了。' },
        { title: '格雷梅露天博物館', wiki: 'Göreme Historical National Park', desc: '岩洞裡的壁畫保存得好完整，黑暗教堂要另外買票但很推薦。' },
      ],
      [
        { title: '棉堡', wiki: 'Pamukkale', desc: '赤腳走在白色石灰華上，水是溫的。傍晚的光把整片梯田染成粉紅色。' },
        { title: '以弗所古城', wiki: 'Ephesus', desc: '塞爾瑟斯圖書館的正面大到不行，早上八點進場幾乎沒人。' },
      ],
    ],
  },
  {
    author: 'kenji',
    date: '2026-03-12',
    title: '冰島冬季自駕：六天追到三次極光',
    summary: '帶了兩台底片機和一台數位去冰島，零下十度相機電池掉得超快。運氣很好，六天裡看到三次極光，最強的一次在冰河湖旁邊。',
    cover: 'Jökulsárlón',
    days: [
      [
        { title: '辛格韋德利國家公園', wiki: 'Þingvellir', desc: '站在兩個板塊的裂縫中間，雪地反光很強，曝光要補一到兩格。' },
        { title: '黃金瀑布', wiki: 'Gullfoss', desc: '瀑布一半結冰，水氣在陽光下變成彩虹。步道很滑，一定要冰爪。' },
      ],
      [
        { title: '塞里雅蘭瀑布', wiki: 'Seljalandsfoss', desc: '冬天瀑布後面的步道封閉，但從正面拍冰柱也很有味道。' },
        { title: '雷尼斯黑沙灘', wiki: 'Reynisfjara', desc: '玄武岩柱配黑沙和白浪，用長曝拍出霧化的海浪。真的不要靠海太近。' },
      ],
      [
        { title: '傑古沙龍冰河湖', wiki: 'Jökulsárlón', desc: '晚上十一點 KP 值 4，綠色光帶從冰河後面升起，倒映在湖面上。這輩子最難忘的畫面。' },
        { title: '鑽石沙灘', wiki: 'Breiðamerkursandur', desc: '日出時冰塊像水晶一樣，用低角度拍，前景放一塊透明冰。' },
      ],
      [
        { title: '斯科加瀑布', wiki: 'Skógafoss', desc: '回程再停一次，這次有陽光，終於拍到瀑布前的彩虹。' },
        { title: '藍湖', wiki: 'Blue Lagoon (geothermal spa)', desc: '最後一天泡溫泉放鬆，頭髮記得抹護髮乳，不然會乾到像稻草。' },
      ],
    ],
  },
  {
    author: 'jay',
    date: '2026-06-20',
    title: '台南兩天吃 15 攤：預算一千五的小吃地圖',
    summary: '台南是我心中的美食首都。兩天一夜騎 YouBike 吃了 15 攤，總共花不到一千五（住宿另計）。附上每攤的推薦品項和營業時間小提醒。',
    cover: 'Chihkan Tower',
    days: [
      [
        { title: '赤崁樓', wiki: 'Chihkan Tower', desc: '先來點文化。門口的蝦捲和對面的棺材板是下午茶首選。' },
        { title: '台南孔廟', wiki: 'Tainan Confucius Temple', desc: '全台第一座孔廟，紅牆和老樹很好拍。對面府中街的冰品店是消暑首選。' },
      ],
      [
        { title: '安平古堡', wiki: 'Anping District', desc: '早上騎去安平，順路吃豆花和蚵仔煎。古堡上的老榕樹很有氣氛。' },
        { title: '安平樹屋', wiki: 'Anping Tree House', desc: '被榕樹吞掉的倉庫，像是天空之城的場景。' },
        { title: '國華街', wiki: 'Tainan', desc: '最後衝國華街：碗粿、肉燥飯、春捲，吃到撐。' },
      ],
    ],
  },
  {
    author: 'mom',
    date: '2026-08-05',
    title: '帶 5 歲和 8 歲小孩玩東京五天，不崩潰攻略',
    summary: '第一次自己帶兩個小孩出國，事前超緊張。結果東京對親子真的很友善，電車有電梯、廁所有尿布台。整理我們的路線和推車心得。',
    cover: 'Tokyo Skytree',
    days: [
      [
        { title: '淺草寺', wiki: 'Sensō-ji', desc: '第一天先輕鬆走。小孩對雷門的大燈籠很興奮，仲見世通的人形燒一人一袋。' },
        { title: '東京晴空塔', wiki: 'Tokyo Skytree', desc: '傍晚上去看夜景，玻璃地板讓弟弟又怕又想踩。' },
      ],
      [
        { title: '上野動物園', wiki: 'Ueno Zoo', desc: '看熊貓要排隊但移動很快。園區很大，推車必備。' },
        { title: '國立科學博物館', wiki: 'National Museum of Nature and Science', desc: '恐龍骨架區兩個小孩待了一小時不肯走。' },
      ],
      [
        { title: '東京迪士尼海洋', wiki: 'Tokyo DisneySea', desc: '用 APP 抽快速通關，避開中午排隊。姐姐最愛小美人魚區。' },
      ],
      [
        { title: '台場', wiki: 'Odaiba', desc: '看鋼彈、逛親子友善的購物中心，海濱公園可以跑跳放電。' },
        { title: 'teamLab Planets', wiki: 'Toyosu', desc: '要赤腳涉水，小孩穿短褲最方便。光影在水裡移動，大人也看得入迷。' },
      ],
      [
        { title: '明治神宮', wiki: 'Meiji Shrine', desc: '最後一天在森林裡散步，剛好遇到傳統婚禮。' },
      ],
    ],
  },
  {
    author: 'lulu',
    date: '2026-05-09',
    title: '里斯本四天：電車、蛋塔與看不完的磁磚',
    summary: '里斯本是會讓人想住下來的城市。坡道很累但每個轉角都有驚喜，每天至少吃兩顆蛋塔。這篇寫我最喜歡的觀景台和咖啡店。',
    cover: 'Belém Tower',
    days: [
      [
        { title: '阿法瑪區', wiki: 'Alfama', desc: '迷路是這區的正確玩法。窗台上晾著衣服、貓在階梯上睡覺，晚上餐廳傳出法朵的歌聲。' },
        { title: '聖喬治城堡', wiki: 'São Jorge Castle', desc: '城牆上看整個里斯本的紅屋頂和特茹河，孔雀在旁邊散步。' },
      ],
      [
        { title: '貝倫蛋塔', wiki: 'Pastel de nata', desc: '排隊十分鐘，內用比外帶快。剛出爐的酥皮配肉桂粉，真的不一樣。' },
        { title: '傑羅尼莫斯修道院', wiki: 'Jerónimos Monastery', desc: '迴廊的雕刻細到不可思議，下午光線斜射進來最美。' },
        { title: '貝倫塔', wiki: 'Belém Tower', desc: '大航海時代的起點，坐在河邊看夕陽。' },
      ],
      [
        { title: '辛特拉佩納宮', wiki: 'Pena Palace', desc: '黃色和紅色的城堡在霧裡若隱若現，真的像童話。' },
        { title: '雷加萊拉宮', wiki: 'Quinta da Regaleira', desc: '走進倒置的井，往上看的螺旋是這趟最喜歡的照片。' },
      ],
      [
        { title: '28 號電車', wiki: 'Trams in Lisbon', desc: '從起點站坐到底，車廂吱吱作響地爬坡，窗外的磁磚牆一路倒退。' },
      ],
    ],
  },
  {
    author: 'jay',
    date: '2026-02-14',
    title: '曼谷＋清邁七天背包旅行：一天一千台幣',
    summary: '機票加住宿加吃喝玩樂一週兩萬有找。住青旅、搭夜車、吃路邊攤，寫下我的省錢清單和必去夜市。',
    cover: 'Wat Arun',
    days: [
      [
        { title: '大皇宮', wiki: 'Grand Palace', desc: '一早去避開熱浪和人潮。服裝規定很嚴，短褲會被擋下來。' },
        { title: '臥佛寺', wiki: 'Wat Pho', desc: '46 公尺長的臥佛超巨大，旁邊的泰式按摩學校便宜又專業。' },
      ],
      [
        { title: '鄭王廟', wiki: 'Wat Arun', desc: '搭三泰銖的渡輪過河。傍晚從對岸看夕陽下的鄭王廟，最划算的風景。' },
        { title: '考山路', wiki: 'Khaosan Road', desc: '背包客的聖地，炒河粉一盤 50 泰銖，晚上熱鬧到半夜。' },
      ],
      [
        { title: '恰圖恰週末市集', wiki: 'Chatuchak Weekend Market', desc: '一萬五千個攤位，買了三件花襯衫和一堆芒果乾。' },
      ],
      [
        { title: '清邁古城', wiki: 'Chiang Mai', desc: '搭夜車北上，睡臥鋪醒來就到清邁。古城騎腳踏車剛剛好。' },
        { title: '契迪龍寺', wiki: 'Wat Chedi Luang', desc: '半毀的佛塔很有歷史感，下午有「和僧侶聊天」活動。' },
      ],
      [
        { title: '素帖寺', wiki: 'Wat Phra That Doi Suthep', desc: '搭雙條車上山，爬 306 階到金色佛塔，可以俯瞰整個清邁。' },
      ],
    ],
  },
  {
    author: 'kenji',
    date: '2026-07-01',
    title: '瑞士火車六天：每一站都是桌布',
    summary: '買了 Swiss Travel Pass 坐遍各種景觀列車。瑞士的山真的會讓人一直按快門，寫給也想拍風景的人的路線和機位。',
    cover: 'Matterhorn',
    days: [
      [
        { title: '琉森卡貝爾橋', wiki: 'Kapellbrücke', desc: '清晨湖面像鏡子，木橋的倒影很完整。' },
        { title: '皮拉圖斯山', wiki: 'Pilatus (mountain)', desc: '搭世界最陡的齒軌火車上山，雲海就在腳下。' },
      ],
      [
        { title: '因特拉肯', wiki: 'Interlaken', desc: '兩湖之間的小鎮，草地上看滑翔傘一個個降落。' },
        { title: '少女峰', wiki: 'Jungfraujoch', desc: '歐洲最高的火車站，冰宮裡零下三度，記得帶外套。' },
      ],
      [
        { title: '勞特布倫嫩', wiki: 'Lauterbrunnen', desc: '72 道瀑布的山谷，施陶河瀑布從懸崖直落，是我最喜歡的機位。' },
      ],
      [
        { title: '采爾馬特', wiki: 'Zermatt', desc: '無車小鎮，從飯店窗戶就能看到馬特洪峰。' },
        { title: '馬特洪峰', wiki: 'Matterhorn', desc: '凌晨五點等日照金山，峰頂從粉紅變金色只有短短十分鐘。' },
      ],
      [
        { title: '冰河列車', wiki: 'Glacier Express', desc: '八小時的慢車，全景車廂窗外是一路的雪山和高架橋。' },
      ],
    ],
  },
  {
    author: 'mia',
    date: '2026-04-11',
    title: '首爾三天咖啡廳巡禮＋韓服夜拍',
    summary: '和 Leo 的週年小旅行。三天去了九間咖啡廳，晚上穿韓服在景福宮夜拍。整理我們最推的五間和韓服店心得。',
    cover: 'Gyeongbokgung',
    days: [
      [
        { title: '景福宮', wiki: 'Gyeongbokgung', desc: '穿韓服免門票！傍晚的光加上宮殿的紅柱，隨手拍都好看。' },
        { title: '北村韓屋村', wiki: 'Bukchon Hanok Village', desc: '要小聲，這裡還有居民住。坡道上回頭可以看到首爾塔。' },
      ],
      [
        { title: '益善洞', wiki: 'Ikseon-dong', desc: '韓屋改建的咖啡廳一間比一間有特色，草莓蛋糕必點。' },
        { title: '廣藏市場', wiki: 'Gwangjang Market', desc: '綠豆煎餅配馬格利酒，旁邊阿姨一直招呼我們多吃一點。' },
      ],
      [
        { title: '聖水洞', wiki: 'Seongsu-dong', desc: '工廠改建的文青區，有「首爾布魯克林」之稱，逛到腳斷。' },
        { title: 'N 首爾塔', wiki: 'N Seoul Tower', desc: '掛上我們的愛情鎖，夜景很浪漫。' },
      ],
    ],
  },
  {
    author: 'mom',
    date: '2026-01-25',
    title: '北海道冬天親子遊：雪祭、動物園和溫泉',
    summary: '小孩第一次看到雪！札幌雪祭的冰雕、旭山動物園的企鵝散步、登別溫泉的地獄谷，一家四口玩得超開心。附上穿搭和防滑心得。',
    cover: 'Sapporo Snow Festival',
    days: [
      [
        { title: '札幌雪祭', wiki: 'Sapporo Snow Festival', desc: '大通公園的巨型雪雕讓小孩看傻了。晚上點燈更漂亮，記得穿防滑鞋。' },
        { title: '札幌電視塔', wiki: 'Sapporo TV Tower', desc: '從塔上看整條雪祭會場，像一條發光的河。' },
      ],
      [
        { title: '小樽運河', wiki: 'Otaru', desc: '雪中的煤氣燈和倉庫，音樂盒堂的商品小孩一直想買。' },
      ],
      [
        { title: '旭山動物園', wiki: 'Asahiyama Zoo', desc: '企鵝散步就從身邊走過，北極熊在水裡游泳的玻璃隧道超好看。' },
      ],
      [
        { title: '登別地獄谷', wiki: 'Noboribetsu', desc: '冒著白煙的火山口，小孩說好像在另一個星球。晚上泡溫泉放鬆。' },
      ],
    ],
  },
];
