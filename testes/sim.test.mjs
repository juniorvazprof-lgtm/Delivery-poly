// npm test
import test from "node:test";
import assert from "node:assert/strict";
import { PODERES, PRESETS, REGRAS as R } from "../jogo/js/config.js";
import { ATAQUES, TIPOS, totalAvisos } from "../jogo/js/inimigos.js";
import { avanca, criaJogo, elegiveis, escolhe, lotesDaOnda, podeSortear, sorteiaDeNovo } from "../jogo/js/sim.js";

const PARADO = { x: 0, z: 0 };
const novo = (o = {}) => criaJogo({ sorte: () => .5, preset: "gdd", ...o }); // regras de base conferidas com os números do GDD
/** Jogo sem entradas, com inimigos posicionados à mão. */
function vazio(posicoes, o) {
  const j = novo(o);
  j.lote = 0;
  posicoes.forEach(([x, z], i) => j.inimigos.push({ tipo: "carvoeiro", estado: "anda", te: 0, aviso: null, id: 100 + i, x, z, ax: x, az: z, vida: 1000, vel: 0, rumo: 0, golpe: 0, idade: 0, gelo: 0, imune: 0 }));
  return j;
}
function roda(j, s, ent = PARADO) {
  const ev = [];
  for (let i = 0; i < Math.round(s * 60); i++) { if (j.escolha) escolhe(j, 0); avanca(j, ent); ev.push(...j.eventos.splice(0)); }
  return ev;
}

test("a cota de cada onda é preservada nos lotes e a primeira abre com três", () => {
  for (const { cotas, lotes } of Object.values(PRESETS)) {
    cotas.forEach((cota, i) => { const l = lotesDaOnda(i, cotas, lotes); assert.equal(l.length, lotes); assert.equal(l.reduce((a, b) => a + b), cota); });
    assert.equal(lotesDaOnda(0, cotas, lotes)[0], 3);
  }
});
test("ricochete causa 24, 19 e 15 em alvos distintos", () => {
  const ev = roda(vazio([[3, 0], [6, 0], [9, 0], [11, 0]]), 1.6).filter((e) => e.tipo === "impacto");
  assert.deepEqual(ev.slice(0, 3).map((e) => [e.valor, e.x]), [[24, 3], [19, 6], [15, 9]]);
});
test("crítico dobra o impacto sem alterar o próximo salto", () => {
  const v = [0.01, .5, .5]; let i = 0;
  const ev = roda(vazio([[3, 0], [6, 0], [9, 0]], { sorte: () => v[i++] ?? .5 }), 1.6).filter((e) => e.tipo === "impacto");
  assert.deepEqual(ev.slice(0, 3).map((e) => e.valor), [48, 19, 15]);
});
test("não atira além de 9 m nem salta além de 4 m; empate vai para o mais antigo", () => {
  assert.equal(roda(vazio([[9.5, 0]]), 2).filter((e) => e.tipo === "tiro").length, 0);
  assert.equal(roda(vazio([[3, 0], [7.5, 0]]), 1.5).filter((e) => e.tipo === "impacto").length, 1);
  assert.equal(roda(vazio([[-3, 0], [3, 0]]), 1.1).find((e) => e.tipo === "impacto").x, -3);
});
test("esquiva anda 3 m, recarrega em 3 s, atravessa sem dano e para no limite", () => {
  const j = vazio([[1.2, 0]]);
  avanca(j, { x: 1, z: 0, esquiva: true });
  roda(j, .3);
  assert.ok(Math.abs(j.noel.x - 3) < .02, `andou ${j.noel.x}`);
  assert.equal(j.noel.vida, 100);
  avanca(j, { x: 0, z: 0, esquiva: true });
  assert.equal(j.noel.esquiva, 0);
  roda(j, 3);
  j.noel.x = 11;
  avanca(j, { x: 1, z: 0, esquiva: true });
  roda(j, .3);
  assert.equal(j.noel.x, R.meiaLargura - R.raioNoel);
});
test("contato simultâneo causa um só dano e respeita 0,75 s de proteção", () => {
  const j = vazio([[.5, 0], [-.5, 0], [0, .5]]);
  assert.equal(roda(j, .7).filter((e) => e.tipo === "dano").length, 1);
  assert.equal(roda(j, .8).filter((e) => e.tipo === "dano").length, 1);
});
test("três cristais sobem ao nível 2 e o excedente fica", () => {
  const j = vazio([]);
  for (let i = 0; i < 4; i++) j.cristais.push({ x: 1, z: 0, ax: 1, az: 0, idade: 0 });
  j.cristais.push({ x: 1.7, z: 0, ax: 1.7, az: 0, idade: 0 });
  roda(j, .5);
  assert.deepEqual([j.noel.nivel, j.noel.xp, j.cristais.length], [2, 1, 1]);
});
test("ninguém nasce perto de Noel, o teto vale e a noite acaba em 5:50", () => { for (const preset of ["gdd", "ajustado"]) {
  const j = novo({ preset, sorte: Math.random });
  let max = 0;
  j.noel.z = -14;
  const antes = new Set();
  while (!j.fim) {
    j.noel.vida = 100;
    if (j.escolha) escolhe(j, 0);
    avanca(j, { x: Math.cos(j.t / 2), z: Math.sin(j.t / 3) });
    j.eventos.length = 0;
    max = Math.max(max, j.inimigos.length);
    for (const e of j.inimigos) if (!antes.has(e.id)) { antes.add(e.id); assert.ok(Math.hypot(e.x - j.noel.x, e.z - j.noel.z) > 5.5, "nasceu perto demais"); }
  }
  assert.ok(max <= j.cfg.teto);
  assert.equal(j.fim, "vitoria");
  assert.ok(Math.abs(j.t - 350) < .02);
} });

// ---- etapa B
const impactos = (ev) => ev.filter((e) => e.tipo === "impacto");
test("Eco repete uma vez após 1 s, com 40/55/70% do dano, e nunca se repete", () => {
  [10, 13, 17].forEach((esperado, g) => {
    const j = vazio([[3, 0]]);
    j.poderes.eco = g + 1;
    const ev = [];
    while (!ev.some((e) => e.tipo === "tiro")) ev.push(...roda(j, 1 / 60));
    j.noel.tiro = 99;
    ev.push(...roda(j, .95));
    assert.equal(ev.filter((e) => e.tipo === "tiro").length, 1);
    ev.push(...roda(j, 5));
    assert.deepEqual(ev.filter((e) => e.tipo === "tiro").map((e) => e.eco), [false, true]);
    assert.deepEqual(impactos(ev).map((e) => e.valor), [24, esperado]);
  });
});
test("Mola soma 1/2/3 saltos e mantém 80% por salto", () => {
  const fila = Array.from({ length: 8 }, (_, i) => [2 + i * 1.3, 0]);
  [1, 2, 3].forEach((g) => {
    const j = vazio(fila);
    j.poderes.mola = g;
    const ev = [];
    while (!ev.some((e) => e.tipo === "tiro")) ev.push(...roda(j, 1 / 60));
    j.noel.tiro = 99;
    ev.push(...roda(j, 2));
    assert.deepEqual(impactos(ev).map((e) => e.valor), [24, 19, 15, 12, 10, 8].slice(0, 3 + g));
  });
});
/** Quebra uma bola já no alvo central e devolve os eventos. */
function quebra(j, tempo = 2) {
  const c = j.inimigos[0];
  j.noel.x = -11; j.noel.z = -15; j.noel.tiro = 99;
  j.bolas.push({ x: c.x, z: c.z, ax: c.x, az: c.z, origemX: c.x, origemZ: c.z, alvo: c, dano: 24, inicial: 24, saltos: 99, atingidos: new Set() });
  return roda(j, tempo);
}
const roseta = (r, n) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * r, Math.sin(i / n * 6.283) * r]);
test("Estilhaços solta 4/6/8 cacos de 35% do dano, um alvo cada, sem ferir onde a bola quebrou", () => {
  [4, 6, 8].forEach((n, g) => {
    const j = vazio([[0, 0], ...roseta(2, 24)]);
    j.poderes.estilhacos = g + 1;
    const cacos = impactos(quebra(j)).filter((e) => e.caco);
    assert.equal(cacos.length, n);
    assert.ok(cacos.every((e) => e.valor === 8 && Math.hypot(e.x, e.z) > 1.9));
    assert.equal(j.cacos.length, 0);
  });
});
test("Geada + Estilhaços: cada caco salta uma única vez, congela e desaparece", () => {
  const j = vazio([[0, 0], ...roseta(2, 24)]);
  j.poderes.estilhacos = 1; j.poderes.geada = 1;
  const ev = quebra(j);
  const v = impactos(ev).filter((e) => e.caco).map((e) => e.valor).sort((a, b) => b - a);
  assert.deepEqual(v, [8, 8, 8, 8, 7, 7, 7, 7]);
  assert.ok(ev.filter((e) => e.tipo === "gelo").length >= 4);
  assert.equal(j.cacos.length, 0);
});
test("Geada congela nos saltos, não no primeiro impacto; congelado não anda nem fere", () => {
  const j = vazio([[3, 0], [5, 0]]);
  j.poderes.geada = 1;
  let ev = [];
  while (!ev.some((e) => e.tipo === "gelo")) ev = roda(j, 1 / 60);
  assert.equal(j.inimigos[0].gelo, 0);
  assert.ok(j.inimigos[1].gelo > .45);
  j.noel.tiro = 99; j.bolas = [];
  const e = j.inimigos[1];
  e.vel = 3; e.x = .5; e.z = 0; j.inimigos = [e];
  roda(j, .4);
  assert.deepEqual([e.x, j.noel.vida], [.5, 100]);
  roda(j, .2);
  assert.equal(j.noel.vida, 92);
});
test("Pavio curto reduz a espera em 10/20/30% e Ímã alcança 2,5/3,5/4,5 m", () => {
  [.72, .64, .56].forEach((esp, g) => {
    const j = vazio([[3, 0]]);
    j.poderes.pavio = g + 1;
    const t = [];
    while (t.length < 3) if (roda(j, 1 / 60).some((e) => e.tipo === "tiro")) t.push(j.t);
    assert.ok(Math.abs(t[2] - t[1] - esp) < .02, `${t[2] - t[1]}`);
  });
  [2.5, 3.5, 4.5].forEach((r, g) => {
    const j = vazio([]);
    j.poderes.ima = g + 1;
    for (const d of [r - .1, r + .1]) j.cristais.push({ x: d, z: 0, ax: d, az: 0, idade: 0 });
    roda(j, 1);
    assert.equal(j.cristais.length, 1);
  });
});
test("a escolha para o relógio, traz três opções diferentes e preserva o XP excedente", () => {
  const j = vazio([]);
  for (let i = 0; i < 4; i++) j.cristais.push({ x: .1, z: 0, ax: .1, az: 0, idade: 0 });
  while (!j.escolha) avanca(j, PARADO);
  const t = j.t;
  avanca(j, { x: 1, z: 0 });
  assert.equal(j.t, t);
  assert.equal(new Set(j.escolha.map((o) => o.id)).size, 3);
  assert.equal(j.noel.xp, 1);
  assert.ok(sorteiaDeNovo(j) && sorteiaDeNovo(j) && !sorteiaDeNovo(j));
  const { id } = j.escolha[1];
  escolhe(j, 1);
  assert.equal(j.poderes[id], 1);
  assert.equal(j.escolha, null);
});
test("sorteio tem chance igual, respeita o limite e completa com cura e sinos", () => {
  const conta = {}, j = criaJogo({ preset: "gdd" });
  for (let i = 0; i < 6000; i++) { j.pendentes = 1; j.escolha = null; j.sorteios = 1; j.escolha = [{}]; sorteiaDeNovo(j); for (const o of j.escolha) conta[o.id] = (conta[o.id] || 0) + 1; }
  for (const n of Object.values(conta)) assert.ok(Math.abs(n - 3000) < 200, JSON.stringify(conta));
  const a = criaJogo({ preset: "ajustado" });
  Object.assign(a.poderes, { geada: 3, eco: 1, mola: 1, ima: 1 });
  assert.deepEqual(elegiveis(a), ["eco", "mola", "ima"]);
  Object.assign(a.poderes, { eco: 3, mola: 3 });
  a.pendentes = 1; a.noel.vida = 50;
  avanca(a, PARADO);
  assert.deepEqual(a.escolha.map((o) => o.id), ["ima", "cura", "sinos"]);
  assert.equal(podeSortear(a), false);
  escolhe(a, 1);
  assert.equal(a.noel.vida, 70);
  a.poderes.ima = 3; a.pendentes = 2;
  avanca(a, PARADO);
  assert.deepEqual([a.escolha, a.sinosBonus], [null, 50]);
});

// ---- equilíbrio ajustado
test("ajustado: o tiro inicial acerta um só alvo e cada grau de Mola soma um", () => {
  [0, 1, 2, 3].forEach((g) => {
    const j = vazio([[2, 0], [3.3, 0], [4.6, 0], [5.9, 0], [7.2, 0]], { preset: "ajustado" });
    j.poderes.mola = g;
    const ev = [];
    while (!ev.some((e) => e.tipo === "tiro")) ev.push(...roda(j, 1 / 60));
    j.noel.tiro = 99; j.lote = -1; j.cfg = { ...j.cfg, teto: 0 };
    ev.push(...roda(j, 1.5));
    assert.deepEqual(impactos(ev).map((e) => e.valor), [24, 19, 15, 12].slice(0, 1 + g));
  });
});
test("ajustado: Geada congela já no primeiro impacto e depois há 1,5 s de resistência", () => {
  const j = vazio([[3, 0]], { preset: "ajustado" });
  j.cfg = { ...j.cfg, teto: 0 };
  j.poderes.geada = 1;
  const g = [];
  for (let i = 0; i < 300; i++) if (roda(j, 1 / 60).some((e) => e.tipo === "gelo")) g.push(j.t);
  assert.ok(g.length >= 2 && g[1] - g[0] >= 2, g.join());
});

// ---- inimigos do guia de campo
/** Praça só com um especial em (x, z); Noel na origem, sem atirar. */
function duelo(tipo, x, z, extra) {
  const j = vazio([[x, z]], { preset: "ajustado" });
  j.cfg = { ...j.cfg, teto: 0, especiais: null };
  j.noel.tiro = 1e9;
  Object.assign(j.inimigos[0], { tipo, vel: TIPOS[tipo].vel, estado: tipo === "maldito" ? "dorme" : "anda" }, extra);
  return [j, j.inimigos[0]];
}
const ate = (j, cond, ent = PARADO, limite = 20) => { const ev = []; for (let i = 0; i < limite * 60 && !cond(); i++) ev.push(...roda(j, 1 / 60, ent)); assert.ok(cond(), "não aconteceu"); return ev; };

test("Biscoito avisa por 0,55 s, corre reto e mais rápido que Noel", () => {
  const [j, e] = duelo("biscoito", 6, 0);
  ate(j, () => e.estado === "prepara");
  const t = j.t;
  ate(j, () => e.estado === "corre");
  assert.ok(j.t - t > .5);
  const rumo = e.rumo;
  j.noel.z = 8;
  roda(j, .5);
  assert.equal(e.rumo, rumo);
  assert.ok(ATAQUES.biscoito.vel > PRESETS.ajustado.velNoel);
});
test("Presente dorme até Noel chegar, avisa e morde só quem ficou no círculo", () => {
  const [longe, a] = duelo("maldito", 4, 0);
  roda(longe, 3);
  assert.deepEqual([a.estado, a.x, longe.noel.vida], ["dorme", 4, 100]);
  const [j, e] = duelo("maldito", 1.5, 0);
  ate(j, () => e.estado === "treme");
  assert.equal(j.noel.vida, 100);
  ate(j, () => e.estado === "descansa");
  assert.equal(j.noel.vida, 90);
  const [k, f] = duelo("maldito", 2.2, 0);
  ate(k, () => f.estado === "treme");
  ate(k, () => f.estado === "descansa", { x: -1, z: 0 });
  assert.equal(k.noel.vida, 100);
});
test("Artilheiro acerta quem fica parado e erra quem anda de lado", () => {
  const [j] = duelo("artilheiro", 6, 0);
  ate(j, () => j.noel.vida < 100);
  assert.equal(j.noel.vida, 94);
  const [k, e] = duelo("artilheiro", 6, 0);
  ate(k, () => e.estado === "mira");
  ate(k, () => k.neves.length > 0, { x: 0, z: 1 });
  ate(k, () => k.neves.length === 0, { x: 0, z: 1 });
  assert.equal(k.noel.vida, 100);
});
test("Rato segue a faixa marcada, freia no fim e a esquiva atravessa a investida", () => {
  const [j, e] = duelo("rato", 7, 0);
  ate(j, () => e.estado === "prepara");
  const { x } = e, faixa = e.aviso;
  j.noel.z = 5;
  ate(j, () => e.estado === "freia");
  assert.ok(Math.abs(x - e.x - faixa.comp) < .5 && Math.abs(e.z) < .1 && !e.aviso);
  assert.equal(j.noel.vida, 100);
  const [k, f] = duelo("rato", 5, 0);
  ate(k, () => f.estado === "corre" && f.x < 1.6);
  avanca(k, { x: 1, z: 0, esquiva: true });
  roda(k, .25, { x: 1, z: 0 });
  assert.equal(k.noel.vida, 100);
});
test("Guardião bloqueia pela frente, protege quem está atrás e cai pelas costas", () => {
  const [j, e] = duelo("guardiao", 3, 0, { rumo: -Math.PI / 2 });
  j.inimigos.push({ ...e, id: 200, tipo: "carvoeiro", x: 4.2, vel: 0 });
  e.vel = 0; j.noel.tiro = 0;
  const ev = roda(j, .7);
  assert.ok(ev.some((v) => v.tipo === "bloqueio") && !ev.some((v) => v.tipo === "impacto"));
  const [k, f] = duelo("guardiao", 3, 0, { rumo: Math.PI / 2, vel: 0 });
  k.noel.tiro = 0;
  assert.ok(ate(k, () => f.vida < 1000).some((v) => v.tipo === "impacto"));
});
test("Corvo marca o círculo, a bomba explode em 1,15 s e poupa quem saiu", () => {
  const [j] = duelo("corvo", 3, 0);
  ate(j, () => j.bombas.length === 1);
  const t = j.t;
  ate(j, () => j.noel.vida < 100);
  assert.ok(Math.abs(j.t - t - 1.15) < .05);
  assert.equal(j.noel.vida, 88);
  const [k] = duelo("corvo", 3, 0);
  ate(k, () => k.bombas.length === 1);
  ate(k, () => k.bombas.length === 0, { x: 1, z: 0 });
  assert.equal(k.noel.vida, 100);
});
test("há no máximo quatro avisos no chão e o gelo cancela o ataque", () => {
  const [j, e] = duelo("rato", 5, 0);
  for (let i = 1; i < 8; i++) j.inimigos.push({ ...e, id: 300 + i, x: Math.cos(i) * 5, z: Math.sin(i) * 5 });
  let max = 0;
  for (let i = 0; i < 300; i++) { roda(j, 1 / 60); max = Math.max(max, totalAvisos(j)); }
  assert.equal(max, 4);
  const [k, f] = duelo("rato", 5, 0);
  ate(k, () => f.estado === "prepara");
  k.poderes.geada = 1; k.noel.tiro = 0;
  ate(k, () => f.gelo > 0);
  assert.deepEqual([f.aviso, f.estado], [null, "descansa"]);
});
test("cada tipo estreia na sua onda, sozinho, e o GDD original não recebe nenhum", () => {
  const estreia = {}, j = novo({ preset: "ajustado", sorte: Math.random });
  while (!j.fim) { if (j.escolha) escolhe(j, 0); j.noel.vida = 100; avanca(j, { x: Math.cos(j.t), z: Math.sin(j.t) }); for (const e of j.eventos.splice(0)) if (e.tipo === "novo") estreia[e.id] = j.onda + 1; }
  assert.deepEqual(estreia, { biscoito: 2, maldito: 3, artilheiro: 4, rato: 5, guardiao: 6, corvo: 7 });
  const g = novo();
  while (!g.fim) { if (g.escolha) escolhe(g, 0); g.noel.vida = 100; avanca(g, PARADO); g.eventos.length = 0; assert.ok(g.inimigos.every((e) => e.tipo === "carvoeiro")); }
});
