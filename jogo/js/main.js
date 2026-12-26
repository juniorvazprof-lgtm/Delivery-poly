import * as T from '../vendor/three.js';
import { NIVEIS, pref, salvar, movel } from './qualidade.js'; import { mundo, carregar, sondas, aplicarNivel, redimReflexo, renderReflexo } from './mundo.js';
import { cam, J, area, controles, andar, lente } from './jogador.js'; import * as S from './som.js'; import { npc, reflexoVidro } from './personagem.js'; import * as TE from './terraco.js'; import { ui } from './ui.js'; import { preparar, comecar, atualizar, criarVapor, defVapor, estado } from './roteiro.js';
const $ = i => document.getElementById(i); const TOTAL = 13.1e6; let nivel = NIVEIS[pref.nivel], comp, bloom, escalaDin = 1, pronto = false, jogando = false, noTerraco = false;
const erro = m => { $('carga').textContent = m; $('carga').classList.add('erro'); };
let rend; try { rend = new T.WebGLRenderer({ canvas: $('tela'), antialias: true, preserveDrawingBuffer: location.hostname === 'localhost', powerPreference: 'high-performance' }); } catch { erro('Este navegador não conseguiu iniciar o 3D (WebGL 2).'); throw new Error('sem webgl'); }
rend.toneMapping = T.ACESFilmicToneMapping; rend.toneMappingExposure = .92; rend.info.autoReset = false;
function redim() {
  const w = innerWidth, h = innerHeight; rend.setPixelRatio(Math.min(devicePixelRatio || 1, nivel.escala) * escalaDin); rend.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); lente(); const b = rend.getDrawingBufferSize(new T.Vector2()); redimReflexo(b.x, b.y, nivel.reflexo);
  comp?.dispose(); comp = null; if (nivel.pos) { const rt = new T.WebGLRenderTarget(b.x, b.y, { type: T.HalfFloatType, samples: 4 }); comp = new T.EffectComposer(rend, rt); comp.setPixelRatio(1); comp.setSize(b.x, b.y); comp.addPass(new T.RenderPass(noTerraco ? TE.palco.cena : mundo.cena, cam)); bloom = new T.UnrealBloomPass(new T.Vector2(b.x / 2, b.y / 2), .045, .35, 1.5); comp.addPass(bloom); comp.addPass(new T.OutputPass()); }
}
function mudarNivel(k) { pref.nivel = k; salvar('nivel', k); nivel = NIVEIS[k]; escalaDin = 1; document.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === k)); if (pronto) { aplicarNivel(nivel); if (TE.palco.pronto) TE.aplicarNivel(nivel); defVapor(nivel.vapor); redim(); } }
document.querySelectorAll('.niveis').forEach(d => d.replaceChildren(...Object.entries(NIVEIS).map(([k, n]) => { const b = document.createElement('button'); b.dataset.n = k; const t = document.createElement('b'), s = document.createElement('span'); t.textContent = n.nome; s.textContent = n.desc; b.append(t, s); b.onclick = () => mudarNivel(k); return b; }))); mudarNivel(pref.nivel);
$('ajuda').textContent = movel ? 'Lado esquerdo da tela: andar. Lado direito: olhar. Toque nas etiquetas para interagir.' : 'WASD ou setas: andar. Arraste o mouse: olhar. Clique nas etiquetas para interagir.';
$('bcfg').onclick = () => { $('cfg').hidden = !$('cfg').hidden; }; $('fcfg').onclick = () => { $('cfg').hidden = true; };
$('csom').checked = pref.som; $('csom').onchange = e => { pref.som = e.target.checked; salvar('som', +pref.som); S.volume(pref.som); }; $('cfps').checked = pref.fps; $('cfps').onchange = e => { pref.fps = e.target.checked; salvar('fps', +pref.fps); $('fps').hidden = !pref.fps; }; $('fps').hidden = !pref.fps; $('csens').value = pref.sens; $('csens').oninput = e => { pref.sens = +e.target.value; salvar('sens', pref.sens); };
controles($('tela'), $('dir'), $('bola')); addEventListener('resize', () => pronto && redim()); document.addEventListener('visibilitychange', () => S.pausar(document.hidden));
const desenhar = dt => { rend.info.reset(); renderReflexo(rend, cam, noTerraco ? TE.palco : null); if (!noTerraco) reflexoVidro(rend, cam, 1.25); comp ? comp.render(dt) : rend.render(noTerraco ? TE.palco.cena : mundo.cena, cam); };
let antes = 0, acc = 0, qf = 0, ruim = 0;
function quadro(t) {
  const dtR = (t - antes) / 1000; antes = t; const dt = Math.min(.05, dtR || .016); if (noTerraco) { mundo.tempo.value += dt; andar(dt); TE.atualizar(cam); portao(); } else if (jogando) { for (let i = window.__luar.passos; i--;) { mundo.tempo.value += dt; andar(dt); atualizar(dt, mundo.tempo.value); } S.chuva(cam.position.z < -.1); } else { mundo.tempo.value += dt; const a = mundo.tempo.value * .12, r = cam.aspect < 1; cam.position.set((r ? -.6 : 1.4) + Math.sin(a) * .5, 1.5, r ? 7.4 : 6.0); cam.lookAt(r ? -.6 : -.4, r ? .35 : 1.65, 0); }
  desenhar(dt);
  if (dtR < .5) { acc += dtR; qf++; } if (acc > 1) { const f = qf / acc; if (pref.fps) $('fps').textContent = `${Math.round(f)} fps · ${rend.info.render.calls} desenhos · ${(rend.info.render.triangles / 1000).toFixed(0)} mil triângulos`; acc = qf = 0; ruim = f < 38 ? ruim + 1 : 0; if (ruim >= 3 && escalaDin > .6) { escalaDin = Math.max(.6, escalaDin - .15); ruim = 0; redim(); } }
}
carregar(nivel, b => { $('prog').style.width = Math.min(100, b / TOTAL * 100) + '%'; }).then(() => {
  mundo.cena.matrixWorldAutoUpdate = true; sondas(rend); pronto = true; aplicarNivel(nivel); criarVapor(28); defVapor(nivel.vapor); preparar(); redim(); $('carga').hidden = true; $('trilho').hidden = true; $('entrar').hidden = $('partida').hidden = false; document.body.classList.add('pronto'); rend.setAnimationLoop(quadro);
}).catch(e => { console.error(e); erro('Não foi possível carregar a loja. Recarregue a página.'); });
const jogar = ep => { pref.nome = $('nome').value.trim(); salvar('nome', pref.nome); $('nome').blur(); S.ligar(); jogando = true; $('inicio').hidden = true; $('hud').hidden = false; comecar(ep); }; $('nome').value = pref.nome; $('nome').onkeydown = e => { if (e.key === 'Enter') jogar(true); }; $('entrar').onclick = () => jogar(true); $('livre').onclick = () => jogar(false);
// ---------- terraco ----------
const daLoja = { ...area }; let perto = false;
// libera a memoria de video do lugar que ficou para tras; volta sozinha quando a cena for desenhada de novo
const esvaziar = cena => cena.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture) v.dispose(); });
function portao() { const p = cam.position.x > 3.5 && cam.position.z < -4.3 && cam.position.z > -5.8; if (p !== perto) { perto = p; ui.acoes(p ? [['나가기', 'Sair', sairTerraco]] : []); } }
async function irTerraco() {
  const b = $('partida'); b.hidden = true; $('carga').hidden = $('trilho').hidden = false; $('carga').classList.remove('erro'); $('carga').textContent = 'Subindo as escadas…'; $('prog').style.width = 0; S.ligar();
  try { await TE.carregar(rend, nivel, k => { $('prog').style.width = k * 100 + '%'; }); } catch (e) { console.error(e); b.hidden = false; $('trilho').hidden = true; erro('Não foi possível carregar o terraço. Verifique a internet e tente de novo.'); return; }
  esvaziar(mundo.cena); $('carga').hidden = $('trilho').hidden = true; b.hidden = false; noTerraco = true; perto = false; Object.assign(area, TE.area); cam.near = .06; cam.far = 4000; TE.aplicarNivel(nivel); cam.position.set(3.0, 1.6, -5.9); J.foco = null; J.seguir = null; J.yaw = 2.5; J.pitch = -.03; J.fov = 60; J.livre = true; document.body.classList.add('livre'); redim(); S.terraco(true);
  $('inicio').hidden = true; $('hud').hidden = false; $('sair').hidden = false; ui.missao('옥탑방', 'Seu terraço em Seul');
}
function sairTerraco() {
  noTerraco = false; perto = false; J.livre = false; document.body.classList.remove('livre'); ui.acoes([]); esvaziar(TE.palco.cena); Object.assign(area, daLoja); cam.near = .03; cam.far = 60; redim(); S.terraco(false);
  $('cfg').hidden = true; $('sair').hidden = true; $('hud').hidden = true; $('inicio').hidden = false;
}
$('terraco').onclick = irTerraco; $('sair').onclick = sairTerraco;
window.__luar = { TE, passos: 1, npc, comecar, cam, J, estado, mundo, rend, mudarNivel, quadro: () => desenhar(.016) };
