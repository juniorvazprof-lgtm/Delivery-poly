// Monta o GDD em PDF. Os números vêm do código do jogo: rode de novo depois de mudar o equilíbrio.
// node docs/gdd.mjs  (precisa do Playwright com Chromium)
import { writeFileSync, unlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { PASSIVAS, PODERES, PORTOES, PRESETS, REGRAS as R, SINERGIAS } from "../jogo/js/config.js";
import { ATAQUES as A, TIPOS as T } from "../jogo/js/inimigos.js";
import { ARSENAL as Z } from "../jogo/js/arsenal.js";

const C = PRESETS.ajustado, DATA = "21 DEZ 2026", VERSAO = "2.0";
const n = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
const pct = (v) => `${Math.round(v * 100)}%`;
const mil = (v) => v.toLocaleString("pt-BR");
const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const cara = (id, t = 62) => `<img class="cara" style="width:${t}px;height:${t}px" src="retratos/${id}.png" alt="">`;
const icone = (id, t = 46) => `<img class="cara" style="width:${t}px;height:${t}px" src="../jogo/icones/${id}.png" alt="">`;
const tela = (id, leg) => `<figure class="tela"><img src="telas/${id}.jpg" alt="${leg}"><figcaption>${leg}</figcaption></figure>`;
const tabela = (cab, linhas, classe = "") => `<table class="${classe}"><tr>${cab.map((c) => `<th>${c}</th>`).join("")}</tr>${linhas.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const nota = (titulo, texto) => `<aside><b>${titulo}</b> ${texto}</aside>`;
const ficha = (id) => `<b>${T[id].nome}</b><br><small>${T[id].vida} PV, ${n(T[id].vel)} m/s<br>contato ${T[id].contato}, até ${T[id].teto} em cena</small>`;
const paginas = [];
const pagina = (secao, titulo, lide, corpo) => paginas.push([secao, `<h1>${titulo}</h1><article>${lide}</article>${corpo}`]);

// ---------------------------------------------------------------- capa
paginas.push(["PROJETO DE JOGO", `<h1>Noite dos Presentes</h1><article>Um roguelite de Natal para jogar com os polegares. Sobreviva a sete ondas, monte uma combinação de enfeites mágicos e vença o chefe da noite.</article>
<div class="palco">${[["krampus", 218, 0, 0], ["corrompido", 226, 150, -6], ["rei", 224, 330, -2], ["cervo", 214, 480, 0], ["carvoeiro", 118, 44, 178], ["biscoito", 116, 150, 186], ["noel", 210, 246, 150], ["guardiao", 124, 442, 182], ["feiticeira", 128, 552, 168]].map(([id, t, x, y]) => `<img src="retratos/${id}.png" alt="" style="width:${t}px;left:${x}px;top:${y + 10}px">`).join("")}</div>
<h2>A última entrega</h2><p>Na véspera de Natal, as criaturas do inverno apagaram a estrela que guia o trenó. Noel defende a praça da vila com um estilingue e transforma enfeites em munição. Cada noite termina no duelo com um de quatro chefes.</p>
<p>Web mobile &nbsp;/&nbsp; Retrato &nbsp;/&nbsp; Um jogador &nbsp;/&nbsp; Português do Brasil</p><small style="color:#e3cee1">Substitui a versão 1.0. Imagens e números vêm do protótipo jogável, exceto a oficina (página 13), ainda planejada.</small>`]);

pagina("EXPERIÊNCIA", "Como se joga uma noite", "O jogador escolhe por onde correr. O estilingue escolhe o alvo. A noite é uma disputa por espaço: abrir caminho, recolher cristais e sair das áreas marcadas.",
`<div class="duas"><div><h2>Primeiros segundos</h2><p>Noel começa no centro da praça. A horda entra pelo norte e fecha um cerco. O tiro inicial acerta <b>um alvo por vez</b>: atingir grupos depende dos poderes.</p>
<h2>Escolhas</h2><p>Cristais dão experiência. A cada nível surgem três cartas, entre poderes e passivas. O jogador leva no máximo ${C.maxPoderes} poderes e ${C.maxPassivas} passivas, então cada noite pede uma combinação diferente.</p>
<h2>Pressão crescente</h2><p>Da onda 2 à 7, cada onda estreia um tipo de inimigo. Elites aparecem a partir da onda 4. Aos ${relogio(R.sinoCervo)}, o chefe da noite mostra uma amostra do seu golpe.</p>
<h2>Fim da partida</h2><p>O chefe entra aos ${relogio(7 * R.duracaoOnda)}. Ao vencê-lo, Noel parte no trenó. Na derrota, a tela final mostra quem o derrubou e uma dica para evitar aquele golpe.</p></div>${tela("onda7", "Onda 7 no protótipo")}</div>
<h2>O que mudou desde a versão 1.0</h2>${tabela(["Tema", "Versão 1.0", "Versão 2.0"], [
["Tiro inicial", "Dois ricochetes de série", "Um alvo; os saltos vêm da Mola"],
["Horda", "Até 60 criaturas", `Até ${C.teto}, com mínimo garantido por onda`],
["Limite da praça", "Cerca de madeira", "Cordão de luzes de Natal"],
["Inimigos", "Carvoeiro, Quebra-nozes e Cervo", "7 comuns, 4 elites e 4 chefes"],
["Evolução na noite", "6 poderes", `${Object.keys(PODERES).length} poderes, ${Object.keys(PASSIVAS).length} passivas e ${SINERGIAS.length} sinergias`]], "curta")}`);

pagina("COMBATE", "Movimento, mira e impacto", "A arena precisa continuar legível com o polegar sobre a tela. Todo ataque de área é avisado e deixa um caminho de saída.",
tabela(["Ação", "Regra", "Resposta visível"], [
["Correr", `Arrastar na metade esquerda. ${n(C.velNoel)} m/s, contra ${n(C.velCarvoeiro)} m/s do Carvoeiro.`, "Analógico flutuante onde o polegar toca."],
["Atirar", `Automático, a cada ${n(R.intervaloTiro)} s, no alvo mais próximo em até ${R.alcance} m. O chefe tem prioridade a até ${R.miraChefe} m.`, `Noel vira o tronco e lança a bola a ${R.velBola} m/s.`],
["Esquivar", `Botão direito. Avança ${R.esquivaDist} m em ${n(R.esquivaTempo)} s e recarrega em ${R.esquivaRecarga} s. Atravessa criaturas, evita dano e rompe raízes.`, "Rastro branco e anel de recarga no botão."],
["Recolher", `Cristais a até ${n(R.raioColeta)} m vêm sozinhos.`, "Brilho verde na neve e nota aguda na coleta."],
["Pausar", "Botão superior ou perda de foco. Mostra poderes, passivas e sinergias ativas.", "Tudo para, inclusive o áudio."]]) +
`<div class="duas"><div><h2>Dano</h2><p>O tiro causa ${R.dano}. Críticos têm ${pct(R.critico)} de chance e dobram o valor. Com Mola, cada salto preserva ${pct(C.retencao)} do dano: ${[0, 1, 2, 3].map((k) => Math.round(R.dano * C.retencao ** k)).join(", ")}.</p>
<h2>Vida e proteção</h2><p>Noel tem ${R.vida} PV. Após sofrer dano, fica protegido por ${n(R.protecao)} s. Se dois golpes chegam juntos, só o maior conta.</p>
<h2>Interface</h2><p>No topo: vida, tempo, nível, experiência e onda. Na base: poderes, passivas acima deles e a esquiva. A barra do chefe surge só no duelo, com uma seta quando ele sai da tela.</p></div>${tela("arsenal", "Estrelas, bengalas, brasas e Par de bolas em ação")}</div>` +
nota("Regra de justiça.", `A direção do golpe é fixada no início do aviso. No máximo ${A.tetoAvisos} avisos comuns ficam ativos ao mesmo tempo. Nenhuma criatura nasce a menos de ${R.distSegura} m de Noel; a exceção é o cerco de Krampus quando Noel está encostado na borda.`));

pagina("ARENA", "Uma praça cercada de luz", `A área útil tem ${R.meiaLargura * 2} × ${R.meiaAltura * 2} m. O limite é um cordão de luzes de Natal: Noel não passa, mas as criaturas entram por quatro portões.`,
`<div class="duas">${tela("borda", "Canto da arena, com o cordão que pisca")}<div><h2>O limite</h2><p>Postes baixos sustentam lâmpadas de cinco cores que piscam em sequência. A luz colorida se espalha pela neve e avisa que a borda está perto antes de Noel encostar.</p>
<h2>Os portões</h2><p>Há ${Object.keys(PORTOES).length} entradas, uma no centro de cada lado. A onda define quais se abrem. Parte da horda também surge em cerco, fora da área segura em volta de Noel.</p>
<h2>Fora do cordão</h2><p>Casas com janelas âmbar, pinheiros enfeitados, bonecos de neve, bengalas gigantes, pilhas de presentes, fogueiras e o trenó. São cenário: não bloqueiam tiros nem passagem dentro da praça.</p>
<h2>Câmera</h2><p>Ortográfica e inclinada, com ${n(C.larguraVisivel)} m de largura visível em retrato. Segue Noel com suavidade e treme de leve nos golpes pesados. O tremor pode ser desligado.</p></div></div>` +
nota("Contraste.", "A neve é lilás e azul. Avisos inimigos são vermelhos, e o gelo da Feiticeira, azul-claro; efeitos de Noel usam verde, dourado e ciano. A cor separa o que ajuda do que fere."));

const comum = { carvoeiro: "Persegue em linha reta. Sozinho é fraco; em grupo, fecha as saídas.",
  biscoito: `Pisca por ${n(A.biscoito.preparo)} s e dispara a ${n(A.biscoito.vel)} m/s, sem corrigir o rumo.`,
  maldito: `Disfarça-se de caixa e pula pela praça. Perto de Noel, treme e morde num raio de ${n(A.maldito.raio)} m: ${A.maldito.dano} de dano.`,
  artilheiro: `Para a ${A.artilheiro.distancia} m, mira por ${n(A.artilheiro.preparo)} s e lança uma bola de neve: ${A.artilheiro.dano} de dano.`,
  rato: `Marca uma faixa de ${A.rato.comp} m e investe a ${A.rato.vel} m/s: ${A.rato.dano} de dano. Fica exposto na freada.`,
  guardiao: "O escudo bloqueia tiros pela frente. Vira devagar, então dar a volta resolve.",
  corvo: `Voa sobre a horda e solta um enfeite explosivo: círculo de ${n(A.corvo.raio)} m, ${A.corvo.dano} de dano.` };
pagina("ELENCO", "A horda comum", "Sete silhuetas e um comportamento para cada uma. O Carvoeiro foi redesenhado em vinho, com cachecol verde e brasa no peito, para combinar com o resto do elenco.",
tabela(["", "Atributos", "Comportamento", "Como responder"], Object.entries(comum).map(([id, t]) => [cara(id, 78),
  id === "carvoeiro" ? `<b>Carvoeiro</b><br><small>${C.vidas[0]} a ${C.vidas.at(-1)} PV, ${n(C.velCarvoeiro)} m/s<br>contato ${C.danoContato}, a massa da horda</small>` : ficha(id), t, T[id].dica ? T[id].dica + "." : "Corra em curva para juntar o grupo e acertar vários de uma vez."]), "elenco") +
`<div class="heroi">${cara("noel", 104)}<p><b>Papai Noel.</b> O herói. ${R.vida} PV, 1,6 m de altura. Pernas, tronco e estilingue se movem separados, para correr num sentido e atirar em outro.</p>${cara("elfo", 104)}<p><b>Elfo.</b> Auxiliar da oficina (página 13). Não luta. O modelo já existe na galeria do protótipo.</p></div>`);

pagina("ELENCO", "Elites", "Entram uma ou duas por vez, a partir da onda 4. São maiores, resistem mais e cada um controla o espaço de um jeito.",
tabela(["", "Atributos", "Golpe", "Como responder"], [
["quebra_nozes", `Ergue o martelo por ${n(A.quebra_nozes.preparo)} s e golpeia um círculo de ${n(A.quebra_nozes.raio)} m: ${C.tanque.golpe} de dano. Descansa ${A.quebra_nozes.descanso} s.`],
["golem", `Bate no chão e solta um anel que cresce até ${A.golem.raio} m: ${A.golem.dano} de dano e empurrão.`],
["feiticeira", `Mantém distância e conjura manchas de gelo de ${n(A.feiticeira.raio)} m por ${A.feiticeira.dura} s. Dentro delas, Noel anda a ${pct(A.feiticeira.lentidao)} da velocidade.`],
["bode_yule", `Investe ${A.bode_yule.serie} vezes seguidas, a ${A.bode_yule.vel} m/s, e marca cada faixa antes: ${A.bode_yule.dano} de dano.`]].map(([id, t]) => [cara(id, 112), ficha(id), t, T[id].dica + "."]), "elenco") +
`<h2>Papel de cada elite</h2>${tabela(["Elite", "O que pede do jogador", "Poderes que ajudam"], [
["Quebra-nozes", "Sair do corpo a corpo na hora certa", "Mola e Estilhaços, pela horda em volta"],
["Golem dos Sinos", "Guardar a esquiva para o anel", "Eco e Bengala doce, enquanto ele descansa"],
["Feiticeira Glacial", "Mudar de região e ir até ela", "Pisca-pisca, que alcança a retaguarda"],
["Bode de Yule", "Andar de lado três vezes seguidas", "Estrela-guia, que fere quando ele passa"]], "curta")}` +
nota("Impacto do gelo.", `A Geada congela criaturas comuns e elites. Depois de descongelar, elas resistem por ${n(C.imunidadeGelo)} s. Chefes nunca congelam: ficam ${pct(1 - A.cervo.lento)} mais lentos.`));

pagina("CHEFES", "Cervo Sombrio e Pinheiro Corrompido", `Todos os chefes têm ${mil(C.chefe.vida)} PV. Até a primeira vitória, o duelo é com o Cervo. Depois, o jogo sorteia um chefe diferente do anterior; o menu também permite escolher.`,
`<div class="chefe">${cara("cervo", 190)}<div><h2>Cervo Sombrio</h2><p>Baixa os galhos por ${n(A.cervo.preparo)} s e investe por uma faixa de ${A.cervo.larg} × ${A.cervo.comp} m: <b>${A.cervo.dano} de dano</b>. Para por ${A.cervo.parado} s depois da corrida.</p><p><b>Abaixo de 50%:</b> duas investidas seguidas, cada uma com aviso próprio.</p><p><b>Resposta:</b> ${T.cervo.dica.toLowerCase()}.</p><p><b>Amostra na onda 6:</b> cruza a praça uma vez, invulnerável.</p></div>${tela("chefe", "Investida")}</div>
<div class="chefe">${cara("corrompido", 190)}<div><h2>Pinheiro Corrompido</h2><p>Abre três fissuras em leque por ${n(A.corrompido.preparo)} s. Raízes causam ${A.corrompido.dano} e <b>prendem Noel por ${A.corrompido.prende} s</b>. Logo depois, sacode ${A.corrompido.enfeites + 1} enfeites explosivos: ${A.corrompido.danoEnfeite} de dano cada, com pavio de ${n(A.corrompido.pavio)} s.</p><p><b>Abaixo de 50%:</b> repete a sequência antes de descansar.</p><p><b>Resposta:</b> ${T.corrompido.dica.toLowerCase()}. A esquiva rompe as raízes.</p><p><b>Amostra:</b> as fissuras se abrem sob Noel.</p></div>${tela("pin1", "Fissuras")}</div>` +
nota("Sequência justa.", `Entre os círculos dos enfeites sobra sempre um corredor maior que Noel. Quem ficou preso ainda tem ${n(A.corrompido.sacode + A.corrompido.pavio - A.corrompido.prende)} s para sair do círculo central.`));

pagina("CHEFES", "Rei do Inverno e Krampus", "Um atravessa a praça inteira; o outro controla o que está perto. O sorteio alterna duelos de fuga e de aproximação.",
`<div class="chefe">${cara("rei", 190)}<div><h2>Rei do Inverno</h2><p>Acende os faróis por ${n(A.rei.preparo)} s e atravessa a praça até a borda com a lâmina abaixada, a ${A.rei.vel} m/s: <b>${A.rei.dano} de dano</b> numa faixa de ${n(A.rei.larg)} m. A lâmina causa ${A.rei.atropela} nas criaturas do caminho.</p><p><b>Abaixo de 50%:</b> faz a volta e cruza de novo.</p><p><b>Resposta:</b> ${T.rei.dica.toLowerCase()}. Dá para usar a lâmina contra a própria horda.</p><p><b>Amostra na onda 6:</b> uma travessia, invulnerável.</p></div>${tela("rei1", "Faixa do trenó")}</div>
<div class="chefe">${cara("krampus", 190)}<div><h2>Krampus</h2><p>Gira o sino preso à corrente num círculo de ${n(A.krampus.raio)} m, com aviso de ${n(A.krampus.preparo)} s: <b>${A.krampus.dano} de dano</b>. Alterna com o cesto, de onde saem ${A.krampus.turma} Carvoeiros em volta de Noel.</p><p><b>Abaixo de 50%:</b> um segundo giro de ${n(A.krampus.raio2)} m e ${A.krampus.turma2} Carvoeiros.</p><p><b>Resposta:</b> ${T.krampus.dica.toLowerCase()}. No cerco, abra um lado e saia.</p><p><b>Amostra na onda 6:</b> o cesto convoca um cerco.</p></div>${tela("kra2", "Giro da corrente")}</div>` +
nota("Ajudantes.", `Durante o duelo entram até ${C.chefe.grupo} Carvoeiros a cada ${C.chefe.cada} s, com teto de ${C.chefe.teto} em cena. Eles mantêm o fluxo de cristais e alimentam poderes de área. A noite só termina com a queda do chefe ou de Noel.`));

const TEXTO_ONDA = ["Horda pelo norte. Ensina a correr em curva.", "Dois acessos. Estreia do Biscoito Furioso.", "Caixas se movem pela praça. Estreia do Presente Maldito.", "Entradas laterais, Quebra-nozes e Artilheiros.", "Golem e Ratos: anéis e faixas ao mesmo tempo.", `Quatro portões, Feiticeira e Guardiões. Amostra do chefe aos ${relogio(R.sinoCervo)}.`, "Pico da noite: Bode, Golem e Corvos."];
pagina("RITMO", "As oito ondas", `Sete ondas de ${R.duracaoOnda} segundos preparam o duelo. Uma vitória dura cerca de 6 a 7 minutos.`,
tabela(["Onda", "Início", "Horda", "Mínimo", "Especiais", "Pressão"], [...C.cotas.map((q, i) => [`${i + 1}`, relogio(i * R.duracaoOnda), q, C.minimos[i],
  Object.entries(C.especiais[i] || {}).map(([k, v]) => `${T[k].nome} ×${v}`).join(", ") || "Nenhum", TEXTO_ONDA[i]]), ["8", relogio(350), `até ${C.chefe.grupo} a cada ${C.chefe.cada} s`, "0", "Chefe da noite", "Duelo até a derrota de um dos lados."]], "ondas") +
`<div class="duas iguais"><div><h2>Como a horda entra</h2><p>A cota de cada onda se divide em ${C.lotes} lotes de ${n(R.duracaoOnda / C.lotes)} s. Se houver menos criaturas que o mínimo da onda, reforços de até ${C.reforco} entram já no lote seguinte. O teto em cena é ${C.teto}.</p></div><div><h2>Sobreviventes</h2><p>Quem sobrevive a uma onda continua na próxima. Quando o duelo começa, o excesso da horda se dispersa para dar espaço ao chefe.</p></div></div>` +
nota("Por que há um mínimo.", "Limpar a tela depressa não deixa a praça vazia: a densidade alta é parte da fantasia de poder e sustenta a coleta de cristais."));

const graus = { geada: "Cada acerto da bola congela por V s", estilhacos: "Ao quebrar, a bola solta V cacos de 35% do dano", eco: "Repete o tiro após 1 s com V do dano", mola: "A bola salta mais V vez(es)", pavio: "Atira com V menos espera", ima: "Puxa cristais a até V m",
  guia: `V estrela(s) em órbita de ${n(Z.guia.raio)} m, ${Z.guia.dano} de dano por toque`, badalo: `A cada ${Z.badalo.cada} s, pulso de V m: ${Z.badalo.dano} de dano e empurrão`, pisca: `Cada acerto solta raio em V vizinho(s), com ${pct(Z.pisca.fracao)} do dano`, brasa: `A cada ${Z.brasa.cada} s, ${Z.brasa.quantas} brasas em volta de Noel por V s: ${Z.brasa.dano} de dano a cada ${n(Z.brasa.tique)} s`, gancho: `A cada ${Z.gancho.cada} s, vai ${Z.gancho.vai} m e volta: V de dano por passagem`, duplo: "Segunda bola em outro alvo, com V do dano" };
const emPct = new Set(["eco", "pavio", "duplo"]);
const degraus = (id, tab, p) => tab[id].valores.map((v) => (p ? pct(v) : n(v))).join(" / ");
pagina("PODERES", "Doze enfeites, quatro vagas", "Seis poderes mudam a bola. Os outros seis trazem armas próprias: órbita, pulso, raio, fogo, bumerangue e tiro duplo. V é o valor de cada grau.",
tabela(["", "Poder", "Efeito", "V nos graus 1 / 2 / 3"], Object.keys(PODERES).map((id) => [icone(id), `<b>${PODERES[id].nome}</b>`, graus[id] + ".", degraus(id, PODERES, emPct.has(id))]), "poderes") +
`<p><b>Regras de contenção.</b> O Eco nunca repete a si mesmo. Cacos não geram cacos. Raio, fogo, estrela, sino e bengala não disparam o Pisca-pisca, exceto na sinergia Curto-circuito. Há no máximo ${Z.brasa.teto} fogos acesos e ${R.tetoCacos} cacos no ar.</p>`);

pagina("SINERGIAS", "Pares que mudam a regra", `Levar os dois poderes de um par ativa um efeito extra, sem gastar vaga. São ${SINERGIAS.length} pares. A carta que completa um par ganha borda verde e mostra o nome e o efeito.`,
tabela(["Sinergia", "Par", "Efeito"], SINERGIAS.map(([a, b, t, nome]) => [nome, `<span class="par">${icone(a, 28)}${icone(b, 28)} ${PODERES[a].nome} + ${PODERES[b].nome}</span>`, t[0].toUpperCase() + t.slice(1) + "."]), "sinergias") +
nota("Sorteio com intenção.", `Com ${Object.keys(PODERES).length} poderes, formar pares ao acaso seria raro. Em metade dos sorteios, uma das três cartas é reservada a um poder que completa um par, se houver algum disponível.`));

const xpAte = (nv) => Array.from({ length: nv - 1 }, (_, i) => C.custoNivel(i + 1)).reduce((a, b) => a + b, 0);
pagina("PASSIVAS E PROGRESSÃO", "O que Noel veste", `Passivas melhoram atributos e ocupam ${C.maxPassivas} vagas próprias. Aparecem nas mesmas cartas dos poderes, com borda dourada: cada nível é uma troca entre força e segurança.`,
tabela(["", "Passiva", "Efeito nos graus 1 / 2 / 3"], [["botas", "de velocidade", 1, "+"], ["casaco", "de vida máxima; cada grau recupera 20 na hora", 0, "+"], ["luvas", "em todo dano causado, inclusive fogo e raio", 1, "+"], ["chocolate", "de vida recuperada por segundo", 0, "+"], ["cachecol", "de dano sofrido", 1, "−"], ["patins", "no tempo de recarga da esquiva", 1, "−"], ["azevinho", "de chance de crítico", 1, "+"], ["luneta", "m de alcance do estilingue", 0, "+"]].map(([id, t, p, sinal]) => [icone(id, 42), `<b>${PASSIVAS[id].nome}</b>`, `${sinal}${degraus(id, PASSIVAS, p)} ${t}.`]), "poderes") +
`<div class="duas"><div><h2>Experiência</h2><p>Do nível N ao próximo custa 0,55 N² + 2, arredondado.</p>${tabela(["Nível", "Custo do próximo", "Total acumulado"], [1, 5, 10, 15, 20].map((v) => [v, C.custoNivel(v), v === 1 ? 0 : mil(xpAte(v))]), "curta")}<p>Carvoeiro deixa 1 XP; os demais comuns, de 1 a 3; elites, 4.</p>
<h2>Sorteio</h2><p>Três cartas diferentes e ${R.sorteios} novos sorteios por noite. Se faltar opção, entram Leite com biscoitos (+${R.curaReserva} PV) e ${R.sinosReserva} sinos.</p></div>${tela("carta", "Escolha com sinergias e passiva")}</div>`);

pagina("ECONOMIA", "A oficina entre as noites", "Próxima etapa. Os sinos já são contados no protótipo, mas ainda não há onde gastá-los. Os valores abaixo são hipóteses a testar.",
`<div class="duas iguais"><div><h2>Receita de uma noite</h2><p>Carvoeiro vale ${R.sinosAbate} sinos; os demais comuns, de ${Math.min(...["biscoito", "maldito", "artilheiro", "rato", "guardiao", "corvo"].map((k) => T[k].sinos))} a 6; elites, 12 a 14; chefe, ${T.cervo.sinos}. O prêmio entra uma única vez, na vitória ou na derrota.</p></div><div><h2>Produção automática</h2><p>Com a oficina aberta, os elfos geram 2 sinos/s e chegam a 4, 8, 12 e 16 com as melhorias. O limite entre partidas é de 120 s.</p></div></div>` +
tabela(["Ramo", "Efeito por grau", "Preço", "Requisito"], [["Estilingue", "+2 de dano", "80 / 160 / 320", "Nenhum"], ["Presente", "+10% de sinos por abate", "80 / 160 / 320", "Nenhum"], ["Flechas", "+0,3 m de alcance", "80 / 160 / 320", "Nenhum"], ["Bota", "+0,15 m/s", "80 / 160 / 320", "Nenhum"], ["Espadas", "+2 pontos de crítico", "120 / 240 / 480", "Estilingue 1"], ["Coração", "+10 PV", "120 / 240 / 480", "Bota 1"], ["Engrenagem", "Produção da oficina", "50 / 100 / 200 / 400", "Presente 1"]], "curta") +
`<h2>Oficina e passivas</h2><p>As duas mexem em atributos parecidos, então têm escalas diferentes. A passiva vale por uma noite e pesa mais. A oficina é permanente e discreta: ajuda quem está aprendendo, mas não substitui a escolha das cartas.</p>
<h2>O que fica salvo</h2><p>Hoje: melhor tempo, preferências, primeira vitória e último chefe. Com a oficina: saldo, graus e produção restante. Experiência, poderes, passivas e ondas recomeçam a cada noite.</p>
<h2>Depois da primeira vitória</h2><p>O sorteio de chefes já funciona. Fica planejado o desafio opcional de +20% de vida dos inimigos.</p>` +
nota("Revisão necessária.", `A horda da versão 2.0 é maior que a da 1.0, e a receita também. Os preços devem ser recalculados com noites reais antes da implementação.`));

pagina("ARTE E SOM", "Pouca geometria, silhueta forte", "Personagens low-poly com cor por vértice, sem texturas. Os 44 modelos do jogo e os ícones saem de um único gerador em Blender.",
`<div class="faixa">${["carvoeiro", "biscoito", "maldito", "artilheiro", "rato", "guardiao", "corvo"].map((i) => cara(i, 94)).join("")}</div>
<div class="cores">${[["#7f7de0", "Neve lilás"], ["#251b34", "Noite"], ["#b81f2d", "Vermelho Noel"], ["#8e3f4c", "Vinho da horda"], ["#ffb32c", "Âmbar"], ["#4be39a", "Menta, ajuda"], ["#ff2f4e", "Aviso inimigo"]].map(([c, t]) => `<div><i style="background:${c}"></i><small>${t}<br>${c}</small></div>`).join("")}</div>
<h2>Regras do elenco</h2><p>Cada personagem tem uma cor dominante, um acento e um detalhe claro perto do rosto. Olhos amarelos marcam a maioria dos inimigos. Nenhum usa cinza-escuro como cor principal, salvo o Cervo e o Corvo, que precisam destoar da horda.</p>
<h2>Animação</h2><p>Braços, pernas, escudo, sino, faróis e lâmina são peças separadas, movidas por código. A pose do aviso é sempre exagerada: martelo erguido, galhos baixos, faróis acesos, corrente esticada.</p>
<h2>Som</h2>${tabela(["Momento", "Som sintetizado"], [["Coleta e nível", "Notas curtas e agudas"], ["Sino de bronze", "Duas notas longas"], ["Pinheiro", "Ronco grave ao rachar o chão"], ["Rei do Inverno", "Buzina dupla quando os faróis acendem"], ["Krampus", "Estalos de corrente e chamado descendente"]], "curta")}
<h2>Acessibilidade</h2><p>Som e tremor podem ser desligados. O jogo respeita a preferência de movimento reduzido do aparelho. Avisos combinam cor, forma e preenchimento. No computador, valem WASD ou setas, espaço e as teclas 1 a 3.</p>`);

pagina("TÉCNICA", "Como o protótipo é feito", "Página estática, sem etapa de compilação. A simulação não conhece a tela: por isso dá para testar noites inteiras em segundos.",
tabela(["Parte", "Responsabilidade"], [["config.js", "Números, ondas, poderes, passivas e sinergias"], ["sim.js", "Regras da partida em passo fixo de 1/60 s"], ["inimigos.js", "Fichas, ataques e avisos de todos os inimigos"], ["arsenal.js", "Estrela, sino, raio, fogo e bengala"], ["cena.js", "Desenho em Three.js, poses e partículas"], ["main.js e audio.js", "Interface, menus, controles e som"], ["gerar_modelos.py", "Modelos, ícones e retratos no Blender"], ["docs/gdd.mjs", "Este documento, com os números lidos do jogo"]], "curta") +
`<h2>Orçamento de desenho</h2><p>Cada tipo de criatura é desenhado em lote (instâncias por peça). Os números abaixo são do teste de carga embutido no menu.</p>
${tabela(["Medida", "Meta", "Medido"], [["Criaturas em cena", C.teto, "119"], ["Chamadas de desenho", "até 150", "108"], ["Triângulos por quadro", "até 300 mil", "256 mil"], ["Resolução interna", "até 1,5× a CSS", "Aplicada"], ["30 FPS ou mais no Galaxy A55", "95% dos quadros", "Ainda não medido"]], "curta")}
<h2>Dois equilíbrios</h2><p>O menu oferece <b>Ajustado</b>, descrito neste documento, e <b>GDD original</b>, que preserva os números da versão 1.0 com seis poderes, sem passivas e só com o Cervo. Serve de comparação.</p>` +
nota("Pendência principal.", "O desempenho em aparelho físico ainda não foi medido. A opção Testar FPS, no menu, mostra a média e a porcentagem de quadros acima de 30 FPS. Se faltar folga, reduzir partículas e brilhos antes de reduzir a horda."));

pagina("TESTES", "Dificuldade medida, não estimada", "Jogadores automáticos disputam noites completas com sorteios diferentes. Eles não substituem pessoas, mas mostram rápido quando uma mudança quebra o equilíbrio.",
tabela(["Jogador automático", "Chefe", "Vitórias em 16", "Duelo médio"], [["Parado", "Cervo", "0", "Não chega"], ["Atento, sem poderes nem passivas", "Cervo", "0", "Não chega"], ["Lento, cartas ao acaso", "Cervo", "4", "39 s"], ["Atento, cartas ao acaso", "Cervo", "7", "36 s"], ["Atento, cartas ao acaso", "Pinheiro", "8", "34 s"], ["Atento, cartas ao acaso", "Rei", "8", "59 s"], ["Atento, cartas ao acaso", "Krampus", "7", "29 s"]], "curta") +
`<div class="duas iguais"><div><h2>O que isso indica</h2><p>Ficar parado não funciona, e as cartas são necessárias. Os quatro chefes dão resultados próximos. O Rei tem o duelo mais longo porque passa mais tempo longe do estilingue.</p></div><div><h2>Limites da medição</h2><p>São 16 noites por linha: diferenças de uma ou duas vitórias não significam nada. Os automáticos não planejam sinergias nem usam a lâmina do Rei contra a horda.</p></div></div>
<h2>Poder preferido pelo jogador atento</h2><p>Oito noites por poder, sempre com o Cervo.</p>${tabela(["Vitórias em 8", "Poderes"], [["4 a 5", "Estilhaços, Mola, Brasa"], ["3", "Pavio curto, Sino de bronze, Pisca-pisca"], ["2", "Geada, Eco, Estrela-guia, Bengala doce, Par de bolas"], ["0", "Ímã, que depende dos poderes que o acompanham"]], "curta")}` +
nota("Regras verificadas.", "45 testes automáticos conferem dano, avisos, sorteio, sinergias, passivas, os quatro chefes e as condições de vitória. O próximo dado que falta é o de pessoas jogando."));

pagina("PRODUÇÃO", "Onde o projeto está", "Arena, combinações e noite completa estão jogáveis. Faltam a oficina e o acabamento para celular.",
tabela(["Etapa", "Conteúdo", "Situação"], [["A, Arena", "Noel, horda, mira, coleta, esquiva e pausa", "Pronta"], ["B, Combinações", "Poderes, três graus, sorteio e sinergias", "Pronta"], ["C, Noite", "Oito ondas, sete comuns, quatro elites e Cervo", "Pronta"], ["C+, Expansão", "Três chefes, passivas, seis poderes novos e 13 sinergias novas", "Pronta para teste"], ["D, Oficina", "Árvore, produção, compra e registro versionado", "Próxima"], ["E, Celular", "Desempenho no A55, música, efeitos e ajustes de toque", "Depois da D"]], "curta") +
`<h2>Aceite da etapa D</h2><p>Recarregar a página após uma compra mantém saldo e graus. Reabrir a aba não renova o limite de produção. Vitória e derrota pagam uma única vez. Os preços permitem uma primeira compra após a primeira noite.</p>
<h2>Aceite da etapa E</h2><p>Em três noites no A55, 95% dos quadros a 30 FPS ou mais. Telas 9:16 e 9:20 sem sobreposição. Volume separado para música e efeitos.</p>
<h2>Perguntas para o próximo teste</h2>${tabela(["Pergunta", "Como observar"], [["A pessoa percebe quando formou uma sinergia?", "Pedir que explique a combinação ao fim da noite"], ["Passivas são escolhidas ou ignoradas?", "Contar cartas douradas pegas até o nível 10"], ["Os avisos aparecem dentro da horda densa?", "Anotar mortes que ela não soube explicar"], ["O chefe escolhido muda a forma de jogar?", "Comparar duas noites com chefes diferentes"]], "curta")}
<h2>Referências de mecânica</h2><p>Vampire Survivors (pressão de hordas e escolhas), Brotato (ondas curtas), BALL x PIT (bolas que se combinam), NIMRODS (peças que mudam o disparo) e Guns ’n Goblins (evolução entre incursões).</p>` +
nota("Fora do escopo.", "Multijogador, contas, anúncios e produção com o jogo fechado."));

// ---------------------------------------------------------------- folha de estilo
const css = `@font-face{font-family:Barlow;font-weight:700;src:url(fontes/barlow-condensed-latin-700-normal.woff2)}@font-face{font-family:Lato;font-weight:400;src:url(fontes/lato-latin-400-normal.woff2)}@font-face{font-family:Lato;font-weight:700;src:url(fontes/lato-latin-700-normal.woff2)}
*{box-sizing:border-box;-webkit-print-color-adjust:exact}@page{size:794px 1122px;margin:0}body{margin:0;color:#292238;font:14.5px/1.42 Lato,sans-serif}
section{width:794px;height:1122px;overflow:hidden;background:#fffdfa;position:relative;padding:40px 48px 70px;break-after:page}section:last-child{break-after:auto}
header,footer{display:flex;justify-content:space-between;font:700 12px Lato;letter-spacing:1.6px;color:#9d2538;border-bottom:2px solid;padding-bottom:10px}footer{position:absolute;bottom:26px;left:48px;right:48px;border:0;border-top:1px solid #bbb2ba;padding:10px 0 0;color:#58506a;font-size:10.5px}
h1,h2{font-family:Barlow,sans-serif;line-height:1.04;text-wrap:balance}h1{font-size:45px;letter-spacing:-.5px;margin:18px 0 10px}h2{font-size:23px;color:#962439;margin:16px 0 6px}p{margin:5px 0 9px}article{font-size:18px;line-height:1.36;color:#504660;margin:0 0 14px}
aside{background:#251b34;color:#fff;padding:14px 18px;border-left:6px solid #efad38;margin:14px 0 0}aside b{color:#ffcd72}small{font-size:12px;color:#645971}
table{width:100%;border-collapse:collapse;font-size:13.5px;margin:10px 0}td,th{padding:7px 9px;text-align:left;vertical-align:middle;border-bottom:1px solid #dfd9dc}th{color:#fff;background:#362841}td:first-child{color:#8c2538;font-weight:700}tr:nth-child(odd){background:#f5eff0}
.curta td,.curta th{padding:6.5px 9px}.cara{display:block;object-fit:contain}.elenco td{padding:4px 9px}.elenco td:nth-child(2){min-width:172px;color:#8c2538}.elenco small{color:#645971}
.poderes td{padding:4px 9px}.poderes td:first-child{width:62px}.poderes td:nth-child(2){color:#8c2538;white-space:nowrap}.sinergias td{padding:5px 9px}.par{display:flex;align-items:center;gap:5px;white-space:nowrap}.ondas td:nth-child(5){width:215px}
.duas{display:grid;grid-template-columns:1fr 232px;gap:24px;align-items:start}.duas>.tela:first-child{order:2}.duas.iguais{grid-template-columns:1fr 1fr}
.tela{margin:12px 0 0}.tela img{display:block;width:100%;border-radius:10px}.tela figcaption{font-size:12px;color:#645971;margin-top:5px;text-align:center}
.heroi{display:grid;grid-template-columns:104px 1fr 104px 1fr;gap:12px;align-items:center;margin-top:14px}
.chefe{display:grid;grid-template-columns:172px 1fr 194px;gap:18px;align-items:center;padding:6px 0 12px;border-bottom:1px solid #dfd9dc}.chefe>.cara{width:172px!important;height:auto!important}.chefe h2{font-size:28px;margin-top:4px}
.faixa{display:flex;justify-content:space-between;background:#b9b6e6;border-radius:10px;padding:8px 12px}.cores{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin:12px 0}.cores i{display:block;height:34px;border-radius:6px}.cores small{font-size:11px;line-height:1.25;display:block;margin-top:4px}
section:first-child{background:#21172f;color:#fff}section:first-child header,section:first-child footer,section:first-child h2{color:#ffca67}section:first-child h1{font-size:88px;line-height:.92;margin:44px 0 18px}section:first-child article{font-size:22px;color:#eee4fc}
.palco{position:relative;height:400px;margin:26px 0;border-radius:14px;background:linear-gradient(#4b3f8f,#8f8ce8 62%,#c9c8f5)}.palco img{position:absolute}section:first-child p{font-size:16px}`;
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Noite dos Presentes | GDD ${VERSAO}</title><style>${css}</style><body>${paginas.map(([s, corpo], i) => `<section><header><span>NOITE DOS PRESENTES</span><span>${s}</span></header>${corpo.replace(/(\d%?) (s|m|m\/s|PV)(?![\wà-ú])/g, "$1&nbsp;$2")}<footer><span>GAME DESIGN DOCUMENT &nbsp;/&nbsp; V. ${VERSAO}</span><span>${DATA} &nbsp;/&nbsp; ${String(i + 1).padStart(2, "0")}</span></footer></section>`).join("")}</body></html>`;

const aqui = (f) => fileURLToPath(new URL(f, import.meta.url));
writeFileSync(aqui("gdd.tmp.html"), html);
const { chromium } = createRequire(import.meta.url)("playwright");
const nav = await chromium.launch(), p = await nav.newPage({ viewport: { width: 794, height: 1122 } });
await p.goto(new URL("gdd.tmp.html", import.meta.url).href);
await p.evaluate(() => document.fonts.ready);
// Nenhum conteúdo pode encostar no rodapé.
const sobra = await p.evaluate(() => [...document.querySelectorAll("section")].map((s) => { const f = s.querySelector("footer").getBoundingClientRect().top; return Math.round(f - Math.max(...[...s.children].filter((c) => c.tagName !== "FOOTER").map((c) => c.getBoundingClientRect().bottom))); }));
console.log("folga por página (px):", sobra.join(" "));
await p.pdf({ path: aqui("Noite-dos-Presentes-GDD-2.0.pdf"), width: "794px", height: "1122px", printBackground: true });
await nav.close();
unlinkSync(aqui("gdd.tmp.html"));
if (sobra.some((v) => v < 6)) { console.error("há página transbordando"); process.exitCode = 1; }
