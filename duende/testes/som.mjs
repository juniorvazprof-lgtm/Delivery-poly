// Som no navegador: cada mapa toca a sua trilha, o chefe troca e devolve, e a emenda não deixa buraco. node testes/som.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright'), R = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const srv = http.createServer((q, r) => { const f = path.join(R, decodeURI(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'audio/mpeg' }); fs.createReadStream(f).pipe(r); }).listen(0); await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] }), { build } = createRequire(import.meta.url)('esbuild');
const js = (await build({ stdin: { contents: "export { criaSom } from './src/som.js'; export { FAIXAS } from './src/faixas.js';", resolveDir: R }, bundle: true, write: false, format: 'iife', globalName: 'S' })).outputFiles[0].text; let ruim = 0; const diz = (ok, t) => { if (!ok) ruim++; console.log(ok ? 'ok ' : 'FALHOU', t); };
const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/README.md`); await p.addScriptTag({ content: js });
const r = await p.evaluate(async () => {
  const esp = ms => new Promise(r => setTimeout(r, ms)), out = {}, AC = AudioContext; let an, ctx; const con = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (d, ...a) { if (d === this.context.destination) { ctx = this.context; an = ctx.createAnalyser(); an.fftSize = 32768; con.call(this, an); } return con.call(this, d, ...a); };
  const nivel = async (n = 6) => { let s = 0, k = 0; const q = new Float32Array(32768); for (let i = 0; i < n; i++) { await esp(700); an.getFloatTimeDomainData(q); for (const v of q) { s += v * v; k++; } } return +(10 * Math.log10(s / k + 1e-12)).toFixed(1); };
  const som = S.criaSom(); som.liga(); som.toca('jingle'); await esp(500); out.sint = await nivel();
  som.toca('x1', 'vila', true); await esp(2500); out.vila = await nivel(); out.estado = som.estado();
  som.toca('chefe'); await esp(900); out.chefe = await nivel(4); out.noChefe = som.estado(); som.toca('x1', 'vila'); await esp(500); out.volta = som.estado();
  som.toca('deck', 'nada'); out.semArquivo = som.estado();
  // arquivos: duração e emenda, com o próprio decodificador do navegador
  out.arq = {}; for (const [f, [a, c]] of Object.entries(S.FAIXAS)) { const u = await ctx.decodeAudioData(await (await fetch(`musica/${f}.mp3`)).arrayBuffer()), o = new OfflineAudioContext(1, 48000 * 4, 48000), s = o.createBufferSource(); s.buffer = u; s.loop = true; s.loopStart = a; s.loopEnd = c; s.connect(o.destination); s.start(0, c - 2); const d = (await o.startRendering()).getChannelData(0); const rms = (i, n) => { let q = 0; for (let k = i; k < i + n; k++) q += d[k] * d[k]; return Math.sqrt(q / n); }; let salto = 0, max = 0; for (let k = 1; k < d.length; k++) { const v = Math.abs(d[k] - d[k - 1]); if (Math.abs(k - 96000) < 480) salto = Math.max(salto, v); else max = Math.max(max, v); } out.arq[f] = { dur: +u.duration.toFixed(2), fim: c, emenda: +rms(96000 - 2400, 4800).toFixed(3), antes: +rms(48000, 43000).toFixed(3), salto: +(salto / max).toFixed(2) }; }
  return out;
});
diz(r.estado.tocando && r.estado.faixa === 'vila' && r.vila > -60, `trilha da vila toca (${r.vila} dB; sintetizada ${r.sint} dB; chefe ${r.chefe} dB)`); diz(!r.noChefe.tocando && !r.noChefe.faixa, 'o chefe cala a trilha'); diz(r.volta.tocando, 'a trilha volta depois do chefe'); diz(!r.semArquivo.faixa, 'sem trilha, toca a sintetizada');
for (const [f, q] of Object.entries(r.arq)) diz(q.dur > q.fim && q.emenda > q.antes * .3 && q.salto <= 1, `${f}: ${JSON.stringify(q)}`);
// o jogo inteiro, nas duas versões
await Promise.all([[`http://localhost:${srv.address().port}/index.html`, 0], [pathToFileURL(path.join(R, 'jogo-completo.html')).href, 2]].map(async ([u, i]) => { const p = await b.newPage({ viewport: { width: 400, height: 240 } }), er = []; p.on('pageerror', e => er.push(e.message)); await p.addInitScript('globalThis.__TESTE__=1'); await p.goto(u); await p.waitForFunction('globalThis.jogo?.som', null, { timeout: 60000 }); await p.evaluate(i => jogo.comeca(i), i); await p.waitForFunction('jogo.som.estado().tocando', null, { timeout: 40000 }).catch(() => {}); const e = await p.evaluate('jogo.som.estado()'); diz(e.tocando && !er.length, `${u.split('/').pop()}: ${JSON.stringify(e)} ${er}`); }));
await b.close(); srv.close(); process.exit(ruim ? 1 : 0);
