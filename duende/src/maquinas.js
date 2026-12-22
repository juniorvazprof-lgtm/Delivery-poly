// Oito máquinas da fábrica, segundo as pranchas Producao e Maquinas. Unidade: cerca de 2,5 m de largura, base em y = 0.
import { Forma } from './modelos.js';
const { sin, cos, PI } = Math, A = '#b0262a', B = '#1f5a3e', O = '#e0a02c', F = '#4a4248', M = '#c9772f', C = '#efd9ae', X = PI / 2;
const estrela = (f, x, y, z, r, c = O) => { for (let k = 0; k < 10; k++) { const p = i => { const a = i * PI / 5, q = i % 2 ? r * .46 : r; return [x + sin(a) * q, y + cos(a) * q, z]; }; f.tri(0, [p(k + 1), p(k), [x, y, z + r * .22]], c); } };
const roda = (f, c, x, y, z, r, d, n = 10) => f.cone(c, x, y, z, r, r, d, n, { rx: X, v: .04 });
const dentes = (f, x, y, z, r, d, c = O) => { roda(f, c, x, y, z, r, d, 12); for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2; f.caixa(c, x + sin(a) * r * 1.1, y + cos(a) * r * 1.1, z, r * .34, r * .34, d * .96, { rz: -a }); } roda(f, F, x, y, z + d * .2, r * .42, d, 8); roda(f, O, x, y, z + d * .4, r * .22, d, 6); };
const caixote = (f, c, x, y, z, e) => f.caixa(c, x, y + e / 2, z, e, e, e, { ry: .3 }).caixa(C, x, y + e / 2, z, e * .22, e * 1.02, e * 1.02, { ry: .3 }).caixa(C, x, y + e * 1.08, z, e * .5, e * .2, e * .16, { ry: .8 });
const manometro = (f, x, y, z, r = .24) => { roda(f, O, x, y, z, r, .14); roda(f, C, x, y, z + .03, r * .78, .14); f.caixa(A, x + .04, y + .03, z + .11, .03, r, .02, { rz: -.8 }); f.caixa(B, x - r * .4, y - r * .1, z + .105, r * .3, .05, .01); };
const pes = (f, c, xs, y, z, w = .3) => { for (const x of xs) f.caixa(c, x, y / 2 + .06, z, w, y, w, { topo: [.8, .8] }).caixa(C, x, .06, z, w * 1.35, .14, w * 1.35); };
export const MAQUINAS = {
  esteira(f) {
    pes(f, A, [-1.1, 0, 1.1], .5, .35); pes(f, A, [-1.1, 0, 1.1], .5, -.35); f.caixa(B, 0, .72, 0, 2.7, .3, .9).caixa(F, 0, .93, 0, 2.9, .12, 1).caixa(M, 0, 1, 0, 2.75, .06, .86); for (let x = -1.2; x < 1.3; x += .3) f.caixa('#7d4522', x, 1.035, 0, .04, .02, .84);
    for (const s of [-1, 1]) { roda(f, F, s * 1.42, .82, 0, .26, 1.06); roda(f, O, s * 1.42, .82, .02, .17, 1.12); roda(f, M, s * 1.42, .82, .04, .08, 1.14, 6); } f.placa(A, .7, .12, .05, .5, .95, { z: .5 }); estrela(f, 0, .72, .57, .17); caixote(f, A, -.2, 1.03, 0, .55);
  },
  prensa(f) {
    f.caixa(F, 0, .12, 0, 2.3, .24, 1.1); for (const s of [-1, 1]) f.caixa(A, s * .85, .55, 0, .5, .7, .8).caixa(C, s * .85, .9, 0, .58, .14, .88).caixa(B, s * .85, 1.2, 0, .46, .5, .74).caixa(C, s * .85, 1.45, 0, .58, .12, .88).caixa(A, s * .62, 1.72, 0, .9, .5, .8, { rz: -s * .45 });
    f.caixa(A, 0, 1.92, 0, 1.2, .45, .82).caixa(B, 0, .34, 0, 1.15, .22, .8).caixa(M, 0, .48, 0, 1.1, .08, .78).cone(F, 0, 1.45, 0, .1, .1, .6, 8).cone(O, 0, 1.1, 0, .42, .42, .16, 10); estrela(f, 0, 1.92, .43, .2);
    f.cone(C, 0, 2.38, 0, .3, .3, .7, 10, { rz: X }).cone(A, 0, 2.38, 0, .31, .31, .3, 10, { rz: X }); for (const s of [-1, 1]) f.cone(O, s * .42, 2.36, 0, .18, .18, .16, 8, { rz: X }); f.caixa(C, .55, 1.9, .43, .18, .7, .04, { rz: -.2 }); f.cone(F, 1.3, 1.25, .3, .04, .04, .7, 6, { rz: -.4 }).bola(A, 1.44, 1.6, .3, .13); roda(f, O, 1.16, .92, .3, .16, .2, 8);
  },
  caldeira(f) {
    for (const s of [-1, 1]) f.caixa(F, s * .75, .4, 0, .3, .6, 1.1, { topo: [.7, .8] }).caixa(M, s * .75, .1, 0, .45, .2, 1.4);
    f.cone(A, 0, 1.35, 0, .85, .85, 2.3, 12, { rz: X }); for (const x of [-1.05, -.35, .95]) f.cone(O, x, 1.35, 0, .89, .89, .14, 12, { rz: X }); f.cone(F, -1.2, 1.35, 0, .72, .72, .16, 12, { rz: X }).cone('#ff9a3c', -1.3, 1.35, 0, .3, .3, .06, 10, { rz: X, b: 1 });
    estrela(f, .3, 1.35, .87, .26); f.cone(B, -.1, 2.3, 0, .32, .28, .36, 8).cone(O, -.1, 2.52, 0, .34, .1, .18, 8).cone(M, .75, 2.5, 0, .14, .14, .9, 8).cone(O, .75, 3, 0, .34, .12, .22, 8).cone(O, .75, 2.2, 0, .22, .22, .12, 8); manometro(f, -.75, 2.45, .1); f.cone(F, -.75, 2.2, .05, .05, .05, .3, 6);
  },
  engrenagens(f) {
    for (const s of [-1, 1]) f.caixa(M, s * .55, .09, 0, .5, .18, 1); f.caixa(B, 0, .27, 0, 1.6, .2, .95).caixa(B, 0, 1.35, 0, 1.4, 2, .75).caixa(B, 0, 2.45, 0, 1.1, .3, .7, { topo: [.6, 1] }).caixa(F, 0, 1.35, .36, 1, 1.7, .08); estrela(f, 0, 2.42, .37, .17);
    dentes(f, 0, 1.78, .46, .36, .14); dentes(f, .04, .98, .46, .34, .14); for (const x of [-.6, .6]) for (const y of [.5, 2.2]) roda(f, O, x, y, .39, .08, .08, 6); f.cone(O, .78, 1.45, 0, .24, .24, .2, 8, { rz: X }).cone(F, .95, 1.45, 0, .08, .08, .3, 6, { rz: X }).caixa(O, 1.1, 1.2, 0, .1, .6, .14).cone(A, 1.35, .95, 0, .09, .09, .5, 8, { rz: X }).bola(O, 1.62, .95, 0, .1, { sub: 0 });
  },
  funil(f) {
    for (const x of [-.6, .6]) for (const z of [-.45, .45]) f.caixa(A, x, .6, z, .2, 1.1, .2).caixa(C, x, .08, z, .3, .16, .3); for (const s of [-1, 1]) f.caixa(F, 0, .65, .45, .08, 1.35, .06, { rz: s * .8 }); f.caixa(O, 0, 1.18, 0, 1.5, .12, 1.15);
    f.cone(M, 0, 1.6, 0, .7, 1.05, .75, 4, { giro: PI / 4 }).cone(A, 0, 1.6, 0, .74, 1.02, .5, 4, { giro: PI / 4 + .04 }).cone(O, 0, 2, 0, 1.12, 1.12, .12, 4, { giro: PI / 4 }); estrela(f, 0, 1.62, .66, .15); ['#2f6fd0', O, A, B, C].forEach((c, k) => f.caixa(c, -.45 + k * .22, 2.1, (k % 2 - .5) * .5, .3, .3, .3, { ry: k, rx: k * .3 }));
    f.caixa(O, 1.25, .75, 0, 1.5, .08, .6, { rz: -.62 }); for (const s of [-1, 1]) f.caixa(A, 1.25, .84, s * .32, 1.5, .2, .07, { rz: -.62 }); f.caixa('#2f6fd0', 1.1, 1, 0, .24, .24, .24, { rz: -.62 }).caixa(A, 1.55, .68, .05, .22, .22, .22, { rz: -.62 });
  },
  braco(f) {
    f.cone(C, 0, .08, 0, .9, .85, .16, 8).cone(A, 0, .36, 0, .82, .62, .42, 8).cone(O, 0, .64, 0, .55, .55, .16, 8).cone(F, 0, .78, 0, .4, .4, .14, 8).cone(A, 0, .98, 0, .58, .5, .3, 8); f.caixa(B, 0, 1.35, 0, .8, .7, .62, { topo: [.7, .9] }); estrela(f, 0, .36, .74, .16); estrela(f, 0, 1.32, .32, .15);
    f.caixa(M, .75, 2.05, 0, 1.6, .26, .3, { rz: .38 }); roda(f, O, .08, 1.75, 0, .24, .66, 8); roda(f, A, 1.45, 2.35, 0, .27, .5, 8); roda(f, O, 1.45, 2.35, 0, .16, .56, 8); f.cone(F, 1.45, 1.95, 0, .09, .09, .5, 6).caixa(O, 1.45, 1.68, 0, .3, .18, .3); for (const s of [-1, 1]) f.caixa(O, 1.45 + s * .26, 1.5, 0, .1, .36, .16, { rz: s * .7 }).caixa(O, 1.45 + s * .33, 1.22, 0, .1, .34, .16, { rz: -s * .4 }); caixote(f, '#2f6fd0', 1.45, .72, 0, .44);
  },
  motor(f) {
    f.caixa(M, 0, .28, 0, 2.7, .4, 1).caixa(F, 0, .05, 0, 2.5, .1, .9); estrela(f, 0, .28, .51, .14); f.cone(B, -.75, .95, 0, .45, .45, 1, 10, { rz: X }); for (const x of [-1.25, -.2]) f.cone(O, x, .95, 0, .48, .48, .12, 10, { rz: X }); f.cone(O, -.8, 1.5, 0, .13, .13, .2, 6).cone(C, .05, .95, 0, .16, .16, .5, 8, { rz: X }).caixa(F, .45, 1, .42, 1, .12, .1, { rz: .06 });
    roda(f, A, .8, 1.15, 0, .85, .2, 14); roda(f, F, .8, 1.15, .02, .66, .21, 14); for (let k = 0; k < 6; k++) f.caixa(A, .8, 1.15, .04, .14, 1.36, .2, { rz: k * PI / 3 }); roda(f, O, .8, 1.15, .06, .87, .1, 14); roda(f, A, .8, 1.15, .09, .72, .1, 14); roda(f, O, .8, 1.15, .22, .2, .3, 8);
  },
  tubulacao(f) {
    for (const s of [-1, 1]) f.cone(M, s * 1.05, .14, 0, .42, .42, .28, 8).cone(O, s * 1.05, .36, 0, .38, .38, .18, 8).cone(M, s * 1.05, .75, 0, .25, .25, .7, 8).cone(M, s * .92, 1.18, 0, .26, .26, .5, 8, { rz: s * .8 }).cone(O, s * .55, 1.3, 0, .37, .37, .16, 8, { rz: X }); f.cone(B, 0, 1.3, 0, .36, .36, 1, 8, { rz: X }).bola(B, 0, 1.3, 0, .44); estrela(f, 0, 1.3, .42, .18);
    f.cone(O, 0, 1.85, 0, .1, .1, .3, 6).cone(A, 0, 2.02, 0, .42, .42, .1, 10).cone(F, 0, 2.03, 0, .3, .3, .11, 10).caixa(A, 0, 2.03, 0, .7, .1, .1).caixa(A, 0, 2.03, 0, .1, .1, .7).cone(O, 0, 2.1, 0, .1, .1, .12, 6); manometro(f, 1.05, 1.85, .1); f.cone(O, 1.05, 1.5, 0, .06, .06, .4, 6);
  },
};
const feitas = {};
export function maquina(nome) { if (!feitas[nome]) { feitas[nome] = new Forma(); MAQUINAS[nome](feitas[nome]); } return feitas[nome]; }
