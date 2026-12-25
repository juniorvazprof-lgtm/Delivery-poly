import { Mundo, N, B, INFO, cubo, trocavel } from './mundo.js';
import { miraPor, miraTira } from './mira.js';
import { casas, FORMAS } from './formas.js';
import { Cena, PASSO_GIRO } from './cena.js';
import * as Tx from './texturas.js';
import * as Som from './som.js';

const $ = id => document.getElementById(id);
const CHAVE = 'vale-dos-blocos-1';
const SLOTS = [{ k: 'tabua', b: B.tabua, nome: 'Tábua' }, { k: 'tronco', b: B.tronco, nome: 'Tronco' }, { k: 'pedra', b: B.pedra, nome: 'Pedra' }, { k: 'telha', b: B.telha, nome: 'Telha' }, { k: 'janela', b: B.janela, nome: 'Janela' }, { k: 'cerca', b: B.cerca, nome: 'Cerca' }, { k: 'terra', b: B.grama, nome: 'Terra' }, { k: 'tocha', b: B.tocha, nome: 'Tocha' }];
const ONDE = { tabua: 'quebre as folhas das árvores', tronco: 'quebre troncos', janela: 'pegue as da casa', cerca: 'pegue as da horta', terra: 'quebre o chão', pedra: 'quebre pedras', telha: 'quebre telhas', tocha: 'quebre o minério laranja' };

const m = new Mundo();
const h = { x: 24.5, y: 5, z: 24.5, vy: 0, ang: Math.PI * .3, chao: true, vida: 6, cura: 0, topo: 5, anda: 0, golpe: 0, passo: 0 };
const COMECO = { tabua: 200, tronco: 60, pedra: 200, telha: 150, janela: 30, cerca: 40, terra: 80, tocha: 20 };
let bolsa = { ...COMECO };
let modo = 'por', forma = 'bloco', altura = 3;   // o botão grande alterna 'por' e 'tirar'
let slot = 0, historia = [], ultima = null, antes = null, pausado = false, licao = 0;

// ---------- guardar ----------
let porSalvar = false;
function salva() {
  porSalvar = false;
  try {
    const d = []; for (let i = 0; i < m.b.length; i++) if (m.b[i] !== m.original[i]) d.push(i, m.b[i]);
    localStorage.setItem(CHAVE, JSON.stringify({ v: 2, d, bolsa, slot, licao, h: [h.x, h.y, h.z], som: Som.ligado }));
  } catch { /* sem armazenamento: joga assim mesmo */ }
}
try {
  const s = JSON.parse(localStorage.getItem(CHAVE));
  if (s) { for (let i = 0; i < s.d.length; i += 2) m.b[s.d[i]] = s.d[i + 1]; m.luz(); if (s.v === 2) { Object.assign(bolsa, s.bolsa); slot = s.slot; licao = s.licao; } else for (const k in s.bolsa) bolsa[k] = Math.max(bolsa[k], s.bolsa[k]); [h.x, h.y, h.z] = s.h; h.topo = h.y; Som.liga(s.som !== false); }
} catch { /* começa do zero */ }
addEventListener('pagehide', () => porSalvar && salva());

const cena = new Cena($('tela'), m);

// ---------- mexer no mundo ----------
const ocupado = (x, y, z) => x + 1 > h.x - .28 && x < h.x + .28 && z + 1 > h.z - .28 && z < h.z + .28 && y + 1 > h.y + .02 && y < h.y + 1.5;
function aplica(L) {
  for (const [i] of L) cena.suja(i % N, ((i / N) | 0) % N);
  faltaLuz = true; porSalvar = true;
}
let faltaLuz = false;   // luz e minimapa ficam para o quadro seguinte: o bloco aparece na hora
function poe(c) {
  const s = SLOTS[slot];
  if (!c || !s.b || ocupado(...c) || !trocavel(m.em(...c))) return false;
  if (bolsa[s.k] < 1) { avisa(`Acabou: ${ONDE[s.k]}.`, 2.5); Som.nao(); return false; }
  const L = m.muda(...c, s.b);
  bolsa[s.k]--; historia.push({ L, k: s.k, n: -1 }); if (historia.length > 60) historia.shift();
  antes = ultima; ultima = c;
  aplica(L); cena.pousou(...c, s.b); Som.poe(s.b); navigator.vibrate?.(12);
  h.golpe = 1; mostraBolsa(); aprende(1);
  return true;
}
// casas do arrasto que dá mesmo para preencher
const cabem = L => L.filter(c => m.dentro(...c) && trocavel(m.em(...c)) && !ocupado(...c)).slice(0, 400);
function ergue(L) {
  const s = SLOTS[slot], falta = L.length - bolsa[s.k];
  if (falta > 0) { L = L.slice(0, bolsa[s.k]); avisa(`Faltaram ${falta}: ${ONDE[s.k]}.`, 3); }
  if (!L.length) { Som.nao(); return; }
  const T = []; for (const c of L) T.push(...m.muda(...c, s.b));
  bolsa[s.k] -= L.length; historia.push({ L: T, k: s.k, n: -L.length }); if (historia.length > 60) historia.shift();
  ultima = antes = null; aplica(T); L.forEach((c, i) => i % Math.ceil(L.length / 12) === 0 && cena.pousou(...c, s.b));
  for (let i = 0; i < Math.min(5, L.length); i++) setTimeout(() => Som.poe(s.b), i * 45);
  navigator.vibrate?.(20); h.golpe = 1; mostraBolsa(); aprende(1); aprende(3);
}
function tira(c) {
  const b = m.em(...c), I = INFO[b];
  if (!b || b === B.base || b === B.agua) return;
  const L = m.muda(...c, 0), da = I.da;
  historia.push({ L, k: da?.[0], n: da ? da[1] : 0 }); if (historia.length > 60) historia.shift();
  if (da) { bolsa[da[0]] += da[1]; cena.junta(...c, SLOTS.find(s => s.k === da[0]).b, () => { mostraBolsa(da[0]); Som.pega(); }); }
  aplica(L); cena.quebrou(...c, b); Som.quebra(b); navigator.vibrate?.(18);
  ultima = antes = null; aprende(2);
}
function desfaz() {
  const a = historia.pop(); if (!a) return;
  for (const [i, era] of a.L.slice().reverse()) m.b[i] = era;
  if (a.k) bolsa[a.k] = Math.max(0, bolsa[a.k] - a.n);
  ultima = antes = null; aplica(a.L); mostraBolsa(); Som.encaixa();
  for (let k = 0; k < 4 && corpo(h.x, h.y, h.z); k++) h.y++;   // o bloco voltou onde a pessoa estava
}

// ---------- barra, dicas, mapa ----------
SLOTS.forEach((s, i) => {
  const b = document.createElement('button'); b.setAttribute('aria-label', s.nome); b.title = s.nome;
  b.append(Tx.icone(s.b, 96), document.createElement('span'));
  $('barra').append(b); s.el = b;
  b.addEventListener('pointerdown', e => { e.preventDefault(); escolhe(i); if (s.b) comeca(e, true); });
  b.addEventListener('click', () => escolhe(i));
});
$('modo').querySelector('canvas').getContext('2d').drawImage(Tx.picareta(64, '#ffffff'), 0, 0);
function troca(v) {
  if (v === modo) return;
  modo = v; larga(); const t = v === 'tirar';
  document.body.classList.toggle('destruir', t); $('modo').lastElementChild.textContent = t ? 'Destruir' : 'Construir';
  $('modo').setAttribute('aria-pressed', t); cena.segura(t ? 0 : SLOTS[slot].b); Som.encaixa();
}
$('modo').onclick = () => { Som.acorda(); troca(modo === 'por' ? 'tirar' : 'por'); };
// ---------- roda de construção ----------
// Toque no botão e escolha, ou segure, deslize na direção da forma e solte.
const passoRoda = Math.PI * 2 / FORMAS.length, roda = { id: null, x: 0, y: 0, mira: -1, abriu: false };
{
  const svg = $('roda').querySelector('svg'), P = (r, a) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`, NS = 'http://www.w3.org/2000/svg';
  const novoSvg = (t, o) => { const e = document.createElementNS(NS, t); for (const k in o) e.setAttribute(k, o[k]); svg.append(e); return e; };
  FORMAS.forEach(([k, nome], i) => {
    const a = (i - .5) * passoRoda + .025, b = (i + .5) * passoRoda - .025, x = Math.sin(i * passoRoda) * 66, y = -Math.cos(i * passoRoda) * 66;
    novoSvg('path', { d: `M${P(34, a)}L${P(98, a)}A98 98 0 0 1 ${P(98, b)}L${P(34, b)}A34 34 0 0 0 ${P(34, a)}Z`, 'data-k': k, role: 'button', tabindex: 0, 'aria-label': nome });
    novoSvg('image', { href: Tx.miniatura(k, 96).toDataURL(), x: x - 18, y: y - 24, width: 36, height: 36 });
    novoSvg('text', { x, y: y + 22 }).textContent = nome;
  });
  $('roda').addEventListener('keydown', e => { const i = [...svg.querySelectorAll('path')].indexOf(e.target); if (i >= 0 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); pegaForma(i); } });
}
const setor = (dx, dy) => ((Math.round(Math.atan2(dx, -dy) / passoRoda) % FORMAS.length) + FORMAS.length) % FORMAS.length;
function miraRoda(i) {
  if (i === roda.mira) return;
  roda.mira = i; $('roda').querySelectorAll('path').forEach((p, k) => p.classList.toggle('mira', k === i)); if (i >= 0) { Som.encaixa(); navigator.vibrate?.(4); }
}
function abreRoda(v) { $('roda').hidden = !v; $('forma').setAttribute('aria-expanded', v); roda.id = null; miraRoda(-1); if (v) { larga(); mostraForma(); } }
function pegaForma(i) { troca('por'); forma = FORMAS[i][0]; mostraForma(); abreRoda(false); Som.encaixa(); if (forma !== 'bloco') avisa(`${FORMAS[i][1]}: arraste de um canto ao outro.`, 3); }
function mostraForma() {
  $('forma').replaceChildren(Tx.miniatura(forma, 96)); $('forma').setAttribute('aria-label', 'Forma: ' + FORMAS.find(f => f[0] === forma)[1]);
  $('roda').querySelectorAll('path').forEach(p => p.classList.toggle('on', p.dataset.k === forma)); $('alt').querySelector('b').textContent = altura;
}
$('forma').addEventListener('pointerdown', e => {
  e.preventDefault(); Som.acorda(); if (!$('roda').hidden) return abreRoda(false);
  abreRoda(true); Object.assign(roda, { id: e.pointerId, x: e.clientX, y: e.clientY });
});
$('forma').addEventListener('click', e => { if (e.detail === 0) abreRoda($('roda').hidden); });   // teclado
$('roda').addEventListener('pointerdown', e => {
  if (e.target.closest('#alt')) return;
  const r = $('roda').firstElementChild.getBoundingClientRect(), dx = e.clientX - r.x - r.width / 2, dy = e.clientY - r.y - r.height / 2;
  Math.hypot(dx, dy) > r.width * .52 ? abreRoda(false) : pegaForma(setor(dx, dy));
});
$('alt').onclick = () => { altura = altura === 5 ? 2 : altura + 1; forma = 'parede'; troca('por'); mostraForma(); Som.encaixa(); };
addEventListener('pointermove', e => { if (e.pointerId !== roda.id) return; const dx = e.clientX - roda.x, dy = e.clientY - roda.y; miraRoda(Math.hypot(dx, dy) > 26 ? setor(dx, dy) : -1); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId !== roda.id) return; roda.id = null; if (roda.mira >= 0 && t === 'pointerup') pegaForma(roda.mira); });
function mostraBolsa(pulo) {
  for (const s of SLOTS) { s.el.lastChild.textContent = bolsa[s.k]; s.el.classList.toggle('zero', bolsa[s.k] < 1); if (s.k === pulo) { s.el.classList.remove('pula'); void s.el.offsetWidth; s.el.classList.add('pula'); } }
  $('desfaz').disabled = !historia.length;
}
function escolhe(i) { if (i !== slot) { ultima = antes = null; porSalvar = true; } slot = i; troca('por'); SLOTS.forEach((s, k) => s.el.classList.toggle('on', k === i)); cena.segura(SLOTS[i].b); }
let tDica = 0;
function avisa(t, dur) { $('dica').textContent = t; $('dica').classList.add('on'); tDica = dur; }
const toque = matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('mouse', !toque);
const LICAO = toque
  ? ['Arraste um bloco da barra até o vale e solte para colocar.', 'Toque em Construir para mudar para Destruir. Depois segure o dedo em um bloco.', 'Toque no botão redondo e escolha Parede. Arraste na diagonal: sai um cômodo.', '']
  : ['Escolha um bloco na barra e clique no vale para colocar.', 'Segure o botão direito em um bloco para quebrar.', 'Toque no botão redondo e escolha Parede. Arraste na diagonal: sai um cômodo.', ''];
function aprende(n) { if (licao === n - 1) { licao = n; avisa(LICAO[n], n === 3 ? .01 : 1e9); porSalvar = true; } }
if (licao < 3) avisa(LICAO[licao], 1e9);

const mg = document.querySelector('#mapa canvas').getContext('2d');
function pintaMapa() {
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    let y = 15; while (y > 0 && !(cubo(m.em(x, y, z)) || m.em(x, y, z) === B.agua)) y--;
    const b = m.em(x, y, z); mg.fillStyle = INFO[b]?.cor || '#000'; mg.fillRect(x, z, 1, 1);
    if (b !== B.agua) { mg.fillStyle = y > 5 ? `rgba(255,255,255,${(y - 5) * .04})` : `rgba(0,0,0,${(5 - y) * .05 + .04})`; mg.fillRect(x, z, 1, 1); }
  }
}
function coracoes() { $('vida').firstElementChild.style.width = h.vida / 6 * 100 + '%'; $('vida').setAttribute('aria-valuenow', h.vida); }

// ---------- dedos e mouse ----------
// Um gesto de cada vez no vale: 'por' (arrasta o cubo), 'tirar' (segura) ou pinça de zoom.
const G = { id: null, modo: null, x: 0, y: 0, x0: 0, y0: 0, folga: 0, toque: false, alvo: null, prog: 0, daBarra: false, saiu: true };
const dedos = new Map(); let pinca = 0, meio = null, rato = null;
const barraTopo = () => $('barra').getBoundingClientRect().top - 2;
function comeca(e, daBarra, forca) {
  Som.acorda();
  if (pausado || G.id !== null) return;
  const qual = forca || (daBarra ? 'por' : modo);
  Object.assign(G, { id: e.pointerId, modo: qual, forma: qual === 'por' && !daBarra && forma !== 'bloco' && SLOTS[slot].b !== B.tocha ? forma : null, ini: null, cels: null, longe: 0, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, folga: 0, toque: e.pointerType !== 'mouse', alvo: null, prog: 0, daBarra, saiu: !daBarra });
}
const larga = () => { G.id = null; G.cels = G.ini = G.forma = null; $('medida').hidden = true; G.modo = null; G.alvo = null; G.prog = 0; };
$('tela').addEventListener('pointerdown', e => {
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) { larga(); const [a, b] = [...dedos.values()]; meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; pinca = Math.hypot(a[0] - b[0], a[1] - b[1]) * cena.zoomQuer; return; }
  if (dedos.size === 1) comeca(e, false, e.button === 2 ? 'tirar' : null);
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') rato = e.target === $('tela') ? [e.clientX, e.clientY] : null;
  if (dedos.has(e.pointerId)) {
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2 && pinca) {
      const [a, b] = [...dedos.values()], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P = cena.puxa;
      if (lupa) {   // o ponto entre os dedos fica no lugar enquanto aproxima
        const era = cena.zoomQuer; cena.zoomQuer = limZ(pinca / Math.max(30, Math.hypot(a[0] - b[0], a[1] - b[1])));
        const k = (era - cena.zoomQuer) / (cena.cel * cena.zoom); P.x = lim(P.x + (q[0] - cena.w / 2) * k); P.y = lim(P.y + (q[1] - cena.h / 2) * k / .65);
      }
      P.x = lim(P.x - (q[0] - meio[0]) / cena.cel); P.y = lim(P.y - (q[1] - meio[1]) / cena.cel / .65); meio = q; cena.solto = true;
    }
  }
  if (e.pointerId === alav.id) return moveAlavanca(e);
  if (e.pointerId !== G.id) return;
  G.x = e.clientX; G.y = e.clientY;
  // o cubo sobe um pouco acima do dedo conforme ele arrasta, para a mão não tapar
  G.longe = Math.max(G.longe, Math.hypot(G.x - G.x0, G.y - G.y0));
  if (G.toque && G.modo === 'por' && !G.forma) G.folga = Math.max(G.folga, Math.min(Math.max(36, Math.min(62, cena.h * .13)), Math.max(0, Math.hypot(G.x - G.x0, G.y - G.y0) - 10) * .8));
  if (G.daBarra && G.y - G.folga < barraTopo()) G.saiu = true;
});
// Lupa: ligada, dois dedos aproximam; desligada, a vista volta ao normal
let lupa = false;
const limZ = v => Math.min(1.7, Math.max(.32, v));
function mudaLupa(v, z = .62) {
  lupa = v; $('lupa').classList.toggle('on', v); $('lupa').setAttribute('aria-pressed', v);
  cena.zoomQuer = v ? z : 1; if (!v) cena.solto = false; pinca = 0;
  if (v && z === .62) avisa(toque ? 'Abra dois dedos para aproximar. Toque na lupa de novo para voltar.' : 'Use a roda do mouse. Clique na lupa de novo para voltar.', 4);
}
const lim = v => Math.max(-10, Math.min(10, v));
function solta(e) {
  dedos.delete(e.pointerId); if (dedos.size < 2) pinca = 0;
  if (e.pointerId === alav.id) { alav.id = null; alav.x = alav.y = 0; $('alavanca').firstElementChild.style.transform = ''; }
  if (e.pointerId !== G.id) return;
  if (G.modo === 'por' && e.type === 'pointerup' && G.saiu) { atualizaMira(); if (G.cels) ergue(G.cels); else if (G.alvo) poe(G.alvo); else if (!naBarra()) Som.nao(); }
  larga();
}
addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (pausado) return; const z = limZ(cena.zoomQuer * (e.deltaY > 0 ? 1.1 : .91)); lupa ? cena.zoomQuer = z : mudaLupa(true, z); }, { passive: true });
for (const t of ['touchmove', 'gesturestart']) document.addEventListener(t, e => { if (!e.target.closest?.('#painel')) e.preventDefault(); }, { passive: false });

const naBarra = () => { const r = $('barra').getBoundingClientRect(); return G.y > r.top + 14 && G.x > r.left - 8 && G.x < r.right + 8; };
const ctx = () => ({ raio: (x, y) => cena.raio(x, y), ponto: (x, y, z) => cena.ponto(x, y, z), cel: cena.cel, folga: G.toque ? cena.cel * .32 : 0, bloco: SLOTS[slot].b, atual: G.alvo, ultima, antes, ocupado, preso: G.prog > 0 });
// arrasto de linha, parede, piso ou telhado: o começo fica preso e o fim segue o dedo na mesma altura
const noPlano = y => { const [o, d] = cena.raio(G.x, G.y), t = (y - o[1]) / d[1]; return [o[0] + d[0] * t, o[2] + d[2] * t]; };
function miraForma() {
  if (!G.ini) {
    G.ini = miraPor(m, G.x, G.y, ctx()); if (!G.ini) return null;
    const p = noPlano(G.ini[1]); G.dif = [G.ini[0] + .5 - p[0], G.ini[2] + .5 - p[1]];
  }
  if (naBarra()) { G.alvo = G.cels = null; $('medida').hidden = true; return null; }
  const p = noPlano(G.ini[1]), f = [Math.floor(p[0] + G.dif[0]), G.ini[1], Math.floor(p[1] + G.dif[1])], chave = f.join();
  if (!G.cels || chave !== G.chave) {
    if (G.cels) { Som.encaixa(); if (G.toque) navigator.vibrate?.(4); }
    const r = casas(G.forma, G.ini, f, altura); G.chave = chave; G.cels = cabem(r.L); G.alvo = f;
    const el = $('medida'); el.textContent = `${Math.max(r.w, r.d)} × ${Math.min(r.w, r.d)}  ·  ${G.cels.length}`; el.classList.toggle('falta', G.cels.length > bolsa[SLOTS[slot].k]);
  }
  const el = $('medida'); el.hidden = false; el.style.transform = `translate(${Math.max(60, Math.min(cena.w - 60, G.x))}px,${Math.max(70, G.y - 74)}px) translateX(-50%)`;
  return G.alvo;
}
function atualizaMira() {
  const era = G.alvo;
  if (G.forma) return miraForma();
  if (G.modo === 'por') G.alvo = !G.saiu || naBarra() ? null : miraPor(m, G.x, G.y - G.folga, ctx());
  else if (G.modo === 'tirar') G.alvo = miraTira(m, G.x, G.y, ctx());
  const mudou = G.alvo && (!era || era.some((v, k) => v !== G.alvo[k]));
  if (mudou) { G.prog = 0; if (G.modo === 'por') { cena.pulso = 1; Som.encaixa(); if (G.toque) navigator.vibrate?.(4); } }
  return G.alvo;
}

const alav = { id: null, x: 0, y: 0 };
$('alavanca').addEventListener('pointerdown', e => { Som.acorda(); alav.id = e.pointerId; moveAlavanca(e); });
function moveAlavanca(e) {
  const r = $('alavanca').getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .72), y = (e.clientY - r.top - R) / (R * .72);
  const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
  alav.x = d < .16 ? 0 : x; alav.y = d < .16 ? 0 : y;
  $('alavanca').firstElementChild.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`;
}
const T = new Set();
const novo = new Set();
const TECLA = { KeyW: 'c', ArrowUp: 'c', KeyS: 'b', ArrowDown: 'b', KeyA: 'e', ArrowLeft: 'e', KeyD: 'd', ArrowRight: 'd', Space: 'pula', KeyE: 'por', KeyQ: 'tirar' };
addEventListener('keydown', e => {
  if (e.repeat) return; Som.acorda();
  if (e.code === 'Escape') return $('roda').hidden ? pausa(!pausado) : abreRoda(false);
  if (pausado) return;
  if (e.code === 'KeyR') abreRoda($('roda').hidden);
  if (e.code === 'KeyZ') desfaz(); if (e.code === 'KeyG') gira(); if (e.code === 'KeyF') mudaLupa(!lupa);
  if (e.code === 'KeyX') troca(modo === 'por' ? 'tirar' : 'por');
  if (/^Digit[1-8]$/.test(e.code)) escolhe(+e.code[5] - 1);
  if (TECLA[e.code]) { T.add(TECLA[e.code]); novo.add(TECLA[e.code]); if (e.code === 'Space') e.preventDefault(); }
});
addEventListener('keyup', e => T.delete(TECLA[e.code]));
addEventListener('blur', () => { T.clear(); larga(); dedos.clear(); });

// tela cheia: só aparece onde o navegador deixa
if (document.fullscreenEnabled) {
  $('cheia').hidden = false; $('menu').classList.add('tres');
  $('cheia').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { avisa('A tela cheia não está disponível aqui.', 3); } };
}
const gira = () => { cena.giroQuer += PASSO_GIRO; };
$('girar').onclick = gira; $('lupa').onclick = () => mudaLupa(!lupa); $('desfaz').onclick = desfaz; $('pausa').onclick = () => pausa(true); $('segue').onclick = () => pausa(false);
$('ajuda').textContent = toque
  ? 'Construir: toque ou arraste no vale. Dá para arrastar da barra também.\nDestruir: segure o dedo no bloco e deslize para os próximos.\nBotão redondo: roda de formas. Arraste de um canto ao outro para erguer.\nDois dedos movem a câmera e cancelam a obra.\nLupa: dois dedos também aproximam. Toque de novo para voltar.'
  : 'Clique constrói ou destrói, X alterna. Botão direito sempre quebra.\nBotão redondo: roda de formas. Arraste de um canto ao outro para erguer.\nWASD anda, espaço pula, 1 a 8 escolhe.\nE coloca à frente, Q quebra à frente.\nRoda do mouse aproxima, F ou a lupa volta ao normal, G gira, Z desfaz.';
let certeza = false;
function pausa(v) { pausado = v; $('painel').hidden = !v; larga(); T.clear(); certeza = false; $('zera').textContent = 'Recomeçar o vale'; if (v) $('segue').focus({ preventScroll: true }); }
const rotulo = () => { $('mudo').textContent = 'Som: ' + (Som.ligado ? 'ligado' : 'desligado'); };
$('mudo').onclick = () => { Som.liga(!Som.ligado); rotulo(); porSalvar = true; }; rotulo();
$('zera').onclick = () => {
  if (!certeza) { certeza = true; $('zera').textContent = 'Apagar tudo e recomeçar? Toque de novo'; return; }
  try { localStorage.removeItem(CHAVE); } catch { /* nada a apagar */ }
  porSalvar = false; location.reload();
};

// ---------- corpo ----------
const LARG = .28, ALT = 1.5;
function corpo(x, y, z) {
  for (let i = Math.floor(x - LARG); i <= Math.floor(x + LARG); i++) for (let k = Math.floor(z - LARG); k <= Math.floor(z + LARG); k++)
    for (let j = Math.floor(y + .001); j <= Math.floor(y + ALT); j++) if (m.bate(i, j, k)) return true;
  return false;
}
function anda(dt) {
  const s = Math.sin(cena.giro), c = Math.cos(cena.giro);
  let jx = alav.x + (T.has('d') ? 1 : 0) - (T.has('e') ? 1 : 0), jy = alav.y + (T.has('b') ? 1 : 0) - (T.has('c') ? 1 : 0);
  const f = Math.hypot(jx, jy); if (f > 1) { jx /= f; jy /= f; }
  const agua = m.em(Math.floor(h.x), Math.floor(h.y + .35), Math.floor(h.z)) === B.agua;
  const v = agua ? 2.6 : 4.4, dx = (c * jx + s * jy) * v * dt, dz = (-s * jx + c * jy) * v * dt;
  h.andando = f > .05;
  if (h.andando) h.quer = Math.atan2(dx, dz);
  const tenta = (nx, nz) => { if (corpo(nx, h.y, nz)) return false; h.x = nx; h.z = nz; return true; };
  if (h.andando) {
    const a = dx ? tenta(h.x + dx, h.z) : true, b = dz ? tenta(h.x, h.z + dz) : true;
    // sobe degrau sozinho (da água, dois)
    if ((!a || !b) && (h.chao || agua)) {
      const px = h.x + Math.sign(dx) * (a ? 0 : .12), pz = h.z + Math.sign(dz) * (b ? 0 : .12);
      for (const n of agua ? [1, 2] : [1]) if (!corpo(px, Math.floor(h.y + .01) + n + .01, pz) && !corpo(h.x, h.y + n * .9, h.z)) { h.vy = agua ? 9.4 : 7.4; h.chao = false; break; }
    }
  }
  if (T.has('pula') && (h.chao || agua)) { h.vy = 7.4; h.chao = false; }
  h.vy = agua && h.vy < 4 ? Math.max(-1.5, h.vy - 9 * dt) : Math.max(-22, h.vy - 23 * dt);
  const ny = h.y + h.vy * dt;
  if (agua) h.topo = h.y;
  if (!corpo(h.x, ny, h.z)) { h.y = ny; h.chao = false; h.topo = Math.max(h.topo, h.y); }
  else {
    if (h.vy < 0) {
      h.y = corpo(h.x, Math.floor(h.y), h.z) ? h.y : Math.floor(h.y);
      if (!h.chao && h.topo - h.y > 3.5) { h.vida = Math.max(1, h.vida - Math.floor(h.topo - h.y - 2.5)); h.cura = 0; coracoes(); Som.dor(); }
      h.chao = true; h.topo = h.y;
    }
    h.vy = 0;
  }
  if (h.vida < 6 && (h.cura += dt) > 5) { h.cura = 0; h.vida++; coracoes(); }
  if (h.andando && h.chao && (h.passo += dt) > .32) { h.passo = 0; Som.passo(agua); }
  // para onde olha: o alvo do dedo, se estiver parado
  if (G.alvo && !h.andando) h.quer = Math.atan2(G.alvo[0] + .5 - h.x, G.alvo[2] + .5 - h.z);
  if (h.quer !== undefined) { let d = (h.quer - h.ang) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; h.ang += d * (1 - Math.exp(-dt * 14)); }
  h.agua = agua;
}
function posa(dt) {
  const p = cena.partes, g = cena.heroi;
  h.ym = h.ym === undefined || Math.abs(h.ym - h.y) > 3 ? h.y : h.ym + (h.y - h.ym) * (1 - Math.exp(-dt * 30));
  g.position.set(h.x, h.ym, h.z); g.rotation.y = h.ang;
  h.anda += dt * (h.andando ? 11 : 0); h.bal = (h.bal || 0) + ((h.andando ? 1 : 0) - (h.bal || 0)) * (1 - Math.exp(-dt * 12));
  const s = Math.sin(h.anda) * h.bal;
  p.pe.rotation.x = s * .8; p.pd.rotation.x = -s * .8; p.be.rotation.x = -s * .7;
  h.golpe = Math.max(0, h.golpe - dt * 5);
  const bate = G.modo === 'tirar' && G.alvo || frenteProg > 0;
  p.bd.rotation.x = bate ? -1.1 + Math.sin(performance.now() * .022) * .8 : G.modo === 'por' && G.alvo ? -1.35 : s * .7 - .35 - Math.sin(h.golpe * Math.PI) * 1.1;
  p.corpo.position.y = Math.abs(Math.cos(h.anda)) * .05 * h.bal; p.cabeca.rotation.y = Math.sin(performance.now() * .0007) * .12;
}

// ---------- o que está à frente (botões Colocar e Quebrar) ----------
let frenteProg = 0, frenteAlvo = null, tPor = 0;
function casaFrente(modo, primeiro) {
  const dx = Math.sin(h.ang), dz = Math.cos(h.ang), y = Math.floor(h.y + .1), vaza = (x, y, z) => trocavel(m.em(x, y, z));
  for (const d of [.62, 1.05]) {
    const x = Math.floor(h.x + dx * d), z = Math.floor(h.z + dz * d);
    if (x < 0 || z < 0 || x >= N || z >= N || (x === Math.floor(h.x) && z === Math.floor(h.z))) continue;
    if (modo === 'por') {
      const apoiado = SLOTS[slot].b !== B.tocha;
      if (apoiado && vaza(x, y - 1, z)) return [x, y - 1, z];
      if (primeiro) for (const j of [0, 1, 2]) if (vaza(x, y + j, z)) { if (!ocupado(x, y + j, z)) return [x, y + j, z]; break; }
    } else {
      for (const j of [0, 1]) { const b = m.em(x, y + j, z); if (b && b !== B.agua) return [x, y + j, z]; }
      if (primeiro && d > 1) { const b = m.em(x, y - 1, z); if (b && b !== B.agua && b !== B.base) return [x, y - 1, z]; }
    }
  }
  return null;
}
function frente(dt) {
  tPor -= dt;
  if (T.has('por') && SLOTS[slot].b) { const p = novo.delete('por'); if (p || tPor <= 0) { const c = casaFrente('por', p); if (c && poe(c)) tPor = .11; else if (p && !c) Som.nao(); } }
  else if (novo.delete('por')) avisa('Escolha um bloco na barra para colocar.', 2.5);
  if (!T.has('tirar')) { frenteProg = 0; frenteAlvo = null; novo.delete('tirar'); return; }
  const c = casaFrente('tirar', novo.has('tirar') || frenteAlvo?.chao);
  if (!c) { frenteProg = 0; frenteAlvo = null; return; }
  if (!frenteAlvo || c.some((v, k) => v !== frenteAlvo.c[k])) { frenteAlvo = { c, chao: novo.has('tirar') }; frenteProg = 0; }
  novo.delete('tirar');
  frenteProg = bater(c, frenteProg, dt); if (frenteProg >= 1) { tira(c); frenteProg = 0; frenteAlvo = null; }
}
let tLasca = 0;
function bater(c, p, dt) {
  const b = m.em(...c);
  if ((tLasca -= dt) < 0) { tLasca = .15; Som.lasca(b); cena.grao(c[0] + Math.random(), c[1] + 1, c[2] + Math.random(), (Math.random() - .5) * 2, 2, (Math.random() - .5) * 2, INFO[b].cor || '#6fb03a', .4, .1); }
  return p + dt / INFO[b].dura;
}

// ---------- teto some quando a pessoa está debaixo dele ----------
let tCorte = 0;
function corte(dt) {
  if ((tCorte -= dt) > 0) return; tCorte = .12;
  const x = Math.floor(h.x), z = Math.floor(h.z), p = Math.floor(h.y + .3); let teto = false;
  for (let y = p + 2; y < 16; y++) { const b = m.em(x, y, z); if (cubo(b) && b !== B.folha) teto = true; }
  const c = m.corte, sujar = q => { if (q) cena.suja(q.x, q.z, q.r + 1); };
  if (!teto) { if (c) { m.corte = null; sujar(c); } return; }
  if (c && c.y === p + 2 && Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) < 3) return;
  m.corte = { x, z, r: 6, y: p + 2 }; sujar(c); sujar(m.corte);
}

// ---------- laço ----------
let ant = 0, tempo = 0, soma = 0, qtd = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const bruto = (agora - ant) / 1000; ant = agora; if (pausado) return;
  const dt = Math.min(.05, bruto); tempo += dt;
  // celular fraco: baixa a nitidez até ficar liso
  if (bruto < .25 && document.visibilityState === 'visible') { soma += bruto; if (++qtd === 70) { if (soma / qtd > .024 && cena.nitidez > 1) { cena.nitidez = Math.max(1, cena.nitidez - .35); cena.tamanho(); } soma = qtd = 0; } }
  const passos = Math.ceil(dt / .017); for (let k = 0; k < passos; k++) anda(dt / passos);
  corte(dt);
  // dedo perto da borda com o cubo na mão: a câmera acompanha
  let px = 0, py = 0;
  if (G.modo === 'por' && G.saiu && G.longe > 40) { const e = 56, X = G.x, Y = G.y - G.folga; px = X < e ? -1 : X > cena.w - e ? 1 : 0; py = Y < e ? -1 : 0; }
  const P = cena.puxa; if (G.modo === 'por') { P.x = lim(P.x + px * dt * 7); P.y = lim(P.y + py * dt * 7); } else if (h.andando || !cena.solto) { P.multiplyScalar(Math.exp(-dt * 3)); if (P.length() < .1) cena.solto = false; }   // a câmera movida com dois dedos espera a pessoa andar
  cena.camera(dt, h); document.body.classList.toggle('arrasta', G.modo !== null && (G.longe > 6 || G.modo === 'tirar'));
  if (G.modo) {
    atualizaMira();
    if (G.modo === 'tirar' && G.alvo) { const c = G.alvo; G.prog = bater(c, G.prog, dt); if (G.prog >= 1) { tira(c); G.alvo = null; G.prog = 0; } }
    cena.planta(G.cels, SLOTS[slot].b);
    if (G.forma) cena.aponta(null); else cena.aponta(G.alvo, G.modo === 'por' ? SLOTS[slot].b : 0, dt, G.prog);
  } else cena.planta(null);
  if (G.modo); else if (frenteAlvo) cena.aponta(frenteAlvo.c, 0, dt, frenteProg);
  else if (rato && !toque) { G.toque = false; const b = modo === 'por' ? SLOTS[slot].b : 0; cena.aponta(b ? miraPor(m, ...rato, { ...ctx(), folga: 0, atual: null }) : miraTira(m, ...rato, { ...ctx(), folga: 0, atual: null }), b, dt); }
  else cena.aponta(null);
  frente(dt);
  posa(dt); cena.anda(dt, tempo, h); if (faltaLuz && !cena.pedacos.some(q => q.sujo === 2)) { faltaLuz = false; cena.luz(); pintaMapa(); } else cena.limpa(); cena.desenha();
  document.querySelector('#mapa canvas').style.transform = `rotate(${cena.giro}rad) translate(${-h.x * 4}px,${-h.z * 4}px)`;
  if (tDica < 1e8 && (tDica -= dt) < 0) { if (licao < 3) avisa(LICAO[licao], 1e9); else $('dica').classList.remove('on'); }
  if (porSalvar && (tSalva -= dt) < 0) { tSalva = 1.5; salva(); }
}
let tSalva = 1.5;
addEventListener('resize', () => cena.tamanho());
escolhe(slot); mostraForma(); mostraBolsa(); coracoes(); pintaMapa();
requestAnimationFrame(t => { ant = t; quadro(t); $('carga').classList.add('foi'); });
// para os testes
window.jogo = { m, h, cena, G, get bolsa() { return bolsa; }, get slot() { return slot; }, get modo() { return modo; }, get forma() { return forma; }, escolhe, historia };
