'use strict';
/* ゲームのデータ。数値を変えると難しさを調整できる */
let TW = 32, TH = 20; const TS = 32; // 広さは setMapSize で変わる
const T = { DIRT: 0, FLOOR: 1, ROCK: 2, WATER: 3, LAVA: 4 };
const ENT = { x: 16, y: 0 };
const ZONES = ['ふつうの土', '湿った土', '熱い土', '胞子の土', '石まじりの土'];

/* food: soil=土の養分 / bug=苔や茸 / meat=小さな魔物 / none=食べない */
const SPECIES = {
  koke:    { n: 'コケダマ', el: '草', hp: 18, atk: 4, def: 0, spd: .8, rng: 1.2, food: 'soil', evo: 'koke2', evoLv: 6, cost: 4, d: '土の養分を吸って、よく増える。みんなのごはんでもある。' },
  mizumo:  { n: 'ミズモ', el: '水', hp: 22, atk: 5, def: 1, spd: .9, rng: 1.2, food: 'soil', evo: 'mizumo2', evoLv: 6, cost: 8, ab: 'slow', d: 'しずくのような藻。攻撃した相手の足を遅くする。' },
  homushi: { n: 'ホムシ', el: '火', hp: 20, atk: 8, def: 0, spd: 1.6, rng: 1.2, food: 'bug', evo: 'homushi2', evoLv: 7, cost: 10, d: 'おなかに火をともす虫。苔や茸を食べて増える。' },
  kinoko:  { n: 'キノッポ', el: '菌', hp: 26, atk: 4, def: 0, spd: .5, rng: 1.6, food: 'soil', evo: 'kinoko2', evoLv: 7, cost: 9, ab: 'poison', d: 'のっぽの茸。胞子で相手をじわじわ弱らせる。' },
  ishi:    { n: 'イシコロン', el: '岩', hp: 40, atk: 5, def: 3, spd: .5, rng: 1.2, food: 'soil', evo: 'ishi2', evoLv: 7, cost: 12, d: '石まじりの土から生まれる。とても打たれ強い。' },
  tokage:  { n: 'ハラペコカゲ', el: '牙', hp: 36, atk: 10, def: 1, spd: 1.4, rng: 1.2, food: 'meat', evo: 'tokage2', evoLv: 8, cost: 18, d: '栄養のつまった土から生まれる。小さな魔物を食べる。' },
  koke2:   { n: 'モリダイショウ', el: '草', hp: 62, atk: 11, def: 2, spd: .8, rng: 1.2, food: 'soil', ab: 'regen', d: 'コケダマの進化。傷が少しずつふさがる。' },
  mizumo2: { n: 'ウズノモリ', el: '水', hp: 60, atk: 12, def: 2, spd: 1, rng: 2.6, food: 'soil', ab: 'slow', d: 'ミズモの進化。離れた相手にも水を飛ばす。' },
  homushi2:{ n: 'カガリカブト', el: '火', hp: 56, atk: 19, def: 2, spd: 1.8, rng: 1.2, food: 'bug', d: 'ホムシの進化。すばやく、一撃が重い。' },
  kinoko2: { n: 'カサオヤブン', el: '菌', hp: 78, atk: 9, def: 2, spd: .6, rng: 2.2, food: 'soil', ab: 'poisonArea', d: 'キノッポの進化。まわりに毒の胞子をまく。' },
  ishi2:   { n: 'ガンテツ', el: '岩', hp: 120, atk: 12, def: 7, spd: .6, rng: 1.2, food: 'none', d: 'イシコロンの進化。通路をふさぐ頼れる壁役。' },
  tokage2: { n: 'オオハラペコ', el: '牙', hp: 96, atk: 24, def: 3, spd: 1.5, rng: 1.2, food: 'meat', d: 'ハラペコカゲの進化。食欲も力もけた違い。' },
  hasu:    { n: 'ハスガエル', el: '水', hp: 50, atk: 6, def: 1, spd: 1, rng: 1.4, food: 'none', ab: 'heal', d: '頭の花で、近くの仲間の傷をいやす。' },
  yuge:    { n: 'ユゲボウ', el: '水', hp: 46, atk: 12, def: 0, spd: 1.2, rng: 2.4, food: 'none', ab: 'area', d: '熱い湯気で、まとめて攻撃する。' },
  nemuri:  { n: 'ネムリガサ', el: '菌', hp: 50, atk: 6, def: 1, spd: .6, rng: 2.4, food: 'soil', ab: 'sleep', d: '眠りの粉で相手の動きを止める。' },
  amigumo: { n: 'アミグモ', el: '牙', hp: 54, atk: 9, def: 1, spd: 1.3, rng: 1.8, food: 'none', ab: 'capture', evo: 'amigumo2', evoLv: 9, d: '弱った勇者を網で捕まえ、牢屋へ運ぶ専門家。' },
  amigumo2:{ n: 'オリノアルジ', el: '牙', hp: 120, atk: 18, def: 3, spd: 1.4, rng: 2.2, food: 'none', ab: 'capture', d: 'アミグモの進化。元気な相手も捕まえやすい。' },
  magma:   { n: 'マグマイト', el: '火', hp: 92, atk: 17, def: 4, spd: .7, rng: 1.3, food: 'none', ab: 'thorns', d: '熱い体の岩。なぐった相手がやけどする。' },
  tsurara: { n: 'ツララガメ', el: '水', hp: 110, atk: 10, def: 6, spd: .6, rng: 1.3, food: 'none', ab: 'slow', d: '氷の甲羅の亀。とても硬く、相手をこごえさせる。' },
  hinoko:  { n: 'ヒノコドレイク', el: '火', hp: 88, atk: 22, def: 2, spd: 1.4, rng: 2.4, food: 'meat', ab: 'area', d: '火の粉をはく小さな竜。' },
  yoroi:   { n: 'ヨロイドレイク', el: '岩', hp: 150, atk: 18, def: 8, spd: 1, rng: 1.3, food: 'none', d: '岩のよろいをまとった竜。' },
  mogura:  { n: 'ツチモグ', el: '土', hp: 32, atk: 7, def: 2, spd: 1.1, rng: 1.2, food: 'bug', evo: 'mogura2', evoLv: 7, cost: 11, ab: 'till', d: '土をほぐして、まわりの養分をふやす働き者。' },
  koumori: { n: 'ヨツミミ', el: '風', hp: 22, atk: 7, def: 0, spd: 2.1, rng: 2.2, food: 'bug', evo: 'koumori2', evoLv: 7, cost: 12, d: '耳が4つある空の狩人。すばやく飛び回る。' },
  mogura2: { n: 'モグガシラ', el: '土', hp: 88, atk: 17, def: 4, spd: 1.1, rng: 1.2, food: 'bug', ab: 'till', d: 'ツチモグの進化。かぶと姿の親方。' },
  koumori2:{ n: 'ヤミヨツミミ', el: '風', hp: 58, atk: 18, def: 1, spd: 2.4, rng: 2.8, food: 'bug', ab: 'slow', d: 'ヨツミミの進化。耳鳴りで勇者の足を重くする。' },
  tagaya:  { n: 'ハタケモグ', el: '土', hp: 64, atk: 9, def: 2, spd: 1, rng: 1.2, food: 'soil', ab: 'till', ab2: 'heal', d: '背中の畑の薬草で、仲間をいやす。' },
  drill:   { n: 'キリキリモグ', el: '岩', hp: 84, atk: 27, def: 4, spd: 1.2, rng: 1.2, food: 'none', d: '頭のきりで、よろいごとつらぬく。' },
  tomoshi: { n: 'トモシヨツミミ', el: '火', hp: 52, atk: 16, def: 1, spd: 2.1, rng: 2.6, food: 'none', ab: 'area', d: '火の粉をまきながら飛ぶ、夜道の明かり。' },
  houshi:  { n: 'ホウシヨツミミ', el: '菌', hp: 56, atk: 11, def: 1, spd: 1.9, rng: 2.4, food: 'none', ab: 'poisonArea', d: '茸のかさをかぶり、空から胞子をまく。' },
  kiri:    { n: 'キリフクロウ', el: '水', hp: 60, atk: 14, def: 2, spd: 1.6, rng: 3, food: 'none', ab: 'slow', d: '羽ばたくと霧が出る。遠くから足を止める。' },
  numa:    { n: 'ヌマガブリ', el: '水', hp: 130, atk: 25, def: 4, spd: 1.1, rng: 1.3, food: 'meat', ab: 'slow', d: '沼にひそむ大口。かみついたら離さない。' },
  yume:    { n: 'ユメミウサギ', el: '夢', hp: 76, atk: 11, def: 2, spd: 1.5, rng: 2.6, food: 'none', ab: 'sleep', ab2: 'heal', d: '仲間をいやし、敵には甘い夢を見せる。' },
  onsen:   { n: 'オンセンガメ', el: '水', hp: 170, atk: 15, def: 8, spd: .6, rng: 1.3, food: 'none', ab: 'heal', ab2: 'thorns', d: '甲羅が温泉。近くの仲間は湯治ができる。' },
  oonemu:  { n: 'オオネムリヌシ', el: '夢', hp: 290, atk: 38, def: 9, spd: 1.1, rng: 3, food: 'none', ab: 'sleep', ab2: 'area', d: '千年ねむる夢の竜。寝息だけで軍勢が止まる。' },
  chitei:  { n: 'チテイリュウ', el: '牙', hp: 230, atk: 36, def: 8, spd: 1.2, rng: 2.6, food: 'none', ab: 'area', d: '地底の奥に眠るとされる、いにしえの竜。' },
  hana:    { n: 'ハナムスメ', el: '草', hp: 24, atk: 5, def: 0, spd: 1, rng: 1.8, food: 'soil', evo: 'hana2', evoLv: 7, cost: 11, ab: 'heal', d: '日なたを知らない花の子。そばの仲間に花粉の薬をふりかける。' },
  hana2:   { n: 'イバラヒメ', el: '草', hp: 82, atk: 13, def: 2, spd: .9, rng: 2.4, food: 'soil', ab: 'heal', ab2: 'poisonArea', d: 'ハナムスメの進化。いばらのドレスは、敵にだけきびしい。' },
  honekko: { n: 'ホネッコ', el: '骨', hp: 30, atk: 8, def: 1, spd: 1.1, rng: 1.6, food: 'soil', evo: 'honekko2', evoLv: 8, cost: 13, d: '倒れた勇者のそばの土から起き上がる。土の養分で骨をみがく。' },
  honekko2:{ n: 'ガシャムシャ', el: '骨', hp: 104, atk: 22, def: 5, spd: 1.1, rng: 1.6, food: 'soil', ab: 'regen', d: 'ホネッコの進化。崩れても、いつのまにか組み上がっている。' },
  hitodama:{ n: 'ヒトダマリ', el: '霊', hp: 20, atk: 7, def: 0, spd: 1.5, rng: 2.4, food: 'soil', evo: 'hitodama2', evoLv: 7, cost: 12, ab: 'slow', d: 'さみしがりの水色の火。ぴたりと寄って、足をすくませる。' },
  hitodama2:{ n: 'ヨミアカリ', el: '霊', hp: 72, atk: 17, def: 2, spd: 1.3, rng: 2.8, food: 'soil', ab: 'sleep', d: 'ヒトダマリの進化。あかりを見つめた者は、眠りに落ちる。' },
  ookami:  { n: 'カゲオオカミ', el: '牙', hp: 34, atk: 11, def: 1, spd: 1.9, rng: 1.2, food: 'meat', evo: 'ookami2', evoLv: 8, cost: 18, d: '影から影へ走る狩人。すばやく勇者の横へ回りこむ。' },
  ookami2: { n: 'ミツクビオオカミ', el: '牙', hp: 98, atk: 25, def: 3, spd: 1.9, rng: 1.3, food: 'meat', ab: 'area', d: 'カゲオオカミの進化。三つの頭で、一度にかみつく。' },
  sasori:  { n: 'サソリビ', el: '火', hp: 30, atk: 7, def: 3, spd: 1, rng: 1.4, food: 'bug', evo: 'sasori2', evoLv: 7, cost: 13, ab: 'poison', d: '熱い土から生まれる。尾の先の毒で、じわじわ弱らせる。' },
  sasori2: { n: 'クロガネサソリ', el: '火', hp: 108, atk: 17, def: 8, spd: .9, rng: 1.6, food: 'bug', ab: 'poison', d: 'サソリビの進化。黒鉄のからに、剣もはじかれる。' },
  kirara:  { n: 'キラメギツネ', el: '光', hp: 66, atk: 17, def: 2, spd: 1.9, rng: 2, food: 'none', ab: 'heal', d: '背中の水晶に昼の光をためた狐。傷ついた仲間を照らす。' },
  grif:    { n: 'ソラグリフ', el: '風', hp: 140, atk: 29, def: 4, spd: 2.1, rng: 1.4, food: 'meat', d: '空の王と地の王をあわせた姿。真っ先に敵へ飛びこむ。' },
  golem:   { n: 'ツチニンギョウ', el: '岩', hp: 210, atk: 19, def: 10, spd: .5, rng: 1.4, food: 'none', ab: 'regen', d: '骨を芯にした土の巨人。渦もようが光ると、傷がふさがる。' },
  kurage:  { n: 'ソラクラゲ', el: '霊', hp: 64, atk: 11, def: 1, spd: 1.1, rng: 2.8, food: 'none', ab: 'sleep', ab2: 'slow', d: '宙をただよう海の夢。ふれると手足がしびれる。' },
  mimic:   { n: 'タカラグライ', el: '骨', hp: 104, atk: 20, def: 5, spd: 1.2, rng: 1.3, food: 'none', ab: 'capture', d: '宝箱のふりが得意。弱った勇者をぱくりとくわえて、牢屋へ運ぶ。' },
  hydra:   { n: 'ミツマタヌシ', el: '水', hp: 240, atk: 32, def: 6, spd: .9, rng: 2.4, food: 'meat', ab: 'poisonArea', ab2: 'slow', d: '毒の沼をおさめる三つ首の主。頭どうしは、よくけんかする。' },
  hyouryu: { n: 'ヒョウガリュウ', el: '水', hp: 225, atk: 33, def: 8, spd: 1.1, rng: 2.8, food: 'none', ab: 'area', ab2: 'slow', d: '吐く息で通路ごと凍らせる、氷河の竜。' },
  kokuryu: { n: 'コクエンリュウ', el: '火', hp: 275, atk: 43, def: 9, spd: 1.2, rng: 2.8, food: 'none', ab: 'area', ab2: 'poison', d: '黒い炎をまとう、最も古い竜。眠る魔王の夢から出てきたという。' },
};
const BASE_BIRTH = ['koke', 'mizumo', 'homushi', 'kinoko', 'ishi', 'mogura', 'koumori', 'tokage', 'hana', 'honekko', 'hitodama', 'sasori', 'ookami'];
const TIER1 = ['koke', 'mizumo', 'kinoko'];
/* 融合表。進化後の姿でも、同じ系統として扱う */
const RECIPES = [
  ['koke', 'mizumo', 'hasu', '緑のたまと、水のしずく'],
  ['mizumo', 'homushi', 'yuge', '水と火が出会うと…'],
  ['koke', 'kinoko', 'nemuri', '森の緑と、のっぽの茸'],
  ['homushi', 'kinoko', 'amigumo', '火の虫が、菌の糸をまとう'],
  ['ishi', 'homushi', 'magma', '石を火で熱すると…'],
  ['ishi', 'mizumo', 'tsurara', '石と水が冷えて固まる'],
  ['tokage', 'homushi', 'hinoko', 'はらぺこの牙に、火をともす'],
  ['tokage', 'ishi', 'yoroi', 'はらぺこの牙に、石のよろい'],
  ['mogura', 'koke', 'tagaya', '土をほる者が、緑を背おう'],
  ['mogura', 'ishi', 'drill', '土をほる者が、石をみがく'],
  ['koumori', 'homushi', 'tomoshi', '四つの耳に、火の明かり'],
  ['koumori', 'kinoko', 'houshi', '四つの耳に、茸のかさ'],
  ['koumori', 'mizumo', 'kiri', '羽ばたきが、しずくを霧にする'],
  ['tokage', 'mizumo', 'numa', 'はらぺこの牙が、水にひそむ'],
  ['hasu', 'nemuri', 'yume', 'いやしの花と、眠りのかさ'],
  ['magma', 'tsurara', 'onsen', '熱い岩と、冷たい甲羅'],
  ['hinoko', 'yoroi', 'chitei', '火の竜と、岩の竜'],
  ['chitei', 'yume', 'oonemu', 'いにしえの竜が、夢を見る'],
  ['ookami', 'hitodama', 'kirara', '影の狼に、あかりをともす'], ['koumori', 'ookami', 'grif', '四つの耳と、影の牙'], ['ishi', 'honekko', 'golem', '石のからだに、骨の芯'],
  ['hitodama', 'mizumo', 'kurage', 'さみしい火が、水にとける'], ['honekko', 'mogura', 'mimic', '骨の子が、もぐって待ちぶせ'], ['numa', 'sasori', 'hydra', '沼の大口に、毒の尾'],
  ['tsurara', 'hinoko', 'hyouryu', '氷の甲羅が、火の竜を冷やす'], ['chitei', 'hitodama', 'kokuryu', 'いにしえの竜に、さまよう火'],
];
const LINE = {}; for (const k in SPECIES) if (SPECIES[k].evo) LINE[SPECIES[k].evo] = k;

const DEMONS = {
  tsume:    { n: 'ヤミツメ', cost: 12, hp: 90, atk: 20, def: 2, spd: 2, rng: 1.3, life: 18, d: '素早い爪で切りさく。いちばん呼びやすい悪魔。' },
  nageki:   { n: 'ナゲキビト', cost: 18, hp: 80, atk: 9, def: 1, spd: 1.1, rng: 3, life: 20, ab: 'sleep', d: '悲しい歌で、勇者の足を止める。' },
  kurogane: { n: 'クロガネ門番', cost: 24, hp: 260, atk: 15, def: 9, spd: .7, rng: 1.3, life: 25, d: '通路に立ちふさがる鉄の番人。' },
  kagami:   { n: 'カガミオニ', cost: 26, hp: 200, atk: 12, def: 6, spd: 1, rng: 1.3, life: 24, ab: 'thorns', d: '体の鏡で、受けた攻撃をはね返す。' },
  hoshi:    { n: 'ホシクイ', cost: 55, hp: 340, atk: 30, def: 5, spd: 1.2, rng: 3.2, life: 22, ab: 'area', ab2: 'sleep', d: '星をのみこんだ大悪魔。流れ星をふらせる。' },
  hyakume:  { n: 'ヒャクメダマ', cost: 30, hp: 170, atk: 17, def: 4, spd: .9, rng: 3.4, life: 22, ab: 'slow', ab2: 'area', d: '見つめられた者は、みな足がすくむ。まばたきは一日一回。' },
  owari:    { n: 'オワリノカマ', cost: 50, hp: 250, atk: 46, def: 4, spd: 1.6, rng: 2, life: 18, ab: 'area', d: '大鎌のひとふりで、隊をまとめて刈りとる大悪魔。' },
  yoru:     { n: 'ヨルノヌシ', cost: 45, hp: 280, atk: 40, def: 6, spd: 1.4, rng: 2.6, life: 20, ab: 'area', d: '夜そのものをまとう大悪魔。切り札。' },
};

const HEROES = {
  senshi:   { n: '戦士', hp: 52, atk: 8, def: 3, spd: 1.05, rng: 1.2, front: 1, d: '先頭に立って仲間を守る。' },
  souryo:   { n: '僧侶', hp: 32, atk: 4, def: 1, spd: 1, rng: 1.3, heal: 9, dispel: .45, d: '傷ついた仲間を回復する。洗脳を解くこともある。' },
  kuro:     { n: '黒魔法使い', hp: 26, atk: 9, def: 0, spd: .95, rng: 3.2, area: 1.4, cdm: 2, d: '遠くから、まとめて攻撃する。' },
  shiro:    { n: '白魔法使い', hp: 28, atk: 4, def: 0, spd: .95, rng: 2.4, heal: 6, healArea: 1, dispel: .7, d: '全員を少し回復する。洗脳を解く専門家。' },
  touzoku:  { n: '盗賊', hp: 32, atk: 7, def: 1, spd: 1.35, rng: 1.2, scout: 1, d: '罠や隠し扉を見つけて、壊してしまう。' },
  karyudo:  { n: '狩人', hp: 30, atk: 8, def: 0, spd: 1.1, rng: 3.8, d: '離れた場所から弓でねらう。' },
  kouhei:   { n: '工兵', hp: 44, atk: 7, def: 2, spd: .95, rng: 1.2, breaker: 1, front: 1, d: '施設を見つけると、こわしに行く。' },
  kishi:    { n: '騎士', hp: 66, atk: 8, def: 6, spd: .85, rng: 1.4, front: 1, d: '重いよろいで攻撃を受け止める。毒と罠には弱い。' },
  odori:    { n: '踊り子', hp: 30, atk: 5, def: 1, spd: 1.2, rng: 1.6, cheer: 1, d: '踊りで仲間の攻撃を強くする。先に倒したい相手。' },
  shinobi:  { n: '忍び', hp: 34, atk: 10, def: 1, spd: 1.55, rng: 1.2, sneak: 1, d: '身軽で、罠をよくかわす。捕獲おりは効く。' },
  renkin:   { n: '錬金術師', hp: 32, atk: 8, def: 1, spd: .95, rng: 2.8, area: 1.2, cdm: 2.2, toxic: 1, d: '毒の薬びんを投げる。' },
  utahime:  { n: '歌姫', hp: 30, atk: 5, def: 1, spd: 1.05, rng: 2.4, heal: 4, healArea: 1, cheer: 1, fem: 1, d: '歌で仲間をはげまし、少しずつ回復する。先に倒したい相手。' },
  yari:     { n: '竜騎士', hp: 50, atk: 11, def: 3, spd: 1.2, rng: 2, front: 1, fem: 1, d: '長い槍で、ひとつ離れた相手をつらぬく。' },
  kakuto:   { n: '格闘家', hp: 48, atk: 9, def: 2, spd: 1.45, rng: 1.2, front: 1, cdm: .7, fem: 1, d: 'すばやい連打が得意。真っ先に飛びこんでくる。' },
  shokan:   { n: '召喚士', hp: 28, atk: 9, def: 0, spd: .95, rng: 3, area: 1.3, cdm: 2, chill: 1, fem: 1, d: '小さな精霊を呼び、まとめて足を遅くする。' },
  hoshiyomi:{ n: '星読み', hp: 30, atk: 8, def: 0, spd: 1, rng: 3, scout: 1, dispel: .35, fem: 1, d: '占いで罠と隠し扉を見つける。洗脳を解くこともある。' },
  taichou:  { n: '遠征隊長', hp: 150, atk: 14, def: 4, spd: 1, rng: 1.4, front: 1, cheer: 1, d: '大きな遠征隊をひきいる強敵。' },
  densetsu: { n: '伝説の勇者', hp: 300, atk: 18, def: 5, spd: 1.1, rng: 1.6, area: 1.2, front: 1, legend: 1, d: '語りつがれる勇者。罠では捕まえられない。' },
  bunshin:  { n: '分身勇者', hp: 58, atk: 10, def: 3, spd: 1.2, rng: 1.3, front: 1, me: 1, d: '夢の中のあなた。倒れても、同じレベルで目を覚ます。' },
};
const HERO_NAMES = {
  m: ['アルノ', 'チェロ', 'ドミカ', 'フーゴ', 'イーモ', 'ヨルク', 'ミロ', 'ルッツ', 'ティム', 'ヴィム', 'ツェダ', 'オスカ', 'ハンス', 'ギルベ', 'レオル', 'カスパ', 'ノルド', 'バルト', 'エミル', 'ロルフ'],
  f: ['ベッカ', 'エルゼ', 'グリタ', 'ハンネ', 'カリナ', 'ロッテ', 'ノーラ', 'オルガ', 'ペトラ', 'クイン', 'ザシャ', 'ウルル', 'ワンダ', 'ユッタ', 'リーゼ', 'ミミカ', 'フィオ', 'アネモ', 'ティルダ', 'マルレ', 'ソフィ', 'ココナ', 'ルチア', 'シャロ', 'ヘルミ', 'イルゼ', 'ネッカ', 'ピアナ'],
};
const SEXN = { m: '男性', f: '女性' };
const AGES = { taichou: [34, 52], kouhei: [24, 48], souryo: [20, 44], kuro: [20, 60], renkin: [22, 50], densetsu: [21, 30] }; // 書いていない職業は18〜34
const PERS = {
  brave: { n: 'ゆうかん', d: '寄り道せず、最後まで戦う' }, coward: { n: 'おくびょう', d: '弱ると逃げ出す' }, greedy: { n: 'よくばり', d: '宝箱に目がない' },
  lost: { n: '方向音痴', d: '道に迷い、寄り道が多い' }, careful: { n: 'しんちょう', d: '罠に気づきやすい' }, gourmet: { n: 'くいしんぼう', d: 'いつもおなかの話をする' },
};
/* 洗脳した勇者の役割 */
const ROLES = { fight: { n: '戦う', d: '襲撃で勇者と戦う' }, care: { n: 'お世話係', d: '魔王の世話をし、傷んだ罠や施設を時間をかけて直す' } };

/* 家宝：そのゲームの間だけ効く */
const RELICS = {
  pillow: { n: 'ふかふか枕', d: '魔王のHP +25' }, needle: { n: 'さびない針', d: '罠のダメージ +25%' }, bell: { n: '眠りの鈴', d: '捕虜から吸う魔力 +35%' },
  seed: { n: '古いたね', d: '土から魔物が生まれやすい' }, seal: { n: '悪魔の印', d: '悪魔を呼ぶ魔力 -25%' }, drum: { n: '骨のたいこ', d: '魔物の攻撃 +12%' },
  quilt: { n: 'つぎはぎ布団', d: '手持ちの魔物が2倍早く育つ' }, pot: { n: '土のなべ', d: '土の養分が早く戻る' }, glass: { n: '夜の砂時計', d: '悪魔のいる時間 +30%' },
};

const FAC = {
  spike:  { n: 'トゲ床', g: '罠', cost: 8, hp: 8, ch: 1, d: '踏むとダメージ。' },
  sticky: { n: 'ねばねば床', g: '罠', cost: 6, hp: 10, ch: 1, d: '踏むと足が遅くなる。' },
  cage:   { n: '捕獲おり', g: '罠', cost: 14, hp: 3, ch: 1, d: '勇者を捕まえて牢屋へ送る。弱っているほど成功する。空いた牢屋が必要。' },
  pit:    { n: '落とし穴', g: '罠', cost: 12, hp: 6, ch: 2, d: 'ダメージと、しばらくの足止め。' },
  poison: { n: '毒沼', g: '罠', cost: 10, hp: 8, ch: 3, d: '踏むとしばらく毒が続く。' },
  wall:   { n: '強化した壁', g: '施設', cost: 3, hp: 1, ch: 1, d: '土の壁を固め、勇者に掘られにくくする。なぞって続けて作れる。2回まで重ねられる。' },
  prison: { n: '牢屋', g: '施設', cost: 14, hp: 70, ch: 1, d: '2人まで入る。魔力を吸い取る。こわされると逃げられる。' },
  altar:  { n: '融合の祭壇', g: '施設', cost: 10, hp: 50, ch: 1, d: '1つあれば、魔物を融合できる。' },
  nest:   { n: '巣', g: '施設', cost: 12, hp: 40, ch: 1, d: '近くの魔物が、一度に2匹生まれることがある。' },
  spring: { n: '回復の泉', g: '施設', cost: 16, hp: 50, ch: 2, d: '近くの魔物の傷をいやす。' },
  feeder: { n: 'エサ場', g: '施設', cost: 14, hp: 40, ch: 3, d: '近くの魔物の空腹を満たし、少しずつ育てる。満腹の魔物は狩りをしないので、増えにくくなる。' },
  chest:  { n: 'ニセ宝箱', g: '仕掛け', cost: 10, hp: 5, ch: 2, d: '勇者をおびき寄せて、がぶり。よくばりには特に効く。' },
  sign:   { n: 'うそ看板', g: '仕掛け', cost: 8, hp: 5, ch: 2, d: '通ったパーティを寄り道させる。' },
  door:   { n: '隠し扉', g: '仕掛け', cost: 8, hp: 30, ch: 3, d: '勇者には壁に見える。魔物は通れる。' },
  warp:   { n: 'ワープ床', g: '仕掛け', cost: 18, hp: 4, ch: 4, d: '踏んだ勇者を入口の近くへ飛ばす。' },
};
/* 飾り：見た目を楽しむだけのもの。寝床の部屋(まわり3マス)に置ける */
const DECOS = { d_rug: ['じゅうたん', 3, 'ふかふかで、つい寝ころびたくなる。'], d_candle: ['ろうそく立て', 3, 'やさしい明かり。'], d_plant: ['観葉ゴケ', 3, '毎日すこしずつ伸びている気がする。'], d_shelf: ['本棚', 5, 'ほとんどが眠り方の本。'], d_doll: ['ぬいぐるみ', 4, '名前はまだない。'], d_vase: ['花びん', 4, '地上から飛んできた花。'], d_paint: ['風景画', 4, 'ネムルがかいた「地上のよく晴れた日」。'], d_clock: ['大きな時計', 5, 'いつも昼寝の時間をさしている。'] };
for (const k in DECOS) FAC[k] = { n: DECOS[k][0], g: '飾り', cost: DECOS[k][1], hp: 1, ch: 1, deco: 1, d: DECOS[k][2] };
for (const k in RELICS) FAC['r_' + k] = { n: RELICS[k].n, g: '家宝', cost: 0, hp: 1, ch: 1, deco: 1, relic: k, d: RELICS[k].d + '。寝床の部屋に置いている間だけ効く。' };
/* 同時に置ける数。ストーリーは章ごと、エンドレスは土地が広がるごとに増える */
const FAC_LIM = { nest: [1, 1, 2, 2, 3], feeder: [1, 1, 1, 2, 3], spring: [1, 1, 2, 2, 3], altar: [1, 1, 1, 1, 1], prison: [2, 3, 4, 5, 6], chest: [1, 2, 2, 3, 4], sign: [1, 1, 2, 2, 3], door: [1, 1, 2, 3, 4], warp: [1, 1, 1, 2, 3] };
const TRAPS = ['spike', 'sticky', 'cage', 'pit', 'poison', 'chest', 'warp'];

const SKILLS = {
  dig1: { b: '掘る', n: '大きなつるはし', c: 8, d: '掘る力の上限 +20' },
  dig2: { b: '掘る', n: '働き者の腕', c: 16, r: 'dig1', d: '掘る力の回復が1.6倍' },
  dig3: { b: '掘る', n: '岩くだき', c: 26, r: 'dig2', d: '岩も掘れるようになる' },
  dig4: { b: '掘る', n: '実りの土', c: 38, r: 'dig3', d: '土の養分が早く戻る' },
  mon1: { b: '魔物', n: 'たくましい体', c: 10, d: '魔物のHP +20%' },
  mon2: { b: '魔物', n: 'するどい牙', c: 18, r: 'mon1', d: '魔物の攻撃 +20%' },
  mon3: { b: '魔物', n: '大家族', c: 26, r: 'mon2', d: '一度に2匹生まれやすくなる。ストーリーでは上限も+30' },
  mon4: { b: '魔物', n: '早熟', c: 38, r: 'mon3', d: 'もらえる経験 1.5倍' },
  trap1: { b: '罠', n: '職人の手', c: 8, d: '罠のダメージ +40%' },
  trap2: { b: '罠', n: 'がんじょう作り', c: 16, r: 'trap1', d: '罠と施設の丈夫さ +50%' },
  trap3: { b: '罠', n: 'かくし上手', c: 26, r: 'trap2', d: '盗賊に見つかりにくい' },
  trap4: { b: '罠', n: 'おかたづけ', c: 34, r: 'trap3', d: '作り直しの費用が半分' },
  dem1: { b: '悪魔', n: '夜のささやき', c: 10, d: 'ナゲキビトを呼べる' },
  dem2: { b: '悪魔', n: '鉄の約束', c: 20, r: 'dem1', d: 'クロガネ門番、カガミオニ、ヒャクメダマを呼べる' },
  dem3: { b: '悪魔', n: '長い契約', c: 28, r: 'dem2', d: '悪魔のいる時間 +50%' },
  dem4: { b: '悪魔', n: '真夜中の扉', c: 45, r: 'dem3', d: 'ヨルノヌシ、ホシクイ、オワリノカマを呼べる' },
  cap1: { b: '支配', n: '上手な網', c: 8, d: '捕獲の成功率アップ' },
  cap2: { b: '支配', n: '洗脳', c: 20, r: 'cap1', d: '捕虜を洗脳して、戦わせたり、お世話係にできる(3人まで)' },
  cap3: { b: '支配', n: '深い暗示', c: 30, r: 'cap2', d: '洗脳が解けにくく、5人まで' },
  cap4: { b: '支配', n: '魔力しぼり', c: 36, r: 'cap3', d: '捕虜から吸う魔力 1.6倍' },
  maou1: { b: '魔王', n: '早起き', c: 8, d: '魔王のHP +30' },
  maou2: { b: '魔王', n: 'くらやみ玉', c: 16, r: 'maou1', d: '全体攻撃の魔法を覚える' },
  maou3: { b: '魔王', n: 'いのち吸い', c: 26, r: 'maou2', d: '回復する攻撃魔法を覚える' },
  maou4: { b: '魔王', n: '本気の寝起き', c: 40, r: 'maou3', d: '攻撃 +8、魔法の力 +8' },
};

const CHAPTERS = [
  { n: '第1章　はじまりの土', waves: 3, lv: 1, z: [0], story: '地底で昼寝をしていた魔王ネムルの寝床に、勇者たちが押しかけてきた。静かな昼寝を取り戻すため、ダンジョンづくりが始まる。' },
  { n: '第2章　水音の洞', waves: 3, lv: 4, z: [0, 1, 4], water: 4, story: '引っ越し先は、水のしたたる洞くつ。水脈のそばを掘ると、水が通路へ流れこむ。' },
  { n: '第3章　胞子の森', waves: 4, lv: 7, z: [0, 1, 3, 4], water: 2, story: '茸のただよう森の下。眠りも毒も、ここでは味方になる。' },
  { n: '第4章　灼ける底', w: 40, h: 24, waves: 4, lv: 11, z: [0, 2, 3, 4], lava: 4, story: '溶岩の明かりがまぶしくて眠れない。けれど、火の魔物には楽園だ。' },
  { n: '終章　伝説の夜', w: 48, h: 28, waves: 5, lv: 15, z: [0, 1, 2, 3, 4], water: 2, lava: 2, legend: 1, story: '地上に伝説の勇者が現れた。今夜を守りきれば、好きなだけ眠れる。' },
];

/* 難しさ：勇者のレベルにかける倍率 */
const DIFFS = { easy: { n: 'やさしい', m: .8, s: .9, p: 0, d: '勇者が弱め' }, normal: { n: 'ふつう', m: 1.15, s: 1.15, p: .15, d: '手ごたえのある標準' }, hard: { n: 'むずかしい', m: 1.35, s: 1.3, p: .25, d: '腕に自信のある人向け' } };

const ACHS = {
  first: { n: '寝床の番人', d: 'はじめて襲撃を退けた', look: 'moss' },
  trap: { n: '罠の職人', d: '魔物が一度もなぐらずに撃退した' },
  koke: { n: '苔むす王', d: 'コケダマの仲間だけで撃退した' },
  cap1: { n: '捕獲名人', d: '勇者を合計5人捕まえた', look: 'sea' },
  cap2: { n: '牢番長', d: '勇者を合計25人捕まえた' },
  breed: { n: '融合入門', d: 'はじめて新種を作った' },
  breed2: { n: '融合博士', d: '新種を5種類作った', look: 'snow' }, breed3: { n: '命の匠', d: '新種を14種類作った' }, care: { n: '至れり尽くせり', d: 'お世話係が、こわれた罠や施設を10個直した' }, dive: { n: '夢の勇者', d: '分身勇者で、自分のダンジョンの魔王を起こした' }, room: { n: 'すてきな寝室', d: '寝床の部屋に飾りを8つ置いた' }, wide: { n: '地底の大家族', d: 'ダンジョンの魔物が100匹をこえた' },
  dragon: { n: '竜の親', d: 'チテイリュウを生み出した' },
  evo: { n: '育て上手', d: '魔物を5回進化させた' },
  thrall: { n: 'あやつり糸', d: 'はじめて勇者を洗脳した' },
  rescue: { n: 'ただいま', d: '連れ去りから奪還した' },
  maou: { n: 'やればできる子', d: '魔王がコマンド戦闘で勝った', look: 'ember' },
  kill: { n: '百人の夢', d: '勇者を合計100人倒した' },
  many: { n: 'にぎやかな地底', d: 'ダンジョンの魔物が30匹をこえた' },
  legend: { n: '伝説をねむらせた者', d: '伝説の勇者を倒した', look: 'gold' },
  clear: { n: '安眠の王', d: '終章をクリアした' },
};
