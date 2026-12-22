// Gera as ilustrações da história com o próprio jogo: node testes/quadros.mjs
import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { b, abre } from './fotos.mjs';
const p = await abre(960, 540), r = {}; await p.addStyleTag({ content: '#hud,#menu,#faixa,#carga,#livro{display:none!important}' });
const foto = async (nome, f, prep) => { await p.evaluate(([f, prep]) => { const J = jogo; J.cena.fixo = 1; if (J.modo !== 'foto' || J.INFO.indexOf(J.cena.G.M) !== f) J.comeca(f); J.modo = 'foto'; J.cena.cine = null; const M = J.INFO[f], st = J.st, q = st.p; st.fim = 0; eval(prep); for (let k = 0; k < 12; k++) J.cena.quadro(st, .06); }, [f, prep]); r[nome] = 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 74 })).toString('base64'); if (process.argv[2]) fs.writeFileSync(`${process.argv[2]}/q_${nome}.jpg`, Buffer.from(r[nome].split(',')[1], 'base64')); };
const chefe = (dist, alt, lado, extra = '') => `const pl = M.pl.at(-1), e = st.ini.find(e => e.tipo === M.pl.at(-1).chefe); Object.assign(q, { x: pl.x + 90, y: pl.y, s: pl.s, g: -1, imune: 0 }); e.dir = Math.PI + .25; q.x = pl.x - 40; J.cena.cine = { de: [e.x + ${lado}, e.y + ${alt}, -(e.s - ${dist})], para: [e.x + .4, e.y + 1.9, -e.s] }; ${extra}`;
await foto('intro0', 0, 'st.cp = 20; q.x = -30; q.s = 34; J.cena.cine = { de: [7.5, 7.5, -13], para: [-3, 3, -48] };');
await foto('intro1', 3, chefe(6.2, 1.1, 1.8));
await foto('final0', 3, chefe(4.6, 3.1, -1.5));
await foto('intro2', 3, 'q.x = -40; q.s = 62; J.cena.cine = { de: [8, 9, -52], para: [-1, 5.5, -92] };');
for (const h of ['faisca', 'cedro', 'nevena', 'tuco']) {
  await foto('heroi_' + h, 0, `J.cena.heroi('${h}'); J.cena.reinicia(); Object.assign(q, { x: .9, y: 0, s: -1.2, g: 0, dir: Math.PI - .45, imune: 0 }); st.t = 4.2; J.cena.cine = { de: [1.5, 1.35, 4.1], para: [.15, 1.12, .5] };`);
  await foto('final_' + h, 0, `Object.assign(q, { x: 1.2, y: 0, s: -1, g: 0 }); st.fim = 1; J.cena.cine = { de: [1.1, 1.3, 4.9], para: [.3, 1.5, .5] };`);
}
fs.writeFileSync(fileURLToPath(new URL('../src/quadros.js', import.meta.url)), '// Gerado por testes/quadros.mjs. Não editar à mão.\nexport const QUADROS = ' + JSON.stringify(r) + ';\n'); console.log('KB', JSON.stringify(r).length >> 10); await b.close();
