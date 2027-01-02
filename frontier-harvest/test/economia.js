// Revisão da economia: um jogador automático vive a campanha pagando tudo do próprio bolso.
// Uso: node test/economia.js [dificuldade] [sementes] [dias]
import { Sim, DT, CROPS, UPG, ITEMS } from '../src/sim.js'; import { LANDS, TREE, PROD, CONTRACTS, COCHO } from '../src/vida.js'; import { run, go, farmAll, fight } from './bot.js';
export function campanha(seed, dif = 'normal', dias = 10, habil = 1) {
  const s = new Sim({ seed, dif, heranca: 1 }), D = [];
  const passo = s.step.bind(s); let dia = true; s.step = i => { if (dia && s.phase === 'dia' && s.t < 3) s.t = 3; passo(i); }; // termina a tarefa em mãos antes de o alerta começar
  for (let d = 1; d <= dias; d++) {
    dia = true;
    const c = { dia: d, antes: s.money, semente: 0, cristal: 0, melhoria: 0, equip: 0, sucata: 0, reparo: 0, campo: 0, bicho: 0, agua: 0 }, pay = (k, f) => { const m = s.money, r = f(); c[k] += m - s.money; return r; }, g0 = s.stats.ganho;
    let P = [...Array(s.land).keys()]; const evo = () => { const L = LANDS[s.land]; if (L && s.landOk() && s.money > L.cost + 90) { pay('campo', () => s.buyLand()); P = [...Array(s.land).keys()]; } for (const k of ['crescer', 'dano', 'regador', 'cesta', 'casco', ...Object.keys(TREE)]) while (s.learn(k)); for (const o of [...s.night, ...CONTRACTS]) s.take(o.id); if (d > 2) for (let n = 0; n < 2 && s.money > 260 && s.canOrder('pintinho'); n++) pay('bicho', () => s.buyItem('pintinho')); if (s.canOrder('robo') && s.money > 2900) pay('equip', () => s.buyItem('robo')); }; evo();
    const farm = (t, L) => s.phase === 'dia' && farmAll(s, t, L), falta = () => s.cells.filter(c => s.need(c) === 'regar').length + COCHO.agua,
      aberto = () => { if (s.order?.st === 'desce') run(s, 9); if (s.order?.st === 'chegou') s.openPod(); },
      water = () => { aberto(); s.tank += s.can; while (s.tank < falta() + 40 && pay('agua', () => s.buyItem('agua'))); s.can = Math.min(99, Math.floor(s.tank)); s.tank -= s.can; farm('regar', P); s.tank = Math.min(240, s.tank + s.can); s.can = 0; s.refill(1); },
      bichos = () => { if (s.trough.agua && s.trough.racao && s.hens.length <= s.fed) return; if (s.cowFood() < 2 && !s.order?.items.racao) pay('bicho', () => s.buyItem('racao')); if (s.inv.quirera < s.hens.length && s.hens.length && !s.order?.items.quirera) pay('bicho', () => s.buyItem('quirera')); go(s, 21.6, -6.4); if (!s.trough.agua) { s.can = Math.max(s.can, 6); s.cocho('agua'); } s.cocho('racao'); for (let i = 0; i < 2; i++) if (s.milk[i]) { s.milk[i] = false; s.basket.leite += s.cow[i]; } if (s.hens.length > s.fed && s.henFood()) { go(s, -14.5, 23.8); s.feedHens(); } };
    const shop = () => { // ordem de um jogador comum: cristais, traje, módulo, melhorias mais baratas, torretas
      while (s.cris + (s.order?.items.cristal || 0) < 4 && s.canOrder('cristal') && s.money > 90) pay('cristal', () => s.buyItem('cristal'));
      if (d > 1) { for (const k of ['perfuratriz', 'traje']) if (s.canOrder(k) && s.money > ITEMS[k].cost + 120) pay('equip', () => s.buyItem(k));
        if (d > 2 && s.canOrder('torreta') && s.money > 500) pay('equip', () => s.buyItem('torreta')); }
      { const falta = Math.min(...Object.keys(UPG).filter(k => UPG[k].cost[s.up[k]] && s.money > UPG[k].cost[s.up[k]][0] + 250).map(k => UPG[k].cost[s.up[k]][1])) - s.metal; if (isFinite(falta)) for (let n = 0; n < Math.ceil(falta / 10) && s.canOrder('metal'); n++) pay('sucata', () => s.buyItem('metal')); }
      for (let go = true; go;) { go = false; const k = Object.keys(UPG).filter(k => s.canBuy(k) && s.money - UPG[k].cost[s.up[k]][0] > 100).sort((a, b) => UPG[a].cost[s.up[a]][0] - UPG[b].cost[s.up[b]][0])[0]; if (k) { pay('melhoria', () => s.buy(k)); go = true; } }
    };
    const sair = () => { if (!s.canGo() || s.t < 45) return; for (const w of [...s.wrecks.filter(w => w.hp > 0 && !w.fall), ...s.nodes.filter(n => n.hp > 0).slice(0, s.cris > 4 ? 0 : 3)]) { if (s.phase !== 'dia' || s.t < 30) break; go(s, w.x, w.z + .9, 20); for (let k = 0; k < 9 && w.hp > 0; k++) { s.step({ actionPress: true }); run(s, .4); } if (s.air < 28) go(s, -s.R + 5, 0, 20); } if (s.outside(s.p)) go(s, -s.R + 5, 0, 20); };
    aberto(); while (s.tank < P.length * 16 + 40 && pay('agua', () => s.buyItem('agua'))); bichos(); sair(); while (s.phase === 'dia' && s.t > 22) {
      if (s.cells.some(c => s.need(c) === 'colher')) { farm('colher', P); s.stock(); }
      if (s.eggs && go(s, -14.5, 23.8) < 25) s.takeEggs(); evo();
      // vende quando já colheu o dia ou quando a tarde acaba; segura o que está barato
      if (s.canSell() && (s.t < 70 || (s.haveN() >= 30 && s.money < 300))) { s.stock(); const sel = {}; for (const k in PROD) sel[k] = s.quote[k] > .82 || s.have(k) > s.quota() * 2 || s.money < 150 ? Math.min(s.have(k), s.quota()) : 0; go(s, 21, 22.6); if (s.sell(sel)) run(s, 5); }
      farm('arar', P); const free = P.filter(p => s.cells.some(c => c.pi === p && c.s === 1)), T = s.t; for (const [i, p] of free.entries()) { const L = Object.keys(CROPS).filter(k => s.seeds[k] >= 8).sort((a, b) => (s.dem === b) - (s.dem === a) || CROPS[b].price - CROPS[a].price); s.crop = L[i % Math.max(1, L.length)] || 'trigo'; if (s.seeds[s.crop]) farm('plantar', [p]); }
      for (const k of Object.keys(CROPS).reverse()) { const n = Math.min(8 + P.length * 6 - s.seeds[k] - (s.order?.items['sem_' + k] || 0), s.maxOrder('sem_' + k), Math.floor(s.money * .35 / CROPS[k].seed)); if (n > 3 && s.cropOk(k)) pay('semente', () => s.buyItem('sem_' + k, n)); }
      c.sede = s.cells.filter(c => s.need(c) === 'regar').length; water(); bichos(); if (s.fuel < 60 && s.cris) s.refuel(); if (s.order?.st === 'chegou') s.openPod(); while (s.inv.torreta) { s.p.x = [-5, -5, 5][s.turrets.length]; s.p.z = [20, -22, 21][s.turrets.length]; if (!s.placeTurret()) break; }
      if (s.dig && s.t > 30) { go(s, s.dig.x, s.dig.z, 15); for (let k = 0; k < 70 && s.dig; k++) s.step({ action: true, actionPress: k === 0 }); s.step({}); }
      sair();
      if (s.money > 150) shop(); run(s, 4);
    }
    if (s.canSell()) { s.stock(); if (s.sell()) run(s, 5); } if (s.order) s.openPod(); const vender = s.stats.ganho - g0;
    dia = false; s.t = Math.min(s.t, 1); run(s, 1.2); if (!s.in) { go(s, s.m.x + 2, s.m.z + 1, 12); s.step({ mech: true }); }
    const r = fight(s, habil); c.ger = r.gen; c.meca = Math.round(r.mech / s.mechMax * 100); c.perdidas = r.lost; c.seg = r.t; c.fim = r.phase; if (r.phase !== 'calma') { D.push(c); break; }
    run(s, 5); if (s.order) { run(s, 12); s.openPod(); run(s, 4); } while (s.breach.open > 0) { if (!s.cris) { if (!s.order && !pay('cristal', () => s.buyItem('cristal'))) break; while (s.cris + s.order.items.cristal < s.breach.need - s.breach.fix && pay('cristal', () => s.buyItem('cristal'))); run(s, 12); s.openPod(); } if (!s.refuel()) break; }
    if (s.in) s.step({ mech: true }); while (s.cris && s.genHp < 300) s.refuel(); pay('reparo', () => s.repair()); shop();
    c.camp = s.land; c.ct = s.doneN(); c.gal = s.hens.length; c.rob = +!!s.helper; c.seca = s.cells.filter(c => c.s === 2 && c.g < 1 && !c.w).length; c.tq = Math.round(s.tank); c.cresc = s.cells.filter(c => c.s === 2).length; if (!s.sleep()) { c.fim = 'preso'; D.push(c); break; } c.ganho = s.stats.ganho - g0; c.depois = s.money; c.mk = s.mkN; c.suc = s.metal; c.quit = s.quit; c.tar = Object.keys(s.done).length; c.niv = Object.values(s.lv).join('/'); c.sem = Object.values(s.seeds).join('/'); D.push(c);
  }
  return D;
}
if (process.argv[1]?.endsWith('economia.js')) { const [, , dif = 'normal', n = 3, dias = 10] = process.argv; for (let i = 0; i < +n; i++) { console.log(dif, 'semente', 101 + i); console.table(campanha(101 + i, dif, +dias)); } }
