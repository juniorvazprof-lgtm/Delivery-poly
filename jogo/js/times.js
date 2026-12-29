// Dois times, no estilo clássico: rodadas sem renascer, vence quem elimina o outro time. Quem morre assiste pela câmera de um colega.
import * as T from 'three';
import { mapa } from './mundo.js';
import { Esquadra } from './inimigo.js';

export const RODADAS = 4, TEMPO = 150;
const seta = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(4, 7); g.lineTo(28, 7); g.lineTo(16, 25); g.fill(); return new T.CanvasTexture(c); };
export class Partida {
  constructor(cena, eventos, rivais, j, avisar) {
    this.rivais = rivais; this.j = j; this.avisar = avisar; this.ativa = false; const A = this.aliados = new Esquadra(cena, eventos); A.gente = rivais.gente; A.arsenal = rivais.arsenal; A.unico = true; A.farda = q => q.nome === 'Operador';
    const t = seta(); this.setas = Array.from({ length: 5 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, color: new T.Color(.25, .75, 2.2), transparent: true, opacity: .75, depthWrite: false, depthTest: false, fog: false })); s.scale.setScalar(.15); s.visible = false; cena.add(s); return s; });
  }
  ligar(n) {
    const { rivais: R, aliados: A, j } = this, [a, b] = mapa.bases; this.ativa = true; R.unico = true; R.farda = q => q.nome !== 'Operador';
    A.base = { p: a, lado: 1, giro: Math.PI, corre: mapa.arranque?.[0] }; R.base = { p: b, lado: -1, giro: 0, vira: -1, corre: mapa.arranque?.[1] }; A.amigo = j; A.rivais = () => R.a.map(e => e.comoAlvo); R.rivais = () => [j, ...A.a.map(e => e.comoAlvo)];
    A.quantos(0); A.quantos(n, j.pos); this.zerar();
  }
  desligar() { if (!this.ativa) return; this.ativa = false; this.aliados.quantos(0); const R = this.rivais; R.rivais = R.base = R.farda = null; R.espera = false; this.setas.forEach(s => { s.visible = false; }); this.vista = null; }
  zerar() { this.nos = this.eles = 0; this.acabou = false; }
  get espera() { return this.ativa && this.fase === 'prep'; }
  // chamada quando todos voltam às bases
  rodada() {
    if (this.acabou) this.zerar(); this.fase = 'prep'; this.t = 3; this.vista = null; const { rivais: R, aliados: A } = this; A.sorte = Math.random() * 6 | 0; R.sorte = Math.random() * 6 | 0; R.nascer(this.j.pos); A.nascer(this.j.pos); A.segue = A.a[0] || null; if (A.segue) A.segue.papel = 'avanca'; R.espera = A.espera = true; R.calma = false;
    this.avisar(`Rodada ${this.nos + this.eles + 1}. Elimine o outro time.`, 3);
  }
  vivos(E) { return E.a.reduce((n, e) => n + !e.morto, 0); }
  proximo() { const v = this.aliados.a.filter(e => !e.morto); this.vista = v.length ? v[(v.indexOf(this.vista) + 1) % v.length] : null; return this.vista; }
  // devolve 'nova' quando é hora de recomeçar
  tick(dt) {
    const { rivais: R, aliados: A, j } = this; this.t -= dt; A.tick(dt, j); const n = this.vivos(A) + !j.morto, r = this.vivos(R);
    this.setas.forEach((s, i) => { const e = A.a[i]; s.visible = !!e && !e.morto && e !== this.vista; if (s.visible) s.position.set(e.pos.x, e.pos.y + 2.12 - .3 * e.baixo, e.pos.z); });
    if (j.morto > 1.8 && (!this.vista || this.vista.morto > 1.2)) this.proximo();
    if (this.fase === 'prep') { if (this.t <= 0) { this.fase = 'jogo'; this.t = TEMPO; R.espera = A.espera = false; } }
    else if (this.fase === 'jogo') {
      const fim = !r || !n || this.t <= 0; if (!fim) return; const g = n === r ? 0 : n > r ? 1 : -1; if (g > 0) this.nos++; else if (g < 0) this.eles++; this.fase = 'fim'; this.t = 4.5; this.acabou = this.nos >= RODADAS || this.eles >= RODADAS;
      this.avisar(this.acabou ? `${g > 0 ? 'Seu time venceu a partida' : 'O outro time venceu a partida'}: ${this.nos} a ${this.eles}.` : g > 0 ? 'Rodada do seu time.' : g < 0 ? 'Rodada do outro time.' : 'Rodada empatada.', this.acabou ? 9 : 4.5); if (this.acabou) this.t = 8;
    } else if (this.t <= 0) return 'nova';
  }
  get placar() { const s = Math.max(0, Math.ceil(this.fase === 'jogo' ? this.t : this.fase === 'prep' ? TEMPO : 0)); return `Seu time ${this.nos}  ·  ${s / 60 | 0}:${String(s % 60).padStart(2, '0')}  ·  Rivais ${this.eles}\n${this.vivos(this.aliados) + !this.j.morto} contra ${this.vivos(this.rivais)}`; }
}
