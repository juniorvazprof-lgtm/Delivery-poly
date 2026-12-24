// Equipamentos e melhorias de nível.
export const RAR = [{ n: 'Comum', c: '#c9c4b8', p: 55, q: 1 }, { n: 'Mágico', c: '#6fa8ff', p: 29, q: 2 }, { n: 'Raro', c: '#ffd75a', p: 13, q: 3 }, { n: 'Lendário', c: '#ff8a3c', p: 3, q: 3 }];
export const ESPACOS = { arma: 'Arma', arm: 'Armadura', anel: 'Anel' };
// Poderes lendários: cada um muda como uma habilidade funciona
export const ASPECTOS = {
  vortice: { e: 'arma', n: 'do Vórtice', t: 'O Redemoinho puxa os inimigos para perto.' },
  lume: { e: 'arma', n: 'do Lume', t: 'O terceiro golpe lança uma onda de luz.' },
  eco: { e: 'arm', n: 'do Eco', t: 'O Salto estremece o chão uma segunda vez.' },
  cacador: { e: 'arm', n: 'do Caçador', t: 'Matar com o Contragolpe devolve uma Esquiva.' },
  brasa: { e: 'anel', n: 'da Brasa', t: 'A Esquiva deixa uma explosão no lugar.' },
  sentinela: { e: 'anel', n: 'da Sentinela', t: 'Beber poção solta um clarão que atordoa.' },
};
const NOMES = { arma: ['Espada', 'Machado', 'Maça', 'Montante'], arm: ['Cota', 'Couraça', 'Peitoral', 'Gibão'], anel: ['Anel', 'Sinete', 'Aro', 'Relicário'] }, ADJ = ['do Vigia', 'do Peregrino', 'da Cripta', 'do Sineiro', 'da Vigília', 'do Exilado', 'das Cinzas'];
export const AFIXOS = {
  dano: { n: v => `+${v}% de dano`, f: k => 4 + k * 1.1, p: 2 }, vida: { n: v => `+${v} de vida`, f: k => 9 + k * 4, p: .55 }, crit: { n: v => `+${v}% de chance crítica`, f: k => 3 + k * .35, p: 2.4 }, critd: { n: v => `+${v}% de dano crítico`, f: k => 10 + k * 2, p: .6 },
  velAtq: { n: v => `+${v}% de velocidade de ataque`, f: k => 4 + k * .5, p: 2 }, vel: { n: v => `+${v}% de velocidade`, f: k => 3 + k * .25, p: 1.6 }, furia: { n: v => `+${v}% de luz por golpe`, f: k => 8 + k * 1, p: .8 }, recarga: { n: v => `-${v}% de espera da Esquiva`, f: k => 3 + k * .35, p: 2 },
};
export function criaItem(rnd, nivel, { minRar = 0, esp } = {}) {
  let r = rnd() * 100, rar = 0; while (rar < 3 && (r -= RAR[rar].p) > 0) rar++; rar = Math.max(rar, minRar);
  const E = Object.keys(ESPACOS), e = esp || E[rnd() * 3 | 0], N = NOMES[e], v = .85 + rnd() * .3, it = { e, rar, nv: nivel, st: {} };
  if (e === 'arma') it.base = Math.round((6 + nivel * 2.4) * v * (1 + rar * .1)); if (e === 'arm') it.base = Math.round((9 + nivel * 4) * v * (1 + rar * .1)); if (e === 'anel') it.base = Math.round((12 + nivel * 5) * v * (1 + rar * .1));
  const A = Object.keys(AFIXOS); for (let n = 0; n < RAR[rar].q; n++) { const a = A.splice(rnd() * A.length | 0, 1)[0]; it.st[a] = Math.max(1, Math.round(AFIXOS[a].f(nivel) * (.75 + rnd() * .5))); }
  const L = Object.keys(ASPECTOS).filter(a => ASPECTOS[a].e === e); if (rar === 3) it.asp = L[rnd() * L.length | 0]; it.nome = `${N[rnd() * N.length | 0]} ${it.asp ? ASPECTOS[it.asp].n : ADJ[rnd() * ADJ.length | 0]}`;
  it.poder = Math.round(it.base * { arma: 5, arm: 2.4, anel: 1.4 }[e] + Object.entries(it.st).reduce((s, [a, q]) => s + q * AFIXOS[a].p, 0) + (it.asp ? 25 + nivel * 3 : 0)); return it;
}
export const linhas = it => [{ arma: `${it.base} de dano`, arm: `${it.base} de armadura`, anel: `+${it.base} de vida` }[it.e], ...Object.entries(it.st).map(([a, v]) => AFIXOS[a].n(v)), ...(it.asp ? [ASPECTOS[it.asp].t] : [])];
export const itemValido = i => !!i && ESPACOS[i.e] && RAR[i.rar] && Number.isFinite(i.base) && Number.isFinite(i.poder) && typeof i.nome === 'string' && i.nome.length < 60 && i.st && Object.entries(i.st).every(([a, v]) => AFIXOS[a] && Number.isFinite(v)) && (!i.asp || ASPECTOS[i.asp]);
export const MELHORIAS = {
  forca: { n: 'Força', t: '+12% de dano', max: 8 }, vigor: { n: 'Vigor', t: '+15% de vida máxima', max: 8 }, sede: { n: 'Zelo', t: 'Recupera 2% do dano causado como vida', max: 4 }, pressa: { n: 'Prontidão', t: 'A Esquiva volta 10% mais rápido', max: 4 },
  precisao: { n: 'Precisão', t: '+6% de chance crítica', max: 6 }, alcance: { n: 'Alcance', t: '+12% na área dos golpes', max: 4 }, furia: { n: 'Ímpeto', t: '+25% de luz por golpe', max: 4 }, folego: { n: 'Fôlego', t: '+1 carga de Esquiva', max: 2 }, espinhos: { n: 'Espinhos', t: 'Devolve metade do dano recebido de perto', max: 3 }, passo: { n: 'Passo leve', t: '+7% de velocidade', max: 3 },
};
