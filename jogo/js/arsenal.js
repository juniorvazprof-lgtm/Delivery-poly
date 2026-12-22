// Poderes que agem fora da bola: estrelas em órbita, sino, raio, fogo e bengala.
import { REGRAS as R } from "./config.js";
import { TIPOS } from "./inimigos.js";
import { congela, dist2, fere, junta, maisProximo, valorDe } from "./sim.js";

export const ARSENAL = {
  guia: { raio: 2.1, raioIma: 2.8, giro: 3.2, dano: 10, toque: .34, pausa: .5 },
  badalo: { cada: 4, dano: 16, empurra: 1.2, eco: .6, puxa: 8, supremo: { cada: 2.5, raio: 4.8, dano: 26 } },
  nevasca: { cada: 2, raio: 3.2 },
  pisca: { alcance: 3, fracao: .4 },
  // três brasas em volta de Noel; o grau aumenta pouco a área e o tempo
  brasa: { cada: 2.5, quantas: 3, dist: 1.4, voo: .3, raios: [.5, .7, .9], tique: .4, dano: 14, teto: 12, choque: 2, pavio: .75 },
  gancho: { cada: 3, vai: 6, vel: 11, toque: .4 },
};
const vivos = (j) => j.inimigos.filter((e) => e.vida > 0 && !e.intocavel);
const EFEITO = { caco: true, salto: 0 };

/** Posições das estrelas neste passo; o desenho usa a mesma conta. */
export function estrelas(j, x = j.noel.x, z = j.noel.z) {
  const n = j.evol.guia ? 6 : valorDe(j, "guia"), raio = (j.poderes.ima ? ARSENAL.guia.raioIma : ARSENAL.guia.raio) + (j.evol.guia ? 1 : 0);
  return Array.from({ length: n }, (_, i) => { const a = j.giroGuia + i / n * Math.PI * 2; return { x: x + Math.cos(a) * raio, z: z + Math.sin(a) * raio }; });
}

/** Raio do Pisca-pisca: salta do alvo para os vizinhos. Não gera outro raio. */
export function descarga(j, e, dano, n = j.evol.pisca ? 5 : valorDe(j, "pisca")) {
  const fora = new Set([e.id]);
  for (let i = 0; i < n; i++) {
    const v = maisProximo(j, e, ARSENAL.pisca.alcance, fora);
    if (!v) return;
    fora.add(v.id);
    j.eventos.push({ tipo: "raio", deX: e.x, deZ: e.z, x: v.x, z: v.z });
    fere(j, v, dano * (j.evol.pisca ? .6 : ARSENAL.pisca.fracao) * (j.poderes.geada && v.gelo > 0 ? 2 : 1), EFEITO);
  }
}

/** Brasa lançada de (deX, deZ): só queima depois de cair. */
function acende(j, x, z, deX, deZ) {
  if (!j.poderes.brasa || j.fogos.length >= ARSENAL.brasa.teto) return;
  const t = valorDe(j, "brasa");
  j.fogos.push({ x, z, deX, deZ, voo: ARSENAL.brasa.voo, raio: ARSENAL.brasa.raios[j.poderes.brasa - 1], t, total: t, tique: 0 });
}

function toca(j, fracao) {
  const A = ARSENAL.badalo, n = j.noel, raio = j.evol.badalo ? A.supremo.raio : valorDe(j, "badalo");
  j.eventos.push({ tipo: "pulso", x: n.x, z: n.z, raio });
  for (const e of vivos(j)) {
    const d = Math.sqrt(dist2(e, n)) || .01, T = TIPOS[e.tipo];
    if (d > raio + T.raio) continue;
    fere(j, e, (j.evol.badalo ? A.supremo.dano : A.dano) * fracao, EFEITO);
    if (j.poderes.geada) congela(j, e);
    if (!T.elite && !T.chefe && e.estado !== "corre") { e.x += (e.x - n.x) / d * A.empurra; e.z += (e.z - n.z) / d * A.empurra; }
  }
  if (j.poderes.ima) for (const c of j.cristais) if (dist2(c, n) < A.puxa ** 2) c.puxado = true;
}

function lanca(j, dx, dz) {
  j.ganchos.push({ x: j.noel.x, z: j.noel.z, ax: j.noel.x, az: j.noel.z, vx: dx, vz: dz, volta: false, resta: ARSENAL.gancho.vai, viagens: junta(j, "gancho", "mola") ? 2 : 1, dano: valorDe(j, "gancho"), atingidos: new Set() });
}

export function moveArsenal(j, dt) {
  const n = j.noel;
  if (j.poderes.guia) {
    const A = ARSENAL.guia;
    j.giroGuia += A.giro * dt;
    for (const s of estrelas(j)) {
      for (const e of vivos(j)) {
        if ((e.estrelaT || 0) > j.t || dist2(s, e) > (TIPOS[e.tipo].raio + A.toque) ** 2) continue;
        e.estrelaT = j.t + A.pausa;
        fere(j, e, A.dano, EFEITO);
        if (j.poderes.pisca) descarga(j, e, R.dano, 1);
      }
      if (j.poderes.ima) for (const c of j.cristais) if (dist2(c, s) < 1) c.puxado = true;
    }
  }
  if (j.poderes.badalo) {
    if ((j.badaloEco -= dt) <= 0 && j.badaloEco + dt > 0) toca(j, ARSENAL.badalo.eco);
    if ((j.badaloT -= dt) <= 0 && maisProximo(j, n, valorDe(j, "badalo") + 1)) {
      j.badaloT = j.evol.badalo ? ARSENAL.badalo.supremo.cada : ARSENAL.badalo.cada;
      toca(j, 1);
      if (j.poderes.eco) j.badaloEco = 1;
    }
  }
  if (j.evol.geada && (j.nevascaT -= dt) <= 0 && maisProximo(j, n, ARSENAL.nevasca.raio)) {
    const A = ARSENAL.nevasca;
    j.nevascaT = A.cada;
    j.eventos.push({ tipo: "pulso", x: n.x, z: n.z, raio: A.raio, frio: true });
    for (const e of vivos(j)) if (Math.sqrt(dist2(e, n)) <= A.raio + TIPOS[e.tipo].raio) congela(j, e);
  }
  if (j.poderes.brasa && (j.brasaT -= dt) <= 0 && maisProximo(j, n, 5)) {
    const A = ARSENAL.brasa, quantas = (j.evol.brasa ? 5 : A.quantas) + (j.poderes.estilhacos ? 1 : 0), a0 = j.sorte() * Math.PI * 2;
    j.brasaT = A.cada * (j.poderes.pavio ? A.pavio : 1);
    for (let i = 0; i < quantas; i++) { const a = a0 + i / quantas * Math.PI * 2; acende(j, n.x + Math.cos(a) * A.dist, n.z + Math.sin(a) * A.dist, n.x, n.z); }
    j.eventos.push({ tipo: "brasa" });
  }
  for (const f of j.fogos) {
    if (f.voo > 0) { f.voo -= dt; continue; }
    f.t -= dt;
    if ((f.tique -= dt) > 0) continue;
    f.tique = ARSENAL.brasa.tique;
    for (const e of vivos(j)) if (dist2(e, f) < (f.raio + TIPOS[e.tipo].raio * .6) ** 2) fere(j, e, ARSENAL.brasa.dano * (j.poderes.geada && e.gelo > 0 ? ARSENAL.brasa.choque : 1), EFEITO);
  }
  j.fogos = j.fogos.filter((f) => f.t > 0);
  if (j.poderes.gancho && (j.ganchoT -= dt) <= 0) {
    const alvo = maisProximo(j, n, R.alcance);
    if (alvo) {
      const d = Math.sqrt(dist2(alvo, n)) || 1, dx = (alvo.x - n.x) / d, dz = (alvo.z - n.z) / d;
      j.ganchoT = ARSENAL.gancho.cada;
      for (const a of j.evol.gancho ? [-.45, 0, .45] : [0]) {
        const c = Math.cos(a), s = Math.sin(a), x = dx * c - dz * s, z = dx * s + dz * c;
        lanca(j, x, z);
        if (j.poderes.duplo) lanca(j, -x, -z);
      }
      j.eventos.push({ tipo: "gancho" });
    }
  }
  for (const g of j.ganchos) {
    const A = ARSENAL.gancho, passo = A.vel * dt;
    g.ax = g.x; g.az = g.z;
    if (g.volta) {
      const d = Math.sqrt(dist2(g, n)) || .01;
      if (d < passo + .3) {
        if (--g.viagens <= 0) { g.fim = true; continue; }
        Object.assign(g, { volta: false, resta: A.vai, vx: (g.x - n.x) / d, vz: (g.z - n.z) / d }); // segue para o lado oposto ao da volta
        g.vx *= -1; g.vz *= -1;
        g.atingidos.clear();
      } else { g.vx = (n.x - g.x) / d; g.vz = (n.z - g.z) / d; }
    } else if ((g.resta -= passo) <= 0) {
      g.volta = true;
      g.atingidos.clear();
      acende(j, g.x, g.z, g.x, g.z);
    }
    g.x += g.vx * passo; g.z += g.vz * passo;
    for (const e of vivos(j)) if (!g.atingidos.has(e.id) && dist2(e, g) < (TIPOS[e.tipo].raio + A.toque) ** 2) { g.atingidos.add(e.id); fere(j, e, g.dano, EFEITO); }
  }
  j.ganchos = j.ganchos.filter((g) => !g.fim);
}
