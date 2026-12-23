// Sinais cristãos discretos do cenário e as pessoas a quem Faísca ajuda. Tudo olha para +Z, em metros, com a base em y = 0.
import { Forma } from './modelos.js';
const { PI, sin, cos } = Math, NEVE = '#f3f5ff', PEDRA = '#8d88a8', MAD = '#8a5432', MAD2 = '#6d3f28', OURO = '#ffc94a', PALHA = '#e8c065', CERA = ['#7a4fc0', '#7a4fc0', '#ef8fb4', '#7a4fc0'];
const vela = (f, x, y, z, h, cor, acesa) => { f.cone(cor, x, y + h / 2, z, .07, .065, h, 7, { v: 0 }); if (acesa) f.cone('#ffd98a', x, y + h + .1, z, .055, .005, .2, 6, { b: 1, v: 0 }).bola('#fff4cf', x, y + h + .05, z, .045, { b: 1, sub: 0, v: 0 }); };
const arco = (f, cor, R, a0, a1, x, y, z, e, b = 0) => { for (let k = 0; k < 9; k++) { const p = q => { const a = a0 + (a1 - a0) * q / 9; return [x + cos(a) * R, y + sin(a) * R]; }, A = p(k), B = p(k + 1), d = Math.hypot(B[0] - A[0], B[1] - A[1]); f.caixa(cor, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, z, d + e * .5, e, e, { rz: Math.atan2(B[1] - A[1], B[0] - A[0]), b, v: 0 }); } };
const ovelha = f => { f.bola('#f7f1e6', 0, .52, 0, .36, { ex: .95, ey: .85, ez: 1.25, v: .08 }); for (const [x, y, z, r] of [[.2, .68, .2, .17], [-.2, .68, .1, .18], [0, .76, -.2, .19], [.22, .55, -.25, .17], [-.24, .5, -.2, .17]]) f.bola('#fffaf0', x, y, z, r, { sub: 0, v: .06 });
  f.bola('#5b4a4a', 0, .72, .5, .16, { ex: .85, ey: 1, ez: 1.15 }).bola('#fffaf0', 0, .87, .44, .12, { sub: 0 }); for (const s of [-1, 1]) f.caixa('#5b4a4a', s * .19, .76, .46, .16, .05, .09, { rz: -s * .35 }).bola('#ffffff', s * .08, .75, .64, .035, { sub: 0, b: 1, v: 0 }).cone('#4a3c3c', s * .17, .13, .22, .05, .06, .28, 5).cone('#4a3c3c', s * .17, .13, -.24, .05, .06, .28, 5); };
export const SIMBOLOS = {
  // âncora: a esperança (Hb 6,19). O cepo e a haste formam uma cruz.
  ancora: f => { f.cone(NEVE, 0, .1, 0, 1.15, .7, .22, 9).caixa(PEDRA, 0, 1.15, 0, .2, 2, .2).caixa(PEDRA, 0, 1.72, 0, 1.15, .18, .18).caixa(NEVE, 0, 1.84, 0, 1.1, .07, .2); arco(f, OURO, .2, 0, PI * 2, 0, 2.33, 0, .09); arco(f, PEDRA, .8, PI * 1.08, PI * 1.92, 0, 1.05, 0, .19); for (const s of [-1, 1]) f.cone(PEDRA, s * .82, .92, 0, .2, .02, .42, 4, { rz: s * -.5 }); },
  // peixe riscado na pedra, sinal dos primeiros cristãos
  peixe: f => { f.caixa(PEDRA, 0, .62, 0, 1.7, 1.24, .42, { topo: [.86, .8] }).caixa(NEVE, 0, 1.27, 0, 1.52, .12, .42); arco(f, OURO, .72, PI * .2, PI * .74, -.03, .17, .23, .055, 1); arco(f, OURO, .72, PI * 1.26, PI * 1.8, -.03, 1.03, .23, .055, 1); },
  // pomba com ramo, pousada no poste (Gn 8,11)
  pomba: f => { f.cone(MAD, 0, .8, 0, .1, .08, 1.6, 6).caixa(NEVE, 0, 1.62, 0, .36, .06, .36).bola('#ffffff', 0, 1.86, 0, .2, { ex: .8, ey: .85, ez: 1.35 }).bola('#ffffff', 0, 2.06, .2, .12).cone('#ffb45e', 0, 2.05, .35, .035, .004, .12, 4, { rx: PI / 2 }).caixa('#e9ecfa', 0, 1.88, -.34, .2, .05, .3, { rx: .25 }); for (const s of [-1, 1]) f.caixa('#e9ecfa', s * .19, 1.9, -.04, .06, .2, .42, { rz: s * .22 }); f.caixa('#4f9a5c', .06, 2, .43, .3, .025, .025, { rz: .3 }); for (const k of [0, 1, 2]) f.bola('#6cc07a', -.03 + k * .09, 2 + (k % 2 ? .06 : -.02), .43, .045, { sub: 0, ex: 1.5 }); },
  // coroa do Advento: três velas roxas e uma rosa. A primeira, a da Esperança, está acesa.
  coroa: f => { f.cone(MAD, 0, .35, 0, .55, .42, .7, 8).cone(MAD2, 0, .74, 0, .95, .95, .1, 12); for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2; f.bola(k % 2 ? '#2f7a48' : '#256039', sin(a) * .68, .9, cos(a) * .68, .2, { sub: 0, v: .12 }); if (k % 4 === 2) f.bola('#d8323e', sin(a) * .8, 1, cos(a) * .8, .07, { sub: 0 }); } for (let k = 0; k < 4; k++) { const a = PI * .25 + k * PI / 2; vela(f, sin(a) * .66, .98, cos(a) * .66, .62, CERA[k], k === 0); } },
  // trigo e uva: o pão e o vinho
  trigo: f => { for (let k = 0; k < 13; k++) { const a = k * 2.4, r = .05 + (k % 4) * .045, x = sin(a) * r, z = cos(a) * r; f.caixa(PALHA, x * 1.6, .55, z * 1.6, .035, 1.1, .035, { rz: -x * .9, rx: z * .9 }).bola('#f4d27c', x * 3.4, 1.16 + (k % 3) * .06, z * 3.4, .08, { ey: 2, sub: 0 }); } f.cone('#c23350', 0, .55, 0, .17, .17, .1, 8, { v: 0 }).cone(MAD, .72, .16, .15, .24, .34, .32, 8); for (let k = 0; k < 11; k++) { const a = k * 2.4; f.bola(k % 2 ? '#7a3f9c' : '#5e2f86', .72 + sin(a) * .16, .36 + (k % 3) * .07, .15 + cos(a) * .16, .095, { sub: 0 }); } f.bola('#4f9a5c', .72, .56, .15, .1, { ey: .4, sub: 0 }); },
  // cinco pães e dois peixes (Mt 14,17)
  cesto: f => { f.cone(MAD, 0, .2, 0, .42, .58, .4, 10).cone(PALHA, 0, .4, 0, .6, .6, .07, 10); for (let k = 0; k < 5; k++) { const a = k * 1.257; f.bola('#d99a54', sin(a) * .28, .5, cos(a) * .28, .19, { ey: .7, v: .1 }); } for (const s of [-1, 1]) f.bola('#9fc4e0', s * .13, .66, .1, .1, { ex: .75, ez: 2.5, ey: .7 }).caixa('#7fa8cc', s * .13, .66, -.2, .04, .16, .14); },
  // poço: a água viva (Jo 4)
  poco: f => { for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; f.caixa(k % 2 ? PEDRA : '#a29cbb', sin(a) * .78, .36, cos(a) * .78, .5, .72, .3, { ry: a }); f.caixa(NEVE, sin(a) * .78, .76, cos(a) * .78, .5, .09, .33, { ry: a, v: 0 }); } f.cone('#7fe0ff', 0, .5, 0, .66, .66, .04, 10, { b: 1, v: 0 }); for (const s of [-1, 1]) f.caixa(MAD, s * .85, 1.2, 0, .14, 1.9, .14); f.caixa(MAD2, 0, 1.95, 0, 1.75, .12, .12); for (const s of [-1, 1]) f.caixa('#a1323c', 0, 2.38, s * .36, 2.1, .1, .95, { rx: s * .6 }).caixa(NEVE, 0, 2.46, s * .38, 2.12, .09, .9, { rx: s * .6, v: 0 }); f.caixa('#d8c39a', 0, 1.55, 0, .04, .8, .04).cone(MAD, 0, 1.1, 0, .14, .19, .28, 8); },
  // porta entreaberta com luz dentro: "estou à porta e bato" (Ap 3,20)
  porta: f => { f.caixa(PEDRA, -.75, 1.05, 0, .36, 2.1, .5).caixa(PEDRA, .75, 1.05, 0, .36, 2.1, .5); arco(f, PEDRA, .76, 0, PI, 0, 2.05, 0, .38); f.caixa('#ffd98a', 0, 1.15, -.06, 1.14, 2.3, .06, { b: 1, v: 0 }).caixa(MAD, -.36, 1.08, .32, .62, 2.1, .09, { ry: -.95 }).bola(OURO, -.12, 1.05, .56, .05, { sub: 0 }).caixa('#ffe7b0', 0, .02, .75, .85, .015, 1.05, { b: 1, v: 0 }).caixa(NEVE, 0, 2.95, 0, 1, .14, .5); },
  // a luz da janela desenha uma cruz na neve
  luzcruz: f => { f.caixa('#ffdf9a', 0, .018, 0, .2, .012, 1.9, { b: 1, v: 0 }).caixa('#ffdf9a', 0, .018, .32, 1.15, .012, .2, { b: 1, v: 0 }); },
  videira: f => { for (const s of [-1, 1]) f.caixa(MAD, s * 1.5, 1.5, 0, .22, 3, .22).cone(NEVE, s * 1.5, .1, 0, .5, .28, .2, 7); f.caixa(MAD2, 0, 3, 0, 3.6, .2, .3).caixa(NEVE, 0, 3.14, 0, 3.6, .1, .32); for (let k = 0; k < 12; k++) { const x = -1.65 + k * .3; f.bola(k % 2 ? '#3f8f57' : '#57aa68', x, 2.9 + sin(k * 2) * .1, .16, .17, { sub: 0, ez: .6 }); if (k % 3 === 1) for (let j = 0; j < 6; j++) f.bola(j % 2 ? '#7a3f9c' : '#8f55b4', x + (j % 3 - 1) * .09, 2.62 - (j / 3 | 0) * .13, .2, .08, { sub: 0 }); } },
  ovelha,
  // estábulo com a manjedoura ainda vazia: é Advento
  estabulo: f => { for (const x of [-1.9, 1.9]) for (const z of [-1.1, 1.1]) f.caixa(MAD, x, 1.25, z, .22, 2.5, .22); f.caixa(MAD2, 0, 1.2, -1.1, 3.9, 2.4, .12); for (let k = 0; k < 6; k++) f.caixa('#54301f', -1.6 + k * .64, 1.2, -1.02, .05, 2.35, .06); for (const s of [-1, 1]) f.caixa('#a5753c', s * 1.14, 3.02, 0, 2.7, .16, 3, { rz: -s * .5 }).caixa(NEVE, s * 1.17, 3.15, 0, 2.66, .14, 3.05, { rz: -s * .5, v: .02 }); f.caixa(MAD, 0, 2.5, 1.12, 4, .18, .18);
    f.cone(PALHA, 0, .05, .1, 1.5, 1.3, .1, 10); for (const s of [-1, 1]) f.caixa(MAD, s * .4, .3, .1, .1, .75, .1, { rz: s * .45 }).caixa(MAD, -s * .4, .3, .55, .1, .75, .1, { rz: -s * .45 }).caixa(MAD2, s * .3, .66, .3, .08, .42, 1, { rz: -s * .5 }); f.bola('#ffe08a', 0, .7, .3, .3, { ey: .45, ez: 1.5, b: 0 }); for (let k = 0; k < 7; k++) f.caixa('#ffe9a8', sin(k * 2) * .22, .82, .3 + cos(k * 3) * .35, .3, .03, .03, { ry: k }); f.bola('#ffe0a0', 0, 2.2, .3, .13, { b: 1, sub: 1, v: 0 }).caixa(MAD2, 0, 2.5, .3, .04, .5, .04); f.junta(faz(ovelha), -1.25, .08, .75, .8, .7); },
};
const faz = q => { const f = new Forma(); q(f); return f; };
export const simbolo = m => faz(SIMBOLOS[m]);

// Gente simples, de manto, com o mesmo traço do jogo: [altura, manto, capuz, cabelo, detalhe]
const GENTE = {
  viuva: [1.05, '#6d5a8e', '#8b77ad', '#e9e6f2'], crianca: [.74, '#8fa3bd', null, '#6b3f26'], sineiro: [1.12, '#5b6a86', '#46526c', '#f2f2f2'], mae: [1.08, '#3f6ea8', '#5f90cc', '#59352a'], viajante: [1.15, '#7d5b3c', '#5f4430', '#3a2a22'], pastor: [1.12, '#8a6a44', '#e9dcc0', '#4a3326'], nicolau: [1.35, '#b3202e', null, '#ffffff'],
};
export function pessoa(tipo) {
  if (tipo === 'ovelha') return simbolo('ovelha');
  const f = new Forma(), [h, manto, capuz, cab] = GENTE[tipo], y = h * .95, PELE = tipo === 'viajante' ? '#a8714e' : '#f0bf9a';
  f.cone(manto, 0, h * .4, 0, .42 * h, .24 * h, h * .8, 9).cone('#ffffff', 0, .05, 0, .45 * h, .43 * h, .08, 9, { v: .02 });
  for (const s of [-1, 1]) f.cone(manto, s * .27 * h, h * .55, .13, .1, .08, h * .42, 6, { rz: s * .35, rx: -.75 }).bola(PELE, s * .2 * h, h * .47, .33, .075, { sub: 0 });
  f.bola(PELE, 0, y + .2, .03, .29, { ey: .95 }); for (const s of [-1, 1]) f.bola('#2a1c22', s * .1, y + .22, .3, .035, { sub: 0, ey: 1.4, v: 0 }).bola('#f29a8c', s * .17, y + .13, .26, .045, { sub: 0, ez: .4 });
  f.bola(cab, 0, y + .33, -.05, .29, { ey: .75 });
  if (capuz) f.bola(capuz, 0, y + .27, -.1, .35, { ey: 1.02, ez: .85 });
  if (tipo === 'viuva') f.bola(cab, 0, y + .42, .12, .16, { ex: 1.4, ey: .6 });
  if (tipo === 'sineiro' || tipo === 'pastor' || tipo === 'nicolau') f.bola(cab, 0, y + .02, .2, .2, { ey: tipo === 'nicolau' ? 1.7 : 1.1, ez: .7 });
  if (tipo === 'mae') f.bola('#fff2dc', .02, h * .58, .34, .16, { ex: 1.5 }).bola(PELE, -.13, h * .63, .4, .09);
  if (tipo === 'viajante') f.bola('#a5743f', -.36, h * .62, -.2, .22, { ey: 1.2 }).caixa(MAD, .4, .75, .25, .06, 1.5, .06);
  if (tipo === 'pastor' || tipo === 'nicolau') { const c = tipo === 'nicolau' ? OURO : MAD, H = tipo === 'nicolau' ? 1.9 : 1.55; f.caixa(c, .46, H / 2, .3, .065, H, .065, { v: 0 }); arco(f, c, .17, -.3, PI, .29, H, .3, .065); }
  if (tipo === 'nicolau') { f.caixa('#fff6e2', 0, h * .52, .33, .2, h * .85, .05, { rx: -.16 }).caixa(OURO, 0, h * .78, .27, .07, .26, .07).caixa(OURO, 0, h * .82, .28, .2, .07, .07); // mitra
    f.cone('#fff6e2', 0, y + .6, 0, .28, .3, .3, 8, { ez: .8 }); for (const s of [-1, 1]) f.cone('#fff6e2', 0, y + .92, s * .09, .3, .02, .42, 4, { ez: .3, giro: PI / 4 * 0 }); f.cone(OURO, 0, y + .48, 0, .295, .3, .08, 8, { ez: .8, v: 0 }).caixa(OURO, 0, y + .72, .25, .06, .34, .04).caixa(OURO, 0, y + .74, .25, .2, .06, .04); }
  return f;
}
