// npm test
import test from "node:test";
import assert from "node:assert/strict";
import { PRESETS, REGRAS as R } from "../jogo/js/config.js";
import { avanca, criaJogo, lotesDaOnda } from "../jogo/js/sim.js";

const PARADO = { x: 0, z: 0 };
const novo = (o = {}) => criaJogo({ sorte: () => .5, ...o });
/** Jogo sem entradas, com inimigos posicionados à mão. */
function vazio(posicoes, o) {
  const j = novo(o);
  j.lote = 0;
  posicoes.forEach(([x, z], i) => j.inimigos.push({ id: 100 + i, x, z, ax: x, az: z, vida: 1000, vel: 0, rumo: 0, golpe: 0, idade: 0 }));
  return j;
}
function roda(j, s, ent = PARADO) {
  const ev = [];
  for (let i = 0; i < Math.round(s * 60); i++) { avanca(j, ent); ev.push(...j.eventos.splice(0)); }
  return ev;
}

test("a cota de cada onda é preservada nos dez lotes e a primeira abre com três", () => {
  for (const { cotas } of Object.values(PRESETS)) {
    cotas.forEach((cota, i) => { const l = lotesDaOnda(i, cotas); assert.equal(l.length, 10); assert.equal(l.reduce((a, b) => a + b), cota); });
    assert.equal(lotesDaOnda(0, cotas)[0], 3);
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
test("ninguém nasce perto de Noel, o teto é 60 e a noite acaba em 5:50", () => {
  const j = novo({ preset: "gdd" });
  let max = 0;
  j.noel.z = -14;
  const antes = new Set();
  while (!j.fim) {
    j.noel.vida = 100;
    avanca(j, { x: Math.cos(j.t / 2), z: Math.sin(j.t / 3) });
    j.eventos.length = 0;
    max = Math.max(max, j.inimigos.length);
    for (const e of j.inimigos) if (!antes.has(e.id)) { antes.add(e.id); assert.ok(Math.hypot(e.x - j.noel.x, e.z - j.noel.z) > 5.5, "nasceu perto demais"); }
  }
  assert.ok(max <= 60);
  assert.equal(j.fim, "vitoria");
  assert.ok(Math.abs(j.t - 350) < .02);
});
