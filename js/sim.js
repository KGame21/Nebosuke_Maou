'use strict';
/* ゲームの中身(画面に触らない)。S がセーブされる全状態 */
let S = null;
const H = { say() {}, sfx() {}, fx() {}, ach() {}, stat() {}, seen() {}, toast() {}, battle(pid) {}, event() {}, over() {}, newMap() {}, chapterClear() {}, raidEnd() {}, save() {}, map() {} };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const idx = (x, y) => y * TW + x;
const inB = (x, y) => x >= 0 && y >= 0 && x < TW && y < TH;
const tile = (x, y) => inB(x, y) ? S.tiles[idx(x, y)] : null;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const has = k => !!S.skills[k];
const isFloor = (x, y) => { const t = tile(x, y); return !!t && t.t === T.FLOOR; };
const facOk = t => t && t.fac && !t.fac.broken;

/* ---------- 勇者のプロフィールとセリフ ---------- */
const sexFor = sp => HEROES[sp].fem || Math.random() < .55 ? 'f' : 'm';
const nameSex = n => HERO_NAMES.m.includes(n) ? 'm' : HERO_NAMES.f.includes(n) ? 'f' : '';
/* 性別・年齢・出身・好きなもの。足りないところだけ補う(前の版のセーブにも使う) */
function profile(u) { const a = AGES[u.sp] || [18, 34]; u.sex = HEROES[u.sp].fem ? 'f' : u.sex || nameSex(u.name) || sexFor(u.sp); u.age ||= ri(a[0], a[1]); u.home ||= pick(HOMES); u.like ||= pick(LIKES); return u; }
function fillPeople() { for (const u of S.units.concat(S.stock)) if (u.kind === 'hero' || u.kind === 'thrall') { profile(u); if (u.kind === 'thrall') u.role ||= 'fight'; } S.caps.forEach(profile); (S.pend || []).forEach(p => { p.sex ||= sexFor(p.sp); }); (S.plan || []).forEach(p => { p.s ||= p.m.map(sexFor); }); }
let _said = []; // さいきん話した文。同じ文が続かないようにする
function lineFor(u, L) { const own = (L[u.pers] || []).concat(L[u.sp] || []), any = L.any || [], ok = l => l.filter(t => !_said.includes(t)); let l = ok(own.length && (!any.length || Math.random() < .55) ? own : any); if (!l.length) l = ok(any.concat(own)); if (!l.length) l = any.concat(own); const t = pick(l) || ''; _said.push(t); if (_said.length > 40) _said.shift(); return t; }
function talk(u, key, p = 1, force) { if (Math.random() > p || (u.sayT > .6 && !force)) return; const t = lineFor(u, LINES[key]); if (t) bubble(u, t); }
/* 歩きながらのひとりごとと、かけあい */
let chatT = 6; const later = [];
function chatter(dt) {
  for (const q of later.slice()) if ((q.t -= dt) <= 0) { later.splice(later.indexOf(q), 1); if (S.units.includes(q.u) && !(q.u.sayT > .6)) bubble(q.u, q.x); }
  if ((chatT -= dt) > 0) return; chatT = rnd(3.5, 7); const calm = S.units.filter(u => u.side === 'h' && u.hp > 0 && !(u.sayT > 0) && !(u.fT > 0) && !u.flee && S.maou.carry !== u.id); if (!calm.length) return;
  const u = pick(calm), m = calm.find(v => v !== u && v.pid === u.pid && dist(u, v) < 4);
  if (m && Math.random() < .6) { const l = CHATS.filter(c => !c.j || c.j === u.sp).map(c => c.l || c).filter(c => !_said.includes(c[0])), c = pick(l); if (c) { _said.push(c[0]); if (_said.length > 40) _said.shift(); bubble(u, c[0]); later.push({ u: m, x: c[1], t: 1.7 }); return; } }
  talk(u, S.maou.carry ? 'carry' : dist(u, S.maou) < 6 ? 'room' : 'walk');
}

/* ---------- 新しいゲーム・地形 ---------- */
function setMapSize(w, h) { TW = w; TH = h; ENT.x = w >> 1; _relV = _rchV = -1; _rtK = ''; _pf.clear(); _pfVer = -1; H.newMap(); }
/* セーブを読みこむ(古いセーブにも対応) */
function applyState(s) { S = s; S.w = S.w || 32; S.h = S.h || 20; S.relic = S.relic || {}; S.diff = S.diff || 'normal'; S.jar = S.jar || { w: 0, l: 0 }; S.heat = S.heat || 0; S.nobreed = S.nobreed || {}; fillPeople(); setMapSize(S.w, S.h); }
const mapSpec = (mode, ch) => mode === 'A' ? CHAPTERS[ch] : { z: [0, 1, 2, 3, 4], water: 3, lava: 2, w: 56, h: 32 };
/* 寝床の部屋：寝床から3マス以内の通路。飾りと家宝はここに置く。家宝は置いている間だけ効く */
const inRoom = (x, y) => isFloor(x, y) && Math.abs(x - S.maou.x) <= 3 && Math.abs(y - S.maou.y) <= 3;
let _relV = -1, _rel = {}, _rchV = -1, _rch = null;
const relic = k => { if (_relV !== S.ver) { _relV = S.ver; _rel = {}; for (const t of S.tiles) if (t.fac && FAC[t.fac.k].relic) _rel[FAC[t.fac.k].relic] = 1; } return !!_rel[k]; };
/* 入口から歩いて行ける通路。寝床まで続いていなければ「ふさがれている」 */
const reach = () => { if (_rchV !== S.ver) { _rchV = S.ver; _rch = multiField([ENT], 990); } return _rch; };
const sealed = () => reach()[idx(S.maou.x, S.maou.y)] >= 999;
function newState(mode, ch = 0, carry = null, diff = 'normal') {
  const spec = mapSpec(mode, ch); setMapSize(spec.w || 32, spec.h || 20);
  S = { w: TW, h: TH, relic: {}, jar: { w: 0, l: 0 }, heat: 0, nobreed: {}, diff, v: 1, mode, ch, wave: 0, time: 0, phase: 'prep', prep: 0, prepMax: 0, tiles: [], units: [], stock: [], caps: [], nut: 30, mana: 6, dig: 40, skills: {},
    maou: { x: ENT.x, y: 6, hp: 60, mp: 10, carry: 0 }, parties: [], pend: [], nid: 1, freeCd: 0, evT: 0, plan: null, raid: null, fluidT: 0, tick: 0, ver: 1, won: 0, tut: 0 };
  if (carry) Object.assign(S, carry);
  genMap(spec);
  S.maou.hp = maouMax(); S.maou.mp = maouMp();
  if (!carry) for (let i = 0; i < 4; i++) S.stock.push(mkMon('koke'));
  startPrep(true);
}
function genMap(c) {
  const seeds = [], big = TW * TH / 640, many = n => Math.round(n * big);
  for (let i = 0; i < many(16); i++) seeds.push({ x: rnd(TW), y: rnd(TH), z: i < many(5) ? 0 : pick(c.z) });
  c.z.forEach(z => seeds.push({ x: rnd(5, TW - 5), y: rnd(6, TH - 4), z }));
  const rich = []; for (let i = 0; i < many(9); i++) rich.push({ x: rnd(2, TW - 2), y: rnd(3, TH - 2) });
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const p = { x: x + rnd(-1, 1), y: y + rnd(-1, 1) };
    let b = seeds[0], bd = 1e9; for (const s of seeds) { const d = dist(s, p); if (d < bd) { bd = d; b = s; } }
    const r = Math.min(...rich.map(s => dist(s, p)));
    const edge = x === 0 || y === 0 || x === TW - 1 || y === TH - 1;
    S.tiles.push({ t: edge ? T.ROCK : T.DIRT, z: b.z, n: clamp(Math.round(rnd(1, 4) + (r < 2.6 ? 5 - r : 0)), 0, 9), fl: 0, fac: null, v: ri(0, 3) });
  }
  const blob = (type, n, size) => { for (let i = 0; i < n; i++) { let x = ri(3, TW - 4), y = ri(7, TH - 3); for (let j = 0; j < size; j++) { const t = tile(x, y); if (t && x > 0 && y > 0 && x < TW - 1 && y < TH - 1 && !(Math.abs(x - ENT.x) < 4 && y < 9)) { t.t = type; t.src = 4; } const d = pick(D4); x += d[0]; y += d[1]; } } };
  blob(T.ROCK, many(7), 5); if (c.water) blob(T.WATER, many(c.water), 5); if (c.lava) blob(T.LAVA, many(c.lava), 4);
  for (let y = 0; y <= 5; y++) setFloor(ENT.x, y);
  for (let y = 5; y <= 7; y++) for (let x = ENT.x - 1; x <= ENT.x + 1; x++) setFloor(x, y);
  S.maou.x = ENT.x; S.maou.y = 6;
}
/* エンドレスで撃退を重ねると、左右と下へ土地が広がる。中身はそのまま残る */
function expandMap(nw, nh) {
  const ow = TW, oh = TH, old = S.tiles, dx = (nw - ow) / 2, seeds = []; for (let i = 0; i < nw * nh / 40; i++) seeds.push({ x: rnd(nw), y: rnd(nh), z: ri(0, 4) });
  const ts = []; for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
    const ox = x - dx, inside = ox >= 0 && ox < ow && y < oh, rim = y > 0 && (ox === 0 || ox === ow - 1 || y === oh - 1), edge = x === 0 || y === 0 || x === nw - 1 || y === nh - 1;
    if (inside && !rim) { ts.push(old[y * ow + ox]); continue; }
    let b = seeds[0], bd = 1e9; for (const s of seeds) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; b = s; } }
    const r = Math.random(); ts.push({ t: edge ? T.ROCK : r < .03 ? T.WATER : r < .05 ? T.LAVA : r < .1 ? T.ROCK : T.DIRT, z: b.z, n: ri(1, 6), fl: 0, fac: null, v: 0, src: 4 });
  }
  S.tiles = ts; S.w = nw; S.h = nh; S.maou.x += dx; for (const u of S.units) { u.x += dx; u.tx += dx; u.hx += dx; if (u.lx !== undefined) u.lx += dx; } S.ver++; setMapSize(nw, nh);
  H.toast('地底が広がった！'); H.say('土地が広がったよ！ 新しい土を掘りに行こう。');
}
function setFloor(x, y) { const t = tile(x, y); delete t.hole; delete t.rf; t.t = T.FLOOR; t.n = 0; t.src = 0; S.ver++; }

/* ---------- 魔物 ---------- */
function mkMon(sp, lv = 1, q = 0, name = '') {
  const u = { id: S.nid++, side: 'm', kind: 'mon', sp, name, lv, xp: 0, q, food: 70, age: 0, fav: 0, cd: 0, x: 0, y: 0, tx: 0, ty: 0, st: {} };
  u.hp = stat(u).hp; H.seen('mon', sp); return u;
}
const unitDef = u => u.kind === 'mon' ? SPECIES[u.sp] : u.kind === 'demon' ? DEMONS[u.sp] : u.kind === 'maou' ? Dive.MAOU : HEROES[u.sp];
const unitName = u => u.name || unitDef(u).n;
const unitSpr = u => u.kind === 'mon' || u.kind === 'demon' ? u.sp : u.kind === 'maou' ? 'maou_wake' : heroSpr(u.sp, u.sex);
function stat(u) {
  const d = unitDef(u), hero = u.kind === 'hero' || u.kind === 'thrall';
  const g = hero ? (1 + (u.lv - 1) * (d.legend ? .05 : .115)) * (d.legend ? 1 - Math.min(.5, (S.mercy || 0) * .1) : 1) * (u.side === 'h' && !S.dive ? DIFFS[S.diff].s : 1) : 1 + (u.lv - 1) * .12 + (u.q || 0) * .08;
  const m = u.side === 'm'; if (S.dive) return Dive.stat(u, d, g);
  return { hp: Math.round(d.hp * g * (m && has('mon1') ? 1.2 : 1)), atk: d.atk * g * (m && has('mon2') ? 1.2 : 1) * (m && relic('drum') ? 1.12 : 1), def: d.def * (1 + (g - 1) * .6), spd: d.spd, rng: d.rng };
}
/* ストーリーは章ごとに上限が上がる。エンドレスは事実上なし(動作が重くならないための400匹だけ) */
const monCap = () => S.mode === 'A' ? [40, 60, 90, 140, 200][S.ch] + (has('mon3') ? 30 : 0) : 400;
const STOCK_CAP = 120;
const fieldMons = () => S.units.filter(u => u.kind === 'mon');
const xpNeed = lv => 8 + lv * 7;
function gainXp(u, v) {
  if (u.kind !== 'mon' || S.dive) return; u.xp += v * (has('mon4') ? 1.5 : 1);
  while (u.xp >= xpNeed(u.lv) && u.lv < 30) {
    u.xp -= xpNeed(u.lv); const r = u.hp / stat(u).hp; u.lv++;
    const d = SPECIES[u.sp];
    if (d.evo && u.lv >= d.evoLv) { const old = unitName(u); u.sp = d.evo; H.seen('mon', u.sp); H.stat('evo'); H.fx('evo', u); H.sfx('evo'); H.say(`${old}が${SPECIES[u.sp].n}に進化したよ！`); }
    u.hp = Math.max(u.hp, r * stat(u).hp);
  }
}
function addStock(u) { if (S.stock.length >= STOCK_CAP) { S.nut += 3; return false; } S.stock.push(u); return true; }
function putUnit(u, x, y) { u.x = u.tx = x; u.y = u.ty = y; u.hx = x; u.hy = y; u.cd = .5; S.units.push(u); }
function placeStock(id, x, y) {
  const i = S.stock.findIndex(u => u.id === id); if (i < 0) return '手持ちから選んでね';
  if (!isFloor(x, y)) return '通路にしか置けないよ'; if (y <= 1) return '入口のすぐ前には置けないよ';
  const u = S.stock[i];
  if (u.kind === 'mon' && fieldMons().length >= monCap()) return 'ダンジョンが魔物でいっぱい';
  if (S.units.some(v => v.kind === 'hero' && Math.hypot(v.x - x, v.y - y) < 2)) return '勇者に近すぎるよ';
  S.stock.splice(i, 1); putUnit(u, x, y); H.sfx('place'); return '';
}
function recall(u) {
  if (S.phase === 'raid') return '襲撃中は戻せないよ'; if (S.stock.length >= STOCK_CAP) return '手持ちがいっぱい';
  S.units = S.units.filter(v => v !== u); S.stock.push(u); return '';
}
/* 種類ごとの管理：まとめて手持ちへ・まとめて置く。動かした数か、できない理由を返す */
const ofKind = (l, sp) => l.filter(u => u.kind === 'mon' && u.sp === sp);
function recallKind(sp, part = 1) {
  if (S.phase === 'raid') return '襲撃中は戻せないよ'; const all = ofKind(S.units, sp).sort((a, b) => b.lv - a.lv), l = all.slice(0, Math.ceil(all.length * part)); if (!l.length) return 'ダンジョンにはいないよ';
  let n = 0; for (const u of l) { if (S.stock.length >= STOCK_CAP) break; S.stock.push(u); n++; } if (!n) return '手持ちがいっぱい'; const gone = new Set(l.slice(0, n)); S.units = S.units.filter(u => !gone.has(u)); H.sfx('place'); return n;
}
function placeKind(sp, spots) { let n = 0, e = '手持ちにはいないよ'; for (const u of ofKind(S.stock, sp)) { const p = pick(spots); e = placeStock(u.id, p.x, p.y); if (e) { if (!n) return e; break; } n++; } return n || e; }
function feed(u) { if (S.nut < 5) return '養分が足りないよ(5必要)'; S.nut -= 5; u.food = 100; u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .4); gainXp(u, 9); H.sfx('eat'); return ''; }
/* 土から生まれた魔物は、その場で暮らし始める。いっぱいなら手持ちへ */
function hatch(u, x, y) { if (isFloor(x, y) && y > 1 && fieldMons().length < monCap()) { putUnit(u, x, y); return true; } return addStock(u); }
function birth(sp) { const c = SPECIES[sp].cost; if (S.nut < c) return '養分が足りないよ'; if (S.stock.length >= STOCK_CAP) return '手持ちがいっぱい'; S.nut -= c; S.stock.push(mkMon(sp)); H.sfx('birth'); return ''; }
/* 詰み防止：魔物が少ないときは、ただでコケダマを出せる */
const canFree = () => S.freeCd <= 0 && fieldMons().length + S.stock.length < 4;
function freeBirth() { if (!canFree()) return 'まだ使えないよ'; S.freeCd = 10; S.stock.push(mkMon('koke')); H.sfx('birth'); return ''; }

/* ---------- 融合 ---------- */
const rootSp = sp => LINE[sp] || sp;
const hasAltar = () => S.tiles.some(t => facOk(t) && t.fac.k === 'altar');
function breedResult(a, b) {
  const p = rootSp(a.sp), q = rootSp(b.sp);
  const r = RECIPES.find(r => (r[0] === p && r[1] === q) || (r[0] === q && r[1] === p));
  return r ? { sp: r[2], recipe: RECIPES.indexOf(r) } : { sp: (a.lv >= b.lv ? a : b).sp, recipe: -1 };
}
const breedCost = (a, b) => 8 + Math.floor((a.lv + b.lv) / 2) * 2 + (LINE[a.sp] || !BASE_BIRTH.includes(a.sp) ? 6 : 0) + (LINE[b.sp] || !BASE_BIRTH.includes(b.sp) ? 6 : 0); // 強い親ほど高い
function breed(a, b) {
  if (!hasAltar()) return { err: '融合の祭壇が必要だよ' }; const out = [a, b].filter(u => S.units.includes(u)); if (out.length && S.phase === 'raid') return { err: '襲撃中は、手持ちの魔物だけ融合できるよ' }; if (S.nut < breedCost(a, b)) return { err: `養分が${breedCost(a, b)}必要だよ` };
  if (a.lv < 2 || b.lv < 2) return { err: '親はどちらもレベル2以上が必要だよ' };
  const r = breedResult(a, b); S.nut -= breedCost(a, b); S.stock = S.stock.filter(u => u !== a && u !== b); S.units = S.units.filter(u => u !== a && u !== b);
  const u = mkMon(r.sp, Math.max(1, Math.round(Math.max(a.lv, b.lv) * .6 + Math.min(a.lv, b.lv) * .15)), Math.min(10, Math.max(a.q, b.q) + 1));
  if (out.length) putUnit(u, Math.round(out[0].x), Math.round(out[0].y)); else S.stock.push(u); if (r.recipe >= 0) H.stat('breed', r.sp); H.sfx('evo'); return { u, recipe: r.recipe };
}

/* ---------- 掘る・作る ---------- */
const digMax = () => 40 + (has('dig1') ? 20 : 0) + Math.round((TW * TH - 640) / 60);
function digErr(x, y) {
  const t = tile(x, y); if (!t || t.t === T.FLOOR) return 'x'; if (x === 0 || y === 0 || x === TW - 1 || y === TH - 1) return 'ここは掘れないよ';
  if (t.t === T.WATER || t.t === T.LAVA) return '水や溶岩は掘れないよ'; if (t.t === T.ROCK && !has('dig3')) return '岩は「岩くだき」を覚えると掘れるよ';
  if (!D4.some(d => isFloor(x + d[0], y + d[1]))) return '通路のとなりから掘ってね';
  if (S.dig < (t.t === T.ROCK ? 3 : 1)) return '掘る力がたまるのを待ってね'; return '';
}
function eggFor(t, x, y) {
  const near = (ty) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = tile(x + i, y + j); if (q && q.t === ty) return true; } return false; };
  if (t.n >= 8 && Math.random() < .45) return Math.random() < .4 ? 'ookami' : 'tokage';
  if (near(T.LAVA) || (t.z === 2 && Math.random() < .7)) return Math.random() < .35 ? 'sasori' : 'homushi';
  if (near(T.WATER) || (t.z === 1 && Math.random() < .7)) return Math.random() < .2 ? 'hitodama' : 'mizumo';
  if (t.z === 3 && Math.random() < .7) return Math.random() < .25 ? 'hana' : 'kinoko'; if (t.z === 4 && Math.random() < .6) return Math.random() < .25 ? 'honekko' : 'ishi';
  if (near(T.ROCK) && Math.random() < .22) return 'koumori'; const r = Math.random(); return r < .12 ? 'homushi' : r < .26 ? 'mogura' : r < .38 ? 'hana' : 'koke';
}
function dig(x, y) {
  const e = digErr(x, y); if (e) return e; const t = tile(x, y);
  S.dig -= t.t === T.ROCK ? 3 : 1; S.nut += Math.ceil(t.n / 2);
  let u = null; if (Math.random() < .05 + t.n * (relic('seed') ? .08 : .055)) u = mkMon(eggFor(t, x, y));
  setFloor(x, y); if (u && !hatch(u, x, y)) u = null; H.sfx('dig'); H.fx('dig', { x, y }); if (u) { H.fx('egg', { x, y, sp: u.sp }); H.sfx('birth'); } return '';
}
const facMax = k => Math.round(FAC[k].hp * (has('trap2') ? 1.5 : 1));
/* 設置数の上限 */
const facStage = () => S.mode === 'A' ? S.ch : Math.min(4, 2 + GROW.filter(g => TW >= g[1]).length - 1);
const facLim = k => FAC_LIM[k] ? FAC_LIM[k][facStage()] : Infinity, facCount = k => S.tiles.reduce((n, t) => n + (facOk(t) && t.fac.k === k ? 1 : 0), 0);
const facFull = k => facCount(k) >= facLim(k);
const facUnlocked = k => S.mode !== 'A' || FAC[k].ch <= S.ch + 1;
function build(k, x, y) {
  const t = tile(x, y); if (k === 'wall') return reinforce(x, y); if (!isFloor(x, y)) return '通路にしか作れないよ'; if (FAC[k].deco && !inRoom(x, y)) return '飾りは寝床の部屋(寝床から3マス以内)に置いてね'; if (FAC[k].relic && (!S.relic[FAC[k].relic] || relic(FAC[k].relic))) return relic(FAC[k].relic) ? 'その家宝は、もう飾ってあるよ' : 'まだ持っていない家宝だよ'; if (y <= 1) return '入口のすぐ前には作れないよ'; if (facOk(t)) return 'もう何かあるよ';
  if (x === S.maou.x && y === S.maou.y) return '魔王の寝床だよ'; if (S.units.some(u => u.kind === 'hero' && Math.round(u.x) === x && Math.round(u.y) === y)) return '勇者がいるよ';
  if (facFull(k)) return `${FAC[k].n}は${facLim(k)}つまで。古いものを撤去すれば作れるよ`; if (S.nut < FAC[k].cost) return '養分が足りないよ'; S.nut -= FAC[k].cost; if (t.fac) S.nut += scrap(t.fac.k); t.fac = { k, hp: facMax(k), cd: 0 }; S.ver++; H.sfx('build'); return '';
}
/* 壁の強化(2段階) */
const RF_COST = [3, 5];
function reinforce(x, y) {
  const t = tile(x, y); if (!t || t.t !== T.DIRT) return '強化できるのは土の壁だけだよ'; if ((t.rf || 0) >= 2) return 'これ以上は固くできないよ'; if (S.phase === 'raid') return '襲撃中は強化できないよ';
  const c = RF_COST[t.rf || 0]; if (S.nut < c) return '養分が足りないよ'; S.nut -= c; t.rf = (t.rf || 0) + 1; S.ver++; H.map(); H.sfx('build'); return '';
}
/* 水と溶岩：くんでためる・流す */
const JAR_MAX = 30, jarN = () => S.jar.w + S.jar.l;
function scoop(x, y) {
  const t = tile(x, y); if (S.phase === 'raid') return '襲撃中はくめないよ'; if (!t || x === 0 || y === 0 || x === TW - 1 || y === TH - 1) return 'x'; const src = t.t === T.WATER || t.t === T.LAVA, k = t.t === T.WATER || t.fl === 1 ? 'w' : 'l'; if (!src && !(t.t === T.FLOOR && t.fl)) return '水か溶岩を選んでね';
  if (jarN() >= JAR_MAX) return 'つぼがいっぱい。どこかに流してね'; if (src && !D4.some(d => isFloor(x + d[0], y + d[1]))) return '通路のとなりからくんでね';
  S.jar[k] += src ? 3 : 1; if (src) setFloor(x, y); t.fl = 0; S.ver++; H.map(); H.sfx('place'); return '';
}
function pour(x, y, k) { const t = tile(x, y); if (S.phase === 'raid') return '襲撃中は流せないよ'; if (!isFloor(x, y)) return '通路に流してね'; if (y < 3 || inRoom(x, y)) return y < 3 ? '入口のすぐ前には流せないよ' : '寝床がぬれちゃうよ！'; if (t.fl) return 'もう流れているよ'; if (S.jar[k] < 1) return k === 'w' ? '水がないよ。先に「くむ」でためよう' : '溶岩がないよ。先に「くむ」でためよう'; S.jar[k]--; t.fl = k === 'w' ? 1 : 2; H.map(); H.sfx('steam'); return ''; }
const scrap = k => Math.floor(FAC[k].cost * .25);
const rebuildCost = k => Math.ceil(FAC[k].cost * (has('trap4') ? .3 : .6));
function rebuild(x, y) { const t = tile(x, y), c = rebuildCost(t.fac.k); if (S.phase === 'raid') return '襲撃が終わってから直そう'; if (t.fac.broken && facFull(t.fac.k)) return `${FAC[t.fac.k].n}は${facLim(t.fac.k)}つまでだよ`; if (S.nut < c) return '養分が足りないよ'; S.nut -= c; t.fac = { k: t.fac.k, hp: facMax(t.fac.k), cd: 0 }; S.ver++; H.sfx('build'); return ''; }
function clearFac(x, y) {
  const t = tile(x, y); if (!t || !t.fac) return 'そこに片付けるものはないよ'; if (S.phase === 'raid' && !t.fac.broken) return '襲撃中に片付けられるのは、がれきだけだよ';
  if (t.fac.k === 'prison' && !t.fac.broken && S.caps.length > prisonRoom() - 2) return '捕虜が入っているよ';
  S.nut += Math.floor(FAC[t.fac.k].cost * (t.fac.broken ? .25 : FAC[t.fac.k].deco ? 1 : .5)); t.fac = null; S.ver++; H.sfx('dig'); return '';
}
/* 撤去：施設・罠・飾り・がれき・強化した壁を取りのぞく。半分の養分が戻る(飾りは全部) */
const canRemove = t => !!t && (!!t.fac || (t.t === T.DIRT && !!t.rf));
function removeAt(x, y) {
  const t = tile(x, y); if (!canRemove(t)) return '撤去できるものを押してね'; if (t.fac) return clearFac(x, y); if (S.phase === 'raid') return '襲撃中は撤去できないよ';
  S.nut += Math.floor((RF_COST[0] + (t.rf > 1 ? RF_COST[1] : 0)) / 2); delete t.rf; S.ver++; H.map(); H.sfx('dig'); return '';
}
/* ---------- 直す・埋める ---------- */
const eachTile = f => S.tiles.forEach((t, i) => f(t, i % TW, (i / TW) | 0));
const isRubble = t => !!t && !!t.fac && !!t.fac.broken;
const rubbles = () => { const r = []; eachTile((t, x, y) => { if (isRubble(t)) r.push({ x, y, k: t.fac.k }); }); return r; };
const holes = () => { const r = []; eachTile((t, x, y) => { if (t.hole && t.t === T.FLOOR && !t.fac) r.push({ x, y }); }); return r; };
const FILL = 2, FILL_HOLE = 1;
function evict(x, y) { // 埋める場所にいる魔物に、となりへどいてもらう
  const to = D4.map(d => [x + d[0], y + d[1]]).find(p => isFloor(p[0], p[1]) && p[1] > 1), us = S.units.filter(u => (Math.round(u.x) === x && Math.round(u.y) === y) || (u.tx === x && u.ty === y));
  if (us.length && !to) return false; for (const u of us) { u.x = u.tx = to[0]; u.y = u.ty = to[1]; } for (const u of S.units) if (u.hx === x && u.hy === y && to) { u.hx = to[0]; u.hy = to[1]; } return true;
}
function fillTile(x, y) {
  const t = tile(x, y); if (S.phase === 'raid') return '襲撃中は埋められないよ'; if (!isFloor(x, y)) return 'x'; if (y <= 4 && x === ENT.x) return '入口の通路は埋められないよ';
  if (t.fac) return isRubble(t) ? '先にがれきを片付けてね' : '施設があるよ'; if (x === S.maou.x && y === S.maou.y) return '魔王の寝床だよ';
  const c = t.hole ? FILL_HOLE : FILL; if (S.nut < c) return '養分が足りないよ'; if (!evict(x, y)) return '魔物がいて埋められないよ';
  S.nut -= c; t.t = t.hole ? t.hole.t : T.DIRT; t.n = 0; t.fl = 0; delete t.hole; S.ver++; H.map(); H.sfx('build'); H.fx('dig', { x, y }); return '';
}
/* まとめて直す。養分が足りる分だけ進め、直した数を返す */
function repairAll(kind) {
  let n = 0; if (kind === 'rubble') { rubbles().forEach(r => { if (!clearFac(r.x, r.y)) n++; }); return n; }
  if (S.phase === 'raid') return -1; if (kind !== 'hole') rubbles().forEach(r => { if (!rebuild(r.x, r.y)) n++; }); if (kind !== 'fac') holes().forEach(r => { if (!fillTile(r.x, r.y)) n++; }); return n;
}
const repairCost = kind => (kind !== 'hole' ? rubbles().reduce((s, r) => s + rebuildCost(r.k), 0) : 0) + (kind !== 'fac' ? holes().length * FILL_HOLE : 0);
function breakFac(x, y, by) {
  const t = tile(x, y); if (!facOk(t)) return; t.fac.broken = 1; t.fac.hp = 0; S.ver++; H.fx('break', { x, y }); H.sfx('break');
  if (S.raid) S.raid.broken++;
  if (t.fac.k === 'prison' && by) { let n = 0; while (S.caps.length > prisonRoom()) { const c = S.caps.pop(); if (S.dive) { n++; Dive.gold(20); continue; } const h = mkHero(c.sp, c.lv, by.pid || 0, c); h.hp = stat(h).hp * .6; putUnit(h, x, y); n++; } if (n) H.say(S.dive ? `捕虜を${n}人助けた！ お礼に金貨${n * 20}枚をもらった。` : `牢屋がこわされて、捕虜が${n}人逃げた！`); }
  else if (by && !S.dive) H.say(`${unitName(by)}に${FAC[t.fac.k].n}をこわされた！ あとで作り直そう。`);
}
const prisonRoom = () => S.tiles.reduce((n, t) => n + (facOk(t) && t.fac.k === 'prison' ? 2 : 0), 0);
function moveMaou(x, y) { if (S.phase === 'raid') return '襲撃中は寝床を動かせないよ'; const t = tile(x, y); if (!isFloor(x, y) || t.fac) return '何もない通路を選んでね'; if (y < 4) return '入口に近すぎるよ'; S.maou.x = x; S.maou.y = y; let n = 0; eachTile((t, i, j) => { if (t.fac && FAC[t.fac.k].deco && !inRoom(i, j)) { S.nut += FAC[t.fac.k].cost; t.fac = null; n++; } }); S.ver++;
  if (n) H.say(`部屋から外れた飾りを${n}つ片付けたよ。新しい部屋に置き直してね。`); H.sfx('place'); return ''; }

/* ---------- 魔王・能力 ---------- */
const maouMax = () => 60 + (relic('pillow') ? 25 : 0) + (has('maou1') ? 30 : 0) + S.wave * 2;
const maouMp = () => 10 + (has('maou2') ? 6 : 0) + (has('maou4') ? 8 : 0);
function learn(k) { const s = SKILLS[k]; if (has(k)) return '習得ずみ'; if (s.r && !has(s.r)) return '前の能力が先だよ'; if (S.mana < s.c) return '魔力が足りないよ'; S.mana -= s.c; S.skills[k] = 1; H.sfx('evo'); return ''; }

/* ---------- 悪魔・捕虜・洗脳 ---------- */
const demonCost = k => Math.round(DEMONS[k].cost * (relic('seal') ? .75 : 1));
const demonOk = k => k === 'tsume' || (k === 'nageki' && has('dem1')) || (['kurogane', 'kagami', 'hyakume'].includes(k) && has('dem2')) || (['yoru', 'hoshi', 'owari'].includes(k) && has('dem4'));
const demonLife = k => DEMONS[k].life * (has('dem3') ? 1.5 : 1) * (relic('glass') ? 1.3 : 1);
function summon(k, x, y) {
  if (S.phase !== 'raid') return '悪魔を呼べるのは襲撃中だけだよ'; if (!demonOk(k)) return 'まだ呼べないよ'; if (!isFloor(x, y)) return '通路に呼んでね'; if (S.mana < demonCost(k)) return '魔力が足りないよ';
  S.mana -= demonCost(k); const u = { id: S.nid++, side: 'm', kind: 'demon', sp: k, lv: Math.max(1, Math.round(raidLv() * .7)), q: 0, cd: 0, st: {}, life: demonLife(k) };
  u.hp = stat(u).hp; putUnit(u, x, y); H.seen('demon', k); H.sfx('summon'); H.fx('evo', u); return '';
}
/* 集合の旗：襲撃中、近くの魔物を呼び集める */
const FLAG_T = 12, FLAG_CD = 22;
function setFlag(x, y) { if (S.phase !== 'raid') return '旗を使えるのは襲撃中だけだよ'; if (S.flagCd > 0) return `旗はあと${Math.ceil(S.flagCd)}秒で使えるよ`; if (!isFloor(x, y)) return '通路に立ててね'; S.flag = { x, y, t: FLAG_T }; S.flagCd = FLAG_CD; H.sfx('capture'); return ''; }
const thrallCap = () => has('cap3') ? 5 : 3;
const washCost = c => 10 + c.lv * 2;
const thralls = () => S.units.concat(S.stock).filter(u => u.kind === 'thrall');
/* 洗脳した勇者の役割を決める。お世話係は、すぐに寝床へ向かう */
function setRole(u, role) {
  u.role = role; u.work = 0; u.fix = null;
  if (role === 'care' && S.stock.includes(u)) { S.stock = S.stock.filter(v => v !== u); putUnit(u, S.maou.x, S.maou.y); }
  if (role === 'care') { u.hx = S.maou.x; u.hy = S.maou.y; } H.sfx('place'); return '';
}
function wash(i, role = 'fight') {
  const c = S.caps[i]; if (!has('cap2')) return '能力「洗脳」が必要だよ'; if (S.mana < washCost(c)) return '魔力が足りないよ'; if (S.stock.length >= STOCK_CAP) return '手持ちがいっぱい';
  if (thralls().length >= thrallCap()) return `洗脳できるのは${thrallCap()}人まで`;
  S.mana -= washCost(c); S.caps.splice(i, 1); const u = mkHero(c.sp, c.lv, 0, c); u.kind = 'thrall'; u.side = 'm'; u.hp = stat(u).hp; S.stock.push(u); setRole(u, role); H.stat('thrall'); H.sfx('summon'); return '';
}
function capture(h, how) {
  if (S.dive) { Dive.down(h, `${how}に捕まった`); return true; } if (HEROES[h.sp].legend || S.caps.length >= prisonRoom()) return false;
  H.fx('say', { x: h.x, y: h.y, v: lineFor(h, LINES.caught) }); S.caps.push({ sp: h.sp, name: h.name, lv: h.lv, pers: h.pers, sex: h.sex, age: h.age, home: h.home, like: h.like, mp: 14 + h.lv * 4 }); removeHero(h); S.raid && S.raid.cap++;
  H.stat('cap'); H.fx('capture', h); H.sfx('capture'); H.say(`${h.name}を${how}で捕獲！ 牢屋で魔力をもらおう。`); return true;
}

/* ---------- 襲撃 ---------- */
function raidLv() {
  if (S.mode === 'A') return CHAPTERS[S.ch].lv + S.wave + Math.floor(S.time / 240);
  return 1 + Math.floor(S.time / 150) + Math.floor(S.wave * .8);
}
const isLegendWave = () => S.mode === 'A' ? !!CHAPTERS[S.ch].legend && S.wave === CHAPTERS[S.ch].waves - 1 : S.wave > 0 && (S.wave + 1) % 10 === 0;
const isCaptainWave = () => S.mode === 'A' ? S.ch > 0 && S.ch < 4 && S.wave === CHAPTERS[S.ch].waves - 1 : (S.wave + 1) % 10 === 5;
function planRaid() {
  const D = DIFFS[S.diff], more = q => Math.random() < q + D.p, lv = Math.max(1, Math.round((raidLv() + (S.heat || 0) + Math.min(5, fieldMons().length / 30)) * DIFFS[S.diff].m * (1 - Math.min(.6, (S.mercy || 0) * .15)))), w = S.mode === 'A' ? S.ch * 2 + S.wave : S.wave; let np = 1;
  if (w >= 2 && more(.45)) np++; if (w >= 4 && more(.45)) np++; if (w >= 7 && more(.4)) np++; if (w >= 11 && more(.45)) np++; if (w >= 16 && more(.5)) np++; const crowd = fieldMons().length; if (crowd > 60) np += Math.min(3, Math.floor(crowd / 80 + Math.random())); np = Math.max(1, Math.min(7, np) - Math.max(0, (S.mercy || 0) - 2)); // にぎやかなほど、うわさを聞いた隊が増える
  const ps = [];
  for (let i = 0; i < np; i++) {
    let n = w === 0 ? 2 : ri(2, w < 3 ? 3 : 4); if (np > 2 && w < 12) n = Math.min(n, 3);
    const pool = ['senshi', 'touzoku', 'karyudo', 'kuro', 'souryo']; if (w >= 2) pool.push('kouhei', 'shiro'); if (w >= 3) pool.push('odori', 'kishi', 'utahime'); if (w >= 4) pool.push('shinobi', 'kakuto'); if (w >= 5) pool.push('renkin', 'shokan'); if (w >= 6) pool.push('yari', 'hoshiyomi');
    const m = []; for (let j = 0; j < n; j++) m.push(j === 0 ? pick(['senshi', 'senshi', w >= 2 ? 'kouhei' : 'touzoku', w >= 4 ? 'kishi' : 'senshi', w >= 5 ? 'kakuto' : 'senshi', w >= 6 ? 'yari' : 'senshi']) : pick(pool.filter(c => !m.includes(c))));
    ps.push({ m, lv: Math.max(1, lv + ri(-1, 1)), at: i * rnd(7, 16) });
  }
  if (isCaptainWave()) ps[0].m[0] = 'taichou';
  if (isLegendWave()) ps.push({ m: ['densetsu', 'souryo', 'kuro', 'senshi'], lv: lv + 1, at: ps.length * 12, legend: 1 });
  ps.forEach(p => { p.s = p.m.map(sexFor); }); return ps;
}
/* エンドレスの広さ：[撃退数, 横, 縦] */
const GROW = [[0, 56, 32], [5, 72, 40], [10, 88, 48], [15, 104, 56]];
function startPrep(first) {
  S.phase = 'prep'; S.raid = null; S.parties = []; S.pend = [];
  if (S.mode !== 'A' && !first) { const g = GROW.filter(g => S.wave >= g[0]).pop(); if (TW < g[1]) expandMap(g[1], Math.max(TH, g[2])); }
  S.flag = null; S.flagCd = 0; S.prepMax = S.prep = (first ? 110 : 75) + (TW > 32 ? 15 : 0) + (TW > 40 ? 10 : 0);
  if (!first && fieldMons().length + S.stock.length < 4) { S.prep += 40; H.say('魔物がほとんどいない…。次の襲撃まで、少し時間をかせいでおいたよ。'); }
  S.evT = S.wave > 0 && Math.random() < .6 ? S.prep - rnd(12, 25) : -1; S.plan = planRaid(); H.save();
}
const earlyBonus = () => Math.floor(S.prep / 8);
function startRaid(manual) {
  if (S.phase !== 'prep') return; if (manual && S.wave > 0) { const b = earlyBonus(); if (b) { S.nut += b; H.toast(`早起きボーナス　養分+${b}`); } }
  S.phase = 'raid'; S.raid = { t: 0, kill: 0, cap: 0, esc: 0, monHit: 0, nonKoke: 0, broken: 0, legend: 0 };
  S.plan.forEach((p, i) => { const id = i + 1; S.parties.push({ id, wps: [], seen: [], signed: 0, lead: 0, back: 0, legend: p.legend || 0 }); p.m.forEach((sp, j) => S.pend.push({ sp, sex: p.s[j], lv: p.lv, pid: id, at: p.at + j * .9 })); });
  if (sealed()) { H.toast('道がふさがれている！'); H.say('寝床への道がつながっていないよ！ 勇者たちが、最短の道を掘って来る！'); }
  H.sfx('raid'); H.say(isLegendWave() ? '伝説の勇者が来た…！ 罠では捕まえられないよ。総力戦だ！' : `襲撃だよ！ ${S.plan.length}組、全部で${S.pend.length}人！`);
}
function freshName(sex) { const used = S.units.concat(S.stock, S.caps).map(u => u.name), a = HERO_NAMES[sex], l = a.filter(n => !used.includes(n)); return pick(l.length ? l : a); }
function mkHero(sp, lv, pid, o = {}) {
  const sex = HEROES[sp].fem ? 'f' : o.sex || sexFor(sp), u = { id: S.nid++, side: 'h', kind: 'hero', sp, lv, pid, name: o.name || freshName(sex), sex, age: o.age, home: o.home, like: o.like, pers: o.pers || (HEROES[sp].legend ? 'brave' : pick(Object.keys(PERS))), cd: 0, hcd: 2, st: {}, x: 0, y: 0, tx: 0, ty: 0 };
  profile(u); u.hp = stat(u).hp; H.seen('hero', sp); return u;
}
const heroes = () => S.units.filter(u => u.kind === 'hero');
const party = id => S.parties.find(p => p.id === id);
const members = id => S.units.filter(u => u.kind === 'hero' && u.pid === id);
function removeHero(h) {
  h.dead = 1;
  S.units = S.units.filter(u => u !== h);
  if (S.maou.carry === h.id) {
    const left = members(h.pid).filter(u => u.hp > 0);
    if (left.length) { left.sort((a, b) => dist(a, h) - dist(b, h)); S.maou.carry = left[0].id; H.say(`${left[0].name}が魔王さまを担ぎ直した！ 急いで！`); }
    else { S.maou.carry = 0; S.maou.hp = Math.round(maouMax() * .5); S.parties.forEach(p => { p.back = 0; p.goalKey = ''; }); S.units.forEach(u => { if (u.side === 'h') u.flee = 0; }); H.stat('rescue'); H.sfx('win'); H.toast('魔王さまを奪還！'); H.say('奪い返した！ 魔王さま、おかえりなさい！'); }
  }
}
function killHero(h, by) {
  if (h.dead) return; if (S.dive) return Dive.down(h, '倒れた'); h.dead = 1; h.hp = 0; H.fx('say', { x: h.x, y: h.y, v: lineFor(h, LINES.down) }); { const m = members(h.pid).filter(v => v !== h && dist(v, h) < 6); if (m.length) talk(pick(m), 'ally', .6, 1); } const g = 4 + Math.round(h.lv * .7); S.nut += g; H.fx('soul', { x: h.x, y: h.y, v: g }); H.sfx('down');
  const x = Math.round(h.x), y = Math.round(h.y);
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = tile(x + i, y + j); if (t && t.t === T.DIRT) t.n = Math.min(9, t.n + 2); }
  if (Math.random() < .5) { const t = tile(x, y), q = Math.random(); hatch(mkMon(q < .2 ? 'honekko' : q < .3 ? 'hitodama' : eggFor({ n: 3 + ri(0, 6), z: t ? t.z : 0 }, x, y), Math.max(1, Math.floor(h.lv / 4))), x, y); }
  if (S.raid) { S.raid.kill++; if (HEROES[h.sp].legend) { S.raid.legend = 1; H.stat('legend'); } } H.stat('kill'); removeHero(h);
}
/* 早く撃退するほど評判が広まり、つぎの勇者のレベルが上がる。手こずると落ち着く。最後の隊が入ってからの時間で見る */
const HEAT_MAX = () => S.mode === 'A' ? 3 + S.ch * 1.5 : 5 + S.wave * .4;
function heatUp(r) { const last = Math.max(0, ...S.plan.map(p => p.at)), t = Math.round(r.t - last), v = t < 25 ? 1.5 : t < 40 ? 1 : t < 55 ? .5 : t < 90 ? 0 : -.5, old = S.heat; S.heat = clamp(S.heat + v, 0, HEAT_MAX()); r.sec = Math.max(0, t); r.heat = S.heat - old; }
/* 負けたあとのやり直し：準備時間は全部戻り、負けるほど助けが増える(詰み防止) */
function retryFrom(s) {
  applyState(s); S.mercy = (S.mercy || 0) + 1; S.heat *= .5; S.nut += 12 + S.mercy * 6; S.dig = digMax(); S.maou.hp = maouMax(); S.maou.mp = maouMp();
  const more = Math.max(0, S.mercy - 2), few = Math.min(16, 6 + more * 2) - fieldMons().length - S.stock.length; for (let i = 0; i < few; i++) S.stock.push(mkMon(pick(['koke', 'ishi', 'mogura', 'homushi']), 1 + Math.floor(raidLv() / 3) + more, 1)); // 助っ人。3回負けたあとは、負けるたびに数もレベルも増える
  S.phase = 'prep'; S.prep = S.prepMax = 90; S.evT = -1; S.plan = planRaid(); H.save();
}
function endRaid() {
  const r = S.raid; heatUp(r); S.wave++; S.mercy = 0; const gain = 5 + S.wave; S.mana += gain; r.gain = gain; S.units = S.units.filter(u => u.kind !== 'demon');
  S.maou.mp = maouMp(); S.stats = S.stats || {};
  if (r.kill + r.cap > 0) { H.ach('first'); if (!r.monHit) H.ach('trap'); else if (!r.nonKoke) H.ach('koke'); }
  H.sfx('win'); H.raidEnd(r); S.raid = null;
  if (S.mode === 'A' && S.wave >= CHAPTERS[S.ch].waves) { S.phase = 'clear'; H.chapterClear(); } else startPrep();
}
function nextChapter() {
  S.units.forEach(u => { if (u.kind === 'mon' || u.kind === 'thrall') S.stock.push(u); });
  S.stock.sort((a, b) => (b.kind === 'thrall') - (a.kind === 'thrall') || (b.fav || 0) - (a.fav || 0) || stat(b).hp + stat(b).atk * 4 - stat(a).hp - stat(a).atk * 4); S.stock.length = Math.min(S.stock.length, 16);
  const back = S.tiles.reduce((n, t) => n + (t.fac ? Math.floor(FAC[t.fac.k].cost * .5) : 0), 0);
  newState('A', S.ch + 1, { stock: S.stock, skills: S.skills, nid: S.nid, nut: Math.min(120, S.nut + back) + 20, mana: S.mana + 8, caps: [], tut: 99, relic: S.relic, heat: S.heat * .5, nobreed: S.nobreed }, S.diff);
}

/* ---------- 道さがし ---------- */
const _pf = new Map(); let _pfVer = -1;
/* 勇者用の道。m=0:通路を歩く 1:工兵がいる隊(近道なら壁も掘る) 2:道がふさがれている(すべて無視して最短で掘る) */
function field(gx, gy, m = 0) {
  if (_pfVer !== S.ver) { _pf.clear(); _pfVer = S.ver; } const key = gx + ',' + gy + ',' + m; if (_pf.has(key)) return _pf.get(key);
  const f = new Float32Array(TW * TH).fill(1e9), B = [[idx(gx, gy)]]; f[idx(gx, gy)] = 0;
  for (let c = 0; c < B.length; c++) { if (!B[c]) continue; for (const i of B[c]) { if (f[i] < c) continue; const x = i % TW, y = (i / TW) | 0, w = stepCost(x, y, m); for (const d of D4) { const nx = x + d[0], ny = y + d[1]; if (!inB(nx, ny)) continue; if ((nx === 0 || ny === 0 || nx === TW - 1 || ny === TH - 1) && !isFloor(nx, ny)) continue; const j = idx(nx, ny); if (f[j] > c + w) { f[j] = c + w; (B[c + w] = B[c + w] || []).push(j); } } } }
  _pf.set(key, f); return f;
}
function stepCost(x, y, m = 0) {
  const t = tile(x, y); if (m === 2) return t.t === T.FLOOR ? 20 : t.t === T.DIRT ? 21 : 30; // 同じ長さなら、通路や仲間の掘った穴を選ぶ
  if (t.t === T.FLOOR) return facOk(t) && t.fac.k === 'door' && !t.fac.found ? 30 : 1;
  return m === 1 ? (t.t === T.DIRT ? 14 + (t.rf || 0) * 22 : 60) : t.t === T.DIRT ? 300 : 340;
}
let foeF = null, flagF = null;
/* 予想ルート：入口から寝床まで */
let _rt = null, _rtK = '';
function heroRoute() {
  const k = S.ver + ',' + S.maou.x + ',' + S.maou.y + ',' + TW; if (_rtK === k) return _rt; _rtK = k; const m = sealed() ? 2 : 0, f = field(S.maou.x, S.maou.y, m), r = []; let x = ENT.x, y = ENT.y;
  for (let n = 0; n < 600 && (x !== S.maou.x || y !== S.maou.y); n++) { let b = null, bv = 1e9; for (const d of D4) { const i = x + d[0], j = y + d[1]; if (!inB(i, j) || f[idx(i, j)] >= f[idx(x, y)]) continue; const v = f[idx(i, j)] + stepCost(i, j, m); if (v < bv) { bv = v; b = [i, j]; } } if (!b) break; [x, y] = b; r.push({ x, y, wall: !isFloor(x, y) }); }
  return _rt = r;
}
function multiField(list, max) { // 魔物用。通路だけ
  const f = new Int16Array(TW * TH).fill(999), q = []; for (const u of list) { const i = idx(Math.round(u.x), Math.round(u.y)); if (f[i]) { f[i] = 0; q.push(i); } }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % TW, y = (i / TW) | 0; if (f[i] >= max) continue; for (const d of D4) if (isFloor(x + d[0], y + d[1])) { const j = idx(x + d[0], y + d[1]); if (f[j] > f[i] + 1) { f[j] = f[i] + 1; q.push(j); } } }
  return f;
}
function los(a, b) { const n = Math.ceil(dist(a, b) * 2); for (let i = 1; i < n; i++) if (!isFloor(Math.round(a.x + (b.x - a.x) * i / n), Math.round(a.y + (b.y - a.y) * i / n))) return false; return true; }

/* ---------- 毎フレーム ---------- */
function step(dt) {
  if (!S || S.phase === 'clear' || S.phase === 'over') return;
  if (S.dive && S.dive.over) return; S.time += dt; S.tick += dt; if (S.freeCd > 0) S.freeCd -= dt;
  S.dig = Math.min(digMax(), S.dig + dt * .55 * (has('dig2') ? 1.6 : 1));
  if (S.tick >= .5) { S.tick -= .5; slowTick(.5); }
  if (S.phase === 'prep') {
    S.prep -= dt; if (S.evT > 0 && S.prep < S.evT) { S.evT = -1; H.event(); }
    S.maou.hp = Math.min(maouMax(), S.maou.hp + dt * 2); if (S.prep <= 0) startRaid();
  } else {
    S.raid.t += dt;
    for (const p of S.pend.filter(p => p.at <= S.raid.t)) { const u = mkHero(p.sp, p.lv, p.pid, p); putUnit(u, ENT.x, ENT.y); S.pend.splice(S.pend.indexOf(p), 1); talk(u, 'in', .75); }
    chatter(dt);
  }
  _hs = S.units.filter(u => u.side === 'h'); _ms = S.phase === 'raid' ? S.units.filter(u => u.side === 'm') : [];
  foeF = S.phase === 'raid' ? multiField(heroes(), 14) : null; if (S.flagCd > 0) S.flagCd -= dt; if (S.flag && (S.flag.t -= dt) <= 0) S.flag = null; flagF = S.flag && S.phase === 'raid' ? multiField([S.flag], 18) : null;
  for (const u of S.units.slice()) { if (!u.dead && u.hp > 0 && S.units.includes(u)) { u.kind === 'hero' ? stepHero(u, dt) : stepMon(u, dt); if (S.phase === 'over') return; } }
  for (const u of S.units.slice()) if (u.hp <= 0) u.kind === 'hero' ? killHero(u) : monDie(u);
  if (S.dive) Dive.tick(dt); else if (S.phase === 'raid' && !S.pend.length && !heroes().length) endRaid();
}
function bubble(u, text) { u.say = text; u.sayT = 2.6; }
function monDie(u) {
  S.units = S.units.filter(v => v !== u); H.fx('puff', u); if (S.dive) return Dive.reward(u);
  const n = u.kind === 'mon' ? 2 : u.kind === 'thrall' ? 5 : 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const t = tile(Math.round(u.x) + i, Math.round(u.y) + j); if (t && t.t === T.DIRT) t.n = Math.min(9, t.n + (n ? 1 : 0)); }
  if (u.fav || u.name) H.say(`${unitName(u)}がたおれた…。土に還って、次の命になるよ。`);
}
function slowTick(dt) {
  for (let i = 0, n = (has('dig4') ? 11 : 7) * (relic('pot') ? 1.5 : 1) * TW * TH / 640; i < n; i++) { const t = pick(S.tiles); if (t.t === T.DIRT && t.n < 6) t.n++; }
  let drain = 0; const room = prisonRoom();
  S.caps.forEach((c, i) => { if (i >= room) return; const v = Math.min(c.mp, .16 * dt * (has('cap4') ? 1.6 : 1) * (relic('bell') ? 1.35 : 1)); c.mp -= v; drain += v + (c.mp <= 0 ? .015 * dt : 0); }); S.mana += drain;
  S.fluidT += dt; if (S.fluidT >= 1) { S.fluidT = 0; fluids(); }
  for (let i = 0; i < S.tiles.length; i++) { const f = S.tiles[i].fac; if (!f || f.broken) continue; const x = i % TW, y = (i / TW) | 0; if (f.cd > 0) f.cd -= dt;
    if (f.k === 'spring' || f.k === 'feeder') for (const u of S.units) if (u.side === 'm' && Math.abs(u.x - x) + Math.abs(u.y - y) <= 3) { if (f.k === 'spring') u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .03 * dt); else if (u.kind === 'mon') { u.food = Math.min(100, u.food + 4 * dt); gainXp(u, .1 * dt); } } }
  for (const u of S.stock.slice()) if (u.kind === 'mon') gainXp(u, .07 * dt * (relic('quilt') ? 2 : 1)); // 手持ちも少しずつ育つ
  for (const u of S.stock) u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .02 * dt);
  const mons = fieldMons(); if (S.dive) { for (const u of mons) if (SPECIES[u.sp].ab === 'regen') u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .015 * dt); return; } if (mons.length >= 30) H.ach('many'); if (mons.length >= 100) H.ach('wide');
  for (const u of mons) ecology(u, dt, mons);
}
function fluids() {
  for (let i = 0; i < S.tiles.length; i++) {
    const s = S.tiles[i]; if ((s.t !== T.WATER && s.t !== T.LAVA) || !s.src) continue; const ty = s.t === T.WATER ? 1 : 2;
    const q = [i], seen = { [i]: 1 }; let done = false;
    for (let h = 0; h < q.length && !done && h < 14; h++) for (const d of D4) { const x = q[h] % TW + d[0], y = ((q[h] / TW) | 0) + d[1]; if (!inB(x, y) || y < 3) continue; const j = idx(x, y), t = S.tiles[j]; if (seen[j] || t.t !== T.FLOOR || (Math.abs(x - S.maou.x) < 2 && Math.abs(y - S.maou.y) < 2)) continue; seen[j] = 1;
      if (!t.fl) { t.fl = ty; s.src--; done = true; H.map(); break; }
      if (t.fl === ty) q.push(j); else { t.fl = 0; s.src--; done = true; H.map(); H.fx('steam', { x, y }); H.sfx('steam'); for (const u of heroes()) if (dist(u, { x, y }) < 2.6) hurt(u, 14 + raidLv() * 2, null, '罠'); break; } }
  }
}
/* 増えるのは食べたあとだけ。虫と牙はほかの魔物を、苔や茸は土の養分を、決まった回数食べると子を産む */
const MEALS = { soil: 3, bug: 2, meat: 2 }, LINE_MAX = () => Math.min(50, Math.round(monCap() * .3)); // 同じ系統が増えるのはここまで
function spawnFrom(u, x, y, mons) {
  if (mons.filter(m => m !== u && Math.abs(m.x - u.x) < 2.5 && Math.abs(m.y - u.y) < 2.5).length >= 5 || mons.reduce((n, m) => n + (rootSp(m.sp) === rootSp(u.sp) ? 1 : 0), 0) >= LINE_MAX()) return; // こみ合った場所では増えない
  u.meal = 0; const n = 1 + (Math.random() < (nearFac(x, y, 'nest', 4) ? .5 : 0) + (has('mon3') ? .25 : 0) ? 1 : 0);
  for (let i = 0; i < n && mons.length < monCap(); i++) { const c = mkMon(rootSp(u.sp), 1, u.q); c.food = 50; putUnit(c, x, y); mons.push(c); } H.fx('heart', u);
}
/* 生態系：食べる・飢える・増える */
function ecology(u, dt, mons) {
  const d = SPECIES[u.sp], x = Math.round(u.x), y = Math.round(u.y); u.age += dt; if (d.ab === 'regen') u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .015 * dt * 2);
  const fl = tile(x, y).fl; if (fl === 1 && d.el === '水' || fl === 2 && d.el === '火') u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .04 * dt);
  if (S.phase === 'prep') u.hp = Math.min(stat(u).hp, u.hp + stat(u).hp * .012 * dt);
  if (d.ab === 'till' && Math.random() < .12) { const t = tile(x + ri(-2, 2), y + ri(-2, 2)); if (t && t.t === T.DIRT && t.n < 9) t.n++; }
  if (d.food === 'none') { gainXp(u, .04 * dt); return; }
  u.food -= dt * (d.food === 'soil' ? .5 : .75);
  if (d.food === 'soil' && u.food < 85) { let best = null; for (const e of D4) { const t = tile(x + e[0], y + e[1]); if (t && t.t === T.DIRT && t.n > 0 && (!best || t.n > best.n)) best = t; } if (best && Math.random() < .3) { best.n--; u.food += 24; u.meal = (u.meal || 0) + 1; gainXp(u, .8); } else if (tile(x, y).fl === 1 && d.el === '水') u.food += dt; }
  if (S.phase === 'prep' && (u.meal || 0) >= MEALS[d.food] && !S.nobreed[u.sp] && mons.length < monCap()) spawnFrom(u, x, y, mons);
  if (u.food <= 0) { u.food = 0; u.hp -= stat(u).hp * .025 * dt; }
}
function nearFac(x, y, k, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const t = tile(x + i, y + j); if (facOk(t) && t.fac.k === k) return t; } return null; }

/* ---------- 動き ---------- */
function tickSt(u, dt) { for (const k in u.st) { u.st[k] -= dt; if (u.st[k] <= 0) delete u.st[k]; } if (u.st.poison) u.hp -= (2 + stat(u).hp * .012) * dt * (S.dive && u.side === 'h' ? S.dive.dot : 1); if (u.sayT > 0) u.sayT -= dt; if (u.hit > 0) u.hit -= dt; if (u.cd > 0) u.cd -= dt; if (u.fT > 0) u.fT -= dt; }
function walk(u, dt, next, mul = 1) {
  const t = tile(Math.round(u.x), Math.round(u.y)); let v = stat(u).spd * mul * dt; if (u.st.slow) v *= .5; if (u.side === 'h' && t && t.fl === 1) v *= .65;
  const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy); if (dx) u.face = dx < 0 ? -1 : 1;
  if (d <= v) { u.x = u.tx; u.y = u.ty; const n = next(); if (n) { u.tx = n[0]; u.ty = n[1]; } return true; }
  u.x += dx / d * v; u.y += dy / d * v; return false;
}
function hurt(t, v, by, tag) {
  if (t.dead || t.hp <= 0) return; v = Math.max(1, Math.round(v)); t.hp -= v; t.hit = .18; H.fx('num', { x: t.x, y: t.y, v, side: t.side });
  if (by && by.side === 'm' && S.raid) { S.raid.monHit++; if (!(by.kind === 'mon' && rootSp(by.sp) === 'koke')) S.raid.nonKoke++; }
  if (t.hp <= 0) { if (t.kind === 'hero') { if (by) gainXp(by, 6 + t.lv * 2); killHero(t, by); } }
  if (t.hp <= 0 && by && by.kind === 'hero') talk(by, 'kill', .4);
  else if (t.kind === 'hero' && t.hp < stat(t).hp * .4 && !t.cried) { t.cried = 1; talk(t, 'hurt', 1, 1); }
  if (by && by.kind !== 'hero' && t.kind === 'hero') gainXp(by, .5);
}
function attack(u, t, mul = 1) {
  const a = stat(u), d = unitDef(u), is = k => d.ab === k || d.ab2 === k, dmg = q => Math.max(a.atk * .2, a.atk * mul * rnd(.85, 1.15) - stat(q).def * .6);
  u.cd = d.cdm || 1.1; u.lunge = .16; H.fx(a.rng > 1.8 ? 'shot' : 'slash', { x: u.x, y: u.y, x2: t.x, y2: t.y, side: u.side }); H.sfx('hit');
  const r = d.area || (is('area') || is('poisonArea') ? 1.5 : 0);
  const list = r ? S.units.filter(v => v.side !== u.side && dist(v, t) <= r && los(t, v)) : [t];
  for (const v of list) {
    if (d.ab === 'capture' && v.kind === 'hero') { const p = v.hp / stat(v).hp, lim = u.sp === 'amigumo2' ? .6 : .4; if (p < lim && Math.random() < .3 + (has('cap1') ? .2 : 0) && capture(v, unitName(u) + (u.sp === 'mimic' ? 'の大口' : 'の網'))) { gainXp(u, 12); continue; } }
    hurt(v, dmg(v) * (v === t ? 1 : .7), u); if (v.dead || v.hp <= 0) continue;
    const boss = v.kind === 'hero' && HEROES[v.sp].legend;
    if (is('slow') || d.chill) v.st.slow = 2; if (is('poison') || is('poisonArea') || d.toxic) v.st.poison = 4;
    if (is('sleep') && !boss && !v.st.awake && Math.random() < .35) { v.st.stun = 2.2; v.st.awake = 6; }
    if (v.side === 'm' && (unitDef(v).ab === 'thorns' || unitDef(v).ab2 === 'thorns') && a.rng < 1.8) hurt(u, stat(v).atk * .35, v);
  }
}
let _hs = [], _ms = []; // 陣営ごとの一覧(数が多くても軽くするため)
function nearestFoe(u, rng) { let b = null, bd = 1e9; for (const v of u.side === 'm' ? _hs : _ms) { if (v.side === u.side || v.hp <= 0 || v.dead || (v.kind === 'maou' && !v.awake)) continue; let d = dist(u, v); if (d > rng + .05) continue; if (v.kind === 'hero' && HEROES[v.sp].front) d -= .6; if (v.kind === 'hero' && v.id === S.maou.carry) d -= 1; if (d < bd && los(u, v)) { bd = d; b = v; } } return b; }

function descend(u, f) { let b = null, bv = f[idx(u.x, u.y)]; for (const e of D4) { const x = u.x + e[0], y = u.y + e[1]; if (isFloor(x, y)) { const v = f[idx(x, y)] + Math.random() * .3; if (v < bv) { bv = v; b = [x, y]; } } } return b; }
function stepMon(u, dt) {
  tickSt(u, dt); if (u.kind === 'demon') { u.life -= dt; if (u.life <= 0) { S.units = S.units.filter(v => v !== u); H.fx('puff', u); return; } }
  if (u.hp <= 0 || u.st.stun) return; if (u.kind === 'maou') return Dive.maou(u, dt); if (u.kind === 'thrall' && u.role === 'care') return stepCare(u, dt); const d = unitDef(u);
  if (u.kind === 'thrall' && !(u.sayT > 0) && Math.random() < dt * .02) talk(u, 'thrall');
  if (S.phase === 'raid') {
    if (d.ab === 'heal' || d.ab2 === 'heal') { u.hcd = (u.hcd || 0) - dt; if (u.hcd <= 0) { let b = null; for (const v of S.units) if (v.side === 'm' && v !== u && Math.abs(v.x - u.x) < 3.5 && Math.abs(v.y - u.y) < 3.5 && v.hp < stat(v).hp * .75 && (!b || v.hp / stat(v).hp < b.hp / stat(b).hp)) b = v; if (b) { u.hcd = 2.5; b.hp = Math.min(stat(b).hp, b.hp + stat(u).atk * 2); H.fx('heal', b); gainXp(u, 1); } else u.hcd = .5; } }
    if (d.heal && u.kind === 'thrall') heroHeal(u, dt);
    const f = nearestFoe(u, stat(u).rng); if (f) { if (u.cd <= 0) attack(u, f); return; }
    if (flagF && flagF[idx(Math.round(u.x), Math.round(u.y))] < 999) { if (flagF[idx(Math.round(u.x), Math.round(u.y))] > 1 || u.x !== u.tx || u.y !== u.ty) walk(u, dt, () => descend(u, flagF), 1.4); return; }
    const lim = S.dive ? 5 : u.kind === 'demon' ? 14 : S.maou.carry ? 12 : 6;
    const here = foeF ? foeF[idx(Math.round(u.x), Math.round(u.y))] : 999;
    if (here <= lim) { walk(u, dt, () => descend(u, foeF), 1.25); return; }
  }
  /* 狩り */
  if (u.kind === 'mon' && u.food < 42 && S.phase === 'prep' && (d.food === 'bug' || d.food === 'meat')) {
    const prey = S.units.filter(v => v !== u && v.kind === 'mon' && !v.fav && (TIER1.includes(v.sp) || (d.food === 'meat' && v.sp === 'homushi')) && dist(u, v) < 6).sort((a, b) => dist(u, a) - dist(u, b))[0];
    if (prey) { if (dist(u, prey) < 1.1) { if (u.cd <= 0) { S.units = S.units.filter(v => v !== prey); u.food = Math.min(100, u.food + 45); u.meal = (u.meal || 0) + 1; u.cd = 2; gainXp(u, 5 + prey.lv); H.fx('puff', prey); H.fx('heart', u); } return; }
      if (u.x === u.tx && u.y === u.ty) { const f = multiField([prey], 8); let b = null, bv = f[idx(u.x, u.y)]; for (const e of D4) if (isFloor(u.x + e[0], u.y + e[1]) && f[idx(u.x + e[0], u.y + e[1])] < bv) { bv = f[idx(u.x + e[0], u.y + e[1])]; b = [u.x + e[0], u.y + e[1]]; } if (b) { u.tx = b[0]; u.ty = b[1]; } }
      if (u.x !== u.tx || u.y !== u.ty) { walk(u, dt, () => null, 1.1); return; } }
  }
  /* 持ち場のまわりをぶらぶら */
  if (u.x === u.tx && u.y === u.ty) { u.idle = (u.idle || 0) - dt; if (u.idle > 0) return; u.idle = rnd(.4, 2.2); const c = D4.map(e => [u.x + e[0], u.y + e[1]]).filter(p => isFloor(p[0], p[1]) && p[1] > 1); if (!c.length) return;
    const far = p => Math.abs(p[0] - u.hx) + Math.abs(p[1] - u.hy); c.sort((a, b) => far(a) - far(b)); const n = far([u.x, u.y]) >= 3 ? c[0] : pick(c); u.tx = n[0]; u.ty = n[1]; }
  else walk(u, dt, () => null, .6);
}
/* お世話係：こわれた物・傷んだ物を近い順に直し、用がなければ寝床で魔王の世話をする。勇者が近いと寝床へ逃げる */
const needFix = t => t.fac && !FAC[t.fac.k].deco && (t.fac.broken ? !facFull(t.fac.k) : t.fac.hp < facMax(t.fac.k));
const fixTime = (u, f) => (f.broken ? 16 + FAC[f.k].cost * .4 : 5 + 9 * (1 - f.hp / facMax(f.k))) / (['kouhei', 'touzoku', 'renkin'].includes(u.sp) ? 1.6 : 1) / (1 + u.lv * .015);
function stepCare(u, dt) {
  const cx = Math.round(u.x), cy = Math.round(u.y), go = (x, y) => walk(u, dt, () => { const f = field(x, y); let b = null, bv = f[idx(u.x, u.y)]; for (const e of D4) { const i = u.x + e[0], j = u.y + e[1]; if (isFloor(i, j) && f[idx(i, j)] < bv) { bv = f[idx(i, j)]; b = [i, j]; } } return b; }, 1.15);
  const near = foeF && foeF[idx(cx, cy)] <= 5; if (near) { u.fix = null; u.work = 0; const f = nearestFoe(u, stat(u).rng); if (f && u.cd <= 0) attack(u, f, .5); if (Math.hypot(u.x - S.maou.x, u.y - S.maou.y) > 1.2) go(S.maou.x, S.maou.y); return; }
  const q = u.fix && tile(u.fix.x, u.fix.y); if (u.fix && !(q && needFix(q))) { u.fix = null; u.work = 0; }
  if (!u.fix && (u.seek = (u.seek || 0) - dt) <= 0) { // 近いものから。ほかの係が直しているものは選ばない
    u.seek = 1.2; const f = multiField([u], 250); let b = 999; const taken = S.units.filter(v => v !== u && v.fix).map(v => idx(v.fix.x, v.fix.y));
    S.tiles.forEach((t, i) => { if (!t.fac || f[i] >= b || taken.includes(i) || !needFix(t) || (foeF && foeF[i] <= 5)) return; b = f[i]; u.fix = { x: i % TW, y: (i / TW) | 0 }; }); if (u.fix) talk(u, 'care', .5);
  }
  if (u.fix) {
    if (Math.abs(u.x - u.fix.x) + Math.abs(u.y - u.fix.y) > .6) { go(u.fix.x, u.fix.y); return; }
    const t = tile(u.fix.x, u.fix.y), f = t.fac; u.work = (u.work || 0) + dt / fixTime(u, u.work > 0 ? u.was || f : u.was = { k: f.k, hp: f.hp, broken: f.broken }); if (Math.random() < dt * 1.5) H.fx('mend', u.fix);
    if (u.work >= 1) { t.fac = { k: f.k, hp: facMax(f.k), cd: 0 }; S.ver++; H.fx('heal', u.fix); H.sfx('build'); H.stat('care', f.broken ? 1 : 0); S.cared = (S.cared || 0) + 1; u.xpc = (u.xpc || 0) + 1; if (u.xpc >= 5 && u.lv < 30) { u.xpc = 0; u.lv++; } u.work = 0; u.fix = null; } return;
  }
  if (Math.hypot(u.x - S.maou.x, u.y - S.maou.y) > 1.6) { go(S.maou.x, S.maou.y); return; }
  if (S.phase === 'raid' && !S.maou.carry && !S.maou.fight) S.maou.hp = Math.min(maouMax(), S.maou.hp + dt * .8); if (!(u.sayT > 0) && Math.random() < dt * .04) talk(u, 'care');
  if (u.x !== u.tx || u.y !== u.ty) walk(u, dt, () => null, .6); else if (Math.random() < dt * .4) { const c = D4.map(e => [u.x + e[0], u.y + e[1]]).filter(p => isFloor(p[0], p[1]) && Math.hypot(p[0] - S.maou.x, p[1] - S.maou.y) < 1.6); if (c.length) [u.tx, u.ty] = pick(c); }
}
function heroHeal(u, dt) {
  const d = HEROES[u.sp]; u.hcd = (u.hcd || 0) - dt; if (u.hcd > 0) return; const c = S.units.filter(v => v.side === u.side && v.kind !== 'demon' && dist(u, v) < 3.6 && v.hp < stat(v).hp * .7).sort((a, b) => a.hp / stat(a).hp - b.hp / stat(b).hp); if (!c.length) { u.hcd = .4; return; }
  u.hcd = 3.2; const v = d.heal * (1 + (u.lv - 1) * .1); for (const t of d.healArea ? c : [c[0]]) { t.hp = Math.min(stat(t).hp, t.hp + v); H.fx('heal', t); if (t !== u && t.side === 'h') talk(t, 'heal', .12); } if (u.side === 'h') talk(u, 'cast', .2);
}
const mates0 = u => S.units.some(v => v.kind === 'hero' && v.pid === u.pid && HEROES[v.sp].breaker);
function stepHero(u, dt) {
  tickSt(u, dt); if (u.hp <= 0) return; const d = HEROES[u.sp], p = party(u.pid) || S.parties[0] || { wps: [], seen: [] }, cx = Math.round(u.x), cy = Math.round(u.y), t = tile(cx, cy), carrying = S.maou.carry === u.id;
  if (t.fl === 2) { u.hp -= (3 + stat(u).hp * .02) * dt * (S.dive ? S.dive.dot : 1); if (u.hp <= 0) return; }
  if (cx !== u.lx || cy !== u.ly) { u.lx = cx; u.ly = cy; enterTile(u, t, cx, cy, p); if (!u.dead && t.fl && !(u.flT > S.time)) { u.flT = S.time + 15; talk(u, t.fl === 1 ? 'water' : 'lava', .5); } if (u.dead || !S.units.includes(u)) return; }
  if (u.st.stun) return; if (p.lead !== u.id && !S.units.some(v => v.id === p.lead)) p.lead = u.id;
  if (d.heal) heroHeal(u, dt);
  if (d.dispel && !carrying) { // 洗脳を解く
    const th = S.units.find(v => v.kind === 'thrall' && v.hp > 0 && dist(u, v) < 3.8);
    if (th && !(u.dcd > 0)) { if (!u.cast) bubble(u, `${th.name}、${lineFor(u, LINES.wake)}`); u.cast = (u.cast || 0) + dt; if (u.cast >= 3) { u.cast = 0; u.dcd = 6; if (Math.random() < d.dispel - (has('cap3') ? .25 : 0)) { th.kind = 'hero'; th.side = 'h'; th.pid = u.pid; th.cried = 0; th.st = {}; H.fx('evo', th); H.sfx('break'); th.fix = null; th.work = 0; talk(th, 'free', 1, 1); if (S.dive) Dive.free(th); else H.say(`${th.name}の洗脳が解けた！ こっちに攻撃してくるよ！`); } else talk(u, 'miss', 1, 1); } return; }
    u.cast = 0; if (u.dcd > 0) u.dcd -= dt;
  }
  const seal = sealed(), md = S.dive ? (S.dive.auto ? (seal ? 2 : mates0(u) ? 1 : 0) : 0) : seal && !S.maou.carry && !u.flee && !p.back ? 2 : mates0(u) ? 1 : 0; // 道の選び方
  if (u.pers === 'coward' && u.hp < stat(u).hp * .3 && !u.flee && !S.dive) { u.flee = 1; talk(u, 'flee', 1, 1); }
  const mates = members(u.pid);
  if (!carrying && !u.flee) { const f = nearestFoe(u, stat(u).rng); if (f) { if (!(u.fT > 0)) talk(u, 'fight', .3); u.fT = 6; if (u.cd <= 0) attack(u, f, (mates.filter(m => dist(m, u) < 3).length >= 3 ? 1.15 : 1) * (mates.some(m => m !== u && HEROES[m.sp].cheer && dist(m, u) < 4) ? 1.2 : 1)); return; } }
  /* 施設をこわす・罠を外す */
  if (!carrying && !u.flee && !p.back) {
    if (u.job) { const j = u.job, jt = tile(j.x, j.y); if (!facOk(jt)) u.job = null; else if (Math.abs(j.x - u.x) + Math.abs(j.y - u.y) <= 1.6) { u.jcd = (u.jcd || 0) - dt; if (u.jcd <= 0) { u.jcd = 1; u.lunge = .16; jt.fac.hp -= TRAPS.includes(jt.fac.k) || jt.fac.k === 'sign' ? 4 : stat(u).atk * (d.breaker ? 1.8 : .8); H.fx('dig', j); H.sfx('hit'); if (jt.fac.hp <= 0) { breakFac(j.x, j.y, u); u.job = null; } } return; } }
    if (!u.job && Math.random() < dt * 2) { const r = d.breaker ? 4 : d.scout ? 2 : 1; for (let j = -r; j <= r && !u.job; j++) for (let i = -r; i <= r; i++) { const q = tile(cx + i, cy + j); if (!facOk(q) || FAC[q.fac.k].deco || md === 2) continue; const key = idx(cx + i, cy + j), f = q.fac, trap = TRAPS.includes(f.k) || f.k === 'sign'; u.chk = u.chk || {}; if (u.chk[key]) continue; if (r > 1 && !los(u, { x: cx + i, y: cy + j })) continue; u.chk[key] = 1;
      if (f.k === 'door') { if (d.scout) { f.found = 1; S.ver++; H.fx('puff', { x: cx + i, y: cy + j }); } continue; }
      if (trap ? d.scout && Math.random() < (has('trap3') ? .3 : .65) : Math.random() < (d.breaker ? .95 : .22)) { u.job = { x: cx + i, y: cy + j, t: 0 }; talk(u, trap ? 'disarm' : 'smash', .5); break; } } }
  }
  if (u.job) { u.job.t += dt; if (u.job.t > 10) u.job = null; }
  /* 行き先 */
  let gx, gy, home = u.flee || p.back || S.maou.carry;
  if (u.job) { gx = u.job.x; gy = u.job.y; } else if (home) { gx = ENT.x; gy = ENT.y; } else {
    if (S.dive) { const g = Dive.goal(u, p, cx, cy); if (!g) { if (u.x !== u.tx || u.y !== u.ty) walk(u, dt, () => null); return; } gx = g.x; gy = g.y; } else { if (!p.init) { p.init = 1; const n = md === 2 || p.legend || u.pers === 'brave' ? 0 : u.pers === 'lost' ? 3 : ri(0, 2); p.wps = wander(n); }
    if (p.wps.length && p.lead === u.id && dist(u, p.wps[0]) < 1.2) p.wps.shift();
    if (md === 2) p.wps.length = 0; const g = p.wps[0] || S.maou; gx = g.x; gy = g.y;
    if (md !== 2 && p.lead === u.id && Math.random() < dt) { const greedy = mates.some(m => m.pers === 'greedy'); for (let i = 0; i < S.tiles.length; i++) { const q = S.tiles[i]; if (facOk(q) && q.fac.k === 'chest' && !p.seen.includes(i)) { const c = { x: i % TW, y: (i / TW) | 0 }; if (dist(c, u) < (greedy ? 10 : 6) && field(c.x, c.y)[idx(cx, cy)] < (greedy ? 18 : 10)) { p.seen.push(i); if (!p.legend && Math.random() < (greedy ? 1 : .6)) { p.wps.unshift(c); talk(u, 'chest', 1, 1); } break; } } } }
    if (dist(u, S.maou) < 1.5 && los(u, S.maou)) { S.maou.fight = u.pid; H.battle(u.pid); return; } }
  }
  if (home && cx === ENT.x && cy === ENT.y && u.y < .3) {
    if (carrying) { S.phase = 'over'; H.over(); return; }
    S.raid.esc++; removeHero(u); return;
  }
  const f = field(gx, gy, md);
  /* 隊列：前衛が先、後衛は少し後ろ */
  let mul = carrying ? .55 : u.flee ? 1.15 : 1;
  if (!home && !u.job) { const my = f[idx(cx, cy)]; if (!d.front) { const fr = mates.find(m => HEROES[m.sp].front && dist(m, u) < 6); if (fr && f[idx(Math.round(fr.x), Math.round(fr.y))] >= my) mul = .45; } const back = Math.max(...mates.map(m => dist(m, u))); if (back > 5 && back < 14 && mates.every(m => f[idx(Math.round(m.x), Math.round(m.y))] >= my)) mul = .4; }
  const nt = tile(u.tx, u.ty);
  if (nt && nt.t !== T.FLOOR || (facOk(nt) && nt.fac.k === 'door' && !nt.fac.found)) { if (!u.digT) talk(u, 'dig', .3); u.digT = (u.digT || 0) + dt * (d.breaker ? 2 : 1); if (u.digT > (nt.t === T.DIRT ? 2.4 : 5) * (1 + (nt.rf || 0) * 1.6) * (md === 2 ? .4 : 1)) { u.digT = 0; if (nt.t === T.FLOOR) breakFac(u.tx, u.ty, u); else { const was = { t: nt.t }; setFloor(u.tx, u.ty); nt.hole = was; S.raid.holes = (S.raid.holes || 0) + 1; H.fx('dig', { x: u.tx, y: u.ty }); H.sfx('dig'); H.map(); } } return; }
  walk(u, dt, () => { let b = null, bv = f[idx(u.x, u.y)]; for (const e of D4) { const x = u.x + e[0], y = u.y + e[1]; if (!inB(x, y)) continue; const v = f[idx(x, y)] + stepCost(x, y, md) - 1 + Math.random() * .2; if (f[idx(x, y)] < f[idx(u.x, u.y)] && (b === null || v < bv)) { bv = v; b = [x, y]; } } return b; }, mul);
}
function wander(n) { const f = [], ok = reach(); S.tiles.forEach((t, i) => { if (t.t === T.FLOOR && i / TW > 4 && ok[i] < 999) f.push({ x: i % TW, y: (i / TW) | 0 }); }); const r = []; for (let i = 0; i < n; i++) r.push(pick(f)); return r; }
function enterTile(u, t, x, y, p) {
  if (!facOk(t) || t.fac.cd > 0 || (HEROES[u.sp].sneak && TRAPS.includes(t.fac.k) && t.fac.k !== 'cage' && Math.random() < .7)) return; const f = t.fac, boss = HEROES[u.sp].legend, dm = (has('trap1') ? 1.4 : 1) * (relic('needle') ? 1.25 : 1) * (1 + raidLv() * .1) * (S.dive ? S.dive.trapK : 1); if (u.pers === 'careful' && TRAPS.includes(f.k) && Math.random() < .35) { talk(u, 'dodge'); return; }
  const wear = () => { f.hp -= 1; f.cd = 1.2; if (f.hp <= 0) breakFac(x, y, null); };
  if (f.k === 'spike') { hurt(u, 10 * dm, null); wear(); if (!u.dead) talk(u, 'spike', .35); }
  else if (f.k === 'pit') { hurt(u, 9 * dm, null); u.st.stun = boss ? .5 : 2.5; f.cd = 2; wear(); if (!u.dead) talk(u, 'pit', 1, 1); }
  else if (f.k === 'sticky') { u.st.slow = 5; wear(); talk(u, 'sticky', .5); }
  else if (f.k === 'poison') { u.st.poison = 7; wear(); talk(u, 'poison', .5); }
  else if (f.k === 'chest') { hurt(u, 13 * dm, null); u.st.stun = boss ? .3 : 1.5; wear(); if (!u.dead) talk(u, 'fake', 1, 1); }
  else if (f.k === 'warp') { if (boss) return; wear(); f.cd = 5; H.fx('puff', u); u.x = u.tx = ENT.x; u.y = u.ty = 1; u.lx = ENT.x; u.ly = 1; H.fx('puff', u); talk(u, 'warp', 1, 1); }
  else if (f.k === 'sign') { if (p && !S.dive && !p.signed && !p.legend && !S.maou.carry) { p.signed = 1; p.wps = wander(2).concat(p.wps); talk(u, 'sign', 1, 1); wear(); } }
  else if (f.k === 'cage') { if (boss) return; if (!S.dive && S.caps.length >= prisonRoom()) { if (!S.raid.full) { S.raid.full = 1; H.say('捕獲おりが動いたけど、空いている牢屋がないよ！'); } u.st.stun = 1.5; f.cd = 4; return; } const r = u.hp / stat(u).hp, ch = S.dive ? (r < .35 ? .5 : 0) : (1 - r) * .95 + .25 + (has('cap1') ? .2 : 0); if (Math.random() < ch) { capture(u, '捕獲おり'); } else { talk(u, 'dodge', 1, 1); u.st.slow = 2; } wear(); }
}
/* 連れ去りの開始 */
function kidnap(pid) { const m = members(pid).filter(u => u.hp > 0); if (!m.length) return; S.maou.carry = m[0].id; S.maou.hp = 0; S.parties.forEach(p => p.back = 1); S.units.forEach(u => { u.job = null; }); talk(m[0], 'carry', 1, 1); H.sfx('raid'); H.toast('魔王さまが連れ去られた！'); H.say('たいへん！ 運んでいるパーティを、地上に出る前に全滅させて！'); }
