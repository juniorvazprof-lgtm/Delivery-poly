/* Monitor Cuba, MVP de design. Todos os dados vêm de data/*.json e são fictícios. */
(async () => {
'use strict';
const $ = s => document.querySelector(s);
const nomes = ['feed', 'eventos', 'pronunciamentos', 'mercados', 'lives', 'chat', 'plantao', 'costa'];
const D = window.__DADOS__ || Object.fromEntries(await Promise.all(nomes.map(async n => [n, await (await fetch(`data/${n}.json`)).json()])));
const img = n => (window.__IMG__ && window.__IMG__[n]) || `img/${n}.webp`;
const T0 = Date.now(), min = 6e4;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ico = (n, c = '') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const hora = (t, tz = 'America/Sao_Paulo', seg) => new Date(t).toLocaleTimeString('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit', ...(seg && { second: '2-digit' }) });
const hms = s => [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
const NOME = { especulacao: 'Especulação', confirmado: 'Confirmado', negado: 'Negado' };
const cor = e => e.status === 'negado' ? '#97a3ae' : e.lado === 'eua' ? (e.status === 'confirmado' ? '#22e06a' : '#25a9ff') : (e.status === 'confirmado' ? '#d0121c' : '#ff7a7a');
const avatar = p => p.foto ? `<img class="av" src="${img(p.foto)}" alt="">` : `<span class="av">${esc(p.nome[0])}</span>`;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } };
const ev = [...D.eventos.pontos, ...D.eventos.rotas, ...D.eventos.zonas];
[...D.feed.itens, ...ev].forEach(x => x.t = T0 - x.min * min);

/* diálogo */
function dialogo(html) { $('#dlg-c').innerHTML = html; $('#dlg').showModal(); }
const origem = x => dialogo(`<h2>Fonte simulada</h2><p><b>${esc(x.nome || x.fonte)}</b>, camada ${esc(x.camada)}, ${hora(x.t)} (Brasília)</p><p>${esc(x.texto)}</p><p>Este item é fictício. Na versão com dados reais, este botão abre a publicação original.</p>`);

/* abas */
let mapa;
function ir(a) {
  document.body.dataset.aba = a;
  document.querySelectorAll('.abas button').forEach(b => { b.classList.toggle('on', b.dataset.ir === a); b.toggleAttribute('aria-current', b.dataset.ir === a); });
  if (mapa) setTimeout(() => { mapa.invalidateSize(); eixos(); }, 30);
}
document.querySelectorAll('[data-ir]').forEach(b => b.onclick = e => { e.preventDefault(); ir(b.dataset.ir); if (innerWidth < 1000) scrollTo(0, 0); });
matchMedia('(min-width:1000px)').onchange = e => { if (e.matches && ['noticias', 'chat'].includes(document.body.dataset.aba)) ir('painel'); };

/* som */
let som = false, ctx;
function bip() {
  if (!som) return;
  [880, 660].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .18; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .17); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .18); });
}
$('#som').onclick = e => {
  som = !som; if (som) { ctx = ctx || new AudioContext(); ctx.resume(); }
  const b = e.currentTarget; b.setAttribute('aria-pressed', som); b.setAttribute('aria-label', som ? 'Silenciar alertas' : 'Ativar som dos alertas'); b.innerHTML = ico(som ? 'som' : 'mudo'); bip();
};

/* pronunciamentos */
const pr = D.pronunciamentos.itens;
pr.forEach(p => p.t = p.em_seg == null ? null : T0 + p.em_seg * 1000);
$('#pron-abre').onclick = e => { const l = $('#pron-lista'); l.hidden = !l.hidden; e.currentTarget.setAttribute('aria-expanded', !l.hidden); };
function pron() {
  const n = Date.now(), prox = pr.filter(p => p.t).sort((a, b) => a.t - b.t)[0], vivo = prox.t <= n;
  $('#pron-quem').textContent = prox.quem; $('#pron-est').textContent = vivo ? 'pronunciamento' : '• pronunciamento previsto em';
  $('#pron-t').textContent = vivo ? 'AO VIVO' : hms((prox.t - n) / 1000); $('#pron-t').classList.toggle('vivo', vivo);
  if (!$('#pron-lista').hidden) $('#pron-lista').innerHTML = pr.map(p => `<div class="pc"><b>${esc(p.quem)}</b><small>${esc(p.papel)}</small>${!p.t ? '<p>Sem horário</p>' : p.t <= n ? '<p><span class="vivo">AO VIVO</span></p>' : `<p class="t">${hms((p.t - n) / 1000)}</p><small>às ${hora(p.t)} (Brasília)</small>`}</div>`).join('');
  pr.forEach(p => { if (p.t && p.t <= n && !p.avisou) { p.avisou = 1; alarme('Ao vivo agora', `${p.quem} iniciou o pronunciamento`); } });
}

/* feed */
let fs = 'todos', novo;
const FS = { todos: 'Todos', confirmado: 'Confirmados', especulacao: 'Especulação', oficial: 'Oficial' };
$('#f-status').innerHTML = Object.entries(FS).map(([k, v]) => `<button data-k="${k}">${v}</button>`).join('');
$('#f-status').onclick = e => { if (e.target.dataset.k) { fs = e.target.dataset.k; feed(); } };
$('#f-camada').onchange = () => feed();
const rel = t => { const m = Math.round((Date.now() - t) / min); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h`; };
function divergencias() {
  const g = {}; D.feed.itens.forEach(i => { if (i.medida) (g[i.medida.item] ||= new Set()).add(i.medida.valor); });
  return Object.entries(g).filter(([, s]) => s.size > 1).map(([k, s]) => `<div class="diverg"><b>${[...s].join(' vs ')}</b><span>${esc(k)}: os relatos divergem</span></div>`).join('');
}
function feed() {
  document.querySelectorAll('#f-status button').forEach(b => { b.classList.toggle('on', b.dataset.k === fs); b.setAttribute('aria-pressed', b.dataset.k === fs); });
  const c = $('#f-camada').value;
  const l = D.feed.itens.filter(i => (fs === 'todos' || (fs === 'oficial' ? i.camada === '5' : i.status === fs)) && (!c || i.camada === c)).sort((a, b) => b.t - a.t);
  $('#feed').innerHTML = `<div class="pat"><small>Patrocinado</small> · horizonte.example<a href="#" data-ad>Internet via satélite</a><p>Conheça os planos para sua região.</p></div>` + divergencias() +
    (l.map(i => `<article class="item${novo === i.id ? ' novo' : ''}">${avatar(i)}<div><div class="cab"><div><div class="nome">${esc(i.nome)}${ico('verif')}</div><div class="arr">${esc(i.arroba)} <em title="Camada da fonte">· ${i.camada}</em></div></div><div class="dir"><time title="${hora(i.t)} (Brasília)">${rel(i.t)}</time><span class="selo ${i.status}">${NOME[i.status]}</span></div></div><h3>${esc(i.texto)}</h3><div class="acoes"><span>${ico('resp')}${i.r}</span><span>${ico('comp')}${i.c}</span><span>${ico('curt')}${i.l}</span><button data-o="${i.id}">Ver fonte</button></div></div></article>`).join('') || '<p class="vazio">Nenhum item com esses filtros.</p>');
}
$('#feed').onclick = e => {
  if (e.target.dataset.ad !== undefined) { e.preventDefault(); return dialogo('<h2>Espaço patrocinado</h2><p>Anúncio fictício, para mostrar o formato no feed.</p>'); }
  if (e.target.dataset.o) origem(D.feed.itens.find(i => i.id === e.target.dataset.o));
};

/* mapa */
const cel = innerWidth < 1000;
mapa = L.map('mapa', { zoomControl: false, zoomSnap: 0, zoomDelta: .5, minZoom: 4, maxZoom: 9, maxBounds: [[9, -97], [33, -59]], maxBoundsViscosity: 1 });
mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>').addAttribution('Natural Earth');
const vista = () => cel ? mapa.fitBounds([[18, -84.3], [28.2, -74.2]]) : mapa.fitBounds([[15.4, -85], [27.6, -70.8]]);
vista();
let mexeu = false; ['mousedown', 'wheel', 'touchstart', 'keydown'].forEach(t => $('#mapa').addEventListener(t, () => mexeu = true, { passive: true }));
L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
const Centro = L.Control.extend({ options: { position: 'topright' }, onAdd() { const d = L.DomUtil.create('div', 'leaflet-bar'); d.innerHTML = '<a href="#" role="button" aria-label="Centralizar o mapa" title="Centralizar">⌖</a>'; L.DomEvent.on(d, 'click', e => { L.DomEvent.stop(e); vista(); }); return d; } });
mapa.addControl(new Centro());
for (let a = 8; a <= 34; a += 2) L.polyline([[a, -98], [a, -58]], { color: '#4e86b0', opacity: .28, weight: 1, interactive: false }).addTo(mapa);
for (let o = -98; o <= -58; o += 2) L.polyline([[8, o], [34, o]], { color: '#4e86b0', opacity: .28, weight: 1, interactive: false }).addTo(mapa);
// brilho de águas rasas nas Bahamas e costa, depois terra
L.geoJSON(D.costa, { interactive: false, style: f => ({ color: '#2aa7bd', opacity: f.properties.nome === 'Bahamas' ? .4 : .16, weight: f.properties.nome === 'Bahamas' ? 11 : 9, fill: false }) }).addTo(mapa);
const terra = L.geoJSON(D.costa, { interactive: false, style: f => ({ className: 'terra', color: f.properties.nome === 'Bahamas' ? '#8fe6ea' : '#e6eef2', weight: 1.3, fillColor: 'url(#relevo)', fillOpacity: 1 }) }).addTo(mapa);
{ // textura de relevo gerada no próprio navegador
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), h = new Float32Array(n * n); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const [p, a] of [[64, 1], [32, .6], [16, .45], [8, .3], [4, .2]]) { const m = n / p, g = Array.from({ length: m * m }, rnd), G = (i, j) => g[(j % m) * m + i % m]; for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) { const i = k / p | 0, j = y / p | 0, u = k / p - i, v = y / p - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); h[y * n + k] += a * ((G(i, j) * (1 - U) + G(i + 1, j) * U) * (1 - V) + (G(i, j + 1) * (1 - U) + G(i + 1, j + 1) * U) * V); } }
  const d = x.createImageData(n, n); for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) { const q = y * n + k, v = h[q] / 2.55, l = (h[q] - h[((y + 1) % n) * n + (k + 1) % n]) * 260, b = v > .56 ? 1 : 0; d.data.set([38 + v * 34 + l + b * 14, 54 + v * 34 + l + b * 4, 30 + v * 16 + l, 255], q * 4); } x.putImageData(d, 0, 0);
  const svg = $('#mapa .leaflet-overlay-pane svg'), defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); defs.innerHTML = `<pattern id="relevo" width="256" height="256" patternUnits="userSpaceOnUse"><image href="${c.toDataURL()}" width="256" height="256"/></pattern>`; svg.prepend(defs);
}
const div = html => L.divIcon({ className: '', iconSize: [0, 0], html });
[[26.7, -80.95, 'pais', 'EUA'], [21.72, -78.6, 'pais', 'CUBA'], [25.15, -75.4, 'mar', 'BAHAMAS'], [25.1, -83.6, 'mar', 'GOLFO\nDO MÉXICO'], [26.1, -72.7, 'mar', 'OCEANO\nATLÂNTICO'], [18.15, -77.3, 'mar', 'JAMAICA'], [18.9, -72.2, 'mar', 'HAITI']].forEach(([a, o, c, t]) => L.marker([a, o], { interactive: false, icon: div(`<span class="rot ${c}">${t}</span>`) }).addTo(mapa));
[[25.77, -80.19, 'cid', 'MIAMI'], [24.56, -81.78, 'cid e', 'KEY WEST'], [23.13, -82.37, 'cid cx', 'HAVANA', 1], [19.95, -75.15, 'cid cx baixo', 'GUANTÁNAMO', 1]].forEach(([a, o, c, t, v]) => L.marker([a, o], { interactive: false, icon: div(`<i class="dot ${v ? 'v' : ''}"></i><span class="rot ${c}">${t}</span>`) }).addTo(mapa));
function eixos() {
  const b = mapa.getBounds(), z = mapa.getZoom() < 5.3 ? 4 : 2; let x = '', y = '';
  for (let o = Math.ceil(b.getWest() / z) * z; o < b.getEast(); o += z) x += `<span style="left:${mapa.latLngToContainerPoint([20, o]).x}px">${-o}°W</span>`;
  for (let a = Math.ceil(b.getSouth() / z) * z; a < b.getNorth(); a += z) y += `<span style="top:${mapa.latLngToContainerPoint([a, -80]).y}px">${a}°N</span>`;
  $('#eixo-x').innerHTML = x; $('#eixo-y').innerHTML = y;
}
mapa.on('move zoom resize', eixos);
new ResizeObserver(() => { if (!$('#mapa').offsetWidth) return; mapa.invalidateSize(); if (!mexeu) vista(); eixos(); }).observe($('#mapa'));
const camada = L.layerGroup().addTo(mapa); let alertaId, janela = 48;
const pop = e => { const d = document.createElement('div'); d.className = 'pop'; d.innerHTML = `<span class="selo ${e.status}">${NOME[e.status]}</span><b>${esc(e.titulo)}</b><p>${esc(e.texto)}</p><small>${esc(e.fonte)} · camada ${e.camada}</small><small>${hora(e.t)} (Brasília), ${rel(e.t)}</small><button>Ver fonte</button>`; d.querySelector('button').onclick = () => origem(e); return d; };
function pontoEm(l, f) { const p = f * (l.length - 1), i = Math.min(p | 0, l.length - 2), u = p - i, a = l[i], b = l[i + 1]; return { ll: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ang: Math.atan2(a[0] - b[0], b[1] - a[1]) * 180 / Math.PI }; }
function eventos() {
  camada.clearLayers();
  const fim = Date.now() + +$('#ate').value * 36e5, ini = fim - janela * 36e5, ok = e => e.t <= fim && e.t > ini;
  D.eventos.zonas.filter(ok).forEach(e => L.circle([e.lat, e.lon], { radius: e.raioKm * 1000, color: cor(e), weight: 2, dashArray: '6 5', fillOpacity: .1 }).bindPopup(() => pop(e)).addTo(camada));
  D.eventos.rotas.filter(ok).forEach(e => {
    L.polyline(e.linha, { color: cor(e), weight: 2.6, dashArray: e.status === 'especulacao' ? '9 7' : null, interactive: false }).addTo(camada);
    L.polyline(e.linha, { weight: 18, opacity: 0 }).bindPopup(() => pop(e)).addTo(camada);
    (e.aviao || []).forEach(f => { const p = pontoEm(e.linha, f); L.marker(p.ll, { title: e.titulo, icon: div(`<span class="mk voo"><svg style="transform:rotate(${p.ang}deg)"><use href="#i-aviao"/></svg></span>`) }).bindPopup(() => pop(e)).addTo(camada); });
  });
  D.eventos.pontos.filter(ok).forEach(e => L.marker([e.lat, e.lon], { title: e.titulo, alt: `${e.titulo}, ${NOME[e.status]}`, icon: div(`<span class="mk ${e.lado === 'cuba' ? 'cubano' : e.tipo} ${e.status}${alertaId === e.id ? ' alerta' : ''}" style="--c:${cor(e)}">${ico(e.tipo)}</span>`) }).bindPopup(() => pop(e)).addTo(camada));
  $('#marcas').innerHTML = ev.filter(e => T0 - e.t < 48 * 36e5).map(e => `<i style="left:${100 - (Date.now() - e.t) / 36e5 / 48 * 100}%;--c:${cor(e)}"></i>`).join('');
  $('#ate-t').textContent = +$('#ate').value ? new Date(fim).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Até agora';
  document.querySelectorAll('#janela button').forEach(b => { b.classList.toggle('on', +b.dataset.h === janela); b.setAttribute('aria-pressed', +b.dataset.h === janela); });
}
$('#janela').innerHTML = [1, 6, 24, 48].map(h => `<button data-h="${h}">${h} h</button>`).join('');
$('#janela').onclick = e => { if (e.target.dataset.h) { janela = +e.target.dataset.h; eventos(); } };
$('#ate').oninput = eventos;
if (cel) $('#legenda').open = false;
$('#ad-mapa button').onclick = e => { const m = $('#ad-mapa').classList.toggle('min'); e.currentTarget.setAttribute('aria-expanded', !m); e.currentTarget.setAttribute('aria-label', m ? 'Ver anúncio' : 'Recolher anúncio'); };
$('#ad-mapa img').src = img('pulso');

/* avisos sobre o mapa */
let some;
function toast(h, ms) { clearTimeout(some); $('#toast').innerHTML = h; some = setTimeout(() => $('#toast').innerHTML = '', ms); }
function alarme(t, x) { toast(`<div class="alarme"><b>${esc(t)} · simulação</b><p>${esc(x)}</p></div>`, 6000); bip(); }
let conta;
function superchat(f) {
  clearInterval(conta); let s = 7; toast(`<div class="sup">${avatar(f)}<div><b>${ico('pino')}${esc(f.nome)}<span>R$ ${f.valor},00</span></b><p>${esc(f.texto)}</p></div><footer><span>07 s</span><i></i></footer></div>`, 7000);
  conta = setInterval(() => { const o = $('.sup footer span'); if (!o || --s < 0) return clearInterval(conta); o.textContent = `0${s} s`; }, 1000); bip();
}

/* lives */
const ytid = u => { try { const x = new URL(u), h = x.hostname.replace(/^(www|m)\./, ''); const id = h === 'youtu.be' ? x.pathname.slice(1) : h === 'youtube.com' ? x.searchParams.get('v') || (x.pathname.match(/^\/(?:live|embed)\/([^/]+)/) || [])[1] : ''; return /^[\w-]{11}$/.test(id) ? id : null; } catch { return null; } };
const L_ = D.lives.itens, salvas = store.get('mc-lives'); if (salvas) L_.forEach(l => Object.assign(l, salvas[l.id]));
const radar = `<svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice"><path fill="#04160f" d="M0 0h200v110H0z"/><g fill="none" stroke="#1f8f55"><circle cx="100" cy="55" r="20"/><circle cx="100" cy="55" r="45"/><circle cx="100" cy="55" r="75"/><path d="M0 55h200M100 0v110"/></g><g fill="#ffd21a"><path d="m60 30 9 3-9 3zM130 70l9 3-9 3zM150 25l9 3-9 3zM80 80l9 3-9 3z"/></g></svg>`;
function lives() {
  const card = l => { const id = ytid(l.youtube), cap = `<footer>${esc(l.titulo.toUpperCase())}<span>${ico('gente')}${esc(l.pub)}</span></footer>`; return id ? `<div class="lv"><iframe src="https://www.youtube-nocookie.com/embed/${id}?mute=1" title="${esc(l.titulo)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : `<button class="lv" data-l="${l.id}">${l.img === 'radar' ? radar : `<img src="${img(l.img)}" alt="">`}<span class="tag">● LIVE</span>${cap}</button>`; };
  $('#lives').innerHTML = card(L_[0]) + card(L_[1]) + `<div class="lv adv relo"><small>Publicidade</small><strong>TEMPO</strong><img src="${img('relogio')}" alt="Relógio Tempo, anúncio fictício"></div><div class="lv adv carro"><small>Publicidade · 0:15</small><img src="${img('carro')}" alt="Carro, anúncio fictício"></div>` + [L_[2], L_[3]].map(card).join('').replaceAll('class="lv"', 'class="lv extra"');
}
$('#lives').onclick = e => { const b = e.target.closest('[data-l]'); if (b) editar(b.dataset.l); };
$('#gerir').onclick = () => editar(L_[0].id);
function editar(id) {
  const l = L_.find(x => x.id === id);
  dialogo(`<h2>Editar lives</h2><p>A imagem é ilustrativa. Cole um link do YouTube para exibir o player aqui. Fica salvo neste aparelho.</p><select id="q">${L_.map(x => `<option value="${x.id}" ${x === l ? 'selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select><label for="lt">Título</label><input id="lt" type="text" maxlength="40" value="${esc(l.titulo)}"><label for="lu">Link do YouTube</label><input id="lu" type="url" placeholder="https://www.youtube.com/watch?v=..." value="${esc(l.youtube)}"><p class="erro" id="le" role="alert"></p><button class="amarelo" id="ls">Salvar live</button>`);
  $('#q').onchange = e => { $('#dlg').close(); editar(e.target.value); };
  $('#ls').onclick = () => { const u = $('#lu').value.trim(); if (u && !ytid(u)) return $('#le').textContent = 'Use o link de um vídeo ou live do YouTube.'; l.titulo = $('#lt').value.trim() || l.titulo; l.youtube = u; store.set('mc-lives', Object.fromEntries(L_.map(x => [x.id, { titulo: x.titulo, youtube: x.youtube }]))); lives(); $('#dlg').close(); };
}

/* chat */
const C = D.chat, msgs = C.mensagens.map(([n, t], i) => ({ n, t, h: T0 - (4 - i) * 25e3 })), CORES = ['#3d5a73', '#59636c', '#6d3f91', '#27617a', '#7a4b27'];
C.fixadas.forEach(f => f.t = T0 + f.seg * 1000);
function chat() { $('#msgs').innerHTML = msgs.slice(-60).map(m => `<div class="m"><i style="background:${CORES[m.n.length % 5]}">${esc(m.n[0])}</i><time>${hora(m.h)}</time><b>${esc(m.n)}</b><p>${esc(m.t)}</p></div>`).join(''); $('#msgs').scrollTop = 1e6; }
function fixadas() { const n = Date.now(); C.fixadas = C.fixadas.filter(f => f.t > n); $('#fixadas').innerHTML = C.fixadas.slice(-2).map(f => `<div class="fx${f.valor >= 20 ? ' alta' : ''}"><header>${ico('pino')}Mensagem fixada (R$ ${f.valor},00)<time></time></header>${avatar(f)}<div><b>${esc(f.nome)}</b><p>${esc(f.texto)}</p></div></div>`).join(''); tique(); }
function tique() { const l = C.fixadas.slice(-2); document.querySelectorAll('.fx time').forEach((t, i) => l[i] && (t.textContent = hms(Math.max(0, (l[i].t - Date.now()) / 1000)))); if (l.some(f => f.t <= Date.now())) fixadas(); }
$('#envio').onsubmit = e => { e.preventDefault(); const t = $('#msg').value.trim(); if (t) { msgs.push({ n: 'Você', t, h: Date.now() }); $('#msg').value = ''; chat(); } };
$('#destacar').onclick = () => {
  dialogo(`<h2>Destacar mensagem</h2><p>Sua mensagem aparece sobre o mapa e fica fixada no chat. <b>Demonstração: nada é cobrado.</b></p><label for="dt">Mensagem</label><input type="text" id="dt" maxlength="120" value="${esc($('#msg').value)}"><div class="vals">${[5, 20, 50].map(v => `<label><input type="radio" name="v" value="${v}" ${v === 20 ? 'checked' : ''}><span>R$ ${v}</span></label>`).join('')}</div><p class="erro" id="de" role="alert"></p><button class="amarelo" id="ds">Destacar mensagem</button>`);
  $('#ds').onclick = () => { const texto = $('#dt').value.trim(); if (!texto) return $('#de').textContent = 'Escreva a mensagem que quer destacar.'; const valor = +$('#dlg-c [name=v]:checked').value, f = { nome: 'Você', valor, texto, t: Date.now() + valor * 6e4 }; C.fixadas.push(f); $('#msg').value = ''; $('#dlg').close(); fixadas(); if (cel) ir('painel'); superchat(f); };
};

/* mercados */
const A = D.mercados.ativos; let semente = 11; const al = () => (semente = semente * 48271 % 2147483647) / 2147483647;
A.forEach(a => { const n = 54, amp = a.valor * .004; let v = 0; const r = Array.from({ length: n }, () => v += al() - .5), ult = r[n - 1]; a.s = r.map((x, i) => a.valor * (1 - a.var / 100 * (1 - i / (n - 1))) + (x - ult * i / (n - 1)) * amp * .7); a.base = a.valor / (1 + a.var / 100); });
const num = (v, c = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
function graf(a) { const lo = Math.min(...a.s), hi = Math.max(...a.s), p = a.s.map((v, i) => `${(i / (a.s.length - 1) * 200).toFixed(1)},${(52 - (v - lo) / (hi - lo) * 44).toFixed(1)}`).join(' '), c = a.var < 0 ? '#ff2f35' : '#2fe074'; return `<svg class="graf" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60L${p}L200 60z" fill="url(#g${a.var < 0 ? 0 : 1})"/><polyline points="${p}" fill="none" stroke="${c}" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`; }
const quad = a => `<div class="q">${ico(a.icone, 'ic')}<div><h3>${esc(a.nome)}</h3><small>${esc(a.un)}</small></div><div class="v">${a.pre}${num(a.valor, a.casas)}<span class="${a.var < 0 ? 'cai' : 'sobe'}">${a.var < 0 ? '▼ ' : '▲ +'}${num(a.var)}%</span></div>${graf(a)}</div>`;
function mercados() { $('#faixa-m').innerHTML = A.filter(a => a.faixa).map(quad).join(''); $('#cards-m').innerHTML = A.map(quad).join(''); }
$('#previsoes').innerHTML = D.mercados.previsoes.map(p => `<div class="pv"><div><span>${esc(p.q)}</span><b>${p.p}%</b></div><i style="--p:${p.p}%"></i></div>`).join('');
$('#cuba').innerHTML = D.mercados.cuba.map(c => `<div class="ci"><span>${esc(c.nome)}<small>Formato previsto: ${esc(c.fonte)} · ${new Date(T0).toLocaleDateString('pt-BR')}</small></span><b>${esc(c.valor)}</b></div>`).join('');
function plantao() { const h = ['Simulação: dados fictícios', ...D.plantao, ...A.map(a => `${a.nome} ${a.pre}${num(a.valor, a.casas)} (${a.var > 0 ? '+' : ''}${num(a.var)}%)`)].map(t => `<span>${esc(t)}</span>`).join(''); $('#corre').innerHTML = h + `<div style="display:flex" aria-hidden="true">${h}</div>`; }

/* roteiro da simulação: o botão SIMULAÇÃO dispara o próximo passo */
const passos = [
  () => superchat(D.chat.fixadas.find(f => f.valor >= 20) || { nome: 'Fernanda Costa', foto: 'fernanda', valor: 20, texto: 'Excelente cobertura!' }),
  () => { const e = ev.find(x => x.id === 'e3'); e.status = 'confirmado'; alertaId = 'e3'; eventos(); alarme('Especulação → Confirmado', 'Grupo naval a leste de Cuba foi confirmado'); },
  () => { const t = Date.now(), n = { id: 'e10', lado: 'eua', tipo: 'navio', status: 'especulacao', lat: 24.0, lon: -84.2, t, titulo: 'Nova embarcação no Golfo', texto: 'Relato inicial, aguardando confirmação.', fonte: 'Radar Aberto', camada: '1B' }; D.eventos.pontos.push(n); ev.push(n); D.feed.itens.push({ id: 'n9', nome: 'Radar Aberto', arroba: '@radaraberto', camada: '1B', status: 'especulacao', t, texto: 'Nova embarcação militar é relatada no Golfo do México.', r: '4', c: '21', l: '65' }); novo = 'n9'; alertaId = 'e10'; eventos(); feed(); alarme('Nova movimentação militar', 'Embarcação relatada no Golfo do México'); },
  () => { const e = ev.find(x => x.id === 'e7'), i = D.feed.itens.find(x => x.id === 'n2'); e.status = i.status = 'negado'; novo = 'n2'; alertaId = 'e7'; eventos(); feed(); alarme('Especulação → Negado', 'Reposicionamento de defesa antiaérea foi negado'); },
  () => { pr[0].t = Date.now() - 1; pron(); }];
let passo = 0;
$('#simular').onclick = () => { if (cel) ir('painel'); if (passo >= passos.length) return toast('<div class="alarme"><b>Fim da simulação</b><p>Recarregue a página para recomeçar.</p></div>', 4000); passos[passo++](); };
setTimeout(() => { if (!passo) passos[passo++](); }, 2500);

/* relógio e vida */
function segundo() { const n = Date.now(); $('#h-hav').textContent = hora(n, 'America/Havana', 1); $('#h-bsb').textContent = hora(n, 'America/Sao_Paulo', 1); pron(); tique(); }
feed(); eventos(); eixos(); lives(); chat(); fixadas(); mercados(); plantao(); segundo(); ir('painel');
$('#online').textContent = C.online.toLocaleString('pt-BR');
setInterval(segundo, 1000);
setInterval(() => { A.forEach(a => { a.valor += a.valor * (Math.random() - .5) * .0006; a.var = (a.valor / a.base - 1) * 100; a.s.push(a.valor); a.s.shift(); }); mercados(); }, 4000);
let k = 0; setInterval(() => { const [n, t] = C.fila[k++ % C.fila.length]; msgs.push({ n, t, h: Date.now() }); if (msgs.length > 80) msgs.shift(); const m = $('#msgs'); if (m.scrollHeight - m.scrollTop - m.clientHeight < 60) chat(); }, 9000);
})();
