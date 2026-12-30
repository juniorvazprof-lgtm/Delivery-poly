// Movimento dos personagens: mistura ciclos de captura (100STYLE) pela direção e velocidade do passo e prende os pés no chão.
// Todos os ciclos têm a mesma fase: 0 é o toque do pé esquerdo, 0,5 o do direito; por isso dá para somar qualquer um com qualquer outro.
import * as T from 'three';
import { mapa } from './mundo.js';
import { ik } from './corpo.js';

const { clamp, lerp, smoothstep } = T.MathUtils, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), volta = a => Math.atan2(Math.sin(a), Math.cos(a)), EY = V(0, 1, 0), EX = V(1, 0, 0), EZ = V(0, 0, 1);
const LADOS = ['L', 'R'], TORNOZELO = .103, A = V(), B = V(), C = V(), D = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
let dados = null;
export function preparar(j) {
  const le = (s, K) => new K(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  dados = { ossos: j.ossos, jeitos: j.jeitos, c: j.ciclos.map(c => ({ n: c.n, dur: c.dur, v: c.v, q: le(c.q, Int16Array), h: le(c.h, Int16Array), c: le(c.c, Uint8Array) })) };
}
// altura onde o pé pisa: o degrau desenhado quando há escada, senão o piso
const piso = (x, z, y) => mapa.degrau?.(x, z) ?? mapa.chao(x, z, y);

export class Passo {
  constructor(ossos, jeito) {
    this.o = ossos; this.lista = dados.ossos.map(n => ossos[n]); this.jeito = jeito; this.fase = Math.random(); this.tempo = Math.random() * 9; this.anda = this.corre = this.luta = this.queda = 0; this.dir = V(0, 0, 1); this.acel = V(); this.antes = V(); this.vm = V(); this.quadril = 0;
    this.Q = new Float32Array(44); this.S = new Float32Array(44); this.h = [0, 0, 0]; this.apoio = [1, 1]; this.pes = LADOS.map(() => ({ p: V(), a: V(), o: V(), y: 0, g: 0, giro: 0, preso: false, t: -1, de: V() })); this.novo = true;
  }
  // anda com a fase; devolve true no instante em que um pé toca o chão
  avanca(dt, vel, giro, luta) {
    const v = vel.length(), k = f => 1 - Math.exp(-dt * f), s = Math.sin(giro), c = Math.cos(giro); this.v = v; this.vm.copy(vel); A.set(vel.x * c - vel.z * s, 0, vel.x * s + vel.z * c);
    B.copy(A).sub(this.antes).divideScalar(Math.max(dt, .001)).clampLength(0, 9); this.antes.copy(A); this.acel.lerp(B, k(7));
    if (v > .15) { if (this.anda < .08) this.dir.copy(A).normalize(); else { this.dir.lerp(A.divideScalar(v), k(11)); if (this.dir.lengthSq() < .02) this.dir.copy(A); } }
    const ia = this.anda; this.anda += ((v > .22 ? smoothstep(v, .1, .55) : 0) - this.anda) * k(v > .22 ? 12 : 9); this.corre += (clamp((v - 1.35) / 1.25, 0, 1) - this.corre) * k(8); this.luta += ((luta ? 1 : 0) - this.luta) * k(4);
    // depressa e de lado, o quadril vira para onde corre e o tronco continua de frente; devagar, ele cruza os pés
    let a = Math.atan2(this.dir.x, this.dir.z), b = Math.abs(a) > 1.9 ? volta(a + Math.PI) : a; this.quadril += (clamp(b, -1.1, 1.1) * smoothstep(v, 2.1, 3) - this.quadril) * k(9); a = volta(a - this.quadril);
    const L = this.pesos = [], i = ((a / (Math.PI / 2)) % 4 + 4) % 4, i0 = Math.floor(i) % 4, f = i - Math.floor(i), poe = (n, w) => { if (w > .015) L.push([dados.c[n], w]); }; let passada = 0, soma = 0;
    for (const [j, wj] of [[this.jeito.ronda, 1 - this.luta], [this.jeito.luta, this.luta]]) { const J = dados.jeitos[j]; for (const [g, wg] of [[J.a, 1 - this.corre], [J.c, this.corre]]) for (const [n, wn] of [[g[i0], 1 - f], [g[(i0 + 1) % 4], f]]) { const w = wj * wg * wn; passada += w * dados.c[n].v * dados.c[n].dur; soma += w; if (this.anda > .01) poe(n, w * this.anda); } if (this.anda < .99) poe(J.p, wj * (1 - this.anda)); }
    this.tempo += dt; if (ia < .05 && this.anda >= .05) this.fase = this.pes[0].a.dot(this.dir) > this.pes[1].a.dot(this.dir) ? .02 : .52;   // sai com o pé que está atrás
    const antes = this.fase; if (this.anda > .02) this.fase += dt * Math.max(v, .3) / Math.max(.25, passada / soma); const tocou = Math.floor(this.fase * 2) !== Math.floor(antes * 2); this.fase %= 1; return tocou && v > .35;
  }
  // escreve a pose misturada nos ossos
  pose() {
    const Q = this.Q.fill(0), h = this.h; h[0] = h[1] = h[2] = 0; let cl = 0, cr = 0, tot = 0;
    for (const [c, w] of this.pesos) {
      const f = (c.v ? this.fase : this.tempo / c.dur % 1) * c.n, a = Math.floor(f) % c.n, b = (a + 1) % c.n, t = f - Math.floor(f), wa = w * (1 - t), wb = w * t; tot += w;
      for (let i = 0; i < 44; i += 4) { const x = a * 44 + i, y = b * 44 + i, q = c.q, s = q[x] * q[y] + q[x + 1] * q[y + 1] + q[x + 2] * q[y + 2] + q[x + 3] * q[y + 3] < 0 ? -wb : wb, r0 = q[x] * wa + q[y] * s, r1 = q[x + 1] * wa + q[y + 1] * s, r2 = q[x + 2] * wa + q[y + 2] * s, r3 = q[x + 3] * wa + q[y + 3] * s, k = Q[i] * r0 + Q[i + 1] * r1 + Q[i + 2] * r2 + Q[i + 3] * r3 < 0 ? -1 : 1; Q[i] += r0 * k; Q[i + 1] += r1 * k; Q[i + 2] += r2 * k; Q[i + 3] += r3 * k; }
      for (let i = 0; i < 3; i++) h[i] += (c.h[a * 3 + i] * wa + c.h[b * 3 + i] * wb) / 1e4; cl += (c.c[a * 2] * wa + c.c[b * 2] * wb) / 255; cr += (c.c[a * 2 + 1] * wa + c.c[b * 2 + 1] * wb) / 255;
    }
    this.lista.forEach((o, i) => o.quaternion.fromArray(Q, i * 4).normalize()); this.apoio[0] = cl / tot; this.apoio[1] = cr / tot; this.o.Hips.position.set(h[0] / tot, h[1] / tot, h[2] / tot); this.o.Hips.quaternion.premultiply(q0.setFromAxisAngle(EY, this.quadril));
  }
  // g: grupo do corpo; baixo: quanto o quadril desce; longe: sem procurar o chão de cada pé
  // inc: inclinação de quem tropeça, no lado do corpo; o quadril sai de cima dos pés e as pernas alcançam
  pisar(dt, g, pos, giro, baixo, abre, longe, inc) {
    const o = this.o, k = f => 1 - Math.exp(-dt * f), H = o.Hips; g.updateMatrixWorld(true); const joelho = [], pq = [], parado = this.anda < .35;
    this.pes.forEach((e, i) => {
      const f = o['Foot_' + LADOS[i]], s = i ? -1 : 1; A.setFromMatrixPosition(f.matrixWorld); q0.setFromRotationMatrix(f.matrixWorld); pq.push(q0.clone()); C.setFromMatrixPosition(o['LowerLeg_' + LADOS[i]].matrixWorld); D.setFromMatrixPosition(o['UpperLeg_' + LADOS[i]].matrixWorld); joelho.push(C.clone().sub(D.add(A).multiplyScalar(.5)).add(B.set(Math.sin(giro), 0, Math.cos(giro)).multiplyScalar(.07)));
      const alto = Math.max(0, A.y - pos.y - TORNOZELO); A.x += Math.sin(giro) * s * abre * .13; A.z += Math.cos(giro) * s * abre * .13; e.a.set(A.x - pos.x, 0, A.z - pos.z); const vira = giro + this.quadril; e.a.applyAxisAngle(EY, -giro);
      if (this.novo || e.p.distanceToSquared(A) > 1) { e.p.copy(A); e.o.set(0, 0, 0); e.giro = vira; e.preso = false; e.t = -1; e.g = NaN; }
      const erro = Math.hypot(e.p.x - A.x, e.p.z - A.z) + Math.abs(volta(vira - e.giro)) * .25;
      if (longe) { e.p.copy(A); e.p.y = pos.y + alto; e.dg = 0; e.preso = false; e.g = pos.y; e.o.set(0, 0, 0); return; }
      const outro = this.pes[1 - i], dist = Math.hypot(e.p.x - A.x, e.p.z - A.z), dg = volta(vira - e.giro); let sobe = 0;
      if (e.t >= 0) { e.t += dt / .3; const u = Math.min(1, e.t), w = u * u * (3 - 2 * u); e.p.x = lerp(e.de.x, A.x, w); e.p.z = lerp(e.de.z, A.z, w); e.giro += dg * w; sobe = Math.sin(u * Math.PI) * .075; if (u >= 1) { e.t = -1; e.preso = true; } else if (!parado) { e.t = -1; e.o.set(e.p.x - A.x, 0, e.p.z - A.z); e.preso = false; } }
      // parado: o pé só sai do lugar com um passinho, um de cada vez
      else if (parado) { if (!e.preso) { if (this.apoio[i] > .5 || alto < .03) e.preso = true; } if (e.preso && outro.t < 0 && (dist > .13 || Math.abs(dg) > .5) && erro >= (outro.erro || 0) * .8) { e.t = 0; e.de.copy(e.p); } if (!e.preso) { e.p.x = A.x; e.p.z = A.z; } }
      else {
        const toca = this.apoio[i] > .5; if (e.preso && (!toca || dist > lerp(.36, .24, this.corre))) { e.preso = false; e.o.set(e.p.x - A.x, 0, e.p.z - A.z); } else if (!e.preso && toca && e.o.lengthSq() < .02) e.preso = true;
        if (!e.preso) { e.o.multiplyScalar(1 - k(13)); e.p.x = A.x + e.o.x; e.p.z = A.z + e.o.z; e.giro += dg * k(16); } sobe = e.preso ? 0 : alto;
      }
      // o pé no ar já olha a altura do próximo degrau
      let y = piso(e.p.x, e.p.z, pos.y); if (!e.preso && this.v > .3) { const f_ = .16 / this.v; y = Math.max(y, piso(e.p.x + this.vm.x * f_, e.p.z + this.vm.z * f_, pos.y)); } y = clamp(y, pos.y - .55, pos.y + .5); e.g = isNaN(e.g) ? y : e.g + (y - e.g) * k(e.preso ? 30 : 20); e.p.y = e.g + (parado && e.t < 0 ? alto * (e.preso ? 0 : 1) : sobe); e.dg = volta(e.giro - vira); e.erro = erro;
    });
    // o quadril acompanha o pé mais baixo, para nenhuma perna ficar curta
    const [a, b] = this.pes, alvo = longe ? 0 : clamp(Math.min(a.g, b.g) - pos.y, -.34, .12); this.queda += (alvo - this.queda) * k(11); H.position.y += this.queda - baixo;
    if (!longe) { H.quaternion.premultiply(q1.setFromAxisAngle(EX, clamp(this.acel.z * .02, -.12, .14))).premultiply(q1.setFromAxisAngle(EZ, clamp(-this.acel.x * .016, -.1, .1))); }
    if (inc) { const l = inc.length(); H.position.x += inc.x * .62; H.position.z += inc.z * .62; if (l > .001) H.quaternion.premultiply(q1.setFromAxisAngle(B.set(inc.z / l, 0, -inc.x / l), l * .9)); }
    if (longe && baixo < .03) { this.novo = false; return; } H.updateMatrixWorld(true);
    this.pes.forEach((e, i) => {
      const s = LADOS[i], f = o['Foot_' + s]; A.copy(e.p); A.y += TORNOZELO; if (this.apoio[i] < .5 || e.t >= 0) A.y = Math.max(A.y, e.g + TORNOZELO); ik(o['UpperLeg_' + s], o['LowerLeg_' + s], f, A, joelho[i]);
      const q = pq[i]; if (e.dg) q.premultiply(q1.setFromAxisAngle(EY, e.dg));
      if (!longe && mapa.dentro && (e.preso || this.apoio[i] > .5)) { // sola na inclinação da ladeira
        const x = e.p.x, z = e.p.z, m = .11, esc = mapa.degrau && mapa.degrau(x, z) != null, gx = esc ? 0 : clamp((piso(x + m, z, e.g) - piso(x - m, z, e.g)) / (2 * m), -.6, .6), gz = esc ? 0 : clamp((piso(x, z + m, e.g) - piso(x, z - m, e.g)) / (2 * m), -.6, .6); e.n = (e.n ||= V(0, 1, 0)).lerp(B.set(-gx, 1, -gz).normalize(), k(18)); q.premultiply(q1.setFromUnitVectors(EY, B.copy(e.n).normalize()));
      }
      f.quaternion.copy(q2.setFromRotationMatrix(f.parent.matrixWorld).invert()).multiply(q);
    }); H.updateMatrixWorld(true); this.novo = false;
  }
}
