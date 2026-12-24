// Sons feitos na hora: batidas curtas de madeira, pedra e terra.
let ctx = null, ruido = null; export let ligado = true;
export const liga = v => { ligado = v; };
export function acorda() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (!ruido) { ruido = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  } catch { ctx = null; }
}
function bate(freq, dur, vol, chiado = 0, corte = 1200) {
  if (!ctx || !ligado) return;
  const t = ctx.currentTime, g = ctx.createGain(); g.connect(ctx.destination);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  if (freq) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * .55, t + dur); o.connect(g); o.start(t); o.stop(t + dur); }
  if (chiado) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), q = ctx.createGain(); s.buffer = ruido; s.playbackRate.value = .8 + Math.random() * .4; f.type = 'lowpass'; f.frequency.value = corte; q.gain.value = chiado; s.connect(f); f.connect(q); q.connect(g); s.start(t); s.stop(t + dur); }
}
const TOM = { 1: [120, 900], 2: [120, 900], 10: [120, 900], 12: [120, 900], 3: [210, 2600], 7: [230, 2800], 11: [210, 2600], 8: [260, 2400], 4: [190, 1300], 5: [160, 1200], 31: [190, 1300], 6: [0, 3000], 9: [900, 6000] };
const tom = b => TOM[b] || [0, 2600];
export const poe = b => { const [f, c] = tom(b); bate(f * 1.2, .13, .3, .7, c); };
export const lasca = b => { const [f, c] = tom(b); bate(f, .07, .12, .6, c); };
export const quebra = b => { const [f, c] = tom(b); bate(f * .8, .2, .3, 1, c); };
export const encaixa = () => bate(1300, .03, .035);
export const pega = () => { bate(720, .09, .09); setTimeout(() => bate(1080, .1, .08), 55); };
export const passo = agua => bate(0, .07, agua ? .09 : .05, 1, agua ? 700 : 500);
export const dor = () => bate(150, .25, .3, .4, 600);
export const nao = () => bate(170, .12, .12);
