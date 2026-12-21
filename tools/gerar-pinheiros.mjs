// Gera pinheiros.js com a EZ-Tree (MIT): 3 pinheiros × 3 níveis de detalhe.
// O jogo carrega só o resultado, não a biblioteca. Uso: node tools/gerar-pinheiros.mjs
import { registerHooks } from 'node:module';
import { writeFileSync } from 'node:fs';
const v = f => new URL('../vendor/' + f, import.meta.url).href;
const mapa = { three: v('three.module.js') };
registerHooks({ resolve: (s, c, n) => mapa[s] ? { url: mapa[s], shortCircuit: true, format: 'module' } : n(s, c) });
const img = () => ({ addEventListener() {}, removeEventListener() {}, style: {} });
globalThis.document = { createElementNS: img, createElement: img };
const { Vector3: V } = await import(v('three.module.js'));
const { Tree } = await import(v('ez-tree/ez-tree.es.js'));

const ALTURA = 8.4;
const tipos = [
  { seed: 13977, galhos: 88, comp: 15.5, ang: 112, inicio: .15, folhas: 9, tam: 4.3 },
  { seed: 44166, galhos: 78, comp: 12.6, ang: 118, inicio: .19, folhas: 9, tam: 4.0 },
  { seed: 20711, galhos: 70, comp: 17.5, ang: 107, inicio: .22, folhas: 9, tam: 4.6 },
];
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
function pacote(g) {
  if (g.p.length / 3 > 65535) throw Error('malha grande demais');
  return {
    p: b64(Int16Array.from(g.p, x => Math.round(x * 3000))), n: b64(Int8Array.from(g.n, x => Math.round(x * 127))),
    u: b64(Int16Array.from(g.u, x => Math.round(x * 4096))), c: b64(Uint8Array.from(g.c, x => Math.round(Math.min(1, x) * 255))),
    i: b64(Uint16Array.from(g.i)),
  };
}
const nova = () => ({ p: [], n: [], u: [], c: [], i: [] });
let semente = 5; const rnd = () => (semente = semente * 16807 % 2147483647) / 2147483647;

// Cartão de galho com normal "fofa" (para fora e para cima) e sombra interna em cor de vértice.
function cartao(g, cantos, uvs) {
  const o = g.p.length / 3;
  cantos.forEach((q, k) => {
    const r = Math.hypot(q.x, q.z), borda = Math.max(.35, 2.5 * (1 - q.y / ALTURA)), n = new V(q.x, .22 + .38 * r, q.z).normalize();
    g.p.push(q.x, q.y, q.z); g.n.push(n.x, n.y, n.z); g.u.push(...uvs[k]);
    g.c.push(.42 + .58 * Math.min(1, r / borda) ** .8);
  });
  g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
// atlas 2×1: esquerda pouca neve, direita muita neve
const uvDe = nevado => { const a = nevado ? .5 : 0, m = .004; return [[a + m, 1 - m], [a + m, m], [a + .5 - m, m], [a + .5 - m, 1 - m]]; };

const saida = tipos.map(t => {
  const a = new Tree(); a.loadPreset('Pine Medium');
  const b = a.options.branch, f = a.options.leaves, SEC = [14, 5], SEG = [9, 3];
  a.options.seed = t.seed;
  b.levels = 1; b.children[0] = t.galhos; b.length[0] = 50; b.length[1] = t.comp; b.angle[1] = t.ang; b.start[1] = t.inicio;
  b.radius[0] = 1.12; b.radius[1] = .3; b.gnarliness[0] = .012; b.gnarliness[1] = .07;
  b.sections[0] = SEC[0]; b.sections[1] = SEC[1]; b.segments[0] = SEG[0]; b.segments[1] = SEG[1];
  b.force.strength = .004;
  f.count = t.folhas; f.start = .08; f.size = t.tam; f.sizeVariance = .25; f.angle = 32; f.billboard = 'double';
  a.generate();
  const esc = ALTURA / a.branches.verts.filter((_, i) => i % 3 === 1).reduce((m, y) => Math.max(m, y), 0);
  const P = a.branches.verts.map(x => x * esc), N = a.branches.normals, U = a.branches.uvs;
  const nTronco = (SEC[0] + 1) * (SEG[0] + 1), nGalho = (SEC[1] + 1) * (SEG[1] + 1);

  function lenha(comGalhos, passo) {
    const g = nova(), total = comGalhos ? P.length / 3 : nTronco;
    for (let i = 0; i < total; i++) {
      const tronco = i < nTronco, y = P[i * 3 + 1], anel = tronco ? Math.floor(i / (SEG[0] + 1)) : 0, c0 = anel * (SEG[0] + 1);
      let x = P[i * 3], z = P[i * 3 + 2];
      if (tronco) { // raiz mais larga
        let cx = 0, cz = 0; for (let j = 0; j < SEG[0]; j++) { cx += P[(c0 + j) * 3] / SEG[0]; cz += P[(c0 + j) * 3 + 2] / SEG[0]; }
        const s = 1 + .55 * Math.exp(-y / .3); x = cx + (x - cx) * s; z = cz + (z - cz) * s;
      }
      g.p.push(x, y, z); g.n.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
      const k = tronco ? 0 : Math.floor((i - nTronco) % nGalho / (SEG[1] + 1)) / SEC[1] * .2;
      g.u.push(U[i * 2] * (tronco ? 1 : .25), tronco ? y / ALTURA : k); g.c.push(1);
    }
    const faixa = (o, sec, seg, p) => { for (let i = 0; i < sec; i++) for (let j = 0; j < seg; j += p) {
      const v1 = o + i * (seg + 1) + j, v2 = v1 + p, v3 = v1 + seg + 1, v4 = v3 + p; g.i.push(v1, v3, v2, v2, v3, v4); } };
    faixa(0, SEC[0], SEG[0], passo);
    if (comGalhos) for (let o = nTronco; o < total; o += nGalho) faixa(o, SEC[1], SEG[1], 1);
    return g;
  }
  const L = a.leaves.verts.map(x => x * esc), perto = nova(), medio = nova(), longe = nova();
  const quad = q => [0, 1, 2, 3].map(k => new V(L[(q * 4 + k) * 3], L[(q * 4 + k) * 3 + 1], L[(q * 4 + k) * 3 + 2]));
  for (let q = 0; q < L.length / 12; q++) cartao(perto, quad(q), uvDe(rnd() < .55));
  for (let k = 0; k < t.galhos; k++) {
    const o = nTronco + k * nGalho, meio = s => { const c = new V(); for (let j = 0; j < SEG[1]; j++) { const i = o + s * (SEG[1] + 1) + j; c.add(new V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); } return c.multiplyScalar(1 / SEG[1]); };
    const A = meio(0), M = meio(2), B = meio(SEC[1]), dir = B.clone().sub(A), len = dir.length();
    const lado = new V(-dir.z, 0, dir.x).normalize(), folga = t.tam * esc * .62, uv = uvDe(rnd() < .6);
    const fim = B.clone().addScaledVector(dir.clone().normalize(), folga * .8);
    // médio: dois pedaços por galho, em "telhado"; longe: um só
    const telha = (g, ini, fi, larg, inclina) => { for (const s of inclina ? [-1, 1] : [0]) {
      const w = lado.clone().multiplyScalar(larg), cai = new V(0, -larg * .55, 0);
      const l = s <= 0 ? w.clone().negate().add(cai.clone().multiplyScalar(s ? 1 : 0)) : w.clone().negate().sub(cai);
      const d = s <= 0 ? w.clone().sub(cai.clone().multiplyScalar(s ? 1 : 0)) : w.clone().add(cai);
      cartao(g, [fi.clone().add(l), ini.clone().add(l), ini.clone().add(d), fi.clone().add(d)], uv); } };
    const larg = Math.max(.3, len * .36 + folga * .35);
    telha(medio, A, M.clone().lerp(fim, .45), larg, true); telha(medio, M, fim, larg * .9, true);
    telha(longe, A, fim, larg * 1.15, true);
  }
  const tri = g => g.i.length / 3, r = [[lenha(true, 1), perto], [lenha(false, 1), medio], [lenha(false, 3), longe]];
  console.log(t.seed, r.map(([x, y]) => tri(x) + '+' + tri(y)).join(' | '), 'raio', Math.max(...perto.p.map((x, i) => i % 3 ? 0 : Math.abs(x))).toFixed(2));
  return r.map(([x, y]) => ({ lenha: pacote(x), folhas: pacote(y) }));
});
writeFileSync(new URL('../pinheiros.js', import.meta.url), '// Gerado por tools/gerar-pinheiros.mjs com a EZ-Tree (MIT, Daniel Greenheck)\nconst PINHEIROS=' + JSON.stringify(saida) + '\n');
