// Números do jogo (etapa C). "ajustado" aplica as correções propostas na análise do GDD.
// As cotas do GDD não chegam a tocar em Noel nem parado (ver testes/equilibrio.mjs).
export const PRESETS = {
  ajustado: { velNoel: 3.6, velCarvoeiro: 1.8, larguraVisivel: 11.5, cotas: [30, 50, 60, 75, 90, 100, 125],
    vidas: [15, 15, 15, 18, 20, 24, 24], maxPoderes: 4, maxPassivas: 4, poderes: 12, premios: true, imunidadeGelo: 1.5,
    saltos: 0, retencao: .65, teto: 120, lotes: 25, cerco: true, reforco: 14, minimos: [24, 32, 42, 52, 62, 72, 85], danoContato: 4, tanque: { contato: 8, golpe: 16 },
    // Um tipo novo por onda, da 2 à 7. Elites entram a partir da 4.
    // Onda 8: vida do chefe, teto de ajudantes, quantos entram por vez e a cada quantos segundos.
    chefe: { vida: 2800, teto: 30, grupo: 8, cada: 5 },
    especiais: [null, { biscoito: 8 }, { maldito: 6, biscoito: 5 }, { quebra_nozes: 2, artilheiro: 5, maldito: 4, biscoito: 5 }, { golem: 2, rato: 5, artilheiro: 3, maldito: 4, biscoito: 5 },
      { feiticeira: 2, quebra_nozes: 1, guardiao: 4, rato: 4, artilheiro: 3, maldito: 4, biscoito: 5 }, { bode_yule: 2, golem: 1, corvo: 6, guardiao: 3, rato: 4, artilheiro: 3, maldito: 4, biscoito: 5 }],
    custoNivel: (n) => Math.round(.55 * n * n + 2) },
  gdd: { velNoel: 4.5, velCarvoeiro: 1.6, larguraVisivel: 18, cotas: [15, 24, 30, 38, 48, 56, 68],
    vidas: [20, 20, 20, 20, 20, 20, 20], maxPoderes: 6, maxPassivas: 0, poderes: 6, premios: false, imunidadeGelo: 0,
    saltos: 2, retencao: .8, teto: 60, lotes: 10, cerco: false, reforco: 0, minimos: null, danoContato: 8, tanque: { contato: 12, golpe: 20 }, especiais: [null, null, { quebra_nozes: 2 }, { quebra_nozes: 3 }, { quebra_nozes: 4 }, { quebra_nozes: 5 }, { quebra_nozes: 6 }],
    chefe: { vida: 1800, teto: 18, grupo: 6, cada: 12 }, custoNivel: (n) => 2 * n + 1 },
};

export const REGRAS = {
  passo: 1 / 60,
  meiaLargura: 12, meiaAltura: 16,
  vida: 100, dano: 24, critico: 0.05,
  intervaloTiro: 0.8, alcance: 9, velBola: 16, raioSalto: 4, retencao: 0.8,
  esquivaDist: 3, esquivaTempo: 0.22, esquivaRecarga: 3,
  protecao: 0.75,
  raioNoel: 0.4, raioCarvoeiro: 0.35, distSegura: 6,
  raioColeta: 1.5,
  raioPremio: 1.1,
  tetoInimigos: 120, // maior teto entre os equilíbrios; dimensiona o desenho
  duracaoOnda: 50, totalOndas: 8, sinoCervo: 275, miraChefe: 5,
  ecoAtraso: 1, cacoFracao: 0.35, velCaco: 14, alcanceCaco: 4, tetoCacos: 160,
  graus: 3, sorteios: 2, curaReserva: 20, sinosReserva: 25, sinosAbate: 2,
};

// Portões, no centro de cada lado do cordão de luzes.
export const PORTOES = { n: [0, -16], s: [0, 16], l: [12, 0], o: [-12, 0] };

// Entradas das sete ondas de horda. A oitava é o duelo com o Cervo.
export const ONDAS = [
  { portoes: ["n"] },
  { portoes: ["n", "s"] },
  { portoes: ["s", "n"] },
  { portoes: ["o", "l"] },
  { portoes: ["n", "l", "o"], juntos: true },
  { portoes: ["n", "o", "s", "l"] },
  { portoes: ["n", "l", "o"] },
];

const pct = (v) => `${Math.round(v * 100)}%`;
const virgula = (v) => String(v).replace(".", ",");
/** valores: um por grau. texto(valor) descreve o efeito na carta. */
export const PODERES = {
  geada: { nome: "Geada", valores: [0.5, 0.8, 1.1], texto: (v, cfg) => `Cada ${cfg.saltos ? "ricochete" : "acerto da bola"} congela o alvo por ${virgula(v)} s` },
  estilhacos: { nome: "Estilhaços", valores: [4, 6, 8], texto: (v) => `Ao quebrar, a bola solta ${v} cacos` },
  eco: { nome: "Eco", valores: [0.4, 0.55, 0.7], texto: (v) => `Repete o tiro após 1 s com ${Math.round(v * 100)}% do dano` },
  mola: { nome: "Mola", valores: [1, 2, 3], texto: (v) => `A bola salta mais ${v} ${v > 1 ? "vezes" : "vez"}` },
  pavio: { nome: "Pavio curto", valores: [0.1, 0.2, 0.3], texto: (v) => `Atira com ${Math.round(v * 100)}% menos espera` },
  ima: { nome: "Ímã", valores: [2.5, 3.5, 4.5], texto: (v) => `Puxa cristais a até ${virgula(v)} m` },
  // daqui para baixo, só no preset "ajustado"
  guia: { nome: "Estrela-guia", valores: [1, 2, 3], texto: (v) => (v > 1 ? `${v} estrelas giram em volta de Noel e ferem quem tocam` : "Uma estrela gira em volta de Noel e fere quem toca") },
  badalo: { nome: "Sino de bronze", valores: [2.6, 3.2, 3.8], texto: (v) => `A cada 4 s, fere e empurra quem está a até ${virgula(v)} m` },
  pisca: { nome: "Pisca-pisca", valores: [1, 2, 3], texto: (v) => `Cada acerto solta raio em ${v > 1 ? `até ${v} vizinhos` : "um vizinho"}` },
  brasa: { nome: "Brasa", valores: [1.2, 1.5, 1.8], texto: (v) => `A cada 2,5 s, lança 3 brasas em volta de Noel. Queimam por ${virgula(v)} s${v > 1.2 ? ", em área maior" : ""}` },
  gancho: { nome: "Bengala doce", valores: [14, 20, 26], texto: (v) => `A cada 3 s, vai e volta e causa ${v} a cada passagem` },
  duplo: { nome: "Par de bolas", valores: [.5, .75, 1], texto: (v) => `Atira uma segunda bola em outro alvo, com ${pct(v)} do dano` },
};
/** Atributos de Noel. Ocupam vagas próprias, separadas das dos poderes. */
export const PASSIVAS = {
  botas: { nome: "Botas de neve", valores: [.08, .16, .24], texto: (v) => `Noel corre ${pct(v)} mais rápido` },
  casaco: { nome: "Casaco de lã", valores: [20, 40, 60], texto: (v) => `Mais ${v / 20} ${v > 20 ? "corações" : "coração"}. Recupera 1 na hora` },
  luvas: { nome: "Luvas de couro", valores: [.12, .24, .36], texto: (v) => `Todo dano causado aumenta ${pct(v)}` },
  chocolate: { nome: "Chocolate quente", valores: [.4, .8, 1.2], texto: (v) => `Recupera um coração a cada ${Math.round(20 / v)} s` },
  cachecol: { nome: "Cachecol reforçado", valores: [.08, .16, .24], texto: (v) => `Noel sofre ${pct(v)} menos dano` },
  patins: { nome: "Patins", valores: [.15, .3, .45], texto: (v) => `A esquiva recarrega ${pct(v)} mais rápido` },
  azevinho: { nome: "Azevinho da sorte", valores: [.05, .1, .15], texto: (v) => `Chance de crítico +${pct(v)}` },
  luneta: { nome: "Luneta", valores: [1, 2, 3], texto: (v) => `O estilingue alcança mais ${v} m` },
};
/** Poder no grau 3, a passiva certa e um presente de elite: o poder vira a versão suprema. */
export const EVOLUCOES = {
  geada: { passiva: "cachecol", nome: "Nevasca", texto: "Uma onda de frio sai de Noel a cada 2 s e congela quem está a até 3,2 m" },
  estilhacos: { passiva: "azevinho", nome: "Chuva de cristal", texto: "A bola solta 14 cacos, com metade do dano" },
  eco: { passiva: "patins", nome: "Coral de ecos", texto: "Cada tiro se repete duas vezes, com 70% do dano" },
  mola: { passiva: "botas", nome: "Superbola", texto: "A bola salta 6 vezes sem perder força" },
  pavio: { passiva: "luvas", nome: "Rajada de enfeites", texto: "Atira com 55% menos espera" },
  ima: { passiva: "luneta", nome: "Ímã polar", texto: "Puxa todos os cristais da praça" },
  guia: { passiva: "luneta", nome: "Chuva de estrelas", texto: "Seis estrelas giram em órbita larga" },
  badalo: { passiva: "casaco", nome: "Carrilhão", texto: "A cada 2,5 s, um pulso maior e mais forte" },
  pisca: { passiva: "azevinho", nome: "Show de luzes", texto: "O raio alcança 5 vizinhos, com 60% do dano" },
  brasa: { passiva: "chocolate", nome: "Roda de fogo", texto: "Lança 5 brasas de cada vez" },
  gancho: { passiva: "cachecol", nome: "Leque de bengalas", texto: "Três bengalas saem em leque" },
  duplo: { passiva: "luvas", nome: "Trio de bolas", texto: "Duas bolas extras, com o dano inteiro" },
};
/** [poder, poder, efeito, nome]. As marcadas no código mudam a regra; as demais somam efeitos que já existem. */
export const SINERGIAS = [
  ["geada", "estilhacos", "os cacos saltam e congelam", "Granizo"],
  ["geada", "mola", "mais saltos, mais alvos congelados", "Corrente fria"],
  ["estilhacos", "eco", "o Eco também solta cacos", "Vidro duplo"],
  ["mola", "eco", "o Eco herda os saltos extras", "Ricochete fantasma"],
  ["estilhacos", "pavio", "mais tiros, mais cacos", "Chuva de cacos"],
  ["geada", "pisca", "o raio dobra em alvos congelados", "Tempestade"],
  ["geada", "brasa", "o fogo dobra em alvos congelados", "Choque térmico"],
  ["geada", "badalo", "o sino congela quem atinge", "Badalada gelada"],
  ["badalo", "eco", "o sino repete após 1 s com 60%", "Badalada dupla"],
  ["badalo", "ima", "o sino chama cristais a até 8 m", "Chamado"],
  ["brasa", "pavio", "as brasas saem 25% mais cedo", "Lenha seca"],
  ["brasa", "estilhacos", "lança uma brasa a mais", "Fogos de artifício"],
  ["brasa", "gancho", "a bengala deixa fogo onde vira", "Bengala em chamas"],
  ["guia", "ima", "órbita maior, e as estrelas puxam cristais", "Órbita magnética"],
  ["guia", "pisca", "cada toque da estrela solta um raio", "Curto-circuito"],
  ["gancho", "mola", "a bengala faz duas viagens", "Vai e vem"],
  ["gancho", "duplo", "sai uma bengala para cada lado", "Mão dupla"],
  ["duplo", "eco", "o Eco também atira duas bolas", "Quarteto"],
];
