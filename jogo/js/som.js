// Todos os sons sao sintetizados (sem arquivos de audio).
import { pref } from './qualidade.js';
let ac, geral, ruidoBuf, chuvaG, filtroChuva, ferve, zum, noite;
export function ligar() {
  if (ac) return ac.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); geral = ac.createGain(); geral.gain.value = pref.som ? .8 : 0; geral.connect(ac.destination);
  ruidoBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  [chuvaG, filtroChuva] = laco('lowpass', 5200, .10); laco('lowpass', 140, .10);
  zum = ac.createGain(); zum.connect(geral);
  for (const [f, v] of [[60, .012], [120, .010], [180, .004]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g).connect(zum); o.start(); }
  const [g, f] = laco('bandpass', 420, 0); f.Q.value = 1.2; const l = ac.createOscillator(), lg = ac.createGain(); l.type = 'sawtooth'; l.frequency.value = 9; lg.gain.value = 180; l.connect(lg).connect(f.frequency); l.start(); ferve = g;
}
function laco(tipo, freq, vol) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoBuf; s.loop = true; f.type = tipo; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(geral); s.start(0, Math.random() * 2); return [g, f]; }
export const volume = on => { if (geral) geral.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); };
export const pausar = p => { if (ac) p ? ac.suspend() : ac.resume(); };
export function chuva(dentro) { if (!ac) return; const t = ac.currentTime; chuvaG.gain.setTargetAtTime(dentro ? .035 : .12, t, .4); filtroChuva.frequency.setTargetAtTime(dentro ? 700 : 5200, t, .4); }
// noite no terraco: vento, transito ao longe e grilos; cala a chuva e a geladeira da loja
export function terraco(on) {
  if (!ac) return; const t = ac.currentTime; zum.gain.setTargetAtTime(on ? 0 : 1, t, .4); if (on) chuvaG.gain.setTargetAtTime(0, t, .4);
  if (!noite) { noite = ac.createGain(); noite.gain.value = 0; noite.connect(geral); const lfo = (hz, amp, alvo, tipo = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.value = hz; g.gain.value = amp; o.connect(g).connect(alvo); o.start(); };
    const [v, f] = laco('lowpass', 380, .05); v.disconnect(); v.connect(noite); lfo(.13, .03, v.gain); lfo(.09, 170, f.frequency); const [r] = laco('lowpass', 170, .09); r.disconnect(); r.connect(noite);
    for (const [hz, rit, passo, vol] of [[4350, 33, .62, .0045], [3900, 27, .47, .003]]) { const o = ac.createOscillator(), a = ac.createGain(), b = ac.createGain(), c = ac.createGain(); o.frequency.value = hz; a.gain.value = .5; lfo(rit, .5, a.gain); b.gain.value = .5; lfo(passo, .5, b.gain, 'square'); c.gain.value = vol; o.connect(a).connect(b).connect(c).connect(noite); o.start(); } }
  noite.gain.setTargetAtTime(on ? 1 : 0, t, .6);
}
export const fervura = v => { if (ac) ferve.gain.setTargetAtTime(v * .22, ac.currentTime, .3); };
function nota(f, t0, d, v = .15, tipo = 'sine') { if (!ac) return; const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(geral); o.start(t); o.stop(t + d + .05); }
function chiado(t0, d, f0, f1, v, q = 1, tipo = 'bandpass') { if (!ac) return; const t = ac.currentTime + t0, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoBuf; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.05, d * .3)); g.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(g).connect(geral); s.start(t, Math.random()); s.stop(t + d + .05); }
export const som = {
  porta: () => { [[659, 0], [523, .18], [587, .36], [392, .54], [392, .84], [587, 1.02], [659, 1.20], [523, 1.38]].forEach(([f, t]) => { nota(f * 1.5, t, .7, .07); nota(f * 3, t, .35, .02); }); chiado(0, .8, 300, 500, .05); },
  pega: () => { chiado(0, .12, 3200, 5200, .16); chiado(.09, .14, 4200, 2600, .10); }, bipe: () => nota(1960, 0, .13, .12, 'square'), toque: () => nota(880, 0, .09, .08), ok: () => { nota(784, 0, .25, .12); nota(1047, .12, .25, .12); nota(1319, .24, .5, .12); },
  rasga: (v = 1) => { for (let i = 0; i < 6; i++) chiado(i * .05, .07, 2500 + i * 400, 5200, .22 * v, .7); }, cai: () => { chiado(0, .09, 900, 300, .4); nota(170, 0, .12, .18, 'triangle'); }, po: () => chiado(0, .5, 5200, 7600, .10, .6), agua: d => { chiado(0, d, 900, 2300, .22, .8); chiado(0, d, 2600, 4200, .08); },
  plof: () => { nota(260, 0, .14, .22); nota(420, .05, .1, .12); chiado(0, .1, 1000, 500, .2); }, alarme: () => { for (let i = 0; i < 3; i++) nota(1568, i * .22, .14, .10, 'square'); }, sorve: (v = 1) => { chiado(0, .75, 700, 2600, .30 * v, 2.5); for (let i = 0; i < 7; i++) chiado(.05 + i * .1, .06, 1500, 2600, .16 * v, 3); }, gole: () => { nota(190, .1, .12, .25); nota(150, .5, .12, .25); }, passo: () => chiado(0, .07, 260, 130, .16, .8),
  moeda: i => { nota(3100 + i * 170, 0, .25, .05); nota(4700 + i * 210, .01, .18, .03); }, gotas: () => { for (let i = 0; i < 6; i++) nota(700 + Math.random() * 900, .1 + i * .13 + Math.random() * .08, .05, .035); }, vibra: () => { for (let i = 0; i < 2; i++) { nota(148, i * .42, .34, .16, 'sawtooth'); nota(74, i * .42, .34, .14, 'square'); } },
  moto: () => { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(46, t); o.frequency.linearRampToValueAtTime(58, t + 1); o.frequency.linearRampToValueAtTime(118, t + 2.6); o.frequency.linearRampToValueAtTime(92, t + 5); f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .3); g.gain.linearRampToValueAtTime(.12, t + 2.4); g.gain.linearRampToValueAtTime(0, t + 5.5); o.connect(f).connect(g).connect(geral); o.start(t); o.stop(t + 5.6); }
};
// Trilha: piano lento, tocado ao vivo pelo navegador
let mus, reverb; const ACORDES = [[41, 48, 52, 57, 60], [43, 50, 55, 59, 62], [40, 47, 52, 55, 59], [45, 52, 57, 60, 64], [38, 45, 50, 53, 60], [43, 50, 53, 59, 62], [36, 43, 52, 55, 60], [36, 43, 52, 55, 62]], MELODIA = [[0, 76], [3, 74], [4, 72], [8, 74], [11, 71], [12, 67], [16, 71], [19, 72], [20, 74], [24, 72], [28, 69], [32, 69], [35, 72], [36, 77], [40, 76], [43, 74], [44, 71], [48, 72], [56, 67], [60, 72]];
function tecla(midi, t, v, d) { const f = 440 * 2 ** ((midi - 69) / 12), g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + d); g.connect(mus.g); [[1, 1], [2, .32], [3, .10], [4.01, .04]].forEach(([k, a]) => { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = f * k; q.gain.value = a; o.connect(q).connect(g); o.start(t); o.stop(t + d); }); }
export function musica(on) {
  if (!ac) return; if (!on) { if (mus) { const m = mus; mus = null; clearInterval(m.i); m.g.gain.setTargetAtTime(0, ac.currentTime, .9); setTimeout(() => m.g.disconnect(), 6000); } return; } if (mus) return;
  if (!reverb) { reverb = ac.createConvolver(); const n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } reverb.buffer = b; const w = ac.createGain(); w.gain.value = .35; reverb.connect(w).connect(geral); }
  const g = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, 1.2); g.connect(geral); g.connect(reverb); mus = { g, n: 0, t: ac.currentTime + .3 }; const P = .42;
  const toca = () => { while (mus && mus.t < ac.currentTime + 1.2) { const n = mus.n % 64, a = ACORDES[n >> 3], j = n & 7; tecla(a[[0, 1, 2, 3, 4, 3, 2, 3][j]], mus.t, j ? .026 : .042, 3); if (mus.n >= 32) for (const [q, m] of MELODIA) if (q === n) tecla(m, mus.t + .01, .058, 3.4); mus.n++; mus.t += P; } }; toca(); mus.i = setInterval(toca, 400);
}
export function fala(txt, tom = 1.25) { try { if (!pref.som || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(txt); u.lang = 'ko-KR'; u.rate = .95; u.pitch = tom; const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('ko')); if (!v && speechSynthesis.getVoices().length) return; if (v) u.voice = v; speechSynthesis.speak(u); } catch { /* sem voz */ } }
