'use strict';
/* 夢のダンジョン：いまのダンジョンの写しに、分身勇者と仲間4人で挑む。本編の魔物・施設・セーブは変わらない */
const Dive = {
  MAOU: { n: '魔王ネムル', hp: 170, atk: 14, def: 2, spd: .8, rng: 2.4, ab: 'sleep', ab2: 'area', cdm: 1.5, d: '無理やり起こされて、とても機嫌が悪い。' },
  DEPTH: [{ n: 'うたた寝', d: '隊に合わせて弱め', k: .6, g: .8 }, { n: 'ふつうの眠り', d: 'そのままの強さ', k: 1, g: 1.2 }, { n: '深い眠り', d: '強敵。金貨2倍', k: 1.5, g: 2 }],
  GEAR: { w: { n: '武器', spr: 'dive', d: '全員の攻撃 +6%' }, a: { n: 'よろい', spr: 'wall', d: '全員の体力 +6%' }, c: { n: 'お守り', spr: 'r_seal', d: '罠のダメージ -4%' } }, GMAX: 15,
  BOSS_WAKE: ['ん…あと5分…', 'だれ…？ まぶしい…', 'ふわぁ…じゃまするなら…'], BOSS_LINE: ['枕を返せー…', 'ふとんから…出たくない…', 'ねむいのに…', 'しずかにして…'],
  home: null, from: '', dest: null,
  need: lv => Math.round(20 + lv * 14 + lv * lv * .6), gearCost: n => Math.round(40 * 1.32 ** n), HERB: 15, herbMax: 9,
  hireCost: c => 30 + c.lv * 12,
  /* ---- 分身と仲間の記録(プロフィール側に保存) ---- */
  rec(sp, lv, sex) { const m = Prof.me, used = m ? m.roster.concat(m.cand).map(r => r.name) : [], r = { id: m ? m.nid++ : 0, sp, sex: HEROES[sp].fem ? 'f' : sex || sexFor(sp), lv, xp: 0, pers: pick(Object.keys(PERS)) }, l = HERO_NAMES[r.sex].filter(n => !used.includes(n)); r.name = pick(l.length ? l : HERO_NAMES[r.sex]); return profile(r); },
  create(name, sex, pers) {
    Prof.me = { nid: 1, gold: 60, herb: 2, gear: { w: 0, a: 0, c: 0 }, roster: [], team: [], cand: [], clear: 0, runs: 0 }; const m = Prof.me; m.hero = Object.assign(this.rec('bunshin', 1, sex), { name, pers, age: ri(16, 24), id: 0 });
    for (const [sp, sx] of [['senshi', 'm'], ['souryo', 'f'], ['kuro', 'f'], ['kakuto', 'f']]) { const r = this.rec(sp, 1, sx); m.roster.push(r); m.team.push(r.id); } this.recruit(); Prof.hero.bunshin = 1; saveProf();
  },
  recruit() { const m = Prof.me, l = Object.keys(HEROES).filter(k => !HEROES[k].legend && !HEROES[k].me && k !== 'taichou'); m.cand = []; for (let i = 0; i < 3; i++) m.cand.push(this.rec(pick(l.filter(k => !m.cand.some(c => c.sp === k))), Math.max(1, m.hero.lv - ri(0, 2)))); },
  team() { const m = Prof.me; return [m.hero, ...m.team.map(id => m.roster.find(r => r.id === id)).filter(Boolean)]; },
  /* ---- 入る・出る ---- */
  start(depth, from) {
    const D = this.DEPTH[depth], m = Prof.me, g = m.gear; this.home = S; this.from = from; this.dest = null; later.length = 0; S = JSON.parse(JSON.stringify(S)); setMapSize(S.w, S.h);
    Object.assign(S, { phase: 'raid', pend: [], plan: [], flag: null, flagCd: 0, time: 0, tick: 0, heat: 0, mercy: 0, raid: { t: 0, kill: 0, cap: 0, esc: 0, monHit: 0, nonKoke: 0, broken: 0, legend: 0 }, parties: [{ id: 1, wps: [], seen: [], signed: 1, lead: 0, back: 0, init: 1 }] });
    S.maou.carry = 0; delete S.maou.fight; const lv = (this.home.mode === 'A' ? CHAPTERS[this.home.ch].lv : 1) + this.home.wave;
    const ml = S.units.filter(u => u.kind === 'mon'), mean = ml.reduce((a, u) => a + u.lv, 0) / Math.max(1, ml.length);
    const k = depth ? D.k : .16 + .44 * Math.min(1, m.hero.lv / (Math.max(lv, mean * 2) + 4)), charm = Math.max(.4, 1 - g.c * .04); // いちばん浅い夢は、隊が弱いほどやさしい
    S.dive = { depth, k, dot: k * charm * .55, g: D.g, lv, atkK: 1.1 * 1.06 ** g.w, hpK: 1.25 * 1.06 ** g.a, trapK: charm * k * .8, gold: 0, xp: 0, kill: 0, up: 0, auto: 1, cd: 0, over: '', out: [], bossT: 0 };
    S.units = S.units.filter(u => u.kind !== 'hero' && u.kind !== 'demon'); for (const u of S.units) { u.hp = stat(u).hp; u.food = 100; u.st = {}; }
    const b = { id: S.nid++, side: 'm', kind: 'maou', sp: 'maou', name: '', lv: Math.max(1, lv), cd: 1, st: {}, awake: 0 }; b.hp = stat(b).hp; putUnit(b, S.maou.x, S.maou.y);
    this.team().forEach((r, i) => { const u = mkHero(r.sp, r.lv, 1, r); u.ref = r.id; putUnit(u, ENT.x, ENT.y + (i > 2 ? 1 : 0)); u.hcd = 1; if (i < 2) talk(u, 'in'); });
    const ok = reach(), f = []; S.tiles.forEach((t, i) => { if (t.t === T.FLOOR && !t.fac && ok[i] < 999 && ok[i] > 6) f.push(i); }); S.loot = []; for (let n = Math.min(12, 3 + Math.floor(f.length / 25)); n > 0 && f.length; n--) { const i = f.splice(ri(0, f.length - 1), 1)[0]; S.loot.push({ x: i % TW, y: (i / TW) | 0, v: Math.round((8 + lv * 2) * D.g) }); }
    m.runs++; saveProf(); H.map();
  },
  exit() { S = this.home; this.home = null; this.dest = null; later.length = 0; setMapSize(S.w, S.h); H.map(); },
  /* ---- 強さ ---- */
  stat(u, d, g) { const v = S.dive, me = u.side === 'h', a = me ? v.atkK : v.k * (has('mon2') ? 1.2 : 1) * (relic('drum') ? 1.12 : 1), h = me ? v.hpK : v.k * (has('mon1') ? 1.2 : 1); return { hp: Math.round(d.hp * g * h), atk: d.atk * g * a, def: d.def * (1 + (g - 1) * .6), spd: d.spd, rng: d.rng }; },
  /* ---- 進み方：行き先を押すか、おまかせ ---- */
  setDest(x, y) { if (!isFloor(x, y)) return '通路を押すと、そこへ進むよ'; if (reach()[idx(x, y)] >= 999) return 'そこへは歩いて行けないよ'; this.dest = { x, y }; S.dive.auto = 0; return ''; },
  goal(u, p, cx, cy) {
    const d = S.dive, lead = S.units.find(v => v.id === p.lead) || u;
    if (d.auto) { if (u === lead && (!p.auto || (d.aT = (d.aT || 0) - .05) <= 0)) { d.aT = 1; const f = multiField([u], 12); let b = null, bv = 13; for (const l of S.loot) { const v = f[idx(l.x, l.y)]; if (v < bv) { bv = v; b = l; } } p.auto = b || { x: S.maou.x, y: S.maou.y }; } return p.auto || S.maou; }
    if (this.dest) { if (u === lead && Math.hypot(u.x - this.dest.x, u.y - this.dest.y) < .3) this.dest = null; else return this.dest; }
    return u !== lead && dist(u, lead) > 1.7 ? { x: Math.round(lead.x), y: Math.round(lead.y) } : null;
  },
  tick(dt) {
    const d = S.dive, hs = heroes(); if (d.cd > 0) d.cd -= dt; if (!hs.length) return this.end('wipe');
    for (const u of hs) { if (!(u.fT > 0)) u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .014 * dt); }
    for (const l of S.loot.slice()) { const u = hs.find(u => Math.hypot(u.x - l.x, u.y - l.y) < .8); if (u) { S.loot.splice(S.loot.indexOf(l), 1); this.gold(l.v); H.fx('gold', { x: l.x, y: l.y, v: l.v }); H.sfx('eat'); talk(u, 'chest', .3); } }
    const b = S.units.find(u => u.kind === 'maou'); if (!b) return;
    if (!b.awake && hs.some(u => dist(u, b) < 3 && los(u, b))) { b.awake = 1; bubble(b, pick(this.BOSS_WAKE)); H.sfx('raid'); H.toast('魔王ネムルが目を覚ました！'); talk(pick(hs), 'room', 1, 1); }
  },
  maou(u, dt) {
    if (!u.awake) return; if (!(u.sayT > 0) && Math.random() < dt * .12) bubble(u, pick(this.BOSS_LINE)); const f = nearestFoe(u, stat(u).rng); if (f) { if (u.cd <= 0) attack(u, f); return; }
    if (foeF && foeF[idx(Math.round(u.x), Math.round(u.y))] <= 8) walk(u, dt, () => descend(u, foeF), 1.1);
  },
  bossUp: () => { const b = S.units.find(u => u.kind === 'maou'); return !b || !!b.awake; },
  /* ---- 手に入るもの ---- */
  gold(v) { Prof.me.gold += v; S.dive.gold += v; },
  xp(v) {
    const d = S.dive; d.xp += v; for (const r of this.team()) { const u = S.units.find(u => u.kind === 'hero' && u.ref === r.id); r.xp += u ? v : v * .5; let up = 0; while (r.xp >= this.need(r.lv) && r.lv < 60) { r.xp -= this.need(r.lv); r.lv++; up++; } if (up) { d.up += up; if (u) { u.lv = r.lv; u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .4); H.fx('evo', u); } H.say(`${r.name}がレベル${r.lv}になった！`); H.sfx('evo'); saveProf(); } }
  },
  reward(u) {
    if (S.dive.over) return; if (u.kind === 'maou') { this.xp(40 + u.lv * 8); this.gold(Math.round((60 + S.dive.lv * 10) * S.dive.g)); return this.end('clear'); }
    const big = clamp(unitDef(u).hp / 40, .6, 5), g = Math.max(1, Math.round((2 + u.lv * .6) * big * S.dive.g)); S.dive.kill++; this.gold(g); H.fx('gold', { x: u.x, y: u.y, v: g }); this.xp(Math.round((4 + u.lv * 2) * Math.sqrt(big) * (S.dive.k > 1 ? 1.4 : S.dive.k < 1 ? .8 : 1)));
  },
  down(h, why) {
    if (h.dead) return; h.dead = 1; h.hp = 0; S.dive.out.push(h.ref); H.fx('puff', h); H.fx('say', { x: h.x, y: h.y, v: lineFor(h, LINES[why === '倒れた' ? 'down' : 'caught']) }); H.sfx('down'); H.say(`${h.name}が${why}！ 夢の外で目を覚ますよ。`);
    S.units = S.units.filter(u => u !== h); const m = heroes(); if (m.length) talk(pick(m), 'ally', 1, 1);
  },
  free(th) { S.units = S.units.filter(u => u !== th); H.fx('puff', th); this.gold(30); H.toast(`${th.name}を助けた！ 金貨+30`); },
  herb() { const m = Prof.me; if (m.herb < 1) return '薬びんがないよ。道具屋で買おう'; m.herb--; for (const u of heroes()) { u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .45); u.st = {}; H.fx('heal', u); } H.sfx('eat'); return ''; },
  burst() {
    const d = S.dive, u = heroes().find(u => u.ref === 0); if (!u) return '分身勇者が倒れていて使えないよ'; if (d.cd > 0) return `あと${Math.ceil(d.cd)}秒で使えるよ`; const l = S.units.filter(v => v.side === 'm' && v.hp > 0 && dist(u, v) < 2.9 && los(u, v) && (v.kind !== 'maou' || v.awake)); if (!l.length) return '近くに敵がいないよ';
    d.cd = 14; bubble(u, pick(['めざめの一閃！', '朝日よ、照らせ！', 'これが、私の全力だ！'])); H.fx('evo', u); H.sfx('hit'); for (const v of l) { hurt(v, stat(u).atk * 2.4 - stat(v).def * .6, u); if (v.hp > 0) v.st.stun = 1.2; } return '';
  },
  end(kind) { const d = S.dive; if (d.over) return; if (kind === 'wipe') { const l = Prof.me.hero.lv, x = 25 + l * 10 - d.xp, g = 15 + l * 3 - d.gold; d.over = 'x'; if (x > 0) this.xp(x * 2); if (g > 0) this.gold(g); } d.over = kind; if (kind === 'clear') { Prof.me.clear++; H.sfx('win'); } this.recruit(); saveProf(); H.diveEnd(kind); },
};

/* ---------- 画面：したく・道具屋・酒場 ---------- */
const DUI = { tab: 'go', depth: 0, sel: 0, sex: 'f', pers: 'brave' };
const people = u => `${SEXN[u.sex]}　${u.age}歳　${PERS[u.pers].n}`;
function openDive() { if (S && !$('game').hidden && S.phase !== 'prep') return err('襲撃が終わってから、夢を見よう'); if (!Prof.me) return diveNew(); diveBox(); }
function diveNew() {
  openBox(`<h2>分身勇者をつくる</h2><p class="note">魔王の夢の中で、あなたが勇者に。自分のダンジョンに5人で挑みます。倒れても同じレベルで目を覚まし、本編のダンジョンは減りません。</p>
    <div class="who" style="margin:8px 0">${['f', 'm'].map(k => btn('dsex', k, `${spriteImg('bunshin_' + k, UI.small ? 64 : 96)}<br>${SEXN[k]}`, DUI.sex === k ? 'on' : '')).join('')}<div style="flex:1"><label>名前<input type="text" id="dn" maxlength="8" value="${esc(DUI.name ?? (DUI.sex === 'f' ? 'アサヒ' : 'アキラ'))}"></label><div class="acts tight" style="grid-template-columns:repeat(3,1fr);margin-top:6px">${Object.keys(PERS).map(k => btn('dpers', k, PERS[k].n, DUI.pers === k ? 'on' : '')).join('')}</div></div></div>
    <div class="foot">${btn('close', '', 'やめる')}${btn('dmake', '', 'この分身で始める', 'main')}</div>`); $('dn').oninput = e => { DUI.name = e.target.value; };
}
function diveBox() {
  const m = Prof.me, sm = UI.small, isz = sm ? 48 : 72, tm = Dive.team(), T2 = { go: '出発', mate: '仲間', bar: '酒場', shop: '道具屋' }; let h = '';
  const card = (r, act) => `<button data-a="${act[0]}" data-v="${act[1]}" class="pal ${act[2] || ''}">${spriteImg(heroSpr(r.sp, r.sex), DUI.tab === 'mate' && sm ? 40 : isz)}<span>${esc(r.name)}</span><small>${DUI.tab === 'mate' ? '' : HEROES[r.sp].n + ' '}Lv${r.lv}</small></button>`;
  if (DUI.tab === 'go') h = `<div class="pals">${tm.map(r => card(r, ['dsel', r.id])).join('')}${'<div class="pal emp">空き</div>'.repeat(5 - tm.length)}</div><h3 style="margin:6px 0 4px">夢の深さ</h3><div class="row">${Dive.DEPTH.map((d, i) => btn('ddepth', i, `${d.n}<br><small>${d.d}</small>`, DUI.depth === i ? 'on' : '')).join('')}</div><p class="note" style="margin-top:6px">魔物を倒すと、金貨と経験値が手に入ります。奥で寝ている魔王を起こして倒せば、大きなごほうび。全滅しても、手に入れたものは残ります。</p>`;
  if (DUI.tab === 'mate') { const all = [m.hero, ...m.roster], r = all.find(r => r.id === DUI.sel) || m.hero, on = m.team.includes(r.id); h = `<div class="two"><div class="pals six">${all.map(q => card(q, ['dsel', q.id, q === r ? 'on' : m.team.includes(q.id) || !q.id ? 'in' : ''])).join('')}</div><div class="det"><div>${esc(r.name)}　Lv${r.lv}</div><small>${people(r)}<br>${HEROES[r.sp].n}：${HEROES[r.sp].d}<br>出身：${r.home}${sm ? '　好き：' : '<br>好きなもの：'}${r.like}<br>経験 ${Math.floor(r.xp)}/${Dive.need(r.lv)}</small><div class="acts">${r.id ? btn('dteam', r.id, on ? '隊から外す' : '隊に入れる', on ? '' : 'main', !on && m.team.length >= 4) + btn('dbye', r.id, DUI.bye === r.id ? '本当に見送る' : '見送る', '', m.roster.length <= 4) : ''}</div>${sm ? '' : '<small>緑の枠が、いまの隊(あなた＋4人)</small>'}</div></div>`; }
  if (DUI.tab === 'bar') h = `<div class="gift">${m.cand.map((r, i) => btn('dhire', i, `${spriteImg(heroSpr(r.sp, r.sex), sm ? 56 : 88)}<span>${esc(r.name)}</span><small>${HEROES[r.sp].n} Lv${r.lv}<br>${people(r)}<br>${r.home}の出身</small><span class="gd">金貨${Dive.hireCost(r)}で雇う</span>`, '', m.gold < Dive.hireCost(r) || m.roster.length >= 10)).join('')}</div><p class="note">仲間は10人まで(いま${m.roster.length}人)。顔ぶれは、夢を見るたびに変わります。</p>`;
  if (DUI.tab === 'shop') h = `<div class="gift four">${Object.keys(Dive.GEAR).map(k => { const g = Dive.GEAR[k], n = m.gear[k], c = Dive.gearCost(n), mx = n >= Dive.GMAX; return btn('dbuy', k, `${spriteImg(g.spr, sm ? 32 : 48)}<span>${g.n} +${n}</span><small>${g.d}</small><span class="gd">${mx ? '最高' : `金貨${c}`}</span>`, '', mx || m.gold < c); }).join('')}${btn('dbuy', 'herb', `${spriteImg('herb', sm ? 32 : 48)}<span>薬びん ${m.herb}本</span><small>全員を回復</small><span class="gd">金貨${Dive.HERB}</span>`, '', m.gold < Dive.HERB || m.herb >= Dive.herbMax)}</div>`;
  openBox(`<div class="head"><h2>夢のダンジョン</h2><span class="gd">金貨 ${m.gold}</span></div><div class="row tight" style="margin:6px 0">${Object.keys(T2).map(k => btn('dtab', k, T2[k], DUI.tab === k ? 'on' : '')).join('')}</div><div class="dbody">${h}</div><div class="foot">${btn('close', '', '閉じる')}${btn('dgo', '', `${tm.length}人で挑む`, 'main')}</div>`, true);
}
function divePanel() {
  const d = S.dive, m = Prof.me, b = S.units.find(u => u.kind === 'maou'), me = heroes().some(u => u.ref === 0);
  return `<div class="mem">${Dive.team().map(r => { const u = S.units.find(u => u.kind === 'hero' && u.ref === r.id), k = u ? pct(u.hp / stat(u).hp) : 0; return `<div class="${u ? '' : 'out'}">${spriteImg(heroSpr(r.sp, r.sex), UI.small ? 32 : 48)}<div><span>${esc(r.name)}<small> Lv${r.lv}</small></span><span class="hp"><i style="width:${k}%;${k < 35 ? 'background:var(--red)' : ''}"></i></span></div></div>`; }).join('')}</div>${b && b.awake ? `<div class="card">魔王ネムル<span class="hp"><i style="width:${pct(b.hp / stat(b).hp)}%;background:var(--mana)"></i></span></div>` : ''}
    <div class="acts">${btn('dauto', '', d.auto ? 'おまかせで進行中' : 'おまかせで奥へ', d.auto ? 'on w' : 'w')}${btn('dburst', '', d.cd > 0 ? `必殺 あと${Math.ceil(d.cd)}` : '必殺技', 'main', !me || d.cd > 0)}${btn('dherb', '', `薬びん ${m.herb}`, '', m.herb < 1)}${btn('dcam', '', '隊を映す')}${btn('dquit', '', DUI.quit ? '本当に帰る' : '目を覚ます')}</div>${UI.small ? '' : '<p class="note">通路を押すと、隊がそこへ進みます。戦いは自動。必殺技は、分身のまわりの敵をまとめて攻撃します。</p>'}`;
}
function diveTop() {
  const d = S.dive, sm = UI.small; UI.set('res', `<span class="gd">金貨 <b>${d.gold}</b></span><span style="color:#b8dc70">経験 <b>${d.xp}</b></span><span>倒した <b>${d.kill}</b></span>`); UI.set('wave', `<span class="nm">夢のダンジョン　${Dive.DEPTH[d.depth].n}</span><span>宝${S.loot.length}</span>`);
  UI.set('speed', btn('pause', '', UI.paused ? '再開' : '停止', UI.paused ? 'on' : '') + btn('speed', '', UI.speed + '倍', UI.speed > 1 ? 'on' : '') + (sm ? '' : btn('help', 6, '説明')));
}
H.diveEnd = kind => {
  if (kind === 'clear') gotAch('dive'); const d = S.dive, r = Prof.me.hero;
  openBox(`<h2>${{ clear: '魔王を起こした！', wipe: '夢から覚めた…', quit: '目を覚ました' }[kind]}</h2><div class="event">${spriteImg(kind === 'clear' ? 'maou_wake' : heroSpr('bunshin', r.sex), UI.small ? 72 : 112, kind === 'clear' ? Prof.look : '')}<div><div class="sum"><span class="gd">金貨 +${d.gold}</span><span>経験 +${d.xp}</span><span>倒した ${d.kill}匹</span><span>レベルアップ ${d.up}回</span></div><p>${{ clear: '「…わかった、起きる。…あと5分だけ」 ネムルは、そのまま二度寝した。', wipe: '全員、ふとんの中で目を覚ました。レベルも金貨も、そのまま残っている。負けても、少しは強くなる。', quit: '手に入れたものは、すべて持ち帰った。' }[kind]}</p></div></div><div class="foot">${btn('dhome', '', Dive.from === 'title' ? 'タイトルへ' : 'ダンジョンへ戻る')}${btn('dagain', '', 'したくをして、また挑む', 'main')}</div>`);
};
