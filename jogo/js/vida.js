// O que da para fazer no terraco: cozinhar no estrado, colher, regar, abrir o jarro, recolher roupa, luzes e cafe. Sem historia.
import * as T from '../vendor/three.js';
import { mundo, peca, ambiente, luz } from './mundo.js'; import { cam, J, focar, soltar } from './jogador.js'; import { som, fala, fervura } from './som.js'; import { ui } from './ui.js';
import { criarPontos } from './pontos.js'; import { borrao, texOleo, criarNevoa, criarFervura } from './efeitos.js'; import { RAMEN } from './roteiro.js';
const G = new T.Group(), D = {}, E = {}; export const estado = E; const vivos = new Map(); // material -> brilho de ambiente de dia
const P = criarPontos({ sentado: () => E.toque?.(), alcance: 4.2 }), { ponto, limpa, anima, espera } = P, V = (x, y, z) => new T.Vector3(x, y, z);
let nevoa, hora, sairDoTerraco, mesa, chama, jato, gotas, montes = [], sombras = []; const NIVEL = .046, RAIO = .0845;
const CANTEIRO = [['상추', 'sangchu', 'Alface', .35], ['고추', 'gochu', 'Pimenta', 1.02], ['파', 'pa', 'Cebolinha', 1.69], ['상추', 'sangchu', 'Alface', 2.36], ['깻잎', 'kkaennip', 'Folha de perila', 3.03], ['고추', 'gochu', 'Pimenta', 3.70], ['파', 'pa', 'Cebolinha', 4.37]];
const ROUPAS = [[[3], 0x1b2436], [[4], 0xf0e8d6], [[5], 0xa8c860], [[6], 0xd8a850], [[7, 8, 9, 10], 0xe8e8ea], [[1], 0x7aa6cc], [[2], 0xdfe6f2], [[0], 0xd98aa0]];

// luz dos objetos soltos: vem da sonda do lugar e escurece com a noite e com as lampadas
const forca = () => { const n = luz.noite.value; return (1 - n) * (.72 + .28 * luz.lamp.value) + n * (.10 + .34 * luz.lamp.value); };
const acende = () => { const f = forca(); for (const [m, b] of vivos) m.envMapIntensity = b * f; };
function vivo(o) { ambiente(o, 'terraco'); o.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial) { if (!vivos.has(q.material)) vivos.set(q.material, 1); q.material.envMapIntensity = forca(); } }); return o; }
const matA = p => { const m = new T.MeshStandardMaterial({ envMap: mundo.probes.terraco, ...p }); vivos.set(m, 1); m.envMapIntensity = forca(); return m; };

// ponto na mesa: x e y no plano dela (y cresce para quem senta), h acima do tampo
const naMesa = (x, y, h) => { const c = Math.cos(mesa[3]), s = Math.sin(mesa[3]); return V(mesa[0] + x * c - y * s, mesa[1] + h, mesa[2] - (x * s + y * c)); };

export function preparar({ cena, din, dados, atlas, hora: h }) {
  hora = h; cena.add(G); const def = { corM: { roughness: .36, metalness: .55 }, corB: { roughness: .28 }, corF: { roughness: .72 } }, mm = {};
  for (const [n, l] of Object.entries(din)) { const [x, y, z, g] = dados['piv_' + n], o = D[n] = new T.Group(); o.position.set(x, y, z); o.rotation.set(0, g, 0, 'YXZ'); cena.add(o); o.updateMatrixWorld(true); for (const m of l) { m.visible = true; m.updateMatrixWorld(true); m.matrixAutoUpdate = true; o.attach(m); m.material = mm[m.material.name] ||= matA({ map: atlas, ...def[m.material.name] }); } o.userData = { p: o.position.clone(), g }; }
  for (const [n, r] of [['chaleira', .13], ['regador', .15], ['caneca', .062]]) { const s = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: borrao(), color: 0, transparent: true, depthWrite: false, opacity: .75 })); s.rotation.x = -Math.PI / 2; s.position.copy(D[n].userData.p); s.position.y += .003; s.userData.de = D[n]; cena.add(s); sombras.push(s); }
  mesa = dados.piv_mesa; nevoa = criarNevoa(28, cena);
  chama = new T.InstancedMesh(new T.ConeGeometry(.0055, 1, 6), new T.MeshBasicMaterial({ color: new T.Color(.25, .75, 3.2), transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }), 22); chama.frustumCulled = false; chama.position.copy(D.panela.position); chama.position.y -= .020; chama.visible = false; cena.add(chama);
  jato = new T.Mesh(new T.CylinderGeometry(.0042, .0034, 1, 10, 1), matA({ color: 0xffffff, roughness: .05, transparent: true, opacity: .42 })); jato.visible = false; cena.add(jato);
  const N = 110, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([Math.random(), Math.random(), Math.random()], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3));
  gotas = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tempo: mundo.tempo, o: { value: V(0, 0, 0) }, d: { value: V(1, 0, 0) }, k: { value: 0 }, chao: { value: .23 }, luzG: { value: 1 } }, vertexShader: 'uniform float tempo, chao; uniform vec3 o, d; varying float f; void main(){ float t=fract(position.x+tempo*2.4)*.34; vec3 l=vec3(-d.z,0.,d.x); vec3 p=o+(d*(.45+position.y*.35)+l*(position.z-.5)*.40)*t; p.y+=.25*t-4.9*t*t; f=step(chao,p.y); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp(5./-q.z,1.5,9.); }', fragmentShader: 'uniform float k, luzG; varying float f; void main(){ float r=length(gl_PointCoord-.5); if(f*k<.5||r>.5) discard; gl_FragColor=vec4(vec3(.75,.85,1.)*luzG,.65); }' })); gotas.frustumCulled = false; gotas.visible = false; cena.add(gotas);
  CANTEIRO.forEach(c => { const m = new T.Mesh(new T.PlaneGeometry(.53, .31), new T.MeshBasicMaterial({ color: 0x050302, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(c[3], .2395, -.30); m.visible = false; cena.add(m); montes.push(m); });
}
export function nivel(n) { nevoa.n = n.vapor; }

// ---------- entrada e arrumacao ----------
const casa = o => { o.position.copy(o.userData.p); o.rotation.set(0, o.userData.g, 0, 'YXZ'); o.scale.setScalar(1); o.visible = true; };
function arrumar() {
  P.zerar(); limpa(); G.clear(); document.body.classList.remove('sentado'); fervura(0); for (const o of Object.values(D)) casa(o); for (const n of ['kimchi', 'jarroin', 'dobra']) D[n].visible = false; for (const m of montes) { m.visible = false; m.material.opacity = 0; } for (const m of [...vivos.keys()]) if (m.userData.solto) vivos.delete(m);
  luz.some.value.fill(0); chama.visible = jato.visible = gotas.visible = false; ui.relogio(null); ui.cesta([]); ui.acoes([]);
  Object.assign(E, { vez: (E.vez || 0) + 1, lugar: null, passo: 'vazia', fogo: 0, temp: 0, coz: 0, nivel: 0, vapor: 0, ocupado: false, toque: null, pimentas: 0, cebola: 0, kimchi: 0, postos: [], colhidas: 0, macos: 0, regador: false, regados: [], roupa: 0, lampada: 1, noite: 0, bocados: 0, ramen: 0, mac: null, macM: null, caldo: null, bolhas: null, extras: [], hashi: null, porcao: null, avisou: false, cafe: 0 });
}
export function entrar(sair) { sairDoTerraco = sair; arrumar(); P.ativar(); hora(0, 1); acende(); ui.missao('옥탑방', 'Seu terraço em Seul'); pontos(); }
export function sair() { arrumar(); hora(0, 1); }
const itens = () => ui.cesta([E.pimentas && (E.pimentas > 1 ? E.pimentas + ' pimentas' : 'Pimenta'), E.cebola && 'Cebolinha', E.kimchi && 'Kimchi'].filter(Boolean));
function pontos() {
  limpa(); ponto('sair', [5.1, 1.35, -5.06], [.4, 1.8, 1.0], 'Sair', () => sairDoTerraco(), 2);
  if (E.regador) return CANTEIRO.forEach((c, i) => { if (!E.regados.includes(i)) ponto('c' + i, [c[3], .55, -.30], [.6, .7, .4], 'Regar: ' + c[2], () => regar(i), 1.7); });
  ponto('mesa', [mesa[0], .95, mesa[2]], [2.3, .6, 1.7], E.passo === 'vazia' ? 'Fazer lámen' : 'Voltar à panela', sentar, 2.6);
  if (E.colhidas < 3) ponto('pimenta', [1.02, .85, -.42], [.55, .7, .35], 'Colher pimenta', colherPimenta, 1.7);
  if (!E.macos) ponto('cebola', [1.73, .58, -.37], [.55, .6, .35], 'Colher cebolinha', colherCebola, 1.7);
  ponto('regador', [-.17, .46, -.30], [.45, .6, .4], 'Regador', pegarRegador, 1.8);
  if (E.kimchi < 1 && !E.extras.includes('kimchi')) ponto('jarro', [3.58, .84, -7.4], [.5, .7, .5], 'Jarro de kimchi', abrirJarro, 1.9);
  ponto('roupa', [-3.55, 1.72, -2.3], [.5, 1.5, 3.8], E.roupa < ROUPAS.length ? 'Recolher a roupa' : 'Estender a roupa', roupa, 3.1);
  ponto('luzes', [.27, 1.36, -5.40], [.35, .4, .2], E.lampada ? 'Apagar as luzes' : 'Acender as luzes', luzes, 1.9);
  ponto('cadeira', [-.35, .98, -1.42], [.65, .95, .7], 'Sentar na cadeira', cadeira, 2);
  ponto('rua', [-2.55, 1.25, -.05], [.9, .5, .4], 'Olhar a rua', olharRua, 1.7);
}
// enquanto uma acao anima, os botoes somem; se a pessoa sair do terraco no meio, a acao morre com as tarefas
async function faz(fn, menu) { if (E.ocupado) return; E.ocupado = true; E.toque = null; ui.acoes([]); await fn(); E.ocupado = false; menu?.(); }
const voltar = async (pos, yaw) => { E.lugar = null; E.toque = null; ui.acoes([]); await soltar(pos, yaw); pontos(); };
const mover = (o, b, d, arco = .08, giro) => { const a = o.position.clone(), q0 = o.quaternion.clone(), q1 = giro && new T.Quaternion().setFromEuler(new T.Euler(...giro, 'YXZ')); return anima(d, k => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * Math.PI) * arco; if (q1) o.quaternion.slerpQuaternions(q0, q1, k); }); };
const frente = (d, y = -.2, lado = 0) => V(cam.position.x - Math.sin(J.yaw) * d + Math.cos(J.yaw) * lado, cam.position.y + y, cam.position.z - Math.cos(J.yaw) * d - Math.sin(J.yaw) * lado);

// ---------- horta ----------
function colherPimenta() { const o = D['pimenta' + [2, 1, 0][E.colhidas]]; if (E.ocupado) return; E.colhidas++; E.pimentas++; som.folha(); limpa(p => p.id === 'pimenta'); itens(); ui.palavra('고추', 'gochu', 'Pimenta'); fala('고추'); faz(async () => { await mover(o, frente(.45, -.22), .7, .05); await anima(.25, k => o.scale.setScalar(1 - k)); o.visible = false; }, pontos); }
function colherCebola() { if (E.ocupado) return; const o = D.cebola; E.macos = 1; E.cebola = 1; som.folha(); limpa(p => p.id === 'cebola'); itens(); ui.palavra('파', 'pa', 'Cebolinha'); fala('파'); faz(async () => { await mover(o, frente(.5, -.42), .8, .10); await anima(.25, k => o.scale.setScalar(1 - k)); o.visible = false; }, pontos); }
function pegarRegador() { if (E.ocupado) return; E.regador = true; som.pega(); ui.palavra('물뿌리개', 'mulppurigae', 'Regador'); ui.missao('텃밭', 'Regue as plantas da horta'); pontos(); ui.acoes([['내려놓기', 'Guardar o regador', guardarRegador, 1]]); }
async function guardarRegador() { if (E.ocupado) return; E.regador = false; ui.missao('옥탑방', 'Seu terraço em Seul'); await faz(async () => { const o = D.regador; await mover(o, o.userData.p, .8, .12, [0, o.userData.g, 0]); som.cai(); }, pontos); }
function regar(i) {
  if (E.ocupado || !E.regador) return; const c = CANTEIRO[i], o = D.regador; E.regados.push(i); limpa(p => p.id === 'c' + i);
  faz(async () => {
    const p = V(c[3] - .34, .62, -.40), a = .16; await mover(o, p, .55, .04, [0, a, -.62]); som.regar(2.2); gotas.visible = true; const u = gotas.material.uniforms, m = montes[i]; u.k.value = 1; u.luzG.value = .25 + .75 * forca(); m.visible = true; const bico = V(.265, .235, 0);
    await anima(2.2, k => { o.position.x = p.x + Math.sin(k * 9) * .05; o.updateMatrixWorld(); u.o.value.copy(bico).applyMatrix4(o.matrixWorld); u.d.value.set(Math.cos(a), 0, -Math.sin(a)); m.material.opacity = .62 * k; }, k => k); u.k.value = 0; gotas.visible = false; som.gotas(); ui.palavra(...c); fala(c[0]);
  }, async () => { if (E.regados.length < CANTEIRO.length) return ui.acoes([['내려놓기', 'Guardar o regador', guardarRegador, 1]]); E.regados = []; som.ok(); await guardarRegador(); ui.palavra('잘 자라라!', 'jal jarara', 'Cresçam bem!'); fala('잘 자라라'); });
}

// ---------- jarro de kimchi ----------
async function abrirJarro() {
  limpa(); E.lugar = 'jarro'; ui.palavra('장독대', 'jangdokdae', 'O canto dos jarros de fermentar'); await focar([3.52, 1.42, -6.70], [3.58, .62, -7.40], 1, [.5, .4], 52); const t = D.tampaj, casaT = t.userData.p; D.jarroin.visible = true; som.barro();
  await mover(t, V(casaT.x + .10, casaT.y + .34, casaT.z + .02), .9, .02, [0, 0, -.35]); await mover(t, V(casaT.x + .44, casaT.y + .12, casaT.z + .10), .5, .02, [0, 0, -.9]);
  const fecha = async () => { await mover(t, V(casaT.x, casaT.y + .16, casaT.z), .6, .10, [0, 0, 0]); await mover(t, casaT, .25, 0); som.cai(); D.jarroin.visible = false; await voltar([3.5, 1.6, -6.62], Math.PI * .92); };
  ui.acoes([['김치 꺼내기', 'Pegar kimchi', () => faz(async () => { const o = D.kimchi; o.position.set(3.58, .60, -7.36); o.visible = true; som.plof(); await mover(o, V(3.55, 1.16, -6.98), 1, .06); await espera(.5); E.kimchi = 1; itens(); ui.palavra('김치', 'gimchi', 'Kimchi'); fala('김치'); await anima(.4, k => { o.position.y = 1.16 - k * .4; }); o.visible = false; await fecha(); }), 0], ['닫기', 'Fechar', () => faz(fecha), 1]]); E.toque = null;
}

// ---------- roupa, luzes, cadeira e rua ----------
function roupa() {
  if (E.ocupado) return; const S = luz.some.value;
  if (E.roupa >= ROUPAS.length) return faz(async () => { som.pano(); await anima(1.4, k => S.fill(1 - k)); G.children.filter(o => o.userData.dobra).forEach(o => G.remove(o)); E.roupa = 0; }, pontos);
  const n = E.roupa++, [ids, cor] = ROUPAS[n]; if (!n) { ui.palavra('빨래', 'ppallae', 'Roupa lavada'); fala('빨래'); }
  faz(async () => { som.pano(); await anima(.9, k => { for (const i of ids) S[i] = k; }); const o = D.dobra.clone(true); o.visible = true; o.userData = { dobra: true }; o.traverse(q => { if (q.isMesh) { q.material = matA({ color: cor, roughness: .85 }); q.material.userData.solto = true; } }); o.position.set(-2.95 + (n % 2 ? .088 : -.088), .045 + (n >> 1) * .046, -.75); o.rotation.y = (n * 1.7 % 1 - .5) * .16; G.add(o); som.cai(); if (E.roupa === ROUPAS.length) ui.dica('Tudo recolhido'); }, pontos);
}
function luzes() { if (E.ocupado) return; E.lampada = 1 - E.lampada; som.clique(); if (E.lampada) ui.palavra('불을 켜요', 'bureul kyeoyo', 'Acendo a luz'); else ui.palavra('불을 꺼요', 'bureul kkeoyo', 'Apago a luz'); const a = luz.lamp.value; faz(() => anima(.28, k => { hora(E.noite, a + (E.lampada - a) * k); acende(); }), pontos); }
async function cadeira() { limpa(); E.lugar = 'cadeira'; som.pano(); await focar([-.33, 1.24, -1.50], [-.15, 1.95, 5], 1.3, [1.5, .7], 60); ui.missao('의자', 'Arraste para olhar a cidade'); menuCadeira(); }
function menuCadeira() {
  const sai = () => { ui.missao('옥탑방', 'Seu terraço em Seul'); voltar([-.35, 1.6, -2.25], Math.PI); };
  ui.acoes([['커피', 'Tomar café', () => faz(tomarCafe, menuCadeira)], E.noite ? ['내일', 'Esperar outro dia', () => faz(amanhecer, menuCadeira), 1] : ['밤', 'Ver anoitecer', () => faz(anoitecer, menuCadeira), 1], ['일어나기', 'Levantar', sai, 1]]);
}
async function tomarCafe() { const o = D.caneca; som.pega(); const d = V(0, 0, 0); cam.getWorldDirection(d); d.y = 0; d.normalize(); const a = cam.position.clone().addScaledVector(d, .36); a.y -= .20; const b = cam.position.clone().addScaledVector(d, .15); b.y -= .125; const g = Math.atan2(-d.z, d.x) + Math.PI / 2; await mover(o, a, .9, .12, [0, g, 0]); await espera(.4); const e0 = o.quaternion.clone(), e1 = new T.Quaternion().setFromAxisAngle(V(-d.z, 0, d.x), -.75).multiply(e0); await anima(.7, k => { o.position.lerpVectors(a, b, k); o.quaternion.slerpQuaternions(e0, e1, k); }); som.gole(); await espera(1); await anima(.6, k => { o.position.lerpVectors(b, a, k); o.quaternion.slerpQuaternions(e1, e0, k); }); if (!E.cafe++) { ui.palavra('따뜻하다', 'ttatteuthada', 'Está quentinho'); fala('따뜻하다'); } await mover(o, o.userData.p, .9, .12, [0, o.userData.g, 0]); som.cai(); }
async function anoitecer() { ui.palavra('해가 져요', 'haega jyeoyo', 'O sol está se pondo'); fala('해가 져요'); await anima(9, k => { E.noite = k; hora(k, luz.lamp.value); acende(); }); E.noite = 1; }
async function amanhecer() { const v = E.vez; await ui.corte('No dia seguinte, ao entardecer'); if (v !== E.vez) return ui.corte(null); E.noite = 0; hora(0, luz.lamp.value); acende(); E.regados = []; for (const m of montes) m.visible = false; E.colhidas = E.macos = 0; for (const n of ['pimenta0', 'pimenta1', 'pimenta2', 'cebola']) casa(D[n]); await espera(1.4); await ui.corte(null); }
async function olharRua() { limpa(); E.lugar = 'rua'; await focar([-2.5, 1.68, -.02], [-1.2, -4.5, 13], 1.2, [1.3, .8], 60); ui.acoes([['돌아가기', 'Voltar', () => voltar([-2.5, 1.6, -.75], Math.PI)]]); }

// ---------- lamen na mesa do estrado ----------
const boca = () => cam.position.clone().add(V(0, -.075, 0).add(cam.getWorldDirection(V(0, 0, 0)).multiplyScalar(.13)));
async function sentar() { limpa(); E.lugar = 'mesa'; som.pano(); await focar(naMesa(-.03, .46, .50).toArray(), naMesa(-.045, .03, .10).toArray(), 1.4, [1.6, 1.1], 50); if (E.passo === 'vazia' && !E.sentou) { E.sentou = true; ui.palavra('평상', 'pyeongsang', 'O estrado onde todos se sentam'); } if (E.kimchi && !E.extras.includes('kimchi')) { E.kimchi = 0; E.extras.push('kimchi'); E.kimchiN = 2; itens(); const o = D.kimchi; casa(o); o.position.copy(naMesa(.3, .5, .25)); await mover(o, o.userData.p, .6); som.cai(); } menuMesa(); }
function menuMesa() {
  if (E.lugar !== 'mesa' || E.ocupado) return; const l = [], sec = (a, b, f) => l.push([a, b, () => faz(f, menuMesa), 1]), main = (a, b, f) => { const q = () => faz(f, menuMesa); l.push([a, b, q]); E.toque = q; }; E.toque = null; const M = { vazia: ['라면', 'Ponha água na panela'], agua: ['물', 'Acenda o fogo'], aquecendo: ['물', 'Esperando a água ferver'], ferveu: ['끓는다', 'A água ferveu!'], cozinhando: ['3분', 'Cozinhe até 3:00'], pronto: ['잘 먹겠습니다', 'Bom apetite!'] }[E.passo]; ui.missao(...M);
  if (E.passo === 'cozinhando') { if (E.pimentas) sec('고추 넣기', 'Pôr pimenta', porPimenta); if (E.cebola) sec('파 넣기', 'Pôr cebolinha', porCebola); }
  if (E.passo === 'pronto' && E.extras.includes('kimchi') && E.kimchiN) sec('김치', 'Comer kimchi', comerKimchi);
  l.push(['일어나기', 'Levantar', () => { ui.missao('옥탑방', E.fogo ? 'A panela está no fogo!' : 'Seu terraço em Seul'); voltar([2.05, 1.6, -4.15], Math.PI); }, 1]);
  if (E.passo === 'vazia') main('물 붓기', 'Pôr água', porAgua); if (E.passo === 'agua') main('불 켜기', 'Acender o fogo', acender); if (E.passo === 'ferveu') main('라면 넣기', 'Pôr o lámen', porLamen); if (E.passo === 'cozinhando') main('불 끄기', 'Apagar o fogo', apagar); if (E.passo === 'pronto') main('후루룩', 'Comer', bocado);
  ui.acoes(l);
}
const LADO = () => naMesa(-.46, .34, -.2495);
function encher(y) { E.nivel = y; if (E.caldo) { E.caldo.position.y = y; const r = .079 + (RAIO - .079) * Math.min(1, y / .05); E.caldo.scale.set(r, r, 1); } }
async function porAgua() {
  const t = D.tampa, c = D.chaleira, pan = D.panela; som.tampa(); const alto = t.userData.p.clone(); alto.y += .16; await mover(t, alto, .45, 0); await mover(t, LADO(), .6, .05, [0, 0, 0]); som.tampa();
  E.caldo = new T.Mesh(new T.CircleGeometry(1, 48), matA({ color: 0xcfd6d8, roughness: .04, transparent: true, opacity: .38 })); E.caldo.material.userData.solto = true; E.caldo.rotation.x = -Math.PI / 2; E.caldo.renderOrder = 2; pan.add(E.caldo); encher(.007); E.caldo.visible = false;
  const r = mesa[3] + Math.PI, a = .70, d = V(Math.cos(r), 0, -Math.sin(r)), alvo = pan.position.clone().addScaledVector(d, -.225); alvo.y += .185; som.pega(); await mover(c, alvo, .9, .06, [0, r, 0]); const q0 = c.quaternion.clone(), q1 = new T.Quaternion().setFromEuler(new T.Euler(0, r, -a, 'YXZ')); await anima(.5, k => c.quaternion.slerpQuaternions(q0, q1, k));
  som.agua(2.8); jato.visible = E.caldo.visible = true; const bico = V(.155, .13, 0); await anima(2.8, k => { encher(.007 + (NIVEL - .007) * k); c.updateMatrixWorld(); bico.set(.155, .13, -.04).applyMatrix4(c.matrixWorld); const b = pan.position.y + E.nivel; jato.position.set(bico.x, (bico.y + b) / 2, bico.z); jato.scale.y = bico.y - b; }, k => k); jato.visible = false; som.gotas();
  await anima(.35, k => c.quaternion.slerpQuaternions(q1, q0, k)); await mover(c, c.userData.p, .9, .06, [0, c.userData.g, 0]); som.cai(); E.passo = 'agua';
}
async function acender() { som.fogao(); await espera(.3); E.fogo = 1; E.temp = 0; E.passo = 'aquecendo'; E.bolhas = criarFervura(matA({ color: 0xe8eef0, roughness: .05, transparent: true, opacity: .4 })); E.bolhas.material.userData.solto = true; D.panela.add(E.bolhas); }
async function porLamen() {
  const v = E.vez, i = await ui.escolha(RAMEN.map(r => [r.ko, r.pt, r.rom])); if (v !== E.vez) return; E.ramen = i; const R = RAMEN[i], pan = D.panela; som.pega(); fala(R.ko);
  const p = vivo(peca('pacote', [i % 4 * 512, 0, 512, 512])), a = naMesa(-.02, .30, .26), b = pan.position.clone().add(V(.02, .20, -.05)); solta(p); p.scale.setScalar(.85); p.rotation.set(-.5, Math.PI, 0, 'YXZ'); G.add(p); const p0 = naMesa(.35, .6, .05); await anima(.5, k => p.position.lerpVectors(p0, a, k)); som.rasga(); await anima(.4, k => { p.rotation.z = Math.sin(k * 30) * .05; }); await anima(.4, k => { p.position.lerpVectors(a, b, k); p.rotation.x = -.5 - k * 1.3; });
  const m = E.mac = vivo(peca('macarrao')); solta(m); m.traverse(q => { if (q.isMesh) { q.geometry = q.geometry.clone(); q.material.color.set(0xf0d596); q.morphTargetInfluences = [0]; E.macM = q; E.nIdx = q.geometry.index.count; } }); m.scale.set(1.22, 1.5, 1.22); pan.add(m); anima(.5, k => { p.position.lerpVectors(b, p0, k); p.visible = k < .95; }); await anima(.3, k => { m.position.y = .16 * (1 - k) + .012; }, k => k * k); som.plof();
  const s = vivo(peca('sache')); solta(s); s.traverse(q => { if (q.isMesh) q.material.color.set(R.caldo).lerp(new T.Color(0xffffff), .12); }); G.add(s); const s1 = pan.position.clone().add(V(-.02, .20, -.04)); await anima(.4, k => { s.position.lerpVectors(p0, s1, k); s.rotation.set(k * 2.4, Math.PI, 0, 'YXZ'); }); som.po(); const c0 = E.caldo.material.color.clone(), c1 = new T.Color(R.caldo); c1.r = Math.min(1, c1.r * 1.5); c1.g *= 1.15; c1.b *= .25; E.caldo.material.roughness = .22; E.caldo.material.map = texOleo(); E.caldo.material.needsUpdate = true;
  await anima(.9, k => { s.position.x = s1.x + Math.sin(k * 40) * .004; E.caldo.material.color.lerpColors(c0, c1, k); E.caldo.material.opacity = .38 + .54 * k; E.bolhas.material.color.copy(E.caldo.material.color); }, k => k); G.remove(p); anima(.4, k => { s.position.lerpVectors(s1, p0, k); s.visible = k < .95; }); E.passo = 'cozinhando'; E.coz = 0; E.avisou = false;
}
const solta = o => o.traverse(q => { if (q.isMesh) q.material.userData.solto = true; }); const topo = () => E.nivel + .010 * (1 - E.bocados / 6);
async function porPimenta() { const n = E.pimentas; E.pimentas = 0; itens(); E.postos.push('pimenta'); for (let i = 0; i < n; i++) { const g = new T.Group(); for (let k = 0; k < 7; k++) { const f = new T.Mesh(new T.TorusGeometry(.0052 - k * .0003, .0017, 6, 12), E.matPim ||= matA({ color: 0xc81a10, roughness: .3 })); const a = (i * 7 + k) * 2.4, r = .018 + .05 * Math.sqrt(k / 7); f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); f.rotation.set(1.3 + k * .13, 0, k); g.add(f); } await cair(g); } ui.palavra('매워요', 'maewoyo', 'Está picante'); fala('매워요'); }
async function porCebola() { E.cebola = 0; itens(); E.postos.push('cebolinha'); const c = vivo(peca('cebolinha')); solta(c); c.scale.setScalar(1.1); await cair(c); ui.palavra('맛있겠다', 'masitgetda', 'Parece delicioso'); fala('맛있겠다'); }
async function cair(o) { o.userData.boia = E.postos.length; D.panela.add(o); await anima(.4, k => { o.position.y = .15 * (1 - k) + topo() + .002; }, k => k * k); som.plof(); }
async function apagar() { som.clique(); E.fogo = 0; E.passo = 'pronto'; E.tFinal = E.coz; ui.relogio(null); fervura(0); fala('잘 먹겠습니다'); ui.palavra('잘 먹겠습니다', 'jal meokgesseumnida', 'O que se diz antes de comer'); }
function talheres() { if (E.hashi) return; const h = E.hashi = vivo(peca('hashi')); solta(h); h.traverse(q => { if (q.isMesh) q.material.setValues({ color: 0xc9ccd0, metalness: .85, roughness: .28 }); }); h.scale.setScalar(1.05); h.position.copy(naMesa(-.17, .30, .006)); h.rotation.set(Math.PI / 2, 0, .5); G.add(h); h.userData = { p: h.position.clone(), q: h.quaternion.clone() }; const pr = E.porcao = vivo(peca('porcao')); solta(pr); pr.traverse(q => { if (q.isMesh) q.material.color.copy(E.macM.material.color); }); pr.visible = false; G.add(pr); }
async function bocado() { // come usando a tampa da panela como prato
  talheres(); const h = E.hashi, pr = E.porcao, t = D.tampa, pan = D.panela.position, q1 = new T.Quaternion().setFromEuler(new T.Euler(-.62, .30, .10, 'YXZ')), prato = naMesa(-.03, .25, .13); if (!E.bocados) { som.tampa(); ui.dica('A tampa vira prato'); }
  mover(t, prato, .6, .04, [0, 0, Math.PI]); const ponta = V(pan.x, pan.y + E.nivel + .004, pan.z - .02), p0 = h.position.clone(), q0 = h.quaternion.clone(); await anima(.6, k => { h.position.lerpVectors(p0, ponta, k); h.position.y += Math.sin(k * Math.PI) * .09; h.quaternion.slerpQuaternions(q0, q1, k); }); som.plof(); await anima(.25, k => { h.position.x = ponta.x + Math.sin(k * 12) * .004; });
  pr.visible = true; E.bocados++; const n0 = E.nivel, n1 = n0 - .0045, cima = V(prato.x, prato.y + .115, prato.z + .015), alto = V(ponta.x, pan.y + .21, ponta.z), b = boca(); E.macM.geometry.setDrawRange(0, Math.floor(E.nIdx * Math.max(0, 1 - E.bocados / 6) / 3) * 3); await anima(.7, k => { h.position.lerpVectors(ponta, alto, k); pr.position.copy(h.position); pr.scale.set(1, .35 + .65 * k, 1); encher(n0 + (n1 - n0) * k); });
  await anima(.45, k => { h.position.lerpVectors(alto, cima, k); pr.position.copy(h.position); }); await espera(.3); await anima(.45, k => { h.position.lerpVectors(cima, b, k); pr.position.copy(h.position); }); som.sorve(); await anima(.7, k => { pr.scale.set(1 - k * .5, 1 - k * .98, 1 - k * .5); h.position.y = b.y + Math.sin(k * 20) * .002; }); pr.visible = false;
  for (const o of [...D.panela.children]) if (o.userData.boia && E.bocados >= 3 + o.userData.boia) D.panela.remove(o); await anima(.5, k => { h.position.lerpVectors(b, h.userData.p, k); h.quaternion.slerpQuaternions(q1, h.userData.q, k); });
  if (E.bocados === 1) { const p = E.tFinal; ui.palavra(...(Math.abs(p - 180) < 25 ? ['딱 좋아!', 'ttak joa', 'No ponto certinho!'] : p < 180 ? ['덜 익었어', 'deol igeosseo', 'Ainda está duro'] : ['불었어', 'bureosseo', 'Passou do ponto, ficou mole'])); } if (E.bocados >= 6) await terminar();
}
async function comerKimchi() { talheres(); const h = E.hashi, k0 = D.kimchi.position, q1 = new T.Quaternion().setFromEuler(new T.Euler(-.62, .30, .10, 'YXZ')), p0 = h.position.clone(), q0 = h.quaternion.clone(), a = V(k0.x, k0.y + .03, k0.z - .01), b = boca(), f = new T.Mesh(new T.BoxGeometry(.03, .006, .02), matA({ color: 0xc43a18, roughness: .3 })); f.material.userData.solto = true; await anima(.6, k => { h.position.lerpVectors(p0, a, k); h.position.y += Math.sin(k * Math.PI) * .08; h.quaternion.slerpQuaternions(q0, q1, k); }); G.add(f); await anima(.8, k => { h.position.lerpVectors(a, b, k); f.position.copy(h.position); }); G.remove(f); som.rasga(.35); E.kimchiN--; if (!E.kimchiN) D.kimchi.children.forEach(o => { o.visible = false; }); ui.palavra('아삭아삭', 'asak-asak', 'Croc, croc!'); await anima(.5, k => { h.position.lerpVectors(b, p0, k); h.quaternion.slerpQuaternions(q1, q0, k); }); }
async function terminar() {
  fala('잘 먹었습니다'); ui.palavra('잘 먹었습니다', 'jal meogeosseumnida', 'O que se diz depois de comer'); som.ok(); await espera(2.4); const pan = D.panela, c0 = E.caldo.scale.x; await anima(.8, k => { encher(E.nivel * (1 - k * .5)); E.caldo.material.opacity = .92 * (1 - k); }); for (const o of [...pan.children]) if (o === E.caldo || o === E.mac || o === E.bolhas || o.userData.boia) pan.remove(o); G.remove(E.hashi, E.porcao); som.tampa(); await mover(D.tampa, D.tampa.userData.p, .8, .10, [0, D.tampa.userData.g, 0]);
  D.kimchi.children.forEach(o => { o.visible = true; }); D.kimchi.visible = false; Object.assign(E, { passo: 'vazia', caldo: null, mac: null, macM: null, bolhas: null, hashi: null, porcao: null, bocados: 0, postos: [], extras: [], temp: 0, vapor: 0, coz: 0 });
}

// ---------- a cada quadro ----------
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), s3 = V(1, 1, 1), p3 = V(0, 0, 0), alvoMao = V(0, 0, 0);
export function atualizar(dt, tempo) {
  document.body.classList.toggle('livre', J.livre); document.body.classList.toggle('sentado', E.lugar === 'mesa'); P.tarefas(dt);
  chama.visible = !!E.fogo; if (E.fogo) { for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, h = .020 + .005 * Math.sin(tempo * 23 + i * 2.1); p3.set(Math.cos(a) * .066, h / 2 - .002, Math.sin(a) * .066); q4.setFromEuler(e3.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5)); s3.set(1, h, 1); chama.setMatrixAt(i, m4.compose(p3, q4, s3)); } chama.instanceMatrix.needsUpdate = true; }
  if (E.fogo) E.temp = Math.min(1, E.temp + dt / 7); else E.temp = Math.max(0, E.temp - dt / 3); const fo = E.fogo ? T.MathUtils.smoothstep(E.temp, .45, 1) : 0, longe = E.fogo ? 1 / (1 + cam.position.distanceTo(D.panela.position) * .6) : 0; fervura(fo * longe * 1.3);
  if (E.passo === 'aquecendo' && E.temp === 1) { E.passo = 'ferveu'; ui.palavra('물이 끓어요', 'muri kkeureoyo', 'A água está fervendo'); if (!E.ocupado) menuMesa(); }
  for (const s of sombras) { const o = s.userData.de, d = o.position.distanceTo(o.userData.p); s.visible = d < .3; s.material.opacity = .75 * (1 - Math.min(1, d / .3)); }
  E.vapor = T.MathUtils.damp(E.vapor, E.passo === 'pronto' ? .8 : E.temp * 1.5, 2, dt); p3.copy(D.panela.position); p3.y += .05; nevoa.em(p3, E.caldo ? E.vapor : 0, dt, tempo, .35 + .65 * forca()); E.bolhas?.userData.passo(dt, fo, E.nivel, RAIO);
  if (E.passo === 'cozinhando') {
    E.coz += dt * 8; const s = E.coz, k = T.MathUtils.smoothstep(s, 5, 185), pas = T.MathUtils.smoothstep(s, 200, 330), R = RAMEN[E.ramen]; ui.relogio(s); E.macM.morphTargetInfluences[0] = k; E.macM.material.color.set(R.mac).lerp(new T.Color(0xf0d596), .55 * (1 - k)); E.mac.scale.set(1.22 + .16 * k + pas * .05, 1.5 + .35 * k + pas * .2, 1.22 + .16 * k + pas * .05); E.mac.position.y = .012 + Math.sin(tempo * 13) * .0007;
    if (s >= 180 && !E.avisou) { E.avisou = true; som.alarme(); ui.dica(E.lugar === 'mesa' ? '3:00! Apague o fogo' : '3:00! Volte à panela'); } if (s > 420 && !E.ocupado) { faz(apagar, () => E.lugar === 'mesa' ? menuMesa() : ui.missao('옥탑방', 'O lámen passou do ponto')); }
  }
  for (const o of D.panela.children) if (o.userData.boia && o.position.y < topo() + .02) { o.position.y = topo() + .002 + Math.sin(tempo * 7 + o.userData.boia) * .0008 * fo; o.rotation.y += dt * .15 * fo; }
  if (E.regador && !E.ocupado) { const o = D.regador; alvoMao.set(cam.aspect < 1 ? .17 : .34, 0, -.62).applyEuler(e3.set(0, J.yaw, 0)).add(cam.position); alvoMao.y = .86 + Math.sin(tempo * 2) * .004; o.position.lerp(alvoMao, 1 - Math.exp(-dt * 14)); o.quaternion.slerp(q4.setFromEuler(e3.set(0, J.yaw + Math.PI * .62, 0, 'YXZ')), 1 - Math.exp(-dt * 10)); e3.order = 'XYZ'; }
  P.pinos();
}
