// Números do jogo. "ajustado" aplica as correções propostas na análise do GDD.
// As cotas do GDD não chegam a tocar em Noel nem parado (ver testes/equilibrio.mjs).
export const PRESETS = {
  ajustado: { velNoel: 3.6, vidaCarvoeiro: 15, velCarvoeiro: 2.2, larguraVisivel: 11.5, cotas: [24, 50, 90, 125, 155, 180, 205] },
  gdd: { velNoel: 4.5, vidaCarvoeiro: 20, velCarvoeiro: 1.6, larguraVisivel: 18, cotas: [15, 24, 30, 38, 48, 56, 68] },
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
