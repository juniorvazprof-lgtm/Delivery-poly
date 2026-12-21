// Desenho com Three.js. Lê o estado da simulação e nunca o altera.
import * as THREE from "./vendor/three.module.min.js";
import { MAT, monta } from "./modelos.js";
import { REGRAS as R } from "./config.js";
import { intervaloTiro } from "./sim.js";

const ELEV = 54 * Math.PI / 180, MAX_ESTILHACOS = 160, MAX_TRACOS = 32, MAX_CRISTAIS = 260;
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
    ["bode", -13.9, 2.7, .5, 1], ["boneco", 13.6, -12.6, -.5, 1], ["boneco", -13.4, 13.6, .7, 1],
    ["treno", 4.8, 18.4, .25, 1], ["bancada", -13.8, -12.6, 1.2, 1], ["presente", 7.2, 18, .4, .9], ["presente", 2.7, 18.2, .1, .7],
    ["presente", -3.2, -18.2, .3, .9], ["presente", -2.4, -18.6, .9, .65], ["presente", 13.3, 3.4, .3, .9],
  ];
  const lampadas = [[-2.7, -16.9, 0], [2.7, -16.9, Math.PI], [-2.7, 16.9, 0], [2.7, 16.9, Math.PI], [12.9, -2.7, G], [12.9, 2.7, -G], [-12.9, -2.7, G], [-12.9, 2.7, -G]];
  lampadas.forEach(([x, z, r]) => vila.push(["lampiao", x, z, r, 1]));
  for (let x = -11; x <= 11; x += 2) if (Math.abs(x) > 2) for (const z of [-16.6, 16.6]) vila.push(["cerca", x, z, 0, 1]);
  for (let z = -15; z <= 15; z += 2) if (Math.abs(z) > 2) for (const x of [-12.6, 12.6]) vila.push(["cerca", x, z, G, 1]);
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
    for (const [n, x, z, r] of vila) if (n === "casa" || n === "capela") focos.push([x + Math.sin(r) * 3.2, z + Math.cos(r) * 3.2, 7]);
    const l = lote(disco, luzMat("#ff9a3c"), focos.length, 1);
    l.count = focos.length;
    focos.forEach(([x, z, e], k) => l.setMatrixAt(k, matriz(x, .06, z, 0, e)));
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

  const membros = Object.entries(modelos.carvoeiro).flatMap(([nome, { pivo, malhas }]) =>
    malhas.map(({ geo, mat }) => ({ nome, pivo, i: lote(geo, mat, R.tetoInimigos + 4), pisca: mat === MAT.base })));
  const local = new THREE.Matrix4(), junta = new THREE.Matrix4(), corGolpe = new THREE.Color(9, 8, 7), corNormal = new THREE.Color(1, 1, 1);
  for (const m of membros) if (m.pisca) m.i.setColorAt(0, corNormal);

  const pegadas = lote(new THREE.CircleGeometry(.13, 6).rotateX(-Math.PI / 2).scale(.8, 1, 1.4), new THREE.MeshBasicMaterial({ color: "#4a3fa8", transparent: true, opacity: .55, depthWrite: false }), 36, 1);
  let passo = 0, ultimaPegada = 0;
  const sombras = lote(disco, matSombra, R.tetoInimigos + 8, 1);
  const cristais = Object.values(modelos.cristal)[0].malhas.map(({ geo, mat }) => lote(geo, mat, MAX_CRISTAIS));
  const halos = lote(disco, luzMat("#2dff8a"), MAX_CRISTAIS, 2);
  // A munição muda de aparência conforme a combinação.
  const municao = Object.fromEntries(["bola", "geada", "estilhacos", "eco"].map((n) =>
    [n, { i: Object.values(modelos[n])[0].malhas.map(({ geo, mat }) => lote(geo, mat, 24)), c: 0 }]));
  const lascas = lote(new THREE.TetrahedronGeometry(.2).scale(1, .5, 1), new THREE.MeshBasicMaterial(), R.tetoCacos);
  const corLasca = new THREE.Color("#ffc13d"), corLascaFria = new THREE.Color("#c9f0ff");
  lascas.setColorAt(0, corLasca);
  const matGelo = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .62, depthWrite: false });
  const blocos = lote(Object.values(modelos.gelo)[0].malhas[0].geo, matGelo, R.tetoInimigos + 4, 3);
  const cacos = lote(new THREE.TetrahedronGeometry(.13), new THREE.MeshBasicMaterial(), MAX_ESTILHACOS);
  const fumaca = [];
  cacos.setColorAt(0, corNormal);
  const tracos = lote(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .95, depthTest: false }), MAX_TRACOS, 5);
  const linhas = [], corTraco = new THREE.Color("#ffd873"), corEco = new THREE.Color("#d59bff");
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
    larg = prop < .72 ? visivel : visivel / .72 * prop;
    alt = larg / prop;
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
    } else if (e.tipo === "abate") espalha(e.x, e.z, 7, ["#2d2733", "#4a4152", "#b81f2d"], 2.6);
    else if (e.tipo === "gelo") espalha(e.x, e.z, 4, ["#dff4ff", "#a9d8ff"], 2.2);
    else if (e.tipo === "quebra") espalha(e.x, e.z, 6, ["#e0303f", "#f2b62c"], 3.6);
    else if (e.tipo === "dano") { tremor = .4; espalha(e.x, e.z, 8, ["#ff5160", "#ffffff"], 3); }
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
    heroi.visible = !(n.protecao > 0 && !esq && Math.floor(relogio * 14) % 2);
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
    v.forEach((e, a) => {
      const x = mistura(e.ax, e.x, k), z = mistura(e.az, e.z, k), f = e.idade * 11 + e.id * 1.7, s = Math.min(1, e.idade * 4);
      if (a < R.tetoInimigos + 4) {
        sombras.setMatrixAt(c++, matriz(x, .03, z, 0, 1.25 * s));
        matriz(x, Math.abs(Math.sin(f)) * .07, z, e.rumo, s, .14 + (e.golpe > 0 ? -.4 : 0));
        if (e.gelo > 0) {
          local.makeScale(1, 1.05, 1);
          blocos.setMatrixAt(ng++, junta.multiplyMatrices(m4, local));
        }
        const cor = e.golpe > 0 ? corGolpe : corNormal;
        for (const m of membros) {
          const bal = Math.sin(f) * (m.nome.endsWith("_e") ? 1 : -1);
          const rx = m.nome.startsWith("perna") ? bal * .85 : m.nome.startsWith("braco") ? -bal * .7 - .5 : 0;
          local.makeRotationX(rx).setPosition(m.pivo);
          m.i.setMatrixAt(a, junta.multiplyMatrices(m4, local));
          if (m.pisca) m.i.setColorAt(a, cor);
        }
      }
    });
    for (const m of membros) {
      m.i.count = Math.min(v.length, R.tetoInimigos + 4);
      m.i.instanceMatrix.needsUpdate = true;
      if (m.pisca) m.i.instanceColor.needsUpdate = true;
    }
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
    for (const m of Object.values(municao)) m.c = 0;
    for (const o of j.bolas) {
      const m = municao[o.eco ? "eco" : tipo];
      if (m.c >= 24) continue;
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
      tracos.setMatrixAt(a, m4); tracos.setColorAt(a, l.eco ? corEco : corTraco);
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
    ajusta, atualiza, reage, naTela, expoe, galeria,
    desenha: () => renderer.render(cena, camera),
    comeca(cfg, vitrine = false) { livre = vitrine; visivel = vitrine ? 17 : cfg.larguraVisivel; fumaca.length = linhas.length = 0; passo = pegadas.count = 0; ultimaPegada = passada; tremor = 0; ajusta(); enquadra(0, 0, 1); },
    tremor: (v) => { tremorLigado = v; },
    info: () => renderer.info.render,
  };
}
