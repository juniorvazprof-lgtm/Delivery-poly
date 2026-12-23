// Tudo o que aparece: cenário, personagens, efeitos e câmera.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Forma, boneco, MAT } from './modelos.js';
import { criaFaisca, rosto, luzinhas } from './faisca.js';
import { plataforma } from './ilhas.js';
import { SIMBOLOS, simbolo, pessoa } from './simbolos.js';
import { MAQUINAS, maquina } from './maquinas.js';
import { criaArma, COR_ARMA } from './armas.js';
import { curva, posPl, CAI, VOLTA, alturaPrensa, espinhoFora, penduloX, rolaS, ventoAgora, FICHAS, CHEFES, CFG } from './sim.js';

const { sin, cos, PI, min, max, abs, hypot, floor } = Math;
const lerp = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => max(a, min(b, v)), suave = v => v * v * (3 - 2 * v);
const VIVO = '#d8263a', CREME = '#fff4ea', OURO = '#f2b62c', VERDE = '#2f9e4f';

// hemi = [céu, chão, força]; sol = [cor, força, direção]; amb = força da luz refletida do céu
export const TEMAS = {
  vila: { ceu: ['#0c1640', '#35479a', '#ff9d63'], nevoa: '#7f7bb0', hemi: ['#a9bcff', '#7a4a5c', .75], sol: ['#ffb877', 3.4, [-11, 11, -5]], amb: .75, expo: 1.05, topo: '#f1f3ff', topo2: '#dfe5fb', borda: '#ffffff', corpo: ['#8d5a48', '#74463c', '#5d3a38'], pedra: '#584f78', nuvem: '#c9c2ea', estrelas: 1, aurora: 0, neve: 1, luz: '#ffb347', astro: ['#ffd9a0', .13, .035] },
  fabrica: { ceu: ['#200a22', '#6e2032', '#ff9a4a'], nevoa: '#8a3c3c', hemi: ['#ffcfae', '#6a2632', .8], sol: ['#ffd08a', 3.3, [-9, 13, -3]], amb: .7, expo: 1, topo: '#d9a873', topo2: '#b98550', borda: OURO, corpo: ['#b32a38', '#8c1f30', '#5f1a2c'], pedra: '#5a2038', nuvem: '#e58a68', estrelas: 0, aurora: 0, neve: 0, luz: '#ffb040', astro: ['#ffd9a0', 0, 0] },
  floresta: { ceu: ['#031428', '#0a4058', '#6fd0c4'], nevoa: '#3c8493', hemi: ['#a8ecff', '#2c4a78', .8], sol: ['#cfeaff', 2.9, [9, 13, -6]], amb: .8, expo: 1.05, topo: '#eef9ff', topo2: '#d2ecf8', borda: '#ffffff', corpo: ['#4a78a8', '#3a6192', '#2c4a78'], pedra: '#2a4470', nuvem: '#a6dde0', estrelas: 1, aurora: 1, neve: 1.4, luz: '#ffb85c', astro: ['#e6f6ff', .34, .045] },
  castelo: { ceu: ['#0d0418', '#3d0f3a', '#e8402c'], nevoa: '#5a1c3c', hemi: ['#d9a8ee', '#5a1a30', .75], sol: ['#ff9a70', 3.2, [-10, 12, -5]], amb: .75, expo: 1.1, topo: '#c3b4d8', topo2: '#a595c2', borda: '#efe4ff', corpo: ['#5a3560', '#4a2c50', '#38213f'], pedra: '#2b1c40', nuvem: '#9a3a58', estrelas: 1, aurora: 0, neve: .7, luz: '#ff8a3c', astro: ['#ffb08a', .3, .06] },
  aldeia: { ceu: ['#120d38', '#4d3d92', '#f0a3a0'], nevoa: '#7d70b4', hemi: ['#b5b6ff', '#74486a', .8], sol: ['#ffc59a', 3.1, [-11, 11, -5]], amb: .78, expo: 1.07, topo: '#f1f1ff', topo2: '#dddffa', borda: '#ffffff', corpo: ['#84597a', '#6a4666', '#533752'], pedra: '#524a78', nuvem: '#bdb0ea', estrelas: 1, aurora: 0, neve: .8, luz: '#ffb347', astro: ['#ffe2c4', .13, .03] },
  luar: { ceu: ['#050b2a', '#1d3678', '#8b86dc'], nevoa: '#4d5fa6', hemi: ['#a9c4ff', '#3d3764', .85], sol: ['#d3e0ff', 2.8, [-9, 13, -5]], amb: .8, expo: 1.12, topo: '#e8efff', topo2: '#cfdcf6', borda: '#ffffff', corpo: ['#64598a', '#514874', '#40395f'], pedra: '#3f3c68', nuvem: '#8f9be0', estrelas: 1, aurora: .55, neve: .9, luz: '#ffb85c', astro: ['#f4f1ff', .3, .07] },
};
const PISCAS = { aldeia: ['#b58cff', '#ffd98a', '#ff9ac2', '#ffbe26'], luar: ['#ffd98a', '#8fd0ff', '#ffbe26', '#ff6a7a'], vila: ['#ff2f3a', '#ffbe26', '#2f97ff'], fabrica: ['#ffd24a', '#ff4a3c', '#49e08a', '#ffd24a', '#57b6ff'], floresta: ['#5ff5ff', '#7dffb4', '#c79bff', '#ffffff', '#ffd35c'], castelo: ['#ff3a2a', '#ff9a2e', '#c44bff', '#ff3a6a', '#ffd24a'] };
let sem = 7; const rnd = () => (sem = sem * 48271 % 2147483647) / 2147483647;
// Listas fixas do laço: nada disto é alocado por quadro.
const PASSOS = [['perna_d', 1], ['perna_e', -1], ['perna_1', 1], ['perna_2', -1], ['perna_3', -1], ['perna_4', 1]], FOGO = ['#ffd257', '#ff7a2a', '#ffffff'], porDist = (a, b) => a.d - b.d, _cana = [0, 0, .06];

// ---------- ilhas ----------
function ilha(pl, i, M, tema, id) {
  const f = new Forma(), { w, l } = pl;
  plataforma(f, pl, id, tema, rnd);
  if (pl.mv) { f.cone(OURO, 0, -.95, 0, .3, .5, .4, 8); f.cone('#fff1a8', 0, -1.2, 0, .1, .28, .2, 8, { b: 1 }); }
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
  for (const d of M.deco) if (d.pl === i) { const q = d.m === 'nicolau' || d.m === 'pastor' ? pessoa(d.m) : SIMBOLOS[d.m] && simbolo(d.m); if (q) f.junta(q, d.x, d.y, -d.s, d.e, d.r); else f.modelo(d.m, d.x, d.y, -d.s, d.e, d.r); }
  return f.malha({ mat: pl.gelo ? MAT.gelo : MAT.base });
}

// ---------- fundo ----------
// Enfeite do fundo em cima do caminho ou entre a câmera lateral e o jogador?
const estorva = (M, x, s, R) => (x > M.lat.a - 14 && x < M.lat.b + 14 && s > M.lat.s - 26 && s < M.lat.s + 9 + R) || M.pl.some(p => abs(x - p.x) < p.w / 2 + R + 4 && abs(s - p.s) < p.l / 2 + R + 4) || (abs(x - M.lat.b) < 13 && s > M.lat.s);
function fundo(M, tema, id) {
  const r = new T.Group(), S = M.fimS + 60, arv = [], NM = Object.keys(MAQUINAS); let im = 0; sem = 99;
  for (let s0 = -20; s0 < S; s0 += 40) {
    const f = new Forma();
    for (let k = 0; k < 9; k++) {
      const lado = k % 2 ? 1 : -1, x = lado * (15 + rnd() * 24), z = -(s0 + rnd() * 40), y = -9 + rnd() * 13 + abs(x) * .12, R = 2.6 + rnd() * 3.6;
      if (M.lat && estorva(M, x, -z, R)) continue;
      if (id === 'fabrica') {
        const q = rnd();
        if (k < 5) { // máquinas em ilhas próprias, perto do caminho e longe das plataformas
          const zc = -(s0 + k * 8 + 4), pt = M.pl.reduce((m, p) => abs(p.s + zc) < abs(m.s + zc) ? p : m), X = pt.x + lado * (12 + rnd() * 5), Y = pt.y - 2.4 + rnd() * 1.5, E = 1.5 + rnd() * .5;
          if (zc < 10 && !M.pl.some(p => abs(p.x - X) < p.w / 2 + 4.2 && abs(p.s + zc) < p.l / 2 + 4)) { const g = new Forma(); plataforma(g, { w: 6.4, l: 5, h: 1 }, id, tema, rnd); f.junta(g, X, Y, zc); f.junta(maquina(NM[im++ % 8]), X, Y, zc, E, -lado * .45); }
          continue;
        }
        if (q < .4) { engrenagem(f, x, y + 3, z, R, rnd() < .5 ? '#c98a2c' : '#8c4a38'); }
        else { let h = y - 6; for (let j = 0; j < 4; j++) { const t = R * (1.5 - j * .25), c = [VIVO, VERDE, '#3b6fc4', '#e9c193'][floor(rnd() * 4)]; f.caixa(c, x + rnd(), h + t / 2, z + rnd(), t, t, t, { ry: rnd() }); f.caixa(OURO, x + .4, h + t + .05, z + .4, t * .25, .12, t * 1.02, { ry: 0 }); h += t; } }
        continue;
      }
      f.cone(tema.corpo[1], x, y - 3.4, z, R * .25, R, 6.8, 7).cone(tema.topo, x, y + .15, z, R * 1.06, R * .92, .5, 7);
      const q = rnd();
      if (id === 'castelo') { if (q < .55) torre(f, x, y + .3, z, 1 + rnd() * .8, tema); else f.modelo('pinheiro', x, y + .3, z, 1 + rnd() * .6, rnd() * 6); }
      else if (q > .8 && abs(x) < 30) { const e = 1.3 + rnd() * .5; f.modelo('pinheiro', x, y + .3, z, e, rnd() * 6); arv.push([x, y + .3 + .6 * e, -z, 1.25 * e, 3 * e]); }
      else if (id === 'vila' && q < .42) f.modelo(q < .3 ? 'casa' : q < .36 ? 'capela' : 'serraria', x, y + .35, z, .95, -lado * .9);
      else for (let j = 0; j < 3; j++) f.modelo('pinheiro', x + (rnd() - .5) * R, y + .3, z + (rnd() - .5) * R, .8 + rnd() * .9, rnd() * 6);
    }
    for (let k = 0; k < 11; k++) { const x = (rnd() - .5) * 90, z = -(s0 + rnd() * 40), y = -13 - rnd() * 4; for (let j = -1; j <= 1; j++) f.bola(tema.nuvem, x + j * 3, y, z, j ? 3 : 4.2, { ex: 1.5, ey: .55, v: .03 }); }
    const m = f.malha({ sombra: false, recebe: false }); r.add(m);
  }
  if (M.lat) for (let x0 = M.lat.a - 30; x0 < M.lat.b + 50; x0 += 30) { // trecho lateral: três camadas de ilhas atrás do caminho, que andam em ritmos diferentes
    const f = new Forma();
    for (let k = 0; k < 9; k++) {
      const c = k % 3, x = x0 + (k / 9) * 30 + rnd() * 3, s = M.lat.s + [20, 32, 46][c] + rnd() * 7, R = [2.2, 3.2, 4.4][c] + rnd() * 1.8, y = [-6, -3, 1][c] + rnd() * 5; if (estorva(M, x, s, R)) continue;
      f.cone(tema.corpo[1], x, y - 3.4, -s, R * .25, R, 6.8, 7).cone(tema.topo, x, y + .15, -s, R * 1.06, R * .92, .5, 7);
      if (rnd() < .45) f.modelo(rnd() < .7 ? 'casa' : 'capela', x, y + .35, -s, .95 + c * .15, rnd() * .8 - .4); else for (let j = 0; j < 3; j++) f.modelo('pinheiro', x + (rnd() - .5) * R, y + .3, -s + (rnd() - .5) * R, .9 + rnd() * .9, rnd() * 6);
    }
    for (let k = 0; k < 9; k++) { const x = x0 + rnd() * 30, z = -(M.lat.s - 8 + rnd() * 60), y = -11 - rnd() * 4; for (let j = -1; j <= 1; j++) f.bola(tema.nuvem, x + j * 3, y, z, j ? 3 : 4.2, { ex: 1.5, ey: .55, v: .03 }); }
    r.add(f.malha({ sombra: false, recebe: false }));
  }
  if (id === 'castelo') { const f = new Forma(); for (const [x, e] of [[0, 3.4], [-9, 2.4], [9, 2.4], [-17, 1.8], [17, 1.8]]) torre(f, x, -2, -(M.fimS + 26 + abs(x) * .3), e, tema); f.caixa(tema.corpo[1], 0, 2, -(M.fimS + 28), 34, 12, 3); r.add(f.malha({ sombra: false })); }
  r.arvores = arv; return r;
}
function torre(f, x, y, z, e, t) { f.cone(t.corpo[0], x, y + 3 * e, z, 1.5 * e, 1.2 * e, 6 * e, 8).cone(t.corpo[2], x, y + 6.2 * e, z, 1.3 * e, 1.6 * e, .7 * e, 8).cone('#8c1f3a', x, y + 8 * e, z, 1.7 * e, .02, 3 * e, 8).cone(t.borda, x, y + 6.65 * e, z, 1.75 * e, 1.5 * e, .25 * e, 8); for (const h of [2.6, 4.4]) f.caixa('#ff9a3c', x, y + h * e, z + 1.32 * e, .4 * e, .7 * e, .2 * e, { b: 1 }); }
function engrenagem(f, x, y, z, R, c) { f.cone(c, x, y, z, R, R, .9, 14, { rx: PI / 2 }).cone('#5a2436', x, y, z + .1, R * .62, R * .62, .92, 14, { rx: PI / 2 }).cone(OURO, x, y, z + .2, R * .25, R * .25, .95, 8, { rx: PI / 2 }); for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; f.caixa(c, x + sin(a) * R * 1.08, y + cos(a) * R * 1.08, z, R * .3, R * .34, .88, { rz: -a }); if (k % 2) f.caixa(c, x + sin(a) * R * .42, y + cos(a) * R * .42, z + .12, R * .16, R * .5, .9, { rz: -a }); } }

export function ceu(tema) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(tema.ceu[0]) }, b: { value: new T.Color(tema.ceu[1]) }, c: { value: new T.Color(tema.ceu[2]) }, n: { value: new T.Color(tema.nevoa) }, t: { value: 0 }, e: { value: tema.estrelas }, ac: { value: new T.Color(tema.astro[0]) }, ad: { value: new T.Vector3(tema.sol[2][0], 0, tema.sol[2][2] - 14).normalize().setY(tema.astro[1] || -9).normalize() }, ar: { value: tema.astro[2] }, au: { value: tema.aurora } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 a,b,c,n,ac,ad;uniform float t,e,au,ar;varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      void main(){vec3 v=normalize(d);float y=v.y;vec3 k=mix(c,b,smoothstep(0.,.3,y));k=mix(k,a,smoothstep(.25,.8,y));k=mix(n,k,smoothstep(-.16,.07,y));
      vec2 g=vec2(atan(v.x,v.z)*28.,y*34.),i=floor(g);float r=h(i);vec2 q=fract(g)-.5;k+=e*step(.86,r)*smoothstep(.12,.0,length(q))*(.5+.5*sin(t*2.+r*60.))*smoothstep(.12,.4,y);
      if(au>0.){float x=atan(v.x,-v.z);for(int j=0;j<3;j++){float f=float(j);float w=.33+.1*f+.06*sin(x*3.+t*.3+f*2.)+.03*sin(x*9.-t*.5);float s=smoothstep(.0,.02,y-w)*smoothstep(.3,.0,y-w);k+=mix(vec3(.1,.95,.6),vec3(.55,.3,.95),clamp((y-w)*4.,0.,1.))*s*(.32+.18*sin(x*40.+t+f));}}
      if(ar>0.){float an=acos(clamp(dot(v,ad),-1.,1.));k+=ac*(1.6*smoothstep(ar,ar*.86,an)+.35*exp(-an*5.));}
      gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const s = new T.Mesh(new T.SphereGeometry(150, 24, 16), m); s.renderOrder = -5; s.frustumCulled = false; return s;
}

export const texHalo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();

export function criaCena(canvas) {
  const toque = matchMedia('(pointer:coarse)').matches, SM = toque ? 1024 : 2048; // no celular: sombra menor e menos amostras
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  let dpr = min(devicePixelRatio || 1, 1.75), nivel = 2; R.setPixelRatio(dpr);
  const pmrem = new T.PMREMGenerator(R); let comp = null, passe = null;
  // o alvo já é do tamanho do quadro: com pixelRatio 1 o clarão não é dimensionado uma segunda vez pelo dpr
  const montaClarao = () => { comp?.passes.forEach(q => q.dispose()); comp?.dispose(); comp = null; if (nivel < 2) return; try { const q = R.getDrawingBufferSize(new T.Vector2()); comp = new EffectComposer(R, new T.WebGLRenderTarget(q.x, q.y, { type: T.HalfFloatType, samples: toque ? 2 : 4 })); comp.setPixelRatio(1); passe = new RenderPass(G?.cena, cam); comp.addPass(passe); comp.addPass(new UnrealBloomPass(new T.Vector2(q.x / 2, q.y / 2), .42, .55, 1)); comp.addPass(new OutputPass()); } catch { comp = null; nivel = 1; } };
  const cam = new T.PerspectiveCamera(52, 1, .2, 240);
  let W = 0, HH = 0;
  const ajusta = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (w === W && h === HH) return; W = w; HH = h; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 66 : 52; cam.updateProjectionMatrix(); montaClarao(); };

  let G = null; // cena da fase atual
  const pipo = criaFaisca(), doce = pipo.partes.bengala, rojao = criaArma('foguete'); rojao.scale.setScalar(1.7); rojao.visible = false; pipo.position.y = -.7;
  const giraPipo = new T.Group(), corpoPipo = new T.Group(); giraPipo.add(corpoPipo, rojao); corpoPipo.add(pipo); corpoPipo.position.y = .7; rojao.position.set(0, .3, .1);
  const _qm = new T.Quaternion(), _qd = new T.Quaternion(), _eu = new T.Euler();
  const bum = criaArma('estrela'); bum.scale.setScalar(1.5); const globos = [0, 1, 2].map(() => { const g = criaArma('globo'); g.scale.setScalar(1.1); return g; });
  const mAdd = (cor, o = .5) => new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide });
  const arco = new T.Mesh(new T.RingGeometry(1, 1.95, 22, 1, 0, 2.6), mAdd('#fff0d8', .7)); arco.rotation.x = -PI / 2;
  const sombra = new T.Mesh(new T.CircleGeometry(.42, 18), mAdd('#1a1030', .42)); sombra.rotation.x = -PI / 2;
  const chama = new T.Mesh(new T.RingGeometry(.82, 1, 40), mAdd('#ffffff', .8)); chama.rotation.x = -PI / 2;
  const geoDoce = (() => { const f = new Forma(); f.bola('#ffffff', 0, 0, 0, .19, { v: 0 }); for (const s of [-1, 1]) f.cone('#ffffff', s * .27, 0, 0, .15, .03, .17, 5, { rz: s * PI / 2, v: 0 }); f.cone('#ffe9c9', 0, 0, 0, .2, .2, .07, 8, { v: 0 }); return f.geo(); })();
  const geoCubo = new T.IcosahedronGeometry(.5, 0), MAXP = 160, part = Array.from({ length: MAXP }, () => ({ v: 0 })); let ip = 0;
  const pcs = new T.InstancedMesh(geoCubo, new T.MeshBasicMaterial(), MAXP); pcs.frustumCulled = false;
  const nBola = 40, bolas = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 1), new T.MeshBasicMaterial({ color: new T.Color(1.5, 1.5, 1.5) }), nBola); bolas.frustumCulled = false;
  const _o = new T.Object3D(), _c = new T.Color(), cores = new Map(), corDe = c => { let v = cores.get(c); if (!v) cores.set(c, v = new T.Color(c)); return v; }; // cor por nome sem reinterpretar o texto a cada quadro
  const nRaio = 60, faiscas = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: new T.Color(1.4, 2.6, 2.4), toneMapped: false }), nRaio); faiscas.frustumCulled = false;
  const geada = new T.Mesh(new T.CircleGeometry(3.3, 40), mAdd('#c9f2ff', 0)); geada.rotation.x = -PI / 2;
  const matGelo = new T.MeshStandardMaterial({ color: '#a9e6ff', transparent: true, opacity: .5, roughness: .08, metalness: .1, flatShading: true, depthWrite: false }), geoBloco = new T.IcosahedronGeometry(1, 0);
  const luzes = [0, 1, 2, 3].map(() => new T.PointLight('#ffb347', 0, 11, 1.6));
  const PAPEL = ['#ff4a5c', '#3fce72', '#ffc53a', '#5ab4ff', '#ff8ad4'];
  // Tecido uma vez só e reaproveitado em todas as fases: a limpeza de carrega não pode liberar isto.
  const fixos = new Set([geoDoce, geoCubo, geoBloco, matGelo, ...Object.values(MAT)]);
  for (const o of [giraPipo, bum, ...globos, arco, sombra, chama, geada, pcs, bolas, faiscas]) o.traverse(q => { if (q.geometry) fixos.add(q.geometry); if (q.material) fixos.add(q.material); });

  function particulas(x, y, s, n, cor, { v = 3.5, up = 3, t = .5, g = 12, tam = .16 } = {}) {
    for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, q = v * (.4 + Math.random() * .6); Object.assign(part[ip++ % MAXP], { x, y, z: -s, vx: sin(a) * q, vy: up * (.5 + Math.random()), vz: cos(a) * q, v: t * (.7 + Math.random() * .6), t, g, tam, cor: Array.isArray(cor) ? cor[floor(Math.random() * cor.length)] : cor }); }
  }

  function carrega(M) {
    // libera só o que é da fase: geometrias e materiais compartilhados continuam válidos para a próxima
    if (G) { G.cena.traverse(o => { const geo = o.geometry, mat = o.material; if (geo && !geo.userData.fixa && !fixos.has(geo)) geo.dispose(); if (mat && !fixos.has(mat)) mat.dispose(); if (o.isInstancedMesh && o !== pcs && o !== bolas && o !== faiscas) o.dispose(); }); G.sol.shadow.dispose(); G.env.dispose(); }
    const idt = M.estilo || M.id, tema = TEMAS[M.id], cena = new T.Scene(); sem = 7;
    cena.fog = new T.Fog(tema.nevoa, 26, 92); R.toneMappingExposure = tema.expo;
    const hemi = new T.HemisphereLight(...tema.hemi), sol = new T.DirectionalLight(tema.sol[0], tema.sol[1]);
    sol.castShadow = true; sol.shadow.mapSize.set(SM, SM); sol.shadow.normalBias = .03; Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 }); sol.shadow.bias = -.0008; sol.shadow.radius = 2.5; sol.shadow.intensity = .82;
    const cc = ceu(tema), cenaCeu = new T.Scene(); cenaCeu.add(cc); const env = pmrem.fromScene(cenaCeu, .03, .1, 400); cenaCeu.remove(cc); /* o mesmo céu serve de ambiente e de fundo: um shader a menos por fase */ cena.environment = env.texture; cena.environmentIntensity = tema.amb; cena.add(hemi, sol, sol.target, cc, ...luzes);
    const g = { M, tema, cena, sol, env, fontes: [], led: [], ceu: cc, pls: [], mov: [], tick: [], doces: null, pres: [], choc: [], ini: new Map(), halos: [] };
    M.pl.forEach((pl, i) => { const m = ilha(pl, i, M, tema, idt); cena.add(m); g.pls.push(m); m.position.set(pl.x, pl.y, -pl.s); });
    const fu = fundo(M, tema, idt); cena.add(fu); g.fundo = fu; g.arvores = fu.arvores;
    const halo = (x, y, s, cor, e = 2.2) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: texHalo, color: cor, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, fog: true })); sp.position.set(x, y, -s); sp.scale.setScalar(e); cena.add(sp); g.halos.push(sp); return sp; };
    for (const d of M.deco) { const p = M.pl[d.pl]; if (d.m === 'lampiao' || d.m === 'fogueira') g.fontes.push({ x: p.x + d.x + (d.m === 'lampiao' ? .73 * cos(d.r) * d.e : 0), y: p.y + (d.m === 'lampiao' ? 1.8 : .9) * d.e, s: p.s + d.s, cor: d.m === 'lampiao' ? '#ffae4a' : '#ff7a2a', f: d.m === 'lampiao' ? 6 : 8 }); if (d.m === 'casa' || d.m === 'capela') g.fontes.push({ x: p.x + d.x + sin(d.r) * -2.8 * d.e, y: p.y + 1.3 * d.e, s: p.s + d.s - cos(d.r) * 3 * d.e, cor: '#ffb052', f: 5 }); if (d.m === 'lampiao') halo(p.x + d.x + .73 * cos(d.r) * d.e, p.y + 1.95 * d.e, p.s + d.s, tema.luz, 2.8); if (d.m === 'fogueira') halo(p.x + d.x, p.y + .7, p.s + d.s, '#ff8a3c', 3.4); }
    // lampiões de salvamento apagados/acesos: um farol que acende
    M.pl.forEach((pl, i) => { if (pl.cp) { const h = halo(pl.x - pl.w / 2 + 1.23, pl.y + 1.95, pl.s - pl.l / 2 + .9, '#7dffb0', 0); g.tick.push((st, dt) => { const q = st.cp >= i ? 4.5 : 0; h.scale.setScalar(lerp(h.scale.x, q, min(1, dt * 5)) + .001); }); } });

    piscas(g);
    // armas especiais no pedestal
    g.armas = M.armas.map((a, i) => { const m = criaArma(a.tipo), n = new T.Group(), f = new Forma(); f.cone(tema.pedra, 0, .1, 0, .62, .5, .2, 8).cone(COR_ARMA[a.tipo], 0, .215, 0, .4, .4, .03, 8, { b: 1, v: 0 }); n.add(f.malha()); n.position.set(a.x, a.y - .1, -a.s); m.scale.setScalar(1.5); m.position.y = 1; n.add(m); cena.add(n); const h = halo(a.x, a.y + .9, a.s, COR_ARMA[a.tipo], 3.2), F = { x: a.x, y: a.y + 1, s: a.s, cor: COR_ARMA[a.tipo], f: 3 }; g.fontes.push(F); g.tick.push((st, dt, p) => { const v = st.t > st.arma[i]; n.visible = abs(a.s - p.s) < 60; h.visible = m.visible = n.visible && v; F.fora = !v; m.rotation.y = t * 1.8; m.position.y = 1 + sin(t * 2.5) * .1; }); return n; });

    // perigos
    for (const h of M.per) {
      const n = new T.Group(); n.position.set(h.x, h.y, -h.s); cena.add(n);
      if (h.t === 'pend' || h.t === 'prensa') { // armação alta: some depois que Pipo passa, para não tampar a câmera
        const f = new Forma(), pl = M.pl[h.pl], dx = pl.x - h.x, tr = pl.lat ? -pl.l / 2 + .25 : 0; // de perfil a armação fica atrás, fora da passagem
        if (h.t === 'pend') { for (const s of [-1, 1]) f.caixa(tema.corpo[2], dx + s * (pl.w / 2 - .1), 3, tr, .3, 6, .3); f.caixa(tema.corpo[1], dx, 6.05, tr, pl.w + .3, .3, .4); if (tr) f.caixa(tema.corpo[1], 0, 6.05, tr / 2, .3, .26, -tr); }
        else { for (const s of [-1, 1]) f.caixa('#7a6a78', s * (h.w / 2 + .12), 2.2, tr, .2, 4.4, .3); f.caixa('#7a6a78', 0, 4.5, tr, h.w + .5, .3, .5); if (tr) f.caixa('#7a6a78', 0, 4.5, tr / 2, .5, .28, -tr); }
        n.add(f.malha()); g.tick.push((st, dt, p) => { n.visible = h.s > p.s - (h.l || 1) / 2 - (h.t === 'pend' ? 1.3 : .35) && h.s < p.s + 60; });
      }
      if (h.t === 'barra') { const f = new Forma(); f.cone(OURO, 0, .45, 0, .42, .3, .7, 8); for (let k = 0; k < h.n; k++) { const a = k * 2 * PI / h.n; for (let j = 0; j < 9; j++) { const q = .4 + (h.r - .4) * (j + .5) / 9; f.caixa(j % 2 ? CREME : VIVO, sin(a) * q, .42, -cos(a) * q, .34, .34, (h.r - .4) / 9 + .01, { ry: -a, v: 0 }); } } n.add(f.malha()); g.tick.push(st => { n.rotation.y = -st.t * h.v; }); }
      else if (h.t === 'pend') { const b = boneco('bola'), f = new Forma(); f.cone('#d9d2e6', 0, -2.3, 0, .05, .05, 4.4, 5); const q = new T.Group(); q.position.y = 5.95; b.scale.setScalar(4.6); b.position.y = -5; q.add(f.malha(), b); n.add(q); g.tick.push(st => { q.rotation.z = Math.asin(lim(penduloX(h, st.t) / 5, -1, 1)); }); }
      else if (h.t === 'esp') { const f = new Forma(); const nx = max(1, Math.round(h.w / .62)), nz = max(1, Math.round(h.l / .6)); for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const x = -h.w / 2 + (a + .5) * h.w / nx, z = -h.l / 2 + (b + .5) * h.l / nz; f.cone((a + b) % 2 ? '#e8fbff' : '#a9e4fb', x, .36, z, .24, .01, .74, 5, { giro: a }); } const m = f.malha(); n.add(m); if (h.per) g.tick.push((st, dt) => { const v = espinhoFora(h, st.t), pr = espinhoFora(h, st.t + .35); m.position.y = lerp(m.position.y, v ? 0 : pr ? -.5 : -.85, min(1, dt * 22)); }); }
      else if (h.t === 'prensa') { const f = new Forma(); f.caixa('#c42a3c', 0, .55, 0, h.w - .1, 1.1, h.l - .1).caixa(OURO, 0, .1, 0, h.w + .02, .2, h.l + .02).caixa(OURO, 0, 1.05, 0, h.w + .02, .14, h.l + .02).cone('#d9d2e6', 0, 2.4, 0, .2, .2, 2.7, 7).caixa(CREME, 0, .6, h.l / 2 - .04, .8, .5, .06); const m = f.malha(); n.add(m); let era = 1; const mt = MAT.base.clone(); mt.transparent = true; n.traverse(o => { if (o.isMesh) o.material = mt; }); g.tick.push((st, dt, p) => { const v = !p.lat && p.s > h.s - h.l / 2 - .5; mt.opacity = lerp(mt.opacity, v ? .25 : 1, min(1, dt * 12)); mt.depthWrite = !v; }); g.tick.push((st, dt, p) => { const a = alturaPrensa(h, st.t); m.position.y = a * 3.2 + .05 + (a === 1 && (st.t / h.per + h.f) % 1 > .38 ? sin(st.t * 60) * .04 : 0); if (a === 0 && era > 0 && abs(h.s - p.s) < 14) { particulas(h.x, h.y + .2, h.s, 5, tema.topo, { v: 4, up: 1.5 }); api.som?.('prensa'); } era = a; }); }
      else if (h.t === 'rola') { const f = new Forma(); f.bola('#f4f7ff', 0, 0, 0, .95, { sub: 1, v: .14 }); for (const [a, b, c] of [[.8, .3, .3], [-.5, .7, .3], [0, -.6, .7], [.2, .3, -.85]]) f.bola('#c3cdf0', a, b, c, .22, { sub: 0 }); const m = f.malha(); n.add(m); g.tick.push(st => { const s = rolaS(h, st.t); m.position.set(0, .92, -s); m.rotation.x = -s / .95; const q = min(1, (h.l / 2 - s) * 1.2, (s + h.l / 2) * 1.6); m.scale.setScalar(max(.01, q)); }); }
    }
    M.estal.forEach((h, i) => { const f = new Forma(); f.cone('#bff0ff', 0, -.55, 0, .01, .42, 1.5, 5).cone('#eafcff', 0, .1, 0, .3, .46, .3, 5); const m = f.malha(); m.position.set(h.x, h.y + 5.8, -h.s); cena.add(m); const av = new T.Mesh(new T.CircleGeometry(.75, 20), mAdd('#ff3a50', 0)); av.rotation.x = -PI / 2; av.position.set(h.x, h.y + .06, -h.s); cena.add(av); let era = 0; g.tick.push(st => { const q = st.t - st.est[i]; let y = 5.8, e = 1; if (q < .6) m.position.x = h.x + sin(q * 70) * .07; else m.position.x = h.x; if (q > .6 && q < 4) { y = max(.6, 5.8 - 26 * (q - .6) ** 2); if (y <= .6) { e = 0; if (era) { particulas(h.x, h.y + .4, h.s, 10, ['#bff0ff', '#ffffff']); api.som?.('quebra'); } } } else if (q >= 4) e = min(1, (q - 4) * 3 + .01); era = e > .5; m.scale.setScalar(e || .001); m.position.y = h.y + y; av.material.opacity = q < 1.05 ? .45 : .16 * e; }); });

    // esteiras, vento e molas
    M.pl.forEach((pl, i) => {
      if (pl.esteira) { const [vx, vs] = pl.esteira, L = vx ? pl.w - .9 : pl.l - .6, n = floor(L / 1.1), f = new Forma(); for (const s of [-1, 1]) f.caixa('#ffd257', s * .3, 0, 0, .78, .03, .2, { ry: s * .7, b: 1, v: 0 }); const ge = f.geo(1), im = new T.InstancedMesh(ge, MAT.brilho, n * (vx ? 3 : 2)); im.frustumCulled = false; cena.add(im); const col = vx ? 3 : 2; g.tick.push((st, dt, p) => { im.visible = abs(pl.s - p.s) < 45; if (!im.visible) return; const v = vx || vs; for (let k = 0; k < n; k++) for (let c = 0; c < col; c++) { const q = ((k + st.t * abs(v) / 1.1) % n) / n, u = (q - .5) * L * Math.sign(v), z = (c - (col - 1) / 2) * (vx ? pl.l / 3 : pl.w / 2.6); if (vx) _o.position.set(pl.x + u, pl.y + .06, -(pl.s + z)); else _o.position.set(pl.x + z, pl.y + .06, -(pl.s + u)); _o.rotation.set(0, vx ? (vx > 0 ? -PI / 2 : PI / 2) : vs > 0 ? 0 : PI, 0); _o.scale.setScalar(max(.01, min(1, q * 8, (1 - q) * 8) * .8)); _o.updateMatrix(); im.setMatrixAt(k * col + c, _o.matrix); } im.instanceMatrix.needsUpdate = true; }); }
      if (pl.vento) { const n = 16, im = new T.InstancedMesh(new T.BoxGeometry(1.6, .035, .035), mAdd('#ffffff', .6), n); im.frustumCulled = false; cena.add(im); g.tick.push((st, dt, p) => { const v = ventoAgora(pl, st.t), q = abs(v / pl.vento[0]); im.visible = q > .03 && abs(pl.s - p.s) < 30; for (let k = 0; k < n; k++) { const u = ((k * .37 + st.t * 1.5) % 1 - .5) * 13 * Math.sign(pl.vento[0]); _o.position.set(pl.x + u, pl.y + .4 + (k * .61 % 1) * 2.4, -(pl.s + ((k * .27 % 1) - .5) * pl.l)); _o.rotation.set(0, 0, 0); _o.scale.set(q + .01, q + .01, 1); _o.updateMatrix(); im.setMatrixAt(k, _o.matrix); } im.instanceMatrix.needsUpdate = true; }); }
      for (const m of pl.mola || []) { const f = new Forma(); for (let k = 0; k < 4; k++) f.cone(k % 2 ? '#d9d2e6' : '#a79fbb', 0, .16 + k * .1, 0, .5, .5, .06, 10, { v: 0 }); f.cone(VIVO, 0, .62, 0, .92, .84, .16, 12, { v: 0 }).cone(CREME, 0, .71, 0, .5, .46, .04, 10, { v: 0 }).cone(VIVO, 0, .74, 0, .2, .18, .04, 8, { v: 0 }); const q = f.malha(); q.position.set(pl.x + m[0], pl.y + .06, -(pl.s + m[1])); cena.add(q); const o = { q, x: pl.x + m[0], s: pl.s + m[1], t: 9 }; g.mov.push(o); g.tick.push((st, dt) => { o.t += dt; q.scale.y = o.t < .6 ? 1 + sin(o.t * 26) * .55 * (1 - o.t / .6) : 1; }); }
    });
    for (const t of M.tir) { const f = new Forma(), [ax, ay, as] = t.a, [bx, by, bs] = t.b, n = 26; const pt = k => [ax + (bx - ax) * k, ay + (by - ay) * k - sin(k * PI) * .5, -(as + (bs - as) * k)]; for (let k = 0; k < n; k++) { const a = pt(k / n), b = pt((k + 1) / n), d = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); f.caixa('#3a2030', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, .05, .05, d + .05, { dir: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] }); if (k) f.bola(PAPEL[k % 5], a[0], a[1] - .12, a[2], .1, { sub: 0, b: 1 }); } for (const [x, y, s] of [t.a, t.b]) for (let k = 0; k < 9; k++) f.cone(k % 2 ? CREME : VIVO, x - .9, y - 3 + k * .4, -s, .11, .11, .41, 7, { v: 0 }); f.caixa(OURO, ax - .4, ay + .05, -as, 1.2, .14, .16).caixa(OURO, bx - .4, by + .05, -bs, 1.2, .14, .16); cena.add(f.malha()); const aro = new T.Mesh(new T.TorusGeometry(.42, .07, 6, 20), new T.MeshBasicMaterial({ color: '#ffe27a' })); aro.position.set(ax, ay - .5, -as); cena.add(aro); g.tick.push(st => { aro.rotation.y = st.t * 2; aro.scale.setScalar(1 + sin(st.t * 5) * .1); }); }

    // coletáveis
    g.doces = new T.InstancedMesh(geoDoce, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .22, emissive: '#3a2020' }), max(1, M.doces.length)); g.doces.frustumCulled = false; g.doces.castShadow = false; M.doces.forEach((_, i) => g.doces.setColorAt(i, _c.set(PAPEL[i % 5]))); cena.add(g.doces);
    M.pres.forEach((d, i) => { const m = boneco('presente'); m.position.set(d.x, d.y, -d.s); m.scale.setScalar(1.15); cena.add(m); const h = halo(d.x, d.y + .6, d.s, '#ffd257', 4); const f = new Forma(); f.cone('#ffe9a0', 0, 4, 0, .5, .5, 8, 10, { b: 1, v: 0 }); const feixe = new T.Mesh(f.geo(1), new T.MeshBasicMaterial({ color: '#ffd257', transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending })); feixe.position.copy(m.position); cena.add(feixe); g.pres.push({ m, h, feixe, d, i }); });
    M.choc.forEach((d, i) => { const m = boneco('chocolate'); m.scale.setScalar(1.5); m.position.set(d.x, d.y, -d.s); cena.add(m); g.choc.push({ m, d, i, h: halo(d.x, d.y, d.s, '#ff9ab0', 1.8) }); });
    if (M.caca) { const m = boneco('rei'); m.scale.setScalar(1.7); m.visible = false; cena.add(m); g.rei = m; }
    // Quem precisa de ajuda: um sinal dourado flutua em cima até ser atendido
    g.obras = M.obras.map((o, i) => { const n = new T.Group(), corpo = pessoa(o.tipo).malha(), f = new Forma(); f.cone('#ffd257', 0, .16, 0, .15, .005, .22, 4, { b: 1, v: 0 }).cone('#ffd257', 0, -.06, 0, .005, .15, .22, 4, { b: 1, v: 0 }); const sinal = f.malha({ sombra: false }), h = halo(o.x, o.y + .9, o.s, '#ffd98a', .01), F = { x: o.x, y: o.y + 1.6, s: o.s + -.6, cor: '#ffcf87', f: 7, fora: true }; n.position.set(o.x, o.y, -o.s); n.add(corpo, sinal); cena.add(n); g.fontes.push(F); let e = 0;
      g.tick.push((st, dt, p) => { n.visible = abs(o.s - p.s) < 60; const feito = st.obras[i], d = Math.atan2(p.x - o.x, o.s - p.s); e = lerp(e, feito, min(1, dt * 3)); F.fora = !feito; sinal.visible = !feito; sinal.position.y = (o.tipo === 'ovelha' ? 1.35 : 2) + sin(t * 3) * .08; sinal.rotation.y = t * 2; corpo.rotation.y = hypot(o.x - p.x, o.s - p.s) < 7 ? lerp(corpo.rotation.y, lim(d, -1.1, 1.1), min(1, dt * 5)) : corpo.rotation.y; corpo.rotation.x = .1 * (1 - e); corpo.rotation.z = feito ? sin(t * 5) * .05 : sin(t * 17) * .012; corpo.position.y = feito ? abs(sin(t * 5)) * .1 : 0; h.scale.setScalar(.01 + e * 2.2); }); return n; });
    // A Estrela de Belém: sempre adiante, com o raio de baixo mais longo
    if (M.mundo) { const n = new T.Group(); for (const [w, h, y, o] of [[7, 7, 0, .8], [.9, 24, -3.5, .85], [13, .8, 0, .7], [3, 3, 0, 1]]) { const q = new T.Sprite(new T.SpriteMaterial({ map: texHalo, color: '#fff1c4', transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, fog: false })); q.scale.set(w, h, 1); q.position.y = y; n.add(q); } cena.add(n); g.estrela = n; }
    // neve
    if (tema.neve) { const n = floor(420 * tema.neve), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * 40; const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: new T.Vector3() }, e: { value: 1 } }, vertexShader: 'uniform float t,e;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y-=t*(2.+fract(p.x)*1.6);p.x+=sin(t*.8+p.z)*1.2;p=mod(p-c+20.,40.)-20.+c;vec4 v=modelViewMatrix*vec4(p,1.);a=smoothstep(26.,10.,-v.z)*smoothstep(1.,4.,-v.z);gl_PointSize=e*(.5+fract(position.z))*70./-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,a*smoothstep(.5,.2,d)*.85);}' }); g.neve = new T.Points(ge, m); g.neve.frustumCulled = false; cena.add(g.neve); }
    cena.add(giraPipo, arco, sombra, chama, pcs, bolas, bum, faiscas, geada, ...globos); for (const q of part) q.v = 0;
    g.ondas = Array.from({ length: 4 }, () => { const f = new T.Mesh(new T.RingGeometry(.9, 1, 56), mAdd('#ff5a4a', .85)), v = new T.Mesh(new T.CylinderGeometry(1, 1, .5, 56, 1, true), mAdd('#ffd0a0', .4)); f.rotation.x = -PI / 2; v.position.y = .25; const n = new T.Group(); n.add(f, v); cena.add(n); return n; });
    g.alvos = Array.from({ length: 10 }, () => { const n = new T.Group(), a = new T.Mesh(new T.RingGeometry(.88, 1, 32), mAdd('#ff3a50', .9)), b = new T.Mesh(new T.CircleGeometry(1, 32), mAdd('#ff3a50', .3)); a.rotation.x = b.rotation.x = -PI / 2; const m = boneco(M.id === 'castelo' ? 'presente' : 'gelo'); m.scale.setScalar(1.3); n.add(a, b, m); n.a = a; n.b = b; n.m = m; cena.add(n); return n; });
    g.linha = new T.Mesh(new T.PlaneGeometry(1, 1), mAdd('#ff3a50', .35)); g.linha.rotation.order = 'YXZ'; cena.add(g.linha);
    if (passe) passe.scene = cena; G = g; api.olhoY = M.pl[0].y; api.treme = 0; api.recuo = 0; primeira = true;
    R.compile(cena, cam);
  }

  // Mola amortecida: chega ao alvo sem tranco e sem passar do ponto, em cerca de T segundos.
  const molaX = { v: 0, d: 0 }, molaY = { v: 0, d: 0 }, giro = { v: 0, d: 0 }; let chaoY = 0, xAnt = 0;
  const mola = (o, alvo, T, dt) => { const w = 2 / T, x = w * dt, k = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = o.v - alvo, q = (o.d + w * c) * dt; o.d = (o.d - w * q) * k; o.v = alvo + (c + q) * k; };
  // No pulo a câmera sobe só um terço da altura e sem pressa; em salto alto (mola) ou queda, acompanha mais de perto para não perdê-lo.
  function seguePerfil(M, p, dt, corta) {
    if (p.g >= 0 || p.tir) chaoY = p.y;
    const h = p.y - chaoY, alvo = chaoY + (h > 0 ? .35 * h + .5 * max(0, h - 2.4) : h), T = .34 - .18 * lim(-h / 2.5, 0, 1);
    if (corta) { chaoY = molaY.v = p.y; molaX.v = xAnt = p.x; giro.v = curva(M, p); molaX.d = molaY.d = giro.d = 0; return; }
    const v = dt > 0 ? (p.x - xAnt) / dt : 0; xAnt = p.x; mola(molaX, p.x + (abs(v) < 20 ? v * .04 : 0), .06, dt); /* mira um pouco adiante para não ficar para trás na corrida */ mola(molaY, alvo, T, dt); mola(giro, curva(M, p), .3, dt);
  }
  let primeira = true, cx = 0, cy = 0, cz = 0, t = 0, acum = 0, qn = 0;
  const visual = { dir: 0, piscar: 0 };

  // Pisca-pisca: um ponto de luz por lâmpada, com fase própria; os arcos dos lampiões acendem quando você chega.
  function piscas(g) {
    const { M, tema, cena } = g, C = PISCAS[M.id], pos = [], cor = [], fase = [], tam = [], on = [], fio = new Forma(); let k = 0;
    const led = (x, y, s, e = 1, c = C[k % C.length], arco = -1) => { pos.push(x, y, -s); _c.set(c); cor.push(_c.r, _c.g, _c.b); fase.push((k++ % 4) * PI / 2 + (arco < 0 ? 0 : .4)); tam.push(e); on.push(arco < 0 ? 1 : .06); return on.length - 1; };
    const liga = (a, b) => { const d = hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]); if (d < .001) return; fio.caixa('#14301f', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -(a[2] + b[2]) / 2, .025, .025, d, { dir: [b[0] - a[0], b[1] - a[1], a[2] - b[2]], v: 0 }); };
    const varal = (A, B, n, cai, e, arco) => { let ant = A; for (let q = 1; q <= n; q++) { const u = q / n, P = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - sin(((u * n / 6) % 1) * PI) * cai, A[2] + (B[2] - A[2]) * u]; liga(ant, P); led(P[0], P[1] - .05, P[2], e, undefined, arco); ant = P; } };
    g.arcos = [];
    M.pl.forEach((pl, i) => {
      if (pl.mv || pl.cai || pl.pisca) return; const { x, y, s, w, l } = pl, X = w / 2 + .1, S = l / 2 + .1, Y = y - .1;
      varal([x - X, Y, s - S], [x + X, Y, s - S], Math.round(w * 1.5), .26, 1); for (const q of [-1, 1]) varal([x + q * X, Y, s - S], [x + q * X, Y, s + S], Math.round(l * 1.3), .26, 1);
      if (pl.cp) { // portal de luzes sobre o lampião de salvamento
        const n = 26, r = [], rx = w / 2 - .15, ss = s - l / 2 + .75; let ant = null; for (let q = 0; q <= n; q++) { const a = PI * q / n, P = [x - cos(a) * rx, y + .1 + max(0, sin(a)) ** .7 * 3.9, ss]; if (ant) liga(ant, P); ant = P; r.push(led(P[0], P[1], P[2], 1.25, undefined, i)); } g.arcos.push({ i, r });
      }
      if (pl.chefe) for (const q of [-1, 1]) { const px = x + q * (w / 2 - .5); fio.cone(tema.corpo[2], px, y + 2.2, -(s + l / 2 - 1), .12, .09, 4.4, 6).cone(tema.corpo[2], px, y + 2.2, -(s - l / 2 + 4.5), .12, .09, 4.4, 6); varal([px, y + 4.3, s - l / 2 + 4.5], [px, y + 4.3, s + l / 2 - 1], 18, .5, 1.3); if (q > 0) varal([x - w / 2 + .5, y + 4.3, s + l / 2 - 1], [px, y + 4.3, s + l / 2 - 1], 26, .6, 1.3); }
    });
    for (const d of M.deco) { const p = M.pl[d.pl], X = p.x + d.x, Y = p.y + d.y, S = p.s + d.s; if (d.m === 'pinheiro' || d.m === 'arvore') { const H = (d.m === 'arvore' ? 5.4 : 3.5) * d.e, B = (d.m === 'arvore' ? 1.95 : 1.22) * d.e, y0 = (d.m === 'arvore' ? .95 : .6) * d.e, n = d.m === 'arvore' ? 54 : 34; for (let q = 0; q < n; q++) { const u = q / n, a = q * .83, r = B * (1 - u) + .06; led(X + sin(a) * r, Y + y0 + (H - y0) * u, S + cos(a) * r, 1.1); } } if (d.m === 'boneco' || d.m === 'treno') for (let q = 0; q < 10; q++) { const a = q * .628; led(X + sin(a) * (d.m === 'treno' ? 1 : .42) * d.e, Y + (d.m === 'treno' ? .75 : .72) * d.e, S + cos(a) * (d.m === 'treno' ? 1.2 : .42) * d.e, .8); } }
    for (const [x, y, z, R, H] of g.arvores || []) for (let q = 0; q < 12; q++) { const u = q / 12, a = q * 1.3, r = R * (1 - u) + .1; led(x + sin(a) * r, y + H * u, z + cos(a) * r, 1.5); }
    const ge = new T.BufferGeometry(); for (const [n, v, z] of [['position', pos, 3], ['color', cor, 3], ['fase', fase, 1], ['tam', tam, 1], ['liga', on, 1]]) ge.setAttribute(n, new T.Float32BufferAttribute(v, z));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, e: { value: 1 } }, vertexShader: 'attribute vec3 color;attribute float fase,tam,liga;uniform float t,e;varying vec3 c;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float p=smoothstep(-.25,.45,sin(t*2.6+fase));c=color*(.16+1.25*p)*liga;a=smoothstep(75.,30.,-v.z)*smoothstep(.6,1.8,-v.z);gl_PointSize=clamp(e*tam*(.62+.12*p)/-v.z,2.,90.);v.z+=.12;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float n=smoothstep(.3,.12,d),h=pow(max(0.,1.-d),2.2);gl_FragColor=vec4((c*(n*2.2+h*.75)+n*c.rgb*.4)*a,1.);\n#include <colorspace_fragment>\n}' });
    g.led = new T.Points(ge, m); g.led.frustumCulled = false; cena.add(g.led, fio.malha({ sombra: false, recebe: false })); g.tick.push(st => { m.uniforms.t.value = t; m.uniforms.e.value = R.getPixelRatio() * HH / (2 * Math.tan(cam.fov * PI / 360)); for (const q of g.arcos) { const v = st.cp >= q.i ? 1 : .06; if (q.v !== v) { q.v = v; for (const k of q.r) ge.attributes.liga.array[k] = v; ge.attributes.liga.needsUpdate = true; } } });
    for (const q of g.arcos) { const pl = M.pl[q.i], F = { x: pl.x, y: pl.y + 3, s: pl.s - pl.l / 2 + .75, cor: '#ffd08a', f: 7 }; g.fontes.push(F); g.tick.push(st => { F.fora = st.cp < q.i; }); }
  }
  // As quatro fontes mais próximas viram luz de verdade.
  function acende(p, st, rosto_) {
    const L = G.fontes; for (const f of L) f.d = f.fora ? 99 : hypot(f.x - p.x, (f.y - p.y) * .6, f.s - p.s - 2); L.sort(porDist);
    let k0 = 0; if (rosto_) { const l = luzes[0]; l.position.set(p.x + 1.1, p.y + 2.1, -p.s + 2.3); l.color.set('#ffdcb8'); l.intensity = 9; k0 = 1; } else if (st.bum || st.t - (st.raio?.t ?? -9) < .25 || p.voo > 0) { const l = luzes[0], b = st.bum || p; l.position.set(b.x, b.y + 1.9, -b.s - .8); l.color.set(st.bum ? '#ffcf4a' : p.voo > 0 ? '#ff7a2a' : '#7dffe0'); l.intensity = st.bum || p.voo > 0 ? 10 : 5 * (1 - (st.t - st.raio.t) / .25); k0 = 1; }
    for (let k = k0; k < 4; k++) { const f = L[k - k0], l = luzes[k]; if (!f || f.d > 17) { l.intensity = 0; continue; } l.position.set(f.x, f.y, -f.s); l.color.set(f.cor); l.intensity = f.f * lim((17 - f.d) / 5, 0, 1) * (1 + .07 * sin(t * 11 + f.x) + .05 * sin(t * 23)); }
  }

  let parado = 0;
  function animaPipo(p, st, dt, menu) {
    const P = pipo.partes, v = hypot(p.vx, p.vs), chao = p.g >= 0, k = min(1, v / CFG.vel), f = p.fase * 1.15, fimJ = st.fim || st.venceu;
    parado = v < .4 && chao && p.golpe <= 0 && !menu && !fimJ && st.t - p.dor > 2 ? parado + dt : 0; const olha = parado > 3.5 || fimJ;
    const alvoDir = olha ? PI + (fimJ ? 0 : .35) : p.dir; visual.dir += Math.atan2(sin(alvoDir - visual.dir), cos(alvoDir - visual.dir)) * min(1, dt * (olha ? 6 : 20));
    giraPipo.position.set(p.x, p.y, -p.s); giraPipo.rotation.y = PI - visual.dir;
    let rx = 0, ry = 0, rz = 0, ey = 1, humor = 'calmo', mx = 0, my = 0, cbx = 0, cby = 0;
    const m = (n, x, y = 0, z = 0) => P[n].rotation.set(x, y, z), joelho = (a, b) => { P.canela_d.rotation.x = a; P.canela_e.rotation.x = b; }, cotov = (a, b) => { P.ante_d.rotation.x = -a; P.ante_e.rotation.x = -b; };
    m('perna_d', 0); m('perna_e', 0); m('braco_d', 0, 0, -.62); m('braco_e', 0, 0, .62); joelho(0, 0); cotov(.15, .15); const cana = _cana; cana[0] = cana[1] = 0; cana[2] = .06; let tam = 1;
    rojao.visible = p.voo > 0;
    if (p.voo > 0) { rx = .95; m('braco_d', -1.5, 0, -.25); m('braco_e', -1.5, 0, .25); cana[0] = -1.35; cana[2] = .5; m('perna_d', .25, 0, -.35); m('perna_e', .25, 0, .35); joelho(.7, .7); humor = 'feliz'; rojao.rotation.z = sin(t * 30) * .06; particulas(p.x - sin(p.dir) * 1, p.y + .4, p.s - cos(p.dir) * 1, 3, FOGO, { v: 2.4, up: .5, t: .4, g: 2, tam: .24 }); }
    else if (p.tir) { m('braco_d', -2.5, 0, -.55); m('braco_e', -.6, 0, 1.1); cotov(.2, .5); cana[2] = 0; m('perna_d', -.5 + sin(t * 6) * .2); m('perna_e', -.8 - sin(t * 6) * .2); joelho(.6, .9); rx = -.2; humor = 'feliz'; }
    else if (p.mergulho) { rx = .45; m('braco_d', -1.75, 0, -.75); m('braco_e', -1.7, 0, .5); cana[0] = 2.5; cana[2] = 0; tam = 1.25; m('perna_d', -1.1); m('perna_e', -.9); joelho(1.7, 1.6); humor = 'bravo'; }
    else if (!chao) { const g = min(1, (st.t - p.vira) / .5); if (p.duplo && g < 1) { rx = suave(g) * PI * 2; m('perna_d', -1.4); m('perna_e', -1.4); joelho(2, 2); } else { m('perna_d', -1); m('perna_e', .35); joelho(1.3, .7); } m('braco_d', -.7, 0, -1.15); m('braco_e', -.5, 0, 1.3); cotov(.3, .3); cana[0] = -.7; cana[2] = .75; ey = 1 + lim(p.vy, -8, 10) * .008; if (p.vy < -9) humor = 'medo'; }
    else {
      const s = sin(f), c = cos(f); m('perna_d', s * .9 * k, 0, -.05); m('perna_e', -s * .9 * k, 0, .05); joelho(max(0, c) * 1.35 * k + .12 * k, max(0, -c) * 1.35 * k + .12 * k); m('braco_d', -s * .7 * k - .1, 0, -.62 - .1 * k); m('braco_e', s * .9 * k, 0, .62 + .1 * k); cotov(.15 + .7 * k, .15 + .9 * k); cana[0] = -1.05 * k + s * .12 * k; cana[2] = .06 + .3 * k; rx = .17 * k; ry = -s * .1 * k; rz = c * .035 * k; corpoPipo.position.y = .7 + abs(c) * .07 * k; const q = st.t - p.pousa;
      if (q < .2) { const z = sin(q / .2 * PI); corpoPipo.position.y -= .1 * z; m('perna_d', -.55 * z + P.perna_d.rotation.x); m('perna_e', -.55 * z + P.perna_e.rotation.x); joelho(1.1 * z, 1.1 * z); }
      if (k < .1) { const r = sin(t * 2.4); m('braco_d', -.12, 0, -.62 - r * .02); m('braco_e', .05, 0, .6 + r * .03); m('perna_d', -.03, 0, -.08); m('perna_e', .04, 0, .1); corpoPipo.position.y = .7 + r * .004; cbx = r * .02; mx = lim(sin(t * .7) * 1.6, -1, 1); my = sin(t * .43) * .4; cby = mx * .3; }
    }
    if (!chao) corpoPipo.position.y = .7;
    if (p.golpe > 0) { const q = 1 - p.golpe / CFG.golpe; ry = lerp(1.1, -PI * 2 + .2, suave(q)); m('braco_d', -1.45, 0, -.35); m('braco_e', .3, 0, 1.2); cotov(.05, .6); cana[0] = 1.5; cana[2] = 0; tam = 1.4; humor = 'bravo'; }
    if (st.t - p.lanca < .28 && !p.voo) { const q = (st.t - p.lanca) / .28; m('braco_e', lerp(-2.6, -.5, q), 0, .3); cotov(.3, lerp(1.2, 0, q)); humor = 'bravo'; }
    if (st.t - p.dor < .5) { const q = sin(min(1, (st.t - p.dor) / .4) * PI); rx = -.45 * q; m('braco_d', -.6 * q, 0, -.62 - .7 * q); m('braco_e', -.6 * q, 0, .62 + .7 * q); cana[0] = -.4 * q; cana[2] = .8 * q; humor = 'dor'; }
    if (st.chefe >= 0 && humor === 'calmo' && !fimJ) humor = 'bravo';
    if (olha && !fimJ && chao) { m('braco_e', -.2, 0, 1.9); cotov(.15, .5); P.ante_e.rotation.z = .5 + sin(t * 6) * .3; humor = sin(t * .5) > .2 ? 'feliz' : 'calmo'; } else P.ante_e.rotation.z = 0;
    if (menu) { m('braco_d', -.12, 0, -.66); cotov(.12, .15); m('perna_e', 0, 0, .13); m('perna_d', 0, 0, -.09); cana[2] = .04; if (menu === 'aceno' || sin(t * .55) > .55) { m('braco_e', -.25, 0, 2.15 + sin(t * 7) * .2); cotov(.12, .3); humor = 'feliz'; } }
    if (fimJ) { m('braco_d', -.2, 0, -2.1); m('braco_e', -.2, 0, 2.1); cotov(.2, .2); cana[2] = .35; const z = abs(sin(t * 6)); corpoPipo.position.y = .7 + z * .38; joelho((1 - z) * .5, (1 - z) * .5); ry = 0; humor = 'feliz'; }
    corpoPipo.rotation.set(rx, ry, rz); corpoPipo.scale.set(1 / Math.sqrt(ey), ey, 1 / Math.sqrt(ey)); P.cabeca.rotation.set(cbx - rx * (abs(rx) < 1 ? .6 : 0), cby, 0);
    const o = visual; o.pv = lerp(o.pv || 0, lim(p.vy * .05, -.6, .6) + sin(t * 9) * .1 * k, min(1, dt * 9)); pipo.ponta.rotation.set(-o.pv * .7 - k * .15, 0, sin(t * (k > .1 ? 9 : 2)) * (.05 + .12 * k)); // a bengala segue a pose, não o pulso: assim o gancho passa longe do gorro
    const C = o.cana ??= [0, 0, 0], z = min(1, dt * 22); for (let q = 0; q < 3; q++) C[q] = lerp(C[q], cana[q], z); _qm.copy(P.braco_d.quaternion).multiply(P.ante_d.quaternion).invert(); doce.quaternion.copy(_qm.multiply(_qd.setFromEuler(_eu.set(C[0], C[1], C[2], 'ZXY')))); o.tam = lerp(o.tam || 1, tam, z); doce.scale.setScalar(o.tam);
    rosto(pipo, dt, t, humor, mx, my); luzinhas(t);
    giraPipo.visible = p.imune <= 0 || p.voo > 0 || !!fimJ || sin(t * 32) > -.3 || st.t - p.dor > 1.8;
    arco.visible = p.golpe > .03; if (arco.visible) { const q = 1 - p.golpe / CFG.golpe; arco.position.set(p.x, p.y + .8, -p.s); arco.rotation.z = -visual.dir + 3.4 - q * 6; arco.material.opacity = .7 * sin(q * PI); }
    let ch = -99; G.M.pl.forEach((pl, i) => { if (abs(pl.s - p.s) < pl.l / 2 + 3 && G.pls[i].visible) { const o = posPl(pl, st.t); if (abs(o.x - p.x) < pl.w / 2 + .1 && abs(o.s - p.s) < pl.l / 2 + .1 && o.y <= p.y + .15) ch = max(ch, o.y); } });
    sombra.visible = ch > -90; if (sombra.visible) { sombra.position.set(p.x, ch + .055, -p.s); sombra.scale.setScalar(max(.5, 1.05 - (p.y - ch) * .06)); }
    const q = st.t - p.pousa; chama.visible = visual.imp > 0; if (chama.visible) { visual.imp -= dt; const z = 1 - visual.imp / .35; chama.position.set(visual.ix, visual.iy + .08, -visual.is); chama.scale.setScalar(.5 + z * 3); chama.material.opacity = .8 * (1 - z); }
  }

  function animaIni(st, dt, p) {
    for (const e of st.ini) {
      let m = G.ini.get(e.k); const perto = abs(e.s - p.s) < 46, vivo = e.hp > 0 || st.t - e.morto < (CHEFES.includes(e.tipo) ? (G.M.gesto ? 1e9 : 2.6) : .45);
      if (!perto || !vivo) { if (m) { m.visible = m.b.visible = false; if (m.bloco) m.bloco.visible = false; } continue; }
      if (!m) { m = boneco(e.tipo); m.b = new T.Mesh(sombra.geometry, sombra.material); m.b.rotation.x = -PI / 2; G.cena.add(m, m.b); G.ini.set(e.k, m); }
      const f = FICHAS[e.tipo], E = f.esc || 1, P = m.partes, ch = CHEFES.includes(e.tipo), d = hypot(p.x - e.x, p.s - e.s);
      m.visible = true; const dor = e.hp > 0 && st.t - e.dor < .1; if (m.dor !== dor) { m.dor = dor; for (const q of m.malhas) q.material = dor ? MAT.dor : q.userData.mat; }
      m.position.set(e.x, e.y, -e.s); let esc = E, sy = 1, rx = 0, rz = 0; m.dir = m.dir == null ? e.dir : m.dir + Math.atan2(sin(e.dir - m.dir), cos(e.dir - m.dir)) * min(1, dt * 12);
      const gelado = e.gelo > st.t && e.hp > 0; if (gelado && !m.bloco) { m.bloco = new T.Mesh(geoBloco, matGelo); G.cena.add(m.bloco); } if (m.bloco) { m.bloco.visible = gelado; m.bloco.position.set(e.x, e.y + f.h * .5, -e.s); m.bloco.scale.set(f.r * 1.75, f.h * .72, f.r * 1.75); m.bloco.rotation.y = e.k; }
      const mexe = gelado || m.ux == null ? 0 : min(1, hypot(e.x - m.ux, e.s - m.us) / max(dt, .001) / 2.5); m.ux = e.x; m.us = e.s; m.fa = (m.fa || 0) + (gelado ? 0 : dt * (4 + mexe * 9)); m.an = lerp(m.an || 0, mexe, min(1, dt * 10));
      const s = sin(m.fa) * m.an;
      for (const [n, k] of PASSOS) if (P[n]) P[n].rotation.x = s * .8 * k;
      const br = (a, b, za = 0, zb = 0) => { P.braco_d?.rotation.set(a, 0, -za); P.braco_e?.rotation.set(b, 0, zb); };
      br(-s * .6, s * .6);
      if (e.tipo === 'corvo') { const w = gelado ? .3 : sin(t * (e.est === 'mergulha' ? 4 : 13) + e.k) * (e.est === 'mergulha' ? .15 : .6); P.asa_d.rotation.z = -w; P.asa_e.rotation.z = w; if (e.est === 'mergulha') rx = .5; if (e.est === 'aviso') rx = -.5; }
      if (e.est === 'aviso' && !ch && !gelado) { const q = sin(t * 34) * .05; rz = q; sy = .86; br(-2.4, -2.4); rx = -.15; }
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
      if (e.hp <= 0) { const q = (st.t - e.morto) / (ch ? 2.4 : .42); if (ch && G.M.gesto) { /* ajoelha e espera a mão estendida; livre, levanta e toca o sino */ const j = min(1, q * 3); m.solto = lerp(m.solto || 0, st.fim ? 1 : 0, min(1, dt * 2.5)); const k = j * (1 - m.solto); rx = .42 * k; sy = 1 - .16 * k; rz = 0; br(.5 * k - 2.3 * m.solto, .5 * k - 2.3 * m.solto, .3, .3); if (P.cabeca) P.cabeca.rotation.x = .5 * k; if (P.sino) P.sino.rotation.z = sin(t * 7) * .7 * m.solto; if (Math.random() < dt * (st.fim ? 40 : 6)) particulas(e.x + (Math.random() - .5) * 2.4, e.y + Math.random() * 3, e.s, 1, ['#ffe9a0', '#ffffff'], { up: 3, g: 1, t: 1.1, tam: .16 }); } else if (ch) { rz = q * 1.4; esc *= 1 - suave(lim(q * 1.6 - .6, 0, 1)); m.position.x += sin(t * 50) * .08 * (1 - q); if (Math.random() < dt * 30) particulas(e.x + (Math.random() - .5) * 2, e.y + Math.random() * 3, e.s, 3, PAPEL, { tam: .24 }); } else { esc *= max(.01, 1 - q); m.position.y += sin(q * PI) * .8; m.dir += dt * 20; } }
      m.rotation.set(0, PI - m.dir, 0); m.rotateX(rx); m.rotateZ(rz); m.scale.set(esc * (2 - sy), esc * sy, esc * (2 - sy));
      m.b.visible = m.visible && e.hp > 0; const y0 = e.tipo === 'corvo' ? e.y - 2.7 : G.M.pl[e.pl].y; m.b.position.set(e.x, y0 + .05, -e.s); m.b.scale.setScalar(f.r * 2.2);
    }
    for (const [k, m] of G.ini) if (!st.ini[k] || st.ini[k].k !== k) { if (!st.ini.some(e => e.k === k)) { m.visible = m.b.visible = false; } }
  }

  const api = {
    som: null, treme: 0, camera: cam,
    carrega, particulas,
    evento(nome, o, st) {
      const at = (n, cor, op) => particulas(o.x, o.y + .3, o.s, n, cor, op);
      if (nome === 'doce') particulas(o.x, o.y, o.s, 6, PAPEL, { v: 2.4, up: 2.5, tam: .11 });
      else if (nome === 'presente') { particulas(o.x, o.y + .5, o.s, 34, ['#ffd257', ...PAPEL], { v: 5, up: 6, t: .9 }); }
      else if (nome === 'ajuda') particulas(o.x, o.y + 1, o.s, 30, ['#ffe9a0', '#ffffff', '#ffc94a'], { v: 3, up: 5, t: 1.1 });
      else if (nome === 'perdao') { particulas(o.x, o.y + 2, o.s, 70, ['#ffe9a0', '#ffffff', '#ffc94a'], { v: 7, up: 8, t: 1.4, tam: .22 }); }
      else if (nome === 'cura') at(14, ['#ff8aa8', '#ffffff'], { up: 5 });
      else if (nome === 'pousa') particulas(o.x, o.y + .05, o.s, 5, G.tema.topo, { v: 2.2, up: 1.2, t: .3, tam: .12 });
      else if (nome === 'duplo') particulas(o.x, o.y, o.s, 8, '#ffffff', { v: 2.6, up: .6, t: .35, tam: .13 });
      else if (nome === 'impacto') { visual.imp = .35; visual.ix = o.x; visual.iy = o.y; visual.is = o.s; api.treme = .25; particulas(o.x, o.y + .1, o.s, 16, G.tema.topo, { v: 6, up: 3 }); }
      else if (nome === 'arma') particulas(o.x, o.y + .6, o.s, 26, [COR_ARMA[o.tipo], '#ffffff'], { v: 4.5, up: 6, t: .8 });
      else if (nome === 'especial') particulas(o.x, o.y + .8, o.s, 8, COR_ARMA[o.tipo], { v: 3, t: .3 });
      else if (nome === 'congela') { G.gx = st.t; geada.position.set(o.x, o.y + .09, -o.s); particulas(o.x, o.y + .3, o.s, 34, ['#ffffff', '#a9e6ff'], { v: 7, up: 5, t: .7 }); api.treme = .15; }
      else if (nome === 'quebra') particulas(o.x, o.y + .6, o.s, 20, ['#dff6ff', '#8fd8ff'], { v: 5.5, up: 5, t: .6, tam: .2 });
      else if (nome === 'explode') { api.treme = .4; visual.imp = .35; visual.ix = o.x; visual.iy = o.y - .2; visual.is = o.s; particulas(o.x, o.y + .4, o.s, 44, PAPEL, { v: 8, up: 6, t: .9, tam: .22 }); }
      else if (nome === 'defesa') particulas(o.x, o.y + 1.4, o.s, 7, ['#cfe0ff', '#ffffff'], { v: 4, t: .25 });
      else if (nome === 'acerto') { at(8, ['#ffffff', '#ffd257']); api.treme = max(api.treme, .1); }
      else if (nome === 'abate') { at(18, G.M.mundo ? ['#ffe9a0', '#ffffff', '#ffc94a'] : [...PAPEL, '#ffffff'], { v: G.M.mundo ? 2.6 : 4.5, up: G.M.mundo ? 7 : 5 }); api.treme = max(api.treme, .14); }
      else if (nome === 'chefeMorto') { particulas(o.x, o.y + 2, o.s, 60, PAPEL, { v: 8, up: 8, t: 1.2, tam: .26 }); api.treme = .7; }
      else if (nome === 'dor') { api.treme = .3; at(8, '#ff5a6a'); }
      else if (nome === 'mola') { at(10, OURO); for (const q of G.mov) if (hypot(q.x - o.x, q.s - o.s) < 1.3) q.t = 0; }
      else if (nome === 'cp') particulas(o.x, o.y + 1, o.s, 26, ['#7dffb0', '#ffd257', '#ffffff'], { v: 5, up: 6, t: .8 });
      else if (nome === 'onda') { api.treme = .4; particulas(o.x, o.y + .1, o.s, 24, G.tema.topo, { v: 9, up: 3 }); }
      else if (nome === 'batida') { api.treme = .35; at(14, G.tema.topo, { v: 6 }); }
      else if (nome === 'cai') { api.treme = max(api.treme, .12); particulas(o.x, o.y + .2, o.s, 10, G.M.id === 'castelo' ? PAPEL : ['#bff0ff', '#ffffff'], { v: 5 }); }
      else if (nome === 'estoura') particulas(o.x, o.y, o.s, 6, '#ffffff', { v: 2.6, up: 2, t: .3, tam: .12 });
      else if (nome === 'susto' || nome === 'racha') at(8, '#ffd9a0');
      else if (nome === 'cabeca') particulas(o.x, o.y + 1.7, o.s, 4, ['#ffffff', '#dfe6ff'], { v: 2, up: .5 });
      else if (nome === 'chegou') particulas(o.x, o.y + 1, o.s, 40, PAPEL, { v: 5, up: 6 });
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
      M.doces.forEach((d, i) => { let e = st.doces[i] ? 0 : abs(d.s - p.s) < 50 && (d.pl == null || G.pls[d.pl].visible) ? .9 : 0; let { x, y, s } = d; const b = M.pl[d.pl]; if (d.pl != null && b.mv) { const o = posPl(b, st.t); x += o.x - b.x; y += o.y - b.y; s += o.s - b.s; } _o.position.set(x, y + sin(t * 3 + i) * .08, -s); _o.rotation.set(.3, t * 2.2 + i * .5, .35); _o.scale.setScalar(e || .0001); _o.updateMatrix(); G.doces.setMatrixAt(i, _o.matrix); }); G.doces.instanceMatrix.needsUpdate = true;
      for (const q of G.pres) { const v = !st.pres[q.i]; q.m.visible = q.h.visible = q.feixe.visible = v && abs(q.d.s - p.s) < 60; q.m.rotation.y = t * 1.2; q.m.position.y = q.d.y + .15 + sin(t * 2.4) * .12; }
      for (const q of G.choc) { q.m.visible = q.h.visible = !st.choc[q.i] && abs(q.d.s - p.s) < 50; q.m.rotation.y = sin(t) * .5; q.m.position.y = q.d.y + .1 + sin(t * 2) * .07; }
      if (G.rei) { G.rei.visible = !!st.per; if (st.per) { const pl = M.pl.filter(q => !q.lado).reduce((a, q) => abs(q.s - st.per.s) < abs(a.s - st.per.s) ? q : a); G.reiX = lerp(G.reiX ?? pl.x, lerp(pl.x, p.x, .4), min(1, dt * 3)); G.reiY = lerp(G.reiY ?? pl.y, pl.y + .5, min(1, dt * 4)); G.rei.position.set(G.reiX, G.reiY + sin(t * 9) * .1, -st.per.s); G.rei.rotation.set(0, PI, sin(t * 7) * .06); particulas(G.reiX + (Math.random() - .5) * 3, G.reiY, st.per.s + 1.6, 1, '#ffffff', { v: 4, up: 4, tam: .3 }); } }
      animaIni(st, dt, p); animaPipo(p, st, dt, modo === 'menu' && (api.aceno > t ? 'aceno' : 'menu'));
      // Projéteis, ondas e alvos
      for (let i = 0; i < nBola; i++) { const b = st.tiro[i]; if (b && !b.globo) { _o.position.set(b.x, b.y, -b.s); _o.scale.setScalar(b.meu ? 1.1 : 1.5); _o.rotation.set(t * 9, t * 7, 0); bolas.setColorAt(i, corDe(b.brasa ? '#ff6a2a' : b.gelo ? '#5ff0ff' : b.meu ? '#ffffff' : '#cfe0ff')); } else _o.scale.setScalar(.0001); _o.updateMatrix(); bolas.setMatrixAt(i, _o.matrix); } bolas.instanceMatrix.needsUpdate = true; if (bolas.instanceColor) bolas.instanceColor.needsUpdate = true;
      bum.visible = !!st.bum; if (st.bum) { const b = st.bum; bum.position.set(b.x, b.y, -b.s); bum.rotation.set(PI / 2, 0, t * 22); particulas(b.x, b.y, b.s, 1, '#ffe08a', { v: .6, up: .3, t: .35, g: 2, tam: .13 }); }
      let ig = 0; for (const b of st.tiro) if (b.globo && ig < 3) { const g = globos[ig++]; g.visible = true; g.position.set(b.x, b.y, -b.s); g.rotation.set(t * 7, t * 5, 0); } for (; ig < 3; ig++) globos[ig].visible = false;
      const qr = st.raio ? st.t - st.raio.t : 9; faiscas.visible = qr < .32; if (faiscas.visible) { let n = 0; const L = st.raio.pts; for (let a = 0; a + 1 < L.length; a++) { let u = [L[a][0], L[a][1], -L[a][2]]; for (let z = 1; z <= 12 && n < nRaio; z++) { const c = z / 12, d = z === 12 ? 0 : .32, w = [lerp(L[a][0], L[a + 1][0], c) + (Math.random() - .5) * d, lerp(L[a][1], L[a + 1][1], c) + (Math.random() - .5) * d, -lerp(L[a][2], L[a + 1][2], c) + (Math.random() - .5) * d]; _o.position.set((u[0] + w[0]) / 2, (u[1] + w[1]) / 2, (u[2] + w[2]) / 2); _o.lookAt(w[0], w[1], w[2]); const e = .07 * (1 - qr / .4); _o.scale.set(e, e, hypot(w[0] - u[0], w[1] - u[1], w[2] - u[2]) + .02); _o.updateMatrix(); faiscas.setMatrixAt(n++, _o.matrix); u = w; } } faiscas.count = n; faiscas.instanceMatrix.needsUpdate = true; }
      const qg = st.t - (G.gx ?? -9); geada.visible = qg >= 0 && qg < 4.5; if (geada.visible) { geada.scale.setScalar(min(1, qg * 6 + .1)); geada.material.opacity = .16 * min(1, (4.5 - qg) * 1.5); }
      acende(p, st, modo === 'menu' || api.cine);
      G.ondas.forEach((n, i) => { const o = st.onda[i]; n.visible = !!o && o.r > .1; if (o) { n.position.set(o.x, o.y + .07, -o.s); n.scale.set(o.r, 1, o.r); } });
      G.alvos.forEach((n, i) => { const a = st.alvo[i]; n.visible = !!a && a.tm > 0; if (a) { n.position.set(a.x, a.y + .07, -a.s); n.a.scale.setScalar(a.r); n.b.scale.setScalar(a.r * lim(1 - a.tm / a.total, 0, 1)); n.m.position.y = max(0, a.tm) * 17; n.m.rotation.y = a.x; } });
      const ce = st.chefe >= 0 ? st.ini[st.chefe] : null; G.linha.visible = !!ce && ce.est === 'aviso' && ce.golpe === 'investida' && ce.hp > 0; if (G.linha.visible) { const L = 13; G.linha.position.set(ce.x + sin(ce.dir) * L / 2, ce.y + .08, -(ce.s + cos(ce.dir) * L / 2)); G.linha.rotation.set(-PI / 2, -ce.dir, 0); G.linha.scale.set(2.2, L, 1); G.linha.material.opacity = .2 + .2 * sin(t * 25); }
      for (let i = 0; i < MAXP; i++) { const q = part[i]; if (q.v > 0) { q.v -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; _o.position.set(q.x, q.y, q.z); _o.rotation.set(q.x * 3, q.y * 3, 0); _o.scale.setScalar(max(.001, q.tam * min(1, q.v / q.t * 1.6))); pcs.setColorAt(i, corDe(q.cor)); } else _o.scale.setScalar(.0001); _o.updateMatrix(); pcs.setMatrixAt(i, _o.matrix); } pcs.instanceMatrix.needsUpdate = true; if (pcs.instanceColor) pcs.instanceColor.needsUpdate = true;

      // Câmera
      const ret = cam.aspect < 1;
      if (api.cine) { const q = api.cine; cam.position.set(...q.de); cam.lookAt(...q.para); primeira = true; }
      else if (modo === 'menu') { const a = -.1 + sin(t * .16) * .22, d = ret ? 6.6 : 5.6, lado = ret ? 0 : -1.7; const px = p.x + sin(a) * d, pz = -p.s + cos(a) * d; cam.position.set(px, p.y + 1.7, pz); cam.lookAt(p.x + cos(a) * lado, p.y + (ret ? .1 : .6), -p.s - sin(a) * lado); primeira = true; }
      else {
        if (p.g >= 0 || p.tir || p.y < api.olhoY) api.olhoY = lerp(api.olhoY, p.y, 1 - Math.exp(-dt * (p.y < api.olhoY - 2 ? 9 : 5))); else if (p.y > api.olhoY + 2.4) api.olhoY = lerp(api.olhoY, p.y - 2.4, min(1, dt * 8));
        const luta = ce && !st.venceu ? 1 : 0; api.recuo = lerp(api.recuo, luta, min(1, dt * 2));
        api.fuga = lerp(api.fuga || 0, st.per ? 1 : 0, min(1, dt * 2.5));
        const d = (ret ? 8.6 : 7.2) + api.recuo * (ret ? 4.4 : 3.4) + api.fuga * 8.3, h = (ret ? 6 : 4.9) + api.recuo * 2.2 + api.fuga * 3.6;
        const ax = ce ? (p.x + G.M.pl[ce.pl].x) / 2 : p.x * .92 + (M.pl[max(0, p.g)]?.x ?? 0) * .08, k = primeira ? 1 : 1 - Math.exp(-dt * 9);
        cx = lerp(cx, ax, k); cy = lerp(cy, api.olhoY, k); cz = lerp(cz, -p.s, primeira ? 1 : 1 - Math.exp(-dt * 14)); primeira = false; if (M.lat) seguePerfil(M, p, dt, k === 1); if (k === 1) { api.olhoY = p.y; cy = p.y; }
        api.treme = max(0, api.treme - dt); const q = api.calmo ? 0 : api.treme * .55;
        let X = cx, Y = cy + h, Z = cz + d, ax2 = cx, ay = cy + .7, az = cz - 3.4;
        // De perfil: desce até a altura de Faísca quase sem se afastar. X e Y vêm das molas de seguePerfil.
        if (M.lat) { const e = giro.v, D = ret ? 11.5 : 8.8; X = ax2 = molaX.v; Y = lerp(Y, molaY.v + 2.4, e); Z = lerp(Z, cz + D, e); ay = lerp(ay, molaY.v + 1.2, e); az = lerp(az, cz, e); }
        cam.position.set(X + (Math.random() - .5) * q, Y + (Math.random() - .5) * q, Z); cam.lookAt(ax2, ay, az);
      }
      { const [a, b, c] = G.tema.sol[2], u = 30 / G.sol.shadow.mapSize.x, sx = Math.round(p.x / u) * u, sz = Math.round((-p.s - 3) / u) * u; G.sol.target.position.set(sx, p.y, sz); G.sol.position.set(sx + a * 1.4, p.y + b * 1.4, sz + c * 1.4); } G.ceu.position.copy(cam.position); if (G.estrela) { const alto = modo === 'menu' ? 1 : M.lat ? giro.v : 0; G.estrela.position.set(cam.position.x + (ret ? 8 : 24) * (1 - alto) + 16 * alto, cam.position.y + lerp(ret ? 4 : 1.5, ret ? 30 : 17, alto), cam.position.z - 84); } // na câmera de cima fica rente ao horizonte, para caber no quadro G.ceu.material.uniforms.t.value = t;
      if (G.neve) { const u = G.neve.material.uniforms; u.t.value = t; u.c.value.copy(cam.position); u.c.value.z -= 10; u.e.value = R.getPixelRatio() * HH / 700; }
      if (api.mudo) return; // medições de câmera, sem desenhar
      if (comp) comp.render(dt); else R.render(cena, cam);
      // Qualidade automática
      acum += dt; qn++; if (acum > 2) { const fps = qn / acum; if (!api.fixo) { /* o clarão custa mais que um degrau de resolução: em aparelho muito lento sai já, sem esperar o dpr descer */ if (fps < 42 && nivel === 2 && (fps < 30 || dpr <= 1.25)) { nivel = 1; montaClarao(); } else if (fps < 42 && dpr > .8) { dpr = max(.8, dpr - .25); R.setPixelRatio(dpr); W = 0; } else if (fps < 34 && sol_()) { G.sol.castShadow = false; } } acum = qn = 0; }
    },
    get nivel() { return nivel; },
    info: () => { R.info.autoReset = false; R.info.reset(); if (comp) comp.render(.016); else R.render(G.cena, cam); const r = { tris: R.info.render.triangles, chamadas: R.info.render.calls, ...R.info.memory }; R.info.autoReset = true; return r; }, R, cam, get G() { return G; },
    reinicia() { for (const m of G.ini.values()) { G.cena.remove(m, m.b); if (m.bloco) G.cena.remove(m.bloco); } G.ini.clear(); primeira = true; api.recuo = 0; for (const q of part) q.v = 0; },
  };
  const sol_ = () => G.sol.castShadow;
  // Contexto perdido: a placa fica vazia, então o ambiente, a sombra e as malhas da fase são refeitos.
  canvas.addEventListener('webglcontextrestored', () => { W = 0; if (G) carrega(G.M); else montaClarao(); });
  return api;
}
