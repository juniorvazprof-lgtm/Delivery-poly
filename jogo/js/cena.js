// Desenho com Three.js. Lê o estado da simulação e nunca o altera.
import * as THREE from "./vendor/three.module.min.js";
import { MAT, monta } from "./modelos.js";
import { REGRAS as R } from "./config.js";
import { ARSENAL, estrelas } from "./arsenal.js";
import { ATAQUES, TIPOS } from "./inimigos.js";
import { intervaloTiro } from "./sim.js";

const ELEV = 54 * Math.PI / 180, MAX_ESTILHACOS = 160, MAX_TRACOS = 32, MAX_CRISTAIS = 260, MAX_BOLAS = 48, MAX_PREMIOS = 16;
const RESTOS = {
  carvoeiro: ["#8e3f4c", "#efcf9c", "#2f9a62"], corrompido: ["#2f7a4c", "#7a4a34", "#ffd23d"], rei: ["#b81f2d", "#f2b62c", "#cfe2ff"], krampus: ["#5a2f58", "#ecc490", "#ee3a48"], biscoito: ["#c4783a", "#a9612b", "#fff0dc"], maldito: ["#c8283a", "#f2b62c", "#ffffff"], artilheiro: ["#ffffff", "#dfe4ff", "#2f4a94"],
  quebra_nozes: ["#2f55b0", "#cfe2ff", "#7a4527"], golem: ["#f2b62c", "#4b4552", "#c98a1c"], feiticeira: ["#5fe0f0", "#36406f", "#ffffff"], bode_yule: ["#dba23c", "#c8283a", "#c0862b"], cervo: ["#3d3346", "#f2b62c", "#e02a30"],
  rato: ["#8b8696", "#c8283a", "#f2b62c"], guardiao: ["#8d5230", "#2f7f56", "#a0603a"], corvo: ["#443c4f", "#2c2634", "#f2b62c"],
};
const reduzMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mistura = (a, b, k) => a + (b - a) * k;
const giraAte = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

function texturaRadial(paradas) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  paradas.forEach(([p, cor]) => g.addColorStop(p, cor));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function criaCena(canvas, modelos) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // sombras só do cenário, calculadas uma vez
  const cena = new THREE.Scene();
  cena.background = new THREE.Color("#2b2560");
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 120);
  const olho = new THREE.Vector3(0, Math.sin(ELEV), Math.cos(ELEV)).multiplyScalar(50);

  cena.add(new THREE.HemisphereLight("#b9c0ff", "#4a3a92", 1.75));
  const lua = new THREE.DirectionalLight("#fff3ea", 2.1);
  lua.position.set(-16, 30, 14);
  lua.castShadow = true;
  Object.assign(lua.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 90 });
  lua.shadow.mapSize.set(2048, 2048);
  lua.shadow.bias = -.002;
  cena.add(lua);

  // ---- chão facetado
  {
    const geo = new THREE.PlaneGeometry(84, 84, 56, 56).rotateX(-Math.PI / 2).toNonIndexed();
    const p = geo.attributes.position, cor = new Float32Array(p.count * 3), c = new THREE.Color();
    const altura = (x, z) => {
      const fora = Math.max(0, Math.abs(x) - 13, Math.abs(z) - 17);
      return Math.min(fora, 4) * .07 * (1 + Math.sin(x * 1.7 + z * 2.3));
    };
    for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i)));
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i), z = p.getZ(i);
      const n = Math.sin(x * .45) * Math.cos(z * .38) * .5 + Math.random() * .5;
      c.setHSL(.66 + n * .012, .52, .5 + n * .05 - .035 * Math.exp(-((Math.hypot(x, z) - 5.2) ** 2) * 3));
      for (let k = 0; k < 3; k++) c.toArray(cor, (i + k) * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(cor, 3));
    geo.computeVertexNormals();
    const chao = new THREE.Mesh(geo, MAT.base);
    chao.receiveShadow = true;
    cena.add(chao);
  }

  // ---- instâncias genéricas
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), esc = new THREE.Vector3();
  const matriz = (x, y, z, ry = 0, s = 1, rx = 0) => m4.compose(v3.set(x, y, z), q.setFromEuler(eu.set(rx, ry, 0, "YXZ")), esc.setScalar(s));
  function lote(geo, mat, n, ordem = 0) {
    const i = new THREE.InstancedMesh(geo, mat, n);
    i.count = 0; i.frustumCulled = false; i.renderOrder = ordem;
    cena.add(i);
    return i;
  }
  const disco = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const matSombra = new THREE.MeshBasicMaterial({ map: texturaRadial([[0, "rgba(25,14,70,.62)"], [.55, "rgba(25,14,70,.5)"], [1, "rgba(25,14,70,0)"]]), transparent: true, depthWrite: false });
  const luzMat = (cor) => new THREE.MeshBasicMaterial({ map: texturaRadial([[0, cor + "a0"], [.4, cor + "40"], [1, cor + "00"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

  // ---- vila: [modelo, x, z, giro, escala]
  const G = Math.PI / 2, vila = [
    ["casa", -8, -20.2, .12, 1], ["capela", 7.6, -20, -.1, 1], ["arvore", 0, -22.5, 0, 1.15],
    ["serraria", -16.2, -7, G, 1], ["casa", 16.4, -6, -G, 1], ["casa", -16.6, 8.6, G, 1], ["capela", 16.2, 7.4, -G, 1],
    ["boneco", 13.6, -12.6, -.5, 1], ["boneco", -13.4, 13.6, .7, 1],
    ["bancada", -13.8, -12.6, 1.2, 1], ["presente", 7.2, 18, .4, .9], ["presente", 2.7, 18.2, .1, .7],
    ["presente", -3.2, -18.2, .3, .9], ["presente", -2.4, -18.6, .9, .65], ["presente", 13.3, 3.4, .3, .9],
  ];
  const lampadas = [[-2.7, -16.9, 0], [2.7, -16.9, Math.PI], [-2.7, 16.9, 0], [2.7, 16.9, Math.PI], [12.9, -2.7, G], [12.9, 2.7, -G], [-12.9, -2.7, G], [-12.9, 2.7, -G]];
  lampadas.forEach(([x, z, r]) => vila.push(["lampiao", x, z, r, 1]));
  vila.push(["arvore", -14.4, -16.4, .4, .6], ["arvore", 14.8, 15, 1, .6], ["arvore", -14.4, 18.6, 2, .65], ["arvore", 11.4, 19.6, .7, .7], ["arvore", 14.6, -16.6, 2, .55],
    ["bengala", -4.6, -18, .2, 1], ["bengala", 4.6, -18, Math.PI - .2, 1], ["bengala", -5, 18, .2, 1], ["bengala", 13.6, -9.8, -.6, .9], ["bengala", 13.6, 11.4, -.6, .9], ["bengala", -13.7, -3.9, .5, .9], ["bengala", -13.7, 5, .5, .9],
    ["pilha", -7.4, 18.5, .3, 1], ["pilha", 14, 13, .8, .8], ["pilha", 11.2, -18, .5, .9], ["pilha", -13.9, -10.6, .9, .8],
    ["fogueira", -10.6, 18.7, 0, 1.1], ["fogueira", 13.9, -14.4, 0, .9], ["estrelao", -11.6, -18, .2, 1], ["estrelao", 9.4, 18.4, -.2, 1], ["estrelao", -13.6, 11.6, .5, .9], ["sinos", 0, 19.2, 0, 1.3]);
  // ---- cordão de luzes: o limite da arena. Postes a cada 3,6 m e seis lâmpadas por vão.
  const BX = R.meiaLargura + .6, BZ = R.meiaAltura + .6, lampadinhas = [], fios = [];
  {
    const cantos = [[-BX, -BZ], [BX, -BZ], [BX, BZ], [-BX, BZ]];
    cantos.forEach(([x0, z0], l) => {
      const [x1, z1] = cantos[(l + 1) % 4], vaos = l % 2 ? 9 : 7;
      for (let v = 0; v < vaos; v++) {
        vila.push(["poste", x0 + (x1 - x0) * v / vaos, z0 + (z1 - z0) * v / vaos, 0, 1]);
        const pt = (t) => [x0 + (x1 - x0) * (v + t) / vaos, 1.17 - 1.6 * t * (1 - t), z0 + (z1 - z0) * (v + t) / vaos];
        for (let i = 0; i < 6; i++) {
          fios.push([pt(i / 6), pt((i + 1) / 6)]);
          const [x, y, z] = pt((i + .5) / 6);
          lampadinhas.push({ x, y: y - .08, z, cor: new THREE.Color(["#ff3d4f", "#ffd23d", "#3fe07f", "#4aa8ff", "#ff7ad1"][lampadinhas.length % 5]), fase: lampadinhas.length * 2.4 });
        }
      }
    });
  }
  {
    let s = 5;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const livre = (x, z) => vila.every(([n, vx, vz]) => Math.hypot(vx - x, vz - z) > ({ casa: 4.4, capela: 4, serraria: 4.6, arvore: 3.8, pinheiro: 2 }[n] || 1.9));
    for (let i = 0; i < 700; i++) {
      const x = (r() - .5) * 52, z = (r() - .5) * 60;
      if (Math.abs(x) < 14.4 && (z > -18.6 && z < 19.6)) continue;
      if (Math.abs(x) < 2.4 || Math.abs(z) < 2.4) continue; // caminho dos portões
      if (livre(x, z)) vila.push(["pinheiro", x, z, r() * 6, .85 + r() * .5]);
    }
  }
  for (const nome of new Set(vila.map((p) => p[0]))) {
    const itens = vila.filter((p) => p[0] === nome);
    for (const { geo, mat } of Object.values(modelos[nome])[0].malhas) {
      const i = lote(geo, mat, itens.length);
      i.count = itens.length;
      i.castShadow = mat === MAT.base;
      itens.forEach(([, x, z, ry, e], k) => i.setMatrixAt(k, matriz(x, 0, z, ry, e)));
    }
  }
  { // luz âmbar no chão, sem luzes pontuais
    const focos = lampadas.map(([x, z, r]) => [x + Math.cos(r) * .78, z - Math.sin(r) * .78, 6]);
    for (const [n, x, z, r] of vila) if (n === "casa" || n === "capela") focos.push([x + Math.sin(r) * 3.2, z + Math.cos(r) * 3.2, 7]); else if (n === "fogueira") focos.push([x, z, 7]);
    const l = lote(disco, luzMat("#ff9a3c"), focos.length, 1);
    l.count = focos.length;
    l.material.opacity = .5; // soma com o cordão sem estourar em branco
    focos.forEach(([x, z, e], k) => l.setMatrixAt(k, matriz(x, .06, z, 0, e)));
  }

  const bulbos = lote(new THREE.IcosahedronGeometry(.11).scale(1, 1.25, 1), new THREE.MeshBasicMaterial(), lampadinhas.length);
  const brilhos = lote(disco, luzMat("#ffffff"), lampadinhas.length * 2, 2);
  bulbos.count = lampadinhas.length; brilhos.count = lampadinhas.length * 2;
  {
    const f = lote(new THREE.BoxGeometry(.035, .035, 1), new THREE.MeshBasicMaterial({ color: "#1f3b33" }), fios.length);
    f.count = fios.length;
    fios.forEach(([a, b], k) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      f.setMatrixAt(k, m4.compose(v3.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q.setFromEuler(eu.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, "YXZ")), esc.set(1, 1, Math.hypot(dx, dy, dz))));
    });
  }
  const corLuz = new THREE.Color();
  /** Piscam devagar e acendem mais no trecho perto de Noel. */
  function pisca(nx, nz) {
    lampadinhas.forEach((l, k) => {
      const perto = Math.max(0, 1 - Math.hypot(l.x - nx, l.z - nz) / 4.5), onda = reduzMovimento ? .7 : .62 + .38 * Math.sin(relogio * 1.6 + l.fase), b = Math.min(1, onda + perto);
      bulbos.setMatrixAt(k, matriz(l.x, l.y, l.z, 0, 1 + perto * .7));
      bulbos.setColorAt(k, corLuz.copy(l.cor).multiplyScalar(.45 + b * .75 + perto * .4));
      brilhos.setMatrixAt(k * 2, matriz(l.x, .05, l.z, 0, 1.7 + perto * .8));
      brilhos.setColorAt(k * 2, corLuz.copy(l.cor).multiplyScalar(.13 * b + perto * .22));
      brilhos.setMatrixAt(k * 2 + 1, matriz(l.x, l.y, l.z, 0, .8 + perto * .5, Math.PI / 2 - ELEV));
      brilhos.setColorAt(k * 2 + 1, corLuz.copy(l.cor).multiplyScalar(.38 * b + perto * .25));
    });
    for (const i of [bulbos, brilhos]) i.instanceMatrix.needsUpdate = i.instanceColor.needsUpdate = true;
  }

  { // torrões de neve na praça, baixos o bastante para não esconder nada
    const t = lote(new THREE.IcosahedronGeometry(.16).scale(1.3, .5, 1), new THREE.MeshLambertMaterial({ color: "#aaa2f2", flatShading: true }), 110);
    t.count = 110;
    for (let a = 0; a < 110; a++) t.setMatrixAt(a, matriz((Math.random() - .5) * 23, .02, (Math.random() - .5) * 31, a, .4 + Math.random() * .9));
  }

  // ---- elenco
  const noel = monta(modelos.noel), pernas = new THREE.Group(), tronco = new THREE.Group();
  for (const [n, no] of Object.entries(noel.nos)) (n.startsWith("perna") ? pernas : tronco).add(no);
  const heroi = new THREE.Group();
  heroi.add(pernas, tronco);
  const anel = new THREE.Mesh(new THREE.RingGeometry(.66, .72, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: .85 }));
  anel.position.y = .05;
  heroi.add(anel);
  cena.add(heroi);

  const local = new THREE.Matrix4(), junta = new THREE.Matrix4(), corGolpe = new THREE.Color(9, 8, 7), corNormal = new THREE.Color(1, 1, 1);
  const elenco = Object.fromEntries(Object.entries(TIPOS).map(([tipo, T]) => {
    const max = tipo === "carvoeiro" ? R.tetoInimigos + 4 : T.teto + 2;
    const membros = Object.entries(modelos[tipo]).flatMap(([nome, { pivo, malhas }]) =>
      malhas.map(({ geo, mat }) => ({ nome, pivo, i: lote(geo, mat, max), pisca: mat === MAT.base })));
    for (const m of membros) if (m.pisca) m.i.setColorAt(0, corNormal);
    return [tipo, { membros, max, n: 0 }];
  }));
  const alturas = new WeakMap(); // altura suavizada de quem voa
  const jq = new THREE.Quaternion(), je = new THREE.Euler(), jv = new THREE.Vector3();
  /** Fração já decorrida do estado atual. */
  const feito = (e, total) => Math.max(0, Math.min(1, 1 - e.te / total));
  /** Pose da peça: gira em torno da junta (rx, ry, rz) e escala (sx, sy, sz). */
  function pose(e, nome, f, rel) {
    let rx = 0, rz = 0, sc = 1, sz = 1;
    const bal = Math.sin(f) * (/_(e|1|4)$/.test(nome) ? 1 : -1), est = e.estado;
    if (nome.startsWith("perna")) rx = bal * (est === "prepara" || est === "mira" ? .1 : e.tipo === "rato" ? .45 : .85);
    else if (nome.startsWith("braco")) rx = -bal * .7 - (e.tipo === "carvoeiro" ? .5 : 0);
    if (e.tipo === "quebra_nozes" || e.tipo === "golem") {
      const sobe = nome === "braco_e" || (nome === "braco_d" && e.tipo === "golem"), A = ATAQUES[e.tipo];
      if (sobe) rx = est === "ergue" ? -2.5 * Math.min(1, feito(e, A.preparo) * 1.5) : est === "descansa" ? (e.te > A.descanso - .8 ? .25 : 0) : rx * .35;
      if (nome.startsWith("perna") && est !== "anda") rx = 0;
    } else if (e.tipo === "feiticeira") {
      if (nome === "cristal") sc = est === "conjura" ? 1.5 + Math.sin(rel * 20) * .3 : 1;
      else rx = est === "conjura" && nome === "braco_d" ? -1.5 : Math.sin(rel * 2 + e.id) * .08;
    } else if (e.tipo === "bode_yule" || e.tipo === "cervo") {
      const baixa = est === "prepara" || est === "baixa";
      if (nome === "cabeca") rx = baixa ? .55 * Math.min(1, feito(e, e.tipo === "cervo" ? ATAQUES.cervo.preparo : ATAQUES.bode_yule.vira) * 2) : est === "corre" ? .55 : est === "descansa" ? .2 + Math.sin(rel * 6) * .07 : Math.sin(f) * .05;
      else if (nome.startsWith("perna")) rx = est === "descansa" ? 0 : baixa ? (nome === "perna_2" ? -.45 + Math.sin(rel * 13) * .35 : 0) : bal * (est === "corre" ? .95 : .5);
    } else if (e.tipo === "corrompido") {
      if (nome.startsWith("perna")) rx = est === "anda" ? rx * .6 : 0;
      else if (nome.startsWith("braco")) rx = est === "raiz" ? -1.5 * Math.min(1, feito(e, ATAQUES.corrompido.preparo) * 2) : est === "sacode" ? -2.4 + Math.sin(rel * 40) * .3 : rx * .4;
    } else if (e.tipo === "rei") {
      if (nome === "farois") sc = est === "baixa" ? 1.15 + Math.sin(rel * 24) * .2 : 1;
      else if (nome === "lamina") rx = est === "baixa" ? -.5 * (1 - Math.min(1, feito(e, ATAQUES.rei.preparo) * 2)) : est === "corre" ? 0 : -.5;
    } else if (e.tipo === "krampus") {
      if (nome.startsWith("perna")) rx = est === "anda" ? rx * .7 : 0;
      else if (nome === "braco_e" || nome === "sino") rx = est === "estica" ? -1.2 * Math.min(1, feito(e, ATAQUES.krampus.preparo) * 2) : est === "gira" ? -1.45 : nome === "sino" ? Math.sin(f) * .2 : rx * .4;
      else if (nome === "braco_d") rx = est === "ergue" ? -2.6 : rx * .4;
      else if (nome === "cesto") rx = est === "ergue" ? Math.sin(rel * 26) * .14 : 0;
    } else if (e.tipo === "biscoito" && nome === "cachecol") { sz = est === "corre" ? 1.9 : est === "prepara" ? 1 + feito(e, ATAQUES.biscoito.preparo) : 1; rx = Math.sin(rel * 14 + e.id) * .16; }
    else if (e.tipo === "maldito") {
      if (nome === "cara") sc = est === "dorme" ? 0 : 1;
      else if (nome === "tampa") rx = est === "treme" ? -1.05 * Math.min(1, feito(e, ATAQUES.maldito.preparo) * 1.6) : est === "anda" ? -.18 - Math.sin(f) * .16 : 0;
    } else if (e.tipo === "artilheiro" && nome === "canhao") rx = est === "mira" ? 0 : est === "descansa" ? -.35 * (1 - feito(e, .6)) : .3;
    else if (e.tipo === "rato") {
      if (nome === "chave") rz = rel * (est === "prepara" ? 22 : 3);
      else if (nome === "lanca") rx = est === "prepara" ? -.95 * (1 - Math.min(1, feito(e, ATAQUES.rato.preparo) * 2)) : est === "corre" ? 0 : -.95;
    } else if (e.tipo === "corvo") {
      if (nome.startsWith("asa")) rz = (Math.sin(rel * 9 + e.id) * .45 + .15) * (nome === "asa_e" ? 1 : -1);
      else if (nome === "carga") sc = est === "foge" ? 0 : 1;
    }
    return [rx, rz, sc, sz];
  }

  // ---- avisos no chão, bolas de neve e bombas
  const cruA = (op) => new THREE.MeshBasicMaterial({ color: "#ff2f4b", transparent: true, opacity: op, depthWrite: false });
  const bordaCirculo = lote(new THREE.RingGeometry(.92, 1, 40).rotateX(-Math.PI / 2), cruA(.95), 12, 2), fundoCirculo = lote(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), cruA(.3), 24, 2);
  const faixas = lote(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), cruA(.32), 24, 2);
  const elos = lote(new THREE.OctahedronGeometry(.16), new THREE.MeshLambertMaterial({ color: "#ffc53d", flatShading: true }), 12);
  const setas = lote(new THREE.ShapeGeometry(new THREE.Shape([[0, .45], [.5, -.1], [.5, -.45], [0, .1], [-.5, -.45], [-.5, -.1]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide }), 40, 3);
  const placas = lote(new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#d4f6ff", transparent: true, opacity: .72, depthWrite: false }), 24, 2);
  const manchas = lote(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1f7dff", transparent: true, opacity: .38, depthWrite: false }), 48, 2);
  const bordaFria = lote(new THREE.RingGeometry(.92, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#0b5cff", transparent: true, opacity: .95, depthWrite: false }), 24, 2);
  const ondas = lote(new THREE.CylinderGeometry(1, 1.02, .34, 48, 1, true).translate(0, .17, 0), new THREE.MeshBasicMaterial({ color: "#ffb21f", transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false }), 8, 4);
  const nevadas = lote(new THREE.IcosahedronGeometry(.27, 1), new THREE.MeshLambertMaterial({ color: "#f4f8ff", emissive: "#5a7fd8", flatShading: true }), 24);
  const bombas = Object.values(modelos.bola)[0].malhas.map(({ geo, mat }) => lote(geo, mat, 8));
  function avisos(j, k) {
    let nc = 0, nf = 0, nn = 0, nb = 0, ns = 0, np = 0, nm = 0, no = 0;
    const marca = (a) => {
      const f = Math.min(1, a.t / a.total);
      if (a.forma === "conjuro") return; // as manchas azuis já avisam
      if (a.forma !== "faixa") {
        if (nc >= 12) return;
        bordaCirculo.setMatrixAt(nc, matriz(a.x, .045, a.z, 0, a.raio));
        fundoCirculo.setMatrixAt(nc * 2, matriz(a.x, .04, a.z, 0, a.raio));
        fundoCirculo.setMatrixAt(nc * 2 + 1, matriz(a.x, .042, a.z, 0, a.raio * f));
        nc++;
      } else if (nf < 12) for (const p of [0, 1]) faixas.setMatrixAt(nf++, m4.compose(v3.set(a.x, .04 + p * .002, a.z), q.setFromEuler(eu.set(0, a.rumo, 0)), esc.set(a.larg, 1, a.comp * (p ? f : 1))));
      if (a.chefe) for (let d = 1; d < a.comp && ns < 40; d += 1.8) setas.setMatrixAt(ns++, matriz(a.x + Math.sin(a.rumo) * d, .05, a.z + Math.cos(a.rumo) * d, a.rumo, 1.1 + .2 * Math.sin(relogio * 9 - d)));
    };
    for (const e of j.inimigos) {
      if (!e.aviso) continue;
      marca(e.aviso);
      if (e.estado === "mira" && nn < 24) nevadas.setMatrixAt(nn++, matriz(e.x + Math.sin(e.rumo) * .95, .72, e.z + Math.cos(e.rumo) * .95, 0, feito(e, ATAQUES.artilheiro.preparo)));
    }
    for (const b of j.neves) if (nn < 24) nevadas.setMatrixAt(nn++, matriz(mistura(b.ax, b.x, k), .72, mistura(b.az, b.z, k), relogio * 8, 1, relogio * 6));
    for (const b of j.bombas) {
      marca(b);
      if (nb >= 8) continue;
      const f = Math.min(1, b.t / b.total);
      matriz(b.x, 1.6 * (1 - f * f) + .3, b.z, relogio * 5, 1.9);
      for (const i of bombas) i.setMatrixAt(nb, m4);
      nb++;
    }
    for (const f of j.fissuras) marca(f);
    for (const p of j.placas) {
      if (np >= 24) break;
      if (p.t >= p.total) { const s = Math.min(1, (p.total + ATAQUES.feiticeira.dura - p.t) * 2); placas.setMatrixAt(np++, matriz(p.x, .036, p.z, p.x, p.raio * s)); }
      else if (nm < 24) { bordaFria.setMatrixAt(nm, matriz(p.x, .045, p.z, 0, p.raio)); manchas.setMatrixAt(nm * 2, matriz(p.x, .04, p.z, 0, p.raio)); manchas.setMatrixAt(nm * 2 + 1, matriz(p.x, .042, p.z, 0, p.raio * p.t / p.total)); nm++; }
    }
    for (const a of j.aneis) if (no < 8) ondas.setMatrixAt(no++, m4.compose(v3.set(a.x, .02, a.z), q.identity(), esc.set(a.r, 1.4 - a.r * .12, a.r)));
    let nh = 0;
    for (const e of j.inimigos) if (e.estado === "gira") for (let i = 0; i < 6 && nh < 12; i++) { // corrente esticada
      const a = e.rumo + relogio * 13, r = e.raio * (i + 1) / 6;
      elos.setMatrixAt(nh++, matriz(e.x + Math.sin(a) * r, 1, e.z + Math.cos(a) * r, a, i === 5 ? 2.4 : 1));
    }
    for (const [i, n] of [[elos, nh], [setas, ns], [placas, np], [manchas, nm * 2], [bordaFria, nm], [ondas, no], [bordaCirculo, nc], [fundoCirculo, nc * 2], [faixas, nf], [nevadas, nn], ...bombas.map((i) => [i, nb])]) { i.count = n; i.instanceMatrix.needsUpdate = true; }
  }

  const pegadas = lote(new THREE.CircleGeometry(.13, 6).rotateX(-Math.PI / 2).scale(.8, 1, 1.4), new THREE.MeshBasicMaterial({ color: "#4a3fa8", transparent: true, opacity: .55, depthWrite: false }), 36, 1);
  let passo = 0, ultimaPegada = 0;
  const sombras = lote(disco, matSombra, R.tetoInimigos + 8, 1);
  const cristais = Object.values(modelos.cristal)[0].malhas.map(({ geo, mat }) => lote(geo, mat, MAX_CRISTAIS));
  const halos = lote(disco, luzMat("#2dff8a"), MAX_CRISTAIS, 2);
  // A munição muda de aparência conforme a combinação.
  const municao = Object.fromEntries(["bola", "geada", "estilhacos", "eco"].map((n) =>
    [n, { i: Object.values(modelos[n])[0].malhas.map(({ geo, mat }) => lote(geo, mat, MAX_BOLAS)), c: 0 }]));
  const lascas = lote(new THREE.TetrahedronGeometry(.2).scale(1, .5, 1), new THREE.MeshBasicMaterial(), R.tetoCacos);
  const corLasca = new THREE.Color("#ffc13d"), corLascaFria = new THREE.Color("#c9f0ff");
  lascas.setColorAt(0, corLasca);
  const matGelo = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .62, depthWrite: false });
  const blocos = lote(Object.values(modelos.gelo)[0].malhas[0].geo, matGelo, R.tetoInimigos + 4, 3);
  const cacos = lote(new THREE.TetrahedronGeometry(.13), new THREE.MeshBasicMaterial(), MAX_ESTILHACOS);
  const fumaca = [];
  cacos.setColorAt(0, corNormal);
  const tracos = lote(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .95, depthTest: false }), MAX_TRACOS, 5);
  const linhas = [], corTraco = new THREE.Color("#ffd873"), corEco = new THREE.Color("#d59bff"), corRaio = new THREE.Color("#7fe6ff");
  tracos.setColorAt(0, corTraco);

  // ---- neve
  const neve = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: "#ffffff", size: 3.2, sizeAttenuation: false, transparent: true, opacity: .75 }));
  const flocos = Float32Array.from({ length: 140 * 3 }, () => Math.random());
  neve.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(flocos.length), 3));
  neve.frustumCulled = false;
  cena.add(neve);

  // ---- câmera
  let larg = 13, alt = 20, W = 1, H = 1, visivel = 13, tremor = 0, livre = false, tremorLigado = !reduzMovimento;
  const foco = new THREE.Vector3();
  function ajusta() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H, false);
    const prop = W / H;
    if (prop < .72) { larg = visivel; alt = larg / prop; }
    else {
      // Deitado, o que manda é a altura: antes a câmera mostrava a praça quase inteira.
      const f = livre ? 0 : Math.min(1, (prop - .72) / .88); // o menu mantém a vista da vila
      alt = visivel * (1 / .72 + (.91 - 1 / .72) * f);
      larg = alt * prop;
    }
    Object.assign(camera, { left: -larg / 2, right: larg / 2, top: alt / 2, bottom: -alt / 2 });
    camera.updateProjectionMatrix();
  }
  function enquadra(x, z, k) {
    const mx = Math.max(0, R.meiaLargura + 3.2 - larg / 2), mz = Math.max(0, R.meiaAltura + 5 - alt / Math.sin(ELEV) / 2);
    const tx = Math.max(-mx, Math.min(mx, x)), tz = Math.max(-mz, Math.min(mz, z));
    foco.x = mistura(foco.x, tx, k); foco.z = mistura(foco.z, tz, k);
    if (livre) foco.set(0, 0, -16.5); // menu: olha para a vila
    const s = tremorLigado ? tremor : 0;
    camera.position.set(foco.x + (Math.random() - .5) * s, olho.y, foco.z + olho.z + (Math.random() - .5) * s);
    camera.lookAt(camera.position.x, 0, camera.position.z - olho.z);
  }
  const p = new THREE.Vector3();
  const naTela = (x, y, z) => { p.set(x, y, z).project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

  function espalha(x, z, n, cores, forca = 3) {
    for (let i = 0; i < n; i++) {
      if (fumaca.length >= MAX_ESTILHACOS) fumaca.shift();
      const a = Math.random() * 6.3, f = forca * (.4 + Math.random() * .8);
      fumaca.push({ x, y: .5 + Math.random() * .4, z, vx: Math.cos(a) * f, vy: 1.5 + Math.random() * 3, vz: Math.sin(a) * f, v: 1, cor: new THREE.Color(cores[i % cores.length]), g: Math.random() * 6 });
    }
  }
  function reage(e) {
    if (e.tipo === "impacto") {
      if (e.caco) return espalha(e.x, e.z, 2, ["#ffc13d"], 2.4);
      linhas.push({ x0: e.deX, z0: e.deZ, x1: e.x, z1: e.z, v: 1, eco: e.eco });
      if (linhas.length > MAX_TRACOS) linhas.shift();
      espalha(e.x, e.z, e.critico ? 9 : 4, ["#ffd873", "#ffffff"], 3.4);
      if (e.critico) tremor = Math.max(tremor, .14);
    } else if (e.tipo === "abate") espalha(e.x, e.z, e.id === "carvoeiro" ? 7 : 12, RESTOS[e.id], 2.8);
    else if (e.tipo === "bloqueio") { linhas.push({ x0: e.deX, z0: e.deZ, x1: e.x, z1: e.z, v: 1 }); if (linhas.length > MAX_TRACOS) linhas.shift(); espalha(e.x, e.z, 6, ["#f2b62c", "#2f8f57"], 3); }
    else if (e.tipo === "mordida") { tremor = Math.max(tremor, .1); espalha(e.x, e.z, 8, ["#ffffff", "#f2b62c"], 3); }
    else if (e.tipo === "martelo") { tremor = Math.max(tremor, .22); espalha(e.x, e.z, 16, ["#ffffff", "#cfe2ff", "#a9a3ee"], 4); }
    else if (e.tipo === "badalada") { tremor = Math.max(tremor, .22); espalha(e.x, e.z, 12, ["#f2b62c", "#ffffff"], 3); }
    else if (e.tipo === "raio") { linhas.push({ x0: e.deX, z0: e.deZ, x1: e.x, z1: e.z, v: 1, raio: true }); if (linhas.length > MAX_TRACOS) linhas.shift(); }
    else if (e.tipo === "premiocai") espalha(e.x, e.z, 14, ["#ffd23d", "#fff0a0", "#2f9a62"], 3.2);
    else if (e.tipo === "premio") { tremor = Math.max(tremor, .12); espalha(e.x, e.z, 26, ["#ffd23d", "#ff4358", "#4be39a", "#ffffff"], 4); }
    else if (e.tipo === "pulso") pulsos.push({ x: e.x, z: e.z, raio: e.raio, v: .15, frio: e.frio });
    else if (e.tipo === "raizes") { tremor = Math.max(tremor, .15); for (let d = .5; d < e.comp; d += 1.1) espalha(e.x + Math.sin(e.rumo) * d, e.z + Math.cos(e.rumo) * d, 3, ["#7a4a34", "#5d3527", "#2f7a4c"], 1.6); }
    else if (e.tipo === "sino") tremor = Math.max(tremor, .12);
    else if (e.tipo === "some") espalha(e.x, e.z, 3, ["#ffffff", "#d9dcff"], 2);
    else if (e.tipo === "neve" || e.tipo === "canhao") espalha(e.x, e.z, 6, ["#ffffff", "#cfe2ff"], 2);
    else if (e.tipo === "explode") { tremor = Math.max(tremor, .2); espalha(e.x, e.z, 20, ["#e0303f", "#f2b62c", "#ffffff"], 5); }
    else if (e.tipo === "gelo") espalha(e.x, e.z, 4, ["#dff4ff", "#a9d8ff"], 2.2);
    else if (e.tipo === "quebra") espalha(e.x, e.z, 6, ["#e0303f", "#f2b62c"], 3.6);
    else if (e.tipo === "dano") { tremor = .4; espalha(e.x, e.z, 8, ["#ff5160", "#ffffff"], 3); }
  }

  // ---- arsenal: estrelas, bengalas, fogo e pulsos do sino
  const pecas = (nome, n) => Object.values(modelos[nome])[0].malhas.map(({ geo, mat }) => lote(geo, mat, n));
  const estrelinhas = pecas("guia", 6), bengalinhas = pecas("gancho", 6);
  const chamas = lote(new THREE.ConeGeometry(.2, .75, 5).translate(0, .37, 0), new THREE.MeshBasicMaterial(), ARSENAL.brasa.teto * 4);
  const clareira = lote(disco, luzMat("#ff7a1f"), ARSENAL.brasa.teto, 2);
  const pulsos = [], aro = lote(new THREE.RingGeometry(.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff0a0", transparent: true, opacity: .8, depthWrite: false }), 4, 4);
  const corPulso = new THREE.Color("#fff0a0"), corFrio = new THREE.Color("#9fe4ff");
  const corFogo = ["#ff5a1f", "#ffab2e", "#ff7a1f", "#fff0a0"].map((c) => new THREE.Color(c));
  chamas.setColorAt(0, corFogo[0]);
  function arsenal(j, k, nx, nz, dt) {
    const est = estrelas(j, nx, nz);
    est.forEach((s, i) => { matriz(s.x, .85, s.z, relogio * 4 + i, 1.25); for (const m of estrelinhas) m.setMatrixAt(i, m4); });
    j.ganchos.slice(0, 6).forEach((g, i) => { matriz(mistura(g.ax, g.x, k), .75, mistura(g.az, g.z, k), relogio * 17, 1.7, Math.PI / 2); for (const m of bengalinhas) m.setMatrixAt(i, m4); });
    j.fogos.forEach((f, i) => {
      if (f.voo > 0) { // ainda no ar: uma chama pequena em arco
        const v = 1 - f.voo / ARSENAL.brasa.voo;
        clareira.setMatrixAt(i, matriz(f.x, .06, f.z, 0, .001));
        for (let c = 0; c < 4; c++) { chamas.setMatrixAt(i * 4 + c, matriz(mistura(f.deX, f.x, v), .7 * (1 - v) + Math.sin(v * Math.PI) * .9, mistura(f.deZ, f.z, v), c, c ? .001 : .6)); chamas.setColorAt(i * 4 + c, corFogo[c]); }
        return;
      }
      const s = Math.min(1, f.t * 3, (f.total - f.t) * 8 + .2);
      clareira.setMatrixAt(i, matriz(f.x, .06, f.z, 0, f.raio * 2.7 * s));
      for (let c = 0; c < 4; c++) {
        const a = c * 1.6 + i, r = c ? f.raio * .55 : 0;
        chamas.setMatrixAt(i * 4 + c, matriz(f.x + Math.cos(a) * r, 0, f.z + Math.sin(a) * r, a, s * (.75 + f.raio * .35) * (.85 + Math.sin(relogio * 14 + c * 2 + i) * .22)));
        chamas.setColorAt(i * 4 + c, corFogo[c]);
      }
    });
    for (let i = pulsos.length - 1; i >= 0; i--) if ((pulsos[i].v += dt * 3.2) >= 1) pulsos.splice(i, 1);
    pulsos.slice(0, 4).forEach((p, i) => { aro.setMatrixAt(i, matriz(p.x, .07, p.z, 0, p.raio * p.v)); aro.setColorAt(i, p.frio ? corFrio : corPulso); });
    if (pulsos.length && aro.instanceColor) aro.instanceColor.needsUpdate = true;
    for (const [i, n] of [...estrelinhas.map((m) => [m, est.length]), ...bengalinhas.map((m) => [m, Math.min(6, j.ganchos.length)]), [chamas, j.fogos.length * 4], [clareira, j.fogos.length], [aro, Math.min(4, pulsos.length)]]) { i.count = n; i.visible = n > 0; i.instanceMatrix.needsUpdate = true; }
    if (j.fogos.length) chamas.instanceColor.needsUpdate = true;
  }

  // ---- presente de elite: caixa dourada dentro de um facho de luz, para se ver no meio da horda
  const ouro = new THREE.MeshLambertMaterial({ color: "#ffc53d", emissive: "#7a4a00", flatShading: true }), verde = new THREE.MeshLambertMaterial({ color: "#2f9a62", emissive: "#0d3a22", flatShading: true });
  const embrulho = [
    lote(new THREE.BoxGeometry(.72, .56, .72), ouro, MAX_PREMIOS), lote(new THREE.BoxGeometry(.76, .6, .17), verde, MAX_PREMIOS), lote(new THREE.BoxGeometry(.17, .6, .76), verde, MAX_PREMIOS),
    lote(new THREE.OctahedronGeometry(.17).scale(1.5, .7, .8).translate(-.18, .38, 0), verde, MAX_PREMIOS), lote(new THREE.OctahedronGeometry(.17).scale(1.5, .7, .8).translate(.18, .38, 0), verde, MAX_PREMIOS),
  ];
  const facho = lote(new THREE.CylinderGeometry(.42, .62, 3.6, 16, 1, true).translate(0, 1.8, 0), new THREE.MeshBasicMaterial({ color: "#ffe680", transparent: true, opacity: .26, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), MAX_PREMIOS, 4);
  const chao = lote(disco, luzMat("#ffd23d"), MAX_PREMIOS, 2);
  function presentes(j) {
    const n = Math.min(j.premios.length, MAX_PREMIOS);
    for (let i = 0; i < n; i++) {
      const p = j.premios[i], s = Math.min(1, p.idade * 3 + .15), queda = Math.max(0, 1 - p.idade * 2.5) * 2;
      chao.setMatrixAt(i, matriz(p.x, .05, p.z, 0, 2.6 * s));
      facho.setMatrixAt(i, matriz(p.x, 0, p.z, relogio, s * (1 + Math.sin(relogio * 5 + i) * .08)));
      matriz(p.x, .42 + queda + Math.sin(relogio * 3.5 + i) * .08, p.z, relogio * 1.6, s * 1.15);
      for (const m of embrulho) m.setMatrixAt(i, m4);
    }
    for (const m of [...embrulho, facho, chao]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }

  let passada = 0, rumoPes = Math.PI, rumoTronco = Math.PI, relogio = 0, rastro = 0;
  function atualiza(j, k, dt) {
    relogio += dt;
    const n = j.noel, nx = mistura(n.ax, n.x, k), nz = mistura(n.az, n.z, k);
    const vel = Math.hypot(n.vx, n.vz), anda = Math.min(1, vel / j.cfg.velNoel);
    passada += dt * vel * 3.4;
    rumoPes = giraAte(rumoPes, vel > .1 ? Math.atan2(n.vx, n.vz) : rumoTronco, Math.min(1, dt * 14));
    rumoTronco = giraAte(rumoTronco, n.temAlvo || vel < .1 ? Math.atan2(n.miraX, n.miraZ) : rumoPes, Math.min(1, dt * 16));
    const esq = n.esquiva > 0;
    heroi.position.set(nx, 0, nz);
    heroi.visible = !!j.fim || !(n.protecao > 0 && !esq && Math.floor(relogio * 14) % 2);
    pernas.rotation.y = rumoPes; tronco.rotation.y = rumoTronco;
    tronco.position.y = Math.abs(Math.sin(passada)) * .06 * anda;
    tronco.rotation.x = esq ? .35 : 0;
    if (vel > .1 && !esq && passada - ultimaPegada > 1.9) {
      ultimaPegada = passada;
      const s = passo % 2 ? .17 : -.17;
      pegadas.setMatrixAt(passo++ % 36, matriz(nx + Math.cos(rumoPes) * s, .025, nz - Math.sin(rumoPes) * s, rumoPes));
      pegadas.count = Math.min(passo, 36); pegadas.instanceMatrix.needsUpdate = true;
    }
    noel.nos.perna_e.rotation.x = Math.sin(passada) * .8 * anda;
    noel.nos.perna_d.rotation.x = -Math.sin(passada) * .8 * anda;
    // Puxa o elástico no fim da recarga e solta no disparo.
    const puxa = n.temAlvo ? Math.max(0, 1 - n.tiro / .5) : 0, recuo = Math.max(0, n.tiro / intervaloTiro(j) - .82) * 5;
    noel.nos.elastico.scale.z = 1 + puxa * 1.5;
    noel.nos.braco_d.position.z = -puxa * .16;
    noel.nos.braco_d.rotation.y = .35 * puxa;
    noel.nos.braco_e.rotation.x = -recuo * .35;
    if (esq && (rastro -= dt) <= 0) { rastro = .02; espalha(nx, nz, 3, ["#ffffff", "#d9dcff"], .8); }

    let c = 0, ng = 0;
    sombras.setMatrixAt(c++, matriz(nx, .03, nz, 0, 1.5));
    const v = j.inimigos;
    for (const g of Object.values(elenco)) g.n = 0;
    for (const e of v) {
      const g = elenco[e.tipo];
      if (g.n >= g.max || c >= R.tetoInimigos + 8) continue;
      const a = g.n++, est = e.estado, parado = est === "dorme" || est === "treme" || est === "mira" || est === "prepara" || est === "ergue" || est === "baixa" || est === "conjura" || (est === "descansa" && e.tipo !== "carvoeiro");
      const f = e.idade * (est === "corre" ? 24 : e.tipo === "biscoito" ? 14 : e.tipo === "guardiao" || TIPOS[e.tipo].elite || TIPOS[e.tipo].chefe ? 7 : 11) + e.id * 1.7, s = Math.min(1, e.idade * 4);
      const x = mistura(e.ax, e.x, k) + (est === "treme" ? Math.sin(relogio * 60) * .035 : 0), z = mistura(e.az, e.z, k);
      let y = parado || est === "corre" ? 0 : Math.abs(Math.sin(f)) * .07, inclina = .14;
      if (est === "passeia") y = Math.abs(Math.sin((ATAQUES.maldito.salto * 9 - e.te) / ATAQUES.maldito.salto * Math.PI)) * .3; // pulinhos da caixa
      if (e.tipo === "feiticeira") y = .12 + Math.sin(relogio * 2.4 + e.id) * .07;
      if (e.tipo === "corvo") {
        const h = alturas.get(e) ?? 2;
        y = mistura(h, e.gelo > 0 ? .7 : 2 + Math.sin(relogio * 3 + e.id) * .12, Math.min(1, dt * 7));
        alturas.set(e, y);
        inclina = .1;
      } else if (e.tipo === "biscoito") inclina = est === "prepara" ? .5 * feito(e, ATAQUES.biscoito.preparo) : est === "corre" ? .42 : .12;
      else if (e.tipo === "rato") inclina = est === "corre" ? .3 : est === "freia" ? -.25 : .06;
      else if (e.tipo !== "carvoeiro") inclina = .03;
      sombras.setMatrixAt(c++, matriz(x, .03, z, 0, (e.tipo === "corvo" ? 1.1 : 1.25 + (TIPOS[e.tipo].raio - .35) * 2) * s));
      if (e.tipo === "rei") { y = 0; inclina = est === "descansa" ? -.04 : 0; }
      matriz(x, y, z, e.rumo + (est === "gira" ? relogio * 13 : 0), s, inclina + (e.golpe > 0 ? TIPOS[e.tipo].chefe ? 0 : TIPOS[e.tipo].elite ? -.12 : -.4 : 0));
      if (e.gelo > 0) {
        const largo = TIPOS[e.tipo].elite ? 1.2 + TIPOS[e.tipo].raio * .7 : 1;
        local.makeScale(largo, e.tipo === "corvo" ? .6 : 1.05 * largo, largo).setPosition(0, e.tipo === "corvo" ? -.5 : 0, 0);
        blocos.setMatrixAt(ng++, junta.multiplyMatrices(m4, local));
      }
      const cor = e.golpe > 0 ? corGolpe : corNormal, rel = e.gelo > 0 ? e.idade : relogio;
      for (const m of g.membros) {
        const [rx, rz, sc, sz] = pose(e, m.nome, f, rel);
        local.compose(jv.copy(m.pivo), jq.setFromEuler(je.set(rx, 0, rz)), esc.set(sc, sc, sc * sz));
        m.i.setMatrixAt(a, junta.multiplyMatrices(m4, local));
        if (m.pisca) m.i.setColorAt(a, cor);
      }
    }
    for (const g of Object.values(elenco)) for (const m of g.membros) {
      m.i.count = g.n;
      m.i.visible = g.n > 0;
      if (!g.n) continue;
      m.i.instanceMatrix.needsUpdate = true;
      if (m.pisca) m.i.instanceColor.needsUpdate = true;
    }
    avisos(j, k);
    arsenal(j, k, nx, nz, dt);
    presentes(j);
    pisca(nx, nz);
    blocos.count = ng; blocos.instanceMatrix.needsUpdate = true;
    sombras.count = c; sombras.instanceMatrix.needsUpdate = true;

    const nc = Math.min(j.cristais.length, MAX_CRISTAIS);
    for (let a = 0; a < nc; a++) {
      const o = j.cristais[a], x = mistura(o.ax, o.x, k), z = mistura(o.az, o.z, k), s = Math.min(1, o.idade * 5);
      halos.setMatrixAt(a, matriz(x, .05, z, 0, 1.05 * s));
      matriz(x, .2 + Math.sin(relogio * 3 + a) * .07, z, relogio * 2 + a, s * 1.15);
      for (const i of cristais) i.setMatrixAt(a, m4);
    }
    for (const i of [...cristais, halos]) { i.count = nc; i.instanceMatrix.needsUpdate = true; }

    const { geada, estilhacos } = j.poderes, tipo = !geada && !estilhacos ? "bola" : geada >= estilhacos ? "geada" : "estilhacos";
    for (const m of Object.values(municao)) m.c = 0; // o Trio com o Coral é o caso que mais enche
    for (const o of j.bolas) {
      const m = municao[o.eco ? "eco" : tipo];
      if (m.c >= MAX_BOLAS) continue;
      matriz(mistura(o.ax, o.x, k), .85, mistura(o.az, o.z, k), relogio * 12, 1.25, relogio * 9);
      for (const i of m.i) i.setMatrixAt(m.c, m4);
      m.c++;
    }
    for (const m of Object.values(municao)) for (const i of m.i) { i.count = m.c; i.instanceMatrix.needsUpdate = true; }
    j.cacos.forEach((o, a) => {
      lascas.setMatrixAt(a, matriz(mistura(o.ax, o.x, k), .7, mistura(o.az, o.z, k), relogio * 15 + a, 1.1));
      lascas.setColorAt(a, o.saltou ? corLascaFria : corLasca);
    });
    lascas.count = j.cacos.length;
    if (lascas.count) lascas.instanceMatrix.needsUpdate = lascas.instanceColor.needsUpdate = true;
    efeitos(dt);
    enquadra(nx, nz, Math.min(1, dt * 7));
  }

  // ---- trenó: parado na praça; na vitória, parte pelo céu
  const treno = monta(modelos.treno).g;
  let parado = null;
  const sombra = (v) => { if (parado === v) return; parado = v; treno.traverse((o) => { if (o.isMesh) o.castShadow = v && o.material === MAT.base; }); renderer.shadowMap.needsUpdate = true; };
  const estaciona = () => { sombra(true); treno.position.set(4.8, 0, 18.4); treno.rotation.set(0, .25, 0); treno.scale.setScalar(1); };
  estaciona();
  cena.add(treno);
  /** t vai de 0 a 1. O trenó cruza a tela subindo e deixa um rastro dourado. */
  function partida(t, dt) {
    sombra(false);
    const x = foco.x + (t * 1.5 - .7) * (larg + 4), z = foco.z - 1 - t * 3;
    treno.position.set(x, 1.5 + t * 5, z);
    treno.rotation.set(0, Math.PI, .25); // a frente do trenó aponta para -X no modelo
    treno.scale.setScalar(1.15);
    if ((rastro -= dt) <= 0) { rastro = .03; espalha(x - 2, z, 3, ["#ffd23d", "#fff0a0", "#ffffff"], 1.2); for (const o of fumaca.slice(-3)) o.y += 1.5 + t * 5; }
  }

  function efeitos(dt) {
    tremor = Math.max(0, tremor - dt * 1.4);
    for (let a = fumaca.length - 1; a >= 0; a--) {
      const o = fumaca[a];
      o.v -= dt * 1.9;
      if (o.v <= 0) { fumaca.splice(a, 1); continue; }
      o.vy -= 11 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y = Math.max(.08, o.y + o.vy * dt);
    }
    fumaca.forEach((o, a) => { cacos.setMatrixAt(a, matriz(o.x, o.y, o.z, o.g + o.v * 8, o.v * 1.2, o.v * 6)); cacos.setColorAt(a, o.cor); });
    cacos.count = fumaca.length; cacos.instanceMatrix.needsUpdate = true; cacos.instanceColor.needsUpdate = true;
    for (let a = linhas.length - 1; a >= 0; a--) if ((linhas[a].v -= dt * 4.5) <= 0) linhas.splice(a, 1);
    linhas.forEach((l, a) => {
      const dx = l.x1 - l.x0, dz = l.z1 - l.z0;
      m4.compose(v3.set((l.x0 + l.x1) / 2, .85, (l.z0 + l.z1) / 2), q.setFromEuler(eu.set(0, Math.atan2(dx, dz), 0)), esc.set(.16 * l.v, 1, Math.hypot(dx, dz)));
      tracos.setMatrixAt(a, m4); tracos.setColorAt(a, l.raio ? corRaio : l.eco ? corEco : corTraco);
    });
    if (linhas.length) tracos.instanceColor.needsUpdate = true;
    tracos.count = linhas.length; tracos.instanceMatrix.needsUpdate = true;
    if (reduzMovimento) return;
    const pos = neve.geometry.attributes.position;
    for (let a = 0; a < flocos.length; a += 3) {
      flocos[a + 1] = (flocos[a + 1] - dt * .09 * (1 + flocos[a + 2]) + 1) % 1;
      pos.setXYZ(a / 3, foco.x + (flocos[a] - .5) * larg * 1.2 + Math.sin(relogio + a) * .3, 6, foco.z + 4 - (flocos[a + 1] - .5) * alt * 1.5);
    }
    pos.needsUpdate = true;
  }

  // ---- galeria
  const palco = new THREE.Scene();
  palco.background = new THREE.Color("#4a3f96");
  palco.add(new THREE.HemisphereLight("#dfe2ff", "#6b5aa8", 2.3));
  const luzPalco = new THREE.DirectionalLight("#fff0e2", 2.8);
  luzPalco.position.set(-4, 7, 6);
  palco.add(luzPalco);
  const lente = new THREE.PerspectiveCamera(28, 1, .1, 100);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, .1, 12), new THREE.MeshLambertMaterial({ color: "#a9a3ee", flatShading: true }));
  palco.add(base);
  let exposto = null, raio = 1, meio = 1;
  function expoe(nome) {
    if (exposto) palco.remove(exposto.g);
    exposto = monta(modelos[nome]);
    palco.add(exposto.g);
    const cx = new THREE.Box3().setFromObject(exposto.g), t = cx.getSize(new THREE.Vector3());
    exposto.g.position.y = -cx.min.y;
    meio = t.y / 2;
    raio = t.length() / 2;
    base.scale.set(Math.max(t.x, t.z) * .68, 1, Math.max(t.x, t.z) * .68);
    base.position.y = -.06;
    let tri = 0;
    exposto.g.traverse((o) => { if (o.isMesh) tri += o.geometry.index.count / 3; });
    return { tri, altura: t.y };
  }
  function galeria(giro, t) {
    exposto.g.rotation.y = giro; base.rotation.y = giro;
    for (const [n, no] of Object.entries(exposto.nos)) {
      const s = /_(e|1|4)$/.test(n) ? 1 : -1;
      if (n.startsWith("perna")) no.rotation.x = reduzMovimento ? 0 : Math.sin(t * 5) * .35 * s;
    }
    lente.aspect = W / H;
    const d = raio * 1.25 / Math.sin(14 * Math.PI / 180) / Math.min(1, lente.aspect);
    lente.position.set(0, meio + d * .3, d * .95);
    lente.lookAt(0, meio - raio * .25, 0);
    lente.updateProjectionMatrix();
    renderer.render(palco, lente);
  }

  ajusta();
  renderer.shadowMap.needsUpdate = true;
  return {
    ajusta, atualiza, reage, naTela, expoe, galeria, partida,
    desenha: () => renderer.render(cena, camera),
    comeca(cfg, vitrine = false) { estaciona(); livre = vitrine; visivel = vitrine ? 17 : cfg.larguraVisivel; fumaca.length = linhas.length = 0; passo = pegadas.count = 0; ultimaPegada = passada; tremor = 0; ajusta(); enquadra(0, 0, 1); },
    tremor: (v) => { tremorLigado = v; },
    info: () => renderer.info.render,
  };
}
