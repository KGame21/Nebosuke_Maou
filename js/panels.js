'use strict';
/* 右側のパネル。1画面に収まるよう、一覧はアイコンの升目＋選んだものの説明で見せる */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TOOLS = [['look', '見る', 'eye'], ['dig', '掘る', 'pick'], ['place', '魔物', 'ookami'], ['build', '作る', 'spike'], ['repair', '直す', 'mend'], ['throne', '寝床', 'bed'], ['dive', '挑む', 'dive'], ['prison', '牢屋', 'prison'], ['trump', '切り札', 'flag'], ['skill', '能力', 'maou_sleep']];
const UI = {
  tool: 'dig', speed: 1, paused: false, modal: false, battle: null, sel: null, stockSel: 0, fac: 'spike', trump: 'flag', fix: 'clear', kind: '', skill: 'dig1', cap: 0, birth: 'koke', placeTab: 'stock', facTab: '罠', prev: 'place', br: [], page: {}, hover: null, down: false, html: {}, lines: [], lineT: 0, small: false, diff: 'normal',
  set(id, h) { if (this.html[id] === h) return; this.html[id] = h; $(id).innerHTML = h; },
  running() { return !!S && !$('game').hidden && !this.modal && !this.battle; },
  /* マップの上に重ねる目印 */
  overlay(g) {
    if (S.dive) return;
    const box = (x, y, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(x * TS + 1, y * TS + 1, TS - 2, TS - 2); }, k = this.tool;
    if (S.phase === 'prep' && ['dig', 'build', 'throne', 'repair', 'place'].includes(k) && !S.dive) { const r = heroRoute(); r.forEach((p, i) => { if (i % 2) return; g.fillStyle = p.wall ? '#e88a70' : '#e8d8a8'; g.globalAlpha = .75; g.fillRect(p.x * TS + 11, p.y * TS + 13, 4, 6); g.fillRect(p.x * TS + 18, p.y * TS + 17, 4, 6); }); g.globalAlpha = 1; }
    if (k === 'build' && FAC[this.fac].deco) { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (inRoom(S.maou.x + i, S.maou.y + j)) { g.globalAlpha = .28; g.fillStyle = '#e8b84c'; g.fillRect((S.maou.x + i) * TS, (S.maou.y + j) * TS, TS, TS); } g.globalAlpha = 1; }
    if (k === 'place' && this.placeTab === 'kind') for (const u of S.units) if (u.kind === 'mon' && u.sp === this.kind) box(u.x, u.y, '#e8b84c', 2);
    if (k === 'repair' && this.fix === 'remove') S.tiles.forEach((t, i) => { if (canRemove(t)) box(i % TW, (i / TW) | 0, t.fac ? '#e88a70' : '#a88a78', 2); });
    if (k === 'breed') for (const u of S.units) if (this.br.includes(u.id)) box(u.x, u.y, '#e8b84c', 3);
    if (k === 'throne' && S.phase === 'prep') box(S.maou.x, S.maou.y, '#e8b84c', 3);
    if (k === 'repair' && this.fix !== 'remove') { rubbles().forEach(r => box(r.x, r.y, '#e8b84c', 3)); holes().forEach(r => box(r.x, r.y, '#e88a70', 3)); }
    if (S.flag) { const f = S.flag; put(g, 'flag', f.x * TS - 2, f.y * TS - 18, 40); g.strokeStyle = '#e8c458'; g.lineWidth = 2; g.beginPath(); g.ellipse(f.x * TS + 16, f.y * TS + 22, 15, 7, 0, 0, 6.28 * f.t / FLAG_T); g.stroke(); }
    if (this.sel) { const u = this.sel.unit; box(u ? u.x : this.sel.x, u ? u.y : this.sel.y, '#e8b84c'); }
    const h = this.hover; if (!h || !inB(h.x, h.y)) return; const { x, y } = h, fl = isFloor(x, y); let ok = fl, spr = '';
    if (k === 'look') ok = true; if (k === 'dig') ok = !digErr(x, y); if (k === 'build') { spr = this.fac; if (spr === 'wall') ok = tile(x, y).t === T.DIRT && (tile(x, y).rf || 0) < 2; else if (FAC[spr].deco) ok = inRoom(x, y); } if (k === 'breed') ok = true; if (k === 'trump') spr = this.trump; if (k === 'place') { const s = S.stock.find(u => u.id === this.stockSel); spr = s ? unitSpr(s) : ''; } if (k === 'throne') spr = 'maou';
    if (k === 'repair') { const t = tile(x, y); ok = { fill: fl && !t.fac, remove: canRemove(t), scoop: !!t.fl || t.t === T.WATER || t.t === T.LAVA, w: fl && !t.fl, l: fl && !t.fl }[this.fix] ?? isRubble(t); }
    box(x, y, ok ? '#fff6dc' : '#a8645a', 3); if (spr && ok) { g.globalAlpha = .55; put(g, spr, x * TS - 2, y * TS - 6, 36); g.globalAlpha = 1; }
  },
};
const btn = (a, v, tx, cls = '', dis = false, more = '') => `<button data-a="${a}" data-v="${v}" class="${cls}" ${dis ? 'disabled' : ''} ${more}>${tx}</button>`;
const ti = (a, v, spr, sub, on, dis, name) => btn(a, v, `${spriteImg(spr, UI.small ? 28 : 40)}<span class="cost">${sub}</span>`, on ? 'on' : '', dis, `aria-label="${esc(name)}" title="${esc(name)}"`);
const head = (t, r = '') => UI.small && !r ? '' : `<div class="head"><h2>${t}</h2>${r}</div>`;
/* ページ送り。スクロールの代わりに使う */
function paged(key, list, per, f) { const n = Math.max(1, Math.ceil(list.length / per)), p = UI.page[key] = clamp(UI.page[key] || 0, 0, n - 1); return `<div class="tiles">${list.slice(p * per, p * per + per).map(f).join('')}</div>` + (n > 1 ? `<div class="pg">${btn('page', key + ':-1', '前へ', '', p === 0)}<span>${p + 1}/${n}</span>${btn('page', key + ':1', '次へ', '', p === n - 1)}</div>` : ''); }
const unitSub = u => { const s = stat(u); return `Lv${u.lv}　HP${Math.ceil(u.hp)}/${s.hp}　攻${Math.round(s.atk)}　守${Math.round(s.def)}${u.q ? `　素質+${u.q}` : ''}`; };
const FOODN = { soil: '土の養分', bug: '苔・水藻・茸の魔物', meat: '小さな魔物', none: '食べなくても平気' };
const who = (spr, a, b) => `<div class="who">${spriteImg(spr, UI.small ? 40 : 80)}<div><div>${a}</div><small>${b}</small></div></div>`;
const teams = () => S.plan && S.phase === 'prep' ? `<h3>つぎに来る勇者${S.heat >= .5 ? `<small style="color:var(--red)">　評判で Lv+${Math.round(S.heat * 10) / 10}</small>` : ''}</h3>` + S.plan.map(p => `<div class="card team">${p.legend ? '伝説' : 'Lv' + p.lv} ${p.m.map((c, i) => spriteImg(heroSpr(c, p.s[i]), UI.small ? 28 : 40)).join('')}</div>`).join('') : '';
/* 生態系のようす */
function eco() {
  const m = fieldMons(), n = k => m.filter(u => SPECIES[u.sp].food === k).length, a = n('soil'), b = n('bug'), c = n('meat'), hungry = m.filter(u => u.food < 25 && SPECIES[u.sp].food !== 'none').length;
  const tip = !m.length ? '土を掘って、魔物をふやそう。' : a < (b + c) * 1.2 ? '食べる側が多め。苔や茸をふやそう。' : a > 25 && b + c < a / 8 ? '苔や茸がたっぷり。虫や牙が狩りをして増える好機。' : hungry > m.length / 3 ? '空腹の子が多い。獲物になる苔や茸が足りないかも。' : m.length > 30 ? 'にぎやかさがうわさになり、大きな遠征隊が来やすい。' : 'ちょうどいいつり合い。';
  return `<div class="card"><h3>生態系　${m.length}匹</h3><div class="team">${spriteImg('koke', 24)}${a} ${spriteImg('homushi', 24)}${b} ${spriteImg('tokage', 24)}${c} 他${n('none')}</div><small>${tip}</small>${btn('go', 'place:kind', '種類ごとに管理', 'w')}</div>`;
}
const findMon = id => S.stock.find(u => u.id === id) || S.units.find(u => u.id === id);
const sortStock = () => S.stock.slice().sort((a, b) => (b.kind === 'thrall') - (a.kind === 'thrall') || b.lv - a.lv || unitDef(b).hp - unitDef(a).hp);
/* 種類ごとの管理：まとめて回収・配置・繁殖の切りかえ */
function kindPanel() {
  const all = S.units.concat(S.stock).filter(u => u.kind === 'mon'), ks = Object.keys(SPECIES).filter(k => all.some(u => u.sp === k)); if (!ks.length) return '<div class="card">まだ魔物がいません。</div>'; if (!ks.includes(UI.kind)) UI.kind = ks[0];
  const k = UI.kind, d = SPECIES[k], f = ofKind(S.units, k), s = ofKind(S.stock, k), a = f.concat(s), raid = S.phase === 'raid', nb = S.nobreed[k], fav = a.length && a.every(u => u.fav), lv = a.map(u => u.lv);
  return paged('kind', ks, UI.small ? 10 : 15, q => ti('kind', q, q, all.filter(u => u.sp === q).length + '匹', q === k, false, SPECIES[q].n)) + `<div class="card det">${who(k, d.n, `${UI.small ? '外' : 'ダンジョン'}${f.length}　手持ち${s.length}　Lv${Math.min(...lv)}〜${Math.max(...lv)}<br>${d.food === 'none' ? '増えない' : nb ? '繁殖を止めている' : `${d.food === 'soil' ? '土' : '魔物'}を${MEALS[d.food]}回食べて増える`}`)}</div>
    <div class="acts tight"${UI.small ? ' style="grid-template-columns:repeat(3,1fr)"' : ''}>${btn('kall', 1, UI.small ? '全部回収' : 'まとめて手持ちへ', 'main', raid || !f.length)}${btn('kall', .5, UI.small ? '半分回収' : '半分だけ手持ちへ', '', raid || f.length < 2)}${btn('kput', '', UI.small ? '全部配置' : 'まとめて配置', '', !s.length)}${btn('kbreed', '', d.food === 'none' ? '繁殖なし' : nb ? '繁殖しない' : '繁殖する', nb ? 'on' : '', d.food === 'none')}${btn('kfav', '', UI.small ? (fav ? 'お気に入り解除' : 'お気に入り') : fav ? 'お気に入りを全員解除' : '全員お気に入り(食べられない)', UI.small ? 'k2' : 'w')}</div>${UI.small ? '' : '<p class="note">マップの魔物を押しても、種類を選べます。金色の枠が、選んだ種類です。</p>'}`;
}
/* 「魔物」ボタンの中の切りかえ。融合だけは、マップの押し方が変わるので道具としても分けてある */
const monTabs = () => { const t = UI.tool === 'breed' ? 'breed' : UI.placeTab, b = (k, n) => btn('mtab', k, n, t === k ? 'on' : ''); return `<div class="row tabs mt">${b('stock', '手持ち')}${b('birth', '生む')}${b('kind', '種類')}${b('breed', '融合')}${b('thrall', '洗脳')}</div>`; };
const prof = u => `${SEXN[u.sex]}　${u.age}歳　${PERS[u.pers].n}`;
/* 洗脳した勇者：戦わせるか、お世話係にするか */
function thrallPanel() {
  const l = thralls(), cap = thrallCap(); if (!has('cap2')) return '<div class="card">能力「洗脳」を覚えると、牢屋の勇者を味方にして、戦わせたり、魔王のお世話係にしたりできます。</div><div class="acts">' + btn('gosk', 'cap2', '能力を見る', 'w') + '</div>';
  if (!l.length) return `<div class="card">洗脳した勇者はいません(${cap}人まで)。牢屋の勇者を洗脳すると、ここに並びます。</div><div class="acts">${btn('tool', 'prison', '牢屋へ', 'main w')}</div>`;
  const u = l.find(u => u.id === UI.thr) || l[0]; UI.thr = u.id; const out = S.units.includes(u), care = u.role === 'care';
  return `<div class="tiles">${l.map(v => ti('thr', v.id, unitSpr(v), v.role === 'care' ? '世話' : '戦う', v === u, false, v.name)).join('')}</div><div class="card det">${who(unitSpr(u), esc(u.name), `${HEROES[u.sp].n}　${prof(u)}`)}<small>${unitSub(u)}</small>${care ? `<p>${u.fix ? u.work > 0 ? `修理中 ${pct(u.work)}%` : '直しに向かっている' : '魔王のお世話中'}</p>` : `<p>${out ? '見張り中' : '手持ちで待機中'}</p>`}</div><div class="acts">${btn('role', 'fight', '戦わせる', care ? '' : 'on')}${btn('role', 'care', 'お世話係', care ? 'on' : '')}${care ? '' : out ? btn('threcall', '', '手持ちへ戻す', 'w', S.phase === 'raid') : btn('thput', '', '通り道に配置', 'main w')}</div><p class="note">お世話係は、こわれた罠や施設、傷んだ罠を、${UI.small ? '無料で直します。' : '時間をかけて無料で直します。'}${UI.small ? '' : `用がないときは寝床で魔王の世話をし、襲撃中は体力を少しずつ回復します。ダンジョンが広いほど、人数がいると助かります。(${l.length}/${cap}人)`}</p>`;
}
const PANELS = {
  look() {
    const s = UI.sel; if (!s) return head('見る') + `<p class="note">${UI.small ? '押すと、くわしく見られます。' : '魔物・勇者・施設・土を押すと、くわしく見られます。重なっているときは、同じ場所をもう一度押すと切りかわります。'}</p>` + eco() + teams();
    const back = btn('unsel', '', '閉じる');
    if (s.unit) {
      const u = s.unit, d = unitDef(u); if (!S.units.includes(u)) { UI.sel = null; return PANELS.look(); }
      let h = head(esc(unitName(u)), back) + `<div class="card det">${who(unitSpr(u), (u.name ? d.n + '　' : '') + `Lv${u.lv}`, unitSub(u))}<p class="note">${d.d}</p>`;
      if (u.pers) h += `<p>${prof(u)}<br><small>${PERS[u.pers].d}<br>出身：${u.home}　好きなもの：${u.like}</small></p>`;
      if (u.kind === 'mon') h += `<p>経験 ${Math.floor(u.xp)}/${xpNeed(u.lv)}${d.food === 'none' ? '' : `　おなか${Math.round(u.food)}%`}<br><small>食べ物：${FOODN[d.food]}</small></p></div><div class="acts">${btn('feed', '', '栄養(養分5)')}${btn('fav', '', u.fav ? 'お気に入り解除' : 'お気に入り')}${btn('rename', '', '名前')}${btn('recall', '', '手持ちへ', '', S.phase === 'raid')}${btn('move', '', '場所を変える', '', S.phase === 'raid')}${btn('tobreed', u.id, '融合に使う', '', u.lv < 2)}</div>`;
      else h += '</div>' + (u.kind === 'thrall' ? `<div class="acts">${btn('role1', 'fight', '戦わせる', u.role === 'care' ? '' : 'on')}${btn('role1', 'care', 'お世話係', u.role === 'care' ? 'on' : '')}${btn('recall', '', '手持ちへ', 'w', S.phase === 'raid')}</div>` : ''); return h;
    }
    const t = tile(s.x, s.y); if (t.fac) { const k = t.fac.k, f = FAC[k], br = t.fac.broken; return head(f.n + (br ? 'のがれき' : ''), back) + `<div class="card det">${who(br ? 'rubble' : k, br ? 'こわれている' : `丈夫さ ${Math.ceil(t.fac.hp)}/${facMax(k)}`, br ? '作り直すまで使えない' : f.d)}</div><div class="acts">${br || t.fac.hp < facMax(k) ? btn('rebuild', '', `${br ? '作り直す' : '修理'}(養分${rebuildCost(k)})`, 'main w', S.phase === 'raid') : ''}${btn('clearfac', '', `${br ? '片付ける' : '撤去する'}(養分+${br ? scrap(k) : f.deco ? f.cost : Math.floor(f.cost * .5)})`, 'w', S.phase === 'raid' && !br)}</div>`; }
    return head(t.t === T.FLOOR ? '通路' : t.t === T.ROCK ? '岩' : t.t === T.WATER ? '水脈' : t.t === T.LAVA ? '溶岩' : ZONES[t.z], back) + `<div class="card">${t.t === T.DIRT ? `養分 ${t.n}/9<p class="note">養分が多いほど、掘ったときに魔物が生まれやすい。勇者の倒れた場所も豊かになる。</p>` : t.hole ? '勇者に掘られた穴。「直す」で元の壁に戻せる。' : t.fl === 1 ? '水びたし。勇者の足が遅くなり、水の魔物は元気になる。' : t.fl === 2 ? '溶岩の道。勇者はやけどし、火の魔物は元気になる。' : t.t === T.WATER || t.t === T.LAVA ? 'となりを掘ると、通路へ流れこむ。水と溶岩がぶつかると熱い湯気が出る。' : t.t === T.ROCK ? '能力「岩くだき」で掘れるようになる。' : '魔物や施設を置ける。'}</div>`;
  },
  dig() { return head('掘る') + `<p>通路のとなりの土を押す。そのままなぞると続けて掘れます。</p>${UI.small && S.plan && S.plan.length > 2 ? '' : '<p class="note">緑のつぶ＝養分、金色＝とても豊か。湿った土は水、熱い土は火、胞子の土は茸、石まじりは岩の魔物が生まれやすい。</p>'}<p>手持ち ${S.stock.length}/${STOCK_CAP}</p>` + teams(); },
  repair() {
    const r = rubbles().length, h = holes().length, raid = S.phase === 'raid', m = (k, n, d) => btn('fix', k, UI.small ? n : `${n}<br><small>${d}</small>`, UI.fix === k ? 'on' : '');
    return head('直す', `<small>水${S.jar.w}　溶岩${S.jar.l}</small>`) + `<div class="acts tight" style="grid-template-columns:repeat(4,1fr)">${m('remove', '撤去', '半額戻る')}${m('clear', '片付け', '無料')}${m('fix', '作り直し', '費用6割')}${m('fill', '埋める', `養分${FILL}`)}${m('scoop', 'くむ', '水溶岩')}${m('w', '水流す', `残り${S.jar.w}`)}${m('l', '溶岩流す', `残り${S.jar.l}`)}</div><p class="note">${{ remove: UI.small ? '枠のものを押すか、なぞって撤去。養分が半分戻ります。' : '施設・罠・飾り・がれき・強化した壁を押すか、なぞると取りのぞきます。養分が半分戻ります(飾りは全部)。襲撃中はできません。', clear: 'がれきを押すか、なぞると片付きます。襲撃中でもできます。', fix: 'がれきを押すと、元の施設に作り直します。', fill: '通路を押すか、なぞると土に戻ります。勇者に掘られた穴は養分1で元の壁に。', scoop: '水脈や溶岩、通路に流れた分を押すと、つぼにくみます。', w: '通路に水を流します。勇者は遅く、水の魔物は元気に。', l: '通路に溶岩を流します。勇者はやけど、火の魔物は元気に。' }[UI.fix]}</p>
    <p>がれき ${r}　<span style="color:var(--red)">掘られた穴 ${h}</span></p><div class="acts">${btn('all', 'both', `全部直す(養分${repairCost('both')})`, 'main w', raid || !(r + h))}${btn('all', 'rubble', '片付けだけ<br><small>無料</small>', '', !r)}${btn('all', 'hole', `穴だけ<br><small>養分${repairCost('hole')}</small>`, '', raid || !h)}</div>`;
  },
  place() {
    const list = sortStock(); if (!S.stock.some(u => u.id === UI.stockSel)) UI.stockSel = list[0] ? list[0].id : 0; const tab = UI.placeTab, per = UI.small ? 10 : 15;
    let h = (UI.small ? '' : head('魔物', `<small>手持ち${S.stock.length}　ダンジョン${fieldMons().length}</small>`)) + monTabs(); if (tab === 'thrall') return h + thrallPanel();
    if (tab === 'kind') return h + kindPanel();
    if (canFree()) h += `<div class="acts">${btn('free', '', 'コケダマを無料で呼ぶ', 'main w')}</div>`;
    if (tab === 'birth') { const l = BASE_BIRTH.filter(k => Prof.mon[k]); if (!l.includes(UI.birth)) UI.birth = l[0]; const s = SPECIES[UI.birth]; return h + `${paged('birth', l, UI.small ? 10 : 15, k => ti('bsel', k, k, SPECIES[k].cost, UI.birth === k, false, SPECIES[k].n))}<div class="card det">${who(UI.birth, s.n, `HP${s.hp}　攻${s.atk}　守${s.def}`)}<p class="note">${s.d}<br>食べ物：${FOODN[s.food]}</p></div><div class="acts">${btn('birth', UI.birth, `生む(養分${s.cost})`, 'main w', S.nut < s.cost)}</div>${UI.small ? '' : '<p class="note">土から出会った種類が、ここに増えます。</p>'}`; }
    if (!list.length) return h + '<div class="card">手持ちがいません。「生む」で増やすか、「見る」でダンジョンの魔物を手持ちに戻せます。土から生まれた魔物は、その場で暮らし始めます。</div>';
    const u = S.stock.find(u => u.id === UI.stockSel); return h + paged('stock', list, per, u => ti('stock', u.id, unitSpr(u), 'Lv' + u.lv, u.id === UI.stockSel, false, unitName(u))) + `<div class="card det">${who(unitSpr(u), esc(unitName(u)) + (u.kind === 'thrall' ? '(洗脳)' : ''), unitSub(u))}${UI.small ? '' : `<p class="note">${unitDef(u).d}</p>`}</div><div class="acts">${u.kind === 'mon' ? btn('feedstock', '', '栄養(養分5)') + btn('renamestock', '', '名前') + btn('tobreed', u.id, '融合に使う', '', u.lv < 2) : ''}${btn('placeall', '', '全員を配置')}</div>${UI.small ? '' : '<p class="note">通路を押すと、そこに配置します。手持ちの間も少しずつ育ちます。</p>'}`;
  },
  build() { const tab = UI.facTab, l = Object.keys(FAC).filter(k => FAC[k].g === tab && facUnlocked(k) && (!FAC[k].relic || S.relic[FAC[k].relic])); if (!l.includes(UI.fac)) UI.fac = l[0] || 'spike'; const f = FAC[UI.fac], lim = facLim(UI.fac), cnt = lim < 99 ? `　${facCount(UI.fac)}/${lim}つ` : ''; if (!l.length) return head('作る') + facTabs() + `<div class="card">${UI.facTab === '家宝' ? '勇者を撃退したごほうびなどで手に入ります。寝床の部屋に飾ると効きます。' : '章が進むと作れるようになります。'}</div>`; return head('作る') + facTabs() + `<div class="tiles">${l.map(k => ti('fac', k, k, FAC[k].relic ? (relic(FAC[k].relic) ? '済' : '家宝') : FAC[k].cost, UI.fac === k, false, FAC[k].n)).join('')}</div><div class="card det">${who(UI.fac, f.n, f.relic ? (relic(f.relic) ? '飾ってある(効果中)' : 'まだ飾っていない') : f.deco ? `養分${f.cost}　見た目だけの飾り` : UI.fac === 'wall' ? '養分3、重ねると5' : `養分${f.cost}　丈夫さ${facMax(UI.fac)}${cnt}`)}<p>${f.d}</p></div><div class="acts tight">${{ prison: btn('tool', 'prison', '牢屋を見る'), altar: btn('tool', 'breed', '融合の画面へ') }[UI.fac] || ''}${btn('go', 'repair:remove', '撤去する', UI.fac === 'prison' || UI.fac === 'altar' ? '' : 'w')}</div><p class="note">${f.deco ? '寝床の部屋(色のついた場所)を押すと置けます。片付けると養分は全部戻ります。' : UI.fac === 'wall' ? '土の壁を押すか、なぞると固めます。' : cnt && facFull(UI.fac) ? '<span style="color:var(--red)">上限まで置いています。撤去すると、また作れます。</span>' : cnt ? UI.small ? '通路を押すと作れます。' : `通路を押すと作れます。上限は${S.mode === 'A' ? '章が進む' : '土地が広がる'}と増えます。` : '通路を押すと作れます。がれきの上にも作れます。'}</p>`; },
  breed() {
    UI.br = UI.br.filter(findMon); const [a, b] = UI.br.map(findMon), l = S.stock.concat(S.phase === 'raid' ? [] : S.units).filter(u => u.kind === 'mon' && u.lv >= 2).sort((a, b) => b.lv - a.lv || unitDef(b).hp - unitDef(a).hp); let h = (UI.small ? '' : head('魔物')) + monTabs() + `<div class="acts tight">${btn('auto', '', 'おまかせで選ぶ')}${btn('codex', 'recipe', 'ヒント')}</div>`;
    if (!hasAltar()) h += `<div class="card">融合の祭壇が必要です。</div><div class="acts">${btn('go', 'build:altar', '祭壇を作る', 'main w')}</div>`; if (!l.length) return h + '<div class="card">レベル2以上の魔物がいません。時間がたつか、栄養をあげると育ちます。</div>';
    h += paged('br', l, UI.small ? 10 : 15, u => btn('brsel', u.id, `${spriteImg(u.sp, UI.small ? 28 : 40)}<span class="cost">Lv${u.lv}</span>${S.stock.includes(u) ? '' : '<span class="q">外</span>'}`, UI.br.includes(u.id) ? 'on' : '', false, `aria-label="${esc(unitName(u))}" title="${esc(unitName(u))}"`));
    if (a && b) { const r = breedResult(a, b), known = r.recipe < 0 || Prof.recipe[r.sp]; h += `<div class="card team">${spriteImg(a.sp, UI.small ? 32 : 48)}＋${spriteImg(b.sp, UI.small ? 32 : 48)}→${spriteImg(r.sp, UI.small ? 32 : 48, '', known ? '' : 'unk')}<span>${known ? SPECIES[r.sp].n : '新しい予感！'}</span></div><div class="acts">${btn('breed', '', `融合する(養分${breedCost(a, b)})`, 'main w', !hasAltar() || S.nut < breedCost(a, b))}</div>`; } else h += `<div class="card">${a ? `${esc(unitName(a))}(Lv${a.lv})と、もう1匹選ぶ` : '2匹選んでください'}</div>`;
    return UI.small ? h : h + `<p class="note">${UI.small ? '' : '「外」はダンジョンにいる魔物。マップの魔物を押しても選べます。2匹は1匹になり、素質が受けつがれます。'}</p>`;
  },
  trump() { const k = UI.trump, L = ['flag', ...Object.keys(DEMONS)], d = DEMONS[k]; return head('切り札', '<small>襲撃中だけ</small>') + `<div class="tiles">${L.map(k => ti('trump', k, k, k === 'flag' ? '無料' : demonCost(k), UI.trump === k, k !== 'flag' && !demonOk(k), k === 'flag' ? '集合の旗' : DEMONS[k].n)).join('')}</div><div class="card det">${k === 'flag' ? who('flag', '集合の旗', `無料　${FLAG_T}秒間`) + `<p>立てた場所へ、近くの魔物が集まります。挟みうちや、魔王の救出に。</p>${S.flagCd > 0 ? `<p>あと${Math.ceil(S.flagCd)}秒で使える</p>` : ''}` : who(k, d.n, `魔力${demonCost(k)}　${Math.round(demonLife(k))}秒間`) + `<p>${d.d}</p>`}</div><p class="note">襲撃中に通路を押すと使えます。悪魔は、能力「悪魔」で増えます。</p>`; },
  prison() {
    const r = prisonRoom(); UI.cap = clamp(UI.cap, 0, Math.max(0, S.caps.length - 1)); const c = S.caps[UI.cap], i = UI.cap; let h = head(`牢屋 ${S.caps.length}/${r}`); if (!c) return h + `<div class="card">だれもいません。捕獲おりか、アミグモの網で捕まえると、ここで魔力を吸い取れます。牢屋がこわされると逃げられます。</div><div class="acts">${btn('go', 'build:prison', '牢屋を作る', r ? '' : 'main')}${btn('go', 'build:cage', 'おりを作る')}</div>`;
    return h + paged('cap', S.caps.map((c, i) => ({ c, i })), UI.small ? 10 : 15, o => ti('cap', o.i, heroSpr(o.c.sp, o.c.sex), Math.ceil(o.c.mp), o.i === UI.cap, false, o.c.name)) + `<div class="card det">${who(heroSpr(c.sp, c.sex), `${esc(c.name)}　Lv${c.lv}`, `${HEROES[c.sp].n}　残り魔力${Math.ceil(c.mp)}<br>${prof(c)}`)}<small>出身：${c.home}　好きなもの：${c.like}</small></div><div class="acts">${has('cap2') ? btn('wash', i + ':fight', `洗脳：戦わせる<br><small>魔力${washCost(c)}</small>`, '', S.mana < washCost(c)) + btn('wash', i + ':care', `洗脳：お世話係<br><small>魔力${washCost(c)}</small>`, '', S.mana < washCost(c)) : btn('gosk', 'cap2', '洗脳は能力で解放', 'w')}${btn('release', i, '逃がす', 'w')}</div>${has('cap2') ? `<p class="note">洗脳は${thralls().length}/${thrallCap()}人。役割は「魔物」の「洗脳」でいつでも変えられます。敵の僧侶・白魔法使い・星読みに解かれると、敵に戻ります。</p>` : ''}`;
  },
  skill() {
    const B = ['掘る', '魔物', '罠', '悪魔', '支配', '魔王'], ks = Object.keys(SKILLS), k = UI.skill, s = SKILLS[k], own = has(k), lock = s.r && !has(s.r); let g = B.map(b => `<span>${b}</span>`).join('');
    for (let r = 0; r < 4; r++) for (const b of B) { const q = ks.filter(k => SKILLS[k].b === b)[r], l = SKILLS[q].r && !has(SKILLS[q].r); g += btn('sksel', q, has(q) ? '済' : l ? `<small>${SKILLS[q].c}</small>` : SKILLS[q].c, (has(q) ? 'on' : '') + (q === k ? ' hint' : ''), false, `aria-label="${SKILLS[q].n}" title="${SKILLS[q].n}"`); }
    const rel = Object.keys(S.relic).map(r => RELICS[r].n).join('、'); return head('能力', `<span style="color:var(--mana)">魔力 ${Math.floor(S.mana)}</span>`) + `<div class="tiles sk">${g}</div><div class="card det"><div>${s.n}</div><small>${s.d}</small></div><div class="acts">${btn('learn', k, own ? '習得ずみ' : lock ? `先に「${SKILLS[s.r].n}」` : `覚える(魔力${s.c})`, 'main w', own || lock || S.mana < s.c)}</div>${rel && !UI.small ? `<p class="note">家宝：${rel}(飾ると効く)</p>` : ''}`;
  },
  dive() { return head('挑む') + `<div class="card det">${who(Prof.me ? heroSpr('bunshin', Prof.me.hero.sex) : 'bunshin_f', Prof.me ? `${esc(Prof.me.hero.name)}　Lv${Prof.me.hero.lv}` : '分身勇者', Prof.me ? `金貨${Prof.me.gold}<br>魔王を起こした ${Prof.me.clear}回` : 'まだいません')}</div><p>魔王の夢の中で、このダンジョンの写しに勇者として挑みます。</p><p class="note">本編のダンジョンは減りません。夢を見ている間、時間は止まります。</p><div class="acts">${btn('dive', '', S.phase === 'prep' ? 'したくをする' : '襲撃中は挑めない', 'main w', S.phase !== 'prep')}</div>`; },
  throne() { return head('寝床') + `<div class="card">${who(S.phase === 'raid' ? 'maou' : 'maou_sleep', `魔王ネムル${Prof.title ? `<br>「${ACHS[Prof.title].n}」` : ''}`, `HP ${Math.ceil(S.maou.hp)}/${maouMax()}　MP ${S.maou.mp}/${maouMp()}`)}</div><p>${S.phase === 'raid' ? '襲撃中は動かせません。' : '通路を押すと、寝床を移します。'}</p><p class="note">入口からの道のり：${sealed() ? '<span style="color:var(--red)">つながっていない！ 勇者が最短で掘って来ます。</span>' : heroRoute().length + '歩。'}勇者がたどり着くとコマンド戦闘。近くの魔物が手伝います。負けても、地上に出る前に全滅させれば奪い返せます。</p><div class="acts">${btn('go', 'build:d_rug', '部屋を飾る', 'w')}</div>`; },
};
const facTabs = () => `<div class="row tabs">${['罠', '施設', '仕掛け', '飾り', '家宝'].map(g => btn('factab', g, g, UI.facTab === g ? 'on' : '')).join('')}</div>`;
/* パネルの上の切り替えボタン：いっしょに使う道具どうしを1回で行き来する */
const GROUPS = [['dig', 'place', 'build', 'repair'], ['place', 'prison', 'trump', 'skill']];
function strip() { const g = GROUPS[['prison', 'trump', 'skill'].includes(UI.tool) ? 1 : 0], name = k => k === 'breed' ? '融合' : TOOLS.find(t => t[0] === k)[1].replace('切り札', '切札'); return `<div class="strip">${g.map(k => btn('tool', k, name(k), UI.tool === k || (k === 'place' && UI.tool === 'breed') ? 'on' : '')).join('')}${btn('tool', UI.prev, `←${name(UI.prev)}`, 'back', false, 'title="前の道具に戻る(Q)"')}</div>`; }
function drawPanel() { if (S.dive) return UI.set('panel', divePanel()); UI.set('panel', strip() + PANELS[UI.tool]()); }
const pct = v => Math.round(clamp(v, 0, 1) * 100);
function drawTop() {
  if (S.dive) return diveTop();
  const f = Math.floor, sm = UI.small, nm = S.mode === 'A' ? `${S.ch + 1}章 ${Math.min(S.wave + 1, CHAPTERS[S.ch].waves)}/${CHAPTERS[S.ch].waves}` : `エンドレス ${S.wave + 1}回目`;
  UI.set('res', `<span>${sm ? '掘' : '掘る力'} <b>${f(S.dig)}</b></span><span style="color:#b8dc70">養分 <b>${f(S.nut)}</b></span><span style="color:var(--mana)">魔力 <b>${f(S.mana)}</b></span><span>魔物 <b>${fieldMons().length}</b>${S.mode === 'A' ? '/' + monCap() : ''}</span>`);
  const b = S.wave > 0 ? earlyBonus() : 0;
  if (S.phase === 'prep') UI.set('wave', `<span class="nm">${nm}</span><span>あと${Math.ceil(S.prep)}秒</span><span class="bar"><i style="width:${pct(S.prep / S.prepMax)}%"></i></span>${btn('raid', '', `迎えうつ${b ? `(+${b})` : ''}`, 'main')}`);
  else UI.set('wave', `<span class="nm">${nm}</span><span style="color:var(--red)">残り${heroes().length + S.pend.length}人</span><span>魔王HP${Math.ceil(S.maou.hp)}</span>`);
  UI.set('speed', btn('pause', '', UI.paused ? '再開' : '停止', UI.paused ? 'on' : '') + btn('speed', '', UI.speed + '倍', UI.speed > 1 ? 'on' : '') + btn('menu', '', sm ? '他' : 'メニュー'));
  const hint = S.mode === 'A' && S.ch === 0 && TUT[S.tut] ? TUT[S.tut][2] : '', bad = rubbles().length + holes().length, badge = { place: S.stock.length, repair: bad, prison: S.caps.length };
  UI.set('tools', TOOLS.map(([k, n, s]) => btn('tool', k, `${spriteImg(s, sm ? 28 : 46)}${n}${badge[k] ? `<i>${badge[k]}</i>` : ''}`, (UI.tool === k || (k === 'place' && UI.tool === 'breed') ? 'on' : '') + (hint === k && UI.tool !== k ? ' hint' : ''))).join(''));
}
