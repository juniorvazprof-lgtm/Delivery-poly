import { ONDAS, REGRAS as R } from "./config.js";
import { avanca, criaJogo } from "./sim.js";
import { criaControles } from "./controles.js";
import { carrega } from "./modelos.js";
import { criaCena } from "./cena.js";
import * as audio from "./audio.js";

const $ = (id) => document.getElementById(id);
const GUARDA = "noite-dos-presentes.a";
const pref = { som: true, tremor: true, preset: "ajustado", recorde: 0 };
try { Object.assign(pref, JSON.parse(localStorage.getItem(GUARDA) || "{}")); } catch { /* sem armazenamento */ }
const salva = () => { try { localStorage.setItem(GUARDA, JSON.stringify(pref)); } catch { /* idem */ } };

const FICHAS = {
  noel: ["Papai Noel", "Herói. Pernas, tronco, braços e elástico são peças separadas."],
  carvoeiro: ["Carvoeiro", "Perseguidor. É o único inimigo desta etapa."],
  quebra_nozes: ["Quebra-nozes", "Tanque com martelo. Entra em jogo na etapa C."],
  cervo: ["Cervo Sombrio", "Chefe da oitava onda. Entra em jogo na etapa C."],
  elfo: ["Elfo", "Ajudante da oficina. Entra em jogo na etapa D."],
  casa: ["Casa", "Borda da praça."], serraria: ["Serraria", "Borda da praça."], capela: ["Capela", "Borda da praça."],
  arvore: ["Árvore da oficina", "Vai receber as melhorias na etapa D."], pinheiro: ["Pinheiro", "Repetido na mata em volta da praça."],
  lampiao: ["Lampião", "Marca os quatro portões."], cerca: ["Cerca", "Limite físico da arena."], boneco: ["Boneco de neve", "Enfeite."],
  treno: ["Trenó", "Enfeite por enquanto. Parte na vitória, na etapa C."], bancada: ["Bancada", "Posto de trabalho dos elfos."],
  presente: ["Presente", "Enfeite."], bode: ["Bode de palha", "Enfeite."], bola: ["Bola natalina", "Munição do estilingue."], cristal: ["Cristal", "Vale 1 de experiência."],
};

let cena, jogo, modo = "carga", ultimo = 0, sobra = 0, quadros = [], indice = 0, giro = .5, menuT = 0;
const controles = criaControles($("toque"), $("analogico"), $("pino"), $("esquiva"));
const tempo = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

function vai(novo) {
  modo = novo;
  document.body.dataset.modo = novo;
  controles.zera();
  sobra = 0;
}

function inicia(carga = false) {
  audio.acorda();
  jogo = criaJogo({ preset: pref.preset, carga });
  cena.comeca(jogo.cfg);
  quadros = [];
  for (const n of numeros) n.className = "";
  controles.mexeu = false;
  $("dica").hidden = false;
  vai("jogo");
  aviso(carga ? "60 Carvoeiros por 1 minuto" : "Onda 1");
  $("toque").focus?.();
}
function pausa() {
  if (modo !== "jogo") return;
  vai("pausa");
  audio.suspende();
  $("pausa-tempo").textContent = `Onda ${jogo.onda + 1}, ${tempo(jogo.t)}`;
  $("continuar").focus();
}
function menu() {
  jogo = criaJogo({ preset: pref.preset });
  jogo.noel.z = jogo.noel.az = -15.2; jogo.noel.miraX = .35; jogo.noel.miraZ = 1;
  cena.comeca(jogo.cfg, true);
  $("recorde").textContent = pref.recorde ? `Melhor resistência: ${tempo(pref.recorde)}` : "";
  vai("menu");
}
function acaba() {
  const venceu = jogo.fim === "vitoria";
  if (!jogo.carga) { pref.recorde = Math.max(pref.recorde, jogo.t); salva(); }
  $("fim-titulo").textContent = jogo.carga ? "Teste concluído" : venceu ? "A praça resistiu" : "Noel caiu";
  $("fim-texto").textContent = jogo.carga ? "Resultado com 60 Carvoeiros em cena o tempo todo."
    : venceu ? "Você chegou aos 5:50. É aqui que o Cervo Sombrio entra, na etapa C."
      : `Os Carvoeiros alcançaram Noel na onda ${jogo.onda + 1}.`;
  const ord = [...quadros].sort((a, b) => a - b), media = 1000 / (ord.reduce((a, b) => a + b, 0) / (ord.length || 1));
  const bons = Math.round(ord.filter((q) => q <= 34).length / (ord.length || 1) * 1000) / 10;
  const linhas = [["Tempo", tempo(jogo.t)], ["Abates", jogo.abates], ["Melhor combo", jogo.melhorCombo], ["Nível", jogo.noel.nivel],
    ["Média de FPS", Math.round(media)], ["Quadros a 30 FPS ou mais", `${bons.toLocaleString("pt-BR")}%`]];
  $("fim-dados").replaceChildren(...linhas.flatMap(([a, b]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = a; dd.textContent = b;
    return [dt, dd];
  }));
  vai("fim");
  $("de-novo").focus();
}

// ---- interface de combate
const numeros = Array.from({ length: 24 }, () => $("numeros").appendChild(document.createElement("b")));
let proximo = 0, avisoT = 0;
function numero(e, classe) {
  const n = numeros[proximo++ % numeros.length], [x, y] = cena.naTela(e.x, 1.7, e.z);
  n.textContent = classe === "dano" ? `−${e.valor}` : e.valor + (e.critico ? "!" : "");
  n.style.left = x + "px"; n.style.top = y + "px";
  n.className = "";
  void n.offsetWidth; // reinicia a animação
  n.className = "sobe " + classe;
}
function aviso(t) { $("aviso").textContent = t; $("aviso").classList.add("on"); avisoT = 1.8; }
const antes = {};
function escreve(id, v) { if (antes[id] !== v) { antes[id] = v; $(id).textContent = v; } }
function painel(dt) {
  const n = jogo.noel;
  escreve("vida", `${n.vida}/${R.vida}`);
  escreve("tempo", tempo(jogo.t));
  escreve("nivel", `Nv. ${n.nivel}`);
  escreve("onda", jogo.carga ? "Teste" : `Onda ${jogo.onda + 1}/${ONDAS.length}`);
  $("barra-vida").style.transform = `scaleX(${n.vida / R.vida})`;
  $("barra-xp").style.transform = `scaleX(${n.xp / (2 * n.nivel + 1)})`;
  $("esquiva").style.setProperty("--r", 1 - n.recarga / R.esquivaRecarga);
  $("esquiva").classList.toggle("pronta", n.recarga <= 0);
  escreve("combo", jogo.combo > 2 ? `${jogo.combo} seguidos` : "");
  if ((avisoT -= dt) <= 0) $("aviso").classList.remove("on");
  if (controles.mexeu) $("dica").hidden = true;
}
function eventos() {
  for (const e of jogo.eventos) {
    cena.reage(e); audio.toca(e);
    if (e.tipo === "impacto") numero(e, e.critico ? "critico" : "");
    if (e.tipo === "dano") { numero(e, "dano"); $("clarao").classList.remove("on"); void $("clarao").offsetWidth; $("clarao").classList.add("on"); }
    if (e.tipo === "onda") aviso(`Onda ${e.onda + 1}`);
    if (e.tipo === "nivel") aviso(`Nível ${e.nivel}`);
  }
  jogo.eventos.length = 0;
}

let fpsT = 0, fpsN = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const bruto = agora - ultimo, dt = Math.min(.1, bruto / 1000);
  ultimo = agora;
  if (modo === "jogo") {
    quadros.push(bruto);
    fpsT += bruto; fpsN++;
    if (fpsT > 500) { escreve("fps", `${Math.round(fpsN * 1000 / fpsT)} FPS`); fpsT = fpsN = 0; }
    sobra += dt;
    while (sobra >= R.passo && !jogo.fim) { avanca(jogo, controles.le()); sobra -= R.passo; }
    eventos();
    cena.atualiza(jogo, Math.min(1, sobra / R.passo), dt);
    painel(dt);
    cena.desenha();
    if (jogo.fim) acaba();
  } else if (modo === "menu") {
    cena.atualiza(jogo, 1, dt);
    cena.desenha();
  } else if (modo === "galeria") {
    menuT += dt;
    if (!arrasta) giro += dt * .5;
    cena.galeria(giro, menuT);
  }
}

// ---- galeria
const nomes = Object.keys(FICHAS);
let arrasta = null;
function mostra(i) {
  indice = (i + nomes.length) % nomes.length;
  const nome = nomes[indice], { tri, altura } = cena.expoe(nome);
  giro = .5;
  $("peca-nome").textContent = FICHAS[nome][0];
  $("peca-texto").textContent = FICHAS[nome][1];
  $("peca-dados").textContent = `${altura.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} m de altura, ${tri.toLocaleString("pt-BR")} triângulos. Modelo ${indice + 1} de ${nomes.length}.`;
}
$("palco").addEventListener("pointerdown", (e) => { arrasta = e.clientX; $("palco").setPointerCapture(e.pointerId); });
$("palco").addEventListener("pointermove", (e) => { if (arrasta !== null) { giro += (e.clientX - arrasta) * .012; arrasta = e.clientX; } });
for (const t of ["pointerup", "pointercancel"]) $("palco").addEventListener(t, () => { arrasta = null; });

// ---- botões
$("iniciar").onclick = () => inicia();
$("teste").onclick = () => inicia(true);
$("ver-modelos").onclick = () => { mostra(indice); vai("galeria"); };
$("anterior").onclick = () => mostra(indice - 1);
$("seguinte").onclick = () => mostra(indice + 1);
$("pausar").onclick = pausa;
$("continuar").onclick = () => { audio.acorda(); vai("jogo"); };
$("de-novo").onclick = () => inicia(jogo.carga);
document.querySelectorAll("[data-menu]").forEach((b) => { b.onclick = menu; });
document.querySelectorAll("[name=preset]").forEach((r) => {
  r.checked = r.value === pref.preset;
  r.onchange = () => { pref.preset = r.value; salva(); menu(); };
});
for (const op of ["som", "tremor"]) {
  $(op).checked = pref[op];
  $(op).onchange = () => { pref[op] = $(op).checked; salva(); aplica(); };
}
function aplica() { audio.liga(pref.som); cena.tremor(pref.tremor && !matchMedia("(prefers-reduced-motion: reduce)").matches); }

addEventListener("blur", pausa);
document.addEventListener("visibilitychange", () => { if (document.hidden) pausa(); });
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  if (e.code === "Escape" || e.code === "KeyP") { if (modo === "jogo") pausa(); else if (modo === "pausa" && !e.repeat) $("continuar").click(); }
  if (modo === "galeria" && e.code === "ArrowLeft") mostra(indice - 1);
  if (modo === "galeria" && e.code === "ArrowRight") mostra(indice + 1);
});

try {
  const modelos = await carrega((p) => { $("carga-barra").style.transform = `scaleX(${p})`; });
  cena = criaCena($("tela"), modelos);
  new ResizeObserver(() => cena.ajusta()).observe($("tela"));
  aplica();
  menu();
  requestAnimationFrame((t) => { ultimo = t; quadro(t); });
  window.noite = { get jogo() { return jogo; }, get modo() { return modo; }, info: () => cena.info() }; // para os testes
} catch (e) {
  console.error(e);
  $("carga-texto").textContent = "Não consegui abrir a cena 3D. Verifique se o WebGL está ativo neste navegador e recarregue a página.";
}
