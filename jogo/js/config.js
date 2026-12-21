// Números do jogo (etapa B). "ajustado" aplica as correções propostas na análise do GDD.
// As cotas do GDD não chegam a tocar em Noel nem parado (ver testes/equilibrio.mjs).
export const PRESETS = {
  ajustado: { velNoel: 3.6, velCarvoeiro: 2.2, larguraVisivel: 11.5, cotas: [24, 55, 100, 150, 200, 250, 300],
    vidas: [15, 15, 17, 20, 23, 27, 32], maxPoderes: 4, imunidadeGelo: 1.5, custoNivel: (n) => Math.round(1.2 * n * n + 1.8) },
  gdd: { velNoel: 4.5, velCarvoeiro: 1.6, larguraVisivel: 18, cotas: [15, 24, 30, 38, 48, 56, 68],
    vidas: [20, 20, 20, 20, 20, 20, 20], maxPoderes: 6, imunidadeGelo: 0, custoNivel: (n) => 2 * n + 1 },
};

export const REGRAS = {
  passo: 1 / 60,
  meiaLargura: 12, meiaAltura: 16,
  vida: 100, dano: 24, critico: 0.05,
  intervaloTiro: 0.8, alcance: 9, velBola: 16, saltos: 2, raioSalto: 4, retencao: 0.8,
  esquivaDist: 3, esquivaTempo: 0.22, esquivaRecarga: 3,
  danoContato: 8, protecao: 0.75,
  raioNoel: 0.4, raioCarvoeiro: 0.35, distSegura: 6,
  raioColeta: 1.5,
  tetoInimigos: 60,
  duracaoOnda: 50, lotes: 10,
  janelaCombo: 2,
  ecoAtraso: 1, cacoFracao: 0.35, velCaco: 14, alcanceCaco: 4, tetoCacos: 160,
  graus: 3, sorteios: 2, curaReserva: 20, sinosReserva: 25, sinosAbate: 2,
};

// Portões da cerca, no centro de cada lado.
export const PORTOES = { n: [0, -16], s: [0, 16], l: [12, 0], o: [-12, 0] };

// Etapa A: só Carvoeiros. Tanques e chefe entram na etapa C.
export const ONDAS = [
  { portoes: ["n"] },
  { portoes: ["n", "s"] },
  { portoes: ["s", "n"] },
  { portoes: ["o", "l"] },
  { portoes: ["n", "l", "o"], juntos: true },
  { portoes: ["n", "o", "s", "l"] },
  { portoes: ["n", "l", "o"] },
];

const virgula = (v) => String(v).replace(".", ",");
/** valores: um por grau. texto(valor) descreve o efeito na carta. */
export const PODERES = {
  geada: { nome: "Geada", valores: [0.5, 0.8, 1.1], texto: (v) => `Cada ricochete congela o alvo por ${virgula(v)} s` },
  estilhacos: { nome: "Estilhaços", valores: [4, 6, 8], texto: (v) => `Ao quebrar, a bola solta ${v} cacos` },
  eco: { nome: "Eco", valores: [0.4, 0.55, 0.7], texto: (v) => `Repete o tiro após 1 s com ${Math.round(v * 100)}% do dano` },
  mola: { nome: "Mola", valores: [1, 2, 3], texto: (v) => `A bola salta mais ${v} ${v > 1 ? "vezes" : "vez"}` },
  pavio: { nome: "Pavio curto", valores: [0.1, 0.2, 0.3], texto: (v) => `Atira com ${Math.round(v * 100)}% menos espera` },
  ima: { nome: "Ímã", valores: [2.5, 3.5, 4.5], texto: (v) => `Puxa cristais a até ${virgula(v)} m` },
};
export const SINERGIAS = [
  ["geada", "estilhacos", "os cacos saltam e congelam"],
  ["geada", "mola", "mais saltos, mais alvos congelados"],
  ["estilhacos", "eco", "o Eco também solta cacos"],
  ["mola", "eco", "o Eco herda os saltos extras"],
  ["estilhacos", "pavio", "mais tiros, mais cacos"],
];
