'use strict';
/* 魔王のコマンド戦闘。計算だけを行い、表示は ui.js が受け持つ */
const Battle = {
  start(pid) {
    const foes = S.units.filter(u => u.kind === 'hero' && u.hp > 0 && u.pid === pid && dist(u, S.maou) < 5).slice(0, 4);
    return { pid, foes, turn: 1, helped: 0, over: '', guard: 0, log: [`${foes[0].name}たちが寝床にふみこんできた！`] };
  },
  helpers() { return S.units.filter(u => u.side === 'm' && u.hp > 0 && dist(u, S.maou) < 4.5).sort((a, b) => stat(b).atk - stat(a).atk).slice(0, 3); },
  atk() { return 11 + (has('maou4') ? 8 : 0) + S.wave * .7; },
  mag() { return 9 + (has('maou4') ? 8 : 0) + S.wave * .6; },
  can(b, c) {
    if (c === 'ball') return has('maou2') && S.maou.mp >= 4; if (c === 'drain') return has('maou3') && S.maou.mp >= 5;
    if (c === 'scare') return S.maou.mp >= 2; if (c === 'help') return this.helpers().length > 0 && b.turn - b.helped >= 2 || (b.helped === 0 && this.helpers().length > 0); return true;
  },
  hit(b, t, v, log) {
    v = Math.max(1, Math.round(v * rnd(.85, 1.15) - stat(t).def * .4)); t.hp -= v; b.anim = b.anim || []; b.anim.push({ id: t.id, v }); log.push(`${t.name}に${v}のダメージ！`);
    if (t.hp <= 0) { log.push(`${t.name}はたおれた。`); killHero(t); b.foes = b.foes.filter(f => f !== t); }
  },
  /* 1ターン進める。c はコマンド、ti はねらう相手の番号 */
  turnGo(b, c, ti = 0) {
    const log = [], m = S.maou; b.anim = []; b.guard = 0; const live = b.foes, t = live[Math.min(ti, live.length - 1)];
    if (c === 'atk') { log.push('ネムルのまくら投げ！'); this.hit(b, t, this.atk(), log); }
    else if (c === 'ball') { m.mp -= 4; log.push('ネムルはくらやみ玉をころがした！'); live.slice().forEach(f => this.hit(b, f, this.mag(), log)); }
    else if (c === 'drain') { m.mp -= 5; log.push('ネムルはいのちを吸いとった！'); this.hit(b, t, this.mag() * 1.3, log); m.hp = Math.min(maouMax(), m.hp + this.mag()); }
    else if (c === 'scare') { m.mp -= 2; log.push('ネムルは寝起きの顔ですごんだ！'); live.forEach(f => { const p = HEROES[f.sp].legend ? .1 : f.pers === 'coward' ? .85 : f.pers === 'brave' ? .25 : .45; if (Math.random() < p) { f.skip = 1; log.push(`${f.name}はすくみあがった。`); } }); }
    else if (c === 'guard') { b.guard = 1; m.mp = Math.min(maouMp(), m.mp + 2); log.push('ネムルはふとんにもぐった。(MPが少し回復)'); }
    else if (c === 'help') { b.helped = b.turn; log.push('ネムルは手下を呼んだ！'); for (const h of this.helpers()) { if (!b.foes.length) break; log.push(`${unitName(h)}の攻撃！`); this.hit(b, pick(b.foes), stat(h).atk * 1.2, log); } }
    if (!b.foes.length) { b.over = 'win'; log.push('寝床を守りきった！'); return b.log = log; }
    for (const f of b.foes) {
      if (f.skip) { f.skip = 0; log.push(`${f.name}は動けない。`); continue; } const d = HEROES[f.sp], hurtF = b.foes.filter(x => x.hp < stat(x).hp * .5);
      if (d.heal && hurtF.length && Math.random() < .6) { const x = hurtF[0]; x.hp = Math.min(stat(x).hp, x.hp + d.heal * (1 + f.lv * .1)); log.push(`${f.name}は${x.name}を回復した。`); continue; }
      const v = Math.max(1, Math.round(stat(f).atk * rnd(.8, 1.15) * (b.guard ? .4 : 1))); m.hp -= v; b.anim.push({ id: 'maou', v }); log.push(`${f.name}の攻撃！ ネムルに${v}のダメージ。`);
      if (m.hp <= 0) { m.hp = 0; b.over = 'lose'; log.push('ネムルは力つきて、ぐうぐう眠ってしまった…。'); break; }
    }
    if (!b.over && b.foes.length && Math.random() < .55) { const f = pick(b.foes); log.push(`${f.name}「${lineFor(f, BATTLE_LINES)}」`); }
    b.turn++; return b.log = log;
  },
  finish(b) { delete S.maou.fight; if (b.over === 'win') H.stat('maouWin'); else kidnap(b.pid); },
};
