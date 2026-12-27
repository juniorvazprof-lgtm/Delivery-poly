// O que a camera do drone ve de si mesmo: ponta da carga, fios em espiral, helices e as bombas penduradas.
// Tudo nasce ja no espaco da camera e sai na frente da cena com um truque de profundidade: nada atravessa o chao e nao ha segunda passada.
// O alfa zero avisa a tela para nao borrar estes pontos com a velocidade.
import * as T from '../vendor/three.js';
import { G } from './noite.js';
import { SOL } from './mundo.js';
const un = { uTerm: G.uTerm, uNoite: G.uNoite, uFogoI: G.uFogoI, uNub: G.uNub, luz: { value: new T.Vector3() }, cima: { value: new T.Vector3() }, treme: { value: new T.Vector3() } };
const mat = new T.ShaderMaterial({ uniforms: un, side: T.DoubleSide, vertexShader: `attribute vec4 cor; varying vec3 n, p; varying vec4 c; uniform vec3 treme;
  void main(){ vec4 m = modelMatrix*vec4(position,1.); m.xyz += treme; n = mat3(modelMatrix)*normal; p = m.xyz; c = cor; gl_Position = projectionMatrix*m; float w = -m.z; gl_Position.z = -.98*w + .02*(w*1.0135-.0403); }`,
  fragmentShader: `varying vec3 n, p; varying vec4 c; uniform vec3 luz, cima; uniform float uTerm, uNoite, uFogoI, uNub;
  void main(){ vec3 N = normalize(n); if (!gl_FrontFacing) N = -N; vec3 e = normalize(-p); float d = max(dot(N,luz),0.)*(1.-.8*uNub), s = pow(max(dot(N,normalize(luz+e)),0.),40.)*c.a*(1.-.8*uNub), b = pow(1.-max(dot(N,e),0.),3.)*c.a;
  vec3 dia = c.rgb*(vec3(1.25,.96,.70)*d*1.05 + mix(vec3(.10,.09,.06),vec3(.27,.30,.36),dot(N,cima)*.5+.5)) + vec3(1.2,1.05,.85)*s*.55 + vec3(.5,.56,.65)*b*.10, noi = c.rgb*(vec3(.045,.06,.09)*d + vec3(.014,.018,.026)) + vec3(.05,.06,.08)*s;
  gl_FragColor = vec4(uTerm > .5 ? vec3(.30+.10*N.y+.08*c.a) : mix(dia,noi,uNoite), 0.); }` });
// ---------- malha: tubos e pecas torneadas numa geometria so ----------
class Malha {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  tubo(pts, raios, cor, l = 8, br = .4) {   // raios e cor podem mudar ao longo do caminho
    const t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), v = new T.Vector3(), i0 = this.P.length / 3, n = pts.length;
    for (let i = 0; i < n; i++) { t.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); if (!i) a.set(0, 1, 0).addScaledVector(t, -t.y); a.addScaledVector(t, -a.dot(t)); if (a.lengthSq() < 1e-6) a.set(1, 0, 0).addScaledVector(t, -t.x); a.normalize(); b.crossVectors(t, a); const r = raios.length ? raios[i] : raios, q = Array.isArray(cor[0]) ? cor[i] : cor, inc = raios.length ? (raios[Math.max(0, i - 1)] - raios[Math.min(n - 1, i + 1)]) / Math.max(1e-5, pts[Math.min(n - 1, i + 1)].distanceTo(pts[Math.max(0, i - 1)])) : 0;
      for (let j = 0; j <= l; j++) { const g = j / l * Math.PI * 2; v.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g)); this.P.push(pts[i].x + v.x * r, pts[i].y + v.y * r, pts[i].z + v.z * r); v.addScaledVector(t, inc).normalize(); this.N.push(v.x, v.y, v.z); this.C.push(q[0], q[1], q[2], q[3] ?? br); if (i && j) { const k = i0 + i * (l + 1) + j; this.I.push(k, k - 1, k - l - 2, k, k - l - 2, k - l - 1); } } }
  }
  fim() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3)); g.setAttribute('cor', new T.Float32BufferAttribute(this.C, 4)); g.setIndex(this.I); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = -10; return m; }
}
const V3 = (x, y, z) => new T.Vector3(x, y, z), OCRE = [.50, .24, .035, .25], METAL = [.42, .42, .43, .9], OLIVA = [.085, .095, .05, .5], PRETO = [.018, .018, .02, .35], FIO = [.52, .55, .60, .8], AZUL = [.05, .12, .42, .4];
// peca torneada: perfil [avanco, raio, cor] ao longo do eixo a -> b
function torno(m, a, b, perfil, l = 18) { m.tubo(perfil.map(([u]) => V3().lerpVectors(a, b, u)), perfil.map(q => q[1]), perfil.map(q => q[2]), l); }
function bomba() { const m = new Malha(), z = u => V3(0, 0, -u); m.tubo([0, .02, .02, .11, .12, .16, .185, .20].map(z), [.0, .015, .011, .011, .023, .024, .015, .002], [PRETO, PRETO, PRETO, PRETO, OLIVA, OLIVA, OLIVA, METAL], 14); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2, c = Math.cos(g) * .03, s = Math.sin(g) * .03; m.tubo([V3(0, 0, -.01), V3(c, s, -.005), V3(c, s, -.05), V3(0, 0, -.075)], .0022, PRETO, 4); } return m.fim(); }
let grupo, chave = '', pas = [], bombas = [];
function montar(cena, tipo, ex, ey) {
  if (grupo) { cena.remove(grupo); grupo.traverse(o => o.geometry?.dispose()); } grupo = new T.Group(); pas = []; bombas = []; cena.add(grupo); const m = new Malha();
  if (tipo === 'vespa') {
    const h = ey * .30, r = Math.min(1, ex / 1.1); torno(m, V3(0, -h * .95, -.10), V3(0, -h * .68, -.50), [[0, .066 * r, OCRE], [.35, .062 * r, OCRE], [.60, .050 * r, OCRE], [.70, .042 * r, OCRE], [.705, .043 * r, METAL], [.80, .033 * r, METAL], [.92, .015 * r, METAL], [.985, .005 * r, METAL], [1, 0, METAL]], 22);
    for (const s of [-1, 1]) { const A = V3(s * ex * .36, -ey * .115, -.32), B = V3(s * Math.min(.20, ex * .16), -ey * .115, -.92), d = V3().subVectors(B, A).normalize(), a = V3(0, 1, 0).addScaledVector(d, -d.y).normalize(), b = V3().crossVectors(d, a); m.tubo([A, B], [.0022, .0016], FIO, 5); const P = []; for (let i = 0; i <= 84; i++) { const g = i / 84 * Math.PI * 2 * 3.5, r = .030 * Math.min(1, i / 8, (84 - i) / 8); P.push(V3().copy(A).addScaledVector(d, .01 + i / 84 * .19).addScaledVector(a, Math.cos(g) * r).addScaledVector(b, Math.sin(g) * r)); } m.tubo(P, .0042, FIO, 6); }
  } else if (tipo === 'falcao') {
    for (const s of [-1, 1]) m.tubo([V3(s * .035, -ey * .42, -.36), V3(s * .035, -ey * .30, -.50), V3(s * .012, -ey * .185, -.60), V3(-s * .02, -ey * .16, -.62)], [.0035, .003, .0025, .0018], [AZUL, PRETO, PRETO, PRETO], 6);
  }
  if (tipo !== 'vespa') for (const s of [-1, 1]) m.tubo([V3(s * ex * .60, ey * .17, -.42), V3(s * ex * .385, ey * .085, -.50), V3(s * ex * .375, ey * .08, -.505), V3(s * ex * .372, ey * .079, -.507)], [.011, .011, .009, 0], PRETO, 10);
  if (m.P.length) grupo.add(m.fim());
  // pontas das helices entrando pelos lados, bem no alto
  for (const s of [-1, 1]) { const h = new Malha(); for (const k of [-1, 1]) h.tubo([V3(0, 0, 0), V3(k * .05, .001, .010), V3(k * .12, .002, .006), V3(k * .155, .002, 0)], [.004, .010, .008, .001], PRETO, 6); const o = h.fim(); o.scale.y = .22; o.position.set(s * (ex * .34 + .10), ey * .335 * (tipo === 'vespa' ? .55 : .30), -.34); o.userData.s = s; grupo.add(o); pas.push(o); }
  if (tipo === 'gaviao') for (let i = 0; i < 4; i++) { const b = bomba(), x = (i % 2 ? 1 : -1) * (i < 2 ? .04 : .115) * Math.min(1, ex / .9); b.position.set(x, -ey * .31, -.36); b.rotation.set(.95, 0, 0); grupo.add(b); bombas.push(b); }
}
const Q = new T.Quaternion();
export function atualizar(cena, cam, dr, tipo, baixo, visivel, t) {
  const ey = Math.tan(cam.fov / 114.59), ex = ey * cam.aspect, k = tipo + ex.toFixed(2) + ey.toFixed(2); if (visivel && k !== chave) { chave = k; montar(cena, tipo, ex, ey); } if (!grupo) return; grupo.visible = visivel; if (!visivel) return;
  Q.copy(cam.quaternion).invert(); un.luz.value.copy(SOL).applyQuaternion(Q); un.cima.value.set(0, 1, 0).applyQuaternion(Q); const f = dr.empuxo * .000022, r = () => (Math.random() - .5) * f; un.treme.value.set(r() - dr.w.z * .0006, r() - dr.w.x * .0008, 0);
  for (const o of pas) { o.visible = !baixo; o.rotation.y = dr.pousado ? .5 * o.userData.s : t * 71 * o.userData.s; } bombas.forEach((b, i) => { b.visible = baixo && i < dr.bombas; });
}
