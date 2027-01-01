// Mapas com geometria e luz prontas do Blender: carregador comum e a "casa do resgate". Nada de sombra calculada no celular.
import * as T from 'three';
import { carregar, textura, dados } from './modelos.js';
import { sonda, CEU } from './mundo.js';
import { sombra, tipo, alturas } from './desgaste.js';
import { molhar, panorama, agua, telhas } from './porto.js';

const V = (x, z) => new T.Vector3(x, 0, z);
// onde um refém pode estar: [x, z, giro, cômodo]
export const PONTOS = [[-.55, -.4, -50, 'sala'], [-2.9, 3.1, 180, 'sala'], [6.2, 1.1, -90, 'cozinha'], [1.15, -.35, 60, 'cozinha'], [-6.45, -1.8, 90, 'corredor'], [-6.2, -6.3, 45, 'quarto'], [-2.7, -5.2, -90, 'quarto'], [-.3, -6.45, 0, 'banheiro'], [2.05, -6.45, 0, 'escritório'], [1.1, -3.6, 60, 'escritório'], [5.25, -6.2, 0, 'depósito'], [6.2, -3.8, -90, 'depósito']];
export const RONDA = [[-2.6, 1.4], [-3.2, .4], [1.25, 2.4], [5.4, 1.9], [5.3, -.4], [-4.8, -1.8], [.4, -1.8], [3.8, -1.8], [6.4, -1.8], [-3.3, -3.6], [-5.9, -5.2], [-.6, -3.6], [2.2, -3.8], [5.4, -4.2], [-1.3, 5.4], [2.4, 5.7], [8.6, 1.9], [5.3, -8.6], [-3.5, -8.8], [-9.2, .5]].map(([x, z]) => V(x, z));
export const INICIO = V(-1.25, 10.6), SAIDA = V(-1.25, 10.2);

const nota = /* glsl */`vec3 lz=LUZ;lz=lz*lz*uTeto*3.14159*uForca;iblIrradiance=vec3(0.);irradiance=lz;radiance*=min(1.,dot(lz,vec3(.16)));`;
// centroid: na borda de um triângulo minúsculo a luz seria extrapolada para fora dele e viraria um ponto branco
function assado(m, u, moveis, velho = -1, molhado = null) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', moveis ? '#include <common>\nattribute vec3 luz;centroid varying vec3 vLz;' : '#include <common>\nattribute vec2 uvLuz;centroid varying vec2 vLm;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${moveis ? 'vLz=luz;' : 'vLm=uvLuz;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D uLm;uniform float uTeto,uForca;centroid varying ${moveis ? 'vec3 vLz' : 'vec2 vLm'};`).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + nota.replace('LUZ', moveis ? 'clamp(vLz,0.,1.)' : 'texture2D(uLm,vLm).rgb'));
    // no atlas dos móveis o canal azul guarda a aspereza
    if (moveis) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*max(.25,texture2D(normalMap,vNormalMapUv).z);');
    if (velho >= 0) sombra(s, u, velho); if (molhado) molhar(s, molhado);
  }; m.customProgramCacheKey = () => 'casa' + moveis + velho + (molhado ? molhado.caixa ? 'd' : 'f' : ''); return m;
}

// alturas do piso numa grade de 25 cm, com a máscara do que é piso de verdade
const bits = t => { const b = Uint8Array.from(atob(t), k => k.charCodeAt(0)); return i => b[i >> 3] >> (7 - (i & 7)) & 1; };
// altura do degrau desenhado em (x, z); null fora das escadas. Lance: [x, z, direção x, z, comprimento, largura, altura inicial, final, degraus]
const escadas = L => (x, z) => { for (const [ox, oz, dx, dz, c, w, h0, h1, n] of L) { const u = (x - ox) * dx + (z - oz) * dz; if (u < 0 || u >= c || Math.abs((z - oz) * dx - (x - ox) * dz) > w / 2) continue; const k = Math.floor(u / c * n), r = (h1 - h0) / n; return h0 + r * (r > 0 ? k + 1 : k); } return null; };
function terreno({ n, passo, min, m, d, h }) {
  const vale = bits(m), livre = bits(d), H = new Float32Array(n * n).fill(-99), hb = Uint8Array.from(atob(h), k => k.charCodeAt(0)); for (let i = 0, k = 0; i < n * n; i++) if (vale(i)) { H[i] = (hb[k] + hb[k + 1] * 256) / 1000; k += 2; }
  const dentro = (x, z) => { const i = Math.floor((x - min) / passo), j = Math.floor((z - min) / passo); return i >= 0 && j >= 0 && i < n && j < n && !!livre(j * n + i); };
  const chao = (x, z, y) => { const u = (x - min) / passo - .5, v = (z - min) / passo - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > n - 2 || j > n - 2) return y; const a = H[j * n + i], b = H[j * n + i + 1], c = H[j * n + n + i], e = H[j * n + n + i + 1], fu = u - i, fv = v - j; if (a < -50 || b < -50 || c < -50 || e < -50) { const q = Math.max(a, b, c, e); return q > -50 ? q : y; } return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + e * fu) * fv; };
  return { chao, dentro };
}
// sondas guardadas só nas colunas com piso; a altura do piso vai no canal alfa e o resto é relativo a ela
function abre(s, bytes, k) {
  const [nx, nz, ny] = s.n, m = bits(s.m), v = bytes(s[k]), h = bytes(s.alt), r = new Uint8Array(nx * nz * ny * 4); let q = 0;
  for (let i = 0; i < nx * nz; i++) { const tem = m(i); for (let y = 0; y < ny; y++) { const o = (y * nx * nz + i) * 4; if (tem) { r[o] = v[q++]; r[o + 1] = v[q++]; r[o + 2] = v[q++]; } r[o + 3] = h[i]; } } return r;
}

// Reconhece-se o portão da rua pela tinta, não por marca no chão: separa os triângulos dele e troca a cor. A luz pronta continua a mesma.
function pintar(g, q, { caixa: [x0, x1, z0], cor }, tinta, feitos) {
  const A = q.geometry.attributes.position, I = q.geometry.index.array, dele = [], resto = [];
  for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]], x = t.reduce((s, k) => s + A.getX(k), 0) / 3, z = t.reduce((s, k) => s + A.getZ(k), 0) / 3; (x > x0 && x < x1 && z > z0 ? dele : resto).push(...t); }
  const G = new T.BufferGeometry(); for (const k in q.geometry.attributes) G.setAttribute(k, q.geometry.attributes[k]); G.setIndex(dele); q.geometry.setIndex(resto);
  const m = tinta(cor), p = new T.Mesh(G, m); p.name = 'portao'; p.matrixAutoUpdate = false; feitos.push(m); g.add(p);
}

// C: o que muda de um mapa para outro (pasta, sol, lâmpadas, limites, pontos de ronda, piso e eco)
export async function criarPronto(renderer, C) {
  const B = `modelos/${C.nome}/`, g = new T.Group(); let gl, d;
  const tex = async (f, cor, rep = true) => { const t = await (cedo[f] || textura(`${f}.webp`)); t.flipY = false; if (cor) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  // as imagens de nome conhecido descem junto com o modelo, em vez de esperar por ele
  const cedo = {}; for (const f of ['luz', 'moveis-c', 'moveis-n', ...(C.horizonte ? ['desgaste', 'sujeira', 'detrito', 'horizonte-n', 'horizonte-s'] : []), ...(C.panorama ? ['panorama'] : [])]) (cedo[B + f] = textura(`${B}${f}.webp`)).catch(() => { });
  [gl, d] = await Promise.all([carregar(`${B}${C.nome}.glb`), dados(`${B}${C.nome}.json`)]);
  const usa = new Set(gl.scene.children.map(o => o.name)), nomes = [...new Map(Object.entries(d.mat).filter(([k]) => usa.has(k)).map(([, m]) => [m[0], m[3] || m[0]]))], T2 = {}, relevo = {}, [lm, mc, mn] = await Promise.all([tex(B + 'luz', false, false), tex(B + 'moveis-c', true, false), tex(B + 'moveis-n', false, false), ...nomes.map(async ([n, k]) => { T2[n] = await Promise.all([tex(`modelos/casa/t/${n}-c`, true), relevo[k] ??= tex(`modelos/casa/t/${k}-n`)]); })]);
  lm.generateMipmaps = false; lm.minFilter = T.LinearFilter;
  const ter = d.terreno && terreno(d.terreno), gasta = d.desgaste ? await Promise.all([tex(B + 'desgaste', false), tex(B + 'sujeira', false, false), tex(B + 'detrito', true)]) : null; gasta?.forEach(t => { t.anisotropy = t === gasta[2] ? 2 : 1; });
  const u = { uLm: { value: lm }, uTeto: { value: d.teto }, uForca: { value: 1 }, ...(gasta ? { uGa: { value: gasta[0] }, uSu: { value: gasta[1] }, uDe: { value: gasta[2] }, uTj: { value: (() => { const t = T2.tijolo_velho[0].clone(); t.anisotropy = 1; return t; })() }, uAl: { value: alturas(d.terreno, ter.chao, d.terreno.min, d.terreno.passo) }, uSolD: { value: new T.Vector3(...C.sol).normalize() } } : {}) }, v_ = n => gasta ? tipo(n) : -1, feitos = [], mMov = assado(new T.MeshStandardMaterial({ map: mc, normalMap: mn, roughness: 1, alphaTest: .4, side: T.FrontSide }), u, true, v_('moveis')); feitos.push(mMov);
  for (const o of [...gl.scene.children]) {
    const G = o.geometry, mov = o.name.startsWith('moveis'); if (mov) { G.setAttribute('luz', G.attributes.color); G.deleteAttribute('color'); } else { G.setAttribute('uvLuz', G.attributes.uv1); if (gasta) { G.setAttribute('gasto', G.attributes.color); G.deleteAttribute('color'); } }
    const [n, c, r] = d.mat[o.name] || [], m = mov ? mMov : new T.MeshStandardMaterial({ map: T2[n][0], normalMap: T2[n][1], color: new T.Color(...c), roughness: r });
    if (o.name === 'tapete') { m.polygonOffset = true; m.polygonOffsetFactor = -1; } if (!mov) { assado(m, u, false, v_(o.name), C.molhado?.[o.name]); feitos.push(m); }
    const q = new T.Mesh(G, m); q.name = o.name; q.matrixAutoUpdate = false; g.add(q);
    if (C.portao && o.name === 'metal') pintar(g, q, C.portao, k => { const t = m.clone(); t.color.set(...k); return assado(t, u, false, v_(o.name)); }, feitos);
  }
  // só entra na lista de desenho o que dá para ver do trecho onde a câmera está (calculado antes, com raios)
  const lista = d.vis && (() => {
    const B = Uint8Array.from(atob(d.vis.b), k => k.charCodeAt(0)), por = new Map(d.vis.t.map((t, i) => [t, i])), pecas = g.children.filter(o => d.blocos[o.name]).map(o => { const ix = o.geometry.index, todo = ix.array, a = new T.BufferAttribute(new todo.constructor(todo.length), 1); a.usage = T.DynamicDrawUsage; a.array.set(todo); o.geometry.setIndex(a); o.frustumCulled = false; return { o, todo, a, bl: d.blocos[o.name] }; }); let agora = -2;
    return p => {
      const i = Math.floor((p.x - d.vis.min) / d.vis.lado), j = Math.floor((p.z - d.vis.min) / d.vis.lado), t = i + j * d.vis.n, k = por.get(t) ?? -1; if (k === agora || (k < 0 && agora >= 0 && C.dentroVis?.(p))) return; agora = k;
      for (const { o, todo, a, bl } of pecas) { let n = 0; for (const [b, i0, c] of bl) if (k < 0 || B[k * 32 + (b >> 3)] >> (7 - (b & 7)) & 1) { a.array.set(todo.subarray(i0, i0 + c), n); n += c; } o.geometry.setDrawRange(0, n); o.visible = n > 0; if (n) { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; } }
    };
  })();
  // céu do fim da tarde
  const cg = new T.SphereGeometry(C.raioCeu || 100, 24, 16), cp = cg.attributes.position, cc = new Float32Array(cp.count * 3), a = new T.Color(...(C.ceu?.[0] || [1, .86, .70])), b = new T.Color(...(C.ceu?.[1] || [.42, .56, .80])), sol = new T.Vector3(...C.sol).normalize(), v = new T.Vector3();
  for (let i = 0; i < cp.count; i++) { v.fromBufferAttribute(cp, i).normalize(); const k = a.clone().lerp(b, T.MathUtils.smoothstep(v.y, 0, C.ceu ? .5 : .55)), h = Math.pow(Math.max(0, v.dot(sol)), 24) * 3; cc.set([(k.r + h) * CEU, (k.g + h * .8) * CEU, (k.b + h * .5) * CEU], i * 3); if (gasta && v.y < -.05) cc.set([.05, .045, .04], i * 3); }
  cg.setAttribute('color', new T.BufferAttribute(cc, 3)); const mCeu = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, depthWrite: false, fog: false }), ceu = new T.Mesh(cg, mCeu); ceu.renderOrder = -1; if (!C.panorama) g.add(ceu);
  // ou o céu pintado, com o que há em volta do mapa
  const volta = C.panorama ? await tex(B + 'panorama', true, false) : null, pan = volta && panorama(volta, C.raioCeu || 100), mar = volta && C.agua ? agua(volta, C.agua) : null; if (pan) { volta.wrapS = T.RepeatWrapping; volta.generateMipmaps = false; volta.minFilter = T.LinearFilter; g.add(pan); if (mar) g.add(mar); }
  // morros ao fundo: duas faixas pintadas no Blender (norte 130 graus, sul 230), de -8 a 32 graus de altura
  const mHor = [], longe = []; if (C.horizonte) for (const [q, meio, larg] of [['n', 0, 130], ['s', 180, 230]]) {
    const t = await tex(`${B}horizonte-${q}`, true, false), nx = 32, ny = 6, G = new T.PlaneGeometry(1, 1, nx, ny), P = G.attributes.position, R = 150; for (let i = 0; i < P.count; i++) { const l = (meio + P.getX(i) * larg) * Math.PI / 180, h = (12 + P.getY(i) * 40) * Math.PI / 180; P.setXYZ(i, Math.sin(l) * Math.cos(h) * R, Math.sin(h) * R, -Math.cos(l) * Math.cos(h) * R); }
    const m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, color: new T.Color(CEU * .55, CEU * .55, CEU * .55) }), o = new T.Mesh(G, m); G.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = 1 - v; }); o.renderOrder = -1; o.frustumCulled = false; mHor.push(m); longe.push(o); g.add(o);
  }
  // lâmpadas acesas e vidros
  const mL = new T.MeshBasicMaterial({ color: new T.Color(9, 6.2, 3.4) }); for (const [x, y, z, r] of C.lampadas || d.luzes.map(([x, y, z]) => [x, y - .05, z, .055])) { const o = new T.Mesh(new T.SphereGeometry(r, 14, 10), mL); o.position.set(x, y, z); g.add(o); }
  const mC = new T.MeshBasicMaterial({ color: new T.Color(6, 6.4, 7) }); const translucida = C.telhas && telhas(d.clara, C.telhas, await tex('modelos/casa/t/translucida-c', true)); if (translucida) g.add(translucida); for (const [x, z, w, p] of C.telhas ? [] : d.clara || []) { const o = new T.Mesh(new T.PlaneGeometry(w, p).rotateX(Math.PI / 2), mC); o.position.set(x, 4.385, z); g.add(o); }
  const vg = []; for (const [e, f, s0, s1, y0, y1] of d.vidro || []) { const q = new T.PlaneGeometry(s1 - s0, y1 - y0); if (e === 'z') q.rotateY(Math.PI / 2); q.translate(e === 'x' ? (s0 + s1) / 2 : f, (y0 + y1) / 2, e === 'x' ? f : (s0 + s1) / 2); vg.push(q); }
  // miolo escuro nas paredes: tapa as frestas de um pixel entre as faces
  const miolo = d.caixas.filter(q => (q[3] - q[0] < .17 || q[5] - q[2] < .17) && q[4] - q[1] > .3 && /chapa|concreto/.test(q[6])), im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0x0b0a09 }), miolo.length), o3 = new T.Object3D();
  miolo.forEach((q, i) => { o3.position.set((q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2); o3.scale.set(q[3] - q[0] - .03, q[4] - q[1] - (q[1] ? .03 : 0), q[5] - q[2] - .03); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); }); g.add(im);
  const vidro = new T.MeshStandardMaterial({ color: 0x9fb0b0, roughness: .06, transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false }); for (const q of vg) g.add(new T.Mesh(q, vidro));
  // reflexo borrado do interior
  const c = new T.Scene(), some = C.molhado ? g.children.filter(q => /^(cont_|moveis|letreiro|tabuas|ripa)/.test(q.name)) : []; for (const q of some) q.visible = false; c.add(g); const pm = new T.PMREMGenerator(renderer), env = pm.fromScene(c, .03, .1, 120, { position: new T.Vector3(...C.reflexo) }).texture, envFora = C.reflexoFora && pm.fromScene(c, 0, .1, 120, { position: new T.Vector3(...C.reflexoFora) }).texture; pm.dispose(); c.remove(g); for (const q of some) q.visible = true;
  const brilho = { taco: .9, tabua: .8, ladrilho: .9, xadrez: .9, azulejo: .7, granito: 1, armario: .6, madeira: .5, cimento: .35, aco: .4, letreiro: .2, cont_verm: .3, cont_azul: .3, cont_verde: .3, cont_laranja: .3, cont_petro: .3, amarelo: .4 }; for (const q of g.children) if (feitos.includes(q.material)) { if (gasta && v_(q.name) < 2 && !brilho[q.name] && !/ferrugem|zinco|caixilho|metal/.test(q.name)) continue; q.material.envMap = env; q.material.envMapIntensity = q.material === mMov ? .7 : brilho[q.name] || .15; const w = C.molhado?.[q.name]; if (w) { q.material.envMap = w.caixa ? env : envFora; q.material.envMapIntensity = 1; } } vidro.envMap = env; vidro.envMapIntensity = 1.2;
  const niveis = d.piso || [], chao = ter ? ter.chao : d.piso && ((x, z, y) => { for (const [x0, x1, z0, z1, a, b, e] of niveis) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return e === 'x' ? a + (b - a) * (x - x0) / (x1 - x0) : e === 'z' ? a + (b - a) * (z - z0) / (z1 - z0) : a; return y; }), P3 = a => a.map(([x, z]) => new T.Vector3(x, 0, z));
  const s = d.sonda, bytes = t => Uint8Array.from(atob(t), k => k.charCodeAt(0)), t3 = k => { const t = new T.Data3DTexture(s.m ? abre(s, bytes, k) : bytes(s[k]), ...s.n); t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, sA = t3('a'), sB = t3('b');
  return {
    nome: C.nome, g, env, fundo: new T.Color(0x9aa4b0), caixas: d.caixas.map(q => ({ min: q.slice(0, 3), max: q.slice(3, 6), mat: q[6] })), limites: C.limites, ronda: C.ronda || P3(d.ronda), ...(chao ? { chao } : {}), ...(d.lances ? { degrau: escadas(d.lances) } : {}), ...(ter ? { dentro: ter.dentro, paredes: d.paredes, cel: .25 } : {}), bases: d.bases ? P3(d.bases) : C.bases || null, rotas: d.rotas ? Object.fromEntries(Object.entries(d.rotas).map(([k, v]) => [k, P3(v)])) : C.rotas || null, inicio: C.inicio, arranque: C.arranque || null, pitch: C.pitch, tick(t) { if (mar) mar.material.uniforms.t.value = t; }, segue(p) { for (const o of longe) o.position.copy(p); if (ter) ceu.position.copy(p); lista?.(p); }, lugar: C.lugar, piso: C.piso, formacao: C.formacao || null,
    entrar() { sonda.uSondaA.value = sA; sonda.uSondaB.value = sB; if (s.min) { sonda.uSMin.value.set(...s.min); sonda.uSTam.value.set(...s.tam); } else { sonda.uSMin.value.set(C.limites.x0, 0, C.limites.z0); sonda.uSTam.value.set(C.limites.x1 - C.limites.x0, 2.15, C.limites.z1 - C.limites.z0); } sonda.uSTeto.value = d.teto; sonda.uSRel.value = s.rel || 0; },
    clima(v) { const k = v ? .62 : 1; u.uForca.value = sonda.uSonda.value = k; mCeu.color.setScalar(k); pan?.material.color.setScalar(CEU * k); if (mar) mar.material.uniforms.k.value = CEU * k; translucida?.material.color.setRGB(5.2 * k, 4.6 * k, 3.6 * k); mHor.forEach(m => m.color.setScalar(CEU * .55 * k)); mC.color.setRGB(6 * k, 6.4 * k, 7 * k); mL.color.setRGB(9 * k, 6.2 * k, 3.4 * k); return 0; }
  };
}

export const criarCasa = renderer => criarPronto(renderer, {
  nome: 'casa', portao: { caixa: [-2.6, .1, 11.9], cor: [.07, .30, .62] }, sol: [-.62, .60, .95], reflexo: [-1.4, 1.5, 1.6], limites: { x0: -12, x1: 12, z0: -11, z1: 12 }, ronda: RONDA, inicio: INICIO, pitch: -.04,
  lampadas: [[.9, 2.64, -1.8, .07], [-4.9, 2.64, -4.9, .07], [-.75, 2.64, -4, .07], [5.5, 2.64, -4.8, .07], [3.3, 2.64, -5, .06], [3.1, 2.112, .725, .192]],
    lugar(x, z) { return Math.abs(x) > 7 || z < -7 || z > 4 ? 'fora' : z < -2.6 ? (x > 4 ? 'deposito' : x > -2 && x < .5 ? 'banheiro' : 'quarto') : z < -1 ? 'corredor' : x > .5 ? 'cozinha' : 'sala'; },
    piso(x, z) { if (Math.abs(x) < 7 && z > -7 && z < 4) return z < -2.6 ? (x > 4 ? 'cimento' : x > -2 && x < .5 ? 'azulejo' : 'madeira') : z > -1 && x > .5 ? 'azulejo' : 'madeira'; return (x > 7 && x < 8.6 && z > -7) || (z > 4 && (z < 6.6 || (x > -2.1 && x < -.4)) && x > -3.6) || (z > 4 && x > 3.8 && x < 8.6) ? 'cimento' : 'grama'; }
});
