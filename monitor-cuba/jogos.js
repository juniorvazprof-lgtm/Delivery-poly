/* Cobrinha .io do Monitor Cuba. Sozinho contra o placar (simulado) ou em dois no mesmo aparelho. */
window.iniciaJogos = MC => {
'use strict';
const $ = s => document.querySelector(s), { esc, ico, D } = MC;
const cv = $('#j-tela'), x = cv.getContext('2d'), palco = $('#palco');
const CORES = [['#ffcf0d', '#ff9d00'], ['#22d3ff', '#1677ff']], COMIDA = ['#ff5a62', '#22e06a', '#ffcf0d', '#22d3ff', '#c38bff'];
const rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
let est = 'menu', duo = false, W, H, cobras = [], comida = [], minas = [], faisca = [], larg = 0, alt = 0, esc_ = 1, ult = 0, acum = 0, tempo = 0, vit = [0, 0], conta = 0, melhor = 0, avisoT;
try { melhor = +localStorage.getItem('mc-cobrinha') || 0; } catch { /* sem armazenamento */ }

/* placar simulado: os nomes são fictícios e sobem aos poucos */
const sim = D.placar.jogadores.map(([n, p]) => ({ n, p }));
const ranking = meu => [...sim, { n: 'Você', p: meu, eu: 1 }].sort((a, b) => b.p - a.p);
function placar() {
  const atual = est === 'joga' && !duo ? pontos(cobras[0]) : 0, r = ranking(Math.max(melhor, atual));
  $('#j-rank').innerHTML = r.map((j, i) => `<li class="${j.eu ? 'eu' : ''}"><i>${i + 1}</i><b>${esc(j.n)}</b><span>${j.p}</span></li>`).join('');
  if (est === 'joga' && !duo) { const p = ranking(atual).findIndex(j => j.eu), a = ranking(atual)[p - 1]; $('#j-pos').textContent = a ? `${p + 1}º · faltam ${a.p - atual + 1} para passar ${a.n}` : '1º lugar!'; }
}
setInterval(() => { const j = sim[Math.random() * sim.length | 0]; if (j.p < 600) j.p += 1 + Math.random() * 4 | 0; if (est !== 'joga') placar(); }, 5000);
setInterval(() => est === 'joga' && !duo && placar(), 400);

/* mundo */
const pontos = c => c.massa | 0, raio = c => 9 + Math.min(11, c.massa / 45);
function nasce(i) {
  const px = duo ? W / 2 : W / 2, py = duo ? (i ? H * .22 : H * .78) : H / 2, a = duo ? (i ? Math.PI / 2 : -Math.PI / 2) : -Math.PI / 2;
  return { i, ang: a, alvo: a, massa: 0, viva: true, turbo: false, escudo: 1.5, seg: Array.from({ length: 12 }, (_, k) => ({ x: px - Math.cos(a) * k * 8, y: py - Math.sin(a) * k * 8 })) };
}
const poeComida = (px = rnd(30, W - 30), py = rnd(30, H - 30), v = Math.random() < .06 ? 8 : 1) => comida.push({ x: px, y: py, v, c: COMIDA[Math.random() * 5 | 0], f: rnd(0, 6) });
function poeMina() { for (let t = 0; t < 30; t++) { const m = { x: rnd(60, W - 60), y: rnd(60, H - 60), a: rnd(0, 6.28), v: duo ? 14 : rnd(16, 40), r: 15, nova: 1.2 }; if (cobras.every(c => dist(m, c.seg[0]) > 210)) return minas.push(m); } }
function tamanho() {
  const d = Math.min(devicePixelRatio || 1, 2); larg = palco.clientWidth; alt = palco.clientHeight; if (!larg) return;
  cv.width = larg * d; cv.height = alt * d; esc_ = duo ? (W ? Math.min(larg / W, alt / H) : 1) : Math.max(.72, Math.min(1.1, larg / 620)); x.setTransform(d, 0, 0, d, 0, 0);
}
function partida(novaSerie) {
  if (novaSerie) vit = [0, 0]; MC.cheio(true); $('#j-menu').hidden = true; larg = palco.clientWidth; alt = palco.clientHeight;
  if (duo) { const e = Math.max(.55, Math.min(.8, Math.min(larg, alt) / 640)); W = larg / e; H = alt / e; } else W = H = 1700;
  comida = []; minas = []; faisca = []; tempo = 0; cobras = duo ? [nasce(0), nasce(1)] : [nasce(0)];
  for (let i = 0, n = W * H / 13000; i < n; i++) poeComida(); for (let i = 0; i < (duo ? 3 : 9); i++) poeMina();
  tamanho(); est = 'conta'; conta = 3; ult = 0; toques.clear(); hud(); if (duo || cel()) $('#j-dica').hidden = false;
  $('#j-dica').innerHTML = duo ? (matchMedia('(pointer:coarse)').matches ? '<b>Azul</b> usa a metade de cima<br><b>Amarelo</b> usa a metade de baixo' : '<b>Amarelo</b>: W A S D<br><b>Azul</b>: setas') : 'Arraste o dedo para guiar'; requestAnimationFrame(quadro);
}
const cel = () => matchMedia('(pointer:coarse)').matches;
function hud() { $('#j-hud').hidden = est === 'menu'; $('#j-turbo').hidden = duo || !cel() || est === 'menu'; $('#j-pts').innerHTML = duo ? `<em style="color:${CORES[0][0]}">${vit[0]}</em> x <em style="color:${CORES[1][0]}">${vit[1]}</em>` : cobras[0] ? pontos(cobras[0]) : 0; if (duo) $('#j-pos').textContent = 'Ganha quem fizer 3'; }
function morre(c) {
  if (!c.viva) return; c.viva = false; c.seg.forEach((s, k) => { if (k % 2 === 0) poeComida(s.x + rnd(-8, 8), s.y + rnd(-8, 8), 2); });
  for (let i = 0; i < 40; i++) faisca.push({ x: c.seg[0].x, y: c.seg[0].y, a: rnd(0, 6.28), v: rnd(40, 260), t: 1, c: CORES[c.i][i % 2] });
  if (navigator.vibrate) navigator.vibrate(80);
}
function passo(dt) {
  tempo += dt;
  for (const c of cobras) {
    if (!c.viva) continue; c.escudo -= dt; let d = Math.atan2(Math.sin(c.alvo - c.ang), Math.cos(c.alvo - c.ang)); c.ang += Math.max(-5 * dt, Math.min(5 * dt, d));
    const tb = c.turbo && c.massa > 4, v = tb ? 270 : 150; if (tb) { c.massa -= 5 * dt; if (Math.random() < dt * 5) { const f = c.seg[c.seg.length - 1]; poeComida(f.x, f.y, 1); } }
    const h = c.seg[0]; h.x += Math.cos(c.ang) * v * dt; h.y += Math.sin(c.ang) * v * dt;
    for (let k = 1; k < c.seg.length; k++) { const a = c.seg[k - 1], b = c.seg[k], q = dist(a, b); if (q > 8) { b.x = a.x + (b.x - a.x) * 8 / q; b.y = a.y + (b.y - a.y) * 8 / q; } }
    const n = Math.min(150, 12 + c.massa / 2.2 | 0); while (c.seg.length < n) c.seg.push({ ...c.seg[c.seg.length - 1] }); c.seg.length = n;
    const r = raio(c);
    comida = comida.filter(f => { const q = dist(f, h); if (q < r + 9) { c.massa += f.v; return false; } if (q < r + 42) { f.x += (h.x - f.x) * dt * 7; f.y += (h.y - f.y) * dt * 7; } return true; });
  }
  const mortas = cobras.filter(c => { if (!c.viva) return false; const h = c.seg[0], r = raio(c); if (h.x < r || h.y < r || h.x > W - r || h.y > H - r) return true; if (c.escudo > 0) return false; if (minas.some(m => m.nova <= 0 && dist(m, h) < m.r + r * .7)) return true; return cobras.some(o => o !== c && o.viva && o.seg.some((s, k) => dist(s, h) < r * .65 + raio(o) * .8 && (k > 1 || o.massa >= c.massa))); });
  mortas.forEach(morre);
  minas.forEach(m => { m.nova -= dt; m.x += Math.cos(m.a) * m.v * dt; m.y += Math.sin(m.a) * m.v * dt; if (m.x < 30 || m.x > W - 30) m.a = Math.PI - m.a; if (m.y < 30 || m.y > H - 30) m.a = -m.a; m.x = Math.max(30, Math.min(W - 30, m.x)); m.y = Math.max(30, Math.min(H - 30, m.y)); });
  while (comida.length < W * H / 15000) poeComida();
  if (minas.length < (duo ? 3 + tempo / 12 : Math.min(42, 9 + pontos(cobras[0]) / 9))) poeMina();
  if (mortas.length) setTimeout(fim, 900);
}
function quadro(t) {
  if (est !== 'joga' && est !== 'conta') return; const dt = Math.min(.05, (t - (ult || t)) / 1000); ult = t;
  if (est === 'conta') { conta -= dt * 1.4; if (conta <= 0) { est = 'joga'; $('#j-dica').hidden = true; placar(); } }
  else { acum += dt; while (acum >= 1 / 60) { passo(1 / 60); acum -= 1 / 60; } if (!duo) $('#j-pts').textContent = pontos(cobras[0]); }
  faisca = faisca.filter(f => { f.t -= dt * 1.3; f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt; return f.t > 0; });
  desenha(t / 1000); requestAnimationFrame(quadro);
}
function desenha(t) {
  const h = cobras[0].seg[0], ox = duo ? (larg - W * esc_) / 2 : larg / 2 - h.x * esc_, oy = duo ? (alt - H * esc_) / 2 : alt / 2 - h.y * esc_;
  x.fillStyle = '#020811'; x.fillRect(0, 0, larg, alt); x.save(); x.translate(ox, oy); x.scale(esc_, esc_);
  const g = x.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * .7); g.addColorStop(0, '#0a2f55'); g.addColorStop(1, '#04162b'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#4aa3d81c'; x.lineWidth = 1; x.beginPath(); for (let a = 0; a <= W; a += 60) { x.moveTo(a, 0); x.lineTo(a, H); } for (let a = 0; a <= H; a += 60) { x.moveTo(0, a); x.lineTo(W, a); } x.stroke();
  x.strokeStyle = '#4aa3d826'; for (const r of [150, 300, 450]) { x.beginPath(); x.arc(W / 2, H / 2, r, 0, 7); x.stroke(); }
  x.strokeStyle = '#e3121b'; x.lineWidth = 7; x.strokeRect(0, 0, W, H);
  const mx = -ox / esc_ - 40, my = -oy / esc_ - 40, vis = p => p.x > mx && p.y > my && p.x < mx + larg / esc_ + 80 && p.y < my + alt / esc_ + 80;
  for (const f of comida) if (vis(f)) { const r = (f.v > 3 ? 9 : f.v > 1 ? 6 : 4.5) + Math.sin(t * 4 + f.f); x.globalAlpha = .25; x.fillStyle = f.v > 3 ? '#ffcf0d' : f.c; x.beginPath(); x.arc(f.x, f.y, r * 2, 0, 7); x.fill(); x.globalAlpha = 1; x.beginPath(); x.arc(f.x, f.y, r, 0, 7); x.fill(); }
  for (const m of minas) if (vis(m)) { x.save(); x.translate(m.x, m.y); x.rotate(t * .6); x.globalAlpha = m.nova > 0 ? .35 : 1; x.strokeStyle = '#8fa0ae'; x.lineWidth = 4; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); x.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); } x.stroke(); x.fillStyle = '#26313c'; x.beginPath(); x.arc(0, 0, 15, 0, 7); x.fill(); x.lineWidth = 2; x.stroke(); x.fillStyle = Math.sin(t * 6 + m.r) > 0 ? '#ff3a43' : '#6b1015'; x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fill(); x.restore(); }
  for (const c of cobras) if (c.viva) {
    const r = raio(c), [a, b] = CORES[c.i], s = c.seg; x.lineCap = x.lineJoin = 'round'; if (c.escudo > 0) x.globalAlpha = .55 + Math.sin(t * 18) * .3;
    const fio = (w, cor) => { x.strokeStyle = cor; x.lineWidth = w; x.beginPath(); x.moveTo(s[0].x, s[0].y); for (let k = 1; k < s.length; k++) x.lineTo(s[k].x, s[k].y); x.stroke(); };
    if (c.turbo && c.massa > 4) fio(r * 3.2, a + '40'); fio(r * 2 + 4, '#021020'); fio(r * 2, b); x.setLineDash([r, r * 1.9]); fio(r * 1.45, a); x.setLineDash([]);
    x.save(); x.translate(s[0].x, s[0].y); x.rotate(c.ang); x.fillStyle = a; x.beginPath(); x.arc(0, 0, r * 1.15, 0, 7); x.fill();
    for (const l of [-1, 1]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(r * .6, l * r * .55, r * .38, 0, 7); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(r * .75, l * r * .55, r * .19, 0, 7); x.fill(); }
    x.fillStyle = '#f3e3bd'; x.beginPath(); x.ellipse(-r * .35, 0, r * .85, r * 1.1, 0, 0, 7); x.fill(); x.fillStyle = '#1b1b1b'; x.beginPath(); x.arc(-r * .35, 0, r * .62, 0, 7); x.fill(); x.fillStyle = '#fff4d6'; x.beginPath(); x.arc(-r * .35, 0, r * .5, 0, 7); x.fill(); x.restore(); x.globalAlpha = 1; // chapéu panamá
  }
  for (const f of faisca) { x.globalAlpha = f.t; x.fillStyle = f.c; x.beginPath(); x.arc(f.x, f.y, 5 * f.t + 1, 0, 7); x.fill(); } x.globalAlpha = 1; x.restore();
  for (const j of toques.values()) { x.strokeStyle = '#ffffff50'; x.lineWidth = 2; x.beginPath(); x.arc(j.ox, j.oy, 42, 0, 7); x.stroke(); x.fillStyle = '#ffffff60'; x.beginPath(); x.arc(j.x, j.y, 17, 0, 7); x.fill(); }
  if (est === 'conta') { x.fillStyle = '#fff'; x.font = '800 90px "Noto Sans MC",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#000'; x.shadowBlur = 20; x.fillText(Math.max(1, Math.ceil(conta)), larg / 2, alt / 2 - 90); x.shadowBlur = 0; }
}

/* controles: direcional onde o dedo encosta; mouse; teclado */
const toques = new Map(), tecla = new Set(), joga = () => est === 'joga' || est === 'conta';
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { if (!joga()) return; e.preventDefault(); const [a, b] = pos(e); if (e.pointerType === 'mouse') { if (!duo) cobras[0].turbo = true; return; } cv.setPointerCapture(e.pointerId); toques.set(e.pointerId, { ox: a, oy: b, x: a, y: b, i: duo && b < alt / 2 ? 1 : 0 }); });
cv.addEventListener('pointermove', e => { if (!joga()) return; const [a, b] = pos(e); if (e.pointerType === 'mouse') { if (!duo) cobras[0].alvo = Math.atan2(b - alt / 2, a - larg / 2); return; } const j = toques.get(e.pointerId); if (!j) return; j.x = a; j.y = b; const q = Math.hypot(a - j.ox, b - j.oy); if (q > 9 && cobras[j.i]) cobras[j.i].alvo = Math.atan2(b - j.oy, a - j.ox); if (q > 42) { j.ox = a - (a - j.ox) * 42 / q; j.oy = b - (b - j.oy) * 42 / q; } });
['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, e => { toques.delete(e.pointerId); if (e.pointerType === 'mouse' && cobras[0]) cobras[0].turbo = false; }));
const tb = $('#j-turbo'); tb.onpointerdown = e => { e.preventDefault(); if (cobras[0]) cobras[0].turbo = true; }; ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => tb.addEventListener(t, () => cobras[0] && (cobras[0].turbo = false))); tb.oncontextmenu = e => e.preventDefault();
const T = { KeyW: [0, 0, -1], KeyS: [0, 0, 1], KeyA: [0, -1, 0], KeyD: [0, 1, 0], ArrowUp: [1, 0, -1], ArrowDown: [1, 0, 1], ArrowLeft: [1, -1, 0], ArrowRight: [1, 1, 0] };
function teclas(e, v) {
  if (!joga() || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !(T[e.code] || e.code === 'Space')) return; e.preventDefault(); v ? tecla.add(e.code) : tecla.delete(e.code);
  if (e.code === 'Space') { if (!duo) cobras[0].turbo = v; return; }
  cobras.forEach((c, i) => { let a = 0, b = 0; tecla.forEach(k => { const d = T[k]; if (d && (!duo || d[0] === i)) { a += d[1]; b += d[2]; } }); if (a || b) c.alvo = Math.atan2(b, a); });
}
addEventListener('keydown', e => teclas(e, true)); addEventListener('keyup', e => teclas(e, false));

/* telas */
const menu = h => { $('#j-menu').innerHTML = h; $('#j-menu').hidden = false; $('#j-menu').querySelectorAll('[data-j]').forEach(b => b.onclick = () => acao(b.dataset.j)); };
const anuncio = `<button class="j-ad" data-j="ad"><img src="${MC.img('pulso')}" alt=""><span><small>Publicidade</small>Pulso, energia para mais uma</span></button>`;
let ultimo = 0;
function acao(a) {
  if (a === 'solo' || a === 'duo') { duo = a === 'duo'; partida(true); } else if (a === 'denovo') partida(false); else if (a === 'inicio') inicio(); else if (a === 'volta') { est = 'joga'; ult = 0; $('#j-menu').hidden = true; MC.cheio(true); requestAnimationFrame(() => { tamanho(); requestAnimationFrame(quadro); }); }
  else if (a === 'ad') MC.dialogo('<h2>Publicidade</h2><p>Anúncio fictício, exibido só entre as partidas.</p>');
  else if (a === 'chat') { MC.fala(`Fiz ${ultimo} pontos na cobrinha! 🐍 Quem passa?`); inicio(); }
  else if (a === 'premio') { MC.premio(`Fiz ${ultimo} pontos na cobrinha! Quem me passa?`); inicio(); }
}
function inicio() {
  est = 'menu'; $('#j-aviso').hidden = true; x.clearRect(0, 0, cv.width, cv.height); hud(); $('#j-dica').hidden = true; MC.cheio(false);
  menu(`<div class="j-logo"><span>Cobrinha</span> <em>.io</em></div><p>Coma as luzes, cresça e desvie das minas.</p><button class="amarelo" data-j="duo">2 jogadores neste aparelho</button><button class="borda" data-j="solo">Jogar sozinho pelo placar</button>${melhor ? `<small>Seu recorde: ${melhor}</small>` : ''}`); placar();
}
function pausa() { if (!joga()) return; est = 'pausa'; toques.clear(); menu('<h2>Pausado</h2><button class="amarelo" data-j="volta">Continuar</button><button class="borda" data-j="inicio">Sair da partida</button>'); }
function fim() {
  if (est !== 'joga') return; est = 'fim'; toques.clear();
  if (duo) {
    const v = cobras.find(c => c.viva); if (v) vit[v.i]++; hud(); const n = ['Amarelo', 'Azul'], g = vit.findIndex(k => k >= 3);
    return menu(`<h2>${g >= 0 ? `${n[g]} venceu a partida!` : v ? `Ponto do ${n[v.i].toLowerCase()}` : 'Bateram juntos'}</h2><div class="j-vs"><b style="color:${CORES[0][0]}">${vit[0]}</b> x <b style="color:${CORES[1][0]}">${vit[1]}</b></div><button class="amarelo" data-j="${g >= 0 ? 'duo' : 'denovo'}">${g >= 0 ? 'Revanche' : 'Próxima rodada'}</button><button class="borda" data-j="inicio">Sair</button>${g >= 0 ? anuncio : ''}`);
  }
  ultimo = pontos(cobras[0]); const rec = ultimo > melhor; if (rec) { melhor = ultimo; try { localStorage.setItem('mc-cobrinha', melhor); } catch { /* sem armazenamento */ } }
  const p = ranking(ultimo).findIndex(j => j.eu) + 1; placar();
  menu(`<h2>${rec ? 'Novo recorde!' : 'Fim de jogo'}</h2><div class="j-vs">${ultimo}</div><p>${p}º lugar no placar simulado${p <= 3 ? '. Você ganhou 1 minuto de mensagem destacada!' : '. Chegue ao top 3 e ganhe uma mensagem destacada.'}</p><button class="amarelo" data-j="denovo">Jogar de novo</button>${p <= 3 ? '<button class="borda" data-j="premio">Usar minha mensagem destacada</button>' : '<button class="borda" data-j="chat">Desafiar no chat</button>'}<button class="j-sai" data-j="inicio">Voltar</button>${anuncio}`);
}
$('#j-pausa').onclick = pausa;
document.addEventListener('visibilitychange', () => document.hidden && pausa());
new ResizeObserver(() => { if (est !== 'menu' && palco.clientWidth) { tamanho(); if (est !== 'joga' && est !== 'conta' && cobras.length) desenha(0); } }).observe(palco);
inicio();
return {
  saiu: pausa,
  noticia(t, d) { if (document.body.dataset.aba !== 'jogos') return; const a = $('#j-aviso'); a.innerHTML = `<b>${esc(t)}</b> ${esc(d)}`; a.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => a.hidden = true, 5000); },
  _teste: location.hash === '#teste' && { get e() { return { est, duo, vit, cobras, minas, W, H }; }, massa(v) { cobras[0].massa = v; }, bate(i) { cobras[i].seg[0].x = -50; } }
};
};
