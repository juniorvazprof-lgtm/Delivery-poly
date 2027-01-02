// Render: lê o estado da simulação e desenha. Nenhuma regra de jogo mora aqui.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TREES, COWS, PLACES, PULSE_R, outer } from './sim.js';
import glb from '../assets/models.glb';

const V = (x, y, z) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), S = V(1, 1, 1), UP = V(0, 1, 0), C = new THREE.Color();
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const srnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const time = { value: 0 };

// ---------- texturas pintadas por código
function tile(size, base, paint) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, size, size); paint(g, size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const wrap = (g, s, x, y, r, f) => { for (const ox of [0, -s, s]) for (const oy of [0, -s, s]) if (x + ox > -r && x + ox < s + r && y + oy > -r && y + oy < s + r) f(x + ox, y + oy); };
const grassTex = () => tile(512, '#76b53b', (g, s) => {
  const r = srnd(5);
  for (let i = 0; i < 70; i++) wrap(g, s, r() * s, r() * s, 90, (x, y, q = 40 + (i * 37) % 50) => { const d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, i % 2 ? 'rgba(150,205,70,.28)' : 'rgba(70,140,45,.28)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); });
  for (let i = 0; i < 2600; i++) { const l = 6 + r() * 11, a = (r() - .5) * 1.3, k = ['#5f9f31', '#8ccb47', '#69ac36', '#a2d958', '#549230'][(r() * 5) | 0]; wrap(g, s, r() * s, r() * s, 20, (x, y) => { g.strokeStyle = k; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + a * 3, y - l * .6, x + a * l, y - l); g.stroke(); }); }
});
const dirtTex = () => tile(512, '#c99559', (g, s) => {
  const r = srnd(9);
  for (let i = 0; i < 60; i++) wrap(g, s, r() * s, r() * s, 80, (x, y, q = 34 + (i * 29) % 44) => { const d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, i % 2 ? 'rgba(224,175,112,.45)' : 'rgba(160,108,62,.35)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); });
  for (let i = 0; i < 260; i++) { const q = 1.5 + r() * 4.5, k = ['#b07f4b', '#dcae74', '#a3733f'][(r() * 3) | 0]; wrap(g, s, r() * s, r() * s, 8, (x, y) => { g.fillStyle = 'rgba(90,55,30,.35)'; g.beginPath(); g.ellipse(x + 1, y + 2, q, q * .7, 0, 0, 7); g.fill(); g.fillStyle = k; g.beginPath(); g.ellipse(x, y, q, q * .7, 0, 0, 7); g.fill(); }); }
});
const moonTex = () => tile(512, '#74758c', (g, s) => {
  const r = srnd(13);
  for (let i = 0; i < 90; i++) wrap(g, s, r() * s, r() * s, 90, (x, y, q = 30 + (i * 31) % 60) => { const d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, i % 2 ? 'rgba(150,150,180,.25)' : 'rgba(50,50,80,.25)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); });
  for (let i = 0; i < 46; i++) { const q = 3 + r() * r() * 26; wrap(g, s, r() * s, r() * s, 32, (x, y) => { g.fillStyle = 'rgba(176,178,205,.75)'; g.beginPath(); g.ellipse(x, y - q * .08, q * 1.15, q, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(66,66,92,.9)'; g.beginPath(); g.ellipse(x, y, q, q * .86, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(98,99,126,.9)'; g.beginPath(); g.ellipse(x + q * .1, y + q * .2, q * .8, q * .6, 0, 0, 7); g.fill(); }); }
});
function maskTex(lay) {
  const s = 1024, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), u = v => (v + 48) / 96 * s, k = s / 96, r = srnd(3); g.fillStyle = '#000'; g.fillRect(0, 0, s, s);
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 160; i++) { const x = r() * s, y = r() * s, q = 40 + r() * 90, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, 'rgba(0,70,0,.8)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
  g.lineCap = g.lineJoin = 'round'; g.shadowColor = '#f00'; g.shadowBlur = 9; g.strokeStyle = '#f00';
  const road = (w, ...p) => { g.lineWidth = w * k; g.beginPath(); p.forEach(([x, z], i) => i ? g.lineTo(u(x), u(z)) : g.moveTo(u(x), u(z))); g.stroke(); };
  road(2.5, [-48, 0], [48, 0]); road(2.5, [0, -48], [0, 48]); road(1.5, [-10, -6.4], [-9.6, -3], [-8, 0]); road(2, [12, -7.5], [11.5, -3], [10, 0]); road(1.3, [6, -9], [6.5, -5], [8, 0]); road(2.6, [-11, 16], [-5, 16], [0, 17]); road(1.6, [-6, 15], [-6, 12]); road(1.8, [10, 0], [10, 4]); road(1.8, [0, 10], [4, 10]); road(1.2, [12, -6], [18, -8.5]);
  const xs = lay.plots.map(p => p[0]), e = Math.max(...xs); road(1.3, [10, 3], [10, 16]); road(1.8, [10, 15], [10, 19], [14, 22], [20, 25]); road(1.4, [-4.4, 5], [-1, 5]); road(1.3, [4, 10], [e + 2, 10]); if (e > 15) road(1.3, [17.2, 4], [17.2, 16]);
  g.fillStyle = '#f00'; g.beginPath(); g.arc(u(0), u(0), 3.4 * k, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}
function padTex() { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), r = srnd(4); g.fillStyle = '#77747a'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${r() < .5 ? '40,38,44' : '150,148,155'},.14)`; g.fillRect(r() * 512, r() * 256, 4 + r() * 30, 2 + r() * 8); } g.strokeStyle = '#5c5a60'; g.lineWidth = 3; for (const x of [170, 341]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } g.save(); g.beginPath(); g.rect(0, 0, 512, 256); g.rect(26, 0, 460, 230); g.clip('evenodd'); g.fillStyle = '#eaa81f'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#2e2b2a'; for (let x = -256; x < 512; x += 56) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 28, 256); g.lineTo(x + 284, 0); g.lineTo(x + 256, 0); g.fill(); } g.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function iconTex() { // 0 gota, 1 colher, 2 latido, 3 pegada
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.lineWidth = 5; g.lineJoin = 'round';
  g.fillStyle = '#3db8ff'; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(32, 6); g.bezierCurveTo(40, 22, 52, 30, 50, 42); g.arc(32, 40, 18, .1, Math.PI - .1); g.bezierCurveTo(12, 30, 24, 22, 32, 6); g.stroke(); g.fill();
  g.fillStyle = '#ffc928'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 11 : 25; g.lineTo(96 + Math.cos(a) * r, 33 + Math.sin(a) * r); } g.closePath(); g.stroke(); g.fill();
  g.fillStyle = '#ff5a36'; g.beginPath(); g.arc(160, 32, 27, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '900 42px sans-serif'; g.textAlign = 'center'; g.fillText('!', 160, 47);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(224, 32, 26, 0, 7); g.fill(); g.fillStyle = '#1f6a64'; g.beginPath(); g.ellipse(224, 40, 11, 9, 0, 0, 7); g.fill(); for (const [x, y] of [[210, 28], [219, 20], [230, 20], [238, 28]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// capacete de vidro para sair da redoma
const glass = () => new THREE.MeshLambertMaterial({ color: '#bfefff', transparent: true, opacity: .32, emissive: '#3a8fb0', emissiveIntensity: .5, depthWrite: false });
// ---------- materiais
function paint(o = {}) { // cor de vértice com oclusão pré-calculada; alfa 0 = superfície que brilha
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o.m }); const sway = o.sway || 0, legs = o.legs || 0;
  m.onBeforeCompile = s => {
    s.uniforms.uT = time; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR_ALPHA\n totalEmissiveRadiance += vColor.rgb*(1.-vColor.a)*.85;\n#endif');
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 io = instanceMatrix[3].xyz;
 ${sway ? `float sw = transformed.y*${sway.toFixed(3)}; transformed.x += sin(uT*1.7+io.x*.6+io.z*.4)*sw; transformed.z += cos(uT*1.3+io.z*.7)*sw*.6;` : ''}
 ${legs ? `float lg = max(0., abs(transformed.x)-.18); float lp = uT*20.+position.z*9.+(position.x>0.?3.14:0.)+float(gl_InstanceID)*1.7; transformed.z += sin(lp)*lg*.45; transformed.y += max(0.,cos(lp))*lg*.4;` : ''}
#endif`);
  }; m.customProgramCacheKey = () => 'p' + sway + legs; return m;
}

export class View {
  constructor(canvas, opt) {
    this.opt = opt; this.scU = { value: 600 }; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.setClearColor('#15162b'); r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = true;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#191a33', 62, 130); this.cam = new THREE.PerspectiveCamera(32, 2, 1, 260); this.scale = 1; this.focus = V(0, 0, 0); this.dist = 27; this.zoom = 1; this.shake = 0; this.menuT = 0;
    this.hemi = new THREE.HemisphereLight('#dfeaff', '#a08a58', 2.1); this.sun = new THREE.DirectionalLight('#ffe2ae', 2.9); this.sun.position.set(-34, 52, 26); this.scene.add(this.hemi, this.sun, this.sun.target);
    const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); Object.assign(sc.camera, { left: -40, right: 40, top: 36, bottom: -36, near: 1, far: 130 }); sc.bias = -.0006; sc.normalBias = .05;
    this.tex = { grass: grassTex(), dirt: dirtTex(), moon: moonTex(), pad: padTex(), icons: iconTex() }; this.mat = paint(); this.matSway = paint({ sway: .07 }); this.matTree = paint({ sway: .012 }); this.matBug = paint({ legs: 1 }); this.fades = [];
  }
  async load() {
    const bin = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), g = await new GLTFLoader().parseAsync(bin, ''); this.models = {};
    g.scene.traverse(o => { if (o.isMesh) o.material = this.mat; }); for (const o of [...g.scene.children]) this.models[o.name] = o;
    this.dynamics();
  }
  get(n, mat) { const o = this.models[n].clone(true); if (mat) o.traverse(c => { if (c.isMesh) c.material = mat; }); return o; }
  inst(n, cap, mat = this.mat, geo) { const m = new THREE.InstancedMesh(geo || this.models[n].geometry, mat, cap); m.count = 0; m.frustumCulled = false; this.scene.add(m); return m; }
  put(m, i, x, y, z, ry = 0, s = 1, sx = s, sy = s, sz = s) { M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(sx, sy, sz)); m.setMatrixAt(i, M); }

  // ---------- mundo estático (refeito só quando a redoma expande)
  build(sim) {
    if (this.world) { this.world.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) { o.geometry.dispose(); o.material.dispose(); } }); this.scene.remove(this.world); } const W = this.world = new THREE.Group(); this.scene.add(W); this.fades = []; const lay = sim.lay, R = sim.R, rnd = srnd(77), low = this.opt.quality === 'leve';
    const own = m => (m.userData.own = true, W.add(m), m), shadow = o => (o.traverse(c => { c.castShadow = c.receiveShadow = true; }), o);
    this.mask?.dispose(); this.mask = maskTex(lay);
    const gm = new THREE.MeshLambertMaterial(); const un = this.groundU = { uG: { value: this.tex.grass }, uD: { value: this.tex.dirt }, uM: { value: this.tex.moon }, uK: { value: this.mask }, uR: { value: R } };
    gm.onBeforeCompile = s => { Object.assign(s.uniforms, un); s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=position.xz;');
      s.fragmentShader = 'varying vec2 vW; uniform sampler2D uG,uD,uM,uK; uniform float uR;\n' + s.fragmentShader.replace('#include <map_fragment>', `
        float r=length(vW); vec3 col;
        if(r<uR){ vec3 g=texture2D(uG,vW/5.).rgb; vec4 k=texture2D(uK,vW/96.+.5); g*=mix(.86,1.16,k.g*1.6); float p=smoothstep(.38,.56,k.r+(g.g-.42)*.55); vec3 d=texture2D(uD,vW/5.5).rgb; col=mix(g,d,p); col*=1.-.22*smoothstep(.2,.45,k.r)*(1.-p); col=mix(col,vec3(.16,.32,.3),smoothstep(uR-1.6,uR,r)*.55); }
        else { col=texture2D(uM,vW/17.).rgb*mix(.8,1.25,texture2D(uM,vW/61.).g*2.); col+=vec3(.05,.3,.38)*exp(-(r-uR)*.5)*.5; }
        diffuseColor.rgb=col;`); };
    const gg = new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), gr = own(new THREE.Mesh(gg, gm)); gr.receiveShadow = true;
    const pad = own(new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: this.tex.pad }))); pad.position.set(-11, .03, 14.3); pad.receiveShadow = true;
    const bld = (n, x, z, hw, hd, h, sc = 1) => { const m = paint(); m.transparent = false; const o = shadow(this.get(n, m)); o.position.set(x, 0, z); o.scale.setScalar(sc); W.add(o); this.fades.push({ m, x, z, hw, hd, h, o: 1 }); return o; };
    bld('house', -10, -10, 3.3, 3, 5); bld('barn', 12, -11, 3.5, 2.6, 5.2); bld('silo', 6, -11.5, 1.8, 1.8, 6); bld('workshop', -11, 9, 4, 3, 4.8); this.gen = bld('generator', 0, 0, 1.3, 1.3, 2.5);
    const pads = [PLACES.foguete, PLACES.entrega]; pads.forEach((q, i) => { const o = this.get('pad'); o.position.set(q.x, 0, q.z); o.scale.setScalar(i ? .72 : 1.05); o.traverse(c => { c.receiveShadow = true; }); W.add(o); }); const al = this.get('airlock'); al.position.set(-R, 0, 0); W.add(al);
    this.fades.push({ m: this.rocketMat, x: PLACES.foguete.x, z: PLACES.foguete.z, hw: 1.3, hd: 1.2, h: 7.5, o: 1 });
    this.cows = COWS.map(([x, z], i) => { const o = this.get('cow'); o.position.set(x, 0, z); o.rotation.y = i ? 2.2 : -.7; W.add(o); return o; });
    const many = (n, list, mat = this.mat, sh = true) => { const m = new THREE.InstancedMesh(this.models[n].geometry, mat, list.length); list.forEach((a, i) => this.put(m, i, ...a)); m.castShadow = sh; m.receiveShadow = true; W.add(m); return m; };
    many('tree', TREES.map(([x, z]) => [x, 0, z, rnd() * 6, .95 + rnd() * .3]), this.matTree);
    const fe = [], po = []; for (const f of lay.fences) { const L = f.q - f.p, n = Math.max(1, Math.round(L / 2)), w = L / n; for (let i = 0; i < n; i++) { const a = f.p + w * (i + .5); fe.push(f.h ? [a, 0, f.c, 0, 1, w / 2, 1, 1] : [f.c, 0, a, Math.PI / 2, 1, w / 2, 1, 1]); } for (const e of [f.p, f.q]) po.push(f.h ? [e, 0, f.c] : [f.c, 0, e]); }
    many('fence', fe); many('post', po);
    many('bed', lay.plots.map(([x, z]) => [x, 0, z]), this.mat, false);
    const free = (x, z, m = .5) => { if (pads.some(q => Math.hypot(x - q.x, z - q.z) < 3.6 + m) || (z > 17 && z < 27 && x > 7 && x < 23 && Math.abs(z - 17 - (x - 8) * .62) < 3.2)) return false; if (x > 2.4 && x < 25 && z > 2.4 && z < 17.8) return false; if (Math.abs(x) < 2.1 + m || Math.abs(z) < 2.1 + m || Math.hypot(x, z) < 4) return false; if (x > -16 && x < -3 && z > 5 && z < 18) return false; for (const b of lay.boxes) if (Math.abs(x - b.x) < b.hw + m + .4 && Math.abs(z - b.z) < b.hd + m + .4) return false; if (x > -11.5 && x < -7 && z > -7 && z < 0 || x > 4 && x < 14 && z > -9 && z < 0) return false; return Math.hypot(x, z) < R - 1.5; };
    const scat = (n, m, f) => { const o = []; for (let k = 0; o.length < n && k < n * 20; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (R - 2), x = Math.cos(a) * r, z = Math.sin(a) * r; if (free(x, z, m)) o.push(f(x, z)); } return o; };
    many('tuft', scat(low ? 260 : 900, .1, (x, z) => [x, 0, z, rnd() * 6, .9 + rnd() * .9]), this.matSway, false); many('flower', scat(low ? 60 : 150, .1, (x, z) => [x, 0, z, rnd() * 6, .9 + rnd() * .5]), this.matSway, false); many('rock', scat(16, .6, (x, z) => [x, -.08, z, rnd() * 6, .35 + rnd() * .5]));
    many('bush', [[-14, -6.4], [-13.2, -6.9], [-6.2, -7], [-5.6, -8], [-14, -9], [-14.4, -10.5], [-5.9, -10], [-16.2, 7], [-16.3, 9], [-16, 11], [8.7, -14], [3.3, -12.5], [3.2, -11]].map(([x, z]) => [x, 0, z, rnd() * 6, 1 + rnd() * .5]), this.matSway);
    many('crate', [[-16, 0, 12.6, .2], [-16, 0, 13.5, .5], [-15.9, .7, 12.9, .9], [-5.9, 0, 9.6, .1], [3.6, 0, -9.6, .4]]); many('lamp', [[2.3, 0, 2.3], [-2.3, 0, -2.3], [-6.6, 0, -3.2], [-2.4, 0, 14.4], [2.3, 0, -9]]);
    const ro = [], cr = []; for (let i = 0; i < 70; i++) { const a = rnd() * 6.283, O = outer(sim.exp), near = i < 26, r = near ? R + 2.5 + rnd() * (O - R - 2) : O + 2 + rnd() * 30; ro.push([Math.cos(a) * r, -.15, Math.sin(a) * r, rnd() * 6, near ? .25 + rnd() * .4 : .9 + rnd() * rnd() * 3.2]); } for (let i = 0; i < 26; i++) { const a = i * 2.4 + rnd(), r = outer(sim.exp) + 5 + rnd() * 28; cr.push([Math.cos(a) * r, -.02, Math.sin(a) * r, rnd() * 6, 1.4 + rnd() * 3.6]); } many('rock', ro, this.mat, false); many('crater', cr, this.mat, false);
    many('pylon', Array.from({ length: 18 }, (_, i) => { const a = (i + .5) / 18 * 6.2832; return [Math.cos(a) * R, 0, Math.sin(a) * R, -a]; }), this.mat, false);
    this.domeMesh(R, own); this.refreshShadows();
  }
  refreshShadows() { const on = this.opt.quality !== 'leve'; if (this.r.shadowMap.enabled !== on) { this.r.shadowMap.enabled = on; this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } this.sun.castShadow = on; this.r.shadowMap.needsUpdate = true; }
  domeMesh(R, own) {
    this.domeU ||= { uT: time, uR: { value: R }, uA: { value: 0 }, uHalf: { value: 2.4 }, uOpen: { value: 0 }, uWarn: { value: 0 }, uPow: { value: 1 }, uHa: { value: new THREE.Vector3(0, 0, 0) }, uHb: { value: new THREE.Vector3(0, 0, 0) }, uHit: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -99)) }, uMenu: { value: 0 } }; this.domeU.uR.value = R;
    const m = new THREE.ShaderMaterial({ uniforms: this.domeU, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `precision highp float; varying vec3 vP; uniform vec3 uHa,uHb; uniform float uPow,uT,uR,uA,uHalf,uOpen,uWarn,uMenu; uniform vec4 uHit[6];
      float h1(vec2 p){ return fract(sin(dot(p,vec2(12.7,78.2)))*43758.5); }
      void main(){ float az=atan(vP.z,vP.x); float n=floor(6.28318*uR/1.9); vec2 p=vec2((az/6.28318+.5)*n, vP.y/1.9); vec2 s=vec2(1.,1.7320508);
        vec2 a=mod(p,s)-s*.5, b=mod(p-s*.5,s)-s*.5; vec2 g=dot(a,a)<dot(b,b)?a:b; vec2 id=p-g; vec2 q=abs(g); float e=.5-max(q.x,dot(q,normalize(s)));
        float caz=(id.x/n-.5)*6.28318; float cy=id.y*1.9; float edge=1.-smoothstep(.0,.07,e);
        float al=cos(caz-uA); float lat=sin(caz-uA)*uR; float d=al>0.?length(vec2(lat/uHalf,cy/(uHalf*1.5)))+(h1(floor(id*4.))-.5)*.35:9.;
        if(d<uOpen) discard; if(vP.x<0.&&abs(vP.z)<3.3&&vP.y<4.2) discard; float ha=distance(vP.xz,uHa.xy)-uHa.z*3.4, hb=distance(vP.xz,uHb.xy)-uHb.z*3.; float hh=min(uHa.z>.01?ha:9.,uHb.z>.01?hb:9.); if(vP.y>3.&&hh<0.) discard;
        float hf=exp(-vP.y*.13); float flick=.8+.2*sin(uT*1.4+h1(floor(id*4.))*6.28);
        vec3 c=vec3(.3,.85,1.); float A=(.05+edge*.26*flick)*(hf+.06+uMenu*.5)+ .5*exp(-vP.y*1.6);
        float rim=smoothstep(uOpen+.75,uOpen,d)*step(.01,uOpen); float w=uWarn*smoothstep(1.7,.0,d)*(.55+.45*sin(uT*9.)); c=mix(c,vec3(1.,.45,.15),clamp(rim+w,0.,1.)); A+=rim*(.35+edge*.5)+w*(.3+edge*.5);
        if(vP.y>3.){ float hr=smoothstep(.9,0.,hh); A+=hr*.7; c=mix(c,vec3(1.,.85,.35),hr); } A*=uPow;
        for(int i=0;i<6;i++){ float t=uT-uHit[i].w; if(t<1.){ float dd=distance(vP,uHit[i].xyz); float k=(1.-t)*smoothstep(1.2,.0,abs(dd-t*5.)/1.6); A+=k*(.2+edge*.6); c=mix(c,vec3(.8,1.,1.),k); } }
        gl_FragColor=vec4(c,clamp(A,0.,.85)); }` });
    const g = new THREE.SphereGeometry(R, 72, 14, 0, 6.2832, 0, Math.PI / 2); g.scale(1, .62, 1); this.dome = own(new THREE.Mesh(g, m)); this.dome.renderOrder = 5;
    const gl = own(new THREE.Mesh(new THREE.TorusGeometry(R, .1, 4, 120).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7fe9ff' }))); gl.position.y = .12;
  }
  domeHit(x, z) { const k = this.hitI = ((this.hitI || 0) + 1) % 6, l = Math.hypot(x, z), R = this.domeU.uR.value * .995; this.domeU.uHit.value[k].set(x / l * R, 1.2, z / l * R, time.value); }

  // ---------- elementos móveis, todos reutilizados
  dynamics() {
    const add = o => (this.scene.add(o), o); this.farmer = add(this.get('farmer')); this.farmer.scale.setScalar(1.12); this.fp = n => this.farmer.getObjectByName('farmer_' + n); this.can = this.get('can'); this.hoe = this.get('hoe'); this.pick = this.get('pick'); this.fp('armR').add(this.can, this.hoe, this.pick); this.pick.position.set(-.1, -.62, .1); this.pick.rotation.x = .5;
    this.helmet = new THREE.Mesh(new THREE.SphereGeometry(.46, 14, 10), glass()); this.helmet.position.y = .3; this.fp('head').add(this.helmet); this.rocketMat = paint(); this.rocket = add(this.get('rocket', this.rocketMat)); this.rocket.position.set(PLACES.foguete.x, .1, PLACES.foguete.z); this.pod = add(this.get('pod')); this.pod.visible = false; this.nodesM = this.inst('crystal', 12); this.turB = this.inst('turret', 4); this.turH = this.inst('turret_head', 4, this.mat, this.models.turret.getObjectByName('turret_head').geometry); this.hopen = [0, 0]; this.can.position.set(-.1, -.62, .12); this.hoe.position.set(-.1, -.62, 1.0); this.hoe.rotation.x = -Math.PI / 2 + .25;
    this.bolt = add(this.get('bolt')); this.bolt.scale.setScalar(1.3); this.mech = add(this.get('mech')); this.mech.scale.setScalar(.84); this.mp = {}; this.mech.traverse(o => this.mp[o.name] = o); this.bp = {}; this.bolt.traverse(o => this.bp[o.name] = o); this.legRest = {}; for (const k of ['mech_thighR', 'mech_thighL', 'mech_shinR', 'mech_shinL']) this.legRest[k] = this.mp[k].position.clone();
    this.mech.traverse(o => { if (o.isMesh) o.material = this.mechMat ||= paint(); });
    this.bugs = { operario: this.inst('operario', 140, this.matBug), corredor: this.inst('corredor', 140, this.matBug), corrosivo: this.inst('corrosivo', 140, this.matBug) }; this.giant = add(this.get('gigante', this.giantMat = paint())); this.giant.visible = false; this.core = this.giant.getObjectByName('gigante_core');
    this.soil = this.inst('soil', 96, new THREE.MeshLambertMaterial({ vertexColors: true })); this.crops = {}; for (const n of ['sprout', 'trigo1', 'trigo2', 'repolho1', 'repolho2', 'tomate1', 'tomate2']) { const m = this.crops[n] = this.inst(n, 96, this.matSway); }
    for (const m of [this.soil, ...Object.values(this.crops), ...Object.values(this.bugs)]) m.setColorAt(0, C.set('#fff'));
    this.soil.receiveShadow = true;
    const basic = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, ...o }), flat = g => g.rotateX(-Math.PI / 2);
    // sombras de contato
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const g = sc.getContext('2d'), rg = g.createRadialGradient(32, 32, 4, 32, 32, 31); rg.addColorStop(0, 'rgba(20,14,40,.55)'); rg.addColorStop(.6, 'rgba(20,14,40,.35)'); rg.addColorStop(1, 'rgba(20,14,40,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    this.blobs = this.inst('', 170, basic({ map: new THREE.CanvasTexture(sc), polygonOffset: true, polygonOffsetFactor: -2 }), flat(new THREE.PlaneGeometry(2, 2))); this.blobs.renderOrder = 1;
    this.shots = this.inst('', 90, basic({ color: '#ffe066', blending: THREE.AdditiveBlending }), new THREE.BoxGeometry(.15, .15, 1.5)); this.globs = this.inst('', 24, new THREE.MeshBasicMaterial({ color: '#c8ff3d' }), new THREE.IcosahedronGeometry(.28, 1));
    this.warnG = flat(new THREE.PlaneGeometry(2, 2)); this.warnP = new THREE.InstancedBufferAttribute(new Float32Array(24), 1); this.warnG.setAttribute('aP', this.warnP);
    this.warns = this.inst('', 24, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time }, vertexShader: 'attribute float aP; varying float vQ; varying vec2 vU; void main(){ vQ=aP; vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying float vQ; varying vec2 vU; uniform float uT; void main(){ float r=length(vU); if(r>1.) discard; float ring=smoothstep(.86,.92,r); if(vQ<=1.){ float f=step(r,vQ); gl_FragColor=vec4(mix(vec3(1.,.25,.1),vec3(1.,.9,.2),ring),.22+f*.25+ring*.65); } else { float k=1.-(vQ-1.)*2.; gl_FragColor=vec4(.7,1.,.2,k*(.7-.4*r)); } }' }), this.warnG); this.warns.renderOrder = 2;
    this.dots = this.inst('', 60, basic({ color: '#fff7d0', opacity: .8 }), flat(new THREE.CircleGeometry(.13, 8))); this.dots.renderOrder = 2;
    const mk = (geo, mat, o = 3) => { const m = add(new THREE.Mesh(geo, mat)); m.visible = false; m.renderOrder = o; return m; };
    this.cellBox = mk(flat(new THREE.RingGeometry(.78, .88, 4, 1, Math.PI / 4)), basic({ color: '#ffe15a', opacity: .95, depthTest: false })); this.scoop = mk(flat(new THREE.RingGeometry(.94, 1, 32)), basic({ color: '#ffe15a', opacity: .8, depthTest: false })); this.goal = mk(flat(new THREE.RingGeometry(.35, .48, 20)), basic({ color: '#fff7d0', opacity: .9 }));
    const fl = () => mk(new THREE.ConeGeometry(.5, 2.6, 8, 1, true).rotateX(Math.PI).translate(0, -1.3, 0), basic({ color: '#ff9a2e', opacity: .9, side: THREE.DoubleSide })); this.flR = fl(); this.flP = [fl(), fl(), fl(), fl()]; this.ghost = mk(new THREE.RingGeometry(.55, .7, 24).rotateX(-Math.PI / 2), basic({ color: '#7dffa0', depthTest: false }));
    this.lane = mk(flat(new THREE.PlaneGeometry(4.4, 17)).translate(0, 0, 8.5), basic({ color: '#ff4020', opacity: .3 })); this.aimL = mk(flat(new THREE.PlaneGeometry(.1, 15)).translate(0, 0, 9), basic({ color: '#ffe98a', opacity: .4 })); this.lock = mk(flat(new THREE.RingGeometry(.8, 1, 4)), basic({ color: '#ff5a36', depthTest: false })); this.wave = mk(flat(new THREE.RingGeometry(.82, 1, 48)), basic({ color: '#8ff0ff', blending: THREE.AdditiveBlending })); this.flash = mk(new THREE.IcosahedronGeometry(.36, 0), basic({ color: '#fff1a0', blending: THREE.AdditiveBlending, opacity: .9 }));
    this.heatU = { uH: { value: 0 }, uHot: { value: 0 }, uT: time }; this.heat = mk(flat(new THREE.RingGeometry(1.75, 2.0, 48)), new THREE.ShaderMaterial({ uniforms: this.heatU, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uH,uHot,uT; void main(){ float a=atan(vU.x,-vU.y)/6.28318+.5; float on=step(a,uH); vec3 c=mix(vec3(.35,.95,.6),vec3(1.,.75,.1),smoothstep(.3,.7,uH)); c=mix(c,vec3(1.,.2,.1),max(smoothstep(.7,.95,uH),uHot)); gl_FragColor=vec4(mix(vec3(0.05,.1,.12),c,on),mix(.35,.95,on)*(uHot>.5?.6+.4*sin(uT*18.):1.)); }' }));
    this.beam = mk(new THREE.CylinderGeometry(.12, .12, 20, 6).translate(0, 12.5, 0), basic({ color: '#6fe6ff', opacity: .35, blending: THREE.AdditiveBlending })); this.mark = mk(new THREE.ConeGeometry(.42, .8, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); this.digM = add(this.get('dig')); this.digM.visible = false;
    // partículas e ícones
    const n = this.pn = 420, pg = new THREE.BufferGeometry(); this.pa = { p: new Float32Array(n * 3), c: new Float32Array(n * 4), s: new Float32Array(n) }; this.pv = Array.from({ length: n }, () => ({ l: 0 })); pg.setAttribute('position', new THREE.BufferAttribute(this.pa.p, 3)); pg.setAttribute('c', new THREE.BufferAttribute(this.pa.c, 4)); pg.setAttribute('s', new THREE.BufferAttribute(this.pa.s, 1)); 
    this.parts = add(new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { uS: this.scU }, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 c; attribute float s; varying vec4 v; uniform float uS; void main(){ v=c; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=s*uS/-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec4 v; void main(){ float r=length(gl_PointCoord-.5); if(r>.5) discard; gl_FragColor=vec4(v.rgb,v.a*smoothstep(.5,.32,r));\n#include <colorspace_fragment>\n }' }))); this.parts.frustumCulled = false; this.parts.renderOrder = 6; this.pi = 0;
    const ig = new THREE.BufferGeometry(); this.ia = { p: new Float32Array(120 * 3), k: new Float32Array(120 * 2) }; ig.setAttribute('position', new THREE.BufferAttribute(this.ia.p, 3)); ig.setAttribute('k', new THREE.BufferAttribute(this.ia.k, 2)); this.icons = add(new THREE.Points(ig, new THREE.ShaderMaterial({ uniforms: { uS: this.scU, uI: { value: this.tex.icons } }, transparent: true, depthWrite: false, depthTest: false, vertexShader: 'attribute vec2 k; varying float v; uniform float uS; void main(){ v=k.x; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=k.y*uS/-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float v; uniform sampler2D uI; void main(){ vec4 t=texture2D(uI,vec2((v+gl_PointCoord.x)/4.,1.-gl_PointCoord.y)); if(t.a<.1) discard; gl_FragColor=t;\n#include <colorspace_fragment>\n }' }))); this.icons.frustumCulled = false; this.icons.renderOrder = 8;
  }
  burst(x, y, z, n, col, o = {}) { C.set(col); if (this.opt.quality === 'leve') n = Math.ceil(n * .5); for (let i = 0; i < n; i++) { const k = this.pi = (this.pi + 1) % this.pn, a = Math.random() * 6.283, v = (o.v || 3) * (.4 + Math.random() * .8); this.pv[k] = { l: 1, d: 1 / ((o.life || .6) * (.6 + Math.random() * .7)), vx: Math.cos(a) * v + (o.dx || 0), vz: Math.sin(a) * v + (o.dz || 0), vy: (o.up ?? 3) * (.4 + Math.random()), g: o.g ?? 9, s: (o.s || .25) * (.6 + Math.random() * .8) }; const p = this.pa.p, c = this.pa.c; p[k * 3] = x + (Math.random() - .5) * (o.w || .3); p[k * 3 + 1] = y; p[k * 3 + 2] = z + (Math.random() - .5) * (o.w || .3); const q = .8 + Math.random() * .35; c[k * 4] = C.r * q; c[k * 4 + 1] = C.g * q; c[k * 4 + 2] = C.b * q; c[k * 4 + 3] = 1; } }
  event(e, sim) {
    const B = (...a) => this.burst(...a), f = { trigo: '#ffd24a', repolho: '#8fe05a', tomate: '#ff4a35' };
    switch (e.t) {
      case 'shot': this.flashT = .05; break; case 'hit': B(e.x, .7, e.z, e.k === 'gigante' ? 3 : 4, e.k === 'gigante' ? (e.weak ? '#ffb03a' : '#e9c9a0') : { operario: '#c6e04a', corredor: '#c6e04a', corrosivo: '#c8ff3d' }[e.k], { s: .28 }); if (e.weak) this.shake = Math.max(this.shake, .06); break;
      case 'kill': B(e.x, .5, e.z, e.k === 'gigante' ? 90 : 13, { operario: '#a8c83a', corredor: '#b9d04a', corrosivo: '#c8ff3d', gigante: '#a8c83a' }[e.k], { v: e.k === 'gigante' ? 9 : 4, s: e.k === 'gigante' ? .7 : .36, up: 5 }); if (e.k === 'gigante') this.shake = .8; break;
      case 'domehit': this.domeHit(e.x, e.z); if (!e.soft) B(e.x, 1, e.z, 5, '#9ff2ff', { v: 2 }); break; case 'spark': B(e.x, 1, e.z, 3, '#ffe28a'); break;
      case 'breach': B(e.x, 2, e.z, 70, '#8ff0ff', { v: 9, s: .5, up: 7, life: 1.1, w: 4 }); this.shake = .6; break; case 'sealed': B(e.x, 1, e.z, 50, '#8ff0ff', { v: 4, up: 6, w: 5 }); this.domeHit(e.x, e.z); break;
      case 'splash': B(e.x, .2, e.z, 16, '#c8ff3d', { v: 4, s: .35, up: 4 }); break; case 'mechhit': this.shake = Math.max(this.shake, e.d > 20 ? .6 : .22); B(sim.m.x, 1.8, sim.m.z, 8, '#ffcf5a', { v: 5 }); break; case 'mechdown': B(e.x, 2, e.z, 40, '#57504d', { v: 3, s: .8, up: 5, g: -1, life: 1.4 }); this.shake = .6; break;
      case 'stomp': this.shake = Math.max(this.shake, .35); B(e.x, .2, e.z, 24, '#b7a98a', { v: 8, s: .5, up: 2 }); break; case 'exposed': this.shake = .4; B(e.x, .5, e.z, 26, '#ffb03a', { v: 6, s: .45 }); break; case 'genhit': B(0, 1.8, 0, 6, '#6fe6ff'); break;
      case 'mine': B(e.x, .8, e.z, 9, '#8ff0ff', { v: 3, s: .28, up: 4 }); B(e.x, .3, e.z, 5, '#85879c', { s: .3 }); this.workT = .25; break; case 'crystal': B(e.x, .8, e.z, 26, '#59e0ff', { v: 4, s: .4, up: 6 }); break; case 'fuel': B(0, 2, 0, 34, '#59e0ff', { v: 3, up: 7, s: .4 }); break; case 'load': B(21, 2, 23.5, 14, '#f0c040', { up: 4 }); break; case 'launch': this.shake = .5; break; case 'land': B(e.x, .2, e.z, 30, '#d8d0c4', { v: 7, s: .7, up: 1.5, g: 1, life: 1 }); this.shake = .35; break;
      case 'pulse': this.waveT = 0; this.wx = e.x; this.wz = e.z; this.shake = Math.max(this.shake, .25); break; case 'dash': B(e.x, .3, e.z, 18, '#d8c39a', { v: 3, s: .55, up: 2 }); break; case 'poof': B(e.x, .4, e.z, 12, '#ffffff', { v: 2, s: .4, g: 0 }); break;
      case 'farm': B(e.x, .3, e.z, e.type === 'colher' ? 7 : 5, { arar: '#8a5a34', plantar: '#e8c98a', regar: '#5cc4ff', colher: f[e.crop] }[e.type], { v: 1.6, s: .2, up: 3 }); this.workT = .25; break; case 'found': B(e.x, .4, e.z, 20, '#ffd23f', { up: 6 }); break; case 'croplost': B(e.x, .5, e.z, 8, '#6a7a2a'); break; case 'sell': B(sim.p.x, 2, sim.p.z, 24, '#ffd23f', { up: 6 }); break; case 'ouch': B(e.x, 1.2, e.z, 7, '#ffffff'); break; case 'bark': this.barkT = .9; break; case 'fixed': B(e.x, 2, e.z, 26, '#ffd23f', { up: 5 }); break;
    }
  }
  resize(w, h) { this.w = w; this.h = h; this.px(); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  px() { const cap = this.opt.quality === 'leve' ? 1 : 1.5, d = this.dpr = Math.min(window.devicePixelRatio || 1, cap) * this.scale; this.r.setPixelRatio(d); this.r.setSize(this.w, this.h, false); this.scU.value = this.h * d / (2 * Math.tan(16 * Math.PI / 180)); }
  ground(sx, sy) { const v = V(sx / this.w * 2 - 1, 1 - sy / this.h * 2, .5).unproject(this.cam).sub(this.cam.position), t = -this.cam.position.y / v.y; return t > 0 ? { x: this.cam.position.x + v.x * t, z: this.cam.position.z + v.z * t } : null; }
  screen(x, y, z) { const v = P.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z > 1]; }

  cells(sim) { // só reenvia quando algo mudou (no máximo 6x por segundo)
    const n = {}; for (const k in this.crops) n[k] = 0; let ic = 0; const ip = this.ia.p, ik = this.ia.k;
    sim.cells.forEach((c, i) => {
      this.put(this.soil, i, c.x, .03, c.z, 0, 1, 1, c.s ? 1 : .12, 1); this.soil.setColorAt(i, C.set(c.s === 0 ? '#a9a552' : c.w ? '#5f3c25' : '#a06a3d'));
      if (c.s !== 2) return; const k = c.g < .22 ? 'sprout' : c.crop + (c.g < .68 ? 1 : 2), m = this.crops[k], ripe = c.g >= 1, s = k === 'sprout' ? .8 + c.g * 2 : c.g < .68 ? .75 + (c.g - .22) * .7 : ripe ? 1.08 : .62 + (c.g - .68) * 1.1, j = n[k]++;
      this.put(m, j, c.x, .06, c.z, (i * 7) % 4 * 1.57, s); m.setColorAt(j, c.hp < .99 ? C.set('#c9a46a') : ripe || c.g < .68 ? C.set('#ffffff') : C.set('#a8d08a'));
      if ((!c.w && !ripe || ripe) && ic < 110) { ip.set([c.x, ripe ? 1.75 : 1.1, c.z], ic * 3); ik.set([ripe ? 1 : 0, ripe ? .42 : .5], ic * 2); ic++; }
    });
    this.soil.count = sim.cells.length; for (const m of [this.soil, ...Object.values(this.crops)]) { if (m !== this.soil) m.count = n[Object.keys(this.crops).find(k => this.crops[k] === m)]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.ic = ic;
  }
  draw(sim, dt, al, st) {
    const calm = sim.phase === 'dia' || sim.phase === 'calma', ip = (o, k) => o['p' + k] === undefined ? o[k] : lerp(o['p' + k], o[k], al); time.value += st.paused ? 0 : dt; const T = time.value, m = sim.m, p = sim.p, body = sim.in ? m : p;
    const mxp = ip(m, 'x'), mzp = ip(m, 'z'), pxp = sim.in ? mxp : ip(p, 'x'), pzp = sim.in ? mzp : ip(p, 'z');
    if ((this.cellT = (this.cellT || 0) - dt) <= 0 || this.cellN !== sim.cells.length) { this.cellT = .16; this.cellN = sim.cells.length; this.cells(sim); }
    // fazendeiro
    const F = this.farmer, v = Math.hypot(p.vx, p.vz); F.visible = !sim.in; F.position.set(pxp, 0, pzp); F.rotation.y = p.dir; this.wk = (this.wk || 0) + v * dt * 2.1; const sw = Math.sin(this.wk) * Math.min(1, v / 3.5) * .85; const act = (st.action && sim.ctx?.hold || this.workT > 0) && !sim.in && sim.ctx ? sim.ctx.id : null, wr = act && !sim.ctx.panel ? Math.sin(T * 13) : 0;
    this.fp('legR').rotation.x = sw; this.fp('legL').rotation.x = -sw; this.workT = Math.max(0, (this.workT || 0) - dt); this.fp('armR').rotation.x = act ? (act === 'minerar' || act === 'arar' ? -2.2 + Math.sin((1 - this.workT / .25) * 1.57) * 1.6 : -.95 + wr * .35) : -sw * .9; this.fp('armL').rotation.x = act === 'arar' ? -.8 + wr * .35 : sw * .9; F.position.y = Math.abs(Math.cos(this.wk)) * .05 * Math.min(1, v / 3); F.rotation.x = act === 'colher' || act === 'plantar' ? .22 : 0; F.rotation.z = p.stun > 0 ? Math.sin(T * 30) * .15 : 0; this.fp('head').rotation.x = Math.sin(T * 1.8) * .03; const held = act || (!sim.in && calm && !st.menu ? { enxada: 'arar', regador: 'regar' }[sim.tool] : null); this.can.visible = held === 'regar'; this.hoe.visible = held === 'arar' || act === 'cavar' || act === 'consertar'; this.pick.visible = sim.ctx?.id === 'minerar'; if (this.pick.visible) this.hoe.visible = this.can.visible = false; this.helmet.visible = Math.hypot(pxp, pzp) > sim.R - 1.5;
    // Bolt
    const b = sim.bolt, bp = this.bp, bx = ip(b, 'x'), bz = ip(b, 'z'), g = Math.min(1, b.v / 3); this.bolt.position.set(bx, Math.abs(Math.sin(T * 13)) * .07 * g, bz); this.bolt.rotation.y = b.dir; for (const [k, o] of [['FR', 0], ['BL', .4], ['FL', 3.1], ['BR', 3.5]]) bp['bolt_leg' + k].rotation.x = Math.sin(T * 13 + o) * .75 * g + (b.dig && k[0] === 'F' ? Math.sin(T * 20 + o) * .7 : 0); bp.bolt_tail.rotation.y = Math.sin(T * (calm ? 11 : 4)) * .5; this.barkT = Math.max(0, (this.barkT || 0) - dt); bp.bolt_head.rotation.x = b.dig ? .5 : this.barkT > 0 ? -.35 + Math.sin(T * 24) * .15 : Math.sin(T * 2) * .06;
    // Ferrugem
    const G = this.mech, mp = this.mp, mv = Math.hypot(m.vx, m.vz), down = sim.mechHp <= 0; this.mk = (this.mk || 0) + Math.min(mv, 8) * dt * 1.15; const k = Math.min(1, mv / 3), s1 = Math.sin(this.mk), boot = this.boot = lerp(this.boot ?? 0, sim.in ? 1 : 0, 1 - Math.exp(-5 * dt));
    for (const [n, q] of [['R', s1], ['L', -s1]]) { mp['mech_thigh' + n].rotation.x = -q * .5 * k - .05; mp['mech_shin' + n].rotation.x = Math.max(0, q) * .55 * k + .05; }
    G.position.set(mxp, (down ? -.35 : Math.abs(Math.cos(this.mk)) * .1 * k) - (1 - boot) * .08, mzp); G.rotation.y = m.dir; const sh = m.hitT > 0 ? Math.sin(T * 60) * .04 : 0; G.rotation.z = (down ? .12 : 0) + sh + s1 * .025 * k; mp.mech_cab.rotation.y = m.aim - m.dir; mp.mech_cab.rotation.x = down ? .14 : sim.in ? Math.sin(T * 24) * .002 : 0; this.brl = (this.brl || 0) + m.spin * dt * 24; mp.mech_barrel.rotation.z = this.brl; mp.mech_gun.position.z = lerp(mp.mech_gun.position.z, this.flashT > 0 ? -.14 : 0, .5); mp.mech_shovel.rotation.x = lerp(mp.mech_shovel.rotation.x, sim.in && st.action && calm ? .32 + Math.sin(T * 10) * .15 : 0, .2); this.mechMat.emissive.setRGB(m.hitT > 0 ? .35 : m.hot ? .18 + .1 * Math.sin(T * 16) : 0, 0, 0);
    this.flashT = (this.flashT || 0) - dt; const ca = Math.cos(m.aim), sa = Math.sin(m.aim); this.flash.visible = this.flashT > 0; this.flash.position.set(mxp - 1.0 * ca + 1.35 * sa, 2.07, mzp + 1.0 * sa + 1.35 * ca); this.flash.rotation.z = Math.random() * 6; this.flash.scale.setScalar(.7 + Math.random() * .7);
    const fight = sim.in && (!calm || m.heat > .02); this.heat.visible = fight; this.heat.position.set(mxp, .07, mzp); this.heatU.uH.value = m.heat; this.heatU.uHot.value = m.hot ? 1 : 0; this.aimL.visible = sim.in && !!st.aiming; this.aimL.position.set(mxp, .1, mzp); this.aimL.rotation.y = m.aim; const tg = sim.target; this.lock.visible = !!tg && sim.in; if (tg) { this.lock.position.set(tg.x, .12, tg.z); this.lock.scale.setScalar(tg.r + .5); this.lock.rotation.y = T * 2; }
    // insetos
    const nb = { operario: 0, corredor: 0, corrosivo: 0 }; let bl = 0, big = null; const blob = (x, z, r) => { if (bl < 170) this.put(this.blobs, bl++, x, .045, z, 0, r); };
    for (const e of sim.enemies) { const x = ip(e, 'x'), z = ip(e, 'z'); if (e.k === 'gigante') { big = e; blob(x, z, 4); continue; } const i = nb[e.k]++, im = this.bugs[e.k]; this.put(im, i, x, e.stun > 0 ? .15 : Math.abs(Math.sin(T * 9 + e.ph)) * .05, z, e.dir + (T - (e.chew || -9) < .1 ? Math.sin(T * 30) * .15 : 0), { operario: 1.3, corredor: 1.3, corrosivo: 1.25 }[e.k]); im.setColorAt(i, e.hit > 0 ? C.setRGB(4, 4, 4) : e.stun > 0 ? C.setRGB(.7, 1.1, 1.6) : C.setRGB(1, 1, 1)); blob(x, z, e.r * 1.5); }
    for (const n in nb) { const im = this.bugs[n]; im.count = nb[n]; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
    this.giant.visible = !!big; this.lane.visible = !!big && big.st === 'mirar'; if (big) { const x = ip(big, 'x'), z = ip(big, 'z'), mv = Math.hypot(big.vx, big.vz), ex = big.st === 'exposto'; this.giant.position.set(x, ex ? -.35 : Math.abs(Math.sin(T * (big.st === 'investir' ? 14 : 5))) * .16 * Math.min(1, mv), z); this.giant.rotation.set(big.st === 'mirar' ? -.14 : ex ? .12 : 0, big.dir + (big.st === 'mirar' ? Math.sin(T * 40) * .03 : 0), 0); const c = ex ? 1.35 + Math.sin(T * 12) * .2 : .55; this.core.scale.setScalar(c); this.giantMat.emissive.setScalar(big.hit > 0 ? (ex ? .35 : .07) : 0); this.lane.position.set(x, .08, z); this.lane.rotation.y = big.ca || 0; this.lane.material.opacity = .22 + .16 * Math.sin(T * 18); }
    if (!sim.in) blob(pxp, pzp, .6); blob(bx, bz, .5); blob(mxp, mzp, 1.75); for (const c of COWS) blob(c[0], c[1], 1); this.blobs.count = bl; this.blobs.instanceMatrix.needsUpdate = true;
    sim.bullets.forEach((q, i) => this.put(this.shots, i, q.x, q.low ? 1.1 : lerp(.8, 2.05, clamp((q.t - .3) / .32, 0, 1)), q.z, Math.atan2(q.vx, q.vz))); this.shots.count = sim.bullets.length; this.shots.instanceMatrix.needsUpdate = true;
    let gi = 0; sim.acid.forEach((a, i) => { const q = a.t / a.T; this.put(this.warns, i, a.x, .09, a.z, 0, a.r); this.warnP.array[i] = q <= 1 ? q : 1 + (a.t - a.T) / 1.2; if (q < 1) this.put(this.globs, gi++, lerp(a.sx, a.x, q), .6 + Math.sin(q * Math.PI) * 5, lerp(a.sz, a.z, q), 0, 1 + q * .5); }); this.warns.count = sim.acid.length; this.globs.count = gi; this.warns.instanceMatrix.needsUpdate = this.globs.instanceMatrix.needsUpdate = this.warnP.needsUpdate = true;
    // ajudas no chão
    const cx = sim.ctx, cell = cx?.cell; this.cellBox.visible = !!cell && !sim.in; if (cell) { this.cellBox.material.color.set(cx.off ? '#ff8a5a' : '#ffe15a'); this.cellBox.position.set(cell.x, .25, cell.z); this.cellBox.scale.setScalar(1 + Math.sin(T * 6) * .04); } this.scoop.visible = sim.in && calm && !!cell; if (this.scoop.visible) { const [wx, wz] = sim.workPoint(); this.scoop.position.set(wx, .25, wz); this.scoop.scale.setScalar(sim.up.agro ? 2.9 : 2); }
    let di = 0; if (sim.route) { let x = body.x, z = body.z, off = .9; for (const q of sim.route.path) { const l = Math.hypot(q.x - x, q.z - z); for (let a = off; a < l && di < 60; a += .9) this.put(this.dots, di++, x + (q.x - x) * a / l, .1, z + (q.z - z) * a / l); x = q.x; z = q.z; } this.goal.position.set(x, .1, z); this.goal.scale.setScalar(1 + Math.sin(T * 7) * .12); } this.goal.visible = !!sim.route; this.dots.count = di; this.dots.instanceMatrix.needsUpdate = true;
    const [, ob] = st.menu ? [0, null] : sim.objective(); this.mark.visible = !!ob && Math.hypot(ob.x - body.x, ob.z - body.z) > 2.2; if (ob) this.mark.position.set(ob.x, (ob === sim.m ? 4.6 : ob === sim.breach ? 5.5 : 3) + Math.sin(T * 4) * .25, ob.z), this.mark.rotation.y = T * 2; this.digM.visible = !!sim.dig; if (sim.dig) this.digM.position.set(sim.dig.x, 0, sim.dig.z);
    if (this.waveT !== undefined && this.waveT < 1) { this.waveT += dt * 2.6; this.wave.visible = this.waveT < 1; this.wave.position.set(this.wx, .5, this.wz); this.wave.scale.setScalar(.5 + this.waveT * PULSE_R); this.wave.material.opacity = 1 - this.waveT; }
    this.ships(sim, dt, T, st);
    this.cows?.forEach((c, i) => { c.getObjectByName('cow_head').rotation.x = sim.milk[i] ? .55 + Math.sin(T * 2 + i) * .12 : Math.sin(T * .8 + i) * .1; });
    this.beam.visible = sim.genHp > 0 && sim.fuel > 0; this.beam.material.opacity = .22 + .1 * Math.sin(T * 3) * (sim.genHp < 100 ? 2 : 1);
    // ícones
    let ic = this.ic || 0; const A = this.ia, ico = (x, y, z, k, s) => { A.p.set([x, y, z], ic * 3); A.k.set([k, s], ic * 2); ic++; }; if (this.barkT > 0) ico(bx, 1.9, bz, b.mode === 'alerta' ? 2 : 3, .75); if (calm && !st.menu) sim.milk.forEach((q, i) => q && ico(COWS[i][0], 2.6, COWS[i][1], 3, .6)); const ge = this.icons.geometry; ge.setDrawRange(0, ic); ge.attributes.position.needsUpdate = ge.attributes.k.needsUpdate = true;
    // partículas
    const a = this.pa; if (!st.paused) for (let i = 0; i < this.pn; i++) { const q = this.pv[i]; if (q.l <= 0) { a.s[i] = 0; continue; } q.l -= dt * q.d; q.vy -= q.g * dt; a.p[i * 3] += q.vx * dt; a.p[i * 3 + 1] = Math.max(.05, a.p[i * 3 + 1] + q.vy * dt); a.p[i * 3 + 2] += q.vz * dt; a.s[i] = q.s * Math.min(1, q.l * 2); a.c[i * 4 + 3] = Math.min(1, q.l * 2); } const pg = this.parts.geometry.attributes; pg.position.needsUpdate = pg.c.needsUpdate = pg.s.needsUpdate = true;
    // redoma
    const u = this.domeU, br = sim.breach; u.uOpen.value = br && br.open > 0 ? br.open : 0; u.uWarn.value = br && sim.phase === 'alerta' ? 1 : 0; if (br) { u.uA.value = br.a; u.uHalf.value = br.half; } u.uMenu.value = st.menu ? 1 : 0; u.uPow.value = sim.fuel > 25 ? 1 : sim.fuel > 0 ? .75 + .25 * Math.sin(T * 7) : .35;
    // clima
    const mood = this.mood = lerp(this.mood ?? 0, calm || st.menu ? 0 : 1, 1 - Math.exp(-1.5 * dt)); this.sun.color.setRGB(1, lerp(.77, .5, mood), lerp(.44, .5, mood)); this.sun.intensity = lerp(3.1, 2.1, mood); this.hemi.color.setRGB(lerp(.74, .52, mood), lerp(.83, .56, mood), lerp(1, 1, mood)); this.hemi.intensity = lerp(2.1, 1.9, mood);
    // prédio que cobre o personagem fica translúcido
    for (const f of this.fades) { const hide = !st.menu && Math.abs(pxp - f.x) < f.hw + .9 && pzp < f.z && pzp > f.z - f.hd - f.h * .95; f.o = lerp(f.o, hide ? .28 : 1, 1 - Math.exp(-9 * dt)); const t = f.o < .985; if (f.m.transparent !== t) { f.m.transparent = t; f.m.needsUpdate = true; } f.m.opacity = t ? f.o : 1; }
    this.camera(sim, dt, st, pxp, pzp, body); this.r.render(this.scene, this.cam);
  }
  ships(sim, dt, T, st) { // foguete de carga, cápsula, cristais e torretas
    const r = sim.rocket, o = sim.order, F = PLACES.foguete, D = PLACES.entrega, go = r.st === 'sobe', land = r.st === 'desce'; this.rocket.visible = r.st !== 'fora'; this.rocket.position.set(F.x + (go && r.t < 1 ? Math.sin(T * 70) * .04 : 0), .1 + r.y, F.z); const flame = (m, on, x, y, z, s) => { m.visible = on; if (on) { m.position.set(x, y, z); const q = s * (.8 + Math.random() * .5); m.scale.set(s, q, s); } };
    const fr = go || (land && r.t > .6 && r.y > .02); flame(this.flR, fr, F.x, r.y + .8, F.z, 1.35 + (land ? r.t * .12 : .3)); if (!st.paused && fr && r.y < 12 && Math.random() < .7) this.burst(F.x, Math.max(.3, r.y * .3), F.z, 3, '#d9d2c8', { v: 6, s: .9, up: 1, g: -1, life: 1.1, w: 1.5 });
    const po = o && o.st !== 'vem'; this.pod.visible = !!po; const fp = po && (o.st === 'sobe' || (o.st === 'desce' && o.t > 1)); if (po) { this.pod.position.set(D.x, .1 + o.y, D.z); this.pod.rotation.z = o.st === 'desce' ? Math.sin(T * 3) * .05 * Math.min(1, o.y / 8) : 0; if (!st.paused && fp && o.y < 9 && Math.random() < .7) this.burst(D.x, .3, D.z, 3, '#d9d2c8', { v: 6, s: .7, up: .8, g: -1, life: .9, w: 2 }); } this.flP.forEach((m, i) => flame(m, !!fp, D.x + (i % 2 ? 1.05 : -1.05), (o?.y || 0) + .6, D.z + (i > 1 ? 1.05 : -1.05), .5 + (o?.st === 'desce' ? o.t * .07 : .2)));
    const hat = (i, on, x, z, u) => { this.hopen[i] = lerp(this.hopen[i], on ? 1 : 0, 1 - Math.exp(-6 * dt)); u.value.set(x, z, this.hopen[i]); }; hat(0, go || (land && r.y > 4), F.x, F.z, this.domeU.uHa); hat(1, po && (o.st === 'sobe' || o.y > 12), D.x, D.z, this.domeU.uHb);
    let n = 0; for (const c of sim.nodes) if (c.hp > 0) this.put(this.nodesM, n++, c.x, 0, c.z, c.x * 3, .75 + c.hp * .14); this.nodesM.count = n; this.nodesM.instanceMatrix.needsUpdate = true; sim.turrets.forEach((t, i) => { this.put(this.turB, i, t.x, 0, t.z); this.put(this.turH, i, t.x, 1, t.z, t.aim); }); this.turB.count = this.turH.count = sim.turrets.length; this.turB.instanceMatrix.needsUpdate = this.turH.instanceMatrix.needsUpdate = true;
    this.ghost.visible = sim.inv.torreta > 0 && !sim.in && !st.menu; if (this.ghost.visible) this.ghost.position.set(sim.p.x + Math.sin(sim.p.dir) * 1.4, .15, sim.p.z + Math.cos(sim.p.dir) * 1.4);
  }
  camera(sim, dt, st, x, z, body) {
    const war = sim.phase === 'invasao' || sim.phase === 'alerta', c = this.cam; if (st.menu) { this.menuT += dt; const a = .55 + Math.sin(this.menuT * .05) * .25; c.position.set(Math.sin(a) * 42 - 3, 21, Math.cos(a) * 42); c.lookAt(5, 1, -2); this.focus.set(x, 0, z); this.snapCam = true; return; }
    const e = (r) => 1 - Math.exp(-r * dt); let ax = body.vx * .3, az = body.vz * .3; if (sim.in && st.aiming) { ax += Math.sin(sim.m.aim) * 3; az += Math.cos(sim.m.aim) * 3; } if (war && sim.in) { let t = sim.breach, bd = 20; for (const q of sim.enemies) { const d = Math.hypot(q.x - x, q.z - z); if (q.inside && d < bd) { bd = d; t = q; } } const dx = t.x - x, dz = t.z - z, l = Math.hypot(dx, dz) || 1, k = Math.min(1, l / 6); ax += dx / l * 2.5 * k; az += dz / l * (dz > 0 ? 6 : 2.5) * k; } // ameaça ao sul não pode ficar sob os controles
    this.ahead ||= V(0, 0, 0); this.ahead.x = lerp(this.ahead.x, ax, e(3)); this.ahead.z = lerp(this.ahead.z, az, e(3));
    const d = (sim.in ? (war ? 41 : 34) : war ? 32 : 24.5) * this.zoom * clamp(1.15 / c.aspect, 1, 1.6); if (this.snapCam) { this.snapCam = false; this.dist = d; this.focus.set(x, 0, z); } this.dist = lerp(this.dist, d, e(2.2)); this.focus.x = lerp(this.focus.x, x, e(9)); this.focus.z = lerp(this.focus.z, z, e(9)); this.shake = Math.max(0, this.shake - dt * 1.3); const s = this.opt.shake ? this.shake * this.shake * 1.6 : 0, q = () => (Math.random() - .5) * s, fx = this.focus.x + this.ahead.x + q(), fz = this.focus.z + this.ahead.z + q(), P0 = 48 * Math.PI / 180;
    c.position.set(fx, .8 + Math.sin(P0) * this.dist + q(), fz + Math.cos(P0) * this.dist); c.lookAt(fx, .8, fz); c.updateMatrixWorld();
  }
}
