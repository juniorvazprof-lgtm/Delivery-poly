// Simulação pura em passo fixo: não conhece tela, som nem relógio real.
import { EVOLUCOES, ONDAS, PASSIVAS, PODERES, PORTOES, PRESETS, REGRAS as R, SINERGIAS } from "./config.js";
import { descarga, moveArsenal } from "./arsenal.js";
import { ATAQUES, TIPOS, abreFissuras, age, convoca, escudoBarra, golpeia, interrompe, moveAtaques, passagem, resolveGolpe } from "./inimigos.js";

export const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const limita = (v, m) => Math.max(-m, Math.min(m, v));

/** Reparte a cota em lotes. As sobras vão para os primeiros; a onda 1 abre com três. */
export function lotesDaOnda(i, cotas, n) {
  const total = cotas[i];
  if (i > 0) return Array.from({ length: n }, (_, k) => Math.floor(total / n) + (k < total % n ? 1 : 0));
  const resto = total - 3;
  return [3, ...Array.from({ length: n - 1 }, (_, k) => Math.floor(resto / (n - 1)) + (k < resto % (n - 1) ? 1 : 0))];
}

const CARGA = ["geada", "estilhacos", "eco", "pisca", "brasa", "guia"];
export function criaJogo({ preset = "ajustado", carga = false, sorte = Math.random, chefe = "cervo" } = {}) {
  // O teste de carga usa os poderes mais pesados de desenhar, no grau 3.
  const poderes = Object.fromEntries(Object.keys(PODERES).map((p) => [p, carga && CARGA.includes(p) ? R.graus : 0]));
  return {
    poderes, evol: {}, premios: [], presentes: 0, nevascaT: 0, ondaPremio: -1, passivas: Object.fromEntries(Object.keys(PASSIVAS).map((p) => [p, 0])), tipoChefe: chefe,
    fissuras: [], fogos: [], ganchos: [], brasaT: 1, giroGuia: 0, badaloT: 1, badaloEco: 0, ganchoT: 1, pendentes: 0, escolha: null, sorteios: R.sorteios, sinosBonus: 0, ecos: [], cacos: [], giroCaco: 0,
    cfg: PRESETS[preset], preset, carga, sorte,
    t: 0, onda: 0, lote: -1, fila: 0, proximoId: 1, fim: null,
    noel: {
      x: 0, z: 0, ax: 0, az: 0, vx: 0, vz: 0, empX: 0, empZ: 0, lento: false, dirX: 0, dirZ: -1, miraX: 0, miraZ: -1,
      vida: R.vida, vidaMax: R.vida, cura: 0, preso: 0, protecao: 0, esquiva: 0, recarga: 0, tiro: R.intervaloTiro, xp: 0, nivel: 1,
    },
    inimigos: [], neves: [], bombas: [], aneis: [], placas: [], chefe: null, ajuda: 0, tocou: false, passou: false, agenda: [], vistos: new Set(), golpe: null, causa: null, sinos: 0, bolas: [], cristais: [], eventos: [],
    abates: 0,
  };
}

export function nasce(j, x, z, tipo = "carvoeiro") {
  const d = Math.hypot(x - j.noel.x, z - j.noel.z);
  if (d < R.distSegura) { // nunca em cima do jogador
    const a = d > .01 ? Math.atan2(z - j.noel.z, x - j.noel.x) : 0;
    x = j.noel.x + Math.cos(a) * R.distSegura;
    z = j.noel.z + Math.sin(a) * R.distSegura;
    if (Math.abs(x) > R.meiaLargura) x = j.noel.x - Math.cos(a) * R.distSegura;
    if (Math.abs(z) > R.meiaAltura) z = j.noel.z - Math.sin(a) * R.distSegura;
  }
  const T = TIPOS[tipo];
  const e = { tipo, estado: tipo === "maldito" ? "dorme" : "anda", te: tipo === "maldito" ? 1.5 : 0, aviso: null, vx: 0, vz: 0, id: j.proximoId++, x, z, ax: x, az: z, vida: T.vida || j.cfg.vidas[Math.min(j.onda, j.cfg.vidas.length - 1)], gelo: 0, imune: 0, vel: (T.vel || j.cfg.velCarvoeiro) * (.92 + j.sorte() * .16), rumo: Math.atan2(j.noel.x - x, j.noel.z - z), golpe: 0, idade: 0 };
  j.inimigos.push(e);
  return e;
}

/** Grupos de até seis cruzam as luzes em pontos sorteados, por todos os lados. */
function cerco(j, n) {
  let x = 0, z = 0, naX = false;
  for (let i = 0; i < n; i++) {
    if (j.inimigos.length >= j.cfg.teto) { j.fila += n - i; return; }
    if (i % 6 === 0) {
      const p = j.sorte() * 2 * (R.meiaLargura + R.meiaAltura), lado = j.sorte() < .5 ? -1 : 1;
      naX = p < 2 * R.meiaLargura;
      x = naX ? p - R.meiaLargura : lado * R.meiaLargura;
      z = naX ? lado * R.meiaAltura : p - 2 * R.meiaLargura - R.meiaAltura;
    }
    const k = (i % 3 - 1) * .95, fundo = Math.floor(i % 6 / 3) * .9;
    nasce(j, limita(naX ? x + k : x - Math.sign(x) * fundo, R.meiaLargura), limita(naX ? z - Math.sign(z) * fundo : z + k, R.meiaAltura));
  }
}

function soltaLote(j, n, onda, lote) {
  if (j.cfg.cerco && (onda || lote)) return cerco(j, n);
  const { portoes, juntos } = ONDAS[onda];
  for (let i = 0; i < n; i++) {
    if (j.inimigos.length >= j.cfg.teto) { j.fila += n - i; return; }
    const g = PORTOES[portoes[(juntos ? lote : lote + i) % portoes.length]];
    const lado = ((i % 3) - 1) * 1.1 + (j.sorte() - .5) * .4, fundo = Math.floor(i / 3) * .9;
    const vertical = g[0] === 0;
    nasce(j, vertical ? lado : g[0] - Math.sign(g[0]) * fundo, vertical ? g[1] - Math.sign(g[1]) * fundo : lado);
  }
}

/** Agenda da onda: a novidade abre sozinha aos 3 s; o resto se espalha até perto do fim. */
function montaAgenda(j, onda) {
  j.agenda = [];
  for (const [tipo, n] of Object.entries(j.cfg.especiais?.[onda] || {})) {
    const novo = !j.vistos.has(tipo);
    for (let i = 0; i < n; i++) j.agenda.push({ tipo, t: onda * R.duracaoOnda + (novo && i === 0 ? (TIPOS[tipo].elite ? 16 : 3) : (novo && TIPOS[tipo].elite ? 16 : 4) + (i + .2 + j.sorte() * .6) / n * (R.duracaoOnda - (novo && TIPOS[tipo].elite ? 20 : 8)) + (novo ? 3 : 0)) });
  }
  j.agenda.sort((a, b) => a.t - b.t);
}
function entraEspecial(j, tipo) {
  if (j.inimigos.length >= j.cfg.teto || j.inimigos.filter((e) => e.tipo === tipo).length >= TIPOS[tipo].teto) return;
  if (tipo === "maldito") nasce(j, (j.sorte() * 2 - 1) * (R.meiaLargura - 2), (j.sorte() * 2 - 1) * (R.meiaAltura - 2), tipo); // já aparece na praça
  else if (j.sorte() < R.meiaLargura / (R.meiaLargura + R.meiaAltura)) nasce(j, (j.sorte() * 2 - 1) * R.meiaLargura, j.sorte() < .5 ? -R.meiaAltura : R.meiaAltura, tipo);
  else nasce(j, j.sorte() < .5 ? -R.meiaLargura : R.meiaLargura, (j.sorte() * 2 - 1) * R.meiaAltura, tipo);
  if (!j.vistos.has(tipo)) { j.vistos.add(tipo); j.eventos.push({ tipo: "novo", id: tipo }); }
}

function cai(j, x, z) {
  x = limita(x, R.meiaLargura - 1); z = limita(z, R.meiaAltura - 1);
  j.premios.push({ x, z, idade: 0 });
  j.eventos.push({ tipo: "premiocai", x, z });
}

/** Onda 8: a horda excedente se dispersa e o chefe entra pelo portão mais distante de Noel. */
function duelo(j) {
  const C = j.cfg.chefe, n = j.noel, comuns = () => j.inimigos.filter((e) => e !== j.chefe).length;
  if (!j.chefe) {
    Object.assign(j, { onda: R.totalOndas - 1, fila: 0, agenda: [], ajuda: j.t + 4 });
    j.eventos.push({ tipo: "onda", onda: j.onda });
    j.inimigos.sort((a, b) => dist2(a, n) - dist2(b, n));
    for (const e of j.inimigos.splice(C.teto)) j.eventos.push({ tipo: "some", x: e.x, z: e.z });
    j.inimigos.sort((a, b) => a.id - b.id);
    const [x, z] = Object.values(PORTOES).sort((a, b) => Math.hypot(b[0] - n.x, b[1] - n.z) - Math.hypot(a[0] - n.x, a[1] - n.z))[0];
    j.chefe = nasce(j, x, z, j.tipoChefe);
    if (j.cfg.premios) { // um último presente, para quem ainda não fechou a combinação
      const d = Math.hypot(n.x, n.z), dx = d > .5 ? -n.x / d : 0, dz = d > .5 ? -n.z / d : 1;
      cai(j, n.x + dx * 5, n.z + dz * 5);
    }
    Object.assign(j.chefe, { vida: C.vida, vidaMax: C.vida, te: 1.8 });
    j.eventos.push({ tipo: "chefe" });
  }
  if (j.t < j.ajuda) return;
  j.ajuda = j.t + C.cada;
  cerco(j, Math.max(0, Math.min(C.grupo, C.teto - comuns())));
}
/** Aos 4:35 toca o sino; 1,5 s depois o chefe da noite dá uma amostra do seu ataque. */
function anuncia(j) {
  const n = j.noel;
  if (!j.tocou) { j.tocou = true; j.eventos.push({ tipo: "sino" }); }
  if (j.passou || j.t < R.sinoCervo + 1.5) return;
  j.passou = true;
  if (j.tipoChefe === "krampus") return convoca(j, ATAQUES.krampus.turma);
  if (j.tipoChefe === "corrompido") {
    const a = j.sorte() * 6.3;
    j.eventos.push({ tipo: "racha" });
    return abreFissuras(j, n.x - Math.sin(a) * 5, n.z - Math.cos(a) * 5, a);
  }
  const emX = j.sorte() < .5, lado = (emX ? n.x : n.z) > 0 ? -1 : 1, meia = emX ? R.meiaLargura : R.meiaAltura;
  const e = nasce(j, 0, 0, j.tipoChefe);
  e.x = e.ax = emX ? lado * meia : n.x; e.z = e.az = emX ? n.z : lado * meia;
  passagem(j, e, emX ? -lado * Math.PI / 2 : lado > 0 ? Math.PI : 0, meia * 2);
  j.eventos.push({ tipo: "bramido" });
}

function entradas(j) {
  if (j.carga) {
    if (j.cfg.especiais) for (const t of Object.keys(TIPOS)) if (t !== "carvoeiro" && !TIPOS[t].chefe && j.inimigos.filter((e) => e.tipo === t).length < 4) { j.vistos.add(t); entraEspecial(j, t); }
    while (j.inimigos.length < j.cfg.teto) {
      const a = j.sorte() * Math.PI * 2;
      nasce(j, Math.cos(a) * 11, Math.sin(a) * 15);
    }
    return;
  }
  if (j.t >= ONDAS.length * R.duracaoOnda - 1e-6) return duelo(j);
  if (j.t >= R.sinoCervo && j.t < R.sinoCervo + 25) anuncia(j);
  const onda = Math.min(ONDAS.length - 1, Math.floor(j.t / R.duracaoOnda + 1e-9));
  const lote = Math.floor((j.t - onda * R.duracaoOnda) / (R.duracaoOnda / j.cfg.lotes) + 1e-9);
  if (onda !== j.onda) { j.onda = onda; j.lote = -1; j.fila = 0; j.eventos.push({ tipo: "onda", onda }); montaAgenda(j, onda); }
  while (j.agenda.length && j.agenda[0].t <= j.t) entraEspecial(j, j.agenda.shift().tipo);
  if (lote !== j.lote && lote < j.cfg.lotes) {
    j.lote = lote;
    const adiados = j.fila;
    j.fila = 0;
    let n = lotesDaOnda(onda, j.cfg.cotas, j.cfg.lotes)[lote] + adiados;
    // População mínima: quem abate rápido recebe reforço, e a praça nunca esvazia.
    if (j.cfg.minimos && (onda || lote)) n = Math.max(n, Math.min(j.cfg.reforco, j.cfg.minimos[onda] - j.inimigos.length));
    soltaLote(j, n, onda, lote);
  }
}

export function maisProximo(j, de, raio, fora) {
  let melhor = null, md = raio * raio;
  for (const e of j.inimigos) { // em ordem de criação: "<" resolve o empate
    if (e.vida <= 0 || e.intocavel || fora?.has(e.id)) continue;
    const d = dist2(de, e);
    if (d < md || (d === md && !melhor)) { md = d; melhor = e; }
  }
  return melhor;
}

function acerta(j, b, e) {
  fere(j, e, b.dano, { salto: b.saltos, deX: b.origemX, deZ: b.origemZ, eco: b.eco });
  b.atingidos.add(e.id);
  if (j.poderes.pisca) descarga(j, e, b.dano);
  if (b.saltos > 0 || !j.cfg.saltos) congela(j, e);
  b.origemX = e.x; b.origemZ = e.z;
  b.x = e.x; b.z = e.z;
  b.alvo = b.saltos < j.cfg.saltos + valorDe(j, "mola") + (j.evol.mola ? 3 : 0) ? maisProximo(j, e, R.raioSalto, b.atingidos) : null;
  b.saltos++;
  b.dano *= j.evol.mola ? 1 : j.cfg.retencao; // precisão integral; só o impacto é arredondado
}

/** Valor do poder no grau atual, ou 0 se ainda não foi escolhido. */
export const valorDe = (j, p) => (j.poderes[p] ? PODERES[p].valores[j.poderes[p] - 1] : 0);
export const passivaDe = (j, p) => (j.passivas[p] ? PASSIVAS[p].valores[j.passivas[p] - 1] : 0);
export const junta = (j, a, b) => j.poderes[a] > 0 && j.poderes[b] > 0;
export const alcance = (j) => R.alcance + passivaDe(j, "luneta");
export const intervaloTiro = (j) => R.intervaloTiro * (1 - (j.evol.pavio ? .55 : valorDe(j, "pavio")));

export function congela(j, e) {
  const s = valorDe(j, "geada");
  if (!s || e.vida <= 0 || e.imune > 0) return;
  if (TIPOS[e.tipo].chefe) { e.lento = Math.max(e.lento || 0, s); return; } // o Cervo só desacelera
  e.gelo = Math.max(e.gelo, s);
  interrompe(e);
  j.eventos.push({ tipo: "gelo", x: e.x, z: e.z });
}

export function fere(j, e, dano, extra) {
  if (e.vida <= 0 || e.intocavel) return;
  dano *= 1 + passivaDe(j, "luvas");
  const critico = j.sorte() < R.critico + passivaDe(j, "azevinho");
  const valor = Math.round(dano * (critico ? 2 : 1));
  e.vida -= valor;
  e.golpe = .14;
  j.eventos.push({ tipo: "impacto", x: e.x, z: e.z, valor, critico, ...extra });
  if (e.vida <= 0) {
    j.abates++;
    j.sinos += TIPOS[e.tipo].sinos;
    if (TIPOS[e.tipo].xp) j.cristais.push({ x: e.x, z: e.z, ax: e.x, az: e.z, idade: 0, puxado: false, valor: TIPOS[e.tipo].xp });
    j.eventos.push({ tipo: "abate", x: e.x, z: e.z, id: e.tipo });
    if (TIPOS[e.tipo].elite && j.cfg.premios && !j.carga && j.ondaPremio !== j.onda) { j.ondaPremio = j.onda; cai(j, e.x, e.z); } // um por onda
  }
}

/** O Cervo tem prioridade a até 5 m; depois, quem não está atrás de escudo. */
function escolheAlvo(j) {
  if (j.chefe?.vida > 0 && dist2(j.chefe, j.noel) <= R.miraChefe ** 2) return j.chefe;
  return miraLivre(j) || maisProximo(j, j.noel, alcance(j));
}
function miraLivre(j) {
  const n = j.noel, barrados = new Set();
  for (const e of j.inimigos) if (e.tipo === "guardiao") {
    const d = Math.hypot(e.x - n.x, e.z - n.z) || 1;
    if (escudoBarra(e, (e.x - n.x) / d, (e.z - n.z) / d)) barrados.add(e.id);
  }
  return barrados.size ? maisProximo(j, n, alcance(j), barrados) : null;
}

/** Par de bolas: a segunda procura outro alvo. */
function segunda(j, alvo, dano, eco) {
  if (!j.poderes.duplo) return;
  const fora = new Set([alvo.id]);
  for (let i = 0; i < (j.evol.duplo ? 2 : 1); i++) {
    const outro = maisProximo(j, j.noel, alcance(j), fora);
    if (!outro) return;
    fora.add(outro.id);
    dispara(j, outro, dano * (j.evol.duplo ? 1 : valorDe(j, "duplo")), eco, true);
  }
}
function dispara(j, alvo, dano, eco, extra) {
  const n = j.noel;
  j.bolas.push({ x: n.x, z: n.z, ax: n.x, az: n.z, origemX: n.x, origemZ: n.z, alvo, dano, inicial: dano, eco, saltos: 0, atingidos: new Set() });
  j.eventos.push({ tipo: "tiro", eco });
  if (!eco && !extra && j.poderes.eco) // Eco nunca cria outro Eco
    for (let i = 1; i <= (j.evol.eco ? 2 : 1); i++) j.ecos.push({ t: R.ecoAtraso * i, dano: dano * (j.evol.eco ? .7 : valorDe(j, "eco")) });
}

function moveEcos(j, dt) {
  for (const e of j.ecos) {
    if ((e.t -= dt) > 1e-9) continue;
    e.fim = true;
    const alvo = escolheAlvo(j); // busca de novo; sem alvo, o Eco se perde
    if (alvo) { dispara(j, alvo, e.dano, true); segunda(j, alvo, e.dano, true); }
  }
  j.ecos = j.ecos.filter((e) => !e.fim);
}

/** Na quebra, cacos radiais. O último alvo atingido fica de fora: a bola quebrou nele. */
function estilhaca(j, b, barrado) {
  const n = b.atingidos.size || barrado ? (j.evol.estilhacos ? 14 : valorDe(j, "estilhacos")) : 0;
  j.giroCaco += 1.1;
  for (let i = 0; i < n && j.cacos.length < R.tetoCacos; i++) {
    const a = j.giroCaco + i / n * Math.PI * 2;
    j.cacos.push({ x: b.x, z: b.z, ax: b.x, az: b.z, vx: Math.cos(a), vz: Math.sin(a), resta: R.alcanceCaco, dano: b.inicial * (j.evol.estilhacos ? .5 : R.cacoFracao), alvo: null, saltou: false, atingidos: new Set(barrado ? [barrado.id] : [...b.atingidos].slice(-1)) });
  }
}

function moveCacos(j, dt) {
  const passo = R.velCaco * dt;
  for (const c of j.cacos) {
    c.ax = c.x; c.az = c.z;
    if (c.alvo) { // salto de Geada + Estilhaços
      if (c.alvo.vida <= 0) { c.fim = true; continue; }
      const dx = c.alvo.x - c.x, dz = c.alvo.z - c.z, d = Math.hypot(dx, dz) || 1;
      c.vx = dx / d; c.vz = dz / d;
    }
    c.x += c.vx * passo; c.z += c.vz * passo;
    c.resta -= passo;
    const e = j.inimigos.find((i) => i.vida > 0 && !i.intocavel && !c.atingidos.has(i.id) && (!c.alvo || c.alvo === i) && dist2(i, c) < (TIPOS[i.tipo].raio + .12) ** 2);
    if (!e) { if (c.resta <= 0) c.fim = true; continue; }
    fere(j, e, c.dano, { caco: true, salto: 0 });
    c.atingidos.add(e.id);
    if (c.saltou) congela(j, e);
    c.alvo = j.poderes.geada && !c.saltou ? maisProximo(j, e, R.raioSalto, c.atingidos) : null;
    if (!c.alvo) { c.fim = true; continue; }
    c.saltou = true;
    c.dano *= R.retencao;
    c.resta = R.raioSalto + 2;
  }
  j.cacos = j.cacos.filter((c) => !c.fim);
}

// ---- escolhas de nível
export function elegiveis(j) {
  const cabem = (tem, max, ids) => { const cheio = Object.values(tem).filter(Boolean).length >= max; return ids.filter((p) => tem[p] < R.graus && (tem[p] > 0 || !cheio)); };
  return [...cabem(j.poderes, j.cfg.maxPoderes, Object.keys(PODERES).slice(0, j.cfg.poderes)), ...cabem(j.passivas, j.cfg.maxPassivas, Object.keys(PASSIVAS))];
}
export const podeEvoluir = (j, p) => j.poderes[p] === R.graus && !j.evol[p] && j.passivas[EVOLUCOES[p].passiva] > 0;
function sinergiaDe(j, id) {
  const par = SINERGIAS.find(([a, b]) => (a === id && j.poderes[b]) || (b === id && j.poderes[a]));
  return par ? { com: par[0] === id ? par[1] : par[0], texto: par[2], nome: par[3] } : null;
}
const sorteado = (j, v) => v[Math.min(v.length - 1, Math.floor(j.sorte() * v.length))];
/** Presente de elite: evolução, se houver uma pronta; senão, um grau em algo que Noel já tem. */
function presente(j) {
  const prontos = j.cfg.premios ? Object.keys(EVOLUCOES).filter((p) => podeEvoluir(j, p)) : [];
  if (prontos.length) return { id: sorteado(j, prontos), grau: R.graus, evolucao: true };
  const todos = elegiveis(j), meus = todos.filter((id) => (j.poderes[id] || j.passivas[id]) > 0), lista = meus.length ? meus : todos;
  if (!lista.length) return { id: j.noel.vida < j.noel.vidaMax ? "cura" : "sinos" };
  const id = sorteado(j, lista);
  return id in PASSIVAS ? { id, grau: j.passivas[id] + 1, passiva: true } : { id, grau: j.poderes[id] + 1, sinergia: sinergiaDe(j, id) };
}
function sorteia(j) {
  const v = elegiveis(j), opcoes = [];
  while (v.length && opcoes.length < 3) {
    let k = Math.min(v.length - 1, Math.floor(j.sorte() * v.length));
    // Com doze poderes, metade dos sorteios reserva uma carta para um par ainda não formado.
    if (j.cfg.maxPassivas && !opcoes.length && j.sorte() < .5) {
      const pares = v.filter((id) => j.poderes[id] === 0 && SINERGIAS.some(([a, b]) => (a === id && j.poderes[b]) || (b === id && j.poderes[a])));
      if (pares.length) k = v.indexOf(pares[Math.min(pares.length - 1, Math.floor(j.sorte() * pares.length))]);
    }
    const id = v.splice(k, 1)[0];
    if (id in PASSIVAS) { opcoes.push({ id, grau: j.passivas[id] + 1, passiva: true }); continue; }
    opcoes.push({ id, grau: j.poderes[id] + 1, sinergia: sinergiaDe(j, id) });
  }
  for (const id of ["cura", "sinos"]) if (opcoes.length < 3) opcoes.push({ id });
  return opcoes;
}
function abreEscolha(j) {
  while (!j.escolha && (j.presentes > 0 || j.pendentes > 0)) {
    if (j.presentes > 0) { // o presente vem antes da subida de nível
      j.presentes--;
      j.escolha = [{ ...presente(j), premio: true }];
      j.eventos.push({ tipo: "escolha" });
      continue;
    }
    j.pendentes--;
    if (elegiveis(j).length) { j.escolha = sorteia(j); j.eventos.push({ tipo: "escolha" }); }
    else { j.sinosBonus += R.sinosReserva; j.eventos.push({ tipo: "sinos", valor: R.sinosReserva }); }
  }
}
export function escolhe(j, i) {
  const o = j.escolha?.[i];
  if (!o) return false;
  if (o.evolucao) j.evol[o.id] = true;
  else if (o.id === "cura") j.noel.vida = Math.min(j.noel.vidaMax, j.noel.vida + R.curaReserva);
  else if (o.id === "sinos") j.sinosBonus += R.sinosReserva;
  else if (o.passiva) {
    j.passivas[o.id]++;
    if (o.id === "casaco") { j.noel.vidaMax += 20; j.noel.vida += 20; }
  } else j.poderes[o.id]++;
  j.escolha = null;
  j.eventos.push({ tipo: "poder", id: o.id });
  abreEscolha(j);
  return true;
}
/** Pares já formados, para a pausa e o fim. */
export const sinergiasAtivas = (j) => SINERGIAS.filter(([a, b]) => junta(j, a, b));
export const podeSortear = (j) => !!j.escolha && !j.escolha[0].premio && j.sorteios > 0 && elegiveis(j).length > 3;
export function sorteiaDeNovo(j) {
  if (!podeSortear(j)) return false;
  j.sorteios--;
  j.escolha = sorteia(j);
  return true;
}
export const sinosDaNoite = (j) => j.sinos + j.sinosBonus;

function moveBolas(j, dt) {
  for (const b of j.bolas) {
    b.ax = b.x; b.az = b.z;
    if (b.alvo && b.alvo.vida <= 0) b.alvo = maisProximo(j, b, R.raioSalto, b.atingidos);
    if (!b.alvo) { b.fim = true; estilhaca(j, b); j.eventos.push({ tipo: "quebra", x: b.x, z: b.z }); continue; }
    const dx = b.alvo.x - b.x, dz = b.alvo.z - b.z, d = Math.hypot(dx, dz), passo = R.velBola * dt;
    const g = j.inimigos.find((e) => e.vida > 0 && !b.atingidos.has(e.id) && dist2(e, b) < ATAQUES.guardiao.raio ** 2 && escudoBarra(e, dx / d, dz / d));
    if (g) { // o Guardião também cobre quem está atrás dele
      b.fim = true;
      j.eventos.push({ tipo: "bloqueio", x: g.x, z: g.z, deX: b.origemX, deZ: b.origemZ });
      estilhaca(j, b, g);
    } else if (d <= passo + TIPOS[b.alvo.tipo].raio) acerta(j, b, b.alvo);
    else { b.x += dx / d * passo; b.z += dz / d * passo; }
  }
  j.bolas = j.bolas.filter((b) => !b.fim);
}

function moveNoel(j, dt, ent) {
  const n = j.noel;
  n.ax = n.x; n.az = n.z;
  let mx = ent.x || 0, mz = ent.z || 0;
  const m = Math.hypot(mx, mz);
  if (m > 1) { mx /= m; mz /= m; }
  if (m > .05) { n.dirX = mx / Math.min(m, 1); n.dirZ = mz / Math.min(m, 1); }
  n.recarga = Math.max(0, n.recarga - dt);
  n.preso = Math.max(0, n.preso - dt);
  if (n.vida > 0 && n.vida < n.vidaMax && (n.cura += passivaDe(j, "chocolate") * dt) >= 1) { n.cura -= 1; n.vida++; }
  n.protecao = Math.max(0, n.protecao - dt);
  n.esquivou = n.esquiva > 0;
  if (ent.esquiva && n.recarga <= 0) {
    n.esquiva = R.esquivaTempo;
    n.recarga = n.recargaMax = R.esquivaRecarga * (1 - passivaDe(j, "patins"));
    n.preso = 0; // a esquiva rompe as raízes
    n.esqX = n.dirX; n.esqZ = n.dirZ;
    j.eventos.push({ tipo: "esquiva" });
  }
  if (n.esquiva > 0) {
    const k = Math.min(dt, n.esquiva) * R.esquivaDist / R.esquivaTempo;
    n.esquiva = n.esquiva - dt < 1e-6 ? 0 : n.esquiva - dt;
    n.vx = n.esqX * k / dt; n.vz = n.esqZ * k / dt;
  } else {
    const v = n.preso > 0 ? 0 : j.cfg.velNoel * (1 + passivaDe(j, "botas")) * (n.lento ? ATAQUES.feiticeira.lentidao : 1);
    n.vx = mx * v + n.empX; n.vz = mz * v + n.empZ; // empurrão do Golem
  }
  n.empX *= 1 - 6 * dt; n.empZ *= 1 - 6 * dt;
  if (Math.hypot(n.empX, n.empZ) < .2) n.empX = n.empZ = 0;
  n.x = limita(n.x + n.vx * dt, R.meiaLargura - R.raioNoel);
  n.z = limita(n.z + n.vz * dt, R.meiaAltura - R.raioNoel);
}

function moveInimigos(j, dt) {
  const n = j.noel, v = j.inimigos;
  for (const e of v) {
    e.ax = e.x; e.az = e.z;
    e.golpe = Math.max(0, e.golpe - dt);
    if (e.gelo > 0) { // congelado não anda nem fere
      e.gelo -= dt;
      if (e.gelo <= 0) { e.gelo = 0; e.imune = j.cfg.imunidadeGelo; }
      continue;
    }
    e.idade += dt;
    e.imune = Math.max(0, e.imune - dt);
    const tipo = TIPOS[e.tipo], contato = R.raioNoel + tipo.raio, d = age(j, e, dt);
    if (d > contato * .92 || e.estado === "corre" || tipo.voa) { e.x += e.vx * dt; e.z += e.vz * dt; }
    const forca = e.tipo === "carvoeiro" ? j.cfg.danoContato : e.tipo === "quebra_nozes" ? j.cfg.tanque.contato : tipo.contato;
    if (d < contato && forca) golpeia(j, forca, e.tipo);
  }
  // Quem voa ou investe atravessa a horda; gelo e caixa parada não são empurrados.
  const livre = (e) => TIPOS[e.tipo].voa || e.estado === "corre", preso = (e) => e.gelo > 0 || e.estado === "dorme" || e.estado === "treme", peso = (e) => (TIPOS[e.tipo].chefe ? 2 : TIPOS[e.tipo].elite ? 1 : 0), rs = v.map((e) => TIPOS[e.tipo].raio);
  for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) {
    const dx = v[b].x - v[a].x, dz = v[b].z - v[a].z, d2 = dx * dx + dz * dz;
    const junto = rs[a] + rs[b] + .1;
    if (d2 > junto * junto || livre(v[a]) || livre(v[b])) continue;
    const d = Math.sqrt(d2) || .01, f = (junto - d) * .25 / d, ex = dx || .01, ga = preso(v[a]) || peso(v[a]) > peso(v[b]), gb = preso(v[b]) || peso(v[b]) > peso(v[a]);
    const pa = ga ? 0 : gb ? 2 : 1, pb = gb ? 0 : ga ? 2 : 1;
    v[a].x -= ex * f * pa; v[a].z -= dz * f * pa; v[b].x += ex * f * pb; v[b].z += dz * f * pb;
  }
  for (const e of v) { e.x = limita(e.x, R.meiaLargura); e.z = limita(e.z, R.meiaAltura); }
}

function coleta(j, dt) {
  const n = j.noel, raio = j.evol.ima ? 99 : valorDe(j, "ima") || R.raioColeta;
  for (const c of j.cristais) {
    c.ax = c.x; c.az = c.z; c.idade += dt;
    const d = Math.sqrt(dist2(c, n));
    if (d <= raio) c.puxado = true;
    if (!c.puxado) continue;
    const passo = 14 * dt;
    if (d > passo + .2) { c.x += (n.x - c.x) / d * passo; c.z += (n.z - c.z) / d * passo; continue; }
    c.fim = true;
    n.xp += c.valor || 1;
    j.eventos.push({ tipo: "coleta" });
    const custo = j.cfg.custoNivel(n.nivel);
    if (n.xp >= custo) { n.xp -= custo; n.nivel++; if (!j.carga) j.pendentes++; j.eventos.push({ tipo: "nivel", nivel: n.nivel }); }
  }
  j.cristais = j.cristais.filter((c) => !c.fim);
  for (const p of j.premios) {
    p.idade += dt;
    if (p.idade < .5 || dist2(p, n) > R.raioPremio ** 2) continue;
    p.fim = true;
    j.presentes++;
    j.eventos.push({ tipo: "premio", x: p.x, z: p.z });
  }
  j.premios = j.premios.filter((p) => !p.fim);
}

/** O Cervo caiu: os ataques em curso se desfazem e a horda some. */
function vence(j, dt) {
  for (const e of j.inimigos) j.eventos.push({ tipo: "some", x: e.x, z: e.z });
  for (const k of ["inimigos", "neves", "bombas", "aneis", "placas", "fissuras", "premios", "fogos", "ganchos", "bolas", "cacos", "ecos"]) j[k] = [];
  j.t += dt;
  j.fim = "vitoria";
  j.eventos.push({ tipo: "fim", fim: j.fim });
}

/** Avança um passo fixo. entrada: {x, z, esquiva}. */
export function avanca(j, entrada) {
  if (j.fim || j.escolha) return; // a escolha para o relógio
  const dt = R.passo, n = j.noel;
  entradas(j);
  moveNoel(j, dt, entrada);
  n.tiro = Math.max(0, n.tiro - dt);
  const alvo = escolheAlvo(j);
  if (alvo) {
    const d = Math.hypot(alvo.x - n.x, alvo.z - n.z) || 1;
    n.miraX = (alvo.x - n.x) / d; n.miraZ = (alvo.z - n.z) / d;
    if (n.tiro <= 1e-9) {
      n.tiro = intervaloTiro(j);
      dispara(j, alvo, R.dano, false);
      segunda(j, alvo, R.dano, false);
    }
  }
  n.temAlvo = !!alvo;
  moveEcos(j, dt);
  moveBolas(j, dt);
  moveCacos(j, dt);
  moveArsenal(j, dt);
  j.inimigos = j.inimigos.filter((e) => e.vida > 0 && !e.saiu);
  if (j.chefe?.vida <= 0) return vence(j, dt); // no empate, a vitória prevalece
  moveInimigos(j, dt);
  moveAtaques(j, dt);
  resolveGolpe(j);
  coleta(j, dt);
  j.t += dt;
  if (j.carga && j.t >= 60 - 1e-6) j.fim = "vitoria";
  else if (n.vida <= 0) j.fim = "derrota";
  if (j.fim) j.eventos.push({ tipo: "fim", fim: j.fim });
  else abreEscolha(j);
}
