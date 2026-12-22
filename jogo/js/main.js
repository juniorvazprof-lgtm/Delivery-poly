import { EVOLUCOES, PASSIVAS, PODERES, REGRAS as R } from "./config.js";
import { CHEFES, TIPOS } from "./inimigos.js";
import { avanca, criaJogo, escolhe, podeSortear, sinergiasAtivas, sinosDaNoite, sorteiaDeNovo } from "./sim.js";
import { criaControles } from "./controles.js";
import { carrega } from "./modelos.js";
import { criaCena } from "./cena.js";
import * as audio from "./audio.js";

const $ = (id) => document.getElementById(id);
const GUARDA = "noite-dos-presentes.a";
const pref = { som: true, tremor: true, preset: "ajustado", recorde: 0, chefe: "sorteio", venceu: false, ultimoChefe: "" };
try { Object.assign(pref, JSON.parse(localStorage.getItem(GUARDA) || "{}")); } catch { /* sem armazenamento */ }
const salva = () => { try { localStorage.setItem(GUARDA, JSON.stringify(pref)); } catch { /* idem */ } };

const FICHAS = {
  noel: ["Papai Noel", "Herói. Pernas, tronco, braços e elástico são peças separadas."],
  carvoeiro: ["Carvoeiro", "A massa da horda. Persegue em linha reta."],
  biscoito: ["Biscoito Furioso", "Entra na onda 2. Inclina o corpo e dispara em linha reta. Mude de direção quando ele acelerar."],
  maldito: ["Presente Maldito", "Entra na onda 3. Muda de lugar aos pulinhos, finge ser enfeite e morde quem chega perto."],
  artilheiro: ["Artilheiro de Neve", "Entra na onda 4. Para, mira e atira. Ande de lado enquanto ele mira."],
  rato: ["Rato de Corda", "Entra na onda 5. Abaixa a lança e desliza pela faixa marcada. Ataque durante a freada."],
  guardiao: ["Guardião da Pinha", "Entra na onda 6. O escudo barra bolas pela frente e protege quem vem atrás. Dê a volta."],
  corvo: ["Corvo Mecânico", "Entra na onda 7. Solta uma bola explosiva no círculo marcado."],
  quebra_nozes: ["Quebra-nozes", "Elite. Entra na onda 4. Ergue o martelo por 0,9 s e golpeia o círculo marcado. Ataque enquanto ele descansa."],
  golem: ["Golem dos Sinos", "Elite. Entra na onda 5. Bate no chão e solta um anel que empurra. Atravesse o anel com a esquiva."],
  feiticeira: ["Feiticeira Glacial", "Elite. Entra na onda 6. As manchas azuis viram gelo e deixam Noel lento. Derrotá-la desfaz o gelo."],
  bode_yule: ["Bode de Yule", "Elite. Entra na onda 7. Corre três vezes seguidas e vira o corpo antes de cada corrida."],
  cervo: ["Cervo Sombrio", "Chefe. Cruza a praça na onda 6 e volta para o duelo na 8. Abaixo da metade da vida, investe duas vezes seguidas."],
  corrompido: ["Pinheiro Corrompido", "Chefe. Abre fissuras que prendem Noel e sacode enfeites explosivos. A esquiva rompe as raízes."],
  rei: ["Rei do Inverno", "Chefe. Acende os faróis e atravessa a praça. A lâmina também atropela a horda."],
  krampus: ["Krampus", "Chefe. Varre a área com o sino na corrente e tira Carvoeiros do cesto."],
  elfo: ["Elfo", "Ajudante da oficina. Entra em jogo na etapa D."],
  casa: ["Casa", "Borda da praça."], serraria: ["Serraria", "Borda da praça."], capela: ["Capela", "Borda da praça."],
  arvore: ["Árvore da oficina", "Vai receber as melhorias na etapa D."], pinheiro: ["Pinheiro", "Repetido na mata em volta da praça."],
  lampiao: ["Lampião", "Marca os quatro portões, com guirlanda e laço."], poste: ["Poste de luzes", "Segura o cordão que delimita a arena."],
  bengala: ["Bengala gigante", "Enfeite."], pilha: ["Pilha de presentes", "Enfeite. Fica sempre fora da arena."], fogueira: ["Fogueira", "Enfeite."], estrelao: ["Estrela iluminada", "Enfeite."], sinos: ["Arco de sinos", "Enfeite."], boneco: ["Boneco de neve", "Enfeite."],
  treno: ["Trenó", "Fica na praça e parte quando o Cervo cai."], bancada: ["Bancada", "Posto de trabalho dos elfos."],
  presente: ["Presente", "Enfeite, só fora da arena. Dentro dela, desconfie."],
  geada: ["Geada", "A bola congela o alvo."], estilhacos: ["Estilhaços", "A bola solta cacos ao quebrar."], eco: ["Eco", "Repete o tiro 1 s depois."],
  mola: ["Mola", "Dá saltos extras à bola."], pavio: ["Pavio curto", "Encurta a espera entre tiros."], ima: ["Ímã", "Puxa cristais de mais longe."],
  guia: ["Estrela-guia", "Gira em volta de Noel e fere quem toca."], gancho: ["Bengala doce", "Vai, vira e volta para a mão de Noel."],
  gelo: ["Bloco de gelo", "Envolve os inimigos congelados."],
  bola: ["Bola natalina", "Munição do estilingue."], cristal: ["Cristal", "Vale 1 de experiência."],
};

let cena, jogo, modo = "carga", ultimo = 0, sobra = 0, quadros = [], indice = 0, giro = .5, menuT = 0, ritmo = 1, abertaEm = 0;
const controles = criaControles($("toque"), $("analogico"), $("pino"), $("esquiva"));
const tempo = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

function vai(novo) {
  modo = novo;
  document.body.dataset.modo = novo;
  controles.zera();
  sobra = 0;
}

/** Até a primeira vitória, o sorteio traz o Cervo. Depois, qualquer chefe menos o último. */
function chefeDaNoite() {
  if (pref.preset === "gdd") return "cervo";
  if (CHEFES.includes(pref.chefe)) return pref.chefe;
  if (!pref.venceu) return "cervo";
  const v = CHEFES.filter((c) => c !== pref.ultimoChefe);
  return v[Math.floor(Math.random() * v.length)];
}
function inicia(carga = false) {
  audio.acorda();
  jogo = criaJogo({ preset: pref.preset, carga, chefe: chefeDaNoite() });
  cena.comeca(jogo.cfg);
  quadros = [];
  ritmo = 1;
  for (const n of numeros) n.className = "";
  controles.mexeu = false;
  $("dica").hidden = false;
  vai("jogo");
  aviso(carga ? `${jogo.cfg.teto} inimigos por 1 minuto` : "Onda 1");
  $("toque").focus?.();
}
function pausa() {
  if (modo !== "jogo") return;
  vai("pausa");
  audio.suspende();
  $("pausa-tempo").textContent = `Onda ${jogo.onda + 1}, ${tempo(jogo.t)}`;
  $("pausa-poderes").innerHTML = resumo(true);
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
  if (!jogo.carga && jogo.chefe) pref.ultimoChefe = jogo.tipoChefe;
  if (venceu && !jogo.carga) pref.venceu = true;
  if (!jogo.carga) { pref.recorde = Math.max(pref.recorde, jogo.t); salva(); }
  $("fim-titulo").textContent = jogo.carga ? "Teste concluído" : venceu ? "A estrela voltou a brilhar" : "Noel caiu";
  $("fim-texto").textContent = jogo.carga ? `Resultado com ${jogo.cfg.teto} inimigos em cena o tempo todo.`
    : venceu ? `O ${TIPOS[jogo.tipoChefe].nome} caiu e o trenó partiu com os presentes.`
      : jogo.causa === "carvoeiro" || !jogo.causa ? `Os Carvoeiros alcançaram Noel na onda ${jogo.onda + 1}.`
        : `${TIPOS[jogo.causa].nome} derrubou Noel na onda ${jogo.onda + 1}. ${TIPOS[jogo.causa].dica}.`;
  const ord = [...quadros].sort((a, b) => a - b), media = 1000 / (ord.reduce((a, b) => a + b, 0) / (ord.length || 1));
  const bons = Math.round(ord.filter((q) => q <= 34).length / (ord.length || 1) * 1000) / 10;
  const linhas = [["Tempo", tempo(jogo.t)], ["Abates", jogo.abates], ["Nível", jogo.noel.nivel], ["Sinos da noite", sinosDaNoite(jogo)],
    ["Média de FPS", Math.round(media)], ["Quadros a 30 FPS ou mais", `${bons.toLocaleString("pt-BR")}%`]];
  $("fim-dados").replaceChildren(...linhas.flatMap(([a, b]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = a; dd.textContent = b;
    return [dt, dd];
  }));
  $("fim-poderes").innerHTML = resumo();
  vai("fim");
  $("de-novo").focus();
}

// ---- escolha de poderes
const usados = () => Object.keys(PODERES).filter((p) => jogo.poderes[p]);
const vestidas = () => Object.keys(PASSIVAS).filter((p) => jogo.passivas[p]);
const ficha = (id) => PODERES[id] || PASSIVAS[id];
/** pendentes: a pausa também diz o que falta para evoluir. */
const resumo = (pendentes = false) => {
  const s = sinergiasAtivas(jogo);
  const evo = usados().filter((p) => jogo.cfg.premios && (jogo.evol[p] || pendentes)).map((p) => jogo.evol[p] ? `<li><b class="ouro">${EVOLUCOES[p].nome}</b> ${EVOLUCOES[p].texto}</li>` : `<li class="falta">${PODERES[p].nome} evolui com ${PASSIVAS[EVOLUCOES[p].passiva].nome}${jogo.poderes[p] < R.graus ? " no grau 3" : ""}</li>`);
  return `<div class="linha">${usados().map(selo).join("")}</div><div class="linha">${vestidas().map(selo).join("")}</div>${s.length ? `<ul class="pares">${s.map(([, , texto, nome]) => `<li><b>${nome}</b> ${texto}</li>`).join("")}</ul>` : ""}${evo.length ? `<ul class="pares">${evo.join("")}</ul>` : ""}`;
};
const pontos = (g) => `<span class="graus">${[1, 2, 3].map((i) => `<i${i <= g ? ' class="on"' : ""}></i>`).join("")}</span>`;
const grau = (p) => jogo.poderes[p] || jogo.passivas[p] || 0;
const nomeDe = (p) => (jogo.evol[p] ? EVOLUCOES[p].nome : ficha(p).nome);
const selo = (p) => `<span class="selo${p in PASSIVAS ? " passiva" : ""}${jogo.evol[p] ? " evoluido" : ""}" title="${nomeDe(p)}"><img src="icones/${p}.png" alt="${nomeDe(p)}, grau ${grau(p)}">${pontos(grau(p))}</span>`;
const RESERVA = {
  cura: ["Leite com biscoitos", "Recupera um coração", '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z"/></svg>'],
  sinos: ["Punhado de sinos", `Ganha ${R.sinosReserva} sinos`, '<svg viewBox="0 0 24 24"><path d="M12 2a2 2 0 0 1 2 2c3 1 4 3.500 4 7v4l2 3H4l2-3v-4c0-3.500 1-6 4-7a2 2 0 0 1 2-2zM9.500 19h5a2.500 2.500 0 0 1-5 0z"/></svg>'],
};
/** Uma linha que ensina a combinação de evolução antes de ela estar pronta. */
function dicaEvolucao(o) {
  if (!jogo.cfg.premios) return "";
  if (!o.passiva) return `<i class="evo">Evolui com ${PASSIVAS[EVOLUCOES[o.id].passiva].nome}</i>`;
  const meus = usados().filter((p) => !jogo.evol[p] && EVOLUCOES[p].passiva === o.id);
  return meus.length ? `<i class="evo">Evolui ${meus.map((p) => PODERES[p].nome).join(" e ")}</i>` : "";
}
function carta(o) {
  const p = ficha(o.id);
  if (!p) { const [nome, texto, svg] = RESERVA[o.id]; return `<button class="carta"><span class="fig ${o.id}">${svg}</span><span><b>${nome}</b><small>${texto}</small></span></button>`; }
  if (o.evolucao) {
    const e = EVOLUCOES[o.id];
    return `<button class="carta evolucao"><span class="fig"><img src="icones/${o.id}.png" alt=""></span><span><u>Evolução de ${p.nome}</u><b>${e.nome}</b><small>${e.texto}</small></span></button>`;
  }
  const s = o.sinergia;
  return `<button class="carta${s ? " par-bom" : ""}${o.passiva ? " passiva" : ""}"><span class="fig"><img src="icones/${o.id}.png" alt=""></span><span>${o.passiva ? "<u>Passiva</u>" : ""}<b>${p.nome}</b>${pontos(o.grau)}
    <small>${p.texto(p.valores[o.grau - 1], jogo.cfg).replace(/(\d) (s|m)\b/g, "$1\u00a0$2")}</small>${s ? `<em>${s.nome}, com ${PODERES[s.com].nome}: ${s.texto}</em>` : ""}${dicaEvolucao(o)}</span></button>`;
}
function abreCartas() {
  const premio = jogo.escolha[0].premio;
  $("escolha-titulo").textContent = premio ? "Presente dos elfos" : "Escolha um reforço";
  $("escolha-nivel").textContent = !premio ? `Nível ${jogo.noel.nivel}` : jogo.escolha[0].evolucao ? "Um poder evoluiu. Toque para pegar" : "Uma melhoria de graça. Toque para pegar";
  $("sortear").hidden = !!premio;
  $("cartas").innerHTML = jogo.escolha.map(carta).join("");
  [...$("cartas").children].forEach((b, i) => { b.onclick = () => pega(i); });
  $("sortear").disabled = !podeSortear(jogo);
  $("restam").textContent = `${jogo.sorteios}/${R.sorteios}`;
  abertaEm = performance.now();
  if (modo !== "escolha") vai("escolha");
}
function pega(i) {
  if (modo !== "escolha" || performance.now() - abertaEm < 300) return; // evita toque sem querer
  if (!escolhe(jogo, i)) return;
  eventos();
  if (jogo.escolha) return abreCartas();
  ritmo = .2; // volta em câmera lenta para o polegar achar o analógico
  vai("jogo");
}
$("sortear").onclick = () => { if (sorteiaDeNovo(jogo)) abreCartas(); };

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
/** Cada coração vale 20 de vida e esvazia aos poucos. Enquanto Noel estiver de pé, sobra uma ponta visível. */
const CORACAO = 20;
function coracoes(n) {
  const chave = n.vida + "/" + n.vidaMax;
  if (antes.vida === chave) return;
  antes.vida = chave;
  const total = Math.ceil(n.vidaMax / CORACAO);
  $("vida").innerHTML = Array.from({ length: total }, (_, i) => {
    const f = Math.max(0, Math.min(1, n.vida / CORACAO - i));
    return `<i style="--f:${f > 0 ? Math.round(18 + f * 82) : 0}%"></i>`;
  }).join("");
  $("vida").setAttribute("aria-label", `Vida: ${String(Math.round(n.vida / CORACAO * 10) / 10).replace(".", ",")} de ${total} corações`);
}
function painel(dt) {
  const n = jogo.noel;
  coracoes(n);
  escreve("tempo", tempo(jogo.t));
  escreve("nivel", `Nv. ${n.nivel}`);
  escreve("onda", jogo.carga ? "Teste" : `Onda ${jogo.onda + 1}/${R.totalOndas}`);
  $("barra-xp").style.transform = `scaleX(${Math.min(1, n.xp / jogo.cfg.custoNivel(n.nivel))})`;
  $("esquiva").style.setProperty("--r", 1 - n.recarga / (n.recargaMax || R.esquivaRecarga));
  $("esquiva").classList.toggle("pronta", n.recarga <= 0);
  if ((avisoT -= dt) <= 0) $("aviso").classList.remove("on");
  const chave = Object.values(jogo.poderes).join("") + Object.values(jogo.passivas).join("") + Object.keys(jogo.evol).join() + jogo.cfg.maxPoderes;
  if (antes.poderes !== chave) {
    antes.poderes = chave;
    const u = usados(), vagas = Math.max(0, jogo.cfg.maxPoderes - u.length);
    $("poderes").style.setProperty("--n", u.length + vagas);
    $("poderes").innerHTML = u.map(selo).join("") + '<span class="selo"></span>'.repeat(vagas);
    $("passivas").innerHTML = vestidas().map(selo).join("");
  }
  if (controles.mexeu) $("dica").hidden = true;
  const c = jogo.chefe;
  $("chefe").hidden = !c || c.vida <= 0;
  if (!$("chefe").hidden) {
    $("barra-chefe").style.transform = `scaleX(${Math.max(0, c.vida / c.vidaMax)})`;
    // Fora da tela, uma seta na borda mostra de que lado ele está.
    const [x, y] = cena.naTela(c.x, 1, c.z), L = $("tela").clientWidth, A = $("tela").clientHeight, fora = x < 0 || x > L || y < 60 || y > A;
    $("rumo-chefe").hidden = !fora;
    if (fora) {
      aponta("rumo-chefe", x, y, L, A);
    }
  } else $("rumo-chefe").hidden = true;
  // Presente fora da tela também ganha uma seta, para valer a corrida até ele.
  const perto = jogo.premios.reduce((m, p) => (!m || (p.x - n.x) ** 2 + (p.z - n.z) ** 2 < (m.x - n.x) ** 2 + (m.z - n.z) ** 2 ? p : m), null);
  if (perto) {
    const [x, y] = cena.naTela(perto.x, .5, perto.z), L = $("tela").clientWidth, A = $("tela").clientHeight;
    $("rumo-premio").hidden = !(x < 0 || x > L || y < 60 || y > A);
    aponta("rumo-premio", x, y, L, A);
  } else $("rumo-premio").hidden = true;
}
/** Seta presa à borda, virada para um ponto fora da tela. */
function aponta(id, x, y, L, A) {
  const my = Math.min(150, A * .2), px = Math.max(26, Math.min(L - 26, x)), py = Math.max(my, Math.min(A - my, y));
  $(id).style.transform = `translate(${px}px,${py}px) rotate(${Math.atan2(y - py, x - px)}rad)`;
}
function eventos() {
  for (const e of jogo.eventos) {
    cena.reage(e); audio.toca(e);
    if (e.tipo === "impacto") numero(e, e.critico ? "critico" : e.caco ? "caco" : e.eco ? "eco" : "");
    if (e.tipo === "dano") { numero(e, "dano"); $("clarao").classList.remove("on"); void $("clarao").offsetWidth; $("clarao").classList.add("on"); }
    if (e.tipo === "onda") aviso(`Onda ${e.onda + 1}`);
    if (e.tipo === "sinos") aviso(`+${e.valor} sinos`);
  }
  jogo.eventos.length = 0;
}

let fpsT = 0, fpsN = 0, finalT = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const bruto = agora - ultimo, dt = Math.min(.1, bruto / 1000);
  ultimo = agora;
  if (modo === "jogo") {
    quadros.push(bruto);
    fpsT += bruto; fpsN++;
    if (fpsT > 500) { escreve("fps", `${Math.round(fpsN * 1000 / fpsT)} FPS`); fpsT = fpsN = 0; }
    ritmo = Math.min(1, ritmo + dt * 1.2);
    sobra += dt * ritmo;
    while (sobra >= R.passo && !jogo.fim && !jogo.escolha) { avanca(jogo, controles.le()); sobra -= R.passo; }
    eventos();
    cena.atualiza(jogo, Math.min(1, sobra / R.passo), dt);
    painel(dt);
    cena.desenha();
    if (jogo.fim === "vitoria" && !jogo.carga) { finalT = 0; vai("final"); }
    else if (jogo.fim) acaba();
    else if (jogo.escolha) abreCartas();
  } else if (modo === "final") { // o trenó parte antes do resultado
    finalT += dt;
    cena.partida(Math.min(1, finalT / 3), dt);
    cena.atualiza(jogo, 1, dt);
    cena.desenha();
    if (finalT >= 3) acaba();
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
$("chefe-noite").value = pref.chefe;
$("chefe-noite").onchange = () => { pref.chefe = $("chefe-noite").value; salva(); };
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
  if (modo === "escolha" && !e.repeat) {
    if (/^(Digit|Numpad)[123]$/.test(e.code)) pega(e.code.at(-1) - 1);
    if (e.code === "KeyR") $("sortear").click();
  }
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
