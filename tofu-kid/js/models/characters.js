// Personagens: Tofu Kid e os 4 inimigos do MVP. Cada fábrica devolve um THREE.Group
// com `userData.update(t, dt)` para animação procedural de vitrine.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PAL, mat, mesh, box, cyl, sphere, group, canvasTex, blobShadow } from './util.js';

// ---------- Rosto do Tofu (CanvasTexture com expressões) ----------
export function drawTofuFace(g, w, h, expr = 'normal') {
  g.clearRect(0, 0, w, h);
  const ex = [w * 0.33, w * 0.67], ey = h * 0.52;
  // bochechas
  g.fillStyle = 'rgba(255,143,163,0.75)';
  for (const x of ex) { g.beginPath(); g.ellipse(x + (x < w / 2 ? -22 : 22), ey + 34, 18, 10, 0, 0, 7); g.fill(); }
  g.strokeStyle = PAL.black; g.fillStyle = PAL.black; g.lineCap = 'round'; g.lineWidth = 8;
  if (expr === 'feliz') {
    for (const x of ex) { g.beginPath(); g.arc(x, ey + 8, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  } else if (expr === 'tonto') {
    for (const x of ex) { g.beginPath(); for (let a = 0; a < 12; a += 0.3) g.lineTo(x + Math.cos(a) * a * 1.5, ey + Math.sin(a) * a * 1.5); g.lineWidth = 4; g.stroke(); }
  } else if (expr === 'piscando') {
    for (const x of ex) { g.beginPath(); g.moveTo(x - 14, ey); g.lineTo(x + 14, ey); g.stroke(); }
  } else {
    const r = expr === 'surpreso' ? 20 : 17, ry = expr === 'surpreso' ? 20 : 24;
    for (const x of ex) {
      g.fillStyle = PAL.black; g.beginPath(); g.ellipse(x, ey, r, ry, 0, 0, 7); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x + 6, ey - 9, 6, 0, 7); g.fill();
      g.beginPath(); g.arc(x - 6, ey + 8, 3, 0, 7); g.fill();
    }
    if (expr === 'determinado') {
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(ex[0] - 20, ey - 40); g.lineTo(ex[0] + 18, ey - 28); g.stroke();
      g.beginPath(); g.moveTo(ex[1] + 20, ey - 40); g.lineTo(ex[1] - 18, ey - 28); g.stroke();
    }
  }
  // boca
  g.lineWidth = 5; g.beginPath();
  if (expr === 'surpreso') g.arc(w / 2, ey + 40, 7, 0, 7);
  else g.arc(w / 2, ey + 30, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
}

export function createTofuKid() {
  const root = new THREE.Group();
  const body = new THREE.Group(); // pivot nos pés -> squash & stretch
  root.add(body, blobShadow(0.55));
  const S = 0.62; // lado do cubo

  const torso = mesh(new RoundedBoxGeometry(S, S, S, 3, 0.1), mat(PAL.cream), 0, 0.28 + S / 2, 0);
  body.add(torso);

  // rosto
  let faceCanvas;
  const faceTex = canvasTex(256, 256, (g, w, h) => { faceCanvas = g; drawTofuFace(g, w, h); });
  const face = mesh(new THREE.PlaneGeometry(S * 0.9, S * 0.9),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true }), 0, 0, S / 2 + 0.002);
  torso.add(face);

  // hachimaki
  torso.add(box(S + 0.03, 0.09, S + 0.03, PAL.red, 0, S * 0.3, 0));
  const dot = mesh(new THREE.CircleGeometry(0.045, 16), mat(PAL.white), 0, S * 0.3, S / 2 + 0.017);
  torso.add(dot);
  const tails = [];
  for (const s of [-1, 1]) {
    const chain = new THREE.Group();
    chain.position.set(0.06 * s, S * 0.3, -S / 2 - 0.02);
    let parent = chain;
    for (let i = 0; i < 3; i++) {
      const seg = new THREE.Group();
      seg.add(box(0.07, 0.035, 0.13, PAL.red, 0, 0, -0.065));
      seg.position.z = i === 0 ? 0 : -0.13;
      parent.add(seg); parent = seg;
      tails.push({ seg, s, i });
    }
    torso.add(chain);
  }
  // faixa da cintura
  torso.add(box(S + 0.02, 0.06, S + 0.02, PAL.black, 0, -S * 0.36, 0));

  // braços e pernas (cápsulas) com luvas e tênis turquesa
  const limb = (len) => new THREE.CapsuleGeometry(0.07, len, 3, 8);
  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * (S / 2 + 0.03), 0.28 + S * 0.45, 0);
    arm.add(mesh(limb(0.12), mat(PAL.cream), 0, -0.1, 0), sphere(0.085, PAL.teal, 0, -0.22, 0, 1, {}));
    body.add(arm); arms.push(arm);
    const leg = new THREE.Group(); leg.position.set(s * 0.15, 0.3, 0);
    leg.add(mesh(limb(0.1), mat(PAL.cream), 0, -0.1, 0));
    const shoe = group(box(0.13, 0.08, 0.2, PAL.teal, 0, 0.02, 0.03), box(0.14, 0.03, 0.21, PAL.white, 0, -0.03, 0.03));
    shoe.position.y = -0.24; leg.add(shoe);
    body.add(leg); legs.push(leg);
  }

  let expr = 'normal', blinkT = 3;
  const setExpression = (e) => { expr = e; drawTofuFace(faceCanvas, 256, 256, e); faceTex.needsUpdate = true; };

  root.userData = {
    setExpression,
    mode: 'idle', // 'idle' | 'run'
    update(t, dt) {
      const run = this.mode === 'run';
      const k = run ? Math.sin(t * 14) : 0;
      legs[0].rotation.x = k * 0.9; legs[1].rotation.x = -k * 0.9;
      arms[0].rotation.x = -k * 1.1; arms[1].rotation.x = k * 1.1;
      arms[0].rotation.z = run ? 0 : -0.15; arms[1].rotation.z = run ? 0 : 0.15;
      body.rotation.x = run ? 0.17 : 0;
      body.position.y = run ? Math.abs(Math.sin(t * 14)) * 0.05 : 0;
      body.scale.y = run ? 1 : 1 + Math.sin(t * 3) * 0.03;
      // fitas esvoaçantes
      for (const { seg, s, i } of tails) {
        seg.rotation.x = (run ? 0.9 : 0.25) + Math.sin(t * (run ? 18 : 4) - i) * 0.25 * (i + 1) * 0.5;
        seg.rotation.y = s * 0.35;
      }
      blinkT -= dt;
      if (blinkT <= 0 && expr === 'normal') { setExpression('piscando'); setTimeout(() => setExpression('normal'), 120); blinkT = 2 + Math.random() * 3; }
    },
  };
  return root;
}

// ---------- Inimigos ----------
function eyes(parent, y, z, spread = 0.12, r = 0.05) {
  for (const s of [-1, 1]) {
    parent.add(sphere(r, PAL.white, s * spread, y, z, 1, {}));
    parent.add(sphere(r * 0.55, PAL.black, s * spread, y, z + r * 0.6, 1, {}));
  }
}

export function createOni() {
  const g = group(blobShadow(0.45));
  const b = sphere(0.38, '#E5484D', 0, 0.38, 0, 2, {}); g.add(b);
  for (const s of [-1, 1]) {
    const horn = cyl(0, 0.07, 0.2, '#FFE9B8', s * 0.17, 0.32, 0, 8); horn.rotation.z = -s * 0.35; b.add(horn);
    b.add(box(0.05, 0.07, 0.04, PAL.white, s * 0.08, -0.12, 0.34)); // presas
  }
  eyes(b, 0.05, 0.32);
  b.add(box(0.12, 0.03, 0.04, PAL.black, -0.12, 0.17, 0.33), box(0.12, 0.03, 0.04, PAL.black, 0.12, 0.17, 0.33));
  b.children.at(-2).rotation.z = -0.4; b.children.at(-1).rotation.z = 0.4;
  g.userData.update = (t) => { b.position.y = 0.38 + Math.abs(Math.sin(t * 6)) * 0.08; b.rotation.z = Math.sin(t * 6) * 0.1; };
  return g;
}

export function createDaruma() {
  const g = group(blobShadow(0.4));
  const b = sphere(0.36, PAL.red, 0, 0.4, 0, 2, {}); b.scale.set(1, 1.15, 0.95); g.add(b);
  const face = sphere(0.22, '#FFF1E0', 0, 0.06, 0.2, 2, {}); face.scale.set(1, 0.9, 0.55); b.add(face);
  eyes(b, 0.08, 0.32, 0.08, 0.045);
  b.add(box(0.36, 0.04, 0.05, PAL.gold, 0, -0.18, 0.3)); // detalhe dourado
  g.userData.update = (t) => { const j = Math.max(0, Math.sin(t * 4)); b.position.y = 0.4 + j * 0.35; b.scale.y = 1.15 - (1 - j) * 0.08; };
  return g;
}

export function createOrigamiNinja() {
  const g = group(blobShadow(0.4));
  const navy = { flat: true };
  const body = mesh(new THREE.ConeGeometry(0.32, 0.6, 4), mat('#3B4BA8', navy), 0, 0.3, 0); body.rotation.y = Math.PI / 4;
  const head = mesh(new THREE.OctahedronGeometry(0.22), mat('#2E3A86', navy), 0, 0.78, 0);
  head.add(box(0.3, 0.07, 0.05, PAL.cream, 0, 0.02, 0.15));
  head.add(box(0.05, 0.03, 0.02, PAL.black, -0.06, 0.02, 0.18), box(0.05, 0.03, 0.02, PAL.black, 0.06, 0.02, 0.18));
  const star = mesh(new THREE.OctahedronGeometry(0.1, 0), mat('#F4F0E6', navy), 0.35, 0.55, 0.1); star.scale.z = 0.3;
  g.add(body, head, star);
  g.userData.update = (t) => { star.rotation.z = t * 8; head.rotation.y = Math.sin(t * 1.5) * 0.3; };
  return g;
}

export function createLanternGhost() {
  const g = group(blobShadow(0.35));
  const b = new THREE.Group(); g.add(b);
  const paper = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.55, 12), mat('#FF9A4A', { emissive: '#7a2a00' }), 0, 0, 0);
  paper.scale.set(1, 1, 0.95);
  for (const y of [-0.12, 0, 0.12]) paper.add(mesh(new THREE.TorusGeometry(0.285, 0.012, 4, 16), mat('#C2551F'), 0, y, 0)).children.at(-1).rotation.x = Math.PI / 2;
  b.add(paper, cyl(0.2, 0.2, 0.06, PAL.black, 0, 0.3, 0, 12), cyl(0.2, 0.2, 0.06, PAL.black, 0, -0.3, 0, 12));
  eyes(b, 0.06, 0.25, 0.1, 0.05);
  b.add(box(0.08, 0.14, 0.03, PAL.neonPink, 0, -0.14, 0.27)); // língua
  g.userData.update = (t) => { b.position.y = 1.1 + Math.sin(t * 2) * 0.12; b.rotation.z = Math.sin(t * 1.3) * 0.12; };
  return g;
}

// ---------- Coletáveis ----------
export function createCoin() {
  const shape = new THREE.Shape(); shape.absarc(0, 0, 0.25, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.07, 0, Math.PI * 2, true); shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 16 });
  geo.center();
  const c = mesh(geo, mat(PAL.gold, { emissive: '#4a3000' }));
  const g = group(c);
  g.userData.update = (t) => { c.rotation.y = t * 3; };
  return g;
}

export function createKawarimiLog() {
  const g = group(blobShadow(0.35));
  const log = cyl(0.17, 0.17, 0.6, PAL.wood, 0, 0.18, 0, 10); log.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { const end = mesh(new THREE.CircleGeometry(0.15, 10), mat('#E2B98A'), 0, 0.301 * s, 0); end.rotation.x = -s * Math.PI / 2; log.add(end); }
  g.add(log);
  return g;
}
