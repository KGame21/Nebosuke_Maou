'use strict';
/* 絵を取り出す・描く。絵そのものは art.js(design/ で描いたもの) */
const MAOU_LOOKS = {
  std: { n: 'いつもの寝間着' }, moss: { n: '苔むした寝間着', p: { a: '#5a9450', c: '#3c6c3c' } }, sea: { n: '水底の寝間着', p: { a: '#4a88b8', c: '#2c5c8c' } },
  ember: { n: '残り火の寝間着', p: { a: '#c05c44', c: '#8c3430' } }, snow: { n: '白い寝間着', p: { a: '#d8d4e4', c: '#a8a4c0', t: '#88a8e0' } }, gold: { n: '黄金の寝間着', p: { a: '#d8a83c', c: '#a8742c', t: '#e05c50' } },
};
const _cache = {};
/* id の絵を1度だけ描いて取っておく。nw,nh は絵の大きさ、sq は正方形のアイコン用 */
function sprite(id, look) {
  if (look === 'std' || !look || !id.startsWith('maou')) look = ''; const key = id + '|' + look; if (_cache[key]) return _cache[key];
  const a = ART[id] || ART.rubble, g = new ART_KIT.Px(a.s, a.s, a.W || a.s, a.oy || 0); if (look) ART_KIT.maou(g, id === 'maou' ? 'nem' : id.slice(5), MAOU_LOOKS[look].p); else a.d(g); g.ink();
  let x0 = 0, y0 = 0, x1 = a.s - 1, y1 = a.s - 1; if (!a.fix) { x0 = y0 = 999; x1 = y1 = 0; g.c.forEach((c, i) => { if (!c) return; const x = i % a.s, y = (i / a.s) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'), im = q.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = g.c[(y + y0) * a.s + x + x0]; if (v) { const n = parseInt(v.slice(1), 16), i = (y * w + x) * 4; im.data[i] = n >> 16; im.data[i + 1] = n >> 8 & 255; im.data[i + 2] = n & 255; im.data[i + 3] = 255; } }
  q.putImageData(im, 0, 0); c.nw = w; c.nh = h; return _cache[key] = c;
}
/* 箱(x,y,w,h)の中に、下をそろえて縦横比のまま描く。縮めるときだけなめらかにする */
function put(g, id, x, y, w, h = w, look) {
  const c = sprite(id, look), k = Math.min(w / c.nw, h / c.nh), sw = c.nw * k, sh = c.nh * k, m = g.getTransform(); g.imageSmoothingEnabled = k * Math.hypot(m.a, m.b) < 1.7; g.drawImage(c, x + (w - sw) / 2, y + h - sh, sw, sh); g.imageSmoothingEnabled = false;
}
/* マップの上での大きさ。大きな魔物ほど大きいが、通路をふさぎすぎないように抑える */
const worldK = c => { const h = Math.max(c.nh, c.nw * .8); return (h <= 64 ? h * .64 : 41 + (h - 64) * .5) / h; };
const _urls = {};
function spriteImg(id, size = 32, look = '', cls = '') {
  const c = sprite(id, look), key = id + '|' + look; if (!_urls[key]) { const m = Math.max(c.nw, c.nh), q = document.createElement('canvas'); q.width = q.height = m; q.getContext('2d').drawImage(c, (m - c.nw) >> 1, m - c.nh); _urls[key] = [q.toDataURL(), m]; }
  const fine = size * Math.min(2, window.devicePixelRatio || 1) < _urls[key][1] * 1.7; return `<img class="px ${fine ? 'fine' : ''} ${cls}" src="${_urls[key][0]}" width="${size}" height="${size}" alt="">`;
}
/* 起動後のあいた時間に、よく使う絵を先に描いておく */
function warmSprites() { const l = Object.keys(ART); const go = () => { const t = performance.now(); while (l.length && performance.now() - t < 8) sprite(l.shift()); if (l.length) setTimeout(go, 40); }; setTimeout(go, 300); }
/* 勇者の絵：職業と性別で決まる */
const heroSpr = (sp, sex) => { const f = sp + '_f', m = sp + '_m'; return sex === 'f' ? (ART[f] ? f : m) : ART[m] ? m : f; };
