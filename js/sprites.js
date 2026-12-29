'use strict';
/* ドット絵データ。
   左半分(7文字)だけを書き、右半分は自動で反転、輪郭線も自動で付く。
   . 透明 / k 黒 / w 白 / s 肌 / a 主色 b 影 c 明るい色 d,e 差し色 */
const SPR = {
  /* ---- 魔物 ---- */
  koke: { p: { a: '#6fae4a', b: '#4a7d3a', c: '#a5d36a', d: '#d9e27a' }, r: [
    '....d..', '.....d.', '......d', '...ccaa', '..caaaa', '.caaaaa', '.aawkaa', '.aakkaa', '.aaaaab', '.baaaab', '..bbbbb'] },
  koke2: { p: { a: '#4f8f45', b: '#2f6138', c: '#8cc45c', d: '#f0b8c8', e: '#8a5a3a' }, r: [
    '...d...', '..ddd.d', '...dcaa', '..caaaa', '.caaaaa', 'caaaaaa', 'aawkaaa', 'aakkaaa', 'baaaaab', 'baaabbb', '.bbbbbb', '..ee.ee', '.eee.ee'] },
  mizumo: { p: { a: '#4f9fc4', b: '#33719c', c: '#a5dcec', d: '#2f8f7a' }, r: [
    '......a', '.....ca', '....caa', '...caaa', '..caaaa', '..awkaa', '.aakkaa', '.aaaaad', '.baaadd', '..baada', '...bbbb'] },
  mizumo2: { p: { a: '#3f7fb8', b: '#28508a', c: '#9ad4f0', d: '#e8f4f8', e: '#2f8f7a' }, r: [
    '..d....', '.dcd..a', '..c..ca', '..aacaa', '.caaaaa', 'caaaaaa', 'aawkaaa', 'aakkaad', 'baaaadd', 'baaadda', '.baaaab', '..b.bbb', '.e..e.e'] },
  homushi: { p: { a: '#d0693a', b: '#94402c', c: '#f0a850', d: '#5a3a34' }, r: [
    '..d....', '...d...', '....ddd', '...dwkd', '...dkkd', '..caaad', '.caacad', 'dcaaaad', '.aacaad', 'dbaaaad', '..baabd', '.d.bbbd'] },
  homushi2: { p: { a: '#b8483a', b: '#742c30', c: '#f4c060', d: '#40282c', e: '#f08a40' }, r: [
    'd..d...', '.d..d..', '..d.ddd', '...dwkd', '.c.dkkd', 'ceaaadd', 'eaacaad', 'aaccaad', 'aaacaad', 'daaaaad', '.baacad', 'd.baaae', '.d..bce'] },
  kinoko: { p: { a: '#b06a9a', b: '#7c4674', c: '#e0a8cc', d: '#ead8b8', e: '#c8ac88' }, r: [
    '.....aa', '...caaa', '..caacc', '.caaacc', '.aacaaa', 'baacaab', '.bbbbbb', '...dddd', '...dkdd', '...dkdd', '...ddde', '...edde', '...ee.e'] },
  kinoko2: { p: { a: '#8a4a90', b: '#5a3068', c: '#f0c060', d: '#ead8b8', e: '#b89a78' }, r: [
    '......a', '....aaa', '..caaca', '.caaacc', 'caacaaa', 'aaccaab', 'baacabb', '.bbbbbb', '..ddddd', '..dkkdd', '.edwkdd', 'ee.dddk', '...eede', '..ee.ee'] },
  ishi: { p: { a: '#8f8f98', b: '#62626e', c: '#c4c4c8', d: '#6fae4a' }, r: [
    '....dda', '..cdcaa', '.ccaaaa', '.caaaaa', 'caawkaa', 'aaakkaa', 'aaaaaab', 'baaaabb', '.bbabbb', '.bb..bb'] },
  ishi2: { p: { a: '#7c8494', b: '#525868', c: '#b8c4d0', d: '#e0b050' }, r: [
    '....ccc', '...caaa', '...awka', '...akka', '.cc.aaa', 'ccaabbb', 'caacaad', 'aa.aadd', 'aa.aaad', 'bb.baaa', 'aa..bbb', 'bb.aab.', '...aab.', '..bbbb.'] },
  tokage: { p: { a: '#b49a48', b: '#806a34', c: '#e4d080', d: '#d05a48' }, r: [
    '.....aa', '....caa', '...awka', '...akka', '...aaaa', '..b.add', '.aabaaa', 'a..aacc', '...aacc', '..aaacc', '.ab.bcc', '.b..bbb', '......b'] },
  tokage2: { p: { a: '#8f7a3c', b: '#5e5030', c: '#e8d488', d: '#c8503c', e: '#f0ead0' }, r: [
    'e...d..', '.e.dda.', '..eaaaa', '...awka', '..aakka', '..aaaaa', 'b..aede', 'aabaaaa', 'a.baacc', '..aaacc', '.aaaacc', '.aab.cc', '.ab..bb', 'eee.bbb'] },
  hasu: { p: { a: '#5fae88', b: '#3a7a64', c: '#bfe0b0', d: '#f0a0b8', e: '#f8d8e0' }, r: [
    '......d', '....ded', '...ddee', '.aa.ddd', 'awkaaaa', 'akkaaaa', 'aaaaaaa', 'aakkkkk', '.accccc', 'aaccccc', 'a.accca', 'aab.bbb', 'bbb....'] },
  yuge: { p: { a: '#d8d4e0', b: '#a8a2bc', c: '#f6f4f8', d: '#e09a80' }, r: [
    '...c...', '....c.c', '..c.cca', '...ccaa', '.ccaaaa', 'ccaaaaa', 'caakkaa', 'aaakkaa', 'aadaaak', 'baaaaaa', '.baaaab', '..bba.b', '....b..'] },
  nemuri: { p: { a: '#5a6ab0', b: '#3c4480', c: '#f0e0a0', d: '#d8d0e8', e: '#a89cc0' }, r: [
    '......a', '.....aa', '...caaa', '..aaaca', '.aacaaa', 'aaaaaac', 'bbbbbbb', '...dddd', '...ddkd', '...kkdd', '...ddde', '..edddd', '..eeeee'] },
  amigumo: { p: { a: '#6a5a88', b: '#463c60', c: '#a090c0', d: '#e8e4f0', e: '#d86a6a' }, r: [
    '.....aa', '..a.caa', '.a.a.aa', 'a..aaab', '...akaa', 'aaaaeka', '...aaaa', '.aacaaa', 'a.caadd', '..aaddd', '.aaaadd', 'a.baaad', 'a..bbbb', 'a.....d'] },
  amigumo2: { p: { a: '#4c3c70', b: '#30264c', c: '#c8a850', d: '#f0ecf4', e: '#e86a78' }, r: [
    '..c...c', 'a.cc.cc', 'a.acccc', '.a.aaaa', '..aakaa', 'aaaaeka', 'a..aaae', '.aacaaa', 'aacaadd', 'a.aaddd', 'aaaaddd', 'a.bcaad', 'a..bbbc', '.a.....'] },
  magma: { p: { a: '#4c4048', b: '#322a34', c: '#f08a3c', d: '#f8d060' }, r: [
    '......c', '....c.d', '...aada', '..aacda', '.aaacaa', 'aacddaa', 'aaacdaa', 'acaaaac', 'bdcaadc', 'bbcaaca', '.bbbbbb', '.bb..bb'] },
  tsurara: { p: { a: '#7cb8d4', b: '#4c7ca4', c: '#e0f4f8', d: '#8a9a78', e: '#68785c' }, r: [
    '......c', '...c.cc', '...ccca', '.c.caaa', '.ccaaab', '.caaabb', 'caaaabb', 'bbbbbbb', '..dddde', '..dwkdd', 'dddkkdd', 'dd.dddd', 'ee.eeee'] },
  hinoko: { p: { a: '#c4543c', b: '#883434', c: '#f4b050', d: '#f8e0a0', e: '#5a2c34' }, r: [
    '..d....', '...da.a', '....aaa', 'e..awka', 'ee.akka', 'eec.aaa', 'eceaadd', 'ecaaaaa', '.eaaacd', '..aaacd', '..aaacd', '.aab.cd', '.bb..bb'] },
  yoroi: { p: { a: '#6e7c8c', b: '#48525f', c: '#b4c0c8', d: '#b49a48', e: '#e8dcae' }, r: [
    'e.....c', 'e...cca', '.e.ccaa', '..caaaa', '..ddkdd', '...dkdd', '.cc.eee', 'ccaaddd', 'caacaaa', 'aa.acaa', 'dd.aaca', '.d.baaa', '..ddbdd', '.eee.ee'] },
  chitei: { p: { a: '#3c5a5e', b: '#263c46', c: '#78b0a0', d: '#e8c050', e: '#d86848' }, r: [
    'd..d..c', '.d..dac', '.dd.aaa', '..daaaa', '...aeka', 'c..aeea', 'cc.aaaa', 'ccaadwd', 'caaaaaa', 'caacadd', 'a.aaadd', '.aaaadd', '.aab.dd', 'ddd.bbb'] },
  mogura: { p: { a: '#8a6a58', b: '#5e463e', c: '#b8937a', d: '#f0a8a0', e: '#e8dcc0' }, r: [
    '....aaa', '..aaaaa', '.caaaaa', '.caakaa', '.aaaaad', '.aaaadd', 'e.aaaaa', 'eeaaccc', 'eaaaccc', '..aaccc', '..bbbbb', '..ee.bb'] },
  mogura2: { p: { a: '#6c5048', b: '#443430', c: '#a07c68', d: '#f0a8a0', e: '#e8dcc0' }, r: [
    '...eeee', '..eccce', '.aaaaaa', '.caakka', '.caaaad', 'aaaaadd', 'aaaaaae', 'eaaaccc', 'eeaaccc', 'eeaaccc', 'e.aaacc', '..bbbbb', '.bbb.bb', '.eee.ee'] },
  koumori: { p: { a: '#605478', b: '#403654', c: '#9484ac', d: '#e8c060' }, r: [
    '.....a.', '..a.aa.', '..aaaaa', '...caaa', 'a..adaa', 'aa.aaaa', 'aaaaaac', 'abaabaa', 'b.babba', '...baab', '....b.b'] },
  koumori2: { p: { a: '#443858', b: '#2a223c', c: '#7c6898', d: '#f0785c', e: '#c8a858' }, r: [
    '..a..a.', '..aa.aa', 'e..aaaa', 'a..caaa', 'aa.adda', 'aaaaaaa', 'aacaaae', 'abaacaa', 'ab.aaca', 'b.baaaa', 'b..bbaa', '...b.bb', '.....e.'] },
  tagaya: { p: { a: '#8a6a58', b: '#5e463e', c: '#79b050', d: '#f0a8a0', e: '#d8e080' }, r: [
    '...c..e', '..cc.cc', '...cccc', '..aaaaa', '.aaakaa', '.aaaaad', '.caaadd', 'ccaaaaa', '.caaccc', '..aaccc', '..bbbbb', '..bb.bb'] },
  drill: { p: { a: '#78808c', b: '#4c525e', c: '#c4ccd4', d: '#e0b050', e: '#8a6a58' }, r: [
    '......c', '.....cb', '.....ca', '....cba', '....caa', '..eeeee', '.eeekee', '.eeeeee', 'c.eeddd', 'caeeeee', 'cbeeedd', '..eeeee', '..bb.bb'] },
  tomoshi: { p: { a: '#a8504c', b: '#6c3038', c: '#f0a848', d: '#f8e090' }, r: [
    '......c', '..a..cd', '..aa.aa', '...aaaa', 'a..adaa', 'aa.aaaa', 'aaaaacc', 'acaaccd', 'c.aaccd', '...aacc', '....bbb', '......c'] },
  houshi: { p: { a: '#8c6494', b: '#5c4068', c: '#e0a8cc', d: '#a8d068' }, r: [
    '....aaa', '..aacaa', '.acaaac', 'aaaaaaa', '..bbbbb', 'a..cdcc', 'aa.cccc', 'aaaaccc', 'adaabcc', 'd.abbbc', '...b.bb', '..d...d'] },
  kiri: { p: { a: '#9cb8c8', b: '#6888a0', c: '#e0ecf0', d: '#e8b050', e: '#3c5068' }, r: [
    '..a....', '..aa.aa', '..aaaaa', '.aaceec', '.aacekc', '.aaaccd', 'aaaaaad', 'abacaca', 'abaacac', 'bbacaca', '.baaaca', '..bbaaa', '....d.d'] },
  numa: { p: { a: '#5c7c4c', b: '#3c5438', c: '#a8b868', d: '#f0ead0', e: '#c8683c' }, r: [
    '..aa...', '..aeaaa', '.aaaaaa', '.aabaab', 'aaaaaaa', 'addadad', 'aaaaaaa', 'baaaaaa', 'bbacccc', 'abacccc', 'aaacccc', '.aaaccc', '.dd.bbb'] },
  yume: { p: { a: '#e0c8e0', b: '#a88cb4', c: '#f8ecf4', d: '#f0a0b8', e: '#6c78b8' }, r: [
    '...aa..', '...ad..', '...ad..', '...aaaa', '..caaaa', '..akkaa', '..aaaad', '.eaaaaa', 'eeeaccc', '.eaaccc', '..aaccc', '..aaaaa', '..bb.bb'] },
  onsen: { p: { a: '#a88c74', b: '#705848', c: '#d4bca0', d: '#7cc8d0', e: '#8a9a78' }, r: [
    '...c..c', '....c..', '..ddddd', '.adcddd', 'aaaddcd', 'acaaaaa', 'aaacaab', 'bbbbbbb', '..eeeee', '.eekkee', 'eeeeeee', 'ee.eeee', 'bb.bbbb'] },
  oonemu: { p: { a: '#54609c', b: '#343c6c', c: '#a0acdc', d: '#f0e0a0', e: '#e0c8e0' }, r: [
    '.d...d.', '.dd..dd', '..aaaaa', 'e.aaaaa', 'ee.kkka', 'eeaaaaa', 'ceeaacc', 'cceaaka', 'caaeeee', 'aaaeeee', 'aacadcd', '.aaaccc', '.baaacc', 'ddb.bbb'] },
  /* ---- 悪魔 ---- */
  kagami: { p: { a: '#8898b0', b: '#58647c', c: '#e0f0f4', d: '#c8a050', e: '#d85c60' }, r: [
    'd....dd', '.d.dddd', '..ddccc', '..dcccc', '..dceec', '..dcccc', 'a.dcckc', 'aaddccc', 'aa.dddd', 'a.aaaaa', '..aabaa', '..bb.bb', '.ddd.dd'] },
  hoshi: { p: { a: '#2c3860', b: '#1a2040', c: '#6880b8', d: '#f0e090', e: '#f0a060' }, r: [
    '......d', '...d.dd', '...aaad', '..aaaaa', 'd.adaaa', '.aaeeaa', 'aaaaaaa', 'caddddd', 'caakkkk', 'aaddddd', 'a.aaaaa', '..cadaa', '...caaa', '....b.a'] },
  tsume: { p: { a: '#5c3c6c', b: '#3a2648', c: '#9468a4', d: '#e8e0d0', e: '#f0a040' }, r: [
    'd......', '.d...aa', '..d.aaa', '...aaaa', '...aeea', '...aaaa', '.aa.add', 'aaacaaa', 'a.aacaa', 'a.aaaaa', 'd.baaab', 'd.ba.bb', '..bb...', '.dbb...'] },
  nageki: { p: { a: '#a8b0cc', b: '#7078a0', c: '#e0e4f0', d: '#4c5078' }, r: [
    '....caa', '...caaa', '..caaaa', '..aadaa', '..aadda', '..aacaa', '.aaacdd', '.a.aadd', 'a..aaaa', '...aaaa', '..baaaa', '..b.baa', '.....ba', '......b'] },
  kurogane: { p: { a: '#4a4e5c', b: '#2f323e', c: '#8a90a0', d: '#d8a848', e: '#d85c50' }, r: [
    '..d....', '..dd.cc', '...dcaa', '...aaaa', '...aeed', '.ccaaad', 'cccaadd', 'caabbdb', 'aaacaad', 'aaaaaad', 'ddbaaad', 'aabdddd', '..aaa.a', '.bbbb.b'] },
  yoru: { p: { a: '#38306c', b: '#221e44', c: '#6c5cac', d: '#f0d880', e: '#d87aa0' }, r: [
    'd.....d', 'dd...dd', '.dd.ada', 'c..aaaa', 'cc.aeea', 'ccaaaaa', 'cacaakk', 'cacaaaa', 'caacadd', 'c.aaada', 'c.aaaaa', '..caaaa', '.caabaa', 'ccaabba'] },
  /* ---- 人物の頭(8行)。体は共通 ---- */
  h_senshi: { head: 1, wp: 'sword', p: { a: '#b84c44', b: '#7c343c', d: '#a8b0bc', e: '#707888' }, r: [
    '......d', '....ddd', '...dddd', '...deee', '...dsss', '...esks', '...esks', '....sss'] },
  h_souryo: { head: 1, wp: 'staff', p: { a: '#4c74b4', b: '#34508a', d: '#e8e0cc', e: '#d8b050' }, r: [
    '.....dd', '....ddd', '....dde', '...ddee', '...ddde', '...dsks', '...dsks', '...dsss'] },
  h_kuro: { head: 1, wp: 'orb', p: { a: '#503c78', b: '#342850', d: '#6c50a0', e: '#e0b850' }, r: [
    '......d', '.....dd', '....ddd', '....eee', '.dddddd', '...bsks', '...bsks', '....sss'] },
  h_shiro: { head: 1, wp: 'orb2', p: { a: '#e8e4dc', b: '#b4b0b8', d: '#f6f4ee', e: '#d8748c' }, r: [
    '......d', '....ddd', '...dddd', '...dede', '..dddss', '..ddsks', '..ddsks', '...dsss'] },
  h_touzoku: { head: 1, wp: 'dagger', p: { a: '#4c6c48', b: '#344c38', d: '#80583c', e: '#c8a050' }, r: [
    '.......', '....ddd', '...dddd', '...eeee', '...dsss', '...dsks', '...dsks', '...aaaa'] },
  h_karyudo: { head: 1, wp: 'bow', p: { a: '#6c8c3c', b: '#4a642c', d: '#4c7038', e: '#d85c44' }, r: [
    '.....dd', '....ddd', '..ddddd', '.dddddd', '...esss', '...esks', '...esks', '....sss'] },
  h_kouhei: { head: 1, wp: 'hammer', p: { a: '#c88a3c', b: '#8c5c30', d: '#e0b83c', e: '#604838' }, r: [
    '......d', '....ddd', '...dddw', '..ddddd', '...esss', '...esks', '...eees', '....eee'] },
  h_densetsu: { head: 1, wp: 'great', p: { a: '#3c6ca8', b: '#284878', d: '#f0d070', e: '#d0503c' }, r: [
    '.....d.', '..d.ddd', '..ddddd', '.dddddd', '..deeee', '..dssks', '...ssks', '..eesss'] },
  h_kishi: { head: 1, wp: 'lance', p: { a: '#8898b0', b: '#5c6880', d: '#c0c8d4', e: '#d05058' }, r: [
    '......e', '.....ee', '....ddd', '...dddd', '...dddd', '...kkkk', '...dddd', '....ddd'] },
  h_odori: { head: 1, wp: 'fan', p: { a: '#d8688c', b: '#984460', d: '#6c4038', e: '#f0c858' }, r: [
    '....e..', '...dddd', '..ddddd', '..deeee', '..dssss', '..dsks.', '...sks.'.replace('.', 'd').slice(0, 7), '..d.sss'] },
  h_shinobi: { head: 1, wp: 'dagger', p: { a: '#3c4460', b: '#282e44', d: '#3c4460', e: '#c85050' }, r: [
    '.......', '....ddd', '...dddd', '.e.dddd', '..eeeee', '...dsks', '...dddd', '....ddd'] },
  h_renkin: { head: 1, wp: 'orb2', p: { a: '#5c8c84', b: '#3c6460', d: '#d8d0c0', e: '#c89848' }, r: [
    '....d..', '..ddddd', '..ddddd', '...eeee', '...eccc'.replace(/c/g, 's'), '...sksk'.replace(/k$/, 's'), '...ssss', '...dddd'] },
  h_taichou: { head: 1, wp: 'sword', p: { a: '#8c3440', b: '#5c2430', d: '#e0b850', e: '#a87c38' }, r: [
    'd......', '.d..ddd', '.ddddde', '..ddddd', '...dsss', '...dsks', '...esks', '...eeee'] },
  shonin: { p: { a: '#6c7c5c', b: '#48543f', c: '#a0ac7c', d: '#c89858', e: '#3a2c34' }, r: [
    '....aaa', '...aaaa', '..aaccc', '..aeeee', 'ddaewee', 'dcaeeee', 'dcdaaaa', 'dddacaa', 'ddaaaca', 'ddaaaca', '..aaaaa', '..bbbbb', '..b.bbb'] },
  gakudan: { p: { a: '#c0785c', b: '#80483f', c: '#e8b088', d: '#e8c458', e: '#8c5c3c' }, r: [
    '...d..d', '...dddd', '...aaaa', '..aakaa', '..aakaa', '..caaad', '...aaaa', '.aaaaaa', 'aeeeeee', 'aedcccc', '.eccccc', '..eeeee', '..bb.bb'] },
  /* ---- 主人公と助手 ---- */
  maou: { p: { a: '#7a4c8c', b: '#50305f', c: '#a878b4', d: '#f0e4c8', e: '#e8b84c' }, r: [
    '.d.....', '.dd..cc', '..dcaaa', '...aaaa', '..aasss', '..askks', '..asess', '...asss', '.aaaeaa', 'aacaaea', 'aacaaaa', 'saaaaaa', '.baabaa', '.bbbbbb'] },
  pico: { p: { a: '#e08a5c', b: '#a85848', c: '#f8c890', d: '#5c4468', e: '#f0d870' }, r: [
    '...e...', '...ee..', '....aaa', 'd..aaaa', 'dd.awka', 'dddakka', '.ddaaac', '..d.aaa', '...aacc', '...aacc', '....a.a', '....b.b'] },
  /* ---- 罠・施設 ---- */
  spike: { p: { a: '#a8b0bc', b: '#687080', c: '#e8ecf0', d: '#4c4450' }, r: [
    '..c...c', '..a...a', '.cab.ca', '.aab.aa', 'dddddddd'.slice(0, 7), '..c...c', '..a...a', '.cab.ca', '.aab.aa', 'ddddddd'] },
  pit: { p: { a: '#1c1622', b: '#2c2432', c: '#6c5444' }, r: [
    '...cccc', '.ccbbbb', 'ccbaaaa', 'cbaaaaa', 'cbaaaaa', 'cbaaaaa', 'cbaaaaa', '.cbaaaa', '..ccccc'] },
  sticky: { p: { a: '#b8a83c', b: '#8c7c30', c: '#e8dc80' }, r: [
    '...aa..', '.acaaaa', 'aaaaaab', 'aaaacca', '.baaaaa', '..aaaaa', 'a.bbaaa', 'aa.caaa', '...aaab', '....bb.'] },
  poison: { p: { a: '#7c5c9c', b: '#54407c', c: '#a8d068' }, r: [
    '..c....', '...aaa.', '.aaaaac', 'aabaaaa', 'aaaacaa', 'baaaaaa', 'aaabaaa', '.aaaaab', '..baaaa', '....bbb'] },
  cage: { p: { a: '#c89848', b: '#886030', c: '#f0cc80', d: '#d85c50' }, r: [
    '......d', '......c', '...cccc', '..caaaa', '.a.a.a.', '.a.a.a.', '.a.a.a.', '.c.c.c.', '.a.a.a.', '.a.a.a.', '.a.a.a.', '.bbbbbb', 'bbbbbbb'] },
  nest: { p: { a: '#a88450', b: '#705434', c: '#d4b478', d: '#ece4d0', e: '#98b8a8' }, r: [
    '.....dd', '...edde', '..dddde', '..dedde', 'cadddae', 'acaaaac', 'bacaaca', 'babacab', '.bbabba', '..bbbbb'] },
  feeder: { p: { a: '#946c48', b: '#644830', c: '#c49868', d: '#98c054', e: '#e07858' }, r: [
    '...d...', '..ddede', '.dedddd', 'ddddedd', 'ccccccc', 'aaaaaaa', 'babaaba', '.aaaaaa', '.bbbbbb', '..b...b'] },
  spring: { p: { a: '#68b8c8', b: '#4488a4', c: '#d8f4f4', d: '#a0a0a8', e: '#70707c' }, r: [
    '......c', '....c.c', '.....cc', '...c..a', '..dddaa', '.ddaaaa', 'ddacaaa', 'daaaaca', 'daaaaaa', 'edbaaab', '.eedddd', '..eeeee'] },
  altar: { p: { a: '#786c8c', b: '#504860', c: '#a89cbc', d: '#e8a0b8', e: '#f0dc90' }, r: [
    '......e', '.....ed', '.e...dd', '.d....d', '.c.cccc', '.caaaaa', '..aabaa', '...abda', '...aada', '..aabaa', '.caaaaa', 'bbbbbbb'] },
  prison: { p: { a: '#707484', b: '#484c5c', c: '#a4a8b4', d: '#2a2430', e: '#e0b850' }, r: [
    '..ccccc', '.caaaaa', 'caaaaaa', 'aadcdcd', 'aadcdcd', 'aadcdcd', 'aadccce', 'aadcdce', 'aadcdcd', 'aadcdcd', 'aadcdcd', 'bbbbbbb'] },
  chest: { p: { a: '#a86c3c', b: '#744428', c: '#d49c5c', d: '#e8c458', e: '#f8f0d8' }, r: [
    '..ccccc', '.cdaaaa', 'cadaaaa', 'aadaaaa', 'ddddddd', 'e.e.edd', 'aadaadk', 'aadaaad', 'badaaaa', 'bbdbbbb'] },
  sign: { p: { a: '#b48854', b: '#78552f', c: '#dcb880', d: '#5c4030' }, r: [
    '.cccccc', 'caaaaaa', 'aadaadd', 'addddda', 'aadaadd', 'baaaaaa', '.bbbbbb', '......b', '......b', '......b', '.....bb'] },
  warp: { p: { a: '#5c7cc0', b: '#3c5090', c: '#b4d0f0', d: '#8c68b8' }, r: [
    '...aaaa', '.aabbbb', 'aabdddd', 'abddccc', 'abdcaaa', 'abdcabb', 'abdcaac', 'abddccc', 'aabdddd', '.aabbbb', '...aaaa'] },
  door: { p: { a: '#7c5c44', b: '#58402f', c: '#987458', d: '#c8a868' }, r: [
    'ccacccc', 'aabaaca', 'bbbbbbb', 'caaabaa', 'aacabaa', 'bbbbbbb', 'aabaaad', 'acbacad', 'bbbbbbb', 'aaaabac', 'cacabaa', 'bbbbbbb'] },
  wall: { p: { a: '#8a8c98', b: '#5a5c68', c: '#b4b8c0', d: '#c89848' }, r: [
    'ddddddd', 'dcccbcc', 'dcaabca', 'dbbbbbb', 'dccbccc', 'daabcaa', 'dbbbbbb', 'dcccbcc', 'dcaabca', 'dbbbbbb', 'ddddddd'] },
  jar: { p: { a: '#6fb0c8', b: '#4880a0', c: '#c8ecf0', d: '#a8744c', e: '#74503a' }, r: [
    '...ddd.', '..d...d', '.d.....', 'ddddddd', '.cccaaa', '.dcaaaa', '.daaaab', '.dddddd', '..ddddd', '..edddd', '..eeeee'] },
  /* ---- 飾り ---- */
  d_rug: { p: { a: '#b05058', b: '#7c343f', c: '#e0a868' }, r: [
    'c.c.c.c', 'bbbbbbb', 'baaaaaa', 'bacccca', 'bacaaac', 'bacacca', 'bacaaac', 'bacccca', 'baaaaaa', 'bbbbbbb', 'c.c.c.c'] },
  d_candle: { p: { a: '#f0e4c8', b: '#c8b490', c: '#f8d868', d: '#b08c48' }, r: [
    '......c', '.c...cc', '.c....a', '.a...aa', '.a...aa', '.a...ab', '.ddddda', '....ddd', '......d', '......d', '....ddd'] },
  d_plant: { p: { a: '#5c9c50', b: '#3c6c3c', c: '#98c868', d: '#b8704c', e: '#7c4838' }, r: [
    '..c...a', '.ca..ca', '..aaaca', 'c..abaa', 'aac.aab', '.aabaab', '...abab', '..ddddd', '..eeeee', '...dddd', '...dddd', '...eeee'] },
  d_shelf: { p: { a: '#94643f', b: '#60402c', c: '#d06858', d: '#6898b8', e: '#d8c068' }, r: [
    'aaaaaaa', 'abbbbbb', 'acdebcd', 'acdebcd', 'acdebcd', 'aaaaaaa', 'abbbbbb', 'aedcbbe', 'aedccde', 'aedccde', 'aaaaaaa', 'ab....b'] },
  d_doll: { p: { a: '#d8a070', b: '#a06c4c', c: '#f0d0a8', d: '#c85868' }, r: [
    '..aa...', '..acaaa', '...aaaa', '..aakaa', '..aaccc', '...acck', '....ddd', '.aaaaad', '.a.accc', '...accc', '..aaaaa', '.caa.bb'] },
  d_vase: { p: { a: '#6c88b8', b: '#48608c', c: '#c0d4ec', d: '#e88898', e: '#6ca858' }, r: [
    '..d...d', '.ddd.dd', '..d.e.d', '...ee.e', '....e.e', '...aaaa', '....caa', '..caaaa', '..caccc', '..aaaab', '...aabb', '...bbbb'] },
  d_paint: { p: { a: '#c89c4c', b: '#8c6834', c: '#88b8c8', d: '#6c9858', e: '#f0dc90' }, r: [
    '......b', 'aaaaaaa', 'abbbbbb', 'abccccc', 'abcecc.'.replace('.', 'c'), 'abccccd', 'abccddd', 'abddddd', 'abbbbbb', 'aaaaaaa'] },
  d_clock: { p: { a: '#8c5c3c', b: '#5c3c2c', c: '#f0e8d0', d: '#d8b050' }, r: [
    '.....aa', '...aaaa', '..aaccc', '..acccc', '..acckk', '..acccc', '..aaccc', '...aaaa', '...abbb', '...abbd', '...abdd', '..aaaaa', '..bbbbb'] },
  /* ---- 家宝 ---- */
  r_pillow: { p: { a: '#e8dcf0', b: '#b0a0c0', c: '#ffffff', d: '#e8b84c' }, r: [
    'd......', '.aaaaaa', '.acccaa', 'aaccaaa', 'aacaaad', 'aaaaadd', 'aaaaaad', '.aaaaaa', '.bbbbbb', 'd......'] },
  r_needle: { p: { a: '#c8d4e0', b: '#7c8c9c', c: '#ffffff', d: '#c85060' }, r: [
    '......c', '......a', '......a', '.....ca', '.....aa', '.....aa', '.....ab', '....d.b', '..dd..b', '.d..ddd', '.ddddd.'] },
  r_bell: { p: { a: '#e0b848', b: '#a07c30', c: '#f8e498', d: '#8c68a8' }, r: [
    '.....dd', '....d.d', '.....dd', '....aaa', '...caaa', '..ccaaa', '..caaaa', '..caaaa', '.caaaaa', 'aaaaaab', 'bbbbbbb', '.....cc'] },
  r_seed: { p: { a: '#a87848', b: '#70502f', c: '#d8b078', d: '#88c058' }, r: [
    '...dd..', '....dd.', '......d', '....aaa', '...caaa', '..ccaaa', '..caaaa', '..caaab', '..aaaab', '...aabb', '....bbb'] },
  r_seal: { p: { a: '#a83c4c', b: '#6c2838', c: '#e07870', d: '#e8c458' }, r: [
    '.....aa', '...aaaa', '..acddd', '.acdaaa', '.adaada', '.adaddd', '.adaada', '.aadaaa', '..aaddd', '...aaaa', '.....bb'] },
  r_drum: { p: { a: '#e8dcc0', b: '#b8a480', c: '#b8584c', d: '#e0b048' }, r: [
    '.d.....', '..d.aaa', '..aaaaa', '.aaaaaa', '.baaaaa', '.cbbbbb', '.cdccdc', '.ccdcdc', '.cdccdc', '.cbbbbb', '..bbbbb'] },
  r_quilt: { p: { a: '#6898b0', b: '#48708c', c: '#e8d898', d: '#d07880' }, r: [
    '.aaaccc', '.aaaccc', '.aaaccc', '.dddaaa', '.dddaaa', '.dddaaa', '.cccddd', '.cccddd', '.cccddd', '.bbbbbb', '.b.b.b.'] },
  r_pot: { p: { a: '#7c5c48', b: '#543c34', c: '#a88468', d: '#98c858', e: '#d8e888' }, r: [
    '..e..d.', '...d.ed', '.cccccc', 'caddddd', '.aaaaaa', 'aacaaaa', 'aacaaaa', 'aaaaaaa', '.aaaaab', '.bbbbbb', '..b...b'] },
  r_glass: { p: { a: '#c8a050', b: '#886830', c: '#d0ecf0', d: '#a878c8' }, r: [
    '.aaaaaa', '..bbbbb', '..c...c', '..cdddd', '...cddd', '....cdd', '.....cd', '....c.d', '...c..d', '..c..dd', '..cdddd', '..bbbbb', '.aaaaaa'] },
  /* ---- 道具のしるし ---- */
  pick: { p: { a: '#a8b0bc', b: '#687080', c: '#e0e6ec', d: '#a07848', e: '#6b4a34' }, r: [
    '...cccc', '.ccaaaa', 'caaabba', 'aab...d', 'ab....d', 'b.....d', '......d', '......d', '......d', '......d', '......e', '......e'] },
  mend: { p: { a: '#8890a0', b: '#5c6474', c: '#c4ccd4', d: '#a07848', e: '#6b4a34' }, r: [
    '.cccccc', '.caaaaa', '.aaaaaa', '.bbbbbb', '......d', '......d', '......d', '......d', '......d', '......e', '......e'] },
  eye: { p: { a: '#f4ecd8', b: '#4f9fc4', c: '#c8b8a0' }, r: [
    '....ccc', '..ccaaa', '.caaabb', 'caaabbk', 'caaabbk', '.caaabb', '..ccaaa', '....ccc'] },
  flag: { p: { a: '#c8503c', b: '#8c3434', c: '#e88858', d: '#e8c458', e: '#a07848' }, r: [
    '......d', 'eeeeeee', '.caaaaa', '.caaaaa', '.caaadd', '.caaadd', '.caaaaa', '.baaaaa', '.bbaaaa', '..bbaaa', '...bbaa', '....bba', '......b'] },
  bed: { p: { a: '#8a5c70', b: '#5a3c50', c: '#b07c90', d: '#e8dcc4', e: '#a07848' }, r: [
    '..ddddd', '.dddddd', '.dddddd', 'eccccce', 'eaaaaaa', 'eaaaaaa', 'eaaaaaa', 'ebbbbbb', 'eeeeeee', 'e......'] },
  tent: { p: { a: '#c8a468', b: '#94744c', c: '#e4c890', d: '#3c2c34' }, r: [
    '......c', '.....ca', '....caa', '....cad', '...caad', '...cadd', '..caadd', '..caddd', '.caaddd', '.caaddd', 'bbbbddd'] },
  rubble: { p: { a: '#786c68', b: '#504846', c: '#a89c94', d: '#7c5838' }, r: [
    '.....d.', '..c..d.', '.ca.dcc', '.aabcaa', 'caabaab', 'abbcaab', 'bbabbbb'] },
};
const BODY = ['...aaaa', '..aabaa', '.saaaea', '..baaaa', '...aaaa', '...b.bb'];
const WEAPON = {
  lance: [[13, 0, 1, 15, '#a8b0bc'], [12, 1, 3, 3, '#e0e6ec'], [0, 8, 3, 5, '#c84c54'], [1, 9, 1, 3, '#f0d070']],
  fan: [[12, 6, 4, 2, '#f0c858'], [13, 8, 2, 2, '#e08c98'], [0, 9, 3, 2, '#f0c858']],
  // [x,y,w,h,color] 16x16上の座標
  sword: [[13, 5, 1, 6, '#dfe4ea'], [12, 11, 3, 1, '#c09a48'], [13, 12, 1, 2, '#6b4a34']],
  great: [[13, 1, 2, 9, '#f4f0d0'], [13, 1, 1, 9, '#c8dcec'], [12, 10, 4, 1, '#e0b040'], [13, 11, 2, 2, '#7c3c34']],
  staff: [[13, 4, 1, 11, '#a07848'], [12, 3, 3, 1, '#e8c860'], [13, 2, 1, 3, '#e8c860']],
  orb: [[13, 5, 1, 10, '#7c5838'], [12, 3, 3, 3, '#e07850'], [13, 3, 1, 1, '#f8d090']],
  orb2: [[13, 5, 1, 10, '#c8b890'], [12, 3, 3, 3, '#90d0c8'], [13, 3, 1, 1, '#f0ffff']],
  dagger: [[13, 8, 1, 3, '#dfe4ea'], [13, 11, 1, 2, '#7c5838']],
  bow: [[13, 4, 1, 1, '#a87040'], [14, 5, 1, 7, '#a87040'], [13, 12, 1, 1, '#a87040'], [12, 5, 1, 7, '#d8d4c8']],
  hammer: [[13, 6, 1, 8, '#8c6040'], [11, 4, 5, 3, '#8890a0'], [11, 4, 5, 1, '#b8c0cc']],
};
const COMMON = { k: '#1d1626', w: '#fbf8ee', s: '#eec49c' };
const OUTLINE = '#1d1626';
const MAOU_LOOKS = {
  std: { n: 'いつもの寝間着', p: {} },
  moss: { n: '苔むした寝間着', p: { a: '#4f7d4a', b: '#335638', c: '#88b468' } },
  sea: { n: '水底の寝間着', p: { a: '#3f6f98', b: '#2a4a6c', c: '#7cb4d0' } },
  ember: { n: '残り火の寝間着', p: { a: '#a44c3c', b: '#6c302f', c: '#dc8c58' } },
  snow: { n: '白い寝間着', p: { a: '#d4d0dc', b: '#a09cb0', c: '#f6f4f8' } },
  gold: { n: '黄金の寝間着', p: { a: '#c49a3c', b: '#8a672c', c: '#f0d47c', e: '#d85c50' } },
};
const _cache = {};
function sprite(id, look) {
  const key = id + '|' + (look || '');
  if (_cache[key]) return _cache[key];
  const d = SPR[id], pal = Object.assign({}, COMMON, d.p, look ? MAOU_LOOKS[look].p : {});
  const rows = d.head ? d.r.concat(BODY) : d.r;
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'), on = {}, oy = 15 - rows.length;
  rows.forEach((row, y) => { for (let i = 0; i < 7; i++) { const ch = row[i]; if (!ch || ch === '.') continue;
    for (const x of [1 + i, 14 - i]) { g.fillStyle = pal[ch] || '#f0f'; g.fillRect(x, y + oy, 1, 1); on[x + ',' + (y + oy)] = 1; } } });
  if (d.wp) for (const [x, y, w, h, col] of WEAPON[d.wp]) { g.fillStyle = col; g.fillRect(x, y, w, h); for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) on[(x + i) + ',' + (y + j)] = 1; }
  g.fillStyle = OUTLINE;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!on[x + ',' + y] && (on[(x - 1) + ',' + y] || on[(x + 1) + ',' + y] || on[x + ',' + (y - 1)] || on[x + ',' + (y + 1)])) g.fillRect(x, y, 1, 1);
  return _cache[key] = c;
}
const _urls = {};
function spriteImg(id, size = 32, look = '', cls = '') {
  const key = id + '|' + look;
  if (!_urls[key]) _urls[key] = sprite(id, look).toDataURL();
  return `<img class="px ${cls}" src="${_urls[key]}" width="${size}" height="${size}" alt="">`;
}
