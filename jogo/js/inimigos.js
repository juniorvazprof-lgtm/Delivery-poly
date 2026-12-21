// Fichas e comportamento dos inimigos. Cada função decide a velocidade (vx, vz) e troca de estado.
// Aviso: {forma: "circulo"|"faixa", x, z, raio | rumo, comp, larg, t, total}, desenhado no chão.
import { PASSIVAS, REGRAS as R } from "./config.js";
import { fere, nasce } from "./sim.js";

export const TIPOS = {
  carvoeiro: { nome: "Carvoeiro", raio: .35, xp: 1, sinos: 2 },
  biscoito: { nome: "Biscoito Furioso", vida: 20, vel: 2, contato: 5, raio: .35, xp: 1, sinos: 3, teto: 12, dica: "Mude de direção quando ele acelerar" },
  maldito: { nome: "Presente Maldito", vida: 45, vel: 1.3, contato: 0, raio: .42, xp: 3, sinos: 6, teto: 6, dica: "Não chegue perto de caixas na praça" },
  artilheiro: { nome: "Artilheiro de Neve", vida: 36, vel: 1.5, contato: 4, raio: .42, xp: 2, sinos: 5, teto: 3, dica: "Ande de lado enquanto ele mira" },
  rato: { nome: "Rato de Corda", vida: 36, vel: 1.8, contato: 4, raio: .38, xp: 2, sinos: 5, teto: 5, dica: "Saia da faixa e ataque na freada" },
  guardiao: { nome: "Guardião da Pinha", vida: 60, vel: 1.1, contato: 5, raio: .48, xp: 3, sinos: 6, teto: 4, dica: "O escudo só protege a frente. Dê a volta" },
  quebra_nozes: { nome: "Quebra-nozes", vida: 120, vel: 1.1, contato: 8, raio: .6, xp: 4, sinos: 12, teto: 3, elite: true, dica: "Saia do círculo quando o martelo subir" },
  golem: { nome: "Golem dos Sinos", vida: 150, vel: 1, contato: 6, raio: .7, xp: 4, sinos: 14, teto: 2, elite: true, dica: "Atravesse o anel com a esquiva" },
  feiticeira: { nome: "Feiticeira Glacial", vida: 90, vel: 1.6, contato: 4, raio: .45, xp: 4, sinos: 14, teto: 2, elite: true, dica: "Saia das manchas azuis antes que congelem" },
  bode_yule: { nome: "Bode de Yule", vida: 130, vel: 1.9, contato: 6, raio: .55, xp: 4, sinos: 14, teto: 2, elite: true, dica: "Ele corre três vezes: guarde a esquiva" },
  cervo: { nome: "Cervo Sombrio", vida: 1800, vel: 2, contato: 15, raio: .9, xp: 0, sinos: 300, teto: 1, chefe: true, dica: "Cruze a faixa de lado e espere o segundo aviso" },
  corrompido: { nome: "Pinheiro Corrompido", vida: 1, vel: 1.4, contato: 12, raio: .9, xp: 0, sinos: 300, teto: 1, chefe: true, dica: "Saia das fissuras e procure o espaço entre os enfeites" },
  rei: { nome: "Rei do Inverno", vida: 1, vel: 2.4, contato: 12, raio: 1, xp: 0, sinos: 300, teto: 1, chefe: true, dica: "Saia pela lateral quando os faróis acenderem" },
  krampus: { nome: "Krampus", vida: 1, vel: 2.1, contato: 12, raio: .8, xp: 0, sinos: 300, teto: 1, chefe: true, dica: "Recue quando a corrente esticar" },
  corvo: { nome: "Corvo Mecânico", vida: 24, vel: 3.4, contato: 0, raio: .4, xp: 2, sinos: 5, teto: 4, voa: true, dica: "Saia do círculo antes da explosão" },
};
export const CHEFES = ["cervo", "corrompido", "rei", "krampus"];
export const ATAQUES = {
  tetoAvisos: 4,
  biscoito: { alcance: 6.5, preparo: .55, corrida: 1, vel: 5.6, descanso: .7, recarga: 2 },
  maldito: { alcance: 2.4, preparo: .65, raio: 1.6, dano: 10, descanso: 1.3, caca: 4, salto: .55, vel: 2.6, pausa: 1.1 },
  artilheiro: { distancia: 7, preparo: .75, velBola: 9.5, alcance: 13, raio: .28, dano: 6, recarga: 2.3 },
  rato: { alcance: 7.5, preparo: .85, comp: 9, larg: 1.1, vel: 11, dano: 10, freada: .9, recarga: 2.2 },
  guardiao: { giro: 1.1, frente: .5, raio: .8 }, // frente: cosseno de meio ângulo de 60°
  quebra_nozes: { alcance: 2.6, preparo: .9, raio: 1.8, frente: 1.1, descanso: 2, recarga: 1 },
  golem: { alcance: 4, preparo: .95, raio: 5, vel: 5, dano: 12, empurra: 11, descanso: 1.6, recarga: 3 },
  feiticeira: { distancia: 6, alcance: 9, preparo: 1.15, raio: 1.5, dura: 5, lentidao: .55, afasta: 2.9, recarga: 4 },
  bode_yule: { alcance: 7.5, preparo: .8, vira: .65, comp: 8, larg: 1.3, vel: 11, serie: 3, dano: 12, descanso: 1.8, recarga: 2 },
  cervo: { preparo: 1.2, comp: 10, larg: 2, vel: 10 / .6, dano: 28, parado: 2, anda: 2.2, lento: .85 },
  corrompido: { preparo: 1.1, comp: 9, larg: 1.2, leque: .5, dano: 8, prende: 1, sacode: .5, enfeites: 5, anel: 3.5, raio: 1.3, pavio: 1.5, danoEnfeite: 14, parado: 1.8, anda: 1.8 },
  rei: { preparo: 1.2, larg: 2.4, vel: 14, dano: 26, atropela: 60, parado: 1.7, anda: 2 },
  krampus: { preparo: .95, raio: 3.4, raio2: 4.6, gira: .8, dano: 18, ergue: .9, turma: 8, turma2: 12, cerco: 6, parado: 1.4, anda: 1.6 },
  corvo: { raio: 1.5, pavio: 1.15, dano: 12, recarga: 2.6 },
};

export const totalAvisos = (j) => j.bombas.length + j.inimigos.reduce((n, e) => n + (e.aviso ? 1 : 0), 0);
const podeAvisar = (j) => totalAvisos(j) < ATAQUES.tetoAvisos;

/** Quanto dá para correr nesse rumo sem sair da arena. */
function ateBorda(e, rumo, max) {
  const sx = Math.sin(rumo), sz = Math.cos(rumo);
  const tx = Math.abs(sx) < 1e-6 ? 99 : ((sx > 0 ? 1 : -1) * R.meiaLargura - e.x) / sx, tz = Math.abs(sz) < 1e-6 ? 99 : ((sz > 0 ? 1 : -1) * R.meiaAltura - e.z) / sz;
  return Math.max(1, Math.min(max, tx, tz));
}
/** Marca a faixa no início do aviso; depois disso a direção não muda. */
function marcaFaixa(e, A, total, comp = ateBorda(e, e.rumo, A.comp)) {
  e.aviso = { forma: "faixa", x: e.x, z: e.z, rumo: e.rumo, comp, larg: A.larg, t: 0, total, chefe: !!TIPOS[e.tipo].chefe };
}

/** Registra um golpe em Noel. No mesmo passo, só o maior conta. */
export function golpeia(j, dano, causa, empurra) {
  if (!j.golpe || dano > j.golpe.dano) j.golpe = { dano, causa, empurra };
}
export function resolveGolpe(j) {
  const g = j.golpe, n = j.noel;
  j.golpe = null;
  if (!g || n.protecao > 0 || n.esquiva > 0 || n.esquivou || j.carga) return;
  const dano = Math.round(g.dano * (1 - (j.passivas.cachecol ? PASSIVAS.cachecol.valores[j.passivas.cachecol - 1] : 0)));
  n.vida = Math.max(0, n.vida - dano);
  n.protecao = R.protecao;
  j.causa = g.causa;
  if (g.empurra?.prende) n.preso = g.empurra.prende;
  else if (g.empurra) { n.empX = g.empurra.x; n.empZ = g.empurra.z; }
  j.eventos.push({ tipo: "dano", x: n.x, z: n.z, valor: dano });
}

function muda(e, estado, te) { e.estado = estado; e.te = te; }
/** Gelo cancela o ataque em curso: nada é retomado sem novo aviso. */
export function interrompe(e) {
  e.aviso = null;
  if (e.estado !== "anda" && e.estado !== "dorme" && e.estado !== "passeia") muda(e, "descansa", .5);
}

/** Geada só desacelera chefes. */
function freio(e, dt) { const k = e.lento > 0 ? ATAQUES.cervo.lento : 1; e.lento = Math.max(0, (e.lento || 0) - dt); return k; }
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
    if (((e.estado === "dorme" || e.estado === "passeia") && d < A.alcance) || (e.estado === "anda" && d < A.raio * .85)) {
      if (podeAvisar(j)) {
        muda(e, "treme", A.preparo);
        e.rumo = Math.atan2(dx, dz);
        e.aviso = { forma: "circulo", x: e.x, z: e.z, raio: A.raio, t: 0, total: A.preparo };
      }
    } else if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (e.te <= 0) muda(e, "dorme", A.pausa);
    } else if (e.estado === "dorme") { // disfarçado; de tempos em tempos muda de lugar aos pulinhos
      if (e.te <= 0) {
        e.rumo = Math.atan2(dx, dz) + (j.sorte() - .5) * 2.4;
        muda(e, "passeia", A.salto * (1 + Math.floor(j.sorte() * 3)));
      }
    } else if (e.estado === "passeia") {
      corre(e, A.vel);
      if (e.te <= 0) muda(e, "dorme", A.pausa * (.7 + j.sorte()));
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

  quebra_nozes(j, e, dx, dz, d) {
    const A = ATAQUES.quebra_nozes;
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (d < A.alcance && e.te <= 0 && podeAvisar(j)) {
        muda(e, "ergue", A.preparo);
        const f = Math.min(d, A.frente);
        e.aviso = { forma: "circulo", x: e.x + dx / d * f, z: e.z + dz / d * f, raio: A.raio, t: 0, total: A.preparo };
      }
    } else if (e.estado === "ergue" && e.te <= 0) {
      const a = e.aviso;
      e.aviso = null;
      j.eventos.push({ tipo: "martelo", x: a.x, z: a.z });
      if (Math.hypot(j.noel.x - a.x, j.noel.z - a.z) < A.raio) golpeia(j, j.cfg.tanque.golpe, e.tipo);
      muda(e, "descansa", A.descanso);
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.recarga);
  },

  golem(j, e, dx, dz, d) {
    const A = ATAQUES.golem;
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (d < A.alcance && e.te <= 0 && podeAvisar(j)) {
        muda(e, "ergue", A.preparo);
        e.aviso = { forma: "anel", x: e.x, z: e.z, raio: A.raio, t: 0, total: A.preparo };
      }
    } else if (e.estado === "ergue" && e.te <= 0) {
      e.aviso = null;
      j.aneis.push({ x: e.x, z: e.z, r: .6 });
      j.eventos.push({ tipo: "badalada", x: e.x, z: e.z });
      muda(e, "descansa", A.descanso);
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.recarga);
  },

  feiticeira(j, e, dx, dz, d) {
    const A = ATAQUES.feiticeira;
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, d > A.distancia ? e.vel : d < A.distancia - 2 ? -e.vel * .7 : 0);
      if (d < A.alcance && e.te <= 0 && podeAvisar(j)) {
        muda(e, "conjura", A.preparo + .1);
        e.aviso = { forma: "conjuro", t: 0, total: A.preparo };
        const a = j.sorte() * Math.PI, n = j.noel; // três manchas em linha: sempre sobra corredor dos lados
        for (const k of [-1, 0, 1]) j.placas.push({ x: n.x + Math.cos(a) * A.afasta * k, z: n.z + Math.sin(a) * A.afasta * k, raio: A.raio, t: 0, total: A.preparo, dono: e });
        j.eventos.push({ tipo: "conjuro" });
      }
    } else if (e.estado === "conjura") {
      if (e.te <= 0) { e.aviso = null; muda(e, "descansa", .5); }
    } else if (e.te <= 0) muda(e, "anda", A.recarga);
  },

  bode_yule(j, e, dx, dz, d) {
    const A = ATAQUES.bode_yule;
    const aponta = (estado, t) => { muda(e, estado, t); e.rumo = Math.atan2(dx, dz); marcaFaixa(e, A, t); };
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel);
      if (d < A.alcance && e.te <= 0 && podeAvisar(j)) { e.serie = A.serie; aponta("prepara", A.preparo); }
    } else if (e.estado === "prepara" && e.te <= 0) {
      muda(e, "corre", e.aviso.comp / A.vel);
      j.eventos.push({ tipo: "corrida" });
    } else if (e.estado === "corre") {
      corre(e, A.vel);
      if (d < A.larg / 2 + R.raioNoel * .8) golpeia(j, A.dano, e.tipo);
      if (e.te <= 0) {
        e.aviso = null;
        if (--e.serie > 0) aponta("prepara", A.vira);
        else muda(e, "descansa", A.descanso);
      }
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.recarga);
  },

  /** O aviso do chefe nunca espera vaga entre os outros. */
  cervo(j, e, dx, dz, d, dt) {
    const A = ATAQUES.cervo, k = freio(e, dt);
    const mira = () => { muda(e, "baixa", A.preparo); e.rumo = Math.atan2(dx, dz); marcaFaixa(e, A, A.preparo); j.eventos.push({ tipo: "bramido" }); };
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel * k);
      if (e.te <= 0) { e.serie = e.vida < e.vidaMax / 2 ? 2 : 1; mira(); }
    } else if (e.estado === "baixa" && e.te <= 0) {
      muda(e, "corre", e.aviso.comp / A.vel);
      j.eventos.push({ tipo: "galope" });
    } else if (e.estado === "corre") {
      corre(e, A.vel);
      if (d < A.larg / 2 + R.raioNoel * .8) golpeia(j, A.dano, e.tipo);
      if (e.te <= 0) {
        e.aviso = null;
        if (e.passagem) e.saiu = true;
        else if (--e.serie > 0) mira();
        else muda(e, "descansa", A.parado);
      }
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.anda);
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

/** Fissuras em leque na direção de Noel. Quem estiver sobre elas ao fim do aviso fica preso. */
export function abreFissuras(j, x, z, rumo) {
  const A = ATAQUES.corrompido;
  for (const k of [-1, 0, 1]) j.fissuras.push({ forma: "faixa", x, z, rumo: rumo + k * A.leque, comp: A.comp, larg: A.larg, t: 0, total: A.preparo });
}
export function convoca(j, n) {
  const N = j.noel, a0 = j.sorte() * 6.3, vagas = j.cfg.chefe.teto + 12 - j.inimigos.length;
  for (let i = 0; i < Math.min(n, vagas); i++) {
    const a = a0 + i / n * Math.PI * 2, r = ATAQUES.krampus.cerco;
    nasce(j, Math.max(-R.meiaLargura, Math.min(R.meiaLargura, N.x + Math.cos(a) * r)), Math.max(-R.meiaAltura, Math.min(R.meiaAltura, N.z + Math.sin(a) * r)));
  }
  j.eventos.push({ tipo: "convoca" });
}

Object.assign(AGE, {
  corrompido(j, e, dx, dz, d, dt) {
    const A = ATAQUES.corrompido, k = freio(e, dt), n = j.noel;
    const racha = () => {
      muda(e, "raiz", A.preparo);
      e.rumo = Math.atan2(dx, dz);
      const r = Math.min(d, 5); // as raízes brotam perto de Noel, mesmo com o chefe longe
      abreFissuras(j, n.x - dx / d * r, n.z - dz / d * r, e.rumo);
      j.eventos.push({ tipo: "racha" });
    };
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel * k);
      if (e.te <= 0) { e.serie = e.vida < e.vidaMax / 2 ? 2 : 1; racha(); }
    } else if (e.estado === "raiz" && e.te <= 0) muda(e, "sacode", A.sacode);
    else if (e.estado === "sacode" && e.te <= 0) {
      const a = j.sorte() * 6.3, solta = (x, z) => j.bombas.push({ x, z, raio: A.raio, t: 0, total: A.pavio, forma: "circulo", dano: A.danoEnfeite, causa: e.tipo });
      solta(n.x, n.z);
      for (let i = 0; i < A.enfeites; i++) solta(n.x + Math.cos(a + i / A.enfeites * Math.PI * 2) * A.anel, n.z + Math.sin(a + i / A.enfeites * Math.PI * 2) * A.anel);
      j.eventos.push({ tipo: "solta" });
      if (--e.serie > 0) muda(e, "respira", A.pavio * .8);
      else muda(e, "descansa", A.parado);
    } else if (e.estado === "respira" && e.te <= 0) racha();
    else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.anda);
  },

  rei(j, e, dx, dz, d, dt) {
    const A = ATAQUES.rei, k = freio(e, dt);
    const acende = () => { muda(e, "baixa", A.preparo); e.rumo = Math.atan2(dx, dz); marcaFaixa(e, A, A.preparo, ateBorda(e, e.rumo, 99)); j.eventos.push({ tipo: "farol" }); };
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel * k);
      if (e.te <= 0) { e.serie = e.vida < e.vidaMax / 2 ? 2 : 1; acende(); }
    } else if (e.estado === "baixa" && e.te <= 0) {
      muda(e, "corre", e.aviso.comp / A.vel);
      e.pegos = new Set();
      j.eventos.push({ tipo: "galope" });
    } else if (e.estado === "corre") {
      corre(e, A.vel);
      if (d < A.larg / 2 + R.raioNoel * .8) golpeia(j, A.dano, e.tipo);
      for (const o of j.inimigos) { // a lâmina não escolhe lado
        if (o === e || o.vida <= 0 || e.pegos.has(o.id) || Math.hypot(o.x - e.x, o.z - e.z) > A.larg / 2 + TIPOS[o.tipo].raio) continue;
        e.pegos.add(o.id);
        fere(j, o, A.atropela, { caco: true, salto: 0 });
      }
      if (e.te <= 0) {
        e.aviso = null;
        if (e.passagem) e.saiu = true;
        else if (--e.serie > 0) acende();
        else muda(e, "descansa", A.parado);
      }
    } else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.anda);
  },

  krampus(j, e, dx, dz, d, dt) {
    const A = ATAQUES.krampus, k = freio(e, dt), bravo = e.vida < e.vidaMax / 2;
    const estica = (raio) => { muda(e, "estica", A.preparo); e.raio = raio; e.aviso = { forma: "circulo", x: e.x, z: e.z, raio, t: 0, total: A.preparo }; j.eventos.push({ tipo: "corrente" }); };
    if (e.estado === "anda") {
      persegue(e, dx, dz, d, e.vel * k);
      if (e.te > 0) return;
      e.vez = (e.vez || 0) + 1;
      if (e.vez % 2 && d < A.raio2 + 1) { e.serie = bravo ? 2 : 1; estica(A.raio); }
      else { muda(e, "ergue", A.ergue); j.eventos.push({ tipo: "bramido" }); }
    } else if (e.estado === "estica" && e.te <= 0) { muda(e, "gira", A.gira); e.aviso.t = e.aviso.total; e.pegou = false; }
    else if (e.estado === "gira") {
      if (!e.pegou && d < e.raio && j.noel.esquiva <= 0) { golpeia(j, A.dano, e.tipo); e.pegou = true; }
      if (e.te <= 0) {
        e.aviso = null;
        if (--e.serie > 0) estica(A.raio2);
        else muda(e, "descansa", A.parado);
      }
    } else if (e.estado === "ergue" && e.te <= 0) { convoca(j, bravo ? A.turma2 : A.turma); muda(e, "descansa", A.parado * .7); }
    else if (e.estado === "descansa" && e.te <= 0) muda(e, "anda", A.anda);
  },
});

/** Onda 6: o Cervo cruza a praça inteira na linha de Noel, intocável, e some. */
export function passagem(j, e, rumo, comp) {
  Object.assign(e, { passagem: true, intocavel: true, rumo });
  const A = ATAQUES[e.tipo];
  muda(e, "baixa", A.preparo);
  marcaFaixa(e, A, A.preparo, comp);
}

/** Bolas de neve e bombas, independentes de quem as lançou. */
export function moveAtaques(j, dt) {
  movePlacasEAneis(j, dt);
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
    if (Math.hypot(b.x - n.x, b.z - n.z) < b.raio + R.raioNoel * .5) golpeia(j, b.dano || C.dano, b.causa || "corvo");
  }
  j.bombas = j.bombas.filter((b) => !b.fim);
}

function movePlacasEAneis(j, dt) {
  const P = ATAQUES.corrompido;
  for (const f of j.fissuras) {
    if ((f.t += dt) < f.total) continue;
    f.fim = true;
    const sx = Math.sin(f.rumo), sz = Math.cos(f.rumo), rx = j.noel.x - f.x, rz = j.noel.z - f.z, ao = rx * sx + rz * sz;
    j.eventos.push({ tipo: "raizes", x: f.x, z: f.z, rumo: f.rumo, comp: f.comp });
    if (ao > -.2 && ao < f.comp && Math.abs(rx * sz - rz * sx) < f.larg / 2 + R.raioNoel * .5) golpeia(j, P.dano, "corrompido", { prende: P.prende });
  }
  j.fissuras = j.fissuras.filter((f) => !f.fim);
  const n = j.noel, G = ATAQUES.golem, F = ATAQUES.feiticeira;
  for (const a of j.aneis) {
    const antes = a.r, d = Math.hypot(n.x - a.x, n.z - a.z) || .01;
    a.r += G.vel * dt;
    if (!a.pegou && d > antes - R.raioNoel * .7 && d < a.r + R.raioNoel * .7) {
      if (n.esquiva <= 0 && !n.esquivou) golpeia(j, G.dano, "golem", { x: (n.x - a.x) / d * G.empurra, z: (n.z - a.z) / d * G.empurra });
      a.pegou = true; // quem atravessou na esquiva está livre deste anel
    }
  }
  j.aneis = j.aneis.filter((a) => a.r < G.raio);
  n.lento = false;
  for (const p of j.placas) {
    p.t += dt;
    const formada = p.t >= p.total;
    if (p.dono.vida <= 0 || (!formada && p.dono.estado !== "conjura") || p.t > p.total + F.dura) p.fim = true; // sem dona, o gelo some
    else if (formada && Math.hypot(p.x - n.x, p.z - n.z) < p.raio) n.lento = true;
  }
  j.placas = j.placas.filter((p) => !p.fim);
}

/** O escudo segura a bola que chega pela frente. (ux, uz): direção do voo. */
export function escudoBarra(e, ux, uz) {
  return e.tipo === "guardiao" && e.gelo <= 0 && -(ux * Math.sin(e.rumo) + uz * Math.cos(e.rumo)) > ATAQUES.guardiao.frente;
}
