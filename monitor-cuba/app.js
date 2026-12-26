/* Monitor Cuba, MVP de design. Todos os dados vêm de data/*.json e são fictícios. */
(async () => {
'use strict';
const cel = matchMedia('(max-width:999px)'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = s => document.querySelector(s);
const nomes = ['feed', 'eventos', 'pronunciamentos', 'mercados', 'lives', 'chat', 'plantao', 'historia', 'resumo', 'placar', 'costa'];
const D = window.__DADOS__ || Object.fromEntries(await Promise.all(nomes.map(async n => [n, await (await fetch(`data/${n}.json`)).json()])));
const img = n => (window.__IMG__ && window.__IMG__[n]) || `img/${n}.webp`;
const T0 = Date.now(), min = 6e4;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ico = (n, c = '') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const hora = (t, tz = 'America/Sao_Paulo', seg) => new Date(t).toLocaleTimeString('pt-BR', { timeZone: tz, hour: '2-digit', minute: '2-digit', ...(seg && { second: '2-digit' }) });
const hms = s => [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
const NOME = { especulacao: 'Em apuração', confirmado: 'Confirmado', negado: 'Negado' };
const cor = e => e.status === 'negado' ? '#97a3ae' : e.lado === 'eua' ? (e.status === 'confirmado' ? '#22e06a' : '#25a9ff') : (e.status === 'confirmado' ? '#d0121c' : '#ff7a7a');
const avatar = p => p.foto ? `<img class="av" src="${img(p.foto)}" alt="">` : `<span class="av">${esc(p.nome[0])}</span>`;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } } };
const ev = [...D.eventos.pontos, ...D.eventos.rotas, ...D.eventos.zonas];
[...D.feed.itens, ...ev].forEach(x => x.t = T0 - x.min * min);

/* diálogo */
function dialogo(html) { $('#dlg-c').innerHTML = html; $('#dlg').showModal(); }
const origem = x => dialogo(`<h2>Fonte simulada</h2><p><b>${esc(x.nome || x.fonte)}</b>, camada ${esc(x.camada)}, ${hora(x.t)} (Brasília)</p><p>${esc(x.texto)}</p><p>Este item é fictício. Na versão com dados reais, este botão abre a publicação original.</p>`);

/* abas */
let mapa, jogos;
function ir(a) {
  if (a !== 'jogos' && jogos) jogos.saiu();
  document.body.dataset.aba = a; tela(null);
  document.querySelectorAll('.abas button').forEach(b => { b.classList.toggle('on', b.dataset.ir === a); b.toggleAttribute('aria-current', b.dataset.ir === a); });
}
document.querySelectorAll('[data-ir]').forEach(b => b.onclick = e => { e.preventDefault(); ir(b.dataset.ir); });
// telas cheias: mapa, chat ou notícias
let aberta = null;
function tela(n) {
  aberta = n; ['mapa', 'chat', 'noticias', 'jogo'].forEach(x => document.body.classList.toggle('cheio-' + x, x === n));
  const m = n === 'mapa', c = n === 'chat';
  $('#cheio').setAttribute('aria-pressed', m); $('#cheio span').textContent = m ? 'Reduzir mapa' : 'Ampliar mapa';
  $('#exp-chat').setAttribute('aria-pressed', c); $('#exp-chat').innerHTML = c ? 'Fechar chat' : 'Expandir chat ' + ico('abrir');
  if (mapa) maos(); $('#msgs').scrollTop = 1e6;
}
const pequeno = () => cel.matches && aberta !== 'mapa';
$('#exp-chat').onclick = () => tela(aberta === 'chat' ? null : 'chat');
$('#todas').onclick = () => tela('noticias');
document.querySelector('[data-fecha]').onclick = () => tela(null);
$('#anuncie').onclick = e => { e.preventDefault(); dialogo('<h2>Anuncie aqui</h2><p>Espaço para a página de anunciantes, com formatos e contato.</p>'); };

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
  $('#pron-quem').textContent = prox.quem; $('#pron-est').textContent = vivo ? 'está falando agora' : 'fala em';
  $('#pron-t').textContent = vivo ? 'AO VIVO' : hms((prox.t - n) / 1000); $('#pron-t').classList.toggle('vivo', vivo);
  if (!$('#pron-lista').hidden) $('#pron-lista').innerHTML = pr.map(p => `<div class="pc"><b>${esc(p.quem)}</b><small>${esc(p.papel)}</small>${!p.t ? '<p>Sem horário</p>' : p.t <= n ? '<p><span class="vivo">AO VIVO</span></p>' : `<p class="t">${hms((p.t - n) / 1000)}</p><small>às ${hora(p.t)} (Brasília)</small>`}</div>`).join('');
  pr.forEach(p => { if (p.t && p.t <= n && !p.avisou) { p.avisou = 1; alarme('Ao vivo agora', `${p.quem} iniciou o pronunciamento`); } });
}

/* feed */
let fs = 'todos', novo;
const FS = { todos: 'Todos', confirmado: 'Confirmados', especulacao: 'Em apuração', oficial: 'Oficial' };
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
    (l.map(i => `<article class="item${novo === i.id ? ' novo' : ''}">${avatar(i)}<div><div class="cab"><div><div class="nome">${esc(i.nome)}${ico('verif')}</div><div class="arr">${esc(i.arroba)} <em title="Camada da fonte">· ${i.camada}</em></div></div><div class="dir"><time title="${hora(i.t)} (Brasília)">${rel(i.t)}</time><span class="selo ${i.status}">${NOME[i.status]}</span></div></div><h3><button data-n="${i.id}">${esc(i.texto)}</button></h3><div class="acoes"><span>${ico('resp')}${i.r}</span><span>${ico('comp')}${i.c}</span><span>${ico('curt')}${i.l}</span><button data-o="${i.id}">Ver fonte</button></div></div></article>`).join('') || '<p class="vazio">Nenhum item com esses filtros.</p>');
  ultimas();
}
$('#feed').onclick = e => {
  if (e.target.dataset.ad !== undefined) { e.preventDefault(); return dialogo('<h2>Espaço patrocinado</h2><p>Anúncio fictício, para mostrar o formato no feed.</p>'); }
  if (e.target.dataset.n) return abreNoticia(e.target.dataset.n);
  if (e.target.dataset.o) origem(D.feed.itens.find(i => i.id === e.target.dataset.o));
};

/* resumo com IA (texto de exemplo) */
let versao = 0, rHora = T0 - 2 * min;
function resumo(v = versao) {
  if (v !== versao) rHora = Date.now(); versao = v; const x = D.resumo.versoes[v];
  $('#r-texto').textContent = x.texto; $('#r-hora').textContent = hora(rHora); $('#r-cada').textContent = `A cada ${D.resumo.cada_min} min`;
  $('.resumo').classList.remove('novo'); if (v) { void $('.resumo').offsetWidth; $('.resumo').classList.add('novo'); }
}
$('#r-fontes').onclick = () => dialogo(`<h2>Fontes do resumo</h2><ul class="fts">${D.resumo.versoes[versao].fontes.map(id => D.feed.itens.find(i => i.id === id)).filter(Boolean).map(i => `<li><span class="selo ${i.status}">${NOME[i.status]}</span><b>${esc(i.nome)}</b> · ${hora(i.t)}<br>${esc(i.texto)}</li>`).join('')}</ul><p>Exemplo de demonstração: o texto foi escrito à mão e nenhuma IA está ligada ainda.</p>`);

/* últimas notícias (versão curta) */
function ultimas() {
  $('#ult').innerHTML = [...D.feed.itens].sort((a, b) => b.t - a.t).slice(0, 3).map(i => `<button data-n="${i.id}" class="${i.rede ? 'rede' : ''}${novo === i.id ? ' novo' : ''}">${i.rede ? ico('x') + avatar(i) : ''}<span><small>${i.rede ? `<b>${esc(i.nome.split(' ')[0])}</b> · ${hora(i.t)}` : `${hora(i.t)} · <em>${esc(i.nome)}</em>`}</small><strong>${esc(i.curto || i.texto)}</strong>${i.status !== 'confirmado' ? `<span class="selo ${i.status}">${NOME[i.status]}</span>` : ''}</span></button>`).join('');
}
function abreNoticia(id) {
  const i = D.feed.itens.find(x => x.id === id), e = i.evento && ev.find(x => x.id === i.evento);
  if (i.explica) { tela(cel.matches ? 'mapa' : null); tocando = !calmo; return passoPara(0); }
  if (!e) return origem(i);
  tela(null); detalhe(e); const [a, o] = e.linha ? e.linha[e.linha.length >> 1] : [e.lat, e.lon]; voa([[a - 1.7, o - 3.6], [a + 1.7, o + 3.6]]);
}
$('#ult').onclick = e => { const b = e.target.closest('[data-n]'); if (b) abreNoticia(b.dataset.n); };

/* mapa */
mapa = L.map('mapa', { zoomControl: false, zoomSnap: 0, zoomDelta: .6, minZoom: 4, maxZoom: 9, maxBounds: [[9, -97], [33, -59]] });
mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>').addAttribution('Natural Earth');
mapa.fitBounds(D.historia.passos[4].area);
L.control.zoom({ position: 'topright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa);
for (const [w, o] of [[15, .1], [7, .22]]) L.geoJSON(D.costa, { interactive: false, style: { color: '#35b6d6', opacity: o, weight: w, fill: false } }).addTo(mapa);
L.geoJSON(D.costa, { interactive: false, style: f => ({ color: f.properties.nome === 'Cuba' ? '#fff' : '#b9d6dc', weight: f.properties.nome === 'Cuba' ? 1.6 : .9, fillColor: 'url(#relevo)', fillOpacity: 1 }) }).addTo(mapa);
{ // texturas de relevo e de mar, geradas no navegador
  const n = 256; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const ruido = oit => { const h = new Float32Array(n * n); let tot = 0; for (const [p, a] of oit) { tot += a; const m = n / p, g = Array.from({ length: m * m }, rnd), G = (i, j) => g[(j % m) * m + i % m]; for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) { const i = k / p | 0, j = y / p | 0, u = k / p - i, v = y / p - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v); h[y * n + k] += a * ((G(i, j) * (1 - U) + G(i + 1, j) * U) * (1 - V) + (G(i, j + 1) * (1 - U) + G(i + 1, j + 1) * U) * V); } } return h.map(v => v / tot); };
  const pinta = (h, f) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) { const q = y * n + k; d.data.set([...f(h[q], h[q] - h[((y + 1) % n) * n + (k + 1) % n]), 255], q * 4); } x.putImageData(d, 0, 0); return c.toDataURL(); };
  const terra = pinta(ruido([[64, 1], [32, .7], [16, .5], [8, .4], [4, .3], [2, .2]]), (v, l) => { const b = Math.max(0, v - .5) * 260, k = l * 420; return [44 + b + k, 74 + b * .55 + k, 40 + b * .35 + k * .8]; });
  const mar = pinta(ruido([[128, 1], [64, .6], [16, .2], [4, .12]]), (v, l) => [3 + v * 6 + l * 50, 20 + v * 26 + l * 70, 44 + v * 44 + l * 80]);
  $('#mapa').style.backgroundImage = `url(${mar})`;
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); defs.innerHTML = `<pattern id="relevo" width="256" height="256" patternUnits="userSpaceOnUse"><image href="${terra}" width="256" height="256"/></pattern>`; $('#mapa .leaflet-overlay-pane svg').prepend(defs);
}
const div = html => L.divIcon({ className: '', iconSize: [0, 0], html });
[[26.9, -81.25, 'mar', 'Flórida'], [21.75, -78.9, 'pais', 'CUBA'], [25.2, -75.2, 'mar', 'Bahamas'], [18.15, -77.3, 'mar', 'Jamaica'], [18.9, -72.2, 'mar', 'Haiti']].forEach(([a, o, c, t]) => L.marker([a, o], { interactive: false, keyboard: false, icon: div(`<span class="rot ${c}">${t}</span>`) }).addTo(mapa));
[[25.77, -80.19, 'cid men', 'Miami'], [24.56, -81.78, 'cid men', 'Key West'], [23.13, -82.37, 'cid cx', 'Havana', 1], [19.95, -75.15, 'cid cx baixo', 'Guantánamo', 1]].forEach(([a, o, c, t, v]) => L.marker([a, o], { interactive: false, keyboard: false, icon: div(`<i class="dot ${v ? 'v' : ''}"></i><span class="rot ${c}">${t}</span>`) }).addTo(mapa));

const TIPO = {
  navio: ['Navio militar', 'Mostra onde os EUA mantêm força no mar. Navio em patrulha, sozinho, não significa ataque.'],
  aviao: ['Avião-tanque', 'Leva combustível para outros aviões em voo. Aparece antes de operações longas, mas também em treinos.'],
  base: ['Base aérea', 'De onde partem os voos. Movimento acima do normal costuma ser o primeiro sinal de preparação.'],
  blindado: ['Tropa em terra', 'Indica que Cuba está reposicionando forças dentro do país.'],
  antiaerea: ['Defesa antiaérea', 'Serve para impedir a entrada de aviões. Mudar de lugar pode ser só precaução.'],
  radar: ['Radar militar', 'Vigia o céu e o mar. Ligado, ajuda Cuba a perceber aproximações.'],
  zona: ['Área com voo restrito', 'Aviões civis precisam desviar. Acontece em exercícios e também em operações.']
};
const DIZ = { especulacao: 'Em apuração: ainda sem prova', confirmado: 'Confirmado por fonte confiável', negado: 'Explicado: não era o que parecia' };
const CURTO = { especulacao: 'Em apuração', confirmado: 'Confirmado', negado: 'Explicado' };
const FM = { tudo: ['Tudo', () => 1], eua: ['EUA', e => e.lado === 'eua'], cuba: ['Cuba', e => e.lado === 'cuba'], conf: ['Só confirmados', e => e.status === 'confirmado'] };
const camada = L.layerGroup().addTo(mapa); let alertaId, janela = 48, fm = 'tudo', foco = null, distancia = false, selo;
function pontoEm(l, f) { const p = f * (l.length - 1), i = Math.min(p | 0, l.length - 2), u = p - i, a = l[i], b = l[i + 1]; return { ll: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ang: Math.atan2(a[0] - b[0], b[1] - a[1]) * 180 / Math.PI }; }
function eventos() {
  camada.clearLayers();
  const fim = Date.now() + +$('#ate').value * 36e5, ini = fim - janela * 36e5, peq = pequeno(), ok = e => e.t <= fim && e.t > ini && FM[fm][1](e);
  const viva = e => selo ? selo === e.id : !foco || foco.includes(e.id), op = e => viva(e) ? 1 : .22, abre = e => () => detalhe(e);
  D.eventos.zonas.filter(ok).forEach(e => L.circle([e.lat, e.lon], { radius: e.raioKm * 1000, color: cor(e), weight: 2, dashArray: '6 5', opacity: op(e), fillOpacity: .12 * op(e) }).on('click', abre(e)).addTo(camada));
  D.eventos.rotas.filter(ok).forEach(e => {
    L.polyline(e.linha, { color: cor(e), weight: 2.8, opacity: op(e), dashArray: e.status === 'especulacao' ? '9 7' : null, interactive: false }).addTo(camada);
    L.polyline(e.linha, { weight: 22, opacity: 0 }).on('click', abre(e)).addTo(camada);
    (e.aviao || []).forEach((f, i) => { const p = pontoEm(e.linha, f); L.marker(p.ll, { title: e.titulo, alt: e.titulo, opacity: op(e), icon: div(`<span class="mk voo" style="--c:${cor(e)}"><svg style="transform:rotate(${p.ang}deg)"><use href="#i-aviao"/></svg>${viva(e) && (foco || selo) && !i && !peq ? '<em>Em apuração</em>' : ''}</span>`) }).on('click', abre(e)).addTo(camada); });
  });
  D.eventos.pontos.filter(ok).forEach(e => L.marker([e.lat, e.lon], { title: e.titulo, alt: `${e.titulo}, ${CURTO[e.status]}`, opacity: op(e), zIndexOffset: viva(e) ? 500 : 0, icon: div(`<span class="mk ${e.lado === 'cuba' ? 'cubano' : e.tipo} ${e.status}${alertaId === e.id ? ' alerta' : ''}${e.rotuloAcima ? ' acima' : ''}" style="--c:${cor(e)}">${ico(e.tipo)}${viva(e) && (peq ? e.status === 'confirmado' && (foco || selo) : foco || selo || !cel.matches) ? `<em>${CURTO[e.status]}</em>` : ''}</span>`) }).on('click', abre(e)).addTo(camada));
  if (distancia) { const a = [24.56, -81.78], b = [23.13, -82.37]; L.polyline([a, b], { color: '#ffd21a', weight: 3, interactive: false }).addTo(camada); L.marker([23.85, -82.07], { interactive: false, icon: div('<span class="km">170 km</span>') }).addTo(camada); }
  $('#marcas').innerHTML = ev.filter(e => T0 - e.t < 48 * 36e5).map(e => `<i style="left:${100 - (Date.now() - e.t) / 36e5 / 48 * 100}%;--c:${cor(e)}"></i>`).join('');
  $('#ate-t').textContent = +$('#ate').value ? new Date(fim).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Até agora';
  document.querySelectorAll('#janela button').forEach(b => { b.classList.toggle('on', +b.dataset.h === janela); b.setAttribute('aria-pressed', +b.dataset.h === janela); });
  document.querySelectorAll('#f-mapa button').forEach(b => { b.classList.toggle('on', b.dataset.f === fm); b.setAttribute('aria-pressed', b.dataset.f === fm); });
}
$('#janela').innerHTML = [1, 6, 24, 48].map(h => `<button data-h="${h}">${h} h</button>`).join('');
$('#f-mapa').innerHTML = Object.entries(FM).map(([k, v]) => `<button data-f="${k}">${v[0]}</button>`).join('');
const livre = () => { tocando = false; avisoH = null; historia(false); foco = null; distancia = false; fechaDet(); };
$('#janela').onclick = e => { if (e.target.dataset.h) { livre(); janela = +e.target.dataset.h; eventos(); } };
$('#f-mapa').onclick = e => { if (e.target.dataset.f) { livre(); fm = e.target.dataset.f; eventos(); voa(D.historia.passos[4].area); } };
$('#ate').oninput = () => { livre(); eventos(); };

/* card de detalhe, em linguagem simples */
function detalhe(e) {
  parar(); selo = e.id; eventos();
  const [n, imp] = TIPO[e.tipo];
  $('#det').innerHTML = `<button class="fecha" aria-label="Fechar">×</button><p class="det-s" style="--c:${cor(e)}"><i></i>${DIZ[e.status]}</p><h3>${esc(e.titulo)}</h3><p>${esc(e.texto)}</p><p class="imp"><b>${n}, por que importa:</b> ${imp}</p><small>${esc(e.fonte)}, camada ${esc(e.camada)} · ${hora(e.t)} (Brasília), ${rel(e.t)}</small><div><button class="amarelo" data-p>Perguntar no chat</button><button class="borda" data-v>Ver fonte</button></div>`;
  $('#det').hidden = false;
  $('#det .fecha').onclick = () => { fechaDet(); eventos(); };
  $('#det [data-v]').onclick = () => origem(e);
  $('#det [data-p]').onclick = () => { fechaDet(); eventos(); tela(null); $('#msg').value = `Sobre "${e.titulo}": `; $('#msg').focus(); };
}
function fechaDet() { selo = null; $('#det').hidden = true; }
mapa.on('click', () => { if (selo) { fechaDet(); eventos(); } else if (pequeno()) tela('mapa'); });

/* explicação guiada */
const P = D.historia.passos; let passoH = 0, tocando = !calmo, avisoH = null;
const folga = () => pequeno() ? { paddingTopLeft: [14, 22], paddingBottomRight: [14, 40] } : { paddingTopLeft: [16, 16], paddingBottomRight: [50, 50] };
function voa(area) { calmo ? mapa.fitBounds(area, folga()) : mapa.flyToBounds(area, { duration: 1.1, ...folga() }); }
function texto(t) {
  const nv = ev.filter(e => e.tipo === 'navio' && e.lat), c = nv.filter(e => e.status === 'confirmado').length, r = pr.filter(p => p.t).sort((a, b) => a.t - b.t)[0], m = Math.ceil((r.t - Date.now()) / min);
  return t.replace('{navios}', nv.length).replace('{navios_conf}', c === 1 ? 'Só 1' : c).replace('{fala}', m > 0 ? `O pronunciamento começa em ${m} min.` : 'O pronunciamento já começou.');
}
function historia(voar = true) {
  const p = avisoH || P[passoH];
  $('#barras').innerHTML = P.map((x, i) => `<button data-i="${i}" aria-label="Passo ${i + 1}: ${esc(texto(x.titulo))}" class="${i < passoH ? 'feito' : i === passoH ? 'atual' + (tocando && !avisoH ? ' toca' : '') : ''}"><i></i></button>`).join('');
  $('#hist-t').innerHTML = `<small>${avisoH ? 'Acabou de acontecer' : `Entenda agora · ${passoH + 1} de ${P.length}`}</small><h2>${esc(texto(p.titulo))}</h2><p>${esc(texto(p.texto))}</p>`;
  $('.hist').classList.toggle('novo', !!avisoH);
  $('#h-pausa').innerHTML = ico(tocando ? 'pausa' : 'toca'); $('#h-pausa').setAttribute('aria-label', tocando ? 'Pausar explicação' : 'Tocar explicação');
  if (voar) { fechaDet(); foco = p.destaque; distancia = !!p.distancia; eventos(); voa(p.area); }
}
function parar() { if (tocando) { tocando = false; historia(false); } }
function passoPara(i) { avisoH = null; passoH = (i + P.length) % P.length; fm = 'tudo'; janela = 48; $('#ate').value = 0; historia(); }
$('#barras').addEventListener('animationend', () => { if (passoH < P.length - 1) passoPara(passoH + 1); else { tocando = false; historia(false); } });
$('#barras').onclick = e => { const b = e.target.closest('button'); if (b) passoPara(+b.dataset.i); };
$('#h-prox').onclick = () => passoPara(passoH + 1);
$('#h-pausa').onclick = () => { if (tocando) return parar(); tocando = true; passoPara(avisoH ? passoH : passoH === P.length - 1 ? 0 : passoH); };
['mousedown', 'wheel', 'touchstart'].forEach(t => $('#mapa').addEventListener(t, () => pequeno() || parar(), { passive: true }));
function acontece(titulo, tx, id) {
  const e = ev.find(x => x.id === id); alertaId = id; tocando = false;
  avisoH = { titulo, texto: tx, destaque: [id], area: [[e.lat - 1.7, e.lon - 3.6], [e.lat + 1.7, e.lon + 3.6]] }; historia();
}

// no cartão pequeno o dedo rola a página; ampliado, move o mapa
function maos() { const f = pequeno() ? 'disable' : 'enable'; ['dragging', 'touchZoom', 'doubleClickZoom', 'scrollWheelZoom'].forEach(k => mapa[k] && mapa[k][f]()); eventos(); }
$('#cheio').onclick = () => tela(aberta === 'mapa' ? null : 'mapa');
cel.onchange = () => tela(null);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#dlg').open) tela(null); });
new ResizeObserver(() => { if (!$('#mapa').offsetWidth) return; mapa.invalidateSize({ pan: false }); if (!selo) mapa.fitBounds((avisoH || P[passoH]).area, { animate: false, ...folga() }); }).observe($('#mapa'));
$('#abre-leg').onclick = () => {
  const l = (f, c, t, x) => `<li><span class="lg ${f}" style="--c:${c}"></span><span><b>${t}</b>${x}</span></li>`;
  dialogo(`<h2>Como ler o mapa</h2><p>A <b>forma</b> mostra o país. A <b>cor</b> mostra se a informação já tem prova.</p><h3>Estados Unidos: forma oval</h3><ul class="leg">${l('ov', '#25a9ff', 'Azul: em apuração', 'Alguém divulgou, falta prova.')}${l('ov', '#22e06a', 'Verde: confirmado', 'Fonte confiável verificou.')}</ul><h3>Cuba: forma de losango</h3><ul class="leg">${l('lo tr', '#ff7a7a', 'Vermelho-claro tracejado: em apuração', 'Alguém divulgou, falta prova.')}${l('lo', '#d0121c', 'Vermelho-escuro: confirmado', 'Fonte confiável verificou.')}</ul><ul class="leg">${l('ov', '#97a3ae', 'Cinza: explicado ou negado', 'Não era o que parecia.')}</ul><h3>Ícones</h3><ul class="leg ics">${Object.entries(TIPO).map(([k, v]) => `<li>${ico(k)}<b>${v[0]}</b></li>`).join('')}</ul>`);
};

/* avisos sobre o mapa */
let some;
function toast(h, ms) { clearTimeout(some); $('#toast').innerHTML = h; some = setTimeout(() => $('#toast').innerHTML = '', ms); }
function alarme(t, x) { toast(`<div class="alarme"><b>${esc(t)}</b> ${esc(x)}</div>`, 6000); if (jogos) jogos.noticia(t, x); bip(); }
function superchat(f) { toast(`<div class="sup">${ico('estrela')}<b>${esc(f.nome)} R$ ${f.valor}</b><span>${esc(f.texto)}</span></div>`, 9000); bip(); }

/* lives */
const ytid = u => { try { const x = new URL(u), h = x.hostname.replace(/^(www|m)\./, ''); const id = h === 'youtu.be' ? x.pathname.slice(1) : h === 'youtube.com' ? x.searchParams.get('v') || (x.pathname.match(/^\/(?:live|embed)\/([^/]+)/) || [])[1] : ''; return /^[\w-]{11}$/.test(id) ? id : null; } catch { return null; } };
const L_ = D.lives.itens, salvas = store.get('mc-lives'); if (salvas) L_.forEach(l => Object.assign(l, salvas[l.id]));
const radar = `<svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice"><path fill="#04160f" d="M0 0h200v110H0z"/><g fill="none" stroke="#1f8f55"><circle cx="100" cy="55" r="20"/><circle cx="100" cy="55" r="45"/><circle cx="100" cy="55" r="75"/><path d="M0 55h200M100 0v110"/></g><g fill="#ffd21a"><path d="m60 30 9 3-9 3zM130 70l9 3-9 3zM150 25l9 3-9 3zM80 80l9 3-9 3z"/></g></svg>`;
function lives() {
  const vis = l => l.img === 'radar' ? radar : `<img src="${img(l.img)}" alt="" class="${l.img}">`;
  $('#lives').innerHTML = L_.map(l => { const id = ytid(l.youtube); return id ? `<div class="lv"><iframe src="https://www.youtube-nocookie.com/embed/${id}?mute=1" title="${esc(l.titulo)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : `<button class="lv" data-l="${l.id}">${vis(l)}<span class="tag"><i></i>Ao vivo</span><footer>${esc(l.titulo)}<span>${ico('gente')}${esc(l.pub)}</span></footer></button>`; }).join('');
  const lv = l => `<button class="tira" data-lives><span class="fig">${l.img === 'keywest' ? `<img src="${img('farol')}" alt="">` : vis(l) + ico('play', 'pl')}</span><span class="tx"><span class="tag">Ao vivo</span><b>${esc(l.titulo.replace(' (EUA)', ''))}</b><small>Assistir transmissão ${ico('abrir')}</small></span></button>`;
  const ad = (n, t, x) => `<button class="tira ad" data-ad><span class="fig"><img src="${img(n)}" alt="" class="${n}"></span><span class="tx"><span class="tag">Publicidade</span><b>${t}</b><small>${x} ${ico('abrir')}</small></span></button>`;
  const jg = `<button class="tira jogar" data-jogar><span class="fig"><svg viewBox="0 0 120 60" preserveAspectRatio="xMidYMid slice"><path fill="#07284a" d="M0 0h120v60H0z"/><path d="M12 42q12-26 28-8t30-6 26-6" fill="none" stroke="#ff9d00" stroke-width="11" stroke-linecap="round"/><path d="M12 42q12-26 28-8t30-6 26-6" fill="none" stroke="#ffcf0d" stroke-width="7" stroke-dasharray="5 9" stroke-linecap="round"/><circle cx="97" cy="22" r="8" fill="#ffcf0d"/><circle cx="100" cy="19" r="2.500"/><circle cx="101" cy="25" r="2.500"/><circle cx="112" cy="40" r="3" fill="#22e06a"/><circle cx="60" cy="50" r="3" fill="#ff5a62"/></svg></span><span class="tx"><span class="tag">Jogo</span><b>Cobrinha .io</b><small>Jogar agora ${ico('abrir')}</small></span></button>`;
  $('#tiras').innerHTML = lv(L_[0]) + jg + ad('pulso', 'Pulso', 'Conhecer o energético') + lv(L_[1]) + ad('relogio', 'Tempo', 'Ver relógios') + ad('carro', 'Novo SUV', 'Agendar teste');
}
// no celular a faixa mostra um cartão por vez e troca sozinha
let tocouFaixa = 0; ['touchstart', 'wheel', 'focusin'].forEach(t => $('#tiras').addEventListener(t, () => tocouFaixa = Date.now(), { passive: true }));
setInterval(() => { const f = $('#tiras'); if (!cel.matches || calmo || document.hidden || !f.offsetWidth || Date.now() - tocouFaixa < 15000) return; const i = Math.round(f.scrollLeft / f.offsetWidth) + 1; f.scrollTo({ left: i >= f.children.length ? 0 : i * f.offsetWidth, behavior: 'smooth' }); }, 7000);
$('#tiras').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.lives !== undefined) ir('lives'); else if (b.dataset.jogar !== undefined) ir('jogos'); else dialogo('<h2>Publicidade</h2><p>Anúncio fictício. Aqui abriria a página do anunciante.</p>'); };
$('#lives').onclick = e => { const b = e.target.closest('[data-l]'); if (b) editar(b.dataset.l); };
$('#gerir').onclick = () => editar(L_[0].id);
function editar(id) {
  const l = L_.find(x => x.id === id);
  dialogo(`<h2>Editar lives</h2><p>A imagem é ilustrativa. Cole um link do YouTube para exibir o player aqui. Fica salvo neste aparelho.</p><select id="q">${L_.map(x => `<option value="${x.id}" ${x === l ? 'selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select><label for="lt">Título</label><input id="lt" type="text" maxlength="40" value="${esc(l.titulo)}"><label for="lu">Link do YouTube</label><input id="lu" type="url" placeholder="https://www.youtube.com/watch?v=..." value="${esc(l.youtube)}"><p class="erro" id="le" role="alert"></p><button class="amarelo" id="ls">Salvar live</button>`);
  $('#q').onchange = e => { $('#dlg').close(); editar(e.target.value); };
  $('#ls').onclick = () => { const u = $('#lu').value.trim(); if (u && !ytid(u)) return $('#le').textContent = 'Use o link de um vídeo ou live do YouTube.'; l.titulo = $('#lt').value.trim() || l.titulo; l.youtube = u; store.set('mc-lives', Object.fromEntries(L_.map(x => [x.id, { titulo: x.titulo, youtube: x.youtube }]))); lives(); $('#dlg').close(); };
}

/* chat */
const C = D.chat, msgs = C.mensagens.map(([n, t], i) => ({ n, t, h: T0 - (7 - i) * 95e3 })), CORES = ['#9cc4e4', '#f29aa6', '#9fe08d', '#c3a2f2', '#93dcdc', '#ffd97a', '#a6b9ff']; const coresDe = {}; const corDe = n => coresDe[n] ||= CORES[Object.keys(coresDe).length % 7];
C.fixadas.forEach(f => f.t = T0 + f.seg * 1000);
function chat() { $('#msgs').innerHTML = msgs.slice(-60).map(m => `<div class="m${m.n === 'Você' ? ' eu' : ''}" style="--c:${corDe(m.n)}"><i>${esc(m.n[0])}</i><p><b>${esc(m.n)}</b>${esc(m.t)}</p><time>${hora(m.h)}</time></div>`).join(''); $('#msgs').scrollTop = 1e6; }
const ult2 = () => C.fixadas.slice(-2).reverse();
function fixadas() { const n = Date.now(); C.fixadas = C.fixadas.filter(f => f.t > n); $('#fixadas').innerHTML = ult2().map(f => `<div class="fx${f.premio ? ' premio' : f.valor >= 20 ? ' alta' : ''}" title="${esc(f.texto)}">${ico('pino')}<em>${f.premio ? 'Prêmio' : `R$ ${f.valor}`}</em><p><b>${esc(f.nome)}</b>${esc(f.texto)}</p><time></time></div>`).join(''); tique(); }
function tique() { const l = ult2(); document.querySelectorAll('.fx time').forEach((t, i) => l[i] && (t.textContent = hms(Math.max(0, (l[i].t - Date.now()) / 1000)).replace(/^00:/, ''))); if (l.some(f => f.t <= Date.now())) fixadas(); }
$('#envio').onsubmit = e => { e.preventDefault(); const t = $('#msg').value.trim(); if (t) { msgs.push({ n: 'Você', t, h: Date.now() }); $('#msg').value = ''; chat(); } };
$('#destacar').onclick = () => {
  dialogo(`<h2>Destacar mensagem</h2><p>Sua mensagem aparece sobre o mapa e fica no topo do chat. <b>Demonstração: nada é cobrado.</b></p><label for="dt">Mensagem</label><input type="text" id="dt" maxlength="120" value="${esc($('#msg').value)}"><div class="vals">${[5, 20, 50].map(v => `<label><input type="radio" name="v" value="${v}" ${v === 20 ? 'checked' : ''}><span>R$ ${v}</span></label>`).join('')}</div><p class="erro" id="de" role="alert"></p><button class="amarelo" id="ds">Destacar mensagem</button>`);
  $('#ds').onclick = () => { const texto = $('#dt').value.trim(); if (!texto) return $('#de').textContent = 'Escreva a mensagem que quer destacar.'; const valor = +$('#dlg-c [name=v]:checked').value, f = { nome: 'Você', valor, texto, t: Date.now() + valor * 6e4 }; C.fixadas.push(f); $('#msg').value = ''; $('#dlg').close(); fixadas(); superchat(f); };
};

/* mercados */
const A = D.mercados.ativos; let semente = 11; const al = () => (semente = semente * 48271 % 2147483647) / 2147483647;
A.forEach(a => { const n = 54, amp = a.valor * .004; let v = 0; const r = Array.from({ length: n }, () => v += al() - .5), ult = r[n - 1]; a.s = r.map((x, i) => a.valor * (1 - a.var / 100 * (1 - i / (n - 1))) + (x - ult * i / (n - 1)) * amp * .7); a.base = a.valor / (1 + a.var / 100); });
const num = (v, c = 2) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
function graf(a) { const lo = Math.min(...a.s), hi = Math.max(...a.s), p = a.s.map((v, i) => `${(i / (a.s.length - 1) * 200).toFixed(1)},${(52 - (v - lo) / (hi - lo) * 44).toFixed(1)}`).join(' '), c = a.var < 0 ? '#ff2f35' : '#2fe074'; return `<svg class="graf" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60L${p}L200 60z" fill="url(#g${a.var < 0 ? 0 : 1})"/><polyline points="${p}" fill="none" stroke="${c}" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>`; }
const quad = a => `<div class="q"><p class="lin"><b>${esc(a.mini)} ${num(a.valor, a.id === 'brl' ? 4 : 2)}</b><span class="${a.var < 0 ? 'cai' : 'sobe'}">${a.var < 0 ? '▼' : '▲'}${num(Math.abs(a.var))}%</span></p>${ico(a.icone, 'ic')}<div><h3 title="${esc(a.nome)}">${esc(a.curto)}</h3><small>${esc(a.un)}</small></div><div class="v">${a.pre}${num(a.valor, a.casas)}<span class="${a.var < 0 ? 'cai' : 'sobe'}">${a.var < 0 ? '' : '+'}${num(a.var)}%</span></div>${graf(a)}</div>`;
function mercados() { $('#faixa-m').innerHTML = A.filter(a => a.faixa).map(quad).join(''); $('#cards-m').innerHTML = A.map(quad).join(''); }
$('#previsoes').innerHTML = D.mercados.previsoes.map(p => `<div class="pv"><div><span>${esc(p.q)}</span><b>${p.p}%</b></div><i style="--p:${p.p}%"></i></div>`).join('');
$('#cuba').innerHTML = D.mercados.cuba.map(c => `<div class="ci"><span>${esc(c.nome)}<small>Formato previsto: ${esc(c.fonte)} · ${new Date(T0).toLocaleDateString('pt-BR')}</small></span><b>${esc(c.valor)}</b></div>`).join('');
function plantao() { const h = ['Simulação: dados fictícios', ...D.plantao, ...A.map(a => `${a.nome} ${a.pre}${num(a.valor, a.casas)} (${a.var > 0 ? '+' : ''}${num(a.var)}%)`)].map(t => `<span>${esc(t)}</span>`).join(''); $('#corre').innerHTML = h + `<div style="display:flex" aria-hidden="true">${h}</div>`; }

/* roteiro da simulação: o botão SIMULAÇÃO dispara o próximo passo */
const muda = (id, st, noticia) => { const e = ev.find(x => x.id === id); e.status = st; if (noticia) { D.feed.itens.find(x => x.id === noticia).status = st; novo = noticia; } };
const passos = [
  () => superchat(C.fixadas.find(f => f.valor >= 20) || { nome: 'Fernanda', valor: 20, texto: 'Excelente cobertura!' }),
  () => { muda('e3', 'confirmado', 'n1'); feed(); resumo(1); acontece('Navios dos EUA confirmados', 'Era só um relato. Agora imagens de satélite comprovam a presença.', 'e3'); alarme('Confirmado', 'Navios a leste de Cuba'); },
  () => { const t = Date.now(), n = { id: 'e10', lado: 'eua', tipo: 'navio', status: 'especulacao', lat: 24.0, lon: -84.2, t, titulo: 'Novo navio no Golfo do México', texto: 'Relato inicial, aguardando confirmação.', fonte: 'Radar Aberto', camada: '1B' }; D.eventos.pontos.push(n); ev.push(n); D.feed.itens.push({ id: 'n9', nome: 'Radar Aberto', arroba: '@radaraberto', camada: '1B', status: 'especulacao', t, texto: 'Nova embarcação militar é relatada no Golfo do México.', r: '4', c: '21', l: '65', rede: 'x', curto: 'Novo navio no Golfo do México.' }); novo = 'n9'; feed(); resumo(2); acontece('Novo navio no Golfo do México', 'Primeira informação. Ainda não há prova.', 'e10'); alarme('Novo relato', 'Navio no Golfo do México'); },
  () => { muda('e7', 'negado', 'n2'); feed(); resumo(3); acontece('Relato sobre Cuba é negado', 'A defesa antiaérea não mudou de lugar.', 'e7'); alarme('Negado', 'Defesa antiaérea não se moveu'); },
  () => { pr[0].t = Date.now() - 1; pron(); resumo(4); passoPara(P.length - 1); }];
let passo = 0;
$('#simular').onclick = () => { ir('painel'); if (passo >= passos.length) return toast('<div class="alarme"><b>Fim da simulação.</b> Recarregue para recomeçar.</div>', 4000); passos[passo++](); };
setTimeout(() => { if (!passo) passos[passo++](); }, 2500);

/* relógio e vida */
function segundo() { const n = Date.now(); $('#h-bsb').dataset.c = hora(n); $('#h-hav').textContent = hora(n, 'America/Havana', 1); $('#h-bsb').textContent = hora(n, 'America/Sao_Paulo', 1); pron(); tique(); }
jogos = window.iniciaJogos({
  esc, ico, img, D, dialogo,
  cheio: v => { if (document.body.dataset.aba === 'jogos') tela(v ? 'jogo' : null); },
  fala: t => { msgs.push({ n: 'Você', t, h: Date.now() }); chat(); },
  premio: texto => { C.fixadas.push({ nome: 'Você', valor: 0, premio: 1, texto, t: Date.now() + 6e4 }); fixadas(); }
}); window.MCJ = jogos;
feed(); historia(); lives(); chat(); fixadas(); mercados(); plantao(); segundo(); ir('painel'); resumo();
document.querySelectorAll('.online').forEach(o => o.textContent = '42,7 mil');
setInterval(segundo, 1000);
setInterval(() => { A.forEach(a => { a.valor += a.valor * (Math.random() - .5) * .0006; a.var = (a.valor / a.base - 1) * 100; a.s.push(a.valor); a.s.shift(); }); mercados(); }, 4000);
let k = 0; setInterval(() => { const [n, t] = C.fila[k++ % C.fila.length]; msgs.push({ n, t, h: Date.now() }); if (msgs.length > 80) msgs.shift(); const m = $('#msgs'); if (m.scrollHeight - m.scrollTop - m.clientHeight < 60) chat(); }, 9000);
})();
