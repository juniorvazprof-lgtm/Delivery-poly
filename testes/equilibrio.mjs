// node testes/equilibrio.mjs — mede a dificuldade com jogadores automáticos.
import { PRESETS } from "../jogo/js/config.js";
import { avanca, criaJogo } from "../jogo/js/sim.js";

const semente = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
const perto = (j, r) => j.inimigos.filter((e) => Math.hypot(j.noel.x - e.x, j.noel.z - e.z) < r);
/** Foge de quem está perto e busca cristais. reacao: intervalo entre decisões. */
function corredor(reacao) {
  let ent = { x: 0, z: 0 }, prox = 0;
  return (j) => {
    if (j.t < prox) return { ...ent, esquiva: false };
    prox = j.t + reacao;
    const n = j.noel;
    let x = -n.x * .004, z = -n.z * .003;
    for (const e of perto(j, 4.5)) { const dx = n.x - e.x, dz = n.z - e.z, d = Math.hypot(dx, dz) || 1; x += dx / d ** 3; z += dz / d ** 3; }
    let alvo = null, md = 8;
    for (const c of j.cristais) { const d = Math.hypot(c.x - n.x, c.z - n.z); if (d < md) { md = d; alvo = c; } }
    if (alvo) { x += (alvo.x - n.x) / md * .12; z += (alvo.z - n.z) / md * .12; }
    const m = Math.hypot(x, z);
    ent = m > .01 ? { x: x / m, z: z / m } : { x: 0, z: 0 };
    return { ...ent, esquiva: perto(j, 1.1).length > 0 };
  };
}
const bots = { parado: () => () => ({ x: 0, z: 0 }), lento: () => corredor(.45), atento: () => corredor(.15) };
for (const preset of Object.keys(PRESETS)) for (const [nome, cria] of Object.entries(bots)) {
  const r = [];
  for (let s = 1; s <= 12; s++) {
    const j = criaJogo({ preset, sorte: semente(s * 991) }), bot = cria();
    let max = 0;
    while (!j.fim) { avanca(j, bot(j)); j.eventos.length = 0; max = Math.max(max, j.inimigos.length); }
    r.push({ t: j.t, vida: j.noel.vida, max, nivel: j.noel.nivel, v: j.fim === "vitoria" });
  }
  const med = (k) => r.map((x) => x[k]).sort((a, b) => a - b)[6];
  console.log(`${preset.padEnd(9)} ${nome.padEnd(7)} vitórias ${String(r.filter((x) => x.v).length).padStart(2)}/12  tempo ${Math.round(med("t"))}s  vida ${med("vida")}  pico ${med("max")} inimigos  nível ${med("nivel")}`);
}
