import { Sim, DT, CROPS, ENEMY, PLACES } from './sim.js'; import { View } from './view.js'; import { UI } from './ui.js'; import { audio } from './audio.js';
const $ = s => document.querySelector(s), KEY = 'frontier-harvest', canvas = $('#c');
const store = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } } };
const opt = { sfx: .8, music: .5, assist: 1, quality: 'equilibrado', zoom: 1, vibe: true, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, diag: false, ...store.get('-opt') };

// ---------- entrada: cada dedo tem dono próprio
const inp = { mx: 0, mz: 0, aim: null, fire: false, action: false, one: {} }, keys = new Set(), fingers = new Map(); let mouse = null, mouseDown = false;
let sticks; const ST = 52;
const app = {
  opt, touch: matchMedia('(pointer: coarse)').matches, sim: null, mode: 'menu', // menu | jogo | pausa
  crop(k) { this.sim.crop = k; this.sim.tool = 'semente'; }, tool(k) { this.sim.tool = k; }, menu(tab, sel) { if (this.mode === 'jogo') this.panel(() => ui.pda(this.sim, tab, sel)); }, gun(k) { const s = this.sim; if (s.gear[k]) s.arma = k; },
  start(kind) { audio.init(opt); const save = store.get('-save'); const s = new Sim({ quick: kind === 'quick', save: kind === 'cont' ? save : null, assist: opt.assist }); this.use(s); document.body.classList.remove('inmenu'); ui.reset(); ui.close(); $('#hud').hidden = false; this.mode = 'jogo'; clearInput(); if (this.touch) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => 0)).catch(() => 0); },
  use(s) { const grow = !this.sim || this.sim.R !== s.R || !view.world; this.sim = s; if (grow) view.build(s); view.snapCam = true; view.cellT = 0; },
  toMenu() { clearInput(); this.mode = 'menu'; $('#hud').hidden = true; const sv = store.get('-save'); this.use(new Sim({ save: sv, seed: 5 })); if (!sv) { this.sim.cells.forEach((c, i) => Object.assign(c, { s: 2, crop: ['trigo', 'repolho', 'tomate', 'trigo'][c.pi % 4], g: .99, w: true })); } audio.pause(); ui.menu(sv); },
  pause() { if (this.mode !== 'jogo') return; this.mode = 'pausa'; clearInput(); audio.pause(); ui.pause(this.sim.quick); },
  place() { this.resume(); inp.one.place = true; },
  panel(f) { this.mode = 'pausa'; clearInput(); f(); },
  resume() { ui.close(); clearInput(); this.mode = 'jogo'; audio.resume(); acc = 0; },
  retry() { this.sim.retry(); this.resume(); view.snapCam = true; },
  sleep() { ui.close(); this.mode = 'pausa'; ui.fade('Dia ' + (this.sim.day + 1), () => { this.sim.sleep(); if (!this.sim.quick && !store.set('-save', this.sim.save())) ui.toast('O navegador bloqueou o salvamento. O progresso vale só até fechar.', 'bad'); view.snapCam = true; this.resume(); }); },
  setOpt(k, v) { opt[k] = v; store.set('-opt', opt); audio.vol(opt); if (this.sim) this.sim.assist = opt.assist; view.zoom = opt.zoom; if (k === 'quality') { view.scale = 1; view.px(); view.build(this.sim); } $('#diag').hidden = !opt.diag; },
  metrics() { const f = a => { const s = [...a].sort((x, y) => x - y); return s.length ? { quadros: s.length, mediana_ms: +s[s.length >> 1].toFixed(1), p95_ms: +s[Math.floor(s.length * .95)].toFixed(1) } : null; }; return JSON.stringify({ navegador: navigator.userAgent, tela: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, escala: +view.dpr.toFixed(2), qualidade: opt.quality, cultivo: f(fm.dia), invasao: f(fm.invasao), memoria_MB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null }); },
};
const ui = new UI(app); sticks = { L: $('#stL'), R: $('#stR') }; const view = new View(canvas, opt); view.zoom = opt.zoom; $('#diag').hidden = !opt.diag;
function stick(k, on, x, y, dx = 0, dy = 0) { const e = sticks[k]; e.classList.toggle('on', on); if (on) { e.style.transform = `translate(${x}px,${y}px)`; e.firstChild.style.transform = `translate(${dx}px,${dy}px)`; } }
function clearInput() { fingers.clear(); keys.clear(); mouseDown = false; Object.assign(inp, { mx: 0, mz: 0, aim: null, fire: false, action: false, one: {} }); stick('L', false); stick('R', false); document.querySelectorAll('.btn.dn').forEach(b => b.classList.remove('dn')); }
function tap(x, y) { const s = app.sim, g = view.ground(x, y); if (!g) return; let b = null, bd = 2.6; for (const e of s.enemies) { const d = Math.hypot(e.x - g.x, e.z - g.z) - e.r; if (d < bd) { bd = d; b = e; } } if (b && (s.in || s.armed())) { s.pick = b.id; ui.toast('Alvo marcado'); return; } if (!s.in && (s.phase === 'dia' || s.phase === 'calma')) { const i = s.cells.findIndex(c => Math.abs(c.x - g.x) < .63 && Math.abs(c.z - g.z) < .63); if (i >= 0 && Math.hypot(s.cells[i].x - s.p.x, s.cells[i].z - s.p.z) < 2.5) { inp.one.use = i; return; } } ui.pickCrop = false; inp.one.goto = g; }
canvas.addEventListener('pointerdown', e => {
  if (app.mode !== 'jogo') return; e.preventDefault(); if (e.pointerType === 'mouse') { if (e.button) return; mouse = XY(e); if (app.sim.in || app.sim.armed()) mouseDown = true; else tap(...mouse); return; }
  app.touch = true; document.body.classList.add('touch'); const [X, Y] = XY(e), side = X < view.w * .46 ? 'L' : 'R'; try { canvas.setPointerCapture(e.pointerId); } catch { } const pinch = side === 'R' && !app.sim.in && [...fingers.values()].find(f => f.side === 'R'); fingers.set(e.pointerId, { side: [...fingers.values()].some(f => f.side === side) ? 'P' : side, x0: X, y0: Y, x: X, y: Y, t: performance.now(), moved: false }); if (pinch) pinch.side = 'P';
}, { passive: false });
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { mouse = XY(e); return; } const f = fingers.get(e.pointerId); if (!f) return; const P = [...fingers.values()].filter(q => q.side === 'P'), d0 = P.length === 2 && Math.hypot(P[0].x - P[1].x, P[0].y - P[1].y); [f.x, f.y] = XY(e); if (d0) { const d = Math.hypot(P[0].x - P[1].x, P[0].y - P[1].y); view.zoom = Math.min(1.35, Math.max(.7, view.zoom * d0 / d)); f.moved = true; return; }
  let dx = f.x - f.x0, dy = f.y - f.y0, l = Math.hypot(dx, dy); if (!f.moved && l < 9) return; f.moved = true; if (l > ST) { const k = (l - ST) / l; f.x0 += dx * k; f.y0 += dy * k; dx = f.x - f.x0; dy = f.y - f.y0; l = ST; }
  const n = l / ST, v = n < .12 ? 0 : (n - .12) / .88; if (f.side === 'L') { inp.mx = l ? dx / l * v : 0; inp.mz = l ? dy / l * v : 0; stick('L', true, f.x0, f.y0, dx, dy); } else if (f.side === 'R' && (app.sim.in || app.sim.armed())) { inp.aim = n > .15 ? { x: dx, z: dy } : inp.aim; inp.fire = n > .3; stick('R', true, f.x0, f.y0, dx, dy); }
});
const up = e => { if (e.pointerType === 'mouse') { mouseDown = false; return; } const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.side === 'L') { inp.mx = inp.mz = 0; stick('L', false); } if (f.side === 'R') { inp.aim = null; inp.fire = false; stick('R', false); } if (!f.moved && e.type === 'pointerup' && performance.now() - f.t < 280 && app.mode === 'jogo') tap(f.x0, f.y0); };
addEventListener('pointerup', up); addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
const btn = (id, dn, upf) => { const b = $(id), off = e => { if (b.classList.contains('dn')) { b.classList.remove('dn'); upf?.(); } }; b.addEventListener('pointerdown', e => { e.preventDefault(); if (app.mode !== 'jogo') return; try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('dn'); dn(); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); };
btn('#act', () => { inp.action = true; inp.one.actionPress = true; }, () => inp.action = false); btn('#mech', () => inp.one.mech = true); btn('#place', () => inp.one.place = true); btn('#dash', () => inp.one.dash = true); btn('#pulse', () => inp.one.pulse = true);
addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); app.setOpt('diag', !opt.diag); return; } if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (app.mode === 'jogo') app.pause(); else if (app.mode === 'pausa' && !$('#modal').hidden && !$('#modal').querySelector('[data-keep]') && app.sim.phase !== 'derrota') app.resume(); return; } if (app.mode === 'pausa' && ['Tab', 'KeyM'].includes(e.code) && $('#modal .pda')) { e.preventDefault(); return app.resume(); } if (app.mode !== 'jogo') return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); keys.add(e.code); ({ KeyE: () => { inp.action = true; inp.one.actionPress = true; }, KeyF: () => inp.one.mech = true, Space: () => inp.one.dash = true, KeyQ: () => inp.one.pulse = true, Digit1: () => app.tool('enxada'), Digit2: () => app.tool('semente'), Digit3: () => app.tool('regador'), Digit4: () => app.tool('cesto'), KeyR: () => { const k = Object.keys(CROPS); app.crop(k[(k.indexOf(app.sim.crop) + 1) % 3]); }, KeyO: () => app.menu('pedir'), KeyM: () => app.menu(), Tab: () => app.menu(), KeyC: () => app.menu('construir'), KeyX: () => app.gun(app.sim.arma === 'pump' ? 'laser' : 'pump'), KeyT: () => inp.one.place = true })[e.code]?.(); });
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyE') inp.action = false; });
addEventListener('wheel', e => { if (app.mode === 'jogo') view.zoom = Math.min(1.35, Math.max(.7, view.zoom * (1 + Math.sign(e.deltaY) * .07))); }, { passive: true });
addEventListener('blur', () => app.pause()); document.addEventListener('visibilitychange', () => { if (document.hidden) app.pause(); });
// celular em pé: o jogo inteiro é desenhado deitado e os toques são convertidos
let turned = false; const XY = e => turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
const fit = () => {
  const W = innerWidth, H = innerHeight; if (!W || !H) return; turned = app.touch && H > W; const w = turned ? H : W, h = turned ? W : H, a = $('#app'), c = document.body.classList;
  a.style.width = w + 'px'; a.style.height = h + 'px'; a.style.transform = turned ? `translateX(${W}px) rotate(90deg)` : 'none'; a.style.setProperty('--vw', w / 100 + 'px'); a.style.setProperty('--vh', h / 100 + 'px');
  c.toggle('turned', turned); c.toggle('short', h <= 420); c.toggle('narrow', w <= 820); c.toggle('mid', w <= 1000); c.toggle('tiny', w < 640); clearInput(); view.resize(w, h);
}; addEventListener('resize', fit);

// ---------- laço: passo fixo com recuperação limitada
let acc = 0, last = 0, win = [], slow = 0, fast = 0, winT = 0, dgT = 0; const fm = { dia: [], invasao: [] }, rec = [];
function frameInput() {
  const k = (...a) => a.some(c => keys.has(c)) ? 1 : 0, o = { ...inp.one, mx: inp.mx, mz: inp.mz, aim: inp.aim, fire: inp.fire, action: inp.action }; inp.one = {}; if (keys.size) { const x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), z = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'); if (x || z) { o.mx = x; o.mz = z; } }
  const s = app.sim; if (mouse && (s.in || s.armed()) && !app.touch) { const g = view.ground(...mouse), b = s.in ? s.m : s.p; if (g) { o.aim = { x: g.x - b.x, z: g.z - b.z }; if (Math.hypot(o.aim.x, o.aim.z) < .5) o.aim = null; } o.fire = mouseDown; } return o;
}
function events(s) {
  for (const e of s.ev) { view.event(e, s); audio.event(e); const vib = { mechhit: 40, breach: 200, mechdown: 250, pulse: 30, hot: 60, kill: e.k === 'gigante' ? 300 : 0 }[e.t]; if (vib && opt.vibe) navigator.vibrate?.(vib);
    if (e.t === 'toast') ui.toast(e.msg, e.kind); if (e.t === 'expand') { view.build(s); } if (e.t === 'victory') setTimeout(() => { if (app.sim === s && app.mode === 'jogo') app.panel(() => ui.victory(s)); }, 900); if (e.t === 'defeat') app.panel(() => ui.defeat()); if (e.t === 'newday' && e.v) ui.toast(`Foguete da madrugada: +${e.v} moedas`, 'good');
    if (e.t === 'panel') ({ casa: () => app.panel(() => ui.house(s)), celeiro: () => s.stock() || app.menu('fazenda', 'celeiro'), silo: () => { s.refill(); ui.toast('Regador cheio', 'good'); }, carregar: () => s.loadRocket(), lancar: () => s.launch(), abrir: () => s.openPod(), abastecer: () => s.refuel(), oficina: () => app.menu('meca'), gerador: () => app.menu('pedir', 'cristal') })[e.id](); }
  s.ev.length = 0;
}
const mark = o => { o.px = o.x; o.pz = o.z; };
function frame(now) {
  requestAnimationFrame(frame); const raw = now - last; last = now; const dt = Math.min(.1, raw / 1000), s = app.sim, play = app.mode === 'jogo'; const st = { paused: app.mode === 'pausa', menu: app.mode === 'menu', action: play && inp.action, aiming: false };
  if (play) { const i = frameInput(); st.aiming = !!i.aim; acc = Math.min(acc + dt, DT * 6); let n = 0; while (acc >= DT && app.mode === 'jogo') { mark(s.p); mark(s.m); mark(s.bolt); s.enemies.forEach(mark); s.step(n++ ? { ...i, goto: null, mech: 0, dash: 0, pulse: 0, actionPress: 0, use: undefined, place: 0 } : i); acc -= DT; if (s.ev.length) events(s); } if (!n) Object.assign(inp.one, i.use !== undefined && { use: i.use }, i.place && { place: 1 }, i.goto && { goto: i.goto }, i.mech && { mech: 1 }, i.dash && { dash: 1 }, i.pulse && { pulse: 1 }, i.actionPress && { actionPress: 1 }); audio.music(s.phase === 'alerta' || s.phase === 'invasao'); ui.hud(s, view, dt); }
  view.draw(s, dt, play ? acc / DT : 1, st);
  if (play && raw < 500) { win.push(raw); const b = fm[s.phase]; if (b) { b.push(raw); if (b.length > 20000) b.splice(0, 5000); } }
  // resolução adaptativa com histerese: cai em 2 janelas lentas, só sobe depois de 6 folgadas
  if ((winT += dt) > 1 && win.length) { const a = win.reduce((x, y) => x + y, 0) / win.length; slow = a > 20 ? slow + 1 : 0; fast = a < 17.4 ? fast + 1 : 0; if (slow >= 2 && view.scale > .6) { view.scale = Math.max(.6, view.scale - .12); view.px(); slow = 0; } else if (fast >= 6 && view.scale < 1) { view.scale = Math.min(1, view.scale + .08); view.px(); fast = 0; }
    if (opt.diag) { const o = [...win].sort((x, y) => x - y), i = view.r.info.render; $('#diag').textContent = `${(1000 / a).toFixed(0)} FPS  med ${o[o.length >> 1].toFixed(1)}  p95 ${o[Math.floor(o.length * .95)].toFixed(1)} ms\n${i.calls} chamadas  ${(i.triangles / 1000).toFixed(0)}k tri\n${s.enemies.length} insetos  ${s.bullets.length} tiros  x${view.dpr.toFixed(2)}${performance.memory ? '\n' + (performance.memory.usedJSHeapSize / 1e6).toFixed(0) + ' MB' : ''}`; } win = []; winT = 0; }
}
fit(); view.load().then(() => { $('#load').remove(); app.toMenu(); requestAnimationFrame(t => { last = t; frame(t); });
  const hot = window.claude?.hot; hot?.snapshot?.(() => { const s = app.sim; return app.mode === 'menu' || s.quick ? null : { save: ['dia', 'calma'].includes(s.phase) ? s.save() : s.snap }; });
  const back = d => { if (d?.save) { store.get('-save') || store.set('-save', d.save); app.use(new Sim({ save: d.save, assist: opt.assist })); document.body.classList.remove('inmenu'); ui.reset(); $('#hud').hidden = false; app.mode = 'jogo'; app.pause(); } }; hot?.ready ? hot.ready(back) : back(hot?.data); }).catch(e => { $('#load').textContent = 'Não foi possível iniciar o 3D neste navegador. ' + e.message; console.error(e); });
window.__fh = { app, view, inp, ui, fm, audio, Sim };
