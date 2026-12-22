// npm test
import { estrelas } from "../jogo/js/arsenal.js";
import test from "node:test";
import assert from "node:assert/strict";
import { EVOLUCOES, PASSIVAS, PODERES, PRESETS, REGRAS as R, SINERGIAS } from "../jogo/js/config.js";
import { ATAQUES, TIPOS, totalAvisos } from "../jogo/js/inimigos.js";
import { avanca, criaJogo, elegiveis, escolhe, fere, lotesDaOnda, podeSortear, sorteiaDeNovo, intervaloTiro } from "../jogo/js/sim.js";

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
test("ninguém nasce perto de Noel, o teto vale e a noite só acaba com a queda do Cervo", () => { for (const preset of ["gdd", "ajustado"]) {
  const j = novo({ preset, sorte: Math.random });
  let max = 0;
  j.noel.z = -14;
  const antes = new Set();
  while (!j.fim && j.t < 1200) {
    j.noel.vida = 100;
    if (j.escolha) escolhe(j, 0);
    avanca(j, { x: Math.cos(j.t / 2), z: Math.sin(j.t / 3) });
    j.eventos.length = 0;
    max = Math.max(max, j.inimigos.length);
    for (const e of j.inimigos) if (!antes.has(e.id)) { antes.add(e.id); assert.ok(Math.hypot(e.x - j.noel.x, e.z - j.noel.z) > 5.5, "nasceu perto demais"); }
  }
  assert.ok(max <= j.cfg.teto + 1); // +1: a passagem do Cervo
  assert.equal(j.fim, "vitoria");
  assert.ok(j.t > 350 && j.chefe.vida <= 0);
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
  Object.assign(a.passivas, { botas: 3, casaco: 3, luvas: 3, patins: 3 });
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
    assert.deepEqual(impactos(ev).map((e) => e.valor), [24, 16, 10, 7].slice(0, 1 + g));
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
test("Presente se disfarça e passeia até Noel chegar, avisa e morde só quem ficou no círculo", () => {
  const [longe, a] = duelo("maldito", 9, 9, { te: 1 });
  roda(longe, .9);
  assert.deepEqual([a.estado, a.x], ["dorme", 9]);
  roda(longe, 2); // muda de lugar aos pulinhos
  assert.ok(Math.hypot(a.x - 9, a.z - 9) > .8 && longe.noel.vida === 100);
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
test("cada tipo estreia na sua onda, e o GDD original só recebe Quebra-nozes e Cervo", () => {
  const estreia = {}, j = novo({ preset: "ajustado", sorte: Math.random });
  while (!j.fim && j.t < 351) { if (j.escolha) escolhe(j, 0); j.noel.vida = 100; avanca(j, { x: Math.cos(j.t), z: Math.sin(j.t) }); for (const e of j.eventos.splice(0)) if (e.tipo === "novo") estreia[e.id] = j.onda + 1; }
  assert.deepEqual(estreia, { biscoito: 2, maldito: 3, artilheiro: 4, quebra_nozes: 4, rato: 5, golem: 5, guardiao: 6, feiticeira: 6, corvo: 7, bode_yule: 7 });
  const g = novo();
  while (!g.fim && g.t < 1200) { if (g.escolha) escolhe(g, 0); g.noel.vida = 100; avanca(g, PARADO); g.eventos.length = 0; assert.ok(g.inimigos.every((e) => ["carvoeiro", "quebra_nozes", "cervo"].includes(e.tipo))); }
});

// ---- elites e Cervo Sombrio
test("Quebra-nozes ergue o martelo por 0,9 s, fere no círculo (20 no GDD, 16 no ajustado) e descansa 2 s", () => {
  const [j, e] = duelo("quebra_nozes", 2.4, 0);
  ate(j, () => e.estado === "ergue");
  const t = j.t;
  assert.equal(e.aviso.raio, 1.8);
  ate(j, () => e.estado === "descansa");
  assert.ok(Math.abs(j.t - t - .9) < .04);
  assert.deepEqual([j.noel.vida, PRESETS.gdd.tanque.golpe], [84, 20]);
  roda(j, 1.9);
  assert.equal(e.estado, "descansa");
  const [k, f] = duelo("quebra_nozes", 2.4, 0);
  ate(k, () => f.estado === "ergue");
  ate(k, () => f.estado === "descansa", { x: -1, z: 0 });
  assert.equal(k.noel.vida, 100);
});
test("o anel do Golem fere e empurra; a esquiva o atravessa e quem sai a tempo escapa", () => {
  const [j] = duelo("golem", 3, 0);
  ate(j, () => j.aneis.length === 1);
  const { x } = j.noel;
  ate(j, () => j.aneis.length === 0);
  roda(j, .5);
  assert.equal(j.noel.vida, 88);
  assert.ok(x - j.noel.x > 1.2, "não empurrou");
  const [k] = duelo("golem", 3, 0);
  ate(k, () => k.aneis.length === 1 && k.aneis[0].r > 1.7);
  avanca(k, { x: 1, z: 0, esquiva: true });
  roda(k, .18, { x: 1, z: 0 });
  assert.ok(k.aneis[0].pegou && k.causa !== "golem" && k.noel.empX === 0, "o anel não foi atravessado");
  const [m, g] = duelo("golem", 3.9, 0);
  ate(m, () => g.estado === "ergue");
  ate(m, () => m.aneis.length === 1, { x: -1, z: 0 });
  ate(m, () => m.aneis.length === 0, { x: -1, z: 0 });
  assert.equal(m.noel.vida, 100);
});
test("o gelo da Feiticeira avisa, freia Noel sem ferir e some com ela", () => {
  const [j, e] = duelo("feiticeira", 7, 0);
  ate(j, () => j.placas.length === 3);
  roda(j, 1);
  assert.equal(j.noel.lento, false);
  roda(j, .3);
  assert.equal(j.noel.lento, true);
  const { x } = j.noel;
  roda(j, .2, { x: 0, z: 1 });
  assert.ok(Math.abs(j.noel.z - .2 * 3.6 * .55) < .1 && x === j.noel.x);
  assert.equal(j.noel.vida, 100);
  e.vida = 0;
  roda(j, .1);
  assert.deepEqual([j.placas.length, j.noel.lento], [0, false]);
});
test("Bode de Yule corre três vezes, cada uma com aviso próprio e direção fixa", () => {
  const [j, e] = duelo("bode_yule", 6, 0);
  let corridas = 0, antes = "", rumo = 0;
  for (let i = 0; i < 60 * 12 && e.estado !== "descansa"; i++) {
    j.noel.vida = 100;
    roda(j, 1 / 60, { x: 0, z: 1 });
    if (e.estado === "prepara" && antes !== "prepara") rumo = e.rumo;
    if (e.estado === "corre") { assert.equal(e.rumo, rumo); if (antes !== "corre") { corridas++; assert.equal(antes, "prepara"); } }
    antes = e.estado;
  }
  assert.equal(corridas, 3);
});
/** Salta para perto do instante t, já com a onda montada. */
function noInstante(t, o) {
  const j = novo(o);
  j.cfg = { ...j.cfg, chefe: { ...j.cfg.chefe, teto: 0 } };
  j.t = t; j.onda = Math.min(6, Math.floor(t / 50)); j.lote = 99; j.noel.tiro = 1e9;
  return j;
}
test("na onda 6 o sino toca aos 4:35 e o Cervo cruza a praça uma vez, intocável", () => {
  const j = noInstante(274.9);
  j.cfg.teto = 0;
  const ev = [];
  j.noel.tiro = 0;
  const e = () => j.inimigos.find((i) => i.tipo === "cervo");
  ev.push(...ate(j, e));
  assert.ok(ev.some((v) => v.tipo === "sino") && Math.abs(j.t - 276.5) < .1);
  const c = e(), { rumo, vida } = c;
  assert.ok(c.aviso.comp >= 24);
  ate(j, () => c.estado === "corre", { x: 1, z: 1 });
  assert.equal(c.rumo, rumo);
  ate(j, () => !e(), { x: 1, z: 1 });
  assert.deepEqual([c.vida, j.noel.vida, j.passou], [vida, 100, true]);
  roda(j, 5, { x: 1, z: 1 });
  assert.ok(!e());
});
test("no duelo o Cervo avisa 1,2 s, tira 28, para 2 s e dobra a investida abaixo da metade", () => {
  const j = noInstante(350);
  roda(j, .1);
  const c = j.chefe;
  assert.deepEqual([j.onda, c.vida], [7, 1800]);
  ate(j, () => c.estado === "baixa");
  let t = j.t;
  ate(j, () => c.estado === "corre");
  assert.ok(Math.abs(j.t - t - 1.2) < .04);
  c.x = c.ax = j.noel.x - Math.sin(c.rumo) * 5; c.z = c.az = j.noel.z - Math.cos(c.rumo) * 5;
  j.noel.vida = 100; j.noel.protecao = 0;
  ate(j, () => c.estado === "descansa");
  assert.equal(j.noel.vida, 72);
  t = j.t;
  j.noel.protecao = 99;
  ate(j, () => c.estado === "anda");
  assert.ok(Math.abs(j.t - t - 2) < .04);
  c.vida = 800;
  let avisos = 0, antes = "";
  for (let i = 0; i < 900 && c.estado !== "descansa"; i++) { roda(j, 1 / 60); if (c.estado === "baixa" && antes !== "baixa") avisos++; antes = c.estado; }
  assert.equal(avisos, 2);
});
test("Geada só desacelera o Cervo, a mira o prefere a até 5 m e a queda dele vence no empate", () => {
  const j = noInstante(350, { preset: "ajustado" });
  roda(j, .1);
  const c = j.chefe;
  Object.assign(c, { x: 4.5, z: 0, ax: 4.5, az: 0, te: 1e9, vel: 0 });
  j.inimigos.push({ ...c, id: 900, tipo: "carvoeiro", x: 2, vida: 1000 });
  j.poderes.geada = 1; j.noel.tiro = 0;
  const ev = roda(j, .6);
  assert.ok(ev.some((v) => v.tipo === "impacto" && Math.abs(v.x - c.x) < .5) && c.gelo === 0 && c.lento > 0);
  c.vida = 0; j.noel.vida = 0;
  const fim = roda(j, .1);
  assert.equal(j.fim, "vitoria");
  assert.equal(fim.filter((v) => v.tipo === "fim").length, 1);
  assert.equal(j.inimigos.length, 0);
});

// ---- arsenal, passivas e chefes da expansão
/** Alvos parados e Noel sem atirar, com os poderes pedidos. */
function arma(posicoes, poderes, passivas = {}) {
  const j = vazio(posicoes, { preset: "ajustado" });
  j.cfg = { ...j.cfg, teto: 0, especiais: null };
  j.noel.tiro = 1e9;
  Object.assign(j.poderes, poderes);
  Object.assign(j.passivas, passivas);
  return j;
}
const danos = (ev) => ev.filter((e) => e.tipo === "impacto").map((e) => e.valor);
test("Estrela-guia fere em órbita com meio segundo de pausa; com Ímã a órbita cresce", () => {
  const j = arma([[2.1, 0]], { guia: 3 });
  const v = danos(roda(j, 2));
  assert.ok(v.length >= 2 && v.length <= 4 && v.every((d) => d === 10), v.join());
  assert.equal(danos(roda(arma([[2.9, 0]], { guia: 3, ima: 1 }), 2)).length > 0, true);
  assert.equal(danos(roda(arma([[2.95, 0]], { guia: 3 }), 2)).length, 0);
});
test("Sino fere e empurra a cada 4 s; congela com Geada, repete com Eco e chama cristais com Ímã", () => {
  const j = arma([[1.8, 0]], { badalo: 1 });
  assert.deepEqual(danos(roda(j, 4.8)), [16]);
  assert.ok(j.inimigos[0].x > 2.8);
  const k = arma([[1.8, 0]], { badalo: 3, geada: 1, eco: 1, ima: 1 });
  k.cristais.push({ x: 7, z: 0, ax: 7, az: 0, idade: 0 });
  const ev = roda(k, 1.2);
  assert.ok(ev.some((e) => e.tipo === "gelo") && k.cristais.every((c) => c.puxado));
  assert.deepEqual(danos([...ev, ...roda(k, 1.2)]), [16, 10]);
});
test("Pisca-pisca descarrega 40% nos vizinhos e dobra em congelados", () => {
  const j = arma([[3, 0], [5, 0], [3, 2]], { pisca: 1 });
  j.noel.tiro = 0;
  assert.deepEqual(danos(roda(j, .5)), [24, 10]);
  const k = arma([[3, 0], [5, 0]], { pisca: 1, geada: 1 });
  k.inimigos[1].gelo = 5; k.noel.tiro = 0;
  assert.deepEqual(danos(roda(k, .5)), [24, 19]);
});
test("Brasa lança três fogos pequenos em volta de Noel, e o grau aumenta pouco área e tempo", () => {
  const j = arma([[4, 0]], { brasa: 1 });
  roda(j, 1.1);
  assert.equal(j.fogos.length, 3);
  for (const f of j.fogos) assert.ok(Math.abs(Math.hypot(f.x, f.z) - 1.4) < 1e-9 && f.raio === .5 && f.total === 1.2);
  roda(j, 1.6);
  assert.equal(j.fogos.length, 0);
  const g = arma([[4, 0]], { brasa: 3 });
  roda(g, 1.1);
  assert.deepEqual([g.fogos[0].raio, g.fogos[0].total], [.9, 1.8]);
  const q = arma([[1.4, 0]], { brasa: 1 });
  q.sorte = () => 0; q.inimigos[0].vel = 0; q.noel.protecao = 9;
  assert.ok(danos(roda(q, 2.6)).length <= 3);
  // a bola já não acende o chão
  const b = arma([[8, 0]], { brasa: 3 });
  b.noel.tiro = 0;
  roda(b, 2);
  assert.equal(b.fogos.length, 0);
});
test("Brasa: Estilhaços soma uma, Pavio adianta e o fogo dobra em congelados", () => {
  const j = arma([[4, 0]], { brasa: 1, estilhacos: 1, pavio: 1 });
  roda(j, 1.1);
  assert.equal(j.fogos.length, 4);
  assert.ok(Math.abs(j.brasaT - 1.775) < .05);
  const k = arma([[1.4, 0]], { brasa: 1, geada: 1 });
  k.sorte = () => .999; k.inimigos[0].vel = 0; k.inimigos[0].gelo = 9;
  assert.ok(danos(roda(k, 2)).includes(28));
});

test("Bengala fere na ida e na volta; Mola dobra a viagem e Par lança para os dois lados", () => {
  assert.deepEqual(danos(roda(arma([[3, 0]], { gancho: 1 }), 2.8)), [14, 14]);
  const j = arma([[3, 0]], { gancho: 1, duplo: 1 });
  roda(j, 1.1);
  assert.equal(j.ganchos.length, 2);
  assert.ok(j.ganchos[0].x * j.ganchos[1].x < 0);
  const k = arma([[3, 0]], { gancho: 1, mola: 1 });
  let t = 0;
  while (t < 1 || k.ganchos.length) { roda(k, 1 / 60); t += 1 / 60; if (t > 5) break; }
  assert.ok(t > 3 && t < 5, `durou ${t}`);
});
test("Par de bolas mira um segundo alvo e o Eco repete as duas", () => {
  const j = arma([[3, 0], [-4, 0]], { duplo: 1, eco: 1 });
  j.noel.tiro = 0;
  j.cfg.maxPoderes = 4;
  const ev = roda(j, .7);
  assert.deepEqual(danos(ev), [24, 12]);
  j.noel.tiro = 1e9;
  assert.equal(roda(j, .6).filter((e) => e.tipo === "tiro" && e.eco).length, 2);
});
test("passivas mudam velocidade, vida, dano, cura, defesa, esquiva, crítico e alcance", () => {
  const passos = arma([], {}, { botas: 3 });
  roda(passos, 1, { x: 1, z: 0 });
  assert.ok(Math.abs(passos.noel.x - 3.6 * 1.24) < .05);
  const v = arma([], {});
  v.noel.vida = 50; v.escolha = [{ id: "casaco", grau: 1, passiva: true }];
  escolhe(v, 0);
  assert.deepEqual([v.noel.vida, v.noel.vidaMax, v.passivas.casaco], [70, 120, 1]);
  const d = arma([[3, 0]], {}, { luvas: 3 });
  d.noel.tiro = 0;
  assert.deepEqual(danos(roda(d, .5)), [33]);
  const c = arma([], {}, { chocolate: 3 });
  c.noel.vida = 50; roda(c, 10);
  assert.ok(Math.abs(c.noel.vida - 62) <= 1);
  const def = arma([[.5, 0]], {}, { cachecol: 3 });
  roda(def, .1);
  assert.equal(def.noel.vida, 97);
  const p = arma([], {}, { patins: 3 });
  avanca(p, { x: 1, z: 0, esquiva: true });
  assert.ok(Math.abs(p.noel.recarga - 1.65) < 1e-9);
  const s = arma([[3, 0]], {}, { azevinho: 3 });
  s.sorte = () => .19; s.noel.tiro = 0;
  assert.deepEqual(danos(roda(s, .5)), [48]);
  const l = arma([[11, 0]], {}, { luneta: 3 });
  l.noel.tiro = 0;
  assert.equal(danos(roda(l, 1)).length > 0, true);
});
test("poderes e passivas têm vagas próprias e o GDD original não oferece os novos", () => {
  const j = novo({ preset: "ajustado" });
  Object.assign(j.poderes, { geada: 1, eco: 1, mola: 1, ima: 1 });
  assert.equal(elegiveis(j).filter((id) => id in PASSIVAS).length, 8);
  Object.assign(j.passivas, { botas: 1, casaco: 1, luvas: 1, patins: 1 });
  assert.equal(elegiveis(j).length, 8);
  assert.equal(elegiveis(novo()).length, 6);
  for (const [a, b] of SINERGIAS) assert.ok(PODERES[a] && PODERES[b]);
  assert.equal(new Set(SINERGIAS.map(([a, b]) => [a, b].sort().join())).size, 18);
});
function comChefe(chefe, te = .1) {
  const j = noInstante(350, { preset: "ajustado", chefe });
  roda(j, .1);
  Object.assign(j.chefe, { x: 5, z: 0, ax: 5, az: 0, te });
  return [j, j.chefe];
}
test("Pinheiro: fissuras prendem 1 s, enfeites deixam espaço e a esquiva rompe as raízes", () => {
  const [j, c] = comChefe("corrompido");
  ate(j, () => j.fissuras.length === 3);
  const t = j.t;
  ate(j, () => j.fissuras.length === 0);
  assert.ok(Math.abs(j.t - t - 1.1) < .05 && j.noel.preso > .9);
  const { x } = j.noel;
  roda(j, .3, { x: 0, z: 1 });
  assert.ok(j.noel.x === x && j.noel.z === 0);
  avanca(j, { x: 0, z: 1, esquiva: true });
  assert.equal(j.noel.preso, 0);
  ate(j, () => j.bombas.length === 6);
  for (const a of j.bombas) for (const b of j.bombas) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.raio + b.raio + .8);
  assert.equal(c.estado, "descansa");
});
test("Rei: a faixa vai até a borda e a lâmina atropela Noel e a horda", () => {
  const [j, c] = comChefe("rei");
  j.inimigos.push({ ...c, id: 901, tipo: "carvoeiro", estado: "anda", vida: 50, x: -3, z: 0, ax: -3, az: 0, vel: 0 });
  c.vel = 0;
  ate(j, () => c.estado === "baixa");
  assert.ok(c.aviso.comp > 16);
  j.noel.protecao = 0;
  ate(j, () => c.estado === "descansa");
  assert.equal(j.noel.vida, 74);
  assert.ok(!j.inimigos.some((e) => e.id === 901));
});
test("Krampus: varre o círculo avisado uma vez por giro e convoca oito Carvoeiros longe de Noel", () => {
  const [j, c] = comChefe("krampus");
  Object.assign(c, { x: 2.5, ax: 2.5, vel: 0 });
  ate(j, () => c.estado === "gira");
  j.noel.protecao = 0; j.noel.vida = 100;
  ate(j, () => c.estado === "descansa");
  assert.equal(j.noel.vida, 82);
  ate(j, () => c.estado === "ergue");
  j.cfg.chefe = { ...j.cfg.chefe, teto: 40 };
  ate(j, () => j.inimigos.length > 1);
  assert.equal(j.inimigos.length, 9);
  assert.ok(j.inimigos.slice(1).every((e) => Math.hypot(e.x - j.noel.x, e.z - j.noel.z) > 5.4));
});
test("os três chefes dão a própria amostra na onda 6 e podem ser vencidos", () => {
  for (const chefe of ["corrompido", "rei", "krampus"]) {
    const j = novo({ preset: "ajustado", chefe, sorte: Math.random });
    j.t = 276; j.onda = 5; j.lote = 99;
    const ev = roda(j, 1);
    assert.ok(ev.some((e) => e.tipo === { corrompido: "racha", rei: "bramido", krampus: "convoca" }[chefe]), chefe);
    j.t = 350; j.chefe = null;
    roda(j, .1);
    assert.equal(j.chefe.tipo, chefe);
    j.chefe.vida = 0;
    roda(j, .1);
    assert.deepEqual([j.fim, j.fissuras.length, j.fogos.length], ["vitoria", 0, 0]);
  }
});

// ---- presente de elite e evoluções
test("elite derrotado deixa um presente, que só vem quando Noel passa por cima; o GDD original não tem", () => {
  const j = arma([[6, 0]], {});
  j.inimigos[0] = { ...j.inimigos[0], tipo: "golem", vida: 1 };
  j.noel.tiro = 0; j.inimigos[0].vel = 0;
  roda(j, 1);
  assert.equal(j.premios.length, 1);
  assert.equal(j.escolha, null);
  j.noel.x = j.premios[0].x; j.noel.z = j.premios[0].z;
  avanca(j, PARADO);
  assert.ok(j.escolha?.[0].premio);
  assert.deepEqual([j.premios.length, podeSortear(j)], [0, false]);
  const g = vazio([[6, 0]]);
  g.inimigos[0].tipo = "quebra_nozes"; g.inimigos[0].vida = 1; g.inimigos[0].vel = 0;
  roda(g, 1);
  assert.equal(g.premios.length, 0);
});
function abre(poderes, passivas) {
  const j = arma([], poderes, passivas);
  j.presentes = 1;
  avanca(j, PARADO);
  return j;
}
test("o presente evolui o poder pronto; sem isso, sobe algo que Noel já tem", () => {
  const j = abre({ mola: 3 }, { botas: 1 });
  assert.deepEqual([j.escolha.length, j.escolha[0].id, j.escolha[0].evolucao], [1, "mola", true]);
  escolhe(j, 0);
  assert.equal(j.evol.mola, true);
  assert.equal(j.poderes.mola, 3);
  const k = abre({ mola: 3 }, {});
  assert.ok(!k.escolha[0].evolucao);
  const s = abre({ geada: 1 }, {});
  assert.deepEqual([s.escolha[0].id, s.escolha[0].grau], ["geada", 2]);
  for (const [p, ev] of Object.entries(EVOLUCOES)) assert.ok(PODERES[p] && PASSIVAS[ev.passiva]);
  assert.equal(Object.keys(EVOLUCOES).length, Object.keys(PODERES).length);
});
test("ao começar o duelo, os elfos deixam um último presente perto de Noel", () => {
  const j = noInstante(350, { preset: "ajustado" });
  roda(j, .1);
  assert.equal(j.premios.length, 1);
  assert.ok(Math.abs(Math.hypot(j.premios[0].x - j.noel.x, j.premios[0].z - j.noel.z) - 5) < .2);
});
test("evoluções: Superbola, Trio, Coral, estrelas, cristal, leque, roda e ímã", () => {
  const bola = arma([[2, 0], [3.3, 0], [4.6, 0], [5.9, 0], [7.2, 0], [8.5, 0], [9.8, 0]], { mola: 3 });
  bola.evol.mola = true; bola.noel.tiro = 0;
  let ev = [];
  while (!ev.some((e) => e.tipo === "tiro")) ev.push(...roda(bola, 1 / 60));
  bola.noel.tiro = 99;
  ev.push(...roda(bola, 1.5));
  assert.deepEqual(danos(ev), [24, 24, 24, 24, 24, 24, 24]);
  const trio = arma([[3, 0], [-4, 0], [0, 4]], { duplo: 3 });
  trio.evol.duplo = true; trio.noel.tiro = 0;
  assert.deepEqual(danos(roda(trio, .5)).sort(), [24, 24, 24]);
  const coro = arma([[3, 0]], { eco: 3 });
  coro.evol.eco = true; coro.noel.tiro = 0;
  const c = [...roda(coro, 1 / 60)];
  coro.noel.tiro = 99;
  c.push(...roda(coro, 2.5));
  assert.equal(c.filter((e) => e.tipo === "tiro" && e.eco).length, 2);
  const est = arma([[20, 0]], { guia: 3 });
  est.evol.guia = true;
  assert.equal(estrelas(est).length, 6);
  const vid = arma([[3, 0], [20, 20]], { estilhacos: 3 });
  vid.evol.estilhacos = true; vid.noel.tiro = 0;
  roda(vid, .25);
  assert.equal(vid.cacos.length, 14);
  const leq = arma([[5, 0]], { gancho: 3 });
  leq.evol.gancho = true;
  roda(leq, 1.05);
  assert.equal(leq.ganchos.length, 3);
  const roda_ = arma([[4, 0]], { brasa: 3 });
  roda_.evol.brasa = true;
  roda(roda_, 1.1);
  assert.deepEqual([roda_.fogos.length, roda_.fogos[0].raio, roda_.fogos[0].total], [5, .9, 1.8]);
  const ima = arma([], { ima: 3 });
  ima.evol.ima = true;
  ima.cristais.push({ x: 11, z: 15, ax: 11, az: 15, idade: 0, puxado: false, valor: 1 });
  roda(ima, 2);
  assert.equal(ima.cristais.length, 0);
});
test("evoluções: Nevasca, Carrilhão, Show de luzes e Rajada", () => {
  const n = arma([[2.5, 0], [6, 0]], { geada: 3 });
  n.evol.geada = true;
  roda(n, .1);
  assert.ok(n.inimigos[0].gelo > 0 && n.inimigos[1].gelo === 0);
  const s = arma([[4.5, 0]], { badalo: 3 });
  s.evol.badalo = true;
  assert.deepEqual(danos(roda(s, 1.5)), [26]);
  const l = arma([[3, 0], [4, 0], [4, 1], [3, 1], [3, -1], [4, -1]], { pisca: 3 });
  l.evol.pisca = true; l.noel.tiro = 0;
  assert.deepEqual(danos(roda(l, .5)), [24, 14, 14, 14, 14, 14]);
  const r = arma([], { pavio: 3 });
  r.evol.pavio = true;
  assert.ok(Math.abs(intervaloTiro(r) - .36) < 1e-9);
});
test("só o primeiro elite derrubado em cada onda deixa presente", () => {
  const j = arma([[6, 0], [6, 2], [-6, 0]], {});
  for (const e of j.inimigos) Object.assign(e, { tipo: "golem", vel: 0 });
  j.sorte = () => .999;
  fere(j, j.inimigos[0], 1e6); fere(j, j.inimigos[1], 1e6);
  assert.equal(j.premios.length, 1);
  j.onda = 1; fere(j, j.inimigos[2], 1e6);
  assert.equal(j.premios.length, 2);
});
