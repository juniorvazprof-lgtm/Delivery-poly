import * as T from 'three';
import { Bodycam, cfg, nomes } from './bodycam.js';
import { criarMundo, raio, colidir } from './mundo.js';
import { carregar, lerArquivo } from './modelos.js';
import { ARMAS, daMalha, deArquivo } from './arma.js';
import { Inimigo } from './inimigo.js';
import * as som from './som.js';

const $ = i => document.getElementById(i), lerp = T.MathUtils.lerp, clamp = T.MathUtils.clamp;
const toque = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', toque);
if (matchMedia('(prefers-reduced-motion:reduce)').matches) cfg.tremor = .2;

const renderer = new T.WebGLRenderer({ canvas: $('c'), powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping;
const cena = new T.Scene(), camera = new T.PerspectiveCamera(88, 1, .02, 120); camera.rotation.order = 'YXZ';
const lente = new Bodycam(renderer);
let qualidade = toque ? .9 : 1.25;
function tamanho() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, 1.5); renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  camera.aspect = w / h; lente.tamanho(w * pr, h * pr, qualidade / Math.max(1, pr * .85));
}
addEventListener('resize', tamanho); tamanho();

// ---------- estado ----------
const j = { pos: new T.Vector3(1, 0, 10.5), olho: new T.Vector3(), yaw: 0, pitch: -.07, cy: 0, cp: -.07, vel: 0, v: new T.Vector3(), alt: 1.45, vida: 100, morto: 0, agachado: false, passo: 0, mira: 0, dano: 0, sinal: 0, ultimo: 9 };
let jogando = false, bodycam = true, arma = null, armas = [], idx = 0, baixas = 0, cadencia = 0, recarga = 0, coice = 0, sway = new T.Vector2(), rec = 0, tempo = 0, inimigo, mundo, soldado, tranco = 0, trancoV = 0, parede = 0;
const teclas = {}, gatilho = { on: false, novo: false }; let mirando = false;
const joy = { x: 0, y: 0 };

// ---------- efeitos ----------
const suporte = new T.Group(); suporte.rotation.order = 'YXZ'; cena.add(suporte);
const flash = new T.PointLight(0xffc070, 0, 14, 1.8); cena.add(flash);
const lanterna = new T.SpotLight(0xf2f6ff, 0, 30, .42, .55, 1.4); cena.add(lanterna, lanterna.target);
function bolinha(stops) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([p, s]) => q.addColorStop(p, s)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
const fogo = new T.Sprite(new T.SpriteMaterial({ map: bolinha([[0, '#fff'], [.25, 'rgba(255,214,120,1)'], [1, 'rgba(255,110,20,0)']]), color: new T.Color(6, 4.5, 3), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); fogo.visible = false; cena.add(fogo);
const tPo = bolinha([[0, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
const roda = (n, faz) => { const a = Array.from({ length: n }, faz); let i = 0; return { a, prox: () => a[i++ % n] }; };
const furos = roda(80, () => { const m = new T.Mesh(new T.CircleGeometry(.028, 10), new T.MeshBasicMaterial({ color: 0x0c0b0a, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; cena.add(m); return m; });
const po = roda(50, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: tPo, transparent: true, depthWrite: false })); s.visible = false; s.userData = { v: new T.Vector3(), t: 0, d: 1 }; cena.add(s); return s; });
const capsulas = roda(24, () => { const m = new T.Mesh(new T.CylinderGeometry(.006, .006, .03, 8), new T.MeshStandardMaterial({ color: 0xc39a45, roughness: .35, metalness: .4 })); m.visible = false; m.userData = { v: new T.Vector3() }; cena.add(m); return m; });
function fumaca(p, n, cor, qtd, forca) { for (let i = 0; i < qtd; i++) { const s = po.prox(); s.visible = true; s.position.copy(p); s.material.color.set(cor); s.userData.t = 0; s.userData.d = .35 + Math.random() * .5; s.userData.r = .05 + Math.random() * .1; s.userData.v.copy(n).multiplyScalar(forca * (.4 + Math.random())).add(new T.Vector3(Math.random() - .5, Math.random() * .7, Math.random() - .5).multiplyScalar(forca * .7)); } }
const pan = p => { const d = p.clone().sub(j.olho).normalize(); return clamp(d.x * Math.cos(j.cy) - d.z * Math.sin(j.cy), -1, 1) * .8; };
function marcar(o, d, h) { const p = o.clone().addScaledVector(d, h.t), m = furos.prox(); m.visible = true; m.position.copy(p).addScaledVector(h.n, .004); m.lookAt(p.clone().add(h.n)); fumaca(p, h.n, 0xb9b3a6, 4, 1); som.impacto(p.distanceTo(j.olho), pan(p)); }

// ---------- tiro ----------
const frenteArma = () => new T.Vector3(0, 0, -1).applyQuaternion(suporte.getWorldQuaternion(new T.Quaternion()));
function atirar() {
  const d = arma.def; if (recarga > 0 || cadencia > 0) return;
  if (arma.mun <= 0) { som.clique(); cadencia = .3; recarregar(); return; }
  arma.mun--; cadencia = d.cad; suporte.updateMatrixWorld(true);
  const o = arma.g.localToWorld(arma.boca.clone()), base = frenteArma(); som.tiro(d.coice); inimigo.ouvir(j.pos);
  // se o cano atravessou uma parede, o tiro parte da câmera
  const ate = o.clone().sub(camera.position), L = ate.length(), bloq = raio(camera.position, ate.normalize(), L); const ini = bloq ? camera.position.clone() : o;
  let matou = false, acertou = false;
  for (let i = 0; i < (d.chumbos || 1); i++) {
    const e = d.chumbos ? .035 : .002 + j.vel * .0015, dir = base.clone().add(new T.Vector3((Math.random() - .5) * e, (Math.random() - .5) * e, (Math.random() - .5) * e)).normalize();
    const h = raio(ini, dir, 90), a = inimigo.acerto(ini, dir, h ? h.t : 90);
    if (a) { acertou = true; fumaca(ini.clone().addScaledVector(dir, a.t), dir.clone().negate(), 0x5a1612, 3, .9); matou = inimigo.ferir(a.cabeca ? 200 : d.dano, j.pos) || matou; } else if (h) marcar(ini, dir, h);
  }
  if (acertou) som.impacto(1, 0);
  if (matou) { baixas++; aviso('Alvo abatido. Outro soldado chega em instantes.', 3); }
  flash.position.copy(o); flash.intensity = 35; fogo.visible = true; fogo.position.copy(o).addScaledVector(base, .05); fogo.scale.setScalar(.16 + Math.random() * .14); fogo.material.rotation = Math.random() * 6;
  fumaca(o, base, 0x9a9a96, 1, .8);
  const c = capsulas.prox(); c.visible = true; c.position.copy(arma.g.localToWorld(new T.Vector3(.03, .02, 0))); c.userData.v.set(1.6 + Math.random(), 1.4 + Math.random(), .3).applyQuaternion(suporte.quaternion); c.rotation.set(Math.random() * 3, 0, 1.5);
  const m = mirando ? .6 : 1; coice = Math.min(coice + d.coice, 3); j.pitch += .011 * d.coice * m; j.yaw += (Math.random() - .5) * .012 * d.coice * m; trancoV += .5 * d.coice;
}
function recarregar() { if (recarga > 0 || arma.mun === arma.def.pente) return; recarga = arma.def.recarga; som.clique(.25); som.clique(recarga * .6); som.clique(recarga * .85); }
function usar(i) { if (!armas[i]) return; idx = i; if (arma) suporte.remove(arma.g); arma = armas[i]; suporte.add(arma.g); recarga = 0; cadencia = .35; sway.y = -.5; $('gunSel').value = i; som.clique(); }

let avisoT = 0; function aviso(s, t) { $('msg').textContent = s; avisoT = t; }
const eventos = {
  atirou(o, d, h, acertou) {
    som.tiroLonge(o.distanceTo(j.olho), pan(o)); flash.position.copy(o); flash.intensity = 25; fogo.visible = true; fogo.position.copy(o); fogo.scale.setScalar(.35);
    if (acertou) { j.vida -= 9 + Math.random() * 7; j.dano = 1; j.sinal = 1; j.ultimo = 0; trancoV += 1.6; j.pitch += (Math.random() - .3) * .05; j.yaw += (Math.random() - .5) * .07; som.batida(); if (j.vida <= 0) { j.morto = .001; gatilho.on = false; aviso(toque ? 'Sinal perdido. Toque em Atirar para voltar.' : 'Sinal perdido. Clique para voltar.', 1e9); } }
    else { som.zunido(); if (h) marcar(o, d, h); }
  }
};
function renascer() { Object.assign(j, { yaw: 0, pitch: -.07, cy: 0, cp: -.07, vida: 100, morto: 0, dano: 0, sinal: 0 }); j.pos.set(1, 0, 10.5); j.v.set(0, 0, 0); armas.forEach(a => a.mun = a.def.pente); inimigo.nascer(j.pos); aviso('', 0); recarga = 0; }

// ---------- laço ----------
const ruido = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 3.1 + s * 2.3) * .3 + Math.sin(t * 5.3 + s * 4.1) * .2;
function passoFixo(dt) {
  tempo += dt; rec += dt; cadencia -= dt; mundo.tick(tempo);
  const tr = bodycam ? cfg.tremor : .15, vivo = !j.morto;
  // movimento
  const f = vivo ? (teclas.KeyW ? 1 : 0) - (teclas.KeyS ? 1 : 0) - joy.y : 0, l = vivo ? (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0) + joy.x : 0, m = Math.max(1, Math.hypot(f, l));
  const corre = (teclas.ShiftLeft || teclas.ShiftRight || Math.hypot(joy.x, joy.y) > .95) && f > 0 && !mirando && !j.agachado && recarga <= 0;
  const V = j.agachado ? 1.3 : mirando ? 1.6 : corre ? 4.8 : 2.7, s = Math.sin(j.yaw), c = Math.cos(j.yaw), k = 1 - Math.exp(-dt * 9);
  j.v.x = lerp(j.v.x, (-s * f + c * l) / m * V, k); j.v.z = lerp(j.v.z, (-c * f - s * l) / m * V, k);
  const ant = j.pos.clone(); j.pos.addScaledVector(j.v, dt); colidir(j.pos, .3); j.vel = ant.distanceTo(j.pos) / dt;
  const fase = j.passo; j.passo += j.vel * dt * (corre ? 1.95 : 2.3);
  if (Math.floor(fase / Math.PI) !== Math.floor(j.passo / Math.PI) && j.vel > .4) { som.passo(j.agachado ? .3 : corre ? 1.3 : .8); trancoV -= (corre ? .55 : .22) * tr; }
  // a arma aponta primeiro; a câmera, presa ao peito, vem depois
  j.pitch = clamp(j.pitch, -1.2, 1.2); const folga = bodycam ? cfg.folga * (mirando ? .045 : .2) : 0;
  if (folga < .001) { j.cy = j.yaw; j.cp = j.pitch; } else {
    const g = 1 - Math.exp(-dt * (mirando ? 9 : 3.2)); j.cy += (j.yaw - j.cy) * g; j.cp += (j.pitch - j.cp) * g;
    j.cy = clamp(j.cy, j.yaw - folga, j.yaw + folga); j.cp = clamp(j.cp, j.pitch - folga * .7, j.pitch + folga * .7);
  }
  trancoV += (-tranco * 260 - trancoV * 17) * dt; tranco += trancoV * dt;
  j.mira = lerp(j.mira, mirando && recarga <= 0 && vivo ? 1 : 0, 1 - Math.exp(-dt * 11)); coice *= Math.exp(-dt * 11);
  j.alt = lerp(j.alt, (j.agachado ? .85 : 1.45) + (bodycam ? 0 : .15), 1 - Math.exp(-dt * 8));
  const an = Math.min(j.vel / 3, 1.5) * tr * (1 - j.mira * .6), P = j.passo;
  camera.position.set(j.pos.x + Math.cos(j.cy) * Math.sin(P) * .035 * an, j.alt - Math.abs(Math.sin(P)) * .05 * an + tranco * .12 + Math.sin(tempo * 1.6) * .004 * tr, j.pos.z - Math.sin(j.cy) * Math.sin(P) * .035 * an);
  camera.rotation.set(j.cp + tranco * .22 * tr + Math.sin(P * 2) * .008 * an + ruido(tempo, 1) * .006 * tr, j.cy + Math.sin(P) * .014 * an + ruido(tempo, 5) * .006 * tr, Math.sin(P) * .018 * an - (j.v.x * Math.cos(j.cy) - j.v.z * Math.sin(j.cy)) * .008 * tr + tranco * .12 * tr);
  if (!vivo) { j.morto += dt; const q = Math.min(1, j.morto * 1.8), e = q * q; camera.position.y = lerp(camera.position.y, .16, e); camera.rotation.z += e * 1.35; camera.rotation.x = lerp(camera.rotation.x, .1, e); j.sinal = .5 + Math.random() * .5; }
  j.olho.copy(camera.position);

  // arma
  const frente = new T.Vector3(-Math.sin(j.yaw) * Math.cos(j.pitch), Math.sin(j.pitch), -Math.cos(j.yaw) * Math.cos(j.pitch)), perto = raio(camera.position, frente, 1);
  const alcance = arma.def.len * .5 + .42; parede = lerp(parede, perto && perto.t < alcance ? 1 - perto.t / alcance : 0, 1 - Math.exp(-dt * 12));
  sway.x = lerp(sway.x, 0, 1 - Math.exp(-dt * 8)); sway.y = lerp(sway.y, 0, 1 - Math.exp(-dt * 7));
  let rx = 0, rz = 0, y = 0, mao = 0;
  if (recarga > 0) { const d = arma.def.recarga; recarga -= dt; const q = 1 - recarga / d, e = Math.sin(Math.min(1, q * 1.02) * Math.PI) ** .5 || 0; rx = .28 * e; rz = .5 * e; y = -.03 * e; mao = Math.max(0, Math.sin(clamp((q - .12) / .65, 0, 1) * Math.PI)); if (recarga <= 0) arma.mun = arma.def.pente; }
  const M = j.mira, curta = arma.def.len < .3, dz = curta ? -.52 : -(arma.def.len * .3 + .36), bal = (1 - M * .8) * Math.min(j.vel / 3, 1.4) * Math.max(.3, tr);
  suporte.position.copy(camera.position);
  suporte.rotation.set(j.pitch + sway.y * .5 + coice * .022 + parede * .9 + ruido(tempo, 9) * .005, j.yaw + sway.x * .5 + ruido(tempo, 13) * .005 + (corre ? .35 : 0) * (1 - M), 0);
  arma.g.position.set(lerp(.14, 0, M) + Math.sin(P) * .012 * bal, lerp(-.2, -arma.mira - .006, M) - Math.abs(Math.cos(P)) * .014 * bal + y, dz + coice * .028 + parede * .3);
  arma.g.rotation.set(rx, 0, rz + Math.sin(P) * .03 * bal); arma.esq.position.set(-.05 * mao, -.24 * mao, .16 * mao);
  suporte.visible = vivo; suporte.updateMatrixWorld(true);
  lanterna.position.copy(suporte.localToWorld(new T.Vector3(.05, -.1, -.35))); lanterna.target.position.copy(lanterna.position).add(frenteArma()); lanterna.target.updateMatrixWorld();
  if (vivo && cadencia <= 0 && (gatilho.novo || (gatilho.on && arma.def.auto))) { atirar(); gatilho.novo = false; }

  // efeitos
  flash.intensity *= Math.exp(-dt * 38); if (flash.intensity < 6) fogo.visible = false;
  for (const p of po.a) if (p.visible) { const u = p.userData; u.t += dt; const q = u.t / u.d; if (q >= 1) { p.visible = false; continue; } u.v.multiplyScalar(Math.exp(-dt * 4)); p.position.addScaledVector(u.v, dt); p.scale.setScalar(u.r + q * .3); p.material.opacity = (1 - q) * .55; }
  for (const o of capsulas.a) if (o.visible && o.position.y > .012) { o.userData.v.y -= 9.8 * dt; o.position.addScaledVector(o.userData.v, dt); o.rotation.x += dt * 14; if (o.position.y <= .012) { o.position.y = .012; o.rotation.x = Math.PI / 2; } }
  inimigo.tick(dt, j);
  j.dano *= Math.exp(-dt * 2.2); if (vivo) { j.sinal *= Math.exp(-dt * 7); if ((j.ultimo += dt) > 5) j.vida = Math.min(100, j.vida + dt * 14); }
  som.dentro(Math.abs(j.pos.x) < 12 && j.pos.z < -2 && j.pos.z > -24);
}

const agoraTxt = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
let ult = 0, ay = 0, ap = 0, lento = 0;
function quadro(t) {
  requestAnimationFrame(quadro); const real = Math.min((t - ult) / 1000, .25), dt = Math.min(real, .05); ult = t; if (!mundo || dt <= 0) return;
  if (jogando) {
    passoFixo(dt);
    // baixa a resolução se o aparelho não der conta
    lento = real > .03 ? lento + 1 : Math.max(0, lento - 1); if (lento > 50 && qualidade > .55) { qualidade *= .8; lento = 0; tamanho(); }
    $('cam').hidden = !bodycam; $('clock').textContent = agoraTxt(); $('n').textContent = recarga > 0 ? 'Recarregando' : `${arma.mun} / ${arma.def.pente}`; $('gun').textContent = arma.def.nome; $('info').textContent = `Vida ${Math.max(0, Math.ceil(j.vida))}  ·  Abates ${baixas}`;
    if ((avisoT -= dt) < 0) $('msg').textContent = '';
  }
  camera.fov = bodycam ? (camera.aspect < 1 ? 100 : 88) - j.mira * 14 : 68 - j.mira * 18; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const gx = (camera.rotation.y - ay) * .22, gy = -(camera.rotation.x - ap) * .3; ay = camera.rotation.y; ap = camera.rotation.x;
  lente.render(cena, camera, dt, { ligada: bodycam, giroX: gx, giroY: gy, dano: j.morto ? .6 : Math.max(j.dano, (1 - j.vida / 100) * .5), sinal: j.sinal });
}

// ---------- entrada ----------
function olhar(dx, dy, s) { const k = s * (1 - j.mira * .45); if (j.morto) return; j.yaw -= dx * k; j.pitch -= dy * k; sway.x = clamp(sway.x + dx * k * .25, -.12, .12); sway.y = clamp(sway.y + dy * k * .25, -.5, .1); }
const trava = () => { if (toque) return; try { const p = $('c').requestPointerLock?.(); p?.catch?.(() => { }); } catch { /* sem trava: o mouse ainda gira a câmera */ } };
function comecar() { som.iniciar(); jogando = true; document.body.classList.add('jogando'); $('menu').hidden = true; $('hud').hidden = false; ult = performance.now(); trava(); document.activeElement?.blur(); }
function pausar() { jogando = false; gatilho.on = gatilho.novo = mirando = false; $('hud').hidden = true; document.body.classList.remove('jogando'); for (const k in teclas) teclas[k] = false; $('menu').hidden = false; $('play').textContent = 'Continuar'; if (document.pointerLockElement) document.exitPointerLock(); }
$('play').onclick = comecar;
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && jogando) pausar(); });
addEventListener('blur', () => { gatilho.on = false; for (const k in teclas) teclas[k] = false; });
addEventListener('mousemove', e => { if (jogando && !toque) olhar(e.movementX, e.movementY, .0021); });
const puxar = on => { if (on && j.morto > 1.2) return renascer(); gatilho.on = on; if (on) gatilho.novo = true; };   // um toque rápido também dispara
$('c').addEventListener('mousedown', e => { if (!jogando || toque) return; if (!document.pointerLockElement) trava(); e.button === 0 ? puxar(true) : e.button === 2 && (mirando = true); });
addEventListener('mouseup', e => { if (toque) return; e.button === 0 ? puxar(false) : e.button === 2 && (mirando = false); });
addEventListener('contextmenu', e => { if (jogando) e.preventDefault(); });
addEventListener('keydown', e => {
  if (!jogando) return; if (e.code === 'Escape') return pausar(); if (/^(Key|Space|Digit|Shift|Tab)/.test(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault(); if (e.repeat) return; teclas[e.code] = true;
  if (e.code === 'KeyR') recarregar(); else if (e.code === 'KeyV') { bodycam = !bodycam; aviso(bodycam ? 'Bodycam ligada' : 'Bodycam desligada', 1.5); } else if (e.code === 'KeyC') j.agachado = !j.agachado;
  else if (e.code === 'KeyF') { lanterna.intensity = lanterna.intensity ? 0 : 60; som.clique(); } else if (/^Digit[1-9]$/.test(e.code)) usar(+e.code[5] - 1);
});
addEventListener('keyup', e => { teclas[e.code] = false; });
// toque: metade esquerda anda, metade direita olha
const dedos = new Map();
$('c').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !jogando) return; $('c').setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, anda: e.clientX < innerWidth * .42 }); });
$('c').addEventListener('pointermove', e => { const d = dedos.get(e.pointerId); if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (d.anda) { const l = Math.max(60, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; } else { olhar(x, y, .0052); d.x = e.clientX; d.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) $('c').addEventListener(n, e => { if (dedos.get(e.pointerId)?.anda) joy.x = joy.y = 0; dedos.delete(e.pointerId); });
$('tFire').onpointerdown = () => puxar(true); $('tFire').onpointerup = $('tFire').onpointercancel = $('tFire').onpointerleave = () => puxar(false);
$('tAim').onclick = () => mirando = !mirando; $('tRel').onclick = recarregar; $('tGun').onclick = () => usar((idx + 1) % armas.length); $('tMenu').onclick = pausar;

// ---------- menu ----------
for (const k in cfg) { const l = document.createElement('label'); l.className = 's'; l.textContent = nomes[k]; const i = document.createElement('input'); Object.assign(i, { type: 'range', min: 0, max: k === 'olho' ? 1.15 : 2, step: .05, value: cfg[k], id: 's-' + k }); i.oninput = () => cfg[k] = +i.value; l.append(i); $('sliders').append(l); }
const listar = () => { $('gunSel').replaceChildren(...armas.map((a, i) => new Option(`${i + 1}. ${a.def.nome}`, i))); $('gunSel').value = idx; };
$('gunSel').onchange = e => { usar(+e.target.value); if (!jogando) passoFixo(.001); };
let propria = null;
function refazer() { const a = deArquivo(propria.cena.clone(true), propria.giro, +$('len').value); armas[ARMAS.length] = a; listar(); usar(ARMAS.length); passoFixo(.001); }
$('fGun').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { propria = { cena: (await lerArquivo(f)).scene, giro: new T.Quaternion() }; const s = new T.Box3().setFromObject(propria.cena).getSize(new T.Vector3()); if (s.x > s.z) propria.giro.setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2); refazer(); $('fit').hidden = false; $('note').textContent = `${f.name} está na sua mão. Use Girar até o cano apontar para frente.`; } catch (x) { $('note').textContent = `Não consegui abrir ${f.name}: ${x.message}`; } e.target.value = ''; };
document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { propria.giro.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(+(b.dataset.r === 'x'), +(b.dataset.r === 'y'), +(b.dataset.r === 'z')), Math.PI / 2)); refazer(); });
$('len').oninput = () => propria && refazer();
$('fEnemy').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const g = await lerArquivo(f); inimigo.trocar(g, false); inimigo.nascer(j.pos); $('note').textContent = `${f.name} é o novo inimigo. Animações: ${g.animations.map(a => a.name.split('|').pop()).slice(0, 8).join(', ') || 'nenhuma'}.`; } catch (x) { $('note').textContent = `Não consegui abrir ${f.name}: ${x.message}`; } e.target.value = ''; };

// ---------- início ----------
try {
  mundo = await criarMundo(cena); soldado = await carregar('modelos/soldier.glb');
  armas = ARMAS.map(d => daMalha(soldado.scene, d)); inimigo = new Inimigo(cena, soldado, eventos); listar(); usar(0); passoFixo(.001);
  $('play').textContent = 'Jogar'; $('play').disabled = false; requestAnimationFrame(quadro);
} catch (x) { console.error(x); $('play').textContent = 'Falha ao carregar'; $('note').textContent = x.message; }
// acesso para depuração e testes
window.jogo = { T, j, cfg, camera, usar, puxar, recarregar, passoFixo, teclas, get arma() { return arma; }, get inimigo() { return inimigo; }, get baixas() { return baixas; }, set mirando(v) { mirando = v; }, set bodycam(v) { bodycam = v; }, set jogando(v) { jogando = v; } };
