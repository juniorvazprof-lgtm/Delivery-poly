// Missoes. Cada uma monta os alvos e diz quando terminou.
import * as T from '../vendor/three.js';
import { altura, SITIOS, sDe, ESTRADA, BASE, clamp, colide, naEstrada, POSTOS, PISOS, noPredio, solo } from './mundo.js';
import { Alvo } from './inimigos.js';
import { novo } from './modelos.js';
import { som } from './som.js';
const vivos = J => J.alvos.filter(a => a.vivo && !a.isca).length, fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export { fmt };
export const MISSOES = [
  { id: 'treino', nome: 'Campo de treino', curta: 'Oito arcos e três carcaças', texto: 'Aprenda a voar. Passe pelos oito arcos na ordem e depois acerte as três carcaças marcadas no campo.', drones: 8, tipos: ['vespa', 'gaviao'],
    saida: { x: 60, z: 470, y: 26, r: 0 },
    montar(J) { this.n = 0; const P = [[34, 560, 9, .1], [14, 500, 13, .15], [40, 430, 10, -.5], [90, 370, 16, -.8], [165, 330, 11, -1.35], [235, 320, 8, -1.9], [285, 372, 12, -2.9], [262, 432, 9, 2.6]]; J.portoes = P.map(([x, z, h, r]) => { const o = novo('portao'); o.position.set(x, altura(x, z) + h, z); o.rotation.y = r; J.poe(o); return { o, r, ok: false }; }); for (const [x, z, r] of [[215, 372, .4], [262, 342, 2], [228, 420, 1.2]]) J.alvos.push(new Alvo(J.cena, 'alvo', x, z, r)); this.V = new T.Vector3(); },
    atualizar(dt, J) { const g = J.portoes[this.n]; J.portoes.forEach((p, i) => { p.o.visible = i >= this.n && i < this.n + 3; }); if (g && J.dr) { this.V.copy(J.dr.p).sub(g.o.position); const c = Math.cos(g.r), s = Math.sin(g.r), x = this.V.x * c - this.V.z * s, z = this.V.x * s + this.V.z * c; if (Math.abs(z) < 1.3 && Math.hypot(x, this.V.y) < 2.7) { this.n++; J.pts += 50; som.arco(); if (this.n === J.portoes.length) J.fala('Arcos completos. Agora, as carcaças'); } } return !vivos(J) && this.n >= 8 ? 'vence' : null; },
    info(J) { return this.n < 8 ? `ARCO ${this.n + 1}/8` : `CARCAÇAS ${3 - vivos(J)}/3`; }, guia(J) { return J.portoes[this.n]?.o.position; } },
  { id: 'comboio', nome: 'Comboio na estrada', curta: 'Cinco veículos rumo à ponte', texto: 'Cinco veículos seguem para a ponte e não param: contornam os destroços e continuam. Acerte todos antes que atravessem o rio. Por cima e por trás a blindagem é mais fraca, e bem acima deles as armas não alcançam.', drones: 9, tipos: ['vespa', 'gaviao'],
    saida: { x: 20, z: 170, y: 55, r: .75 },
    montar(J) { ['blindado', 'caminhao', 'tanque', 'caminhao', 'blindado'].forEach((t, i) => J.alvos.push(new Alvo(J.cena, t, 0, 0).naVia(150 - i * 24, 5.6))); this.fim = sDe(285); },
    atualizar(dt, J) { if (!vivos(J)) return 'vence'; const l = Math.max(...J.alvos.filter(a => a.vivo).map(a => a.s)); this.falta = (this.fim - l) / 5.6; return this.falta <= 0 ? 'perde' : null; },
    info(J) { return `COMBOIO ${5 - vivos(J)}/5  PONTE ${fmt(Math.max(0, this.falta || 0))}`; }, motivo: 'O comboio atravessou a ponte.' },
  { id: 'interferencia', nome: 'Zona de interferência', curta: 'Interferidor, antiaéreos e blindados', texto: 'Um interferidor derruba o seu vídeo e dois antiaéreos vigiam a área. Voe baixo, use o relevo e as árvores para se esconder. O sinal volta quando o interferidor cai.', drones: 10, tipos: ['vespa', 'gaviao'],
    saida: { x: 40, z: 60, y: 40, r: .1 },
    montar(J) { const a = (t, i, dx, dz, r) => { const s = SITIOS[i]; J.alvos.push(new Alvo(J.cena, t, s.x + dx, s.z + dz, r)); if (t === 'antiaereo') { const o = novo('sacos'); o.position.set(s.x + dx, altura(s.x + dx, s.z + dz), s.z + dz); J.poe(o); } }; a('interferidor', 3, 0, 0, .6); a('antiaereo', 1, 0, 0, 3.4); a('antiaereo', 2, 0, 0, 2.7); a('tanque', 3, -9, 9, 2.6); a('blindado', 3, 10, 6, 3.6); },
    atualizar(dt, J) { return vivos(J) ? null : 'vence'; }, info(J) { return `ALVOS ${5 - vivos(J)}/5`; } },
  { id: 'enxame', nome: 'Defesa da base', curta: 'Nove asas voadoras', texto: 'Nove asas voadoras descem do norte em direção à base. Derrube-as no ar chegando bem perto. A base aguenta três impactos.', drones: 14, tipos: ['falcao'],
    saida: { x: 40, z: 560, y: 45, r: 0 },
    montar(J) { this.n = 0; this.t = 3; this.base = 3; },
    atualizar(dt, J) { this.t -= dt; if (this.n < 9 && this.t <= 0) { const x = clamp(-420 + (this.n * 397) % 860, -480, 460), a = new Alvo(J.cena, 'asa', x, -560 - (this.n % 3) * 60); a.alt = 48 + (this.n * 17) % 38; a.p.y = altura(a.p.x, a.p.z) + a.alt; a.rumo = Math.PI; J.alvos.push(a); this.n++; this.t = this.n % 3 ? 5 : 21; J.fala(this.n % 3 === 1 ? 'Asas a caminho' : ''); } for (const a of J.alvos) if (a.vivo && (Math.hypot(a.p.x - BASE.x, a.p.z - BASE.z) < 9 || a.p.y < altura(a.p.x, a.p.z) + .5)) { const perto = Math.hypot(a.p.x - BASE.x, a.p.z - BASE.z) < 40; a.morre(); if (perto) { this.base--; J.fala('A base foi atingida'); } } return this.base <= 0 ? 'perde' : this.n >= 9 && !vivos(J) ? 'vence' : null; },
    info(J) { return `ASAS ${this.n - vivos(J)}/9  BASE ${'I'.repeat(Math.max(0, this.base))}`; }, motivo: 'A base não resistiu.' },
  { id: 'cacada', nome: 'Caçada noturna', curta: 'Cinco veículos no escuro', texto: 'Um comboio cruza a noite de faróis apagados rumo à ponte e não para por nada: contorna o que explodir na frente e segue. Ache os cinco pela câmera térmica. Motor de verdade tem um ponto quente. Isca inflável esquenta por igual.', drones: 10, tipos: ['vespa', 'gaviao'], noite: true, visor: true,
    saida: { x: -60, z: 40, y: 45, r: 1.1 },
    montar(J) { const s = sDe(-800); ['blindado', 'caminhao', 'tanque', 'caminhao', 'blindado'].forEach((t, i) => J.alvos.push(new Alvo(J.cena, t, 0, 0).naVia(s - i * 24, 4.8))); for (const [i, t] of [[3, 'tanque'], [4, 'caminhao']]) J.alvos.push(new Alvo(J.cena, t, SITIOS[i].x, SITIOS[i].z, i).fazIsca()); this.fim = sDe(285); this.viu = false; },
    alarme(J) { if (!this.viu) { this.viu = true; J.fala('Eles viram o drone e aceleraram'); } },
    atualizar(dt, J) { const v = J.alvos.filter(a => a.vivo && a.via); if (!v.length) return 'vence'; this.falta = (this.fim - Math.max(...v.map(a => a.s))) / 4.8; return this.falta <= 0 ? 'perde' : null; },
    info(J) { return `ALVOS ${5 - vivos(J)}/5  PONTE ${fmt(Math.max(0, this.falta || 0))}`; }, motivo: 'O comboio atravessou a ponte no escuro.' },
  { id: 'bonecos', nome: 'Bonecos armados', curta: 'Dez bonecos com a 12', texto: 'Quatro na trincheira, três dentro de prédios destruídos e três na vila, com espingardas 12 que alcançam 60 metros. Acerte dentro da trincheira e entre voando pelos rombos dos prédios.', drones: 16, tipos: ['vespa', 'gaviao'], temNeve: true,
    saida: { x: 20, z: 150, y: 45, r: .1 },
    montar(J) { const V = new T.Vector3(); const fixo = (x, z, r) => { const a = new Alvo(J.cena, 'boneco', x, z, r); a.parado = true; J.alvos.push(a); }; for (const [x, z] of POSTOS) fixo(x, z, Math.PI + Math.random() - .5); for (const [k, u, v, r] of [[0, -3.4, .6, 1.6], [1, 7.2, -.6, -1.6], [2, -3.2, -1.2, 1.6]]) { const [x, z] = noPredio(PISOS[k], u, v); fixo(x, z, PISOS[k].ry + r); }
      for (const [x, z, n] of [[-20, -45, 1], [112, -88, 2]]) for (let i = 0; i < n; i++) { let X = x, Z = z; for (let k = 0; k < 40; k++) { const a = i / n * 6.28 + Math.random(), d = n > 1 ? 2.5 + Math.random() * (3 + k * .3) : k * .4; X = x + Math.cos(a) * d; Z = z + Math.sin(a) * d; if (!colide(V.set(X, altura(X, Z) + 1, Z), .8)) break; } J.alvos.push(new Alvo(J.cena, 'boneco', X, Z, Math.random() * 6.28)); } J.alvos.reverse(); },
    atualizar(dt, J) { return vivos(J) ? null : 'vence'; }, info(J) { return `BONECOS ${10 - vivos(J)}/10`; } },
  { id: 'emboscada', nome: 'Emboscada na estrada', curta: 'Espere pousado e persiga', texto: 'Neblina e pista molhada. Espere pousado na beira da estrada, deixe o veículo passar e ataque por trás. Quem vê o drone de frente dispara em zigue-zague. Destrua quatro antes que três escapem.', drones: 9, tipos: ['vespa'], nublado: true,
    pouso: (() => { const q = naEstrada(sDe(-262), {}), l = -7.4; return { x: q.x - q.dz * l, z: q.z + q.dx * l, r: Math.atan2(-q.dx, -q.dz) - .30, y: 1.74 }; })(), dica: 'Espere. Quando o veículo passar, suba e vá atrás', vitoria: 'Quatro destruídos. Estrada bloqueada',
    montar(J) { this.n = 0; this.t = 2; this.fora = 0; const c = novo('alvo'), q = this.pouso; c.position.set(q.x + Math.sin(q.r) * .52, altura(q.x, q.z), q.z + Math.cos(q.r) * .52); c.rotation.y = q.r; J.poe(c); this.s0 = sDe(-262); this.fim = sDe(285); },
    alarme(J) { if (this.dito !== J.usados) { this.dito = J.usados; J.fala('Viram o drone e aceleraram'); } },
    atualizar(dt, J) { this.t -= dt; if (this.t <= 0 && this.n < 7) { const a = new Alvo(J.cena, ['caminhao', 'caminhao', 'blindado', 'caminhao', 'caminhao', 'blindado', 'caminhao'][this.n], 0, 0).naVia(Math.max(10, this.s0 - 300), 12.5); a.cegoAtras = true; J.alvos.push(a); this.n++; this.t = 21; }
      for (const a of [...J.alvos]) if (a.vivo && a.s > this.fim) { a.some(); J.alvos.splice(J.alvos.indexOf(a), 1); this.fora++; J.fala(this.fora < 3 ? 'Um veículo escapou pela ponte' : ''); } return J.alvos.filter(a => !a.vivo).length >= 4 ? 'vence' : this.fora >= 3 ? 'perde' : null; },
    info(J) { return `DESTRUÍDOS ${J.alvos.filter(a => !a.vivo).length}/4  ESCAPARAM ${this.fora}/3`; }, motivo: 'Três veículos escaparam pela ponte.' },
  { id: 'livre', nome: 'Voo livre', curta: 'Sem tempo e sem limite', texto: 'O mapa inteiro para voar: vila, rio, galpões e mata. Há veículos parados e um comboio dando voltas, se quiser alvos.', drones: 99, tipos: ['vespa', 'gaviao', 'falcao'], visor: true,
    saida: { x: 40, z: 470, y: 40, r: 0 },
    montar(J) { J.alvos.push(new Alvo(J.cena, 'tanque', 74, 40, .5), new Alvo(J.cena, 'caminhao', SITIOS[4].x, SITIOS[4].z, 1), new Alvo(J.cena, 'antiaereo', SITIOS[1].x, SITIOS[1].z, 3)); J.alvos[2].f = { ...J.alvos[2].f, arma: { ...J.alvos[2].f.arma, alc: 0 } }; ['caminhao', 'blindado', 'caminhao'].forEach((t, i) => J.alvos.push(new Alvo(J.cena, t, 0, 0).naVia(500 - i * 26, 8))); },
    atualizar(dt, J) { for (const a of J.alvos) if (a.vivo && a.via && a.s > ESTRADA.n * 5 - 60) a.s = 60; return null; }, info(J) { return `ACERTOS ${J.alvos.length - vivos(J)}`; } },
];
