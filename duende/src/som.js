// Trilhas gravadas dos mapas (pasta musica/) e, no menu, nos chefes e se um arquivo não abrir, música sintetizada.
// As melodias sintetizadas são canções tradicionais ou em domínio público.
import { FAIXAS } from './faixas.js';
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
const r = (s, n) => Array(n).fill(s).join(' ');
const silencio = 'G4,1.5 A4,.5 G4 E4,3', carol = 'Bb5 A5,.5 Bb5,.5 G5';
const MUSICAS = {
  // Noite Feliz (Gruber, 1818)
  menu: { bpm: 84, tempo: 3, vol: .8, m: `${silencio} ${silencio} D5,2 D5 B4,3 C5,2 C5 G4,3 A4,2 A4 C5,1.5 B4,.5 A4 ${silencio} A4,2 A4 C5,1.5 B4,.5 A4 ${silencio} D5,2 D5 F5,1.5 D5,.5 B4 C5,3 E5,3 C5 G4 E4 G4,1.5 F4,.5 D4 C4,3 .,3`, b: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
  // Jingle Bells (Pierpont, 1857)
  jingle: { bpm: 176, tempo: 4, m: 'B4 B4 B4,2 B4 B4 B4,2 B4 D5 G4,1.5 A4,.5 B4,4 C5 C5 C5,1.5 C5,.5 C5 B4 B4 B4,.5 B4,.5 B4 A4 A4 B4 A4,2 D5,2 B4 B4 B4,2 B4 B4 B4,2 B4 D5 G4,1.5 A4,.5 B4,4 C5 C5 C5,1.5 C5,.5 C5 B4 B4 B4,.5 B4,.5 D5 D5 C5 A4 G4,4 D4 B4 A4 G4 D4,3 D4 D4 B4 A4 G4 E4,4 E4 C5 B4 A4 F#4,4 D5 D5 C5 A4 B4,4 D4 B4 A4 G4 D4,4 D4 B4 A4 G4 E4,3 E4 E4 C5 B4 A4 D5 D5 D5 D5 E5 D5 C5 A4 G4,2 D5,2', b: 'G G G G C G A D G G G G C G D G G G G C C D D G G G G C C D D G' },
  // Deck the Halls (Nos Galan, tradicional do País de Gales)
  deck: { bpm: 168, tempo: 4, m: `${r('C5,1.5 Bb4,.5 A4 G4 F4 G4 A4 F4 G4,.5 A4,.5 Bb4,.5 G4,.5 A4,1.5 G4,.5 F4 E4 F4,2', 2)} G4,1.5 A4,.5 Bb4 G4 A4,1.5 Bb4,.5 C5 G4 A4,.5 B4,.5 C5 D5,.5 E5,.5 F5 E5 D5 C5,2 C5,1.5 Bb4,.5 A4 G4 F4 G4 A4 F4 D5,.5 D5,.5 D5,.5 D5,.5 C5,1.5 Bb4,.5 A4 G4 F4,2`, b: 'F F C F F F C F C F F C F F Bb F' },
  // Carol of the Bells / Shchedryk (Leontovych, 1916)
  sinos: { bpm: 190, tempo: 3, vol: .85, m: `${r(carol, 8)} ${r('D6 C6,.5 D6,.5 Bb5', 4)} ${r(carol, 4)} D5,.5 D5,.5 G5 G5 A5,.5 Bb5,.5 D6,.5 D6,.5 D6,.5 D6,.5 D6 C6 Bb5 D5,.5 D5,.5 G5 G5 A5,.5 Bb5,.5 A5,.5 A5,.5 A5,.5 A5,.5 G5 D5 G5 ${r(carol, 4)}`, b: 'G G F F Eb Eb D D G G Eb Eb G F Eb D G Eb D G Eb D G F Eb D' },
  // Na Gruta do Rei da Montanha (Grieg, 1875)
  rei: { bpm: 138, tempo: 4, m: r('B3,.5 C#4,.5 D4,.5 E4,.5 F#4,.5 D4,.5 F#4 F4,.5 C#4,.5 F4 E4,.5 C4,.5 E4 B3,.5 C#4,.5 D4,.5 E4,.5 F#4,.5 D4,.5 F#4,.5 B4,.5 A4,.5 F#4,.5 D4,.5 F#4,.5 A4,2', 2) + ' ' + r('F#4,.5 G#4,.5 A#4,.5 B4,.5 C#5,.5 A#4,.5 C#5 D5,.5 A#4,.5 D5 C#5,.5 A#4,.5 C#5 F#4,.5 G#4,.5 A#4,.5 B4,.5 C#5,.5 A#4,.5 C#5 D5,.5 A#4,.5 D5 C#5,2', 2), b: 'B F# B D B F# B D F# D F# F# F# D F# F#' },
  // God Rest Ye Merry, Gentlemen (tradicional inglesa)
  chefe: { bpm: 208, tempo: 4, m: `.,3 E4 ${r('E4 B4 B4 A4 G4 F#4 E4 D4 E4 F#4 G4 A4 B4,3 E4', 2)} B4 C5 A4 B4 C5 D5 E5 B4 A4 G4 E4 F#4 G4 A4,2 G4 A4 B4,2 C5 B4 B4 A4 G4 F#4 E4,2 G4,.5 F#4,.5 E4 A4,2 G4 A4 B4 C5 D5 E5 B4 A4 G4 F#4 E4,3`, b: 'E E E C B E E C B A G E D G B E A G B E' },
};
export function criaSom() {
  let ac = null, mestre, vm, ve, atual = null, prox = 0, ini = 0, seqs = {}, tim = 0, tInt = 0, desligada = false, pausado = false;
  const op = { musica: true, efeitos: true };
  // retoma também de 'interrupted' (ligação, Siri, aparelho bloqueado no iOS), não só de 'suspended'
  const retoma = () => { if (ac && !pausado && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); };
  const liga = () => {
    if (!ac) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } mestre = ac.createDynamicsCompressor(); mestre.connect(ac.destination); vm = ac.createGain(); ve = ac.createGain(); vm.connect(mestre); ve.connect(mestre); vol(); tim = setInterval(() => { if (ac.state === 'interrupted' && !pausado && Date.now() - tInt > 1000) { tInt = Date.now(); retoma(); } agenda(); }, 90); toque(); }
    retoma();
  };
  // música desligada: cala a trilha (poupa decodificação no celular); religar volta do ponto salvo
  const vol = () => { if (!ac) return; vm.gain.setTargetAtTime(op.musica ? .3 : 0, ac.currentTime, .08); ve.gain.setTargetAtTime(op.efeitos ? .55 : 0, ac.currentTime, .02); if (!op.musica) cala(); else { if (desligada) { prox = 0; ini = ac.currentTime + .12; } toque(); } desligada = !op.musica; };
  // --- trilhas gravadas: a abertura toca uma vez e depois o trecho marcado repete ---
  let faixa = null, tocando = null, pronta = null, abrindo = null; const bytes = {}, pos = {}, falhou = {};
  const baixa = f => bytes[f] ??= (async () => {
    const e = document.getElementById('mus-' + f); if (e) return Uint8Array.from(atob(e.textContent.trim()), c => c.charCodeAt(0)).buffer; // versão em arquivo único
    const q = await fetch(`musica/${f}.mp3`); if (!q.ok) throw new Error('HTTP ' + q.status); return q.arrayBuffer();
  })().catch(e => { delete bytes[f]; throw e; });
  async function toque() {
    const f = faixa; if (!f || !ac || !op.musica || tocando || falhou[f] || abrindo === f) return; abrindo = f;
    try { if (pronta?.f !== f) { const b = await baixa(f); if (faixa !== f) return; const buf = await ac.decodeAudioData(b.slice(0)); if (faixa !== f) return; pronta = { f, buf }; delete bytes[f]; } } // só a trilha atual fica aberta na memória
    catch { if (faixa === f) { falhou[f] = true; prox = 0; ini = ac.currentTime + .12; } return; }
    finally { if (abrindo === f) abrindo = null; }
    if (tocando || faixa !== f || !op.musica) return;
    const s = ac.createBufferSource(), g = ac.createGain(), [a, b] = FAIXAS[f], de = pos[f] || 0, t = ac.currentTime + .03;
    s.buffer = pronta.buf; s.loop = true; s.loopStart = a; s.loopEnd = b; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (de ? .5 : .04)); s.connect(g); g.connect(vm); s.start(t, de); tocando = { f, s, g, t, de };
  }
  function cala() {
    if (!tocando) return; const { f, s, g, t, de } = tocando, [a, b] = FAIXAS[f]; let p = de + Math.max(0, ac.currentTime - t); if (p > b) p = a + (p - a) % (b - a); pos[f] = p;
    g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, .1); s.stop(ac.currentTime + .6); tocando = null;
  }
  let det = 1; const osc = (f, t, d, g, tipo = 'sine', para = ve, f2) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f * det, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2 * det, t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(para); o.start(t); o.stop(t + d + .03); };
  let rb; const ruido = (t, d, g, f = 5000, tipo = 'highpass', para = ve) => { if (!rb) { rb = ac.createBuffer(1, ac.sampleRate * .6, ac.sampleRate); const q = rb.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = rb; b.type = tipo; b.frequency.value = f * det; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(a).connect(para); s.start(t); s.stop(t + d); };
  const sino = (f, t, d, g) => { osc(f, t, Math.max(.35, d * 1.5), g * .5, 'triangle', vm); osc(f * 2, t, .5, g * .22, 'sine', vm); osc(f * 4.02, t, .16, g * .09, 'sine', vm); };
  function seq(n) {
    if (seqs[n]) return seqs[n];
    const M = MUSICAS[n], b = 60 / M.bpm, ev = []; let t = 0;
    for (const x of M.m.split(' ')) { const [k, d = 1] = x.split(','); if (k !== '.') ev.push([t, 'm', hz(k), d * b]); t += d * b; }
    const comp = M.tempo * b, nb = Math.ceil(t / comp - .01), bs = M.b.split(' ');
    for (let i = 0; i < nb; i++) { const f = hz(bs[i % bs.length] + '2'); for (let k = 0; k < M.tempo; k++) { const q = i * comp + k * b; if (k === 0) ev.push([q, 'b', f, b * 1.4]); else if (M.tempo === 4 ? k === 2 : k === 2) ev.push([q, 'b', f * 1.5, b * .8]); if (n !== 'menu') { ev.push([q, 'g', 1, .05]); ev.push([q + b / 2, 'g', .45, .04]); } } }
    ev.sort((a, c) => a[0] - c[0]); return seqs[n] = { ev, dur: nb * comp, vol: M.vol || 1 };
  }
  function agenda() {
    if (!ac || !atual || ac.state !== 'running' || !op.musica || (faixa && !falhou[faixa])) return;
    const s = seq(atual); if (ini + s.dur < ac.currentTime - 1) { ini = ac.currentTime + .05; prox = 0; }
    for (;;) { if (prox >= s.ev.length) { prox = 0; ini += s.dur; } const [q, k, f, d] = s.ev[prox]; if (ini + q > ac.currentTime + .3) break; prox++; if (ini + q < ac.currentTime - .05) continue; const t = Math.max(ac.currentTime, ini + q); if (k === 'm') sino(f, t, d, .55 * s.vol); else if (k === 'b') osc(f, t, d, .42, 'triangle', vm); else ruido(t, d, .1 * f, 7500, 'highpass', vm); }
  }
  const FX = {
    pulo: t => osc(300, t, .16, .3, 'triangle', ve, 620), duplo: t => { osc(420, t, .14, .28, 'triangle', ve, 820); osc(840, t + .06, .12, .14, 'sine', ve, 1300); },
    pousa: t => ruido(t, .07, .18, 500, 'lowpass'), golpe: t => ruido(t, .16, .3, 1500, 'bandpass'), mergulho: t => { osc(950, t, .28, .3, 'sawtooth', ve, 170); ruido(t, .3, .2, 2200, 'bandpass'); }, estrela: t => { osc(880, t, .3, .2, 'triangle', ve, 1760); ruido(t, .2, .12, 3000, 'bandpass'); }, raio: t => { for (let i = 0; i < 5; i++) osc(1400 + Math.random() * 1200, t + i * .035, .06, .16, 'sawtooth', ve, 300); ruido(t, .22, .22, 3500); }, globo: t => osc(500, t, .25, .2, 'sine', ve, 900), foguete: t => { ruido(t, .55, .4, 700, 'bandpass'); osc(160, t, .8, .24, 'sawtooth', ve, 640); }, explode: t => { osc(120, t, .5, .6, 'sine', ve, 30); ruido(t, .4, .45, 900, 'lowpass'); [1047, 1319, 1568].forEach((f, i) => osc(f, t + .1 + i * .06, .3, .12)); }, congela: t => { [2093, 2637, 3136, 1760].forEach((f, i) => osc(f, t + i * .04, .5, .12)); ruido(t, .3, .2, 5000); }, arma: t => [523, 784, 1047, 1568].forEach((f, i) => osc(f, t + i * .06, .35, .24, 'triangle')), pegou: t => osc(1200, t, .1, .16, 'triangle', ve, 1800), falha: t => osc(200, t, .12, .16, 'square', ve, 150), estoura: t => ruido(t, .08, .16, 1800, 'bandpass'),
    doce: (t, k) => { osc([1047, 1175, 1319, 1568, 1760][k % 5], t, .18, .2); osc(2093, t + .04, .14, .08); }, presente: t => [784, 988, 1175, 1568, 1976].forEach((f, i) => osc(f, t + i * .08, .4, .26, 'triangle')), cura: t => [523, 659, 784].forEach((f, i) => osc(f, t + i * .07, .3, .24)),
    acerto: t => { ruido(t, .07, .32, 900, 'bandpass'); osc(220, t, .1, .3, 'square', ve, 110); }, abate: t => { osc(520, t, .22, .25, 'square', ve, 130); ruido(t, .14, .25, 2200, 'bandpass'); }, pisao: t => osc(240, t, .18, .32, 'sine', ve, 720), impacto: t => { osc(130, t, .32, .6, 'sine', ve, 38); ruido(t, .2, .35, 700, 'lowpass'); },
    dor: t => { osc(420, t, .28, .32, 'sawtooth', ve, 140); }, queda: t => osc(700, t, .5, .26, 'sine', ve, 110), morte: t => [494, 440, 392, 294].forEach((f, i) => osc(f, t + i * .14, .28, .3, 'triangle')), mola: t => { osc(180, t, .35, .35, 'triangle', ve, 980); }, cp: t => [659, 784, 1047, 1319].forEach((f, i) => osc(f, t + i * .1, .5, .24, 'triangle')),
    racha: t => ruido(t, .25, .25, 1200, 'bandpass'), range: t => ruido(t, .2, .16, 3500, 'bandpass'), quebra: t => { ruido(t, .16, .22, 4200); osc(1800, t, .12, .1, 'sine', ve, 900); }, prensa: t => { osc(95, t, .18, .34, 'square', ve, 50); ruido(t, .08, .16, 900, 'lowpass'); }, tirolesa: t => osc(300, t, 1.1, .16, 'sawtooth', ve, 900),
    bloqueio: t => { osc(1250, t, .16, .24, 'square'); osc(1880, t, .1, .1); }, defesa: t => osc(1250, t, .12, .18, 'square'), tiro: t => osc(260, t, .18, .28, 'square', ve, 90), rebate: t => osc(900, t, .14, .26, 'triangle', ve, 1500), corre: t => ruido(t, .3, .22, 800, 'bandpass'), grasna: t => { osc(760, t, .2, .16, 'sawtooth', ve, 420); }, susto: t => osc(200, t, .22, .3, 'square', ve, 520),
    avisoChefe: t => osc(110, t, .4, .32, 'sawtooth', ve, 165), onda: t => { osc(100, t, .5, .7, 'sine', ve, 30); ruido(t, .35, .4, 500, 'lowpass'); }, batida: t => { osc(90, t, .3, .5, 'sine', ve, 40); }, chuva: t => osc(1200, t, .6, .12, 'sine', ve, 400), cai: t => ruido(t, .16, .3, 1500, 'bandpass'), chefe: t => [98, 98, 117, 98].forEach((f, i) => osc(f, t + i * .18, .3, .4, 'sawtooth')), chefeMorto: t => [392, 523, 659, 784, 1047].forEach((f, i) => osc(f, t + i * .1, .5, .3, 'triangle')),
    caca: t => { osc(147, t, .8, .34, 'sawtooth', ve, 110); osc(220, t + .25, .8, .26, 'sawtooth', ve, 165); }, cabeca: t => osc(150, t, .09, .3, 'triangle'), ajuda: t => [587, 740, 880, 1175].forEach((f, i) => osc(f, t + i * .11, .7, .2, 'sine')), semDoce: t => [330, 294].forEach((f, i) => osc(f, t + i * .14, .25, .2, 'triangle')), perdao: t => [392, 494, 587, 784, 988].forEach((f, i) => { osc(f, t + i * .16, 1.6, .22, 'sine'); osc(f * 2.01, t + i * .16, 1, .08, 'sine'); }), chegou: t => [523, 659, 784, 1047].forEach((f, i) => osc(f, t + i * .09, .4, .25, 'triangle')), escapou: t => [523, 784].forEach((f, i) => osc(f, t + i * .1, .4, .25, 'triangle')), venceu: t => [523, 523, 523, 698, 880, 784, 1047].forEach((f, i) => osc(f, t + [0, .13, .26, .39, .6, .8, 1][i], .5, .32, 'triangle')), botao: t => osc(660, t, .08, .16, 'triangle', ve, 880),
  };
  let doce = 0, ult = {};
  return {
    op, liga, vol,
    // n: música sintetizada; f: trilha gravada que a substitui; doInicio: esquece onde ela tinha parado
    toca(n, f, doInicio) { if (atual === n && !doInicio) return; cala(); atual = n; faixa = FAIXAS[f] ? f : null; if (doInicio) { pos[f] = 0; falhou[f] = false; } prox = 0; if (ac) ini = ac.currentTime + .12; toque(); },
    prepara(f) { if (op.musica && FAIXAS[f]) baixa(f).catch(() => {}); },
    estado: () => ({ atual, faixa, tocando: !!tocando, falhou: { ...falhou }, ac: ac?.state }),
    fx(n) { if (!ac || ac.state !== 'running' || !op.efeitos || !FX[n]) return; const t = ac.currentTime; if (t - (ult[n] ?? -1) < .05) return; ult[n] = t; det = 1 + (Math.random() - .5) * .06; try { FX[n](t, doce++); } finally { det = 1; } }, // det: variação sutil de tom para o mesmo efeito não cansar
    pausa(p) { if (!ac) return; pausado = p; p ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); },
    MUSICAS, seq, FX,
  };
}
