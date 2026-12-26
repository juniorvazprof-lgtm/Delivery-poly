// Pontos de interacao (etiquetas) e animacoes com tempo, usados pela loja e pelo terraco.
import * as T from '../vendor/three.js';
import { cam, J } from './jogador.js'; import { ui } from './ui.js';
export function criarPontos({ sentado, alcance = Infinity } = {}) {
  let tarefas = [], pontos = []; const ray = new T.Raycaster(), v2 = new T.Vector2(), hit = new T.Vector3(), cv = new T.Vector3(), V = (x, y, z) => new T.Vector3(x, y, z);
  const P = {
    anima: (d, f, facil = k => k * k * (3 - 2 * k)) => new Promise(ok => tarefas.push({ t: 0, d, f: k => f(facil(k)), ok })),
    espera: s => new Promise(ok => tarefas.push({ t: 0, d: s, f: null, ok })),
    zerar() { tarefas = []; },
    ponto(id, pos, tam, txt, fn, dist = 2.5) { pontos.push({ id, p: V(...pos), b: new T.Box3().setFromCenterAndSize(V(...pos), V(...tam)), fn, dist, pino: ui.pino(txt, () => P.usar(id)) }); },
    limpa(f = () => true) { pontos = pontos.filter(p => { if (f(p)) { p.pino.remove(); return false; } return true; }); },
    marcar(id) { pontos.filter(p => p.id === id).forEach(p => p.pino.classList.add('ok')); },
    usar(id) { const p = pontos.find(q => q.id === id); if (!p || !J.livre) return; const d = Math.hypot(cam.position.x - p.p.x, cam.position.z - p.p.z); if (d > p.dist) return ui.dica('Chegue mais perto'); p.fn(); },
    tocar(x, y) { if (!J.livre) return sentado?.(); v2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(v2, cam); let m = null, md = 9; for (const p of pontos) if (ray.ray.intersectBox(p.b, hit)) { const d = hit.distanceTo(cam.position); if (d < md) { md = d; m = p; } } if (m) P.usar(m.id); },
    ativar() { J.aoTocar = P.tocar; },
    tarefas(dt) { const ts = tarefas; tarefas = []; for (const t of ts) { t.t += dt; const k = Math.min(1, t.t / t.d); t.f?.(k); if (k < 1) tarefas.push(t); else t.ok(); } },
    pinos() { for (const p of pontos) { cv.copy(p.p).project(cam); const d = cam.position.distanceTo(p.p), vis = J.livre && d < alcance && cv.z < 1 && Math.abs(cv.x) < 1.05 && Math.abs(cv.y) < 1; p.pino.style.display = vis ? '' : 'none'; if (vis) { p.pino.style.transform = `translate(-50%,-100%) translate(${(cv.x * .5 + .5) * innerWidth}px,${(-cv.y * .5 + .5) * innerHeight}px)`; p.pino.classList.toggle('longe', d > p.dist + .4); } } }
  };
  return P;
}
