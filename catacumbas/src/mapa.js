// Masmorra gerada: salas ligadas por corredores numa grade. Sem desenho nem som.
export const T = 2, N = 64; // tamanho da célula em metros e lado da grade
const { floor, max, min, abs, hypot, sqrt } = Math;
export const cel = v => floor(v / T);
export const livre = (m, x, z) => { const i = cel(x), j = cel(z); return i >= 0 && j >= 0 && i < N && j < N && m.chao[j * N + i] === 1; };

export function geraMapa(rnd, prof = 1) {
  const chao = new Uint8Array(N * N), salas = [], ri = (a, b) => a + floor(rnd() * (b - a + 1)), quer = 8 + min(3, floor(prof / 2));
  const poe = (w, h) => { for (let t = 0; t < 300; t++) { const x = ri(2, N - w - 3), z = ri(2, N - h - 3); if (salas.every(s => x > s.x + s.w + 2 || s.x > x + w + 2 || z > s.z + s.h + 2 || s.z > z + h + 2)) { const s = { i: salas.length, x, z, w, h, ci: x + (w >> 1), cj: z + (h >> 1) }; s.cx = (s.ci + .5) * T; s.cz = (s.cj + .5) * T; salas.push(s); return s; } } };
  const chefe = poe(15, 15); while (salas.length < quer + 1 && poe(ri(7, 12), ri(7, 12)));
  for (const s of salas) for (let j = s.z; j < s.z + s.h; j++) for (let i = s.x; i < s.x + s.w; i++) chao[j * N + i] = 1;
  // corredores: árvore mínima. A sala do chefe só ganha uma porta
  const corr = new Uint8Array(N * N), liga = new Set([1]), arestas = [], d = (a, b) => abs(a.ci - b.ci) + abs(a.cj - b.cj);
  const cava = (a, b) => { arestas.push([a.i, b.i]); const p = (i, j) => { for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { chao[(j + v) * N + i + u] = 1; corr[(j + v) * N + i + u] = 1; } }; let i = a.ci, j = a.cj; const h = rnd() < .5; const X = () => { while (i !== b.ci) { p(i, j); i += Math.sign(b.ci - i); } }, Z = () => { while (j !== b.cj) { p(i, j); j += Math.sign(b.cj - j); } }; h ? (X(), Z()) : (Z(), X()); p(i, j); };
  while (liga.size < salas.length - 1) { let m = 1e9, q; for (const a of liga) for (const b of salas) if (b !== chefe && !liga.has(b.i) && d(salas[a], b) < m) { m = d(salas[a], b); q = [salas[a], b]; } cava(...q); liga.add(q[1].i); }
  const perto = salas.slice(1).sort((a, b) => d(a, chefe) - d(b, chefe))[0]; cava(perto, chefe);
  // começo: a sala mais distante do chefe pelos corredores
  const dist = { [chefe.i]: 0 }, fila = [chefe.i]; while (fila.length) { const a = fila.shift(); for (const [p, q] of arestas) for (const [u, v] of [[p, q], [q, p]]) if (u === a && !(v in dist)) { dist[v] = dist[a] + 1; fila.push(v); } }
  const inicio = salas.slice(1).sort((a, b) => dist[b.i] - dist[a.i])[0]; salas.forEach(s => { s.dist = dist[inicio.i] - dist[s.i]; });
  // colunas soltas, nunca em cima de um corredor
  for (const s of salas) { const px = (s.w >> 1) - 2, pz = (s.h >> 1) - 2; if (px < 2 || pz < 2 || s === inicio) continue; if (s !== chefe && rnd() < .3) continue; for (const u of [-px, px]) for (const v of [-pz, pz]) { const k = (s.cj + v) * N + s.ci + u; if (!corr[k]) chao[k] = 2; } }
  return { chao, salas, chefe, inicio, corr, perto };
}
export const salaDe = (m, x, z) => { const i = cel(x), j = cel(z); return m.salas.find(s => i >= s.x && i < s.x + s.w && j >= s.z && j < s.z + s.h); };
// Linha reta livre para um corpo de raio r?
export function visao(m, ax, az, bx, bz, r = 0) {
  const dx = bx - ax, dz = bz - az, d = hypot(dx, dz); if (d < .01) return true; const nx = -dz / d * r, nz = dx / d * r, n = Math.ceil(d / .4);
  for (let k = 0; k <= n; k++) { const x = ax + dx * k / n, z = az + dz * k / n; if (!livre(m, x + nx, z + nz) || r && !livre(m, x - nx, z - nz)) return false; } return true;
}
// Distância em passos até um ponto, para quem precisa contornar paredes
export function campo(m, x, z, alcance = 60) {
  const D = new Int16Array(N * N).fill(-1), k0 = cel(z) * N + cel(x); if (m.chao[k0] !== 1) return D; D[k0] = 0; let f = [k0]; for (let d = 1; d <= alcance && f.length; d++) { const g = []; for (const k of f) for (const q of [k - 1, k + 1, k - N, k + N]) if (m.chao[q] === 1 && D[q] < 0) { D[q] = d; g.push(q); } f = g; } return D;
}
export function desce(m, D, x, z) { // direção para o vizinho mais perto do alvo, sem cortar quina
  const i = cel(x), j = cel(z), k = j * N + i; let b = D[k] < 0 ? 1e9 : D[k], q = null; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = D[(j + v) * N + i + u]; if (n < 0 || n >= b || u && v && (m.chao[j * N + i + u] !== 1 || m.chao[(j + v) * N + i] !== 1)) continue; b = n; q = [u, v]; }
  if (!q) return [0, 0]; const dx = (i + q[0] + .5) * T - x, dz = (j + q[1] + .5) * T - z, h = hypot(dx, dz) || 1; return [dx / h, dz / h];
}
export function colide(m, o, r) { // empurra o círculo para fora das paredes
  const i0 = cel(o.x - r), i1 = cel(o.x + r), j0 = cel(o.z - r), j1 = cel(o.z + r); let bateu = false;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (m.chao[j * N + i] === 1) continue; const px = max(i * T, min(o.x, (i + 1) * T)), pz = max(j * T, min(o.z, (j + 1) * T)), dx = o.x - px, dz = o.z - pz, d = dx * dx + dz * dz; if (d >= r * r) continue; bateu = true;
    if (d > 1e-8) { const h = sqrt(d); o.x = px + dx / h * r; o.z = pz + dz / h * r; } else { const E = [[o.x - i * T, -1, 0], [(i + 1) * T - o.x, 1, 0], [o.z - j * T, 0, -1], [(j + 1) * T - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; o.x += E[1] * (E[0] + r); o.z += E[2] * (E[0] + r); } }
  return bateu;
}
