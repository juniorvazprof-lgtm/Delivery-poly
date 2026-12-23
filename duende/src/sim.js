// Regras do jogo, sem nada de tela. x = direita, y = cima, s = para a frente.
export const CFG = {
  vel: 7.2, grav: 26, pulo: 10.6, pulo2: 9.8, corte: 5, coiote: .12, folga: .14,
  golpe: .32, espera: .4, alcance: 2.15, imune: 1.4, coracoes: 3, coracoesFacil: 6,
};
const { sin, cos, abs, hypot, max, min, atan2, PI } = Math;
const lim = (v, a, b) => max(a, min(b, v));
const giro = (a, b) => atan2(sin(b - a), cos(b - a));

export const FICHAS = {
  biscoito: { hp: 1, r: .45, h: 1.2 }, carvoeiro: { hp: 1, r: .4, h: 1.3 }, rato: { hp: 2, r: .45, h: 1.35 },
  artilheiro: { hp: 2, r: .5, h: 1.55 }, corvo: { hp: 1, r: .6, h: .8 }, maldito: { hp: 2, r: .5, h: 1 },
  guardiao: { hp: 2, r: .55, h: 1.7 }, feiticeira: { hp: 2, r: .5, h: 1.85 },
  golem: { hp: 9, r: 1.25, h: 3, nome: 'Golem Sineiro', esc: 1.45, golpes: ['onda', 'investida', 'onda'], calma: 1.5 },
  quebra_nozes: { hp: 9, r: 1.05, h: 3.3, nome: 'General Quebra-Nozes', esc: 1.4, golpes: ['tiros', 'investida', 'onda', 'chama'], calma: 1.3 },
  cervo: { hp: 12, r: 1.25, h: 3, nome: 'Cervo Sombrio', esc: 1.15, golpes: ['investida', 'chuva', 'investida', 'onda'], calma: 1.1 },
  krampus: { hp: 15, r: 1.15, h: 3.5, nome: 'Krampus', esc: 1.45, golpes: ['chuva', 'onda', 'chama', 'investida', 'tiros'], calma: 1 },
};
export const CHEFES = ['golem', 'quebra_nozes', 'cervo', 'krampus'];

// ---------- plataformas ----------
export function posPl(p, t) {
  const o = { x: p.x, y: p.y, s: p.s };
  if (p.mv) o[p.mv.e] += p.mv.a * sin(t * p.mv.v + (p.mv.f || 0));
  return o;
}
export const CAI = 1, VOLTA = 3.8;
export function some(st, M, i) { // 0 = firme; 1 = fora de jogo
  const p = M.pl[i];
  if (p.cai) { const q = st.cai[i]; if (q != null && st.t - q > CAI && st.t - q < VOLTA) return 1; }
  if (p.pisca && (st.t / p.pisca[0] + p.pisca[1]) % 1 > .62) return 1;
  return 0;
}
export const alturaPrensa = (h, t) => { // 0 = no chão, 1 = no alto
  const f = (t / h.per + h.f) % 1;
  return f < .5 ? 1 : f < .56 ? 1 - (f - .5) / .06 : f < .72 ? 0 : (f - .72) / .28;
};
export const espinhoFora = (h, t) => !h.per || (t / h.per + h.f) % 1 > .5;
export const penduloX = (h, t) => h.amp * sin(t * h.v + h.f);
export const rolaS = (h, t) => h.l / 2 - ((t * h.v + h.f * h.l) % h.l);
export const ventoAgora = (p, t) => p.vento ? p.vento[0] * lim(sin(t * 2 * PI / p.vento[1]) * 3, 0, 1) : 0;

const ALTO = 1.65; // altura de Faísca com o gorro, usada quando a câmera mostra a cabeça de perfil
// Trecho lateral (só na Trilha do Luar): 1 enquanto a câmera está de lado. A folga evita que ela fique indo e voltando na esquina.
export const naLateral = (M, p) => { const L = M.lat, f = p.lat ? .8 : 0; return L && p.x > L.a - f && p.x < L.b + f && abs(p.s - L.s) < 7 ? 1 : 0; };
// Quanto a câmera já virou, de 0 a 1: depende só de onde ele está na curva, então ela gira no ritmo de quem corre.
export const curva = (M, p) => { const L = M.lat; if (!L) return 0; const u = v => { v = lim(v, 0, 1); return v * v * (3 - 2 * v); }; return u((p.x - L.a + 3) / 7) * u((L.b + 2 - p.x) / 7) * u((9 - abs(p.s - L.s)) / 3); };
// Quanto do caminho já foi feito, de 0 a 1, contando o trecho que anda para a direita.
export const avanco = (M, p) => { const L = M.lat, q = L ? L.b - L.a : 0; return lim((p.s + (L ? lim(p.x - L.a, 0, q) : 0)) / (M.fimS + q), 0, 1); };

// ---------- estado ----------
export function novo(M, facil = false) {
  const i = M.pl[0];
  const st = {
    t: 0, facil, obras: M.obras.map(() => 0), gasto: 0, perto: -1, livra: false, doces: new Uint8Array(M.doces.length), pres: [0, 0, 0], choc: new Uint8Array(M.choc.length),
    cai: {}, est: M.estal.map(() => -9), ini: M.ini.map((e, k) => nasce(e, k)), tiro: [], onda: [], alvo: [], arma: M.armas.map(() => -9), bum: null, raio: null,
    cp: 0, maxCoracao: facil ? CFG.coracoesFacil : CFG.coracoes, mortes: 0, abates: 0, combo: 0, comboAte: 0, pontos: 0, per: null, fim: 0, venceu: false, chefe: -1, dicas: {},
    p: { x: i.x, y: i.y, s: i.s - i.l / 2 + 2.2, vx: 0, vy: 0, vs: 0, dir: 0, g: 0, hp: 0, imune: 0, duplo: false, coiote: 0, folga: 0, golpe: 0, cd: 0, mergulho: false, corta: false,
      arma: null, carga: 0, voo: 0, fase: 0, tir: null, seg: 0, segX: 0, vira: -9, pousa: -9, dor: -9, lanca: -9, atinge: [], aperto: 0, lat: 0 },
  };
  st.p.hp = st.maxCoracao;
  return st;
}
const nasce = (e, k) => ({ k, tipo: e.tipo, pl: e.pl, x: e.x, y: e.y, s: e.s, x0: e.x, y0: e.y, s0: e.s, hp: FICHAS[e.tipo].hp, dir: PI, est: 'calmo', tm: .4 + (k % 5) * .25, vx: 0, vs: 0, vy: 0, dor: -9, morto: 0, n: 0, tonto: 0 });
export function copia(st) {
  const r = { ...st, obras: [...st.obras], doces: st.doces, pres: [...st.pres], choc: st.choc, cai: { ...st.cai }, est: [...st.est], ini: st.ini.slice(), tiro: st.tiro.map(o => ({ ...o })), onda: st.onda.map(o => ({ ...o, })), alvo: st.alvo.map(o => ({ ...o })), dicas: { ...st.dicas }, arma: [...st.arma], bum: st.bum && { ...st.bum, atinge: [...st.bum.atinge] }, per: st.per && { ...st.per }, p: { ...st.p, atinge: [...st.p.atinge], tir: st.p.tir && { ...st.p.tir } } };
  r.doces = new Uint8Array(st.doces); r.choc = new Uint8Array(st.choc);
  for (let i = 0; i < r.ini.length; i++) if (abs(r.ini[i].s - st.p.s) < 26) r.ini[i] = { ...r.ini[i] };
  return r;
}

export const docesNaMao = st => { let n = -st.gasto; for (const d of st.doces) n += d; return n; };
export const podeLivrar = st => { const e = st.livra && st.ini[st.chefe]; return !!e && hypot(e.x - st.p.x, e.s - st.p.s) < 3.4 && abs(e.y - st.p.y) < 2; };

// ---------- passo ----------
export function passo(st, M, inp, dt, ev = () => {}) {
  if (st.venceu) return;
  st.t += dt;
  const t = st.t, p = st.p;
  p.imune -= dt; p.cd -= dt; p.golpe = max(0, p.golpe - dt); p.folga -= dt;
  if (t > st.comboAte) st.combo = 0;
  if (st.fim) { st.fim -= dt; if (st.fim <= 0) { st.venceu = true; ev('venceu', p); return; } }

  if (inp.pulo) p.folga = CFG.folga;
  if (p.tir) { tirolesa(st, M, inp, dt, ev); mundo(st, M, dt, ev); return; }

  // Chão em movimento, esteira e vento.
  let px = 0, ps = 0;
  if (p.g >= 0) {
    const pl = M.pl[p.g], a = posPl(pl, t - dt), b = posPl(pl, t);
    p.x += b.x - a.x; p.s += b.s - a.s; p.y = b.y;
    if (pl.esteira) { px += pl.esteira[0]; ps += pl.esteira[1]; }
    p.coiote = CFG.coiote; p.vento = p.g;
  } else p.coiote -= dt;
  const pv = M.pl[p.vento ?? 0];
  if (pv.vento && abs(p.s - pv.s) < pv.l / 2 + 2) px += ventoAgora(pv, t) * (p.g >= 0 ? .75 : 1);

  // Movimento.
  let ix = inp.x || 0, is = inp.s || 0; p.lat = naLateral(M, p); if (p.lat) is = 0; const n = hypot(ix, is); if (n > 1) { ix /= n; is /= n; }
  if (n > .08) p.dir += giro(p.dir, atan2(ix, is)) * min(1, dt * 18);
  const gelo = p.g >= 0 && M.pl[p.g].gelo;
  const k = 1 - Math.exp(-dt * (gelo ? 2 : p.g >= 0 ? (n > .08 ? 12 : 18) : 9));
  if (p.lat) is = lim((M.lat.s - p.s) * .9, -1, 1); // de lado, volta sozinho para a linha do caminho
  if (!p.mergulho) { p.vx += (ix * CFG.vel - p.vx) * k; p.vs += (is * CFG.vel - p.vs) * k; } else { p.vx *= 1 - min(1, dt * 8); p.vs *= 1 - min(1, dt * 8); }

  // Pulo.
  if (p.folga > 0 && !p.mergulho && !p.voo) {
    if (p.coiote > 0) { p.vy = CFG.pulo; p.g = -1; p.coiote = 0; p.folga = 0; p.corta = true; ev('pulo', p); }
    else if (inp.pulo && !p.duplo) { p.vy = max(CFG.pulo2, p.vy); p.duplo = true; p.folga = 0; p.vira = t; p.corta = false; ev('duplo', p); }
  }
  if (p.corta && inp.segura === false && p.vy > CFG.corte) { p.vy = CFG.corte; p.corta = false; }

  // Estender a mão: quem precisa de ajuda, ou o chefe já vencido, vem antes do golpe.
  const perto = M.obras.findIndex((o, i) => !st.obras[i] && hypot(o.x - p.x, o.s - p.s) < 2.3 && abs(o.y - p.y) < 1.6);
  if (perto !== st.perto) { st.perto = perto; if (perto >= 0) ev('pedido', M.obras[perto]); }
  if (inp.golpe && podeLivrar(st)) { st.livra = false; st.fim = 3.4; p.imune = 9; ev('perdao', st.ini[st.chefe]); return; }
  if (inp.golpe && perto >= 0 && p.g >= 0) {
    const o = M.obras[perto]; p.cd = .3;
    if (docesNaMao(st) < o.custo) ev('semDoce', o); else { st.gasto += o.custo; st.obras[perto] = 1; st.pontos += 500; p.hp = min(st.maxCoracao, p.hp + 1); ev('ajuda', o); }
    return;
  }

  // Golpe: no chão ou sem chão embaixo, gira a bengala; no ar, sobre uma ilha, mergulha.
  if (inp.golpe && p.cd <= 0 && !p.mergulho && !p.voo) {
    const tr = pertoTirolesa(M, p);
    if (tr >= 0) { const T = M.tir[tr]; p.tir = { i: tr, h: 0, x: p.x, y: p.y, s: p.s }; p.g = -1; p.coiote = 0; p.duplo = false; p.vira = -9; ev('tirolesa', T); return; }
    if (p.g < 0 && p.coiote <= 0 && p.y - chaoAbaixo(st, M, p) > 1.1 && p.y - chaoAbaixo(st, M, p) < 9) { p.mergulho = true; p.vy = -20; p.cd = .3; ev('mergulho', p); }
    else { p.golpe = CFG.golpe; p.cd = CFG.espera; p.atinge = []; ev('golpe', p); }
  }
  if (p.arma && inp.esp && !p.voo && !p.mergulho && t - p.lanca > .3) usaArma(st, M, ev);

  if (p.voo > 0) voa(st, M, inp, dt, ev);

  // Integra.
  const y0 = p.y, g0 = p.g;
  p.x += (p.vx + px) * dt; p.s += (p.vs + ps) * dt;
  p.vy = max(-24, p.vy - CFG.grav * dt); p.y += p.vy * dt; p.g = -1;
  if (g0 >= 0) p.fase += hypot(p.vx, p.vs) * dt * 1.75;

  for (const c of M.sol) { // enfeites sólidos
    if (abs(c.s - p.s) > 4 || p.y > c.y + c.h || p.y < c.y - 1) continue;
    const dx = p.x - c.x, ds = p.s - c.s, d = hypot(dx, ds), r = c.r + .3;
    if (d < r) { const q = d || 1; p.x = c.x + dx / q * r; p.s = c.s + ds / q * r; }
  }
  for (let i = 0; i < M.pl.length; i++) {
    const pl = M.pl[i];
    if (abs(pl.s - p.s) > pl.l / 2 + 4 || some(st, M, i)) continue;
    const o = posPl(pl, t), hw = pl.w / 2, hl = pl.l / 2, dx = p.x - o.x, ds = p.s - o.s;
    if (abs(dx) > hw + .3 || abs(ds) > hl + .3) continue;
    const antes = posPl(pl, t - dt).y;
    if (p.vy <= 0 && y0 >= antes - .06 && p.y <= o.y && abs(dx) <= hw + .16 && abs(ds) <= hl + .16) {
      const v = p.vy; p.y = o.y; p.vy = 0; p.g = i; p.duplo = false;
      if (g0 < 0 && v < -4) { p.pousa = t; ev('pousa', p); }
      if (p.mergulho) { p.mergulho = false; p.pousa = t; ev('impacto', p); impacto(st, M, ev); }
      if (pl.cai && !(t - st.cai[i] < VOLTA)) { st.cai[i] = t; ev('racha', p); }
      if (!pl.cai && !pl.mv && !pl.pisca && !pl.gelo && !pl.esteira && !pl.vento && abs(dx) < hw - .5 && abs(ds) < hl - .5 && !perigoPerto(M, i, p, t)) { p.seg = i; p.segX = dx; p.segS = ds; }
      for (const m of pl.mola || []) if (hypot(dx - m[0], ds - m[1]) < .95) { p.vy = m[2] || 16.5; p.g = -1; p.coiote = 0; p.folga = 0; p.corta = false; ev('mola', p); }
      if (pl.cp && st.cp !== i && i > st.cp) { st.cp = i; p.hp = max(p.hp, st.maxCoracao); ev('cp', { x: pl.x, y: pl.y, s: pl.s }); }
      if (pl.chefe && st.chefe < 0) { st.chefe = st.ini.findIndex(e => e.tipo === pl.chefe && e.pl === i); ev('chefe', st.ini[st.chefe]); }
      if (pl.fim && !st.fim) { st.fim = 1.8; ev('chegou', p); }
      if (pl.dica && !st.dicas[i]) { st.dicas[i] = 1; ev('dica', pl.dica); }
    } else if (p.y < o.y - .02 && p.y + (p.lat ? ALTO : 1.2) > o.y - pl.h) {
      if (o.y - p.y < .85 && p.vy < 3 && !p.mergulho && abs(dx) < hw + .28 && abs(ds) < hl + .28) { // agarra a borda
        p.y = o.y; p.vy = 0; p.g = i; p.duplo = false; p.pousa = t;
        p.x = lim(p.x, o.x - hw + .1, o.x + hw - .1); p.s = lim(p.s, o.s - hl + .1, o.s + hl - .1); ev('borda', p);
      } else if (p.lat) { // de lado: bate a cabeça ou é barrado pela lateral, sem nunca sair da linha do caminho
        const ex = hw + .3 - abs(dx);
        if (y0 + ALTO <= antes - pl.h + .06 && ex > .35) { if (p.vy > 3) ev('cabeca', p); p.vy = min(p.vy, 0); p.y = o.y - pl.h - ALTO; } else { p.x += (Math.sign(dx) || 1) * ex; p.vx = 0; }
      } else if (p.vy > 0 && p.y + 1.2 - (o.y - pl.h) < .4) { p.vy = 0; p.y = o.y - pl.h - 1.2; }
      else { const ex = hw + .3 - abs(dx), es = hl + .3 - abs(ds); if (ex < es) p.x += Math.sign(dx) * ex; else p.s += Math.sign(ds) * es; }
    }
  }
  if (p.g >= 0 && p.folga > 0 && !inp.pulo) p.coiote = CFG.coiote;

  mundo(st, M, dt, ev);
  if (p.y < pisoMorte(M, p)) cair(st, M, ev);
}
const pisoMorte = (M, p) => { let y = 1e9; for (const q of M.pl) if (abs(q.s - p.s) < 14 && (!M.lat || abs(q.x - p.x) < 22)) y = min(y, q.y - (q.mv?.e === 'y' ? q.mv.a : 0)); return y === 1e9 ? -8 : y - 6; };
export function chaoAbaixo(st, M, p) {
  let y = -99;
  M.pl.forEach((pl, i) => { if (abs(pl.s - p.s) > pl.l / 2 + 3 || some(st, M, i)) return; const o = posPl(pl, st.t); if (abs(p.x - o.x) < pl.w / 2 + .1 && abs(p.s - o.s) < pl.l / 2 + .1 && o.y <= p.y + .1) y = max(y, o.y); });
  return y;
}
// ---------- armas especiais ----------
// Cada uma muda o jogo de um jeito: a estrela volta, o raio salta, o globo congela e o foguete carrega.
export const ARMAS = { estrela: { carga: 6 }, raio: { carga: 4 }, globo: { carga: 3 }, foguete: { carga: 2 } };
const ARMA_VOLTA = 14;
function mira(st, alcance, abre) {
  const p = st.p; let alvo = null, m = 1e9;
  for (const e of st.ini) { if (e.hp <= 0 || (CHEFES.includes(e.tipo) && st.chefe !== e.k)) continue; const dx = e.x - p.x, ds = e.s - p.s, d = hypot(dx, ds), g = abs(giro(p.dir, atan2(dx, ds))); if (d > alcance || abs(e.y - p.y) > 4.5 || (e.est === 'fingindo' && d > 5) || (g > abre && d > 2.2)) continue; const q = d + g * 4; if (q < m) { m = q; alvo = e; } }
  return alvo;
}
function usaArma(st, M, ev) {
  const p = st.p, t = st.t, tipo = p.arma;
  if (tipo === 'estrela') {
    if (st.bum) return;
    const a = mira(st, 11, 1), dir = a ? atan2(a.x - p.x, a.s - p.s) : p.dir; p.dir = dir;
    st.bum = { x: p.x, y: p.y + .7, s: p.s, dir, t: 0, vy: a ? (a.y + min(1, FICHAS[a.tipo].h * .5) - p.y - .7) / max(.2, hypot(a.x - p.x, a.s - p.s) / 19) : 0, atinge: [], volta: false };
  } else if (tipo === 'raio') {
    let de = mira(st, 8.5, 1.3); if (!de) { p.lanca = t; ev('falha', p); return; }
    const pts = [[p.x, p.y + .8, p.s]], ja = []; p.dir = atan2(de.x - p.x, de.s - p.s);
    while (de && ja.length < 4) {
      const k = de; ja.push(k.k); pts.push([k.x, k.y + FICHAS[k.tipo].h * .5, k.s]); ataca(st, M, k, 2, 'raio', ev); if (k.hp > 0 && !CHEFES.includes(k.tipo)) { k.est = 'cansado'; k.tm = 1.2; }
      de = st.ini.filter(e => e.hp > 0 && !ja.includes(e.k) && hypot(e.x - k.x, e.s - k.s) < 5.5).sort((a, b) => hypot(a.x - k.x, a.s - k.s) - hypot(b.x - k.x, b.s - k.s))[0];
    }
    st.raio = { pts, t };
  } else if (tipo === 'globo') {
    const a = mira(st, 10, 1.1), D = a ? max(1, hypot(a.x - p.x, a.s - p.s)) : 6, dir = a ? atan2(a.x - p.x, a.s - p.s) : p.dir, q = .35 + D * .045; p.dir = dir;
    st.tiro.push({ x: p.x, y: p.y + 1, s: p.s, vx: sin(dir) * D / q, vs: cos(dir) * D / q, vy: ((a ? a.y + .3 : p.y) - p.y - 1) / q + 11 * q, g: 22, meu: true, globo: true, vida: 2 });
  } else { p.voo = .95; p.vy = 0; p.g = -1; p.golpe = 0; p.duplo = false; p.atinge = []; p.imune = max(p.imune, 1.1); }
  p.carga--; p.lanca = t; ev('especial', { tipo, x: p.x, y: p.y, s: p.s });
  if (p.carga <= 0 && tipo !== 'estrela') { p.arma = null; }
}
function gela(st, M, b, ev) {
  ev('congela', { x: b.x, y: b.y, s: b.s, r: 3.3 });
  for (const e of st.ini) if (e.hp > 0 && hypot(e.x - b.x, e.s - b.s) < 3.3 + FICHAS[e.tipo].r && abs(e.y - b.y) < 3.5) {
    if (!CHEFES.includes(e.tipo)) { e.gelo = st.t + 4.5; continue; }
    if (st.chefe === e.k && !(st.t < (e.semGelo ?? 0)) && e.est !== 'pulo') { e.semGelo = st.t + 9; e.est = 'cansado'; e.tm = 2.4; e.lev = 0; e.gelo = st.t + 2.4; e.y = M.pl[e.pl].y; }
  }
}
function armas(st, M, dt, ev) {
  const p = st.p, t = st.t;
  M.armas.forEach((a, i) => { if (t > st.arma[i] && hypot(a.x - p.x, a.s - p.s) < 1.15 && abs(a.y - p.y - .4) < 1.5 && !(p.arma === a.tipo && p.carga >= ARMAS[a.tipo].carga)) { st.arma[i] = t + ARMA_VOLTA; if (st.bum) st.bum = null; p.arma = a.tipo; p.carga = ARMAS[a.tipo].carga; ev('arma', a); } });
  const b = st.bum;
  if (b) {
    b.t += dt;
    if (!b.volta) { b.x += sin(b.dir) * 19 * dt; b.s += cos(b.dir) * 19 * dt; b.y += b.vy * dt; if (b.t > .55) { b.volta = true; b.atinge = []; } }
    else { const dx = p.x - b.x, ds = p.s - b.s, dy = p.y + .7 - b.y, d = hypot(dx, ds, dy) || 1, v = 17 + b.t * 6; b.x += dx / d * v * dt; b.s += ds / d * v * dt; b.y += dy / d * v * dt; if (d < .8) { st.bum = null; ev('pegou', p); if (p.carga <= 0 && p.arma === 'estrela') p.arma = null; } }
    for (const e of st.ini) if (e.hp > 0 && !b.atinge.includes(e.k) && hypot(e.x - b.x, e.s - b.s) < FICHAS[e.tipo].r + .65 && b.y > e.y - .6 && b.y < e.y + FICHAS[e.tipo].h + .6) { b.atinge.push(e.k); ataca(st, M, e, 1, 'estrela', ev); }
    M.doces.forEach((d, i) => { if (!st.doces[i] && abs(d.s - b.s) < 2 && hypot(d.x - b.x, d.s - b.s) < 1.3 && abs(d.y - b.y) < 1.8) { st.doces[i] = 1; st.pontos += 10; ev('doce', d); } });
  }
}
// O foguete carrega Pipo em linha quase reta, atravessa inimigos e explode no fim.
function voa(st, M, inp, dt, ev) {
  const p = st.p, n = hypot(inp.x || 0, inp.s || 0); p.voo -= dt; p.imune = max(p.imune, .25);
  if (n > .2) p.dir += giro(p.dir, atan2(inp.x, inp.s)) * min(1, dt * 3.5);
  p.vx = sin(p.dir) * 15; p.vs = cos(p.dir) * 15; p.vy = CFG.grav * dt + 1.1;
  for (const e of st.ini) if (e.hp > 0 && !p.atinge.includes(e.k) && hypot(e.x - p.x, e.s - p.s) < FICHAS[e.tipo].r + .9 && abs(e.y - p.y) < 2.2) { p.atinge.push(e.k); ataca(st, M, e, 3, 'foguete', ev); }
  if (p.voo <= 0) { p.voo = 0; p.vx *= .5; p.vs *= .5; p.vy = 9.5; p.duplo = false; ev('explode', p); for (const e of st.ini) if (e.hp > 0 && !p.atinge.includes(e.k) && hypot(e.x - p.x, e.s - p.s) < 3 + FICHAS[e.tipo].r && abs(e.y - p.y) < 3) ataca(st, M, e, 2, 'foguete', ev); }
}

export function pertoTirolesa(M, p) { return M.tir.findIndex(T => hypot(T.a[0] - p.x, T.a[2] - p.s) < 2 && abs(T.a[1] - 2 - p.y) < 2.6); }
function tirolesa(st, M, inp, dt, ev) {
  const p = st.p, r = p.tir, T = M.tir[r.i], d = hypot(T.b[0] - T.a[0], T.b[2] - T.a[2]);
  r.h = min(1, r.h + dt * 12.5 / d);
  const q = min(1, r.h * d / 1.5), x = T.a[0] + (T.b[0] - T.a[0]) * r.h, s = T.a[2] + (T.b[2] - T.a[2]) * r.h, y = T.a[1] + (T.b[1] - T.a[1]) * r.h - 1.75 - sin(r.h * PI) * .5;
  p.x = r.x + (x - r.x) * q; p.s = r.s + (s - r.s) * q; p.y = r.y + (y - r.y) * q; p.dir = atan2(T.b[0] - T.a[0], T.b[2] - T.a[2]);
  if (r.h >= 1 || (inp.pulo && r.h > .15)) { p.tir = null; p.vy = r.h >= 1 ? 2 : 9; p.vs = CFG.vel * cos(p.dir); p.vx = CFG.vel * sin(p.dir); p.duplo = false; p.folga = 0; p.cd = .25; }
}
function perigoPerto(M, i, p, t) {
  for (const h of M.per) if (h.pl === i && hypot(h.x - p.x, h.s - p.s) < (h.r || 1.5) + 1.4) return true;
  return false;
}

// ---------- dano ----------
function pontua(st, v, rotulo, ev) { st.combo = st.t < st.comboAte ? st.combo + 1 : 1; st.comboAte = st.t + 3.5; st.pontos += v * min(5, st.combo); ev('combo', rotulo); }
function fere(st, M, dx, ds, ev) {
  const p = st.p;
  if (p.imune > 0 || st.fim || st.livra) return false;
  p.hp--; p.imune = CFG.imune; p.dor = st.t; p.mergulho = false; p.tir = null; p.voo = 0; st.combo = 0;
  const d = hypot(dx, ds) || 1; p.vx = dx / d * 6; p.vs = ds / d * 6; p.vy = 5; p.g = -1; p.coiote = 0;
  ev('dor', p);
  if (p.hp <= 0) morrer(st, M, ev);
  return true;
}
function volta(st, M, i, dx, ds) {
  const o = posPl(M.pl[i], st.t);
  Object.assign(st.p, { x: o.x + dx, y: o.y, s: o.s + ds, vx: 0, vy: 0, vs: 0, g: i, dir: M.pl[i].lat ? PI / 2 : 0, mergulho: false, tir: null, golpe: 0, imune: 1.8, duplo: false, folga: 0, vento: i });
  st.tiro = []; st.onda = []; st.alvo = []; st.bum = null; st.p.voo = 0; if (st.p.carga <= 0) st.p.arma = null;
  if (st.per) st.per = null;
}
function cair(st, M, ev) {
  const p = st.p; ev('queda', p);
  if (st.fim || st.livra) { volta(st, M, p.seg, p.segX, p.segS || 0); return; }
  p.hp--; st.combo = 0; p.dor = st.t;
  if (p.hp <= 0) return morrer(st, M, ev);
  // Durante a perseguição, volta para o lampião.
  const z = M.caca; if (z && p.s > M.pl[z[0]].s - 6 && p.s < M.pl[z[1]].s) volta(st, M, st.cp, 0, -M.pl[st.cp].l / 2 + 1.6);
  else volta(st, M, p.seg, p.segX, p.segS || 0);
  ev('volta', p);
}
function morrer(st, M, ev) {
  st.mortes++; ev('morte', st.p);
  const c = M.pl[st.cp], dx = c.lat ? -c.w / 2 + 1.8 : 0, ds = c.lat ? 0 : -c.l / 2 + 1.6;
  volta(st, M, st.cp, dx, ds); st.p.seg = st.cp; st.p.segX = dx; st.p.segS = ds; st.p.hp = st.maxCoracao; st.arma.fill(-9);
  if (st.chefe >= 0) { const k = st.chefe; st.ini[k] = nasce(M.ini[k], k); st.chefe = -1; st.ini = st.ini.filter(e => !e.invocado); }
  for (const e of st.ini) if (e.hp > 0) { e.x = e.x0; e.s = e.s0; e.y = e.y0; e.vx = e.vs = e.vy = 0; e.est = 'calmo'; e.tm = max(e.tm, .6); }
}
function ataca(st, M, e, dano, tipo, ev) {
  const f = FICHAS[e.tipo], p = st.p, chefe = CHEFES.includes(e.tipo);
  if (e.hp <= 0) return false;
  if (chefe && st.chefe !== e.k) return false;
  const gelado = e.gelo > st.t; if (gelado && !chefe) { dano += 1; e.gelo = 0; ev('quebra', e); }
  if (e.tipo === 'guardiao' && !gelado && e.est !== 'cansado' && !['pisao', 'mergulho', 'raio', 'foguete'].includes(tipo)) {
    if (abs(giro(e.dir, atan2(p.x - e.x, p.s - e.s))) < 1.5) { ev('bloqueio', e); return false; }
  }
  if (chefe) { dano = min(dano, 2); if (st.t - e.dor < .28) return false; if (e.est !== 'cansado') { if (st.t - (e.bl ?? -9) > .4) { e.bl = st.t; ev('defesa', e); } return false; } if (++e.lev >= 3) { e.est = 'calmo'; e.tm = FICHAS[e.tipo].calma * .8; e.lev = 0; } }
  e.hp -= dano; e.dor = st.t;
  if (!chefe) { const d = hypot(e.x - p.x, e.s - p.s) || 1; e.vx = (e.x - p.x) / d * 6; e.vs = (e.s - p.s) / d * 6; if (e.est === 'fingindo') { e.est = 'calmo'; e.n = 1; } }
  if (e.hp <= 0) { e.morto = st.t; st.abates++; pontua(st, chefe ? 1000 : 100, tipo, ev); ev(chefe ? 'chefeMorto' : 'abate', e); if (chefe) { if (M.gesto) st.livra = true; else st.fim = 3.2; st.tiro = []; st.onda = []; st.alvo = []; for (const o of st.ini) if (o.invocado && o.hp > 0) { o.hp = 0; o.morto = st.t; } } }
  else ev('acerto', e);
  return true;
}
function impacto(st, M, ev) {
  const p = st.p;
  for (const e of st.ini) if (e.hp > 0 && abs(e.y - p.y) < 2 && hypot(e.x - p.x, e.s - p.s) < 2.7 + FICHAS[e.tipo].r) ataca(st, M, e, 2, 'mergulho', ev);
}

// ---------- mundo ----------
function mundo(st, M, dt, ev) {
  const p = st.p, t = st.t;
  armas(st, M, dt, ev);
  // Coletáveis
  M.doces.forEach((d, i) => {
    if (st.doces[i] || abs(d.s - p.s) > 5) return;
    let { x, y, s } = d; if (d.pl != null && M.pl[d.pl].mv) { const o = posPl(M.pl[d.pl], t), b = M.pl[d.pl]; x += o.x - b.x; y += o.y - b.y; s += o.s - b.s; }
    if (hypot(x - p.x, s - p.s) < .95 && abs(y - p.y - .6) < 1.15) { st.doces[i] = 1; st.pontos += 10; ev('doce', { x, y, s }); }
  });
  M.pres.forEach((d, i) => { if (!st.pres[i] && hypot(d.x - p.x, d.s - p.s) < 1.15 && abs(d.y - p.y - .4) < 1.4) { st.pres[i] = 1; st.pontos += 500; ev('presente', d); } });
  M.choc.forEach((d, i) => { if (!st.choc[i] && p.hp < st.maxCoracao && hypot(d.x - p.x, d.s - p.s) < 1.1 && abs(d.y - p.y - .4) < 1.4) { st.choc[i] = 1; p.hp++; ev('cura', d); } });

  // Perigos das plataformas
  for (const h of M.per) {
    if (abs(h.s - p.s) > 9) continue;
    const dx = p.x - h.x, ds = p.s - h.s, dy = p.y - h.y;
    let pega = false, fx = dx, fs = ds;
    if (h.t === 'barra' && dy > -1 && dy < .72) {
      const d = hypot(dx, ds);
      if (d < h.r + .2) for (let k = 0; k < h.n; k++) { const a = t * h.v + k * 2 * PI / h.n, c = sin(a), q = cos(a), ao = dx * c + ds * q; if (ao > 0 && abs(dx * q - ds * c) < .42) { pega = true; fx = q * Math.sign(h.v); fs = -c * Math.sign(h.v); } }
    } else if (h.t === 'pend') { const bx = penduloX(h, t), by = .95 + (1 - cos(bx / 5)) * 5; if (hypot(dx - bx, ds) < 1.05 && abs(dy + .6 - by) < 1.2) { pega = true; fx = dx - bx; } }
    else if (h.t === 'esp') pega = espinhoFora(h, t) && abs(dx) < h.w / 2 + .1 && abs(ds) < h.l / 2 + .1 && dy > -.2 && dy < .55;
    else if (h.t === 'prensa') { const a = alturaPrensa(h, t) * 3.2; pega = abs(dx) < h.w / 2 + .2 && abs(ds) < h.l / 2 + .2 && dy > -.2 && dy + 1.1 > a && dy < a + 1 && a < 1.6; }
    else if (h.t === 'rola') { const q = rolaS(h, t); pega = hypot(dx, ds - q) < 1.02 && dy > -.3 && dy < 1.35; fs = -1; fx = 0; }
    if (pega && fere(st, M, fx, fs, ev)) return;
  }
  M.estal.forEach((h, i) => {
    if (abs(h.s - p.s) > 8) return;
    const q = t - st.est[i];
    if (q > 4 && hypot(h.x - p.x, h.s - p.s) < 1.9 && abs(p.y - h.y) < 3) { st.est[i] = t; ev('range', h); }
    if (q > .6 && q < 1.05) { const y = h.y + 5.2 - 26 * (q - .6) ** 2; if (hypot(h.x - p.x, h.s - p.s) < .8 && y < p.y + 1.2 && y > p.y - .5) fere(st, M, p.x - h.x, p.s - h.s, ev); }
  });

  // Perseguição do Rei do Inverno
  if (M.caca) {
    const a = M.pl[M.caca[0]], b = M.pl[M.caca[1]];
    if (p.s > a.s - a.l / 2 && p.s < b.s - b.l / 2 - .5) {
      if (!st.per) { st.per = { s: p.s - 9.5 }; ev('caca', p); }
      const d = p.s - st.per.s; st.per.s += (d > 11 ? 9 : st.facil ? 4.4 : 5.2) * dt;
      if (d < 1.6) { p.imune = 0; if (fere(st, M, 0, 1, ev) && st.p.hp > 0 && st.per) { volta(st, M, st.cp, 0, -M.pl[st.cp].l / 2 + 1.6); ev('volta', p); } return; }
    } else if (st.per) { st.per = null; if (p.s > b.s - b.l / 2 - 1) ev('escapou', p); }
  }

  // Tiros
  for (const b of st.tiro) {
    b.vida -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.s += b.vs * dt;
    if (b.meu) {
      for (const e of st.ini) { if (e.hp <= 0 || abs(e.s - b.s) > 3) continue; const f = FICHAS[e.tipo]; if (hypot(e.x - b.x, e.s - b.s) < f.r + .35 && b.y > e.y - .3 && b.y < e.y + f.h + .4) { b.vida = 0; if (b.globo) gela(st, M, b, ev); else ataca(st, M, e, 1, 'rebate', ev); break; } }
    } else if (hypot(b.x - p.x, b.s - p.s) < .55 && b.y > p.y - .2 && b.y < p.y + 1.3) {
      b.vida = 0;
      if (p.golpe > 0) { ev('rebate', b); } else if (fere(st, M, b.vx, b.vs, ev)) return;
    } else if (p.golpe > 0 && hypot(b.x - p.x, b.s - p.s) < 1.7 && abs(b.y - p.y - .6) < 1.3) { b.meu = true; b.vx *= -1.4; b.vs *= -1.4; b.vy = 1; b.vida = 1; ev('rebate', b); }
    if (b.vida > 0 && b.y < chaoAbaixo(st, M, { x: b.x, y: b.y + .5, s: b.s }) + .05) { b.vida = 0; if (b.globo) gela(st, M, b, ev); }
    if (b.vida <= 0) ev('estoura', b);
  }
  if (st.tiro.length) st.tiro = st.tiro.filter(b => b.vida > 0);
  for (const o of st.onda) { const a = o.r; o.r += o.v * dt; const d = hypot(p.x - o.x, p.s - o.s); if (d > a - .35 && d < o.r + .35 && p.y - o.y < .5 && p.y > o.y - .5 && fere(st, M, p.x - o.x, p.s - o.s, ev)) return; }
  if (st.onda.length) st.onda = st.onda.filter(o => o.r < o.max);
  for (const a of st.alvo) { a.tm -= dt; if (a.tm <= 0 && !a.ok) { a.ok = true; ev('cai', a); if (hypot(a.x - p.x, a.s - p.s) < a.r + .15 && p.y - a.y < 1.6 && fere(st, M, p.x - a.x, p.s - a.s, ev)) return; } }
  if (st.alvo.length) st.alvo = st.alvo.filter(a => a.tm > -.35);

  // Inimigos
  for (let i = 0; i < st.ini.length; i++) {
    const e = st.ini[i];
    if (e.hp <= 0 || abs(e.s - p.s) > 24) continue;
    const f = FICHAS[e.tipo], d = hypot(p.x - e.x, p.s - e.s);
    // golpe da bengala
    if (p.golpe > 0 && p.golpe < CFG.golpe - .04 && !p.atinge.includes(e.k) && d < CFG.alcance + f.r * .8 && abs(e.y - p.y) < 1.9 && (d < 1.1 + f.r * .6 || abs(giro(p.dir, atan2(e.x - p.x, e.s - p.s))) < 1.75)) { p.atinge.push(e.k); ataca(st, M, e, 1, 'golpe', ev); if (e.hp <= 0) continue; }
    // pisão
    if (p.vy < -.5 && p.g < 0 && !p.mergulho && d < f.r + .38 && p.y > e.y + f.h * .5 && p.y < e.y + f.h + .25) {
      if (ataca(st, M, e, 1, 'pisao', ev) || CHEFES.includes(e.tipo)) { p.vy = 10; p.duplo = false; p.corta = false; p.imune = max(p.imune, .25); ev('pisao', p); continue; }
    }
    if (CHEFES.includes(e.tipo)) { if (st.chefe === e.k && chefe(st, M, e, f, d, dt, ev)) return; continue; }
    if (e.gelo > t) continue;
    if (cerebro(st, M, e, f, d, dt, ev)) return;
  }
}
const encosta = (st, M, e, f, d, ev, r = 0) => d < f.r + .38 + r && st.p.y < e.y + f.h * .8 && st.p.y > e.y - 1 && fere(st, M, st.p.x - e.x, st.p.s - e.s, ev);
function prende(M, e, m = .5) { const pl = M.pl[e.pl], ax = e.x, as = e.s; e.x = lim(e.x, pl.x - pl.w / 2 + m, pl.x + pl.w / 2 - m); e.s = lim(e.s, pl.s - pl.l / 2 + m, pl.s + pl.l / 2 - m); return ax !== e.x || as !== e.s; }

function cerebro(st, M, e, f, d, dt, ev) {
  const p = st.p, t = st.t, perto = abs(p.y - e.y) < 3.2, a = atan2(p.x - e.x, p.s - e.s);
  if (t - e.dor < .28) { e.x += e.vx * dt; e.s += e.vs * dt; if (e.tipo !== 'corvo') prende(M, e); return; }
  e.tm -= dt;
  const anda = (v, ang = a) => { e.x += sin(ang) * v * dt; e.s += cos(ang) * v * dt; prende(M, e); };
  const vira = (k = 8) => { e.dir += giro(e.dir, a) * min(1, dt * k); };
  switch (e.tipo) {
    case 'biscoito': case 'guardiao': {
      const v = e.tipo === 'biscoito' ? 2.7 : 1.7;
      if (e.est === 'aviso') { if (e.tm <= 0) { e.est = 'cansado'; e.tm = e.tipo === 'biscoito' ? .6 : 1.1; if (perto && encosta(st, M, e, f, d, ev, .55)) return true; } }
      else if (e.est === 'cansado') { if (e.tm <= 0) e.est = 'calmo'; }
      else if (perto && d < 7) { vira(e.tipo === 'guardiao' ? 3.5 : 8); if (d < f.r + .75) { e.est = 'aviso'; e.tm = .38; } else anda(v, e.dir); }
      else { const h = hypot(e.x0 - e.x, e.s0 - e.s); if (h > .3) { e.dir = atan2(e.x0 - e.x, e.s0 - e.s); anda(1.4, e.dir); } }
      break;
    }
    case 'carvoeiro': case 'maldito': {
      if ((e.est === 'calmo' || e.est === 'fingindo') && e.tipo === 'maldito' && e.n === 0) { if (d < 2.8 && perto) { e.n = 1; e.est = 'aviso'; e.tm = .45; ev('susto', e); } else e.est = 'fingindo'; break; }
      if (e.est === 'aviso') { vira(10); if (e.tm <= 0) { e.est = 'salto'; e.tm = .52; e.vy = 6.5; const q = min(6.4, d / .5); e.vx = sin(a) * q; e.vs = cos(a) * q; e.dir = a; } }
      else if (e.est === 'salto') { e.vy -= 25 * dt; e.y = max(e.y0, e.y + e.vy * dt); e.x += e.vx * dt; e.s += e.vs * dt; prende(M, e); if (encosta(st, M, e, f, d, ev)) return true; if (e.tm <= 0 && e.y <= e.y0) { e.y = e.y0; e.est = 'cansado'; e.tm = e.tipo === 'maldito' ? .8 : .65; } }
      else if (e.est === 'cansado') { if (e.tm <= 0) e.est = 'calmo'; }
      else if (perto && d < 7.5) { vira(); if (d < 3.6) { e.est = 'aviso'; e.tm = .34; } else anda(2.6); }
      break;
    }
    case 'rato': {
      if (e.est === 'aviso') { vira(6); if (e.tm <= 0) { e.est = 'corre'; e.tm = .62; e.vx = sin(e.dir) * 10; e.vs = cos(e.dir) * 10; ev('corre', e); } }
      else if (e.est === 'corre') { e.x += e.vx * dt; e.s += e.vs * dt; const b = prende(M, e, .6); if (encosta(st, M, e, f, d, ev, .1)) return true; if (e.tm <= 0 || b) { e.est = 'cansado'; e.tm = 1.1; } }
      else if (e.est === 'cansado') { if (e.tm <= 0) e.est = 'calmo'; }
      else if (perto && d < 8.5) { vira(5); if (e.tm <= 0) { e.est = 'aviso'; e.tm = .6; } }
      break;
    }
    case 'artilheiro': case 'feiticeira': {
      if (d < 13 && abs(p.y - e.y) < 5) {
        vira(6);
        if (e.est === 'aviso') { if (e.tm <= 0) { const n = e.tipo === 'feiticeira' ? 3 : 1; for (let k = 0; k < n; k++) { const q = max(.5, d / 8.5), b = a + (k - (n - 1) / 2) * .3, v = d / q; st.tiro.push({ x: e.x + sin(b) * .8, y: e.y + 1, s: e.s + cos(b) * .8, vx: sin(b) * v, vs: cos(b) * v, vy: (p.y - e.y - .3) / q + 3 * q, g: 6, vida: 2.4, gelo: n > 1 }); } e.est = 'calmo'; e.tm = n > 1 ? 2.4 : 1.9; ev('tiro', e); } }
        else if (e.tm <= 0) { e.est = 'aviso'; e.tm = .5; }
      }
      break;
    }
    case 'corvo': {
      if (e.est === 'aviso') { vira(8); e.y += dt * .8; if (e.tm <= 0) { e.est = 'mergulha'; e.tm = .8; const q = .55; e.vx = (p.x - e.x) / q; e.vs = (p.s - e.s) / q; e.vy = (p.y + .5 - e.y) / q; const v = hypot(e.vx, e.vs); if (v > 11) { e.vx *= 11 / v; e.vs *= 11 / v; } ev('grasna', e); } }
      else if (e.est === 'mergulha') { e.x += e.vx * dt; e.s += e.vs * dt; e.y += e.vy * dt; e.vy += 14 * dt; if (abs(p.y + .6 - e.y) < .95 && d < 1 && fere(st, M, e.vx, e.vs, ev)) return true; if (e.tm <= 0) { e.est = 'cansado'; e.tm = 1.5; } }
      else { // plana em volta do ninho
        const g = t * 1.1 + e.k, x = e.x0 + sin(g) * 1.7, s = e.s0 + cos(g) * 1.3, y = e.y0 + sin(t * 2 + e.k) * .25, k = min(1, dt * 2.2);
        e.dir = d < 9 ? a : g + PI / 2; e.x += (x - e.x) * k; e.s += (s - e.s) * k; e.y += (y - e.y) * k;
        if (e.est === 'cansado') { if (e.tm <= 0) e.est = 'calmo'; } else if (d < 7 && abs(p.y - e.y) < 5 && e.tm <= 0) { e.est = 'aviso'; e.tm = .55; }
      }
    }
  }
}

function chefe(st, M, e, f, d, dt, ev) {
  const p = st.p, t = st.t, pl = M.pl[e.pl], raiva = e.hp <= f.hp / 2, a = atan2(p.x - e.x, p.s - e.s), v = raiva ? 1.25 : 1;
  e.tm -= dt;
  const dentro = abs(p.s - pl.s) < pl.l / 2 + 2;
  const g = e.golpe;
  if (e.est === 'calmo') {
    e.dir += giro(e.dir, a) * min(1, dt * 4);
    if (d > f.r + 1.4 && dentro) { e.x += sin(e.dir) * 2.3 * v * dt; e.s += cos(e.dir) * 2.3 * v * dt; prende(M, e, 1.4); }
    if (e.tm <= 0 && dentro) { e.golpe = f.golpes[e.n++ % f.golpes.length]; e.est = 'aviso'; e.tm = (e.golpe === 'investida' ? .85 : .7) / v; e.rep = e.golpe === 'investida' && raiva ? 2 : 1; ev('avisoChefe', e); }
  } else if (e.est === 'aviso') {
    if (e.golpe === 'investida' ? e.tm > .22 : true) e.dir += giro(e.dir, a) * min(1, dt * 6);
    if (e.tm <= 0) {
      if (g === 'onda') { e.est = 'pulo'; e.vy = 9.5; }
      else if (g === 'investida') { e.est = 'corre'; e.tm = 1.25; ev('corre', e); }
      else if (g === 'tiros') { const n = raiva ? 7 : 5; for (let k = 0; k < n; k++) { const b = a + (k - (n - 1) / 2) * .27; st.tiro.push({ x: e.x + sin(b) * f.r, y: e.y + 1.1, s: e.s + cos(b) * f.r, vx: sin(b) * 8, vs: cos(b) * 8, vy: .8, g: 1.6, vida: 2.2, brasa: e.tipo === 'krampus' }); } ev('tiro', e); cansa(1.5); }
      else if (g === 'chuva') { const n = raiva ? 9 : 6; for (let k = 0; k < n; k++) { const b = k * 2.4, r = k ? 1.6 + k * .55 : 0; st.alvo.push({ x: lim(p.x + sin(b) * r, pl.x - pl.w / 2 + 1, pl.x + pl.w / 2 - 1), s: lim(p.s + cos(b) * r, pl.s - pl.l / 2 + 1, pl.s + pl.l / 2 - 1), y: pl.y, r: 1.15, tm: .95 + k * .13, total: .95 + k * .13 }); } ev('chuva', e); cansa(2.3); }
      else if (g === 'chama') { const vivos = st.ini.filter(o => o.invocado && o.hp > 0).length; for (let k = vivos; k < 2; k++) { const c = nasce({ tipo: e.tipo === 'krampus' ? 'carvoeiro' : 'rato', pl: e.pl, x: pl.x + (k ? 1 : -1) * (pl.w / 2 - 1.5), y: pl.y, s: e.s }, 1000 + st.ini.length); c.invocado = true; c.tm = 1; st.ini.push(c); ev('susto', c); } cansa(1.6); }
    }
  } else if (e.est === 'pulo') {
    e.vy -= 24 * dt; e.y += e.vy * dt; e.x += sin(a) * min(3, d) * dt; e.s += cos(a) * min(3, d) * dt; prende(M, e, 1.4);
    if (e.y <= pl.y) { e.y = pl.y; st.onda.push({ x: e.x, y: pl.y, s: e.s, r: .6, v: 8.2, max: 11 }); if (raiva) st.onda.push({ x: e.x, y: pl.y, s: e.s, r: -4.2, v: 8.2, max: 11 }); ev('onda', e); cansa(1.7); if (d < f.r + .7 && p.y < e.y + 1 && fere(st, M, p.x - e.x, p.s - e.s, ev)) return true; }
  } else if (e.est === 'corre') {
    const w = 11.5 * v; e.x += sin(e.dir) * w * dt; e.s += cos(e.dir) * w * dt;
    if (encosta(st, M, e, f, d, ev, .1)) return true;
    if (prende(M, e, 1.2) || e.tm <= 0) { if (--e.rep > 0) { e.est = 'aviso'; e.tm = .55; } else { ev('batida', e); cansa(2.1); } }
  } else if (e.est === 'cansado' && e.tm <= 0) { e.est = 'calmo'; e.tm = f.calma / v; }
  function cansa(s) { e.est = 'cansado'; e.tm = s; e.lev = 0; }
}
