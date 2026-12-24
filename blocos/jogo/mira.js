// A ajuda da mira: a partir de onde o dedo está, adivinha em que casa a pessoa quer pôr (ou tirar) o bloco.
import { B, cubo, trocavel } from './mundo.js';

const ANEL = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
const V4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ctx: { raio(px,py)->[origem,direcao], ponto(x,y,z)->[px,py], cel, folga, bloco, atual, ultima, antes, ocupado(x,y,z) }
export function miraPor(m, px, py, ctx) {
  const cand = new Map(), { cel } = ctx;
  ANEL.forEach(([a, b], k) => {
    if (k && !ctx.folga) return;
    const [o, d] = ctx.raio(px + a * ctx.folga, py + b * ctx.folga);
    const L = [];
    const h = m.raio(o, d, (x, y, z, bl, face) => { L.push([x, y, z, bl, face]); });
    L.forEach(([x, y, z, bl], j) => {
      const ultimo = !!h && j === L.length - 1, id = m.i(x, y, z), v = cand.get(id);
      if (!v || (ultimo && !v.face) || (ultimo && k === 0)) cand.set(id, { x, y, z, bl, face: ultimo ? h.face : null, meio: ultimo && k === 0 });
    });
  });
  let melhor = null, nota = 1e9;
  const tem = (x, y, z) => cubo(m.em(x, y, z)) || m.em(x, y, z) === B.cerca;
  for (const c of cand.values()) {
    const { x, y, z } = c;
    if (!trocavel(m.em(x, y, z)) || ctx.ocupado(x, y, z)) continue;
    const lado = V4.filter(([a, b]) => tem(x + a, y, z + b)).length, baixo = tem(x, y - 1, z), cima = tem(x, y + 1, z);
    if (!lado && !baixo && !cima) continue;
    if (ctx.bloco === B.tocha && !baixo && !lado) continue;
    if (ctx.bloco === B.tocha && m.em(x, y, z) === B.agua) continue;
    const f = c.face || [0, 0, 0];
    const [sx, sy] = ctx.ponto(x + .5 - f[0] * .5, y + .5 - f[1] * .5, z + .5 - f[2] * .5);
    let n = Math.hypot(sx - px, sy - py) / cel;
    if (c.meio) n -= .4; else if (!c.face) n += .45;
    if (!baixo && !lado) n += .5;                                   // pendurado só por cima: raro
    if (!baixo && y > 3 && m.em(x, y - 1, z) === B.agua && lado) n -= .6;   // tabuleiro de ponte, rente à margem
    if (m.em(x, y, z) === B.agua) n += ctx.bloco === B.tabua ? .5 : .1;
    if (!baixo && ((tem(x + 1, y, z) && tem(x - 1, y, z)) || (tem(x, y, z + 1) && tem(x, y, z - 1)))) n -= .3;  // tapa buraco
    const u = ctx.ultima, a = ctx.antes;
    if (u) {
      const dx = x - u[0], dy = y - u[1], dz = z - u[2], d = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
      if (d === 1) {
        n -= .28;
        if (a && dx === u[0] - a[0] && dy === u[1] - a[1] && dz === u[2] - a[2]) n -= .3;  // segue a mesma linha
      } else if (dy === 0 && d < 4) n -= .08;
    }
    const t = ctx.atual;
    if (t && t[0] === x && t[1] === y && t[2] === z) n -= .22;       // não fica pulando de casa em casa
    if (n < nota) { nota = n; melhor = [x, y, z]; }
  }
  return nota < 1.6 ? melhor : null;
}

export function miraTira(m, px, py, ctx) {
  const t = ctx.atual;
  const vale = h => h && h.y > 0 && h.b !== B.base;
  if (t && m.ve(...t) && m.ve(...t) !== B.agua && ctx.preso) {        // já está quebrando: segura o alvo
    const [sx, sy] = ctx.ponto(t[0] + .5, t[1] + .5, t[2] + .5);
    if (Math.hypot(sx - px, sy - py) < ctx.cel * .8) return t;
  }
  let melhor = null, nota = 1e9;
  ANEL.forEach(([a, b], k) => {
    if (k && !ctx.folga) return;
    const [o, d] = ctx.raio(px + a * ctx.folga, py + b * ctx.folga), h = m.raio(o, d, null, true);
    if (!vale(h)) return;
    const [sx, sy] = ctx.ponto(h.x + .5, h.y + .5, h.z + .5);
    const n = Math.hypot(sx - px, sy - py) / ctx.cel - (k === 0 ? .8 : 0);
    if (n < nota) { nota = n; melhor = [h.x, h.y, h.z]; }
  });
  return melhor;
}
