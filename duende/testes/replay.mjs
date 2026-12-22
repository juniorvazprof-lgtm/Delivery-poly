// Joga com o robô, repete a partida no navegador e fotografa os momentos importantes.
import { joga } from './robo.mjs'; import { b, abre, pasta } from './fotos.mjs'; import { INDICE } from '../src/modelos-dados.js';
const f = +process.argv[4 - 1], trilha = [], marca = {}; const n = (t, q) => { marca[trilha.length + q] = t; };
let kills = 0; const res = joga(f, +process.argv[4] || 3, { trilha, log: (e, o) => { if (e === 'chefe') { n('chefe', 25); n('luta1', 330); n('luta2', 560); } if (e === 'caca') { n('caca', 60); n('caca2', 260); } if (e === 'abate' && ++kills % 4 === 1) n('abate' + kills, 5); if (e === 'chefeMorto') n('morto', 40); if (e === 'tirolesa') n('cabo', 50); if (e === 'onda' && !marca.o) { marca.o = 1; n('onda', 14); } if (e === 'chuva' && !marca.c) { marca.c = 1; n('chuva', 50); } } });
console.log(JSON.stringify(res)); const p = await abre(960, 540);
await p.evaluate(f => { jogo.cena.fixo = 1; jogo.comeca(f); jogo.modo = 'foto'; }, f);
let i = 0; const pontos = Object.keys(marca).map(Number).filter(x => x > 0 && x < trilha.length).sort((a, b) => a - b); pontos.push(trilha.length);
for (const t of pontos) { await p.evaluate(([tr]) => { const J = jogo; tr.forEach((e, k) => { J.anda(e, 1 / 60); if (k % 14 === 0 || k > tr.length - 6) { J.cena.quadro(J.st, k > tr.length - 6 ? 1 / 60 : 14 / 60); } }); J.hud(); }, [trilha.slice(i, t)]); i = t; await p.waitForTimeout(400); await p.screenshot({ path: `${pasta}/r${f}_${String(t).padStart(5, 0)}_${marca[t] || 'fim'}.jpg`, type: 'jpeg', quality: 80 }); }
console.log('navegador venceu:', await p.evaluate(() => { const v = jogo.st.venceu; jogo.modo = 'jogo'; return v; })); await p.waitForTimeout(1500); await p.screenshot({ path: `${pasta}/r${f}_99999_resultado.jpg`, type: 'jpeg', quality: 80 }); await b.close();
