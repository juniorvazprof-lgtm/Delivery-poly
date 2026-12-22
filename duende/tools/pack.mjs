// Junta modelos/*.glb em src/modelos-dados.js: posições em int16, cores sRGB em 8 bits, base64.
import fs from 'node:fs';
const DIR = new URL('../modelos/', import.meta.url);
const srgb = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
const TIPO = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const N = { SCALAR: 1, VEC3: 3, VEC4: 4 };
const blocos = [], indice = {}, medidas = {};
let off = 0;
const grava = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); const p = Buffer.alloc((4 - b.length % 4) % 4); blocos.push(b, p); const o = off; off += b.length + p.length; return o; };
for (const f of fs.readdirSync(DIR).filter(f => /\.(glb|json)$/.test(f)).sort()) {
  const partes = [], lo = [9, 9, 9], hi = [-9, -9, -9], nome = f.replace(/\.\w+$/, '');
  const guarda = (n, t, ps) => {
    let max = 0; for (const p of ps) for (const v of p.p) max = Math.max(max, Math.abs(v));
    const parte = { n, t, e: max / 32000, m: [] };
    for (const p of ps) {
      const mapa = new Map(), pos = [], cor = [], idx = [];
      for (const i of p.i) {
        const q = [0, 1, 2].map(c => Math.round(p.p[i * 3 + c] / parte.e)), k = [0, 1, 2].map(c => srgb(p.c.r[i * p.c.k + c])), chave = q + '|' + k;
        if (!mapa.has(chave)) { mapa.set(chave, pos.length / 3); pos.push(...q); cor.push(...k); for (let c = 0; c < 3; c++) { const w = q[c] * parte.e + t[c]; lo[c] = Math.min(lo[c], w); hi[c] = Math.max(hi[c], w); } }
        idx.push(mapa.get(chave));
      }
      parte.m.push([+p.b, pos.length / 3, idx.length, grava(new Int16Array(pos)), grava(new Uint8Array(cor)), grava(new Uint16Array(idx))]);
    }
    partes.push(parte);
  };
  if (f.endsWith('.json')) { for (const p of JSON.parse(fs.readFileSync(new URL(f, DIR))).partes) guarda(p.n, p.t, p.m.map(m => ({ p: m.p, c: { r: m.c, k: 3 }, i: Array.from({ length: m.p.length / 3 }, (_, i) => i), b: m.b }))); indice[nome] = partes; medidas[nome] = [lo, hi].map(v => v.map(x => +x.toFixed(2))); continue; }
  const d = fs.readFileSync(new URL(f, DIR)), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), bin = d.subarray(28 + n);
  const le = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = TIPO[a.componentType], k = N[a.type];
    const ini = (v.byteOffset || 0) + (a.byteOffset || 0), passo = v.byteStride || k * T.BYTES_PER_ELEMENT, r = new Float64Array(a.count * k);
    for (let q = 0; q < a.count; q++) { const t = new T(bin.buffer.slice(bin.byteOffset + ini + q * passo, bin.byteOffset + ini + q * passo + k * T.BYTES_PER_ELEMENT)); for (let c = 0; c < k; c++) r[q * k + c] = a.normalized ? t[c] / (2 ** (8 * T.BYTES_PER_ELEMENT) - 1) : t[c]; }
    return { r, k };
  };
  for (const no of j.nodes) {
    if (no.mesh == null) continue;
    const t = no.translation || [0, 0, 0], prims = j.meshes[no.mesh].primitives;
    guarda(no.name.split('.')[0], t.map(v => +v.toFixed(4)), prims.map(p => { const o = { p: le(p.attributes.POSITION).r, c: le(p.attributes.COLOR_0), i: le(p.indices).r, b: /brilho/.test(j.materials[p.material].name) }; return o; }));
  }
  indice[nome] = partes; medidas[nome] = [lo, hi].map(v => v.map(x => +x.toFixed(2)));
}
const buf = Buffer.concat(blocos);
fs.writeFileSync(new URL('../src/modelos-dados.js', import.meta.url), `// Gerado por tools/pack.mjs. Não editar à mão.\nexport const INDICE = ${JSON.stringify(indice)};\nexport const DADOS = '${buf.toString('base64')}';\n`);
console.log((buf.length / 1024 | 0) + ' KB'); for (const k in medidas) console.log(k, medidas[k].join('  '), indice[k].map(p => p.n).join());
