// Simulação pura do jogo: sem DOM nem Three.js. Passo fixo de 1/60 s.
import { GATE, buildGrid, flood, findPath, flowDir, clear, cellOf, cx, cz } from './nav.js';
import { mixin, zero, CROPS, PROD, LANDS, TREE, HENS, NIGHTLEN, TANK, CARGA, TAXA, COCHO } from './vida.js'; import { mixFora, ROVER, DUNAS, HP } from './fora.js';
export { CROPS, PROD };
export const DT = 1 / 60;
// níveis: cada área sobe com o que a pessoa faz e dá um ponto de habilidade. marks: o que o nível libera
export const SKILLS = {
  cultivo: { nome: 'Cultivo', de: 'Arar, plantar, regar e colher', marks: { 2: 'Repolho e segundo campo', 3: 'Tomate, galinhas e terceiro campo', 4: 'Milho e quarto campo', 5: 'Abóbora', 6: 'Redoma maior com o quinto campo', 7: 'Robô ajudante e Lumina, a primeira planta alienígena', 8: 'Sexto campo', 9: 'Vorácea, a planta que morde' } },
  combate: { nome: 'Combate', de: 'Derrubar insetos', marks: {} },
  explora: { nome: 'Exploração', de: 'Minerar, desmontar e cavar', marks: {} },
};
export const MAXLV = 10, XP = n => Math.round(120 * n ** 1.35 / 10) * 10; // do nível n ao n+1
export const ENEMY = {
  operario: { hp: 22, v: 2.6, r: .6, dmg: 3 }, corredor: { hp: 14, v: 5, r: .55, dmg: 6 },
  corrosivo: { hp: 36, v: 2, r: .75, dmg: 14 }, gigante: { hp: 1350, v: 1.5, r: 2.3, dmg: 32 }, ninho: { hp: 1700, v: 0, r: 2.3, dmg: 0 },
};
// ataques: [guerreiros, saltadores, cuspidores, gigante]. O gigante vem nos dias 4, 7 e 10; a campanha fecha no 10
const DAYS = [[14, 4, 0, 0], [18, 7, 3, 0], [22, 9, 5, 0], [20, 9, 5, 1], [30, 14, 8, 0], [35, 18, 11, 0], [33, 17, 11, 1], [44, 23, 15, 0], [48, 26, 18, 0], [46, 25, 17, 1]];
export const LAST = DAYS.length;
// n: quantidade de insetos. dmg: força deles. calm: duração do dia. pay: preço de venda
export const DIFF = { calmo: { nome: 'Tranquilo', n: .7, dmg: .65, calm: 1.2, pay: 1 }, normal: { nome: 'Normal', n: 1, dmg: 1, calm: 1, pay: 1 }, dificil: { nome: 'Difícil', n: 1.38, dmg: 1.35, calm: .9, pay: 1.15 } };
// custo por nível: [créditos, sucata, quitina]
export const UPG = {
  power: { nome: 'Canhão', fx: ['+30% de dano', '+60% de dano', 'Dano em dobro'], cost: [[150, 6, 12], [360, 12, 24], [800, 20, 45]] },
  cool: { nome: 'Radiador', fx: ['Esfria 40% mais rápido', 'Esfria 80% mais rápido', 'Esfria 130% mais rápido'], cost: [[130, 6, 10], [320, 10, 20], [720, 16, 40]] },
  blind: { nome: 'Blindagem', fx: ['+20% de integridade', '+40% de integridade', '+60% de integridade'], cost: [[140, 10, 8], [340, 18, 18], [780, 28, 36]] },
  motor: { nome: 'Motor', fx: ['+10% de velocidade, impulso mais frequente', '+20% de velocidade, impulso mais frequente', '+30% de velocidade, impulso mais frequente'], cost: [[120, 8, 6], [300, 14, 14], [680, 20, 30]] },
  pulso: { nome: 'Pulso', fx: ['Onda maior e mais forte', 'Onda maior, recarga mais curta', 'Onda máxima'], cost: [[130, 5, 12], [320, 10, 24], [720, 16, 45]] },
  agro: { nome: 'Pá agrícola', fx: ['Pá mais larga: +45% de alcance', 'Irrigador: a pá também rega', 'Semeadeira: a pá também planta'], cost: [[140, 6, 0], [340, 10, 10], [760, 16, 25]] },
  broca: { nome: 'Broca do meca', fx: ['O Ferrugem minera e desmonta fora do domo', 'Cada jazida rende 2 cristais'], cost: [[200, 12, 10], [480, 20, 25]] },
};
export const MK = [0, 3, 7, 12, 18]; // melhorias somadas para cada modelo do Ferrugem
export const TOOLS = { enxada: { nome: 'Enxada', faz: 'arar' }, semente: { nome: 'Semente', faz: 'plantar' }, regador: { nome: 'Regador', faz: 'regar' }, cesto: { nome: 'Cesto', faz: 'colher' } };
const TOOL_FOR = { arar: 'enxada', plantar: 'semente', regar: 'regador', colher: 'cesto' };
// cost: pedir pronto (créditos). build: construir [sucata, quitina, cristais]. gear: equipamento único
export const ITEMS = {
  cristal: { nome: 'Cristal', fx: 'Alimenta o gerador: abastece e recupera o campo de força', cost: 30, n: 1 },
  metal: { nome: 'Sucata', fx: 'Dez peças para construir e melhorar o Ferrugem. Lá fora sai de graça', cost: 70, n: 10 },
  ...Object.fromEntries(Object.entries(CROPS).map(([k, c]) => ['sem_' + k, { nome: 'Semente de ' + c.nome.toLowerCase(), fx: c.bonus || { trigo: 'A mais rápida, e devolve bastante semente', repolho: 'Um dia a mais que o trigo, por quase o dobro', tomate: 'Pede paciência e paga bem', milho: 'Três dias, com preço melhor que o repolho', abobora: 'A mais demorada das comuns, e a mais cara' }[k], cost: c.seed, n: 1, seed: k, lv: c.lv }])),
  agua: { nome: 'Carga de água', fx: 'Mais 80 no tanque da fazenda, que enche o regador e o bebedouro', cost: 28, n: 1 },
  racao: { nome: 'Ração para vacas', fx: 'Dez porções. As duas vacas comem duas por dia. Trigo colhido também serve', cost: 30, n: 10 },
  quirera: { nome: 'Milho para aves', fx: 'Doze porções para pintinhos e galinhas. Sementes do estoque também servem', cost: 24, n: 12, lv: 3 },
  pintinho: { nome: 'Pintinho', fx: 'Vai para o galinheiro. Alimentado por três dias, vira galinha e bota dois ovos por dia', cost: 90, n: 1, lv: 3 },
  robo: { nome: 'Robô ajudante', fx: 'Ara, planta, rega, colhe e cuida dos animais sozinho. Guarda tudo no celeiro', cost: 2800, n: 1, lv: 7, land: 4, gear: 1 },
  traje: { nome: 'Exotraje', fx: 'Protege você quando a redoma quebra, e dá ar para andar lá fora', cost: 220, n: 1, gear: 1 },
  perfuratriz: { nome: 'Perfuratriz', fx: 'Ferramenta para minerar cristal e desmontar satélites e naves caídas', cost: 140, n: 1, gear: 1 },
  jipe: { nome: 'Veículo de exploração', fx: 'Abre as dunas além da redoma. Anda o dobro de você e leva quatro minutos de ar', cost: 850, n: 1, gear: 1, pre: ['traje', 'perfuratriz'] },
  pump: { nome: 'Escopeta pump', fx: 'Arma a pé. Forte de perto, empurra os insetos. 5 cartuchos', cost: 160, n: 1, gear: 1 },
  laser: { nome: 'Arma laser', fx: 'Arma a pé. Feixe longo que atravessa vários insetos', cost: 450, build: [15, 30, 3], n: 1, gear: 1 },
  torreta: { nome: 'Torreta', fx: 'Você escolhe onde instalar. Máximo de 3', cost: 200, build: [12, 10, 0], n: 1 },
  kit: { nome: 'Kit de reparo', fx: 'Religa o Ferrugem na hora se ele quebrar', cost: 70, build: [5, 6, 0], n: 1 },
  adubo: { nome: 'Adubo', fx: 'As próximas 16 sementes amadurecem um dia antes', cost: 45, build: [0, 6, 0], n: 16 },
  tanque: { nome: 'Tanque extra', fx: 'O exotraje passa de 45 para 80 segundos de ar', build: [8, 12, 0], n: 1, gear: 1 },
};
export const CRYSTAL = 25, AIR = 45, DRAIN = .15, MAX_TURRETS = 3, MINE_HITS = 4, MAG = 5;
const CHIT = { operario: 1, corredor: 1, corrosivo: 2, gigante: 15 };
export const BASKET = 90, CAN = 36, MECH_HP = 220, GEN_HP = 300, PULSE_R = 7.5, REPAIR = .4;
export const CELL = 1.25;
export const PLACES = {
  casa: { x: -10, z: -6.2, nome: 'Casa' }, celeiro: { x: 12, z: -7, nome: 'Celeiro' }, foguete: { x: 21, z: 25, nome: 'Foguete' }, entrega: { x: -4.4, z: 5, nome: 'Entrega' }, silo: { x: 6, z: -8.9, nome: 'Silo' },
  oficina: { x: -6, z: 13, nome: 'Oficina' }, gerador: { x: 0, z: 2.4, nome: 'Gerador' }, vacas: { x: 20.5, z: -8.5, nome: 'Vacas' },
  cocho: { x: 21.6, z: -5.1, nome: 'Cocho' }, garagem: { x: -27, z: 6.5, nome: 'Garagem' },
  agua: { x: -3.4, z: 10, nome: 'Água' }, galinheiro: { x: -14.5, z: 26, nome: 'Galinheiro' }, robo: { x: 8.6, z: -5.6, nome: 'Robô' },
};
export const TREES = [[-16.5, -12], [-17, -6.5], [-4.8, -14], [-15.5, -17], [-20, -10], [0, -19], [-20, 4], [-19, 14], [14, -18], [25, -18]];
export const COWS = [[20, -11], [23, -7.5]];
export const WRECK = { satelite: { nome: 'Satélite', hp: 5, r: 1.1, metal: 10, cash: [20, 45] }, nave: { nome: 'Nave caída', hp: 8, r: 2, metal: 18, cash: [60, 110] }, cargueiro: { nome: 'Cargueiro', hp: 14, r: 2.7, metal: 36, cash: [150, 260] } };
// n: quanto já foi feito. at: para onde a seta aponta. pay: prêmio em créditos
const plot = s => ({ x: s.lay.plots[0][0], z: s.lay.plots[0][1] }), out = (s, L) => s.outside(s.in ? s.m : s.p) ? L.find(n => n.hp > 0 && !n.fall) : { x: -s.R, z: 0 }, S = k => s => s.stats[k];
export const TASKS = [
  { id: 'arar', g: 'Primeiros passos', nome: 'Are 8 quadrados', fx: 'Com a enxada na mão, toque em um quadrado do canteiro perto de você, ou use o botão amarelo.', max: 8, pay: 10, n: S('arado'), at: plot },
  { id: 'plantar', g: 'Primeiros passos', nome: 'Plante 8 sementes', fx: 'Abra a roda de ferramentas, escolha o trigo e plante na terra arada. Cada planta gasta uma semente.', max: 8, pay: 10, n: S('plantado'), at: plot },
  { id: 'regar', g: 'Primeiros passos', nome: 'Regue 8 plantas', fx: 'Toda planta bebe uma vez por dia. Só cresce de um dia para o outro se foi regada. O regador enche no tanque, ao lado da lavoura.', max: 8, pay: 15, n: S('regado'), at: s => s.can ? s.cells.find(c => c.s === 2 && !c.w && c.g < 1) : PLACES.agua },
  { id: 'colher', g: 'Primeiros passos', nome: 'Colha 8 plantas', fx: 'Estrela em cima quer dizer madura. Use o cesto.', max: 8, pay: 20, n: S('colhidas'), at: s => s.cells.find(c => c.s === 2 && c.g >= 1) },
  { id: 'vender', g: 'Primeiros passos', nome: 'Lance o foguete', fx: 'Leve a colheita ao foguete, no canto do mapa, escolha o que vender e lance. Ele faz uma viagem por dia.', max: 1, pay: 20, n: S('lancado'), at: () => PLACES.foguete },
  { id: 'embarcar', g: 'Primeiros passos', nome: 'Entre no Ferrugem', fx: 'O meca ara e colhe fileiras inteiras, e é a sua defesa à noite.', max: 1, pay: 10, n: S('embarques'), at: s => s.m },
  { id: 'nivel', g: 'Primeiros passos', nome: 'Suba um nível', fx: 'Tudo o que você faz rende experiência. Veja na aba Níveis o que cada um libera.', max: 1, pay: 20, n: s => s.rank - 1 },
  { id: 'hab', g: 'Primeiros passos', nome: 'Escolha uma habilidade', fx: 'Cada nível dá um ponto. Gaste na aba Habilidades.', max: 1, pay: 20, n: s => Object.keys(s.skill).length },
  { id: 'mercado', g: 'Fazenda', nome: 'Ganhe 500 créditos', fx: 'Os preços mudam todo dia. Veja a cotação e guarde no celeiro o que estiver barato.', max: 500, pay: 60, n: S('ganho') },
  { id: 'campo2', g: 'Fazenda', nome: 'Compre o segundo campo', fx: 'Libera no nível 2 de Cultivo. Vá até a placa no terreno ou use a aba Fazenda.', max: 2, pay: 40, n: s => s.land },
  { id: 'campo4', g: 'Fazenda', nome: 'Tenha quatro campos', fx: 'Cada campo novo também aumenta quanto o mercado compra por dia.', max: 4, pay: 150, n: s => s.land },
  { id: 'galinha', g: 'Fazenda', nome: 'Crie duas galinhas', fx: 'Peça pintinhos e dê comida todo dia. Em três dias alimentados, viram galinhas.', max: 2, pay: 120, n: S('galinhas') },
  { id: 'vacas', g: 'Fazenda', nome: 'Cuide dos animais 6 vezes', fx: 'Encha o bebedouro e o cocho das vacas todo dia, e dê comida às aves. Vaca bem cuidada rende até três de leite.', max: 6, pay: 60, n: S('cuidados'), at: s => s.trough.agua && s.trough.racao ? null : PLACES.cocho },
  { id: 'alien', g: 'Fazenda', nome: 'Colha 10 plantas alienígenas', fx: 'A Lumina libera no nível 7 de Cultivo.', max: 10, pay: 400, n: S('aliens') },
  { id: 'robo', g: 'Fazenda', nome: 'Contrate o robô ajudante', fx: 'Precisa do nível 7 de Cultivo e de quatro campos.', max: 1, pay: 300, n: s => +!!s.helper },
  { id: 'caro', g: 'Fazenda', nome: 'Colha 100 plantas', fx: 'Tomate rende mais por quadrado; trigo amadurece antes.', max: 100, pay: 90, n: S('colhidas') },
  { id: 'sementes', g: 'Fazenda', nome: 'Colete 60 sementes', fx: 'Cada colheita devolve de uma a quatro. Vale o total coletado: pode plantar à vontade.', max: 60, pay: 50, n: S('sementes') },
  { id: 'modulo', g: 'Fazenda', nome: 'Aumente a redoma', fx: 'O quinto campo traz uma redoma maior. Precisa do nível 6 de Cultivo.', max: 1, pay: 100, n: s => +s.exp },
  { id: 'rico', g: 'Fazenda', nome: 'Ganhe 5.000 créditos', fx: 'Some tudo o que o foguete já pagou.', max: 5000, pay: 300, n: S('ganho') },
  { id: 'noite', g: 'Defesa', nome: 'Vença a primeira noite', fx: 'Derrube os insetos e feche o campo de força com cristais.', max: 1, pay: 50, n: S('noites') },
  { id: 'abater', g: 'Defesa', nome: 'Derrube 60 insetos', fx: 'Atire em rajadas para não superaquecer.', max: 60, pay: 60, n: S('kills') },
  { id: 'torreta', g: 'Defesa', nome: 'Instale uma torreta', fx: 'Construa ou peça no menu e escolha o lugar.', max: 1, pay: 50, n: s => s.turrets.length },
  { id: 'arma', g: 'Defesa', nome: 'Consiga uma arma a pé', fx: 'Escopeta ou laser. Dá para lutar fora do Ferrugem.', max: 1, pay: 40, n: s => s.gear.pump || s.gear.laser },
  { id: 'gigante', g: 'Defesa', nome: 'Derrube um gigante', fx: 'Ele chega no dia 4. Desvie da investida e acerte o núcleo exposto.', max: 1, pay: 200, n: S('gigantes') },
  { id: 'contratos', g: 'Defesa', nome: 'Cumpra 5 contratos', fx: 'Dá para levar três ao mesmo tempo, e o mesmo inseto conta para todos.', max: 5, pay: 200, n: S('contratos') },
  { id: 'traje', g: 'Fora da redoma', nome: 'Prepare-se para sair', fx: 'A comporta só abre com o exotraje e a perfuratriz.', max: 2, pay: 50, n: s => s.gear.traje + s.gear.perfuratriz },
  { id: 'cristal', g: 'Fora da redoma', nome: 'Minere 3 cristais', fx: 'Jazidas azuis do lado oeste. Olho no ar do traje.', max: 3, pay: 40, n: S('minerado'), at: s => s.canGo() ? out(s, s.nodes) : null },
  { id: 'satelite', g: 'Fora da redoma', nome: 'Desmonte um satélite', fx: 'Todo dia tem um caído lá fora. No mapa ele é o ponto laranja.', max: 1, pay: 50, n: S('satelites'), at: s => s.canGo() ? out(s, s.wrecks) : null },
  { id: 'nave', g: 'Fora da redoma', nome: 'Desmonte uma nave', fx: 'Caem de vez em quando, mais longe da comporta. Trazem muita sucata e um item.', max: 1, pay: 100, n: S('naves'), at: s => s.canGo() ? out(s, s.wrecks) : null },
  { id: 'jipe', g: 'Fora da redoma', nome: 'Compre o veículo', fx: 'Com ele você chega às dunas, onde há jazidas grandes e cargueiros caídos.', max: 1, pay: 150, n: s => s.gear.jipe },
  { id: 'ninho', g: 'Fora da redoma', nome: 'Destrua um ninho', fx: 'Aceite o contrato do ninho e siga o ponto vermelho no mapa. Leve o Ferrugem ou uma boa arma.', max: 1, pay: 250, n: S('ninhos'), at: s => s.nest },
  { id: 'melhorar', g: 'Ferrugem', nome: 'Faça uma melhoria', fx: 'Na aba Ferrugem, com créditos, sucata e quitina.', max: 1, pay: 40, n: s => s.mkN },
  { id: 'mk2', g: 'Ferrugem', nome: 'Chegue ao Mk 2', fx: 'Três melhorias somadas.', max: 3, pay: 120, n: s => s.mkN },
  { id: 'mk3', g: 'Ferrugem', nome: 'Chegue ao Mk 3', fx: 'Sete melhorias somadas.', max: 7, pay: 250, n: s => s.mkN },
  { id: 'nivel15', g: 'Ferrugem', nome: 'Chegue ao nível 15', fx: 'Some os níveis de Cultivo, Combate e Exploração.', max: 15, pay: 300, n: s => s.rank },
  { id: 'dez', g: 'Ferrugem', nome: 'Sobreviva 10 noites', fx: 'A décima traz o gigante mais forte.', max: 10, pay: 500, n: S('noites') },
];
// objetivos que andam juntos: fazer um também adianta os outros
const SYN = [['colher', 'caro', 'sementes', 'alien', 'nivel', 'nivel15'], ['noite', 'abater', 'gigante', 'contratos', 'dez', 'nivel15'], ['vender', 'mercado', 'rico'], ['cristal', 'satelite', 'nave', 'jipe', 'ninho', 'nivel15'], ['galinha', 'vacas'], ['melhorar', 'mk2', 'mk3'], ['campo2', 'campo4', 'modulo'], ['arar', 'plantar', 'regar', 'nivel']];
export const synergy = id => [...new Set(SYN.filter(g => g.includes(id)).flat())].filter(k => k !== id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
const angd = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const radius = exp => exp ? 43 : 38, outer = (exp, far) => far ? radius(exp) + DUNAS : Math.min(radius(exp) + 12, 51);

export function layout(exp, land = exp ? 6 : 4) {
  const boxes = [], circles = [], fences = [];
  const box = (x, z, hw, hd, tall = true) => boxes.push({ x, z, hw, hd, tall });
  box(-10, -10.4, 3.1, 2.9); box(12, -11, 3.3, 2.5); box(-11, 9, 4.1, 3.1);
  circles.push({ x: 6, z: -11.5, r: 1.9, tall: true }, { x: 0, z: 0, r: 1.6, tall: true }, { x: 21, z: 25, r: 1.7, tall: true });
  for (const [x, z] of TREES) circles.push({ x, z, r: .4, tall: true });
  for (const [x, z] of COWS) circles.push({ x, z, r: .8 });
  // cercas: lado, com um portão de 5 m no intervalo [g0,g1]
  const line = (x0, z0, x1, z1, g0, g1) => {
    const h = z0 === z1, a = h ? x0 : z0, b = h ? x1 : z1;
    const seg = (p, q) => { if (q - p < .1) return; fences.push({ h, p, q, c: h ? z0 : x0 }); h ? box((p + q) / 2, z0, (q - p) / 2, .12, false) : box(x0, (p + q) / 2, .12, (q - p) / 2, false); };
    if (g0 === undefined) seg(a, b); else { seg(a, g0); seg(g1, b); }
  };
  const e = exp ? 24.5 : 17;
  line(3, 3, e, 3, 7.5, 12.5); line(3, 17, e, 17, 7.5, 12.5); line(3, 3, 3, 17, 7.5, 12.5); line(e, 3, e, 17, exp ? 7.5 : undefined, exp ? 12.5 : undefined);
  line(17.5, -14, 25.5, -14); line(17.5, -4, 25.5, -4); line(25.5, -14, 25.5, -4); line(17.5, -14, 17.5, -4, -11, -6);
  circles.push({ x: -3.4, z: 10, r: 1.25, tall: true }); box(-14.5, 26, 1.25, .95); line(-17, 21, -7, 21, -13, -9); line(-17, 28.5, -7, 28.5); line(-17, 21, -17, 28.5); line(-7, 21, -7, 28.5); box(21.6, -5, 1.5, .4, false);
  // pedras grandes das dunas: sempre nos mesmos lugares
  const rocks = []; { let q = 91; const r = () => (q = q * 16807 % 2147483647) / 2147483647, n = outer(exp); for (let k = 0; rocks.length < 38 && k < 900; k++) { const a = r() * TAU, d = n + 5 + r() * (DUNAS - 20), x = Math.cos(a) * d, z = Math.sin(a) * d, s = .9 + r() * r() * 2.6; if ((x < 0 && Math.abs(z) < 6) || rocks.some(o => Math.hypot(o.x - x, o.z - z) < o.r + s + 6)) continue; rocks.push({ x, z, r: s }); } }
  const all = [[6.4, 6.4], [13.6, 6.4], [6.4, 13.6], [13.6, 13.6], [20.9, 6.4], [20.9, 13.6]], plots = all.slice(0, land), next = land < (exp ? 6 : 4) ? all[land] : null;
  return { next, all: exp ? all : all.slice(0, 4), boxes, circles, fences, plots, rocks };
}

export class Sim {
  constructor(o = {}) {
    this.seed = (o.seed ?? (Math.random() * 1e9)) | 0; this.ev = []; this.quick = !!o.quick; this.assist = o.assist ?? 1; this.sig = '';
    this.day = 1; this.dif = DIFF[o.dif] ? o.dif : 'normal'; this.money = 80; this.sold = {}; this.dem = ''; this.task = o.quick ? '' : 'arar'; this.done = {}; this.seeds = { ...Object.fromEntries(Object.keys(CROPS).map(k => [k, 0])), trigo: 20 }; this.lv = { cultivo: 1, combate: 1, explora: 1 }; this.xp = { cultivo: 0, combate: 0, explora: 0 }; this.novo = {}; this.wrecks = []; this.basket = zero(); this.store = zero(); this.land = o.quick ? 4 : o.land || 1; this.exp = this.land > 4; this.quote = {}; this.hist = {}; this.flown = false; this.hens = []; this.eggs = 0; this.helper = null; this.tired = 0; this.pts = 0; this.skill = {}; this.ct = { on: {}, done: {} }; this.night = []; this.tank = 160; this.cow = COWS.map(() => 2); this.trough = { agua: 0, racao: 0 }; this.fed = 0; this.divida = 0; this.hp = HP; this.hpT = this.hurtT = this.grace = 0; this.rover = null; this.drv = false; this.nest = null; this.nestDay = 0;
    this.can = this.canMax; this.up = { power: 0, cool: 0, blind: 0, motor: 0, pulso: 0, agro: 0, broca: 0 }; this.metal = 8; this.quit = 0; this.gear = { traje: 0, perfuratriz: 0, pump: 0, laser: 0, tanque: 0, jipe: 0 }; this.arma = ''; this.crop = 'trigo'; this.genHp = GEN_HP; this.mechHp = MECH_HP;
    this.tool = 'enxada'; this.fuel = 60; this.cris = 3; this.air = AIR; this.inv = { adubo: 0, kit: 0, torreta: 0, racao: 4, quirera: 0 }; this.turrets = []; this.order = null; this.rocket = { st: 'solo', t: 0, y: 0, cargo: zero() };
    this.plots = []; this.stats = { kills: 0, colhidas: 0, ganho: 0, arado: 0, plantado: 0, regado: 0, lancado: 0, embarques: 0, minerado: 0, satelites: 0, naves: 0, noites: 0, gigantes: 0, sucata: 0, sementes: 0, aliens: 0, galinhas: 0, ovos: 0, contratos: 0, cuidados: 0, ninhos: 0, limpas: 0, intactas: 0, k_operario: 0, k_corredor: 0, k_corrosivo: 0, k_pe: 0, k_pulso: 0, k_torreta: 0 };
    this.p = { x: 1.5, z: 5, vx: 0, vz: 0, dir: 0, stun: 0 };
    this.m = { x: -11, z: 15, vx: 0, vz: 0, dir: 0, aim: 0, heat: 0, hot: false, spin: 0, cd: 0, dash: 0, dashCd: 0, pulseCd: 0, hitT: 0, coolT: 0 };
    this.bolt = { x: 3, z: 6, dir: 0, v: 0, path: null, repath: 0, lost: 0, mode: 'seguir', bark: 0 };
    this.in = false; this.time = 0;
    if (o.save) this.load(o.save);
    if (!this.hist.trigo) { for (let i = 0; i < 5; i++) this.rollMarket(); }
    this.rebuild(); this.startDay(true); if (!o.save && !this.quick) this.ct.on.c15 = 0;
    if (o.heranca) this.cells.slice(0, 8).forEach(c => Object.assign(c, { s: 2, crop: 'trigo', g: 1, d: 2, ripe: true })); // quem cuidava daqui deixou meio campo pronto
    if (this.quick) this.setupQuick(); else if (!o.save) this.teach('inicio');
  }
  rnd() { let t = this.seed = (this.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  emit(t, d = {}) { this.ev.push({ t, ...d }); }
  say(msg, kind = '') { this.emit('toast', { msg, kind }); }
  rebuild() {
    this.R = radius(this.exp); this.NEAR = outer(this.exp); this.OUT = outer(this.exp, this.far); this.lay = layout(this.exp, this.land);
    while (this.plots.length < this.lay.plots.length) this.plots.push({ cells: Array.from({ length: 16 }, () => ({ s: 0, crop: '', g: 0, d: 0, w: false, hp: 1 })) });
    const C = this.far ? [...this.lay.circles, ...this.lay.rocks] : this.lay.circles; this.gS = buildGrid(this.lay.boxes, C, .5, this.R, this.OUT); this.gB = buildGrid(this.lay.boxes, C, 1.15, this.R, this.OUT);
    this.gI = this.gS.slice(); for (let i = 0; i < this.gI.length; i++) if (Math.hypot(cx(i), cz(i)) > this.R) this.gI[i] = 1; // só o lado de dentro: é onde o enxame procura caminho
    this.flows = {}; this.cells = [];
    this.plots.forEach((pl, pi) => pl.cells.forEach((c, i) => { const [px, pz] = this.lay.plots[pi]; c.x = px + ((i % 4) - 1.5) * CELL; c.z = pz + ((i >> 2) - 1.5) * CELL; c.pi = pi; this.cells.push(c); }));
  }
  flow(key, x, z) { return this.flows[key] ||= flood(this.gI, x, z); }
  save() {
    const { day, money, basket, store, can, up, exp, crop, genHp, mechHp, stats, seed, fuel, cris, inv, tool, metal, quit, gear, arma, dif, dem, sold, task, done, seeds, lv, xp, novo, land, quote, hist, flown, hens, eggs, tired, pts, skill, ct, night, tank, cow, trough, fed, divida, hp, nestDay } = this, nest = this.nest && (({ x, z, lv, hp, res, q }) => ({ x, z, lv, hp, res, q }))(this.nest), helper = this.helper && { x: this.helper.x, z: this.helper.z, on: this.helper.on, crop: this.helper.crop };
    return JSON.parse(JSON.stringify({ v: 1, day, money, basket, store, can, up, exp, crop, genHp, mechHp, stats, seed, fuel, cris, inv, tool, metal, quit, gear, arma, dif, dem, sold, task, done, seeds, lv, xp, novo, land, quote, hist, flown, hens, eggs, tired, pts, skill, ct, night, tank, cow, trough, fed, divida, hp, nestDay, nest, helper, turrets: this.turrets.map(t => ({ x: t.x, z: t.z })), order: this.order && this.order.st !== 'sobe' ? { items: this.order.items } : null, cargo: this.rocket.st === 'solo' ? this.rocket.cargo : null, cells: this.cells.map(c => [c.s, c.crop, +c.g.toFixed(3), c.w ? 1 : 0, +c.hp.toFixed(2), c.f ? 1 : 0, c.d]) }));
  }
  load(s) {
    for (const k of ['day', 'money', 'can', 'exp', 'crop', 'genHp', 'mechHp', 'seed', 'fuel', 'cris', 'tool', 'metal', 'quit', 'arma', 'dif', 'dem', 'task', 'land', 'quote', 'hist', 'flown', 'hens', 'eggs', 'tired', 'pts', 'skill', 'ct', 'night', 'tank', 'cow', 'trough', 'fed', 'divida', 'hp', 'nestDay']) if (s[k] !== undefined) this[k] = s[k];
    if (!s.land) { this.land = s.cells.length / 16; this.exp = this.land > 4; this.pts = s.lv ? s.lv.cultivo + s.lv.combate + s.lv.explora - 3 : 0; } this.helper = s.helper ? this.newRobot(s.helper) : null; if (!DIFF[this.dif]) this.dif = 'normal'; this.sold = { ...s.sold }; this.done = { ...s.done }; this.novo = { ...s.novo };
    for (const k of ['basket', 'store', 'up', 'stats', 'inv', 'gear', 'seeds', 'lv', 'xp']) this[k] = { ...this[k], ...s[k] };
    this.turrets = (s.turrets || []).map(t => ({ ...t, cd: 0, aim: 0 })); this.order = null; if (s.order) this.grant(s.order.items); this.rocket = { st: 'solo', t: 0, y: 0, cargo: zero() }; for (const k in s.cargo || {}) this.store[k] += s.cargo[k];
    this.plots = []; for (let i = 0; i < s.cells.length; i += 16) this.plots.push({ cells: s.cells.slice(i, i + 16).map(a => ({ s: a[0], crop: a[1], g: a[2], w: !!a[3], hp: a[4], f: !!a[5], ripe: a[2] >= 1, d: a[6] ?? (a[0] === 2 ? Math.floor(a[2] * CROPS[a[1]].dias) : 0) })) });
    if (!s.seeds) { // salvo de antes das sementes e dos níveis: recebe um estoque e os níveis do que já fez
      Object.assign(this.seeds, { trigo: 24, repolho: 12, tomate: 8 }); const t = this.stats; this.gainXp('cultivo', t.colhidas * 9, 1); this.gainXp('combate', t.kills * 12, 1); this.gainXp('explora', (t.minerado || 0) * 50 + (t.satelites || 0) * 160 + (t.naves || 0) * 300, 1); this.lv.cultivo = Math.max(this.lv.cultivo, this.day > 1 ? 4 : 1); this.pts = this.rank - 1;
    }
    this.trough = { ...this.trough }; this.nest = s.nest ? { ...s.nest, on: false, t: 1, e: null } : null; this.drv = false; this.rover = this.gear.jipe ? this.newRover() : null; this.farDay = 0; this.grace = this.hurtT = this.hpT = 0; if (s.tank === undefined && s.v) this.tank = TANK; // versões sem tanque finito começam com ele cheio
    if (!s.ct) this.ct.on.c15 = this.stats.kills || 0;
    if (!s.land) { const t = this.stats; t.sementes = Math.round(t.colhidas * 1.7); t.k_operario = t.kills; }
    if (!s.done) { // salvo de versão anterior: o que já foi feito entra marcado, sem prêmio
      const t = this.stats, n = t.colhidas; Object.assign(t, { arado: n, plantado: n, regado: n, lancado: t.ganho ? 1 : 0, noites: this.day - 1, embarques: this.day > 1 ? 1 : 0 }); this.task = ''; this.done = {}; for (const k of TASKS) if (k.n(this) >= k.max) this.done[k.id] = 1;
    }
  }
  conf() { const D = this.D, d = DAYS[Math.min(this.day, LAST) - 1], k = D.n * (this.day > LAST ? 1 + (this.day - LAST) * .1 : 1), [o, c, a, g] = d.map(n => Math.round(n * k)); return { calm: Math.max(220, 260 - this.day * 4) * D.calm, over: 32 + Math.min(this.day, 10) * 1.5, gap: Math.min(4, 2.2 + this.day * .25), waves: { operario: o, corredor: c, corrosivo: a, gigante: this.day > LAST ? (this.day % 3 === 1 ? 1 : 0) : g ? 1 : 0 } }; }
  // hora simulada pela redoma: o dia vai das 6h às 18h30, o alerta é o anoitecer e a invasão corre noite adentro
  get hour() { const q = this.len ? 1 - clamp(this.t / this.len, 0, 1) : 0; return this.phase === 'dia' ? 6 + 12.5 * q : this.phase === 'alerta' ? 18.5 + 1.5 * q : this.phase === 'invasao' || this.phase === 'derrota' ? 20 + 3 * Math.min(1, this.it / (this.cf.over + 15)) : (23 + (this.quick ? 0 : 7 * q)) % 24; }
  get D() { return DIFF[this.dif]; }
  startDay(first, slept = true) {
    if (!first) this.rollMarket();
    this.phase = 'dia'; this.cf = this.conf(); this.t = this.cf.calm * (first ? 1 : .94 + this.rnd() * .12); this.len = this.t;
    this.enemies = []; this.bullets = []; this.acid = []; this.queue = []; this.dig = null; this.digT = 14; this.milk = this.cow.map(h => h > 0); this.farDay = 0; if (this.nest) { Object.assign(this.nest, { on: false, e: null, res: 32 + this.nest.lv * 9 }); } if (this.rover && (first || slept)) { this.rover = this.newRover(); this.drv = false; } this.breach = null; this.hold = 0; this.route = null; this.lost = 0; this.pick = null; this.report = null; this.work = { t: 0, type: null, idle: 0, cd: 0 }; this.air = this.airMax; this.gun = { cd: 0, mag: this.magMax, rl: 0, en: 1, dead: false, aimT: 0 }; this.ray = null; this.nodes = []; for (let k = 0; this.nodes.length < 6 && k < 200; k++) { const a = Math.PI + (this.rnd() - .5) * 2.4, r = this.R + 3 + this.rnd() * (this.NEAR - this.R - 5), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z) > 2 && !this.nodes.some(n => Math.hypot(n.x - x, n.z - z) < 2.5)) this.nodes.push({ x, z, hp: MINE_HITS }); }
    this.wrecks = []; if (!this.quick) { this.addWreck('satelite', 1); this.addFar(); this.fallT = this.t * (.35 + this.rnd() * .25); }
    this.nid = this.nid || 1; if (!this.quick && (!first || !this.night.length)) this.rollNight();
    if (!first && slept) { this.in = false; Object.assign(this.p, { x: -10, z: -5, vx: 0, vz: 0, dir: 0, stun: 0 }); this.unstick(); Object.assign(this.bolt, { x: -8.5, z: -4.5, path: null }); }
  }
  // ------------------------------------------------ progressão
  newRobot(o = {}) { return { ...PLACES.robo, dir: 0, v: 0, w: 0, think: 0, job: null, path: null, act: '', crop: '', ...o, on: { arar: 1, plantar: 1, regar: 1, colher: 1, animais: 1, ...o.on } }; }
  cropOk(k) { return this.quick || this.lv.cultivo >= CROPS[k].lv; }
  gainXp(k, n, quiet) { // sobe quantos níveis couberem; quiet: sem aviso, para salvos antigos
    if (this.quick || this.lv[k] >= MAXLV) return; this.xp[k] += n; while (this.lv[k] < MAXLV && this.xp[k] >= XP(this.lv[k])) { this.xp[k] -= XP(this.lv[k]); this.lv[k]++; this.pts++; if (!quiet) { this.teach('habilidades'); this.emit('level', { k, n: this.lv[k] }); } } if (this.lv[k] >= MAXLV) this.xp[k] = 0;
  }
  get rank() { return this.lv.cultivo + this.lv.combate + this.lv.explora - 2; }
  get canMax() { return CAN + 16 * this.sk('regador'); }
  get bagMax() { return BASKET + 30 * this.sk('cesta'); }
  get magMax() { return this.sk('pente') ? 7 : MAG; }
  get atk() { return 1 + .08 * this.sk('dano'); }
  // guia: marca um assunto como novidade na primeira vez que ele aparece
  teach(id) { if (!this.quick && !this.novo[id]) this.novo[id] = 1; }
  get mkN() { let n = 0; for (const k in this.up) n += this.up[k]; return n; }
  get mk() { const n = this.mkN; let i = 0; while (i < MK.length - 1 && n >= MK[i + 1]) i++; return i; }
  get mechMax() { return Math.round(MECH_HP * (1 + .2 * this.up.blind)) + this.mk * 15; }
  get dmg() { return 10 * [1, 1.3, 1.6, 2][this.up.power] * (1 + this.mk * .06) * this.atk; }
  get coolK() { return [1, 1.4, 1.8, 2.3][this.up.cool]; }
  get dashMax() { return 3.2 * (1 - .15 * this.up.motor); }
  get pulseMax() { return (8 - 1.2 * this.up.pulso) * (this.sk('pulsar') ? .8 : 1); }
  get pulseR() { return PULSE_R * (1 + .15 * this.up.pulso); }
  get airMax() { return (this.gear.tanque ? 80 : AIR) * (1 + .12 * this.sk('folego')); }
  get calm() { return this.phase === 'dia' || this.phase === 'calma'; }
  canGo() { return !!(this.gear.traje && this.gear.perfuratriz); }
  armed() { return !this.in && !this.drv && !!this.arma && !!this.gear[this.arma] && (this.phase === 'alerta' || this.phase === 'invasao' || this.wild()); }
  wild() { return this.calm && this.enemies.length > 0; }
  newRover() { return { x: PLACES.garagem.x, z: PLACES.garagem.z, dir: -Math.PI / 2, v: 0, giro: 0, ar: ROVER.ar }; }
  unstick() { Object.assign(this.m, { vx: 0, vz: 0, heat: 0, hot: false, spin: 0, dash: 0, dashCd: 0, pulseCd: 0 }); if (!this.in && Math.hypot(this.m.x + 10, this.m.z + 5) < 4) { this.m.x = -11; this.m.z = 15; } }
  setupQuick() {
    this.day = 4; this.cf = this.conf(); Object.assign(this.up, { agro: 1, cool: 1, power: 1 }); Object.assign(this.gear, { pump: 1, laser: 1, traje: 1 }); this.arma = 'pump'; this.money = 200; this.fuel = 100;
    this.cells.forEach((c, i) => Object.assign(c, { s: 2, crop: ['trigo', 'repolho', 'tomate', 'trigo'][c.pi % 4], g: 1, w: true, hp: 1 }));
    this.m.x = 0; this.m.z = 6; this.in = true; this.p.x = 0; this.p.z = 6; this.startAlert(8);
  }
  startAlert(t = 30) {
    this.sleepNest(); this.tow(); this.phase = 'alerta'; this.t = this.len = t; let a = this.rnd() * TAU; if (Math.abs(angd(a, Math.PI)) < .5) a += 1.2; this.breach = { a, half: this.cf.gap * (this.fuel > 0 ? 1 : 1.6), open: 0, x: Math.cos(a) * this.R, z: Math.sin(a) * this.R, fix: 0, need: this.day > 6 ? 4 : this.day > 1 ? 3 : 2 }; this.q0 = this.quit;
    this.snap = { ...this.save(), quick: this.quick }; this.dig = null;
    const q = []; for (const [k, n] of Object.entries(this.cf.waves)) for (let i = 0; i < n; i++) q.push({ k, t: k === 'gigante' ? this.cf.over * .45 : (k === 'operario' ? 0 : 5) + (i / n) * (this.cf.over - 5) + this.rnd() * 2 });
    this.genHit = false; this.queue = q.sort((a, b) => a.t - b.t); this.total = q.length; this.it = 0;
    for (let i = 0; i < 5; i++) this.spawn('operario'); this.queue = this.queue.filter((e, i) => { if (e.k === 'operario' && this.skip < 5) { this.skip++; return false; } return true; }, this.skip = 0);
    this.emit('alert'); this.teach('defesa');
  }
  retry() { const s = this.snap, q = s.quick; this.load(s); this.genHp = Math.max(this.genHp, GEN_HP * .6); this.mechHp = Math.max(this.mechHp, this.mechMax * .6); this.rebuild(); this.startDay(true); this.cf = this.conf(); this.in = true; this.m.x = 0; this.m.z = 6; this.p.x = 0; this.p.z = 6; this.unstick(); this.quick = q; this.startAlert(10); this.emit('reset'); }

  // ------------------------------------------------ economia
  pay(n) { if (this.money < n) { this.warn('moeda'); return false; } this.money -= n; return true; }
  count() { const b = this.basket; let n = 0; for (const k in b) n += b[k]; return n; }
  payCargo() { const c = this.rocket.cargo, v = this.worth(c); for (const k in c) { this.sold[k] = (this.sold[k] || 0) + c[k]; c[k] = 0; } if (v) { const d = Math.min(v, this.divida); this.divida -= d; this.money += v - d; this.stats.ganho += v; this.emit('sell', { v }); this.gain('moeda', v - d); } return v; }
  stepRocket() {
    const r = this.rocket; if (r.st !== 'solo') { r.t += DT; if (r.st === 'sobe') { r.y = 3.2 * Math.max(0, r.t - .7) ** 2; if (r.t > 4.6) { r.st = 'fora'; r.t = 0; this.payCargo(); } } else if (r.st === 'fora') { r.y = 60; if (r.t > 9) { r.st = 'desce'; r.t = 0; } } else { const q = Math.min(1, r.t / 4.5); r.y = 50 * (1 - q) ** 2; if (q >= 1) { r.st = 'solo'; r.y = 0; this.emit('land', PLACES.foguete); } } }
    const o = this.order; if (!o) return; o.t += DT;
    if (o.st === 'vem') { o.y = 60; if (o.t > 6) { o.st = 'desce'; o.t = 0; this.emit('podin'); } }
    else if (o.st === 'desce') { const q = Math.min(1, o.t / 5.5); o.y = 46 * (1 - q) ** 2; if (q >= 1) { o.st = 'chegou'; o.y = 0; this.emit('land', PLACES.entrega); } }
    else if (o.st === 'sobe') { o.y = 4 * o.t ** 2; if (o.t > 3.6) this.order = null; }
  }
  // encomendas: tudo que for comprado antes da descida vem na mesma cápsula
  canOrder(k) { return this.maxOrder(k, 1) > 0; }
  // quantos ainda cabem no pedido; free: sem olhar os créditos
  maxOrder(k, free) { const o = this.order, n = o ? o.items[k] || 0 : 0, i = ITEMS[k]; if (!i.cost || !this.calm || (o && o.st !== 'vem') || (i.seed && !this.cropOk(i.seed)) || (i.lv && !i.seed && this.lv.cultivo < i.lv) || (i.land && this.land < i.land) || i.pre?.some(g => !this.gear[g])) return 0; const c = this.price(k), lim = i.gear ? (this.gear[k] || n ? 0 : 1) : k === 'agua' ? Math.max(0, Math.ceil((TANK - this.tank) / CARGA - .05) - n) : k === 'pintinho' ? Math.max(0, HENS - this.hens.length - n) : k === 'torreta' ? Math.max(0, MAX_TURRETS - this.turrets.length - this.inv.torreta - n) : c ? 99 : 1; return free || !c ? lim : Math.min(lim, Math.floor(this.money / c)); }
  // à noite a entrega custa 60% a mais. Sem créditos e com o campo aberto, o socorro vende cristais fiado: a dívida sai da próxima venda
  full(k) { return Math.ceil(ITEMS[k].cost * (this.phase === 'calma' ? TAXA : 1)); }
  price(k) { const b = this.breach, v = this.full(k); return k === 'cristal' && this.phase === 'calma' && b?.open > 0 && this.money < v && this.cris + (this.order?.items.cristal || 0) < b.need - b.fix ? 0 : v; }
  buyItem(k, n = 1) { const c = this.price(k); if (n < 1 || n > this.maxOrder(k, 1) || !this.pay(c * n)) return false; if (!c) this.divida += this.full(k) * n; this.order ||= { st: 'vem', t: 0, y: 60, items: {} }; this.order.items[k] = (this.order.items[k] || 0) + n; this.teach('pedidos'); this.emit('buy'); return true; }
  grant(items) { for (const k in items) { const i = ITEMS[k], n = items[k] * i.n; if (k === 'cristal') this.cris += n; else if (k === 'metal') this.metal += n; else if (i.seed) this.seeds[i.seed] += n; else if (k === 'agua') this.tank = Math.min(TANK, this.tank + n * CARGA); else if (k === 'pintinho') { for (let j = 0; j < n; j++) this.hens.push(0); this.teach('animais'); } else if (k === 'robo') { this.gear.robo = 1; this.helper = this.newRobot({ x: PLACES.entrega.x + 2.4, z: PLACES.entrega.z + 1.6 }); this.teach('robo'); } else if (k === 'jipe') { this.gear.jipe = 1; this.rover = this.newRover(); this.rebuild(); this.addFar(); this.teach('veiculo'); this.emit('world'); } else if (i.gear) { this.gear[k] = 1; if ((k === 'pump' || k === 'laser') && !this.arma) this.arma = k; } else this.inv[k] += n; } }
  // construir: metal da mineração e das escavações do Bolt, quitina dos insetos
  hasMat(m, q, c = 0) { return this.metal >= m && this.quit >= q && this.cris >= c; }
  canCraft(k) { const i = ITEMS[k]; return !!i.build && this.calm && !(i.gear && (this.gear[k] || this.order?.items[k])) && !(k === 'torreta' && this.turrets.length + this.inv.torreta + (this.order?.items.torreta || 0) >= MAX_TURRETS) && this.hasMat(...i.build); }
  craft(k) { if (!this.canCraft(k)) return false; const [m, q, c] = ITEMS[k].build; this.metal -= m; this.quit -= q; this.cris -= c; this.grant({ [k]: 1 }); this.emit('craft'); this.gain(k, ITEMS[k].n); return true; }
  useKit() { if (!this.inv.kit || this.mechHp >= this.mechMax) return false; this.inv.kit--; this.mechHp = Math.min(this.mechMax, this.mechHp + this.mechMax * .45); this.emit('fixed', this.m); return true; }
  openPod() { const o = this.order; if (o?.st !== 'chegou') return false; this.grant(o.items); for (const k in o.items) this.gain(k, o.items[k] * ITEMS[k].n, PLACES.entrega); o.st = 'sobe'; o.t = 0; o.items = {}; this.emit('found', { ...PLACES.entrega, v: 0 }); return true; }
  // gerador: o cristal abastece um pouco e o resto da energia recupera o campo de força
  needFix() { return this.genHp < GEN_HP || (this.phase === 'calma' && this.breach?.open > 0); }
  refuel() {
    const fix = this.needFix(), b = this.breach; if (!this.cris || (!fix && this.fuel > 100 - CRYSTAL * .4)) return 0; this.cris--; this.fuel = Math.min(100, this.fuel + (fix ? 8 : CRYSTAL)); this.emit('fuel');
    if (!fix) { this.teach('cristais'); this.gain('gen', CRYSTAL, PLACES.gerador); return 1; }
    this.genHp = Math.min(GEN_HP, this.genHp + GEN_HP * .25);
    if (this.phase === 'calma' && b?.open > 0) { b.fix++; b.open = Math.max(0, 1 - b.fix / b.need); this.emit('mend', { x: b.x, z: b.z }); if (b.fix >= b.need) { b.open = 0; b.sealed = true; this.stats.noites++; this.emit('sealed', { x: b.x, z: b.z }); } }
    return 1;
  }
  placeTurret() { const p = this.p, x = p.x + Math.sin(p.dir) * 1.4, z = p.z + Math.cos(p.dir) * 1.4; if (!this.inv.torreta) return false; if (this.in || this.outside(p) || this.gS[cellOf(x, z)] || this.cells.some(c => Math.hypot(c.x - x, c.z - z) < 1)) { this.warn('torreta'); return false; } this.inv.torreta--; this.turrets.push({ x, z, cd: 0, aim: p.dir }); this.emit('fixed', { x, z }); return true; }
  stepTurrets() { for (const t of this.turrets) { t.cd -= DT; let b = null, bd = 13; for (const e of this.enemies) { const d = Math.hypot(e.x - t.x, e.z - t.z); if (d < bd && !this.out(e)) { bd = d; b = e; } } if (!b) continue; t.aim += angd(Math.atan2(b.x - t.x, b.z - t.z), t.aim) * .2; if (t.cd <= 0 && this.bullets.length < 90) { t.cd = .34; const s = Math.sin(t.aim), c = Math.cos(t.aim); this.bullets.push({ x: t.x + s * .8, z: t.z + c * .8, vx: s * 34, vz: c * 34, t: .42, dmg: 5 * this.atk * (1 + .5 * this.sk('torres')), src: 'torreta', low: true }); this.emit('tshot'); } } }
  outside(b) { return Math.hypot(b.x, b.z) > this.R; }


  canBuy(k) { const c = UPG[k].cost[this.up[k]]; return !!c && this.money >= c[0] && this.hasMat(c[1], c[2]); }
  buy(k) { const l = this.up[k], c = UPG[k].cost[l], mk = this.mk, hp = this.mechMax; if (!c) return false; if (!this.hasMat(c[1], c[2])) { this.warn('metal'); return false; } if (!this.pay(c[0])) return false; this.metal -= c[1]; this.quit -= c[2]; this.up[k]++; this.mechHp += this.mechHp > 0 ? this.mechMax - hp : 0; this.emit('buy'); if (this.mk > mk) this.emit('mk', { n: this.mk + 1 }); return true; }
  repairCost() { return Math.ceil((this.mechMax - this.mechHp) * REPAIR); }
  repair() { const c = this.repairCost(), M = this.mechMax; if (!c) return false; const pay = Math.min(c, this.money); if (!pay) { this.pay(1); return false; } this.money -= pay; this.mechHp = pay === c ? M : Math.min(M, this.mechHp + pay / REPAIR); this.emit('buy'); return true; }

  sleep() {
    if (this.phase !== 'calma' || this.breach?.open > 0) return false;
    if (this.order) { this.grant(this.order.items); this.order = null; } if (this.rocket.st === 'sobe') this.payCargo(); Object.assign(this.rocket, { st: 'solo', t: 0, y: 0 });
    this.nextDay(true); return true;
  }

  // ------------------------------------------------ ação contextual
  need(c) { return c.s === 0 ? 'arar' : c.s === 1 ? 'plantar' : c.g >= 1 ? 'colher' : !c.w ? 'regar' : null; }
  can_(t) { return this.in ? t === 'arar' || t === 'colher' || (t === 'regar' && this.up.agro > 1) || (t === 'plantar' && this.up.agro > 2) : true; }
  cellsNear(x, z, r, type) { const o = []; for (const c of this.cells) { const d = Math.hypot(c.x - x, c.z - z); if (d < r) { const n = this.need(c); if (n && this.can_(n) && (!type || n === type)) o.push([d, c, n]); } } return o.sort((a, b) => a[0] - b[0]); }
  workPoint() { const b = this.in ? this.m : this.p, k = this.in ? 1.3 : .8; return [b.x + Math.sin(b.dir) * k, b.z + Math.cos(b.dir) * k]; }
  context() {
    const b = this.in ? this.m : this.p, near = (x, z, r) => Math.hypot(b.x - x, b.z - z) < r, calm = this.calm; if (this.drv) return null;
    if (!this.in && this.mechHp <= 0 && near(this.m.x, this.m.z, 3.4)) return { id: 'consertar', label: 'Consertar', hold: 3.2 };
    const nd = (this.in ? this.up.broca : calm && this.gear.perfuratriz) ? this.nodes.find(n => n.hp > 0 && near(n.x, n.z, this.in ? 3.4 : 1.9)) || this.wrecks.find(n => n.hp > 0 && !n.fall && near(n.x, n.z, WRECK[n.k].r + (this.in ? 2.4 : 1.5))) : null; if (nd) return nd.k ? { id: 'desmontar', label: 'Desmontar', node: nd } : { id: 'minerar', label: 'Minerar', node: nd };
    if (this.in) { if (!calm) return null; // sem exotraje, dá para fechar a redoma sem sair da cabine
      if (this.breach?.open > 0 && this.cris && near(0, 0, 4.2)) return { id: 'abastecer', label: 'Recuperar', panel: true }; if (this.phase === 'calma' && this.order?.st === 'chegou' && near(PLACES.entrega.x, PLACES.entrega.z, 4.2)) return { id: 'abrir', label: 'Abrir', panel: true }; }
    else {
      if (this.dig && near(this.dig.x, this.dig.z, 1.8)) return { id: 'cavar', label: 'Cavar', hold: .8 };
      if (this.order?.st === 'chegou' && near(PLACES.entrega.x, PLACES.entrega.z, 2.9)) return { id: 'abrir', label: 'Abrir', panel: true };
      if (near(0, 0, 3.1)) { const fix = this.needFix(); if (this.cris && (fix || this.fuel <= 100 - CRYSTAL * .4)) return { id: 'abastecer', label: fix ? 'Recuperar' : 'Abastecer', panel: true }; if (calm && (fix || this.fuel < 40)) return { id: 'gerador', label: 'Pedir cristal', panel: true }; }
      if (calm && near(PLACES.foguete.x, PLACES.foguete.z, 4)) return { id: 'vender', label: this.canSell() && this.haveN() ? 'Vender' : 'Cotação', panel: true };
      if (near(PLACES.agua.x, PLACES.agua.z, 2.8) && (this.can < this.canMax || this.tank < 1)) return { id: 'agua', label: this.tank >= 1 ? 'Encher' : 'Pedir água', panel: true };
      if (calm && near(PLACES.cocho.x, PLACES.cocho.z - .6, 1.9)) { if (!this.trough.agua) return { id: 'bebedouro', label: 'Dar água', hold: .6 }; if (!this.trough.racao) return { id: 'racao', label: 'Dar ração', hold: .6 }; }
      if (calm && near(PLACES.galinheiro.x, PLACES.galinheiro.z, 3)) return this.eggs ? { id: 'ovos', label: 'Ovos', hold: .7 } : this.hens.length > this.fed ? { id: 'alimentar', label: 'Alimentar', hold: .7 } : { id: 'galinheiro', label: 'Galinheiro', panel: true };
      if (calm && this.lay.next && near(this.lay.next[0], this.lay.next[1], 2.6)) return { id: 'terreno', label: this.landOk() ? 'Comprar' : 'Terreno', panel: true };
      for (const k of calm ? ['casa', 'celeiro', 'oficina'] : ['oficina']) if (near(PLACES[k].x, PLACES[k].z, 2.3)) return { id: k, label: { casa: 'Entrar', celeiro: 'Guardar', oficina: 'Oficina' }[k], panel: true };
      for (let i = 0; i < COWS.length; i++) if (this.milk[i] && near(...COWS[i], 2.2)) return { id: 'ordenhar', label: 'Ordenhar', hold: 1, i };
    }
    const [x, z] = this.workPoint();
    if (this.in) { const c = this.cellsNear(x, z, 2.6, this.work.type)[0]; return c ? { id: c[2], label: { arar: 'Arar', plantar: 'Plantar', colher: 'Colher', regar: 'Regar' }[c[2]], cell: c[1] } : null; }
    // a pé: a ferramenta escolhida age em um único quadrado, o mais próximo que a aceita
    const t = TOOLS[this.tool].faz, ok = this.cellsNear(x, z, 1.35, t)[0]; let c = ok && ok[1]; if (!c) { let bd = 1.1; for (const q of this.cells) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; c = q; } } }
    return c ? { id: t, label: { arar: 'Arar', plantar: 'Plantar', regar: 'Regar', colher: 'Colher' }[t], cell: c, off: !ok } : null;
  }
  useTool(c) { // um toque, um quadrado
    const t = TOOLS[this.tool].faz, n = this.need(c); this.work.cd = .3; if (n !== t) { this.warn(n ? TOOL_FOR[n] : 'espera'); return false; } return this.farm(c, t);
  }
  mine(n) {
    n.hp -= this.in ? 2 : 1; this.emit('mine', { x: n.x, z: n.z, k: n.k }); if (n.hp > 0) return; this.emit(n.k ? 'scrap' : 'crystal', { x: n.x, z: n.z });
    if (!n.k) { const q = (n.big ? 3 : 1) + (this.in && this.up.broca > 1 ? 1 : 0) + (this.sk('veio') && this.rnd() < .34 ? 1 : 0); this.cris += q; this.stats.minerado += q; this.gain('cristal', q, n); this.gainXp('explora', 50); return; }
    const w = WRECK[n.k], v = w.cash[0] + Math.floor(this.rnd() * (w.cash[1] - w.cash[0])), x = n.k !== 'satelite' ? ['kit', 'adubo', 'cristal'][Math.floor(this.rnd() * 3)] : null; const q = w.metal + 3 * this.sk('sucateiro'); this.metal += q; this.stats.sucata += q; this.gainXp('explora', { satelite: 160, nave: 300, cargueiro: 420 }[n.k]); this.money += v; if (x) this.grant({ [x]: x === 'cristal' ? 2 : 1 }); this.stats[n.k === 'satelite' ? 'satelites' : 'naves']++; this.gain('metal', q, n); this.gain('moeda', v, n); if (x) this.gain(x, x === 'cristal' ? 2 : ITEMS[x].n, n);
  }
  // destroços: um satélite já está lá de manhã, outro objeto cai durante o dia; longe da comporta, mas ao alcance do ar
  addWreck(k, now) { const near = k === 'satelite'; for (let i = 0; i < 60; i++) { const a = Math.PI + (this.rnd() < .5 ? -1 : 1) * (near ? .35 + this.rnd() * .8 : .9 + this.rnd() * .5), r = (this.R + this.NEAR) / 2 + (this.rnd() - .5) * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; if (this.nodes.some(n => Math.hypot(n.x - x, n.z - z) < 3.2) || this.wrecks.some(n => Math.hypot(n.x - x, n.z - z) < 6)) continue; const w = { k, x, z, a: this.rnd() * TAU, hp: WRECK[k].hp, max: WRECK[k].hp, fall: now ? 0 : 3.2 }; this.wrecks.push(w); return w; } return null; }
  stepWrecks() {
    if (this.phase === 'dia' && this.fallT > 0 && (this.fallT -= DT) <= 0) { const k = this.day % 2 === 0 || this.rnd() < .25 ? 'nave' : 'satelite', w = this.addWreck(k); if (w) { this.emit('falling', w); this.teach('fora'); } }
    for (const w of this.wrecks) if (w.fall > 0 && (w.fall -= DT) <= 0) { w.fall = 0; this.emit('crash', { x: w.x, z: w.z }); }
  }
  farm(c, type, bot) { // bot: o robô não gasta água, guarda no celeiro e não dá experiência
    const xp = n => bot || this.gainXp('cultivo', n);
    if (type === 'arar') { c.s = 1; this.stats.arado++; xp(1); }
    else if (type === 'plantar') { c.d = 0; const crop = bot ? this.robotCrop(c) : this.crop; if (!crop) return false; if (this.seeds[crop] <= 0) { this.teach('sementes'); this.warn('sem_' + crop, 0); return false; } this.seeds[crop]--; xp(1); Object.assign(c, { s: 2, crop, g: 0, w: false, hp: 1, ripe: false, f: this.inv.adubo > 0 }); if (c.f) this.inv.adubo--; this.stats.plantado++; }
    else if (type === 'regar') { if (this.in || bot) { if (this.tank < 1) { if (!bot) this.warn('agua', 0); return false; } this.tank--; } else { if (this.can <= 0) { this.warn('regador', 0); return false; } this.can--; } c.w = true; this.stats.regado++; xp(1); }
    else if (type === 'colher') {
      if (!bot && this.count() >= this.bagMax) { this.warn('basket'); return false; } const k = CROPS[c.crop]; let q = this.rnd(), n = 1; for (const p of k.drop) { if ((q -= p) < 0 || n === 4) break; n++; } if (this.sk('semente')) n = Math.max(2, n);
      const two = this.rnd() < .1 * this.sk('dobro') ? 2 : 1; if (bot) this.toStore(c.crop, two); else this.basket[c.crop] += two; this.stats.sementes += n; this.seeds[c.crop] += n; this.stats.colhidas++; this.teach('sementes'); this.gain('sem_' + c.crop, n, c); if (k.alien) { this.stats.aliens++; this.teach('aliens'); if (c.crop === 'lumina' && this.rnd() < .34) { this.cris++; this.gain('cristal', 1, c); } if (c.crop === 'voracea') { this.quit += 3; this.gain('quitina', 3, c); } } if (two > 1) this.gain(c.crop, 2, c); xp({ trigo: 17, repolho: 30, tomate: 50, milho: 36, abobora: 70, lumina: 95, voracea: 130 }[c.crop]); Object.assign(c, { s: 0, g: 0, d: 0, w: false, ripe: false });
    }
    this.emit('farm', { type, x: c.x, z: c.z, crop: c.crop }); return true;
  }
  gain(k, n, at) { const b = at || (this.in ? this.m : this.p); this.emit('gain', { k, n, x: b.x, z: b.z }); }
  warn(ic, n) { if (this.time > (this.warnT || 0)) { this.warnT = this.time + 1.2; const b = this.in ? this.m : this.p; this.emit('gain', { k: ic, n, bad: 1, x: b.x, z: b.z }); this.emit('deny'); } }
  // tarefas: todas contam o tempo todo; a escolhida aparece na tela e, depois de pronta, espera a próxima escolha
  taskOf(id = this.task) { return TASKS.find(t => t.id === id); }
  stepTasks() { if (this.quick || (this.taskT = (this.taskT || 0) - DT) > 0) return; this.taskT = .25; for (const t of TASKS) if (!this.done[t.id] && t.n(this) >= t.max) { this.done[t.id] = 1; this.money += t.pay; this.emit('task', { id: t.id }); this.gain('moeda', t.pay); } }
  doWork(inp) {
    const w = this.work, cx = this.ctx = this.context(); w.cd -= DT; if (inp.actionPress) w.q = .25; else w.q -= DT;
    if (inp.use !== undefined && !this.in) { const c = this.cells[inp.use]; if (c && w.cd <= 0) { this.p.dir = Math.atan2(c.x - this.p.x, c.z - this.p.z); this.useTool(c); } return; }
    if (cx?.node) { if (w.cd <= 0 && (w.q > 0 || (this.in && inp.action))) { w.q = 0; w.cd = this.in ? .5 : .38; this.mine(cx.node); } return; }
    if (cx?.cell && !this.in) { if (w.cd <= 0 && (w.q > 0 || (inp.action && cx.id === 'regar' && !cx.off))) { w.q = 0; this.useTool(cx.cell); } this.hold = 0; return; }
    if (!inp.action && !inp.actionPress) { w.type = null; w.t = Math.min(w.t, .05); this.hold = 0; this.holdId = null; return; }
    if (!cx) { w.idle += DT; if (w.idle > .8 && Math.hypot(this.p.vx, this.p.vz) < .3 && !this.in) w.type = null; this.hold = 0; return; }
    if (cx.hold) {
      if (this.holdId !== cx.id) { this.holdId = cx.id; this.hold = 0; } if (this.holdDone) return; this.hold += DT / cx.hold;
      if (this.hold >= 1) { this.hold = 0; this.holdDone = true; this.finishHold(cx); } return;
    }
    if (cx.panel) { if (inp.actionPress) this.emit('panel', { id: cx.id }); return; }
    w.type ||= cx.id; w.idle = 0; w.t -= DT; if (w.t > 0) return;
    const [x, z] = this.workPoint();
    const r = this.up.agro ? 2.9 : 2; for (const c of this.cellsNear(x, z, r, w.type)) if (!this.farm(c[1], w.type)) break; w.t = .1;
  }
  finishHold(c) {
    if (c.id === 'consertar') { this.mechHp = this.mechMax * .45; this.emit('fixed', this.m); }
    if (c.id === 'cavar') { const v = 8 + Math.floor(this.rnd() * 11); this.money += v; this.emit('found', { x: this.dig.x, z: this.dig.z, v }); this.metal += 2; this.stats.sucata += 2; this.gain('metal', 2); this.gain('moeda', v); this.gainXp('explora', 40); this.dig = null; this.digT = 34 + this.rnd() * 18; }
    if (c.id === 'ovos') this.takeEggs(); if (c.id === 'bebedouro') this.cocho('agua'); if (c.id === 'racao') this.cocho('racao'); if (c.id === 'alimentar' && !this.feedHens()) { this.warn('quirera', 0); this.teach('animais'); }
    if (c.id === 'ordenhar') { this.milk[c.i] = false; this.basket.leite += this.cow[c.i]; this.emit('pick'); this.gain('leite', this.cow[c.i]); }
  }
  toggleMech() {
    const { p, m } = this; if (this.drv) return this.leaveRover();
    if (this.nearRover() && !(Math.hypot(p.x - m.x, p.z - m.z) < Math.hypot(p.x - this.rover.x, p.z - this.rover.z) && this.mechHp > 0)) { this.drv = true; this.route = null; Object.assign(p, { x: this.rover.x, z: this.rover.z, vx: 0, vz: 0, dir: this.rover.dir }); this.teach('veiculo'); this.emit('enter'); return true; }
    if (this.in) {
      for (let k = 0; k < 24; k++) { const a = m.dir + Math.PI / 2 + (k % 8) * Math.PI / 4, r = 2 + Math.floor(k / 8) * .8, x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r; if (!this.gS[cellOf(x, z)] && clear(this.gS, m.x, m.z, x, z) || (k > 15 && !this.gS[cellOf(x, z)])) { p.x = x; p.z = z; p.vx = p.vz = 0; p.dir = a; this.in = false; m.spin = 0; this.route = null; this.emit('exit'); return true; } }
      this.warn('exit'); return false;
    }
    if (Math.hypot(p.x - m.x, p.z - m.z) > 3.6) return false;
    if (this.mechHp <= 0) { this.warn('consertar'); return false; }
    this.in = true; this.route = null; this.teach('ferrugem'); this.emit('enter'); this.stats.embarques++; return true;
  }
  goTo(x, z) {
    const b = this.in ? this.m : this.p, d = Math.hypot(x, z), w = this.in || this.drv ? 2 : 1.3, far = this.outside(b) || (this.canGo() && this.calm && d > this.R), M = far && d > this.R ? clamp(d, this.R + w, this.OUT - 1.5) : Math.min(d, this.R - w); if (d > 0) { x *= M / d; z *= M / d; } // o destino fica do lado pedido da parede; em combate, sempre dentro
    let g = this.in || this.drv ? this.gB : this.gS; if (!this.in) { g = g.slice(); const m = this.m; for (let i = -1.5; i <= 1.5; i += .5) for (let j = -1.5; j <= 1.5; j += .5) if (Math.hypot(i, j) < 1.55) g[cellOf(m.x + i, m.z + j)] = 1; } // a pé, contorna o Ferrugem parado
    const path = findPath(g, b.x, b.z, x, z); this.route = path.length ? { path, t: 0, bx: b.x, bz: b.z } : null; if (path.length) this.emit('route');
  }

  // ------------------------------------------------ passo
  collide(b, r) {
    let hit = false;
    for (const c of this.lay.boxes) { const dx = b.x - c.x, dz = b.z - c.z, nx = clamp(dx, -c.hw, c.hw), nz = clamp(dz, -c.hd, c.hd), ex = dx - nx, ez = dz - nz, d = ex * ex + ez * ez; if (d >= r * r) continue; hit = true; if (d > 1e-8) { const l = Math.sqrt(d), k = (r - l) / l; b.x += ex * k; b.z += ez * k; } else { const px = c.hw - Math.abs(dx), pz = c.hd - Math.abs(dz); if (px < pz) b.x += Math.sign(dx || 1) * (px + r); else b.z += Math.sign(dz || 1) * (pz + r); } }
    for (const c of this.lay.circles) { const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz), q = c.r + r; if (d < q) { hit = true; const k = (q - d) / (d || 1); b.x += (dx || .01) * k; b.z += dz * k; } }
    if (b === this.p || b === this.m) for (const w of this.wrecks) if (w.hp > 0 && !w.fall) { const dx = b.x - w.x, dz = b.z - w.z, d = Math.hypot(dx, dz), q = WRECK[w.k].r + r; if (d < q) { hit = true; const k = (q - d) / (d || 1); b.x += (dx || .01) * k; b.z += dz * k; } }
    if (this.far && (b === this.p || b === this.m) && this.outside(b)) hit = this.rocksPush(b, r) || hit; return hit;
  }
  dome(b, r) { // parede circular com uma única passagem, a comporta oeste
    const d = Math.hypot(b.x, b.z) || 1, R = this.R, w = .5 + r, to = k => { b.x *= k / d; b.z *= k / d; };
    if (b === this.bolt) { if (d > R - w) to(R - w); return; }
    // de que lado estava: empurrão nenhum atravessa a parede, nem o do gigante
    if (b.ox === undefined || Math.hypot(b.x - b.ox, b.z - b.oz) > 5) b.o = d > R;
    const gate = b.x < 0 && Math.abs(b.z) < GATE + .3, near = Math.abs(d - R) < w;
    if (near && gate) { if (!this.canGo() && !b.o) { this.teach('fora'); this.warn(this.gear.traje ? 'perfuratriz' : 'traje'); to(R - w); } else { b.z += (clamp(b.z, r - GATE, GATE - r) - b.z) * .3; b.o = d > R; } }
    else if (!b.o && d > R - w) to(R - w); else if (b.o && d < R + w) to(R + w); else if (d > this.OUT - r) to(this.OUT - r);
    b.ox = b.x; b.oz = b.z;
  }
  step(inp) {
    this.time += DT; const { p, m } = this;
    if (inp.mech) this.toggleMech();
    if (inp.goto) this.goTo(inp.goto.x, inp.goto.z);
    if (!inp.action) this.holdDone = false;
    let mx = inp.mx || 0, mz = inp.mz || 0, l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; l = 1; }
    if (l > .02) this.route = null;
    const b = this.in ? m : p;
    if (this.route) {
      const q = this.route.path[0], dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz);
      if (d < (this.drv ? 1.1 : this.route.path.length > 1 ? .5 : .2)) { this.route.path.shift(); if (!this.route.path.length) this.route = null; }
      else { const k = this.route.path.length > 1 ? 1 : clamp(d * 1.4, .25, 1); mx = dx / d * k; mz = dz / d * k; l = k; }
      if (this.route && (this.route.t += DT) > (this.drv ? 2.6 : .8)) { if (Math.hypot(b.x - this.route.bx, b.z - this.route.bz) < .25) this.route = null; else { this.route.t = 0; this.route.bx = b.x; this.route.bz = b.z; } }
    }
    if (this.in) this.stepMech(inp, mx, mz, l);
    else if (this.drv) { this.stepRover(mx, mz, l); m.vx = m.vz = 0; this.cool(1); this.ray = this.target = null; }
    else {
      if (p.stun > 0) { p.stun -= DT; mx = mz = 0; }
      const k = 1 - Math.exp(-(l > .02 ? 22 : 30) * DT); const sp = 5.8 * (1 + .08 * this.sk('veloz')) * this.slow * (this.dune(p) ? .7 : 1); p.vx += (mx * sp - p.vx) * k; p.vz += (mz * sp - p.vz) * k;
      const gun = this.armed(), aiming = gun && (inp.aim || inp.fire); if (gun && inp.fire) { p.vx *= .97; p.vz *= .97; }
      if (l > .02 && !aiming) p.dir += angd(Math.atan2(mx, mz), p.dir) * (1 - Math.exp(-18 * DT)); else if (Math.hypot(p.vx, p.vz) < .1) p.vx = p.vz = 0;
      p.x += p.vx * DT; p.z += p.vz * DT; this.collide(p, .38);
      const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); if (d < 1.4) { p.x += dx / (d || 1) * (1.4 - d); p.z += dz / (d || 1) * (1.4 - d); this.collide(p, .38); }
      if (this.rover) { const v = this.rover, dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz); if (d < 1.5) { p.x += dx / (d || 1) * (1.5 - d); p.z += dz / (d || 1) * (1.5 - d); this.collide(p, .38); } }
      this.dome(p, .4); m.vx = m.vz = 0; this.cool(1); this.stepGun(inp);
    }
    if (this.in) { p.x = m.x; p.z = m.z; }
    this.stepBolt(); this.doWork(inp); this.stepPhase(); this.stepWrecks(); this.stepTasks(); this.stepContracts(); this.stepRobot(); this.stepBite(); this.stepNest(); this.stepRocket(); this.stepTurrets(); if (inp.place) this.placeTurret();
    if (this.phase === 'dia' && !this.quick) { const f = this.fuel; this.fuel = Math.max(0, f - DRAIN * DT); if (f > 25 && this.fuel <= 25) { this.teach('cristais'); this.emit('deny'); } if (f > 0 && !this.fuel) { this.say('Gerador sem energia', 'bad'); } }
    this.stepBody(); this.stepCrops();
    this.stepEnemies(); this.stepBullets(); this.stepAcid();
  }
  cool(k) { const m = this.m; m.coolT -= DT; const r = .3 * this.coolK * k; if (m.coolT <= 0 || m.hot) m.heat = Math.max(0, m.heat - r * DT * (m.hot ? .7 : 1)); if (m.hot && m.heat <= .22) { m.hot = false; this.emit('cooled'); } m.dashCd = Math.max(0, m.dashCd - DT); m.pulseCd = Math.max(0, m.pulseCd - DT); m.spin = Math.max(0, m.spin - DT * 2.2 * (this.firing ? 0 : 1)); }
  stepMech(inp, mx, mz, l) {
    const m = this.m, sp = 6.6 * (1 + .1 * this.up.motor) * (this.tired && this.calm ? .8 : 1) * (this.dune(m) ? .6 : 1);
    if (inp.dash && m.dashCd <= 0) { const a = l > .05 ? Math.atan2(mx, mz) : m.dir; m.dash = .24; m.dx = Math.sin(a); m.dz = Math.cos(a); m.dashCd = this.dashMax; this.emit('dash', { x: m.x, z: m.z, a }); }
    if (m.dash > 0) { m.dash -= DT; m.vx = m.dx * 23; m.vz = m.dz * 23; if (m.dash <= 0) { m.vx *= .25; m.vz *= .25; } }
    else { const tx = mx * sp - m.vx, tz = mz * sp - m.vz, d = Math.hypot(tx, tz), a = (l > .02 ? 30 : 38) * DT; if (d <= a) { m.vx += tx; m.vz += tz; } else { m.vx += tx / d * a; m.vz += tz / d * a; } }
    if (l > .05) m.dir += angd(Math.atan2(mx, mz), m.dir) * (1 - Math.exp(-9 * DT));
    m.x += m.vx * DT; m.z += m.vz * DT; this.collide(m, 1.05); this.dome(m, 1.1);
    const inv = this.enemies.length > 0; let aim = null; this.target = null;
    if (inp.aim) { aim = Math.atan2(inp.aim.x, inp.aim.z); this.target = this.assistTarget(aim); if (this.target) { const e = this.target, d = Math.hypot(e.x - m.x, e.z - m.z), t = d / 38; aim = Math.atan2(e.x + e.vx * t - m.x, e.z + e.vz * t - m.z); } }
    const want = aim ?? (inv && !inp.fire ? m.aim : m.dir); m.aim += angd(want, m.aim) * (1 - Math.exp(-(aim !== null ? 26 : 6) * DT));
    this.firing = !!inp.fire && !m.hot; m.cd -= DT; m.hitT = Math.max(0, m.hitT - DT);
    if (this.firing) {
      m.spin = Math.min(1, m.spin + DT / .75);
      if (m.cd <= 0) {
        m.cd = 1 / (4.5 + 7.5 * m.spin); const s = (this.rnd() - .5) * (.03 + .07 * m.spin * m.heat), a = m.aim + s, ox = Math.cos(m.aim) * -1.15 + Math.sin(m.aim) * 1.3, oz = -Math.sin(m.aim) * -1.15 + Math.cos(m.aim) * 1.3;
        // convergência: o cano fica no ombro, mas a mira parte do centro
        const tx = m.x + Math.sin(a) * 14, tz = m.z + Math.cos(a) * 14, d = Math.hypot(tx - m.x - ox, tz - m.z - oz);
        if (this.bullets.length < 90) this.bullets.push({ x: m.x + ox, z: m.z + oz, vx: (tx - m.x - ox) / d * 38, vz: (tz - m.z - oz) / d * 38, t: .62, out: this.outside(m), dmg: this.dmg });
        m.heat += .02 + .013 * m.spin; m.coolT = .3; m.vx -= Math.sin(a) * .35; m.vz -= Math.cos(a) * .35; this.emit('shot', { x: m.x + ox, z: m.z + oz, a, h: m.heat });
        if (m.heat >= 1) { m.heat = 1; m.hot = true; this.emit('hot'); }
      }
    }
    this.cool(1);
    if (inp.pulse && m.pulseCd <= 0) { m.pulseCd = this.pulseMax; const PR = this.pulseR; this.emit('pulse', { x: m.x, z: m.z }); for (const e of this.enemies) { const dx = e.x - m.x, dz = e.z - m.z, d = Math.hypot(dx, dz); if (d < PR + e.r) { this.hurt(e, 16 + 10 * this.up.pulso, 0, 0, 'pulso'); if (e.k !== 'gigante') { e.kx = dx / (d || 1) * 15; e.kz = dz / (d || 1) * 15; e.stun = 1.1; } } } }
  }
  // armas a pé: escopeta pump e laser
  stepGun(inp) {
    const p = this.p, g = this.gun; g.cd -= DT; this.ray = null; this.target = null; g.aimT = Math.max(0, g.aimT - DT); const on = this.armed(), laser = this.arma === 'laser', fire = on && inp.fire;
    if (!(fire && laser) || g.dead) { g.en = Math.min(1, g.en + DT * .3); if (g.en > .4) g.dead = false; }
    if (g.mag < this.magMax && !(fire && !laser && g.mag > 0) && g.cd < -.1 && (g.rl += DT) > .42) { g.rl = 0; g.mag++; this.emit('reload'); }
    if (!on || (!inp.aim && !fire)) return; g.aimT = .6;
    let a = inp.aim ? Math.atan2(inp.aim.x, inp.aim.z) : p.dir; const e = this.target = this.assistTarget(a, p); if (e) a = Math.atan2(e.x - p.x, e.z - p.z); p.dir += angd(a, p.dir) * (1 - Math.exp(-26 * DT)); if (!fire || p.stun > 0) return; const s = Math.sin(p.dir), c = Math.cos(p.dir);
    if (!laser) { if (g.cd > 0 || g.mag <= 0) return; g.cd = .62; g.mag--; g.rl = 0; for (let i = 0; i < 7 && this.bullets.length < 90; i++) { const q = p.dir + (i - 3) * .055 + (this.rnd() - .5) * .05; this.bullets.push({ x: p.x + s * .9, z: p.z + c * .9, vx: Math.sin(q) * 36, vz: Math.cos(q) * 36, t: .28, dmg: 8 * this.atk, kb: .16, src: 'pe', low: true, out: this.outside(p) }); } p.vx -= s * 3; p.vz -= c * 3; this.emit('pump', { x: p.x + s, z: p.z + c }); return; }
    if (g.dead) return; g.en -= DT * .26; if (g.en <= 0) { g.en = 0; g.dead = true; this.emit('hot'); return; }
    const fora = this.outside(p); let len = 1; for (; len < 17; len += .5) { const x = p.x + s * len, z = p.z + c * len, br = this.breach; if (fora) { if (Math.hypot(x, z) < this.R + .3) break; continue; } if (this.lay.boxes.some(b => b.tall && Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd)) break; if (Math.hypot(x, z) > this.R - .3 && !(br?.open > 0 && x * Math.cos(br.a) + z * Math.sin(br.a) > 0 && Math.abs(-x * Math.sin(br.a) + z * Math.cos(br.a)) < br.half)) break; }
    this.ray = { x: p.x, z: p.z, a: p.dir, len }; if (g.cd <= 0) { g.cd = .1; this.emit('laser'); for (const e of this.enemies) { const dx = e.x - p.x, dz = e.z - p.z, t = dx * s + dz * c; if (t > 0 && t < len + e.r && Math.abs(dx * c - dz * s) < e.r + .3) this.hurt(e, 4 * this.atk, s * .6, c * .6, 'pe'); } }
  }
  assistTarget(a, m = this.m) {
    const lim = [0, .2, .36][this.assist]; if (!lim) return null; let best = null, bs = 1e9;
    for (const e of this.enemies) { const dx = e.x - m.x, dz = e.z - m.z, d = Math.hypot(dx, dz); if (d > 24) continue; const da = Math.abs(angd(Math.atan2(dx, dz), a)); if (da > lim + e.r / d) continue; const s = da * 10 + d * .06 - (e.id === this.pick ? 2 : 0) + (this.out(e) ? 1 : 0); if (s < bs) { bs = s; best = e; } } return best;
  }
  out(e) { return Math.hypot(e.x, e.z) > this.R; }
  stepPhase() {
    const q = this.phase;
    if (q === 'dia') {
      this.t -= DT; if (this.t <= 0) return this.startAlert();
      if (!this.dig && (this.digT -= DT) <= 0) for (let k = 0; k < 20; k++) { const a = this.rnd() * TAU, r = 8 + this.rnd() * 18, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!this.gB[cellOf(x, z)] && !(x > 2 && x < 26 && z > 2 && z < 18)) { this.dig = { x, z }; this.emit('bark', this.bolt);  break; } }
    } else if (q === 'alerta') {
      this.t -= DT; if (this.t <= 0) { this.phase = 'invasao'; this.breach.open = .01; this.emit('breach', { x: this.breach.x, z: this.breach.z });  this.t = 0; }
    } else if (q === 'invasao') {
      this.breach.open = Math.min(1, this.breach.open + DT * 2); this.it += DT; while (this.queue.length && this.queue[0].t < this.it && this.enemies.length < 70) this.spawn(this.queue.shift().k);
      if (this.genHp <= 0) { this.genHp = 0; this.phase = 'derrota'; this.emit('defeat'); return; }
      if (!this.queue.length && !this.enemies.length) { this.phase = 'calma'; this.t = this.len = NIGHTLEN; if (!this.lost) this.stats.limpas++; if (!this.genHit) this.stats.intactas++; this.teach('cristais'); this.acid = []; this.report = { lost: this.lost, mech: this.repairCost(), quit: this.quit - this.q0 }; this.emit('victory', this.report); if (this.day === LAST && !this.quick) this.won = true; }
    } else if (q === 'calma' && !this.quick) { this.t -= DT; if (this.t <= 0) this.dawn(); }
  }
  spawn(k) { const b = this.breach, a = b.a + (this.rnd() - .5) * .34, r = this.R + (k === 'gigante' ? 9 : 7 + this.rnd() * 7), d = ENEMY[k], hp = Math.round(d.hp * (k === 'gigante' ? this.D.n * (1 + .09 * clamp(this.day - 4, 0, 12)) : 1 + .07 * clamp(this.day - 3, 0, 15))); const e = { id: this.nid++, k, x: Math.cos(a) * r, z: Math.sin(a) * r, vx: 0, vz: 0, kx: 0, kz: 0, dir: Math.atan2(-Math.cos(a), -Math.sin(a)), hp, max: hp, r: d.r, cd: this.rnd() * 2, stun: 0, hit: 0, side: this.rnd() < .5 ? -1 : 1, ph: this.rnd() * 9, st: 'andar', stT: 3, inside: false }; this.enemies.push(e); if (k === 'gigante') { this.emit('giant', e); this.teach('gigante'); } return e; }
  hurt(e, d, kx, kz, src) {
    if (e.hp <= 0) return; let weak = false; if (e.k === 'gigante') { weak = e.st === 'exposto'; d *= weak ? 2.2 : .3; }
    if (e.k === 'ninho' && !this.in) d *= 1.4; // a pé dá para mirar nas bocas do ninho
    e.hp -= d; e.hit = .1; if (e.k !== 'gigante' && e.k !== 'ninho') { e.kx += kx; e.kz += kz; } this.emit('hit', { x: e.x, z: e.z, k: e.k, weak, r: e.r });
    if (e.hp <= 0 && e.k === 'ninho') { this.emit('kill', { x: e.x, z: e.z, k: e.k }); this.killNest(e); return; }
    if (e.hp <= 0) { this.stats.kills++; if (e.k !== 'gigante') this.stats['k_' + e.k]++; if (this.stats['k_' + src] !== undefined) this.stats['k_' + src]++; this.quit += CHIT[e.k]; this.gainXp('combate', { operario: 12, corredor: 14, corrosivo: 22, gigante: 300 }[e.k]); if (e.k === 'gigante') { this.cris += 2; this.stats.gigantes++; } this.emit('kill', { x: e.x, z: e.z, k: e.k }); }
  }
  hurtMech(d, x, z) { const m = this.m; if (m.dash > 0) return; d *= this.D.dmg * (1 - .1 * this.sk('casco')) * (1 + .05 * clamp(this.day - 3, 0, 15)); this.mechHp -= d; m.hitT = .25; this.emit('mechhit', { d, x, z }); if (this.mechHp <= 0 && this.inv.kit > 0) { this.inv.kit--; this.mechHp = this.mechMax * .45; this.emit('fixed', m); this.gain('kit', -1); } if (this.mechHp <= 0) { this.mechHp = 0; this.emit('mechdown', { x: m.x, z: m.z });  if (this.in && !this.toggleMech()) { this.in = false; } } }
  // blindagem do gerador: o enxame inteiro junto não passa de 13 de dano por segundo, e dá tempo de socorrer
  hurtGen(d) {
    if (this.genHp <= 0) return; const t = this.time; this.genB = Math.min(26, (this.genB ?? 26) + (t - (this.genB0 || 0)) * 13); this.genB0 = t; d = Math.min(d, this.genB); this.genB -= d;
    const g = this.genHp; this.genHp = Math.max(0, g - d * this.D.dmg); this.genHit = true; if (t > (this.genT || 0)) { this.genT = t + .6; this.emit('genhit'); } if (t > (this.genW || 0)) { this.genW = t + 9; this.say('Insetos no gerador!', 'bad'); }
  }
  kill(c) { Object.assign(c, { s: 0, g: 0, d: 0, w: false, ripe: false }); this.lost++; this.emit('croplost', { x: c.x, z: c.z }); }
  stepEnemies() {
    const E = this.enemies; if (!E.length) return; const { m, p, R } = this, br = this.breach, mi = this.in && !this.outside(m);
    if (mi && (this.pfT = (this.pfT || 0) - DT) <= 0) { this.pfT = .5; this.pf = flood(this.gI, m.x, m.z, -1, this.pf); }
    const ca = br ? Math.cos(br.a) : 1, sa = br ? Math.sin(br.a) : 0;
    for (const e of E) { if (e.wild) { this.stepWild(e); continue; }
      const D = ENEMY[e.k]; e.hit = Math.max(0, e.hit - DT); e.cd -= DT; if (e.stun > 0) e.stun -= DT;
      const r = Math.hypot(e.x, e.z), lat = -e.x * sa + e.z * ca, half = Math.max(.1, br.half - e.r * .8); let dx = 0, dz = 0, v = D.v;
      if (!e.inside) {
        if (br.open <= 0) { const gx = ca * (R + e.r + .5) - sa * clamp(lat, -3, 3), gz = sa * (R + e.r + .5) + ca * clamp(lat, -3, 3); dx = gx - e.x; dz = gz - e.z; if (Math.hypot(dx, dz) < .5) { dx = dz = 0; if (e.cd <= 0) { e.cd = .7 + this.rnd(); this.emit('domehit', { x: e.x, z: e.z }); } } }
        else { const k = Math.abs(lat) < half && r < R + 5 ? R - 5 : R + 1.2; dx = ca * k - sa * clamp(lat, -half * .6, half * .6) - e.x; dz = sa * k + ca * clamp(lat, -half * .6, half * .6) - e.z; v *= 1.25; }
        if (r < R - 1) { e.inside = true; this.emit('enterdome', e); }
      } else if (e.k === 'gigante') [dx, dz, v] = this.giant(e);
      else {
        let gx, gz, key = null, reach = e.r + .5;
        const plant = (e.k === 'operario' || (e.k === 'corrosivo' && !mi)) ? this.nearCrop(e) : null;
        if (e.k === 'corredor' && mi) { gx = m.x; gz = m.z; key = 'm'; reach = e.r + 1.25; }
        else if (e.k === 'corrosivo' && mi && Math.hypot(m.x - e.x, m.z - e.z) < 16) { gx = m.x; gz = m.z; key = 'm'; reach = 9; }
        else if (plant) { gx = plant.x; gz = plant.z; key = 'p' + plant.pi; reach = e.k === 'corrosivo' ? 8 : e.r + .35; /* morde com a borda do corpo: em grupo, eles se empurram e o centro não chega */ }
        else { gx = 0; gz = 0; key = 'g'; reach = e.k === 'corrosivo' ? 8 : 1.6 + e.r + .25; }
        e.tg = key; const d = Math.hypot(gx - e.x, gz - e.z);
        if (d < reach) this.attack(e, key, plant, gx, gz);
        else if (d < 3.2 || (key === 'm' && d < 7 && clear(this.gS, e.x, e.z, gx, gz))) { dx = gx - e.x; dz = gz - e.z; if (e.k === 'corredor' && d > 2.4) { const s = e.side * .8; [dx, dz] = [dx + dz * s, dz - dx * s]; } }
        else { const f = key === 'm' ? this.pf : key === 'g' ? this.flow('g', 0, 2) : this.flow(key, ...this.lay.plots[+key[1]]), q = f && flowDir(f, this.gI, e.x, e.z); if (q) { dx = q.x; dz = q.z; const s = e.k === 'corredor' ? e.side * .55 * Math.min(1, d / 14) : Math.sin(this.time * .7 + e.ph) * .25; [dx, dz] = [dx + dz * s, dz - dx * s]; } else { dx = gx - e.x; dz = gz - e.z; } }
        if (!this.in && p.stun <= 0 && Math.hypot(p.x - e.x, p.z - e.z) < e.r + .4) { p.stun = .5; const q = Math.hypot(p.x - e.x, p.z - e.z) || 1; p.vx = (p.x - e.x) / q * 11; p.vz = (p.z - e.z) / q * 11; this.emit('ouch', p); this.hurtMe(6); }
      }
      if (e.stun > 0) v = 0; const l = Math.hypot(dx, dz);
      if (l > .01) { dx /= l; dz /= l; if (v > .1) e.dir += angd(Math.atan2(dx, dz), e.dir) * (1 - Math.exp(-(e.k === 'gigante' ? 4 : 9) * DT)); } else v = 0;
      e.vx += (dx * v - e.vx) * .18; e.vz += (dz * v - e.vz) * .18; const kd = Math.exp(-6 * DT); e.kx *= kd; e.kz *= kd;
      e.x += (e.vx + e.kx) * DT; e.z += (e.vz + e.kz) * DT; if (e.inside) this.collide(e, e.k === 'gigante' ? .9 : e.r * .8);
      // a parede da redoma só cede no trecho rompido
      const r2 = Math.hypot(e.x, e.z), la = -e.x * sa + e.z * ca, gap = br.open > 0 && e.x * ca + e.z * sa > 0 && Math.abs(la) < half;
      if (!gap) { if (e.inside) { if (r2 > R - e.r - .2) { const k = (R - e.r - .2) / r2; e.x *= k; e.z *= k; } } else if (r2 < R + e.r + .2) { const k = (R + e.r + .2) / r2; e.x *= k; e.z *= k; } } else if (e.inside && r2 > R - 1) { e.x *= (R - 1) / r2; e.z *= (R - 1) / r2; }
    }
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const a = E[i], b = E[j], dx = b.x - a.x, dz = b.z - a.z, q = (a.r + b.r) * .9, d2 = dx * dx + dz * dz; if (d2 < q * q && d2 > 1e-6) { const d = Math.sqrt(d2), k = (q - d) / d * .25, wa = a.r < 1 ? 1 : 0, wb = b.r < 1 ? 1 : 0; a.x -= dx * k * wa; a.z -= dz * k * wa; b.x += dx * k * wb; b.z += dz * k * wb; } }
    if (this.in) for (const e of E) { const dx = e.x - m.x, dz = e.z - m.z, d = Math.hypot(dx, dz), q = e.r + 1; if (d < q && d > 0) { if (e.r > 1) { m.x -= dx / d * (q - d); m.z -= dz / d * (q - d); this.collide(m, 1.05); } else { e.x += dx / d * (q - d); e.z += dz / d * (q - d); if (m.dash > 0) this.hurt(e, 8, dx / d * 9, dz / d * 9); } } }
    this.enemies = E.filter(e => e.hp > 0);
  }
  nearCrop(e) { if (e.crop && e.crop.s === 2 && (e.cropT -= DT) > 0) return e.crop; let b = null, bd = 1e9; for (const c of this.cells) if (c.s === 2) { const d = Math.hypot(c.x - e.x, c.z - e.z) + ((c.x * 7 + c.z * 13 + e.id * 5) % 5); if (d < bd) { bd = d; b = c; } } e.crop = b; e.cropT = 1.5; return b; }
  attack(e, key, plant, gx, gz) {
    e.dir += angd(Math.atan2(gx - e.x, gz - e.z), e.dir) * .2; if (e.stun > 0) return;
    if (e.k === 'operario') { if (plant) { plant.hp -= DT / 2.6; e.chew = this.time; if (plant.hp <= 0) this.kill(plant); } else this.hurtGen(ENEMY.operario.dmg * DT); }
    else if (e.cd <= 0) {
      if (e.k === 'corredor') { e.cd = 1.3; if (key === 'm') this.hurtMech(ENEMY.corredor.dmg, e.x, e.z); else this.hurtGen(6); e.kx = (e.x - gx) * 3; e.kz = (e.z - gz) * 3; }
      else if (this.acid.length < 24) { e.cd = 3.4; const t = this.in ? .35 : 0, x = gx + (key === 'm' ? this.m.vx * t : 0), z = gz + (key === 'm' ? this.m.vz * t : 0); this.acid.push({ x, z, sx: e.x, sz: e.z, t: 0, T: 1.25, r: 2, on: key }); this.emit('spit', { x: e.x, z: e.z }); }
    }
  }
  stepAcid() { for (const a of this.acid) { a.t += DT; if (a.t >= a.T && !a.done) { a.done = true; this.emit('splash', { x: a.x, z: a.z }); if (this.in && Math.hypot(this.m.x - a.x, this.m.z - a.z) < a.r + .6) this.hurtMech(ENEMY.corrosivo.dmg, a.x, a.z); for (const c of this.cells) if (c.s === 2 && Math.hypot(c.x - a.x, c.z - a.z) < a.r * .7) { c.hp -= .55; if (c.hp <= 0) this.kill(c); } if (Math.hypot(a.x, a.z) < a.r + 1.2) this.hurtGen(10); if (!this.in && Math.hypot(this.p.x - a.x, this.p.z - a.z) < a.r) { if (!this.drv) this.p.stun = .7; this.emit('ouch', this.p); this.hurtMe(12); } } } this.acid = this.acid.filter(a => a.t < a.T + .6); }
  giant(e) {
    const m = this.m, on = this.in && !this.outside(m) && Math.hypot(m.x - e.x, m.z - e.z) < 24, gx = on ? m.x : 0, gz = on ? m.z : 0, dx = gx - e.x, dz = gz - e.z, d = Math.hypot(dx, dz); e.stT -= DT;
    if (e.st === 'andar') {
      if (on && d < 15 && e.stT <= 0) { e.st = 'mirar'; e.stT = 1.25; e.ca = Math.atan2(dx, dz); this.emit('roar', e); return [0, 0, 0]; }
      if (d < (on ? 3.6 : 4.4)) { if (e.cd <= 0) { e.cd = 1.6; if (on) this.hurtMech(14, e.x, e.z); else this.hurtGen(16); this.emit('stomp', e); } e.dir += angd(Math.atan2(dx, dz), e.dir) * .05; return [0, 0, 0]; }
      if (!on) { const q = flowDir(this.flow('g', 0, 2), this.gI, e.x, e.z); if (q) return [q.x, q.z, 1.5]; } return [dx, dz, 1.5];
    }
    if (e.st === 'mirar') { e.dir += angd(e.ca, e.dir) * .15; if (e.stT <= 0) { e.st = 'investir'; e.stT = 1.05; e.struck = false; } else if (e.stT > .55 && on) e.ca += angd(Math.atan2(dx, dz), e.ca) * .06; return [0, 0, 0]; }
    if (e.st === 'investir') {
      e.dir = e.ca; if (on && !e.struck && d < e.r + 1.5) { e.struck = true; this.hurtMech(ENEMY.gigante.dmg, e.x, e.z); m.vx += Math.sin(e.ca) * 14; m.vz += Math.cos(e.ca) * 14; }
      for (const c of this.cells) if (c.s === 2 && Math.hypot(c.x - e.x, c.z - e.z) < 1.6) this.kill(c);
      if (e.stT <= 0) { e.st = 'exposto'; e.stT = 4; this.emit('exposed', e); } return [Math.sin(e.ca), Math.cos(e.ca), 15];
    }
    if (e.stT <= 0) { e.st = 'andar'; e.stT = 2.6; } return [0, 0, 0];
  }
  stepBullets() {
    for (const b of this.bullets) {
      b.t -= DT; b.x += b.vx * DT; b.z += b.vz * DT; const r = Math.hypot(b.x, b.z), br = this.breach;
      for (const e of this.enemies) if (e.hp > 0 && Math.hypot(b.x - e.x, b.z - e.z) < e.r + .28) { this.hurt(e, b.dmg, b.vx * (b.kb || .07), b.vz * (b.kb || .07), b.src); b.t = 0; break; }
      if (b.t <= 0) continue;
      if (r > this.R - .3 && !b.out) { const open = br && br.open > 0 && b.x * Math.cos(br.a) + b.z * Math.sin(br.a) > 0 && Math.abs(-b.x * Math.sin(br.a) + b.z * Math.cos(br.a)) < br.half; if (open) b.out = true; else { b.t = 0; this.emit('domehit', { x: b.x, z: b.z, soft: true }); } }
      for (const c of this.lay.boxes) if (c.tall && Math.abs(b.x - c.x) < c.hw && Math.abs(b.z - c.z) < c.hd) { b.t = 0; this.emit('spark', { x: b.x, z: b.z }); break; }
    }
    this.bullets = this.bullets.filter(b => b.t > 0);
  }
  stepBolt() {
    const b = this.bolt, o = this.in ? this.m : this.p; let gx, gz, stop = .25, sp = 7.2;
    const threat = this.phase === 'alerta';
    if (this.dig && !threat) { b.mode = 'farejar'; const q = Math.hypot(this.dig.x - b.x, this.dig.z - b.z); gx = this.dig.x + .8; gz = this.dig.z + .2; stop = .5; sp = 6; if (q < 1.6) { b.dig = true; if ((b.bark -= DT) <= 0) { b.bark = 2.6; this.emit('bark', b); } } else b.dig = false; }
    else { b.mode = threat ? 'alerta' : 'seguir'; b.dig = false; const k = this.in ? 3.2 : 1.7, s = this.in ? 2 : 1; gx = o.x - Math.sin(o.dir) * k + Math.cos(o.dir) * s; gz = o.z - Math.cos(o.dir) * k - Math.sin(o.dir) * s; stop = 1; if (this.outside(o)) { gx = 3.5 - this.R; gz = 1; } if (threat && (b.bark -= DT) <= 0) { b.bark = 1.8; this.emit('bark', b); } }
    const d = Math.hypot(gx - b.x, gz - b.z); b.repath -= DT; let tx = gx, tz = gz;
    if (d > 2.5 && !clear(this.gS, b.x, b.z, gx, gz)) {
      if (b.repath <= 0) { b.repath = 1; b.path = findPath(this.gS, b.x, b.z, gx, gz); }
      if (b.path?.length) { while (b.path.length > 1 && Math.hypot(b.path[0].x - b.x, b.path[0].z - b.z) < .5) b.path.shift(); tx = b.path[0].x; tz = b.path[0].z; }
    } else b.path = null;
    const dx = tx - b.x, dz = tz - b.z, l = Math.hypot(dx, dz), v = this.boltStuck ? 0 : d < stop ? 0 : Math.min(sp, 1.5 + d * 2.4); b.v += (v - b.v) * .15;
    if (l > .05 && v > 0) { b.dir += angd(Math.atan2(dx, dz), b.dir) * .2; const ox = b.x, oz = b.z; b.x += dx / l * b.v * DT; b.z += dz / l * b.v * DT; this.collide(b, .25); this.dome(b, .4); b.lost = Math.hypot(b.x - ox, b.z - oz) < b.v * DT * .25 ? b.lost + DT : Math.max(0, b.lost - DT); }
    else if (threat && this.breach) { b.dir += angd(Math.atan2(this.breach.x - b.x, this.breach.z - b.z), b.dir) * .1; }
    if (this.boltStuck) b.lost += DT;
    // preso ou muito longe: reaparece perto do dono em vez de buscar sem fim
    if (this.outside(o)) b.lost = 0; if (b.lost > 2.5 || (d > 26 && !this.dig && !this.outside(o))) { b.lost = 0; b.path = null; const k = this.in ? 2.6 : 1.3; for (let i = 0; i < 8; i++) { const a = o.dir + Math.PI + i * .785, x = o.x + Math.sin(a) * k, z = o.z + Math.cos(a) * k; if (!this.gS[cellOf(x, z)]) { b.x = x; b.z = z; this.emit('poof', { x, z }); break; } } if (this.dig && d > 3) this.dig = null, this.digT = 20; }
  }
  objective() {
    const q = this.phase, n = this.enemies.length + this.queue.length;
    if (this.exposed()) return ['Sem proteção', this.mechHp > 0 ? this.m : this.cris ? PLACES.gerador : null]; if (this.wild() && this.nest) return ['Ninho', this.nest];
    if (q === 'alerta') return this.in ? ['Brecha', this.breach] : ['Ferrugem', this.m];
    if (q === 'invasao') return this.in || this.armed() ? [`Insetos: ${n}`, null] : [this.mechHp <= 0 ? 'Conserte' : 'Ferrugem', this.m];
    if (q === 'calma') { const b = this.breach, k = b.need - b.fix, o = this.order; if (!(b.open > 0)) return [this.t < 40 ? 'Durma logo' : 'Dormir', PLACES.casa]; return this.cris ? [`Gerador: ${k} ${k > 1 ? 'cristais' : 'cristal'}`, PLACES.gerador] : o?.st === 'chegou' ? ['Entrega', PLACES.entrega] : o && o.st !== 'sobe' ? ['Entrega a caminho', PLACES.entrega] : ['Peça cristais', null]; }
    if (q === 'derrota') return ['', null];
    // de dia: só o que é urgente, em uma palavra; o resto quem manda é a tarefa escolhida
    const gate = { x: -this.R, z: 0 };
    if (this.order?.st === 'chegou') return ['Entrega', PLACES.entrega];
    if (this.fuel < 25 && this.cris) return ['Gerador', PLACES.gerador];
    if (this.fuel < 25 && !this.canGo()) return this.order ? ['Entrega a caminho', PLACES.entrega] : ['Peça cristais', null];
    if (this.fuel < 25) return ['Cristais', this.outside(this.in ? this.m : this.p) ? this.nodes.find(n => n.hp > 0) || gate : gate];
    if (this.count() >= this.bagMax) return this.canSell() ? ['Foguete', PLACES.foguete] : ['Celeiro', PLACES.celeiro];
    const t = !this.quick && this.taskOf(); return ['', t && !this.done[t.id] && t.at ? t.at(this) || null : null];
  }
}
mixin(Sim.prototype); mixFora(Sim.prototype);
