// Simulação pura em passo fixo: não conhece tela, som nem relógio real.
import { ONDAS, PODERES, PORTOES, PRESETS, REGRAS as R, SINERGIAS } from "./config.js";

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const limita = (v, m) => Math.max(-m, Math.min(m, v));

/** Reparte a cota em lotes. As sobras vão para os primeiros; a onda 1 abre com três. */
export function lotesDaOnda(i, cotas, n) {
  const total = cotas[i];
  if (i > 0) return Array.from({ length: n }, (_, k) => Math.floor(total / n) + (k < total % n ? 1 : 0));
  const resto = total - 3;
  return [3, ...Array.from({ length: n - 1 }, (_, k) => Math.floor(resto / (n - 1)) + (k < resto % (n - 1) ? 1 : 0))];
}

export function criaJogo({ preset = "ajustado", carga = false, sorte = Math.random } = {}) {
  // O teste de carga usa a combinação mais pesada: tudo no grau 3.
  const poderes = Object.fromEntries(Object.keys(PODERES).map((p) => [p, carga ? R.graus : 0]));
  return {
    poderes, pendentes: 0, escolha: null, sorteios: R.sorteios, sinosBonus: 0, ecos: [], cacos: [], giroCaco: 0,
    cfg: PRESETS[preset], preset, carga, sorte,
    t: 0, onda: 0, lote: -1, fila: 0, proximoId: 1, fim: null,
    noel: {
      x: 0, z: 0, ax: 0, az: 0, vx: 0, vz: 0, dirX: 0, dirZ: -1, miraX: 0, miraZ: -1,
      vida: R.vida, protecao: 0, esquiva: 0, recarga: 0, tiro: R.intervaloTiro, xp: 0, nivel: 1,
    },
    inimigos: [], bolas: [], cristais: [], eventos: [],
    abates: 0, combo: 0, comboT: 0, melhorCombo: 0,
  };
}

function nasce(j, x, z) {
  const d = Math.hypot(x - j.noel.x, z - j.noel.z);
  if (d < R.distSegura) { // nunca em cima do jogador
    const a = d > .01 ? Math.atan2(z - j.noel.z, x - j.noel.x) : 0;
    x = j.noel.x + Math.cos(a) * R.distSegura;
    z = j.noel.z + Math.sin(a) * R.distSegura;
    if (Math.abs(x) > R.meiaLargura) x = j.noel.x - Math.cos(a) * R.distSegura;
    if (Math.abs(z) > R.meiaAltura) z = j.noel.z - Math.sin(a) * R.distSegura;
  }
  const e = { id: j.proximoId++, x, z, ax: x, az: z, vida: j.cfg.vidas[j.onda], gelo: 0, imune: 0, vel: j.cfg.velCarvoeiro * (.92 + j.sorte() * .16), rumo: 0, golpe: 0, idade: 0 };
  j.inimigos.push(e);
  return e;
}

/** Grupos de até seis pulam a cerca em pontos sorteados, por todos os lados. */
function cerca(j, n) {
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
  if (j.cfg.cerco && (onda || lote)) return cerca(j, n);
  const { portoes, juntos } = ONDAS[onda];
  for (let i = 0; i < n; i++) {
    if (j.inimigos.length >= j.cfg.teto) { j.fila += n - i; return; }
    const g = PORTOES[portoes[(juntos ? lote : lote + i) % portoes.length]];
    const lado = ((i % 3) - 1) * 1.1 + (j.sorte() - .5) * .4, fundo = Math.floor(i / 3) * .9;
    const vertical = g[0] === 0;
    nasce(j, vertical ? lado : g[0] - Math.sign(g[0]) * fundo, vertical ? g[1] - Math.sign(g[1]) * fundo : lado);
  }
}

function entradas(j) {
  if (j.carga) {
    while (j.inimigos.length < j.cfg.teto) {
      const a = j.sorte() * Math.PI * 2;
      nasce(j, Math.cos(a) * 11, Math.sin(a) * 15);
    }
    return;
  }
  const onda = Math.min(ONDAS.length - 1, Math.floor(j.t / R.duracaoOnda + 1e-9));
  const lote = Math.floor((j.t - onda * R.duracaoOnda) / (R.duracaoOnda / j.cfg.lotes) + 1e-9);
  if (onda !== j.onda) { j.onda = onda; j.lote = -1; j.fila = 0; j.eventos.push({ tipo: "onda", onda }); }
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

function maisProximo(j, de, raio, fora) {
  let melhor = null, md = raio * raio;
  for (const e of j.inimigos) { // em ordem de criação: "<" resolve o empate
    if (e.vida <= 0 || fora?.has(e.id)) continue;
    const d = dist2(de, e);
    if (d < md || (d === md && !melhor)) { md = d; melhor = e; }
  }
  return melhor;
}

function acerta(j, b, e) {
  fere(j, e, b.dano, { salto: b.saltos, deX: b.origemX, deZ: b.origemZ, eco: b.eco });
  b.atingidos.add(e.id);
  if (b.saltos > 0 || !j.cfg.saltos) congela(j, e);
  b.origemX = e.x; b.origemZ = e.z;
  b.x = e.x; b.z = e.z;
  b.alvo = b.saltos < j.cfg.saltos + valorDe(j, "mola") ? maisProximo(j, e, R.raioSalto, b.atingidos) : null;
  b.saltos++;
  b.dano *= R.retencao; // precisão integral; só o impacto é arredondado
}

/** Valor do poder no grau atual, ou 0 se ainda não foi escolhido. */
export const valorDe = (j, p) => (j.poderes[p] ? PODERES[p].valores[j.poderes[p] - 1] : 0);
export const intervaloTiro = (j) => R.intervaloTiro * (1 - valorDe(j, "pavio"));

function congela(j, e) {
  const s = valorDe(j, "geada");
  if (!s || e.vida <= 0 || e.imune > 0) return;
  e.gelo = Math.max(e.gelo, s);
  j.eventos.push({ tipo: "gelo", x: e.x, z: e.z });
}

function fere(j, e, dano, extra) {
  const critico = j.sorte() < R.critico;
  const valor = Math.round(dano * (critico ? 2 : 1));
  e.vida -= valor;
  e.golpe = .14;
  j.eventos.push({ tipo: "impacto", x: e.x, z: e.z, valor, critico, ...extra });
  if (e.vida <= 0) {
    j.abates++;
    j.combo++;
    j.comboT = R.janelaCombo;
    j.melhorCombo = Math.max(j.melhorCombo, j.combo);
    j.cristais.push({ x: e.x, z: e.z, ax: e.x, az: e.z, idade: 0, puxado: false });
    j.eventos.push({ tipo: "abate", x: e.x, z: e.z });
  }
}

function dispara(j, alvo, dano, eco) {
  const n = j.noel;
  j.bolas.push({ x: n.x, z: n.z, ax: n.x, az: n.z, origemX: n.x, origemZ: n.z, alvo, dano, inicial: dano, eco, saltos: 0, atingidos: new Set() });
  j.eventos.push({ tipo: "tiro", eco });
  if (!eco && j.poderes.eco) j.ecos.push({ t: R.ecoAtraso, dano: dano * valorDe(j, "eco") }); // Eco nunca cria outro Eco
}

function moveEcos(j, dt) {
  for (const e of j.ecos) {
    if ((e.t -= dt) > 1e-9) continue;
    e.fim = true;
    const alvo = maisProximo(j, j.noel, R.alcance); // busca de novo; sem alvo, o Eco se perde
    if (alvo) dispara(j, alvo, e.dano, true);
  }
  j.ecos = j.ecos.filter((e) => !e.fim);
}

/** Na quebra, cacos radiais. O último alvo atingido fica de fora: a bola quebrou nele. */
function estilhaca(j, b) {
  const n = b.atingidos.size ? valorDe(j, "estilhacos") : 0;
  j.giroCaco += 1.1;
  for (let i = 0; i < n && j.cacos.length < R.tetoCacos; i++) {
    const a = j.giroCaco + i / n * Math.PI * 2;
    j.cacos.push({ x: b.x, z: b.z, ax: b.x, az: b.z, vx: Math.cos(a), vz: Math.sin(a), resta: R.alcanceCaco, dano: b.inicial * R.cacoFracao, alvo: null, saltou: false, atingidos: new Set([...b.atingidos].slice(-1)) });
  }
}

function moveCacos(j, dt) {
  const passo = R.velCaco * dt, toque = (R.raioCarvoeiro + .12) ** 2;
  for (const c of j.cacos) {
    c.ax = c.x; c.az = c.z;
    if (c.alvo) { // salto de Geada + Estilhaços
      if (c.alvo.vida <= 0) { c.fim = true; continue; }
      const dx = c.alvo.x - c.x, dz = c.alvo.z - c.z, d = Math.hypot(dx, dz) || 1;
      c.vx = dx / d; c.vz = dz / d;
    }
    c.x += c.vx * passo; c.z += c.vz * passo;
    c.resta -= passo;
    const e = j.inimigos.find((i) => i.vida > 0 && !c.atingidos.has(i.id) && (!c.alvo || c.alvo === i) && dist2(i, c) < toque);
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
  const cheio = Object.values(j.poderes).filter(Boolean).length >= j.cfg.maxPoderes;
  return Object.keys(PODERES).filter((p) => j.poderes[p] < R.graus && (j.poderes[p] > 0 || !cheio));
}
function sorteia(j) {
  const v = elegiveis(j), opcoes = [];
  while (v.length && opcoes.length < 3) {
    const id = v.splice(Math.min(v.length - 1, Math.floor(j.sorte() * v.length)), 1)[0];
    const par = SINERGIAS.find(([a, b]) => (a === id && j.poderes[b]) || (b === id && j.poderes[a]));
    opcoes.push({ id, grau: j.poderes[id] + 1, sinergia: par ? { com: par[0] === id ? par[1] : par[0], texto: par[2] } : null });
  }
  for (const id of ["cura", "sinos"]) if (opcoes.length < 3) opcoes.push({ id });
  return opcoes;
}
function abreEscolha(j) {
  while (j.pendentes > 0 && !j.escolha) {
    j.pendentes--;
    if (elegiveis(j).length) { j.escolha = sorteia(j); j.eventos.push({ tipo: "escolha" }); }
    else { j.sinosBonus += R.sinosReserva; j.eventos.push({ tipo: "sinos", valor: R.sinosReserva }); }
  }
}
export function escolhe(j, i) {
  const o = j.escolha?.[i];
  if (!o) return false;
  if (o.id === "cura") j.noel.vida = Math.min(R.vida, j.noel.vida + R.curaReserva);
  else if (o.id === "sinos") j.sinosBonus += R.sinosReserva;
  else j.poderes[o.id]++;
  j.escolha = null;
  j.eventos.push({ tipo: "poder", id: o.id });
  abreEscolha(j);
  return true;
}
export const podeSortear = (j) => !!j.escolha && j.sorteios > 0 && elegiveis(j).length > 3;
export function sorteiaDeNovo(j) {
  if (!podeSortear(j)) return false;
  j.sorteios--;
  j.escolha = sorteia(j);
  return true;
}
export const sinosDaNoite = (j) => j.abates * R.sinosAbate + j.sinosBonus;

function moveBolas(j, dt) {
  for (const b of j.bolas) {
    b.ax = b.x; b.az = b.z;
    if (b.alvo && b.alvo.vida <= 0) b.alvo = maisProximo(j, b, R.raioSalto, b.atingidos);
    if (!b.alvo) { b.fim = true; estilhaca(j, b); j.eventos.push({ tipo: "quebra", x: b.x, z: b.z }); continue; }
    const dx = b.alvo.x - b.x, dz = b.alvo.z - b.z, d = Math.hypot(dx, dz), passo = R.velBola * dt;
    if (d <= passo + R.raioCarvoeiro) acerta(j, b, b.alvo);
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
  n.protecao = Math.max(0, n.protecao - dt);
  if (ent.esquiva && n.recarga <= 0) {
    n.esquiva = R.esquivaTempo;
    n.recarga = R.esquivaRecarga;
    n.esqX = n.dirX; n.esqZ = n.dirZ;
    j.eventos.push({ tipo: "esquiva" });
  }
  if (n.esquiva > 0) {
    const k = Math.min(dt, n.esquiva) * R.esquivaDist / R.esquivaTempo;
    n.esquiva = n.esquiva - dt < 1e-6 ? 0 : n.esquiva - dt;
    n.vx = n.esqX * k / dt; n.vz = n.esqZ * k / dt;
  } else { n.vx = mx * j.cfg.velNoel; n.vz = mz * j.cfg.velNoel; }
  n.x = limita(n.x + n.vx * dt, R.meiaLargura - R.raioNoel);
  n.z = limita(n.z + n.vz * dt, R.meiaAltura - R.raioNoel);
}

function moveInimigos(j, dt, invulneravel) {
  const n = j.noel, v = j.inimigos, contato = R.raioNoel + R.raioCarvoeiro;
  let tocou = null;
  for (const e of v) {
    e.ax = e.x; e.az = e.z;
    if (e.gelo <= 0) e.idade += dt;
    e.golpe = Math.max(0, e.golpe - dt);
    if (e.gelo > 0) { // congelado não anda nem fere
      e.gelo -= dt;
      if (e.gelo <= 0) { e.gelo = 0; e.imune = j.cfg.imunidadeGelo; }
      continue;
    }
    e.imune = Math.max(0, e.imune - dt);
    const dx = n.x - e.x, dz = n.z - e.z, d = Math.hypot(dx, dz) || 1;
    e.rumo = Math.atan2(dx, dz);
    if (d > contato * .92) { e.x += dx / d * e.vel * dt; e.z += dz / d * e.vel * dt; }
    if (d < contato && !tocou) tocou = e;
  }
  for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) {
    const dx = v[b].x - v[a].x, dz = v[b].z - v[a].z, d2 = dx * dx + dz * dz;
    if (d2 > .64) continue;
    const d = Math.sqrt(d2) || .01, f = (.8 - d) * .25 / d, ex = dx || .01;
    const pa = v[a].gelo > 0 ? 0 : v[b].gelo > 0 ? 2 : 1, pb = v[b].gelo > 0 ? 0 : v[a].gelo > 0 ? 2 : 1; // gelo não é empurrado
    v[a].x -= ex * f * pa; v[a].z -= dz * f * pa; v[b].x += ex * f * pb; v[b].z += dz * f * pb;
  }
  for (const e of v) { e.x = limita(e.x, R.meiaLargura); e.z = limita(e.z, R.meiaAltura); }
  if (tocou && !invulneravel && n.protecao <= 0 && !j.carga) {
    n.vida = Math.max(0, n.vida - j.cfg.danoContato);
    n.protecao = R.protecao;
    j.eventos.push({ tipo: "dano", x: n.x, z: n.z, valor: j.cfg.danoContato });
  }
}

function coleta(j, dt) {
  const n = j.noel, raio = valorDe(j, "ima") || R.raioColeta;
  for (const c of j.cristais) {
    c.ax = c.x; c.az = c.z; c.idade += dt;
    const d = Math.sqrt(dist2(c, n));
    if (d <= raio) c.puxado = true;
    if (!c.puxado) continue;
    const passo = 14 * dt;
    if (d > passo + .2) { c.x += (n.x - c.x) / d * passo; c.z += (n.z - c.z) / d * passo; continue; }
    c.fim = true;
    n.xp++;
    j.eventos.push({ tipo: "coleta" });
    const custo = j.cfg.custoNivel(n.nivel);
    if (n.xp >= custo) { n.xp -= custo; n.nivel++; if (!j.carga) j.pendentes++; j.eventos.push({ tipo: "nivel", nivel: n.nivel }); }
  }
  j.cristais = j.cristais.filter((c) => !c.fim);
}

/** Avança um passo fixo. entrada: {x, z, esquiva}. */
export function avanca(j, entrada) {
  if (j.fim || j.escolha) return; // a escolha para o relógio
  const dt = R.passo, n = j.noel;
  entradas(j);
  moveNoel(j, dt, entrada);
  n.tiro = Math.max(0, n.tiro - dt);
  const alvo = maisProximo(j, n, R.alcance);
  if (alvo) {
    const d = Math.hypot(alvo.x - n.x, alvo.z - n.z) || 1;
    n.miraX = (alvo.x - n.x) / d; n.miraZ = (alvo.z - n.z) / d;
    if (n.tiro <= 1e-9) {
      n.tiro = intervaloTiro(j);
      dispara(j, alvo, R.dano, false);
    }
  }
  n.temAlvo = !!alvo;
  moveEcos(j, dt);
  moveBolas(j, dt);
  moveCacos(j, dt);
  j.inimigos = j.inimigos.filter((e) => e.vida > 0);
  moveInimigos(j, dt, n.esquiva > 0);
  coleta(j, dt);
  j.comboT -= dt;
  if (j.comboT <= 0) j.combo = 0;
  j.t += dt;
  const limite = j.carga ? 60 : ONDAS.length * R.duracaoOnda;
  if (j.t >= limite - 1e-6) j.fim = "vitoria"; // no empate, a vitória prevalece
  else if (n.vida <= 0) j.fim = "derrota";
  if (j.fim) j.eventos.push({ tipo: "fim", fim: j.fim });
  else abreEscolha(j);
}
