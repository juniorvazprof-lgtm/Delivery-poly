// Peças modulares do mundo "Rua Neon" (ref: refs/cidade.jpg).
import * as THREE from 'three';
import { PAL, mat, mesh, box, cyl, group, canvasTex } from './util.js';

function signTex(text, color, bg = '#0d1a1a', w = 256, h = 96) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.font = `bold ${h * 0.55}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4);
    g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.6; g.fillText(text, w / 2, h / 2 + 4);
  });
}

function neonPlane(text, color, w, h) {
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, color) }));
}

export function martStore() {
  const g = group();
  g.add(box(3.4, 2.2, 2, PAL.wall, 0, 1.1, 0));
  g.add(box(3.6, 0.35, 2.2, '#5C5566', 0, 2.35, 0));
  // faixa neon
  for (const y of [1.7, 1.95]) g.add(box(3.62, 0.06, 2.22, '#FFE9F4', 0, y, 0, { emissive: PAL.neonPink }));
  const sign = neonPlane('MART', '#7DFFB0', 1.3, 0.45); sign.position.set(0, 1.82, 1.12); g.add(sign);
  // vitrines
  for (const x of [-1.05, 1.05]) g.add(box(1.0, 1.2, 0.05, '#3E4A63', x, 0.8, 1.01, { emissive: '#101828' }));
  g.add(box(0.8, 1.3, 0.05, '#2F3747', 0, 0.65, 1.01));
  const open = neonPlane('OPEN', '#FF4B5C', 0.45, 0.17); open.position.set(1.15, 0.95, 1.05); g.add(open);
  g.add(acUnit().translateX(0.9).translateY(2.52).translateZ(-0.3));
  return g;
}

export function vendingMachine() {
  const tex = canvasTex(64, 128, (g) => {
    g.fillStyle = '#F2F2F2'; g.fillRect(0, 0, 64, 128);
    const cols = ['#E8262B', '#2EF2FF', '#FFC93C', '#4FB06D', '#FF3FA4'];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { g.fillStyle = cols[(r + c) % 5]; g.fillRect(6 + c * 11, 8 + r * 16, 7, 12); }
    g.fillStyle = '#C0392B'; g.fillRect(4, 80, 56, 30); g.fillStyle = '#222'; g.fillRect(10, 114, 44, 8);
  });
  const g = group(box(0.75, 1.5, 0.6, '#2C3E70', 0, 0.75, 0));
  const front = mesh(new THREE.PlaneGeometry(0.6, 1.25), mat('#ffffff', { map: tex, emissive: '#333333' }), 0, 0.78, 0.301);
  g.add(front);
  return g;
}

export function acUnit() {
  const g = group(box(0.7, 0.45, 0.35, '#D5D2DA', 0, 0.22, 0));
  const fan = mesh(new THREE.CircleGeometry(0.17, 16), mat('#55515F'), -0.1, 0.22, 0.18); g.add(fan);
  for (let a = 0; a < 4; a++) { const b = box(0.3, 0.04, 0.01, '#8B8794', -0.1, 0.22, 0.185); b.rotation.z = (a * Math.PI) / 4; g.add(b); }
  return g;
}

export function utilityPole(h = 5.5) {
  const g = group(cyl(0.09, 0.12, h, '#6D6470', 0, h / 2, 0, 8));
  g.add(box(1.2, 0.08, 0.1, '#5A525E', 0, h - 0.4, 0), box(0.35, 0.4, 0.25, '#7E7682', -0.25, h - 1.3, 0.12));
  return g;
}

/** Fio em catenária entre dois pontos. */
export function wire(a, b, sag = 0.6) {
  const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  return mesh(new THREE.TubeGeometry(curve, 16, 0.015, 4), mat('#1E1A24'));
}

export function pipe(points, r = 0.07) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05);
  return mesh(new THREE.TubeGeometry(curve, 24, r, 8), mat('#4E6A9A'));
}

export function ladder(h = 2.5) {
  const g = group();
  for (const x of [-0.2, 0.2]) g.add(box(0.05, h, 0.05, '#4E4A58', x, h / 2, 0));
  for (let y = 0.25; y < h; y += 0.3) g.add(box(0.4, 0.04, 0.04, '#4E4A58', 0, y, 0));
  return g;
}

export function rooftopBuilding(w = 4, h = 2, d = 2.2) {
  const g = group(box(w, h, d, '#A57E68', 0, h / 2, 0));
  g.add(box(w + 0.1, 0.15, d + 0.1, '#5C5566', 0, h + 0.05, 0)); // parapeito/laje
  g.add(box(0.6, 0.7, 0.05, '#5E5868', w * 0.15, 0.6, d / 2 + 0.01));
  return g;
}

export function sidewalk(len = 20) {
  const g = group(box(len, 0.2, 2.5, '#7A7386', 0, 0.1, 0));
  g.add(box(len, 0.22, 0.2, '#9B94A6', 0, 0.11, 1.25));
  return g;
}

export function street(len = 20) {
  const g = group(box(len, 0.05, 4, PAL.asphalt, 0, 0, 0));
  for (let i = 0; i < 5; i++) g.add(box(1.8, 0.02, 0.28, '#EDEDED', -6, 0.035, -1.4 + i * 0.6));
  for (let x = -len / 2 + 1; x < len / 2; x += 4) g.add(box(1.0, 0.12, 0.25, '#4A4554', x, 0.06, 1.8));
  return g;
}

/** Silhueta de skyline com janelas neon esparsas. */
export function skyline(len = 40, seed = 1) {
  const g = group();
  let x = -len / 2, s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  while (x < len / 2) {
    const w = 1.5 + rnd() * 2.5, h = 3 + rnd() * 6;
    g.add(box(w, h, 1, '#2E2A5E', x + w / 2, h / 2, 0));
    if (rnd() < 0.35) g.add(box(0.15, 0.6, 0.02, rnd() < 0.5 ? PAL.neonPink : PAL.neonCyan, x + w * 0.3, h * 0.7, 0.51, { emissive: '#ffffff' }));
    x += w + rnd() * 0.3;
  }
  return g;
}
