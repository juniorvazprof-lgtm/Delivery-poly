import { TODAS, MUNDOS } from './mapas.js';
import { tx, lingua } from './textos.js';
import { NOME } from './faisca.js';
import { QUADROS } from './quadros.js';
import { avanco, docesNaMao, podeLivrar, novo, passo, pertoTirolesa, chaoAbaixo, FICHAS, ARMAS } from './sim.js';
import { criaCena } from './cena.js';
import { criaSom } from './som.js';
import { MINIS } from './miniaturas.js';

const $ = s => document.querySelector(s), CH = 'pipo-duende-v1';
const INFO = TODAS.map(f => f()), MAPAS = INFO.filter(m => !m.extra); // MAPAS são as quatro etapas com chefe: cada uma acende uma vela
// Ordem das etapas, mundo a mundo, em índices de INFO.
const ETAPAS = MUNDOS.map(w => w.fases.map(id => INFO.findIndex(m => m.id === id))), ORDEM = ETAPAS.flat(), mundoDe = n => ETAPAS.findIndex(e => e.includes(n));
let salvo = { rec: {}, facil: false, musica: true, efeitos: true, ultimo: -1, lingua: (navigator.language || 'pt').startsWith('pt') ? 'pt' : 'en', leu: false };
try { const g = JSON.parse(localStorage.getItem(CH) || '{}'); if (g && typeof g === 'object' && !Array.isArray(g)) for (const k in salvo) if (typeof g[k] === typeof salvo[k]) salvo[k] = g[k]; } catch {}
// o armazenamento pode vir bloqueado ou estragado: garante o formato antes de usar
salvo.rec = salvo.rec && typeof salvo.rec === 'object' && !Array.isArray(salvo.rec) ? salvo.rec : {};
for (const k in salvo.rec) if (!Number.isFinite(salvo.rec[k]?.t) || !Number.isFinite(salvo.rec[k]?.e)) delete salvo.rec[k];
salvo.ultimo = Number.isInteger(salvo.ultimo) ? ((salvo.ultimo % INFO.length) + INFO.length) % INFO.length : ORDEM[0];
const grava = () => { try { localStorage.setItem(CH, JSON.stringify(salvo)); } catch {} };
lingua(salvo.lingua);
const nomeM = m => tx('mapas.' + m.id)[0], nomeC = t => tx('chefes.' + t);
const traduz = () => { document.documentElement.lang = lingua() === 'pt' ? 'pt-BR' : 'en'; document.title = tx('titulo') + ' ' + tx('titulo2'); $('#carga b').textContent = tx('titulo') + ' ' + tx('titulo2'); $('#carga span').textContent = tx('carrega'); document.querySelectorAll('[data-t]').forEach(e => { e.textContent = tx(e.dataset.t); }); document.querySelectorAll('[data-ta]').forEach(e => e.setAttribute('aria-label', tx(e.dataset.ta))); };
traduz();
const som = criaSom(); som.op.musica = salvo.musica; som.op.efeitos = salvo.efeitos;
const ico = (n, c = '') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const relogio = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

let cena;
try { cena = criaCena($('#tela')); } catch (e) { $('#carga span').textContent = tx('semgl'); throw e; }
cena.som = n => som.fx(n);
const calmo = matchMedia('(prefers-reduced-motion:reduce)'); cena.calmo = calmo.matches; calmo.addEventListener?.('change', () => { cena.calmo = calmo.matches; });

let nf = salvo.ultimo, M = INFO[nf], st, modo = 'menu', congela = 0, slow = 0, dicaAte = 0, faixaAte = 0, comboTx = '', dicaFila = '', versoAte = 0, carregada = -1;

// ---------- entrada ----------
const ent = { x: 0, s: 0, tec: new Set(), pulso: {}, ptr: null, seg: false };
const TEC = { Space: 'pulo', KeyJ: 'golpe', KeyX: 'golpe', KeyK: 'esp', KeyC: 'esp' };
const limpa = () => { ent.x = ent.s = 0; ent.tec.clear(); ent.pulso = {}; ent.ptr = null; ent.seg = false; $('#base i').style.transform = ''; $('#base').removeAttribute('style'); document.querySelectorAll('.ap').forEach(b => b.classList.remove('ap')); };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (modo === 'jogo') { e.preventDefault(); pausa(); } else if (modo === 'pausa') { e.preventDefault(); if (!e.repeat) continua(); } return; }
  if (modo !== 'jogo') return;
  if (TEC[e.code] || e.code.startsWith('Arrow')) e.preventDefault();
  document.body.classList.add('tecla'); if (e.repeat) return;
  ent.tec.add(e.code); if (TEC[e.code]) ent.pulso[TEC[e.code]] = true;
});
addEventListener('keyup', e => ent.tec.delete(e.code)); addEventListener('blur', limpa);
const zona = $('#zona'), base = $('#base'); let bx = 0, by = 0;
zona.onpointerdown = e => { document.body.classList.remove('tecla'); if (ent.ptr != null) return; ent.ptr = e.pointerId; try { zona.setPointerCapture(e.pointerId); } catch {} const r = zona.getBoundingClientRect(), R = base.offsetWidth / 2; bx = Math.max(R + 6, Math.min(r.width - R, e.clientX - r.left)); by = Math.max(R, Math.min(r.height - R - 6, e.clientY - r.top)); base.style.cssText = `left:${bx - R}px;top:${by - R}px;bottom:auto`; bx += r.left; by += r.top; mexe(e); };
const mexe = e => { if (e.pointerId !== ent.ptr) return; const R = base.offsetWidth * .36, dx = e.clientX - bx, dy = e.clientY - by, d = Math.hypot(dx, dy), k = Math.max(R, d); ent.x = d < 7 ? 0 : dx / k; ent.s = d < 7 ? 0 : -dy / k; $('#base i').style.transform = `translate(${dx / k * R}px,${dy / k * R}px)`; };
zona.onpointermove = mexe; zona.onpointerup = zona.onpointercancel = zona.onlostpointercapture = e => { if (e.pointerId === ent.ptr) { ent.ptr = null; ent.x = ent.s = 0; $('#base i').style.transform = ''; base.removeAttribute('style'); } };
for (const [id, a] of [['aPulo', 'pulo'], ['aGolpe', 'golpe'], ['aEsp', 'esp']]) { const b = $('#' + id); b.onpointerdown = e => { e.preventDefault(); document.body.classList.remove('tecla'); ent.pulso[a] = true; if (a === 'pulo') ent.seg = true; b.classList.add('ap'); try { b.setPointerCapture(e.pointerId); } catch {} }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (a === 'pulo') ent.seg = false; b.classList.remove('ap'); }; b.oncontextmenu = e => e.preventDefault(); }
let gpAnt = {};
function entrada() {
  const d = (a, b) => +(ent.tec.has(a) || ent.tec.has(b)), o = { x: ent.x + d('KeyD', 'ArrowRight') - d('KeyA', 'ArrowLeft'), s: ent.s + d('KeyW', 'ArrowUp') - d('KeyS', 'ArrowDown'), segura: ent.seg || ent.tec.has('Space'), ...ent.pulso };
  const g = navigator.getGamepads?.()?.find?.(Boolean);
  if (g) { const [ax = 0, ay = 0] = g.axes; if (Math.hypot(ax, ay) > .2) { o.x += ax; o.s -= ay; } for (const [i, a] of [[0, 'pulo'], [2, 'golpe'], [1, 'esp'], [3, 'esp']]) { const p = g.buttons[i]?.pressed; if (p && !gpAnt[i]) o[a] = true; if (p && i === 0) o.segura = true; gpAnt[i] = p; } const q = g.buttons[9]?.pressed; if (q && !gpAnt[9]) pausa(); gpAnt[9] = q; }
  ent.pulso = {}; return o;
}

// ---------- fluxo ----------
function abre(n) { nf = n; M = INFO[n]; if (carregada !== n) { cena.carrega(M); carregada = n; } else cena.reinicia(); st = novo(M, salvo.facil); }
function comeca(n) {
  if (!salvo.leu && !globalThis.__TESTE__) return livro('intro', () => { salvo.leu = true; grava(); comeca(n); });
  som.liga(); fecha(); limpa(); abre(n); salvo.ultimo = n; grava(); modo = 'jogo'; dicaAte = 0; $('#dica').classList.remove('ve');
  $('#menu').classList.add('sai'); $('#menu').inert = true; $('#hud').hidden = false; $('#tNome').textContent = nomeM(M); hud(true); som.toca(M.musica, M.faixa || M.id, true); faixa(...tx('mapas.' + M.id), 2.6); dicaFila = '';
}
function vaiMenu() { fecha(); limpa(); modo = 'menu'; $('#hud').hidden = true; $('#menu').classList.remove('sai'); $('#menu').inert = false; $('#faixa').classList.remove('ve'); nf = proxima(); abre(nf); posaMenu(); som.toca('menu'); menu(); som.prepara(M.id); }
const posaMenu = () => { st.p.dir = 0; st.p.s = -.8; st.p.x = 0; st.p.dir = Math.PI; };
const proxima = () => { return ORDEM.find(i => !salvo.rec[INFO[i].id]) ?? salvo.ultimo; };
const fecha = () => { const d = $('#caixa'); if (d.open) d.close(); };
const dialogo = h => { $('#dentro').innerHTML = h; const d = $('#caixa'), t = $('#dentro h2'); if (t) { t.id = 'tituloCaixa'; d.setAttribute('aria-labelledby', 'tituloCaixa'); } if (!d.open) d.showModal(); $('#dentro').scrollTop = 0; };
$('#caixa').oncancel = e => { e.preventDefault(); if (modo === 'pausa') continua(); else if (modo === 'menu') fecha(); };
const faixa = (a, b, t) => { $('#faixa strong').textContent = a; $('#faixa span').textContent = b; $('#faixa').classList.add('ve'); faixaAte = performance.now() + t * 1000; };
const dica = (t, d = 3.4) => { $('#dica').textContent = t; $('#dica').classList.add('ve'); dicaAte = performance.now() + d * 1000; };

const estrelas = r => [1, 2, 3].map(i => ico('estr', 'estr' + (r && r.e >= i ? ' sim' : ''))).join('');
const cartao = (m, i, prox) => { const r = salvo.rec[m.id]; return `<button class="mapa${prox ? ' prox' : ''}" data-mapa="${i}" aria-label="${tx('jogarMapa')} ${nomeM(m)}${r ? `, ${tx('estrN', { n: r.e })}, ${relogio(r.t)}` : ''}">${MINIS[i] ? `<img src="${MINIS[i]}" alt="">` : ''}${ETAPAS[mundoDe(i)].length > 1 ? `<u>${ETAPAS[mundoDe(i)].indexOf(i) + 1}</u>` : ''}<div><b>${nomeM(m)}</b><span>${estrelas(r)}${r ? `<em>${relogio(r.t)}</em>` : ''}</span></div></button>`; };
// Cartão de mundo: com uma etapa só, joga direto; com três, abre a escolha das etapas.
const cartaoMundo = (w, k, prox) => { const E = ETAPAS[k], [nome, vela] = tx('mundos.' + w.id), n = E.reduce((a, i) => a + (salvo.rec[INFO[i].id]?.e || 0), 0), acesa = !!salvo.rec[INFO[E.at(-1)].id]; return `<button class="mapa mundo${prox ? ' prox' : ''}" ${E.length > 1 ? `data-mundo="${k}"` : `data-mapa="${E[0]}"`} aria-label="${nome}, ${vela}, ${tx('estrN', { n, t: E.length * 3 })}">${MINIS[E.at(-1)] ? `<img src="${MINIS[E.at(-1)]}" alt="">` : ''}<u class="vela v${k}${acesa ? ' acesa' : ''}">${vela}</u><div><b>${nome}</b><span>${ico('estr', 'estr' + (n ? ' sim' : ''))}${n}/${E.length * 3}${E.length > 1 ? `<em>${tx('nEtapas', { n: E.length })}</em>` : ''}</span></div></button>`; };
const cartoes = n => MUNDOS.map((w, k) => cartaoMundo(w, k, k === mundoDe(n))).join('');
function telaMundo(k) { const p = modo === 'pausa' ? nf : proxima(), [nome, vela, frase] = tx('mundos.' + MUNDOS[k].id); dialogo(`<h2>${nome}</h2><p class="pedaco">${vela}</p><p class="conto">${frase}</p><div class="etapas">${ETAPAS[k].map(i => cartao(INFO[i], i, i === p)).join('')}</div><div class="lin"><button class="cl" data-ac="voltaMundo">${tx('voltar')}</button></div>`); }
function menu() {
  const p = proxima(); $('#jogar span').textContent = Object.keys(salvo.rec).length ? tx('continuar') : tx('jogar');
  $('#mapas').innerHTML = cartoes(p); cantos();
}
function cantos() { $('.cantos').innerHTML = `<button class="red txt" data-op="lingua" aria-label="${tx('idioma')}">${lingua() === 'pt' ? 'EN' : 'PT'}</button><button class="red ${salvo.musica ? '' : 'mudo'}" data-op="musica" aria-label="${tx('musica')}">${ico('mus')}</button><button class="red ${salvo.efeitos ? '' : 'mudo'}" data-op="efeitos" aria-label="${tx('som')}">${ico('som')}</button>${document.fullscreenEnabled ? `<button class="red" data-op="tela" aria-label="${tx('tela')}">${ico('tela')}</button>` : ''}`; }
const chaves = () => `<div class="chave"><button data-op="musica" aria-pressed="${salvo.musica}">${tx('musica')}</button><button data-op="efeitos" aria-pressed="${salvo.efeitos}">${tx('efeitos')}</button>${document.fullscreenEnabled ? `<button data-op="tela">${tx('tela')}</button>` : ''}</div>`;
function pausa() { if (modo !== 'jogo' || st.venceu) return; modo = 'pausa'; limpa(); som.pausa(true); telaPausa(); }
function telaPausa() { dialogo(`<h2>${tx('pausa')}</h2><div class="lin"><button class="gr" data-ac="continua">${tx('continuar')}</button><button class="cl" data-ac="repete">${tx('recomecar')}</button><button class="cl" data-ac="menu">${tx('menu')}</button></div><h3>${tx('outro')}</h3><div class="mini">${cartoes(nf)}</div>${chaves()}`); }
function continua() { fecha(); limpa(); modo = 'jogo'; som.pausa(false); }
function telaAjuda() {
  dialogo(`<h2>${tx('como')}</h2><dl class="como">${tx('ajuda').map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="chave"><span>${tx('dif')}</span><button data-dif="0" aria-pressed="${!salvo.facil}">${tx('normal')}</button><button data-dif="1" aria-pressed="${salvo.facil}">${tx('facil')}</button></div><div class="lin"><button class="gr" data-ac="fecha">${tx('entendi')}</button></div>`);
}
function vitoria() {
  modo = 'fim'; const nd = st.doces.reduce((a, b) => a + b, 0), np = st.pres.reduce((a, b) => a + b, 0), q = nd / M.doces.length, a = salvo.rec[M.id];
  const no = st.obras.reduce((a, b) => a + b, 0), to = M.obras.length, m3 = np === 3, md = to ? no === to : q >= .8, e = 1 + m3 + md, recorde = !a || st.t < a.t; // onde há gente para ajudar, a terceira estrela é dela, não dos doces
  salvo.rec[M.id] = { e: Math.max(e, a?.e || 0), t: Math.min(st.t, a?.t ?? 1e9), p: Math.max(st.pontos, a?.p || 0) }; grava();
  const w = mundoDe(nf), ultima = ETAPAS[w].at(-1) === nf, fim = nf === ORDEM.at(-1), n = MAPAS.filter(m => salvo.rec[m.id]).length, salva = n === 4 && fim; som.fx('venceu'); $('#hud').hidden = true;
  dialogo(`<h2>${tx(salva ? 'salvo' : fim ? 'kramp' : ultima ? 'vencido' : 'etapaFim')}</h2><p class="pedaco">${ultima ? tx('pedaco', { n }) : tx('etapaDe', { m: tx('mundos.' + MUNDOS[w].id)[0], n: ETAPAS[w].indexOf(nf) + 1, t: ETAPAS[w].length })}</p><p class="conto">${tx('fim.' + M.id)}</p><div class="grande">${[1, 2, 3].map(i => `<svg class="estr${e >= i ? ' sim' : ''}" style="animation-delay:${i * .18}s"><use href="#i-estr"/></svg>`).join('')}</div>
  <dl class="tab"><div><dt>${tx(recorde && a ? 'recorde' : 'tempo')}</dt><dd>${relogio(st.t)}</dd></div><div><dt>${tx('doces')}</dt><dd>${nd}/${M.doces.length}</dd></div><div><dt>${tx(M.mundo ? 'dons' : 'presentes')}</dt><dd>${np}/3</dd></div><div><dt>${tx(to ? 'ajudas' : 'pontos')}</dt><dd>${to ? `${no}/${to}` : st.pontos}</dd></div></dl>
  <ul class="metas">${m3 ? '' : `<li>${tx(M.mundo ? 'faltaDons' : 'falta3')}</li>`}${md ? '' : `<li>${tx(to ? 'faltaObra' : 'falta80')}</li>`}</ul>
  <div class="lin">${salva ? `<button class="gr" data-ac="final">${tx('verFinal')}</button>` : fim ? '' : `<button class="gr" data-ac="prox">${tx(ultima ? 'proxMapa' : 'proxEtapa')}</button>`}<button class="${fim && !salva ? 'gr' : 'cl'}" data-ac="menu">${tx('escMapa')}</button><button class="cl" data-ac="repete">${tx('denovo')}</button></div>`);
}
// História em quadros: imagem do próprio jogo e uma frase.
let pag = 0, qual = '', depois = null;
function livro(q, fim) { qual = q; depois = fim; pag = 0; fecha(); $('#menu').inert = true; $('#livro').hidden = false; som.toca('menu'); pagina(); $('[data-ac=viraLivro]').focus(); }
function pagina() { const T = tx(qual), L = $('#livro'), ultima = pag === T.length - 1, im = qual === 'intro' ? (pag === 3 ? 'heroi' : 'intro' + pag) : pag ? 'final1' : 'final0'; L.querySelector('img').src = QUADROS[im] || ''; L.querySelector('p').textContent = tx(`${qual}.${pag}`, { h: NOME }); L.querySelector('i').innerHTML = T.map((_, k) => `<b class="${k <= pag ? 'on' : ''}"></b>`).join(''); const p = $('[data-ac=pulaLivro]'); p.textContent = tx('pular'); p.hidden = ultima; $('[data-ac=viraLivro]').textContent = tx(!ultima ? 'avancar' : qual === 'intro' && modo !== 'menuLore' ? 'comecar' : 'fechar'); }
function fechaLivro() { $('#livro').hidden = true; $('#menu').inert = false; const f = depois; depois = null; f?.(); }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; som.liga(); if (b.closest('#botoes,#zona')) return; som.fx('botao'); const d = b.dataset; // botões de jogo não tocam o som de menu
  if (d.mundo) telaMundo(+d.mundo);
  else if (d.mapa) { som.pausa(false); comeca(+d.mapa); }
  else if (b.id === 'jogar') comeca(proxima()); else if (b.id === 'ajuda') telaAjuda(); else if (b.id === 'bPausa') { b.blur(); pausa(); }
  else if (b.id === 'lore') { modo = 'menuLore'; livro('intro', () => { salvo.leu = true; grava(); vaiMenu(); }); }
  else if (d.op === 'tela') tela();
  else if (d.op === 'lingua') { salvo.lingua = lingua(lingua() === 'pt' ? 'en' : 'pt'); grava(); traduz(); menu(); }
  else if (d.op) { salvo[d.op] = !salvo[d.op]; som.op[d.op] = salvo[d.op]; som.vol(); grava(); cantos(); document.querySelectorAll(`#dentro [data-op=${d.op}]`).forEach(x => x.setAttribute('aria-pressed', salvo[d.op])); }
  else if (d.dif) { salvo.facil = d.dif === '1'; grava(); telaAjuda(); }
  else if (d.ac) { if (d.ac !== 'fecha' && d.ac !== 'voltaMundo') som.pausa(false); ({ continua, menu: vaiMenu, repete: () => comeca(nf), prox: () => comeca(ORDEM[(ORDEM.indexOf(nf) + 1) % ORDEM.length]), voltaMundo: () => modo === 'pausa' ? telaPausa() : fecha(), fecha, pulaLivro: fechaLivro, viraLivro: () => { if (++pag < tx(qual).length) pagina(); else fechaLivro(); }, final: () => livro('final', vaiMenu) })[d.ac](); }
});
async function tela() { try { if (document.fullscreenElement) { await document.exitFullscreen(); return; } await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (modo === 'jogo') pausa(); else som.pausa(true); } else if (modo !== 'pausa') som.pausa(false); });

// ---------- eventos da simulação ----------
function evento(n, o) {
  if (n === 'dica') { const t = tx('dicas.' + o) || ''; if (performance.now() < versoAte) dicaFila = t; else dica(t, o === 'nicolau' || o === 'pastor' ? 5 : 3.4); return; }
  if (n === 'combo') { comboTx = tx('combo.' + o); return; }
  cena.evento(n, o, st); som.fx(n === 'especial' ? o.tipo : n);
  if (n === 'dor' || n === 'queda') { $('#corte').animate([{ opacity: .75 }, { opacity: 0 }], 420); if (navigator.vibrate && n === 'dor') try { navigator.vibrate(40); } catch {} }
  if (n === 'acerto' || n === 'impacto' || n === 'pisao') congela = .045; if (n === 'abate' || n === 'dor' || n === 'quebra') congela = .07;
  if (n === 'chefeMorto') { slow = 1.1; som.toca(M.musica, M.faixa || M.id); if (M.gesto) faixa(tx('caiu', { c: nomeC(o.tipo) }), tx('estenda'), 4); else faixa(tx('vitoria'), tx('livre', { c: nomeC(o.tipo) }), 2.6); }
  if (n === 'perdao') faixa(tx('livreJa'), tx('livre', { c: nomeC(o.tipo) }), 3);
  if (n === 'pedido') dica(tx('obras.' + o.tipo)[0] + (o.custo ? ' ' + tx('de', { n: o.custo }) : ''), 5);
  if (n === 'ajuda') { versoAte = performance.now() + 4500; dica(tx('obras.' + o.tipo)[1], 5); } if (n === 'semDoce') dica(tx('semDoce', { n: o.custo - docesNaMao(st) }), 2.6);
  if (n === 'chefe') { som.toca('chefe'); faixa(nomeC(o.tipo), tx('chefeDica'), 2.4); }
  if (n === 'arma') { const [a, b] = tx('armas.' + o.tipo); dica(`${a}: ${b}`, 4); const q = $('#aEsp'); q.classList.remove('novo'); void q.offsetWidth; q.classList.add('novo'); }
  if (n === 'presente') { const k = st.pres.reduce((a, b) => a + b, 0); dica(M.mundo ? tx('domN')[k - 1] : tx('presN', { n: k }), M.mundo ? 4 : 2.2); }
  if (n === 'cp') { const V = tx('versos.' + M.id); if (V) { versoAte = performance.now() + 5200; dica(V[M.pl.slice(0, st.cp).filter(p => p.cp).length] || tx('cp'), 5.4); } else dica(tx('cp'), 1.8); } if (n === 'morte') { dica(tx('morte'), 2.6); som.toca(M.musica, M.faixa || M.id); }
  if (n === 'caca') { som.toca('chefe'); faixa(tx('rei'), tx('corra'), 1.6); } if (n === 'escapou') { som.toca(M.musica, M.faixa || M.id); dica(tx('escapou'), 2); } if (n === 'volta' && !st.per && st.chefe < 0) som.toca(M.musica, M.faixa || M.id);
  if (n === 'defesa' || n === 'bloqueio' || n === 'falha') dica(tx(n), 1.7);
}
const vis = {};
const poe = (k, v, f) => { if (vis[k] !== v) { vis[k] = v; f(v); } };
function hud(tudo) {
  if (tudo) for (const k in vis) delete vis[k]; const p = st.p;
  poe('hp', p.hp + '/' + st.maxCoracao, () => { const v = $('#vida'); v.classList.toggle('muitos', st.maxCoracao > 3); v.setAttribute('aria-label', tx(p.hp === 1 ? 'coracao' : 'coracoes', { n: p.hp })); v.innerHTML = Array.from({ length: st.maxCoracao }, (_, i) => ico('cor', i < p.hp ? '' : 'nao')).join(''); });
  poe('nd', docesNaMao(st), v => { $('#nDoce').textContent = v; });
  poe('pr', st.pres.join(''), () => { $('#tres').innerHTML = st.pres.map(v => ico('pres', v ? '' : 'nao')).join(''); });
  poe('ar', p.arma || '', v => { const b = $('#aEsp'); b.hidden = !v; if (v) { b.querySelector('use').setAttribute('href', '#i-' + v); b.setAttribute('aria-label', tx('armas.' + v)[0]); } }); poe('bo', p.arma ? p.arma + p.carga : '', () => { $('#aEsp u').innerHTML = p.arma ? Array.from({ length: ARMAS[p.arma].carga }, (_, i) => `<i class="${i < p.carga ? '' : 'nao'}"></i>`).join('') : ''; });
  poe('pg', Math.round(avanco(M, p) * 100), v => { $('#trilha b').style.width = v + '%'; });
  const e = st.chefe >= 0 ? st.ini[st.chefe] : null; poe('ch', e && !st.venceu && !(M.gesto && e.hp <= 0) ? Math.max(0, e.hp) : -1, v => { $('#chefe').hidden = v < 0; $('#hud').classList.toggle('luta', v >= 0); if (v >= 0) { $('#chefe span').textContent = nomeC(e.tipo); $('#chefe b').style.width = v / FICHAS[e.tipo].hp * 100 + '%'; } });
  poe('ag', !!e && e.hp > 0 && e.est === 'cansado', v => $('#chefe').classList.toggle('agora', v)); poe('fu', st.per ? Math.max(0, Math.round(p.s - st.per.s)) : -1, v => { const f = $('#fuga'); f.hidden = v < 0; f.classList.toggle('perto', v < 6); f.textContent = tx('reiDist', { n: v }); });
  const cabo = !p.tir && pertoTirolesa(M, p) >= 0, h = p.y - chaoAbaixo(st, M, p), mao = podeLivrar(st) || st.perto >= 0 && p.g >= 0, g = mao ? st.livra ? 'bMao' : 'bAjuda' : cabo ? 'bCabo' : p.g < 0 && p.coiote <= 0 && h > 1.1 && h < 9 ? 'bMergulho' : 'bGolpe'; poe('ro', g, v => { $('#aGolpe span').textContent = tx(v); $('#aGolpe').classList.toggle('esp', cabo || mao); });
  poe('cb', st.combo > 1 ? st.combo : 0, v => { const c = $('#combo'); if (v) c.textContent = `${comboTx} ×${Math.min(5, v)}`; c.style.opacity = v ? 1 : 0; });
}

// ---------- laço ----------
const DT = 1 / 120; let ant = performance.now(), resto = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, (agora - ant) / 1000); ant = agora;
  if (modo === 'pausa') { // no controle: Start volta ao jogo e A aperta o botão em foco
    const g = navigator.getGamepads?.()?.find?.(Boolean), q = g?.buttons[9]?.pressed, a = g?.buttons[0]?.pressed;
    if (q && !gpAnt[9]) continua(); else if (a && !gpAnt[0]) ($('#dentro button:focus') || $('#dentro [data-ac=continua]'))?.click(); gpAnt[9] = q; gpAnt[0] = a; return;
  }
  if (modo === 'jogo') {
    if (congela > 0) congela -= dt; else { slow = Math.max(0, slow - dt); resto += dt * (slow ? .35 : 1); let i = resto >= DT ? entrada() : null; while (resto >= DT && modo === 'jogo') { passo(st, M, i, DT, evento); i.pulo = i.golpe = i.esp = false; resto -= DT; } }
    hud(); if (st.venceu && modo === 'jogo') vitoria();
  } else if (modo !== 'foto') st.t += dt;
  cena.quadro(st, dt, modo.startsWith('menu') ? 'menu' : 'jogo');
  if (dicaAte && agora > dicaAte) { dicaAte = 0; $('#dica').classList.remove('ve'); if (dicaFila && modo === 'jogo') { dica(dicaFila); dicaFila = ''; } } if (faixaAte && agora > faixaAte) { faixaAte = 0; $('#faixa').classList.remove('ve'); }
}
nf = proxima(); abre(nf); posaMenu(); menu(); som.toca('menu'); som.prepara(M.id);
if (globalThis.__TESTE__) globalThis.jogo = { cena, som, INFO, comeca, vaiMenu, salvo, livro, traduz, anda: (i, dt) => passo(st, M, i, dt, evento), hud, get st() { return st; }, set st(v) { st = v; }, get modo() { return modo; }, set modo(v) { modo = v; } };
requestAnimationFrame(t => { ant = t; quadro(t); $('#carga').classList.add('sai'); });
