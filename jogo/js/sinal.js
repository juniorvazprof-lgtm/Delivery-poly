// Sinal da câmera corporal: quando quem a carrega morre, a imagem enche de chiado, corta e volta na câmera de um colega vivo.
const limita = (x, a, b) => Math.min(b, Math.max(a, x)), TEMPOS = { cheio: [.34, .62, .2, .4], rapido: [.08, .16, .07, .26] };   // sobe, cheio, preto, volta
export class Sinal {
  // som: { chiado(dur) }; troca(): passa para a próxima câmera e diz se achou uma
  constructor(som, troca) { this.som = som; this.troca = troca; this.chiado = this.preto = 0; this.fase = null; this.t = 0; this.perdido = false; }
  get cortando() { return this.fase !== null && this.fase < 3; }
  cortar(modo = 'cheio') { if (this.cortando || this.perdido) return; this.d = TEMPOS[modo]; this.fase = 0; this.t = 0; this.som.chiado(this.d[0], this.d[1]); }
  // câmera nova ligada no começo da rodada; sem ter havido corte, nada aparece
  religar() { const havia = this.fase !== null || this.perdido; this.perdido = false; this.fase = null; this.chiado = this.preto = 0; if (havia) { this.d = TEMPOS.cheio; this.fase = 3; this.t = 0; this.chiado = .8; } }
  // batida: quanto a câmera acabou de apanhar (falhas curtas enquanto o corpo cai)
  passo(dt, batida = 0) {
    if (this.perdido) { this.chiado = .5; this.preto = .86; return; }
    if (this.fase === null) { this.chiado = batida > 0 && Math.random() < batida ? .25 + Math.random() * .35 : this.chiado * Math.exp(-dt * 16); this.preto = 0; return; }
    this.t += dt; const u = limita(this.t / this.d[this.fase], 0, 1);
    if (this.fase === 0) this.chiado = limita(u * u + (Math.random() - .5) * .35 * u, 0, 1); else if (this.fase === 1) this.chiado = 1; else if (this.fase === 2) { this.chiado = 0; this.preto = 1; } else { this.preto = 0; this.chiado = (1 - u) * (1 - u) * .85; }
    if (u < 1) return; this.t = 0; if (this.fase === 2) { if (!this.troca()) { this.fase = null; this.perdido = true; return; } this.fase = 3; } else if (this.fase === 3) { this.fase = null; this.chiado = 0; } else this.fase++;
  }
}
