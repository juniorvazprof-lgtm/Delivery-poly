// Uso: node kart/testes/tela.mjs pasta — abre o jogo e fotografa menu e corrida.
import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
export const url = new URL('../kart-completo.html', import.meta.url).href;
export const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
export const abre = async (w, h, o = {}, u = url) => { const c = o.ctx ?? await b.newContext({ viewport: { width: w, height: h }, locale: 'pt-BR', ...o }); if (!o.ctx) await c.addInitScript('globalThis.__TESTE__=1'); const p = await c.newPage(); p.erros = []; p.on('pageerror', e => { p.erros.push(e.message); console.log('ERRO', e.message, (e.stack || '').split('\n')[1]?.slice(0, 120)); }); p.on('console', m => m.type() === 'error' && console.log('console:', m.text().slice(0, 300))); await p.goto(u); await p.waitForFunction('globalThis.jogo', null, { timeout: 25000 }); return p; };
// corre n segundos de uma vez, sem esperar o relógio, e desenha no fim
export const corre = (p, s) => p.evaluate(s => { jogo.para = 1; const k = Math.round(s * 60); for (let i = 0; i < k; i++) { jogo.passo(jogo.st, {}, 1 / 60, jogo.evento); if (i % 4 === 0 && i > k - 200) jogo.palco.quadro(jogo.st, 1 / 15); } jogo.palco.quadro(jogo.st, 1 / 60); jogo.hud(); }, s);
