// Do-yun: esqueleto animado por codigo (cinematica inversa), rosto por expressoes e reflexo no vidro.
import * as T from '../vendor/three.js';
import { mundo, bruto, textura } from './mundo.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), UP = V(0, 1, 0), damp = T.MathUtils.damp, lim = T.MathUtils.clamp, suave = k => k * k * (3 - 2 * k);
export const npc = { raiz: new T.Group(), pronto: false, visivel: false, yaw: 0, olhar: null, face: {}, senta: 0, inclina: 0, curva: 0, comendo: null, mastiga: 0, treme: 0 };
const B = {}, rep = new Map(), morfos = [], F = {}, maos = {}, dedos = []; let falaAte = 0, anda = null, ampl = 0, fase = 0, pisca = 2, sac = V(), sacT = 0, olhoYaw = 0, olhoPit = 0, cabYaw = 0, cabPit = 0, altTorn = 0, altQuad = 0, sombra, relogio = 0;

let carga; export const carregarNpc = () => carga ||= (async () => {
  const [bin, ...tx] = await Promise.all([bruto('assets/doyun.glb', () => {}), ...[['dy_pele', 1], ['dy_pele_n'], ['dy_pele_orm'], ['dy_roupa', 1], ['dy_roupa_n'], ['dy_roupa_orm'], ['dy_cabelo', 1], ['dy_cabelo_n'], ['dy_olho', 1]].map(([n, c]) => textura(n, 2048, c))]);
  const [pele, peleN, peleO, rou, rouN, rouO, cab, cabN, olho] = tx; const g = await new T.GLTFLoader().parseAsync(bin, '');
  const nv = e => new T.Vector2(e, e), oclusao = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `{ float ao = texture2D(aoMap, vAoMapUv).r; vec3 c = pow(vec3(ao), vec3(.75, 1.25, 1.4)); reflectedLight.indirectDiffuse *= c; reflectedLight.indirectSpecular *= ao; }`); }; m.customProgramCacheKey = () => 'pele'; return m; };
  const M = { pele: oclusao(new T.MeshStandardMaterial({ map: pele, normalMap: peleN, normalScale: nv(.55), roughnessMap: peleO, roughness: 1, aoMap: peleO })), roupa: new T.MeshStandardMaterial({ map: rou, normalMap: rouN, roughnessMap: rouO, roughness: 1, aoMap: rouO, side: T.DoubleSide }), cabelo: new T.MeshStandardMaterial({ map: cab, normalMap: cabN, normalScale: nv(.8), roughness: .38, alphaTest: .4, side: T.DoubleSide }),
    olho: new T.MeshStandardMaterial({ map: olho, roughness: .07, envMapIntensity: .85 }), cilios: new T.MeshBasicMaterial({ color: 0x070504, side: T.DoubleSide }), dentes: new T.MeshStandardMaterial({ color: 0x9c948a, roughness: .3, envMapIntensity: .5 }), lingua: new T.MeshStandardMaterial({ color: 0x7a3230, roughness: .4, envMapIntensity: .5 }), casco: new T.MeshStandardMaterial({ color: 0xc98a12, roughness: .2 }), forro_c: new T.MeshStandardMaterial({ color: 0x0b0b0d, roughness: .9 }), viseira: new T.MeshStandardMaterial({ color: 0x08090b, roughness: .05, side: T.DoubleSide }) };
  g.scene.updateMatrixWorld(true); npc.capacete = g.scene.getObjectByName('capacete'); npc.capacete.removeFromParent();
  for (const o of [g.scene, npc.capacete]) o.traverse(q => { if (q.isBone) { B[q.name] = q; rep.set(q, q.quaternion.clone()); } if (q.isMesh) { q.material = M[q.material.name] || M.roupa; q.frustumCulled = false; q.layers.enable(1); if (q.morphTargetDictionary) morfos.push(q); } });
  npc.mats = Object.values(M); npc.raiz.add(g.scene); luz('centro');
  const p = n => B[n].getWorldPosition(V()); altTorn = p('foot_l').y; altQuad = p('thigh_l').y; F.pel = B.pelvis.position.clone(); boca();
  for (const s of 'lr') { // base de cada mao: direcao dos dedos e normal da palma, no espaco local do osso
    const h = p('hand_' + s), d = p('middle_01_' + s).sub(h).normalize(), l = p('index_01_' + s).sub(p('pinky_01_' + s)), n = V().crossVectors(d, l).normalize().multiplyScalar(s === 'l' ? 1 : -1); if (n.dot(p('middle_03_' + s).sub(p('middle_01_' + s)).addScaledVector(d, -p('middle_03_' + s).sub(p('middle_01_' + s)).dot(d))) < 0) F['inv' + s] = 1;
    const qi = B['hand_' + s].getWorldQuaternion(Q()).invert(), m = base(d, n); maos[s] = { inv: new T.Quaternion().copy(qi).multiply(m).invert(), p: V(), d: V(0, -1, 0), n: V(1, 0, 0), alvo: null, dedos: .35, k: .35, primeira: true };
    for (const nome of ['index', 'middle', 'ring', 'pinky', 'thumb']) for (const i of [1, 2, 3]) { const b = B[`${nome}_0${i}_${s}`]; if (!b) continue; const eixo = V().crossVectors(nome === 'thumb' ? p(`thumb_03_${s}`).sub(p(`thumb_01_${s}`)).normalize() : d, n).normalize().applyQuaternion(b.getWorldQuaternion(Q()).invert()); dedos.push([b, eixo, s, nome === 'thumb' ? .28 : i === 1 ? .9 : 1.15]); } }
  for (const s of 'lr') F['olho_' + s] = B['olho_' + s];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); sombra = new T.Mesh(new T.PlaneGeometry(.95, .75), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0, transparent: true, opacity: .55, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; mundo.cena.add(sombra);
  npc.raiz.visible = npc.capacete.visible = sombra.visible = false; mundo.cena.add(npc.raiz, npc.capacete); npc.pronto = true;
})();
const base = (d, n) => { const y = d.clone().normalize(), z = n.clone().addScaledVector(y, -n.dot(y)).normalize(), x = V().crossVectors(y, z); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
export function luz(sonda, f = 1) { for (const m of npc.mats) if (m.isMeshStandardMaterial) { m.envMapIntensity = (m.userData.i ??= m.envMapIntensity) * f; m.envMap = mundo.probes[sonda]; m.needsUpdate = true; } }
export function mostrar(on) { npc.visivel = npc.raiz.visible = sombra.visible = on; if (!on) npc.capacete.visible = false; }
export function por(x, z, yaw) { npc.raiz.position.set(x, 0, z); npc.yaw = npc.yawAlvo = yaw; anda = null; ampl = 0; for (const s of 'lr') maos[s].primeira = true; }
export const ir = (pts, v = 1.1, yaw = null) => new Promise(ok => { anda = { pts: pts.map(p => V(p[0], 0, p[1])), v, yaw, ok }; });
export const mao = (s, alvo, d, n, k = .35) => { const m = maos[s]; m.alvo = alvo; if (alvo) { m.ad = d; m.an = n; } m.dedos = k; };
export const maoPos = s => B['hand_' + s].getWorldPosition(V()), osso = n => B[n].getWorldPosition(V());
export const falarPor = s => { falaAte = relogio + s; };
export const frente = (d = 1, y = 0, l = 0) => V(Math.sin(npc.yaw) * d + Math.cos(npc.yaw) * l, y, Math.cos(npc.yaw) * d - Math.sin(npc.yaw) * l); // l>0 = lado esquerdo dele
export const boca = () => { const h = B.head; return h.localToWorld((F.boca ||= h.worldToLocal(osso('olho_l').add(osso('olho_r')).multiplyScalar(.5).add(V(0, -.076, .030).applyQuaternion(npc.raiz.quaternion)))).clone()); };

const pq = Q(), tq = Q(), q1 = Q(), v1 = V(), v2 = V(), v3 = V();
function gira(b, q) { b.parent.getWorldQuaternion(pq); tq.copy(pq).invert().multiply(q).multiply(pq); b.quaternion.premultiply(tq); b.updateWorldMatrix(false, true); }
const eixo = (b, ax, a) => { if (Math.abs(a) > 1e-4) gira(b, q1.setFromAxisAngle(ax, a)); };
function ik(u, l, e, alvo, polo) {
  const a = u.getWorldPosition(V()), b = l.getWorldPosition(V()), c = e.getWorldPosition(V()), L1 = a.distanceTo(b), L2 = b.distanceTo(c), d = v1.subVectors(alvo, a), D = lim(d.length(), Math.abs(L1 - L2) + .01, L1 + L2 - .002); d.normalize(); const p = v2.copy(polo).addScaledVector(d, -polo.dot(d)).normalize(), k = (D * D + L1 * L1 - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - k * k)), j = a.clone().addScaledVector(d, k).addScaledVector(p, h), fim = a.clone().addScaledVector(d, D);
  gira(u, q1.setFromUnitVectors(b.clone().sub(a).normalize(), j.clone().sub(a).normalize())); const b2 = l.getWorldPosition(V()), c2 = e.getWorldPosition(V()); gira(l, q1.setFromUnitVectors(c2.sub(b2).normalize(), fim.sub(b2).normalize()));
}
export function atualizarNpc(dt, tempo) {
  if (!npc.visivel) return; relogio += dt; const R = npc.raiz;
  if (anda) { const alvo = anda.pts[0]; v3.subVectors(alvo, R.position).setY(0); const dist = v3.length(), passo = anda.v * dt * Math.min(1, .35 + ampl), ult = anda.pts.length === 1; const yw = dist > .05 ? Math.atan2(v3.x, v3.z) : npc.yaw; npc.yaw += Math.atan2(Math.sin(yw - npc.yaw), Math.cos(yw - npc.yaw)) * (1 - Math.exp(-dt * 7)); if (dist <= passo + .004 || (!ult && dist < .30)) { if (ult) R.position.set(alvo.x, 0, alvo.z); anda.pts.shift(); if (!anda.pts.length) { const f = anda; anda = null; npc.yawAlvo = f.yaw; f.ok(); } } else { R.position.addScaledVector(v3.normalize(), passo); fase += passo / (1.02 + .22 * anda.v); } ampl = damp(ampl, 1, 7, dt); }
  else { ampl = damp(ampl, 0, 6, dt); if (npc.yawAlvo != null) npc.yaw += Math.atan2(Math.sin(npc.yawAlvo - npc.yaw), Math.cos(npc.yawAlvo - npc.yaw)) * (1 - Math.exp(-dt * 5)); }
  R.rotation.y = npc.yaw; for (const [b, q] of rep) b.quaternion.copy(q); const fr = frente(1), dir = frente(0, 0, -1), S = suave(npc.senta), cor = anda && anda.v > 1.8 ? 1 : 0;
  // quadril
  const resp = Math.sin(tempo * 1.55), cic = fase * Math.PI * 2; B.pelvis.position.copy(F.pel); R.updateMatrixWorld(true); const alt = T.MathUtils.lerp(-.012 + ampl * (-.030 - cor * .03 + .016 * Math.cos(cic * 2)) - npc.curva * .02, .885 - altQuad, S); v1.set(0, alt, 0).addScaledVector(fr, -npc.curva * .10 - S * .02); B.pelvis.parent.getWorldQuaternion(pq).invert(); B.pelvis.position.add(v1.applyQuaternion(pq)); B.pelvis.updateWorldMatrix(false, true);
  eixo(B.pelvis, UP, Math.sin(cic) * .10 * ampl); eixo(B.pelvis, dir, S * .10 - ampl * .03 - cor * .10);
  const treme = npc.treme * Math.sin(tempo * 46) * .006, inc = -(npc.inclina * (.55 + .0) + npc.curva * .85 + cor * .12 + .02 * ampl); for (const [n, k] of [['spine_01', .34], ['spine_02', .34], ['spine_03', .32]]) { eixo(B[n], dir, inc * k + resp * .004 + treme); eixo(B[n], UP, -Math.sin(cic) * .055 * ampl); }
  // pernas
  for (const [s, l, o] of [['l', 1, 0], ['r', -1, .5]]) { const p = ((fase + o) % 1 + 1) % 1, ap = .60, A = (1.02 + .22 * (anda?.v || 1.1)) * ap / 2; let z, y = 0, pit = 0; if (p < ap) { const k = p / ap; z = A * (1 - 2 * k); pit = k < .15 ? (.15 - k) * 1.6 : k > .7 ? -(k - .7) * 1.9 : 0; y = k > .7 ? (k - .7) * .20 : 0; } else { const k = (p - ap) / (1 - ap); z = -A + 2 * A * suave(k); y = .06 * (1 - k) + Math.sin(k * Math.PI) * (.075 + cor * .10); pit = -.57 * (1 - k) + .24 * k; }
    v3.copy(R.position).addScaledVector(dir, -l * (.085 + .02 * (1 - ampl))).addScaledVector(fr, z * ampl + (1 - ampl) * (l > 0 ? .02 : -.03)); v3.y = altTorn + y * ampl; const sent = V().copy(R.position).addScaledVector(dir, -l * .12).addScaledVector(fr, l > 0 ? .30 : .24); sent.y = l > 0 ? .30 : .27; v3.lerp(sent, S);
    ik(B['thigh_' + s], B['calf_' + s], B['foot_' + s], v3.clone(), fr.clone().addScaledVector(dir, -l * .12)); const f = B['foot_' + s]; f.parent.getWorldQuaternion(pq).invert(); q1.setFromAxisAngle(dir, pit * ampl - S * .15).multiply(R.quaternion).multiply(f.userData.w ||= mundoRep(f)); f.quaternion.copy(pq).multiply(q1); f.updateWorldMatrix(false, true); }
  // comer: a ponta do hashi vai da tigela a boca
  npc.comendo?.(dt, tempo);
  // olhar
  let ay = 0, ap = npc.pitch || 0, foco = 0; const cabP = osso('head'); cabP.y += .09; if (npc.olhar) { v1.copy(npc.olhar.isVector3 ? npc.olhar : npc.olhar.position).sub(cabP); ay = Math.atan2(v1.x, v1.z) - npc.yaw; ay = Math.atan2(Math.sin(ay), Math.cos(ay)); ap = Math.atan2(v1.y, Math.hypot(v1.x, v1.z)); foco = 1; }
  if ((sacT -= dt) < 0) { sacT = .5 + Math.random() * 2.2; sac.set((Math.random() - .5) * .09, (Math.random() - .5) * .05, 0); } const cy = lim(ay * .82, -1.15, 1.15), cp = lim(ap * .75, -.75, .4); cabYaw = damp(cabYaw, cy, 4.2, dt); cabPit = damp(cabPit, cp, 4.2, dt); olhoYaw = damp(olhoYaw, lim(ay - cabYaw, -.42, .42) + sac.x, 18, dt); olhoPit = damp(olhoPit, lim(ap - cabPit, -.35, .25) + sac.y, 18, dt);
  const comp = -inc * .75; eixo(B.neck_01, UP, cabYaw * .42); eixo(B.neck_01, dir, cabPit * .35 + comp * .4 + treme); eixo(B.head, UP, cabYaw * .58); const fc = V(Math.sin(npc.yaw + cabYaw), 0, Math.cos(npc.yaw + cabYaw)), dc = V(-fc.z, 0, fc.x); eixo(B.head, dc, cabPit * .65 + comp * .45 + resp * .006); eixo(B.head, fc, (npc.tomba || 0) + Math.sin(tempo * .37) * .015);
  for (const s of 'lr') { eixo(B['olho_' + s], UP, olhoYaw); eixo(B['olho_' + s], dc, olhoPit); }
  // bracos
  for (const [s, l] of [['l', 1], ['r', -1]]) { const m = maos[s], om = osso('upperarm_' + s); let al = m.alvo ? (typeof m.alvo === 'function' ? m.alvo() : m.alvo).clone() : null, d = m.ad, n = m.an; if (!al) { al = om.clone().addScaledVector(dir, -l * (.085 + cor * .02)); al.y -= .485 - cor * .16; al.addScaledVector(fr, .05 - l * Math.sin(cic) * (.19 + cor * .1) * ampl + cor * .12); d = V(0, -1, 0).addScaledVector(fr, .18 + cor * .5); n = dir.clone().multiplyScalar(l); if (S > .5) { al.copy(R.position).addScaledVector(fr, .37).addScaledVector(dir, -l * .13); al.y = 1.072; d = fr.clone().addScaledVector(dir, l * .55); n = V(0, -1, 0); } }
    const r = m.primeira ? 1 : 1 - Math.exp(-dt * (m.vel || 7)); m.primeira = false; m.p.sub(m.ult || R.position).add(R.position); m.p.lerp(al, r); (m.ult ||= V()).copy(R.position); m.d.lerp(d, r).normalize(); m.n.lerp(n, r).normalize(); m.k = damp(m.k, m.dedos, 8, dt);
    const polo = V(0, -.75, 0).addScaledVector(dir, -l * .55).addScaledVector(fr, npc.comendo ? .05 : -.55); if (npc.comendo) polo.y = -1.4; ik(B['upperarm_' + s], B['lowerarm_' + s], B['hand_' + s], m.p, polo); const h = B['hand_' + s]; h.parent.getWorldQuaternion(pq).invert(); h.quaternion.copy(pq).multiply(base(m.d, m.n)).multiply(m.inv); h.updateWorldMatrix(false, true); }
  for (const [b, ax, s, k] of dedos) b.quaternion.multiply(q1.setFromAxisAngle(ax, maos[s].k * k * (F['inv' + s] ? -1 : 1)));
  npc.depois?.(dt);
  // rosto
  if ((pisca -= dt) < -.16) pisca = 1.4 + Math.random() * 3.6; const fala = relogio < falaAte ? Math.abs(Math.sin(tempo * 9.5) * .6 + Math.sin(tempo * 15.7 + 1) * .4) * .62 : 0, mast = npc.mastiga > 0 ? 1 : 0; npc.mastiga -= dt; const alvo = { boca: Math.max(fala, npc.face.boca || 0, mast * (.10 + .10 * Math.sin(tempo * 9))), sorri: (npc.face.sorri || 0) * (1 - fala * .35), bico: (npc.face.bico || 0) + (fala ? Math.max(0, Math.sin(tempo * 6.1)) * .30 : 0), cenho: npc.face.cenho || 0, mastiga: mast * (.5 + .5 * Math.sin(tempo * 9 + 1)), baixo: Math.max(0, -olhoPit * 2.0) };
  for (const k in alvo) F['m' + k] = damp(F['m' + k] || 0, alvo[k], k === 'boca' || k === 'mastiga' ? 22 : 7, dt); F.mpisca = Math.max(npc.face.fecha || 0, pisca < 0 ? Math.sin(-pisca / .16 * Math.PI) : 0) * (1 - Math.min(.4, F.mbaixo * .4)); for (const o of morfos) for (const k in o.morphTargetDictionary) o.morphTargetInfluences[o.morphTargetDictionary[k]] = F['m' + k] || 0;
  sombra.position.set(R.position.x, .006, R.position.z); sombra.material.opacity = .55 * (1 - S * .4);
}
// orientacao de repouso do osso no espaco do personagem
const mundoRep = f => { let q = Q(), o = f; while (o && o !== npc.raiz) { q.premultiply(rep.get(o) || o.quaternion); o = o.parent; } return q; };

// ---------- reflexo dele no vidro da vitrine ----------
const camV = new T.PerspectiveCamera(), esp = new T.Matrix4(), vira = new T.Matrix4().makeScale(-1, 1, 1), ZV = -.06; camV.matrixAutoUpdate = camV.matrixWorldAutoUpdate = false; camV.layers.set(1); let rv = null; esp.makeScale(1, 1, -1).setPosition(0, 0, 2 * ZV);
export function reflexoVidro(rend, cam, forca) {
  const u = mundo.mats.vidro.uniforms; u.npcK.value = npc.visivel ? forca : 0; if (!u.npcK.value || npc.raiz.position.z > ZV) { u.npcK.value = 0; return; }
  const b = rend.getDrawingBufferSize(new T.Vector2()), w = Math.min(1024, b.x * .8 | 0), h = Math.round(w * b.y / b.x); if (!rv || rv.width !== w || rv.height !== h) { rv?.dispose(); rv = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }); u.npcT.value = rv.texture; } u.npcR.value.copy(b);
  cam.updateMatrixWorld(); camV.matrixWorld.copy(esp).multiply(cam.matrixWorld).multiply(vira); camV.matrixWorldInverse.copy(camV.matrixWorld).invert(); camV.projectionMatrix.copy(cam.projectionMatrix); camV.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  const tm = rend.toneMapping, fundo = mundo.cena.background, a = rend.getClearAlpha(), alvo = rend.getRenderTarget(); mundo.cena.background = null; rend.toneMapping = T.NoToneMapping; rend.setClearAlpha(0); rend.setRenderTarget(rv); rend.clear(); rend.render(mundo.cena, camV); rend.setRenderTarget(alvo); rend.setClearAlpha(a); rend.toneMapping = tm; mundo.cena.background = fundo;
}
