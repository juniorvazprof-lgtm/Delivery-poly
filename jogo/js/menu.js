// Telas do menu: início, montar a partida, configurações, controles, créditos e pausa. O que cada opção faz continua em main.js.
const $ = id => document.getElementById(id), menu = $('menu'), TITULO = { jogar: 'Jogar', config: 'Configurações', controles: 'Controles', creditos: 'Créditos' };
export const MAPAS = {
  favela: 'Alto do Sol, favela no morro. A polícia sobe pela base de baixo; os bandidos seguram o alto. Ladeira, bar da esquina ou escadão.',
  armazem: 'Armazém 07, terminal portuário no fim da tarde. Cais, galpão e pátio: três caminhos, iguais para os dois lados, entre contêineres.',
  vila: 'Uma vila inteira: a rua da feira no meio, o beco de um lado e a oficina do outro, com bar e casa abertos.',
  casa: 'Dois reféns presos em cômodos sorteados e três ou quatro homens armados. Solte os dois e leve-os até o portão azul. Acertou um refém, acabou.',
  galpao: 'Uma esquadra patrulha a casa de treino. Vá devagar, incline nas quinas e mire.'
};
let raiz = 'inicio';
export function tela(n) {
  if (n === 'inicio' || n === 'pausa') raiz = n; menu.dataset.tela = n; $('titulo').textContent = TITULO[n] || ''; $('sair').textContent = 'Sair da partida'; $('denovo').textContent = 'Recomeçar';
  if (n === 'jogar') { const m = $('mapas'), b = m.querySelector('[aria-checked=true]'); if (b) m.scrollLeft = b.offsetLeft - m.offsetLeft - (m.clientWidth - b.offsetWidth) / 2; }
  if (!menu.hidden && !matchMedia('(pointer:coarse)').matches) menu.querySelector(`.t-${n} button:not([disabled])`)?.focus({ preventScroll: true });
}
const voltar = () => tela(raiz);
$('voltar').onclick = voltar; menu.querySelectorAll('[data-ir]').forEach(b => { b.onclick = () => tela(b.dataset.ir); });
// duas vezes para valer: perde a partida
export const confirmar = (id, f) => { const b = $(id), t = b.textContent; let quando = 0; b.onclick = () => { if (b.textContent !== t && performance.now() - quando < 4000) { b.textContent = t; f(); } else { quando = performance.now(); b.textContent = 'Toque de novo'; setTimeout(() => { if (performance.now() - quando >= 3900) b.textContent = t; }, 4000); } }; };
addEventListener('keydown', e => {
  if (menu.hidden) return; if (e.code === 'Escape' && !menu.querySelector(`.t-${raiz}`).offsetParent) { voltar(); return; }
  const k = { ArrowDown: 1, ArrowUp: -1 }[e.code]; if (!k || /^(range|file)$/.test(e.target.type) || e.target.tagName === 'TEXTAREA') return;
  const l = [...menu.querySelectorAll('button,input')].filter(b => b.offsetParent && !b.disabled), i = l.indexOf(document.activeElement); l[(i + k + l.length) % l.length]?.focus(); e.preventDefault();
});
// ---------- escolhas ----------
// Cada <select> continua sendo o dado; o que aparece são botões lado a lado, ou setas quando há muitas opções
const feitos = [];
export function atualizar() { for (const f of feitos) f(); }
function escolha(s) {
  const c = document.createElement('div'); c.className = 'esc'; s.classList.add('oculto'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true'); s.after(c); const nome = s.parentElement.querySelector('span')?.textContent || '', vai = v => { if (s.disabled) return; s.value = v; s.dispatchEvent(new Event('change')); atualizar(); };
  if (s.id === 'gunSel' || s.id === 'iniSel') {
    const o = document.createElement('output'), anda = (t, d, r) => { const b = document.createElement('button'); b.className = 'anda'; b.textContent = t; b.setAttribute('aria-label', `${nome}: ${r}`); b.onclick = () => { const l = [...s.options].filter(x => !x.hidden); if (l.length) vai(l[(Math.max(0, l.indexOf(s.selectedOptions[0])) + d + l.length) % l.length].value); }; return b; };
    c.append(anda('‹', -1, 'anterior'), o, anda('›', 1, 'próximo')); feitos.push(() => { o.textContent = s.selectedOptions[0]?.text || ''; }); return;
  }
  c.setAttribute('role', 'radiogroup'); c.setAttribute('aria-label', nome); const B = [...s.options].filter(o => !o.hidden).map(o => { const b = document.createElement('button'); b.textContent = o.text; b.setAttribute('role', 'radio'); b.onclick = () => vai(o.value); c.append(b); return [b, o.value]; });
  feitos.push(() => { for (const [b, v] of B) b.setAttribute('aria-checked', s.value === v); });
}
export function montar() {
  menu.querySelectorAll('.s>select').forEach(escolha);
  for (const o of $('mapa').options) {
    const b = document.createElement('button'), t = document.createElement('span'); t.textContent = o.text; b.append(t); b.style.backgroundImage = `url(modelos/capas/${o.value}.webp)`; b.setAttribute('role', 'radio'); $('mapas').append(b);
    b.onclick = () => { if ($('mapa').disabled || $('mapa').value === o.value) return; $('mapa').value = o.value; $('mapa').dispatchEvent(new Event('change')); atualizar(); };
    feitos.push(() => { const on = $('mapa').value === o.value; b.setAttribute('aria-checked', on); b.disabled = $('mapa').disabled && !on; });
  }
  feitos.push(() => { $('sobre').textContent = MAPAS[$('mapa').value]; const q = `url(modelos/capas/${$('mapa').value}.webp)`; if ($('fundo').style.backgroundImage !== q) $('fundo').style.backgroundImage = q; });
  const abas = [...document.querySelectorAll('[data-aba]')], abre = n => { for (const b of abas) { const on = b.dataset.aba === n; b.setAttribute('aria-selected', on); $('p-' + b.dataset.aba).hidden = !on; } atualizar(); }; for (const b of abas) b.onclick = () => abre(b.dataset.aba); abre('jogo');
  // a parte cheia da barra acompanha o valor
  feitos.push(() => menu.querySelectorAll('input[type=range]').forEach(i => i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%'))); menu.addEventListener('input', e => { if (e.target.type === 'range') atualizar(); }); atualizar();
}
