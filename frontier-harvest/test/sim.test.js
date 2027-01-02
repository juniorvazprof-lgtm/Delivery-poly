import test from 'node:test'; import assert from 'node:assert/strict';
import { Sim, DT, PLACES, AIR } from '../src/sim.js';
const run = (s, t, inp = {}) => { for (let i = 0; i < t / DT; i++) { s.step(typeof inp === 'function' ? inp(s, i) : inp); s.ev.length = 0; } };
// bot que anda até um ponto usando as rotas do próprio jogo
const go = (s, x, z, max = 25) => { s.step({ goto: { x, z } }); let t = 0; while (s.route && t < max) { s.step({}); t += DT; } return t; };
const press = (s, t = .1) => { s.step({ action: true, actionPress: true }); run(s, t, { action: true }); run(s, .05); };
function farmAll(s, type, plots) { for (const pi of plots) for (let k = 0; k < 4; k++) { const [px, pz] = s.lay.plots[pi], zz = pz + (k - 1.5) * 1.25, L = k % 2 ? 1 : -1; go(s, px + L * 3, zz); s.tool = { arar: 'enxada', plantar: 'semente', regar: 'regador', colher: 'cesto' }[type]; let n = 0; while ((s.p.x - px) * -L < 2.6 && n++ < 400) s.step({ mx: s.cells.some(c => c.pi === pi && Math.abs(c.z - zz) < .1 && s.need(c) === type && Math.abs(c.x - s.p.x) < 1.1) ? -L * .25 : -L * .8, actionPress: n % 20 === 0 }); }
  for (const pi of plots) for (const c of s.cells) if (c.pi === pi && s.need(c) === type) { go(s, c.x, c.z + .9); s.step({ use: s.cells.indexOf(c) }); run(s, .35); } }
const mechStart = (s, t) => { go(s, s.m.x + 2, s.m.z + 1); s.step({ mech: true }); assert(s.in); if (t) s.t = t; };
// bot de combate mediano: mira no mais próximo, tiro em rajadas, mantém distância
function fight(s, skill = 1, max = 240) {
  let t = 0, a0 = 0, bad = null; const giants = new Set();
  while (s.phase === 'alerta' || s.phase === 'invasao') {
    if ((t += DT) > max) { bad = 'tempo'; break; }
    const m = s.m, i = { mx: 0, mz: 0 }; let e = null, bd = 1e9; for (const q of s.enemies) { const d = Math.hypot(q.x - m.x, q.z - m.z) + (s.out(q) ? 8 : 0); if (q.k === 'gigante') giants.add(q.id); if (d < bd) { bd = d; e = q; } }
    if (!s.in) { const p = s.p, d = Math.hypot(m.x - p.x, m.z - p.z); if (d > 2.8) { i.mx = (m.x - p.x) / d; i.mz = (m.z - p.z) / d; } else if (s.mechHp <= 0) i.action = true; else i.mech = true; s.step(i); continue; }
    const hx = s.breach.x * .72, hz = s.breach.z * .72; let tx = hx, tz = hz; if (e && !s.out(e) && bd > 12) { tx = e.x; tz = e.z; } const d = Math.hypot(tx - m.x, tz - m.z); if (d > 2) { if (!s.route && Math.floor(t * 2) !== Math.floor((t - DT) * 2)) i.goto = { x: tx, z: tz }; } 
    for (const q of s.enemies) if (q.k === 'gigante' && (q.st === 'mirar' || q.st === 'investir') && Math.hypot(q.x - m.x, q.z - m.z) < 17) { i.goto = null; const s1 = Math.sign((m.x - q.x) * Math.cos(q.ca) - (m.z - q.z) * Math.sin(q.ca)) || 1; i.mx = Math.cos(q.ca) * s1; i.mz = -Math.sin(q.ca) * s1; if (q.stT < .35 && skill) i.dash = true; }
    if (skill) for (const a of s.acid) if (!a.done && Math.hypot(a.x - m.x, a.z - m.z) < 2.8) { const q = Math.hypot(m.x - a.x, m.z - a.z) || 1; i.mx = (m.x - a.x) / q || 1; i.mz = (m.z - a.z) / q; }
    if (e && bd < 21) { i.aim = { x: e.x - m.x, z: e.z - m.z }; i.fire = skill ? (m.heat < .85 && !(a0 > 0)) : true; if (m.heat > .8) a0 = .9; a0 -= DT; }
    if (bd < 4) i.pulse = true; s.step(i);
    for (const q of s.enemies) if (q.inside === false && Math.hypot(q.x, q.z) < s.R - 1.2) bad = 'furou';
    s.ev.length = 0;
  }
  return { t: +t.toFixed(0), bad, giants: giants.size, gen: Math.round(s.genHp), mech: Math.round(s.mechHp), lost: s.lost, phase: s.phase };
}
const ship = s => { s.loadRocket(); assert(s.launch()); run(s, 4.7); assert.equal(s.rocket.st, 'fora'); };
const seal = s => { if (s.in) { s.step({ mech: true }); assert(!s.in); } assert.equal(s.sleep(), false); assert(go(s, 0, 2.6) < 25); while (s.cris < s.breach.need) s.cris++; const f = s.fuel; while (s.breach.open > 0) { assert.equal(s.ctx.label, 'Recuperar'); s.refuel(); run(s, .05); } assert(s.fuel > f); assert(s.breach.sealed); };

test('anda na diagonal normalizada, para sem deslizar e contorna a cerca', () => {
  const s = new Sim({ seed: 1 }); s.p.x = -3; s.p.z = 3; run(s, .5, { mx: 1, mz: 1 }); assert(Math.hypot(s.p.vx, s.p.vz) < 5.85);
  s.p.x = 4; s.p.z = 2; run(s, .6, { mx: 1, mz: 1 }); assert(s.p.z < 3, 'cerca segurou'); const q = { ...s.p }; run(s, .2); const a = { ...s.p }; run(s, 10); assert(Math.hypot(s.p.x - a.x, s.p.z - a.z) < .02); assert(Math.hypot(a.x - q.x, a.z - q.z) < .4);
  go(s, 10, 10); assert(Math.hypot(s.p.x - 10, s.p.z - 10) < .5, 'entrou pelo portão');
  go(s, -10, -10.4); assert(!s.route);
});
test('toque em destino inválido leva ao ponto alcançável; analógico cancela', () => { const s = new Sim({ seed: 2 }); s.step({ goto: { x: 12, z: -11 } }); assert(s.route); s.step({ mx: .5 }); assert.equal(s.route, null); });
test('Bolt preso reencontra o jogador', () => { const s = new Sim({ seed: 3 }); s.digT = 1e9; s.boltStuck = true; go(s, -10, -4); run(s, 4); s.boltStuck = false; run(s, 3); assert(Math.hypot(s.bolt.x - s.p.x, s.bolt.z - s.p.z) < 4); });
test('ciclo: arar, plantar, regar, colher, vender; saldo nunca negativo', () => {
  const s = new Sim({ seed: 4 }); farmAll(s, "arar", [0]); assert.equal(s.cells.filter(c => c.s === 1).length, 16); farmAll(s, 'plantar', [0]); assert.equal(s.cells.filter(c => c.s === 2).length, 16); farmAll(s, 'regar', [0]); run(s, 16); farmAll(s, 'regar', [0]); run(s, 17); farmAll(s, 'colher', [0]); assert.equal(s.basket.trigo, 16); assert.equal(s.cells.filter(c => c.s).length, 0); console.log('   trigo completo em', s.time.toFixed(0), 's');
  const before = s.money; ship(s); assert.equal(s.money, before + 160); s.money = 10; assert.equal(s.buy('power'), false); assert.equal(s.money, 10);
});
test('meca ara uma fileira em uma passada e embarca/desembarca em local livre', () => {
  const s = new Sim({ seed: 5 }); mechStart(s); go(s, 10, 6.4); s.step({ mx: -1, action: true }); run(s, 1.3, { mx: -1, action: true }); assert(s.cells.filter(c => c.s === 1).length >= 8); s.step({ mech: true }); assert(!s.in); assert(Math.hypot(s.p.x - s.m.x, s.p.z - s.m.z) > 1.3);
});
test('superaquecimento bloqueia e libera; rajada rende mais que fogo contínuo', () => {
  const shots = f => { const s = new Sim({ seed: 6 }); s.in = true; let n = 0, hot = 0; for (let i = 0; i < 20 / DT; i++) { s.step({ aim: { x: 0, z: 1 }, fire: f(s, i * DT) }); n += s.ev.filter(e => e.t === 'shot').length; hot += s.m.hot; s.ev.length = 0; } return [n, hot * DT]; };
  const [a, h] = shots(() => true); let on = true; const [b, h2] = shots(s => { if (s.m.heat > .9) on = false; if (s.m.heat < .45) on = true; return on; }); console.log('   contínuo', a, 'rajada', b, 'travado', h.toFixed(1)); assert(h > 2); assert.equal(h2, 0); assert(b > a);
});
for (const seed of [11, 12, 13]) test('campanha de 3 dias, semente ' + seed, () => {
  const s = new Sim({ seed });
  for (let d = 1; d <= 3; d++) {
    assert.equal(s.day, d);
    s.cris = 2; s.refuel(); farmAll(s, 'arar', [0, 1]); s.crop = 'trigo'; farmAll(s, 'plantar', [0, 1]); s.can = 99; farmAll(s, 'regar', [0, 1]); run(s, 10); s.can = 99; farmAll(s, 'regar', [0, 1]); run(s, 10); farmAll(s, 'colher', [0, 1]); ship(s); farmAll(s, 'plantar', [0, 1]);
    if (d > 1 && !s.in) { s.repair(); s.cris = 2; s.refuel(); s.refuel(); s.metal += 12; s.buy('cool') || s.buy('power'); }
    if (s.phase === 'dia') { mechStart(s); s.t = .1; run(s, .2); } const r = fight(s); console.log('   dia', d, JSON.stringify(r), '$' + s.money); assert.equal(r.bad, null); assert.equal(r.phase, 'calma'); assert.equal(r.giants, d === 3 ? 1 : 0);
    seal(s); const sv = s.save(); const s2 = new Sim({ save: sv }); assert.deepEqual(s2.save().cells, sv.cells); assert(s.sleep()); assert(s.money >= 0);
  } assert(s.won);
});
test('defesa rápida vence; sem defesa o gerador cai e dá para repetir', () => {
  const q = new Sim({ quick: true, seed: 21 }); const r = fight(q); console.log('   rápida', JSON.stringify(r)); assert.equal(r.phase, 'calma');
  const b = new Sim({ quick: true, seed: 22 }); console.log('   sem habilidade', JSON.stringify(fight(b, 0)));
  const s = new Sim({ quick: true, seed: 23 }); s.in = false; run(s, 300, x => ({})); assert.equal(s.phase, 'derrota'); s.retry(); assert.equal(s.phase, 'alerta'); assert(s.genHp > 0); assert.equal(s.cells.filter(c => c.s === 2).length, 64); assert.equal(fight(s).phase, 'calma');
});
test('expansão move a redoma e soma canteiros; persiste', () => { const s = new Sim({ seed: 9 }); s.money = 500; assert(s.expand()); assert.equal(s.cells.length, 96); assert.equal(s.R, 43); const t = new Sim({ save: s.save() }); assert.equal(t.cells.length, 96); assert.equal(t.money, 280); });
test('estresse: 120 insetos cabem no passo', () => { const s = new Sim({ quick: true, seed: 31 }); s.t = .01; s.step({}); for (let i = 0; i < 115; i++) s.spawn(['operario', 'corredor', 'corrosivo'][i % 3]); s.genHp = 1e9; const a = performance.now(); run(s, 20, { aim: { x: 1, z: 0 }, fire: true }); const ms = (performance.now() - a) / (20 / DT); console.log('   ms por passo', ms.toFixed(3)); assert(ms < 4); });
test('a pé, segurar não repete: um toque trabalha um quadrado e a ferramenta errada não age', () => { const s = new Sim({ seed: 40 }); s.p.x = 6.4; s.p.z = 6.4; s.step({ action: true, actionPress: true }); run(s, 3, { action: true }); assert.equal(s.cells.filter(c => c.s === 1).length, 1); s.tool = 'cesto'; run(s, .4); s.step({ actionPress: true }); assert.equal(s.cells.filter(c => c.s === 1).length, 1); });
test('cristais: sai pela comporta, minera, volta e abastece; só a comporta deixa passar', () => {
  const s = new Sim({ seed: 41 }); s.digT = 1e9; s.cris = 0; s.p.x = -30; s.p.z = 0; run(s, 3, { mx: -1 }); assert(!s.outside(s.p), 'sem exotraje a comporta não abre'); s.goTo(-s.R - 5, 0); run(s, 2); assert(!s.outside(s.p)); s.gear.traje = 1; run(s, 2, { mx: -1 }); assert(!s.outside(s.p), 'falta a perfuratriz'); s.gear.perfuratriz = 1; s.p.x = -30; s.p.z = 12; run(s, 4, { mx: -1 }); assert(!s.outside(s.p), 'a parede segura'); const n = s.nodes.reduce((a, b) => Math.abs(a.z) < Math.abs(b.z) ? a : b); assert(go(s, n.x, n.z + 1) < 25); assert(s.outside(s.p)); for (let i = 0; i < 6; i++) { s.step({ actionPress: true }); run(s, .45); } assert.equal(s.cris, 1); assert(s.air < AIR); go(s, 0, 2.6); assert(!s.outside(s.p)); s.fuel = 30; assert.equal(s.ctx.id, 'abastecer'); s.refuel(); assert.equal(s.fuel, 55); run(s, 3); assert(Math.hypot(s.bolt.x - s.p.x, s.bolt.z - s.p.z) < 5); console.log('   ar restante', s.air.toFixed(0));
});
test('sem ar o fazendeiro volta para dentro; sem combustível a planta para', () => { const s = new Sim({ seed: 42 }); s.gear.traje = s.gear.perfuratriz = 1; s.p.x = -s.R - 5; s.p.z = 4; s.cris = 2; run(s, AIR + 1); assert(!s.outside(s.p)); assert.equal(s.cris, 0); Object.assign(s.cells[0], { s: 2, crop: 'trigo', g: .1, w: true }); s.fuel = 0; run(s, 3); assert.equal(s.cells[0].g, .1); });
test('encomenda: cápsula desce, pousa, entrega e parte; torreta atira; tudo persiste', () => {
  const s = new Sim({ seed: 43 }); s.money = 500; s.cris = 0; assert(s.buyItem('torreta')); assert(s.buyItem('cristal')); assert(s.buyItem('adubo')); assert.equal(s.money, 285); run(s, 6.2); assert.equal(s.order.st, 'desce'); const y = s.order.y; run(s, 1); assert(s.order.y < y); run(s, 5); assert.equal(s.order.st, 'chegou'); go(s, -4.4, 7.3); assert.equal(s.ctx.id, 'abrir'); s.openPod(); assert.equal(s.cris, 1); assert.equal(s.inv.adubo, 16); run(s, 4); assert.equal(s.order, null);
  s.p.x = -4; s.p.z = 20; assert(s.placeTurret()); const q = new Sim({ save: s.save() }); assert.equal(q.turrets.length, 1); assert.equal(q.cris, 1); q.startAlert(.01); run(q, .1); const e = q.spawn('operario'); Object.assign(e, { inside: true, x: q.turrets[0].x + 6, z: q.turrets[0].z }); run(q, 4); assert(e.hp < e.max);
});
test('progresso salvo na versão anterior ainda abre', () => { const s = new Sim({ seed: 44 }), v = s.save(); for (const k of ['fuel', 'cris', 'inv', 'tool', 'turrets', 'order', 'cargo', 'metal', 'quit', 'gear', 'arma']) delete v[k]; v.up = { agro: 2, cool: 1, power: 2 }; v.cells = v.cells.map(c => c.slice(0, 5)); const q = new Sim({ save: v }); assert.equal(q.fuel, 60); assert.equal(q.up.blind, 0); assert.equal(q.mk, 1); assert(q.mechMax > 220); run(q, 1); });
test('noite sem moedas nem cristais: o socorro manda de graça e o dia fecha', () => { const s = new Sim({ seed: 50 }); s.cris = 0; s.money = 3; s.startAlert(.01); run(s, .1); s.queue = []; s.enemies = []; run(s, .1); assert.equal(s.phase, 'calma'); s.in = false; let n = 0; while (s.price('cristal') === 0 && s.buyItem('cristal')) n++; assert.equal(n, s.breach.need); assert.equal(s.money, 3); run(s, 12); s.openPod(); s.p.x = 0; s.p.z = 2.6; run(s, .1); while (s.refuel()); assert.equal(s.breach.open, 0); assert(s.sleep()); });
test('progressão: melhorias gastam materiais, sobem o modelo e mudam o meca', () => { const s = new Sim({ seed: 51 }); s.money = 9999; s.metal = 0; assert.equal(s.buy('power'), false); assert.equal(s.money, 9999); s.metal = s.quit = 999; const hp = s.mechMax, d = s.dmg; for (const k in s.up) while (s.buy(k)); assert.equal(s.mkN, 20); assert.equal(s.mk, 4); assert(s.mechMax > hp * 1.7 && s.mechHp === s.mechMax && s.dmg > d * 2); const q = new Sim({ save: s.save() }); assert.equal(q.mk, 4);
  q.in = true; q.money = 100; for (const c of q.cells) c.s = 1; q.m.x = 9; q.m.z = 6.4; q.m.dir = -1.57; run(q, 1, { mx: -1, action: true }); assert(q.cells.some(c => c.s === 2), 'semeadeira planta'); });
test('construir usa metal e quitina; insetos soltam quitina; equipamento é único', () => { const s = new Sim({ seed: 52 }); s.metal = 30; s.quit = 60; s.money = 999; assert(s.craft('torreta')); assert.equal(s.metal, 18); assert.equal(s.inv.torreta, 1); assert(s.craft('laser')); assert.equal(s.arma, 'laser'); assert.equal(s.craft('laser'), false); assert.equal(s.canOrder('laser'), false); assert(s.buyItem('traje')); assert.equal(s.canOrder('traje'), false); const e = s.spawn.bind({ ...s, breach: { a: 0 }, rnd: () => .5, emit() { }, R: 38, enemies: s.enemies, nid: 1 })('operario'), q = s.quit; s.hurt(e, 999, 0, 0); assert.equal(s.quit, q + 1); });
test('armas a pé: escopeta gasta e recarrega, laser atravessa e descarrega', () => { for (const k of ['pump', 'laser']) { const s = new Sim({ seed: 53 }); s.gear[k] = 1; s.arma = k; s.p.x = -4; s.p.z = 21; assert(!s.armed()); s.startAlert(.01); run(s, .1); s.queue = []; s.enemies = []; const L = [4, 6].map(z => { const e = s.spawn('operario'); Object.assign(e, { inside: true, x: -4, z: 21 + z, stun: 99, hp: 200, max: 200 }); return e; }); assert(s.armed()); run(s, 1.2, { aim: { x: 0, z: 1 }, fire: true }); assert(L[0].hp < 200, k); if (k === 'laser') { assert(L[1].hp < 200, 'atravessa'); run(s, 3.5, { aim: { x: 0, z: 1 }, fire: true }); assert(s.gun.dead); } else assert(s.gun.mag < 5); run(s, 4); assert(k === 'laser' ? s.gun.en === 1 : s.gun.mag === 5); } });
test('defesa a pé com a escopeta segura o primeiro dia?', () => { const s = new Sim({ seed: 54 }); s.gear.pump = s.gear.laser = 1; s.arma = 'laser'; s.startAlert(1); let t = 0; while (s.phase !== 'calma' && s.phase !== 'derrota' && (t += DT) < 200) { const p = s.p; let e = null, bd = 1e9; for (const q of s.enemies) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (q.inside && d < bd) { bd = d; e = q; } } s.arma = bd < 6 ? 'pump' : 'laser'; const k = e && bd < 5 ? -1 : bd > 11 && e ? 1 : 0; s.step(e ? { aim: { x: e.x - p.x, z: e.z - p.z }, fire: bd < 14, mx: (e.x - p.x) / bd * k, mz: (e.z - p.z) / bd * k } : {}); s.ev.length = 0; } console.log('   a pé', s.phase, t.toFixed(0), 's gerador', Math.round(s.genHp), 'abatidos', s.stats.kills); assert(s.stats.kills > 15); });
