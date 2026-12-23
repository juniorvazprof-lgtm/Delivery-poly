// Plataformas segundo as pranchas Vila, Fabrica, Floresta e Castelo. A área de pisar é sempre o retângulo w × l.
import { Forma } from './modelos.js';
const { sin, cos, PI, min, max, round } = Math, OURO = '#e6a62e', X = PI / 2;
// percorre as quatro beiradas: g(x, z, giro, lado) a cada passo
function beira(w, l, passo, g, folga = .45) { for (const [L, D, r] of [[w, l / 2, 0], [w, l / 2, PI], [l, w / 2, X], [l, w / 2, -X]]) { const n = max(1, round((L - folga * 2) / passo)); for (let k = 0; k <= n; k++) { const u = (k / n - .5) * (L - folga * 2); g(cos(r) * u + sin(r) * D, -sin(r) * u + cos(r) * D, r, k); } } }
const engre = (f, x, y, z, r, ry) => { const g = new Forma(); g.cone(OURO, 0, 0, 0, r, r, .16, 12, { rx: X }).cone('#8a5a2c', 0, 0, .05, r * .45, r * .45, .16, 8, { rx: X }); for (let k = 0; k < 8; k++) { const a = k * PI / 4; g.caixa(OURO, sin(a) * r * 1.08, cos(a) * r * 1.08, 0, r * .32, r * .34, .15, { rz: -a }); } f.junta(g, x, y, z, 1, ry); };
const azevinho = (f, x, y, z, ry) => { const g = new Forma(); for (const [a, e] of [[-.9, 1], [.9, 1], [2.6, .8], [-2.6, .8]]) g.cone('#2f8f45', sin(a) * .17, cos(a) * .15, .03, .1 * e, .01, .34 * e, 4, { rz: -a, ez: .4 }); for (const [a, b] of [[0, .06], [-.08, -.04], [.08, -.04]]) g.bola('#e0202c', a, b, .1, .075, { sub: 0 }); f.junta(g, x, y, z, 1, ry); };

export function plataforma(f, pl, id, tema, rnd, OURO_) {
  const { w, l } = pl, fino = pl.mv || pl.pisca || pl.cai || pl.fina, c = .32, gelo = pl.gelo;
  const manto = (cor, passo) => beira(w, l, passo, (x, z, r) => { const h = .14 + rnd() * .3, e = .3 + rnd() * .25; f.cone(cor, x + sin(r) * .02, -.1 - h / 2, z + cos(r) * .02, e * .35, e, h + .14, 6, { ry: r, ez: .34, v: .02 }); }, .3);
  if (pl.cai) { // biscoito rachado: vai cair
    f.placa('#c9752f', w, l, c, -.55, -.16, { d0: -.12, d1: -.02 }).placa('#ffb45e', w, l, c, -.18, 0, { d1: .02 }).placa('#fff0c9', w, l, c, -.2, -.1, { d0: .05, d1: .06 });
    for (const s of [-1, 1]) { let x = s * .3, z = -l / 2; for (let k = 0; k < 5; k++) { f.caixa('#8f4a20', x, .008, z + l / 10, .08, .02, l / 4.4, { ry: (k % 2 ? .5 : -.5) * s, v: 0 }); z += l / 5; x += (k % 2 ? -.18 : .18) * s; } } manto('#ffe2ad', .9); return;
  }
  if (id === 'vila') {
    const tab = fino;
    f.placa('#7d4326', w, l, c, -.95, -.5, { d0: -.3, d1: -.08 }).placa('#b5652a', w, l, c, -.52, -.16, { d0: -.03, d1: 0 });
    beira(w, l, 2.1, (x, z, r) => f.caixa('#d08a3e', x, -.44, z, .26, .6, .2, { ry: r, v: .05 }));
    if (tab) { f.placa('#a4553a', w, l, c, -.18, 0); for (let x = -w / 2 + .6; x < w / 2 - .2; x += .6) f.caixa('#70341f', x, .004, 0, .05, .014, l - .2, { v: 0 }); for (const [a, b] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) f.cone('#f6f3fa', a * (w / 2 - .45), .04, b * (l / 2 - .4), .62, .42, .12, 7, { ex: 1.2, v: .02 }); }
    else { f.placa('#eee9f6', w, l, c, -.2, -.02, { d0: .05, d1: .1, v: .02 }).placa('#fbf9ff', w, l, c, -.03, .0, { d0: .1, d1: -.02, v: 0 }); for (let k = 0; k < w * l / 9; k++) f.cone('#e4e0f2', (rnd() - .5) * (w - 1.4), .012, (rnd() - .5) * (l - 1.4), .3 + rnd() * .5, .12, .04, 7, { ex: 1.5, v: 0 }); }
    manto('#faf7ff', .75); azevinho(f, w / 2 - .7, -.36, l / 2 + .16, 0); if (!fino) for (let k = 0; k < 5 + w * l / 14; k++) { const r = .7 + rnd() * min(w, l) * .16, h = 1 + rnd() * 1.5, x = (rnd() - .5) * (w - r * 1.8), z = (rnd() - .5) * (l - r * 1.8); f.cone(rnd() < .5 ? '#5d4f70' : '#4b4060', x, -.85 - h / 2, z, r * .45, r, h, 6); if (rnd() < .4) f.cone('#dfe0f4', x, -.98, z, r * 1.06, r * .9, .2, 6, { v: .02 }); }
  } else if (id === 'fabrica') {
    f.placa('#e09a48', w, l, c, -.12, 0, { v: .02 }); for (let x = -w / 2 + .9; x < w / 2 - .3; x += .9) f.caixa('#a8682c', x, .026, 0, .06, .014, l - .5, { v: 0 });
    f.placa('#9c1f2a', w, l, c, -.75, -.4, { d0: -.2, d1: -.06 }).placa('#efe0c0', w, l, c, -.42, .02, { d0: .02, d1: .04, v: 0 }); f.placa('#e09a48', w, l, c, 0, .025, { d0: -.14, d1: -.14, v: .02 });
    beira(w, l, .62, (x, z, r) => { const a = [cos(r), -sin(r)], n = [sin(r) * .05, cos(r) * .05], p = (u, y) => [x + a[0] * u + n[0], y, z + a[1] * u + n[1]]; f.quad(0, p(-.24, -.41), p(.06, -.41), p(.24, .02), p(-.06, .02), '#cf2430', 0); }, .5);
    beira(w, l, 3, (x, z, r, k) => { if (k % 2 && !fino) engre(f, x, -.78, z, .34, r); else f.caixa('#1f5a44', x, -.72, z, .4, .62, .16, { ry: r }).caixa(OURO, x + sin(r) * .07, -.56, z + cos(r) * .07, .1, .1, .08, { ry: r }).caixa(OURO, x + sin(r) * .07, -.86, z + cos(r) * .07, .1, .1, .08, { ry: r }); }, .8);
    for (const a of [-1, 1]) for (const b of [-1, 1]) f.cone(OURO, a * (w / 2 - .5), .045, b * (l / 2 - .5), .13, .08, .06, 6, { v: 0 });
    if (!fino) { f.placa('#7c1a28', w - .8, l - .8, c, -1.15, -.75, { d0: -.2 }); beira(w, l, 1.5, (x, z, r) => { for (const s of [-1, 1]) f.caixa('#c23038', x - sin(r) * .32, -.98, z - cos(r) * .32, .12, .95, .1, { ry: r, rz: s * .75 }); }, 1); for (const a of [-1, 1]) for (const b of [-1, 1]) f.caixa('#c23038', a * w * .32, -1.6, b * l * .32, .8, 1, .8, { topo: [1.25, 1.25] }).caixa('#8a1c2a', a * w * .32, -2.15, b * l * .32, 1, .22, 1); }
  } else if (id === 'floresta') {
    const pis = gelo ? '#8fdcf5' : '#f2f8ff'; f.placa(pis, w, l, c, -.1, 0, { d1: -.1, v: 0 }).placa('#fbfdff', w, l, c, -.3, -.02, { d0: .02, d1: .08, v: .02 }).placa(pis, w, l, c, -.05, .015, { d0: -.2, d1: -.2, v: 0 });
    if (gelo) for (let k = 0; k < w * l / 5; k++) f.caixa('#c9f3ff', (rnd() - .5) * (w - 1.4), .012, (rnd() - .5) * (l - 1.6), .09, .014, .5 + rnd() * .9, { ry: -.6, v: 0 }); else for (let k = 0; k < w * l / 9; k++) f.cone('#dcebf8', (rnd() - .5) * (w - 1.4), .02, (rnd() - .5) * (l - 1.4), .3 + rnd() * .5, .12, .04, 7, { ex: 1.5, v: 0 });
    const H = fino ? .7 : 1.5; f.placa('#1c93ae', w, l, c, -.3 - H * .45, -.28, { d0: -.18, d1: -.05, v: .16 }).placa('#136c8c', w, l, c, -.3 - H, -.28 - H * .45, { d0: -.75, d1: -.18, v: .16 });
    beira(w, l, 1.5, (x, z, r, k) => { const g = new Forma(); g.quad(0, [-.7, -.62, 0], [.7, -.42, 0], [.7, -.28, .04], [-.7, -.5, .04], '#3fe6b0'); g.quad(0, [-.7, -.78, -.05], [.7, -.58, -.05], [.7, -.42, 0], [-.7, -.62, 0], '#7a62e8'); if (k % 2 || !fino) f.junta(g, x - sin(r) * .02, 0, z - cos(r) * .02, 1, r); }, .9);
    manto('#fbfdff', .7); beira(w, l, 1.7, (x, z, r) => { const h = .55 + rnd() * .6; f.cone('#b9f0ff', x + sin(r) * .05, -.3 - h / 2, z + cos(r) * .05, .01, .17, h, 5, { v: .1 }); }, .7);
    if (!fino) for (let k = 0; k < 3 + w / 3; k++) { const r = .8 + rnd() * min(w, l) * .2, h = 1 + rnd() * 1.8; f.cone(rnd() < .5 ? '#14708f' : '#1a86a4', (rnd() - .5) * (w - r * 2.4), -1.6 - h / 2, (rnd() - .5) * (l - r * 2.4), r * .25, r, h, 6, { v: .16 }); }
  } else {
    f.placa('#5c3f5a', w, l, c, -.16, 0, { v: 0 }); // piso de pedras irregulares
    const nx = max(2, round(w / 1.6)), nz = max(2, round(l / 1.6)), px = (w - .7) / nx, pz = (l - .7) / nz, q = {}; const P = (a, b) => q[a + '|' + b] ??= [(a - nx / 2) * px + (a && a < nx ? (rnd() - .5) * px * .5 : 0), (b - nz / 2) * pz + (b && b < nz ? (rnd() - .5) * pz * .5 : 0)];
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const V = [P(a, b), P(a, b + 1), P(a + 1, b + 1), P(a + 1, b)], mx = V.reduce((s, v) => s + v[0], 0) / 4, mz = V.reduce((s, v) => s + v[1], 0) / 4; f.quad(0, ...V.map(v => [mx + (v[0] - mx) * .93, .016, mz + (v[1] - mz) * .93]), ['#96748e', '#896782', '#a27f98'][(rnd() * 3) | 0], 0); }
    f.placa('#b797ad', w, l, c, -.36, -.02, { d0: .04, d1: .08, v: .03 }); beira(w, l, 1.1, (x, z, r) => f.caixa('#c3a4b8', x - sin(r) * .1, -.05, z - cos(r) * .1, .98, .18, .4, { ry: r, v: .1 }), .55);
    const H = fino ? .45 : 1.1; f.placa('#4a2c50', w, l, c, -.36 - H, -.34, { d0: -.12, d1: -.06, v: .12 });
    beira(w, l, 2.4, (x, z, r, k) => { const sx = sin(r), sz = cos(r); f.caixa('#2b242e', x + sx * .05, -.28, z + sz * .05, .3, .42, .12, { ry: r }).cone(OURO, x + sx * .13, -.28, z + sz * .13, .07, .04, .06, 6, { rx: X, ry: 0, v: 0 }); }, .7);
    if (!fino) { beira(w, l, 1.9, (x, z, r) => { const g = new Forma(); g.caixa('#7a4a72', 0, -.95, 0, .7, .8, .1).cone('#7a4a72', 0, -.5, 0, .5, .05, .4, 4, { giro: PI / 4, ez: .2 }).caixa('#ff3418', 0, -.98, .04, .36, .6, .06, { b: 1 }).cone('#ff3418', 0, -.58, .04, .25, .01, .24, 4, { giro: PI / 4, ez: .24, b: 1 }); f.junta(g, x - sin(r) * .1, 0, z - cos(r) * .1, 1, r); }, 1.1);
      for (let k = 0; k < 6; k++) f.caixa('#38213f', 0, -1.45 - k * .16, l / 2 - .06, k % 2 ? .1 : .2, .2, k % 2 ? .2 : .08, { v: .1 }); for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const h = .5 + rnd() * 1.4; f.caixa(a * b ? '#3a2342' : '#442a4c', a * w * .33, -1.44 - h / 2, b * l * .33, w * .26, h, l * .26, { topo: [1.1, 1.1], v: .1 }); } }
  }
}
