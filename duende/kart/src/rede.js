// Sala online: usa o recurso "room" do artifact. Cada aparelho simula o próprio kart e conta aos outros onde está;
// o mais antigo da sala é o anfitrião e cuida dos pilotos da IA. Tudo o que chega é conferido antes de usar.
import { aplica, ITENS, PILOTOS } from './corrida.js'; import { acha, giro, L, fator } from './pista.js';
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, r2 = v => Math.round(v * 100) / 100, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const codigo = () => Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz'[Math.random() * 23 | 0]).join('');
export async function abreSala(cod, pi, aoMudar, aoCair) {
  const room = await Promise.race([globalThis.claude?.use ? globalThis.claude.use('room') : null, new Promise(r => setTimeout(r, 12000, null))]); if (!room) throw new Error('sem-sala');
  const s = await room.join('kart-' + cod), t0 = Date.now(), eu = () => s.peers().find(p => p.sameTab)?.peer; let ev = [], ant = 0, cor = null, meu = { t: t0, pi };
  // quem chegou antes vem primeiro; empate se resolve pelo rótulo. Só quatro correm.
  const gente = () => s.peers().filter(p => p.kind === 'viewer' && num(p.presence.t, 1e12, 1e14)).sort((a, b) => a.presence.t - b.presence.t || (a.peer < b.peer ? -1 : 1)), piDe = p => int(p.presence.pi, 0, 3) ? p.presence.pi : 0;
  const lista = () => gente().slice(0, 4).map((p, i) => ({ peer: p.peer, pi: piDe(p), eu: p.sameTab, dono: i === 0 }));
  const fora = [s.onPeers(() => aoMudar(), e => aoCair(e.code))]; await s.presence(meu);
  return {
    cod, lista, eu, cheia: () => { const g = gente(); return g.length > 4 && g.findIndex(p => p.sameTab) > 3; }, anfitriao: () => !!gente()[0]?.sameTab,
    piloto(n) { s.presence({ pi: n }).catch(() => {}); },
    // o anfitrião monta a grade: pilotos repetidos trocam para o primeiro livre, e a IA completa quatro
    larga(nivel) { const us = new Set(), G = lista().map(p => { let k = p.pi; while (us.has(k)) k = (k + 1) % 4; us.add(k); return [p.peer, k]; }); for (let k = 0; G.length < 4; k++) if (!us.has(k)) { us.add(k); G.push([null, k]); } s.presence({ cor: { id: codigo() + (Date.now() % 1e6), nivel, g: G } }).catch(() => {}); },
    novaLargada() { const h = gente()[0], c = h?.presence.cor; if (!c || typeof c.id !== 'string' || c.id.length > 16 || c.id === cor || !Array.isArray(c.g) || c.g.length !== 4 || !c.g.every(q => Array.isArray(q) && (q[0] === null || typeof q[0] === 'string') && int(q[1], 0, 3)) || new Set(c.g.map(q => q[1])).size !== 4) return null; const m = eu(); if (!m) return null; const primeira = cor === null && h.sameTab === false && c.velha; cor = c.id; if (primeira || !c.g.some(q => q[0] === m)) return null; ev = []; return { id: c.id, nivel: int(c.nivel, 0, 2) ? c.nivel : 1, meu: m, grid: c.g.map(([p, q]) => ({ pi: q, dono: p, tipo: p === m ? 'humano' : p === null && h.sameTab ? 'ia' : 'remoto' })) }; },
    evento(u) { ev.push([u.id, u.tipo, u.n, u.alvo, r2(u.x), r2(u.y), r2(u.z), r2(u.dir)]); ev = ev.slice(-6); },
    envia(st, agora) { if (agora - ant < 45) return; ant = agora; s.presence({ c: cor, k: st.karts.filter(k => k.tipo !== 'remoto').map(k => [k.n, r2(k.x), r2(k.y), r2(k.z), r2(k.dir), r2(k.mdir), r2(k.v), r2(k.prog), (k.roda > 0) | (k.turbo > 0) << 1 | (k.escudo > 0) << 2 | k.ar << 3 | k.voo << 4, k.der, r2(k.fim), r2(k.e)]), ev }).catch(() => {}); },
    recebe(st, dt) {
      const G = gente(), vivos = new Set(G.map(p => p.peer)); for (const p of G) { if (p.sameTab || p.presence.c !== cor) continue; const dele = k => k.dono === p.peer || k.dono === null || !vivos.has(k.dono);
        if (Array.isArray(p.presence.k)) for (const q of p.presence.k.slice(0, 4)) { if (!Array.isArray(q) || !int(q[0], 0, 3) || !q.slice(1).every(v => num(v, -1e5, 1e5))) continue; const k = st.karts[q[0]]; if (k.tipo !== 'remoto' || !dele(k)) continue; if (k.marca !== p.updatedAt || k.de !== p.peer) { k.marca = p.updatedAt; k.de = p.peer; k.rx = q; k.idade = 0; } }
        if (Array.isArray(p.presence.ev)) for (const u of p.presence.ev.slice(0, 6)) if (Array.isArray(u) && typeof u[0] === 'string' && u[0].length < 60 && ITENS.includes(u[1]) && int(u[2], 0, 3) && int(u[3], -1, 3) && u.slice(4).every(v => num(v, -999, 999)) && dele(st.karts[u[2]]) && st.karts[u[2]].tipo === 'remoto') aplica(st, { id: u[0], tipo: u[1], n: u[2], alvo: u[3], x: u[4], y: u[5], z: u[6], dir: u[7] }); }
      for (const k of st.karts) { if (k.tipo !== 'remoto') continue; if (k.rx) { const [, x, y, z, dir, mdir, v, prog, f, der, fim, e] = k.rx; k.idade += dt; const a = Math.min(.35, k.idade) / fator(k.s), px = x + Math.sin(mdir) * v * a, pz = z + Math.cos(mdir) * v * a, q = Math.hypot(px - k.x, pz - k.z) > 9 ? 1 : 1 - Math.exp(-dt * 13); k.x += (px - k.x) * q; k.z += (pz - k.z) * q; k.y += (y - k.y) * q; k.dir = giro(k.dir + giro(dir - k.dir) * q); k.mdir = mdir; k.v = v; k.prog = prog + v * a; k.e = e; k.roda = f & 1 ? Math.max(.05, (k.roda || 1.15) - dt) : 0; k.turbo = f & 2 ? .3 : 0; k.escudo = f & 4 ? 3 : 0; k.ar = !!(f & 8); k.voo = !!(f & 16); k.der = Math.sign(der); k.carga = k.der ? k.carga + dt : 0; k.fim = Math.max(0, fim); const g = acha(k.x, k.z, k.i); k.i = g.i; k.s = g.s; k.lat = g.lat; }
        // quem saiu vira IA, guiada pelo anfitrião que ficou
        k.some = k.dono !== null && !vivos.has(k.dono) || k.dono === null && G[0]?.sameTab ? (k.some || 0) + dt : 0; if (k.some > 1.5 && G[0]?.sameTab) { k.tipo = 'ia'; k.roda = k.turbo = k.escudo = k.der = k.vl = 0; if (k.voo && !(Math.floor(k.prog / L) === st.voltas - 1)) k.voo = false; k.imune = 1; k.ia.t = 0; } }
    },
    sai() { fora.forEach(f => f()); s.leave().catch(() => {}); },
  };
}
