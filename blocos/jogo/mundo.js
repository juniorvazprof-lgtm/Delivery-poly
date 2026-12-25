// O mundo de blocos: dados, geração do vale, luz e malha. Sem nada de tela, para dar para testar no Node.
export const N = 48, H = 16, CH = 8, NC = N / CH;

export const B = {
  ar: 0, grama: 1, terra: 2, pedra: 3, tabua: 4, tronco: 5, folha: 6, minerio: 7, telha: 8, janela: 9,
  areia: 10, paralelo: 11, lavrada: 12, base: 13, agua: 14,
  capim: 20, margarida: 21, amarela: 22, roxa: 23, papoula: 24, cenoura: 25,
  tocha: 30, cerca: 31, trilho: 32,
};
// lados: [topo, lado, fundo]; dura: segundos para quebrar; da: o que rende
export const INFO = {
  1: { t: ['grama', 'gramaLado', 'terra'], dura: .3, da: ['terra', 1], cor: '#7fb238' },
  2: { t: ['terra', 'terra', 'terra'], dura: .3, da: ['terra', 1], cor: '#8a5a34' },
  3: { t: ['pedra', 'pedra', 'pedra'], dura: .5, da: ['pedra', 1], cor: '#85868c' },
  4: { t: ['tabua', 'tabua', 'tabua'], dura: .35, da: ['tabua', 1], cor: '#b5753b' },
  5: { t: ['anel', 'casca', 'anel'], dura: .4, da: ['tronco', 1], cor: '#6d4526' },
  6: { t: ['folha', 'folha', 'folha'], dura: .15, da: ['tabua', 1], cor: '#4e9a2b' },
  7: { t: ['minerio', 'minerio', 'minerio'], dura: .65, da: ['tocha', 2], cor: '#e8803c' },
  8: { t: ['telha', 'telha', 'telha'], dura: .4, da: ['telha', 1], cor: '#b5432c' },
  9: { t: ['tabua', 'janela', 'tabua'], dura: .25, da: ['janela', 1], cor: '#ffd36a' },
  10: { t: ['areia', 'areia', 'areia'], dura: .3, da: ['terra', 1], cor: '#cdb878' },
  11: { t: ['paralelo', 'paralelo', 'paralelo'], dura: .5, da: ['pedra', 1], cor: '#77787e' },
  12: { t: ['lavrada', 'terra', 'terra'], dura: .3, da: ['terra', 1], cor: '#5d3a20' },
  13: { t: ['base', 'base', 'base'], dura: 0, da: null, cor: '#3c3c44' },
  14: { cor: '#2f8fb8' },
  20: { planta: 'capim', dura: .05 }, 21: { planta: 'margarida', dura: .05 }, 22: { planta: 'amarela', dura: .05 },
  23: { planta: 'roxa', dura: .05 }, 24: { planta: 'papoula', dura: .05 }, 25: { planta: 'cenoura', dura: .05 },
  30: { dura: .05, da: ['tocha', 1] }, 31: { dura: .25, da: ['cerca', 1], cor: '#a56a35' }, 32: { dura: .2 },
};
export const TILES = ['grama', 'gramaLado', 'terra', 'pedra', 'tabua', 'anel', 'casca', 'folha', 'minerio', 'telha', 'janela', 'areia',
  'paralelo', 'lavrada', 'base', 'capim', 'margarida', 'amarela', 'roxa', 'papoula', 'cenoura', 'tocha', 'trilho', 'chama'];

export const cubo = b => b > 0 && b < 14;            // bloco inteiro
export const solido = b => cubo(b) || b === 31;       // segura o corpo
export const opaco = b => cubo(b) && b !== 6;         // tapa a luz
export const miudo = b => b >= 20 && b !== 31;        // planta, tocha, trilho
export const trocavel = b => b === 0 || b === 14 || (b >= 20 && b <= 25);  // dá para pôr um bloco no lugar

const LADOS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
// cantos de cada face, no sentido anti-horário visto de fora; u,v da textura
const FACES = [
  { n: [1, 0, 0], q: [[1, 0, 1, 0, 0], [1, 0, 0, 1, 0], [1, 1, 0, 1, 1], [1, 1, 1, 0, 1]] },
  { n: [-1, 0, 0], q: [[0, 0, 0, 0, 0], [0, 0, 1, 1, 0], [0, 1, 1, 1, 1], [0, 1, 0, 0, 1]] },
  { n: [0, 1, 0], q: [[0, 1, 1, 0, 0], [1, 1, 1, 1, 0], [1, 1, 0, 1, 1], [0, 1, 0, 0, 1]] },
  { n: [0, -1, 0], q: [[0, 0, 0, 0, 0], [1, 0, 0, 1, 0], [1, 0, 1, 1, 1], [0, 0, 1, 0, 1]] },
  { n: [0, 0, 1], q: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [1, 1, 1, 1, 1], [0, 1, 1, 0, 1]] },
  { n: [0, 0, -1], q: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [0, 1, 0, 1, 1], [1, 1, 0, 0, 1]] },
];
const AOS = [.52, .7, .86, 1];

export function sorteio(s) {
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const uvDe = nome => { const i = TILES.indexOf(nome); return [(i % 8) / 8, 1 - (Math.floor(i / 8) + 1) / 8]; };

export class Mundo {
  constructor() {
    this.b = new Uint8Array(N * N * H);
    this.ceu = new Uint8Array(N * N * H);
    this.fogo = new Uint8Array(N * N * H);
    this.fila = new Int32Array(N * N * H * 4);
    this.corte = null;                 // {x,z,r,y}: esconde o teto quando o herói está debaixo dele
    gera(this);
    this.original = this.b.slice();
    this.luz();
  }
  i(x, y, z) { return (y * N + z) * N + x; }
  dentro(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < N && y < H && z < N; }
  em(x, y, z) { return this.dentro(x, y, z) ? this.b[this.i(x, y, z)] : 0; }
  some(x, y, z) { const c = this.corte; return c && y >= c.y && Math.abs(x - c.x) <= c.r && Math.abs(z - c.z) <= c.r; }
  ve(x, y, z) { return this.some(x, y, z) ? 0 : this.em(x, y, z); }
  bate(x, y, z) { return x < 0 || z < 0 || x >= N || z >= N || y < 0 ? true : y < H && solido(this.b[this.i(x, y, z)]); }

  // Muda um bloco e devolve tudo o que mudou junto: [i, antes, depois]
  muda(x, y, z, b) {
    const L = [], poe = (x, y, z, b) => { const i = this.i(x, y, z); if (this.b[i] !== b) { L.push([i, this.b[i], b]); this.b[i] = b; } };
    poe(x, y, z, b);
    if (b === 0) {
      // a água vizinha escorre para o buraco
      const visita = (x, y, z, n) => {
        if (!this.dentro(x, y, z) || this.em(x, y, z) !== 0 || n > 40) return;
        const cima = this.em(x, y + 1, z) === 14, lado = LADOS.some(([a, c, d]) => c === 0 && this.em(x + a, y, z + d) === 14);
        if (!cima && !(lado && solido(this.em(x, y - 1, z)) || lado && this.em(x, y - 1, z) === 14 || lado && y <= 3)) return;
        poe(x, y, z, 14);
        for (const [a, c, d] of LADOS) if (c <= 0) visita(x + a, y + c, z + d, n + 1);
      };
      if (y <= 3) visita(x, y, z, 0);
    }
    if (!cubo(this.em(x, y, z)))
      for (const [a, c, d] of LADOS) {
        const X = x + a, Y = y + c, Z = z + d, o = this.em(X, Y, Z);
        if (miudo(o) && !this.apoio(X, Y, Z, o)) poe(X, Y, Z, 0);
      }
    return L;
  }
  apoio(x, y, z, b) {
    if (cubo(this.em(x, y - 1, z))) return true;
    return b === B.tocha && LADOS.some(([a, c, d]) => c === 0 && cubo(this.em(x + a, y, z + d)));
  }

  luz() {
    const { ceu, fogo, b, fila } = this, A = N * N;
    ceu.fill(0); fogo.fill(0);
    let f = 0;
    for (let c = 0; c < A; c++)
      for (let y = H - 1; y >= 0; y--) { const i = y * A + c; if (opaco(b[i])) break; ceu[i] = 15; fila[f++] = i; }
    const espalha = (m, f) => {
      for (let k = 0; k < f; k++) {
        const i = fila[k], v = m[i] - 1; if (v <= 0) continue;
        const x = i % N, z = ((i / N) | 0) % N, y = (i / A) | 0;
        const vai = j => { if (m[j] < v && !opaco(b[j]) && f < fila.length) { m[j] = v; fila[f++] = j; } };
        if (x > 0) vai(i - 1); if (x < N - 1) vai(i + 1); if (z > 0) vai(i - N); if (z < N - 1) vai(i + N);
        if (y > 0) vai(i - A); if (y < H - 1) vai(i + A);
      }
    };
    espalha(ceu, f);
    f = 0;
    for (let i = 0; i < b.length; i++) if (b[i] === B.tocha) { fogo[i] = 12; fila[f++] = i; }
    espalha(fogo, f);
  }

  // Malha de um pedaço do mundo: { chao, agua, queda }
  malha(cx, cz) {
    const novo = () => ({ p: [], n: [], u: [], c: [], l: [], i: [] });
    const chao = novo(), agua = novo(), queda = novo();
    const ve = (x, y, z) => this.ve(x, y, z);
    const quad = (m, P, n, U, C, L, vira) => {
      const k = m.p.length / 3;
      for (let j = 0; j < 4; j++) { m.p.push(...P[j]); m.n.push(...n); m.u.push(...U[j]); m.c.push(C[j], C[j], C[j]); m.l.push(L[j]); }
      vira ? m.i.push(k + 1, k + 2, k + 3, k + 1, k + 3, k) : m.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const E = .5 / 128;
    const uvs = (nome, a = 0, b = 0, c = 1, d = 1) => { const [u, v] = uvDe(nome), s = 1 / 8; return [[u + a * s + E, v + b * s + E], [u + c * s - E, v + b * s + E], [u + c * s - E, v + d * s - E], [u + a * s + E, v + d * s - E]]; };
    const claro = v => .34 + .66 * Math.pow(v / 15, 1.3);
    const ponto = (x, y, z) => { const i = this.i(x, y, z); return [claro(this.ceu[i]), this.fogo[i] / 12]; };
    // caixinha (cerca, tocha): medidas em blocos
    const caixa = (x, y, z, a, b, nome, C, L, corta = 1, incl = [0, 0]) => {
      for (const f of FACES) {
        const P = f.q.map(q => { const h = q[1] ? b[1] : a[1]; return [x + (q[0] ? b[0] : a[0]) + incl[0] * h, y + h, z + (q[2] ? b[2] : a[2]) + incl[1] * h]; });
        quad(chao, P, f.n, uvs(nome, 0, 0, corta, 1), [C, C, C, C], [L, L, L, L]);
      }
    };
    for (let y = 0; y < H; y++) for (let z = cz * CH; z < (cz + 1) * CH; z++) for (let x = cx * CH; x < (cx + 1) * CH; x++) {
      const b = ve(x, y, z);
      if (!b) continue;
      if (b === 14) {
        const cheio = ve(x, y + 1, z) === 14, t = cheio ? 1 : .8, [C, L] = ponto(x, y, z);
        for (const f of FACES) {
          if (f.n[1] < 0) continue;
          const o = ve(x + f.n[0], y + f.n[1], z + f.n[2]);
          if (o === 14 || cubo(o)) continue;
          const P = f.q.map(q => [x + q[0], y + q[1] * t, z + q[2]]);
          const topo = f.n[1] > 0;
          quad(topo ? agua : queda, P, f.n, P.map(p => topo ? [p[0] / 4, p[2] / 4] : [(p[0] + p[2]) / 2, p[1] / 4]), [C, C, C, C], [L, L, L, L]);
        }
        continue;
      }
      if (cubo(b)) {
        const T = INFO[b].t;
        for (const f of FACES) {
          const [nx, ny, nz] = f.n, ox = x + nx, oy = y + ny, oz = z + nz;
          if (oy < 0) continue;
          const o = ve(ox, oy, oz);
          if (cubo(o) && !(o === 6 && b !== 6)) continue;
          const C = [], L = [];
          for (const q of f.q) {
            // os dois vizinhos do canto e a diagonal: sombra de contato e luz suave
            const d = [q[0] * 2 - 1, q[1] * 2 - 1, q[2] * 2 - 1];
            const e = nx ? [0, d[1], 0] : [d[0], 0, 0], g = nz ? [0, d[1], 0] : [0, 0, d[2]];
            let s = 0, ce = 0, fo = 0, k = 0;
            const olha = (X, Y, Z) => {
              const v = ve(X, Y, Z);
              if (cubo(v)) return 1;
              if (this.dentro(X, Y, Z)) { const i = this.i(X, Y, Z); ce += this.ceu[i]; fo += this.fogo[i]; } else ce += 15;
              k++; return 0;
            };
            olha(ox, oy, oz);
            const s1 = olha(ox + e[0], oy + e[1], oz + e[2]), s2 = olha(ox + g[0], oy + g[1], oz + g[2]);
            const s3 = olha(ox + e[0] + g[0], oy + e[1] + g[1], oz + e[2] + g[2]);
            s = s1 && s2 ? 0 : 3 - s1 - s2 - s3;
            C.push(AOS[s] * claro(ce / Math.max(1, k))); L.push(b === 9 && !ny ? 1.1 : fo / Math.max(1, k) / 12);
          }
          const vira = C[0] + C[2] < C[1] + C[3];
          quad(chao, f.q.map(q => [x + q[0], y + q[1], z + q[2]]), f.n, uvs(T[ny > 0 ? 0 : ny < 0 ? 2 : 1]), C, L, vira);
        }
        continue;
      }
      const [C, L] = ponto(x, y, z);
      if (INFO[b].planta) {
        const r = ((x * 73 + z * 151) % 7) / 7 * .16 - .08, a = .1;
        for (const [x0, z0, x1, z1] of [[a, a, 1 - a, 1 - a], [1 - a, a, a, 1 - a]]) {
          const P = [[x + x0 + r, y, z + z0 - r], [x + x1 + r, y, z + z1 - r], [x + x1 + r, y + .95, z + z1 - r], [x + x0 + r, y + .95, z + z0 - r]], U = uvs(INFO[b].planta);
          quad(chao, P, [0, 1, 0], U, [C * .8, C * .8, C, C], [L, L, L, L]);
          quad(chao, [P[1], P[0], P[3], P[2]], [0, 1, 0], [U[1], U[0], U[3], U[2]], [C * .8, C * .8, C, C], [L, L, L, L]);
        }
      } else if (b === 30) {
        let i = [0, 0], dx = 0, dz = 0;
        if (!cubo(this.em(x, y - 1, z))) for (const [a, c, d] of LADOS) if (!c && cubo(this.em(x + a, y, z + d))) { i = [-a * .35, -d * .35]; dx = a * .4; dz = d * .4; break; }
        caixa(x + dx, y + (dx || dz ? .2 : 0), z + dz, [.43, 0, .43], [.57, .55, .57], 'casca', C, .5, .5, i);
        caixa(x + dx, y + (dx || dz ? .2 : 0), z + dz, [.4, .55, .4], [.6, .78, .6], 'chama', 1, 1.6, 1, i);
      } else if (b === 31) {
        caixa(x, y, z, [.36, 0, .36], [.64, 1, .64], 'tabua', C, L, .3);
        for (const [a, d] of [[1, 0], [0, 1]]) if (ve(x + a, y, z + d) === 31)
          for (const h of [.3, .66]) a ? caixa(x, y, z, [.64, h, .43], [1.36, h + .16, .57], 'tabua', C, L) : caixa(x, y, z, [.43, h, .64], [.57, h + .16, 1.36], 'tabua', C, L);
      } else if (b === 32) {
        quad(chao, [[x, y + .04, z + 1], [x + 1, y + .04, z + 1], [x + 1, y + .04, z], [x, y + .04, z]], [0, 1, 0], uvs('trilho'), [C, C, C, C], [L, L, L, L]);
      }
    }
    return { chao, agua, queda };
  }

  // Chão que fica debaixo das paredes, na altura y: só aparece quando a parede está semi-transparente
  chaoSob(cx, cz, y, r) {
    const m = { p: [], n: [], u: [], c: [], l: [], i: [] };
    for (let z = Math.max(0, cz - r); z <= Math.min(N - 1, cz + r); z++) for (let x = Math.max(0, cx - r); x <= Math.min(N - 1, cx + r); x++) {
      const b = this.ve(x, y - 1, z);
      if (!cubo(b) || !cubo(this.ve(x, y, z))) continue;
      const [u, v] = uvDe(INFO[b].t[0]), k = m.p.length / 3, e = .004, s = .125 - e;
      m.p.push(x, y, z + 1, x + 1, y, z + 1, x + 1, y, z, x, y, z); m.u.push(u + e, v + e, u + s, v + e, u + s, v + s, u + e, v + s);
      for (let j = 0; j < 4; j++) { m.n.push(0, 1, 0); m.c.push(.8, .8, .8); m.l.push(0); }
      m.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    return m;
  }

  // Anda pelos blocos ao longo de um raio. passa(x,y,z,b,face) para cada casa vazia; devolve o que bateu.
  raio(o, d, passa, miudos = false) {
    let t0 = 0, t1 = 400;
    const lim = [N, H, N];
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < 0 || o[a] > lim[a]) return null; continue; }
      let p = (0 - o[a]) / d[a], q = (lim[a] - o[a]) / d[a]; if (p > q) [p, q] = [q, p];
      t0 = Math.max(t0, p); t1 = Math.min(t1, q);
    }
    if (t0 >= t1) return null;
    t0 += 1e-4;
    const c = [0, 1, 2].map(a => Math.min(lim[a] - 1, Math.max(0, Math.floor(o[a] + d[a] * t0))));
    const s = d.map(v => v > 0 ? 1 : -1), dt = d.map(v => Math.abs(1 / v));
    const t = [0, 1, 2].map(a => (c[a] + (s[a] > 0 ? 1 : 0) - o[a]) / d[a]);
    let face = null;
    for (let k = 0; k < 160; k++) {
      const b = this.ve(c[0], c[1], c[2]);
      let bate = (cubo(b) || b === 31) && !(b === 6 && this.fura && this.fura(c[0], c[1], c[2]));
      if (!bate && miudos && miudo(b)) {
        // plantas e tochas: só conta se o raio passa perto do meio
        const m = [c[0] + .5, c[1] + .4, c[2] + .5], w = m.map((v, a) => v - o[a]), e = w[0] * d[0] + w[1] * d[1] + w[2] * d[2];
        bate = Math.hypot(...w.map((v, a) => v - d[a] * e)) < .4;
      }
      if (bate) return { x: c[0], y: c[1], z: c[2], b, face };
      passa && passa(c[0], c[1], c[2], b, face);
      const a = t[0] < t[1] ? (t[0] < t[2] ? 0 : 2) : (t[1] < t[2] ? 1 : 2);
      c[a] += s[a]; t[a] += dt[a]; face = [0, 0, 0]; face[a] = -s[a];
      if (c[a] < 0 || c[a] >= lim[a]) return null;
    }
    return null;
  }
}

// ---------- o vale ----------
function gera(m) {
  const r = sorteio(7), { b } = m;
  const poe = (x, y, z, v) => { if (m.dentro(x, y, z)) b[m.i(x, y, z)] = v; };
  const alt = new Int8Array(N * N), A = (x, z) => alt[z * N + x];
  const rio = x => 24 + (x > 18 && x < 30 ? 0 : Math.round(1.6 * Math.sin((x - 24) * .23)));
  const plano = (x, z) => (x > 15 && x < 36 && z > 5 && z < 17) || (x > 19 && x < 30 && z > 16 && z < 40);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    let h = 5;
    const onda = Math.sin(x * .31 + 1) + Math.cos(z * .27) + Math.sin((x + z) * .19);
    if (!plano(x, z)) { if (onda > 1.1) h++; if (onda > 1.9) h++; }
    // serra ao fundo, à esquerda
    if (x < 9) h = Math.max(h, 9 - Math.max(0, x - 7) * 2 - (z > 34 ? 2 : 0));
    if (z < 4 && x > 8) h = Math.max(h, 7 - (z > 1 ? 1 : 0));
    // o morro da mina
    if (x >= 9 && x <= 22 && z >= 31 && z <= 42) h = Math.max(h, 9 - Math.max(0, 33 - z) - Math.max(0, z - 40) - Math.max(0, 11 - x));
    const dr = z - rio(x), leito = dr >= -3 && dr <= 2, cima = x < 7;
    if (leito && !cima) h = 3;
    if (leito && cima) h = 8;
    alt[z * N + x] = h;
    for (let y = 0; y < h; y++) poe(x, y, z, y === 0 ? B.base : y < h - 2 || y < 3 ? B.pedra : y < h - 1 ? B.terra : B.grama);
    if (leito) {
      poe(x, h - 1, z, r() < .3 ? B.pedra : B.areia);
      if (cima) poe(x, 8, z, B.agua); else { poe(x, 3, z, B.agua); if (x === 7) for (let y = 4; y <= 8; y++) poe(x, y, z, B.agua); }
    }
  }
  // pedras no rio
  for (const [x, z] of [[11, 24], [13, 22], [15, 25], [18, 23], [30, 24], [32, 26], [35, 25], [37, 23], [41, 24]]) if (m.em(x, 3, z) === B.agua) poe(x, 3, z, B.paralelo);
  // ponte
  for (let x = 22; x <= 26; x++) for (let z = 20; z <= 27; z++) poe(x, 4, z, B.tabua);
  for (const x of [21, 27]) for (const z of [20, 27]) for (let y = 3; y <= 5; y++) poe(x, y, z, B.tronco);
  // casa
  for (let x = 19; x <= 25; x++) for (let z = 8; z <= 13; z++) {
    const canto = (x === 19 || x === 25) && (z === 8 || z === 13), parede = x === 19 || x === 25 || z === 8 || z === 13;
    poe(x, 4, z, B.tabua);
    for (let y = 5; y <= 7; y++) poe(x, y, z, canto ? B.tronco : parede ? B.tabua : B.ar);
  }
  for (let i = 0; i < 5; i++) for (let z = 7; z <= 14; z++) {
    poe(18 + i, 8 + i, z, B.telha); poe(26 - i, 8 + i, z, B.telha);
    if (z === 8 || z === 13) for (let x = 19 + i; x <= 25 - i; x++) poe(x, 8 + i, z, B.tabua);
  }
  poe(22, 5, 13, 0); poe(22, 6, 13, 0);
  for (const [x, y, z] of [[20, 6, 13], [24, 6, 13], [25, 6, 10], [25, 6, 11], [22, 9, 13]]) poe(x, y, z, B.janela);
  for (let y = 9; y <= 13; y++) poe(24, y, 9, B.paralelo);
  poe(23, 6, 14, B.tocha); poe(20, 6, 9, B.tocha);
  poe(22, 4, 14, B.paralelo); poe(22, 4, 15, B.paralelo);
  // horta e lenha
  for (let x = 28; x <= 33; x++) for (let z = 9; z <= 13; z++) {
    if (x === 28 || x === 33 || z === 9 || z === 13) { if (!(x === 30 && z === 13)) poe(x, 5, z, B.cerca); }
    else { poe(x, 4, z, B.lavrada); poe(x, 5, z, B.cenoura); }
  }
  for (const [x, y, z] of [[16, 5, 13], [16, 5, 14], [16, 6, 13], [17, 5, 13]]) poe(x, y, z, B.tronco);
  // mina: boca virada para a direita, com trilho e brasa na parede
  for (let x = 13; x <= 22; x++) for (const z of [35, 36, 37]) { for (const y of [5, 6, 7]) poe(x, y, z, 0); poe(x, 4, z, B.pedra); }
  for (let x = 11; x <= 14; x++) for (let z = 34; z <= 39; z++) for (const y of [5, 6, 7]) poe(x, y, z, 0);
  for (let x = 23; x <= 26; x++) for (let z = 34; z <= 38; z++) if (r() < .6) poe(x, 4, z, B.pedra);
  for (let z = 32; z <= 41; z++) for (let y = 5; y < 9; y++) if (m.em(22, y, z) && m.em(22, y, z) !== B.ar) poe(22, y, z, r() < .4 ? B.paralelo : B.pedra);
  for (const z of [34, 38]) for (let y = 5; y <= 7; y++) poe(22, y, z, B.tronco);
  for (let z = 34; z <= 38; z++) poe(22, 8, z, B.tabua);
  for (let x = 13; x <= 26; x++) poe(x, 5, 36, B.trilho);
  for (const [x, y, z] of [[22, 5, 39], [22, 6, 39], [22, 6, 40], [22, 7, 40], [10, 5, 36], [10, 6, 37], [12, 5, 40], [13, 6, 40], [12, 6, 33], [17, 5, 38], [16, 6, 34], [10, 6, 35]]) poe(x, y, z, B.minerio);
  poe(23, 6, 33, B.tocha); poe(14, 6, 34, B.tocha); poe(18, 6, 35, B.tocha);
  // árvores
  const livre = (x, z) => { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (!m.dentro(x + i, 0, z + j) || (plano(x + i, z + j) && !(x > 33)) || (x > 18 && x < 38 && z > 16 && z < 40) || (x > 8 && x < 24 && z > 29 && z < 44) || m.em(x + i, 3, z + j) === B.agua) return false; return m.em(x, A(x, z) - 1, z) === B.grama; };
  const pes = [];
  const arvore = (x, z) => {
    const h = A(x, z), t = h + 3; pes.push([x, z]);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let y = 0; y < 4; y++) {
      const d = Math.max(Math.abs(i), Math.abs(j)), s = Math.abs(i) + Math.abs(j);
      if ((y === 1 && s < 4 && d <= 2 && s !== 0 && (d < 2 || s === 2)) || (y === 0 && d <= 1) || (y === 2 && d <= 1) || (y === 3 && s <= 0)) if (!m.em(x + i, t - 1 + y, z + j)) poe(x + i, t - 1 + y, z + j, B.folha);
    }
    for (let y = h; y < t; y++) poe(x, y, z, B.tronco);
    poe(x, h - 1, z, B.terra);
  };
  for (const [x, z] of [[17, 18], [15, 28], [36, 18], [37, 9]]) if (m.em(x, A(x, z) - 1, z) === B.grama) arvore(x, z);
  for (let k = 0; k < 500 && pes.length < 26; k++) {
    const x = 2 + (r() * (N - 4) | 0), z = 2 + (r() * (N - 4) | 0);
    if (livre(x, z) && pes.every(p => Math.hypot(p[0] - x, p[1] - z) > 4.6)) arvore(x, z);
  }
  // flores em moitas
  for (let k = 0; k < 95; k++) {
    const x = r() * N | 0, z = r() * N | 0, f = [B.margarida, B.amarela, B.roxa, B.papoula, B.capim, B.capim][r() * 6 | 0];
    for (let q = 0; q < 4; q++) {
      const X = x + (r() * 3 | 0) - 1, Z = z + (r() * 3 | 0) - 1; if (!m.dentro(X, 0, Z)) continue;
      const y = A(X, Z);
      if (m.em(X, y - 1, Z) === B.grama && m.em(X, y, Z) === 0) poe(X, y, Z, r() < .3 ? B.capim : f);
    }
  }
}
