// Prepara o GLB do terraco para o celular: tira o que nunca e visto, simplifica dentro de um erro em metros, divide em blocos (para nao desenhar o que esta fora da tela) e comprime (meshopt).
// uso: NODE_MODULES=<pasta> node blender/compactar_terraco.mjs entrada.glb saida.glb
import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import fs from 'fs'; import { gzipSync } from 'zlib';
const req = createRequire(process.env.NODE_MODULES + '/x.js'), imp = n => import(pathToFileURL(req.resolve(n)).href);
const { NodeIO } = await imp('@gltf-transform/core'), { KHRMeshQuantization, KHRMaterialsSpecular, KHRMaterialsEmissiveStrength, EXTMeshoptCompression } = await imp('@gltf-transform/extensions'), { quantize, weld, prune, reorder } = await imp('@gltf-transform/functions'), { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await imp('meshoptimizer');
console.warn = () => {}; await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions([KHRMeshQuantization, KHRMaterialsSpecular, KHRMaterialsEmissiveStrength, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [, , ent, sai] = process.argv, d = await io.read(ent), raiz = d.getRoot(), cena = raiz.listScenes()[0]; await d.transform(weld());
// erro maximo de forma, em metros (fundo: morros a mais de 600 m)
const ERRO = { vcg: .0024, din: .0006, obj: .0007, folhas: .005, cid: .004, mata: 1.6, chaoC: .25, corC: .0012, viz: .002, luz: .0012 };
const OLHO = [[-6, 6], [-2.3, 2.5], [-9, 1.4]]; // de onde se pode olhar (com o reflexo do piso)
// perto e longe em blocos separados: a posicao e gravada em 16 bits dentro de cada bloco
const bloco = { vcg: (x, y, z) => z > -.9 ? (x > 1.4 ? 0 : 3) : x > -.6 ? (z > -4.6 ? 1 : 4) : 2, folhas: (x, y, z) => z > -.9 ? 0 : x > -.6 ? 1 : 2, cid: (x, y, z, mn) => mn === 'mata' || mn === 'chaoC' ? 99 : (Math.hypot(x, z + 4) < 62 ? 0 : 10) + Math.floor(((Math.atan2(z + 4, x) + Math.PI) / (2 * Math.PI) * 6 + .5) % 6) };
const conta = {}; const soma = (g, k, n) => { (conta[g] ||= { antes: 0, some: 0, fim: 0 })[k] += n; };
const buf = raiz.listBuffers()[0];
function faz(no) {
  const nome = no.getName(), g = nome.startsWith('din') ? 'din' : nome, malha = no.getMesh(), novos = new Map();
  for (const p of malha.listPrimitives()) {
    const mat = p.getMaterial(), mn = mat?.getName(), at = {}; for (const s of p.listSemantics()) { const a = p.getAttribute(s), n = a.getElementSize(), v = new Float32Array(a.getCount() * n), e = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); v.set(e, i * n); } at[s] = { v, n, a }; }
    if (g === 'cid') { delete at.NORMAL; if (mn === 'mata' || mn === 'chaoC') for (const s of Object.keys(at)) if (s.startsWith('TEXCOORD')) delete at[s]; } if (g === 'luz') delete at.NORMAL;
    const P = at.POSITION.v; let I = new Uint32Array(p.getIndices().getArray()); soma(g, 'antes', I.length / 3);
    if (g === 'cid') { // face de costas para todos os pontos de onde se pode olhar
      const k = []; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(j => P[b + j] - P[a + j]), v = [0, 1, 2].map(j => P[c + j] - P[a + j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; let m = 0; for (let j = 0; j < 3; j++) m += Math.max(n[j] * (OLHO[j][0] - P[a + j]), n[j] * (OLHO[j][1] - P[a + j])); if (m > 0) k.push(I[i], I[i + 1], I[i + 2]); }
      I = new Uint32Array(k); soma(g, 'some', k.length / 3);
    }
    if (g !== 'room' && g !== 'panos') { // simplifica olhando tambem normal, cor da luz e estampa
      const ex = Object.entries(at).filter(([s]) => s !== 'POSITION'), e = (g === 'cid' && ERRO[mn]) || ERRO[g], W = s => e * (s === 'NORMAL' ? 3 : s.startsWith('COLOR') ? 45 : 250), // desvio que vale o mesmo que o erro de forma: normal 1/3, luz 1/45, estampa 8 px
        n = ex.reduce((a, [s, q]) => a + (s.startsWith('COLOR') ? 3 : q.n), 0), nv = P.length / 3, A = new Float32Array(nv * n), w = []; let o = 0; const trava = g === 'vcg' || mn === 'corC' ? new Uint8Array(nv).map((_, i) => +(g === 'vcg' && P[i * 3] > .9 && P[i * 3] < 3 && P[i * 3 + 1] > .4 && P[i * 3 + 2] > -3.9 && P[i * 3 + 2] < -1.8)) : null; /* a mesa e vista de muito perto: fica inteira */
      if (trava) { // fios e canos finos (peca inteira a menos de 1,5 cm do proprio eixo): simplificados, somem
        const pai = new Map(), ch = i => `${P[i * 3].toFixed(4)},${P[i * 3 + 1].toFixed(4)},${P[i * 3 + 2].toFixed(4)}`, K = Array.from({ length: nv }, (_, i) => ch(i)), acha = a => { while (pai.get(a) !== a) { pai.set(a, pai.get(pai.get(a))); a = pai.get(a); } return a; }; for (const k of K) pai.set(k, k);
        for (let i = 0; i < I.length; i += 3) { const a = acha(K[I[i]]); pai.set(acha(K[I[i + 1]]), a); pai.set(acha(K[I[i + 2]]), acha(a)); } const G = new Map(); for (let i = 0; i < nv; i++) { const r = acha(K[i]); (G.get(r) || G.set(r, []).get(r)).push(i); }
        const pt = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], ds = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), longe = (a, l) => l.reduce((m, i) => { const d = ds(a, pt(i)); return d > m[0] ? [d, i] : m; }, [0, l[0]]);
        for (const l of G.values()) { const a = pt(longe(pt(l[0]), l)[1]), [L, bi] = longe(a, l), b = pt(bi); if (L < .05) continue; const u = b.map((v, k) => (v - a[k]) / L); let r = 0; for (const i of l) { const v = pt(i).map((q, k) => q - a[k]), t = v[0] * u[0] + v[1] * u[1] + v[2] * u[2]; r = Math.max(r, Math.hypot(v[0] - t * u[0], v[1] - t * u[1], v[2] - t * u[2])); } if (r < .03) for (const i of l) trava[i] = 1; } }
      for (const [s, q] of ex) { const m = s.startsWith('COLOR') ? 3 : q.n; for (let j = 0; j < m; j++) { w.push(W(s)); for (let i = 0; i < nv; i++) A[i * n + o + j] = q.v[i * q.n + j]; } o += m; }
      [I] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, Math.max(1, n), w, trava, 0, e, ['ErrorAbsolute']);
    }
    soma(g, 'fim', I.length / 3); const f = bloco[g] || (() => 0), partes = {}; for (let i = 0; i < I.length; i += 3) { const c = j => (P[I[i] * 3 + j] + P[I[i + 1] * 3 + j] + P[I[i + 2] * 3 + j]) / 3; (partes[f(c(0), c(1), c(2), mn)] ||= []).push(I[i], I[i + 1], I[i + 2]); }
    for (const [b, ix] of Object.entries(partes)) {
      const m = new Map(), ni = new Uint32Array(ix.length); ix.forEach((q, i) => { if (!m.has(q)) m.set(q, m.size); ni[i] = m.get(q); }); const q = d.createPrimitive().setMaterial(mat).setIndices(d.createAccessor().setType('SCALAR').setArray(m.size > 65534 ? ni : new Uint16Array(ni)).setBuffer(buf));
      for (const [s, r] of Object.entries(at)) { const v = new Float32Array(m.size * r.n); for (const [a, c] of m) v.set(r.v.subarray(a * r.n, a * r.n + r.n), c * r.n); q.setAttribute(s, d.createAccessor().setType(r.a.getType()).setArray(v).setBuffer(buf)); }
      if (!novos.has(b)) novos.set(b, d.createMesh(nome + '_b' + b)); novos.get(b).addPrimitive(q);
    }
  }
  if (novos.size === 1) return no.setMesh([...novos.values()][0]); no.setMesh(null);
  for (const [b, m] of novos) cena.addChild(d.createNode(nome + '_b' + b).setMesh(m).setMatrix(no.getMatrix()));
}
raiz.listNodes().filter(n => n.getMesh()).forEach(faz); console.table(Object.fromEntries(Object.entries(conta).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, Math.round(b)]))])));
await d.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16, quantizeColor: 12, quantizationVolume: 'mesh' }), prune({ keepAttributes: true, keepLeaves: true }));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); fs.writeFileSync(sai, gzipSync(await io.writeBinary(d), { level: 9 })); /* o jogo reconhece e abre o gzip */ console.log((fs.statSync(ent).size / 1e6).toFixed(1), '->', (fs.statSync(sai).size / 1e6).toFixed(2), 'MB');
