'use strict';
/* 地上とダンジョンの描画。カメラは、遊ぶ人が動かしたときだけ動く */
const cv = document.getElementById('cv'), cx2 = cv.getContext('2d');
const base = document.createElement('canvas'), bg = base.getContext('2d'), skyCv = document.createElement('canvas');
let tkeys = [], skyKey = '', anim = 0, mapT = 0; const FX = [], SKY = 112; // SKY=地上の高さ
const cam = { x: 0, y: 0, z: 1, fit: 1, w: 0, h: 0, d: 1 };
H.fx = (k, o) => { if (FX.length < 160) FX.push({ k, x: o.x, y: o.y, v: o.v, sp: o.sp, side: o.side, x2: o.x2, y2: o.y2, t: 0 }); };
H.map = () => { mapT = 0; };
H.newMap = () => { base.width = TW * 16; base.height = TH * 16; tkeys = []; skyKey = ''; mapT = 0; cam.fresh = 1; };
const ZCOL = [['#5a4038', '#48332f', '#6e5044'], ['#405058', '#33414b', '#54686c'], ['#6e3c34', '#582f2e', '#884c3c'], ['#554060', '#44324f', '#6c5274'], ['#5a555c', '#48444c', '#716c70']];
const hash = (x, y, k) => { let h = (x * 374761 + y * 668265 + k * 1442695) | 0; h = (h ^ (h >> 13)) * 1274126; return ((h ^ (h >> 16)) >>> 0) % 1000 / 1000; };
/* ---------- カメラ ---------- */
function resize() {
  const st = document.getElementById('stage'), w = st.clientWidth, h = st.clientHeight; if (!w || !h) return; const d = Math.min(2, window.devicePixelRatio || 1);
  cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * d); cv.height = Math.round(h * d); const wide = cam.z / cam.fit; cam.w = w; cam.h = h; cam.d = d; cam.fit = Math.min(w / (TW * TS), h / (TH * TS + SKY)); cam.z = cam.fit * wide;
  if (cam.fresh) { cam.fresh = 0; camHome(); } clampCam();
}
/* はじめの見え方：指で押せる大きさになるように、入口を中心に映す */
function camHome() { const touch = matchMedia('(pointer:coarse)').matches || cam.h < 460; cam.z = Math.max(cam.fit, (touch ? 26 : 25) / TS); camTo(ENT.x, 4); }
function camTo(x, y) { cam.x = x * TS + 16; cam.y = y * TS + 16; clampCam(); }
function clampCam() {
  cam.z = clamp(cam.z, cam.fit, Math.max(cam.fit, 2.2)); const vw = cam.w / cam.z / 2, vh = cam.h / cam.z / 2, W = TW * TS, B = TH * TS;
  cam.x = vw * 2 >= W ? W / 2 : clamp(cam.x, vw, W - vw); cam.y = vh * 2 >= B + SKY ? (B - SKY) / 2 : clamp(cam.y, vh - SKY, B - vh);
}
function zoomAt(k, px, py) { const wx = cam.x + (px - cam.w / 2) / cam.z, wy = cam.y + (py - cam.h / 2) / cam.z; cam.z = clamp(cam.z * k, cam.fit, Math.max(cam.fit, 2.2)); cam.x = wx - (px - cam.w / 2) / cam.z; cam.y = wy - (py - cam.h / 2) / cam.z; clampCam(); }
const toCell = (px, py) => { const fx = (cam.x + (px - cam.w / 2) / cam.z) / TS, fy = (cam.y + (py - cam.h / 2) / cam.z) / TS; return { x: Math.floor(fx), y: Math.floor(fy), fx: fx - .5, fy: fy - .5 }; };
/* ---------- 地上の絵(16倍率のドット) ---------- */
const SKYS = {
  day: { s: ['#7fb0c4', '#98c2cc', '#b8d4cc'], sun: '#f6ecc0', far: '#7d9ca4', hill: '#6d9264', near: '#567c4a', grass: '#79a850', dark: '#4a6b3e', wall: '#d8ccb4', roof: '#b0604c', win: '#5c5466', cloud: '#dce8e4' },
  eve: { s: ['#8c7494', '#c08a88', '#e0ac88'], sun: '#f4d08c', far: '#80688a', hill: '#6c6a5c', near: '#54603f', grass: '#7c8c48', dark: '#454f36', wall: '#d0b49c', roof: '#94503f', win: '#f0cc78', cloud: '#e4bca4' },
  night: { s: ['#1e2140', '#2a2f54', '#3a4268'], sun: '#ece8cc', far: '#2c3458', hill: '#28384a', near: '#24403c', grass: '#38583f', dark: '#1e332f', wall: '#6c6c84', roof: '#4c3c5c', win: '#f0cc78', cloud: '#3f4870', stars: 1 },
};
function skyTone() { if (S.mode === 'A') return ['day', 'day', 'eve', 'eve', 'night'][S.ch]; return isLegendWave() ? 'night' : ['day', 'eve', 'night'][Math.floor(S.wave / 2) % 3]; }
function paintSky(g, w, h, tone, ex) {
  const p = SKYS[tone], R = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), a, b); }, gy = h - 9;
  p.s.forEach((c, i) => R(c, 0, i * 14, w, h)); for (let i = 0; i < w; i += 3) { if (hash(i, 1, 3) < .5) R(p.s[1], i, 13, 3, 1); if (hash(i, 2, 3) < .5) R(p.s[2], i, 27, 3, 1); }
  if (p.stars) for (let i = 0; i < w / 9; i++) R('#c8cce0', hash(i, 4, 4) * w, hash(i, 5, 4) * 24, 1, 1);
  R(p.sun, w * .8, 5, 6, 8); R(p.sun, w * .8 - 1, 6, 8, 6);
  for (let x = 0; x < w; x++) { const m = 14 + Math.sin(x * .05) * 5 + Math.abs(((x * .8) % 34) - 17) * .5; R(p.far, x, gy - m, 1, m); }
  for (let x = 0; x < w; x++) { const m = 8 + Math.sin(x * .035 + 2) * 5 + Math.sin(x * .11) * 1.5; R(p.hill, x, gy - m, 1, m); }
  /* 城 */
  const cx = Math.round(w * .16), cy = gy - 13; R(p.wall, cx, cy - 8, 24, 16); [[-3, 16], [9, 21], [21, 16]].forEach(([o, t]) => { R(p.wall, cx + o, cy + 8 - t - 3, 6, t + 3); for (let i = 0; i < 4; i++) R(p.roof, cx + o + i - 1 + 0, cy + 4 - t - i, 8 - i * 2, 1); R(p.win, cx + o + 2, cy + 9 - t, 2, 3); }); R(p.win, cx + 10, cy + 3, 4, 5); for (let i = 0; i < 24; i += 4) R(p.wall, cx + i, cy - 10, 2, 2);
  for (let x = 0; x < w; x++) { const m = 2 + Math.sin(x * .06 + 1) * 2; R(p.near, x, gy - m, 1, m + 1); }
  /* 村と木 */
  const house = (x, s) => { R(p.wall, x, gy - 6, 9 + s, 7); for (let i = 0; i < 5; i++) R(p.roof, x - 1 + i, gy - 7 - i, 11 + s - i * 2, 1); R(p.win, x + 2, gy - 4, 2, 2); R(p.dark, x + 6, gy - 4, 2, 5); };
  [.31, .35, .4].forEach((k, i) => house(Math.round(w * k), i));
  const tree = (x, s) => { R('#5c4438', x + 2, gy - 4, 2, 5); R(p.dark, x, gy - 9 - s, 6, 6 + s); R(p.dark, x + 1, gy - 11 - s, 4, 2); R(p.near, x + 1, gy - 9 - s, 2, 2); };
  for (let i = 0; i < w / 15; i++) { const x = Math.round(hash(i, 8, 2) * w); if (Math.abs(x - ex) > 16 && !(x > ex && x < ex + 100) && !(x > w * .12 && x < w * .46)) tree(x, i % 4); }
  /* 草原・道・入口 */
  R(p.grass, 0, gy, w, 10); for (let i = 0; i < w / 3; i++) R(hash(i, 9, 1) < .6 ? p.near : '#d8c468', hash(i, 6, 6) * w, gy + 1 + hash(i, 7, 7) * 7, 2, 1); R('#a08c68', 0, gy + 3, w, 3); for (let i = 0; i < w / 6; i++) R('#8a7658', hash(i, 3, 9) * w, gy + 3 + (i % 3), 3, 1);
  R('#6a625e', ex - 12, gy - 8, 24, 17); R('#6a625e', ex - 9, gy - 11, 18, 4); R('#8a827a', ex - 9, gy - 11, 10, 2); R('#8a827a', ex - 12, gy - 7, 3, 6); R('#2a2029', ex - 7, gy - 5, 14, 14); R('#2a2029', ex - 5, gy - 7, 10, 3);
  /* 「おひるね中」の立て札 */
  R('#6b4a34', ex - 21, gy - 3, 2, 7); R('#b48854', ex - 26, gy - 9, 12, 7); R('#5c4030', ex - 24, gy - 7, 3, 1); R('#5c4030', ex - 22, gy - 6, 1, 1); R('#5c4030', ex - 23, gy - 5, 3, 1); R('#5c4030', ex - 18, gy - 7, 2, 1); R('#5c4030', ex - 18, gy - 5, 2, 1);
}
function drawSky(g) {
  const tone = skyTone(), key = tone + TW; if (key !== skyKey) { skyKey = key; skyCv.width = TW * 16; skyCv.height = SKY / 2; paintSky(skyCv.getContext('2d'), TW * 16, SKY / 2, tone, ENT.x * 16 + 8); }
  g.drawImage(skyCv, 0, -SKY, TW * TS, SKY); const W = TW * TS; g.fillStyle = SKYS[tone].cloud;
  for (let i = 0; i < TW / 9; i++) { const x = ((hash(i, 1, 7) * W + anim * (2 + i % 3)) % (W + 80)) - 60, y = -SKY + 8 + hash(i, 2, 7) * 26; g.fillRect(Math.round(x), y, 44, 6); g.fillRect(Math.round(x) + 8, y - 4, 24, 4); }
  /* 勇者たちの野営地：準備中は次の襲撃、襲撃中はまだ入っていない人が並ぶ */
  const cx = ENT.x * TS + 78; g.drawImage(sprite('tent'), cx + 6, -52, 40, 40); const wait = S.phase === 'prep' && S.plan ? S.plan.flatMap(p => p.m) : S.pend.map(p => p.sp); if (wait.length) { g.fillStyle = '#7c5838'; g.fillRect(cx - 14, -13, 14, 3); g.fillStyle = '#e89a4c'; g.fillRect(cx - 11, -20 - Math.sin(anim * 2), 8, 8); g.fillStyle = '#f4d880'; g.fillRect(cx - 9, -16, 4, 4); }
  wait.slice(0, 14).forEach((sp, i) => g.drawImage(sprite(HEROES[sp].spr), cx + 48 + i * 22, -41 + (i % 2) * 7 + (S.phase === 'raid' ? Math.sin(anim * 5 + i) : 0), 30, 30));
}
/* ---------- 地面 ---------- */
const flo = (x, y) => isFloor(x, y) ? 1 : 0;
function drawBase() { // 変わったマスだけ描き直す
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const i = y * TW + x, t = S.tiles[i], k = t.t + t.z * 8 + t.n * 64 + t.fl * 1024 + (flo(x, y - 1) + flo(x, y + 1) * 2 + flo(x - 1, y) * 4 + flo(x + 1, y) * 8) * 4096 + (t.rf || 0) * 65536; if (tkeys[i] !== k) { tkeys[i] = k; drawTile(x, y, t); } }
}
function drawTile(x, y, t) {
  const px = x * 16, py = y * 16, R = (c, a, b, w, h) => { bg.fillStyle = c; bg.fillRect(a, b, w, h); };
  if (t.t === T.FLOOR) {
    const c = t.fl === 1 ? ['#315a72', '#3d6d86', '#28495f'] : t.fl === 2 ? ['#a04a2c', '#c86c34', '#803828'] : ['#2a2029', '#33272f', '#241b24']; R(c[0], px, py, 16, 16);
    for (let i = 0; i < 6; i++) R(c[1 + (i & 1)], px + Math.floor(hash(x, y, i) * (t.fl ? 12 : 14)), py + Math.floor(hash(x, y, i + 9) * 15), t.fl ? 4 : 2, 1); if (y > 0 && !flo(x, y - 1)) R('#150f19', px, py, 16, 3);
  } else if (t.t === T.WATER || t.t === T.LAVA) {
    const c = t.t === T.WATER ? ['#2e6a8c', '#5aa4c0', '#234f70'] : ['#c4582c', '#f0a448', '#96402a']; R(c[0], px, py, 16, 16); for (let i = 0; i < 7; i++) R(c[1 + (i & 1)], px + Math.floor(hash(x, y, i) * 11), py + Math.floor(hash(x, y, i + 9) * 15), 5, 1);
  } else {
    const c = t.t === T.ROCK ? ['#3a343f', '#2e2933', '#4b444f'] : ZCOL[t.z]; R(c[0], px, py, 16, 16);
    for (let i = 0; i < 9; i++) R(c[1 + (i & 1)], px + Math.floor(hash(x, y, i) * 13), py + Math.floor(hash(x, y, i + 9) * 14), 2 + (i % 3 === 0), 1 + (i % 2));
    if (t.t === T.DIRT) for (let i = 0; i < Math.ceil(t.n * .8); i++) { const a = px + 1 + Math.floor(hash(x, y, i + 30) * 13), b = py + 1 + Math.floor(hash(x, y, i + 50) * 13); R(t.n >= 7 ? '#e0c860' : '#8fb04c', a, b, 2, 2); R(t.n >= 7 ? '#a8863c' : '#5f8038', a, b + 1, 1, 1); }
    if (flo(x, y + 1)) { R(c[2], px, py + 11, 16, 1); R(c[1], px, py + 12, 16, 4); } if (flo(x - 1, y)) R(c[2], px, py, 1, 16); if (flo(x + 1, y)) R(c[2], px + 15, py, 1, 16); if (flo(x, y - 1)) R(c[2], px, py, 16, 1);
    if (t.rf) { const m = t.rf > 1 ? ['#8a8c98', '#c4c8d0', '#5a5c68'] : ['#94704c', '#c09868', '#64482f']; R(m[2], px, py, 16, 16); for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) { const a = Math.max(0, i * 8 + (j % 2) * 4), b = Math.min(16, i * 8 + (j % 2) * 4 + 7); if (b > a) { R(m[0], px + a, py + j * 4, b - a, 3); R(m[1], px + a, py + j * 4, b - a, 1); } } }
    if (y === 0) for (let i = 0; i < 6; i++) R('#5c4a40', px + i * 3, py, 2, 1 + Math.floor(hash(x, i, 4) * 5)); // 草の根
  }
}
function drawUnit(u) {
  const big = u.sp === 'densetsu' || u.sp === 'chitei' || u.sp === 'yoru' ? 1.4 : 1, sz = 32 * big, off = ((u.id * 7) % 9 - 4) * 1.3; let x = u.x * TS + 16 + off, y = u.y * TS + 30 + ((u.id * 5) % 7 - 3);
  const mv = u.x !== u.tx || u.y !== u.ty, bob = Math.sin(anim * (mv ? 11 : 3) + u.id) * (mv ? 2 : 1); if (u.lunge > 0) { u.lunge -= 1 / 60; y -= 3; }
  const g = cx2; g.fillStyle = 'rgba(10,6,14,.35)'; g.beginPath(); g.ellipse(x, y, 11 * big, 3.5, 0, 0, 7); g.fill();
  g.save(); g.translate(x, y - (mv ? Math.abs(bob) : 0)); if (u.face < 0) g.scale(-1, 1); g.scale(1, mv ? 1 : 1 + bob * .02); if (u.hit > 0) g.globalAlpha = .65; g.drawImage(sprite(unitSpr(u)), -sz / 2, -sz, sz, sz); g.restore();
  const m = stat(u).hp, r = clamp(u.hp / m, 0, 1), top = y - sz - 4; if (r < .99 || u.kind === 'hero') { g.fillStyle = '#150f19'; g.fillRect(x - 13, top, 26, 5); g.fillStyle = u.side === 'h' ? '#e07a5c' : '#8fc45a'; g.fillRect(x - 12, top + 1, 24 * r, 3); }
  if (u.kind === 'thrall') { g.strokeStyle = '#b48ad0'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 14, 5, 0, 0, 7); g.stroke(); }
  if (u.fav) { g.fillStyle = '#e8b84c'; g.fillRect(x - 3, top - 7, 6, 4); g.fillRect(x - 1, top - 9, 2, 8); }
  if (u.cast > 0) { g.fillStyle = '#150f19'; g.fillRect(x - 16, top - 8, 32, 6); g.fillStyle = '#90d0c8'; g.fillRect(x - 15, top - 7, 30 * Math.min(1, u.cast / 3), 4); }
  const s = []; if (u.st.poison) s.push('#a070c0'); if (u.st.slow) s.push('#68b8c8'); if (u.st.stun) s.push('#f0e0a0'); s.forEach((c, i) => { g.fillStyle = c; g.fillRect(x + 14, top + 6 + i * 6, 4, 4); });
  if (u.id === S.maou.carry) g.drawImage(sprite('maou', Prof.look), x - 16, y - 52, 32, 32);
}
let bubs = [];
function bubbleDraw(x, y, tx) {
  const g = cx2, f = Math.max(13, 11.5 / cam.z), h = f * 1.5; g.font = f + 'px "DotGothic16","BIZ UDGothic","MS Gothic",monospace'; const w = g.measureText(tx).width + f; x = clamp(x, w / 2 + 3, TW * TS - w / 2 - 3); y = Math.max(y, h + 6 - SKY); while (bubs.some(b => Math.abs(b.y - y) < h + 6 && Math.abs(b.x - x) < (b.w + w) / 2)) y += h + 6; bubs.push({ x, y, w });
  g.fillStyle = '#1d1626'; g.fillRect(x - w / 2 - 2, y - h - 2, w + 4, h + 4); g.fillStyle = '#f4ecd8'; g.fillRect(x - w / 2, y - h, w, h); g.fillRect(x - 3, y, 6, 4); g.fillStyle = '#2b2028'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tx, x, y - h / 2 + 1);
}
function render(dt) {
  if (!S || !cam.w) return; if (cam.fresh) resize(); anim += dt; if (--mapT <= 0) { mapT = 8; drawBase(); }
  const g = cx2, k = cam.z * cam.d; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1b1420'; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, cv.width / 2 - cam.x * k, cv.height / 2 - cam.y * k); g.imageSmoothingEnabled = false; g.textBaseline = 'middle';
  drawSky(g); g.drawImage(base, 0, 0, TW * TS, TH * TS);
  const vx = cam.w / cam.z / 2 + 48, vy = cam.h / cam.z / 2 + 60, seen = (x, y) => Math.abs(x - cam.x) < vx && Math.abs(y - cam.y) < vy; // 画面の外は描かない
  for (let i = 0; i < S.tiles.length; i++) { const f = S.tiles[i].fac; if (!f) continue; const x = (i % TW) * TS, y = ((i / TW) | 0) * TS; if (!seen(x, y)) continue; g.globalAlpha = f.cd > 0 && !f.broken ? .6 : 1; g.drawImage(sprite(f.broken ? 'rubble' : f.k), x, y, 32, 32); g.globalAlpha = 1;
    const mx = facMax(f.k); if (!f.broken && f.hp < mx) { g.fillStyle = '#150f19'; g.fillRect(x + 4, y + 28, 24, 4); g.fillStyle = '#d8b860'; g.fillRect(x + 5, y + 29, 22 * f.hp / mx, 2); } }
  let n = 0; for (let i = 0; i < S.tiles.length && n < S.caps.length; i++) { const f = S.tiles[i].fac; if (f && !f.broken && f.k === 'prison') for (let j = 0; j < 2 && n < S.caps.length; j++) g.drawImage(sprite(HEROES[S.caps[n++].sp].spr), (i % TW) * TS + 6 + j * 9, ((i / TW) | 0) * TS + 11, 16, 16); }
  /* 魔王と寝床 */
  const m = S.maou, mx = m.x * TS, my = m.y * TS; g.fillStyle = '#5a3c50'; g.fillRect(mx + 1, my + 18, 30, 13); g.fillStyle = '#8a5c70'; g.fillRect(mx + 1, my + 18, 30, 3); g.fillStyle = '#e8dcc4'; g.fillRect(mx + 3, my + 14, 9, 6);
  if (!m.carry) { g.drawImage(sprite('maou', Prof.look), mx, my - 5 + Math.sin(anim * 1.6), 32, 32); if (S.phase === 'prep') { g.fillStyle = '#e8dcc4'; g.font = '13px monospace'; const k = (anim * .5) % 1; g.globalAlpha = 1 - k; g.fillText('z', mx + 28 + k * 5, my - 2 - k * 12); g.globalAlpha = 1; } }
  const us = S.units.filter(u => seen(u.x * TS, u.y * TS)).sort((a, b) => a.y - b.y); us.forEach(drawUnit);
  for (const f of FX) drawFx(f, dt); for (let i = FX.length; i--;) if (FX[i].t > 1.1) FX.splice(i, 1);
  bubs = []; us.forEach(u => { if (u.sayT > 0 && bubs.length < 2) bubbleDraw(u.x * TS + 16, u.y * TS - 8, u.say); });
  UI.overlay(g); drawMini(g);
}
/* 小さな全体図：拡大しているときだけ出る。押すとそこへ動く */
const mini = { on: 0 };
function drawMini(g) {
  mini.on = cam.z > cam.fit * 1.12; if (!mini.on) return; const s = Math.min(3, Math.max(1.6, cam.w * .2 / TW)), w = TW * s, h = TH * s, x = cam.w - w - 8, y = 8; Object.assign(mini, { x, y, w, h, s }); g.setTransform(cam.d, 0, 0, cam.d, 0, 0);
  g.fillStyle = '#5b4648'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.drawImage(base, x, y, w, h); const dot = (c, a, b, r) => { g.fillStyle = c; g.fillRect(x + (a + .5) * s - r / 2, y + (b + .5) * s - r / 2, r, r); };
  for (const u of S.units) dot(u.side === 'h' ? '#ff9070' : '#a8dc70', u.x, u.y, u.side === 'h' ? 4 : 2); const c = S.maou.carry && S.units.find(u => u.id === S.maou.carry); dot('#d8a0f0', c ? c.x : S.maou.x, c ? c.y : S.maou.y, 5);
  g.strokeStyle = '#f1e9d6'; g.lineWidth = 1; const vw = cam.w / cam.z / TS * s, vh = cam.h / cam.z / TS * s, vx = x + cam.x / TS * s - vw / 2, vy = y + cam.y / TS * s - vh / 2; g.save(); g.beginPath(); g.rect(x - 1, y - 1, w + 2, h + 2); g.clip(); g.strokeRect(vx, vy, vw, vh); g.restore();
}
const FXD = { num: .8, dig: .4, egg: 1.1, soul: 1.1, puff: .5, break: .6, heart: .9, heal: .7, evo: 1, capture: .8, steam: .9, slash: .18, shot: .25 };
function drawFx(f, dt) {
  f.t += dt; const g = cx2, d = FXD[f.k] || .5, p = f.t / d; if (p >= 1) { f.t = 9; return; } const x = f.x * TS + 16, y = f.y * TS + 12; g.globalAlpha = Math.min(1, 2 - p * 2);
  const dots = (c, n, r, up = 0) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * 6.28; g.fillRect(x + Math.cos(a) * r * p - 2, y + Math.sin(a) * r * p - 2 - up * p, 4, 4); } };
  if (f.k === 'num' || f.k === 'soul') { g.font = Math.max(15, 12 / cam.z) + 'px "BIZ UDGothic","MS Gothic",monospace'; g.textAlign = 'center'; const s = f.k === 'soul' ? '養分+' + f.v : f.v, yy = y - 10 - p * 16; g.fillStyle = '#1d1626'; g.fillText(s, x + 1, yy + 1); g.fillStyle = f.k === 'soul' ? '#b8dc70' : f.side === 'h' ? '#f8ecc8' : '#f0a080'; g.fillText(s, x, yy); }
  else if (f.k === 'egg') g.drawImage(sprite(f.sp), x - 16, y - 16 - p * 24, 32, 32); else if (f.k === 'dig') dots('#8a6a58', 5, 16); else if (f.k === 'break') dots('#a89c94', 8, 22); else if (f.k === 'heart') dots('#e8a0b0', 3, 8, 18); else if (f.k === 'heal') dots('#a8dc90', 4, 12, 12); else if (f.k === 'evo') dots('#e8cc80', 10, 28); else if (f.k === 'capture') dots('#c89848', 10, 24); else if (f.k === 'steam') dots('#d8d4e0', 12, 50); else if (f.k === 'puff') dots('#c4b8b0', 6, 16);
  else if (f.k === 'slash') { g.strokeStyle = '#f0e8d0'; g.lineWidth = 2; g.beginPath(); g.arc(f.x2 * TS + 16, f.y2 * TS + 14, 10, p * 3, p * 3 + 1.8); g.stroke(); }
  else if (f.k === 'shot') { g.fillStyle = f.side === 'h' ? '#f0c878' : '#a8d8c0'; g.fillRect((f.x + (f.x2 - f.x) * p) * TS + 13, (f.y + (f.y2 - f.y) * p) * TS + 11, 6, 6); }
  g.globalAlpha = 1;
}
