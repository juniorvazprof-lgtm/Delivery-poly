// Tudo o que aparece: malha do mundo, luz, câmera, herói, cubo fantasma e partículas.
import * as THREE from '../vendor/three.module.min.js';
import { N, H, CH, NC, INFO, uvDe, B } from './mundo.js';
import * as Tx from './texturas.js';

export const PASSO_GIRO = Math.PI / 2;

export class Cena {
  constructor(tela, mundo) {
    this.m = mundo;
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.toneMapping = THREE.NoToneMapping;
    this.nitidez = Math.min(devicePixelRatio || 1, 2);
    const c = this.c = new THREE.Scene();
    c.background = new THREE.Color('#7fc4d6');
    this.cam = new THREE.PerspectiveCamera(26, 1, 5, 120);
    this.alvo = new THREE.Vector3(24.5, 5, 24.5); this.giro = this.giroQuer = Math.PI / 4; this.zoom = this.zoomQuer = 1;
    this.puxa = new THREE.Vector2();
    c.add(new THREE.HemisphereLight('#e9f4ff', '#a98f63', 1.6));
    const s = this.sol = new THREE.DirectionalLight('#ffdfa6', 2.3);
    s.castShadow = true; s.shadow.mapSize.set(1536, 1536); s.shadow.bias = -.0006; s.shadow.normalBias = .035;
    Object.assign(s.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
    c.add(s, s.target);

    const tex = this.tex = new THREE.CanvasTexture(Tx.atlas());
    tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
    this.furo = { value: new THREE.Vector4(0, 0, 0, 0) };   // centro e raio na tela, distância: o que tapa a pessoa fica semi-transparente ali
    this.veu = { value: new THREE.Vector2(0, 0) };         // força do efeito e altura dos pés
    const comLuz = (mat, passe = 0) => {   // passe 1: desenha o que não está no véu; 2: só o véu // luz das tochas: já vem calculada em cada canto, custa quase nada
      mat.onBeforeCompile = s => {
        s.uniforms.uFuro = this.furo; s.uniforms.uVeu = this.veu;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLuz; varying float vLuz; varying float vAlto;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLuz = aLuz; vAlto = position.y;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLuz; varying float vAlto; uniform vec4 uFuro; uniform vec2 uVeu;').replace('#include <map_fragment>', '#include <map_fragment>' + (passe ? '\nfloat veu = vViewPosition.z < uFuro.w && vAlto > uVeu.y + .02 ? uVeu.x * (1. - smoothstep(.62, 1., distance(gl_FragCoord.xy, uFuro.xy) / uFuro.z)) : 0.;\nif (veu ' + (passe === 1 ? '>' : '<=') + ' .01) discard;' : '')).replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(1.35, .78, .34) * vLuz * vLuz;' + (passe === 2 ? '\ndiffuseColor.a = 1. - .74 * veu;' : '') + '\n#include <opaque_fragment>');
      };
      mat.customProgramCacheKey = () => 'luz' + passe;
      return mat;
    };
    this.matChao = comLuz(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .5 }), 1);
    this.matVeu = comLuz(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .5, transparent: true, depthWrite: false }), 2);
    // antes da cor, marca a camada mais próxima: parede e telhado sobrepostos não se somam
    this.matVeuZ = comLuz(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .5, transparent: true, colorWrite: false }), 2);
    this.matSob = comLuz(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }));
    this.texAgua = new THREE.CanvasTexture(Tx.agua());
    this.texQueda = this.texAgua.clone();
    for (const t of [this.texAgua, this.texQueda]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; }
    this.matAgua = comLuz(new THREE.MeshLambertMaterial({ map: this.texAgua, vertexColors: true, transparent: true, opacity: .74, depthWrite: false }));
    this.matQueda = comLuz(new THREE.MeshLambertMaterial({ map: this.texQueda, vertexColors: true, transparent: true, opacity: .9 }));

    this.pedacos = [];
    for (let z = 0; z < NC; z++) for (let x = 0; x < NC; x++) {
      const q = { x, z, sujo: 0 };
      for (const [k, mat] of [['chao', this.matChao], ['agua', this.matAgua], ['queda', this.matQueda]]) {
        q[k] = new THREE.Mesh(new THREE.BufferGeometry(), mat); q[k].receiveShadow = true; q[k].castShadow = k === 'chao'; c.add(q[k]);
      }
      q.veu = new THREE.Mesh(q.chao.geometry, this.matVeu); q.veu.receiveShadow = true; q.veu.renderOrder = 7; q.veu.visible = false; c.add(q.veu);
      q.veuZ = new THREE.Mesh(q.chao.geometry, this.matVeuZ); q.veuZ.renderOrder = 6.5; q.veuZ.visible = false; c.add(q.veuZ);
      this.refaz(q); this.pedacos.push(q);
    }
    this.sob = new THREE.Mesh(new THREE.BufferGeometry(), this.matSob); this.sob.receiveShadow = true; this.sob.visible = false; c.add(this.sob);
    this._heroi(); this._mira(); this._graos();
    this.tamanho();
  }
  refaz(q) {
    q.sujo = 0; this.sobDe = '';
    const d = this.m.malha(q.x, q.z);
    for (const k of ['chao', 'agua', 'queda']) this.geo(q[k], d[k]);
    q.veu.geometry = q.veuZ.geometry = q.chao.geometry;
  }
  geo(o, v) {
      const g = new THREE.BufferGeometry();
      o.geometry.dispose(); o.geometry = g; o.visible = v.i.length > 0;
      if (!v.i.length) return;
      const at = (n, a, t) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), t));
      at('position', v.p, 3); at('normal', v.n, 3); at('uv', v.u, 2); at('color', v.c, 3); at('aLuz', v.l, 1);
      g.setIndex(v.i); g.computeBoundingSphere();
  }
  // o pedaço mexido e os encostados saem no mesmo quadro; a luz dos outros vem nos seguintes
  suja(x, z, raio = 0) {
    for (const q of this.pedacos) {
      const dx = Math.max(q.x * CH - x, 0, x - (q.x + 1) * CH + 1), dz = Math.max(q.z * CH - z, 0, z - (q.z + 1) * CH + 1), d = Math.max(dx, dz);
      if (d <= 1) q.sujo = 2; else if (d <= raio) q.sujo ||= 1;
    }
  }
  // recalcula a luz e marca só os pedaços em que ela mudou de verdade
  luz() {
    const { m } = this, a = this._ceu ||= new Uint8Array(m.ceu.length), b = this._fogo ||= new Uint8Array(m.fogo.length), A = N * N;
    a.set(m.ceu); b.set(m.fogo); m.luz();
    for (let i = 0; i < a.length; i++) if (a[i] !== m.ceu[i] || b[i] !== m.fogo[i]) { const c = i % A; this.pedacos[((((c / N) | 0) / CH) | 0) * NC + (((c % N) / CH) | 0)].sujo ||= 1; }
  }
  limpa() {
    let k = 1;
    for (const q of this.pedacos) if (q.sujo === 2) this.refaz(q);
    for (const q of this.pedacos) if (q.sujo === 1 && k-- > 0) this.refaz(q);
  }
  tamanho() {
    const w = innerWidth, h = innerHeight;
    this.w = w; this.h = h;
    this.r.setPixelRatio(this.nitidez); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  camera(dt, heroi) {
    const k = 1 - Math.exp(-dt * 7), t = Math.tan(13 * Math.PI / 180);
    this.giro += (this.giroQuer - this.giro) * (1 - Math.exp(-dt * 9));
    this.zoom += (this.zoomQuer - this.zoom) * (1 - Math.exp(-dt * 10));
    const s = Math.sin(this.giro), co = Math.cos(this.giro);
    this.alvo.x += (heroi.x + co * this.puxa.x + s * this.puxa.y - this.alvo.x) * k;
    this.alvo.z += (heroi.z - s * this.puxa.x + co * this.puxa.y - this.alvo.z) * k;
    this.alvo.y += (heroi.y + .6 - this.alvo.y) * k * .6;
    const alto = Math.max(11.5, 10.5 / this.cam.aspect) * this.zoom, d = alto / Math.min(1, this.zoom) / 2 / t, e = .7;
    this.cam.fov = Math.atan(alto / 2 / d) * 360 / Math.PI;   // aproxima fechando a lente: a câmera não entra nas paredes
    this.cam.position.set(this.alvo.x + s * d * Math.cos(e), this.alvo.y + d * Math.sin(e), this.alvo.z + co * d * Math.cos(e));
    this.cam.near = Math.max(1, d - 26); this.cam.far = d + 50; this.cam.updateProjectionMatrix();
    this.cam.lookAt(this.alvo); this.cam.updateMatrixWorld();
    const [hx, hy] = this.ponto(heroi.x, heroi.y + .8, heroi.z), nd = this.r.getPixelRatio();
    this.cel = this.h / alto;
    // Alguém na frente? Três pontos do corpo; basta um tapado.
    const F = heroi.y, meu = this.fundo(heroi.x, F + .75, heroi.z), o = this.cam.position; this.m.fura = null;
    let tapa = false;
    for (const e of [.25, .8, 1.35]) {
      const d = [heroi.x - o.x, F + e - o.y, heroi.z - o.z], n = Math.hypot(...d), q = this.m.raio([o.x, o.y, o.z], d.map(v => v / n));
      if (q && q.y + 1 > F + .1 && this.fundo(q.x + .5, q.y + .5, q.z + .5) < meu - .35) tapa = true;
    }
    this.forca = (this.forca || 0) + ((tapa ? 1 : 0) - (this.forca || 0)) * (1 - Math.exp(-dt * 10));
    if (this.forca < .02 && !tapa) this.forca = 0;
    const R = this.cel * 2.7, liga = this.forca > 0;
    this.furo.value.set(hx * nd, (this.h - hy) * nd, R * nd, meu - .3); this.veu.value.set(this.forca, Math.floor(F + .1));
    for (const q of this.pedacos) q.veu.visible = q.veuZ.visible = liga && q.chao.visible && Math.abs(q.x * CH + CH / 2 - heroi.x) < 16 && Math.abs(q.z * CH + CH / 2 - heroi.z) < 16;
    const chave = [Math.floor(heroi.x / 2), Math.floor(heroi.z / 2), Math.floor(F + .1)].join();
    if (liga && this.sobDe !== chave) { this.sobDe = chave; this.geo(this.sob, this.m.chaoSob(Math.floor(heroi.x), Math.floor(heroi.z), Math.floor(F + .1), 10)); this.temSob = this.sob.visible; }
    this.sob.visible = liga && !!this.temSob;
    // o dedo atravessa a copa que está semi-transparente
    if (this.forca > .5) this.m.fura = (x, y, z) => { if (this.fundo(x + .5, y + .5, z + .5) > meu - .3) return false; const [a, b] = this.ponto(x + .5, y + .5, z + .5); return Math.hypot(a - hx, b - hy) < R; };
    const T = this.sol.target.position; T.set(Math.round(this.alvo.x), 5, Math.round(this.alvo.z));
    this.sol.position.set(T.x + 13, T.y + 22, T.z - 9);
    const a = Math.max(13, alto * .8 * Math.max(1, Math.min(1.35, this.cam.aspect * .7)));
    const sc = this.sol.shadow.camera; if (Math.abs(sc.right - a) > .5) { sc.left = sc.bottom = -a; sc.right = sc.top = a; sc.updateProjectionMatrix(); }
  }
  raio(px, py) {
    const v = new THREE.Vector3(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam), o = this.cam.position;
    v.sub(o).normalize();
    return [[o.x, o.y, o.z], [v.x, v.y, v.z]];
  }
  ponto(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.cam);
    return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h];
  }

  fundo(x, y, z) { return -new THREE.Vector3(x, y, z).applyMatrix4(this.cam.matrixWorldInverse).z; }

  _heroi() {
    const g = this.heroi = new THREE.Group(), p = this.partes = {};
    this.c.add(g);
    this.vulto = new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: .5, depthFunc: THREE.GreaterDepth, depthWrite: false });
    const cx = (pai, w, h, d, cor, x, y, z) => {
      const geo = new THREE.BoxGeometry(w, h, d), o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cor, transparent: true }));
      o.position.set(x, y, z); o.castShadow = true; o.renderOrder = 6; pai.add(o);
      const v = new THREE.Mesh(geo, this.vulto); v.position.copy(o.position); v.renderOrder = 5; pai.add(v);
      return o;
    };
    const junta = (pai, x, y, z) => { const j = new THREE.Group(); j.position.set(x, y, z); pai.add(j); return j; };
    const corpo = p.corpo = junta(g, 0, 0, 0);
    for (const [k, x] of [['pe', -.12], ['pd', .12]]) { const j = p[k] = junta(corpo, x, .42, 0); cx(j, .2, .3, .22, '#3d5273', 0, -.13, 0); cx(j, .22, .16, .3, '#5b3a22', 0, -.34, .03); }
    cx(corpo, .5, .46, .3, '#e0a63a', 0, .64, 0);                    // colete
    cx(corpo, .16, .44, .31, '#b9b2a2', 0, .64, .005);
    cx(corpo, .52, .07, .32, '#5b3a22', 0, .45, 0);
    cx(corpo, .5, .12, .4, '#2f8f98', 0, .88, .02);                  // cachecol
    cx(corpo, .14, .24, .06, '#2f8f98', .12, .74, .19);
    cx(corpo, .42, .46, .22, '#8a4f2a', 0, .66, -.26);               // mochila
    cx(corpo, .44, .14, .24, '#6d3c1e', 0, .86, -.26); cx(corpo, .1, .1, .04, '#e8c14a', 0, .74, -.38);
    const cab = p.cabeca = junta(corpo, 0, .93, 0);
    cx(cab, .5, .46, .44, '#f0c49a', 0, .24, .02);
    cx(cab, .6, .16, .58, '#f2bd1d', 0, .53, -.02);                  // capuz
    cx(cab, .6, .5, .2, '#f2bd1d', 0, .25, -.21); cx(cab, .08, .46, .5, '#e3ad14', -.27, .23, 0); cx(cab, .08, .46, .5, '#e3ad14', .27, .23, 0);
    cx(cab, .46, .1, .06, '#3a2418', 0, .42, .24);                   // cabelo
    for (const x of [-.11, .11]) cx(cab, .07, .13, .03, '#2a1a14', x, .24, .25);
    for (const [k, x] of [['be', -.33], ['bd', .33]]) { const j = p[k] = junta(corpo, x, .84, 0); cx(j, .16, .28, .2, '#b9b2a2', 0, -.12, 0); cx(j, .17, .14, .21, '#5b3a22', 0, -.32, 0); }
    const f = p.ferramenta = junta(p.bd, 0, -.36, .06);
    cx(f, .06, .06, .7, '#8a5527', 0, 0, .22); p.lamina = cx(f, .09, .62, .1, '#ccd3de', 0, 0, .52); cx(f, .1, .12, .14, '#9aa1b0', 0, 0, .52);
    this.naMao = new THREE.Mesh(this.geoBloco(4), this.matSolto()); this.naMao.scale.setScalar(.3); this.naMao.position.set(0, 0, .16); this.naMao.renderOrder = 6; f.parent.add(this.naMao); this.naMao.position.y = -.4;
  }
  matSolto() { return this._solto || (this._solto = new THREE.MeshLambertMaterial({ map: this.tex, transparent: true, alphaTest: .5 })); }
  geoBloco(b) {
    this._geos ||= {};
    if (this._geos[b]) return this._geos[b];
    const g = new THREE.BoxGeometry(b >= 30 ? .3 : 1, 1, b >= 30 ? .3 : 1), uv = g.attributes.uv, T = INFO[b].t || (b === 31 ? ['tabua', 'tabua', 'tabua'] : ['chama', 'casca', 'casca']);
    for (let f = 0; f < 6; f++) { const [u, v] = uvDe(T[f === 2 ? 0 : f === 3 ? 2 : 1]); for (let k = f * 4; k < f * 4 + 4; k++) uv.setXY(k, u + (.02 + uv.getX(k) * .96) / 8, v + (.02 + uv.getY(k) * .96) / 8); }
    return this._geos[b] = g;
  }
  segura(b) { this.partes.ferramenta.visible = !b; this.naMao.visible = !!b; if (b) this.naMao.geometry = this.geoBloco(b); }

  _mira() {
    // moldura branca com espessura de verdade (linha de 1 ponto some no celular)
    const caixa = (e, cor, op) => {
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthTest: false });
      const a = .5;
      for (const [x, y] of [[a, a], [-a, a], [a, -a], [-a, -a]]) for (let k = 0; k < 3; k++) {
        const o = new THREE.Mesh(new THREE.BoxGeometry(k === 0 ? 1 + e : e, k === 1 ? 1 + e : e, k === 2 ? 1 + e : e), mat);
        k === 0 ? o.position.set(0, x, y) : k === 1 ? o.position.set(x, 0, y) : o.position.set(x, y, 0); o.renderOrder = 9; g.add(o);
      }
      g.mat = mat; g.visible = false; this.c.add(g); return g;
    };
    this.moldura = caixa(.045, '#ffffff', .95);
    this.frente = caixa(.03, '#ffffff', .38);
    this.fantasma = new THREE.Mesh(this.geoBloco(4), new THREE.MeshLambertMaterial({ map: this.tex, transparent: true, opacity: .82, emissive: '#3a3a30', depthTest: false }));
    this.fantasma.renderOrder = 8; this.fantasma.visible = false; this.c.add(this.fantasma);
    this.obra = new THREE.InstancedMesh(this.geoBloco(4), new THREE.MeshLambertMaterial({ map: this.tex, transparent: true, opacity: .72, emissive: '#3a3a30' }), 400);
    this.obra.renderOrder = 8; this.obra.visible = false; this.obra.frustumCulled = false; this.c.add(this.obra);
    // marca no chão, logo abaixo: mostra a que altura o bloco está
    this.prumo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#10202a', transparent: true, opacity: .34, depthWrite: false }));
    this.fio = new THREE.Mesh(new THREE.BoxGeometry(.05, 1, .05), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, depthWrite: false }));
    this.trinca = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, depthWrite: false }));
    for (const o of [this.prumo, this.fio, this.trinca]) { o.visible = false; o.renderOrder = 3; this.c.add(o); }
    this.lugar = new THREE.Vector3(); this.pulso = 0;
  }
  // mostra o cubo na casa c; ele desliza até lá em vez de saltar
  aponta(c, b, dt, progresso = 0) {
    const M = this.moldura, F = this.fantasma;
    if (!c) { M.visible = F.visible = this.prumo.visible = this.fio.visible = this.trinca.visible = false; return; }
    const q = new THREE.Vector3(c[0] + .5, c[1] + .5, c[2] + .5);
    if (!M.visible || this.lugar.distanceTo(q) > 6) this.lugar.copy(q);
    this.lugar.lerp(q, 1 - Math.exp(-dt * 28));
    this.pulso = Math.max(0, this.pulso - dt * 7);
    M.visible = true; M.position.copy(this.lugar); M.scale.setScalar(1.01 + this.pulso * .12);
    M.mat.color.set(b ? '#ffffff' : '#ff5a45');
    F.visible = !!b;
    if (b) { F.geometry = this.geoBloco(b); F.position.copy(this.lugar); F.scale.setScalar(.96); }
    let y = c[1]; while (b && y > 0 && !this.m.em(c[0], y - 1, c[2])) y--;
    const vao = b && c[1] - y > 0;
    this.prumo.visible = this.fio.visible = !!vao;
    if (vao) { this.prumo.position.set(this.lugar.x, y + .03, this.lugar.z); this.fio.position.set(this.lugar.x, (y + c[1]) / 2, this.lugar.z); this.fio.scale.y = c[1] - y; }
    this.trinca.visible = !b && progresso > 0;
    if (this.trinca.visible) { this.trinca.position.copy(q); this.trinca.material.opacity = Math.floor(progresso * 5) / 5 * .55; }
  }

  // mostra de uma vez tudo o que o arrasto vai construir
  planta(L, b) {
    this.obra.visible = !!L; if (!L) return;
    const M = new THREE.Matrix4(); this.obra.geometry = this.geoBloco(b); this.obra.count = Math.min(400, L.length);
    for (let i = 0; i < this.obra.count; i++) this.obra.setMatrixAt(i, M.makeScale(.97, .97, .97).setPosition(L[i][0] + .5, L[i][1] + .5, L[i][2] + .5));
    this.obra.instanceMatrix.needsUpdate = true;
  }

  _graos() {
    const n = this.nGraos = 220;
    this.graos = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .95 }), n);
    this.graos.frustumCulled = false; this.graos.renderOrder = 4; this.c.add(this.graos);
    this.g = Array.from({ length: n }, () => ({ v: 0 })); this.gi = 0;
    const M = new THREE.Matrix4().makeScale(0, 0, 0), k = new THREE.Color('#fff'); for (let i = 0; i < n; i++) { this.graos.setMatrixAt(i, M); this.graos.setColorAt(i, k); }
    this.voam = [];
  }
  grao(x, y, z, vx, vy, vz, cor, vida, tam, peso = 14) {
    const i = this.gi = (this.gi + 1) % this.nGraos;
    Object.assign(this.g[i], { x, y, z, vx, vy, vz, v: vida, t: vida, s: tam, peso });
    this.graos.setColorAt(i, new THREE.Color(cor)); this.graos.instanceColor.needsUpdate = true;
  }
  quebrou(x, y, z, b) {
    const cor = INFO[b].cor || '#6fb03a', R = Math.random;
    for (let k = 0; k < 14; k++) this.grao(x + R(), y + R(), z + R(), (R() - .5) * 4, 2 + R() * 3, (R() - .5) * 4, cor, .5 + R() * .3, .08 + R() * .1);
  }
  pousou(x, y, z, b) {
    const R = Math.random;
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; this.grao(x + .5 + Math.cos(a) * .55, y + .08, z + .5 + Math.sin(a) * .55, Math.cos(a) * 1.6, .6 + R(), Math.sin(a) * 1.6, '#e9e2cf', .3, .07, 3); }
  }
  // o bloco colhido voa para a mochila
  junta(x, y, z, b, chega) {
    if (this.voam.length > 12) return chega();
    const o = new THREE.Mesh(this.geoBloco(b), this.matSolto()); o.scale.setScalar(.34); o.renderOrder = 6; this.c.add(o);
    this.voam.push({ o, a: new THREE.Vector3(x + .5, y + .5, z + .5), t: 0, chega });
  }
  anda(dt, t, h) {
    this.texAgua.offset.set(-t * .06, Math.sin(t * .5) * .02); this.texQueda.offset.y = t * 1.1;
    const M = new THREE.Matrix4();
    this.g.forEach((g, i) => {
      if (g.v <= 0) return;
      g.v -= dt; g.vy -= g.peso * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      const s = g.v <= 0 ? 0 : g.s * Math.min(1, g.v / g.t * 2);
      this.graos.setMatrixAt(i, M.makeScale(s, s, s).setPosition(g.x, g.y, g.z));
    });
    this.graos.instanceMatrix.needsUpdate = true;
    this.voam = this.voam.filter(v => {
      v.t += dt / .42;
      if (v.t >= 1) { this.c.remove(v.o); v.chega(); return false; }
      const e = v.t * v.t; v.o.position.set(v.a.x + (h.x - v.a.x) * e, v.a.y + (h.y + .8 - v.a.y) * e + Math.sin(v.t * Math.PI) * .8, v.a.z + (h.z - v.a.z) * e);
      v.o.rotation.y = v.t * 7; return true;
    });
    // espuma da cachoeira e fagulha das tochas perto
    const R = Math.random;
    if (Math.abs(this.alvo.x - 9) < 18) for (let k = 0; k < 2; k++) this.grao(8.05 + R() * .4, 3.8, 19.6 + R() * 5.6, .4 + R(), 1 + R() * 1.6, (R() - .5), R() < .5 ? '#ffffff' : '#bfeef5', .5, .1 + R() * .12, 6);
    this.tTocha = (this.tTocha || 0) - dt;
    if (this.tTocha < 0) {
      this.tTocha = .12;
      const x = (h.x + (R() - .5) * 18) | 0, z = (h.z + (R() - .5) * 18) | 0;
      for (let y = 3; y < H; y++) if (this.m.em(x, y, z) === B.tocha) this.grao(x + .5, y + .8, z + .5, (R() - .5) * .3, .8, (R() - .5) * .3, '#ffb347', .6, .07, -1);
    }
  }
  desenha() { this.r.render(this.c, this.cam); }
}
