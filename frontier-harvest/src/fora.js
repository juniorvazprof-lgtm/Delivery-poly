// Lado de fora e corpo do jogador: vida, ar, veículo e ninho de insetos. Entra no protótipo de Sim.
import { ENEMY, PLACES, WRECK, MINE_HITS, DT } from './sim.js'; import { cellOf, clear } from './nav.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2, angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// ar: segundos do cilindro do veículo. perto: distância em que a mangueira alcança o exotraje
export const ROVER = { ar: 240, v: 13.5, perto: 10, r: 1.15 }, HP = 100, EXPO = 5, DUNAS = 50;
export const fora = {
  // ------------------------------------------------ vida: sem redoma fechada, só o exotraje, o meca ou o veículo protegem
  get far() { return !!this.gear.jipe; },
  get safe() { return this.in || this.drv || !!this.gear.traje; },
  exposed() { return !this.safe && !this.outside(this.p) && this.breach?.open > 0 && (this.phase === 'invasao' || this.phase === 'calma'); },
  hurtMe(d) { if (this.in || this.grace > 0) return; this.hp -= d * this.D.dmg * (this.drv ? .5 : 1); this.hurtT = .25; this.hpT = 4; if (this.hp <= 0) this.faint(); },
  faint(ar) { // desmaio: o Bolt arrasta o dono para um lugar seguro, e o resgate custa um décimo dos créditos
    const p = this.p, out = this.outside(p), v = Math.min(150, Math.floor(this.money * .1)); this.money -= v; this.hp = 50; this.grace = 6; this.hurtT = 0; this.route = null; this.gun.aimT = 0; this.emit('faint', { x: p.x, z: p.z }); if (v) this.gain('moeda', -v);
    this.drv = false; if (out) this.tow(1);
    if (!out && this.mechHp > 0) { this.in = true; this.say('Você desmaiou. O Bolt levou você ao Ferrugem', 'bad'); return; }
    Object.assign(p, out ? { x: 4 - this.R, z: 0 } : { x: -10, z: -5 }, { vx: 0, vz: 0, stun: 1.2 }); if (ar) return; this.say('Você desmaiou. O Bolt trouxe você de volta', 'bad');
  },
  tow(all) { // o que ficou largado lá fora volta para a fazenda ao anoitecer, para ninguém defender sem o meca
    const p = this.p, m = this.m, v = this.rover; if (!this.in && this.outside(m) && (all || Math.hypot(p.x - m.x, p.z - m.z) > 15)) Object.assign(m, { x: -11, z: 15, vx: 0, vz: 0, heat: 0, hot: false });
    if (v && !this.drv && this.outside(v) && (all || !this.outside(p))) Object.assign(v, { x: PLACES.garagem.x, z: PLACES.garagem.z, dir: -Math.PI / 2, v: 0 });
  },
  stepBody() {
    const p = this.p; this.grace = Math.max(0, this.grace - DT); this.hurtT = Math.max(0, this.hurtT - DT); this.hpT -= DT;
    if (this.exposed() && !(this.grace > 0)) { this.teach('protecao'); if (!this.expo) { this.expo = true; this.emit('deny'); } this.hp -= EXPO * DT; this.hpT = 4; this.hurtT = Math.max(this.hurtT, .1); if (this.hp <= 0) this.faint(); } else { this.expo = false; if (this.hpT <= 0) this.hp = Math.min(HP, this.hp + 3 * DT); }
    // ar: perto do veículo, o exotraje usa o cilindro dele
    const out = !this.in && this.outside(p), v = this.rover, hose = this.hose = out && !!v && v.ar > 0 && (this.drv || Math.hypot(p.x - v.x, p.z - v.z) < ROVER.perto), was = this.air;
    if (hose) { v.ar = Math.max(0, v.ar - DT); if (v.ar < 40 && v.ar + DT >= 40) this.say('Cilindro do veículo no fim', 'bad'); } else if (v && !this.outside(v)) v.ar = Math.min(ROVER.ar, v.ar + 12 * DT);
    this.air = out && !hose ? this.air - DT : Math.min(this.airMax, this.air + 20 * DT); if (was > 12 && this.air <= 12) this.say('Pouco ar!', 'bad');
    if (this.air <= 0) { this.air = this.airMax * .5; const n = this.cris; this.cris = 0; this.faint(1); this.say(n ? `Sem ar: você perdeu ${n} cristais` : 'Sem ar', 'bad'); }
  },

  // ------------------------------------------------ veículo: rápido lá fora, pesado na areia da fazenda
  dune(b) { return Math.hypot(b.x, b.z) > this.NEAR + .5; },
  nearRover() { const v = this.rover, p = this.p; return !!v && !this.in && !this.drv && Math.hypot(p.x - v.x, p.z - v.z) < 3.3; },
  leaveRover() {
    const p = this.p, v = this.rover; for (let k = 0; k < 24; k++) { const a = v.dir + Math.PI / 2 + k * Math.PI / 4, r = 2.1 + Math.floor(k / 8) * .7, x = v.x + Math.sin(a) * r, z = v.z + Math.cos(a) * r, o = { x, z }; if (this.gS[cellOf(x, z)] || this.outside(o) !== this.outside(v) || (k < 16 && !clear(this.gS, v.x, v.z, x, z))) continue; this.drv = false; v.v = 0; Object.assign(p, { x, z, vx: 0, vz: 0, dir: a }); this.route = null; this.emit('exit'); return true; }
    this.warn('exit'); return false;
  },
  stepRover(mx, mz, l) {
    const p = this.p, v = this.rover, out = this.outside(p), top = (out ? ROVER.v : 7) * (this.tired ? .85 : 1); let want = 0;
    if (v.re > 0) { v.re -= DT; want = -5; v.giro = 0; v.dir += v.ld * 1.6 * DT; } // manobra: preso em rota automática, dá ré e tenta de novo
    else if (l > .05) { const d = angd(Math.atan2(mx, mz), v.dir); v.dir += clamp(d, -4.6 * DT, 4.6 * DT); v.giro = clamp(d, -1, 1); want = top * l * Math.max(.18, Math.cos(d)); } else v.giro = 0;
    v.v += clamp(want - v.v, -26 * DT, 15 * DT); p.dir = v.dir; const x0 = p.x, z0 = p.z; p.x += Math.sin(v.dir) * v.v * DT; p.z += Math.cos(v.dir) * v.v * DT; this.collide(p, ROVER.r);
    const m = this.m, dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); if (d < 2.5) { p.x += dx / (d || 1) * (2.5 - d); p.z += dz / (d || 1) * (2.5 - d); }
    this.dome(p, ROVER.r); p.vx = (p.x - x0) / DT; p.vz = (p.z - z0) / DT; const r = Math.hypot(p.vx, p.vz); if (r < v.v * .6) v.v = Math.max(r, v.v * .86); if (this.route && !(v.re > 0)) { v.pr = r < 1.2 && l > .5 ? (v.pr || 0) + DT : 0; if (v.pr > .5) { v.re = .55; v.pr = 0; v.ld = v.ld === 1 ? -1 : 1; } } v.x = p.x; v.z = p.z; if (out && v.v > 5) this.teach('veiculo');
    if (v.v > 6) for (const e of this.enemies) if (e.k !== 'ninho' && e.k !== 'gigante' && Math.hypot(e.x - p.x, e.z - p.z) < e.r + 1.4 && this.time > (e.runT || 0)) { e.runT = this.time + .6; this.hurt(e, 16, Math.sin(v.dir) * 14, Math.cos(v.dir) * 14, 'jipe'); v.v *= .8; }
  },

  // ------------------------------------------------ dunas: mais longe, mais rico
  addFar() {
    if (!this.far || this.quick || this.farDay === this.day) return; this.farDay = this.day; const livre = (x, z, r) => !this.lay.rocks.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r) && !this.nodes.some(q => Math.hypot(q.x - x, q.z - z) < 7) && !this.wrecks.some(q => Math.hypot(q.x - x, q.z - z) < 9) && !(this.nest && Math.hypot(this.nest.x - x, this.nest.z - z) < 15);
    const put = (n, r, f) => { for (let i = 0, k = 0; i < n && k < 200; k++) { const a = this.rnd() * TAU, q = this.NEAR + 9 + this.rnd() * (this.OUT - this.NEAR - 14), x = Math.cos(a) * q, z = Math.sin(a) * q; if (!livre(x, z, r)) continue; f(x, z); i++; } };
    put(6, 2, (x, z) => this.nodes.push({ x, z, hp: MINE_HITS * 2, big: 1 })); put(1, 4, (x, z) => this.wrecks.push({ k: 'cargueiro', x, z, a: this.rnd() * TAU, hp: WRECK.cargueiro.hp, max: WRECK.cargueiro.hp, fall: 0 })); put(1, 3, (x, z) => this.wrecks.push({ k: 'nave', x, z, a: this.rnd() * TAU, hp: WRECK.nave.hp, max: WRECK.nave.hp, fall: 0 }));
  },

  // ------------------------------------------------ ninho: aparece com o contrato, acorda quando alguém chega perto
  nestOn() { for (const id in this.ct.on) if (this.contract(id)?.c === 'ninhos') return true; return false; },
  stepNest() {
    if (!this.nest) { if (this.calm && this.far && !this.quick && this.nestDay !== this.day && this.nestOn()) this.newNest(); return; } const n = this.nest;
    if (!this.nestOn()) { this.sleepNest(); this.nest = null; return; }
    const b = this.in ? this.m : this.p, d = Math.hypot(b.x - n.x, b.z - n.z);
    if (!n.on) { if (this.calm && d < 30) { n.on = true; n.t = .8; n.e ||= this.nestBody(); this.enemies.push(n.e); this.emit('nest', n); } return; }
    if (!this.calm || d > 48 || !this.outside(b)) return this.sleepNest();
    const wild = this.enemies.filter(e => e.wild && e.k !== 'ninho').length, out = k => { for (; k > 0 && n.res > 0; k--) { n.res--; this.spawnWild(n); } };
    if ((n.t -= DT) <= 0 && wild < 11 + n.lv * 2) { n.t = 1.9; out(1); } const q = Math.ceil(n.e.hp / n.e.max * 4); if (q < n.q) { n.q = q; out(5); this.emit('roar', n); } n.hp = n.e.hp;
  },
  nestMax(lv) { return Math.round(ENEMY.ninho.hp * (1 + .4 * lv) * this.D.n); },
  nestBody() { const n = this.nest; return { id: this.nid++, k: 'ninho', wild: true, x: n.x, z: n.z, vx: 0, vz: 0, kx: 0, kz: 0, dir: 0, hp: n.hp, max: this.nestMax(n.lv), r: ENEMY.ninho.r, cd: 0, stun: 0, hit: 0, ph: 0, st: 'andar', inside: false }; },
  newNest() {
    const lv = Math.min(3, this.stats.ninhos); for (let k = 0; k < 300; k++) { const a = Math.PI + (this.rnd() < .5 ? -1 : 1) * (.7 + this.rnd() * 1.9), r = this.OUT - 11 - this.rnd() * 6, x = Math.cos(a) * r, z = Math.sin(a) * r; if (k < 250 && (this.lay.rocks.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 5) || [...this.nodes, ...this.wrecks].some(q => Math.hypot(q.x - x, q.z - z) < 10))) continue; this.nest = { x, z, lv, hp: this.nestMax(lv), res: 32 + lv * 9, q: 4, on: false, t: 1 }; break; }
    this.teach('ninho');
  },
  sleepNest() { const n = this.nest; if (n) { n.on = false; if (n.e) n.hp = Math.min(n.e.max, n.e.hp + n.e.max * .15); n.e = null; n.q = Math.ceil(n.hp / this.nestMax(n.lv) * 4); } this.enemies = this.enemies.filter(e => !e.wild); this.acid = []; },
  killNest(e) { this.stats.ninhos++; this.quit += 30; this.cris += 4; this.gain('quitina', 30, e); this.gain('cristal', 4, e); this.gainXp('combate', 400); for (const w of this.enemies) if (w.wild && w !== e) { w.hp = 0; this.emit('poof', w); } this.nest = null; this.nestDay = this.day; this.acid = []; },
  spawnWild(n) {
    const r = this.rnd(), k = r < .5 ? 'operario' : r < .8 || !n.lv ? 'corredor' : 'corrosivo', d = ENEMY[k], a = this.rnd() * TAU, hp = Math.round(d.hp * (1 + .15 * n.lv + .05 * clamp(this.day - 5, 0, 15)));
    const e = { id: this.nid++, k, wild: true, x: n.x + Math.cos(a) * 2.9, z: n.z + Math.sin(a) * 2.9, vx: 0, vz: 0, kx: 0, kz: 0, dir: a, hp, max: hp, r: d.r, cd: .6 + this.rnd(), stun: 0, hit: 0, side: this.rnd() < .5 ? -1 : 1, ph: this.rnd() * 9, st: 'andar', stT: 3, inside: false }; this.enemies.push(e); return e;
  },
  stepWild(e) {
    e.hit = Math.max(0, e.hit - DT); if (e.k === 'ninho') { e.stun = 0; return; } e.cd -= DT; if (e.stun > 0) e.stun -= DT;
    const b = this.in ? this.m : this.p, D = ENEMY[e.k], far = e.k === 'corrosivo'; let dx = b.x - e.x, dz = b.z - e.z, v = D.v * 1.25; const d = Math.hypot(dx, dz) || 1, reach = far ? 8 : e.r + (this.in ? 1.25 : this.drv ? 1.35 : .6); dx /= d; dz /= d; e.dir += angd(Math.atan2(dx, dz), e.dir) * .14;
    if (d < reach) { v = 0; if (e.cd <= 0 && e.stun <= 0) { if (far) { if (this.acid.length < 24) { e.cd = 3.4; this.acid.push({ x: b.x + (b.vx || 0) * .35, z: b.z + (b.vz || 0) * .35, sx: e.x, sz: e.z, t: 0, T: 1.25, r: 2, on: this.in ? 'm' : 'p' }); this.emit('spit', { x: e.x, z: e.z }); } } else { e.cd = 1.2; if (this.in) this.hurtMech(6, e.x, e.z); else { this.hurtMe(e.k === 'corredor' ? 9 : 7); this.emit('ouch', this.p); } e.kx = -dx * 5; e.kz = -dz * 5; } } }
    else if (e.k === 'corredor' && d > 2.6) { const s = e.side * .7; [dx, dz] = [dx + dz * s, dz - dx * s]; const q = Math.hypot(dx, dz); dx /= q; dz /= q; }
    if (e.stun > 0) v = 0; e.vx += (dx * v - e.vx) * .18; e.vz += (dz * v - e.vz) * .18; const k = Math.exp(-6 * DT); e.kx *= k; e.kz *= k; e.x += (e.vx + e.kx) * DT; e.z += (e.vz + e.kz) * DT; this.rocksPush(e, e.r * .8);
    const r = Math.hypot(e.x, e.z), R = this.R + e.r + .4; if (r < R) { e.x *= R / r; e.z *= R / r; }
  },
  rocksPush(b, r) { let hit = false; const put = c => { const dx = b.x - c.x, dz = b.z - c.z, q = c.r + r, d = Math.hypot(dx, dz); if (d < q) { hit = true; const k = (q - d) / (d || 1); b.x += (dx || .01) * k; b.z += dz * k; } }; for (const c of this.lay.rocks) put(c); if (this.nest && (b === this.p || b === this.m)) put({ x: this.nest.x, z: this.nest.z, r: 1.9 }); return hit; },
};
export const mixFora = P => Object.defineProperties(P, Object.getOwnPropertyDescriptors(fora));
