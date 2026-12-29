'use strict';
/* 音・記録(図鑑/実績/セーブ)・ランダムイベント */

/* ---------- 音：低めでやわらかい音だけを使う ---------- */
const Snd = {
  ctx: null, vol: .5, bgmOn: true, last: {}, nextT: 0, i: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    this.ctx = new A(); this.lp = this.ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900;
    this.out = this.ctx.createGain(); this.lp.connect(this.out); this.out.connect(this.ctx.destination); this.setVol(this.vol);
    setInterval(() => this.music(), 200);
  },
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v * .5; },
  note(f, t, len, v = .2, type = 'sine', to = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.linearRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(this.lp); o.start(t); o.stop(t + len + .05);
  },
  play(k) {
    if (!this.ctx || !this.vol) return; const n = performance.now(); if (n - (this.last[k] || 0) < (k === 'hit' ? 160 : 70)) return; this.last[k] = n; const t = this.ctx.currentTime, N = (...a) => this.note(...a);
    ({ dig: () => N(110, t, .1, .22, 'triangle', 70), hit: () => N(140, t, .08, .1, 'triangle', 90), place: () => N(196, t, .15, .18), build: () => { N(131, t, .12, .2, 'triangle'); N(165, t + .1, .15, .2, 'triangle'); },
      birth: () => { N(196, t, .15, .14); N(262, t + .1, .22, .14); }, eat: () => { N(165, t, .1, .16); N(147, t + .1, .12, .16); }, evo: () => [196, 247, 294, 392].forEach((f, i) => N(f, t + i * .11, .35, .13)),
      summon: () => { N(82, t, .7, .25, 'triangle', 123); N(98, t + .15, .6, .18); }, break: () => { N(98, t, .22, .25, 'triangle', 55); }, down: () => N(175, t, .3, .16, 'sine', 98), capture: () => { N(147, t, .12, .2); N(196, t + .12, .12, .2); N(147, t + .24, .25, .2); },
      steam: () => N(90, t, .5, .16, 'triangle', 130), raid: () => [110, 104, 110, 131].forEach((f, i) => N(f, t + i * .2, .35, .24, 'triangle')), win: () => [196, 220, 262, 330].forEach((f, i) => N(f, t + i * .16, .5, .15)), ui: () => N(220, t, .07, .1) }[k] || (() => {}))();
  },
  /* 自作の曲。1小節8音のゆっくりした低音と旋律を、場面で切りかえる */
  songs: {
    calm: { bpm: 76, bass: [98, 0, 0, 0, 131, 0, 0, 0, 110, 0, 0, 0, 123, 0, 0, 0, 98, 0, 0, 0, 165, 0, 0, 0, 131, 0, 0, 0, 147, 0, 0, 0], mel: [294, 0, 0, 330, 0, 0, 247, 0, 0, 0, 262, 0, 294, 0, 0, 0, 247, 0, 0, 196, 0, 0, 220, 0, 330, 0, 294, 0, 0, 0, 0, 0] },
    raid: { bpm: 104, bass: [82, 0, 82, 0, 98, 0, 82, 0, 82, 0, 82, 0, 110, 0, 104, 0, 87, 0, 87, 0, 110, 0, 87, 0, 98, 0, 98, 0, 92, 0, 78, 0], mel: [0, 0, 247, 0, 0, 196, 0, 0, 220, 0, 0, 0, 247, 0, 262, 0, 0, 0, 262, 0, 0, 220, 0, 0, 196, 0, 0, 185, 0, 0, 165, 0] },
    boss: { bpm: 112, bass: [73, 0, 73, 73, 87, 0, 73, 0, 69, 0, 69, 69, 82, 0, 69, 0, 78, 0, 78, 78, 92, 0, 78, 0, 82, 0, 92, 0, 98, 0, 110, 0], mel: [294, 0, 0, 262, 0, 0, 220, 0, 277, 0, 0, 0, 220, 0, 0, 0, 311, 0, 0, 294, 0, 0, 233, 0, 247, 0, 220, 0, 196, 0, 165, 0] },
  },
  music() {
    if (!this.bgmOn || !this.vol || document.hidden) { this.nextT = 0; return; } const c = this.ctx, k = typeof UI !== 'undefined' && S && S.phase === 'raid' ? (S.units.some(u => u.sp === 'densetsu') || UI.battle ? 'boss' : 'raid') : 'calm', s = this.songs[k], st = 30 / s.bpm;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + .05;
    while (this.nextT < c.currentTime + .45) { const i = this.i % 32; if (s.bass[i]) this.note(s.bass[i], this.nextT, st * 2.6, .13, 'triangle'); if (s.mel[i] && (this.i >> 5) % 3 !== 2) this.note(s.mel[i], this.nextT, st * 3, .055); this.nextT += st; this.i++; }
  },
};

/* ---------- 記録 ---------- */
const KEY = 'nebosuke-maou-garden-';
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(KEY + k); } catch (e) { } } };
const Prof = Object.assign({ mon: {}, hero: {}, demon: {}, recipe: {}, ach: {}, cnt: {}, clear: 0, best: 0, look: 'std', title: '', vol: .5, bgm: true }, store.get('profile', {}));
const saveProf = () => store.set('profile', Prof);
function gotAch(k) { if (Prof.ach[k]) return; Prof.ach[k] = 1; saveProf(); H.toast(`実績「${ACHS[k].n}」を達成！`); if (S) S.nut += 10; }
H.ach = gotAch;
H.seen = (kind, id) => { if (S && S.dive || Prof[kind][id]) return; Prof[kind][id] = 1; saveProf(); };
H.stat = (k, v) => {
  if (S && S.dive || (k === 'care' && !v)) return;
  Prof.cnt[k] = (Prof.cnt[k] || 0) + 1; const c = Prof.cnt[k];
  if (k === 'cap') { if (c >= 5) gotAch('cap1'); if (c >= 25) gotAch('cap2'); } if (k === 'kill' && c >= 100) gotAch('kill'); if (k === 'evo' && c >= 5) gotAch('evo');
  if (k === 'thrall') gotAch('thrall'); if (k === 'care' && c >= 10) gotAch('care'); if (k === 'rescue') gotAch('rescue'); if (k === 'maouWin') gotAch('maou'); if (k === 'legend') gotAch('legend');
  if (k === 'breed') { Prof.recipe[v] = 1; gotAch('breed'); if (Object.keys(Prof.recipe).length >= 5) gotAch('breed2'); if (Object.keys(Prof.recipe).length >= 14) gotAch('breed3'); if (v === 'chitei') gotAch('dragon'); } saveProf();
};
const saveSlot = m => 'save' + m;
H.save = () => { if (S && !S.dive) S.at = Date.now(), store.set(saveSlot(S.mode), S); };
const loadSave = m => { const d = store.get(saveSlot(m), null); // 読みこんだら applyState に渡す
  return d && d.v === 1 ? d : null; };

/* ---------- 撃退のごほうび(3つから1つ) ---------- */
const GIFTS = [
  { n: '肥えた土ぶくろ', spr: 'nest', d: () => `養分 +${20 + S.wave * 3}`, f: () => { S.nut += 20 + S.wave * 3; } },
  { n: '魔力のしずく', spr: 'mizumo', d: () => `魔力 +${8 + S.wave}`, f: () => { S.mana += 8 + S.wave; } },
  { n: '元気な卵', spr: 'koke', d: () => `Lv${2 + Math.floor(raidLv() / 4)}の魔物が1匹`, f: () => { addStock(mkMon(pick(BASE_BIRTH.filter(k => k !== 'koke')), 2 + Math.floor(raidLv() / 4), 2)); } },
  { n: 'ごちそうの日', spr: 'feeder', d: () => 'ダンジョンの魔物が全員、経験アップ', f: () => { fieldMons().forEach(u => { u.food = 100; gainXp(u, 8 + raidLv()); }); } },
];
function rollGifts() {
  const left = Object.keys(RELICS).filter(k => !relic(k)), l = GIFTS.slice().sort(() => Math.random() - .5).slice(0, left.length ? 2 : 3);
  if (left.length) { const k = pick(left); l.push({ n: '家宝：' + RELICS[k].n, spr: 'r_' + k, relic: k, d: () => RELICS[k].d + '(寝床の部屋に飾ると効く)', f: () => { S.relic[k] = 1; } }); } return l;
}

/* ---------- 魔王のおねがい：いつも1つだけ出る小さな目標 ---------- */
const cntSp = k => S.units.concat(S.stock).filter(u => u.kind === 'mon' && rootSp(u.sp) === k).length, facN = k => S.tiles.reduce((n, t) => n + (facOk(t) && t.fac.k === k ? 1 : 0), 0), P0 = k => Prof.cnt[k] || 0;
const GOALS = [ // t:文 n:目標 v:いまの数 c:1なら出てからの増加分で数える
  { t: '通路を40マスに広げて', n: 40, v: () => S.tiles.reduce((n, t) => n + (t.t === T.FLOOR), 0) }, { t: 'ダンジョンに魔物を15匹', n: 15, v: () => fieldMons().length }, { t: '勇者を1人捕まえて', n: 1, c: 1, v: () => P0('cap') }, { t: '新種を1つ融合で作って', n: 1, c: 1, v: () => P0('breed') },
  { t: '寝床の部屋に飾りを3つ', n: 3, v: () => decoN() }, { t: 'コケダマの仲間を12匹', n: 12, v: () => cntSp('koke') }, { t: 'トゲ床を4つ', n: 4, v: () => facN('spike') }, { t: '勇者を8人倒して', n: 8, c: 1, v: () => P0('kill') }, { t: '魔物を30匹に', n: 30, v: () => fieldMons().length }, { t: '入口から寝床まで40歩に', n: 40, v: () => sealed() ? 0 : heroRoute().length },
  { t: '魔物を2回進化させて', n: 2, c: 1, v: () => P0('evo') }, { t: '勇者を4人捕まえて', n: 4, c: 1, v: () => P0('cap') }, { t: '能力を5つ覚えて', n: 5, v: () => Object.keys(S.skills).length }, { t: '5種類の魔物を住まわせて', n: 5, v: () => new Set(fieldMons().map(u => u.sp)).size }, { t: '寝床の部屋に飾りを8つ', n: 8, v: () => decoN() },
  { t: '勇者を25人倒して', n: 25, c: 1, v: () => P0('kill') }, { t: '10種類の魔物を住まわせて', n: 10, v: () => new Set(fieldMons().map(u => u.sp)).size }, { t: '魔物を70匹に', n: 70, v: () => fieldMons().length }, { t: '入口から寝床まで90歩に', n: 90, v: () => sealed() ? 0 : heroRoute().length }, { t: '新種を4つ融合で作って', n: 4, c: 1, v: () => P0('breed') },
];
const decoN = () => S.tiles.reduce((n, t) => n + (t.fac && FAC[t.fac.k].deco ? 1 : 0), 0);
function goalNow() {
  if (!S.goal) S.goal = { i: 0, base: 0 }; let g = GOALS[S.goal.i]; if (!g) return null; const v = g.v() - (g.c ? S.goal.base : 0); if (v < g.n) return { t: g.t, v: Math.max(0, v), n: g.n };
  const a = 15 + S.goal.i * 3, m = 4 + S.goal.i; S.nut += a; S.mana += m; H.toast('おねがい達成！'); H.say(`「${g.t}」できたね！ 魔王さまから養分${a}と魔力${m}をもらったよ。`); H.sfx('evo'); S.goal.i++; g = GOALS[S.goal.i]; if (g) S.goal.base = g.c ? g.v() : 0; return g ? { t: g.t, v: 0, n: g.n } : null;
}

/* ---------- ランダムイベント ---------- */
const floors = () => { const f = []; S.tiles.forEach((t, i) => { if (t.t === T.FLOOR && i / TW > 3) f.push({ x: i % TW, y: (i / TW) | 0, t }); }); return f; };
const EVENTS = [
  { n: '行商人ガラ', spr: 'shonin', t: '大きな荷物の影が、のそのそやって来た。「珍しい卵、買わないかい」', o: [
    ['養分20で卵を買う', () => { if (S.nut < 20) return '養分が足りず、行商人は残念そうに帰った。'; S.nut -= 20; const u = mkMon(pick(['tokage', 'homushi', 'ishi', 'kinoko', 'sasori', 'hana', 'ookami']), 3, 2); addStock(u); return `${unitName(u)}(Lv3)が手持ちに加わった！`; }],
    ['養分12を魔力8と交換', () => { if (S.nut < 12) return '養分が足りなかった。'; S.nut -= 12; S.mana += 8; return '魔力を8もらった。'; }], ['お茶だけ出す', () => { S.nut += 5; return '「ごちそうさま」と、養分を5置いていった。'; }]] },
  { n: '家具の配達', spr: 'shonin', t: '「だんな、寝室がさみしいねえ。いい品が入ってるよ」とガラがにやりと笑った。', o: [
    ['養分25で家宝を1つ買う', () => { const l = Object.keys(RELICS).filter(k => !S.relic[k]); if (S.nut < 25) return '養分が足りなかった。'; if (!l.length) return '「もう全部お持ちじゃないか！」'; const k = pick(l); S.nut -= 25; S.relic[k] = 1; return `家宝「${RELICS[k].n}」を手に入れた！「作る」の「家宝」から、寝床の部屋に飾ろう。`; }],
    ['世間話をする', () => { S.prep += 20; return 'ガラが地上で「あの洞くつは留守だよ」と言いふらしてくれた。準備時間+20秒'; }]] },
  { n: '四つ耳の迷子', spr: 'koumori', t: '天井のすきまから、小さな影が3つ落ちてきた。', o: [
    ['住まわせる', () => { for (let i = 0; i < 3; i++) { const p = pick(floors()); hatch(mkMon('koumori', 2), p.x, p.y); } return 'ヨツミミが3匹、天井に住みついた。'; }],
    ['出口まで案内する', () => { S.mana += 7; return 'お礼に光る羽をくれた。魔力+7'; }]] },
  { n: '小さな地震', spr: 'ishi', t: 'ずずず…と地面がゆれている。土がほぐれてきた。', o: [
    ['おさまるのを待つ', () => { for (let i = 0; i < 60; i++) { const t = pick(S.tiles); if (t.t === T.DIRT) t.n = Math.min(9, t.n + 2); } H.map(); return '土がよくまざって、養分がふえた。'; }],
    ['いまのうちに掘る', () => { S.dig = digMax(); return '掘る力が満タンになった！'; }]] },
  { n: 'わき出す命', spr: 'koke', t: '通路のあちこちで、苔がもこもこ動いている。', o: [
    ['そのまま育てる', () => { const f = floors(); let n = 0; for (let i = 0; i < 5 && fieldMons().length < monCap(); i++) { const p = pick(f); putUnit(mkMon('koke'), p.x, p.y); n++; } return `コケダマが${n}匹わいた！`; }],
    ['集めて養分にする', () => { S.nut += 18; return '養分を18手に入れた。'; }]] },
  { n: '地下水の音', spr: 'mizumo', t: '壁の向こうで、水のたまる音がする。', o: [
    ['水を引きこむ', () => { const f = floors().filter(p => !p.t.fl && dist(p, S.maou) > 2); for (let i = 0; i < 7 && f.length; i++) f.splice(ri(0, f.length - 1), 1)[0].t.fl = 1; addStock(mkMon('mizumo', 2)); H.map(); return '通路に水たまりができ、ミズモが1匹ついてきた。'; }],
    ['ふさいでおく', () => { S.nut += 8; return '湿った土から養分を8手に入れた。'; }]] },
  { n: '迷子の魔物', spr: 'tokage', t: 'おなかをすかせた魔物が、寝床の前で丸くなっている。', o: [
    ['養分10をあげる', () => { if (S.nut < 10) return 'あげられるものがなく、とぼとぼ去っていった。'; S.nut -= 10; const u = mkMon('tokage', 2 + Math.floor(raidLv() / 4), 1, 'マイゴ'); addStock(u); return 'すっかりなついた！ マイゴが仲間になった。'; }],
    ['出口を教える', () => { S.mana += 5; return 'お礼に、光る石をくれた。魔力+5'; }]] },
  { n: '夜道のあかり', spr: 'hitodama', t: '水色の火が、通路のすみでゆらゆらと震えている。', o: [
    ['手をのべる', () => { const u = mkMon('hitodama', 2 + Math.floor(raidLv() / 4), 1); addStock(u); return 'ひんやりした火が、そっと寄ってきた。ヒトダマリが手持ちに加わった！'; }],
    ['子守歌をうたう', () => { S.mana += 7; return '火は安心して消え、魔力を7残していった。'; }]] },
  { n: '歌の練習', spr: 'utahime_f', t: '地上から、歌姫の発声練習が聞こえる。なかなか上手だ。', o: [
    ['聞きほれる', () => { S.units.forEach(u => gainXp(u, 6)); return 'みんなの気分が上がった。経験がふえた。'; }],
    ['いっしょに歌う', () => { S.prep += 20; return '「今の低音、だれ！？」と、地上が騒ぎになった。準備時間+20秒'; }]] },
  { n: 'あやしい木箱', spr: 'chest', t: '見おぼえのない木箱がある。中から寝息が聞こえる。', o: [
    ['開けてみる', () => { if (Math.random() < .65) { S.nut += 12; S.mana += 6; return '上等な枕と、養分12、魔力6が入っていた！'; } S.nut = Math.max(0, S.nut - 8); return '中身は空で、養分を8吸われてしまった。'; }],
    ['そっとしておく', () => { S.units.forEach(u => gainXp(u, 5)); return '見張りの訓練になった。みんなの経験がふえた。'; }]] },
  { n: '光る鉱石', spr: 'altar', t: '掘りかけの壁の奥が、ほんのり光っている。', o: [
    ['魔物に食べさせる', () => { const u = pick(fieldMons().concat(S.stock.filter(u => u.kind === 'mon'))); if (!u) { S.mana += 6; return '食べる魔物がいないので、魔力6にした。'; } gainXp(u, 30); return `${unitName(u)}がぐんと成長した！`; }],
    ['魔王が食べる', () => { S.mana += 9; return 'がりがり…おいしくない。でも魔力+9！'; }]] },
  { n: '旅の楽団ポコリ', spr: 'gakudan', t: '石を打ち鳴らす小さな楽団が、一晩泊めてほしいという。', o: [
    ['演奏をたのむ', () => { S.units.forEach(u => { u.food = 100; u.hp = stat(u).hp; }); return 'やさしい音色で、みんなの空腹と傷がすっかり治った。'; }],
    ['道をふさいでもらう', () => { S.prep += 30; return '入口で大騒ぎして、勇者を足止めしてくれた。準備時間+30秒'; }]] },
];
