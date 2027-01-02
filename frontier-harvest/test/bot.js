// Jogador automático usado pelos testes e pela revisão da economia.
import assert from 'node:assert/strict'; import { DT } from '../src/sim.js';
export const run = (s, t, inp = {}) => { for (let i = 0; i < t / DT; i++) { s.step(typeof inp === 'function' ? inp(s, i) : inp); s.ev.length = 0; } };
// bot que anda até um ponto usando as rotas do próprio jogo
export const go = (s, x, z, max = 25) => { s.step({ goto: { x, z } }); let t = 0; while (s.route && t < max) { s.step({}); t += DT; } return t; };
// amanhecer direto, sem ataque: para testar o que muda de um dia para o outro
export const noite = s => { s.phase = 'calma'; s.breach = { open: 0 }; s.fuel = Math.max(s.fuel, 50); assert(s.sleep()); };
export const press = (s, t = .1) => { s.step({ action: true, actionPress: true }); run(s, t, { action: true }); run(s, .05); };
export function farmAll(s, type, plots) { for (const pi of plots) for (let k = 0; k < 4; k++) { const [px, pz] = s.lay.plots[pi], zz = pz + (k - 1.5) * 1.25, L = k % 2 ? 1 : -1; go(s, px + L * 3, zz); s.tool = { arar: 'enxada', plantar: 'semente', regar: 'regador', colher: 'cesto' }[type]; let n = 0; while ((s.p.x - px) * -L < 2.6 && n++ < 400) s.step({ mx: s.cells.some(c => c.pi === pi && Math.abs(c.z - zz) < .1 && s.need(c) === type && Math.abs(c.x - s.p.x) < 1.1) ? -L * .25 : -L * .8, actionPress: n % 20 === 0 }); }
  for (const pi of plots) for (const c of s.cells) if (c.pi === pi && s.need(c) === type) { go(s, c.x, c.z + .9); s.step({ use: s.cells.indexOf(c) }); run(s, .35); } }
export const mechStart = (s, t) => { go(s, s.m.x + 2, s.m.z + 1); s.step({ mech: true }); assert(s.in); if (t) s.t = t; };
// bot de combate mediano: mira no mais próximo, tiro em rajadas, mantém distância
export function fight(s, skill = 1, max = 240) {
  let t = 0, a0 = 0, bad = null, hold = 0, old = null; const giants = new Set();
  while (s.phase === 'alerta' || s.phase === 'invasao') {
    if ((t += DT) > max) { bad = 'tempo'; break; }
    const m = s.m, i = { mx: 0, mz: 0 }; let e = null, bd = 1e9; for (const q of s.enemies) { const d = Math.hypot(q.x - m.x, q.z - m.z) + (s.out(q) ? 8 : 0); if (q.k === 'gigante') giants.add(q.id); if (d < bd) { bd = d; e = q; } }
    if (!s.in) { const p = s.p, d = Math.hypot(m.x - p.x, m.z - p.z); if (d > 2.8) { i.mx = (m.x - p.x) / d; i.mz = (m.z - p.z) / d; } else if (s.mechHp <= 0) i.action = true; else i.mech = true; s.step(i); continue; }
    const hx = s.breach.x * .72, hz = s.breach.z * .72; let tx = hx, tz = hz; if (e && !s.out(e) && bd > 12) { tx = e.x; tz = e.z; } const d = Math.hypot(tx - m.x, tz - m.z); if (d > 2) { if (!s.route && Math.floor(t * 2) !== Math.floor((t - DT) * 2)) i.goto = { x: tx, z: tz }; } 
    for (const q of s.enemies) if (q.k === 'gigante' && (q.st === 'mirar' || q.st === 'investir') && Math.hypot(q.x - m.x, q.z - m.z) < 17) { i.goto = null; const s1 = Math.sign((m.x - q.x) * Math.cos(q.ca) - (m.z - q.z) * Math.sin(q.ca)) || 1; i.mx = Math.cos(q.ca) * s1; i.mz = -Math.sin(q.ca) * s1; if (q.stT < .35 && skill) i.dash = true; }
    if (skill) for (const a of s.acid) if (!a.done && Math.hypot(a.x - m.x, a.z - m.z) < 2.8) { const q = Math.hypot(m.x - a.x, m.z - a.z) || 1; i.mx = (m.x - a.x) / q || 1; i.mz = (m.z - a.z) / q; }
    if (e && bd < 21) { i.aim = { x: e.x - m.x, z: e.z - m.z }; i.fire = skill ? (m.heat < .85 && !(a0 > 0)) : true; if (m.heat > .8) a0 = .9; a0 -= DT; }
    if (skill < 0) { // mão humana: mira atrasada e torta, solta o gatilho, demora a usar o pulso
      if (e && !(hold > 0)) { hold = .55; const q = (Math.sin(t * 37.7) + Math.sin(t * 13.1)) * .11; old = i.aim && { x: i.aim.x * Math.cos(q) + i.aim.z * Math.sin(q), z: i.aim.z * Math.cos(q) - i.aim.x * Math.sin(q) }; } hold -= DT; if (i.aim && old) i.aim = old; else { delete i.aim; i.fire = false; } if (Math.sin(t * 2.1) > .55) i.fire = false; i.dash = false;
    }
    if (bd < 4 && (skill >= 0 || Math.sin(t) > .6)) i.pulse = true; s.step(i);
    for (const q of s.enemies) if (q.inside === false && Math.hypot(q.x, q.z) < s.R - 1.2) bad = 'furou';
    s.ev.length = 0;
  }
  return { t: +t.toFixed(0), bad, giants: giants.size, gen: Math.round(s.genHp), mech: Math.round(s.mechHp), lost: s.lost, phase: s.phase };
}
