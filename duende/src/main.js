import { FASES, DICAS } from './mapas.js';
import { novo, passo, pertoTirolesa, chaoAbaixo, FICHAS, CFG } from './sim.js';
import { criaCena } from './cena.js';
import { criaSom } from './som.js';
import { MINIS } from './miniaturas.js';

const $ = s => document.querySelector(s), CH = 'pipo-duende-v1';
const INFO = FASES.map(f => f());
let salvo = { rec: {}, facil: false, musica: true, efeitos: true, ultimo: 0 };
try { Object.assign(salvo, JSON.parse(localStorage.getItem(CH) || '{}')); } catch {}
const grava = () => { try { localStorage.setItem(CH, JSON.stringify(salvo)); } catch {} };
const som = criaSom(); som.op.musica = salvo.musica; som.op.efeitos = salvo.efeitos;
const ico = (n, c = '') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const relogio = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

let cena;
try { cena = criaCena($('#tela')); } catch (e) { $('#carga span').textContent = 'Este aparelho não conseguiu abrir o 3D (WebGL). Tente outro navegador.'; throw e; }
cena.som = n => som.fx(n);
cena.calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

let nf = salvo.ultimo % 4, M = INFO[nf], st, modo = 'menu', congela = 0, slow = 0, dicaAte = 0, faixaAte = 0, comboTx = '', carregada = -1;

// ---------- entrada ----------
const ent = { x: 0, s: 0, tec: new Set(), pulso: {}, ptr: null, seg: false };
const TEC = { Space: 'pulo', KeyJ: 'golpe', KeyX: 'golpe', KeyK: 'bola', KeyC: 'bola' };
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
for (const [id, a] of [['aPulo', 'pulo'], ['aGolpe', 'golpe'], ['aBola', 'bola']]) { const b = $('#' + id); b.onpointerdown = e => { e.preventDefault(); document.body.classList.remove('tecla'); ent.pulso[a] = true; if (a === 'pulo') ent.seg = true; b.classList.add('ap'); try { b.setPointerCapture(e.pointerId); } catch {} }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (a === 'pulo') ent.seg = false; b.classList.remove('ap'); }; b.oncontextmenu = e => e.preventDefault(); }
let gpAnt = {};
function entrada() {
  const d = (a, b) => +(ent.tec.has(a) || ent.tec.has(b)), o = { x: ent.x + d('KeyD', 'ArrowRight') - d('KeyA', 'ArrowLeft'), s: ent.s + d('KeyW', 'ArrowUp') - d('KeyS', 'ArrowDown'), segura: ent.seg || ent.tec.has('Space'), ...ent.pulso };
  const g = navigator.getGamepads?.()?.find?.(Boolean);
  if (g) { const [ax = 0, ay = 0] = g.axes; if (Math.hypot(ax, ay) > .2) { o.x += ax; o.s -= ay; } for (const [i, a] of [[0, 'pulo'], [2, 'golpe'], [1, 'bola'], [3, 'bola']]) { const p = g.buttons[i]?.pressed; if (p && !gpAnt[i]) o[a] = true; if (p && i === 0) o.segura = true; gpAnt[i] = p; } const q = g.buttons[9]?.pressed; if (q && !gpAnt[9]) pausa(); gpAnt[9] = q; }
  ent.pulso = {}; return o;
}

// ---------- fluxo ----------
function abre(n) { nf = n; M = INFO[n]; if (carregada !== n) { cena.carrega(M); carregada = n; } else cena.reinicia(); st = novo(M, salvo.facil); }
function comeca(n) {
  som.liga(); fecha(); limpa(); abre(n); salvo.ultimo = n; grava(); modo = 'jogo'; dicaAte = 0; $('#dica').classList.remove('ve');
  $('#menu').classList.add('sai'); $('#menu').inert = true; $('#hud').hidden = false; $('#tNome').textContent = M.nome; hud(true); som.toca(M.musica); faixa(M.nome, M.sub, 2.4);
}
function vaiMenu() { fecha(); limpa(); modo = 'menu'; $('#hud').hidden = true; $('#menu').classList.remove('sai'); $('#menu').inert = false; $('#faixa').classList.remove('ve'); nf = proxima(); abre(nf); posaMenu(); som.toca('menu'); menu(); }
const posaMenu = () => { st.p.dir = 0; st.p.s = -.8; st.p.x = 0; st.p.dir = Math.PI; };
const proxima = () => { const i = INFO.findIndex(m => !salvo.rec[m.id]); return i < 0 ? salvo.ultimo % 4 : i; };
const fecha = () => { const d = $('#caixa'); if (d.open) d.close(); };
const dialogo = h => { $('#dentro').innerHTML = h; const d = $('#caixa'); if (!d.open) d.showModal(); $('#dentro').scrollTop = 0; };
$('#caixa').oncancel = e => { e.preventDefault(); if (modo === 'pausa') continua(); else if (modo === 'menu') fecha(); };
const faixa = (a, b, t) => { $('#faixa strong').textContent = a; $('#faixa span').textContent = b; $('#faixa').classList.add('ve'); faixaAte = performance.now() + t * 1000; };
const dica = (t, d = 3.4) => { $('#dica').textContent = t; $('#dica').classList.add('ve'); dicaAte = performance.now() + d * 1000; };

const estrelas = r => [1, 2, 3].map(i => ico('estr', 'estr' + (r && r.e >= i ? ' sim' : ''))).join('');
const cartao = (m, i, prox) => { const r = salvo.rec[m.id]; return `<button class="mapa${prox ? ' prox' : ''}" data-mapa="${i}" aria-label="Jogar ${m.nome}">${MINIS[i] ? `<img src="${MINIS[i]}" alt="">` : ''}<div><b>${m.nome}</b><span>${estrelas(r)}${r ? `<em>${relogio(r.t)}</em>` : ''}</span></div></button>`; };
function menu() {
  const p = proxima(); $('#jogar span').textContent = Object.keys(salvo.rec).length ? 'Continuar' : 'Jogar';
  $('#mapas').innerHTML = INFO.map((m, i) => cartao(m, i, i === p)).join(''); cantos();
}
function cantos() { $('.cantos').innerHTML = `<button class="red ${salvo.musica ? '' : 'mudo'}" data-op="musica" aria-label="Música">${ico('mus')}</button><button class="red ${salvo.efeitos ? '' : 'mudo'}" data-op="efeitos" aria-label="Efeitos sonoros">${ico('som')}</button>${document.fullscreenEnabled ? `<button class="red" data-op="tela" aria-label="Tela cheia">${ico('tela')}</button>` : ''}`; }
const chaves = () => `<div class="chave"><button data-op="musica" aria-pressed="${salvo.musica}">Música</button><button data-op="efeitos" aria-pressed="${salvo.efeitos}">Efeitos</button>${document.fullscreenEnabled ? '<button data-op="tela">Tela cheia</button>' : ''}</div>`;
function pausa() { if (modo !== 'jogo' || st.venceu) return; modo = 'pausa'; limpa(); som.pausa(true); telaPausa(); }
function telaPausa() { dialogo(`<h2>Pausa</h2><div class="lin"><button class="gr" data-ac="continua">Continuar</button><button class="cl" data-ac="repete">Recomeçar</button><button class="cl" data-ac="menu">Menu inicial</button></div><h3>Ir para outro mapa</h3><div class="mini">${INFO.map((m, i) => cartao(m, i, i === nf)).join('')}</div>${chaves()}`); }
function continua() { fecha(); limpa(); modo = 'jogo'; som.pausa(false); }
function telaAjuda() {
  dialogo(`<h2>Como jogar</h2><dl class="como"><dt>Andar</dt><dd>Direcional na esquerda da tela, ou WASD e setas</dd><dt>Pular</dt><dd>Espaço. Segure para ir mais alto e aperte de novo no ar para a cambalhota. Cair na cabeça do inimigo também vale</dd><dt>Bengala</dt><dd>J ou X. No chão gira, no ar mergulha com força e, perto de uma argola, prende no cabo. Também rebate tiros</dd><dt>Neve</dt><dd>K ou C. Três bolas com mira automática, que se refazem sozinhas</dd><dt>Corações</dt><dd>Golpe ou queda tira um. O lampião salva seu lugar e recupera todos</dd><dt>Estrelas</dt><dd>Vença o chefe, ache os 3 presentes e junte 80% dos doces</dd></dl>
  <div class="chave"><span>Dificuldade</span><button data-dif="0" aria-pressed="${!salvo.facil}">Normal, 3 corações</button><button data-dif="1" aria-pressed="${salvo.facil}">Fácil, 6 corações</button></div><div class="lin"><button class="gr" data-ac="fecha">Entendi</button></div>`);
}
function vitoria() {
  modo = 'fim'; const nd = st.doces.reduce((a, b) => a + b, 0), np = st.pres.reduce((a, b) => a + b, 0), q = nd / M.doces.length, a = salvo.rec[M.id];
  const m3 = np === 3, md = q >= .8, e = 1 + m3 + md, recorde = !a || st.t < a.t;
  salvo.rec[M.id] = { e: Math.max(e, a?.e || 0), t: Math.min(st.t, a?.t ?? 1e9), p: Math.max(st.pontos, a?.p || 0) }; grava();
  const ult = nf === 3, todas = INFO.every(m => salvo.rec[m.id]); som.fx('venceu'); $('#hud').hidden = true;
  dialogo(`<h2>${ult ? (todas ? 'O Natal está salvo!' : 'Krampus derrotado!') : 'Mapa vencido!'}</h2>${ult ? '<p style="margin:0 0 10px">Os presentes voltaram para o trenó. Obrigado, Pipo!</p>' : ''}<div class="grande">${[1, 2, 3].map(i => `<svg class="estr${e >= i ? ' sim' : ''}" style="animation-delay:${i * .18}s"><use href="#i-estr"/></svg>`).join('')}</div>
  <dl class="tab"><div><dt>Tempo${recorde && a ? ', recorde' : ''}</dt><dd>${relogio(st.t)}</dd></div><div><dt>Doces</dt><dd>${nd}/${M.doces.length}</dd></div><div><dt>Presentes</dt><dd>${np}/3</dd></div><div><dt>Pontos</dt><dd>${st.pontos}</dd></div></dl>
  <ul class="metas">${m3 ? '' : '<li>Ache os 3 presentes para ganhar mais uma estrela</li>'}${md ? '' : '<li>Junte 80% dos doces para ganhar mais uma estrela</li>'}</ul>
  <div class="lin">${ult ? '' : '<button class="gr" data-ac="prox">Próximo mapa</button>'}<button class="${ult ? 'gr' : 'cl'}" data-ac="menu">Escolher mapa</button><button class="cl" data-ac="repete">Jogar de novo</button></div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; som.liga(); som.fx('botao'); const d = b.dataset;
  if (d.mapa) { som.pausa(false); comeca(+d.mapa); }
  else if (b.id === 'jogar') comeca(proxima()); else if (b.id === 'ajuda') telaAjuda(); else if (b.id === 'bPausa') { b.blur(); pausa(); }
  else if (d.op === 'tela') tela();
  else if (d.op) { salvo[d.op] = !salvo[d.op]; som.op[d.op] = salvo[d.op]; som.vol(); grava(); cantos(); document.querySelectorAll(`#dentro [data-op=${d.op}]`).forEach(x => x.setAttribute('aria-pressed', salvo[d.op])); }
  else if (d.dif) { salvo.facil = d.dif === '1'; grava(); telaAjuda(); }
  else if (d.ac) { if (d.ac !== 'fecha') som.pausa(false); ({ continua, menu: vaiMenu, repete: () => comeca(nf), prox: () => comeca((nf + 1) % 4), fecha })[d.ac](); }
});
async function tela() { try { if (document.fullscreenElement) { await document.exitFullscreen(); return; } await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (modo === 'jogo') pausa(); else som.pausa(true); } else if (modo !== 'pausa') som.pausa(false); });

// ---------- eventos da simulação ----------
function evento(n, o) {
  if (n === 'dica') return dica(DICAS[o] || '');
  if (n === 'combo') { comboTx = o; return; }
  cena.evento(n, o, st); som.fx(n);
  if (n === 'dor' || n === 'queda') { $('#corte').animate([{ opacity: .75 }, { opacity: 0 }], 420); if (navigator.vibrate && n === 'dor') try { navigator.vibrate(40); } catch {} }
  if (n === 'acerto' || n === 'impacto' || n === 'pisao') congela = .045; if (n === 'abate' || n === 'dor') congela = .07; if (n === 'chefeMorto') { slow = 1.1; som.toca(M.musica); faixa('Vitória!', FICHAS[o.tipo].nome + ' foi derrotado', 2.6); }
  if (n === 'chefe') { som.toca('chefe'); faixa(FICHAS[o.tipo].nome, 'Desvie e ataque quando ele cansar', 2.2); }
  if (n === 'presente') dica(`Presente ${st.pres.reduce((a, b) => a + b, 0)} de 3 recuperado!`, 2.2); if (n === 'cp') dica('Lampião aceso: lugar salvo', 1.8); if (n === 'morte') { dica('Os corações acabaram. De volta ao lampião', 2.6); som.toca(M.musica); }
  if (n === 'caca') { som.toca('chefe'); faixa('Rei do Inverno', 'Corra!', 1.6); } if (n === 'escapou') { som.toca(M.musica); dica('Você escapou!', 2); } if (n === 'volta' && !st.per && st.chefe < 0) som.toca(M.musica);
  if (n === 'defesa') dica('Ele está se defendendo. Espere cansar!', 1.6);
  if (n === 'bloqueio') dica('O escudo bloqueou. Ataque por cima', 1.8);
}
const vis = {};
const poe = (k, v, f) => { if (vis[k] !== v) { vis[k] = v; f(v); } };
function hud(tudo) {
  if (tudo) for (const k in vis) delete vis[k]; const p = st.p;
  poe('hp', p.hp + '/' + st.maxCoracao, () => { const v = $('#vida'); v.classList.toggle('muitos', st.maxCoracao > 3); v.setAttribute('aria-label', p.hp + ' corações'); v.innerHTML = Array.from({ length: st.maxCoracao }, (_, i) => ico('cor', i < p.hp ? '' : 'nao')).join(''); });
  let nd = 0; for (const d of st.doces) nd += d; poe('nd', nd, v => { $('#nDoce').textContent = v; });
  poe('pr', st.pres.join(''), () => { $('#tres').innerHTML = st.pres.map(v => ico('pres', v ? '' : 'nao')).join(''); });
  poe('bo', p.bolas, v => { $('#aBola u').innerHTML = [0, 1, 2].map(i => `<i class="${i < v ? '' : 'nao'}"></i>`).join(''); });
  poe('pg', Math.round(Math.max(0, Math.min(1, p.s / M.fimS)) * 100), v => { $('#trilha b').style.width = v + '%'; });
  const e = st.chefe >= 0 ? st.ini[st.chefe] : null; poe('ch', e && !st.venceu ? Math.max(0, e.hp) : -1, v => { $('#chefe').hidden = v < 0; $('#hud').classList.toggle('luta', v >= 0); if (v >= 0) { $('#chefe span').textContent = FICHAS[e.tipo].nome; $('#chefe b').style.width = v / FICHAS[e.tipo].hp * 100 + '%'; } });
  poe('ag', !!e && e.hp > 0 && e.est === 'cansado', v => $('#chefe').classList.toggle('agora', v)); poe('fu', st.per ? Math.max(0, Math.round(p.s - st.per.s)) : -1, v => { const f = $('#fuga'); f.hidden = v < 0; f.classList.toggle('perto', v < 6); f.textContent = `Rei do Inverno a ${v} m`; });
  const cabo = !p.tir && pertoTirolesa(M, p) >= 0, h = p.y - chaoAbaixo(st, M, p), g = cabo ? 'Cabo' : p.g < 0 && p.coiote <= 0 && h > 1.1 && h < 9 ? 'Mergulho' : 'Bengala'; poe('ro', g, v => { $('#aGolpe span').textContent = v; $('#aGolpe').classList.toggle('esp', cabo); });
  poe('cb', st.combo > 1 ? st.combo : 0, v => { const c = $('#combo'); if (v) c.textContent = `${comboTx} ×${Math.min(5, v)}`; c.style.opacity = v ? 1 : 0; });
}

// ---------- laço ----------
const DT = 1 / 120; let ant = performance.now(), resto = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(.05, (agora - ant) / 1000); ant = agora;
  if (modo === 'pausa') return;
  if (modo === 'jogo') {
    if (congela > 0) congela -= dt; else { slow = Math.max(0, slow - dt); resto += dt * (slow ? .35 : 1); let i = resto >= DT ? entrada() : null; while (resto >= DT && modo === 'jogo') { passo(st, M, i, DT, evento); i.pulo = i.golpe = i.bola = false; resto -= DT; } }
    hud(); if (st.venceu && modo === 'jogo') vitoria();
  } else if (modo !== 'foto') st.t += dt;
  cena.quadro(st, dt, modo === 'menu' ? 'menu' : 'jogo');
  if (dicaAte && agora > dicaAte) { dicaAte = 0; $('#dica').classList.remove('ve'); } if (faixaAte && agora > faixaAte) { faixaAte = 0; $('#faixa').classList.remove('ve'); }
}
nf = proxima(); abre(nf); posaMenu(); menu(); som.toca('menu');
if (globalThis.__TESTE__) globalThis.jogo = { cena, som, INFO, comeca, vaiMenu, salvo, anda: (i, dt) => passo(st, M, i, dt, evento), hud, get st() { return st; }, set st(v) { st = v; }, get modo() { return modo; }, set modo(v) { modo = v; } };
requestAnimationFrame(t => { ant = t; quadro(t); $('#carga').classList.add('sai'); });
