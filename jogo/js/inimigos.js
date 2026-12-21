// Fichas e comportamento dos inimigos. Cada função decide a velocidade (vx, vz) e troca de estado.
// Aviso: {forma: "circulo"|"faixa", x, z, raio | rumo, comp, larg, t, total}, desenhado no chão.
import { REGRAS as R } from "./config.js";

export const TIPOS = {
  carvoeiro: { nome: "Carvoeiro", raio: .35, xp: 1, sinos: 2 },
  biscoito: { nome: "Biscoito Furioso", vida: 20, vel: 2, contato: 5, raio: .35, xp: 1, sinos: 3, teto: 12, dica: "Mude de direção quando ele acelerar" },
  maldito: { nome: "Presente Maldito", vida: 45, vel: 1.3, contato: 0, raio: .42, xp: 3, sinos: 6, teto: 6, dica: "Não chegue perto de caixas na praça" },
  artilheiro: { nome: "Artilheiro de Neve", vida: 36, vel: 1.5, contato: 4, raio: .42, xp: 2, sinos: 5, teto: 3, dica: "Ande de lado enquanto ele mira" },
  rato: { nome: "Rato de Corda", vida: 36, vel: 1.8, contato: 4, raio: .38, xp: 2, sinos: 5, teto: 5, dica: "Saia da faixa e ataque na freada" },
  guardiao: { nome: "Guardião da Pinha", vida: 60, vel: 1.1, contato: 5, raio: .48, xp: 3, sinos: 6, teto: 4, dica: "O escudo só protege a frente. Dê a volta" },
  corvo: { nome: "Corvo Mecânico", vida: 24, vel: 3.4, contato: 0, raio: .4, xp: 2, sinos: 5, teto: 4, voa: true, dica: "Saia do círculo antes da explosão" },
};
export const ATAQUES = {
  tetoAvisos: 4,
  biscoito: { alcance: 6.5, preparo: .55, corrida: 1, vel: 5.6, descanso: .7, recarga: 2 },
  maldito: { alcance: 2.4, preparo: .65, raio: 1.6, dano: 10, descanso: 1.3, caca: 4 },
  artilheiro: { distancia: 7, preparo: .95, velBola: 8, alcance: 13, raio: .28, dano: 6, recarga: 3.2 },
  rato: { alcance: 7.5, preparo: .85, comp: 9, larg: 1.1, vel: 11, dano: 10, freada: .9, recarga: 2.2 },
  guardiao: { giro: 1.1, frente: .5, raio: .8 }, // frente: cosseno de meio ângulo de 60°
  corvo: { raio: 1.5, pavio: 1.15, dano: 12, recarga: 2.6 },
};

export const totalAvisos = (j) => j.bombas.length + j.inimigos.reduce((n, e) => n + (e.aviso ? 1 : 0), 0);
const podeAvisar = (j) => totalAvisos(j) < ATAQUES.tetoAvisos;

/** Registra um golpe em Noel. No mesmo passo, só o maior conta. */
export function golpeia(j, dano, causa) {
  if (!j.golpe || dano > j.golpe.dano) j.golpe = { dano, causa };
}
export function resolveGolpe(j) {
  const g = j.golpe, n = j.noel;
  j.golpe = null;
  if (!g || n.protecao > 0 || n.esquiva > 0 || n.esquivou || j.carga) return;
  n.vida = Math.max(0, n.vida - g.dano);
  n.protecao = R.protecao;
  j.causa = g.causa;
  j.eventos.push({ tipo: "dano", x: n.x, z: n.z, valor: g.dano });
}

function muda(e, estado, te) { e.estado = estado; e.te = te; }
/** Gelo cancela o ataque em curso: nada é retomado sem novo aviso. */
export function interrompe(e) {
  e.aviso = null;
  if (e.estado !== "anda" && e.estado !== "dorme") muda(e, "descansa", .5);
}

const persegue = (e, dx, dz, d, vel) => { e.rumo = Math.atan2(dx, dz); e.vx = dx / d * vel; e.vz = dz / d * vel; };
const corre = (e, vel) => { e.vx = Math.sin(e.rumo) * vel; e.vz = Math.cos(e.rumo) * vel; };

const AGE = {
  carvoeiro(j, e, dx, dz, d) { persegue(e, dx, dz, d, e.vel); },

  biscoito(j, e, dx, dz, d) {
    const A = ATAQUES.biscoito;
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (d < A.alcance && e.te <= 0) muda(e, "prepara", A.preparo);
    } else if (e.estado === "prepara") {
      e.rumo = Math.atan2(dx, dz);
      if (e.te <= 0) muda(e, "corre", A.corrida);
    } else if (e.estado === "corre") {
      corre(e, A.vel);
      if (e.te <= 0) muda(e, "descansa", A.descanso);
    } else if (e.te <= 0) muda(e, "anda", A.recarga);
  },

  maldito(j, e, dx, dz, d) {
    const A = ATAQUES.maldito;
    if ((e.estado === "dorme" && d < A.alcance) || (e.estado === "anda" && d < A.raio * .85)) {
      if (podeAvisar(j)) {
        muda(e, "treme", A.preparo);
        e.rumo = Math.atan2(dx, dz);
        e.aviso = { forma: "circulo", x: e.x, z: e.z, raio: A.raio, t: 0, total: A.preparo };
      }
    } else if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (e.te <= 0) muda(e, "dorme", 0);
    } else if (e.estado === "treme" && e.te <= 0) {
      e.aviso = null;
      j.eventos.push({ tipo: "mordida", x: e.x, z: e.z });
      if (d < A.raio) golpeia(j, A.dano, "maldito");
      muda(e, "descansa", A.descanso);
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.caca);
  },

  artilheiro(j, e, dx, dz, d) {
    const A = ATAQUES.artilheiro;
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, d > A.distancia ? e.vel : 0);
      if (d < A.distancia + 1 && e.te <= 0 && podeAvisar(j)) {
        muda(e, "mira", A.preparo); // a mira trava aqui: quem anda de lado escapa
        e.aviso = { forma: "faixa", x: e.x, z: e.z, rumo: e.rumo, comp: A.alcance, larg: A.raio * 2.2, t: 0, total: A.preparo };
      }
    } else if (e.estado === "mira" && e.te <= 0) {
      const sx = Math.sin(e.rumo), sz = Math.cos(e.rumo);
      e.aviso = null;
      j.neves.push({ x: e.x + sx * .8, z: e.z + sz * .8, ax: e.x, az: e.z, vx: sx * A.velBola, vz: sz * A.velBola, resta: A.alcance - .8 });
      j.eventos.push({ tipo: "canhao", x: e.x + sx * .8, z: e.z + sz * .8 });
      muda(e, "descansa", .6);
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.recarga);
  },

  rato(j, e, dx, dz, d) {
    const A = ATAQUES.rato;
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (d < A.alcance && e.te <= 0 && podeAvisar(j)) {
        muda(e, "prepara", A.preparo);
        e.aviso = { forma: "faixa", x: e.x, z: e.z, rumo: e.rumo, comp: A.comp, larg: A.larg, t: 0, total: A.preparo };
      }
    } else if (e.estado === "prepara" && e.te <= 0) {
      muda(e, "corre", A.comp / A.vel);
      j.eventos.push({ tipo: "corrida" });
    } else if (e.estado === "corre") {
      corre(e, A.vel);
      if (d < A.larg / 2 + R.raioNoel * .8) golpeia(j, A.dano, "rato");
      if (e.te <= 0) { e.aviso = null; muda(e, "freia", A.freada); }
    } else if (e.estado === "freia") {
      corre(e, 2.4 * e.te / A.freada);
      if (e.te <= 0) muda(e, "anda", A.recarga);
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.recarga);
  },

  guardiao(j, e, dx, dz, d, dt) {
    const alvo = Math.atan2(dx, dz), dif = Math.atan2(Math.sin(alvo - e.rumo), Math.cos(alvo - e.rumo)), g = ATAQUES.guardiao.giro * dt;
    e.rumo += Math.max(-g, Math.min(g, dif)); // gira devagar: dá para contornar o escudo
    corre(e, e.vel);
  },

  corvo(j, e, dx, dz, d) {
    const A = ATAQUES.corvo;
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (d < .6 && e.te <= 0 && podeAvisar(j)) {
        j.bombas.push({ x: j.noel.x, z: j.noel.z, raio: A.raio, t: 0, total: A.pavio, forma: "circulo" });
        j.eventos.push({ tipo: "solta" });
        const a = j.sorte() * Math.PI * 2;
        e.rumo = a;
        muda(e, "foge", A.recarga);
      }
    } else { // recarrega voando para longe e volta
      corre(e, e.vel);
      if (e.te <= 0) muda(e, "anda", 0);
    }
  },
};

export function age(j, e, dt) {
  const n = j.noel, dx = n.x - e.x, dz = n.z - e.z, d = Math.hypot(dx, dz) || 1;
  e.vx = e.vz = 0;
  e.te = Math.max(0, e.te - dt);
  if (e.aviso) e.aviso.t += dt;
  AGE[e.tipo](j, e, dx, dz, d, dt);
  return d;
}

/** Bolas de neve e bombas, independentes de quem as lançou. */
export function moveAtaques(j, dt) {
  const n = j.noel, A = ATAQUES.artilheiro, C = ATAQUES.corvo;
  for (const b of j.neves) {
    b.ax = b.x; b.az = b.z;
    b.x += b.vx * dt; b.z += b.vz * dt;
    b.resta -= A.velBola * dt;
    if (n.esquiva <= 0 && !n.esquivou && Math.hypot(b.x - n.x, b.z - n.z) < A.raio + R.raioNoel) { golpeia(j, A.dano, "artilheiro"); b.fim = true; }
    if (b.resta <= 0) b.fim = true;
    if (b.fim) j.eventos.push({ tipo: "neve", x: b.x, z: b.z });
  }
  j.neves = j.neves.filter((b) => !b.fim);
  for (const b of j.bombas) {
    b.t += dt;
    if (b.t < b.total - 1e-9) continue;
    b.fim = true;
    j.eventos.push({ tipo: "explode", x: b.x, z: b.z });
    if (Math.hypot(b.x - n.x, b.z - n.z) < C.raio + R.raioNoel * .5) golpeia(j, C.dano, "corvo");
  }
  j.bombas = j.bombas.filter((b) => !b.fim);
}

/** O escudo segura a bola que chega pela frente. (ux, uz): direção do voo. */
export function escudoBarra(e, ux, uz) {
  return e.tipo === "guardiao" && e.gelo <= 0 && -(ux * Math.sin(e.rumo) + uz * Math.cos(e.rumo)) > ATAQUES.guardiao.frente;
}
