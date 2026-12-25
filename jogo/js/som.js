// Todos os sons sao sintetizados (sem arquivos de audio).
import { pref } from './qualidade.js';
let ac, geral, ruidoBuf, chuvaG, filtroChuva, ferve;
export function ligar() {
  if (ac) return ac.resume(); const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); geral = ac.createGain(); geral.gain.value = pref.som ? .8 : 0; geral.connect(ac.destination);
  ruidoBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  [chuvaG, filtroChuva] = laco('lowpass', 5200, .10); laco('lowpass', 140, .10);
  for (const [f, v] of [[60, .012], [120, .010], [180, .004]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g).connect(geral); o.start(); }
  const [g, f] = laco('bandpass', 420, 0); f.Q.value = 1.2; const l = ac.createOscillator(), lg = ac.createGain(); l.type = 'sawtooth'; l.frequency.value = 9; lg.gain.value = 180; l.connect(lg).connect(f.frequency); l.start(); ferve = g;
}
function laco(tipo, freq, vol) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoBuf; s.loop = true; f.type = tipo; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(geral); s.start(0, Math.random() * 2); return [g, f]; }
export const volume = on => { if (geral) geral.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); };
export const pausar = p => { if (ac) p ? ac.suspend() : ac.resume(); };
export function chuva(dentro) { if (!ac) return; const t = ac.currentTime; chuvaG.gain.setTargetAtTime(dentro ? .035 : .12, t, .4); filtroChuva.frequency.setTargetAtTime(dentro ? 700 : 5200, t, .4); }
export const fervura = v => { if (ac) ferve.gain.setTargetAtTime(v * .22, ac.currentTime, .3); };
function nota(f, t0, d, v = .15, tipo = 'sine') { if (!ac) return; const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(geral); o.start(t); o.stop(t + d + .05); }
function chiado(t0, d, f0, f1, v, q = 1, tipo = 'bandpass') { if (!ac) return; const t = ac.currentTime + t0, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoBuf; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.05, d * .3)); g.gain.linearRampToValueAtTime(0, t + d); s.connect(f).connect(g).connect(geral); s.start(t, Math.random()); s.stop(t + d + .05); }
export const som = {
  porta: () => { [[659, 0], [523, .18], [587, .36], [392, .54], [392, .84], [587, 1.02], [659, 1.20], [523, 1.38]].forEach(([f, t]) => { nota(f * 1.5, t, .7, .07); nota(f * 3, t, .35, .02); }); chiado(0, .8, 300, 500, .05); },
  pega: () => { chiado(0, .12, 3200, 5200, .16); chiado(.09, .14, 4200, 2600, .10); }, bipe: () => nota(1960, 0, .13, .12, 'square'), toque: () => nota(880, 0, .09, .08), ok: () => { nota(784, 0, .25, .12); nota(1047, .12, .25, .12); nota(1319, .24, .5, .12); },
  rasga: () => { for (let i = 0; i < 6; i++) chiado(i * .05, .07, 2500 + i * 400, 5200, .22, .7); }, cai: () => { chiado(0, .09, 900, 300, .4); nota(170, 0, .12, .18, 'triangle'); }, po: () => chiado(0, .5, 5200, 7600, .10, .6), agua: d => { chiado(0, d, 900, 2300, .22, .8); chiado(0, d, 2600, 4200, .08); },
  plof: () => { nota(260, 0, .14, .22); nota(420, .05, .1, .12); chiado(0, .1, 1000, 500, .2); }, alarme: () => { for (let i = 0; i < 3; i++) nota(1568, i * .22, .14, .10, 'square'); }, sorve: () => { chiado(0, .75, 700, 2600, .30, 2.5); for (let i = 0; i < 7; i++) chiado(.05 + i * .1, .06, 1500, 2600, .16, 3); }, gole: () => { nota(190, .1, .12, .25); nota(150, .5, .12, .25); }, passo: () => chiado(0, .07, 260, 130, .16, .8)
};
export function fala(txt) { try { if (!pref.som || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(txt); u.lang = 'ko-KR'; u.rate = .95; u.pitch = 1.25; const v = speechSynthesis.getVoices().find(v => v.lang.startsWith('ko')); if (!v && speechSynthesis.getVoices().length) return; if (v) u.voice = v; speechSynthesis.speak(u); } catch { /* sem voz */ } }
