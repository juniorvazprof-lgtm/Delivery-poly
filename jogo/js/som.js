// Sons sintetizados, com microfone "estourando" como numa câmera barata.
let ac, saida, eco, ruido, zum;
export function iniciar() {
  if (ac) return ac.resume(); ac = new (window.AudioContext || window.webkitAudioContext)();
  const n = ac.sampleRate; ruido = ac.createBuffer(1, n * 2, n); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const sat = ac.createWaveShaper(), c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * 2.6) * .75; sat.curve = c;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7200; const comp = ac.createDynamicsCompressor(); comp.release.value = .35;
  saida = ac.createGain(); saida.gain.value = .8; saida.connect(sat).connect(lp).connect(comp).connect(ac.destination);
  const ir = ac.createBuffer(2, n * 1.6, n); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 4); }
  const cv = ac.createConvolver(); cv.buffer = ir; eco = ac.createGain(); eco.gain.value = .25; eco.connect(cv).connect(saida);
  const amb = ac.createBufferSource(), fa = ac.createBiquadFilter(), ga = ac.createGain(); amb.buffer = ruido; amb.loop = true; fa.type = 'lowpass'; fa.frequency.value = 260; ga.gain.value = .035; amb.connect(fa).connect(ga).connect(saida); amb.start();   // ventilação do galpão
  zum = ac.createGain(); zum.gain.value = 0; const o = ac.createOscillator(); o.frequency.value = 5400; o.connect(zum).connect(ac.destination); o.start();
}
export const dentro = v => { if (ac) eco.gain.setTargetAtTime(v ? .6 : .18, ac.currentTime, .2); };
function pulso(f0, f1, dur, vol, pan = 0, tipo = 'lowpass', atraso = 0) {
  if (!ac) return; const t = ac.currentTime + atraso, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
  s.buffer = ruido; f.type = tipo; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); p.pan.value = pan;
  s.connect(f).connect(g).connect(p); p.connect(saida); p.connect(eco); s.start(t, Math.random()); s.stop(t + dur + .02);
}
function grave(f, dur, vol) { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(35, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(saida); o.start(t); o.stop(t + dur); }
export const tiro = (forca = 1) => { pulso(9000, 350, .16 + forca * .08, 1.6); pulso(1200, 90, .4, .9 * forca); grave(150, .16, 1.1); };
// tapado: há parede no caminho, então só passam os graves
export const tiroLonge = (dist, pan, tapado) => { const v = 1.3 / (1 + dist * .09); if (tapado) { pulso(620, 90, .3, v * 1.1, pan * .5); pulso(300, 60, .6, v * .7, pan * .3, 'lowpass', .03); } else { pulso(6500, 260, .2, v * 1.2, pan); pulso(700, 80, .5, v * .7, pan, 'lowpass', .02); } };
export const zumbido = f => { if (!ac) return; const t = ac.currentTime; zum.gain.cancelScheduledValues(t); zum.gain.setValueAtTime(Math.min(.03, zum.gain.value + f * .006), t); zum.gain.setTargetAtTime(0, t + .15, 1.1); };
export const respirar = f => { pulso(900, 1500, .42, .05 * f, 0, 'bandpass'); pulso(1100, 500, .6, .06 * f, 0, 'bandpass', .5); };
export const passo = v => { pulso(420, 90, .1, .28 * v); pulso(2600, 1500, .04, .05 * v, 0, 'bandpass'); };
// Passo de outra pessoa, posicionado em volta do jogador (x direita, y cima, z atrás). Com fone dá para saber de onde vem.
// piso: [corte do calcanhar, vol, filtro da sola, vol, duração, corpo grave]
const PISO = { madeira: [340, 1, 1500, .20, .055, .8], azulejo: [460, .7, 3100, .42, .035, .25], cimento: [400, .8, 2300, .34, .045, .3], grama: [230, .55, 3800, .20, .11, .1] };
export function passoDe(x, y, z, forca, piso, tapado) {
  if (!ac) return; const [c, cv, s, sv, dur, corpo] = PISO[piso] || PISO.cimento, d = Math.hypot(x, y, z), t = ac.currentTime, vol = forca * 2.1 / (1 + d * .16 + d * d * .012) * (tapado ? .62 : 1); if (vol < .02) return;
  const p = ac.createPanner(), f = ac.createBiquadFilter(), g = ac.createGain(), k = 1 / Math.max(.3, d); p.panningModel = 'HRTF'; p.rolloffFactor = 0; p.positionX.value = x * k; p.positionY.value = y * k; p.positionZ.value = z * k;
  f.type = 'lowpass'; f.frequency.value = tapado ? 900 : Math.max(2200, 9000 - d * 420); g.gain.value = vol; const lado = ac.createStereoPanner(); lado.pan.value = x * k * .65; f.connect(g).connect(p); p.connect(lado).connect(saida); const e = ac.createGain(); e.gain.value = .5; p.connect(e).connect(eco);
  const som = (tipo, fr, q, v, dd, at) => { const o = ac.createBufferSource(), b = ac.createBiquadFilter(), h = ac.createGain(); o.buffer = ruido; o.playbackRate.value = .85 + Math.random() * .3; b.type = tipo; b.frequency.value = fr * (.88 + Math.random() * .24); b.Q.value = q; h.gain.setValueAtTime(.0001, t + at); h.gain.exponentialRampToValueAtTime(v, t + at + .004); h.gain.exponentialRampToValueAtTime(.0008, t + at + dd); o.connect(b).connect(h).connect(f); o.start(t + at, Math.random()); o.stop(t + at + dd + .02); };
  const rola = .085 - forca * .03; som('lowpass', c, .8, cv, .085, 0); som('bandpass', s, .9, sv, dur, .002); som('lowpass', c * .8, .7, cv * .45, .07, rola); som('bandpass', s * 1.25, .8, sv * .6, dur * 1.3, rola);
  if (corpo) { const o = ac.createOscillator(), h = ac.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(62, t + .09); h.gain.setValueAtTime(corpo * .7, t); h.gain.exponentialRampToValueAtTime(.001, t + .1); o.connect(h).connect(f); o.start(t); o.stop(t + .11); }
  if (forca > .5) som('highpass', 4200, .5, .05 * forca, .12, .03);      // equipamento balançando
  setTimeout(() => { p.disconnect(); lado.disconnect(); e.disconnect(); }, 600);
}
export const clique = (a = 0) => pulso(3200, 1800, .035, .5, .15, 'bandpass', a);
export const zunido = () => pulso(5200, 1500, .13, .5, Math.random() * 2 - 1, 'bandpass');
export const batida = () => { grave(95, .22, 1); pulso(700, 120, .15, .8); };
const TIMBRE = { metal: [5200, 2600, .2, 'bandpass'], madeira: [900, 260, .1, 'lowpass'], chapa: [1500, 300, .1, 'lowpass'], concreto: [3400, 600, .09, 'bandpass'], corpo: [500, 140, .1, 'lowpass'] };
export const impacto = (dist, pan, mat) => { const [a, b, d, tp] = TIMBRE[mat] || TIMBRE.madeira; pulso(a, b, d, .75 / (1 + dist * .13), pan, tp); };
export const pancada = () => pulso(1300, 250, .06, .9, -.1);
