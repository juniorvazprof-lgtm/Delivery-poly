// Ronco do motor: um oscilador por jogador deste aparelho, que sobe com a velocidade.
export function criaMotor() {
  let ac = null, vs = [], ligado = true; const A = globalThis.AudioContext || globalThis.webkitAudioContext;
  return {
    liga() { if (!A) return; try { ac ??= new A(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch { ac = null; } }, op(v) { ligado = v; },
    toca(ks) { if (!ac || ac.state !== 'running') return; while (vs.length < 4) { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination); o.start(); o2.start(); vs.push({ o, o2, f, g }); }
      vs.forEach((v, i) => { const k = ks[i], t = ac.currentTime; if (!k || !ligado) return v.g.gain.setTargetAtTime(0, t, .06); const h = 48 + k.v * 3.1 + (k.turbo > 0 ? 22 : 0) + (k.der ? 8 : 0) + (k.voo ? 40 : 0); v.o.frequency.setTargetAtTime(h, t, .05); v.o2.frequency.setTargetAtTime(h * .5, t, .05); v.f.frequency.setTargetAtTime(300 + k.v * 22, t, .08); v.g.gain.setTargetAtTime(.045 / Math.sqrt(ks.length), t, .08); }); },
  };
}
