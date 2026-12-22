// Tudo o que aparece: cenário, personagens, efeitos e câmera.
import * as T from 'three';
import { Forma, boneco, MAT, pecas } from './modelos.js';
import { posPl, CAI, VOLTA, alturaPrensa, espinhoFora, penduloX, rolaS, ventoAgora, FICHAS, CHEFES, CFG } from './sim.js';

const { sin, cos, PI, min, max, abs, hypot, floor } = Math;
const lerp = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => max(a, min(b, v)), suave = v => v * v * (3 - 2 * v);
const VIVO = '#d8263a', CREME = '#fff4ea', OURO = '#f2b62c', VERDE = '#2f9e4f';

export const TEMAS = {
  vila: { ceu: ['#101b4d', '#3d4f9f', '#f0a07c'], nevoa: '#8f86b8', hemi: ['#bccbff', '#8a5a6a', 2.1], sol: ['#ffd9b0', 2.5], topo: '#eef1ff', topo2: '#dfe5fb', borda: '#ffffff', corpo: ['#8d5a48', '#74463c', '#5d3a38'], pedra: '#584f78', nuvem: '#c9c2ea', estrelas: 1, aurora: 0, neve: 1, luz: '#ffc56b' },
  fabrica: { ceu: ['#2a0f2c', '#7c2638', '#f0914c'], nevoa: '#a34c48', hemi: ['#ffd9c2', '#7a2f3a', 2.1], sol: ['#ffe0a8', 2.5], topo: '#e9c193', topo2: '#d9a974', borda: OURO, corpo: ['#b32a38', '#8c1f30', '#5f1a2c'], pedra: '#5a2038', nuvem: '#e58a68', estrelas: 0, aurora: 0, neve: 0, luz: '#ffd257' },
  floresta: { ceu: ['#041a35', '#0d5468', '#8fe0cf'], nevoa: '#4d99a5', hemi: ['#c3f3ff', '#365a86', 2.1], sol: ['#dff6ff', 2.3], topo: '#eaf8ff', topo2: '#d2ecf8', borda: '#ffffff', corpo: ['#4a78a8', '#3a6192', '#2c4a78'], pedra: '#2a4470', nuvem: '#a6dde0', estrelas: 1, aurora: 1, neve: 1.4, luz: '#8dfff0' },
  castelo: { ceu: ['#12061f', '#4b1545', '#e0463f'], nevoa: '#6d2247', hemi: ['#e6b8f2', '#6a1f36', 2], sol: ['#ffc0a0', 2.4], topo: '#cdbfe0', topo2: '#b8a6d2', borda: '#f3eaff', corpo: ['#54406f', '#42305a', '#2f2146'], pedra: '#2b1c40', nuvem: '#9a3a58', estrelas: 1, aurora: 0, neve: .7, luz: '#ff7a3c' },
};
let sem = 7; const rnd = () => (sem = sem * 48271 % 2147483647) / 2147483647;

// ---------- ilhas ----------
function ilha(pl, i, M, tema, id) {
  const f = new Forma(), { w, l } = pl, fino = pl.mv || pl.pisca || pl.cai, H = fino ? .7 : 1.3;
  const topo = pl.gelo ? '#9fe6fb' : pl.cai ? '#ffb45e' : tema.topo;
  f.caixa(tema.corpo[0], 0, -.22 - H * .3, 0, w - .08, H * .6, l - .08);
  f.caixa(tema.corpo[1], 0, -.2 - H * .75, 0, w - .5, H * .5, l - .5);
  f.caixa(topo, 0, -.12, 0, w + .06, .24, l + .06, { v: 0 });
  const larg = pl.gelo ? '#e9fcff' : pl.cai ? '#fff0c9' : tema.borda; // friso claro: a beirada precisa ser lida de longe
  for (const s of [-1, 1]) { f.caixa(larg, 0, .012, s * (l / 2 - .06), w + .1, .06, .17, { v: 0 }); f.caixa(larg, s * (w / 2 - .06), .012, 0, .17, .06, l + .1, { v: 0 }); }
  if (pl.gelo) for (let k = 0; k < w * l / 5; k++) f.caixa('#d9f8ff', (rnd() - .5) * (w - 1.4), .006, (rnd() - .5) * (l - 1.6), .09, .014, .5 + rnd() * .9, { ry: -.6, v: 0 });
  else if (pl.cai) { for (const s of [-1, 1]) { let x = s * .3, z = -l / 2; for (let k = 0; k < 5; k++) { f.caixa('#8f4a20', x, .008, z + l / 10, .08, .02, l / 4.4, { ry: (k % 2 ? .5 : -.5) * s, v: 0 }); z += l / 5; x += (k % 2 ? -.18 : .18) * s; } } }
  else if (id === 'fabrica') { for (let x = -w / 2 + .5; x < w / 2; x += 1) f.caixa(tema.topo2, x, .004, 0, .05, .012, l - .3, { v: 0 }); for (const s of [-1, 1]) for (let x = -w / 2 + .5; x <= w / 2; x += 1) f.caixa(OURO, x, -.5, s * (l / 2 - .02), .16, .16, .08); }
  else if (id === 'castelo') { for (let x = -w / 2 + .9; x < w / 2 - .3; x += 1.5) for (let z = -l / 2 + .9; z < l / 2 - .3; z += 1.5) if (rnd() < .6) f.caixa(tema.topo2, x, .004, z, 1.25, .012, 1.25, { v: 0 }); }
  else for (let k = 0; k < w * l / 7; k++) f.cone(tema.topo2, (rnd() - .5) * (w - 1.2), .012, (rnd() - .5) * (l - 1.2), .3 + rnd() * .4, .1, .05, 6, { ex: 1.4, v: 0 });
  // pingentes na frente e base de rocha
  if (id !== 'fabrica') for (const s of [-1, 1]) for (let x = -w / 2 + .3; x < w / 2; x += .55 + rnd() * .4) { const h = .25 + rnd() * .45; f.cone(pl.cai ? '#ffd9a0' : pl.gelo ? '#d9f8ff' : tema.borda, x, -.2 - h / 2, s * (l / 2), .02, .13, h, 4, { v: 0 }); }
  if (!fino) for (let k = 0; k < 4 + w / 3; k++) { const r = .8 + rnd() * min(w, l) * .22, h = 1.2 + rnd() * 2.4; f.cone(rnd() < .5 ? tema.pedra : tema.corpo[2], (rnd() - .5) * (w - r * 1.6), -1.3 - h / 2, (rnd() - .5) * (l - r * 1.6), r * .3, r, h, 6); }
  else if (pl.mv) { f.cone(OURO, 0, -.95, 0, .3, .5, .4, 8); f.cone('#fff1a8', 0, -1.2, 0, .1, .28, .2, 8, { b: 1 }); }
  if (pl.pisca) { const c = pl.pisca[1] ? '#3fe07f' : '#ff4a5c'; for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { f.bola(c, k * w / 3, -.05, s * (w / 2 + .06), .13, { sub: 0, b: 1 }); f.bola(c, s * (w / 2 + .06), -.05, k * w / 3, .13, { sub: 0, b: 1 }); } }
  if (pl.esteira) { f.caixa('#3a2a3a', 0, .02, 0, w - .5, .05, l - .3, { v: 0 }); for (const s of [-1, 1]) f.caixa('#7a6a78', s * (w / 2 - .2), .06, 0, .22, .16, l - .1); }
  for (const h of M.per) if (h.pl === i) {
    const x = h.x - pl.x, z = -(h.s - pl.s);
    if (h.t === 'esp') f.caixa('#c23350', x, .02, z, h.w, .06, h.l, { v: 0 });
    if (h.t === 'prensa') { for (let k = 0; k < h.w * 2; k++) f.caixa(k % 2 ? OURO : '#3a2030', x - h.w / 2 + .25 + k * .5, .02, z, .5, .05, h.l, { v: 0 }); }
    if (h.t === 'barra') f.cone(OURO, x, .12, z, .55, .45, .24, 8);
  }
  for (const e of M.estal) if (e.pl === i) { f.cone(tema.pedra, e.x - pl.x, 6.1, -(e.s - pl.s), .5, .9, .7, 6); f.cone('#e9fcff', e.x - pl.x, 6.5, -(e.s - pl.s), .92, .5, .2, 6); }
  for (const m of pl.mola || []) f.cone('#a01c30', m[0], .06, -m[1], .95, .95, .12, 12, { v: 0 });
  for (const d of M.deco) if (d.pl === i) f.modelo(d.m, d.x, d.y, -d.s, d.e, d.r);
  return f.malha();
}

// ---------- fundo ----------
function fundo(M, tema, id) {
  const r = new T.Group(), S = M.fimS + 60; sem = 99;
  for (let s0 = -20; s0 < S; s0 += 40) {
    const f = new Forma();
    for (let k = 0; k < 9; k++) {
      const lado = k % 2 ? 1 : -1, x = lado * (15 + rnd() * 24), z = -(s0 + rnd() * 40), y = -9 + rnd() * 13 + abs(x) * .12, R = 2.6 + rnd() * 3.6;
      if (id === 'fabrica') {
        const q = rnd();
        if (q < .4) { engrenagem(f, x, y + 3, z, R, rnd() < .5 ? '#c98a2c' : '#8c4a38'); }
        else { let h = y - 6; for (let j = 0; j < 4; j++) { const t = R * (1.5 - j * .25), c = [VIVO, VERDE, '#3b6fc4', '#e9c193'][floor(rnd() * 4)]; f.caixa(c, x + rnd(), h + t / 2, z + rnd(), t, t, t, { ry: rnd() }); f.caixa(OURO, x + .4, h + t + .05, z + .4, t * .25, .12, t * 1.02, { ry: 0 }); h += t; } }
        continue;
      }
      f.cone(tema.corpo[1], x, y - 3.4, z, R * .25, R, 6.8, 7).cone(tema.topo, x, y + .15, z, R * 1.06, R * .92, .5, 7);
      const q = rnd();
      if (id === 'castelo') { if (q < .55) torre(f, x, y + .3, z, 1 + rnd() * .8, tema); else f.modelo('pinheiro', x, y + .3, z, 1 + rnd() * .6, rnd() * 6); }
      else if (id === 'vila' && q < .42) f.modelo(q < .3 ? 'casa' : q < .36 ? 'capela' : 'serraria', x, y + .35, z, .95, -lado * .9);
      else for (let j = 0; j < 3; j++) f.modelo('pinheiro', x + (rnd() - .5) * R, y + .3, z + (rnd() - .5) * R, .8 + rnd() * .9, rnd() * 6);
    }
    for (let k = 0; k < 11; k++) { const x = (rnd() - .5) * 90, z = -(s0 + rnd() * 40), y = -13 - rnd() * 4; for (let j = -1; j <= 1; j++) f.bola(tema.nuvem, x + j * 3, y, z, j ? 3 : 4.2, { ex: 1.5, ey: .55, v: .03 }); }
    const m = f.malha({ sombra: false, recebe: false }); r.add(m);
  }
  if (id === 'castelo') { const f = new Forma(); for (const [x, e] of [[0, 3.4], [-9, 2.4], [9, 2.4], [-17, 1.8], [17, 1.8]]) torre(f, x, -2, -(M.fimS + 26 + abs(x) * .3), e, tema); f.caixa(tema.corpo[1], 0, 2, -(M.fimS + 28), 34, 12, 3); r.add(f.malha({ sombra: false })); }
  return r;
}
function torre(f, x, y, z, e, t) { f.cone(t.corpo[0], x, y + 3 * e, z, 1.5 * e, 1.2 * e, 6 * e, 8).cone(t.corpo[2], x, y + 6.2 * e, z, 1.3 * e, 1.6 * e, .7 * e, 8).cone('#8c1f3a', x, y + 8 * e, z, 1.7 * e, .02, 3 * e, 8).cone(t.borda, x, y + 6.65 * e, z, 1.75 * e, 1.5 * e, .25 * e, 8); for (const h of [2.6, 4.4]) f.caixa('#ff9a3c', x, y + h * e, z + 1.32 * e, .4 * e, .7 * e, .2 * e, { b: 1 }); }
function engrenagem(f, x, y, z, R, c) { f.cone(c, x, y, z, R, R, .9, 14, { rx: PI / 2 }).cone('#5a2436', x, y, z + .1, R * .62, R * .62, .92, 14, { rx: PI / 2 }).cone(OURO, x, y, z + .2, R * .25, R * .25, .95, 8, { rx: PI / 2 }); for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; f.caixa(c, x + sin(a) * R * 1.08, y + cos(a) * R * 1.08, z, R * .3, R * .34, .88, { rz: -a }); if (k % 2) f.caixa(c, x + sin(a) * R * .42, y + cos(a) * R * .42, z + .12, R * .16, R * .5, .9, { rz: -a }); } }

function ceu(tema) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(tema.ceu[0]) }, b: { value: new T.Color(tema.ceu[1]) }, c: { value: new T.Color(tema.ceu[2]) }, n: { value: new T.Color(tema.nevoa) }, t: { value: 0 }, e: { value: tema.estrelas }, au: { value: tema.aurora } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b,c,n;uniform float t,e,au;varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){vec3 v=normalize(d);float y=v.y;vec3 k=mix(c,b,smoothstep(0.,.3,y));k=mix(k,a,smoothstep(.25,.8,y));k=mix(n,k,smoothstep(-.16,.07,y));
      vec2 g=vec2(atan(v.x,v.z)*28.,y*34.),i=floor(g);float r=h(i);vec2 q=fract(g)-.5;k+=e*step(.86,r)*smoothstep(.12,.0,length(q))*(.5+.5*sin(t*2.+r*60.))*smoothstep(.12,.4,y);
      if(au>0.){float x=atan(v.x,-v.z);for(int j=0;j<3;j++){float f=float(j);float w=.33+.1*f+.06*sin(x*3.+t*.3+f*2.)+.03*sin(x*9.-t*.5);float s=smoothstep(.0,.02,y-w)*smoothstep(.3,.0,y-w);k+=mix(vec3(.1,.95,.6),vec3(.55,.3,.95),clamp((y-w)*4.,0.,1.))*s*(.32+.18*sin(x*40.+t+f));}}
      gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }`,
  });
  const s = new T.Mesh(new T.SphereGeometry(150, 24, 16), m); s.renderOrder = -5; s.frustumCulled = false; return s;
}

const texHalo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();

export function criaCena(canvas) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  let dpr = min(devicePixelRatio || 1, 1.75); R.setPixelRatio(dpr);
  const cam = new T.PerspectiveCamera(52, 1, .2, 240);
  let W = 0, HH = 0;
  const ajusta = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (w === W && h === HH) return; W = w; HH = h; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 66 : 52; cam.updateProjectionMatrix(); };

  let G = null; // cena da fase atual
  const pipo = boneco('duende'), doce = boneco('doce');
  pipo.partes.braco_d.add(doce); doce.position.set(-.09, -.26, .03); doce.scale.setScalar(.95);
  const giraPipo = new T.Group(), corpoPipo = new T.Group(); giraPipo.add(corpoPipo); corpoPipo.add(pipo); pipo.position.y = -.7; corpoPipo.position.y = .7;
  const mAdd = (cor, o = .5) => new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide });
  const arco = new T.Mesh(new T.RingGeometry(1, 1.95, 22, 1, 0, 2.6), mAdd('#fff0d8', .7)); arco.rotation.x = -PI / 2;
  const sombra = new T.Mesh(new T.CircleGeometry(.42, 18), mAdd('#1a1030', .42)); sombra.rotation.x = -PI / 2;
  const chama = new T.Mesh(new T.RingGeometry(.82, 1, 40), mAdd('#ffffff', .8)); chama.rotation.x = -PI / 2;
  const geoDoce = (() => { const f = new Forma(); f.bola('#ffffff', 0, 0, 0, .19, { v: 0 }); for (const s of [-1, 1]) f.cone('#ffffff', s * .27, 0, 0, .15, .03, .17, 5, { rz: s * PI / 2, v: 0 }); f.cone('#ffe9c9', 0, 0, 0, .2, .2, .07, 8, { v: 0 }); return f.geo(); })();
  const geoCubo = new T.IcosahedronGeometry(.5, 0), MAXP = 160, part = Array.from({ length: MAXP }, () => ({ v: 0 })); let ip = 0;
  const pcs = new T.InstancedMesh(geoCubo, new T.MeshBasicMaterial(), MAXP); pcs.frustumCulled = false;
  const nBola = 40, bolas = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 1), new T.MeshLambertMaterial({ flatShading: true, emissive: '#556' }), nBola); bolas.frustumCulled = false;
  const _o = new T.Object3D(), _c = new T.Color();
  const PAPEL = ['#ff4a5c', '#3fce72', '#ffc53a', '#5ab4ff', '#ff8ad4'];

  function particulas(x, y, s, n, cor, { v = 3.5, up = 3, t = .5, g = 12, tam = .16 } = {}) {
    for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, q = v * (.4 + Math.random() * .6); Object.assign(part[ip++ % MAXP], { x, y, z: -s, vx: sin(a) * q, vy: up * (.5 + Math.random()), vz: cos(a) * q, v: t * (.7 + Math.random() * .6), t, g, tam, cor: Array.isArray(cor) ? cor[floor(Math.random() * cor.length)] : cor }); }
  }

  function carrega(M) {
    if (G) { G.cena.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh && o !== pcs && o !== bolas) o.dispose(); }); G.sol.shadow.dispose(); /* o que ainda for usado volta sozinho para a placa */ }
    const tema = TEMAS[M.id], cena = new T.Scene(); sem = 7;
    cena.fog = new T.Fog(tema.nevoa, 24, 88);
    const hemi = new T.HemisphereLight(...tema.hemi), sol = new T.DirectionalLight(tema.sol[0], tema.sol[1]);
    sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 }); sol.shadow.bias = -.002; sol.shadow.intensity = .55;
    const cc = ceu(tema); cena.add(hemi, sol, sol.target, cc);
    const g = { M, tema, cena, sol, ceu: cc, pls: [], mov: [], tick: [], doces: null, pres: [], choc: [], ini: new Map(), halos: [] };
    M.pl.forEach((pl, i) => { const m = ilha(pl, i, M, tema, M.id); cena.add(m); g.pls.push(m); m.position.set(pl.x, pl.y, -pl.s); });
    const fu = fundo(M, tema, M.id); cena.add(fu); g.fundo = fu;
    const halo = (x, y, s, cor, e = 2.2) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: texHalo, color: cor, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, fog: true })); sp.position.set(x, y, -s); sp.scale.setScalar(e); cena.add(sp); g.halos.push(sp); return sp; };
    for (const d of M.deco) { const p = M.pl[d.pl]; if (d.m === 'lampiao') halo(p.x + d.x + .73 * cos(d.r) * d.e, p.y + 1.95 * d.e, p.s + d.s, tema.luz, 2.8); if (d.m === 'fogueira') halo(p.x + d.x, p.y + .7, p.s + d.s, '#ff8a3c', 3.4); }
    // lampiões de salvamento apagados/acesos: um farol que acende
    M.pl.forEach((pl, i) => { if (pl.cp) { const h = halo(pl.x - pl.w / 2 + 1.23, pl.y + 1.95, pl.s - pl.l / 2 + .9, '#7dffb0', 0); g.tick.push((st, dt) => { const q = st.cp >= i ? 4.5 : 0; h.scale.setScalar(lerp(h.scale.x, q, min(1, dt * 5)) + .001); }); } });

    // perigos
    for (const h of M.per) {
      const n = new T.Group(); n.position.set(h.x, h.y, -h.s); cena.add(n);
      if (h.t === 'pend' || h.t === 'prensa') { // armação alta: some depois que Pipo passa, para não tampar a câmera
        const f = new Forma(), pl = M.pl[h.pl], dx = pl.x - h.x;
        if (h.t === 'pend') { for (const s of [-1, 1]) f.caixa(tema.corpo[2], dx + s * (pl.w / 2 - .1), 3, 0, .3, 6, .3); f.caixa(tema.corpo[1], dx, 6.05, 0, pl.w + .3, .3, .4); }
        else { for (const s of [-1, 1]) f.caixa('#7a6a78', s * (h.w / 2 + .12), 2.2, 0, .2, 4.4, .3); f.caixa('#7a6a78', 0, 4.5, 0, h.w + .5, .3, .5); }
        n.add(f.malha()); g.tick.push((st, dt, p) => { n.visible = h.s > p.s - (h.l || 1) / 2 - (h.t === 'pend' ? 1.3 : .35) && h.s < p.s + 60; });
      }
      if (h.t === 'barra') { const f = new Forma(); f.cone(OURO, 0, .45, 0, .42, .3, .7, 8); for (let k = 0; k < h.n; k++) { const a = k * 2 * PI / h.n; for (let j = 0; j < 9; j++) { const q = .4 + (h.r - .4) * (j + .5) / 9; f.caixa(j % 2 ? CREME : VIVO, sin(a) * q, .42, -cos(a) * q, .34, .34, (h.r - .4) / 9 + .01, { ry: -a, v: 0 }); } } n.add(f.malha()); g.tick.push(st => { n.rotation.y = -st.t * h.v; }); }
      else if (h.t === 'pend') { const b = boneco('bola'), f = new Forma(); f.cone('#d9d2e6', 0, -2.3, 0, .05, .05, 4.4, 5); const q = new T.Group(); q.position.y = 5.95; b.scale.setScalar(4.6); b.position.y = -5; q.add(f.malha(), b); n.add(q); g.tick.push(st => { q.rotation.z = Math.asin(lim(penduloX(h, st.t) / 5, -1, 1)); }); }
      else if (h.t === 'esp') { const f = new Forma(); const nx = max(1, Math.round(h.w / .62)), nz = max(1, Math.round(h.l / .6)); for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const x = -h.w / 2 + (a + .5) * h.w / nx, z = -h.l / 2 + (b + .5) * h.l / nz; f.cone((a + b) % 2 ? '#e8fbff' : '#a9e4fb', x, .36, z, .24, .01, .74, 5, { giro: a }); } const m = f.malha(); n.add(m); if (h.per) g.tick.push((st, dt) => { const v = espinhoFora(h, st.t), pr = espinhoFora(h, st.t + .35); m.position.y = lerp(m.position.y, v ? 0 : pr ? -.5 : -.85, min(1, dt * 22)); }); }
      else if (h.t === 'prensa') { const f = new Forma(); f.caixa('#c42a3c', 0, .55, 0, h.w - .1, 1.1, h.l - .1).caixa(OURO, 0, .1, 0, h.w + .02, .2, h.l + .02).caixa(OURO, 0, 1.05, 0, h.w + .02, .14, h.l + .02).cone('#d9d2e6', 0, 2.4, 0, .2, .2, 2.7, 7).caixa(CREME, 0, .6, h.l / 2 - .04, .8, .5, .06); const m = f.malha(); n.add(m); let era = 1; const mt = MAT.base.clone(); mt.transparent = true; n.traverse(o => { if (o.isMesh) o.material = mt; }); g.tick.push((st, dt, p) => { const v = p.s > h.s - h.l / 2 - .5; mt.opacity = lerp(mt.opacity, v ? .25 : 1, min(1, dt * 12)); mt.depthWrite = !v; }); g.tick.push((st, dt, p) => { const a = alturaPrensa(h, st.t); m.position.y = a * 3.2 + .05 + (a === 1 && (st.t / h.per + h.f) % 1 > .38 ? sin(st.t * 60) * .04 : 0); if (a === 0 && era > 0 && abs(h.s - p.s) < 14) { particulas(h.x, h.y + .2, h.s, 5, tema.topo, { v: 4, up: 1.5 }); api.som?.('prensa'); } era = a; }); }
      else if (h.t === 'rola') { const f = new Forma(); f.bola('#f4f7ff', 0, 0, 0, .95, { sub: 1, v: .14 }); for (const [a, b, c] of [[.8, .3, .3], [-.5, .7, .3], [0, -.6, .7], [.2, .3, -.85]]) f.bola('#c3cdf0', a, b, c, .22, { sub: 0 }); const m = f.malha(); n.add(m); g.tick.push(st => { const s = rolaS(h, st.t); m.position.set(0, .92, -s); m.rotation.x = -s / .95; const q = min(1, (h.l / 2 - s) * 1.2, (s + h.l / 2) * 1.6); m.scale.setScalar(max(.01, q)); }); }
    }
    M.estal.forEach((h, i) => { const f = new Forma(); f.cone('#bff0ff', 0, -.55, 0, .01, .42, 1.5, 5).cone('#eafcff', 0, .1, 0, .3, .46, .3, 5); const m = f.malha(); m.position.set(h.x, h.y + 5.8, -h.s); cena.add(m); const av = new T.Mesh(new T.CircleGeometry(.75, 20), mAdd('#ff3a50', 0)); av.rotation.x = -PI / 2; av.position.set(h.x, h.y + .06, -h.s); cena.add(av); let era = 0; g.tick.push(st => { const q = st.t - st.est[i]; let y = 5.8, e = 1; if (q < .6) m.position.x = h.x + sin(q * 70) * .07; else m.position.x = h.x; if (q > .6 && q < 4) { y = max(.6, 5.8 - 26 * (q - .6) ** 2); if (y <= .6) { e = 0; if (era) { particulas(h.x, h.y + .4, h.s, 10, ['#bff0ff', '#ffffff']); api.som?.('quebra'); } } } else if (q >= 4) e = min(1, (q - 4) * 3 + .01); era = e > .5; m.scale.setScalar(e || .001); m.position.y = h.y + y; av.material.opacity = q < 1.05 ? .45 : .16 * e; }); });

    // esteiras, vento e molas
    M.pl.forEach((pl, i) => {
      if (pl.esteira) { const [vx, vs] = pl.esteira, L = vx ? pl.w - .9 : pl.l - .6, n = floor(L / 1.1), f = new Forma(); for (const s of [-1, 1]) f.caixa('#ffd257', s * .3, 0, 0, .78, .03, .2, { ry: s * .7, b: 1, v: 0 }); const ge = f.geo(1), im = new T.InstancedMesh(ge, MAT.brilho, n * (vx ? 3 : 2)); im.frustumCulled = false; cena.add(im); const col = vx ? 3 : 2; g.tick.push((st, dt, p) => { im.visible = abs(pl.s - p.s) < 45; if (!im.visible) return; const v = vx || vs; for (let k = 0; k < n; k++) for (let c = 0; c < col; c++) { const q = ((k + st.t * abs(v) / 1.1) % n) / n, u = (q - .5) * L * Math.sign(v), z = (c - (col - 1) / 2) * (vx ? pl.l / 3 : pl.w / 2.6); if (vx) _o.position.set(pl.x + u, pl.y + .06, -(pl.s + z)); else _o.position.set(pl.x + z, pl.y + .06, -(pl.s + u)); _o.rotation.set(0, vx ? (vx > 0 ? -PI / 2 : PI / 2) : vs > 0 ? 0 : PI, 0); _o.scale.setScalar(max(.01, min(1, q * 8, (1 - q) * 8) * .8)); _o.updateMatrix(); im.setMatrixAt(k * col + c, _o.matrix); } im.instanceMatrix.needsUpdate = true; }); }
      if (pl.vento) { const n = 16, im = new T.InstancedMesh(new T.BoxGeometry(1.6, .035, .035), mAdd('#ffffff', .6), n); im.frustumCulled = false; cena.add(im); g.tick.push((st, dt, p) => { const v = ventoAgora(pl, st.t), q = abs(v / pl.vento[0]); im.visible = q > .03 && abs(pl.s - p.s) < 30; for (let k = 0; k < n; k++) { const u = ((k * .37 + st.t * 1.5) % 1 - .5) * 13 * Math.sign(pl.vento[0]); _o.position.set(pl.x + u, pl.y + .4 + (k * .61 % 1) * 2.4, -(pl.s + ((k * .27 % 1) - .5) * pl.l)); _o.rotation.set(0, 0, 0); _o.scale.set(q + .01, q + .01, 1); _o.updateMatrix(); im.setMatrixAt(k, _o.matrix); } im.instanceMatrix.needsUpdate = true; }); }
      for (const m of pl.mola || []) { const f = new Forma(); for (let k = 0; k < 4; k++) f.cone(k % 2 ? '#d9d2e6' : '#a79fbb', 0, .16 + k * .1, 0, .5, .5, .06, 10, { v: 0 }); f.cone(VIVO, 0, .62, 0, .92, .84, .16, 12, { v: 0 }).cone(CREME, 0, .71, 0, .5, .46, .04, 10, { v: 0 }).cone(VIVO, 0, .74, 0, .2, .18, .04, 8, { v: 0 }); const q = f.malha(); q.position.set(pl.x + m[0], pl.y + .06, -(pl.s + m[1])); cena.add(q); const o = { q, x: pl.x + m[0], s: pl.s + m[1], t: 9 }; g.mov.push(o); g.tick.push((st, dt) => { o.t += dt; q.scale.y = o.t < .6 ? 1 + sin(o.t * 26) * .55 * (1 - o.t / .6) : 1; }); }
    });
    for (const t of M.tir) { const f = new Forma(), [ax, ay, as] = t.a, [bx, by, bs] = t.b, n = 26; const pt = k => [ax + (bx - ax) * k, ay + (by - ay) * k - sin(k * PI) * .5, -(as + (bs - as) * k)]; for (let k = 0; k < n; k++) { const a = pt(k / n), b = pt((k + 1) / n), d = hypot(b[0] - a[0], b[2] - a[2]); f.caixa('#3a2030', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, .05, .05, d + .05, { ry: Math.atan2(b[0] - a[0], b[2] - a[2]), rx: -Math.atan2(b[1] - a[1], d) }); if (k) f.bola(PAPEL[k % 5], a[0], a[1] - .12, a[2], .1, { sub: 0, b: 1 }); } for (const [x, y, s] of [t.a, t.b]) for (let k = 0; k < 9; k++) f.cone(k % 2 ? CREME : VIVO, x - .9, y - 3 + k * .4, -s, .11, .11, .41, 7, { v: 0 }); f.caixa(OURO, ax - .4, ay + .05, -as, 1.2, .14, .16).caixa(OURO, bx - .4, by + .05, -bs, 1.2, .14, .16); cena.add(f.malha()); const aro = new T.Mesh(new T.TorusGeometry(.42, .07, 6, 20), new T.MeshBasicMaterial({ color: '#ffe27a' })); aro.position.set(ax, ay - .5, -as); cena.add(aro); g.tick.push(st => { aro.rotation.y = st.t * 2; aro.scale.setScalar(1 + sin(st.t * 5) * .1); }); }

    // coletáveis
    g.doces = new T.InstancedMesh(geoDoce, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#3a2222' }), max(1, M.doces.length)); g.doces.frustumCulled = false; g.doces.castShadow = false; M.doces.forEach((_, i) => g.doces.setColorAt(i, _c.set(PAPEL[i % 5]))); cena.add(g.doces);
    M.pres.forEach((d, i) => { const m = boneco('presente'); m.position.set(d.x, d.y, -d.s); m.scale.setScalar(1.15); cena.add(m); const h = halo(d.x, d.y + .6, d.s, '#ffd257', 4); const f = new Forma(); f.cone('#ffe9a0', 0, 4, 0, .5, .5, 8, 10, { b: 1, v: 0 }); const feixe = new T.Mesh(f.geo(1), new T.MeshBasicMaterial({ color: '#ffd257', transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending })); feixe.position.copy(m.position); cena.add(feixe); g.pres.push({ m, h, feixe, d, i }); });
    M.choc.forEach((d, i) => { const m = boneco('chocolate'); m.scale.setScalar(1.5); m.position.set(d.x, d.y, -d.s); cena.add(m); g.choc.push({ m, d, i, h: halo(d.x, d.y, d.s, '#ff9ab0', 1.8) }); });
    if (M.caca) { const m = boneco('rei'); m.scale.setScalar(1.7); m.visible = false; cena.add(m); g.rei = m; }
    // neve
    if (tema.neve) { const n = floor(420 * tema.neve), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 40; const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new T.Vector3() }, e: { value: 1 } }, vertexShader: 'uniform float t,e;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*(2.+fract(p.x)*1.6);p.x+=sin(t*.8+p.z)*1.2;p=mod(p-c+20.,40.)-20.+c;vec4 v=modelViewMatrix*vec4(p,1.);a=smoothstep(26.,10.,-v.z)*smoothstep(1.,4.,-v.z);gl_PointSize=e*(.5+fract(position.z))*70./-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,a*smoothstep(.5,.2,d)*.85);}' }); g.neve = new T.Points(ge, m); g.neve.frustumCulled = false; cena.add(g.neve); }
    cena.add(giraPipo, arco, sombra, chama, pcs, bolas); for (const q of part) q.v = 0;
    g.ondas = Array.from({ length: 4 }, () => { const f = new T.Mesh(new T.RingGeometry(.9, 1, 56), mAdd('#ff5a4a', .85)), v = new T.Mesh(new T.CylinderGeometry(1, 1, .5, 56, 1, true), mAdd('#ffd0a0', .4)); f.rotation.x = -PI / 2; v.position.y = .25; const n = new T.Group(); n.add(f, v); cena.add(n); return n; });
    g.alvos = Array.from({ length: 10 }, () => { const n = new T.Group(), a = new T.Mesh(new T.RingGeometry(.88, 1, 32), mAdd('#ff3a50', .9)), b = new T.Mesh(new T.CircleGeometry(1, 32), mAdd('#ff3a50', .3)); a.rotation.x = b.rotation.x = -PI / 2; const m = boneco(M.id === 'castelo' ? 'presente' : 'gelo'); m.scale.setScalar(1.3); n.add(a, b, m); n.a = a; n.b = b; n.m = m; cena.add(n); return n; });
    g.linha = new T.Mesh(new T.PlaneGeometry(1, 1), mAdd('#ff3a50', .35)); g.linha.rotation.order = 'YXZ'; cena.add(g.linha);
    G = g; api.olhoY = M.pl[0].y; api.treme = 0; api.recuo = 0; primeira = true;
    R.compile(cena, cam);
  }

  let primeira = true, cx = 0, cy = 0, cz = 0, t = 0, acum = 0, qn = 0;
  const visual = { dir: 0, piscar: 0 };

  function animaPipo(p, st, dt, menu) {
    const P = pipo.partes, v = hypot(p.vx, p.vs), chao = p.g >= 0, k = min(1, v / CFG.vel), f = p.fase * 1.15;
    visual.dir += Math.atan2(sin(p.dir - visual.dir), cos(p.dir - visual.dir)) * min(1, dt * 20);
    giraPipo.position.set(p.x, p.y, -p.s); giraPipo.rotation.y = PI - visual.dir;
    let rx = 0, ry = 0, rz = 0, ey = 1;
    P.perna_d.rotation.x = P.perna_e.rotation.x = 0; P.braco_d.rotation.set(0, 0, 0); P.braco_e.rotation.set(0, 0, 0);
    doce.rotation.set(-.55, 0, .12);
    if (p.tir) { P.braco_d.rotation.x = -2.9; P.braco_e.rotation.x = -2.9; P.perna_d.rotation.x = -.5 + sin(t * 6) * .2; P.perna_e.rotation.x = -.8 - sin(t * 6) * .2; rx = -.25; doce.rotation.x = 0; }
    else if (p.mergulho) { rx = .5; P.braco_d.rotation.x = -2.7; P.braco_e.rotation.x = -2.5; P.perna_d.rotation.x = -.9; P.perna_e.rotation.x = -.9; }
    else if (!chao) { const g = min(1, (st.t - p.vira) / .5); if (p.duplo && g < 1) rx = suave(g) * PI * 2; P.perna_d.rotation.x = -.8; P.perna_e.rotation.x = .5; P.braco_d.rotation.set(-1.2, 0, -.7); P.braco_e.rotation.set(-1, 0, .9); ey = 1 + lim(p.vy, -8, 10) * .012; }
    else { const s = sin(f); P.perna_d.rotation.x = s * .95 * k; P.perna_e.rotation.x = -s * .95 * k; P.braco_d.rotation.x = -s * .7 * k - .2; P.braco_e.rotation.x = s * .8 * k; rx = .16 * k; rz = cos(f) * .05 * k; corpoPipo.position.y = .7 + abs(cos(f)) * .08 * k; const q = st.t - p.pousa; if (q < .18) ey = 1 - sin(q / .18 * PI) * .2; if (k < .1) { ey *= 1 + sin(t * 3) * .015; P.braco_e.rotation.z = .08 + sin(t * 3) * .05; } }
    if (!chao) corpoPipo.position.y = .7;
    if (p.golpe > 0) { const q = 1 - p.golpe / CFG.golpe; ry = lerp(1.1, -PI * 2 + .2, suave(q)); P.braco_d.rotation.set(-1.5, 0, -.5); doce.rotation.set(1.1, 0, 0); }
    if (st.t - p.lanca < .25) { const q = (st.t - p.lanca) / .25; P.braco_e.rotation.x = lerp(-3, -.4, q); }
    if (st.t - p.dor < .3) rx = -.5 * sin((st.t - p.dor) / .3 * PI);
    if (st.fim || st.venceu || menu) { const q = menu ? .5 + .5 * sin(t * 1.4) : 1; P.braco_e.rotation.set(-.2, 0, menu ? 2.3 + sin(t * 7) * .3 * q : 2.6); if (!menu) { P.braco_d.rotation.z = -2.6; corpoPipo.position.y = .7 + abs(sin(t * 7)) * .5; ry = 0; } }
    corpoPipo.rotation.set(rx, ry, rz); corpoPipo.scale.set(1 / Math.sqrt(ey), ey, 1 / Math.sqrt(ey));
    giraPipo.visible = p.imune <= 0 || st.fim || sin(t * 32) > -.3 || st.t - p.dor > 1.8;
    arco.visible = p.golpe > .03; if (arco.visible) { const q = 1 - p.golpe / CFG.golpe; arco.position.set(p.x, p.y + .62, -p.s); arco.rotation.z = -visual.dir + 3.4 - q * 6; arco.material.opacity = .7 * sin(q * PI); }
    let ch = -99; G.M.pl.forEach((pl, i) => { if (abs(pl.s - p.s) < pl.l / 2 + 3 && G.pls[i].visible) { const o = posPl(pl, st.t); if (abs(o.x - p.x) < pl.w / 2 + .1 && abs(o.s - p.s) < pl.l / 2 + .1 && o.y <= p.y + .15) ch = max(ch, o.y); } });
    sombra.visible = ch > -90; if (sombra.visible) { sombra.position.set(p.x, ch + .055, -p.s); sombra.scale.setScalar(max(.5, 1.05 - (p.y - ch) * .06)); }
    const q = st.t - p.pousa; chama.visible = visual.imp > 0; if (chama.visible) { visual.imp -= dt; const z = 1 - visual.imp / .35; chama.position.set(visual.ix, visual.iy + .08, -visual.is); chama.scale.setScalar(.5 + z * 3); chama.material.opacity = .8 * (1 - z); }
  }

  function animaIni(st, dt, p) {
    for (const e of st.ini) {
      let m = G.ini.get(e.k); const perto = abs(e.s - p.s) < 46, vivo = e.hp > 0 || st.t - e.morto < (CHEFES.includes(e.tipo) ? 2.6 : .45);
      if (!perto || !vivo) { if (m) m.visible = false; continue; }
      if (!m) { m = boneco(e.tipo); m.b = new T.Mesh(sombra.geometry, sombra.material); m.b.rotation.x = -PI / 2; G.cena.add(m, m.b); G.ini.set(e.k, m); }
      const f = FICHAS[e.tipo], E = f.esc || 1, P = m.partes, ch = CHEFES.includes(e.tipo), d = hypot(p.x - e.x, p.s - e.s);
      m.visible = true; const dor = e.hp > 0 && st.t - e.dor < .1; if (m.dor !== dor) { m.dor = dor; for (const q of m.malhas) q.material = dor ? MAT.dor : q.userData.mat; }
      m.position.set(e.x, e.y, -e.s); let esc = E, sy = 1, rx = 0, rz = 0; m.dir = m.dir == null ? e.dir : m.dir + Math.atan2(sin(e.dir - m.dir), cos(e.dir - m.dir)) * min(1, dt * 12);
      const mexe = m.ux == null ? 0 : min(1, hypot(e.x - m.ux, e.s - m.us) / max(dt, .001) / 2.5); m.ux = e.x; m.us = e.s; m.fa = (m.fa || 0) + dt * (4 + mexe * 9); m.an = lerp(m.an || 0, mexe, min(1, dt * 10));
      const s = sin(m.fa) * m.an;
      for (const [n, k] of [['perna_d', 1], ['perna_e', -1], ['perna_1', 1], ['perna_2', -1], ['perna_3', -1], ['perna_4', 1]]) if (P[n]) P[n].rotation.x = s * .8 * k;
      const br = (a, b, za = 0, zb = 0) => { P.braco_d?.rotation.set(a, 0, -za); P.braco_e?.rotation.set(b, 0, zb); };
      br(-s * .6, s * .6);
      if (e.tipo === 'corvo') { const w = sin(t * (e.est === 'mergulha' ? 4 : 13) + e.k) * (e.est === 'mergulha' ? .15 : .6); P.asa_d.rotation.z = -w; P.asa_e.rotation.z = w; if (e.est === 'mergulha') rx = .5; if (e.est === 'aviso') rx = -.5; }
      if (e.est === 'aviso' && !ch) { const q = sin(t * 34) * .05; rz = q; sy = .86; br(-2.4, -2.4); rx = -.15; }
      if (e.est === 'corre') { rx = .35; if (P.chave) P.chave.rotation.z = t * 20; }
      if (e.est === 'cansado' && !ch) { rz = sin(t * 9) * .1; br(.3, .3); }
      if (e.tipo === 'maldito') { const a = e.n ? .35 + .3 * sin(t * 12) : 0; P.tampa.rotation.x = -a; P.cara.visible = !!e.n; if (!e.n) { m.dir = 0; rz = sin(t * 2.2) > .96 ? sin(t * 40) * .04 : 0; } }
      if (e.tipo === 'feiticeira') { m.position.y += .12 + sin(t * 2 + e.k) * .1; if (P.cristal) P.cristal.rotation.y = t * 3; if (e.est === 'aviso') P.braco_e.rotation.x = -.8; }
      if (e.tipo === 'artilheiro' && e.est === 'aviso') { P.canhao.scale.setScalar(1.2 + sin(t * 40) * .06); } else if (P.canhao) P.canhao.scale.setScalar(1);
      if (ch) {
        if (st.chefe < 0 || st.chefe !== e.k) br(0, 0);
        else if (e.est === 'aviso') { const q = lim(1 - e.tm / .7, 0, 1); if (e.golpe === 'investida') { rx = -.18; m.position.x += sin(t * 60) * .05; if (P.cabeca) P.cabeca.rotation.x = .5; br(.8, .8); } else { br(-2.8 * q, -2.8 * q, .3, .3); sy = 1 - .12 * q; if (P.cabeca) P.cabeca.rotation.x = -.5 * q; } }
        else if (e.est === 'corre') { rx = .28; br(-1.2, -1.2); }
        else if (e.est === 'pulo') br(-2.9, -2.9, .3, .3);
        else if (e.est === 'cansado') { rx = .16 + sin(t * 5) * .03; br(.35, .35); rz = sin(t * 5) * .04; if (P.cabeca) P.cabeca.rotation.x = .35; if (Math.random() < dt * 9) particulas(e.x, e.y + f.h + .1, e.s, 1, OURO, { v: 1.6, up: 1, g: 2, t: .7, tam: .2 }); }
        else if (P.cabeca) P.cabeca.rotation.x = 0;
        if (P.lamina) P.lamina.rotation.x = 0; if (P.sino) P.sino.rotation.z = sin(t * 5) * .3;
      }
      if (e.hp <= 0) { const q = (st.t - e.morto) / (ch ? 2.4 : .42); if (ch) { rz = q * 1.4; esc *= 1 - suave(lim(q * 1.6 - .6, 0, 1)); m.position.x += sin(t * 50) * .08 * (1 - q); if (Math.random() < dt * 30) particulas(e.x + (Math.random() - .5) * 2, e.y + Math.random() * 3, e.s, 3, PAPEL, { tam: .24 }); } else { esc *= max(.01, 1 - q); m.position.y += sin(q * PI) * .8; m.dir += dt * 20; } }
      m.rotation.set(0, PI - m.dir, 0); m.rotateX(rx); m.rotateZ(rz); m.scale.set(esc * (2 - sy), esc * sy, esc * (2 - sy));
      m.b.visible = m.visible && e.hp > 0; const y0 = e.tipo === 'corvo' ? e.y - 2.7 : G.M.pl[e.pl].y; m.b.position.set(e.x, y0 + .05, -e.s); m.b.scale.setScalar(f.r * 2.2);
    }
    for (const [k, m] of G.ini) if (!st.ini[k] || st.ini[k].k !== k) { if (!st.ini.some(e => e.k === k)) { m.visible = m.b.visible = false; } }
  }

  const api = {
    som: null, treme: 0,
    carrega, particulas,
    evento(nome, o, st) {
      const at = (n, cor, op) => particulas(o.x, o.y + .3, o.s, n, cor, op);
      if (nome === 'doce') particulas(o.x, o.y, o.s, 6, PAPEL, { v: 2.4, up: 2.5, tam: .11 });
      else if (nome === 'presente') { particulas(o.x, o.y + .5, o.s, 34, ['#ffd257', ...PAPEL], { v: 5, up: 6, t: .9 }); }
      else if (nome === 'cura') at(14, ['#ff8aa8', '#ffffff'], { up: 5 });
      else if (nome === 'pousa') particulas(o.x, o.y + .05, o.s, 5, G.tema.topo, { v: 2.2, up: 1.2, t: .3, tam: .12 });
      else if (nome === 'duplo') particulas(o.x, o.y, o.s, 8, '#ffffff', { v: 2.6, up: .6, t: .35, tam: .13 });
      else if (nome === 'impacto') { visual.imp = .35; visual.ix = o.x; visual.iy = o.y; visual.is = o.s; api.treme = .25; particulas(o.x, o.y + .1, o.s, 16, G.tema.topo, { v: 6, up: 3 }); }
      else if (nome === 'defesa') particulas(o.x, o.y + 1.4, o.s, 7, ['#cfe0ff', '#ffffff'], { v: 4, t: .25 });
      else if (nome === 'acerto') { at(8, ['#ffffff', '#ffd257']); api.treme = max(api.treme, .1); }
      else if (nome === 'abate') { at(18, [...PAPEL, '#ffffff'], { v: 4.5, up: 5 }); api.treme = max(api.treme, .14); }
      else if (nome === 'chefeMorto') { particulas(o.x, o.y + 2, o.s, 60, PAPEL, { v: 8, up: 8, t: 1.2, tam: .26 }); api.treme = .7; }
      else if (nome === 'dor') { api.treme = .3; at(8, '#ff5a6a'); }
      else if (nome === 'mola') { at(10, OURO); for (const q of G.mov) if (hypot(q.x - o.x, q.s - o.s) < 1.3) q.t = 0; }
      else if (nome === 'cp') particulas(o.x, o.y + 1, o.s, 26, ['#7dffb0', '#ffd257', '#ffffff'], { v: 5, up: 6, t: .8 });
      else if (nome === 'onda') { api.treme = .4; particulas(o.x, o.y + .1, o.s, 24, G.tema.topo, { v: 9, up: 3 }); }
      else if (nome === 'batida') { api.treme = .35; at(14, G.tema.topo, { v: 6 }); }
      else if (nome === 'cai') { api.treme = max(api.treme, .12); particulas(o.x, o.y + .2, o.s, 10, G.M.id === 'castelo' ? PAPEL : ['#bff0ff', '#ffffff'], { v: 5 }); }
      else if (nome === 'estoura') particulas(o.x, o.y, o.s, 6, '#ffffff', { v: 2.6, up: 2, t: .3, tam: .12 });
      else if (nome === 'susto' || nome === 'racha') at(8, '#ffd9a0');
      else if (nome === 'borda') particulas(o.x, o.y, o.s, 5, G.tema.topo, { t: .3 });
      else if (nome === 'morte' || nome === 'volta') primeira = nome === 'volta' ? primeira : true;
    },
    quadro(st, dt, modo = 'jogo') {
      ajusta(); t += dt; const p = st.p, M = G.M, cena = G.cena;
      // Ilhas
      M.pl.forEach((pl, i) => {
        const m = G.pls[i], perto = pl.s > p.s - 26 && pl.s < p.s + (modo === 'menu' ? 90 : 66); m.visible = perto; if (!perto) return;
        const o = posPl(pl, st.t); let y = o.y, x = o.x, e = 1;
        if (pl.cai) { const q = st.t - st.cai[i]; if (q < CAI) x += sin(q * 60) * .05; else if (q < VOLTA) { const z = q - CAI; y -= z * z * 14; m.visible = z < 1.4; } else if (q < VOLTA + .3) e = (q - VOLTA) / .3; }
        if (pl.pisca) { const q = (st.t / pl.pisca[0] + pl.pisca[1]) % 1; e = q > .62 ? max(.001, 1 - (q - .62) * 14) : q < .06 ? max(.001, q / .06) : 1; if (q > .45 && q <= .62) x += sin(st.t * 50) * .035; m.visible = e > .01; }
        m.position.set(x, y, -o.s); m.scale.setScalar(max(.001, e));
      });
      for (const f of G.tick) f(st, dt, p);
      // Doces
      M.doces.forEach((d, i) => { let e = st.doces[i] ? 0 : abs(d.s - p.s) < 50 ? .9 : 0; let { x, y, s } = d; const b = M.pl[d.pl]; if (d.pl != null && b.mv) { const o = posPl(b, st.t); x += o.x - b.x; y += o.y - b.y; s += o.s - b.s; } _o.position.set(x, y + sin(t * 3 + i) * .08, -s); _o.rotation.set(.3, t * 2.2 + i * .5, .35); _o.scale.setScalar(e || .0001); _o.updateMatrix(); G.doces.setMatrixAt(i, _o.matrix); }); G.doces.instanceMatrix.needsUpdate = true;
      for (const q of G.pres) { const v = !st.pres[q.i]; q.m.visible = q.h.visible = q.feixe.visible = v && abs(q.d.s - p.s) < 60; q.m.rotation.y = t * 1.2; q.m.position.y = q.d.y + .15 + sin(t * 2.4) * .12; }
      for (const q of G.choc) { q.m.visible = q.h.visible = !st.choc[q.i] && abs(q.d.s - p.s) < 50; q.m.rotation.y = sin(t) * .5; q.m.position.y = q.d.y + .1 + sin(t * 2) * .07; }
      if (G.rei) { G.rei.visible = !!st.per; if (st.per) { const pl = M.pl.filter(q => !q.lado).reduce((a, q) => abs(q.s - st.per.s) < abs(a.s - st.per.s) ? q : a); G.reiX = lerp(G.reiX ?? pl.x, lerp(pl.x, p.x, .4), min(1, dt * 3)); G.reiY = lerp(G.reiY ?? pl.y, pl.y + .5, min(1, dt * 4)); G.rei.position.set(G.reiX, G.reiY + sin(t * 9) * .1, -st.per.s); G.rei.rotation.set(0, PI, sin(t * 7) * .06); particulas(G.reiX + (Math.random() - .5) * 3, G.reiY, st.per.s + 1.6, 1, '#ffffff', { v: 4, up: 4, tam: .3 }); } }
      animaIni(st, dt, p); animaPipo(p, st, dt, modo === 'menu');
      // Projéteis, ondas e alvos
      for (let i = 0; i < nBola; i++) { const b = st.tiro[i]; if (b) { _o.position.set(b.x, b.y, -b.s); _o.scale.setScalar(b.meu ? 1.1 : 1.5); _o.rotation.set(t * 9, t * 7, 0); bolas.setColorAt(i, _c.set(b.brasa ? '#ff6a2a' : b.gelo ? '#5ff0ff' : b.meu ? '#ffffff' : '#cfe0ff')); } else _o.scale.setScalar(.0001); _o.updateMatrix(); bolas.setMatrixAt(i, _o.matrix); } bolas.instanceMatrix.needsUpdate = true; if (bolas.instanceColor) bolas.instanceColor.needsUpdate = true;
      G.ondas.forEach((n, i) => { const o = st.onda[i]; n.visible = !!o && o.r > .1; if (o) { n.position.set(o.x, o.y + .07, -o.s); n.scale.set(o.r, 1, o.r); } });
      G.alvos.forEach((n, i) => { const a = st.alvo[i]; n.visible = !!a && a.tm > 0; if (a) { n.position.set(a.x, a.y + .07, -a.s); n.a.scale.setScalar(a.r); n.b.scale.setScalar(a.r * lim(1 - a.tm / a.total, 0, 1)); n.m.position.y = max(0, a.tm) * 17; n.m.rotation.y = a.x; } });
      const ce = st.chefe >= 0 ? st.ini[st.chefe] : null; G.linha.visible = !!ce && ce.est === 'aviso' && ce.golpe === 'investida' && ce.hp > 0; if (G.linha.visible) { const L = 13; G.linha.position.set(ce.x + sin(ce.dir) * L / 2, ce.y + .08, -(ce.s + cos(ce.dir) * L / 2)); G.linha.rotation.set(-PI / 2, -ce.dir, 0); G.linha.scale.set(2.2, L, 1); G.linha.material.opacity = .2 + .2 * sin(t * 25); }
      for (let i = 0; i < MAXP; i++) { const q = part[i]; if (q.v > 0) { q.v -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; _o.position.set(q.x, q.y, q.z); _o.rotation.set(q.x * 3, q.y * 3, 0); _o.scale.setScalar(max(.001, q.tam * min(1, q.v / q.t * 1.6))); pcs.setColorAt(i, _c.set(q.cor)); } else _o.scale.setScalar(.0001); _o.updateMatrix(); pcs.setMatrixAt(i, _o.matrix); } pcs.instanceMatrix.needsUpdate = true; if (pcs.instanceColor) pcs.instanceColor.needsUpdate = true;

      // Câmera
      const ret = cam.aspect < 1;
      if (modo === 'menu') { const a = -.1 + sin(t * .16) * .22, d = ret ? 6.6 : 5.6, lado = ret ? 0 : -1.7; const px = p.x + sin(a) * d, pz = -p.s + cos(a) * d; cam.position.set(px, p.y + 1.7, pz); cam.lookAt(p.x + cos(a) * lado, p.y + (ret ? .1 : .6), -p.s - sin(a) * lado); primeira = true; }
      else {
        if (p.g >= 0 || p.tir || p.y < api.olhoY) api.olhoY = lerp(api.olhoY, p.y, 1 - Math.exp(-dt * (p.y < api.olhoY - 2 ? 9 : 5))); else if (p.y > api.olhoY + 2.4) api.olhoY = lerp(api.olhoY, p.y - 2.4, min(1, dt * 8));
        const luta = ce && !st.venceu ? 1 : 0; api.recuo = lerp(api.recuo, luta, min(1, dt * 2));
        api.fuga = lerp(api.fuga || 0, st.per ? 1 : 0, min(1, dt * 2.5));
        const d = (ret ? 8.6 : 7.2) + api.recuo * (ret ? 4.4 : 3.4) + api.fuga * 8.3, h = (ret ? 6 : 4.9) + api.recuo * 2.2 + api.fuga * 3.6;
        const ax = ce ? (p.x + G.M.pl[ce.pl].x) / 2 : p.x * .92 + (M.pl[max(0, p.g)]?.x ?? 0) * .08, k = primeira ? 1 : 1 - Math.exp(-dt * 9);
        cx = lerp(cx, ax, k); cy = lerp(cy, api.olhoY, k); cz = lerp(cz, -p.s, primeira ? 1 : 1 - Math.exp(-dt * 14)); primeira = false; if (k === 1) { api.olhoY = p.y; cy = p.y; }
        api.treme = max(0, api.treme - dt); const q = api.calmo ? 0 : api.treme * .55;
        cam.position.set(cx + (Math.random() - .5) * q, cy + h + (Math.random() - .5) * q, cz + d); cam.lookAt(cx, cy + .7, cz - 3.4);
      }
      G.sol.position.set(p.x - 9, p.y + 18, -p.s + 9); G.sol.target.position.set(p.x, p.y, -p.s - 3); G.ceu.position.copy(cam.position); G.ceu.material.uniforms.t.value = t;
      if (G.neve) { const u = G.neve.material.uniforms; u.t.value = t; u.c.value.copy(cam.position); u.c.value.z -= 10; u.e.value = R.getPixelRatio() * HH / 700; }
      R.render(cena, cam);
      // Qualidade automática
      acum += dt; qn++; if (acum > 2) { const fps = qn / acum; if (!api.fixo) { if (fps < 40 && dpr > .8) { dpr = max(.8, dpr - .25); R.setPixelRatio(dpr); W = 0; } else if (fps < 34 && sol_()) { G.sol.castShadow = false; } } acum = qn = 0; }
    },
    info: () => ({ tris: R.info.render.triangles, chamadas: R.info.render.calls }), R, cam, get G() { return G; },
    reinicia() { for (const m of G.ini.values()) { G.cena.remove(m, m.b); } G.ini.clear(); primeira = true; api.recuo = 0; for (const q of part) q.v = 0; },
  };
  const sol_ = () => G.sol.castShadow;
  return api;
}
