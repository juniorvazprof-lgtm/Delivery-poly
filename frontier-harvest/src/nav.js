// Grade de navegação em cache: 1 m por célula, com raio de folga por tipo de agente.
export const N = 192, H = N / 2;
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1], W = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];
export const cellOf = (x, z) => Math.max(0, Math.min(N - 1, Math.floor(x + H))) + N * Math.max(0, Math.min(N - 1, Math.floor(z + H)));
export const cx = i => (i % N) - H + .5, cz = i => Math.floor(i / N) - H + .5;

export const GATE = 2.4; // meia largura da comporta oeste
export function buildGrid(boxes, circles, r, R, out = R) {
  const g = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const x = cx(i), z = cz(i);
    const d = Math.hypot(x, z); if (d > out - r || (Math.abs(d - R) < .5 + r && !(x < 0 && Math.abs(z) < GATE - r))) { g[i] = 1; continue; }
    for (const b of boxes) {
      const dx = Math.max(0, Math.abs(x - b.x) - b.hw), dz = Math.max(0, Math.abs(z - b.z) - b.hd);
      if (dx * dx + dz * dz < r * r) { g[i] = 1; break; }
    }
    if (!g[i]) for (const c of circles) if (Math.hypot(x - c.x, z - c.z) < c.r + r) { g[i] = 1; break; }
  }
  return g;
}

// Dijkstra com fila por baldes (custos pequenos): devolve distância e pai de cada célula.
export function flood(g, x, z, stopAt = -1, out) {
  const dist = out?.dist || new Float32Array(N * N), par = out?.par || new Int32Array(N * N);
  dist.fill(Infinity); par.fill(-1);
  let s = cellOf(x, z);
  if (g[s]) s = nearestFree(g, x, z);
  const b = [[s]]; dist[s] = 0;
  for (let k = 0; k < b.length; k++) {
    const q = b[k]; if (!q) continue;
    for (let j = 0; j < q.length; j++) {
      const i = q[j], d = dist[i]; if (Math.floor(d * 2) < k) continue;
      if (i === stopAt) return { dist, par };
      const ix = i % N, iz = (i / N) | 0;
      for (let n = 0; n < 8; n++) {
        const nx = ix + DX[n], nz = iz + DZ[n]; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const o = nx + nz * N; if (g[o]) continue;
        if (n > 3 && (g[ix + DX[n] + iz * N] || g[ix + nz * N])) continue;
        const nd = d + W[n];
        if (nd < dist[o] - 1e-4) { dist[o] = nd; par[o] = i; const kk = Math.floor(nd * 2); (b[kk] ||= []).push(o); }
      }
    }
  }
  return { dist, par };
}
export function nearestFree(g, x, z, ok) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < N * N; i++) { if (g[i] || (ok && !ok(i))) continue; const d = (cx(i) - x) ** 2 + (cz(i) - z) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
export function clear(g, x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .35);
  for (let i = 0; i <= n; i++) if (g[cellOf(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)]) return false;
  return true;
}
// Uma busca limitada; destino inválido vira o ponto alcançável mais próximo.
export function findPath(g, x0, z0, x1, z1) {
  let t = cellOf(x1, z1), exact = !g[t];
  const f = flood(g, x0, z0, exact ? t : -1);
  if (f.dist[t] === Infinity) { exact = false; t = nearestFree(g, x1, z1, i => f.dist[i] < Infinity); }
  if (t < 0) return [];
  const raw = []; for (let i = t; i >= 0; i = f.par[i]) raw.push({ x: cx(i), z: cz(i) });
  raw.reverse(); if (exact) raw.push({ x: x1, z: z1 });
  const out = []; let a = { x: x0, z: z0 }, k = 0;
  while (k < raw.length) {
    let far = k; for (let j = raw.length - 1; j > k; j--) if (clear(g, a.x, a.z, raw[j].x, raw[j].z)) { far = j; break; }
    a = raw[far]; out.push(a); k = far + 1;
  }
  return out;
}
export function flowDir(f, g, x, z) {
  const i = cellOf(x, z), ix = i % N, iz = (i / N) | 0; let b = f.dist[i], bi = -1;
  for (let n = 0; n < 8; n++) {
    const nx = ix + DX[n], nz = iz + DZ[n]; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
    const o = nx + nz * N; if (g[o] || (n > 3 && (g[nx + iz * N] || g[ix + nz * N]))) continue;
    if (f.dist[o] < b) { b = f.dist[o]; bi = o; }
  }
  if (bi < 0) return null;
  const dx = cx(bi) - x, dz = cz(bi) - z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l };
}
