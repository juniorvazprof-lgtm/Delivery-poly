// Som: gravações reais (sons/banco.mp3, recortes em sons.js), eco de cada cômodo e o microfone barato da câmera.
// Enquanto o banco não carrega, sons sintetizados simples ocupam o lugar.
import { RECORTES } from './sons.js';
let ac, saida, mistura, mundo, abafa, eco, ruido, zum, banco = null, zero = 0, vozes = 0, bafo, lugarAtual, ambAtual; const ult = {};
export let pronto = Promise.resolve();
const U = Math.random, var_ = k => 1 + (U() - .5) * 2 * k;

export function iniciar() {
  if (ac) return ac.resume(); ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: matchMedia('(pointer:coarse)').matches ? 'balanced' : 'interactive' });
  const n = ac.sampleRate, ganho = v => { const g = ac.createGain(); g.gain.value = v; return g; };
  ruido = ac.createBuffer(1, n * 2, n); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = U() * 2 - 1;
  // microfone: estoura no tiro, perde agudo e o ganho automático fecha e volta aos poucos
  const sat = ac.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 2.4) * .8; sat.curve = c; sat.oversample = '2x';
  const grave = ac.createBiquadFilter(); grave.type = 'highpass'; grave.frequency.value = 70; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 8200; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = .012; comp.release.value = .3;
  mistura = ganho(1); saida = ganho(.8); saida.connect(sat).connect(mistura); mistura.connect(grave).connect(lp).connect(comp).connect(ganho(.76)).connect(ac.destination);
  mundo = ganho(1); abafa = ac.createBiquadFilter(); abafa.type = 'lowpass'; abafa.frequency.value = 16000; // o som dos outros não passa pelo estouro do microfone: com muita gente atirando ele virava uma massa. Um limitador próprio segura os picos.
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = .003; lim.release.value = .12; mundo.connect(abafa).connect(lim).connect(ganho(.95)).connect(mistura); eco = ganho(1);
  zum = ganho(0); const o = ac.createOscillator(); o.frequency.value = 5400; o.connect(zum).connect(ac.destination); o.start();
  pronto = fetch('sons/banco.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => {
    // um estalo no começo do arquivo mostra quanto o mp3 atrasou neste aparelho
    const q = b.getChannelData(0), fim = Math.min(q.length, b.sampleRate * .6 | 0); let i = 0; while (i < fim && Math.abs(q[i]) < .3) i++; zero = i < fim ? i / b.sampleRate - .25 : 0; banco = b;
    const r = ambiente('respira', 0); bafo = r; const a = ambAtual; ambAtual = null; if (a) trocarAmbiente(a);
  }).catch(e => console.warn('Sem gravações, uso o som sintetizado:', e.message));
}

// ---------- eco ----------
// [duração, brilho, volume, primeiras reflexões em ms]
const LUGARES = { sala: [.5, 3600, .5, [7, 13, 19, 28]], cozinha: [.6, 5200, .55, [6, 11, 17, 26]], corredor: [.75, 4200, .65, [4, 8, 13, 31, 44]], banheiro: [1.05, 7600, .8, [4, 7, 9, 14, 19]], quarto: [.34, 2600, .4, [6, 12, 18]], deposito: [.55, 4600, .55, [5, 10, 15, 22]], galpao: [2.3, 3000, .6, [22, 41, 63, 88, 120]], fora: [1.5, 1900, .2, [62, 95, 148, 210]], rua: [1.1, 2600, .2, [28, 47, 95, 140]], beco: [.7, 3400, .28, [9, 17, 31, 52]] };
const convs = {}; let pede = null, pedeT = 0;   // só troca o eco depois de um instante no lugar novo
function resposta([T, br, , refl]) {
  const n = ac.sampleRate, b = ac.createBuffer(2, n * T | 0, n); for (let k = 0; k < 2; k++) {
    const q = b.getChannelData(k); let y = 0; for (let i = 0; i < q.length; i++) { const t = i / n, a = Math.exp(-6.28 * br * Math.exp(-2.2 * t / T) / n); y = y * a + (U() * 2 - 1) * (1 - a); q[i] = y * Math.exp(-6.9 * t / T) * Math.min(1, t / .012); }
    refl.forEach((ms, j) => { const i = (ms * var_(.12) / 1000 * n) | 0; for (let m = 0; m < 22; m++) if (i + m < q.length) q[i + m] += (U() * 2 - 1) * .35 * Math.exp(-m / 7) / (1 + j * .45); });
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
function toca(nome, { vol = 1, tom = 1, p, corte = 0, sala = .5, atraso = 0, corta = 0, proprio = !p, fonte } = {}) {
  if (!ac || !banco || !RECORTES[nome]) return false; if (vozes > 24 && vol < .35) return true; const L = RECORTES[nome]; let k = U() * L.length | 0; if (k === ult[nome]) k = (k + 1) % L.length; ult[nome] = k;
  const [ini, dur] = L[k], t = ac.currentTime + atraso, s = ac.createBufferSource(), g = ac.createGain(); s.buffer = banco; s.playbackRate.value = tom * var_(.035); let no = s, sai = proprio ? saida : mundo; const nos = [g];
  if (corte) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; no.connect(f); no = f; }
  g.gain.setValueAtTime(vol, t); if (corta) g.gain.setTargetAtTime(0, t + corta, corta * .55); no.connect(g);
  const e = ac.createGain(); e.gain.value = sala; g.connect(e).connect(eco); nos.push(e);
  // quem atira de novo corta a cauda do próprio tiro anterior; sem isso, uma rajada empilhava dezenas de gravações
  if (fonte) { const v = caudas.get(fonte); if (v) { v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t + .02, fonte === 'eu' ? .12 : .06); } caudas.set(fonte, g); }
  // posição completa (de cima, de trás) só para o que está perto; o resto usa esquerda e direita, bem mais leve no celular
  if (p) { const d = Math.max(.3, Math.hypot(...p)), l = ac.createStereoPanner(), fino = d < 14 && finos < 5; l.pan.value = p[0] / d * (fino ? .6 : .85); if (fino) { const h = ac.createPanner(); h.panningModel = 'HRTF'; h.rolloffFactor = 0; h.positionX.value = p[0] / d; h.positionY.value = p[1] / d; h.positionZ.value = p[2] / d; g.connect(h).connect(l); nos.push(h); finos++; s.addEventListener('ended', () => { finos--; }); } else g.connect(l); l.connect(sai); nos.push(l); } else g.connect(sai);
  vozes++; s.onended = () => { vozes--; if (caudas.get(fonte) === g) caudas.delete(fonte); nos.forEach(q => q.disconnect()); }; s.start(t, ini + zero, dur); if (corta) s.stop(t + corta * 5); return true;
}
const caudas = new Map(); let finos = 0;
const longe = (p, a) => 1 / (1 + Math.hypot(...p) * a), ar = p => Math.max(1400, 15000 - Math.hypot(...p) * 420);

function pulso(f0, f1, dur, vol, pan = 0, tipo = 'lowpass', atraso = 0) {
  if (!ac) return; const t = ac.currentTime + atraso, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
  s.buffer = ruido; f.type = tipo; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); p.pan.value = Math.max(-1, Math.min(1, pan));
  s.connect(f).connect(g).connect(p); p.connect(saida); p.connect(eco); s.start(t, U()); s.stop(t + dur + .02);
}
function grave(f, dur, vol) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(35, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(saida); o.start(t); o.stop(t + dur); }

// ---------- tiros ----------
const aberto = () => ['fora', 'galpao', 'rua', 'beco'].includes(lugarAtual);
// seu tiro: o estouro satura o microfone; dentro de casa o eco do cômodo toma o lugar do eco do campo. O ouvido fica abafado por um instante.
export const tiro = (classe, forca = 1) => {
  const den = !aberto(), beco = lugarAtual === 'beco'; if (!toca('tiro_' + classe, { fonte: 'eu', vol: classe === 'escopeta' ? 1.9 : 1.7, sala: den ? 1.6 : beco ? 1.1 : .8, corta: den ? (classe === 'escopeta' ? .22 : .13) : 0 })) { pulso(9000, 350, .16 + forca * .08, 1.6); pulso(1200, 90, .4, .9 * forca); }
  classe === 'escopeta' ? grave(105, .24, 1.15) : grave(130, .13, .55 + forca * .15); if (!ac) return; const t = ac.currentTime, f = abafa.frequency; f.cancelScheduledValues(t); f.setValueAtTime(den ? 1100 : beco ? 3200 : 4200, t); f.setTargetAtTime(16000, t + (den ? .3 : .08), den ? .6 : .25);
};
// tiro de outro: chega com o atraso do som no ar; atrás de parede só passam os graves
export const tiroLonge = (p, classe, tapado, fonte) => {
  const d = Math.hypot(...p), v = longe(p, tapado ? .13 : .075); if (toca('tiro_' + classe, { p, fonte, vol: v * (tapado ? 1.05 : 1.25), corte: tapado ? Math.max(700, 1500 - d * 28) : ar(p), sala: tapado ? .35 : .4, corta: aberto() ? 0 : .16, atraso: d / 343 })) return;
  if (tapado) { pulso(620, 90, .3, v * 1.1, p[0] / d * .5); pulso(300, 60, .6, v * .7, 0, 'lowpass', .03); } else { pulso(6500, 260, .2, v * 1.2, p[0] / d); pulso(700, 80, .5, v * .7, p[0] / d, 'lowpass', .02); }
};
export const zumbido = f => { if (!ac) return; const t = ac.currentTime; zum.gain.cancelScheduledValues(t); zum.gain.setValueAtTime(Math.min(.03, zum.gain.value + f * .006), t); zum.gain.setTargetAtTime(0, t + .15, 1.1); };
// bala passando perto: estalo seco e o rasgo no ar
let ultZ = 0; export const zunido = () => { if (!ac || ac.currentTime - ultZ < .09) return; ultZ = ac.currentTime; const l = U() * 2 - 1; pulso(9000, 5000, .018, .9, l, 'highpass'); pulso(4200, 1100, .16, .45, l, 'bandpass', .012); };
export const capsula = (p, tipo, piso) => { const v = longe(p, .3); if (piso === 'grama') return; toca('capsula_' + (tipo === '12' ? '9' : tipo), { p, vol: v * (piso === 'madeira' ? .7 : .9), corte: piso === 'madeira' ? 4200 : 0, tom: (piso === 'madeira' ? .9 : 1) * (tipo === '12' ? .55 : 1), sala: .5 }); };

// ---------- arma na mão ----------
const MANEJO = { clique: ['clique', .5], vazio: ['clique', .8], tira: ['pente_sai', .75], poe: ['pente_entra', .8], puxa: ['ferrolho', .65], cartucho: ['pente_entra', .6, 1.25], pega: ['tecido', .4], bombaTras: ['bomba_tras', .62], bombaFrente: ['bomba_frente', .74] };
export const manejo = (q, p, tapado) => { const [n, v, tom = 1] = MANEJO[q]; if (toca(n, p ? { p, vol: v * longe(p, .22) * 1.4, tom, corte: tapado ? 900 : ar(p) } : { vol: v, tom, sala: .3 })) return; pulso(3200, 1800, .035, .5 * v, 0, 'bandpass'); };
export const clique = () => manejo('clique');
export const pancada = () => { if (!toca('pente_entra', { vol: .8, sala: .3 })) pulso(1300, 250, .06, .9, -.1); };

// ---------- corpo ----------
// fôlego contínuo: sobe com o esforço e o susto
export const respirar = f => { if (!ac || !bafo) return; const t = ac.currentTime; bafo.g.gain.setTargetAtTime(Math.max(0, f - .15) * .6, t, .5); bafo.s.playbackRate.setTargetAtTime(.86 + f * .3, t, .8); };
export const passo = (v, piso = 'cimento') => { if (!toca('passo_' + piso, { vol: .5 * v, sala: .35, corte: 5200 })) { pulso(420, 90, .1, .28 * v); pulso(2600, 1500, .04, .05 * v, 0, 'bandpass'); } if (v > .3) toca('tecido', { vol: .22 * v, sala: .1 }); };
// passo de outra pessoa, posicionado em volta do jogador
export function passoDe(x, y, z, forca, piso, tapado) {
  const p = [x, y, z], d = Math.hypot(x, y, z), vol = (.35 + forca * .95) * 1.05 / (1 + d * .16 + d * d * .022) * (tapado ? .5 : 1); if (vol < (tapado ? .07 : .035)) return;
  if (!toca('passo_' + piso, { p, vol, corte: tapado ? 850 : ar(p), sala: .6 })) pulso(420, 90, .1, vol * .5, x / Math.max(1, d)); else if (forca > .5) toca('tecido', { p, vol: vol * .22, corte: tapado ? 700 : ar(p), sala: .2 });
}
export const queda = p => { toca('queda', { p, vol: .5 * longe(p, .14), corte: ar(p), sala: .5 }); };
export const batida = () => { grave(95, .22, 1); toca('queda', { vol: .6, corte: 900, sala: .1 }); pulso(700, 120, .15, .6); };
const ALVO = { concreto: [['bate_concreto', 1.1], ['lasca', .5]], chapa: [['bate_madeira', .5], ['lasca', .75]], madeira: [['bate_madeira', 1]], metal: [['capsula_762', 1.1, .62], ['bate_concreto', .5, 1.4]] };
export const impacto = (p, mat) => {
  const v = longe(p, .1); if (mat === 'corpo') { toca('queda', { p, vol: .9 * v, tom: 1.7, corte: 1500, corta: .06, sala: .2 }); return; }
  let ok = false; for (const [n, k, tom = 1] of ALVO[mat] || ALVO.concreto) ok = toca(n, { p, vol: k * v, tom, corte: ar(p), sala: .6 }) || ok; if (!ok) pulso(3000, 500, .1, .75 * v, p[0] / Math.hypot(...p));
};
