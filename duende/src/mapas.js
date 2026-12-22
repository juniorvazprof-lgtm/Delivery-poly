// As quatro fases. Cada p() acrescenta uma ilha à frente da anterior:
// p(x, vão, y, largura, comprimento, extras). lado() põe uma ilha fora do caminho.
const SOLIDO = { casa: [2.1, 4], capela: [1.9, 5], arvore: [1, 5], pinheiro: [.4, 3], boneco: [.6, 1.7], lampiao: [.25, 2.6], treno: [1, 1.2], bancada: [.7, 1], pilha: [.8, 1.1], serraria: [2.2, 4], fogueira: [.6, .9], sinos: [.5, 2], estrelao: [.4, 2.3], gelo: [.45, 1.2], bengala: [.22, 1.6], poste: [.18, 1.3] };

function monta(nome, faz) {
  const M = { ...nome, pl: [], doces: [], pres: [], choc: [], ini: [], per: [], estal: [], tir: [], sol: [], deco: [], caca: null };
  let ult = null;
  const poe = (x, y, s, w, l, o) => {
    const i = M.pl.length, pl = { x, y, s, w, l, h: o.h || 1.3, mv: o.mv, gelo: o.gelo, esteira: o.esteira, vento: o.vento, cai: o.cai, pisca: o.pisca, mola: o.mola, cp: o.cp, chefe: o.chefe, dica: o.dica, lado: o.lado };
    M.pl.push(pl);
    const firme = !(o.cai || o.pisca || o.mv);
    let d = o.d ?? (firme && !o.chefe && i ? 'l' : 'c');
    if (d === 'l') d = [[0, -l * .28], [0, 0], [0, l * .28]]; else if (d === 'c') d = [[0, 0]];
    else if (d === 'o') d = Array.from({ length: 6 }, (_, k) => [Math.sin(k * 1.047) * 1.6, Math.cos(k * 1.047) * 1.6]);
    if (o.chefe || !i) d = [];
    for (const [a, b, c = 0] of d) M.doces.push({ x: x + a, y: y + .7 + c, s: s + b, pl: i });
    for (const [t, a, b, alt = 0] of o.ini || []) M.ini.push({ tipo: t, pl: i, x: x + a, y: y + (t === 'corvo' ? 2.7 : 0) + alt, s: s + b });
    if (o.pres) M.pres.push({ x: x + o.pres[0], y: y + .1 + (o.pres[2] || 0), s: s + o.pres[1], pl: i });
    if (o.choc) M.choc.push({ x: x + o.choc[0], y: y + .55, s: s + o.choc[1] });
    const h = (t, a, b, r) => M.per.push({ t, pl: i, x: x + a, y, s: s + b, ...r });
    for (const [a, b, r, v, n = 2] of o.barra || []) h('barra', a, b, { r, v, n });
    for (const [a, b, amp, v, f = 0] of o.pend || []) h('pend', a, b, { amp, v, f, r: amp });
    for (const [a, b, ww, ll, per = 0, f = 0] of o.esp || []) h('esp', a, b, { w: ww, l: ll, per, f });
    for (const [a, b, ww, ll, per = 3, f = 0] of o.prensa || []) h('prensa', a, b, { w: ww, l: ll, per, f });
    for (const [a, v, f = 0] of o.rola || []) h('rola', a, 0, { v, f, l: l - 1, r: l / 2 });
    for (const [a, b] of o.estal || []) M.estal.push({ x: x + a, y, s: s + b, pl: i });
    const deco = [...(o.deco || [])];
    if (o.cp) deco.push(['lampiao', -w / 2 + .5, -l / 2 + .9, 1, 0]);
    if (o.chefe) { M.ini.push({ tipo: o.chefe, pl: i, x, y, s: s + l * .22 }); }
    for (const [m, a, b, e = 1, r = 0, dy = 0] of deco) {
      M.deco.push({ m, pl: i, x: a, y: dy, s: b, e, r });
      const c = SOLIDO[m]; if (c && firme) M.sol.push({ x: x + a, y: y + dy, s: s + b, r: c[0] * e, h: c[1] * e });
    }
    return pl;
  };
  const api = {
    M,
    p(x, vao, y, w, l, o = {}) {
      const s = ult ? ult.s + ult.l / 2 + vao + l / 2 : 0;
      if (o.arco) for (let k = 1; k <= o.arco; k++) { const q = k / (o.arco + 1), a = ult.s + ult.l / 2 - .3, b = s - l / 2 + .3; M.doces.push({ x: ult.x + (x - ult.x) * q, y: ult.y + (y - ult.y) * q + 1 + Math.sin(q * Math.PI) * (o.alto || 1.7), s: a + (b - a) * q }); }
      return (ult = poe(x, y, s, w, l, o));
    },
    lado(x, ds, y, w, l, o = {}) { return poe(x, y, ult.s + ds, w, l, { ...o, lado: true }); },
    tir(a, b, ax = 0, bx = 0) { M.tir.push({ a: [a.x + ax, a.y + 3.1, a.s + a.l / 2 - 1.3], b: [b.x + bx, b.y + 2.9, b.s - b.l / 2 + 1.3] }); },
    caca(a, b) { M.caca = [M.pl.indexOf(a), M.pl.indexOf(b)]; },
  };
  faz(api);
  M.fimS = M.pl.filter(p => !p.lado).at(-1).s;
  return M;
}

const vila = () => monta({ id: 'vila', nome: 'Vila Nevada', chefeNome: 'Golem Sineiro', sub: 'Telhados, luzinhas e biscoitos zangados', musica: 'jingle', meta: 60 }, ({ p, lado, tir }) => {
  p(0, 0, 0, 12, 13, { dica: 'andar', deco: [['casa', -3.7, 2.2, .85, .5], ['pinheiro', 4.7, 4, 1, 0], ['boneco', 3.9, .6, 1, -.4], ['poste', -2.2, 5.9], ['poste', 2.2, 5.9], ['presente', -4.2, -3.2, 1, .4]] });
  p(0, 2, .3, 7, 6, { arco: 3, deco: [['pinheiro', -2.7, 1.8, .7]] });
  p(1.5, 2.6, .9, 7, 7, { arco: 3, ini: [['biscoito', 0, 1.4]], dica: 'golpe', deco: [['lampiao', 2.8, 2.5]] });
  p(-1, 3, 1.6, 6, 5.5, { arco: 3, dica: 'duplo', deco: [['bengala', 2.4, 2, .9, 2.6]] });
  p(-1.5, 6.4, 1.7, 8, 7, { arco: 5, alto: 2.6, ini: [['biscoito', -1.5, 1], ['biscoito', 1.5, 1.8]], cp: 1, deco: [['pilha', 3, 2.4, .9, .5]] });
  lado(-9.2, .8, 2.6, 4.5, 4.5, { pres: [0, 0], d: 'o', deco: [['pinheiro', -1.6, 1.5, .8]] });
  p(1, 2.8, 2.4, 3.4, 4, { arco: 3, mv: { e: 'x', a: 2, v: 1.1 }, dica: 'move' });
  p(1, 2.6, 3, 7, 7, { ini: [['artilheiro', 1.5, 2.2]], dica: 'bola', deco: [['poste', -3, 3], ['poste', 3, -3]] });
  p(-2, 3, 3.6, 3.6, 3.6, { cai: 1, dica: 'cai' });
  p(-3.5, 2.4, 4, 3.6, 3.6, { cai: 1 });
  p(-2, 2.6, 4.2, 8, 8, { cp: 1, choc: [-3, 2.5], ini: [['carvoeiro', 0, 2]], deco: [['casa', 2.9, 2.3, .6, -.6]] });
  p(0, 3, 4.2, 9, 11, { arco: 3, barra: [[0, 0, 3.7, 1.5]], dica: 'barra', d: [[-3.6, 0], [3.6, 0], [0, 4]], deco: [['poste', -4.1, -5], ['poste', 4.1, -5]] });
  const a = p(3, 3, 4.6, 7, 7, { mola: [[0, 2, 16.5]], dica: 'mola', ini: [['biscoito', -2, 0]], d: [[0, 2, 2.4], [0, 2, 3.6], [0, 3.6, 4.8]] });
  p(3, 2.6, 8.6, 7, 7, { cp: 1, dica: 'tirolesa', deco: [['boneco', -2.6, 2.3, .9, .5]] });
  const b = p(0, 2.6, 9.2, 7, 6, { ini: [['corvo', 0, 1]] });
  const c = p(-3, 19, 6.4, 8, 8, { ini: [['biscoito', -1, 1], ['biscoito', 1.5, 1.5]], cp: 1, deco: [['arvore', -2.6, 2.4, .6]] });
  tir(b, c);
  lado(3.6, -13, 6.6, 4, 4, { d: 'c' }); lado(4.6, -5.6, 7.2, 4, 4, { pres: [0, 0], ini: [['corvo', 0, 0]] });
  p(-1, 2.8, 7, 4, 4, { arco: 3, mv: { e: 'y', a: 1, v: 1.3 } });
  p(1.5, 3, 7.6, 8, 9, { esp: [[-1.4, 0, 5, 1.2]], dica: 'espinho', ini: [['artilheiro', 0, 3]], d: [[2.6, 0], [2.6, 1.6], [-2, 3]] });
  lado(9.4, 0, 8.6, 4, 4, { pres: [0, 0], deco: [['estrelao', 1, 1, .8, -.6]] });
  p(0, 6.6, 7.6, 7, 6, { arco: 5, alto: 2.6, ini: [['carvoeiro', -1, 1], ['carvoeiro', 1.6, 1]] });
  p(0, 2.6, 7.6, 9, 7, { cp: 1, choc: [3, 1.5], dica: 'chefe', deco: [['capela', -3, 1.2, .6, .7], ['poste', 3.8, 2.8]] });
  p(0, 3, 7.6, 17, 16, { arco: 3, chefe: 'golem', deco: [['sinos', -7.3, 6.6, 1.2, .5], ['sinos', 7.3, 6.6, 1.2, -.5], ['poste', -8, -7.5], ['poste', 8, -7.5], ['arvore', 0, 7.2, .8]] });
});

const fabrica = () => monta({ id: 'fabrica', nome: 'Fábrica de Brinquedos', chefeNome: 'General Quebra-Nozes', sub: 'Esteiras, prensas e brinquedos em revolta', musica: 'deck', meta: 75 }, ({ p, lado, tir }) => {
  p(0, 0, 0, 11, 11, { dica: 'f0', deco: [['bancada', -3.6, 1.5, 1.2, .5], ['pilha', 3.8, 2.6, 1.1], ['presente', 4, -2, 1.2, .3], ['presente', -4.3, -2.4, 1, 1]] });
  p(0, 2.4, .3, 5, 11, { esteira: [0, 3], arco: 3, dica: 'esteira', d: [[-1.4, -3], [1.4, 0], [-1.4, 3]] });
  p(0, 3, .6, 8, 7, { ini: [['rato', 0, 2]], dica: 'rato', deco: [['pilha', -3, 2.4, .8, .7]] });
  p(0, 2.6, .6, 5, 11, { esteira: [0, -3], prensa: [[0, -1.5, 5, 2, 3.2, 0], [0, 2.7, 5, 2, 3.2, .4]], dica: 'prensa', d: [[0, .6], [0, 4.6]] });
  p(2, 2.8, 1.2, 8, 7, { cp: 1, ini: [['maldito', 2, 1.4], ['maldito', -2.4, 2]], deco: [['presente', 3, 2.6, 1], ['presente', -1.2, 2.8, 1, .5]], dica: 'maldito' });
  p(3, 2.8, 1.9, 3.4, 3.4, { pisca: [3.4, 0], dica: 'pisca' });
  p(0, 2.2, 2.5, 3.4, 3.4, { pisca: [3.4, .5] });
  p(-3, 2.2, 3.1, 3.4, 3.4, { pisca: [3.4, 0] });
  p(-3, 2.8, 3.6, 7, 7, { ini: [['artilheiro', 0, 2.2], ['rato', 1.6, 0]], cp: 1 });
  lado(-10, 0, 4.6, 4.4, 4.4, { pres: [0, 0], ini: [['maldito', 1.2, 1.2]], d: 'o' });
  p(-1, 3, 3.6, 10, 12, { barra: [[-2.4, -1.6, 2.6, 1.9], [2.4, 2, 2.6, -1.9]], d: [[2.6, -3], [-2.6, 3], [0, 0]], arco: 3 });
  p(-1, 2.8, 4, 6, 6, { mola: [[0, 1.6, 17.5]], d: [[0, 1.6, 2.6], [0, 2.2, 4], [0, 3.4, 5.2]] });
  p(-1, 2.6, 8.6, 7, 6, { choc: [-2.4, 1.5], cp: 1, deco: [['bancada', 2.3, 2, .9, -.4]] });
  p(2, 2.6, 8.6, 5, 10, { esteira: [-2.6, 0], ini: [['corvo', 0, 2]], d: [[1.5, -3], [1.5, 0], [1.5, 3]] });
  p(2, 2.8, 8.8, 5, 10, { esteira: [2.6, 0], esp: [[0, 0, 5, 1.1, 2.6, 0]], d: [[-1.5, -3], [-1.5, 3]] });
  const a = p(0, 2.8, 9.4, 8, 7, { cp: 1, ini: [['rato', -2, 1.5], ['rato', 2, 1.5]] });
  const b = p(5, 21, 6.4, 7, 7, { ini: [['maldito', -1.5, 1], ['maldito', 1.7, 1.8]], deco: [['presente', 0, 2.7, 1, .4]] });
  tir(a, b);
  lado(-1.5, -13, 7, 3.6, 3.6, { mv: { e: 's', a: 2.6, v: .9 }, d: 'c' }); lado(-3, -4.6, 6.6, 4.2, 4.2, { pres: [0, 0] });
  p(5, 2.8, 6.8, 3.4, 3.4, { mv: { e: 'x', a: 2.6, v: 1.3 } });
  p(2, 2.8, 7.4, 3.4, 3.4, { mv: { e: 'x', a: -2.6, v: 1.3 } });
  p(0, 3, 8, 6, 15, { cp: 1, prensa: [[-1.5, -2.5, 3, 2.4, 2.8, 0], [1.5, 0, 3, 2.4, 2.8, .5], [-1.5, 2.8, 3, 2.4, 2.8, 0]], d: [[1.5, -2.5], [-1.5, 0], [1.5, 2.8], [0, 6]], ini: [['artilheiro', 0, 6]] });
  lado(8, 2, 9.2, 4, 4, { pres: [0, 0], deco: [['bengala', 1.3, 1.2, .9, 2.4]] });
  p(0, 2.8, 8.4, 3.4, 3.4, { pisca: [3, 0] });
  p(0, 2.4, 8.8, 3.4, 3.4, { pisca: [3, .5] });
  p(0, 3, 8.8, 9, 7, { cp: 1, choc: [3.2, 1.4], deco: [['pilha', -3.4, 1.6, 1.1], ['bancada', 3, 2.6, 1, -.3]] });
  p(0, 3, 8.8, 17, 16, { chefe: 'quebra_nozes', arco: 3, deco: [['pilha', -7.2, 6.4, 1.3], ['pilha', 7.2, 6.4, 1.3, 1], ['bengala', -7.8, -7.2, 1], ['bengala', 7.8, -7.2, 1, 3.1], ['arvore', 0, 7.2, .8]] });
});

const floresta = () => monta({ id: 'floresta', nome: 'Floresta da Aurora', chefeNome: 'Cervo Sombrio', sub: 'Gelo, vento e o Rei do Inverno no seu encalço', musica: 'sinos', meta: 80 }, ({ p, lado, caca, tir }) => {
  p(0, 0, 0, 11, 11, { dica: 'g0', deco: [['pinheiro', -4.4, 2.5, 1.2], ['pinheiro', 4.5, 3.4, 1], ['pinheiro', -3.8, -2.8, .8], ['fogueira', 3.2, -.5, 1], ['gelo', 4.4, -3.8, 1]] });
  p(-1, 2.4, .2, 7, 9, { gelo: 1, dica: 'gelo', arco: 3, d: [[-2, -2.5], [2, 0], [-2, 2.5]] });
  p(1, 3, .7, 7, 7, { ini: [['guardiao', 0, 1.6]], dica: 'guardiao', deco: [['pinheiro', 2.9, 2.6, .8]] });
  p(3, 3, 1.3, 4.2, 9, { gelo: 1, estal: [[-1, -2], [1, .5], [-1, 3]], dica: 'estal' });
  p(0, 3, 2, 7, 6, { cp: 1, ini: [['corvo', -1, 1], ['corvo', 2, 1.6]] });
  lado(-8.6, 1, 3, 4, 4, { pres: [0, 0], estal: [[0, 0]] });
  p(-1, 3, 2.4, 5, 11, { vento: [4.2, 4], dica: 'vento', d: [[-1, -3], [1, 0], [-1, 3]] });
  p(0, 3.2, 3, 3.6, 3.6, { mv: { e: 'y', a: 1.1, v: 1.2 } });
  p(2, 3, 3.8, 7, 7, { ini: [['feiticeira', 0, 2.2]], choc: [-2.6, 1.5], dica: 'feiticeira', deco: [['gelo', 2.7, 2.6, 1.2], ['gelo', -2.7, 2.8, .9, 1]] });
  p(0, 3, 4.2, 9, 12, { gelo: 1, pend: [[0, -2, 3.4, 1.7], [0, 2.4, 3.4, 1.7, 1.6]], dica: 'pend', d: [[0, 0], [0, 4.4], [0, -4.4]] });
  const c0 = p(0, 3, 4.6, 8, 7, { cp: 1, dica: 'caca', deco: [['pinheiro', -3.3, 2, 1], ['pinheiro', 3.3, 2, 1]] });
  const c1 = p(0, 2.2, 4.6, 6, 12, { d: [[0, -4], [0, -1.5], [0, 1], [0, 3.5]], esp: [[-1.6, 1.4, 2.8, 1]] });
  p(1.5, 2.6, 5, 5, 8, { arco: 3, gelo: 1 });
  p(-.5, 2.6, 5.4, 4, 4, { cai: 1 });
  p(-1.5, 2.4, 5.8, 4, 4, { cai: 1 });
  p(0, 2.6, 5.8, 5, 12, { arco: 3, esp: [[1.2, -2, 2.6, 1], [-1.2, 2.5, 2.6, 1]], d: [[-1.4, -2], [1.4, 2.5]] });
  p(1, 6, 5.8, 5, 6, { arco: 5, alto: 2.6 });
  const c2 = p(0, 2.8, 6.2, 9, 8, { cp: 1, choc: [0, 2.4], deco: [['pinheiro', -3.8, 2.8, 1.1], ['lampiao', 3.8, 2]] });
  caca(c1, c2);
  lado(9.2, 0, 7.4, 4.4, 4.4, { pres: [0, 0], ini: [['guardiao', 0, 1]] });
  p(-2, 3, 6.8, 4, 8, { gelo: 1, vento: [-3.6, 3.6], d: [[1, -2], [1, 2]] });
  p(-2, 3, 7.4, 6, 6, { mola: [[0, 1.6, 17.5]], d: [[0, 1.8, 2.6], [0, 2.4, 4.2]] });
  const a = p(-2, 2.8, 11.8, 7, 7, { ini: [['feiticeira', 1.8, 2], ['corvo', -2, 1]], cp: 1 });
  const b = p(2, 20, 8.4, 7, 7, { ini: [['guardiao', -1.6, 1], ['guardiao', 1.8, 1.8]] });
  tir(a, b);
  lado(-4, -14, 9.6, 3.6, 3.6, { d: 'c', cai: 1 }); lado(-5, -6, 9, 4, 4, { pres: [0, 0] });
  p(2, 3, 8.8, 3.4, 3.4, { cai: 1 });
  p(0, 2.6, 9.2, 3.4, 3.4, { mv: { e: 'x', a: 2.4, v: 1.3 } });
  p(0, 3, 9.6, 6, 13, { gelo: 1, rola: [[0, 5.5, 0]], dica: 'rola', d: [[-2, -4], [2, 0], [-2, 4]] });
  p(0, 3, 9.8, 9, 7, { cp: 1, choc: [3.2, 1.2], deco: [['pinheiro', -3.8, 2.4, 1.2], ['pinheiro', 3.8, 2.8, 1]] });
  p(0, 3, 9.8, 18, 17, { chefe: 'cervo', arco: 3, deco: [['pinheiro', -8, 7, 1.4], ['pinheiro', 8, 7, 1.4], ['pinheiro', -8, -7.4, 1], ['pinheiro', 8, -7.4, 1], ['gelo', -8.2, 1, 1.3], ['gelo', 8.2, 1.5, 1.3], ['arvore', 0, 7.6, .8]] });
});

const castelo = () => monta({ id: 'castelo', nome: 'Castelo do Krampus', chefeNome: 'Krampus', sub: 'Tudo o que você aprendeu, de uma vez só', musica: 'rei', meta: 90 }, ({ p, lado, tir }) => {
  p(0, 0, 0, 11, 11, { dica: 'c0', deco: [['fogueira', -3.8, 2.8, 1.1], ['fogueira', 3.8, 2.8, 1.1], ['treno', 3.4, -2.6, 1, .6]] });
  p(0, 3, .5, 7, 7, { ini: [['carvoeiro', -1.6, 1.4], ['carvoeiro', 1.6, 1.8]], arco: 3 });
  p(0, 3, 1, 5, 13, { rola: [[0, 6, 0]], d: [[-1.7, -4], [1.7, 0], [-1.7, 4]] });
  p(2, 3, 1.6, 3.4, 3.4, { cai: 1 });
  p(-1, 2.6, 2.2, 3.4, 3.4, { pisca: [3.2, 0] });
  p(1, 2.4, 2.8, 3.4, 3.4, { pisca: [3.2, .5] });
  p(0, 3, 3.4, 9, 10, { cp: 1, barra: [[0, .6, 3.9, 1.7, 3]], d: [[-3.4, 0], [3.4, 0], [0, 4]] });
  lado(9.4, 1, 4.6, 4.2, 4.2, { pres: [0, 0], ini: [['feiticeira', 1, 1.2]] });
  p(0, 3, 4, 7, 7, { ini: [['guardiao', 0, 1.6], ['corvo', 1.5, -1]], deco: [['fogueira', -2.8, 2.6, .8]] });
  p(0, 3, 4, 5, 12, { esteira: [0, -2.6], esp: [[0, -2, 5, 1, 2.4, 0], [0, 2, 5, 1, 2.4, .5]], d: [[0, 0], [0, 4]] });
  p(0, 3, 4.6, 7, 7, { cp: 1, choc: [-2.4, 1.6], mola: [[0, 2, 17.5]], d: [[0, 2.2, 2.6], [0, 2.8, 4.2]] });
  p(-2, 2.8, 9, 7, 7, { ini: [['artilheiro', -1.6, 2.2], ['artilheiro', 1.6, 2.2]], arco: 0 });
  p(-2, 3, 9.4, 8, 12, { pend: [[0, -3, 3, 2, 0], [0, 0, 3, 2, 1.2], [0, 3, 3, 2, 2.4]], d: [[0, -1.5], [0, 1.5], [0, 4.6]] });
  const a = p(0, 3, 10, 8, 7, { cp: 1, ini: [['rato', -2, 1.5], ['carvoeiro', 2, 1.6]] });
  const b = p(-4, 22, 7, 7, 7, { ini: [['maldito', 1.5, 1], ['corvo', -1, 1.5]], deco: [['presente', -1.6, 1.8, 1, .3]] });
  tir(a, b);
  lado(3.4, -15, 8.4, 3.6, 3.6, { d: 'c', pisca: [4, 0] }); lado(4.4, -7, 7.8, 4, 4, { pres: [0, 0], ini: [['corvo', 0, 0]] });
  p(-3, 3, 7.4, 5, 10, { vento: [4, 3.4], estal: [[-1, -2.5], [1, 0], [-1, 2.5]], d: [[-1, -2], [-1, 2]] });
  p(-1, 3, 8, 3.4, 3.4, { mv: { e: 'x', a: 2.6, v: 1.5 } });
  p(1, 3, 8.6, 3.4, 3.4, { mv: { e: 'y', a: 1.2, v: 1.4 } });
  p(1, 3, 9.2, 6, 14, { cp: 1, prensa: [[-1.5, -3, 3, 2.2, 2.5, 0], [1.5, -.6, 3, 2.2, 2.5, .5], [-1.5, 1.9, 3, 2.2, 2.5, 0]], ini: [['feiticeira', 0, 5.6]], d: [[1.5, -3], [-1.5, -.6], [1.5, 1.9]] });
  lado(-7.4, 3, 10.4, 4.2, 4.2, { pres: [0, 0], ini: [['guardiao', 0, .8]] });
  p(1, 6.4, 9.2, 7, 7, { arco: 5, alto: 2.6, ini: [['rato', -1.8, 1.4], ['guardiao', 1.6, 1.6]] });
  p(0, 3, 9.6, 6, 13, { gelo: 1, rola: [[-1.6, 6.5, 0], [1.6, 6.5, .5]], d: [[0, -3], [0, 0], [0, 3]] });
  p(0, 3, 10, 9, 7, { cp: 1, choc: [3.2, 1.2], deco: [['fogueira', -3.4, 2, 1], ['sinos', 3.4, 2.6, 1, -.4]] });
  p(0, 3, 10, 19, 17, { chefe: 'krampus', arco: 3, deco: [['fogueira', -8.4, 7, 1.4], ['fogueira', 8.4, 7, 1.4], ['fogueira', -8.4, -7.4, 1.1], ['fogueira', 8.4, -7.4, 1.1], ['pilha', -5.4, 7.2, 1.2], ['pilha', 5.4, 7.2, 1.2, 1], ['treno', 0, 7.2, 1.3, 0]] });
});

export const FASES = [vila, fabrica, floresta, castelo];
export const DICAS = {
  andar: 'Leve o Pipo pela trilha de doces e pule entre as ilhas', golpe: 'Use a bengala ou pule na cabeça dos inimigos', duplo: 'Vão largo: pule de novo no ar',
  move: 'Esta ilha anda. Espere a hora certa', bola: 'De longe, atire uma bola de neve', cai: 'Ilha rachada: não fique parado', barra: 'Pule quando a barra chegar',
  mola: 'Pise na mola para subir', tirolesa: 'Na próxima ilha, use a bengala no cabo', espinho: 'Passe pela direita ou pule os cristais', chefe: 'Chefe à frente! Ele cansa depois de atacar',
  f0: 'Os brinquedos enlouqueceram. Cuidado com as máquinas', esteira: 'A esteira empurra você', rato: 'O rato avisa antes de correr. Saia da frente', prensa: 'Passe quando a prensa subir',
  maldito: 'Nem todo presente é presente', pisca: 'Estas ilhas aparecem e somem', g0: 'No gelo, comece a frear antes', gelo: 'Escorrega! Solte o direcional cedo', guardiao: 'O escudo só protege a frente. Mergulhe por cima',
  estal: 'O gelo do teto cai quando você passa', vento: 'O vento vem em rajadas', feiticeira: 'Rebata os cristais com a bengala', pend: 'Espere o enfeite passar', caca: 'O Rei do Inverno vem aí. Não pare de correr!', rola: 'Desvie das bolas de neve gigantes',
  c0: 'Os presentes roubados estão lá em cima',
};
