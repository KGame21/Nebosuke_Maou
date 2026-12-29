'use strict';
/* 操作・画面の切りかえ・くり返し */
H.say = t => { UI.lines.push(t); if (UI.lines.length > 4) UI.lines.shift(); if (UI.lineT > 1.2) UI.lineT = 1.2; };
H.sfx = k => Snd.play(k);
let toastT = 0; H.toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 2600); };
/* ---------- 画面の向きと大きさ：いつも横長 ---------- */
let rot = false;
function layout() {
  const w = innerWidth, h = innerHeight, a = $('app'); rot = h > w && (matchMedia('(pointer:coarse)').matches || w < 700); a.classList.toggle('rot', rot); a.style.width = (rot ? h : w) + 'px'; a.style.height = (rot ? w : h) + 'px'; if (rot) a.style.transform = `translateX(${w}px) rotate(90deg)`; else a.style.transform = '';
  const sm = (rot ? w : h) < 560 || (rot ? h : w) < 1000; UI.small = sm; a.classList.toggle('sm', sm); UI.html = {}; resize(); if (S && !$('game').hidden) { drawTop(); drawPanel(); }
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 200));
/* 対応しているスマホでは、全画面にして向きも横に固定する */
async function goFull() { try { await document.documentElement.requestFullscreen(); } catch (e) { return; } try { await screen.orientation.lock('landscape'); } catch (e) { } }
/* ---------- 助手ピコット ---------- */
const TUT = [
  ['「掘る」で通路のとなりの土を押すか、なぞってみよう！ 緑のつぶが多い土ほど養分がたっぷり。', () => S.tiles.filter(t => t.t === T.FLOOR).length >= 28, 'dig'],
  ['「寝床」で、魔王さまを通路の奥へ。入口から遠いほど安全！ 足あとは、勇者が通りそうな道だよ。', () => S.maou.y !== 6 || S.maou.x !== ENT.x || S.phase === 'raid', 'throne'],
  ['「魔物」で手持ちの子を選んで、通路を押そう。足あとの上がおすすめ。', () => S.stock.length < 2, 'place'],
  ['「作る」で、足あとの上にトゲ床や捕獲おりを。捕まえるには牢屋もいるよ。', () => S.tiles.some(t => t.fac), 'build'],
  ['準備ができたら、上の「迎えうつ」。待っていても、時間になれば勇者が来るよ。', () => S.phase === 'raid' || S.wave > 0, ''],
];
const ADVICE = [
  [() => Object.keys(S.relic).some(k => !relic(k)), 'まだ飾っていない家宝があるよ。「作る」の「家宝」から、寝床の部屋に置くと効くよ。'], [() => sealed() && S.phase === 'prep', '寝床への道がつながっていないよ。このままだと、勇者が最短で掘って来ちゃう！'], [() => jarN() > 5, 'つぼに水や溶岩がたまってるね。「直す」から、好きな通路に流せるよ。'],
  [() => S.caps.length && !S.caps.some(c => c.mp > 0), '牢屋の捕虜は、もう魔力がからっぽ。洗脳するか、逃がして場所を空けよう。'], [() => fieldMons().length < 4 && S.stock.length > 2, '手持ちの魔物がひまそう。「魔物」で通路に出してあげて。'], [() => S.tiles.some(t => t.fac && t.fac.broken) && S.phase === 'prep', 'こわれた施設があるよ。「直す」の「全部直す」なら、ひと押しで元どおり！'],
  [() => S.mana >= 10 && Object.keys(S.skills).length < 24, '魔力がたまってきたね。「能力」で魔王さまを育てよう。'], [() => S.stock.length >= 100, '手持ちがいっぱいになりそう。配置するか、融合に使おう。'], [() => S.caps.length === 0 && prisonRoom() === 0 && S.wave > 0, '捕獲おりと牢屋をそろえると、魔力を集められるよ。'],
  [() => S.dig >= digMax() - 1 && S.phase === 'prep', '掘る力が満タン。掘らないともったいないよ！'], [() => hasAltar() && S.stock.length > 3, '祭壇があるね。違う種類の魔物を融合すると、新種が生まれるかも。'], [() => fieldMons().some(u => u.food < 15), 'おなかをすかせた子がいるよ。獲物になる苔や茸をふやすか、「見る」で栄養をあげて。'], [() => S.heat >= 2, '早く倒しすぎて、うわさが広まってるみたい。つぎの勇者は手ごわいよ。'], [() => fieldMons().length > 30, '魔物が多いね。「魔物」の「種類」で、まとめて手持ちに戻したり、繁殖を止めたりできるよ。'], [() => S.tiles.some(t => t.fac && t.fac.hp < facMax(t.fac.k)) && has('cap2') && !thralls().some(u => u.role === 'care'), '罠が傷んできたね。洗脳した勇者をお世話係にすると、少しずつ直してくれるよ。'], [() => S.wave >= 3 && !Prof.me, '「挑む」から、魔王さまの夢の中へ。自分のダンジョンに勇者として挑戦できるよ！'], [() => true, '長い通路や分かれ道は、それだけで立派な守りになるよ。'], [() => true, '気に入った子は「お気に入り」にすると、ほかの魔物に食べられないよ。'],
];
function guideTick(dt) {
  UI.lineT -= dt; if (UI.lineT > 0) return; let t = UI.lines.shift(), hold = 4; const go = S.dive ? null : goalNow(); UI.set('goal', go ? `<small>おねがい</small> ${go.t} <b>${go.v}/${go.n}</b>` : '');
  if (!t && !S.dive && S.mode === 'A' && S.ch === 0 && S.tut < TUT.length) { while (S.tut < TUT.length && TUT[S.tut][1]()) S.tut++; if (S.tut < TUT.length) { t = TUT[S.tut][0]; hold = 1; } }
  if (!t && !S.dive && UI.lineT < -9) { const a = pick(ADVICE); if (a[0]()) t = a[1]; } if (t) { UI.set('guideTx', esc(t)); UI.lineT = hold; $('guide').classList.remove('off'); } else if (UI.lineT < -1.5) $('guide').classList.add('off');
}
function err(e) { if (e && e !== 'x') { UI.set('guideTx', esc(e)); UI.lineT = 3; $('guide').classList.remove('off'); H.sfx('ui'); } }
/* ---------- モーダル ---------- */
function openBox(html, wide) { UI.modal = true; $('modal').hidden = false; $('box').className = wide ? 'wide' : ''; $('box').innerHTML = html; $('box').scrollTop = 0; const b = $('box').querySelector('.main') || $('box').querySelector('button'); if (b) b.focus({ preventScroll: true }); }
function closeBox() { UI.modal = false; $('modal').hidden = true; $('box').innerHTML = ''; }
const closeB = (t = '閉じる') => btn('close', '', t, 'main');
function codex(tab = 'mon', page = 0) {
  const cell = (ok, spr, n, d) => `<div class="cell">${spriteImg(spr, UI.small ? 40 : 64, '', ok ? '' : 'unk')}<span>${ok ? n : '？？？'}<small>${d}</small></span></div>`, T2 = { mon: '魔物', recipe: '融合', hero: '勇者', demon: '悪魔', ach: '実績', look: '寝間着' }; let l = [];
  if (tab === 'mon') l = Object.keys(SPECIES).map(k => cell(Prof.mon[k], k, SPECIES[k].n, Prof.mon[k] ? SPECIES[k].d + (SPECIES[k].evo ? `(Lv${SPECIES[k].evoLv}で進化)` : '') : LINE[k] ? '進化で出会える' : BASE_BIRTH.includes(k) ? '土から生まれる' : '融合で出会える'));
  if (tab === 'recipe') l = RECIPES.map(r => cell(Prof.recipe[r[2]], r[2], SPECIES[r[2]].n, Prof.recipe[r[2]] ? `${SPECIES[r[0]].n} ＋ ${SPECIES[r[1]].n}` : 'ヒント：' + r[3]));
  if (tab === 'hero') l = Object.keys(HEROES).map(k => cell(Prof.hero[k], heroSpr(k, k.length % 2 ? 'f' : 'm'), HEROES[k].n, Prof.hero[k] ? HEROES[k].d : 'まだ見ていない'));
  if (tab === 'demon') l = Object.keys(DEMONS).map(k => cell(Prof.demon[k], k, DEMONS[k].n, Prof.demon[k] ? DEMONS[k].d : 'まだ呼んでいない'));
  if (tab === 'ach') l = Object.keys(ACHS).map(k => { const a = ACHS[k], ok = Prof.ach[k]; return `<div class="cell"><span style="flex:1">${ok ? a.n : '未達成'}<small>${a.d}${a.look ? `(${MAOU_LOOKS[a.look].n})` : ''}</small></span>${ok ? btn('title', k, Prof.title === k ? '称号中' : '称号に', Prof.title === k ? 'on' : '') : ''}</div>`; });
  if (tab === 'look') l = Object.keys(MAOU_LOOKS).map(k => { const ok = k === 'std' || Object.keys(ACHS).some(a => ACHS[a].look === k && Prof.ach[a]); return `<div class="cell">${spriteImg('maou_sleep', UI.small ? 40 : 56, k, ok ? '' : 'unk')}<span style="flex:1">${ok ? MAOU_LOOKS[k].n : '？？？'}<small>${ok ? '' : '実績のごほうび'}</small></span>${ok ? btn('lookset', k, Prof.look === k ? '着用中' : '着る', Prof.look === k ? 'on' : '') : ''}</div>`; });
  const per = UI.small ? 9 : 12, n = Math.ceil(l.length / per); page = clamp(page, 0, n - 1); UI.cx = [tab, page];
  openBox(`<div class="row">${Object.keys(T2).map(k => btn('codex', k, T2[k], tab === k ? 'on' : '')).join('')}</div><div class="grid">${l.slice(page * per, page * per + per).join('')}</div><div class="foot">${n > 1 ? btn('cxpage', -1, '前へ', '', page === 0) + btn('cxpage', 1, `次へ(${page + 1}/${n})`, '', page === n - 1) : ''}${closeB()}</div>`, true);
}
const HELP = [
  ['基本', '<p>地底を掘って魔物を育て、勇者パーティから、昼寝中の魔王ネムルを守ります。</p><p>掘る力：時間で戻る。土を掘るのに使う。<br>養分：土と、倒した勇者から。魔物を生み、施設を作る。<br>魔力：捕まえた勇者から吸い取る。能力と悪魔に使う。</p>'],
  ['操作', '<p>スマホ：1本指で操作、2本指で移動と拡大。「見る」のときは1本指でも動かせます。</p><p>パソコン：左クリックで操作、右ドラッグで移動、ホイールで拡大。右クリックで「見る」。1〜9と0で道具、Qで前の道具、スペースで一時停止。</p><p>右下のボタンで拡大・縮小・全体表示。拡大中は、右上の小さな地図を押すとそこへ動きます。</p>'],
  ['勇者', '<p>倒すと養分に。捕獲おりかアミグモの網で捕まえ、牢屋に空きがあれば魔力になります。弱らせるほど捕まえやすくなります。</p><p>準備中の足あとは、勇者が通りそうな道。性格によって寄り道もします。寝床への道をふさぐと、勇者は罠や寄り道を無視して最短の道を掘って来ます。強化した壁なら時間をかせげます。工兵のいる隊は、道があっても近道を掘ります。</p><p>早く撃退するほど評判が広まり、つぎの勇者のレベルが上がります。手こずると少し下がります。</p>'],
  ['魔物', '<p>増えるのは、食べたあとだけ。虫と牙の魔物は、ほかの魔物を2回食べると、苔や茸は土の養分を3回食べると子を産みます。こみ合った場所や満腹のエサ場の近くでは増えにくくなります。</p><p>「魔物」ボタンに、手持ち・生む・種類・融合・洗脳がまとまっています。「種類」では、種類ごとにまとめて手持ちへ戻す、配置、繁殖の停止ができます。お気に入りは食べられません。</p>'],
  ['洗脳と夢', '<p>洗脳：牢屋の勇者を味方にします。「戦わせる」と襲撃で戦い、「お世話係」は、こわれた罠や施設、傷んだ罠を時間をかけて無料で直し、魔王の世話もします。</p><p>挑む：魔王の夢の中で、あなたの分身と仲間4人が、自分のダンジョンの写しに挑みます。通路を押すと進み、戦いは自動。魔物を倒すと金貨と経験値が手に入り、道具屋や酒場で使えます。倒れても同じレベルのまま、何度でも挑めます。</p>'],
  ['直す', '<p>こわされた施設は「直す」で片付けるか、作り直します。勇者に掘られた穴も、元の壁に埋め戻せます。「全部直す」なら、ひと押しです。</p><p>「撤去」は、置いた施設・罠・強化した壁を取りのぞき、養分を半分戻します。巣・エサ場などは置ける数に上限があります。</p><p>通路を埋めたり、水や溶岩をくんで流すこともできます。</p>'],
  ['融合と飾り', '<p>融合：レベル2以上の2匹を1匹に合わせます。組み合わせしだいで新種に。ダンジョンにいる魔物もそのまま選べます。</p><p>飾り：寝床から3マス以内の通路に置けます。家宝は、飾っている間だけ効きます。寝床を動かすと、外れた飾りは片付きます。</p>'],
  ['困ったら', '<p>魔物が4匹より少なくなると、「魔物」でコケダマを無料で呼べます。土の養分と掘る力は自然に戻り、がれきの片付けも無料です。</p><p>負けても準備からやり直せます。負けるたびに養分が増え、勇者は少し弱くなります。</p>'],
];
function help(i = 0) { i = +i; openBox(`<div class="row">${HELP.map((h, j) => btn('help', j, h[0], i === j ? 'on' : '')).join('')}</div><div style="min-height:10em;margin-top:8px">${HELP[i][1]}</div><div class="foot">${closeB()}</div>`); }
function menu() { openBox(`<h2>メニュー</h2><div class="acts" style="margin:8px 0">${btn('codex', 'mon', '図鑑と実績')}${btn('help', 0, 'あそびかた')}${btn('dive', '', '自分のダンジョンに挑む', 'w', S.phase !== 'prep')}${btn('retry', '', 'この襲撃の準備からやり直す')}${btn('home', '', 'タイトルへ')}${btn('full', '', '全画面にする')}${btn('bgm', '', Prof.bgm ? '曲：あり' : '曲：なし')}</div><label>音量 <input type="range" id="vol" min="0" max="1" step=".05" value="${Prof.vol}"></label><p class="note">自動セーブは、襲撃の準備が始まるたびに行われます。準備中に画面を離れたときも保存します。</p><div class="foot">${closeB('ゲームに戻る')}</div>`); $('vol').oninput = e => { Prof.vol = +e.target.value; Snd.setVol(Prof.vol); saveProf(); }; }
function nameBox(u) { openBox(`<h2>名前をつける</h2><p><input type="text" id="nm" maxlength="8" value="${esc(u.name)}" aria-label="名前"></p><div class="row">${btn('close', '', 'やめる')}<button id="nmok" class="main">決める</button></div>`); $('nm').focus(); const ok = () => { u.name = $('nm').value.trim(); closeBox(); }; $('nmok').onclick = ok; $('nm').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) ok(); }; }
H.event = () => { if (S.dive) return; const e = pick(EVENTS); H.sfx('birth'); UI.ev = e; openBox(`<h2>${e.n}</h2><div class="event">${spriteImg(e.spr, UI.small ? 80 : 128)}<p>${e.t}</p></div><div class="foot">${e.o.map((o, i) => btn('evopt', i, o[0])).join('')}</div>`); };
/* ---------- 襲撃の結果とごほうび ---------- */
H.raidEnd = r => {
  if (S.mode !== 'A' && S.wave > Prof.best) { Prof.best = S.wave; saveProf(); } H.say('撃退成功！ さあ、ダンジョンの手入れの時間だよ。'); if (S.mode === 'A' && S.wave >= CHAPTERS[S.ch].waves) return;
  UI.res = r; UI.gifts = rollGifts(); if (r.legend) S.won = 1; showResult();
};
function showResult() {
  const r = UI.res, n = rubbles().length, h = holes().length, c = repairCost('both');
  openBox(`<h2>${r.legend ? '伝説を退けた！' : '襲撃を退けた！'}</h2><div class="sum"><span>倒した ${r.kill}人</span><span>捕獲 ${r.cap}人</span><span>逃げた ${r.esc}人</span><span style="color:var(--mana)">魔力+${r.gain}</span></div><p class="note">撃退時間 ${r.sec}秒：${r.heat > 0 ? `早い！ 評判が広まり、つぎの勇者は <span style="color:var(--red)">Lv+${Math.round(r.heat * 10) / 10}</span>` : r.heat < 0 ? '長引いたので、評判が落ち着いた' : '評判は変わらず'}</p>${n + h ? `<div class="card row" style="align-items:center;margin-top:8px"><span style="flex:1">こわれた施設 ${n}　掘られた穴 ${h}</span>${btn('fixres', '', `全部直す(養分${c})`, '', S.nut < 1)}</div>` : ''}<h3 style="margin:8px 0 5px">ごほうびを1つ選ぶ</h3><div class="gift">${UI.gifts.map((g, i) => btn('gift', i, `${spriteImg(g.spr, UI.small ? 32 : 48)}<span>${g.n}</span><small>${g.d()}</small>`)).join('')}</div>`);
}
H.over = () => { H.sfx('down'); openBox(`<h2>魔王が地上へ連れ去られた…</h2><div class="event">${spriteImg('maou_sleep', UI.small ? 88 : 136, Prof.look)}<p>まぶしい…。ネムルは日なたで二度寝を始めた。<br>襲撃の準備から、何度でもやり直せます。</p></div><div class="foot">${btn('retry', '', '襲撃の準備からやり直す', 'main')}${btn('home', '', 'タイトルへ')}</div>`); };
H.chapterClear = () => {
  const last = S.ch >= CHAPTERS.length - 1; if (last) { Prof.clear = 1; gotAch('clear'); saveProf(); store.del(saveSlot('A')); }
  openBox(last ? `<h2>おやすみ、魔王さま</h2><div class="event">${spriteImg('maou_sleep', UI.small ? 88 : 136, Prof.look)}<p>伝説の夜が明けた。地上へ続く入口に、だれかが札をかけた。「ただいま昼寝中。起こさないでください」<br>ネムルは、今度こそ深い眠りについた。</p></div><p>エンドレスモードでは、どこまでも広がる地底で腕だめしができます。</p><div class="foot">${btn('home', '', 'タイトルへ', 'main')}</div>` : `<h2>${CHAPTERS[S.ch].n}　クリア！</h2><p>${CHAPTERS[S.ch + 1].story}</p><p class="note">強い順(お気に入り優先)に16匹までと、能力・魔力・養分の一部を次へ持っていきます。</p><div class="foot">${btn('next', '', '次の章へ', 'main')}</div>`);
};
/* ---------- コマンド戦闘の画面 ---------- */
H.battle = pid => { if (UI.battle || S.dive) return; UI.battle = Battle.start(pid); UI.target = 0; UI.bt = 0; Snd.play('raid'); drawBattle(); };
function drawBattle() {
  const b = UI.battle, m = S.maou, C = (c, n, d) => btn('cmd', c, `${n}<small>${d}</small>`, '', !Battle.can(b, c)); UI.target = Math.min(UI.target, Math.max(0, b.foes.length - 1));
  $('modal').hidden = false; $('box').className = 'wide'; $('box').innerHTML = `<div class="bt"><div><canvas id="btCv" width="960" height="384"></canvas><div id="btLog">${b.log.slice(-6).map(esc).join('<br>')}</div></div><div><p>ネムル　HP ${Math.ceil(m.hp)}/${maouMax()}　MP ${m.mp}/${maouMp()}</p>${b.over ? `<div class="foot">${btn('btend', '', b.over === 'win' ? 'ダンジョンに戻る' : '奪い返しに行く', 'main')}</div>` : `<div class="cmds">${b.foes.map((f, i) => btn('target', i, `${esc(f.name)}<small>${HEROES[f.sp].n} HP${Math.ceil(f.hp)}</small>`, i === UI.target ? 'on' : '')).join('')}</div><h3 style="margin-top:6px">どうする？</h3><div class="cmds">${C('atk', 'まくら投げ', '選んだ相手')}${C('scare', 'すごむ', 'MP2 動きを止める')}${C('guard', 'ふとんにもぐる', '守り・MP回復')}${C('help', '手下を呼ぶ', Battle.helpers().length ? `近くの${Battle.helpers().length}匹` : '近くにいない')}${has('maou2') ? C('ball', 'くらやみ玉', 'MP4 全体攻撃') : ''}${has('maou3') ? C('drain', 'いのち吸い', 'MP5 回復攻撃') : ''}</div>`}</div></div>`;
  const f = $('box').querySelector(b.over ? '[data-a=btend]' : '[data-a=cmd]:not(:disabled)'); if (f) f.focus({ preventScroll: true });
}
function renderBattle(dt) {
  const c = $('btCv'); if (!c) return; UI.bt += dt; const g = c.getContext('2d'), b = UI.battle, t = UI.bt; g.setTransform(3, 0, 0, 3, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#241b28'; g.fillRect(0, 0, 320, 128);
  for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? '#2e2331' : '#3a2c3a'; g.fillRect(Math.floor(hash(i, 1, 1) * 320), Math.floor(hash(i, 2, 2) * 80), 5, 3); } g.fillStyle = '#4a3840'; g.fillRect(0, 88, 320, 40); g.fillStyle = '#5a444a'; for (let i = 0; i < 24; i++) g.fillRect(Math.floor(hash(i, 5, 1) * 320), 90 + Math.floor(hash(i, 6, 1) * 36), 6, 1);
  const num = (id, x, y) => (b.anim || []).filter(a => a.id === id).forEach((a, i) => { const p = t * 1.2 - i * .25; if (p > 0 && p < 1) { g.globalAlpha = 1 - p * .7; g.fillStyle = '#f8ecc8'; g.font = '12px monospace'; g.textAlign = 'center'; g.fillText(a.v, x + i * 9, y - p * 12); g.globalAlpha = 1; } });
  g.fillStyle = '#5a3c50'; g.fillRect(212, 100, 82, 16); g.fillStyle = '#8a5c70'; g.fillRect(212, 100, 82, 4); g.fillStyle = '#e8dcc4'; g.fillRect(272, 92, 20, 12);
  const low = S.maou.hp <= 0; put(g, low ? 'maou_sleep' : b.over ? 'maou' : 'maou_wake', 208, 26 + Math.sin(t * 2), 88, 88, Prof.look); num('maou', 252, 44);
  Battle.helpers().forEach((h, i) => put(g, unitSpr(h), 172 - (i % 2) * 8, 46 + i * 24, 34));
  b.foes.forEach((f, i) => { const x = 18 + i * 40, y = 52 + (i % 2) * 20, s = 56; put(g, unitSpr(f), x - 6, y + 46 - s + Math.sin(t * 2.4 + i), s); g.fillStyle = '#150f19'; g.fillRect(x + 6, y + 47, 32, 4); g.fillStyle = '#e07a5c'; g.fillRect(x + 7, y + 48, 30 * clamp(f.hp / stat(f).hp, 0, 1), 2); if (i === UI.target && !b.over) { g.fillStyle = '#e8b84c'; g.fillRect(x + 18, y - 8, 8, 3); g.fillRect(x + 20, y - 5, 4, 3); } num(f.id, x + 22, y - 4); });
}
/* ---------- タイトル ---------- */
function showTitle() {
  if (S && S.phase === 'prep' && !$('game').hidden) H.save(); closeBox(); UI.battle = null; $('game').hidden = true; $('title').hidden = false; const lab = (m, s) => m === 'A' ? `${s.ch + 1}章 襲撃${s.wave + 1}` : `襲撃${s.wave + 1}回目`;
  const row = (m, n, d) => { const sv = loadSave(m); return `<div class="card mode"><div><h3>${n}</h3><small>${d}</small></div><div class="row">${sv ? btn('cont', m, `つづき(${lab(m, sv)})`, 'main') : ''}${btn('new', m, sv ? 'はじめから' : 'はじめる', sv ? '' : 'main')}</div></div>`; };
  $('titleMenu').innerHTML = row('A', 'ストーリーモード', '全5章。最後に伝説の勇者と決戦。はじめての人はこちら。') + row('B', 'エンドレスモード', '広い地底でどこまでも。撃退を重ねると、さらに土地が広がる。') + (loadSave('E') ? `<div class="card row">${btn('cont', 'E', `前の版のエンドレスのつづき(${lab('E', loadSave('E'))})`)}</div>` : '') + `<div class="row">${Object.keys(DIFFS).map(k => btn('diff', k, DIFFS[k].n, UI.diff === k ? 'on' : '')).join('')}</div><div class="row">${btn('codex', 'mon', '図鑑と実績')}${btn('help', 0, 'あそびかた')}${btn('dive', '', '分身で挑む', '', !['A', 'B', 'E'].some(loadSave))}${btn('full', '', '全画面')}</div><small>難しさは「はじめる」ときに決まります。${Prof.best ? `最高記録 ${Prof.best}回撃退` : ''}</small>`;
  const g = $('titleCv').getContext('2d'); g.setTransform(4, 0, 0, 4, 0, 0); g.imageSmoothingEnabled = false; paintSky(g, 256, 56, 'day', 128); g.fillStyle = '#48332f'; g.fillRect(0, 56, 256, 88); for (let i = 0; i < 380; i++) { g.fillStyle = ['#5a4038', '#3c2a2a', '#6e5044', '#8fb04c'][i % 9 ? i % 3 : 3]; g.fillRect(Math.floor(hash(i, 3, 1) * 256), 57 + Math.floor(hash(i, 7, 5) * 86), 3, 2); }
  g.fillStyle = '#2a2029'; g.fillRect(8, 82, 240, 52); g.fillRect(118, 56, 20, 30); [['densetsu_f', 116, 24], ['kuro_f', 142, 25], ['kakuto_f', 164, 26], ['yari_f', 186, 24], ['utahime_f', 210, 26]].forEach(([k, x, y]) => put(g, k, x, y, 32));
  put(g, 'kokuryu', 176, 76, 58); put(g, 'maou_sleep', 16, 78, 54, 54, Prof.look); [['pico', 66, 84, 22], ['kinoko', 82, 106, 26], ['hana2', 102, 82, 30], ['ookami2', 122, 98, 36], ['koke', 154, 112, 20], ['hitodama', 158, 84, 22], ['honekko', 226, 106, 26]].forEach(([k, x, y, w]) => put(g, k, x, y, w));
}
function enter() { UI.sel = null; UI.br = []; UI.page = {}; UI.battle = null; UI.lines = []; UI.lineT = 0; UI.html = {}; UI.tool = 'dig'; UI.paused = false; $('game').classList.toggle('dive', !!S.dive); UI.hover = null; FX.length = 0; closeBox(); $('title').hidden = true; $('game').hidden = false; $('guideImg').innerHTML = spriteImg('pico', UI.small ? 32 : 40); $('guideTx').textContent = ''; cam.fresh = 1; layout(); }
/* ---------- ボタン ---------- */
const roleSay = (u, v) => { setRole(u, v); H.say(v === 'care' ? `${u.name}はお世話係になったよ。こわれた所を、少しずつ直してくれる！` : `${u.name}は、襲撃で戦うよ。`); };
const wayTiles = () => { const r = heroRoute().filter(p => isFloor(p.x, p.y) && p.y > 3), l = r.slice(Math.floor(r.length * .3)); return l.length ? l : [{ x: S.maou.x, y: S.maou.y }]; };
const ACT = {
  tool: v => { if (v !== UI.tool) UI.prev = UI.tool; UI.tool = v; UI.sel = null; UI.hover = null; }, speed: () => { UI.speed = UI.speed % 3 + 1; UI.paused = false; }, pause: () => { UI.paused = !UI.paused; }, raid: () => startRaid(true), menu, close: closeBox, help, codex: v => codex(v), cxpage: v => codex(UI.cx[0], UI.cx[1] + +v), full: () => { if (document.fullscreenElement) document.exitFullscreen(); else goFull(); },
  page: v => { const [k, d] = v.split(':'); UI.page[k] = (UI.page[k] || 0) + +d; }, unsel: () => { UI.sel = null; }, mtab: v => { if (v === 'breed') ACT.tool('breed'); else { if (UI.tool !== 'place') ACT.tool('place'); UI.placeTab = v; } }, gosk: v => { ACT.tool('skill'); UI.skill = v; }, thr: v => { UI.thr = +v; }, role: v => { const u = thralls().find(u => u.id === UI.thr); if (u) roleSay(u, v); }, role1: v => roleSay(UI.sel.unit, v),
  threcall: () => { const u = thralls().find(u => u.id === UI.thr); if (u) err(recall(u)); }, thput: () => { const p = pick(wayTiles()); err(placeStock(UI.thr, p.x, p.y)); },
  dive: openDive, dtab: v => { DUI.tab = v; DUI.bye = 0; diveBox(); }, ddepth: v => { DUI.depth = +v; diveBox(); }, dsel: v => { DUI.sel = +v; DUI.tab = 'mate'; DUI.bye = 0; diveBox(); }, dsex: v => { DUI.sex = v; diveNew(); }, dpers: v => { DUI.pers = v; diveNew(); }, dmake: () => { Dive.create($('dn').value.trim() || '分身', DUI.sex, DUI.pers); DUI.tab = 'go'; diveBox(); },
  dteam: v => { const t = Prof.me.team; v = +v; Prof.me.team = t.includes(v) ? t.filter(i => i !== v) : t.concat(v).slice(0, 4); saveProf(); diveBox(); }, dbye: v => { v = +v; if (DUI.bye !== v) { DUI.bye = v; return diveBox(); } const m = Prof.me; m.roster = m.roster.filter(r => r.id !== v); m.team = m.team.filter(i => i !== v); DUI.sel = DUI.bye = 0; saveProf(); diveBox(); },
  dhire: v => { const m = Prof.me, r = m.cand[+v], c = Dive.hireCost(r); if (m.gold < c) return; m.gold -= c; m.cand.splice(+v, 1); m.roster.push(r); if (m.team.length < 4) m.team.push(r.id); saveProf(); diveBox(); }, dbuy: v => { const m = Prof.me; if (v === 'herb') { m.gold -= Dive.HERB; m.herb++; } else { m.gold -= Dive.gearCost(m.gear[v]); m.gear[v]++; } H.sfx('build'); saveProf(); diveBox(); },
  dgo: () => { let from = 'game'; if ($('game').hidden) { const s = ['A', 'B', 'E'].map(loadSave).filter(Boolean).sort((a, b) => (b.at || 0) - (a.at || 0))[0]; if (!s) return; applyState(s); from = 'title'; if (matchMedia('(pointer:coarse)').matches) goFull(); } else H.save(); Dive.start(DUI.depth, from); DUI.quit = 0; enter(); H.say('ここは夢の中。通路を押すか、おまかせで奥へ！'); }, dauto: () => { S.dive.auto = S.dive.auto ? 0 : 1; Dive.dest = null; S.parties[0].auto = null; }, dburst: () => err(Dive.burst()), dherb: () => err(Dive.herb()), dcam: () => { const u = heroes()[0]; if (u) camTo(u.x, u.y); }, dquit: () => { if (!DUI.quit) { DUI.quit = 1; return; } Dive.end('quit'); },
  dhome: () => { const t = Dive.from; Dive.exit(); if (t === 'title') { S = null; showTitle(); } else enter(); }, dagain: () => { const t = Dive.from; Dive.exit(); if (t === 'title') { S = null; showTitle(); } else enter(); diveBox(); }, bsel: v => { UI.birth = v; }, sksel: v => { UI.skill = v; }, cap: v => { UI.cap = +v; }, trump: v => { UI.trump = v; }, diff: v => { UI.diff = v; showTitle(); },
  factab: v => { UI.facTab = v; }, kind: v => { UI.kind = v; }, kall: v => { const r = recallKind(UI.kind, +v); err(typeof r === 'number' ? `${SPECIES[UI.kind].n}を${r}匹、手持ちに戻したよ` : r); }, kput: () => { const r = placeKind(UI.kind, wayTiles()); err(typeof r === 'number' ? `${SPECIES[UI.kind].n}を${r}匹、勇者の通り道に配置したよ` : r); },
  kbreed: () => { if (S.nobreed[UI.kind]) delete S.nobreed[UI.kind]; else S.nobreed[UI.kind] = 1; }, kfav: () => { const a = ofKind(S.units.concat(S.stock), UI.kind), on = a.every(u => u.fav) ? 0 : 1; a.forEach(u => { u.fav = on; }); },
  go: v => { const [t, f] = v.split(':'); ACT.tool(t); if (t === 'repair') UI.fix = f; else if (t === 'place') UI.placeTab = f; else if (f) { UI.fac = f; UI.facTab = FAC[f].g; } },
  move: () => { const u = UI.sel.unit, e = recall(u); if (e) return err(e); ACT.tool('place'); UI.placeTab = 'stock'; UI.stockSel = u.id; UI.page.stock = Math.floor(sortStock().indexOf(u) / (UI.small ? 10 : 15)); err('新しい場所を押してね'); }, tobreed: v => { ACT.tool('breed'); UI.br = UI.br.filter(i => i !== +v).concat(+v).slice(-2); },
  placeall: () => { const l = wayTiles(); let n = 0, e = ''; for (const u of S.stock.slice()) { const p = pick(l); e = placeStock(u.id, p.x, p.y); if (!e) n++; } err(n ? `${n}匹を、勇者の通り道に配置したよ！` : e); },
  auto: () => { const l = S.stock.concat(S.phase === 'raid' ? [] : S.units).filter(u => u.kind === 'mon' && u.lv >= 2 && !u.fav && !u.name); let best = null, bs = -1; for (const r of RECIPES) { const f = k => l.filter(u => rootSp(u.sp) === k).sort((a, b) => b.lv - a.lv)[0], a = f(r[0]), b = f(r[1]); if (!a || !b) continue; const s = (Prof.recipe[r[2]] ? 0 : 1000) + stat({ kind: 'mon', side: 'm', sp: r[2], lv: 1 }).hp; if (s > bs) { bs = s; best = [a.id, b.id]; } } if (best) UI.br = best; else err('いまは、新種になる組み合わせがないみたい'); },
  stock: v => { UI.stockSel = +v; }, free: () => err(freeBirth()), birth: v => { const e = birth(v); if (e) err(e); else UI.stockSel = S.stock[S.stock.length - 1].id; }, fac: v => { UI.fac = v; }, learn: v => err(learn(v)), wash: v => { const [i, role] = v.split(':'), c = S.caps[+i], e = wash(+i, role); if (e) return err(e); H.say(role === 'care' ? `${c.name}がお世話係になったよ。傷んだ罠を見つけたら直してくれる！` : `${c.name}が仲間になったよ。「魔物」の手持ちから配置してね。`); }, release: v => { const c = S.caps.splice(+v, 1)[0]; if (c) H.say(`${c.name}は、首をかしげながら帰っていった。`); },
  fix: v => { UI.fix = v; }, all: v => { const n = repairAll(v); if (n < 0) return err('襲撃が終わってから直そう'); const left = v === 'rubble' ? 0 : rubbles().length + holes().length; err(n ? `${n}か所を直したよ！${left ? ` あと${left}か所は、養分がたまったら。` : ''}` : '養分が足りないか、設置数の上限みたい'); }, fixres: () => { repairAll('both'); showResult(); },
  gift: v => { const g = UI.gifts[+v]; g.f(); H.sfx('evo'); closeBox(); H.save(); if (g.relic) { ACT.go('build:r_' + g.relic); err('家宝は、寝床の部屋(色のついた場所)に飾ると効くよ！'); } },
  brsel: v => { v = +v; UI.br = UI.br.includes(v) ? UI.br.filter(i => i !== v) : UI.br.concat(v).slice(-2); }, breed: () => { const [a, b] = UI.br.map(findMon), out = [a, b].some(u => S.units.includes(u)), r = breed(a, b); if (r.err) return err(r.err); UI.br = []; openBox(`<h2>${r.recipe >= 0 ? '新種の誕生！' : '子どもが生まれた'}</h2><div class="event">${spriteImg(r.u.sp, UI.small ? 96 : 128)}<p>${SPECIES[r.u.sp].n}<br>${unitSub(r.u)}<br>${SPECIES[r.u.sp].d}</p></div><div class="foot">${btn('close', '', '続けて融合')}${out ? closeB('よろしくね') : btn('putnew', r.u.id, 'すぐに配置', 'main')}</div>`); }, putnew: v => { closeBox(); ACT.tool('place'); UI.placeTab = 'stock'; UI.stockSel = +v; },
  feed: () => err(feed(UI.sel.unit)), fav: () => { const u = UI.sel.unit; u.fav = u.fav ? 0 : 1; }, rename: () => nameBox(UI.sel.unit), recall: () => { const e = recall(UI.sel.unit); if (e) err(e); else UI.sel = null; }, feedstock: () => err(feed(S.stock.find(u => u.id === UI.stockSel))), renamestock: () => nameBox(S.stock.find(u => u.id === UI.stockSel)),
  rebuild: () => err(rebuild(UI.sel.x, UI.sel.y)), clearfac: () => err(clearFac(UI.sel.x, UI.sel.y)), title: v => { Prof.title = v; saveProf(); codex(...UI.cx); }, lookset: v => { Prof.look = v; saveProf(); codex(...UI.cx); }, bgm: () => { Prof.bgm = Snd.bgmOn = !Prof.bgm; saveProf(); menu(); },
  evopt: v => { const r = UI.ev.o[+v][1](); H.sfx('place'); openBox(`<h2>${UI.ev.n}</h2><p>${esc(r)}</p><div class="foot">${closeB('わかった')}</div>`); },
  target: v => { UI.target = +v; drawBattle(); }, cmd: v => { const b = UI.battle; if (!b || b.over || !Battle.can(b, v)) return; Battle.turnGo(b, v, UI.target); UI.bt = 0; Snd.play('hit'); drawBattle(); }, btend: () => { const b = UI.battle; UI.battle = null; closeBox(); Battle.finish(b); },
  next: () => { nextChapter(); enter(); H.say(CHAPTERS[S.ch].story); if (TW > 32) H.say('ここは広いよ。2本指か右ドラッグで動かして、右下のボタンで拡大してね。'); if (Object.keys(S.relic).length) H.say('家宝は持ってきたよ。新しい寝床の部屋に、飾り直してね。'); }, retry: () => { const s = loadSave(S.mode); if (!s) return; retryFrom(s); enter(); H.say('準備からもう一度！ 養分を少しかき集めておいたよ。勇者もくたびれて、すこし弱くなってるみたい。'); }, home: showTitle,
  cont: v => { const s = loadSave(v); if (!s) return; applyState(s); if (matchMedia('(pointer:coarse)').matches) goFull(); enter(); H.say('おかえりなさい！ みんなも待ってたよ。'); },
  new: v => { if (loadSave(v) && UI.sure !== v) { UI.sure = v; openBox(`<h2>はじめから遊びますか？</h2><p>このモードのセーブは上書きされます。図鑑と実績は残ります。</p><div class="foot">${btn('close', '', 'やめる')}${btn('new', v, 'はじめから', 'main')}</div>`); return; } UI.sure = ''; if (matchMedia('(pointer:coarse)').matches) goFull(); newState(v, 0, null, UI.diff); enter(); if (v === 'A') openBox(`<h2>${CHAPTERS[0].n}</h2><div class="event">${spriteImg('maou_sleep', UI.small ? 88 : 136, Prof.look)}<p>${CHAPTERS[0].story}</p></div><p>「案内は、小悪魔のピコットにおまかせ！ 金色の枠のボタンから押してみてね」</p><div class="foot">${closeB('ダンジョンづくりを始める')}</div>`); else H.say('ようこそ、広い地底へ！ 最初から全部の罠と施設が使えるよ。右下のボタンか2本指、右ドラッグで見回してね。'); },
  zoom: v => { if (v === '0') { cam.z = cam.fit; clampCam(); } else zoomAt(v === '1' ? 1.35 : 1 / 1.35, cam.w / 2, cam.h / 2); },
};
document.addEventListener('click', e => { Snd.init(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.dataset.a === 'close') UI.sure = ''; Snd.play('ui'); ACT[b.dataset.a](b.dataset.v); if (S && !$('game').hidden) { drawTop(); drawPanel(); } });
document.addEventListener('pointerdown', () => { UI.down = true; }); addEventListener('pointerup', () => { UI.down = false; }); addEventListener('pointercancel', () => { UI.down = false; });
/* ---------- マップの操作：1本指(左)＝道具、2本指(右ドラッグ)＝移動と拡大 ---------- */
const P = new Map(); let drag = null, pinch = null;
const pos = e => { const r = cv.getBoundingClientRect(); return rot ? { px: e.clientY - r.top, py: r.right - e.clientX } : { px: e.clientX - r.left, py: e.clientY - r.top }; };
const PAINT = () => UI.tool === 'dig' || (UI.tool === 'repair' && UI.fix !== 'fix') || (UI.tool === 'build' && UI.fac === 'wall');
function paint(x, y) { // なぞっている間は、できないマスを黙って飛ばす
  if (UI.tool === 'repair' && UI.fix === 'remove') { if (canRemove(tile(x, y))) removeAt(x, y); } else if (UI.tool === 'dig') { if (!digErr(x, y)) dig(x, y); } else if (UI.tool === 'build') { const t = tile(x, y); if (t && t.t === T.DIRT && !t.rf) reinforce(x, y); } else if (UI.fix === 'scoop') scoop(x, y); else if (UI.fix === 'w' || UI.fix === 'l') { if (isFloor(x, y) && !tile(x, y).fl) pour(x, y, UI.fix); } else if (UI.fix === 'fill') { if (isFloor(x, y) && !tile(x, y).fac) return fillTile(x, y); } else if (isRubble(tile(x, y))) clearFac(x, y); }
function paintTo(a, c) { let { x, y } = a; paint(x, y); while (x !== c.x || y !== c.y) { if (Math.abs(c.x - x) > Math.abs(c.y - y)) x += Math.sign(c.x - x); else y += Math.sign(c.y - y); paint(x, y); } }
const two = () => { const [a, b] = [...P.values()]; return { x: (a.px + b.px) / 2, y: (a.py + b.py) / 2, d: Math.hypot(a.px - b.px, a.py - b.py) || 1 }; };
cv.addEventListener('pointerdown', e => {
  if (!UI.running()) return; Snd.init(); const p = pos(e); P.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (x) { }
  if (P.size === 2) { drag = null; pinch = two(); UI.hover = null; return; } if (P.size > 2) return;
  if (mini.on && !e.button && p.px > mini.x - 4 && p.py < mini.y + mini.h + 4) { drag = { mini: 1 }; camTo((p.px - mini.x) / mini.s - .5, (p.py - mini.y) / mini.s - .5); return; }
  const c = toCell(p.px, p.py); drag = { p, c, pan: !!S.dive || !!e.button || UI.tool === 'look', right: e.button === 2, moved: false, painted: false }; if (!drag.pan) UI.hover = c;
});
cv.addEventListener('pointermove', e => {
  const p = pos(e), c = toCell(p.px, p.py); if (!P.has(e.pointerId)) { UI.hover = e.pointerType === 'mouse' ? c : null; return; } const old = P.get(e.pointerId); P.set(e.pointerId, p);
  if (P.size === 2 && pinch) { const n = two(); cam.x -= (n.x - pinch.x) / cam.z; cam.y -= (n.y - pinch.y) / cam.z; zoomAt(n.d / pinch.d, n.x, n.y); pinch = n; return; } if (!drag) return;
  if (drag.mini) { camTo((p.px - mini.x) / mini.s - .5, (p.py - mini.y) / mini.s - .5); return; }
  if (Math.hypot(p.px - drag.p.px, p.py - drag.p.py) > 7) drag.moved = true;
  if (drag.pan) { if (drag.moved) { cam.x -= (p.px - old.px) / cam.z; cam.y -= (p.py - old.py) / cam.z; clampCam(); } return; }
  if (PAINT() && UI.running() && (c.x !== drag.c.x || c.y !== drag.c.y)) { paintTo(drag.c, c); drag.c = c; drag.painted = true; } UI.hover = c;
});
function endP(e) {
  const had = P.delete(e.pointerId); if (!had) return; if (P.size) { drag = null; if (P.size < 2) pinch = null; return; } pinch = null; const d = drag; drag = null; if (e.pointerType !== 'mouse') UI.hover = null; if (!d || d.mini || e.type === 'pointercancel' || !UI.running()) return;
  const p = pos(e), c = toCell(p.px, p.py); if (p.px < 0 || p.py < 0 || p.px > cam.w || p.py > cam.h) return; if (d.pan) { if (!d.moved && S.dive) { DUI.quit = 0; err(Dive.setDest(c.x, c.y)); } else if (!d.moved) { if (d.right) UI.tool = 'look'; if (UI.tool === 'look') look(c); } } else if (!d.painted) useTool(c); drawTop(); drawPanel();
}
cv.addEventListener('pointerup', endP); cv.addEventListener('pointercancel', endP); cv.addEventListener('pointerleave', () => { if (!P.size) UI.hover = null; }); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.px, p.py); }, { passive: false });
/* 重なっているときは、同じマスを押すたびに次の相手へ */
function look(c) {
  if (!inB(c.x, c.y)) { UI.sel = null; return; } const near = S.units.map(u => [Math.hypot(u.x - c.fx, u.y - c.fy), u]).filter(a => a[0] < .85).sort((a, b) => a[0] - b[0]).map(a => a[1]), l = near.map(u => ({ unit: u, x: c.x, y: c.y })), t = tile(c.x, c.y), g = { x: c.x, y: c.y };
  if (isRubble(t)) l.unshift(g); else l.push(g); const i = UI.sel ? l.findIndex(o => o.unit ? o.unit === UI.sel.unit : !UI.sel.unit && UI.sel.x === o.x && UI.sel.y === o.y) : -1; UI.sel = l[(i + 1) % l.length];
}
const monAt = c => S.units.filter(u => u.kind === 'mon' && Math.hypot(u.x - c.fx, u.y - c.fy) < .9).sort((a, b) => Math.hypot(a.x - c.fx, a.y - c.fy) - Math.hypot(b.x - c.fx, b.y - c.fy))[0];
function useTool(c) {
  const { x, y } = c, k = UI.tool; let e = ''; if (!inB(x, y)) return;
  if (k === 'dig') { const n = S.units.length; e = dig(x, y); if (!e && S.units.length > n && !UI.born) { UI.born = 1; H.say('魔物が生まれたよ！ 土から生まれた子は、その場で暮らし始めるんだ。'); } } else if (k === 'place' && UI.placeTab === 'thrall') { const u = S.units.filter(u => u.kind === 'thrall' && Math.hypot(u.x - c.fx, u.y - c.fy) < 1)[0], w = thralls().find(u => u.id === UI.thr); if (u) UI.thr = u.id; else if (w && S.stock.includes(w)) e = placeStock(w.id, x, y); } else if (k === 'place' && UI.placeTab === 'kind') { const u = monAt(c); if (u) { UI.kind = u.sp; UI.page.kind = 0; const ks = Object.keys(SPECIES).filter(q => S.units.concat(S.stock).some(v => v.kind === 'mon' && v.sp === q)); UI.page.kind = Math.floor(ks.indexOf(u.sp) / (UI.small ? 10 : 15)); } else e = '種類を見たい魔物を押してね'; } else if (k === 'place') { e = S.stock.length ? placeStock(UI.stockSel, x, y) : '手持ちに魔物がいないよ。土を掘るか「生む」で増やそう'; } else if (k === 'build') e = build(UI.fac, x, y); else if (k === 'throne') e = moveMaou(x, y);
  else if (k === 'breed') { const u = monAt(c); if (!u) e = 'マップの魔物を押しても選べるよ'; else if (u.lv < 2) e = 'その子はまだ若いよ(レベル2から)'; else ACT.brsel(u.id); }
  else if (k === 'trump') e = UI.trump === 'flag' ? setFlag(x, y) : summon(UI.trump, x, y);
  else if (k === 'repair') { if (UI.fix === 'remove') e = removeAt(x, y); else if (UI.fix === 'fill') { e = fillTile(x, y); if (e === 'x') e = '埋めたい通路を押してね'; } else if (UI.fix === 'scoop') e = scoop(x, y); else if (UI.fix === 'w' || UI.fix === 'l') e = pour(x, y, UI.fix); else if (!isRubble(tile(x, y))) e = 'がれき(金色の枠)を押してね'; else e = UI.fix === 'fix' ? rebuild(x, y) : clearFac(x, y); } else { UI.tool = 'look'; look(c); }
  err(e);
}
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !UI.running()) return; if (e.code === 'Space') { e.preventDefault(); UI.paused = !UI.paused; drawTop(); } if (S.dive) return; if (e.key === 'q' || e.key === 'Q') { ACT.tool(UI.prev); drawTop(); drawPanel(); } if (!/^\d$/.test(e.key)) return; const t = TOOLS[(+e.key + 9) % 10]; if (t) { ACT.tool(t[0]); drawTop(); drawPanel(); } });
/* スマホで画面を離れたら、止めて保存する */
function leave() { if (!S || $('game').hidden) return; if (S.phase === 'prep') H.save(); UI.paused = true; P.clear(); drag = pinch = null; UI.html.speed = ''; }
document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else if (S && !$('game').hidden) drawTop(); }); addEventListener('pagehide', leave);
/* ---------- くり返し ---------- */
let lastT = 0, uiT = 0;
function loop(t) { requestAnimationFrame(loop); try { frame(t); } catch (e) { console.error(e); } }
function frame(t) {
  const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t;
  if (UI.battle) renderBattle(dt); else if (UI.running()) {
    if (!UI.paused) { let left = dt * UI.speed; while (left > 0 && UI.running()) { const d = Math.min(.05, left); step(d); left -= d; } }
    guideTick(dt); uiT += dt; if (uiT > .25 && !UI.down) { uiT = 0; drawTop(); drawPanel(); }
  }
  if (S && !$('game').hidden && !UI.battle) render(UI.modal || UI.paused ? 0 : dt);
}
$('cambtn').innerHTML = btn('zoom', 1, '＋', '', false, 'aria-label="拡大"') + btn('zoom', -1, '－', '', false, 'aria-label="縮小"') + btn('zoom', 0, '全体');
Snd.vol = Prof.vol; Snd.bgmOn = Prof.bgm; layout(); showTitle(); requestAnimationFrame(loop); warmSprites();
