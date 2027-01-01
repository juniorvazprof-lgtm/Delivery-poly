import * as T from 'three';
import { Bodycam, cfg, nomes, estilos } from './bodycam.js';
import { criarMundo, usarMapa, luzDoLugar, mapa, raio, colidir, visivel, enxerga, caminho } from './mundo.js';
import { criarCasa } from './casa.js';
import { criarVila } from './vila.js';
import { criarArmazem } from './armazem.js';
import * as telas from './menu.js';
import { criarFavela } from './favela.js';
import { Missao } from './refem.js';
import { Partida, LADOS, outro } from './times.js';
import { Caderno } from './caderno.js';
import { Sinal } from './sinal.js';
import { Medidor } from './medidor.js';
import { Tropeco } from './tropeco.js';
import { carregar, adiantar, textura, dados, lerArquivo } from './modelos.js';
import { contar, chega } from './carga.js';
import { ARMAS, montar, deArquivo, Bracos, poseRecarga, materiais, prepararManga } from './arma.js';
import { Esquadra, NIVEIS, ZONAS } from './inimigo.js';
import { Granadas } from './granada.js';
import { prepararMaos } from './mao.js';
import { preparar as prepararPassos } from './passo.js';
import dobras from './dobras.js';
import * as som from './som.js';

const $ = i => document.getElementById(i), lerp = T.MathUtils.lerp, clamp = T.MathUtils.clamp;
const toque = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', toque);
if (matchMedia('(prefers-reduced-motion:reduce)').matches) estilos.real.tremor = estilos.jogo.tremor = cfg.tremor = .15;

const renderer = new T.WebGLRenderer({ canvas: $('c'), powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping;
const cena = new T.Scene(), camera = new T.PerspectiveCamera(88, 1, .02, 190); camera.rotation.order = 'YXZ';
const lente = new Bodycam(renderer);
let qualidade = toque ? 1 : 1.25; const QMIN = .62, ritmo = { s: 0, n: 0, antes: 0, q: 0, fim: 0 };
function tamanho() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio, 1.5); renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
  camera.aspect = w / h; lente.tamanho(w * pr, h * pr, qualidade / Math.max(1, pr * .85));
}
addEventListener('resize', tamanho); tamanho();

// ---------- estado ----------
const j = { emp: new Tropeco(), pos: new T.Vector3(-7.75, 0, 9), olho: new T.Vector3(), yaw: 0, pitch: -.07, cy: 0, cp: -.07, vel: 0, v: new T.Vector3(), alt: 1.6, vida: 100, inclina: 0, estresse: 0, cega: 0, morto: 0, agachado: false, passo: 0, mira: 0, dano: 0, sinal: 0, ultimo: 9 };
let jogando = false, bodycam = true, arma = null, armas = [], idx = 0, baixas = 0, cadencia = 0, recarga = 0, coice = 0, sway = new T.Vector2(), rapida = false, seca = 0, rSeg = 0, balas = [], caidos = [], tempo = 0, mostrar = false, inimigos, mundo, missao = null, partida, base = 0, caderno, desdeInicio = 0, soltando = false, tranco = 0, trancoV = 0, parede = 0;
const teclas = {}, gatilho = { on: false, novo: false }; let mirando = false;
const joy = { x: 0, y: 0 };

// ---------- efeitos ----------
const suporte = new T.Group(); suporte.rotation.order = 'YXZ'; cena.add(suporte); let bracos;
const luzGeral = new T.HemisphereLight(0xf2f4f8, 0x6a504a, .95);
const flash = new T.PointLight(0xffb066, 0, 16, 1.5); cena.add(flash);
const lanterna = new T.SpotLight(0xf2f6ff, 0, 30, .42, .55, 1.4); cena.add(lanterna, lanterna.target);
function bolinha(stops) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([p, s]) => q.addColorStop(p, s)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
const fogo = new T.Sprite(new T.SpriteMaterial({ map: bolinha([[0, '#fff'], [.25, 'rgba(255,214,120,1)'], [1, 'rgba(255,110,20,0)']]), color: new T.Color(6, 4.5, 3), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); fogo.visible = false; cena.add(fogo);
const tPo = bolinha([[0, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]);
const roda = (n, faz) => { const a = Array.from({ length: n }, faz); let i = 0; return { a, prox: () => a[i++ % n] }; };
const furos = roda(80, () => { const m = new T.Mesh(new T.CircleGeometry(.028, 10), new T.MeshBasicMaterial({ color: 0x0c0b0a, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; cena.add(m); return m; });
const po = roda(50, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: tPo, transparent: true, depthWrite: false })); s.visible = false; s.userData = { v: new T.Vector3(), t: 0, d: 1 }; cena.add(s); return s; });
const capsulas = roda(24, () => { const m = new T.Mesh(new T.CylinderGeometry(.006, .006, .03, 8), new T.MeshStandardMaterial({ color: 0xc39a45, roughness: .35, metalness: .4 })); m.visible = false; m.userData = { v: new T.Vector3() }; cena.add(m); return m; });
const manchas = roda(60, () => { const m = new T.Mesh(new T.CircleGeometry(1, 14).rotateX(0), new T.MeshStandardMaterial({ color: 0x2a0504, roughness: .25, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.x = -Math.PI / 2; m.visible = false; cena.add(m); return m; });
function fumaca(p, n, cor, qtd, forca, faisca) { for (let i = 0; i < qtd; i++) { const s = po.prox(); s.visible = true; s.position.copy(p); s.material.color.set(cor); s.userData.t = 0; s.userData.d = faisca ? .08 + Math.random() * .12 : .35 + Math.random() * .6; s.userData.r = faisca ? .015 : .03 + Math.random() * .07; s.userData.f = faisca; if (faisca) s.material.color.multiplyScalar(6); s.userData.v.copy(n).multiplyScalar(forca * (.4 + Math.random())).add(new T.Vector3(Math.random() - .5, Math.random() * .7, Math.random() - .5).multiplyScalar(forca * .7)); } }
// posição de um som em relação à cabeça: [direita, cima, atrás]; quem assiste ouve do lugar do colega
const orelha = () => giroCam !== null ? camera.position : j.olho, ouvido = p => { const o = orelha(), g = giroCam ?? j.cy, x = p.x - o.x, z = p.z - o.z, c = Math.cos(g), s = Math.sin(g); return [x * c - z * s, p.y - o.y, x * s + z * c]; };
// cada material reage de um jeito: [cor do pó, quantidade, força, cor do furo]
const IMPACTO = { chapa: [0xe6e2da, 6, 1.1, 0x3a3733], concreto: [0x9b8a84, 6, 1.4, 0x2a2220], madeira: [0xb88a55, 5, 1.2, 0x2a1a0c], papelao: [0xc9a06a, 2, .6, 0x20140a], espuma: [0xd02020, 3, .8, 0x300404], metal: [0xffc070, 7, 2.6, 0x101010] };
function marcar(p, h) {
  const [cor, n, f, furo] = IMPACTO[h.mat] || IMPACTO.concreto, m = furos.prox(); m.visible = true; m.material.color.set(furo); m.scale.setScalar(h.mat === 'papelao' ? .45 : .5 + Math.random() * .35); m.position.copy(p).addScaledVector(h.n, .004); m.lookAt(p.clone().add(h.n));
  fumaca(p, h.n, cor, n, f, h.mat === 'metal'); som.impacto(ouvido(p), h.mat);
}
function sangue(x, z, r) { const m = manchas.prox(); m.visible = true; m.position.set(x, mapa.chao(x, z, j.pos.y) + .006 + Math.random() * .004, z); m.scale.set(r, r * (.6 + Math.random() * .4), 1); m.rotation.z = Math.random() * 6; }

// ---------- tiro ----------
const frenteArma = () => new T.Vector3(0, 0, -1).applyQuaternion(arma.g.getWorldQuaternion(new T.Quaternion()));
function ejetar(d) { suporte.updateMatrixWorld(true); const g12 = d.bala === '12', c = capsulas.prox(); c.visible = true; c.userData.tipo = d.bala; c.material.color.set(g12 ? 0xa8201a : 0xc39a45); c.material.metalness = g12 ? 0 : .4; c.scale.set(g12 ? 1.6 : 1, g12 ? 2 : 1, g12 ? 1.6 : 1); c.position.copy(arma.g.localToWorld(arma.janela?.clone() || new T.Vector3(.02, .03, 0))); c.userData.v.set(1.6 + Math.random(), 1.4 + Math.random(), .3).applyQuaternion(suporte.quaternion); c.rotation.set(Math.random() * 3, 0, 1.5); }
// clarão do tiro: a parede encostada no cano não pode virar um holofote; quanto mais perto ela está, menos luz
const LADOS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new T.Vector3(x, 0, z));
function clarao(o, forca, min = .07) { let d = 2.6; for (const l of LADOS4) { const h = raio(o, l, d); if (h) d = h.t; } flash.position.copy(o); flash.intensity = forca * clamp((d / 2.6) ** 1.5, min, 1); }
function atirar() {
  const d = arma.def; if (cadencia > 0) return;
  if (recarga > 0) { if (d.cartucho && arma.mun > 0) recarga = 0; else return; }
  if (arma.mun <= 0) { if (gatilho.novo) { som.manejo(arma.seco || d.trava ? 'morto' : 'vazio'); if (!arma.seco || seca <= 0) seca = 1.1; arma.seco = true; } cadencia = .18; return; }
  arma.mun--; arma.seco = false; cadencia = d.cad; if (!arma.mun && d.trava) som.manejo('travou'); arma.puxa = 1; if (arma.anima) { arma.anima.tiroT = 0; arma.anima.atirou = true; } suporte.updateMatrixWorld(true);
  const o = arma.g.localToWorld(arma.boca.clone()), base = arma.g.localToWorld(new T.Vector3(0, arma.mira, -15)).sub(o).normalize(); som.tiro(d.voz, d.coice); som.zumbido(d.coice); inimigos.ouvir(j.pos); missao?.barulho(j.pos); tenso(.012);
  // se o cano atravessou uma parede, o tiro parte da câmera
  const ate = o.clone().sub(camera.position), L = ate.length(), ini = raio(camera.position, ate.normalize(), L) ? camera.position.clone() : o;
  for (let i = 0; i < (d.chumbos || 1); i++) {
    const e = d.chumbos ? .035 : .002, dir = base.clone().add(new T.Vector3((Math.random() - .5) * e, (Math.random() - .5) * e, (Math.random() - .5) * e)).normalize();
    balas.push({ p: ini.clone(), d: dir, v: d.vel, dano: d.dano, t: 0 });
  }
  clarao(o, 60); fogo.visible = true; fogo.position.copy(o).addScaledVector(base, .04); fogo.scale.setScalar(.07 + Math.random() * .06); fogo.material.rotation = Math.random() * 6;
  fumaca(o, base, 0xb5b5b0, 2, .9);
  if (d.move?.[0] !== 'pump') ejetar(d);
  const m = mirando ? .7 : 1; coice = Math.min(coice + d.coice, 3); j.pitch += .007 * d.coice * m; j.yaw += (Math.random() - .45) * .009 * d.coice * m; torce = (Math.random() - .3) * .05 * d.coice; trancoV += .09 * d.coice; pronto = 1.6;
}
// as balas voam de verdade: em 20 m, uma de pistola leva uns 55 ms
function voar(dt) {
  for (const b of balas) {
    const L = b.v * dt, h = raio(b.p, b.d, L), ini = inimigos.acerto(b.p, b.d, h ? h.t : L), a = missao?.acerto(b.p, b.d, ini ? ini.t : h ? h.t : L) || ini; b.t += dt; if (b.t > .6) b.fim = true;
    if (a) {
      b.fim = true; const q = b.p.clone().addScaledVector(b.d, a.t); fumaca(q, b.d.clone().negate(), 0x5a1612, 3, .8); som.impacto(ouvido(q), 'corpo'); sangue(q.x + b.d.x * .5, q.z + b.d.z * .5, .05 + Math.random() * .07);
      if (a.refem) a.quem.ferir(b.d); else if (a.quem.ferir(b.dano, j.pos, b.d, a)) { baixas++; partida?.registrar('eu', a.quem); }
    } else if (h) { b.fim = true; marcar(b.p.clone().addScaledVector(b.d, h.t), h); }
    b.p.addScaledVector(b.d, L);
  }
  balas = balas.filter(b => !b.fim);
}
// Munição de reserva: carregadores com o que sobrou em cada um; nas espingardas, cartuchos soltos.
// Fora das rodadas e do resgate ela não acaba, porque os inimigos também não.
const semFim = () => !missao && !partida?.ativa, cheio = d => d.cartucho ? d.pente * 3 : Array(d.pente >= 100 ? 1 : d.pente >= 50 ? 2 : 4).fill(d.pente);
const encher = a => { a.mun = a.def.pente; a.reserva = cheio(a.def); }, melhor = a => semFim() ? a.def.pente : a.def.cartucho ? (a.reserva ? a.def.pente : 0) : Math.max(0, ...a.reserva);
// A arma vazia não recarrega sozinha: ela para de atirar e a pessoa percebe. A bala que já está na câmara fica nela durante a troca.
// Um toque: com calma, e o carregador usado volta para o bolso. Dois toques, ou arma vazia: rápida, e o carregador cai no chão com o que tinha.
function recarregar() {
  const d = arma.def; if (recarga > 0) { const q = 1 - recarga / rSeg; if (!d.cartucho && !rapida && q < .2) { rapida = true; rSeg = arma.anima?.m.rapida.dur || d.recarga * .8; recarga = rSeg * (1 - q); } return; }
  if (arma.mun >= d.pente || j.morto || granadas.armada) return; arma.reserva ??= cheio(d); if (melhor(arma) <= (d.cartucho ? 0 : Math.max(0, arma.mun - 1))) { som.manejo('pega'); return; }
  arma.vazia = arma.mun === 0; rapida = !d.cartucho && arma.vazia; rSeg = d.recarga * (d.cartucho ? (j.estresse > .12 ? .86 : 1.12) : rapida ? .8 : 1.12); recarga = rSeg; seca = 0; arma.sons = 0; if (arma.anima) recarga = rSeg = arma.anima.m[clipe()].dur;
}
// qual dos três movimentos gravados vale agora
const clipe = () => arma.vazia ? 'vazia' : rapida ? 'rapida' : 'recarga';
function remendar() { const f = arma?.anima && arma.g.getObjectByName('fita'); if (f) f.visible = meuLado() === 'bandido'; }
function usar(i) { if (!armas[i]) return; idx = i; if (arma) suporte.remove(arma.g); arma = armas[i]; remendar(); suporte.add(arma.g); arma.pente.position.set(0, 0, 0); arma.pente.visible = !arma.oculto; arma.anima?.repouso(); recarga = 0; rapida = false; cadencia = .45; sway.y = -.6; $('gunSel').value = i; som.manejo('pega'); som.clique(); }
function largarPente() {
  const P = arma.anima?.pente, o = (P || arma.pente).clone(true); o.traverse(m => { m.visible = true; }); const g = new T.Group(); cena.add(g);
  if (P) { P.updateWorldMatrix(true, false); P.getWorldPosition(g.position); P.getWorldQuaternion(g.quaternion); o.position.set(0, 0, 0); o.quaternion.identity(); } else { o.position.copy(arma.penteC).negate(); arma.g.localToWorld(g.position.copy(arma.pente.position).add(arma.penteC)); arma.g.getWorldQuaternion(g.quaternion); }
  g.add(o); g.userData = { v: new T.Vector3(j.v.x, -.4, j.v.z), w: new T.Vector3(3 + Math.random() * 3, Math.random() * 2, 2) };
  caidos.push(g); if (caidos.length > 8) cena.remove(caidos.shift());
}

const tenso = f => { j.estresse = Math.min(.27, j.estresse + f); };
// tiro ou estilhaço no jogador; autor é quem fez, ou 'eu'
function machucar(dano, d, zona, autor) {
  tenso(1); j.vida -= dano; j.dano = 1; j.rastro = 9; j.sinal = 1; j.ultimo = 0; trancoV += 1.4; j.emp.levou(d, dano, zona, Math.random() < .5 ? 1 : -1, j.v); som.roca(1); j.pitch += (Math.random() - .3) * .05; j.yaw += (Math.random() - .5) * .07; som.batida();
  if (j.vida <= 0 && !j.morto) { granadas.cair(); j.morto = .001; gatilho.on = false; quedas++; if (partida?.ativa) autor === 'eu' ? partida.de('eu')[1]++ : partida.registrar(autor, 'eu'); }
}
// ---------- granadas ----------
// o que a granada pode mexer no jogo; o resto está em js/granada.js
const marcaQ = roda(6, () => { const m = new T.Mesh(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: bolinha([[0, 'rgba(12,10,8,.85)'], [.35, 'rgba(18,15,12,.6)'], [1, 'rgba(20,17,14,0)']]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.visible = false; cena.add(m); return m; });
const olhando = (a, s = 1) => new T.Vector3(Math.sin(a) * s, 0, Math.cos(a) * s), alturas = (p, topo) => [topo, new T.Vector3(p.x, p.y + (topo.y - p.y) * .72, p.z), new T.Vector3(p.x, p.y + .45, p.z)];
const mundoG = {
  j, som, ouvido: p => ouvido(p), orelha: () => orelha(), clarao: (p, f, tam) => { clarao(p, f, .35); fogo.visible = true; fogo.t = 0; fogo.position.copy(p); fogo.scale.setScalar(tam); }, tremer: f => { trancoV += f * .55; j.sinal = Math.max(j.sinal, f * .12); }, get suporte() { return suporte; },
  queima(p) { const m = marcaQ.prox(); m.visible = true; m.position.set(p.x, mapa.chao(p.x, p.z, p.y) + .008, p.z); m.scale.setScalar(.65 + Math.random() * .3); m.rotation.y = Math.random() * 6; },
  estilhaco(q, h, o, n) { fumaca(o, n, 0xffc070, 2, 7, true); if (h) marcar(q, h); },
  gente() { const r = [...inimigos.a, ...(partida?.ativa ? partida.aliados.a : [])].filter(e => !e.morto && e.modelo).map(e => ({ quem: e, pontos: alturas(e.pos, e.olho), frente: olhando(e.giro) })); if (!j.morto) r.push({ quem: 'eu', pontos: alturas(j.pos, j.olho.clone()), frente: olhando(j.cy, -1) }); if (missao) for (const e of missao.a) if (e.vivo) r.push({ quem: e, refem: true, pontos: alturas(e.pos, new T.Vector3(e.pos.x, e.pos.y + (e.estado === 'preso' ? .8 : 1.5), e.pos.z)), frente: olhando(e.giro || 0) }); return r; },
  ferir(q, dano, d, p, zona) {
    const e = q.quem; if (e === 'eu') { if (!missao?.fim) machucar(dano, d, zona, 'eu'); return; } if (q.refem) { if (dano > 45) e.ferir(d); else e.medo = 1; return; }
    fumaca(q.pontos[1], d.clone().negate(), 0x5a1612, 3, .8); if (!e.ferir(dano / ZONAS[zona], p, d, { zona, lado: Math.random() < .5 ? 1 : -1 })) return; if (e.grupo === inimigos) { baixas++; partida?.registrar('eu', e); } else partida.de(e)[1]++;
  },
  cegar(q, k) { if (q.quem === 'eu') { j.cega = Math.max(j.cega, Math.min(1, k)); tenso(.2); } else if (q.refem) q.quem.medo = 1; else q.quem.cegar(k); },
  grupos: () => partida?.ativa ? [inimigos, partida.aliados] : [inimigos], amigos: () => partida?.ativa ? partida.aliados : null, partida: () => partida, missao: () => missao, preso: () => !!partida?.espera, semFim: () => semFim(), trava: () => recarga > 0 || caderno.on
};
let granadas;
const granada = on => { if (!on) return granadas.soltar(); if (!j.morto && recarga <= 0 && !caderno.on) { granadas.apertar(); if (granadas.ocupada) mirando = false; } };

const eventos = {
  sangue, pisou(p, forca, quem) { const o = orelha(); if (p.distanceToSquared(o) > 400) return; som.passoDe(...ouvido(new T.Vector3(p.x, p.y + .1, p.z)), forca * (partida?.ativa && quem?.grupo === partida.aliados ? .55 : 1), mapa.piso(p.x, p.z), !visivel(o, new T.Vector3(p.x, p.y + 1.2, p.z))); },
  recarregou(p) { if (p.distanceTo(j.olho) > 14) return; const q = ouvido(new T.Vector3(p.x, p.y + 1.2, p.z)), t = !visivel(j.olho, new T.Vector3(p.x, p.y + 1.2, p.z)); som.manejo('tira', q, t); setTimeout(() => som.manejo('poe', q, t), 1100); setTimeout(() => som.manejo('puxa', q, t), 1700); },
  caiu(p) { som.queda(ouvido(new T.Vector3(p.x, p.y + .2, p.z))); },
  // quem: soldado que levou o tiro (dois times); sem ele, o alvo era o jogador
  atirou(o, d, h, acertou, dano = 0, voz = 'fuzil', quem, zona, autor) {
    if (partida?.ativa && autor) (autor.grupo === inimigos ? partida.aliados : inimigos).ouvir(autor.pos);
    if (!quem && partida?.ativa && autor?.grupo === partida.aliados) return;   // bala de colega nunca é contra o jogador
    if (quem) {
      const L = o.distanceTo(orelha()); som.tiroLonge(ouvido(o), voz, !visivel(o, orelha()), autor); if (L < 30) { clarao(o, 45); fogo.visible = true; fogo.position.copy(o); fogo.scale.setScalar(.25); } if (L < 7) tenso(.015);
      if (acertou && !quem.morto) { const a = quem.olho; a.y -= zona === 'cabeca' ? 0 : zona === 'perna' ? 1 : .4; fumaca(a, d.clone().negate(), 0x5a1612, 2, .8); som.impacto(ouvido(a), 'corpo'); if (quem.ferir(dano / (ZONAS[zona] || 1), autor.pos, d, { zona, cabeca: zona === 'cabeca', lado: Math.random() < .5 ? 1 : -1 })) partida.registrar(autor, quem); } else if (h) marcar(o.clone().addScaledVector(d, h.t), h); return;
    }
    som.tiroLonge(ouvido(o), voz, !visivel(o, j.olho), autor); clarao(o, 45); fogo.visible = true; fogo.position.copy(o); fogo.scale.setScalar(.25); tenso(.08);
    missao?.barulho(o); if (acertou && !missao?.fim) { machucar(dano, d, zona, autor); som.zumbido(3); }
    else { som.zunido(); if (h) marcar(o.clone().addScaledVector(d, h.t), h); }
  }
};
function limpar() { for (const m of [...furos.a, ...marcaQ.a, ...manchas.a, ...po.a, ...capsulas.a]) m.visible = false; caidos.forEach(o => cena.remove(o)); caidos = []; balas = []; }
// câmera do jogador e, depois da morte dele, a dos colegas
const sinal = new Sinal({ chiado: som.chiado }, () => { if (!partida?.ativa) return false; giroCam = null; return !!partida.proximo(); });
let gc = { p: new T.Vector3(), q: new T.Quaternion() }, cabeca = null;
const semCabeca = e => { const o = e?.ossos?.Head; if (o === cabeca) return; cabeca?.scale.setScalar(1); cabeca = o || null; cabeca?.scale.setScalar(.01); };
// presa ao corpo do colega: sente cada passo, vê as mãos e a arma dele e cai junto se ele morrer
const eC = new T.Euler(0, 0, 0, 'YXZ'), qC = new T.Quaternion(), mC = new T.Matrix4(), vC = new T.Vector3(), MEIA = new T.Quaternion(0, 1, 0, 0);
function camColega(e, dt) {
  const o = e.ossos, k = f => 1 - Math.exp(-dt * f); if (!o) return; semCabeca(e); const novo = giroCam === null; e.g.updateMatrixWorld(true); qC.setFromRotationMatrix(mC.extractRotation(o.Chest.matrixWorld));
  if (e.morto) { vC.setFromMatrixPosition(o.Head.matrixWorld); vC.y = Math.max(vC.y, mapa.chao(vC.x, vC.z, e.pos.y) + .1); if (giroCam === null) { gc.p.copy(vC); gc.q.copy(qC).multiply(MEIA); giroCam = 0; } camera.position.copy(gc.p.lerp(vC, k(18))); camera.quaternion.copy(gc.q.slerp(qC.multiply(MEIA), k(9))); return; }
  eC.setFromQuaternion(qC); const a = e.giro + Math.PI, dif = (x, y) => Math.atan2(Math.sin(x - y), Math.cos(x - y)); if (novo) { giroCam = a; Object.assign(gc, { y: dif(eC.y, e.giro), x: eC.x, z: eC.z, alto: 0, vy: 0 }); }
  const y = dif(eC.y, e.giro); gc.y += (y - gc.y) * k(1.6); gc.x += (eC.x - gc.x) * k(1.6); gc.z += (eC.z - gc.z) * k(1.6); giroCam += dif(a, giroCam) * k(10);
  const v = e.aponta && e.alvo?.olho, pit = v ? clamp(Math.atan2(v.y - e.pos.y - 1.55, Math.hypot(v.x - e.pos.x, v.z - e.pos.z)), -.6, .6) : 0; gc.alto += (pit - gc.alto) * k(7);
  const h = e.g.worldToLocal(vC.setFromMatrixPosition(o.Head.matrixWorld)); h.x += .05; h.y += .1; h.z -= .1; e.g.localToWorld(h); // amacia os degraus sem ficar para trás: atrasada na subida, a câmera entrava no pescoço dele
  if (!novo) { const er = h.y - gc.p.y, w = 15; gc.vy += er * w * w * dt; h.y = clamp(gc.p.y + (gc.vy + 1.7 * w * er) * dt, h.y - .035, h.y + .06); } gc.p.copy(h); camera.position.copy(h);
  const f = cfg.tremor * .5; camera.rotation.set(gc.alto - .16 - (eC.x - gc.x) * f - e.rec * .012, giroCam + (y - gc.y) * f, -(eC.z - gc.z) * f + ruido(tempo * .7, 3) * .01); gc.q.copy(camera.quaternion);
}
function renascer() { j.agachado = false; sinal.religar(); semCabeca(null); limpar(); Object.assign(j, { yaw: 0, pitch: mapa.pitch, cy: 0, cp: mapa.pitch, vida: 100, morto: 0, dano: 0, perda: 0, rastro: 0, sinal: 0, estresse: 0, cega: 0, inclina: 0 }); granadas.encher(); j.emp.zera(); j.pos.copy(partida?.ativa ? partida.aliados.base.p : mapa.inicio); if (partida?.ativa) j.yaw = partida.aliados.base.giro - Math.PI; base = j.pos.y; j.v.set(0, 0, 0); desdeInicio = 0; caderno.on = false; armas.forEach(a => { if (a) encher(a); }); if (missao) missao.comecar(inimigos, j.pos); else if (partida?.ativa) partida.rodada(); else inimigos.nascer(j.pos); usar(idx); }

// ---------- laço ----------
const ruido = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 3.1 + s * 2.3) * .3 + Math.sin(t * 5.3 + s * 4.1) * .2;
const vista = new T.Frustum(), mv = new T.Matrix4(), bola = new T.Sphere(new T.Vector3(), 1.9);
let giroCam = null, naLuneta = false, abre = 0, pronto = 0, baixa = 0, torce = 0, corrida = 0, respira = 0, lean = 0;
// auxílio de mira: puxa devagar para o peito do inimigo visível mais perto do centro e freia o giro ao passar por ele
const AJUDA = { leve: { cone: .075, puxa: 1.8, teto: .10, freio: .3 }, media: { cone: .12, puxa: 3.2, teto: .22, freio: .45 } };
let ajuda = null, noAlvo = 0, giroT = 9;
function ajudar(dt) {
  noAlvo = 0; giroT += dt; if (!ajuda || recarga > 0) return; let m = null;
  for (const e of inimigos.a) {
    if (e.morto) continue; const p = new T.Vector3(e.pos.x, e.pos.y + 1.32 - .3 * (e.baixo || 0), e.pos.z), d = p.clone().sub(camera.position), l = d.length(); if (l > 30 || l < .8) continue;
    const a = Math.atan2(-d.x, -d.z) - j.yaw, y = Math.atan2(Math.sin(a), Math.cos(a)), x = Math.atan2(d.y, Math.hypot(d.x, d.z)) - j.pitch, q = Math.hypot(x, y); if (q < ajuda.cone && (!m || q < m.q) && enxerga(camera.position, p)) m = { x, y, q };
  }
  if (!m) return; noAlvo = 1 - m.q / ajuda.cone;
  // só puxa quando a pessoa está mirando, atirando ou mexendo a visão; parada, a mão não se move sozinha
  if ((mirando || gatilho.on || giroT < .15) && m.q > .004) { const v = Math.min(m.q * ajuda.puxa, ajuda.teto) * dt / m.q; j.yaw += m.y * v; j.pitch += m.x * v; }
}
// ---------- resgate ----------
let fimT = 0;
// ---------- caderno ----------
// só pode ser aberto nos segundos iniciais; no fim da partida ou do resgate ele abre sozinho com o resultado
const podeCaderno = () => !j.morto && (partida?.ativa ? partida.fase === 'prep' : !!missao?.fim || desdeInicio < 8);
const anotar = () => caderno.escrever(partida?.ativa ? partida.anotacoes : missao ? { titulo: missao.fim === 'vitoria' ? 'Resgate feito!' : missao.fim ? 'Refém atingido' : 'Resgate', sub: `${missao.salvos}/${missao.a.length}`, grupos: [{ nome: 'Hoje', cor: '#1b55b8', linhas: [['Eu', baixas, quedas, true]] }], notas: missao.fim === 'vitoria' ? [`Tempo: ${Math.floor(missao.t / 60)} min ${Math.floor(missao.t % 60)} s`] : missao.fim ? ['Não atirar perto deles.'] : ['Achar os 2 reféns', 'e levar até o portão.'] } : { titulo: 'Treino', sub: '', grupos: [{ nome: 'Hoje', cor: '#1b55b8', linhas: [['Eu', baixas, quedas, true]] }] });
function abrirCaderno(on = !caderno.on) { if (on && (!podeCaderno() || granadas.armada)) return; if (on === caderno.on) return; caderno.on = on; if (on) { anotar(); mirando = false; gatilho.on = gatilho.novo = false; } som.manejo('pega'); }
let quedas = 0;
function cuidar(dt, vivo) {
  const antes = missao.fim; missao.tick(dt, j); const r = vivo && !missao.fim ? missao.perto(j) : null, segura = soltando || teclas.Space;
  $('tSolta').hidden = !r; $('solta').hidden = !r; if (r) { if (segura) { if (r.soltar(dt)) { som.pancada(); soltando = false; } } else r.solto = Math.max(0, r.solto - dt * 2); $('solta').style.setProperty('--p', r.solto || 0); }
  if (missao.fim) { fimT += dt; if (!antes) { fimT = 0; if (vivo) abrirCaderno(true); } }
}
// sombra de contato nos mapas com luz pronta: um borrão sob cada pessoa
const borroes = Array.from({ length: 11 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: bolinha([[0, 'rgba(0,0,0,.75)'], [.45, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.visible = false; cena.add(m); return m; });
function sombras() { const q = mapa.nome !== 'galpao' ? [...inimigos.a, ...(missao?.a || []), ...(partida?.ativa ? partida.aliados.a : [])] : []; borroes.forEach((m, i) => { const e = q[i]; m.visible = !!e && e.g.visible; if (!m.visible) return; const p = e.corpo?.p?.[0] || e.pos, y = mapa.chao(p.x, p.z, e.pos.y); m.position.set(p.x, y + .016, p.z); m.rotation.set(Math.atan((mapa.chao(p.x, p.z + .4, y) - mapa.chao(p.x, p.z - .4, y)) / -.8), 0, Math.atan((mapa.chao(p.x + .4, p.z, y) - mapa.chao(p.x - .4, p.z, y)) / .8)); m.scale.setScalar(e.corpo ? 1.5 : e.joelho > .5 ? 1.15 : .95); }); }
function passoFixo(dt) {
  tempo += dt; desdeInicio += dt; cadencia -= dt; mundo.tick(tempo);
  if (partida?.ativa && partida.acabou && partida.fase === 'prep' && !caderno.on && desdeInicio > .5 && desdeInicio < .6) abrirCaderno(true); if (caderno.on && !podeCaderno()) abrirCaderno(false); const le = caderno.passo(dt, camera);
  const tr = bodycam ? cfg.tremor : .1, vivo = !j.morto, preso = partida?.espera ? 0 : 1, D = arma.def, est = j.estresse;
  // movimento tático: passos curtos, arranque e parada com inércia
  const f = vivo ? (teclas.KeyW ? 1 : 0) - (teclas.KeyS ? 1 : 0) - joy.y : 0, l = vivo ? (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0) + joy.x : 0, m = Math.max(1, Math.hypot(f, l));
  const corre = le < .1 && (teclas.ShiftLeft || teclas.ShiftRight || Math.hypot(joy.x, joy.y) > .97) && f > 0 && !mirando && !j.agachado && recarga <= 0 && !granadas.armada;
  const acelera = teclas.ShiftLeft || teclas.ShiftRight || Math.hypot(joy.x, joy.y) > .97; if (vivo) ajudar(dt);
  const V = j.agachado ? 1.05 : mirando ? (acelera ? 2.3 : 1.75) : corre ? 3.9 : 1.9, s = Math.sin(j.yaw), c = Math.cos(j.yaw), k = 1 - Math.exp(-dt * (corre ? 5 : 6.5));
  j.v.x = lerp(j.v.x, (-s * f + c * l) / m * V * preso, k); j.v.z = lerp(j.v.z, (-c * f - s * l) / m * V * preso, k);
  // tiro que não mata tira o equilíbrio: o corpo é levado e as pernas compensam
  const E = j.emp, tonto = vivo ? E.passo(dt) : 0; if (E.on && vivo) { const q = 1 - Math.exp(-dt * 9 * tonto); j.v.x = lerp(j.v.x, E.v.x, q); j.v.z = lerp(j.v.z, E.v.z, q); }
  const ant = j.pos.clone(); j.pos.addScaledVector(j.v, dt); colidir(j.pos, .3, ant); j.vel = Math.hypot(ant.x - j.pos.x, ant.z - j.pos.z) / dt; base = lerp(base, j.pos.y, 1 - Math.exp(-dt * 14));
  const fase = j.passo; j.passo += j.vel * dt * (corre ? 2 : 2.6);
  if (Math.floor(fase / Math.PI) !== Math.floor(j.passo / Math.PI) && j.vel > .4) { som.passo(j.agachado ? .18 : corre ? 1.2 : .45, mapa.piso(j.pos.x, j.pos.z)); trancoV -= (corre ? .5 : .1) * tr; }
  // inclinar o tronco na quina, até uns 14 graus
  const quer = vivo ? (teclas.KeyE || lean > 0 ? 1 : 0) - (teclas.KeyQ || lean < 0 ? 1 : 0) : 0; j.inclina = lerp(j.inclina, quer, 1 - Math.exp(-dt * 6));
  let desl = j.inclina * .42; if (Math.abs(desl) > .02) { const lado = new T.Vector3(Math.cos(j.cy) * Math.sign(desl), 0, -Math.sin(j.cy) * Math.sign(desl)), h = raio(new T.Vector3(j.pos.x, j.pos.y + 1.4, j.pos.z), lado, Math.abs(desl) + .2); if (h) desl = Math.sign(desl) * Math.max(0, h.t - .2); }
  // a arma aponta primeiro; o corpo e a câmera viram depois
  j.pitch = clamp(j.pitch, -1.2, 1.2); const folga = bodycam ? cfg.folga * (mirando ? .06 : .4) : 0;
  if (folga < .001) { j.cy = j.yaw; j.cp = j.pitch; } else {
    const g = 1 - Math.exp(-dt * (mirando ? 11 : 5.5)); j.cy += (j.yaw - j.cy) * g; j.cp += (j.pitch - j.cp) * g;
    j.cy = clamp(j.cy, j.yaw - folga, j.yaw + folga); j.cp = clamp(j.cp, j.pitch - folga * .5, j.pitch + folga * .5);
  }
  trancoV += (-tranco * 260 - trancoV * 17) * dt; tranco += trancoV * dt;
  j.mira = lerp(j.mira, mirando && recarga <= 0 && vivo && !caderno.on && !granadas.ocupada ? 1 : 0, 1 - Math.exp(-dt * 8 / D.peso)); coice *= Math.exp(-dt * 10); pronto -= dt; torce *= Math.exp(-dt * 9);
  // arma baixa enquanto não aponta; puxar o gatilho levanta antes de disparar
  if (gatilho.on || gatilho.novo) pronto = Math.max(pronto, .5);
  j.linha = vivo && (mirando || pronto > 0);   // os colegas saem da frente do cano
  baixa = lerp(baixa, bodycam && cfg.guarda && !mirando && pronto <= 0 && recarga <= 0 && seca <= 0 ? 1 : 0, 1 - Math.exp(-dt * (pronto > 0 || mirando ? 15 : 5) / D.peso));
  j.alt = lerp(j.alt, j.agachado ? 1.02 : 1.6, 1 - Math.exp(-dt * 6));
  const an = Math.min(j.vel / 2.6, 1.5) * tr * (1 - j.mira * .5), P = j.passo, cl = Math.cos(j.cy), sl = Math.sin(j.cy), late = Math.sin(P) * .03 * an + desl, vl = j.v.x * cl - j.v.z * sl;
  camera.position.set(j.pos.x + cl * late, base + j.alt - Math.abs(Math.sin(P)) * .03 * an - Math.abs(desl) * .16 + tranco * .1 + Math.sin(tempo * (1.5 + est)) * .004 * (1 + est), j.pos.z - sl * late);
  const nt = (1 + est * 1.6) * tr;
  camera.rotation.set(j.cp + tranco * .16 * tr + Math.sin(P * 2) * .006 * an + ruido(tempo, 1) * .008 * nt, j.cy + Math.sin(P) * .011 * an + ruido(tempo, 5) * .009 * nt, -desl * (.58 + cfg.clima * .25) - vl * .02 * tr + Math.sin(P) * .013 * an + ruido(tempo * .7, 3) * .012 * nt + tranco * .08 * tr);
  if (tonto > .01) { const ex = E.inc.x * cl - E.inc.z * sl, ez = E.inc.x * sl + E.inc.z * cl, n = Math.min(1, tr); camera.position.x += E.inc.x * .3; camera.position.z += E.inc.z * .3; camera.position.y -= E.dobra * .16; camera.rotation.z -= ex * .75 * n; camera.rotation.x += ez * .55 * n; sway.x += E.torce * dt * 1.1; sway.y -= tonto * dt * .9; }
  const gt = vivo ? granadas.tronco : 0; if (Math.abs(gt) > .002) { camera.rotation.y += gt * .075; camera.rotation.z += gt * .06; camera.rotation.x += gt * .035; camera.position.y += Math.min(0, gt) * .03; }
  if (!vivo) { j.morto += dt; const q = Math.min(1, j.morto * 1.8), e = q * q; camera.position.y = lerp(camera.position.y, base + .16, e); camera.rotation.z += e * 1.35; camera.rotation.x = lerp(camera.rotation.x, .1, e); j.sinal = 0; }
  j.olho.copy(camera.position); mapa.camera = giroCam !== null ? gc.p : j.olho;

  // arma: peso, balanço do andar e do estresse mexem no cano de verdade
  const frente = new T.Vector3(-Math.sin(j.yaw) * Math.cos(j.pitch), Math.sin(j.pitch), -Math.cos(j.yaw) * Math.cos(j.pitch)), perto = raio(camera.position, frente, 1.4);
  const M = j.mira, curta = D.len < .32, dz = D.ombro ? lerp(...D.ombro, M) : curta ? -.56 : -(D.len * .3 + .36), alcance = -dz + D.len * .5 + .04; parede = lerp(parede, perto && perto.t < alcance ? 1 - perto.t / alcance : 0, 1 - Math.exp(-dt * 10));
  sway.x = lerp(sway.x, 0, 1 - Math.exp(-dt * 7 / D.peso)); sway.y = lerp(sway.y, 0, 1 - Math.exp(-dt * 6 / D.peso)); corrida = lerp(corrida, corre ? 1 : 0, 1 - Math.exp(-dt * 7 / D.peso));
  let rx = 0, ry = 0, rz = 0, y = 0, x = 0; const bal = (1 - M * .7) * Math.min(j.vel / 2.2, 1.6), osc = (.0035 + est * .007 + bal * .007) * (1 - M * .45) * (.6 + D.peso * .5) * (j.agachado ? .6 : 1);
  const g0 = new T.Vector3(lerp(curta ? .15 : .14, 0, M) + Math.sin(P) * .008 * bal, lerp(curta ? -.115 : -.19, -arma.mira - .001, M) - Math.abs(Math.cos(P)) * .009 * bal, dz + coice * .026 + parede * .32);
  if (recarga > 0) {
    recarga -= dt; const q = 1 - recarga / rSeg;
    const an = arma.anima?.m[clipe()]; if (!an) { const e = poseRecarga(arma, clamp(q, 0, 1), g0).inclina; rx = .22 * e; rz = (curta ? .3 : .45) * e; x = -.05 * e; y = .035 * e; }
    const larga = () => { if (rapida) { largarPente(); arma.mun = Math.min(arma.mun, 1); } }, marcos = an ? [[an.some?.[0] ?? 2, larga], ...an.sons.map(([t, n]) => [t, () => som.manejo(n)])] : D.cartucho ? [[.8, () => { som.manejo('cartucho'); }]] : [[.05, () => som.manejo('pega')], [.2, () => som.manejo('tira')], [.24, larga], [.76, () => som.manejo('poe')], [.9, () => { if (arma.vazia) som.manejo(D.trava ? 'solta' : 'puxa'); }]];
    marcos.forEach(([t, fz], i) => { if (q >= t && !(arma.sons & 1 << i)) { arma.sons |= 1 << i; fz(); } });
    if (recarga <= 0) { if (D.cartucho) { arma.mun++; if (!semFim()) arma.reserva--; if (arma.mun < D.pente && melhor(arma) && !gatilho.on) { recarga = rSeg; arma.sons = 0; } } else { const c = Math.min(arma.mun, 1), R = arma.reserva; let n = D.pente; if (!semFim()) { n = R.splice(R.indexOf(melhor(arma)), 1)[0]; if (arma.mun > 1) R.push(arma.mun - 1); } arma.mun = n + c; } rapida = recarga > 0 && rapida; }
  }
  // não disparou: inclina a arma e olha a janela do ferrolho, como se faz de verdade
  if (seca > 0) { seca -= dt; const e = recarga > 0 ? 0 : Math.max(0, Math.sin(clamp(1 - seca / 1.1, 0, 1) * Math.PI)) ** .6; rx += e * .16; rz += e * .5; x -= e * .035; y += e * .03; }
  suporte.position.copy(camera.position); suporte.rotation.set(j.pitch, j.yaw, camera.rotation.z * .85);
  const g = arma.g; const bx = baixa * (1 - corrida); g.position.set(g0.x + x - bx * .03, g0.y + y - corrida * .1 - bx * .17 - le * .2 - granadas.k * .07, g0.z + corrida * .1 + bx * .13);
  g.rotation.set(rx + sway.y * .5 + coice * .055 * (D.salto || 1) * (1 - M * .35) + bx * .12 + parede * .9 - corrida * .75 + ruido(tempo, 9) * osc, ry + sway.x * .6 + torce + bx * .16 + corrida * .35 + ruido(tempo, 13) * osc, rz + Math.sin(P) * .02 * bal + sway.x * .5 - granadas.k * .16 - gt * .12);
  const A = arma.anima, feito = A && A.quadro(dt, { puxado: gatilho.on && pronto > 0, aberto: D.trava && arma.mun === 0, clipe: recarga > 0 && clipe(), q: clamp(1 - recarga / rSeg, 0, 1) });
  if (feito) { g.position.add(A.inclina.position); g.quaternion.multiply(A.inclina.quaternion); }
  g.updateMatrix(); const gq = g.quaternion, noSup = p => p.clone().applyMatrix4(g.matrix);
  // indicador fora do gatilho até levantar a arma; a esquerda muda a pegada conforme a tarefa
  const pega = recarga > 0 ? 1 - recarga / rSeg : -1, traz = pega >= 0 && (D.cartucho ? pega > .3 && pega < .9 : pega > .1 && pega < .92);
  bracos.dedos(0, pronto > 0 || mirando ? 'gatilho' : 'dedo', gatilho.on || arma.puxa > .5 ? 1 : 0, dt); bracos.dedos(1, feito ? feito.pose : pega < 0 ? (D.dupla ? 'cobrir' : 'apoio') : traz ? 'pegar' : 'solta', 0, dt);
  bracos.pose(0, noSup(arma.dir.p), gq.clone().multiply(arma.dir.q));
  if (feito) bracos.pose(1, noSup(feito.p), gq.clone().multiply(feito.q));
  else if (recarga > 0) { const r = poseRecarga(arma, clamp(1 - recarga / rSeg, 0, 1), g0); arma.pente.position.copy(r.pente); arma.pente.visible = !r.some && (!arma.oculto || r.pente.lengthSq() > 1e-6); bracos.pose(1, noSup(r.p), gq.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.5, .1, .15)).slerp(arma.esq.q, r.giro))); }
  else { arma.pente.position.set(0, 0, 0); arma.pente.visible = !arma.oculto; bracos.pose(1, noSup(arma.esq.p), gq.clone().multiply(arma.esq.q)); }
  if (le > .02) { const m = caderno.mao(), e = bracos.b[1].mao.g; bracos.dedos(1, 'pegar', 0, dt); bracos.pose(1, e.position.clone().lerp(m.p, le), e.quaternion.clone().slerp(m.q, le)); }
  // peças móveis: ferrolho recua no tiro, trava atrás quando esvazia; bomba e ferrolho manual fazem o ciclo entre tiros
  if (A) arma.puxa *= Math.exp(-dt * 26); const tipo = D.move?.[1]; if (tipo) {
    let s = 0; if (tipo === 'tiro') { arma.puxa *= Math.exp(-dt * 26); s = D.trava && arma.mun === 0 && (recarga <= 0 || recarga > rSeg * .1) ? 1 : !D.trava && recarga > 0 && arma.vazia ? Math.max(0, Math.sin(clamp((1 - recarga / rSeg - .84) / .12, 0, 1) * Math.PI)) : arma.puxa; }
    else if (tipo === 'ciclo') { const q = 1 - cadencia / D.cad; if (arma.puxa && q > .25) { s = Math.sin(clamp((q - .25) / .6, 0, 1) * Math.PI); if (arma.puxa === 1) { arma.puxa = .9; if (D.move[0] === 'pump') { som.manejo('bombaTras'); ejetar(D); } else som.manejo('puxa'); } else if (arma.puxa === .9 && q > .6) { arma.puxa = .8; D.move[0] === 'pump' ? som.manejo('bombaFrente') : som.clique(); } if (q >= .85) arma.puxa = 0; } }
    else { abre = lerp(abre, recarga > 0 ? 1 : 0, 1 - Math.exp(-dt * 10)); s = abre; }
    arma.mover(s); if (arma.acomp && recarga <= 0 && le < .02) bracos.pose(1, noSup(arma.esq.p.clone().add(new T.Vector3(0, 0, arma.acomp))), gq.clone().multiply(arma.esq.q));
  }
  const gk = granadas.mao(dt); if (gk > .02 && recarga <= 0) { const e = bracos.b[1].mao.g; bracos.dedos(1, 'lata', 0, dt); bracos.pose(1, e.position.clone().lerp(granadas.p, gk), e.quaternion.clone().slerp(granadas.q, gk)); }
  naLuneta = !!D.luneta && j.mira > .9 && vivo && recarga <= 0; $('hud').classList.toggle('luneta', naLuneta); if (naLuneta) { arma.g.updateWorldMatrix(true, false); camera.quaternion.copy(arma.g.getWorldQuaternion(new T.Quaternion())); }
  suporte.visible = vivo && !naLuneta; suporte.updateMatrixWorld(true);
  lanterna.position.copy(g.localToWorld(arma.boca.clone().add(new T.Vector3(0, -.04, 0)))); lanterna.target.position.copy(lanterna.position).add(frenteArma()); lanterna.target.updateMatrixWorld();
  if (vivo && le < .15 && granadas.k < .2 &&  cadencia <= 0 && corrida < .4 && baixa < .15 && preso && (gatilho.novo || (gatilho.on && D.auto))) { atirar(); gatilho.novo = false; }
  voar(dt); granadas.tick(dt);
  for (const o of caidos) { const u = o.userData; if (o.position.y > (u.c = mapa.chao(o.position.x, o.position.z, j.pos.y) + .03)) { u.v.y -= 9.8 * dt; o.position.addScaledVector(u.v, dt); o.rotation.x += u.w.x * dt; o.rotation.z += u.w.z * dt; if (o.position.y <= u.c) { o.position.y = u.c; o.rotation.set(0, u.w.y, Math.PI / 2); som.pancada(); inimigos.ouvir(o.position, 7); } } }
  // correr não cansa. A tensão do tiroteio treme pouco e passa logo; a respiração forte é só de quem está ferido
  j.estresse = Math.max(0, j.estresse - dt * .09); som.respirar(vivo ? (j.perda || 0) * .9 : 0); j.cega = Math.max(0, j.cega - dt / (j.cega > .8 ? 5 : 3.6));

  // efeitos
  flash.intensity *= Math.exp(-dt * 75); if ((fogo.t = fogo.visible ? (fogo.t || 0) + dt : 0) > .028) fogo.visible = false;
  for (const p of po.a) if (p.visible) { const u = p.userData; u.t += dt; const q = u.t / u.d; if (q >= 1) { p.visible = false; continue; } u.v.multiplyScalar(Math.exp(-dt * 4)); p.position.addScaledVector(u.v, dt); p.scale.setScalar(u.r + (u.f ? 0 : q * .28)); p.material.opacity = (1 - q) * (u.f ? 1 : .5); }
  for (const o of capsulas.a) if (o.visible && o.position.y > (o.userData.c = mapa.chao(o.position.x, o.position.z, j.pos.y) + .012)) { o.userData.v.y -= 9.8 * dt; o.position.addScaledVector(o.userData.v, dt); o.rotation.x += dt * 14; if (o.position.y <= o.userData.c) { o.position.y = o.userData.c; o.rotation.x = Math.PI / 2; som.capsula(ouvido(o.position), o.userData.tipo, mapa.piso(o.position.x, o.position.z)); } }
  inimigos.tick(dt, j); if (missao) cuidar(dt, vivo); if (partida?.ativa && partida.tick(dt) === 'nova') return renascer();
  // a morte derruba a câmera; logo depois o sinal chia, corta e passa para um colega vivo
  const dono = vivo ? null : partida?.ativa ? partida.vista : null, caiu = vivo ? 0 : dono ? dono.morto : j.morto; if (caiu > (dono ? 1.1 : 1.25)) sinal.cortar(); sinal.passo(dt, caiu > .35 && caiu < 1.2 ? .09 : 0);
  if (partida?.ativa && !vivo && partida.vista && !sinal.perdido) camColega(partida.vista, dt); else { giroCam = null; if (vivo) semCabeca(null); }
  sombras();
  j.dano *= Math.exp(-dt * 2.2); if (vivo) { j.sinal *= Math.exp(-dt * 7); if ((j.ultimo += dt) > 7) j.vida = Math.min(100, j.vida + dt * 4);
    // ferido, o jogador deixa rastro de sangue até a vida começar a voltar
    if (j.vida < 100 && j.rastro > 0) { j.rastro -= dt; if ((j.gota = (j.gota || 0) + j.vel * dt) > .5) { j.gota = 0; sangue(j.pos.x + (Math.random() - .5) * .2, j.pos.z + (Math.random() - .5) * .2, .02 + Math.random() * .03); } } }
  j.perda = lerp(j.perda || 0, 1 - Math.max(0, j.vida) / 100, 1 - Math.exp(-dt * 6));
  som.lugar(mapa.lugar(j.pos.x, j.pos.z));
  // microfone preso ao corpo: sopra no giro e raspa quando ele arranca ou para de girar
  const gira = Math.atan2(Math.sin(camera.rotation.y - giroMic), Math.cos(camera.rotation.y - giroMic)) / dt; giroMic = camera.rotation.y; if (Math.abs(gira) < 30 && !sinal.cortando && !sinal.perdido) { som.vento(gira, giroCam !== null ? partida.vista.vel.length() : vivo ? j.vel : 0); const a = Math.abs(gira - giraMic); giraMic = lerp(giraMic, gira, 1 - Math.exp(-dt * 10)); if ((espera -= dt) < 0 && a > 3.4) { som.roca(Math.min(1, a / 11)); espera = .34; } }
}
let giroMic = 0, giraMic = 0, espera = 0;

// soldado inteiro atrás de parede não é desenhado: confere alguns pontos do corpo umas 8 vezes por segundo e segura a resposta por um instante
const ponta = new T.Vector3();
function descoberto(e, dt) {
  if (e.morto || e.pos.distanceToSquared(camera.position) < 30) return true; e.some = (e.some || 0) - dt; if ((e.confere = (e.confere ?? Math.random() * .12) - dt) > 0) return e.some > 0; e.confere = .12;
  const dx = e.pos.x - camera.position.x, dz = e.pos.z - camera.position.z, l = Math.hypot(dx, dz) || 1, [vx, vz] = [dz / l, -dx / l], ax = (e.vel.x || 0) * .3, az = (e.vel.z || 0) * .3;
  for (const [s, h] of [[0, 1.6], [.9, 1.25], [-.9, 1.25], [0, .6], [.45, 1.6], [-.45, 1.6]]) { ponta.set(e.pos.x + vx * s + ax, e.pos.y + h, e.pos.z + vz * s + az); if (visivel(camera.position, ponta)) { e.some = .45; return true; } }
  return e.some > 0;
}
const agoraTxt = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
let ult = 0, ay = 0, ap = 0;
function quadro(t) {
  requestAnimationFrame(quadro); const cru = t - ult, t0 = performance.now(), real = Math.min(cru / 1000, .25), dt = Math.min(real, .05); ult = t; if (!mundo || dt <= 0) return;
  if (jogando) {
    passoFixo(dt);
    // Baixa a resolução só quando isso adianta: com economia de bateria o aparelho trava em 30 quadros por segundo e a imagem piorava à toa.
    if (real < .2) { ritmo.s += real; ritmo.n++; }
    if (ritmo.n >= 75) {
      const m = ritmo.s / ritmo.n; ritmo.s = ritmo.n = 0;
      if (ritmo.antes) { if (m > ritmo.antes * .9) { qualidade = ritmo.q; tamanho(); ritmo.fim = 8; } ritmo.antes = 0; }
      else if (ritmo.fim > 0) ritmo.fim--;
      else if (m > .0365 && qualidade > QMIN) { ritmo.antes = m; ritmo.q = qualidade; qualidade = Math.max(QMIN, qualidade * .82); tamanho(); }
    }
    $('cam').hidden = !bodycam || cfg.borda < .5; $('ammo').hidden = $('info').hidden = !mostrar; $('clock').textContent = agoraTxt(); $('n').textContent = recarga > 0 ? 'Recarregando' : `${arma.mun} / ${arma.def.pente}`; $('gun').textContent = arma.def.nome; $('tNota').hidden = !podeCaderno(); $('num').textContent = partida?.vista && j.morto ? `0${partida.aliados.a.indexOf(partida.vista) + 2}` : '01'; $('info').textContent = `Vida ${Math.max(0, Math.ceil(j.vida))}  ·  Abates ${baixas}`;
    if (toque) { $('tBaixa').classList.toggle('liga', j.agachado); $('tLuz').classList.toggle('liga', lanterna.intensity > 0); }
    $('cam').style.opacity = sinal.preto || sinal.chiado > .7 ? 0 : 1;
    if (j.morto > 3.2 && !partida?.ativa) renascer();
  }
  if (medidor.ligado) { renderer.info.autoReset = false; renderer.info.reset(); }
  desenhar(dt); if (medidor.ligado) { if (jogando) medidor.quadro(cru, performance.now() - t0, renderer.info.render, lente.rt); renderer.info.autoReset = true; }
}
function desenhar(dt) {
  camera.fov = naLuneta ? 16 : bodycam ? (camera.aspect < 1 ? 98 : 80) - j.mira * 12 : 68 - j.mira * 18; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const gx = (camera.rotation.y - ay) * .22, gy = -(camera.rotation.x - ap) * .3; ay = camera.rotation.y; ap = camera.rotation.x;
  // nos mapas sem sombra em tempo real, quem está fora do quadro nem é desenhado
  if (mapa.nome !== 'galpao') { camera.updateMatrixWorld(); vista.setFromProjectionMatrix(mv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); for (const e of [...inimigos.a, ...partida.aliados.a]) { bola.center.copy(e.pos); bola.center.y += .9; e.g.visible = vista.intersectsSphere(bola) && descoberto(e, dt) || (e === partida.vista && giroCam !== null); } } else for (const e of inimigos.a) e.g.visible = true;
  mundo.segue?.(camera.position); const nevoa = granadas.nuvem.desenha(camera.position), longe = giroCam !== null; lente.render(cena, camera, dt, { ligada: bodycam, giroX: gx, giroY: gy, dano: longe || j.morto ? 0 : j.dano * .6, perda: longe || j.morto ? 0 : j.perda * (.42 + .4 * j.dano), sinal: j.sinal, limpo: j.morto ? 1 : caderno.k, chiado: sinal.chiado, preto: sinal.preto, tranco: longe ? 0 : tranco, cega: longe ? Math.min(1, (partida.vista?.cego || 0) / 3.4) : j.morto ? 0 : j.cega, nevoa: nevoa, sobre: caderno.porCima() }); document.body.classList.toggle('lendo', caderno.on);
}

// ---------- entrada ----------
let sens = 1;
function olhar(dx, dy, s) { const k = s * sens * (naLuneta ? .14 : 1 - j.mira * .45) * (ajuda ? 1 - ajuda.freio * noAlvo : 1); if (j.morto) return; giroT = 0; j.yaw -= dx * k; j.pitch -= dy * k; const w = arma.def.peso; sway.x = clamp(sway.x + dx * k * .3 * w, -.16, .16); sway.y = clamp(sway.y + dy * k * .3 * w, -.5, .12); }
const trava = () => { if (toque) return; try { const p = $('c').requestPointerLock?.(); p?.catch?.(() => { }); } catch { /* sem trava: o mouse ainda gira a câmera */ } };
function comecar() { if (medidor.ligado) medidor.onde(`${$('mapa').selectedOptions[0].text}${partida?.ativa ? `, ${partida.aliados.a.length + 1} contra ${inimigos.a.length}` : `, ${inimigos.a.length} inimigos`}, câmera ${$('estilo').value || 'própria'}`); som.iniciar(); jogando = true; document.body.classList.add('jogando'); $('menu').hidden = true; $('hud').hidden = false; emJogo = true; ult = performance.now(); trava(); document.activeElement?.blur(); }
function pausar() { verMedida(); if (!granadas.armada) granadas.recolhe(); jogando = soltando = false; gatilho.on = gatilho.novo = mirando = false; $('hud').hidden = true; document.body.classList.remove('jogando'); for (const k in teclas) teclas[k] = false; $('menu').hidden = false; $('onde').textContent = `${$('mapa').selectedOptions[0].text}${partida?.ativa ? `, ${partida.nos} x ${partida.eles}` : ''}`; telas.tela('pausa'); if (document.pointerLockElement) document.exitPointerLock(); }
let emJogo = false;
// 'Iniciar' abre uma partida nova; da pausa volta-se para a mesma
$('play').onclick = () => { if (emJogo) { emJogo = false; comecarMapa(); } comecar(); }; $('volta').onclick = comecar;
telas.confirmar('denovo', () => { comecarMapa(); comecar(); }); telas.confirmar('sair', () => { emJogo = false; comecarMapa(); passoFixo(.001); telas.tela('inicio'); });
// tela cheia, onde o navegador ou o aplicativo deixa
$('cheia').hidden = !toque || !document.fullscreenEnabled; $('cheia').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => { }); } } catch { $('cheia').hidden = true; } };
document.addEventListener('fullscreenchange', () => { $('cheia').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; });
const baixando = p => { $('play').textContent = `Carregando ${p}%`; for (const q of ['play', 'estado']) $(q).style.setProperty('--p', p + '%'); $('estado').classList.remove('pronto'); }, pronto_ = () => { chega(); $('play').disabled = false; $('play').textContent = 'Iniciar'; $('estado').classList.add('pronto'); $('fundo').classList.add('some'); telas.atualizar(); };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && jogando) pausar(); });
addEventListener('blur', () => { gatilho.on = false; for (const k in teclas) teclas[k] = false; });
addEventListener('mousemove', e => { if (jogando && !toque) olhar(e.movementX, e.movementY, .0021); });
const puxar = on => { if (on && partida?.ativa && j.morto) { if (partida.vista) sinal.cortar('rapido'); return; } if (on && (j.morto > 1.2 || (missao?.fim && fimT > 1.5))) return renascer(); if (on && caderno.on) return abrirCaderno(false); gatilho.on = on; if (on) gatilho.novo = true; };   // um toque rápido também dispara
$('c').addEventListener('mousedown', e => { if (!jogando || toque) return; if (!document.pointerLockElement) trava(); e.button === 0 ? puxar(true) : e.button === 2 && (mirando = true); });
addEventListener('mouseup', e => { if (toque) return; e.button === 0 ? puxar(false) : e.button === 2 && (mirando = false); });
function trocarArma(n) { if (granadas.armada) return; for (let k = 1; k <= armas.length; k++) { const i = (idx + n * k + armas.length * k) % armas.length; if (armas[i]) return usar(i); } }
addEventListener('wheel', e => { if (jogando && Math.abs(e.deltaY) > 3 && cadencia <= 0) trocarArma(Math.sign(e.deltaY)); }, { passive: true });
addEventListener('contextmenu', e => { if (jogando) e.preventDefault(); });
addEventListener('keydown', e => {
  if (!jogando) return; if (e.code === 'Escape') return pausar(); if (/^(Key|Space|Digit|Shift|Tab)/.test(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault(); if (e.repeat) return; teclas[e.code] = true;
  if (e.code === 'KeyR') recarregar(); else if (e.code === 'KeyV') { bodycam = !bodycam; } else if (e.code === 'Tab') abrirCaderno(); else if (e.code === 'KeyC') agachar();
  else if (e.code === 'KeyF') acender(); else if (/^Digit[1-9]$/.test(e.code)) usar(+e.code[5] - 1); else if (e.code === 'KeyG') granada(true);
});
addEventListener('keyup', e => { teclas[e.code] = false; if (e.code === 'KeyG') granada(false); });
function agachar() { if (!j.morto) j.agachado = !j.agachado; }
function acender() { lanterna.intensity = lanterna.intensity ? 0 : 60; som.clique(); }
// toque: metade esquerda anda, metade direita olha
const dedos = new Map();
$('c').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !jogando) return; $('c').setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, anda: e.clientX < innerWidth * .42 }); });
$('c').addEventListener('pointermove', e => { const d = dedos.get(e.pointerId); if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (d.anda) { const l = Math.max(60, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; } else { olhar(x, y, .0052); d.x = e.clientX; d.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) $('c').addEventListener(n, e => { if (dedos.get(e.pointerId)?.anda) joy.x = joy.y = 0; dedos.delete(e.pointerId); });
$('tFire').onpointerdown = () => puxar(true); $('tFire').onpointerup = $('tFire').onpointercancel = $('tFire').onpointerleave = () => puxar(false);
// 'click' só nasce do primeiro dedo na tela; com o outro polegar andando, estes botões precisam reagir ao toque em si
const tocar = (id, f) => { $(id).onpointerdown = e => { e.preventDefault(); f(); }; };
tocar('tAim', () => { mirando = !mirando; }); tocar('tNota', () => abrirCaderno()); tocar('tRel', recarregar); tocar('tBaixa', agachar); tocar('tLuz', acender); tocar('tGun', () => trocarArma(1)); $('tMenu').onclick = pausar;
// granada: segura, arrasta para apontar e solta para jogar
{ let q = null; const b = $('tGran'); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); q = [e.clientX, e.clientY]; granada(true); }; b.onpointermove = e => { if (!q) return; olhar(e.clientX - q[0], e.clientY - q[1], .0052); q = [e.clientX, e.clientY]; }; b.onpointerup = b.onpointercancel = () => { q = null; granada(false); }; }
$('tSolta').onpointerdown = () => { soltando = true; }; $('tSolta').onpointerup = $('tSolta').onpointercancel = $('tSolta').onpointerleave = () => { soltando = false; };
for (const [id, v] of [['tL', -1], ['tR', 1]]) { $(id).onpointerdown = () => lean = v; $(id).onpointerup = $(id).onpointercancel = $(id).onpointerleave = () => lean = 0; }

// ---------- menu ----------
for (const k in nomes) { const l = document.createElement('label'); l.className = 's'; l.textContent = nomes[k]; const i = document.createElement('input'); Object.assign(i, { type: 'range', min: 0, max: k === 'borda' ? 1 : k === 'olho' ? 1.15 : 2, step: .05, value: cfg[k], id: 's-' + k }); i.oninput = () => { cfg[k] = +i.value; $('estilo').value = ''; telas.atualizar(); }; l.append(i); $('sliders').append(l); }
const vestir = () => { luzGeral.intensity = mundo.clima(cfg.clima); bracos?.vestir(meuLado() === 'policia', meuLado() === 'policia' ? 0x33363c : 0x7d8188); document.body.classList.toggle('jogo', !!cfg.clima); };
$('estilo').onchange = e => { Object.assign(cfg, estilos[e.target.value]); vestir(); for (const k in nomes) $('s-' + k).value = cfg[k]; };
$('nivel').onchange = e => { inimigos.nivel = NIVEIS[e.target.value]; };
$('quantos').onchange = e => { if (partida.ativa) comecarMapa(); else inimigos.quantos(+e.target.value, j.pos); if (!jogando) passoFixo(.001); };
// opções de controle, lembradas neste aparelho quando o navegador deixa
const guardar = (k, v) => { try { localStorage.setItem('bodycam-' + k, v); } catch { /* sem armazenamento: vale só nesta visita */ } }, lembrar = k => { try { return localStorage.getItem('bodycam-' + k); } catch { return null; } };
$('ajuda').onchange = e => { ajuda = AJUDA[e.target.value] || null; guardar('ajuda', e.target.value); };
$('inclinar').onchange = e => { $('tL').hidden = $('tR').hidden = !e.target.checked; lean = 0; guardar('inclinar', e.target.checked ? 1 : 0); };
{ const a = lembrar('ajuda'); $('ajuda').value = a in AJUDA || a === 'nao' ? a : toque ? 'leve' : 'nao'; ajuda = AJUDA[$('ajuda').value] || null; $('inclinar').checked = lembrar('inclinar') !== '0'; $('tL').hidden = $('tR').hidden = !$('inclinar').checked; }
// registro de desempenho: mede enquanto a pessoa joga e só aparece no menu
const medidor = new Medidor(renderer), verMedida = () => { const x = medidor.texto(); $('medida').hidden = !x; $('mTexto').value = x; };
$('medir').checked = medidor.ligado = lembrar('medir') === '1'; $('medir').onchange = e => { medidor.ligado = e.target.checked; guardar('medir', e.target.checked ? 1 : 0); verMedida(); }; verMedida();
$('mApaga').onclick = () => { medidor.apagar(); verMedida(); };
$('mCopia').onclick = async () => { const x = $('mTexto'); try { await navigator.clipboard.writeText(x.value); $('mCopia').textContent = 'Copiado'; } catch { x.focus(); x.select(); $('mCopia').textContent = document.execCommand?.('copy') ? 'Copiado' : 'Texto selecionado: copie'; } setTimeout(() => { $('mCopia').textContent = 'Copiar registro'; }, 2500); };
// som e mão
{ const v = +(lembrar('volume') ?? 1), q = +(lembrar('sens') ?? 1); $('volume').value = v; $('sens').value = sens = q; som.volume(v); $('volume').oninput = e => { som.volume(+e.target.value); guardar('volume', e.target.value); }; $('sens').oninput = e => { sens = +e.target.value; guardar('sens', e.target.value); }; }
$('mostrar').onchange = e => { mostrar = e.target.checked; };
const listar = () => { $('gunSel').replaceChildren(...armas.map((a, i) => a && new Option(`${i + 1}. ${a.def.nome}`, i)).filter(Boolean)); $('gunSel').value = idx; };
$('gunSel').onchange = e => { usar(+e.target.value); if (!jogando) passoFixo(.001); };
let propria = null; const vis2 = o => o.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial) { refletir(q.material); q.material.envMapIntensity = .6; } });
$('iniSel').onchange = e => { inimigos.enviado = null; inimigos.escolha = e.target.value === '*' ? -1 : e.target.value; inimigos.nascer(j.pos); if (!jogando) passoFixo(.001); };
function refazer() { const a = deArquivo(propria.cena.clone(true), propria.giro, +$('len').value); armas[ARMAS.length] = a; listar(); usar(ARMAS.length); passoFixo(.001); }
$('fGun').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { propria = { cena: (await lerArquivo(f)).scene, giro: new T.Quaternion() }; const s = new T.Box3().setFromObject(propria.cena).getSize(new T.Vector3()); if (s.x > s.z) propria.giro.setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2); refazer(); $('fit').hidden = false; $('note').textContent = `${f.name} está na sua mão. Use Girar até o cano apontar para frente.`; } catch (x) { $('note').textContent = `Não consegui abrir ${f.name}: ${x.message}`; } e.target.value = ''; };
document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { propria.giro.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(+(b.dataset.r === 'x'), +(b.dataset.r === 'y'), +(b.dataset.r === 'z')), Math.PI / 2)); refazer(); });
$('len').oninput = () => propria && refazer();
$('fEnemy').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const g = await lerArquivo(f); vis2(g.scene); inimigos.enviar(g); inimigos.nascer(j.pos); $('iniSel').value = ''; $('note').textContent = `${f.name} é o novo inimigo. Animações: ${g.animations.map(a => a.name.split('|').pop()).slice(0, 8).join(', ') || 'nenhuma'}.`; } catch (x) { $('note').textContent = `Não consegui abrir ${f.name}: ${x.message}`; } e.target.value = ''; };

telas.montar();
// ---------- mapas ----------
const prontos = {}, dinamicos = new Set(); let doisRefens = null, pronta = false;
// mão dos bots: luva na polícia, pele nua no tom de cada bandido
const maos = new Map();
function maoDe(q) {
  if (!q.pele) return peleMao?.[0]; if (!maos.has(q.pele)) { const m = peleMao[1].clone(); m.color.set(q.pele); refletir(m); m.envMapIntensity = .5; maos.set(q.pele, m); } return maos.get(q.pele);
}
let peleMao = null;
const refletir = m => { luzDoLugar(m); dinamicos.add(m); m.envMap = mundo.env; };
async function abrirMapa(n) {
  prontos[n] ??= n === 'casa' ? await criarCasa(renderer) : n === 'vila' ? await criarVila(renderer) : n === 'favela' ? await criarFavela(renderer) : n === 'armazem' ? await criarArmazem(renderer) : criarMundo(renderer);
  if (n === 'casa') doisRefens ??= new Missao(cena, await Promise.all(['homem', 'mulher'].map(q => carregar(`modelos/casa/refem-${q}.glb`))));
  if (missao) cena.remove(missao.g); mundo = prontos[n]; usarMapa(cena, mundo); missao = n === 'casa' ? doisRefens : null; if (missao) cena.add(missao.g);
  for (const m of dinamicos) m.envMap = mundo.env; if (missao) for (const r of missao.a) r.g.traverse(o => { if (o.isMesh) { refletir(o.material); o.material.envMapIntensity = .35; } });
  if (!missao) $('quantos').value = n !== 'galpao' ? (toque ? 4 : 5) : toque ? 2 : 3; $('mapa').value = n; mostrarModo(); telas.atualizar();
}
// dois times só nos mapas com base para cada lado
const dois = () => !!mapa.bases && $('modo').value === 'times';
function mostrarModo() { $('linhaM').hidden = !mapa.bases; $('linhaA').hidden = !dois(); $('linhaL').hidden = mapa.nome === 'casa'; $('linhaQ').hidden = mapa.nome === 'casa'; $('rotQ').textContent = dois() ? 'Bots rivais' : 'Inimigos'; }
$('modo').onchange = e => { guardar('modo', e.target.value); mostrarModo(); comecarMapa(); passoFixo(.001); };
// no resgate o jogador é sempre a polícia
const meuLado = () => mapa.nome === 'casa' ? 'policia' : $('lado').value;
// descem primeiro: a da polícia, a do bandido e uma para os bots. Trocar de lado troca a arma, se a pessoa não escolheu outra
const PRIMEIRAS = [ARMAS.findIndex(a => a.nome === 'M16'), ARMAS.findIndex(a => a.nome === 'AK-47'), ARMAS.findIndex(a => a.nome === 'M4')];
// armas dos bots dos dois lados, e o peso de cada uma no sorteio (o AR é o mais apreendido no Rio)
const DOS_BOTS = { m4: 3, ar10: 2, fal: 2, pistola9: 1 };
$('lado').onchange = e => { guardar('lado', e.target.value); const i = PRIMEIRAS.indexOf(idx); if (i === 0 || i === 1) usar(PRIMEIRAS[meuLado() === 'policia' ? 0 : 1]); comecarMapa(); passoFixo(.001); };
$('lado').value = lembrar('lado') in LADOS ? lembrar('lado') : 'policia';
$('aliados').onchange = e => { guardar('aliados', e.target.value); comecarMapa(); passoFixo(.001); };
$('modo').value = lembrar('modo') === 'solo' ? 'solo' : 'times'; $('aliados').value = /^[0-4]$/.test(lembrar('aliados') ?? '') ? lembrar('aliados') : toque ? 3 : 4;
function comecarMapa() { remendar(); partida.desligar(); { const l = outro(meuLado()); inimigos.farda = q => q.lado === l; } inimigos.unico = !!missao; inimigos.calma = false; inimigos.postos = null; if (!missao) { inimigos.quantos(0); quedas = baixas = 0; if (dois()) partida.ligar(+$('aliados').value, meuLado()); vestir(); inimigos.quantos(+$('quantos').value, j.pos.copy(mapa.inicio)); $('tSolta').hidden = $('solta').hidden = true; } renascer(); }
$('mapa').onchange = async e => {
  const n = e.target.value; $('mapa').disabled = $('play').disabled = true; emJogo = false; $('fundo').classList.remove('some'); telas.atualizar(); $('note').textContent = ''; if (prontos[n]) $('play').textContent = 'Carregando…'; else contar([n], baixando);
  try { await abrirMapa(n); guardar('mapa', n); vestir(); comecarMapa(); passoFixo(.001); } catch (x) { console.error(x); $('note').textContent = `Não consegui abrir o mapa: ${x.message}`; $('mapa').value = mapa.nome; }
  $('mapa').disabled = false; pronto_();
};

// ---------- início ----------
try {
  await new Promise(r => setTimeout(r, 30)); cena.add(luzGeral); inimigos = new Esquadra(cena, eventos); partida = new Partida(cena, eventos, inimigos, j); inimigos.mao = partida.aliados.mao = maoDe; for (const m of [...manchas.a, ...capsulas.a]) luzDoLugar(m.material);
  const onde = ['galpao', 'casa', 'vila', 'armazem'].includes(lembrar('mapa')) ? lembrar('mapa') : 'favela'; contar([onde, 'base'], baixando);
  // armas e gente do começo descem junto com o mapa
  for (const i of PRIMEIRAS) adiantar(`modelos/armas/${ARMAS[i].arq}.glb`); for (const q of ['operador', 'descamisado', 'choque', 'capuz']) adiantar(`modelos/gente/${q}.glb`); adiantar('modelos/base/mao.glb'); const andar = dados('modelos/passos.json', 160); andar.catch(() => { });
  await abrirMapa(onde);
  const vis = o => o.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial) { refletir(q.material); q.material.envMapIntensity ??= .6; } }); materiais.forEach(refletir);
  const img = u => textura(`modelos/base/${u}.webp`, 40), pegarArma = async i => { const d = ARMAS[i], { scene, animations } = await carregar(`modelos/armas/${d.arq}.glb`), dele = scene.clone(true); armas[i] = montar(d, scene, animations); vis(armas[i].g); for (let n = DOS_BOTS[d.arq] || 0; n--;) inimigos.arsenal.push([d, dele]); };
  // jeito de andar: em ronda e em combate; 'solto' é o bandido, com arma baixa e tiro da cintura
  const tatico = { ronda: 'swat', luta: 'swat' }, pesado = { ronda: 'peso', luta: 'swat' }, ginga = { ronda: 'ginga', luta: 'bravo', solto: true }, ombro = { ronda: 'ombro', luta: 'bravo', solto: true };
  const TROPA = [
    ['Operador', 'operador', 'policia', tatico], ['Sem camisa', 'descamisado', 'bandido', ginga, 0xe0ccb0], ['Choque', 'choque', 'policia', pesado], ['Capuz', 'capuz', 'bandido', ombro, 0x84766c],
    ['Boina', 'boina', 'policia', pesado], ['Boné', 'bone', 'bandido', ombro, 0xfff8e0], ['Batedor', 'batedor', 'policia', tatico], ['Regata', 'regata', 'bandido', ginga, 0x998878]
  ];
  const pegarGente = async ([nome, arq, lado, jeito, pele]) => { const g = await carregar(`modelos/gente/${arq}.glb`); vis(g.scene); g.scene.traverse(o => { if (o.isMesh) o.material.map.anisotropy = 4; }); inimigos.gente.push({ nome, gltf: g, lado, jeito, pele }); $('iniSel').append(new Option(nome, nome)); };
  prepararPassos(await andar);
  const [mao, cor, relevo] = await Promise.all([carregar('modelos/base/mao.glb'), img('manga-c'), img('manga-n'), ...PRIMEIRAS.map(pegarArma), ...TROPA.slice(0, 4).map(pegarGente)]);
  for (const m of peleMao = prepararMaos(mao)) { refletir(m); m.envMapIntensity = .8; } prepararManga(dobras, cor, relevo); bracos = new Bracos(suporte); granadas = new Granadas(cena, suporte, mundoG, refletir); bracos.b[1].mao.g.add(granadas.naMao); caderno = new Caderno(suporte, refletir);
  listar(); usar(PRIMEIRAS[meuLado() === 'policia' ? 0 : 1]); vestir(); telas.atualizar(); pronta = true; comecarMapa(); passoFixo(.001);
  // o resto chega enquanto a pessoa já joga
  window.tudo = (async () => { { for (const s of TROPA.slice(4)) await pegarGente(s); for (const i of ARMAS.keys()) if (!armas[i] && DOS_BOTS[ARMAS[i].arq]) { await pegarArma(i); listar(); } for (const e of [...inimigos.a, ...partida.aliados.a]) if (!e.morto && !(jogando && visivel(j.olho, new T.Vector3(e.pos.x, e.pos.y + 1.5, e.pos.z)))) e.equipar(); } for (let i = 0; i < ARMAS.length; i++) if (!armas[i]) { await pegarArma(i); listar(); telas.atualizar(); } })().catch(x => { console.error(x); $('note').textContent = `Alguns modelos não carregaram: ${x.message}`; });
  pronto_(); requestAnimationFrame(quadro);
} catch (x) { console.error(x); $('play').textContent = 'Falha ao carregar'; $('note').textContent = x.message; }
// acesso para depuração e testes
window.jogo = { T, j, granada, get granadas() { return granadas; }, lanterna, medidor, encher, recarregar, get seca() { return seca; }, get reservas() { return arma.reserva; }, get recarga() { return recarga; }, sinal, desenhar, armas, som, lente, cfg, camera, usar, puxar, recarregar, passoFixo, renascer, mapa, caminho, visivel, get missao() { return missao; }, get partida() { return partida; }, get caderno() { return caderno; }, abrirCaderno, raio, get soltando() { return soltando; }, set soltando(v) { soltando = v; }, teclas, joy, get arma() { return arma; }, get inimigo() { return inimigos.a[0]; }, get inimigos() { return inimigos; }, cena, renderer, get bracos() { return bracos; }, suporte, vestir, get balas() { return balas; }, set lean(v) { lean = v; }, estilos, eventos, get recarga() { return recarga; }, set falha(v) { falha = v; }, get baixas() { return baixas; }, set mirando(v) { mirando = v; }, set bodycam(v) { bodycam = v; }, set jogando(v) { jogando = v; } };
