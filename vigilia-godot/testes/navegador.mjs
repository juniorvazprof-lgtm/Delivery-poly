// Abre a página exportada e joga com mouse e com toque. node testes/navegador.mjs <pasta da página> <pasta das fotos> pc|deitado|pe
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
const { chromium } = createRequire('/')('playwright');
const [, , pasta, fotos, q] = process.argv;
const [w, h] = { pc: [1280, 720], deitado: [844, 390], pe: [390, 844] }[q];
const T = { html: 'text/html', js: 'text/javascript' };
const s = http.createServer((r, o) => {
	const f = pasta + (r.url === '/' ? '/index.html' : r.url.split('?')[0]);
	if (!fs.existsSync(f)) { o.writeHead(404); return o.end(); }
	o.writeHead(200, { 'Content-Type': T[f.split('.').pop()] || 'application/octet-stream' });
	o.end(fs.readFileSync(f));
}).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const c = await b.newContext({ viewport: { width: w, height: h }, ...(q === 'pc' ? {} : { hasTouch: true, isMobile: true, deviceScaleFactor: 3 }) });
const p = await c.newPage();
p.on('console', m => { if (!/GL Driver/.test(m.text())) console.log(q, '>', m.text().slice(0, 200)); });
p.on('pageerror', e => console.log(q, 'ERRO', e.message));
const abre = async () => { await p.goto(`http://localhost:${s.address().port}/`); await p.waitForSelector('#nota', { state: 'detached', timeout: 60000 }); await p.waitForTimeout(4000); };
const foto = n => p.screenshot({ path: `${fotos}/${q}-${n}.png` });
const t = Date.now();
await abre();
console.log(q, 'abriu em', (Date.now() - t) / 1000 - 4, 's');
await foto('1-menu');
const [bx, by] = { pc: [557, 652], deitado: [340, 342], pe: [112, 770] }[q];
if (q === 'pc') await p.mouse.click(bx, by); else await p.touchscreen.tap(bx, by);
await p.waitForTimeout(3500);
await foto('2-treino');
if (q === 'pc') {
	await p.mouse.move(640, 480); await p.mouse.down(); await p.waitForTimeout(6000); await p.mouse.up();
} else {
	const cd = await c.newCDPSession(p);
	const toque = (type, pts) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
	await toque('touchStart', [[90, h - 100]]); await toque('touchMove', [[90, h - 50]]);
	await p.waitForTimeout(6000); await foto('3-pau'); await toque('touchEnd', []);
	if (q === 'deitado') { // pula o treino, abre a bolsa, arrasta em cima do detalhe do item e gira o aparelho
		const usa = async (x, y) => { await p.touchscreen.tap(x, y); await p.waitForTimeout(1500); };
		await usa(560, 352); await foto('6-pulou'); await usa(807, 35); await foto('7-bolsa');
		await toque('touchStart', [[640, 150]]);
		for (let y = 140; y >= 20; y -= 10) { await toque('touchMove', [[640, y]]); await p.waitForTimeout(40); }
		await toque('touchEnd', []); await p.waitForTimeout(1200); await foto('8-rolou');
		await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1500); await foto('9-girou');
		await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(1500);
	}
}
await p.waitForTimeout(3000);
await foto('4-passo2');
await abre();
await foto('5-reabriu');
await b.close();
s.close();
