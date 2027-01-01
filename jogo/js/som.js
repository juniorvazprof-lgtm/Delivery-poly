// Som: gravações reais (sons/banco.mp3, recortes em sons.js), eco de cada cômodo e o microfone barato da câmera.
// Enquanto o banco não carrega, sons sintetizados simples ocupam o lugar.
import { RECORTES } from './sons.js';
let ac, saida, arma, mistura, mundo, abafa, eco, ruido, zum, banco = null, zero = 0, vozes = 0, bafo, lugarAtual, ambAtual; const ult = {};
export let pronto = Promise.resolve();
let geral = null, vol_ = 1;
export const volume = v => { vol_ = v * v; if (geral) geral.gain.setTargetAtTime(vol_, ac.currentTime, .05); };
const U = Math.random, var_ = k => 1 + (U() - .5) * 2 * k;

export function iniciar() {
  if (ac) return ac.resume(); ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: matchMedia('(pointer:coarse)').matches ? 'balanced' : 'interactive' });
  const n = ac.sampleRate, ganho = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  ruido = ac.createBuffer(1, n * 2, n); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = U() * 2 - 1;
  // microfone: estoura no tiro, perde agudo e o ganho automático fecha e volta aos poucos
  const sat = ac.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 2.4) * .8; sat.curve = c; sat.oversample = '2x';
  const grave = ac.createBiquadFilter(); grave.type = 'highpass'; grave.frequency.value = 45; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 14500; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -8; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = .012; comp.release.value = .3;
  mistura = ganho(1); saida = ganho(.8); saida.connect(sat).connect(mistura); mistura.connect(grave).connect(lp).connect(comp).connect(ganho(.72)).connect(geral = ganho(vol_)); geral.connect(ac.destination);
  // o seu tiro tem caminho próprio: a curva é suave e vai até o dobro do volume, então o estouro arredonda sem rachar nem engolir o médio
  const doce = ac.createWaveShaper(), cd = new Float32Array(1025); for (let i = 0; i < 1025; i++) cd[i] = Math.tanh((i / 512 - 1) * 2.2) * 1.42; doce.curve = cd; doce.oversample = '2x'; arma = ganho(.5); arma.connect(doce).connect(mistura);
  mundo = ganho(1); abafa = ac.createBiquadFilter(); abafa.type = 'lowpass'; abafa.frequency.value = 16000; // o som dos outros não passa pelo estouro do microfone: com muita gente atirando ele virava uma massa. Um limitador próprio segura os picos.
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .12; mundo.connect(abafa).connect(lim).connect(ganho(.95)).connect(mistura); eco = ganho(1);
  zum = ganho(0); const o = ac.createOscillator(); o.frequency.value = 5400; o.connect(zum).connect(geral); o.start();
  pronto = fetch('sons/banco.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => {
    // um estalo no começo do arquivo mostra quanto o mp3 atrasou neste aparelho
    const q = b.getChannelData(0), fim = Math.min(q.length, b.sampleRate * .6 | 0); let i = 0; while (i < fim && Math.abs(q[i]) < .3) i++; zero = i < fim ? i / b.sampleRate - .25 : 0; banco = b;
    const r = ambiente('respira', 0); bafo = r; const a = ambAtual; ambAtual = null; if (a) trocarAmbiente(a);
  }).catch(e => console.warn('Sem gravações, uso o som sintetizado:', e.message));
}

// ---------- eco ----------
// [duração, brilho, volume, primeiras reflexões em ms]
const LUGARES = { sala: [.5, 3600, .5, [7, 13, 19, 28]], cozinha: [.6, 5200, .55, [6, 11, 17, 26]], corredor: [.75, 4200, .65, [4, 8, 13, 31, 44]], banheiro: [1.05, 7600, .8, [4, 7, 9, 14, 19]], quarto: [.34, 2600, .4, [6, 12, 18]], deposito: [.55, 4600, .55, [5, 10, 15, 22]], galpao: [2.3, 3000, .6, [22, 41, 63, 88, 120]], 
  // ao ar livre não há chiado de sala: o som bate em cada fachada e volta depois do morro. [ms, força, brilho em Hz]
  fora: [2.6, 1500, .30, null, [[74, .55, 5200], [131, .42, 4300], [212, .5, 3200], [318, .36, 2500], [455, .3, 1900], [640, .22, 1500], [890, .15, 1100]]],
  rua: [2.3, 1700, .30, null, [[31, .8, 7600], [52, .55, 6400], [88, .5, 5200], [143, .4, 4200], [226, .46, 3100], [342, .34, 2400], [505, .27, 1800], [730, .18, 1300], [980, .11, 1000]]],
  beco: [1.7, 2300, .42, null, [[11, 1, 9000], [19, .8, 8200], [29, .66, 7200], [41, .5, 6200], [67, .42, 5200], [118, .3, 4000], [205, .3, 2900], [345, .22, 2100], [560, .14, 1500]]] };
const convs = {}; let pede = null, pedeT = 0;   // só troca o eco depois de um instante no lugar novo
function resposta([T, br, , refl, campo]) {
  const n = ac.sampleRate, b = ac.createBuffer(2, n * T | 0, n); for (let k = 0; k < 2; k++) {
    const q = b.getChannelData(k); let y = 0; for (let i = 0; i < q.length; i++) { const t = i / n, a = Math.exp(-6.28 * br * Math.exp(-2.2 * t / T) / n); y = y * a + (U() * 2 - 1) * (1 - a); q[i] = y * Math.exp(-6.9 * t / T) * Math.min(1, t / .012); }
    if (campo) {                                                              // a cauda difusa entra devagar, por baixo dos ecos separados
      for (let i = 0; i < q.length; i++) q[i] *= .030 * Math.min(1, Math.max(0, (i / n - .05) / .22)) * Math.exp(3.4 * i / n / T);
      for (const [ms, f, hz] of campo) { const i = ms * var_(.09) / 1000 * n | 0, a = Math.exp(-6.28 * hz / n), dur = (1.2 + ms / 26) / 1000 * n; let y = 0; const sinal = U() < .5 ? -1 : 1; for (let m = 0; m < dur * 5 && i + m < q.length; m++) { y = y * a + ((m === 0 ? sinal * 5 : 0) + (U() * 2 - 1) * Math.exp(-m / dur)) * (1 - a); q[i + m] += y * f * 1.5 / Math.sqrt(1 - a) / Math.sqrt(1 + ms / 40); } }
    } else refl.forEach((ms, j) => { const i = (ms * var_(.12) / 1000 * n) | 0; for (let m = 0; m < 22; m++) if (i + m < q.length) q[i + m] += (U() * 2 - 1) * .35 * Math.exp(-m / 7) / (1 + j * .45); });
    let e = 0; for (const v of q) e += v * v; e = 1 / Math.sqrt(e); for (let i = 0; i < q.length; i++) q[i] *= e;       // mesma energia em todo cômodo
  } return b;
}
export function lugar(nome) {
  if (!ac || nome === lugarAtual) { pede = null; return; } if (lugarAtual) { if (pede !== nome) { pede = nome; pedeT = ac.currentTime; return; } if (ac.currentTime - pedeT < .35) return; } pede = null; const t = ac.currentTime, L = LUGARES[nome] || LUGARES.sala; if (lugarAtual) { const v = convs[lugarAtual]; v.g.gain.setTargetAtTime(0, t, .12); const q = lugarAtual; setTimeout(() => { if (lugarAtual !== q) { try { eco.disconnect(v.c); } catch { /* já solto */ } v.solto = true; } }, 900); } lugarAtual = nome;
  let v = convs[nome]; if (!v) { v = convs[nome] = { c: ac.createConvolver(), g: ac.createGain(), solto: true }; v.c.normalize = false; v.c.buffer = resposta(L); v.g.gain.value = 0; v.c.connect(v.g).connect(mistura); } if (v.solto) { eco.connect(v.c); v.solto = false; } v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(L[2], t, .12);
  trocarAmbiente(nome);
}
// ruído de fundo: rua do lado de fora, geladeira na cozinha, ventilação no galpão
const AMB = { fora: [['fora', .05]], rua: [['fora', .045]], beco: [['fora', .04]], cozinha: [['geladeira', .022], ['fora', .014]], galpao: [['ventila', .035]], sala: [['fora', .018], ['geladeira', .006]], corredor: [['fora', .01], ['geladeira', .005]] }, lacos = {};
function ambiente(nome, vol) { if (lacos[nome]) return lacos[nome]; const [[i, d]] = RECORTES[nome], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = banco; s.loop = true; s.loopStart = i + zero; s.loopEnd = i + d + zero; g.gain.value = vol; s.connect(g).connect(saida); s.start(0, i + zero + U() * d * .8); return lacos[nome] = { s, g }; }
function trocarAmbiente(n) { ambAtual = n; if (!banco) return; const q = Object.fromEntries(AMB[n] || [['fora', .012]]); for (const k of ['fora', 'geladeira', 'ventila']) if (q[k] || lacos[k]) ambiente(k, 0).g.gain.setTargetAtTime(q[k] || 0, ac.currentTime, .35); }

// ---------- tocar ----------
// p = [x direita, y cima, z atrás] em metros, ou nada para o que está com o jogador
function toca(nome, { vol = 1, tom = 1, p, corte = 0, sala = .5, atraso = 0, corta = 0, proprio = !p, fonte, corteEco = 0, via, claro = 0 } = {}) {
  if (!ac || !banco || !RECORTES[nome]) return false; if (vozes > 24 && vol < .35) return true; const L = RECORTES[nome]; let k = U() * L.length | 0; if (k === ult[nome]) k = (k + 1) % L.length; ult[nome] = k;
  const [ini, dur] = L[k], t = ac.currentTime + atraso, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = banco; s.playbackRate.value = tom * var_(.035); let no = s, sai = via || (proprio ? saida : mundo); const nos = [g];
  if (corte) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; no.connect(f); no = f; }
  if (claro) { const f = ac.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 420; f.gain.value = claro; no.connect(f); no = f; }
  g.gain.setValueAtTime(vol, t); if (corta) g.gain.setTargetAtTime(0, t + corta, corta * .55); no.connect(g);
  const e = ac.createGain(); e.gain.value = sala; nos.push(e);
  if (corteEco) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corteEco; s.connect(f).connect(e).connect(eco); nos.push(f); } else g.connect(e).connect(eco);   // de trás da parede, o eco chega mais claro que o som direto
  // quem atira de novo corta a cauda do próprio tiro anterior; sem isso, uma rajada empilhava dezenas de gravações
  if (fonte) { const v = caudas.get(fonte); if (v) { v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t + .02, fonte === 'eu' ? .12 : .06); } caudas.set(fonte, g); }
  // posição completa (de cima, de trás) só para o que está perto; o resto usa esquerda e direita, bem mais leve no celular
  if (p) { const d = Math.max(.3, Math.hypot(...p)), l = ac.createStereoPanner(), fino = d < 14 && finos < 5; l.pan.value = p[0] / d * (fino ? .6 : .85); if (fino) { const h = ac.createPanner(); h.panningModel = 'HRTF'; h.rolloffFactor = 0; h.positionX.value = p[0] / d; h.positionY.value = p[1] / d; h.positionZ.value = p[2] / d; g.connect(h).connect(l); nos.push(h); finos++; s.addEventListener('ended', () => { finos--; }); } else g.connect(l); l.connect(sai); nos.push(l); } else g.connect(sai);
  vozes++; s.onended = () => { vozes--; if (caudas.get(fonte) === g) caudas.delete(fonte); nos.forEach(q => q.disconnect()); }; s.start(t, ini + zero, dur); if (corta) s.stop(t + corta * 5); return true;
}
const caudas = new Map(); let finos = 0;
const longe = (p, a) => 1 / (1 + Math.hypot(...p) * a), ar = p => Math.max(2600, 17000 * Math.exp(-Math.hypot(...p) / 55));

function pulso(f0, f1, dur, vol, pan = 0, tipo = 'lowpass', atraso = 0) {
  if (!ac) return; const t = ac.currentTime + atraso, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
  s.buffer = ruido; f.type = tipo; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); p.pan.value = Math.max(-1, Math.min(1, pan));
  s.connect(f).connect(g).connect(p); p.connect(saida); p.connect(eco); s.start(t, U()); s.stop(t + dur + .02);
}
function grave(f, dur, vol) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(35, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(saida); o.start(t); o.stop(t + dur); }

// ---------- tiros ----------
const aberto = () => ['fora', 'galpao', 'rua', 'beco'].includes(lugarAtual);
// seu tiro: estouro limpo e seco; ao ar livre vem depois o eco das casas e do morro, dentro de casa o do cômodo
export const tiro = (classe, forca = 1) => {
  const den = !aberto(), doze = classe === 'escopeta';
  if (!toca('tiro_' + classe, { fonte: 'eu', via: arma, claro: doze ? 7 : 0, vol: doze ? 1.15 : 1.6, sala: den ? 1.6 : 1, corta: den ? (doze ? .22 : .13) : 0 })) { pulso(9000, 350, .16 + forca * .08, 1.6); pulso(1200, 90, .4, .9 * forca); }
  doze ? grave(100, .14, .2) : grave(120, .07, .16 + forca * .06); if (!ac || !den) return;
  const t = ac.currentTime, f = abafa.frequency; f.cancelScheduledValues(t); f.setValueAtTime(1100, t); f.setTargetAtTime(16000, t + .3, .6);   // só em lugar fechado o ouvido fica abafado
};
// tiro de outro: chega com o atraso do som no ar. Atrás de parede o som direto perde o agudo, mas o eco dá a volta pelas casas
export const tiroLonge = (p, classe, tapado, fonte) => {
  const d = Math.hypot(...p), v = longe(p, tapado ? .10 : .07), a = aberto(); if (toca('tiro_' + classe, { p, fonte, vol: v * (tapado ? .95 : 1.25), corte: tapado ? a ? Math.max(1500, 3600 - d * 32) : Math.max(700, 1500 - d * 28) : ar(p), corteEco: tapado && a ? Math.max(2600, 7000 - d * 60) : 0, sala: a ? (tapado ? 1.5 * v : .7 + Math.min(.6, d / 60)) : tapado ? .35 : .4, corta: a ? 0 : .16, atraso: d / 343 })) return;
  if (tapado) { pulso(620, 90, .3, v * 1.1, p[0] / d * .5); pulso(300, 60, .6, v * .7, 0, 'lowpass', .03); } else { pulso(6500, 260, .2, v * 1.2, p[0] / d); pulso(700, 80, .5, v * .7, p[0] / d, 'lowpass', .02); }
};
export const zumbido = f => { if (!ac) return; const t = ac.currentTime; zum.gain.cancelScheduledValues(t); zum.gain.setValueAtTime(Math.min(.03, zum.gain.value + f * .006), t); zum.gain.setTargetAtTime(0, t + .15, 1.1); };
// bala passando perto: estalo seco e o rasgo no ar
let ultZ = 0; export const zunido = () => { if (!ac || ac.currentTime - ultZ < .09) return; ultZ = ac.currentTime; const l = U() * 2 - 1; pulso(9000, 5000, .018, .9, l, 'highpass'); pulso(4200, 1100, .16, .45, l, 'bandpass', .012); };
export const capsula = (p, tipo, piso) => { const v = longe(p, .3); if (piso === 'grama') return; toca('capsula_' + (tipo === '12' ? '9' : tipo), { p, vol: v * (piso === 'madeira' ? .7 : .9), corte: piso === 'madeira' ? 4200 : 0, tom: (piso === 'madeira' ? .9 : 1) * (tipo === '12' ? .55 : 1), sala: .5 }); };

// ---------- arma na mão ----------
const MANEJO = { clique: ['clique', .5], vazio: ['clique', .8], morto: ['clique', .2, .8], travou: ['ferrolho', .4, 1.35], solta: ['ferrolho', .6, 1.2], tira: ['pente_sai', .75], poe: ['pente_entra', .8], puxa: ['ferrolho', .65], cartucho: ['pente_entra', .6, 1.25], pega: ['tecido', .4], bombaTras: ['bomba_tras', .62], bombaFrente: ['bomba_frente', .74] };
export const manejo = (q, p, tapado) => { const [n, v, tom = 1] = MANEJO[q]; if (toca(n, p ? { p, vol: v * longe(p, .22) * 1.4, tom, corte: tapado ? 900 : ar(p) } : { vol: v, tom, sala: .3 })) return; pulso(3200, 1800, .035, .5 * v, 0, 'bandpass'); };
export const clique = () => manejo('clique');
export const pancada = () => { if (!toca('pente_entra', { vol: .8, sala: .3 })) pulso(1300, 250, .06, .9, -.1); };

// ---------- corpo ----------
// fôlego contínuo: sobe com o esforço e o susto
export const respirar = f => { if (!ac || !bafo) return; const t = ac.currentTime; bafo.g.gain.setTargetAtTime(Math.max(0, f - .15) * .6, t, .5); bafo.s.playbackRate.setTargetAtTime(.86 + f * .3, t, .8); };
// o corpo chega ao microfone sem passar pelo ar: pancada surda, sem eco
function encosta(f, dur, vol) { const t = ac.currentTime, s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; l.type = 'lowpass'; l.frequency.value = f; l.Q.value = 2.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(l).connect(g).connect(saida); s.start(t, U()); s.stop(t + dur + .02); s.onended = () => g.disconnect(); }
// a câmera raspa na roupa e bate no colete
export const roca = f => { if (!ac) return; toca('tecido', { vol: .3 * f, tom: .72, corte: 2600, sala: 0 }); encosta(260, .09, .5 * f); };
// vento no microfone: sopra do lado para onde a câmera gira. Some sozinho se ninguém chamar de novo (jogo pausado)
let sopro = null, soproT = 0, soproOn = false;
export function vento(giro, vel) {
  if (!ac) return; const t = ac.currentTime; if (t - soproT < .03) return; soproT = t;
  const f = Math.min(1, Math.max(0, Math.abs(giro) - 1.6) / 6), r = Math.min(1, Math.max(0, vel - 2.4) / 1.6) * .16; if (f + r < .01) { if (!soproOn) return; soproOn = false; } else soproOn = true;
  if (!sopro) sopro = [-1, 1].map(lado => { const s = ac.createBufferSource(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = ruido; s.loop = true; a.type = 'lowpass'; a.frequency.value = 420; a.Q.value = 1.4; b.type = 'highpass'; b.frequency.value = 70; g.gain.value = 0; p.pan.value = lado * .8; s.connect(a).connect(b).connect(g).connect(p).connect(saida); s.start(t, U()); return { g: g.gain, f: a.frequency, lado }; });
  for (const c of sopro) { const perto = giro * c.lado < 0 ? 1 : .22, v = (f * perto + r) * (.55 + U() * .75) * .75; c.g.cancelScheduledValues(t); c.g.setTargetAtTime(v, t, .035); c.g.setTargetAtTime(0, t + .12, .09); c.f.setTargetAtTime(320 + 900 * f * perto, t, .05); }
}
export const passo = (v, piso = 'cimento') => { if (ac && v > .3) encosta(150, .1, .34 * Math.min(1.2, v)); if (!toca('passo_' + piso, { vol: .5 * v, sala: .35, corte: 5200 })) { pulso(420, 90, .1, .28 * v); pulso(2600, 1500, .04, .05 * v, 0, 'bandpass'); } if (v > .3) toca('tecido', { vol: .22 * v, sala: .1 }); };
// passo de outra pessoa, posicionado em volta do jogador
export function passoDe(x, y, z, forca, piso, tapado) {
  const p = [x, y, z], d = Math.hypot(x, y, z), vol = (.35 + forca * .95) * 1.05 / (1 + d * .16 + d * d * .022) * (tapado ? .5 : 1); if (vol < (tapado ? .07 : .035)) return;
  if (!toca('passo_' + piso, { p, vol, corte: tapado ? 850 : ar(p), sala: .6 })) pulso(420, 90, .1, vol * .5, x / Math.max(1, d)); else if (forca > .5) toca('tecido', { p, vol: vol * .22, corte: tapado ? 700 : ar(p), sala: .2 });
}
export const queda = p => { toca('queda', { p, vol: .5 * longe(p, .14), corte: ar(p), sala: .5 }); };
// câmera perdendo o sinal: o chiado cresce, engole o som do lugar e é cortado seco; o lugar volta com a câmera seguinte
export function chiado(sobe, cheio) {
  if (!ac) return; const t = ac.currentTime, fim = t + sobe + cheio, s = ac.createBufferSource(), f = ac.createBiquadFilter(), p = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; s.loop = true; f.type = 'highpass'; f.frequency.value = 480; p.type = 'peaking'; p.frequency.value = 3100; p.Q.value = .8; p.gain.value = 7;
  g.gain.setValueAtTime(.0001, t); for (let q = 0; q < 1; q += .12) g.gain.setValueAtTime(.2 * q * q + (U() < .4 ? .1 : 0) * U(), t + sobe * q); g.gain.setValueAtTime(.2, t + sobe); for (let q = sobe + .05; q < sobe + cheio; q += .05) g.gain.setValueAtTime(.17 + U() * .06, t + q); g.gain.setValueAtTime(0, fim);
  s.connect(f).connect(p).connect(g).connect(mistura); s.start(t, U()); s.stop(fim + .02);
  for (const [n, v] of [[mundo, 1], [saida, .8]]) { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(v, t); n.gain.linearRampToValueAtTime(v * .12, t + sobe); n.gain.setValueAtTime(0, fim); n.gain.setValueAtTime(0, fim + .15); n.gain.linearRampToValueAtTime(v, fim + .4); }
}
export const batida = () => { grave(95, .22, 1); toca('queda', { vol: .6, corte: 900, sala: .1 }); pulso(700, 120, .15, .6); };
const ALVO = { concreto: [['bate_concreto', 1.1], ['lasca', .5]], chapa: [['bate_madeira', .5], ['lasca', .75]], madeira: [['bate_madeira', 1]], metal: [['capsula_762', 1.1, .62], ['bate_concreto', .5, 1.4]] };
export const impacto = (p, mat) => {
  const v = longe(p, .1); if (mat === 'corpo') { toca('queda', { p, vol: .9 * v, tom: 1.7, corte: 1500, corta: .06, sala: .2 }); return; }
  let ok = false; for (const [n, k, tom = 1] of ALVO[mat] || ALVO.concreto) ok = toca(n, { p, vol: k * v, tom, corte: ar(p), sala: .6 }) || ok; if (!ok) pulso(3000, 500, .1, .75 * v, p[0] / Math.hypot(...p));
};

// ---------- granadas ----------
// estouro forte perto: o ouvido fecha e o zumbido demora a sair
export function ensurdecer(f) { if (!ac || f <= .05) return; const t = ac.currentTime, q = abafa.frequency; q.cancelScheduledValues(t); q.setValueAtTime(5000 - 4550 * Math.min(1, f), t); q.setTargetAtTime(16000, t + .5 + f * 1.6, .5 + f); zum.gain.cancelScheduledValues(t); zum.gain.setValueAtTime(.034 * Math.min(1, f), t); zum.gain.setTargetAtTime(0, t + .6 + f * 1.4, .5 + f); }
const boom = (n, forte) => (p, tapado, d) => {
  const perto = d < 12 && !tapado, v = longe(p, tapado ? .055 : .035), a = aberto(); if (!toca(n, perto ? { via: arma, vol: 1.7 * v * forte, sala: a ? 1.2 : 1.7 } : { p, vol: 1.5 * v * forte, corte: tapado ? Math.max(700, 2600 - d * 40) : ar(p), corteEco: tapado && a ? 3000 : 0, sala: a ? 1.3 : .7, atraso: d / 343 })) { pulso(5000, 120, .5, 1.6 * v * forte); }
  if (forte > .95) grave(62, .5, Math.min(1, 1.5 * v)); ensurdecer((n === 'estouro' ? 1.25 : 1.1) * (1 - d / (n === 'estouro' ? 15 : 13)) * (tapado ? .3 : 1));
};
export const explosao = boom('explosao', 1), estouro = boom('estouro', .9);
export const gas = (p, tapado, f = 1) => { toca('gas', { p, vol: .55 * f * longe(p, .22), corte: tapado ? 1500 : Math.min(9000, ar(p)), sala: .3 }); };
export const lata = (p, f, tapado) => { toca('lata', { p, vol: 1.7 * f * longe(p, .13), corte: tapado ? 1300 : ar(p), sala: .6 }); };
export const pino = () => { toca('pino', { vol: .45, sala: .2 }); toca('clique', { vol: .5, tom: 1.3, atraso: .05, sala: .2 }); };
export const alavanca = () => { toca('capsula_762', { vol: .42, tom: .8, corta: .12, sala: .4 }); };
