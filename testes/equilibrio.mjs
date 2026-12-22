// node testes/equilibrio.mjs [partidas] [preset] [filtro] — mede a dificuldade com jogadores automáticos.
import { PASSIVAS, PODERES, PRESETS, SINERGIAS } from "../jogo/js/config.js";
import { CHEFES } from "../jogo/js/inimigos.js";
import { avanca, criaJogo, escolhe } from "../jogo/js/sim.js";

const semente = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
const perto = (j, r) => j.inimigos.filter((e) => Math.hypot(j.noel.x - e.x, j.noel.z - e.z) < r);
/** Foge de quem está perto e busca cristais. reacao: intervalo entre decisões. */
function corredor(reacao) {
  let ent = { x: 0, z: 0 }, prox = 0;
  return (j) => {
    if (j.t < prox) return { ...ent, esquiva: false };
    prox = j.t + reacao;
    const n = j.noel;
    let pula = null, x = -n.x * .004, z = -n.z * .003;
    for (const e of perto(j, 4.5)) { const dx = n.x - e.x, dz = n.z - e.z, d = Math.hypot(dx, dz) || 1; x += dx / d ** 3; z += dz / d ** 3; }
    // Lê os avisos do chão como um jogador faria.
    for (const a of [...j.bombas, ...j.fissuras, ...j.inimigos.map((e) => e.aviso).filter(Boolean),
      ...j.neves.map((b) => ({ forma: "faixa", x: b.x, z: b.z, rumo: Math.atan2(b.vx, b.vz), comp: 5, larg: .7 }))]) {
      if (a.forma === "conjuro" || a.forma === "anel") continue;
      if (a.forma === "circulo") { const dx = n.x - a.x, dz = n.z - a.z, d = Math.hypot(dx, dz) || .1; if (d < a.raio + .6) { x += dx / d * 1.5; z += dz / d * 1.5; } continue; }
      const sx = Math.sin(a.rumo), sz = Math.cos(a.rumo), rx = n.x - a.x, rz = n.z - a.z, ao = rx * sx + rz * sz, la = rx * sz - rz * sx;
      if (ao > -1 && ao < a.comp + 1 && Math.abs(la) < a.larg / 2 + .8) { const s = la < 0 ? -1 : 1; x += sz * s * 1.5; z -= sx * s * 1.5; }
    }
    for (const p of j.placas) { const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz) || .1; if (d < p.raio + .4) { x += dx / d; z += dz / d; } }
    for (const a of j.aneis) { const d = Math.hypot(n.x - a.x, n.z - a.z); if (d - a.r > 0 && d - a.r < 5 * reacao + .5) pula = { x: (a.x - n.x) / d, z: (a.z - n.z) / d }; }
    // No duelo, fica a uma distância em que o estilingue escolhe o Cervo.
    if (j.chefe) { const dx = j.chefe.x - n.x, dz = j.chefe.z - n.z, d = Math.hypot(dx, dz) || 1; if (d > 4.3) { x += dx / d * .35; z += dz / d * .35; } }
    // Presente à vista vale a corrida.
    for (const p of j.premios) { const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz) || 1; if (d < 12) { x += dx / d * .3; z += dz / d * .3; } }
    let alvo = null, md = 8;
    for (const c of j.cristais) { const d = Math.hypot(c.x - n.x, c.z - n.z); if (d < md) { md = d; alvo = c; } }
    if (alvo) { x += (alvo.x - n.x) / md * .12; z += (alvo.z - n.z) / md * .12; }
    const m = Math.hypot(x, z);
    ent = m > .01 ? { x: x / m, z: z / m } : { x: 0, z: 0 };
    if (pula && n.recarga <= 0) return { ...pula, esquiva: true };
    return { ...ent, esquiva: perto(j, 1.1).length > 0 };
  };
}
const bots = { parado: () => () => ({ x: 0, z: 0 }), lento: () => corredor(.45), atento: () => corredor(.15) };
/** quer: poderes preferidos; sem lista, escolhe ao acaso. quer === null recusa todos. */
function partida(preset, s, bot, quer, chefe = "cervo") {
  const sorte = semente(s * 991), j = criaJogo({ preset, sorte, chefe });
  let max = 0, soma = 0, passos = 0;
  while (!j.fim && j.t < 900) {
    if (j.escolha) {
      const i = quer ? j.escolha.findIndex((o) => quer.includes(o.id)) : -1;
      if (quer === null) j.escolha = null;
      else escolhe(j, i >= 0 ? i : Math.floor(sorte() * j.escolha.length));
    }
    avanca(j, bot(j));
    j.eventos.length = 0;
    max = Math.max(max, j.inimigos.length); soma += j.inimigos.length; passos++;
  }
  return { evol: Object.keys(j.evol).length, duelo: j.chefe ? j.t - 350 : null, causa: j.fim === "derrota" ? j.causa : null, t: j.t, vida: j.noel.vida, max, media: Math.round(soma / passos), nivel: j.noel.nivel, v: j.fim === "vitoria" };
}
function resume(nome, r) {
  const med = (k) => r.map((x) => x[k]).sort((a, b) => a - b)[r.length >> 1];
  const causas = {};
  for (const { causa } of r) if (causa) causas[causa] = (causas[causa] || 0) + 1;
  const du = r.filter((x) => x.duelo !== null).map((x) => x.duelo);
  console.log(`${nome.padEnd(34)} vitórias ${String(r.filter((x) => x.v).length).padStart(2)}/${r.length}  tempo ${Math.round(med("t"))}s  vida ${med("vida")}  em cena ${med("media")} (pico ${med("max")})  nível ${med("nivel")}  evoluções ${(r.reduce((a, x) => a + x.evol, 0) / r.length).toFixed(1)}  ${JSON.stringify(causas)}  chegou ao Cervo ${du.length}, duelo médio ${Math.round(du.reduce((a, b) => a + b, 0) / (du.length || 1))}s`);
}
const N = Number(process.argv[2]) || 16, rodadas = Array.from({ length: N }, (_, i) => i + 1);
const casos = [];
for (const preset of process.argv[3] ? [process.argv[3]] : Object.keys(PRESETS)) for (const [nome, cria] of Object.entries(bots))
  casos.push([`${preset}, ${nome}, poderes ao acaso`, preset, cria]);
if (process.argv[3] !== "gdd") {
  casos.push(["ajustado, atento, sem poderes", "ajustado", bots.atento, null]);
  for (const p of [...Object.keys(PODERES), ...Object.keys(PASSIVAS)]) casos.push([`ajustado, atento, prefere ${p}`, "ajustado", bots.atento, [p]]);
  for (const [a, b, , nome] of SINERGIAS) casos.push([`ajustado, atento, par ${a}+${b} (${nome})`, "ajustado", bots.atento, [a, b]]);
  for (const c of CHEFES) casos.push([`ajustado, atento, chefe ${c}`, "ajustado", bots.atento, undefined, c]);
}
// Quarto argumento: só os casos cujo nome contém o texto, para rodar partes em paralelo.
for (const [nome, preset, cria, quer, chefe] of casos) if (nome.includes(process.argv[4] || "")) resume(nome, rodadas.map((s) => partida(preset, s, cria(), quer, chefe)));
