// Os quatro heróis, modelados em código: formas lisas, cabeça solta e olhos que piscam e olham.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos } = Math, V = (x, y, z) => new T.Vector3(x, y, z), cor = new T.Color();
export const LISO = {
  pano: new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: 1.7 }),
  pele: new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, envMapIntensity: 1.5 }),
  olho: new T.MeshStandardMaterial({ vertexColors: true, roughness: .12 }),
  brilhante: new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .45 }),
  luzA: new T.MeshBasicMaterial({ vertexColors: true }), luzB: new T.MeshBasicMaterial({ vertexColors: true }),
};
export class Peca {
  constructor() { this.g = {}; }
  poe(mat, geo, c, m) { const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); cor.set(c); for (let i = 0; i < n; i++) cor.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); (this.g[mat] ??= []).push(g); return this; }
  esf(c, x, y, z, r, { e = [1, 1, 1], rot = [0, 0, 0], mat = 'pano', n = 18, corte } = {}) { return this.poe(mat, corte ? new T.SphereGeometry(r, n, 12, 0, PI * 2, corte[0], corte[1]) : new T.SphereGeometry(r, n, Math.ceil(n * .7)), c, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...e))); }
  tubo(c, pts, r0, r1 = r0, { mat = 'pano', n = 12, seg = 16, ponta = true } = {}) { // tubo que afina ao longo de uma curva
    const k = new T.CatmullRomCurve3(pts.map(p => V(...p))), g = new T.TubeGeometry(k, seg, 1, n, false), P = g.attributes.position, C = V(); for (let i = 0; i <= seg; i++) { k.getPointAt(i / seg, C); const r = typeof r0 === 'function' ? r0(i / seg) : r0 + (r1 - r0) * i / seg; for (let j = 0; j <= n; j++) { const q = i * (n + 1) + j; P.setXYZ(q, C.x + (P.getX(q) - C.x) * r, C.y + (P.getY(q) - C.y) * r, C.z + (P.getZ(q) - C.z) * r); } } g.computeVertexNormals(); this.poe(mat, g, c);
    if (ponta) { const f = q => typeof r0 === 'function' ? r0(q) : r0 + (r1 - r0) * q; for (const [i, q] of [[0, 0], [pts.length - 1, 1]]) if (f(q) > .012) this.esf(c, ...pts[i], f(q), { mat, n: 10 }); } return this;
  }
  torno(c, pts, { x = 0, y = 0, z = 0, e = [1, 1, 1], rot = [0, 0, 0], mat = 'pano', n = 24 } = {}) { return this.poe(mat, new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n), c, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...e))); }
  anel(c, x, y, z, R, r, { e = [1, 1, 1], rot = [PI / 2, 0, 0], mat = 'pano', arco = PI * 2 } = {}) { return this.poe(mat, new T.TorusGeometry(R, r, 10, 28, arco), c, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...e))); }
  em(r, x = 0, y = 0, z = 0) { const n = new T.Group(); n.position.set(x, y, z); for (const k in this.g) { const m = new T.Mesh(mergeGeometries(this.g[k]), LISO[k]); m.castShadow = !k.startsWith('luz'); m.receiveShadow = k === 'pano'; n.add(m); } r.add(n); return n; }
}
const P = () => new Peca();

function olhos(cab, { x, y, z, r, iris, pele, cilio = '#3a1c14', cilios = 0, ez = .5, ey = 1.18, sobr = '#8a4a22', gira = .16 }) {
  const O = [];
  for (const s of [-1, 1]) {
    const o = new T.Group(); o.position.set(s * x, y, z); o.rotation.y = s * gira; o.scale.set(1, ey, ez); cab.add(o);
    P().esf('#ffffff', 0, 0, 0, r, { mat: 'olho', n: 24 }).em(o);
    const cap = (p, c, a, k, dy = 0, dx = 0) => p.esf(c, 0, 0, 0, r * k, { mat: 'olho', n: 24, corte: [0, a], rot: [PI / 2 - dy, 0, -dx] });
    const g = P(); cap(g, new T.Color(iris).multiplyScalar(.25), .8, 1.012); cap(g, iris, .7, 1.02); cap(g, '#0a050c', .43, 1.03); const ir = g.em(o);
    const lz = P().esf('#ffffff', -r * .24, r * .3, r * .95, r * .15, { mat: 'olho', n: 10 }).esf('#ffffff', r * .2, -r * .24, r * .97, r * .075, { mat: 'olho', n: 8 }); const luz = lz.em(o);
    const palp = sobe => { const q = P().esf(pele, 0, 0, 0, r * 1.05, { mat: 'pele', n: 24, corte: sobe ? [0, PI / 2] : [PI / 2, PI / 2] }); if (sobe) { q.anel(cilio, 0, 0, 0, r * 1.075, r * .055, { arco: PI }); for (let k = 0; k < cilios; k++) { const a = .3 + k * .32, d = s > 0 ? a : PI - a; q.tubo(cilio, [[cos(d) * r * 1.05, 0, sin(d) * r * 1.05], [cos(d) * r * 1.3, r * .16, sin(d) * r * 1.35]], r * .06, r * .015, { seg: 4, n: 6 }); } } return q.em(o); };
    const cima = palp(true), baixo = palp(false);
    const so = P().tubo(sobr, [[-r * 1.05, s < 0 ? -r * .2 : -r * .02, s < 0 ? -r * .5 : r * .1], [0, r * .16, r * .12], [r * 1.05, s < 0 ? -r * .02 : -r * .2, s < 0 ? r * .1 : -r * .5]], t => r * (.1 + .13 * sin(t * PI)), 0, { seg: 8, n: 8 }).em(cab, s * x, y + r * 1.42, z + r * .42);
    O.push({ s, luz, ir, cima, baixo, so, sy: so.position.y });
  }
  return O;
}
const orelha = (p, s, c, d, [x, y, z], L, ang, tras = .5) => { const dx = cos(ang) * L * s, dy = sin(ang) * L, Q = q => [x * s + dx * q, y + dy * q ** 1.2, z - L * tras * q]; p.tubo(c, [Q(0), Q(.45), Q(1)], t => L * .25 * Math.sqrt(Math.max(0, 1 - t)) * (.7 + .5 * sin(t * PI)) + .002, 0, { mat: 'pele', seg: 12 }); const D = q => { const a = Q(q); return [a[0], a[1], a[2] + L * .17 * (1 - q * .7)]; }; p.tubo(d, [D(.08), D(.45), D(.78)], t => L * .1 * sin(.25 + t * 2.7), 0, { mat: 'pele', seg: 8 }); };
const boca = (cab, y, z, w, c = '#8a3f36') => {
  const sor = P().tubo(c, [[-w, w * .16, -w * .32], [-w * .4, -w * .05, 0], [w * .4, -w * .05, 0], [w, w * .22, -w * .32]], t => .0035 + .0035 * sin(t * PI), 0, { seg: 12, n: 8 }).em(cab, 0, y, z), ab = P().esf('#4a1018', 0, 0, 0, w * .62, { e: [1, .75, .4], mat: 'pele' }).em(cab, 0, y - .004, z - .006);
  const ri = P().poe('pele', new T.SphereGeometry(w * 1.02, 20, 10, 0, PI * 2, PI / 2, PI / 2), '#4a1018', new T.Matrix4().makeScale(1, .72, .45)).tubo('#ffffff', [[-w * .7, -w * .05, w * .27], [0, -w * .06, w * .4], [w * .7, -w * .05, w * .27]], t => w * (.02 + .1 * sin(t * PI) ** .5), 0).em(cab, 0, y + .008, z - .007); ab.visible = ri.visible = false; return { sor, ab, ri };
};
// Esqueleto comum: 1,5 m até o topo da cabeça, com cotovelo e joelho.
const QUADRIL = .62, OMBRO = 1.05;
function membros(r, { manga, ante = manga, luva, punho, calca, bota, sola = '#1d120c', cano = .2, forro, forte = 1, ox = .165, dedos }) {
  const q = r.partes;
  for (const [n, a, s] of [['braco_d', 'ante_d', -1], ['braco_e', 'ante_e', 1]]) {
    q[n] = P().esf(manga, -s * .008, -.004, 0, .056 * forte, { e: [1, .92, 1] }).tubo(manga, [[0, 0, 0], [s * .012, -.11, 0], [s * .014, -.215, 0]], .058 * forte, .048 * forte).em(r, s * (ox - .012), OMBRO - .035, 0);
    const p = P().tubo(ante, [[0, 0, 0], [0, -.1, .004], [0, -.175, .01]], .049 * forte, .044 * forte); if (punho) p.anel(punho, 0, -.178, .01, .042 * forte, .02); p.esf(luva, 0, -.222, .014, .043, { e: [.72, 1.05, 1] }).tubo(luva, [[-s * .012, -.205, .04], [-s * .02, -.235, .062], [-s * .016, -.26, .06]], .016, .012, { seg: 5 });
    for (let k = -1.5; k < 2; k++) p.tubo(dedos || luva, [[0, -.245, .014 + k * .02], [-s * .006, -.28, .016 + k * .019], [-s * .02, -.3, .018 + k * .018]], .0125, .01, { seg: 5, n: 8, mat: dedos ? 'pele' : 'pano' }); q[a] = p.em(q[n], s * .014, -.215, 0);
  }
  for (const [n, a, s] of [['perna_d', 'canela_d', -1], ['perna_e', 'canela_e', 1]]) {
    q[n] = P().tubo(calca, [[0, .02, 0], [s * .006, -.14, .006], [0, -.29, 0]], .084 * forte, .062 * forte).em(r, s * .078, QUADRIL, 0);
    const p = P().tubo(calca, [[0, 0, 0], [0, -.1, -.006], [0, -.24, 0]], .061 * forte, .048 * forte); p.torno(bota, [[.05, -.3], [.058, -.24], [.066, -.3 + cano], [.05, -.3 + cano]], { n: 18, e: [1, 1, 1.08] }); if (forro) p.anel(forro, 0, -.3 + cano, 0, .06, .021);
    p.esf(bota, 0, -.283, .005, .056, { e: [.92, .8, 1.05] }).esf(bota, 0, -.292, .062, .056, { e: [.94, .66, 1.45] }).esf(sola, 0, -.316, .042, .058, { e: [.98, .24, 1.75] }); q[a] = p.em(q[n], 0, -.29, 0);
  }
}
const TRONCO = [[0, .58], [.13, .58], [.122, .68], [.142, .82], [.158, .94], [.146, 1.03], [.075, 1.095], [.05, 1.12], [0, 1.12]];
const tronco = (c, f = 1, z = .74) => P().torno(c, TRONCO.map(([a, b]) => [a * f, b]), { e: [1, 1, z] });
const cranio = q => { const g = new T.SphereGeometry(1, 36, 28), a = g.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const b = Math.max(0, -y), k = 1 - b ** 2.4 * .3 / q; x *= .143 * k; z = z * .152 * (1 - b * b * .3) + b * b * .028; y = y > 0 ? y * .152 + .03 : y * .186 + .03; a.setXYZ(i, x, y, z); } g.computeVertexNormals(); return g; };
const cabeca = (pele, { queixo = 1, nariz = 1, sombra = '#d98d6c' } = {}) => P().tubo(pele, [[0, -.2, -.01], [0, -.08, 0]], .052, .054, { mat: 'pele' }).poe('pele', cranio(queixo), pele)
  .tubo(pele, [[0, .04, .137], [0, .0, .158], [0, -.022, .17]], .011 * nariz, .019 * nariz, { mat: 'pele', seg: 8 }).esf(sombra, 0, -.03, .163, .017 * nariz, { e: [1.25, .7, .9], mat: 'pele' });
const OLHO = { x: .057, y: .028, z: .124, r: .034, ez: .5, ey: .92, gira: .3 };
const base = () => { const r = new T.Group(); r.partes = {}; r.malhas = []; return r; };
const fim = (r, o, b, cab, x = {}) => { r.partes.cabeca = cab; r.olhos = o; r.boca = b; r.y0 = cab.position.y; Object.assign(r, x); r.traverse(m => m.isMesh && r.malhas.push(m)); return r; };
const novaCab = r => { const c = new T.Group(); c.position.set(0, 1.275, .005); r.add(c); return c; };
// gorro comprido que balança: devolve o nó da ponta
const gorro = (cab, c, faixa, bola, { y = .085, r = .152, h = .17, comp = .3, z = -.018, incl = -.22, faixaR = .028, cai = 1 } = {}) => {
  const g = new T.Group(); g.position.set(0, y, z); g.rotation.x = incl; cab.add(g); const q = P(); if (faixa) q.anel(faixa, 0, 0, 0, r, faixaR, { e: [1, 1.04, 1.25] }); q.torno(c, [[r, 0], [r * .98, h * .3], [r * .82, h * .66], [r * .55, h]], { e: [1, 1, 1.04] }).em(g);
  const p = P().tubo(c, [[0, -h * .12, 0], [0, comp * .22, -comp * .16], [0, comp * .3 * (2 - cai), -comp * .55], [.02, comp * (.25 - .3 * cai), -comp * .95]], t => r * .6 * (1 - t * .86), 0, { seg: 18, n: 18 }), b = [.02, comp * (.25 - .3 * cai) - .012, -comp * .98]; if (bola === 'guizo') p.esf('#ffc53a', ...b, .028, { mat: 'brilhante' }); else if (bola) p.esf(bola, ...b, .038); return p.em(g, 0, h, 0);
};
const fivela = (p, x, y, z, c = '#ffc53a') => p.poe('brilhante', new T.BoxGeometry(.055, .045, .014), c, new T.Matrix4().makeTranslation(x, y, z));

// 1. Faísca: eletricista das luzes. Casaco de oficina, óculos e o pisca-pisca atravessado no peito.
function faisca() {
  const r = base(), q = r.partes, pele = '#efb48e', cas = '#1e5a66', cab = novaCab(r), cb = '#c4541f';
  const c = tronco('#e9dcc6').torno(cas, [[.15, .54], [.146, .6], [.136, .69], [.153, .82], [.17, .94], [.158, 1.035], [.1, 1.085]], { e: [1, 1, .78] }).tubo('#e9dcc6', [[0, .56, .118], [0, .74, .113], [0, .93, .134], [0, 1.03, .118]], .011).anel('#d8c4a2', 0, 1.075, -.008, .095, .04, { e: [1, .82, 1] }).anel('#4a2c1a', 0, .655, 0, .143, .02, { e: [1, .8, 1.2] }); fivela(c, 0, .655, .126);
  for (const [x, a] of [[-.13, -.75], [.125, .75]]) c.poe('pano', new T.BoxGeometry(.07, .085, .045), '#6b4226', new T.Matrix4().makeRotationY(a).setPosition(x, .62, .085)); c.tubo('#c9ccd8', [[.15, .69, .06], [.152, .59, .066]], .009, .009, { mat: 'brilhante' }).tubo('#d8263a', [[.15, .7, .06], [.15, .73, .055]], .014);
  const pts = [], lA = P(), lB = P(), CORES = ['#ff3b4e', '#ffd13a', '#3df08a', '#4db8ff', '#ff7ad9'];
  for (let k = 0; k < 40; k++) { const a = k / 40 * PI * 2, sx = sin(a), cz = cos(a), y = .83 - sx * .2, w = .185 - .03 * Math.abs(sx), x = sx * w, z = cz * w * .8; pts.push([x, y, z]); if (k % 3 === 0) { const L = k % 6 ? lA : lB; L.esf(CORES[(k / 3) % 5], x * 1.09, y - .012, z * 1.1, .0165, { e: [1, 1.4, 1], mat: k % 6 ? 'luzA' : 'luzB', n: 10 }); } } pts.push(pts[0]);
  c.tubo('#123c34', pts, .009, .009, { seg: 100, n: 6, ponta: false }); q.corpo = c.em(r); lA.em(q.corpo); lB.em(q.corpo);
  const f = cabeca(pele, { queixo: .92, nariz: .9 }); for (const s of [-1, 1]) { orelha(f, s, pele, '#d48a6a', [.128, .01, -.01], .155, .78); for (const [x, y] of [[.05, -.022], [.07, -.03], [.062, -.012]]) f.esf('#cf8560', s * x, y, .1405 - x * .32, .0045, { mat: 'pele', n: 6 }); }
  f.esf(cb, 0, .05, -.03, .154, { e: [1, 1.02, 1] }); for (const [a, b, d] of [[[-.05, .15, .1], [-.09, .1, .145], [-.125, .03, .11]], [[-.02, .155, .11], [-.05, .115, .16], [-.095, .07, .148]], [[.02, .155, .11], [.05, .12, .16], [.1, .085, .135]], [[.05, .15, .09], [.1, .1, .12], [.135, .02, .08]], [[0, .155, .115], [.01, .13, .165], [-.03, .095, .165]]]) f.tubo(cb, [a, b, d], t => .034 * (1 - t * .85), 0, { seg: 10 }); for (const s of [-1, 1]) f.tubo(cb, [[s * .12, .03, .0], [s * .125, -.05, .02], [s * .105, -.1, .045]], t => .034 * (1 - t * .8), 0); f.em(cab);
  const o = olhos(cab, { ...OLHO, iris: '#2fae94', pele, sobr: '#9c3f16', cilios: 1 }), b = boca(cab, -.078, .13, .034), pt = gorro(cab, '#b3202f', '#e9dcc6', 'guizo', { comp: .3 });
  const oc = P(); for (const s of [-1, 1]) oc.anel('#b98434', s * .048, 0, .012, .035, .01, { rot: [0, s * .3, 0], mat: 'brilhante' }).esf('#7fdcec', s * .048, 0, .008, .033, { e: [1, 1, .4], mat: 'olho' }); oc.tubo('#3a2216', Array.from({ length: 13 }, (_, i) => { const g = .52 + i / 12 * (PI * 2 - 1.04); return [sin(g) * .166, 0, -.142 + cos(g) * .172]; }), .011, 0, { seg: 40 }).tubo('#b98434', [[-.016, .004, .016], [.016, .004, .016]], .007, 0, { mat: 'brilhante' }); oc.em(cab, 0, .128, .15).rotation.x = -.28;
  membros(r, { manga: cas, luva: '#4a2c1a', dedos: pele, punho: '#d8c4a2', calca: '#4b3a32', bota: '#6b3f22', forro: '#d8c4a2' }); return fim(r, o, b, cab, { ponta: pt });
}
// 2. Cedro: guarda-florestal. Capa verde com capuz, barba curta e gorro de ponta longa.
function cedro() {
  const r = base(), q = r.partes, pele = '#e3a57e', v = '#2c5a36', cab = novaCab(r), cb = '#4a2a18';
  const c = tronco('#7c5a38', 1.04).torno(v, [[.2, .4], [.176, .5], [.146, .66], [.16, .82], [.175, .95], [.165, 1.04], [.1, 1.09]], { e: [1, 1, .8] }).tubo('#d9b45a', [[0, .42, .16], [0, .66, .121], [0, .93, .144], [0, 1.03, .13]], .01).anel('#3a2014', 0, .67, 0, .152, .021, { e: [1, .82, 1.3] }).anel('#a32433', 0, 1.085, 0, .088, .042, { e: [1, .86, 1] }).tubo('#a32433', [[.06, 1.07, .09], [.085, .95, .15], [.08, .85, .145]], .034, .04).anel('#d9b45a', 0, .405, 0, .2, .012, { e: [1, .8, 1] }); fivela(c, 0, .67, .134);
  c.torno('#22472b', [[.26, .32], [.225, .6], [.2, .85], [.17, 1.0], [.1, 1.09]], { e: [1, 1, .72], z: -.055, n: 28 }).tubo('#22472b', [[-.1, 1.08, -.03], [0, 1.03, -.13], [.1, 1.08, -.03]], .055, .055); q.corpo = c.em(r);
  const f = cabeca(pele, { queixo: 1.1, nariz: 1.12, sombra: '#cb7d5c' }); for (const s of [-1, 1]) orelha(f, s, pele, '#c67d5c', [.13, .01, -.01], .15, .66); f.esf(cb, 0, .045, -.03, .156, { e: [1, 1.02, 1] });
  for (let k = -4; k <= 4; k++) { const a = k * .3, y = -.1 - .02 * cos(a); f.tubo(cb, [[sin(a) * .108, y + .05, .028 + cos(a) * .085], [sin(a) * .106, y, .03 + cos(a) * .098], [sin(a) * .07, y - .05 - .012 * cos(a), .035 + cos(a) * .08]], t => .03 * (1 - t * .7), 0, { seg: 8 }); } for (const s of [-1, 1]) f.tubo(cb, [[0, -.05, .151], [s * .03, -.056, .143], [s * .062, -.082, .118]], t => .013 * (1 - t * .5), 0, { seg: 8 }).tubo(cb, [[s * .125, .05, .02], [s * .125, -.02, .025], [s * .11, -.08, .04]], .027, .024).tubo(cb, [[s * .02, .15, .1], [s * .07, .11, .14], [s * .12, .06, .1]], t => .032 * (1 - t * .7), 0); f.em(cab);
  const o = olhos(cab, { ...OLHO, r: .032, ey: .84, iris: '#7a8f3a', pele, sobr: '#3a1f10' }), b = boca(cab, -.084, .139, .03), pt = gorro(cab, v, '#8a6a42', 'guizo', { comp: .4, h: .19 });
  membros(r, { manga: '#7c5a38', ante: '#3a2014', luva: '#3a2014', punho: '#d9b45a', calca: '#3d3a2c', bota: '#3a2014', cano: .24, forro: '#8a6a42', forte: 1.08, ox: .176 }); return fim(r, o, b, cab, { ponta: pt });
}
// 3. Nevena: capitã do trenó. Casacão vermelho, pele de inverno e trança longa.
function nevena() {
  const r = base(), q = r.partes, pele = '#a9683f', v = '#a01c2e', pel = '#f3ece0', cab = novaCab(r), cb = '#2a1510';
  const c = tronco(v, .98).torno(v, [[.225, .36], [.2, .48], [.182, .6], [.15, .66], [.135, .7], [.15, .82], [.166, .94], [.155, 1.035], [.1, 1.085]], { e: [1, 1, .8] }).anel(pel, 0, .362, 0, .226, .028, { e: [1, .8, 1] }).tubo(pel, [[0, .38, .184], [0, .5, .152], [0, .69, .11], [0, .92, .135], [0, 1.03, .122]], .021).anel(pel, 0, 1.08, -.01, .1, .046, { e: [1, .85, 1] }).anel('#2a1a14', 0, .69, 0, .138, .021, { e: [1, .82, 1.4] }); fivela(c, 0, .69, .124); for (const y of [.78, .86, .94]) for (const s of [-1, 1]) c.esf('#ffc53a', s * .052, y, .118 + (y - .78) * .1, .012, { mat: 'brilhante', n: 10 }); for (const s of [-1, 1]) c.esf('#d9b45a', s * .165, 1.045, 0, .05, { e: [1.05, .4, 1], mat: 'brilhante' }); q.corpo = c.em(r);
  const f = cabeca(pele, { queixo: .9, nariz: .95, sombra: '#8d5232' }); for (const s of [-1, 1]) { orelha(f, s, pele, '#8a4f30', [.126, .01, -.01], .155, .84); f.anel('#ffc53a', s * .165, -.005, -.03, .013, .004, { rot: [0, .5, 0], mat: 'brilhante' }); }
  f.esf(cb, 0, .05, -.026, .156, { e: [1.01, 1.03, 1] }); for (const s of [-1, 1]) f.tubo(cb, [[s * -.01, .16, .1], [s * .06, .13, .146], [s * .118, .05, .108], [s * .13, -.04, .04]], t => .036 * (1 - t * .55), 0); f.tubo('#8a3f36', [[-.022, -.084, .132], [0, -.09, .138], [.022, -.084, .132]], .007, .007, { mat: 'pele', seg: 6 }); f.em(cab);
  const t = P(); for (let k = 0; k < 9; k++) t.esf(cb, (k % 2 ? .011 : -.011), -.02 - k * .046, -.012 * sin(k * .35), .04 - k * .0018, { e: [1, .8, .9], rot: [0, 0, (k % 2 ? 1 : -1) * .5] }); t.anel('#ffc53a', 0, -.425, -.002, .02, .009, { mat: 'brilhante' }).esf(cb, 0, -.46, 0, .026, { e: [.9, 1.5, .9] }); const tr = [t.em(cab, 0, -.06, -.17)];
  const o = olhos(cab, { ...OLHO, iris: '#c98a2a', pele, cilios: 3, sobr: cb, cilio: '#140806' }), b = boca(cab, -.077, .131, .032, '#6e2a24'), pt = gorro(cab, v, pel, pel, { comp: .28, faixaR: .036 });
  membros(r, { manga: v, luva: '#2a1a14', punho: pel, calca: '#2a2438', bota: '#2a1a14', cano: .25, forro: pel }); return fim(r, o, b, cab, { ponta: pt, trancas: tr });
}
// 4. Tuco: mestre artesão. Avental de couro, barba trançada, mangas arregaçadas.
function tuco() {
  const r = base(), q = r.partes, pele = '#dc9a76', v = '#2d4a86', cab = novaCab(r), bb = '#d9d2c6';
  const c = tronco('#c9bda6', 1.24, .82).torno('#6b3f22', [[.19, .42], [.185, .56], [.17, .7], [.19, .82], [.202, .93]], { e: [1, 1, .8], n: 28 }).anel('#2f1a10', 0, .68, 0, .178, .023, { e: [1, .86, 1.4] }); for (const s of [-1, 1]) c.tubo('#4a2a16', [[s * .09, .9, .143], [s * .1, 1.02, .118], [s * .1, 1.1, .02], [s * .09, 1.02, -.118], [s * .09, .8, -.14]], .015).poe('pano', new T.BoxGeometry(.075, .09, .05), '#4a2a16', new T.Matrix4().makeRotationY(s * .8).setPosition(s * .155, .64, .1)); fivela(c, 0, .68, .158); c.tubo('#a9733a', [[-.17, .7, .08], [-.175, .54, .09]], .012).poe('brilhante', new T.BoxGeometry(.04, .04, .085), '#b9bfce', new T.Matrix4().makeTranslation(-.17, .72, .08)).anel(v, 0, 1.085, 0, .1, .04, { e: [1, .85, 1] }); q.corpo = c.em(r);
  const f = cabeca(pele, { queixo: 1.14, nariz: 1.45, sombra: '#c97658' }); for (const s of [-1, 1]) orelha(f, s, pele, '#bd7455', [.132, .01, -.01], .145, .56); f.esf(bb, 0, .03, -.034, .157, { e: [1, .98, 1] });
  for (let k = -4; k <= 4; k++) { const a = k * .3; f.tubo(bb, [[sin(a) * .112, -.06, .03 + cos(a) * .09], [sin(a) * .12, -.14, .045 + cos(a) * .1], [sin(a) * .06, -.25 + Math.abs(k) * .018, .07 + cos(a) * .07]], t => .044 * (1 - t * .6), 0, { seg: 10 }); } for (const s of [-1, 1]) f.tubo(bb, [[0, -.05, .157], [s * .045, -.062, .148], [s * .1, -.105, .115]], t => .022 * (1 - t * .6), 0).tubo(bb, [[s * .122, .05, .02], [s * .128, -.04, .03]], .034, .036); f.anel('#c98a2c', 0, -.245, .125, .034, .011, { mat: 'brilhante' }).esf(bb, 0, -.275, .125, .034, { e: [1, 1.3, 1] }); f.em(cab);
  const o = olhos(cab, { ...OLHO, r: .031, ey: .84, iris: '#4f86c9', pele, sobr: '#b9b0a2' }), pt = gorro(cab, v, '#d9d2c6', 'guizo', { comp: .36, h: .2 });
  membros(r, { manga: '#c9bda6', ante: pele, luva: '#4a2a16', punho: '#4a2a16', calca: '#3b3350', bota: '#3a2014', forro: '#6b3f22', forte: 1.28, ox: .2 }); r.scale.set(1.04, .94, 1.04); return fim(r, o, null, cab, { ponta: pt });
}
export const HEROIS = [{ id: 'faisca', nome: 'Faísca', faz: faisca }, { id: 'cedro', nome: 'Cedro', faz: cedro }, { id: 'nevena', nome: 'Nevena', faz: nevena }, { id: 'tuco', nome: 'Tuco', faz: tuco }];

// Rosto vivo. humor: calmo, bravo, dor, medo, feliz, sono. mira = [x, y] de -1 a 1.
const HUMOR = { calmo: [-.82, 1.32, 0, 0], bravo: [-.45, 1.1, -.028, .42], dor: [.9, .1, .0, -.35], medo: [-1.25, 1.5, .035, -.3], feliz: [-.8, .78, .022, -.12], sono: [.35, 1.2, -.01, -.1] };
export function rosto(h, dt, t, humor = 'calmo', mx = 0, my = 0) {
  const a = h.rosto ??= { c: -.95, b: .75, s: 0, r: 0, x: 0, y: 0, prox: 1.5, pisca: 9 }, H = HUMOR[humor], k = 1 - Math.exp(-dt * 18);
  a.c += (H[0] - a.c) * k; a.b += (H[1] - a.b) * k; a.s += (H[2] - a.s) * k; a.r += (H[3] - a.r) * k; a.x += (mx - a.x) * k * .7; a.y += (my - a.y) * k * .7; a.pisca += dt; if ((a.prox -= dt) < 0) { a.pisca = 0; a.prox = Math.random() < .2 ? .22 : 1.6 + Math.random() * 3; }
  const p = a.pisca < .16 ? sin(a.pisca / .16 * PI) : 0;
  for (const o of h.olhos) { o.cima.rotation.x = a.c + (1.05 - a.c) * p; o.baixo.rotation.x = a.b + (.25 - a.b) * p; o.ir.rotation.set(-a.y * .42, a.x * .5, 0); o.luz.visible = o.cima.rotation.x < .1; o.so.position.y = o.sy + a.s * .35 - p * .003; o.so.rotation.z = o.s * a.r; }
  if (h.boca) { const fe = humor === 'feliz', ab = humor === 'medo' || humor === 'dor'; h.boca.ab.visible = ab; h.boca.ri.visible = fe; h.boca.sor.visible = !ab && !fe; }
}
export function luzinhas(t) { const f = (m, v) => m.color.setScalar(.3 + 2.6 * v); const v = Math.max(0, Math.min(1, .5 + sin(t * 4) * 2)); f(LISO.luzA, v); f(LISO.luzB, 1 - v); }
