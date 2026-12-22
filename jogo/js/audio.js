// Efeitos sintetizados. A trilha e os sons finais ficam para a etapa E.
let ctx = null, saida = null, ligado = true, ruido = null;

export function acorda() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      saida = ctx.createGain();
      saida.gain.value = ligado ? .5 : 0;
      saida.connect(ctx.destination);
      ruido = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate);
      const d = ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export const suspende = () => ctx?.suspend().catch(() => {});
export function liga(v) { ligado = v; if (saida) saida.gain.value = v ? .5 : 0; }

function nota(f0, f1, dur, vol, tipo = "sine", atraso = 0) {
  const t = ctx.currentTime + atraso, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(saida);
  o.start(t); o.stop(t + dur);
}
function sopro(freq, dur, vol) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = ruido; f.type = "bandpass"; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(g).connect(saida); s.start(t); s.stop(t + dur);
}
let escala = 0;
const ultimo = {};
const SONS = {
  tiro: (e) => { nota(e.eco ? 820 : 520, e.eco ? 300 : 180, .09, .12, "triangle"); sopro(1800, .06, .12); },
  impacto: (e) => { nota(700 + e.salto * 220, 420, .07, .12, "square"); if (e.critico) nota(1500, 900, .15, .15); },
  abate: () => { nota(160, 60, .14, .25, "triangle"); sopro(500, .12, .2); },
  quebra: () => sopro(5200, .1, .08),
  coleta: () => { const f = [1318, 1568, 1760, 2093][escala++ % 4]; nota(f, f, .16, .08); },
  nivel: () => [1046, 1318, 1568, 2093].forEach((f, i) => nota(f, f, .35, .12, "sine", i * .07)),
  gelo: () => { nota(2400, 1700, .12, .05); sopro(6500, .08, .06); },
  poder: () => [659, 880, 1318].forEach((f, i) => nota(f, f, .3, .12, "triangle", i * .06)),
  esquiva: () => sopro(1100, .22, .35),
  dano: () => { nota(190, 70, .22, .4, "sawtooth"); sopro(300, .15, .3); },
  onda: () => [784, 988].forEach((f, i) => nota(f, f, .6, .16, "sine", i * .16)),
  martelo: () => { nota(170, 45, .22, .45, "square"); sopro(420, .2, .45); },
  badalada: () => { nota(392, 388, .9, .25); nota(1047, 1040, .6, .1); sopro(300, .2, .35); },
  conjuro: () => [1760, 2217, 2637].forEach((f, i) => nota(f, f * .98, .4, .06, "sine", i * .1)),
  sino: () => [0, .75].forEach((t) => { nota(98, 97, 1.6, .5, "sine", t); nota(233, 231, 1.1, .16, "sine", t); }),
  chefe: () => { nota(98, 97, 1.8, .5); nota(147, 73, 1.2, .25, "sawtooth"); },
  bramido: () => { nota(120, 82, .8, .3, "sawtooth"); nota(180, 122, .7, .12, "square"); },
  premiocai: () => [1568, 2093].forEach((f, i) => nota(f, f, .3, .12, "sine", i * .09)),
  premio: () => [784, 1046, 1318, 1568, 2093].forEach((f, i) => nota(f, f, .35, .13, "triangle", i * .07)),
  raio: () => { nota(1900, 500, .07, .06, "sawtooth"); sopro(6000, .05, .08); },
  pulso: () => { nota(1175, 1170, .5, .14); nota(1568, 1560, .4, .07); },
  brasa: () => sopro(700, .25, .16),
  gancho: () => sopro(1500, .18, .16),
  racha: () => { nota(70, 45, .7, .4, "sawtooth"); sopro(260, .6, .35); },
  raizes: () => { nota(120, 50, .2, .35, "square"); sopro(500, .2, .4); },
  farol: () => { nota(233, 233, .28, .22, "square"); nota(233, 233, .5, .22, "square", .36); },
  corrente: () => [0, .12, .24, .36].forEach((t) => nota(900 + t * 900, 700, .08, .1, "square", t)),
  convoca: () => [220, 208, 196].forEach((f, i) => nota(f, f * .97, .3, .2, "sawtooth", i * .14)),
  galope: () => [0, .1, .2, .3, .4].forEach((t) => nota(95, 45, .09, .35, "triangle", t)),
  bloqueio: () => { nota(300, 210, .1, .2, "square"); sopro(2600, .05, .15); },
  mordida: () => { nota(240, 90, .12, .3, "square"); sopro(900, .08, .3); },
  canhao: () => { nota(130, 50, .18, .35, "triangle"); sopro(700, .16, .3); },
  neve: () => sopro(3200, .1, .1),
  corrida: () => { nota(500, 1400, .25, .12, "sawtooth"); sopro(4200, .3, .12); },
  solta: () => nota(1200, 380, 1, .1),
  explode: () => { nota(110, 35, .35, .45, "triangle"); sopro(350, .3, .45); },
  fim: (e) => (e.fim === "vitoria" ? [784, 988, 1175, 1568] : [392, 330, 262]).forEach((f, i) => nota(f, f, .6, .18, "triangle", i * .16)),
};
export function toca(e) {
  if (!ctx || !ligado || ctx.state !== "running") return;
  if (ctx.currentTime - (ultimo[e.tipo] ?? -1) < .035) return; // hordas não empilham o mesmo som
  ultimo[e.tipo] = ctx.currentTime;
  SONS[e.tipo]?.(e);
}
