// Camera em primeira pessoa: teclado/mouse no computador, direcional + arrastar no celular.
import * as T from '../vendor/three.js';
import { pref } from './qualidade.js'; import { som } from './som.js';
export const cam = new T.PerspectiveCamera(62, 1, .03, 60); cam.rotation.order = 'YXZ';
export const J = { livre: false, yaw: 0, pitch: 0, offY: 0, offP: 0, foco: null, aoTocar: null, limOlhar: [.7, .5] };
// obstaculos [x0,x1,z0,z1]
const OBS = [[-1.65, 1.45, -2.72, -1.98], [-1.65, 1.45, -4.34, -3.60], [-2.7, 1.2, -6, -5.2], [3.28, 4, -4.25, -1.25], [3.45, 4, -5.8, -4.3], [-4, -3.32, -3.25, -1.25], [-4, -3.36, -5.25, -3.6], [-1.2, 3.85, -.60, 0], [-.55, -.15, -1.06, -.66], [.52, .92, -1.06, -.66], [1.6, 2.0, -1.06, -.66], [2.75, 3.15, -1.06, -.66], [-3.92, -3.5, -.65, 0]];
const teclas = {}, jo = { id: null, x0: 0, y0: 0, x: 0, y: 0 }, ol = { id: null }; let passo = 0; const vel = new T.Vector2();
export function controles(tela, dir, bola) {
  addEventListener('keydown', e => { if (e.target.matches?.('input,button') && e.code === 'Space') return; teclas[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); addEventListener('keyup', e => teclas[e.code] = 0); addEventListener('blur', () => { for (const k in teclas) teclas[k] = 0; });
  tela.addEventListener('pointerdown', e => { try { tela.setPointerCapture(e.pointerId); } catch { /* ponteiro ja solto */ }
    if (e.pointerType !== 'mouse' && J.livre && jo.id === null && e.clientX < innerWidth * .42 && e.clientY > innerHeight * .4) { Object.assign(jo, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0, t: performance.now() }); dir.style.cssText = `left:${e.clientX - 56}px;top:${e.clientY - 56}px;bottom:auto;opacity:1`; return; }
    if (ol.id === null) Object.assign(ol, { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, t: performance.now() }); });
  tela.addEventListener('pointermove', e => {
    if (e.pointerId === jo.id) { let x = (e.clientX - jo.x0) / 46, y = (e.clientY - jo.y0) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } jo.x = x; jo.y = y; jo.m = Math.max(jo.m || 0, l); bola.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
    else if (e.pointerId === ol.id) { const dx = e.clientX - ol.x, dy = e.clientY - ol.y; ol.x = e.clientX; ol.y = e.clientY; ol.d += Math.abs(dx) + Math.abs(dy); if (e.pointerType === 'mouse' && !e.buttons) return; const k = (e.pointerType === 'mouse' ? .0032 : .0052) * pref.sens;
      if (J.livre) { J.yaw -= dx * k; J.pitch = T.MathUtils.clamp(J.pitch - dy * k, -1.25, 1.2); } else { J.offY = T.MathUtils.clamp(J.offY - dx * k, -J.limOlhar[0], J.limOlhar[0]); J.offP = T.MathUtils.clamp(J.offP - dy * k, -J.limOlhar[1], J.limOlhar[1]); } } });
  const fim = e => { const toque = e.type === 'pointerup';
    if (e.pointerId === jo.id) { const parado = (jo.m || 0) < .2 && performance.now() - jo.t < 300; jo.id = null; jo.x = jo.y = jo.m = 0; bola.style.transform = ''; dir.style.cssText = ''; if (toque && parado) J.aoTocar?.(e.clientX, e.clientY); }
    else if (e.pointerId === ol.id) { if (toque && ol.d < 12 && performance.now() - ol.t < 450) J.aoTocar?.(e.clientX, e.clientY); ol.id = null; } };
  tela.addEventListener('pointerup', fim); tela.addEventListener('pointercancel', fim);
}
// area onde se anda; outro lugar troca estes limites
export const area = { x0: -3.95, x1: 3.95, z0: -5.95, z1: -.07, obs: OBS };
const bate = (x, z) => { const r = .22; if (x < area.x0 + r || x > area.x1 - r || z < area.z0 + r || z > area.z1 - r) return true; return area.obs.some(o => x > o[0] - r && x < o[1] + r && z > o[2] - r && z < o[3] + r); };
const m4 = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), pa = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export function focar(pos, olhar, dur = 1.1, lim = [.7, .5], fov = 60) {
  J.livre = false; J.seguir = null; J.limOlhar = lim; J.fov = fov; const p1 = new T.Vector3(...pos); m4.lookAt(p1, new T.Vector3(...olhar), UP); const q1 = new T.Quaternion().setFromRotationMatrix(m4);
  return new Promise(ok => { J.foco = { p0: cam.position.clone(), q0: cam.quaternion.clone(), p1, q1, t: 0, dur, ok, meio: null }; J.offY = J.offP = 0; });
}
export function soltar(pos, yaw) { return focar(pos, [pos[0] - Math.sin(yaw), pos[1], pos[2] - Math.cos(yaw)], .9).then(() => { J.foco = null; J.yaw = yaw; J.pitch = 0; J.livre = true; }); }
// campo de visao vertical: mais aberto com o celular em pe
export function lente(dt = 9) { const alvo = (J.fov || 60) * (cam.aspect < 1 ? 1.27 : 1), f = T.MathUtils.damp(cam.fov, alvo, 5, dt); if (Math.abs(f - cam.fov) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } }
export function andar(dt) { lente(dt);
  if (J.foco) { const f = J.foco; if (J.seguir && f.t === 1) { m4.lookAt(f.p1, J.seguir(), UP); qb.setFromRotationMatrix(m4); f.q1.slerp(qb, 1 - Math.exp(-dt * 3.2)); } f.t = Math.min(1, f.t + dt / f.dur); const k = f.t * f.t * (3 - 2 * f.t); cam.position.lerpVectors(f.p0, f.p1, k); qa.slerpQuaternions(f.q0, f.q1, k); eu.setFromQuaternion(qa); eu.y += J.offY; eu.x = T.MathUtils.clamp(eu.x + J.offP, -1.5, 1.4); eu.z = 0; cam.quaternion.setFromEuler(eu); if (f.t === 1 && f.ok) { const o = f.ok; f.ok = null; o(); } return; }
  if (!J.livre) return; let x = (teclas.KeyD || teclas.ArrowRight || 0) - (teclas.KeyA || teclas.ArrowLeft || 0) + jo.x, z = (teclas.KeyS || teclas.ArrowDown || 0) - (teclas.KeyW || teclas.ArrowUp || 0) + jo.y; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  const v = 2.0 * (teclas.ShiftLeft ? 1.5 : 1), s = Math.sin(J.yaw), c = Math.cos(J.yaw), k = 1 - Math.exp(-dt * 10); vel.x += ((x * c + z * s) * v - vel.x) * k; vel.y += ((-x * s + z * c) * v - vel.y) * k;
  const p = cam.position, nx = p.x + vel.x * dt, nz = p.z + vel.y * dt; if (!bate(nx, p.z)) p.x = nx; if (!bate(p.x, nz)) p.z = nz;
  const sp = vel.length(); passo += sp * dt; if (passo > .72) { passo = 0; som.passo(); } p.y = 1.6 + Math.sin(passo / .72 * Math.PI) * .012 * Math.min(1, sp); cam.rotation.set(J.pitch, J.yaw, 0);
}
