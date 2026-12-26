// O ritual do ramyeon: escolher -> pagar -> montar -> cozinhar -> comer.
import * as T from '../vendor/three.js';
import { mundo, peca, ambiente } from './mundo.js'; import { cam, J, focar, soltar } from './jogador.js'; import { som, fala, fervura } from './som.js'; import { npc, atualizarNpc } from './personagem.js'; import { ui } from './ui.js'; import * as EP from './episodio.js';
export const RAMEN = [
  { ko: '매운별 라면', rom: 'maeunbyeol ramyeon', pt: 'Estrela Picante', d: 'Caldo vermelho bem apimentado.', p: 1200, caldo: 0xa83208, mac: 0xecb964, pim: 3 },
  { ko: '해물바다 라면', rom: 'haemulbada ramyeon', pt: 'Mar de Frutos do Mar', d: 'Caldo leve com sabor do mar.', p: 1500, caldo: 0xb8621f, mac: 0xf0d090, pim: 1 },
  { ko: '치즈구름 라면', rom: 'chijeu-gureum ramyeon', pt: 'Nuvem de Queijo', d: 'Cremoso. Já vem com fatia de queijo.', p: 1700, caldo: 0xe0842a, mac: 0xf0c470, pim: 1 },
  { ko: '짜장달 라면', rom: 'jjajangdal ramyeon', pt: 'Lua de Jajang', d: 'Molho escuro de feijão fermentado.', p: 1600, caldo: 0x2a1206, mac: 0x8a5426, pim: 0 }];
export const EXTRA = {
  ovo: { ko: '계란', rom: 'gyeran', pt: 'Ovo', p: 900, d: 'Para quebrar na tigela enquanto cozinha.' }, salsicha: { ko: '소시지', rom: 'sosiji', pt: 'Salsicha', p: 1800, d: 'Fatias para cozinhar junto.' },
  kimbap: { ko: '삼각김밥', rom: 'samgak-gimbap', pt: 'Kimbap triangular', p: 1200, d: 'Arroz com alga e recheio de atum com maionese.' }, leite: { ko: '바나나우유', rom: 'banana uyu', pt: 'Leite de banana', p: 1700, d: 'Gelado, ótimo contra a pimenta.' } };
const E = {}; export const estado = E; const V = (x, y, z) => new T.Vector3(x, y, z), G = new T.Group(); const espera = s => new Promise(ok => tarefas.push({ t: 0, d: s, f: null, ok }));
let tarefas = [], pontos = [], rodada = 0; const BOCAL = V(3.58, 1.0045, -2.35), MESA = V(.72, 1.0435, -.36);
const anima = (d, f, facil = k => k * k * (3 - 2 * k)) => new Promise(ok => tarefas.push({ t: 0, d, f: k => f(facil(k)), ok }));
const won = n => n.toLocaleString('pt-BR') + '원'; const cel = i => [i % 4 * 512, (i >> 2) * 512, 512, 512], rotulo = i => [i % 4 * 512, 1024 + (i >> 2) * 256, 512, 256];

// ---------- pontos de interacao ----------
function ponto(id, pos, tam, txt, fn, dist = 2.5) { pontos.push({ id, p: V(...pos), b: new T.Box3().setFromCenterAndSize(V(...pos), V(...tam)), fn, dist, pino: ui.pino(txt, () => usar(id)) }); }
function limpa(f = () => true) { pontos = pontos.filter(p => { if (f(p)) { p.pino.remove(); return false; } return true; }); }
function usar(id) { const p = pontos.find(q => q.id === id); if (!p || !J.livre) return; const d = Math.hypot(cam.position.x - p.p.x, cam.position.z - p.p.z); if (d > p.dist) return ui.dica('Chegue mais perto'); p.fn(); }
const ray = new T.Raycaster(), v2 = new T.Vector2(), hit = new T.Vector3();
J.aoTocar = (x, y) => { if (!J.livre) return E.toque?.(); v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, cam); let m = null, md = 9; for (const p of pontos) if (ray.ray.intersectBox(p.b, hit)) { const d = hit.distanceTo(cam.position); if (d < md) { md = d; m = p; } } if (m) usar(m.id); };

// ---------- inicio ----------
let vis, visT = '';
export function preparar() {
  mundo.cena.add(G); const c = document.createElement('canvas'); c.width = 230; c.height = 100; vis = { x: c.getContext('2d'), t: new T.CanvasTexture(c) }; vis.t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(.1375, .0575), new T.MeshBasicMaterial({ map: vis.t })); m.material.color.multiplyScalar(2); m.position.set(3.4915, 1.4047, -2.4208); m.rotation.y = -Math.PI / 2; mundo.cena.add(m); visor('3:00');
}
function visor(t, cor = '#ff3b2a') { if (t === visT) return; visT = t; const x = vis.x; x.fillStyle = '#050607'; x.fillRect(0, 0, 230, 100); x.font = '700 74px ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = x.fillStyle = cor; x.shadowBlur = 12; x.fillText(t, 115, 54); vis.t.needsUpdate = true; }
let modoEp = false; const fazTigela = r => { const R = RAMEN[r], t = new T.Group(); t.add(peca('tigela')); const m = peca('macarrao'); m.traverse(q => { if (q.isMesh) { q.geometry = q.geometry.clone(); q.material.color.set(R.mac).lerp(new T.Color(R.caldo), .12); q.morphTargetInfluences = [1]; t.mac = q; } }); m.position.y = .004; m.scale.y = 1.22; t.add(m); const c = new T.Mesh(new T.CircleGeometry(raioEm(.027), 40), new T.MeshStandardMaterial({ map: texOleo(), color: R.caldo, roughness: .08, transparent: true, opacity: .9 })); c.rotation.x = -Math.PI / 2; c.position.y = .027; c.renderOrder = 2; t.add(c); return t; };
export async function comecar(ep = modoEp) {
  modoEp = ep; if (ep) EP.pronta(); rodada++; visor('3:00'); tarefas = []; limpa(); G.clear(); fervura(0); Object.assign(E, { ramen: null, extras: [], pago: false, toque: null, cozinhando: false, t: 0, vapor: 0, tigela: null, naMao: null, postos: [], bocados: 0, total: 0, ep: modoEp, nv: 0, o_ovo: null, o_queijo: null, o_salsicha: null, ceb: null, kb: null, lt: null, vapDele: null }); EP.iniciar({ G, E, anima, espera, acao, por, fazTigela, rotulo, pacote: i => peca('pacote', cel(i)), vaporDele: p => { E.vapDele = p; } }); ui.cesta([]); ui.acoes([]);
  if (!E.entrou) { E.entrou = true; await focar([-2.48, 1.6, 1.5], [-2.48, 1.45, -3], 3.2); som.porta(); await focar([-2.48, 1.6, -1.25], [-.6, 1.25, -2.6], 2.4); J.foco = null; const e = new T.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); J.yaw = e.y; J.pitch = e.x; J.livre = true; fala('어서오세요'); ui.palavra('어서오세요', 'eoseo oseyo', 'Seja bem-vindo(a)!'); }
  else await soltar([-1.9, 1.6, -1.25], -.75);
  ui.missao('라면', 'Escolha um lámen na prateleira');
  RAMEN.forEach((r, i) => ponto('r' + i, [-1.6 + .03 + (i + .5) * .735, 1.24, -2.05], [.72, .30, .3], r.pt, () => verRamen(i)));
}
async function cartao(o, foto, comprar) { J.livre = false; som.toque(); const s = await ui.produto(o, foto, comprar, won(o.p)); J.livre = true; return s; }
async function verRamen(i) {
  const r = RAMEN[i]; if (!await cartao({ ...r, extra: r.pim ? 'Picância ' + r.pim + ' de 3' : 'Sem picância' }, { a: 'A', r: cel(i) }, 'Pegar')) return; som.pega(); const troca = E.ramen !== null; E.ramen = i; fala(r.ko); atualizaCesta(); if (troca) return;
  ui.missao('계산대', 'Pegue extras na geladeira ou vá ao caixa');
  ponto('ovo', [-3.6, .90, -4.02], [.5, .22, .75], 'Ovo', () => verExtra('ovo')); ponto('salsicha', [-3.6, .90, -4.82], [.5, .22, .75], 'Salsicha', () => verExtra('salsicha')); ponto('kimbap', [-3.68, 1.34, -4.42], [.45, .42, 1.5], 'Kimbap', () => verExtra('kimbap')); ponto('leite', [-3.58, .53, -4.02], [.5, .20, .75], 'Leite de banana', () => verExtra('leite'));
  ponto('caixa', [-3.6, 1.32, -1.95], [.5, .6, .9], 'Caixa automático', pagar);
}
async function verExtra(k) { const x = EXTRA[k]; if (E.extras.includes(k)) return ui.dica('Já está na cesta'); if (await cartao(x, { a: 'B', r: rotulo({ ovo: 11, salsicha: 10, kimbap: 8, leite: 6 }[k]) }, 'Pegar')) { som.pega(); fala(x.ko); E.extras.push(k); atualizaCesta(); pontos.filter(p => p.id === k).forEach(p => p.pino.classList.add('ok')); } }
const itens = () => [RAMEN[E.ramen], ...E.extras.map(k => EXTRA[k])]; const atualizaCesta = () => ui.cesta(itens().map(x => x.pt));
const pecaDe = k => ({ ovo: () => peca('ovo'), salsicha: () => peca('salsicha'), kimbap: () => peca('kimbap', rotulo(8)), leite: () => peca('leite', rotulo(6)) })[k]();
const pacote = () => peca('pacote', cel(E.ramen));

// ---------- caixa ----------
async function pagar() {
  limpa(); ui.missao('결제', 'Passe os itens e pague'); await focar([-2.86, 1.56, -1.80], [-3.62, 1.16, -1.80], .9, [.6, .4], 54);
  ui.acoes([['스캔', 'Passar os itens', async () => {
    ui.acoes([]); let n = 0; for (const it of itens()) { const o = ambiente(it.p && RAMEN.includes(it) ? pacote() : it === EXTRA.kimbap || it === EXTRA.leite ? pecaDe(it === EXTRA.kimbap ? 'kimbap' : 'leite') : peca('pacote', cel(RAMEN.includes(it) ? E.ramen : 7)), 'centro'); if (it === EXTRA.ovo || it === EXTRA.salsicha) { o.scale.setScalar(.55); }
      o.rotation.y = Math.PI / 2; G.add(o); const a = V(-3.05, 1.12, -1.5), b = V(-3.56, .985, -1.63 + (n % 2) * .05 - .02 * n); await anima(.45, k => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * Math.PI) * .12; }); som.bipe(); E.total += it.p; ui.recibo(itens().slice(0, ++n), won, E.total); await espera(.3); }
    ui.acoes([['결제하기', 'Pagar ' + won(E.total), async () => { ui.acoes([]); som.bipe(); await espera(.6); som.ok(); ui.cesta([]); fala('감사합니다'); ui.palavra('감사합니다', 'gamsahamnida', 'Obrigado(a)'); await espera(1.1); ui.recibo(null); G.clear(); E.pago = true; await soltar([-2.7, 1.6, -1.55], -Math.PI / 2 + .1); irMaquina(); }]]);
  }]]);
}
function irMaquina() { ui.missao('라면 조리기', 'Leve o lámen até a máquina, à direita'); ponto('tigelas', [3.6, 1.12, -1.68], [.4, .5, .4], 'Pegue uma tigela', montar); }

// ---------- montagem e cozimento ----------
const raioEm = y => .058 + (.0835 - .058) * Math.min(1, y / .06);
async function montar() {
  limpa(); const R = RAMEN[E.ramen]; ui.missao('그릇', 'Monte sua tigela'); som.pega();
  const t = E.tigela = new T.Group(), foil = ambiente(peca('tigela'), 'estacao'); t.add(foil); t.position.set(3.58, 1.2, -1.68); G.add(t);
  const sombra = new T.Mesh(new T.CircleGeometry(.105, 32), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: borrao(), color: 0, opacity: .55 })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = .0012; t.add(sombra);
  focar([3.14, 1.43, -2.26], [3.60, 1.055, -2.36], 1.2, [.6, .45], 44); await anima(1.2, k => { t.position.lerpVectors(V(3.58, 1.2, -1.68), BOCAL, k); t.position.y += Math.sin(k * Math.PI) * .10; }); som.cai();
  acao('봉지 뜯기', 'Abrir o pacote', async () => {
    const p = ambiente(pacote(), 'estacao'); p.scale.setScalar(.8); p.rotation.set(0, -Math.PI / 2, 0); G.add(p); const a = V(3.30, 1.13, -2.35), b = V(3.46, 1.20, -2.35);
    await anima(.5, k => p.position.lerpVectors(V(3.1, 1.0, -2.2), a, k)); som.rasga(); await anima(.35, k => { p.rotation.x = Math.sin(k * 30) * .05; }); await anima(.4, k => { p.position.lerpVectors(a, b, k); p.rotation.set(0, -Math.PI / 2, -k * 1.1, 'YXZ'); });
    const m = E.mac = ambiente(peca('macarrao'), 'estacao'); m.traverse(q => { if (q.isMesh) { q.material.color.set(R.mac).lerp(new T.Color(0xf0d596), .55); q.morphTargetInfluences = [0]; E.macM = q; E.nIdx = q.geometry.index.count; } }); t.add(m); m.position.y = .2;
    anima(.5, k => { p.position.lerpVectors(b, V(3.0, 1.0, -1.9), k); p.visible = k < .95; }); await anima(.3, k => { m.position.y = .2 * (1 - k) + .004; }, k => k * k); som.cai();
    acao('스프 넣기', 'Colocar o tempero', async () => {
      const s = ambiente(peca('sache'), 'estacao'); s.traverse(q => { if (q.isMesh) q.material.color.set(R.caldo).lerp(new T.Color(0xffffff), .12); }); G.add(s); await anima(.4, k => { s.position.lerpVectors(V(3.15, 1.1, -2.2), V(3.53, 1.17, -2.33), k); s.rotation.set(0, -Math.PI / 2, -k * 2.3, 'YXZ'); });
      som.po(); const g = pozinho(R.caldo); G.add(g); await anima(.8, k => { g.userData.k(k); s.position.x = 3.53 + Math.sin(k * 40) * .004; }, k => k); G.remove(g); const c = E.ceb = ambiente(peca('cebolinha'), 'estacao'); c.position.y = .031; c.scale.setScalar(.8); t.add(c); E.po = 1; E.macM.material.color.lerp(new T.Color(R.caldo), .12); anima(.4, k => { s.position.lerpVectors(V(3.53, 1.17, -2.33), V(3.0, 1, -1.9), k); s.visible = k < .95; });
      ui.missao('시작', 'Aperte o botão verde da máquina'); acao('시작', 'Ligar a máquina', cozinhar);
    });
  });
}
function acao(ko, pt, fn) { let feito = false; const f = () => { if (feito) return; feito = true; E.toque = null; ui.acoes([]); som.toque(); fn(); }; E.toque = f; ui.acoes([[ko, pt, f]]); }
async function cozinhar() {
  som.bipe(); fala('조리를 시작합니다'); const R = RAMEN[E.ramen], t = E.tigela; ui.missao('물', 'Água fervendo a 100 °C');
  const jato = new T.Mesh(new T.CylinderGeometry(.0042, .0034, 1, 10, 6), ambMat({ color: 0xffffff, roughness: .05, transparent: true, opacity: .42 }, 'estacao')); G.add(jato); som.agua(4.6);
  const cald = E.caldo = new T.Mesh(new T.CircleGeometry(1, 48), ambMat({ color: 0xffffff, map: texOleo(), roughness: .08, transparent: true, opacity: .5 }, 'estacao')); cald.rotation.x = -Math.PI / 2; cald.renderOrder = 2; t.add(cald); E.bolhas = bolhas(); t.add(E.bolhas); nivel(.003); E.vapor = .4;
  const cor = new T.Color(0xf3ead8), alvo = new T.Color(R.caldo); await anima(4.6, k => { nivel(.003 + .026 * k); const topo = 1.272, b = BOCAL.y + E.nv; jato.position.set(3.58 + Math.sin(k * 90) * .0006, (topo + b) / 2, -2.35); jato.scale.y = topo - b; cald.material.color.copy(cor).lerp(alvo, Math.min(1, k * 1.4)); cald.material.opacity = .45 + .47 * k; if (E.ceb) E.ceb.position.y = Math.max(.031, E.nv + .0125); E.vapor = .4 + .6 * k; }, k => k); G.remove(jato);
  E.cozinhando = true; E.t = 0; E.postos = []; ui.missao('3분', 'Cozinhe até 3:00 e tire na hora certa'); if (E.ramen === 2) por('queijo'); botoesCozinha();
}
const altura = () => E.nv + .0125 * (1 - (E.bocados || 0) / 6);
function nivel(y) { E.nv = y; if (E.caldo) { E.caldo.position.y = y; const r = raioEm(y); E.caldo.scale.set(r, r, 1); } }
function botoesCozinha() { const b = E.extras.filter(k => (k === 'ovo' || k === 'salsicha') && !E.postos.includes(k)).map(k => [k === 'ovo' ? '계란 넣기' : '소시지 넣기', 'Pôr ' + EXTRA[k].pt.toLowerCase(), () => { por(k); botoesCozinha(); }, 1]); ui.acoes([...b, ['꺼내기', 'Retirar da máquina', retirar]]); }
async function por(k) { E.postos.push(k); const o = ambiente(peca(k), 'estacao'), n = E.postos.length - 1, a = [[.012, -.018], [-.026, .022], [.026, .028]][n]; o.rotation.y = 1.2 * n + .4; E.tigela.add(o); E['o_' + k] = o; if (k === 'ovo') E.ovoT = E.t; await anima(.45, q => o.position.set(a[0],   .16 * (1 - q) + altura(), a[1]), q => q * q); som.plof(); }
async function retirar() {
  E.cozinhando = false; fervura(0); ui.acoes([]); ui.relogio(null); som.bipe(); E.tFinal = E.t; const t = E.tigela; E.vapor = 1; await anima(.7, k => { t.position.y = BOCAL.y + k * .12; t.position.x = 3.58 - k * .22; });
  mundo.cena.attach(t); E.naMao = t; E.hashiPego = true; await soltar([2.75, 1.6, -2.0], Math.PI * .92); ui.missao('창가 자리', 'Sente no balcão da janela'); ponto('mesa', [.72, 1.12, -.45], [.9, .5, .7], 'Sentar aqui', comer, 2.2);
}
// ---------- comer ----------
async function comer() {
  limpa(); const t = E.tigela; E.naMao = null; const p0 = t.position.clone(), q0 = t.quaternion.clone(), qi = new T.Quaternion(); E.vapor = .8; ambiente(t, 'janela'); focar([.72, 1.43, -.74], [.72, cam.aspect < 1 ? 1.17 : 1.13, -.30], 1.4, [1.5, .75], 50); await anima(1.3, k => { t.position.lerpVectors(p0, MESA, k); t.quaternion.slerpQuaternions(q0, qi, k); }); som.cai();
  if (E.extras.includes('kimbap')) { const o = E.kb = ambiente(pecaDe('kimbap'), 'janela'); o.position.set(.50, 1.0435, -.33); o.rotation.y = Math.PI + .5; G.add(o); } if (E.extras.includes('leite')) { const o = E.lt = ambiente(pecaDe('leite'), 'janela'); o.position.set(.93, 1.0435, -.31); o.rotation.y = Math.PI; G.add(o); }
  const h = E.hs = ambiente(peca('hashi'), 'janela'); h.scale.setScalar(1.05); h.position.set(.845, 1.0475, -.44); h.rotation.set(Math.PI / 2, 0, -.15); G.add(h); const pr = E.pr = ambiente(peca('porcao'), 'janela'); pr.traverse(q => { if (q.isMesh) q.material.color.copy(E.macM.material.color); }); pr.visible = false; G.add(pr);
  ui.missao('잘 먹겠습니다', 'Bom apetite! Arraste para olhar a rua'); fala('잘 먹겠습니다'); ui.palavra('잘 먹겠습니다', 'jal meokgesseumnida', 'O que se diz antes de comer'); if (E.ep) { await espera(1.6); await EP.chegada(); ui.missao('라면', 'Coma antes que esfrie'); } opcoesComer();
}
function opcoesComer() { const a = [['후루룩', 'Comer', bocado]]; if (E.kb) a.unshift(['김밥', 'Kimbap', () => levar('kb', '맛있다', 'masitda', 'Que gostoso!'), 1]); if (E.lt) a.unshift(['우유', 'Beber', () => levar('lt', '시원하다', 'siwonhada', 'Refrescante!'), 1]); ui.acoes(a); E.toque = E.bocados < 6 ? bocado : null; }
async function levar(k, ko, r, pt) { ui.acoes([]); E.toque = null; const o = E[k]; E[k] = null; som.pega(); const a = o.position.clone(), b = V(.72, 1.36, -.62); await anima(.8, q => { o.position.lerpVectors(a, b, q); o.rotation.x = k === 'lt' ? q * .9 : 0; }); k === 'lt' ? som.gole() : som.rasga(); await espera(1); G.remove(o); ui.palavra(ko, r, pt); opcoesComer(); }
async function bocado() {
  E.toque = null; ui.acoes([]); const h = E.hs, pr = E.pr, c = V(.72, 1.0435, -.36); if (E.bocados === 0) som.toque();
  const p0 = h.position.clone(), q0 = h.quaternion.clone(), q1 = new T.Quaternion().setFromEuler(new T.Euler(-.62, .30, .10, 'YXZ')); // pontas para baixo, a frente
  const ponta = V(.72 + .012, c.y + E.nv + .004, -.355); await anima(.55, k => { h.position.lerpVectors(p0, ponta, k); h.position.y += Math.sin(k * Math.PI) * .07; h.quaternion.slerpQuaternions(q0, q1, k); }); som.plof(); await anima(.25, k => { h.position.x = ponta.x + Math.sin(k * 12) * .004; });
  pr.visible = true; const cima = V(.725, 1.255, -.45), boca = V(.72, 1.40, -.66); E.vapor = 1.2; E.bocados++; const n = Math.max(0, 1 - E.bocados / 6), alvoN = E.nv - .0035, n0 = E.nv; E.macM.geometry.setDrawRange(0, Math.floor(E.nIdx * n / 3) * 3);
  await anima(.9, k => { h.position.lerpVectors(ponta, cima, k); pr.position.copy(h.position); pr.position.y += .004; pr.scale.set(1, .35 + .65 * k, 1); nivel(n0 + (alvoN - n0) * k); for (const o of ['o_ovo', 'o_queijo', 'o_salsicha']) if (E[o]) E[o].position.y = altura(); if (E.ceb) E.ceb.position.y = altura(); }); await espera(.45);
  await anima(.5, k => { h.position.lerpVectors(cima, boca, k); pr.position.copy(h.position); }); som.sorve(); await anima(.7, k => { pr.scale.set(1 - k * .5, 1 - k * .98, 1 - k * .5); h.position.y = boca.y + Math.sin(k * 20) * .002; }); pr.visible = false; if (E.bocados === 2 && E.o_queijo) E.o_queijo.visible = false; if (E.bocados === 3 && E.o_salsicha) E.o_salsicha.visible = false; if (E.bocados === 4 && E.o_ovo) E.o_ovo.visible = false;
  await anima(.5, k => { h.position.lerpVectors(boca, p0, k); h.quaternion.slerpQuaternions(q1, q0, k); }); if (E.bocados === 1) { const e = Math.abs(E.tFinal - 180) < 25; ui.palavra(...(e ? ['딱 좋아!', 'ttak joa', 'No ponto certinho!'] : E.tFinal < 180 ? ['덜 익었어', 'deol igeosseo', 'Ainda está duro'] : ['불었어', 'bureosseo', 'Passou do ponto, ficou mole'])); }
  if (E.ep) await EP.aposBocado(E.bocados); if (E.bocados >= 6) fim(); else opcoesComer();
}
async function fim() {
  if (E.ep) { E.vapor = .15; const m = await EP.despedida(); return comecar(m === 'episodio'); }
  E.vapor = .15; fala('잘 먹었습니다'); await espera(.8); const d = Math.abs(E.tFinal - 180), pt = d < 12 ? 3 : d < 35 ? 2 : 1, ex = Math.min(2, E.postos.filter(k => k !== 'queijo').length + (E.extras.includes('kimbap') || E.extras.includes('leite') ? 1 : 0)); const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; som.ok();
  await ui.final({ estrelas: Math.min(5, pt + ex), linhas: [['Lámen', RAMEN[E.ramen].pt], ['Tempo de cozimento', mm(E.tFinal)], ['Ponto', pt === 3 ? 'Perfeito' : E.tFinal < 180 ? 'Um pouco duro' : 'Um pouco mole'], ['Extras', E.extras.map(k => EXTRA[k].pt).join(', ') || 'Nenhum'], ['Total gasto', won(E.total)]] }); comecar();
}

// ---------- efeitos ----------
const ambMat = (p, s) => { const m = new T.MeshStandardMaterial(p); m.envMap = mundo.probes[s]; return m; };
let bor; function borrao() { if (bor) return bor; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.5, 'rgba(255,255,255,.65)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return bor = new T.CanvasTexture(c); }
let oleo; function texOleo() { if (oleo) return oleo; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#e6e0dc'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 420; i++) { const r = 2 + Math.random() ** 3 * 20, X = Math.random() * 512, Y = Math.random() * 512, g = x.createRadialGradient(X, Y, r * .2, X, Y, r); g.addColorStop(0, 'rgba(255,214,150,.55)'); g.addColorStop(.82, 'rgba(255,190,110,.55)'); g.addColorStop(.9, 'rgba(150,70,40,.5)'); g.addColorStop(1, 'rgba(150,70,40,0)'); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); } oleo = new T.CanvasTexture(c); oleo.colorSpace = T.SRGBColorSpace; return oleo; }
function pozinho(cor) { const N = 160, a = new Float32Array(N * 3), s = [...Array(N)].map(() => [Math.random(), Math.random() * .05, Math.random() * 6.3]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); const o = new T.Points(g, new T.PointsMaterial({ color: cor, size: .0035, transparent: true, opacity: .9 })); o.frustumCulled = false; o.userData.k = k => { s.forEach(([f, r, an], i) => { const q = T.MathUtils.clamp((k * 1.6 - f) / .5, 0, 1); a.set([3.57 + Math.cos(an) * r * q, q <= 0 ? -9 : 1.17 - .135 * q * q, -2.345 + Math.sin(an) * r * q], i * 3); }); g.attributes.position.needsUpdate = true; }; return o; }
function bolhas() { const N = 34, o = new T.InstancedMesh(new T.SphereGeometry(1, 12, 6, 0, 6.29, 0, 1.57), ambMat({ color: RAMEN[E.ramen].caldo, roughness: .05, transparent: true, opacity: .55 }, 'estacao'), N); o.frustumCulled = false; o.renderOrder = 3; o.userData.b = [...Array(N)].map(() => ({ f: Math.random(), v: 1 + Math.random() * 1.6, r: 0, a: 0, s: .003 })); return o; }
const mI = new T.Matrix4(); let vap;
export function criarVapor(max) { vap = [...Array(max)].map((_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: borrao(), color: 0xdfe6ee, transparent: true, depthWrite: false, opacity: 0 })); s.renderOrder = 6; s.userData = { f: i / max, r: Math.random() * 6.3 }; mundo.cena.add(s); return s; }); }
export let nVapor = 18; export const defVapor = n => { nVapor = n; }; const wp = new T.Vector3(), cv = new T.Vector3(); let bipou = 0;
export function atualizar(dt, tempo) {
  document.body.classList.toggle('livre', J.livre);
  for (const p of mundo.portas) { const perto = q => q.z > -1.7 && q.z < 1.9 && Math.abs(q.x + 2.48) < 1.3, a = perto(cam.position) || npc.visivel && perto(npc.raiz.position) ? 1 : 0; p.userData.k = T.MathUtils.damp(p.userData.k || 0, a, 4, dt); p.position.x = p.userData.x + (p.name === 'door_L' ? -.78 : .78) * p.userData.k; }
  const ts = tarefas; tarefas = []; for (const t of ts) { t.t += dt; const k = Math.min(1, t.t / t.d); t.f?.(k); if (k < 1) tarefas.push(t); else t.ok(); }
  atualizarNpc(dt, tempo);
  if (E.cozinhando) {
    E.t += dt * 8; const s = E.t, k = T.MathUtils.smoothstep(s, 5, 185), R = RAMEN[E.ramen]; E.macM.morphTargetInfluences[0] = k; E.macM.material.color.set(R.mac).lerp(new T.Color(0xf0d596), .55 * (1 - k)); const pas = T.MathUtils.smoothstep(s, 200, 330); E.mac.scale.set(1 + pas * .04, 1 + .22 * k + pas * .15, 1 + pas * .04); E.mac.position.y = .004 + Math.sin(tempo * 13) * .0006;
    const fo = T.MathUtils.smoothstep(s, 5, 40); fervura(fo); E.vapor = 1 + fo * .6; ui.relogio(s); { const f = Math.abs(180 - s); visor(Math.floor(f / 60) + ':' + String(Math.floor(f % 60)).padStart(2, '0'), s > 180 ? '#ffb52e' : '#ff3b2a'); } if (s >= 180 && bipou !== rodada) { bipou = rodada; som.alarme(); ui.dica('3:00! Tire agora'); }
    if (E.bolhas) { E.bolhas.userData.b.forEach((b, i) => { b.f += dt * b.v * fo; if (b.f > 1) { b.f = 0; b.r = Math.sqrt(Math.random()) * raioEm(E.nv) * .92; b.a = Math.random() * 6.3; b.s = .0022 + Math.random() ** 2 * .0065; } const q = b.s * Math.sin(b.f * Math.PI * .75) * Math.min(1, fo + .001); mI.makeScale(q, q * .8, q).setPosition(Math.cos(b.a) * b.r, E.nv - .0004, Math.sin(b.a) * b.r); E.bolhas.setMatrixAt(i, mI); }); E.bolhas.instanceMatrix.needsUpdate = true; }
    for (const o of ['o_ovo', 'o_queijo', 'o_salsicha']) if (E[o] && E[o].position.y < altura() + .002) { E[o].position.y = altura() + Math.sin(tempo * 8 + o.length) * .0007; E[o].rotation.z = Math.sin(tempo * 6 + o.length * 2) * .03; } if (s > 420) retirar();
  } else if (E.bolhas) E.bolhas.visible = false;
  if (E.naMao) { const t = E.naMao; cv.set(0, -.21 + Math.sin(tempo * 2) * .003, -.36).applyEuler(new T.Euler(0, J.yaw, 0)).add(cam.position); cv.y = Math.min(cv.y, cam.position.y - .2); t.position.lerp(cv, 1 - Math.exp(-dt * 16)); t.rotation.set(0, J.yaw, 0); }
  if (vap) { const on = E.tigela && E.vapor > 0; if (on) E.tigela.getWorldPosition(wp); vap.forEach((s, i) => { s.visible = !!on && i < nVapor; const w2 = E.vapDele && i % 2; if (!s.visible) return; const u = s.userData; u.f = (u.f + dt * .36) % 1; const f = u.f; s.position.set((w2 ? E.vapDele.x : wp.x) + Math.cos(u.r) * .035 * (1 + f) + Math.sin(tempo * 1.3 + u.r) * .02 * f, wp.y + .035 + f * .30, (w2 ? E.vapDele.z : wp.z) + Math.sin(u.r) * .035 * (1 + f)); const z = .05 + f * .13; s.scale.set(z, z * 1.3, 1); s.material.opacity = Math.sin(f * Math.PI) ** 1.3 * .085 * Math.min(1.6, E.vapor) * (18 / nVapor) ** .5; }); }
  for (const p of pontos) { cv.copy(p.p).project(cam); const d = cam.position.distanceTo(p.p), vis = J.livre && cv.z < 1 && Math.abs(cv.x) < 1.05 && Math.abs(cv.y) < 1; p.pino.style.display = vis ? '' : 'none'; if (vis) { p.pino.style.transform = `translate(-50%,-100%) translate(${(cv.x * .5 + .5) * innerWidth}px,${(-cv.y * .5 + .5) * innerHeight}px)`; p.pino.classList.toggle('longe', d > p.dist + .4); } }
}
// atalho para testes automaticos: tigela pronta, direto na mesa
export async function teste(ramen = 0) { if (location.hostname !== 'localhost') return; E.ramen = ramen; E.extras = []; limpa(); E.tigela = fazTigela(ramen); E.tigela.position.set(.72, 1.2, -.9); G.add(E.tigela); E.mac = E.tigela.mac.parent; E.macM = E.tigela.mac; E.nIdx = E.macM.geometry.index.count; E.caldo = E.tigela.children.find(o => o.geometry?.type === 'CircleGeometry'); E.nv = .027; E.tFinal = 180; comer(); await espera(1); }
