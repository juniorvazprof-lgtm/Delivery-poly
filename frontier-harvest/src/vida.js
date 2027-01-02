// Vida da fazenda: cotação, contratos, habilidades, galinhas, robô ajudante e sono. Entra no protótipo de Sim.
import { findPath } from './nav.js';
import { ITEMS, PLACES, COWS, DT, GEN_HP } from './sim.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// culturas. dias: quantos amanheceres, regada, até amadurecer. Nunca no mesmo dia. drop: chance de a colheita devolver 1, 2, 3 ou 4 sementes
export const CROPS = {
  trigo: { nome: 'Trigo', dias: 2, seed: 6, price: 24, lv: 1, drop: [.3, .4, .2, .1] },
  repolho: { nome: 'Repolho', dias: 3, seed: 12, price: 44, lv: 2, drop: [.5, .32, .13, .05] },
  tomate: { nome: 'Tomate', dias: 4, seed: 24, price: 82, lv: 3, drop: [.62, .26, .09, .03] },
  milho: { nome: 'Milho', dias: 3, seed: 16, price: 54, lv: 4, drop: [.45, .35, .15, .05] },
  abobora: { nome: 'Abóbora', dias: 5, seed: 34, price: 120, lv: 5, drop: [.66, .24, .08, .02] },
  lumina: { nome: 'Lumina', dias: 5, seed: 70, price: 190, lv: 7, drop: [.8, .15, .04, .01], alien: 1, bonus: 'Brilha no escuro. Uma em cada três colheitas traz um cristal' },
  voracea: { nome: 'Vorácea', dias: 6, seed: 100, price: 270, lv: 9, drop: [.84, .12, .03, .01], alien: 1, bonus: 'Madura, morde os insetos que chegam perto. A colheita solta 3 de quitina' },
};
// tudo que o foguete leva
export const PROD = { ...Object.fromEntries(Object.entries(CROPS).map(([k, c]) => [k, { nome: c.nome, price: c.price }])), leite: { nome: 'Leite', price: 20 }, ovo: { nome: 'Ovos', price: 18 } };
export const zero = () => Object.fromEntries(Object.keys(PROD).map(k => [k, 0]));
export const BARN = 260, GLUT = .6, HENS = 8, HENDAYS = 3, NIGHTLEN = 130;
// água: o tanque da fazenda é finito. TAXA: encomenda feita à noite custa mais. COCHO: água e ração por dia para as vacas
export const TANK = 240, CARGA = 80, TAXA = 1.6, COCHO = { agua: 6, racao: 2 }, MILK = 3;
// campos: o primeiro é seu. lv: nível de Cultivo que libera. O quinto aumenta a redoma
export const LANDS = [null, { lv: 2, cost: 140 }, { lv: 3, cost: 320 }, { lv: 4, cost: 600 }, { lv: 6, cost: 1100, dome: 1 }, { lv: 8, cost: 1700 }];
// árvore: um ponto por nível em qualquer área. max: graus. req: habilidade que precisa vir antes
export const TREE = {
  crescer: { a: 'cultivo', nome: 'Adubação natural', fx: 'Chance de 8% por grau de a planta adiantar um dia ao amanhecer', max: 3, icon: 'plantar' },
  regador: { a: 'cultivo', nome: 'Regador grande', fx: 'Mais 16 de água por grau', max: 2, icon: 'regador', req: 'crescer' },
  cesta: { a: 'cultivo', nome: 'Cesta funda', fx: 'Mais 30 itens na cesta por grau', max: 2, icon: 'cesto', req: 'regador' },
  semente: { a: 'cultivo', nome: 'Mão boa', fx: 'Toda colheita devolve pelo menos 2 sementes', max: 1, icon: 'sem_trigo', req: 'cesta' },
  dobro: { a: 'cultivo', nome: 'Colheita farta', fx: '10% de chance de colher em dobro por grau', max: 2, icon: 'trigo', req: 'semente' },
  dano: { a: 'combate', nome: 'Pontaria', fx: '8% de dano em todas as armas por grau', max: 3, icon: 'power' },
  casco: { a: 'combate', nome: 'Casco reforçado', fx: 'O Ferrugem sofre 10% menos dano por grau', max: 2, icon: 'blind', req: 'dano' },
  pente: { a: 'combate', nome: 'Pente longo', fx: 'Escopeta com 7 cartuchos', max: 1, icon: 'pump', req: 'casco' },
  pulsar: { a: 'combate', nome: 'Pulso rápido', fx: 'O pulso recarrega 20% mais rápido', max: 1, icon: 'pulse', req: 'pente' },
  torres: { a: 'combate', nome: 'Torretas duplas', fx: 'Torretas causam o dobro de dano', max: 2, icon: 'torreta', req: 'pulsar' },
  folego: { a: 'explora', nome: 'Fôlego', fx: '12% de ar no exotraje por grau', max: 3, icon: 'ar' },
  veloz: { a: 'explora', nome: 'Pernas firmes', fx: 'Você anda 8% mais rápido por grau', max: 2, icon: 'dash', req: 'folego' },
  sucateiro: { a: 'explora', nome: 'Sucateiro', fx: 'Mais 3 de sucata por destroço, por grau', max: 2, icon: 'metal', req: 'veloz' },
  veio: { a: 'explora', nome: 'Veio rico', fx: 'Uma em cada três jazidas dá um cristal extra', max: 1, icon: 'cristal', req: 'sucateiro' },
  descanso: { a: 'explora', nome: 'Sono leve', fx: 'O cansaço pesa metade', max: 1, icon: 'lua', req: 'veio' },
};
TREE.torres.fx = 'Torretas causam 50% mais dano por grau';
// contratos de extermínio. c: contador. min: contratos já cumpridos para aparecer
export const CONTRACTS = [
  { id: 'c15', nome: 'Primeiro enxame', c: 'kills', n: 15, pay: { money: 60 }, min: 0 },
  { id: 's10', nome: 'Caça aos saltadores', c: 'k_corredor', n: 10, pay: { money: 90 }, min: 1 },
  { id: 'c50', nome: 'Cinquenta a menos', c: 'kills', n: 50, pay: { money: 160, metal: 6 }, min: 1 },
  { id: 'cu10', nome: 'Cortar o ácido', c: 'k_corrosivo', n: 10, pay: { money: 180, cris: 2 }, min: 2 },
  { id: 'pu15', nome: 'Onda de choque', c: 'k_pulso', n: 15, pay: { money: 150, quit: 10 }, min: 2 },
  { id: 'li2', nome: 'Lavoura intacta', c: 'limpas', n: 2, pay: { money: 220 }, min: 2 },
  { id: 'c100', nome: 'Cem cascas', c: 'kills', n: 100, pay: { money: 320, quit: 15 }, min: 3 },
  { id: 'pe20', nome: 'Com os pés no chão', c: 'k_pe', n: 20, pay: { money: 260, metal: 10 }, min: 3 },
  { id: 'g1', nome: 'Derrubar um gigante', c: 'gigantes', n: 1, pay: { money: 350, metal: 20 }, min: 3 },
  { id: 'to30', nome: 'Serviço das torretas', c: 'k_torreta', n: 30, pay: { money: 320, metal: 12 }, min: 4 },
  { id: 'op150', nome: 'Guerra aos guerreiros', c: 'k_operario', n: 150, pay: { money: 480, cris: 3 }, min: 5 },
  { id: 'c300', nome: 'Limpeza pesada', c: 'kills', n: 300, pay: { money: 750, metal: 20 }, min: 6 },
  { id: 'cu60', nome: 'Secar as glândulas', c: 'k_corrosivo', n: 60, pay: { money: 700, quit: 40 }, min: 7 },
  { id: 'li6', nome: 'Nem uma folha', c: 'limpas', n: 6, pay: { money: 900, cris: 5 }, min: 7 },
  { id: 'g3', nome: 'Três gigantes', c: 'gigantes', n: 3, pay: { money: 1200, metal: 30 }, min: 8 },
  { id: 'n1', nome: 'O primeiro ninho', c: 'ninhos', n: 1, pay: { money: 900, metal: 25 }, min: 4, jipe: 1 },
  { id: 'n3', nome: 'Terra queimada', c: 'ninhos', n: 3, pay: { money: 2200, cris: 8 }, min: 8, jipe: 1 },
  { id: 'c1000', nome: 'Mil insetos', c: 'kills', n: 1000, pay: { money: 2500, quit: 80 }, min: 8 },
];
export const SLOTS = 3;
const ALVO = { kills: 'insetos de qualquer tipo', k_operario: 'guerreiros', k_corredor: 'saltadores', k_corrosivo: 'cuspidores', gigantes: 'gigantes', k_pe: 'insetos a pé, com escopeta ou laser', k_torreta: 'insetos com as torretas', k_pulso: 'insetos com o pulso do Ferrugem', ninhos: 'ninhos de insetos nas dunas, fora da redoma', limpas: 'noites sem perder nenhuma planta', intactas: 'noites sem dano no gerador' };
export const alvo = c => c.c === 'limpas' || c.c === 'intactas' ? `Passe ${c.n} ${c.n > 1 ? ALVO[c.c] : ALVO[c.c].replace('noites', 'noite')}.` : `Elimine ${c.n} ${c.n > 1 ? ALVO[c.c] : ALVO[c.c].replace(/gigantes|insetos|ninhos/, w => w.slice(0, -1))}.`;

const GRAOS = ['trigo', 'repolho', 'milho', 'tomate', 'abobora'];
const vida = {
  // ------------------------------------------------ plantas: cada amanhecer regado vale um dia. Durante o dia a planta só mostra o avanço
  stepCrops() { for (const c of this.cells) if (c.s === 2 && c.w && c.g < 1 && this.fuel > 0) { const D = CROPS[c.crop].dias; c.g = Math.max(c.g, Math.min((c.d + .85) / D, c.g + DT * .85 / D / 150)); } },
  dawnCrops() { for (const c of this.cells) if (c.s === 2 && c.g < 1 && c.w && this.fuel > 0) { const D = CROPS[c.crop].dias; c.d += 1 + (c.f ? 1 : 0) + (this.rnd() < .08 * this.sk('crescer') ? 1 : 0); c.f = false; c.w = false; c.g = Math.min(1, c.d / D); c.ripe = c.g >= 1; } },

  // ------------------------------------------------ água: tudo sai do tanque, e carga nova vem da loja
  refill(quiet) { const q = Math.min(this.canMax - this.can, Math.floor(this.tank)); if (q <= 0) return 0; this.tank -= q; this.can += q; if (this.tank < 50) this.teach('agua'); if (!quiet) this.emit('water'); return q; },

  // ------------------------------------------------ vacas: água e ração todo dia. Cuidada, rende até 3 de leite; esquecida, seca
  cowFood() { return this.inv.racao + this.have('trigo'); },
  cocho(k, bot) {
    if (this.trough[k]) return false;
    if (k === 'agua') { if (bot) { if (this.tank < COCHO.agua) return false; this.tank -= COCHO.agua; } else { if (this.can < COCHO.agua) { this.warn('regador', this.can); return false; } this.can -= COCHO.agua; } }
    else { let q = COCHO.racao; if (this.cowFood() < q) { if (!bot) this.warn('racao', 0); return false; } for (const [o, i] of [[this.inv, 'racao'], [this.store, 'trigo'], [this.basket, 'trigo']]) { const v = Math.min(q, o[i]); o[i] -= v; q -= v; } }
    this.trough[k] = 1; this.stats.cuidados++; this.emit('feed', PLACES.cocho); return true;
  },
  dawnCows() { const ok = this.trough.agua && this.trough.racao; this.cow = this.cow.map(h => clamp(h + (ok ? 1 : -1), 0, MILK)); this.trough = { agua: 0, racao: 0 }; if (!ok) this.teach('vacas'); },

  // ------------------------------------------------ cotação: cada produto oscila por conta própria e tende a voltar ao normal
  rollMarket() { for (const k in PROD) { const q = this.quote[k] ?? 1; this.quote[k] = Math.round(clamp(1 + (q - 1) * .45 + (this.rnd() + this.rnd() - 1) * .55, .55, 1.7) * 100) / 100; (this.hist[k] ||= []).push(this.quote[k]); if (this.hist[k].length > 7) this.hist[k].shift(); } const L = Object.keys(PROD).filter(k => this.sells(k)); this.dem = L.sort((a, b) => this.quote[b] - this.quote[a])[0]; },
  sells(k) { return k === 'leite' || (k === 'ovo' ? this.hens.length > 0 || this.have(k) > 0 : this.cropOk(k) || this.have(k) > 0); },
  have(k) { return (this.basket[k] || 0) + (this.store[k] || 0); },
  haveN() { let n = 0; for (const k in PROD) n += this.have(k); return n; },
  quota() { return 24 + 8 * this.land; },
  unit(k) { return PROD[k].price * (this.quote[k] ?? 1) * this.D.pay; },
  worth(c) { let v = 0; for (const k in c) { const n = c[k] || 0, f = Math.min(n, Math.max(0, this.quota() - (this.sold[k] || 0))); v += this.unit(k) * (f + (n - f) * GLUT); } return Math.round(v); },
  // um lançamento por dia: leva o que a pessoa escolheu, da cesta primeiro e depois do celeiro
  canSell() { return this.calm && this.rocket.st === 'solo' && !this.flown; },
  sell(sel) {
    if (!this.canSell()) return 0; let n = 0; for (const k in PROD) { let q = clamp(Math.floor(sel ? sel[k] || 0 : this.have(k)), 0, this.have(k)); n += q; this.rocket.cargo[k] = q; const b = Math.min(q, this.basket[k]); this.basket[k] -= b; this.store[k] -= q - b; }
    if (!n) return 0; this.flown = true; this.rocket.st = 'sobe'; this.rocket.t = 0; this.stats.lancado++; this.teach('vender'); this.emit('launch', PLACES.foguete); return n;
  },
  storeN() { let n = 0; for (const k in PROD) n += this.store[k]; return n; },
  toStore(k, n) { const q = Math.min(n, BARN - this.storeN()); this.store[k] += q; return q; },
  stock() { let n = 0; for (const k in PROD) { const q = this.toStore(k, this.basket[k]); this.basket[k] -= q; n += q; } if (n) { this.emit('pick'); this.gain('basket', -n); } return n; },

  // ------------------------------------------------ campos
  landOk(i = this.land) { return !!LANDS[i] && this.lv.cultivo >= LANDS[i].lv; },
  buyLand() {
    const L = LANDS[this.land]; if (!L || !this.calm || !this.landOk()) { this.warn('cadeado'); return false; } if (!this.pay(L.cost)) return false;
    this.land++; if (L.dome) this.exp = true; const b = this.breach; this.rebuild(); if (b) { b.x = Math.cos(b.a) * this.R; b.z = Math.sin(b.a) * this.R; } this.teach('campos'); this.emit('expand'); return true;
  },

  // ------------------------------------------------ habilidades
  sk(k) { return this.skill[k] || 0; },
  canLearn(k) { const t = TREE[k]; return this.pts > 0 && this.sk(k) < t.max && (!t.req || this.sk(t.req) > 0); },
  learn(k) { if (!this.canLearn(k)) return false; this.pts--; this.skill[k] = this.sk(k) + 1; this.emit('learn'); return true; },

  // ------------------------------------------------ contratos: até três ao mesmo tempo, e o mesmo inseto conta para todos
  count_(c) { return this.stats[c] || 0; },
  offers() { return [...this.night, ...CONTRACTS.filter(c => !this.ct.done[c.id])]; },
  contract(id) { return this.night.find(c => c.id === id) || CONTRACTS.find(c => c.id === id); },
  doneN() { return Object.keys(this.ct.done).length; },
  ctLock(c) { return Math.max(0, (c.min || 0) - this.doneN()); },
  ctProg(c) { return this.ct.on[c.id] === undefined ? 0 : Math.min(c.n, this.count_(c.c) - this.ct.on[c.id]); },
  canTake(c) { return this.calm && this.ct.on[c.id] === undefined && !this.ct.done[c.id] && !c.ok && !this.ctLock(c) && !(c.jipe && !this.far) && Object.keys(this.ct.on).length < SLOTS && !(c.night && this.phase !== 'dia'); },
  take(id) { const c = this.contract(id); if (!c || !this.canTake(c)) return false; this.ct.on[id] = this.count_(c.c); this.teach('contratos'); return true; },
  drop(id) { if (this.ct.on[id] === undefined || !this.calm) return false; delete this.ct.on[id]; return true; },
  stepContracts() {
    for (const id in this.ct.on) { const c = this.contract(id); if (!c) { delete this.ct.on[id]; continue; } if (this.ctProg(c) < c.n) continue; delete this.ct.on[id]; if (c.night) c.ok = 1; else this.ct.done[id] = 1; this.stats.contratos++; for (const [k, v] of Object.entries(c.pay)) { this[k] += v; this.gain({ money: 'moeda', metal: 'metal', cris: 'cristal', quit: 'quitina' }[k], v); } this.emit('contract', { nome: c.nome }); }
  },
  // dois contratos só para esta noite, feitos sob medida para o ataque que vem; nunca os mesmos tipos de ontem
  rollNight() {
    const w = this.cf.waves, d = Math.min(this.day, 12), old = this.night.map(c => c.c), L = [], add = (c, n, pay, nome) => { if (n >= 1 && !old.includes(c)) L.push({ c, n: Math.round(n), pay: { money: Math.round(pay / 5) * 5 }, nome, night: 1 }); };
    add('k_operario', w.operario * .8, w.operario * 2.6 + 20, 'Hoje: guerreiros'); if (w.corredor > 5) add('k_corredor', w.corredor * .8, w.corredor * 4 + 20, 'Hoje: saltadores'); if (w.corrosivo > 2) add('k_corrosivo', w.corrosivo * .8, w.corrosivo * 7 + 25, 'Hoje: cuspidores');
    add('limpas', 1, 40 + d * 14, 'Hoje: nenhuma folha'); add('intactas', 1, 35 + d * 12, 'Hoje: gerador inteiro'); add('k_pulso', 5 + d, 40 + d * 12, 'Hoje: só no pulso'); if (this.arma) add('k_pe', 6 + d, 60 + d * 14, 'Hoje: a pé'); if (this.turrets.length) add('k_torreta', 6 + d * 2, 40 + d * 12, 'Hoje: torretas');
    for (const c of this.night) delete this.ct.on[c.id]; this.night = []; while (this.night.length < 2 && L.length) this.night.push({ ...L.splice(Math.floor(this.rnd() * L.length), 1)[0], id: `n${this.day}${this.night.length}` });
  },

  // ------------------------------------------------ galinhas
  henReady() { return this.hens.filter(a => a >= HENDAYS).length; },
  // comida: primeiro o milho da loja, depois as sementes comuns, da mais barata para a mais cara
  henFood() { let n = this.inv.quirera; for (const k of GRAOS) n += this.seeds[k]; return n; },
  feedHens() { let q = this.hens.length - this.fed, n = 0; for (const [o, k] of [[this.inv, 'quirera'], ...GRAOS.map(k => [this.seeds, k])]) { const v = Math.min(q, o[k]); o[k] -= v; q -= v; n += v; } this.fed += n; if (n) { this.emit('feed', PLACES.galinheiro); this.stats.cuidados++; } return n; },
  dawnHens() { const ord = this.hens.map((a, i) => i).sort((a, b) => this.hens[a] - this.hens[b]).slice(0, this.fed); let b = 0; for (const i of ord) { if (++this.hens[i] >= HENDAYS) b++; } this.fed = 0; const n = this.henReady(); this.eggs = Math.min(HENS * 4, this.eggs + b * 2); this.stats.galinhas = Math.max(this.stats.galinhas, n); if (n) this.teach('animais'); },
  takeEggs(bot) { if (!this.eggs) return 0; const q = bot ? this.toStore('ovo', this.eggs) : Math.min(this.eggs, this.bagMax - this.count()); if (!q) { if (!bot) this.warn('basket'); return 0; } this.eggs -= q; if (!bot) { this.basket.ovo += q; this.gain('ovo', q); } this.stats.ovos += q; this.emit('pick'); return q; },

  // ------------------------------------------------ sono: a noite tem fim; quem vira a noite acorda o dia cansado
  get slow() { return this.tired ? (this.tired > 1 ? .45 : .6) + (this.sk('descanso') ? (this.tired > 1 ? .275 : .2) : 0) : 1; },
  dawn() {
    const b = this.breach; if (b?.open > 0) { b.open = 0; b.sealed = true; this.fuel = Math.max(0, this.fuel - 40); this.genHp = Math.max(40, this.genHp - GEN_HP * .25); this.stats.noites++; this.emit('sealed', { x: b.x, z: b.z }); }
    this.tired = Math.min(2, this.tired + 1); this.teach('sono'); this.nextDay(false);
  },
  nextDay(slept) {
    this.day++; this.flown = false; this.sold = {}; if (this.money < 40) this.money = 40; if (slept) { this.tired = 0; this.hp = 100; this.refill(1); }
    this.dawnCrops(); this.dawnCows(); this.dawnHens(); this.startDay(false, slept); this.emit('newday', { slept });
  },

  // ------------------------------------------------ robô ajudante: cuida do quadrado ou do bicho mais próximo; no ataque, recolhe-se
  robotOk() { return this.lv.cultivo >= ITEMS.robo.lv && this.land >= ITEMS.robo.land; },
  robotCrop(c) { const ok = k => this.seeds[k] > 0; return [this.helper.crop, c.crop, this.crop, ...Object.keys(CROPS).reverse()].find(k => k && CROPS[k] && this.cropOk(k) && ok(k)); },
  robotJob() {
    const h = this.helper, D = (x, z) => Math.hypot(x - h.x, z - h.z); let best = null, bs = 1e9; const put = (x, z, type, w, o = {}) => { const s = D(x, z) + w; if (s < bs) { bs = s; best = { x, z, type, ...o }; } }, room = this.storeN() < BARN;
    for (const c of this.cells) { const n = this.need(c); if (!n || !h.on[n] || (n === 'regar' && this.tank < 1) || (n === 'plantar' && !this.robotCrop(c)) || (n === 'colher' && !room)) continue; put(c.x, c.z, n, { colher: 0, regar: 2, plantar: 6, arar: 9 }[n], { c }); }
    if (h.on.animais) { const C = PLACES.cocho; if ((!this.trough.agua && this.tank >= COCHO.agua) || (!this.trough.racao && this.cowFood() >= COCHO.racao)) put(C.x, C.z - 1, 'cocho', -25); if (this.hens.length > this.fed && this.henFood()) put(PLACES.galinheiro.x, PLACES.galinheiro.z, 'aves', -25); }
    if (h.on.animais && room) { if (this.eggs) put(PLACES.galinheiro.x, PLACES.galinheiro.z, 'ovos', -25); COWS.forEach(([x, z], i) => { if (this.milk[i]) put(x, z, 'leite', -25, { i }); }); } return best;
  },
  stepRobot() {
    const h = this.helper; if (!h) return; h.v = 0; h.w = Math.max(0, h.w - DT); if (h.w > 0) return;
    if (!this.calm || (this.phase === 'dia' && this.t < 8)) h.job = { ...PLACES.robo, type: 'casa' };
    else if (h.job?.type === 'casa' || (h.job?.c && this.need(h.job.c) !== h.job.type)) { h.job = null; h.path = null; }
    if (!h.job) { if ((h.think -= DT) > 0) return; h.think = .4; h.job = this.robotJob(); h.path = null; if (!h.job) return; }
    const j = h.job, d = Math.hypot(j.x - h.x, j.z - h.z), reach = { leite: 2, ovos: 2.1, aves: 2.1, cocho: 1.3, casa: .5 }[j.type] || .9;
    if (d < reach) {
      if (j.type === 'casa') return; h.dir = Math.atan2(j.x - h.x, j.z - h.z); h.w = .5; h.act = j.type; h.job = null; h.think = 0;
      if (j.type === 'ovos') this.takeEggs(true); else if (j.type === 'aves') this.feedHens(); else if (j.type === 'cocho') { this.cocho('agua', 1); this.cocho('racao', 1); } else if (j.type === 'leite') { this.milk[j.i] = false; this.toStore('leite', this.cow[j.i]); this.emit('pick'); } else this.farm(j.c, j.type, true); return;
    }
    if (!h.path?.length) { h.path = findPath(this.gS, h.x, h.z, j.x, j.z); if (!h.path.length) { h.job = null; h.think = 2; return; } }
    const q = h.path[0], dx = q.x - h.x, dz = q.z - h.z, l = Math.hypot(dx, dz); if (l < .25) { h.path.shift(); if (!h.path.length && d >= reach) { h.job = null; h.think = 2; } return; }
    h.v = Math.min(3.4, l / DT); h.dir += Math.atan2(Math.sin(Math.atan2(dx, dz) - h.dir), Math.cos(Math.atan2(dx, dz) - h.dir)) * .2; h.x += dx / l * h.v * DT; h.z += dz / l * h.v * DT;
  },
  // vorácea madura morde o inseto que chega perto
  stepBite() { if (this.phase !== 'invasao' || (this.biteT = (this.biteT || 0) - DT) > 0) return; this.biteT = .5; for (const c of this.cells) if (c.crop === 'voracea' && c.s === 2 && c.g >= 1) { const e = this.enemies.find(e => e.k !== 'gigante' && Math.hypot(e.x - c.x, e.z - c.z) < 2.4); if (e) this.hurt(e, 9, 0, 0, 'planta'); } },
};
export const mixin = P => Object.defineProperties(P, Object.getOwnPropertyDescriptors(vida));
