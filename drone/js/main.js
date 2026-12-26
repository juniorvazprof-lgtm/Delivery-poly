// Laco principal: menu, voo, impacto, camera de apoio e resultado.
import * as T from '../vendor/three.js';
import { pref, guardar, nivel, NIVEIS, toque } from './config.js';
import * as MU from './mundo.js';
import * as PL from './plantas.js';
import * as MO from './modelos.js';
import * as FX from './efeitos.js';
import * as TE from './tela.js';
import * as OSD from './osd.js';
import * as C from './controles.js';
import * as SO from './som.js';
import { Drone, TIPOS } from './voo.js';
import { MISSOES, fmt } from './missoes.js';
const $ = i => document.getElementById(i), som = SO.som, V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), EX = new T.Vector3(1, 0, 0), clamp = MU.clamp;
const rend = new T.WebGLRenderer({ canvas: $('tela'), antialias: false, powerPreference: 'high-performance' }); rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFShadowMap; rend.shadowMap.autoUpdate = false;
const cena = new T.Scene(), cam = new T.PerspectiveCamera(80, 1, .25, 5200); let sol, agua, heroi, est = 'menu', t = 0, ti = 0, quadro = 0, k = 1, dr = null, bombas = [], extras = [], obs = null, camBaixo = false, sel = MISSOES[0], tipo = 'vespa', fimT = 0, msgT = 0, pausado = false, sinal = 1, prox = null;
const vento = new T.Vector3(1.2, 0, .5), J = { cena, alvos: [], portoes: [], pts: 0, get dr() { return est === 'voo' ? dr : null; }, poe(o) { cena.add(o); extras.push(o); }, fala(s) { if (s) msg(s); } };
const msg = (s, d = 2.8) => { $('msg').textContent = s; $('msg').classList.add('on'); msgT = d; };
// ---------- carga ----------
{ let n = 0; const tot = 19, passo = () => { n++; $('carga').style.setProperty('--p', Math.min(1, n / tot)); };
  try { const [cx] = await Promise.all([fetch('assets/caixas.json').then(r => r.json()), MU.texturas(['ceu', 'grama', 'seco', 'terra', 'mata', 'asfalto', 'tijolo', 'reboco', 'telha', 'madeira', 'pintura', 'ruido', 'plantas', 'fumaca'], passo), MO.carregar().then(passo), document.fonts?.load("20px 'VT323'").catch(() => {})]); await new Promise(r => setTimeout(r, 20)); MU.criarCaixas(cx); MO.vestir(nivel().pbr); const g = MU.terreno(cena); agua = g.userData.agua; passo(); MU.construcoes(cena, MO.M); sol = MU.ceu(cena, rend); passo(); TE.criar(); aplicaNivel(); heroi = MO.novo('vespa'); heroi.position.set(MU.BASE.x, MU.altura(MU.BASE.x, MU.BASE.z) + .59, MU.BASE.z - 9); heroi.rotation.y = 2.5; cena.add(heroi); passo(); }
  catch (e) { $('carga').textContent = 'Não foi possível carregar o jogo. Recarregue a página para tentar de novo.'; throw e; } }
function aplicaNivel() { const n = nivel(); sol.castShadow = true; sol.shadow.map?.dispose(); sol.shadow.map = null; sol.shadow.mapSize.set(n.sombra, n.sombra); sol.shadow.bias = -.0006; sol.shadow.normalBias = .06; PL.criar(cena, n); FX.criar(cena, n.part); k = 1; mede(); }
function mede() { const w = innerWidth, h = innerHeight; TE.tamanho(rend, w, h, k); OSD.tamanho(w, h); cam.aspect = w / h; const hf = 1.55; cam.fov = clamp(w >= h ? 78 : 2 * Math.atan(Math.tan(hf / 2) / cam.aspect * .8) * 57.3, 60, 100); vista(); }
function vista() { const w = innerWidth, h = innerHeight; if (est === 'menu') { cam.fov = w > h ? 44 : 62; w > h ? cam.setViewOffset(w, h, -w * .2, 0, w, h) : cam.setViewOffset(w, h, 0, h * .29, w, h); cam.near = .04; } else { cam.clearViewOffset(); cam.near = est === 'obs' ? .5 : .25; if (est === 'obs') cam.fov = 42; else cam.fov = w >= h ? 78 : 96; } cam.updateProjectionMatrix(); }
addEventListener('resize', () => { mede(); if (pausado) { if (est !== 'menu') letreiro(); TE.desenha(rend, cena, cam); } });
// ---------- fluxo ----------
function limpa() { for (const a of J.alvos) a.some(); for (const o of extras) cena.remove(o); for (const b of bombas) cena.remove(b.o); bombas = []; extras = []; J.alvos = []; J.portoes = []; FX.limpar(); }
function comecar() { SO.ligar(); limpa(); J.pts = 0; ti = 0; J.usados = 0; J.fimM = null; sel.montar(J); document.body.className = 'jogo' + (C.fonte === 'toque' ? ' toque' : '') + (tipo === 'gaviao' ? ' bomba' : ''); $('fim').hidden = true; heroi.visible = false; lanca(true); if (innerHeight > innerWidth && toque) msg('Gire o celular para ver melhor', 4); }
function lanca(primeiro) {
  const s = sel.saida; dr = new Drone(tipo); J.usados++; camBaixo = false; est = 'voo'; sinal = 1; if (primeiro) dr.nasce(V.set(MU.BASE.x, MU.altura(MU.BASE.x, MU.BASE.z) + .68, MU.BASE.z - 9), 0); else dr.nasce(V.set(s.x, MU.altura(s.x, s.z) + s.y, s.z), s.r, 9); C.zera(primeiro ? -1 : 0); vista(); if (pref.modo === 'assistido') C.zera(0);
  dica(primeiro ? { toque: 'Manche esquerdo: sobe, desce e gira. Direito: anda. Suba para decolar', teclado: 'W e S: sobe e desce. A e D: gira. Setas: anda. Suba com W', controle: 'Alavanca esquerda: sobe e gira. Direita: anda' }[C.fonte] : '', 9);
}
let dicaT = 0; const dica = (s, d) => { $('dica').textContent = s; $('dica').classList.toggle('on', !!s); dicaT = d; };
const restam = () => sel.drones - J.usados;
function perde(motivo, p, seg = 2.6) {   // o drone se foi: chiado curto e depois a camera de apoio
  est = 'corte'; fimT = .38; prox = { motivo, p: p.clone(), seg, v: dr.v.clone() }; dr.fim = true;
}
function apoio() {
  est = 'obs'; fimT = prox.seg; const p = prox.p, d0 = Math.random() * 6.28; let m = null; for (let i = 0; i < 12 && !m; i++) { const a = d0 + i * .52, d = 24 + (i % 3) * 5; W.set(p.x + Math.cos(a) * d, 0, p.z + Math.sin(a) * d); W.y = Math.max(MU.altura(W.x, W.z) + 7, p.y + 8); if (MU.visivel(W, V.copy(p).setY(p.y + 1.5), .3) && !bloqueado(W, V)) m = W.clone(); } obs = m || new T.Vector3(p.x + 16, p.y + 24, p.z + 16); vista(); if (prox.motivo) msg(prox.motivo, prox.seg + .4);
}
function bloqueado(a, b) { const p = new T.Vector3(); for (let i = 0; i < 12; i++) { p.lerpVectors(a, b, i / 13); const c = MU.colide(p, .4); if (c === 'parede' || c === 'arvore') return true; } return false; }
function explode(p, forca, raio, e = 1) {
  const noAr = p.y > MU.altura(p.x, p.z) + 6; FX.explosao(p, e, !noAr); som.explosao(p, 1); let r = null; for (const a of J.alvos) { const q = a.leva(p, forca, raio); if (q) { if (q.morto) J.pts += a.f.pts + (q.direto && q.onde === 'por cima' ? 50 : 0); if (!r || q.morto) r = { ...q, a }; } }
  TE.U.flash.value = Math.max(TE.U.flash.value, .5 * clamp(1 - cam.position.distanceTo(p) / 60, 0, 1)); return r;
}
const relato = r => !r ? 'Sem efeito no alvo' : r.morto ? `${r.a.f.nome}: destruído ${r.a.f.ar ? 'no ar' : r.onde}` : `${r.a.f.nome}: atingido ${r.onde}, ainda ativo`;
function impacto(p, oque) { const c = dr.d.carga; if (c === 'bombas' || dr.t < 1.2) { FX.faisca(p, 14); som.bate(); return perde(oque === 'agua' ? 'Drone caiu na água' : 'Drone perdido', p, 1.8); } if (oque === 'agua') FX.agua(p); const r = explode(p, c === 'proximidade' ? 90 : 100, c === 'proximidade' ? 6 : 5.2); perde(relato(r), r && !r.a.f.ar ? r.a.c : p, r ? 3.4 : 2.2); }
function terminar(res) {
  est = 'fim'; const total = sel.drones, bonus = res === 'vence' ? restam() * 40 : 0; J.pts += bonus; const e = res !== 'vence' ? 0 : restam() >= total * .5 ? 3 : restam() >= total * .25 ? 2 : 1, m = pref.melhores[sel.id]; if (res === 'vence' && (!m || J.pts > m.pts)) { pref.melhores[sel.id] = { pts: J.pts, e: Math.max(e, m?.e || 0) }; guardar(); }
  $('fimT').textContent = res === 'vence' ? 'Missão cumprida' : 'Missão perdida'; $('fimM').textContent = res === 'vence' ? ['', 'Cumprida no limite.', 'Bom voo, com drones de sobra.', 'Voo limpo: metade dos drones voltou para a caixa.'][e] : res === 'drones' ? 'Acabaram os drones.' : sel.motivo || ''; $('fimN').innerHTML = [['Pontos', J.pts], ['Tempo', fmt(ti)], ['Drones usados', `${J.usados} de ${total}`], ['Alvos', `${J.alvos.filter(a => !a.vivo).length} de ${J.alvos.length}`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('fim').hidden = false; $('deNovo').focus({ preventScroll: true }); res === 'vence' ? som.vence() : som.perde(); SO.voo(false, 0, 0, 0);
}
function aoMenu() { limpa(); est = 'menu'; dr = null; heroi.visible = true; document.body.className = ''; $('fim').hidden = true; dica('', 0); $('msg').classList.remove('on'); SO.voo(false, 0, 0, 0); vista(); lista(); }
function pausa(s) { if (est === 'menu' || est === 'fim') return; pausado = s; $('pausa').hidden = !s; if (s) $('ajuda').textContent = { toque: 'O manche esquerdo sobe, desce e gira. O direito anda. O círculo verde mostra para onde o drone vai: ponha-o em cima do alvo.', controle: 'Alavanca esquerda sobe e gira, a direita anda. A detona ou solta a carga, Y muda a câmera e X troca de drone.', teclado: 'W e S sobem e descem, A e D giram, as setas andam. Espaço detona ou solta a carga, C muda a câmera e R troca de drone.' }[C.fonte]; SO.suspender(s); if (s) $('segue').focus({ preventScroll: true }); else C.acao.pausa = 0; }
// ---------- simulacao ----------
function simula(dt) {
  t += dt; if (est !== 'fim') ti += dt; const D = J.dr, livre = (a, b) => !bloqueado(a, b);
  for (const a of J.alvos) { if (a.vivo) { a.move(dt, J.alvos); if (!a.f.ar) a.assenta(1 - Math.exp(-dt * 6)); a.atira(dt, D, livre); } else a.restos(dt); }
  if (est === 'voo') {
    const m = window.__drone.auto?.(dt) || C.ler(dt); if (C.acao.pausa) { C.acao.pausa = 0; return pausa(true); } if (C.acao.camera) { C.acao.camera = 0; if (tipo === 'gaviao') camBaixo = !camBaixo; } if (C.acao.fogo) { C.acao.fogo = 0; tipo === 'gaviao' ? soltar() : tipo === 'vespa' && dr.t > 1.2 && impacto(dr.p); } if (C.acao.troca) { C.acao.troca = 0; if (dr.t > 1) { som.toque(); return perde('Drone recolhido', dr.p, .6); } }
    const n = Math.max(1, Math.ceil(dt / .004)); for (let i = 0; i < n && est === 'voo'; i++) {
      dr.passo(dt / n, m, vento); if (dr.pousado) continue; const p = dr.p, tocou = J.alvos.find(a => a.dist(p) < (a.vivo ? (dr.d.carga === 'proximidade' && a.f.ar ? 2.4 : .3) : .1) && (a.vivo || !a.f.ar)); if (tocou) { impacto(p); break; }
      const c = MU.colide(p, .17); if (c) { if (c === 'chao' && dr.encosta()) { if (tipo === 'gaviao' && Math.hypot(p.x - MU.BASE.x, p.z - MU.BASE.z) < 30 && dr.bombas < 4) { dr.bombas = 4; dr.bat = 1; msg('Recarregado'); } continue; } impacto(p, c); break; }
    }
    if (est === 'voo') { if (dr.vida <= 0) { FX.faisca(dr.p, 20); FX.explosao(dr.p, .35, false); som.bate(); perde('Drone abatido', dr.p, 2); } else if (Math.max(Math.abs(dr.p.x), Math.abs(dr.p.z)) > 1130 || dr.p.y > 520) perde('Fora do alcance do rádio', dr.p, .6); }
  }
  for (let i = FX.TRACO.length - 1; i >= 0; i--) { const b = FX.TRACO[i]; b.t -= dt; W.copy(b.p); b.p.addScaledVector(b.v, dt); if (D && !D.pousado) { V.copy(b.v).multiplyScalar(dt).sub(W.copy(D.v).multiplyScalar(dt)); const o = new T.Vector3().copy(b.p).addScaledVector(b.v, -dt).sub(D.p), u = clamp(-o.dot(V) / V.lengthSq(), 0, 1), d = o.addScaledVector(V, u).length(); if (d < .62) { D.vida -= b.dano; b.t = 0; TE.U.ferido.value = 1; som.bate(); FX.faisca(D.p, 8); } else if (d < 4 && !b.z) { b.z = 1; som.zunido(); } } if (b.p.y < MU.altura(b.p.x, b.p.z)) { b.t = 0; FX.poeira(b.p, .4); } if (b.t <= 0) FX.TRACO.splice(i, 1); }
  for (let i = bombas.length - 1; i >= 0; i--) { const b = bombas[i]; b.v.y -= 9.81 * dt; b.v.multiplyScalar(1 - .04 * dt); let bate = false; const nb = Math.max(1, Math.ceil(b.v.length() * dt / .1)); for (let j = 0; j < nb && !bate; j++) { b.p.addScaledVector(b.v, dt / nb); bate = J.alvos.some(a => a.vivo && a.dist(b.p) < .1) || !!MU.colide(b.p, .05); } b.o.position.copy(b.p); b.o.visible = b.p.distanceTo(cam.position) > 1.3; b.o.quaternion.setFromUnitVectors(W.set(0, -1, 0), V.copy(b.v).normalize()); if (bate) { const r = explode(b.p, 90, 6.5, .8); msg(relato(r)); cena.remove(b.o); bombas.splice(i, 1); } }
  if (est === 'corte' && (fimT -= dt) <= 0) apoio(); else if (est === 'obs' && ((fimT -= dt) <= 0 || (C.acao.fogo && fimT < prox.seg - .4))) { C.acao.fogo = 0; if (J.fimM) terminar(J.fimM); else if (restam() <= 0) terminar('drones'); else lanca(false); }
  if (est !== 'fim' && !J.fimM) { const r = sel.atualizar(dt, J); if (r) { J.fimM = r; if (est === 'voo') { fimT = r === 'vence' ? 2.2 : .6; msg(r === 'vence' ? 'Todos os alvos destruídos' : sel.motivo, 3); } } } else if (J.fimM && est === 'voo' && (fimT -= dt) <= 0) terminar(J.fimM);
  FX.atualizar(dt, vento); if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('on'); if (dicaT > 0 && ((dicaT -= dt) <= 0)) dica('', 0);
}
function soltar() { if (!dr.bombas) return msg('Sem cargas. Volte à base para recarregar ou troque de drone'); dr.bombas--; som.solta(); const o = MO.novo('granada'), b = { o, p: dr.p.clone(), v: dr.v.clone() }; b.p.y -= .15; o.scale.setScalar(1.6); o.visible = false; cena.add(o); bombas.push(b); }
function calcSinal(dt) { const p = dr.p; let s = 1 - .5 * clamp(Math.hypot(p.x - MU.BASE.x, p.z - MU.BASE.z) / 1700, 0, 1) ** 2; W.set(MU.BASE.x - 9, MU.altura(MU.BASE.x, MU.BASE.z) + 60, MU.BASE.z); if (!MU.visivel(W, p, 0)) s -= .16; for (const a of J.alvos) if (a.vivo && a.tipo === 'interferidor') { const d = a.c.distanceTo(p); if (d < 340) s -= .74 * (1 - d / 340) ** .7; } const f = Math.max(Math.abs(p.x), Math.abs(p.z)); if (f > 1000) s -= (f - 1000) / 160; if (dr.vida < 50) s -= .12; sinal += (clamp(s, .24, 1) - sinal) * (1 - Math.exp(-dt * 3)); }
// ---------- camera e letreiro ----------
function camera(dt) {
  if (est === 'menu') { const a = .55 + Math.sin(t * .16) * .32, p = heroi.position; cam.position.set(p.x + Math.sin(a) * .66, p.y + .17 + Math.sin(t * .11) * .03, p.z + Math.cos(a) * .66); cam.lookAt(p.x, p.y + .05, p.z); for (let i = 0; i < 4; i++) { const h = MO.parte(heroi, 'vespa.h' + i); if (h) h.rotation.y += dt * (i % 2 ? 1 : -1) * .5; } return; }
  if (est === 'obs' || (est === 'fim' && obs && !dr?.vivoFim && dr?.fim)) { cam.position.copy(obs).add(V.set(Math.sin(t * .7) * .3, Math.sin(t * .9) * .15, 0)); cam.lookAt(prox.p.x, prox.p.y + 2.2, prox.p.z); return; }
  if (!dr) return; const inc = (camBaixo ? -72 : tipo === 'gaviao' && pref.modo === 'assistido' ? -8 : pref.camera) / 57.3; cam.position.copy(dr.p); cam.quaternion.copy(dr.q).multiply(Q.setFromAxisAngle(EX, inc)); const tr = dr.empuxo * .00006; cam.rotateX((Math.random() - .5) * tr); cam.rotateZ((Math.random() - .5) * tr);
}
function tela(p) { V.copy(p).project(cam); const as = cam.aspect, z = V.z < 1 && W.copy(p).sub(cam.position).dot(cam.getWorldDirection(new T.Vector3())) > 0; let x = V.x / 2, y = -V.y / 2, X = x, Y = y; for (let i = 0; i < 5; i++) { const q = .80 + .20 * ((X * as) ** 2 + Y * Y) / (.25 * (as * as + 1)); X = x / q; Y = y / q; } return { x: X + .5, y: Y + .5, f: z }; }
function letreiro() {
  if (est === 'obs' || (est === 'fim')) return OSD.desenha({ observa: est === 'obs', t, marcas: [] }); if (!dr) return; const marcas = []; let perto = null, dm = 1e9;
  const g = sel.guia?.(J), mk = (p, r, cor, txt, sempre) => { const s = tela(p), d = p.distanceTo(cam.position); if (s.f && s.x > .03 && s.x < .97 && s.y > .08 && s.y < .92) marcas.push({ x: s.x, y: s.y, r: r / d / Math.tan(cam.fov / 114.6) / 1.7, cor, txt }); else if (sempre) { let a = Math.atan2(s.y - .5, s.x - .5); if (!s.f) a = Math.atan2(.5 - s.y || .4, .5 - s.x); marcas.push({ fora: true, a, x: .5 + Math.cos(a) * (innerWidth > innerHeight ? .40 : .38), y: .5 + Math.sin(a) * .30, cor, txt }); } };
  for (const a of J.alvos) if (a.vivo) { const d = a.c.distanceTo(cam.position); if (d < dm) { dm = d; perto = a; } } if (g) mk(g, 2.7, '#8dff6a', `${Math.round(g.distanceTo(cam.position))}m`, true); else for (const a of J.alvos) if (a.vivo && (a === perto || a.c.distanceTo(cam.position) < 420)) mk(a.c, a.f.h[2], '#ff7a4d', `${Math.round(a.c.distanceTo(cam.position))}m`, a === perto);
  let fpm = null, queda = null; const vel = dr.v.length(); if (vel > 5) { const s = tela(new T.Vector3().copy(cam.position).addScaledVector(dr.v, 60 / vel)); if (s.f && Math.abs(s.x - .5) < .47 && Math.abs(s.y - .5) < .45) fpm = [s.x, s.y]; }
  if (tipo === 'gaviao' && dr.bombas) { const p = dr.p.clone(), v = dr.v.clone(); for (let i = 0; i < 160 && p.y > MU.altura(p.x, p.z); i++) { v.y -= .4905; p.addScaledVector(v, .05); } const s = tela(p); if (s.f && Math.abs(s.x - .5) < .5 && Math.abs(s.y - .5) < .5) queda = [s.x, s.y]; }
  const e = new T.Euler().setFromQuaternion(cam.quaternion, 'YXZ'), av = dr.vida < 45 ? 'DANO CRÍTICO' : dr.bat < .18 ? 'BATERIA BAIXA' : J.alvos.some(a => a.vivo && a.tipo === 'interferidor') && sinal < .62 ? 'INTERFERÊNCIA' : Math.max(Math.abs(dr.p.x), Math.abs(dr.p.z)) > 1010 ? 'VOLTE PARA A ÁREA' : '';
  OSD.desenha({ dr, t, sinal, tempo: fmt(ti), alt: dr.p.y - MU.altura(dr.p.x, dr.p.z), rol: e.z, arf: e.x, fpm, queda, marcas, info: sel.info(J) + (sel.drones < 99 ? `  DRONES ${restam()}` : ''), modo: { assistido: 'ASSISTIDO', angular: 'ANGULAR', acro: 'ACRO' }[pref.modo], carga: tipo === 'gaviao' ? `CARGAS ${dr.bombas}` : dr.pousado ? '' : 'ARMADO', aviso: av });
}
// ---------- laco ----------
let ult = 0, lentos = 0; function quadroNovo(ms) {
  const dt = Math.min(.05, (ms - ult) / 1000 || .016); ult = ms; if (pausado) { if (C.acao.pausa) { C.acao.pausa = 0; pausa(false); } return; } passo(dt);
  if (est === 'voo' && quadro > 90) { lentos = lentos * .98 + dt * .02; if (lentos > .029 && quadro % 60 === 0 && k > .6) { k = Math.max(.6, k - .12); TE.tamanho(rend, innerWidth, innerHeight, k); } } else lentos = .02;
}
function passo(dt) {
  quadro++; if (document.body.dataset.est !== est) document.body.dataset.est = est;
    if (est === 'menu') { t += dt; FX.atualizar(dt, vento); } else simula(dt); if (pausado) return; camera(dt); cam.updateMatrixWorld(); agua.value = t; PL.atualizar(cam.position, t); const U = TE.U, fpv = est === 'voo' || est === 'corte' || (est === 'fim' && !dr?.fim); if (est === 'voo') calcSinal(dt);
  U.uT.value = t; U.lente.value = fpv ? 1 : 0; U.analog.value = est !== 'menu' && pref.imagem === 'analogica' ? 1 : 0; U.sinal.value = est === 'corte' ? 0 : fpv ? (pref.imagem === 'analogica' ? sinal : .45 + .55 * sinal) : est === 'menu' ? 1 : .97; U.veOsd.value = est === 'menu' ? 0 : 1; U.flash.value *= Math.exp(-dt * 9); U.ferido.value *= Math.exp(-dt * 1.6);
  if (est !== 'menu' && quadro % 2 === 0) letreiro(); SO.voo(est === 'voo', dr ? clamp(dr.empuxo / 34, 0, 1) : 0, dr ? dr.v.length() : 0, est === 'corte' ? 1 : est === 'voo' ? Math.max(0, .75 - sinal) : 0, cam.position);
  if (est === 'voo' && dr.bat < .18 && Math.floor(t / 2.5) !== Math.floor((t - dt) / 2.5)) som.aviso();
  if (quadro % nivel().passoSombra === 0 || est === 'corte') { const m = est === 'menu' ? 6 : est === 'obs' ? 45 : clamp(55 + (cam.position.y - MU.altura(cam.position.x, cam.position.z)) * .8, 55, 130), c = sol.shadow.camera; cam.getWorldDirection(V); V.y = 0; V.normalize(); W.copy(est === 'obs' ? prox.p : cam.position); if (est !== 'obs' && est !== 'menu') W.addScaledVector(V, m * .72); W.y = MU.altura(W.x, W.z); const e = m * 2 / sol.shadow.mapSize.x * 8; W.x = Math.round(W.x / e) * e; W.z = Math.round(W.z / e) * e; sol.target.position.copy(W); sol.position.copy(W).addScaledVector(MU.SOL, 260); if (c.right !== m) { c.left = c.bottom = -m; c.right = c.top = m; c.near = 60; c.far = 420; c.updateProjectionMatrix(); } sol.target.updateMatrixWorld(); rend.shadowMap.needsUpdate = true; }
  TE.desenha(rend, cena, cam);
}
// ---------- menu ----------
function lista() { $('missoes').innerHTML = MISSOES.map((m, i) => { const b = pref.melhores[m.id]; return `<button type="button" data-i="${i}" aria-pressed="${m === sel}"><b>${m.nome}</b><span>${m.curta}</span><i>${b ? `${'★'.repeat(b.e)} ${b.pts}` : ''}</i></button>`; }).join(''); if (!sel.tipos.includes(tipo)) tipo = sel.tipos[0]; $('texto').textContent = sel.texto; $('tipos').innerHTML = sel.tipos.map(n => `<button type="button" data-t="${n}" aria-pressed="${n === tipo}"><b>${TIPOS[n].nome}</b><span>${TIPOS[n].desc}</span></button>`).join(''); trocaHeroi(); }
function trocaHeroi() { const n = tipo === 'gaviao' ? 'gaviao' : 'vespa'; if (heroi.name === n) return; const h = MO.novo(n); h.position.copy(heroi.position); h.position.y = MU.altura(MU.BASE.x, MU.BASE.z) + (n === 'gaviao' ? .64 : .59); h.rotation.copy(heroi.rotation); cena.remove(heroi); heroi = h; cena.add(h); }
$('missoes').onclick = e => { const b = e.target.closest('button'); if (!b) return; sel = MISSOES[b.dataset.i]; som.toque(); lista(); $('missoes').children[b.dataset.i].focus({ preventScroll: true }); }; $('tipos').onclick = e => { const b = e.target.closest('button'); if (b) { tipo = b.dataset.t; som.toque(); lista(); } };
$('voar').onclick = () => { if (toque && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* segue na janela */ }); comecar(); };
$('deNovo').onclick = comecar; $('sairFim').onclick = aoMenu; $('segue').onclick = () => pausa(false); $('sair').onclick = () => { pausa(false); aoMenu(); }; $('bPausa').onclick = () => pausa(true); for (const [b, a] of [['bFogo', 'fogo'], ['bCam', 'camera'], ['bTroca', 'troca']]) $(b).addEventListener('pointerdown', e => { e.preventDefault(); C.acao[a] = 1; });
$('ajustes').onclick = () => $('opcoes').showModal(); $('ajustes2').onclick = () => $('opcoes').showModal(); $('fechaOp').onclick = () => $('opcoes').close();
for (const el of document.querySelectorAll('#opcoes [name]')) { if (el.type === 'radio') el.checked = pref[el.name] === el.value; else if (el.type === 'checkbox') el.checked = pref[el.name]; else el.value = pref[el.name]; const mostra = () => { const o = $('v_' + el.name); if (o) o.textContent = el.name === 'camera' ? `${el.value}°` : `${Math.round(el.value * 100)}%`; }; mostra(); el.addEventListener('input', () => { if (el.type === 'radio' && !el.checked) return; pref[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value; mostra(); guardar(); SO.volume(); if (el.name === 'nivel') { MO.vestir(nivel().pbr); aplicaNivel(); } if (el.name === 'modo') C.zera(0); }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pausa(true); }); C.iniciar($('area')); if (toque) document.body.classList.add('toque'); lista(); vista(); $('carga').hidden = true; $('menu').hidden = false; rend.setAnimationLoop(quadroNovo);
window.__drone = { J, cam, rend, C, pref, passo, comecar, lanca, MU, FX, TE, pausa, get dr() { return dr; }, get est() { return est; }, get obs() { return obs; }, set missao(i) { sel = MISSOES[i]; lista(); }, set tipo(n) { tipo = n; lista(); }, impacto, NIVEIS };
