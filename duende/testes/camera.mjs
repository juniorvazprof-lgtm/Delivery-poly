// Mede a câmera no trecho lateral: joga com o robô e anota onde Faísca aparece na tela e a que distância. node testes/camera.mjs [largura altura]
import { joga } from './robo.mjs'; import { b, abre } from './fotos.mjs';
const [w, h] = [+process.argv[2] || 960, +process.argv[3] || 540], trilha = []; joga(4, 1, { trilha });
const p = await abre(w, h); const r = await p.evaluate(tr => {
  const J = jogo; J.cena.fixo = 1; J.comeca(4); J.modo = 'foto'; const o = []; J.cena.mudo = true;
  tr.forEach((e, k) => { J.anda(e, 1 / 60); J.cena.quadro(J.st, 1 / 60); const q = J.st.p, c = J.cena.camera, v = c.position.clone().set(q.x, q.y + .8, -q.s), d = v.distanceTo(c.position); v.project(c); o.push([q.lat, +v.x.toFixed(3), +v.y.toFixed(3), +d.toFixed(2), +c.position.x.toFixed(3), +q.x.toFixed(2), +q.s.toFixed(2), c.position.y]); });
  return o;
}, trilha.map(e => ({ ...e })));
const L = r.filter(a => a[0]), i0 = r.findIndex(a => a[0]), dep = L.slice(110), faixa = (a, c) => [Math.min(...a.map(q => q[c])), Math.max(...a.map(q => q[c]))];
let puxa = 0; const saltos = []; for (let i = 2; i < r.length; i++) { const v = Math.abs(r[i][3] - r[i - 1][3]) * 60; puxa = Math.max(puxa, v); if (v > 9) saltos.push([i, r[i][0], r[i - 1][3], r[i][3], r[i][5], r[i][6]]); } if (saltos.length) console.log('saltos', JSON.stringify(saltos.slice(0, 12)));
const longe = dep.filter(a => Math.abs(a[1]) > .2); if (longe.length) console.log('fora do centro', longe.length, JSON.stringify(longe.filter((_, i) => i % 5 === 0).slice(0, 8)));
const vy = [], ay = []; for (let i = 2; i < L.length; i++) { vy.push((L[i][7] - L[i - 1][7]) * 60); if (vy.length > 1) ay.push(Math.abs(vy.at(-1) - vy.at(-2)) * 60); } ay.sort((a, b) => a - b);
console.log(JSON.stringify({ 'velocidade vertical máxima': +Math.max(...vy.map(Math.abs)).toFixed(1), 'tranco vertical (99%)': +ay[ay.length * .99 | 0].toFixed(0), 'tranco máximo': +ay.at(-1).toFixed(0), tela: [w, h], 'x na virada': faixa(r.slice(i0, i0 + 110), 1), 'x de lado': faixa(dep, 1), 'y de lado': faixa(dep, 2), 'distância antes': r[i0 - 1][3], 'distância de lado': faixa(dep, 3), 'afastamento máximo por segundo': +puxa.toFixed(1) })); await b.close();
