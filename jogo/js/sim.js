// Simulação pura em passo fixo: não conhece tela, som nem relógio real.
import { ONDAS, PORTOES, PRESETS, REGRAS as R } from "./config.js";

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const limita = (v, m) => Math.max(-m, Math.min(m, v));

/** Reparte a cota em lotes. As sobras vão para os primeiros; a onda 1 abre com três. */
export function lotesDaOnda(i, cotas) {
  const n = R.lotes, total = cotas[i];
  if (i > 0) return Array.from({ length: n }, (_, k) => Math.floor(total / n) + (k < total % n ? 1 : 0));
  const resto = total - 3;
  return [3, ...Array.from({ length: n - 1 }, (_, k) => Math.floor(resto / (n - 1)) + (k < resto % (n - 1) ? 1 : 0))];
}

export function criaJogo({ preset = "ajustado", carga = false, sorte = Math.random } = {}) {
  return {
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
  const e = { id: j.proximoId++, x, z, ax: x, az: z, vida: j.cfg.vidaCarvoeiro, vel: j.cfg.velCarvoeiro * (.92 + j.sorte() * .16), rumo: 0, golpe: 0, idade: 0 };
  j.inimigos.push(e);
  return e;
}

function soltaLote(j, n, onda, lote) {
  const { portoes, juntos } = ONDAS[onda];
  for (let i = 0; i < n; i++) {
    if (j.inimigos.length >= R.tetoInimigos) { j.fila += n - i; return; }
    const g = PORTOES[portoes[(juntos ? lote : lote + i) % portoes.length]];
    const lado = ((i % 3) - 1) * 1.1 + (j.sorte() - .5) * .4, fundo = Math.floor(i / 3) * .9;
    const vertical = g[0] === 0;
    nasce(j, vertical ? lado : g[0] - Math.sign(g[0]) * fundo, vertical ? g[1] - Math.sign(g[1]) * fundo : lado);
  }
}

function entradas(j) {
  if (j.carga) {
    while (j.inimigos.length < R.tetoInimigos) {
      const a = j.sorte() * Math.PI * 2;
      nasce(j, Math.cos(a) * 11, Math.sin(a) * 15);
    }
    return;
  }
  const onda = Math.min(ONDAS.length - 1, Math.floor(j.t / R.duracaoOnda + 1e-9));
  const lote = Math.floor((j.t - onda * R.duracaoOnda) / (R.duracaoOnda / R.lotes) + 1e-9);
  if (onda !== j.onda) { j.onda = onda; j.lote = -1; j.fila = 0; j.eventos.push({ tipo: "onda", onda }); }
  if (lote !== j.lote && lote < R.lotes) {
    j.lote = lote;
    const adiados = j.fila;
    j.fila = 0;
    soltaLote(j, lotesDaOnda(onda, j.cfg.cotas)[lote] + adiados, onda, lote);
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
  const critico = j.sorte() < R.critico;
  const valor = Math.round(b.dano * (critico ? 2 : 1));
  e.vida -= valor;
  e.golpe = .14;
  b.atingidos.add(e.id);
  j.eventos.push({ tipo: "impacto", x: e.x, z: e.z, valor, critico, salto: b.saltos, deX: b.origemX, deZ: b.origemZ });
  if (e.vida <= 0) {
    j.abates++;
    j.combo++;
    j.comboT = R.janelaCombo;
    j.melhorCombo = Math.max(j.melhorCombo, j.combo);
    j.cristais.push({ x: e.x, z: e.z, ax: e.x, az: e.z, idade: 0, puxado: false });
    j.eventos.push({ tipo: "abate", x: e.x, z: e.z });
  }
  b.origemX = e.x; b.origemZ = e.z;
  b.x = e.x; b.z = e.z;
  b.alvo = b.saltos < R.saltos ? maisProximo(j, e, R.raioSalto, b.atingidos) : null;
  b.saltos++;
  b.dano *= R.retencao; // precisão integral; só o impacto é arredondado
}

function moveBolas(j, dt) {
  for (const b of j.bolas) {
    b.ax = b.x; b.az = b.z;
    if (b.alvo && b.alvo.vida <= 0) b.alvo = maisProximo(j, b, R.raioSalto, b.atingidos);
    if (!b.alvo) { b.fim = true; j.eventos.push({ tipo: "quebra", x: b.x, z: b.z }); continue; }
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
    e.idade += dt; e.golpe = Math.max(0, e.golpe - dt);
    const dx = n.x - e.x, dz = n.z - e.z, d = Math.hypot(dx, dz) || 1;
    e.rumo = Math.atan2(dx, dz);
    if (d > contato * .92) { e.x += dx / d * e.vel * dt; e.z += dz / d * e.vel * dt; }
    if (d < contato && !tocou) tocou = e;
  }
  for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) {
    const dx = v[b].x - v[a].x, dz = v[b].z - v[a].z, d2 = dx * dx + dz * dz;
    if (d2 > .64) continue;
    const d = Math.sqrt(d2) || .01, f = (.8 - d) * .25 / d, ex = dx || .01;
    v[a].x -= ex * f; v[a].z -= dz * f; v[b].x += ex * f; v[b].z += dz * f;
  }
  for (const e of v) { e.x = limita(e.x, R.meiaLargura); e.z = limita(e.z, R.meiaAltura); }
  if (tocou && !invulneravel && n.protecao <= 0 && !j.carga) {
    n.vida = Math.max(0, n.vida - R.danoContato);
    n.protecao = R.protecao;
    j.eventos.push({ tipo: "dano", x: n.x, z: n.z, valor: R.danoContato });
  }
}

function coleta(j, dt) {
  const n = j.noel;
  for (const c of j.cristais) {
    c.ax = c.x; c.az = c.z; c.idade += dt;
    const d = Math.sqrt(dist2(c, n));
    if (d <= R.raioColeta) c.puxado = true;
    if (!c.puxado) continue;
    const passo = 14 * dt;
    if (d > passo + .2) { c.x += (n.x - c.x) / d * passo; c.z += (n.z - c.z) / d * passo; continue; }
    c.fim = true;
    n.xp++;
    j.eventos.push({ tipo: "coleta" });
    if (n.xp >= 2 * n.nivel + 1) { n.xp -= 2 * n.nivel + 1; n.nivel++; j.eventos.push({ tipo: "nivel", nivel: n.nivel }); }
  }
  j.cristais = j.cristais.filter((c) => !c.fim);
}

/** Avança um passo fixo. entrada: {x, z, esquiva}. */
export function avanca(j, entrada) {
  if (j.fim) return;
  const dt = R.passo, n = j.noel;
  entradas(j);
  moveNoel(j, dt, entrada);
  n.tiro = Math.max(0, n.tiro - dt);
  const alvo = maisProximo(j, n, R.alcance);
  if (alvo) {
    const d = Math.hypot(alvo.x - n.x, alvo.z - n.z) || 1;
    n.miraX = (alvo.x - n.x) / d; n.miraZ = (alvo.z - n.z) / d;
    if (n.tiro <= 1e-9) {
      n.tiro = R.intervaloTiro;
      j.bolas.push({ x: n.x, z: n.z, ax: n.x, az: n.z, origemX: n.x, origemZ: n.z, alvo, dano: R.dano, saltos: 0, atingidos: new Set() });
      j.eventos.push({ tipo: "tiro" });
    }
  }
  n.temAlvo = !!alvo;
  moveBolas(j, dt);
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
}
