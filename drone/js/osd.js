// Letreiro do oculos (OSD), desenhado num canvas que entra na imagem junto com o chiado.
import * as T from '../vendor/three.js';
import { U } from './tela.js';
import { pref } from './config.js';
import { G } from './noite.js';
const c = document.createElement('canvas'), g = c.getContext('2d'); let tx, E = 1; const V = new T.Vector3();
export function tamanho(w, h) { E = Math.min(2, Math.max(1, 900 / Math.max(w, h))); c.width = Math.round(w * E); c.height = Math.round(h * E); tx?.dispose(); tx = new T.CanvasTexture(c); tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.premultiplyAlpha = true; U.o.value = tx; }
const F = "'VT323',ui-monospace,Menlo,monospace";
export function desenha(D) {
  const nv = G.uNev.value > .5, ct = nv ? '#000' : 'rgba(0,0,0,.85)', gr0 = nv ? 1.6 : 0;   // na neve o contorno fica mais grosso e fechado, senao o letreiro some no branco
  const W = c.width / E, A = c.height / E; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(E, 0, 0, E, 0, 0); g.lineJoin = 'round'; const b = Math.max(20, Math.min(30, A * .052)), mx = Math.max(16, W * .025), pisca = D.t % .7 < .45;
  const esc = (s, x, y, al = 'left', t = b, cor = '#fff') => { g.font = `${t}px ${F}`; g.textAlign = al; g.textBaseline = 'middle'; g.strokeStyle = ct; g.lineWidth = 4 + gr0; g.strokeText(s, x, y); g.fillStyle = cor; g.fillText(s, x, y); }, linha = (P, l = 2, cor = '#fff') => { g.beginPath(); P.forEach(([x, y], i) => i % 2 ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = ct; g.lineWidth = l + 2.5 + gr0; g.stroke(); g.strokeStyle = cor; g.lineWidth = l; g.stroke(); };
  const d = D.dr; if (!d) { tx.needsUpdate = true; return; } const cx = W / 2, cy = A / 2, y0 = 26;
  // como nos drones de verdade: letras brancas espacadas, bussola em cima, mira pequena e horizonte de tracinhos em degraus
  const pe = W < A, cor2 = '#ff6a55', cai = (x, y, w, h, cor = '#fff') => { const e = nv ? 2 : 1.5; g.fillStyle = ct; g.fillRect(x - e, y - e, w + e * 2, h + e * 2); g.fillStyle = cor; g.fillRect(x, y, w, h); };
  g.letterSpacing = pe ? '1px' : '2px'; const vb = (22.0 + 3.2 * d.bat - d.empuxo * .035).toFixed(1), xe = 80, y1 = y0 + b * 1.02;
  if (d.bat > .2 || pisca) { cai(xe, y0 - 8, 8, 16); cai(xe + 2, y0 - 11, 4, 2); if (d.bat < .97) { g.fillStyle = '#000'; g.fillRect(xe + 1.5, y0 - 6.5, 5, 13 * (1 - d.bat)); } esc(pe ? `${Math.round(d.bat * 100)}%` : `${vb}V ${Math.round(d.bat * 100)}%`, xe + 15, y0); }
  if (D.sinal > .35 || pisca) { for (let i = 0; i < 4; i++) { const h = 4 + i * 4; if (D.sinal > .28 + i * .18) cai(xe - 3 + i * 5, y1 + 8 - h, 2.5, h); } esc(`${Math.round(D.sinal * 99)}`, xe + 22, y1); }
  esc(D.tempo, W - mx, y0, 'right'); if (D.info) esc(D.info, cx, y0 + b * (pe ? 2.35 : 1.55), 'center', b * (pe ? .84 : .88));
  { const lb = pe ? 40 : Math.min(150, W * .13), gr = 55, cab = ((-d.rumo * 57.2958) % 360 + 360) % 360; g.save(); g.beginPath(); g.rect(cx - lb, 0, lb * 2, 60); g.clip(); for (let a = Math.ceil((cab - gr) / 10) * 10; a <= cab + gr; a += 10) { const x = cx + (a - cab) / gr * lb, m = ((a % 360) + 360) % 360, n = { 0: 'N', 90: 'L', 180: 'S', 270: 'O' }[m]; if (n) esc(n, x, 17, 'center', b * .85); else cai(x - .75, m % 30 ? 21 : 17, 1.5, m % 30 ? 4 : 8); } g.restore(); cai(cx - 1, 29, 2, 6); }
  const lx = Math.min(W * .30, 270); esc(`${Math.round(d.v.length() * 3.6)}`, cx - lx, cy, 'right', b * 1.1); esc('km/h', cx - lx + 5, cy + 2, 'left', b * .7); esc(`${Math.round(D.alt)}`, cx + lx, cy, 'right', b * 1.1); esc('m', cx + lx + 5, cy + 2, 'left', b * .7);
  // horizonte: nove tracinhos que sobem e descem em degraus de 3 pontos
  const tg = Math.tan(D.rol), co = Math.cos(D.rol), pas = Math.min(26, W * .038); if (Math.abs(tg) < 5) for (let i = -4; i <= 4; i++) { const x = i * pas, y = Math.round((D.arf * A * .62 / Math.max(.2, Math.abs(co)) * Math.sign(co) + x * tg) / 3) * 3; if (Math.abs(y) < A * .3 && (i || Math.abs(y) > 8)) cai(cx + x - 5, cy + y - 1.2, 10, 2.4); }
  cai(cx - 15, cy - 1, 7, 2); cai(cx + 8, cy - 1, 7, 2); cai(cx - 3, cy - 1, 6, 2); cai(cx - 1, cy - 3, 2, 6);
  if (D.fpm) { const [x, y] = D.fpm; g.beginPath(); g.arc(x * W, y * A, 8, 0, 7); g.strokeStyle = ct; g.lineWidth = 4.5 + gr0; g.stroke(); g.strokeStyle = '#7dff5a'; g.lineWidth = 2; g.stroke(); linha([[x * W - 18, y * A], [x * W - 8, y * A], [x * W + 8, y * A], [x * W + 18, y * A], [x * W, y * A - 15], [x * W, y * A - 8]], 2, '#7dff5a'); }
  for (const m of D.marcas) { const x = m.x * W, y = m.y * A; if (m.fora) { g.save(); g.translate(x, y); g.rotate(m.a); linha([[10, 0], [-7, -10], [-7, -10], [-7, 10], [-7, 10], [10, 0]], 2.5, m.cor); g.restore(); if (m.txt) esc(m.txt, x - Math.cos(m.a) * 32, y - Math.sin(m.a) * 24, 'center', b * .8, m.cor); continue; } const r = Math.max(9, m.r * A), k = r * .45; linha([[x - r, y - r], [x - r + k, y - r], [x - r, y - r], [x - r, y - r + k], [x + r, y - r], [x + r - k, y - r], [x + r, y - r], [x + r, y - r + k], [x - r, y + r], [x - r + k, y + r], [x - r, y + r], [x - r, y + r - k], [x + r, y + r], [x + r - k, y + r], [x + r, y + r], [x + r, y + r - k]], 2, m.cor); esc(m.txt, x, y - r - b * .5, 'center', b * .8, m.cor); }
  if (D.queda) { const [x, y] = D.queda; g.beginPath(); g.arc(x * W, y * A, 15, 0, 7); g.strokeStyle = ct; g.lineWidth = 5 + gr0; g.stroke(); g.strokeStyle = '#ff5a30'; g.lineWidth = 2.4; g.stroke(); linha([[x * W - 4, y * A], [x * W + 4, y * A], [x * W, y * A - 4], [x * W, y * A + 4], [cx, cy], [cx + (x * W - cx) * .85, cy + (y * A - cy) * .85]], 1.6, '#ff5a30'); }
  const yb = A - 20; if (pe) { esc(D.modo, cx, yb, 'center', b * .85); if (D.carga) esc(D.carga, cx, yb - b * .9, 'center', b * .95, cor2); } else { const lm = Math.min(W * .16, 150); esc(D.modo, cx - lm, yb, 'center', b * .85); if (D.carga) esc(D.carga, cx + lm, yb, 'center', b * .9, cor2); } if (D.aviso && pisca) esc(D.aviso, cx, cy + A * .2, 'center', b * 1.25);
  tx.needsUpdate = true;
}
