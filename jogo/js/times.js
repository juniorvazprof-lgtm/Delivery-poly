// Dois times, no estilo clássico: rodadas sem renascer, vence quem elimina o outro time. Quem morre assiste pela câmera de um colega.
import * as T from 'three';
import { mapa } from './mundo.js';
import { Esquadra } from './inimigo.js';

export const RODADAS = 4, TEMPO = 150, PREPARO = 8;
// os dois lados: a polícia entra pela base 0 (embaixo) e os bandidos seguram a base 1 (em cima), seja qual for o lado do jogador
export const LADOS = {
  policia: { base: 0, nome: 'Polícia', cor: '#1b55b8', gente: ['Souza', 'Rocha', 'Lima', 'Prates', 'Nunes', 'Farias'] },
  bandido: { base: 1, nome: 'Bandidos', cor: '#b3261e', gente: ['Cobra', 'Pardal', 'Grilo', 'Faísca', 'Tubarão', 'Bagre'] }
};
export const outro = l => l === 'policia' ? 'bandido' : 'policia';
const seta = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(4, 7); g.lineTo(28, 7); g.lineTo(16, 25); g.fill(); return new T.CanvasTexture(c); };
export class Partida {
  constructor(cena, eventos, rivais, j) {
    this.rivais = rivais; this.j = j; this.ativa = false; this.conta = new Map(); const A = this.aliados = new Esquadra(cena, eventos); A.gente = rivais.gente; A.arsenal = rivais.arsenal; A.unico = true;
    const t = seta(); this.setas = Array.from({ length: 5 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, color: new T.Color(.25, .75, 2.2), transparent: true, opacity: .75, depthWrite: false, depthTest: false, fog: false })); s.scale.setScalar(.15); s.visible = false; cena.add(s); return s; });
  }
  ligar(n, lado = 'policia') {
    const { rivais: R, aliados: A, j } = this, B = [{ p: mapa.bases[0], lado: 1, giro: Math.PI, corre: mapa.arranque?.[0] }, { p: mapa.bases[1], lado: -1, giro: 0, vira: -1, corre: mapa.arranque?.[1] }]; this.ativa = true; this.lado = lado; R.unico = true; A.farda = q => q.lado === lado;
    A.base = B[LADOS[lado].base]; R.base = B[1 - LADOS[lado].base]; A.amigo = j; A.rivais = () => R.a.map(e => e.comoAlvo); R.rivais = () => [j, ...A.a.map(e => e.comoAlvo)];
    A.quantos(0); A.quantos(n, j.pos); this.zerar();
  }
  desligar() { if (!this.ativa) return; this.ativa = false; this.aliados.quantos(0); const R = this.rivais; R.rivais = R.base = null; R.espera = false; this.setas.forEach(s => { s.visible = false; }); this.vista = null; }
  zerar() { this.nos = this.eles = 0; this.acabou = false; this.conta.clear(); }
  // abates e mortes de cada um; o jogador é 'eu'
  de(q) { if (!this.conta.has(q)) this.conta.set(q, [0, 0]); return this.conta.get(q); }
  registrar(autor, vitima) { if (!this.ativa || this.acabou) return; this.de(autor)[0]++; this.de(vitima)[1]++; }
  get anotacoes() {
    const linha = (e, n) => [n, ...this.de(e)], M = LADOS[this.lado], V = LADOS[outro(this.lado)], ordem = l => l.sort((a, b) => b[1] - a[1] || a[2] - b[2]), { rivais: R, aliados: A } = this;
    return { titulo: this.acabou ? (this.nos > this.eles ? 'Vencemos!' : 'Perdemos') : `Rodada ${this.nos + this.eles + 1}`, sub: `${this.nos} x ${this.eles}`, grupos: [{ nome: M.nome, cor: M.cor, linhas: ordem([[...linha('eu', 'Eu'), true], ...A.a.map((e, i) => linha(e, M.gente[i]))]) }, { nome: V.nome, cor: V.cor, linhas: ordem(R.a.map((e, i) => linha(e, V.gente[i]))) }] };
  }
  get espera() { return this.ativa && this.fase === 'prep'; }
  // chamada quando todos voltam às bases
  rodada() {
    this.fase = 'prep'; this.t = this.acabou ? 9 : PREPARO;   // fim de partida: o caderno abre com o resultado antes de zerar
    this.vista = null; const { rivais: R, aliados: A } = this; A.sorte = Math.random() * 6 | 0; R.sorte = Math.random() * 6 | 0; R.nascer(this.j.pos); A.nascer(this.j.pos); A.segue = A.a[0] || null; if (A.segue) A.segue.papel = 'avanca'; R.espera = A.espera = true; R.calma = false;
  }
  vivos(E) { return E.a.reduce((n, e) => n + !e.morto, 0); }
  proximo() { const v = this.aliados.a.filter(e => !e.morto); this.vista = v.length ? v[(v.indexOf(this.vista) + 1) % v.length] : null; return this.vista; }
  // devolve 'nova' quando é hora de recomeçar
  tick(dt) {
    const { rivais: R, aliados: A, j } = this; this.t -= dt; A.tick(dt, j); const n = this.vivos(A) + !j.morto, r = this.vivos(R);
    this.setas.forEach((s, i) => { const e = A.a[i]; s.visible = !!e && !e.morto && e !== this.vista; if (s.visible) s.position.set(e.pos.x, e.pos.y + 2.12 - .3 * e.baixo, e.pos.z); });
    if (j.morto > 1.8 && (!this.vista || this.vista.morto > 1.2)) this.proximo();
    if (this.fase === 'prep') { if (this.t <= 0) { if (this.acabou) this.zerar(); this.fase = 'jogo'; this.t = TEMPO; R.espera = A.espera = false; } }
    else if (this.fase === 'jogo') {
      const fim = !r || !n || this.t <= 0; if (!fim) return; const g = n === r ? 0 : n > r ? 1 : -1; if (g > 0) this.nos++; else if (g < 0) this.eles++; this.fase = 'fim'; this.t = 3.5; this.acabou = this.nos >= RODADAS || this.eles >= RODADAS;
    } else if (this.t <= 0) return 'nova';
  }
  // só para testes
  get placar() { return `${this.nos} x ${this.eles}, ${this.vivos(this.aliados) + !this.j.morto} contra ${this.vivos(this.rivais)}`; }
}
