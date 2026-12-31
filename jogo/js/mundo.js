// Mapas: troca, colisão e caminhos. Aqui também nasce o galpão, com uma casa de treino sem teto, como no vídeo de referência.
// Tudo é feito de caixas; cada caixa também é um colisor com um tipo de material.
import * as T from 'three';

export const caixas = [];            // {min:[x,y,z],max:[x,y,z],mat}
export const limites = { x0: -15, x1: 15, z0: -21, z1: 13 };
const plano = () => 0;   // chao(x, z, y): altura do piso; fora de qualquer piso devolve y
export const mapa = { nome: '', ronda: [], inicio: new T.Vector3(), chao: plano };   // o que está em uso; usarMapa troca tudo de uma vez
export function usarMapa(cena, m) { if (mapa.g) cena.remove(mapa.g); caixas.length = 0; caixas.push(...m.caixas); Object.assign(limites, m.limites); livre = null; Object.assign(mapa, { chao: plano, bases: null, rotas: null, paredes: null, dentro: null, degrau: null, cel: .5 }, m); malhaParedes(); for (const p of [...mapa.ronda, mapa.inicio, ...(mapa.bases || []), ...Object.values(mapa.rotas || {}).flat()]) p.y = mapa.chao(p.x, p.z, 0); cena.add(m.g); cena.background = m.fundo; sonda.uSonda.value = 0; m.entrar?.(); }

// Luz de quem se mexe (armas, mãos, soldados, reféns) nos mapas com luz pronta: lida numa grade 3D pela posição.
export const CEU = 2.6;
const vazia = () => { const t = new T.Data3DTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, 1); t.needsUpdate = true; return t; };
export const sonda = { uSondaA: { value: vazia() }, uSondaB: { value: vazia() }, uSMin: { value: new T.Vector3() }, uSTam: { value: new T.Vector3(1, 1, 1) }, uSTeto: { value: 8 }, uSonda: { value: 0 }, uSRel: { value: 0 } };
const comSonda = new WeakSet();
export function luzDoLugar(m) {
  if (!m?.isMeshStandardMaterial || comSonda.has(m)) return m; comSonda.add(m); const antes = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) {
    antes.call(this, s, r); Object.assign(s.uniforms, sonda);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOnde;').replace('#include <project_vertex>', '#include <project_vertex>\nvOnde=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOnde;uniform highp sampler3D uSondaA,uSondaB;uniform vec3 uSMin,uSTam;uniform float uSTeto,uSonda,uSRel;').replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if(uSonda>0.){vec3 pS=((vOnde-uSMin)/uSTam).xzy;if(uSRel>0.)pS.z=(vOnde.y-texture(uSondaA,vec3(pS.xy,.01)).a*uSRel-uSMin.y)/uSTam.y;vec3 sa=texture(uSondaA,pS).rgb,sb=texture(uSondaB,pS).rgb*2.-1.;sa=sa*sa*uSTeto*uSonda;
vec3 nS=inverseTransformDirection(normal,viewMatrix);irradiance+=sa*3.14159*max(.12,1.+dot(sb,nS));iblIrradiance=vec3(0.);radiance*=min(1.6,dot(sa,vec3(.5)));}`);
  };
  m.customProgramCacheKey = () => 'sonda' + antes.toString(); return m;
}
const TETO = 6.2;
const CLARABOIAS = []; for (const x of [-9, 0, 9]) for (const z of [-15, -4, 7]) CLARABOIAS.push([x, z, 2.4, 4]);   // x, z, largura, comprimento

let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
function tela(n, pinta, cor = true) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); pinta(g, n);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (cor) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function manchas(g, n, qtd, r0, r1, a, claro = '255,255,255', escuro = '0,0,0') {
  for (let i = 0; i < qtd; i++) {
    const x = rnd() * n, y = rnd() * n, r = r0 + rnd() * r1, e = rnd() > .5 ? escuro : claro;
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
      if (x + dx + r < 0 || x + dx - r > n || y + dy + r < 0 || y + dy - r > n) continue;
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(${e},${a})`); q.addColorStop(1, `rgba(${e},0)`); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
}
function grao(g, n, f) { const d = g.getImageData(0, 0, n, n); for (let i = 0; i < d.data.length; i += 4) { const k = (rnd() - .5) * f; d.data[i] += k; d.data[i + 1] += k; d.data[i + 2] += k; } g.putImageData(d, 0, 0); }
function risco(g, x, y, l, ang, cor, w) { g.strokeStyle = cor; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(ang) * l * .5 + rnd() * 4, y + Math.sin(ang) * l * .5 + rnd() * 4, x + Math.cos(ang) * l, y + Math.sin(ang) * l); g.stroke(); }

function texturas() {
  // chapa pintada: 3,66 m por lado, emenda vertical a cada 1,22 m
  const s = 7; let chapa, relevo;
  const parede = (g, n, alt) => {
    semente = s; g.fillStyle = alt ? '#808080' : '#d3d0ca'; g.fillRect(0, 0, n, n); if (!alt) manchas(g, n, 70, 60, 260, .045);
    semente = 99; for (let i = 0; i < 3; i++) { const x = (i + .5) * n / 3; g.fillStyle = alt ? '#000' : 'rgba(50,48,45,.8)'; g.fillRect(x, 0, alt ? 4 : 2, n); if (!alt) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 3, 0, 5, n); } for (let y = 20; y < n; y += 118) { g.fillStyle = alt ? '#555' : 'rgba(90,85,80,.4)'; for (const d of [-12, 14]) { g.beginPath(); g.arc(x + d, y, 2.4, 0, 7); g.fill(); } } }
    for (let i = 0; i < 130; i++) { g.fillStyle = alt ? '#4a4a4a' : `rgba(70,64,58,${.12 + rnd() * .35})`; g.beginPath(); g.ellipse(rnd() * n, rnd() * n, 1 + rnd() * 2.6, 1 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 60; i++) risco(g, rnd() * n, rnd() * n, 8 + rnd() * 60, rnd() * 6.3, alt ? 'rgba(60,60,60,.5)' : `rgba(95,88,80,${rnd() * .22})`, .6 + rnd());
    grao(g, n, alt ? 14 : 9);
  };
  chapa = tela(1024, (g, n) => parede(g, n, false)); relevo = tela(1024, (g, n) => parede(g, n, true), false);
  const piso = tela(1024, (g, n) => {
    g.fillStyle = '#7a4a42'; g.fillRect(0, 0, n, n); manchas(g, n, 120, 30, 200, .07, '190,150,135', '30,12,10');
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(225,215,205,${.15 + rnd() * .5})`; g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 2, 1 + rnd() * 2); }
    for (let i = 0; i < 40; i++) risco(g, rnd() * n, rnd() * n, 30 + rnd() * 200, rnd() * 6.3, `rgba(${rnd() > .5 ? '220,205,195' : '25,10,10'},${rnd() * .16})`, 1 + rnd() * 2);
    g.fillStyle = 'rgba(25,12,10,.75)'; g.fillRect(0, 0, 3, n); g.fillRect(0, 0, n, 3); grao(g, n, 10);
  });
  const brilho = tela(512, (g, n) => { g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, n, n); manchas(g, n, 90, 20, 110, .16); grao(g, n, 26); }, false);
  const ondulada = tela(256, (g, n) => { for (let x = 0; x < n; x++) { const k = 128 + Math.sin(x / n * Math.PI * 16) * 34; g.fillStyle = `rgb(${k},${k},${k - 3})`; g.fillRect(x, 0, 1, n); } manchas(g, n, 14, 20, 90, .12); grao(g, n, 10); });
  const madeira = tela(512, (g, n) => { g.fillStyle = '#b98650'; g.fillRect(0, 0, n, n); for (let i = 0; i < 240; i++) risco(g, 0, rnd() * n, n, (rnd() - .5) * .04, `rgba(${rnd() > .5 ? '80,45,20' : '225,180,125'},${rnd() * .2})`, 1 + rnd() * 3); grao(g, n, 12); });
  const papelao = tela(256, (g, n) => { g.fillStyle = '#c19763'; g.fillRect(0, 0, n, n); manchas(g, n, 20, 15, 60, .08); grao(g, n, 12); });
  const liso = tela(256, (g, n) => { g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, n, n); manchas(g, n, 40, 8, 60, .1); for (let i = 0; i < 30; i++) risco(g, rnd() * n, rnd() * n, 5 + rnd() * 40, rnd() * 6, `rgba(60,55,50,${rnd() * .35})`, 1); grao(g, n, 10); });
  return { chapa, relevo, piso, brilho, ondulada, madeira, papelao, liso };
}

// Luz indireta: guardada em cada vértice e somada como luz própria do material.
export const clima = { uLuz: { value: new T.Vector3(1, 1, 1) }, uSujo: { value: 0 } };
function comLuz(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, clima);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 luz;varying vec3 vLuz;varying vec3 vMundo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLuz=luz;vMundo=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLuz,vMundo;uniform vec3 uLuz;uniform float uSujo;
float hs(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08;}`).replace('#include <map_fragment>',`#include <map_fragment>
if(uSujo>0.){float a=fbm(vMundo*vec3(1.3,.8,1.3)),b=fbm(vMundo*2.6+19.),esc=fbm(vMundo*vec3(7.,.55,7.));
float alto=step(.02,vMundo.y),fino=ns(vMundo*24.)*.07+ns(vMundo*55.)*.035;
float q=b*.55+a*.45+fino+.1*smoothstep(1.9,2.6,vMundo.y)+.09*(1.-smoothstep(0.,.5,vMundo.y));
float desc=smoothstep(.672,.684,q)*alto,bei=(smoothstep(.655,.67,q)-smoothstep(.672,.684,q))*alto;
diffuseColor.rgb*=mix(1.,.42+a*.75,uSujo);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.6,.53,.46),desc*uSujo);diffuseColor.rgb*=1.+bei*.22*uSujo;
diffuseColor.rgb*=mix(1.,smoothstep(.12,.62,esc)*.5+.5,uSujo);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.04,1.,.93),.45*uSujo);
diffuseColor.rgb*=1.-uSujo*.45*exp(-vMundo.y*3.5)*step(.02,vMundo.y);}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vLuz*uLuz;');
  }; m.customProgramCacheKey = () => 'luz'; return m;
}

export function criarMundo(renderer) {
  const cena = new T.Group(); caixas.length = 0;
  const X = texturas(), lum = [], M = (o, tipo, esc = 1) => { const m = comLuz(new T.MeshStandardMaterial(o)); m.userData = { tipo, esc }; return m; };
  const m = {
    parede: M({ map: X.chapa, bumpMap: X.relevo, bumpScale: 1.2, roughness: .82 }, 'chapa', 3.66),
    piso: M({ map: X.piso, color: 0xa89a96, roughnessMap: X.brilho, roughness: .8 }, 'concreto', 4),
    metal: M({ map: X.ondulada, color: 0xa9a8a4, roughness: .75 }, 'metal', 1.6),
    trelica: M({ color: 0xd2d0cb, roughness: .7 }, 'metal'),
    madeira: M({ map: X.madeira, roughness: .7 }, 'madeira', 1.4), laranja: M({ map: X.madeira, color: 0xf0a060, roughness: .65 }, 'madeira', 1.4),
    papelao: M({ map: X.papelao, roughness: .95 }, 'madeira', 1), vermelho: M({ map: X.liso, color: 0xd01818, roughness: .6 }, 'espuma', 1.2),
    cinza: M({ map: X.liso, color: 0x6d767c, roughness: .5 }, 'metal', 1), azul: M({ map: X.liso, color: 0x2a55a8, roughness: .5 }, 'metal', 1), aco: M({ map: X.liso, color: 0xcf6a22, roughness: .55 }, 'metal', 1), preto: M({ map: X.liso, color: 0x2a2a2c, roughness: .6 }, 'metal', 1)
  };
  function caixa(x, y, z, w, h, d, mt, { colide = true, passo = .42, giro = 0 } = {}) {
    const g = new T.BoxGeometry(w, h, d, Math.max(1, Math.ceil(w / passo)), Math.max(1, Math.ceil(h / passo)), Math.max(1, Math.ceil(d / passo)));
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, e = mt.userData.esc;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i) + x, b = p.getY(i) + y, c = p.getZ(i) + z; Math.abs(n.getX(i)) > .5 ? uv.setXY(i, c / e, b / e) : Math.abs(n.getY(i)) > .5 ? uv.setXY(i, a / e, c / e) : uv.setXY(i, a / e, b / e); }
    const o = new T.Mesh(g, mt); o.position.set(x, y, z); o.rotation.y = giro; o.receiveShadow = true; o.castShadow = y < 4; cena.add(o); lum.push(o);
    if (colide) caixas.push({ min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2], mat: mt.userData.tipo }); return o;
  }
  // parede reta com portas [inicio, fim]; a verga fica por cima
  function parede(eixo, fixo, a, b, portas = [], H = 2.6, e = .16, mt = m.parede) {
    const peca = (s, t, y0, y1) => { if (t - s < .01) return; const c = (s + t) / 2, y = (y0 + y1) / 2; eixo === 'x' ? caixa(c, y, fixo, t - s, y1 - y0, e, mt) : caixa(fixo, y, c, e, y1 - y0, t - s, mt); };
    let s = a; for (const [i, f] of portas) { peca(s, i, 0, H); peca(i, f, 2.12, H); s = f; } peca(s, b, 0, H);
  }
  caixa(0, -.1, -4, 32, .2, 36, m.piso, { passo: .55 });
  // galpão
  parede('x', 13, -15, 15, [], TETO, .2, m.metal); parede('x', -21, -15, 15, [], TETO, .2, m.metal); parede('z', -15, -21, 13, [], TETO, .2, m.metal); parede('z', 15, -21, 13, [], TETO, .2, m.metal);
  caixa(0, TETO + .1, -4, 30, .1, 34, m.metal, { passo: 1.1 });
  // casa de treino: corredor à esquerda e cinco cômodos
  parede('x', 6, -9, 9, [[-8.35, -7.15], [5, 6.2]]); parede('x', -16, -9, 9, [[-1, .2], [6, 7.2]]);
  parede('z', -9, -16, 6, [[-13, -11.8]]); parede('z', 9, -16, 6, [[-4, -2.8]]);
  parede('z', -6.5, -9, 6, [[-6.2, -5], [1, 2.2]]); parede('x', -9, -9, 9, [[-8.4, -7.2], [-2, -.8], [4, 5.2]]);
  parede('z', 1.5, -9, 6, [[-7.5, -6.3], [3, 4.2]]); parede('x', -1.5, -6.5, 1.5, [[-3, -1.8]]); parede('x', -2, 1.5, 9, [[6, 7.2]]);
  parede('z', 2, -16, -9, [[-13, -11.8]]);
  // forro só em parte da casa, para alternar claro e escuro
  caixa(5.25, 2.66, -5.5, 7.5, .1, 7, m.parede); caixa(-3.5, 2.66, -12.5, 11, .1, 7, m.parede); caixa(-7.75, 2.66, -3.4, 2.5, .1, 3.2, m.parede);
  // vigas do teto
  const barras = [], barra = (a, b, r) => barras.push([a, b, r]);
  for (let z = -20; z <= 12; z += 3.2) {
    for (const y of [5.25, 5.95]) barra([-15, y, z], [15, y, z], .045);
    for (let x = -15; x < 15; x += 1.2) { barra([x, 5.25, z], [x + .6, 5.95, z], .02); barra([x + .6, 5.95, z], [x + 1.2, 5.25, z], .02); }
  }
  for (let x = -14; x <= 14; x += 2) barra([x, 6.05, -21], [x, 6.05, 13], .035);
  const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xd2d0cb, roughness: .7, emissive: 0xd2d0cb, emissiveIntensity: .2 }), barras.length), o3 = new T.Object3D();
  barras.forEach(([a, b, r], i) => { const A = new T.Vector3(...a), B = new T.Vector3(...b); o3.position.copy(A).lerp(B, .5); o3.scale.set(r * 2, r * 2, A.distanceTo(B)); o3.lookAt(B); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); }); cena.add(im);
  caixa(-13.6, 4.6, -4, .8, .7, 33, m.trelica, { passo: 1.2 }); caixa(4, 4.7, -20, 20, .6, .7, m.trelica, { passo: 1.2 });
  // claraboias e luminárias
  const claro = new T.MeshBasicMaterial({ color: new T.Color(7.5, 7.8, 8.2) });
  for (const [x, z, w, d] of CLARABOIAS) { const q = new T.Mesh(new T.PlaneGeometry(w, d), claro); q.rotation.x = Math.PI / 2; q.position.set(x, TETO + .03, z); cena.add(q); for (const k of [-.33, 0, .33]) barraClara(x + k * w, z, d); }
  function barraClara(x, z, d) { const q = new T.Mesh(new T.BoxGeometry(.05, .04, d), new T.MeshBasicMaterial({ color: 0xb0b0ac })); q.position.set(x, TETO, z); cena.add(q); }
  // objetos
  const mesa = (x, z, w, d, mt = m.laranja) => { caixa(x, .74, z, w, .05, d, mt); for (const i of [-1, 1]) for (const j of [-1, 1]) caixa(x + i * (w / 2 - .05), .36, z + j * (d / 2 - .05), .05, .72, .05, mt, { colide: false }); caixas.push({ min: [x - w / 2, .3, z - d / 2], max: [x + w / 2, .72, z + d / 2], mat: 'vazado' }); };
  const arquivo = (x, z, giro = 0) => { caixa(x, .66, z, .48, 1.32, .6, m.cinza); for (let i = 0; i < 4; i++) { caixa(x, .18 + i * .32, z + .305, .42, .28, .012, m.cinza, { colide: false }); caixa(x, .22 + i * .32, z + .32, .12, .02, .02, m.preto, { colide: false }); } };
  const tambor = (x, z, mt) => { const g = new T.CylinderGeometry(.29, .29, .88, 24, 4), o = new T.Mesh(g, mt); o.position.set(x, .44, z); o.castShadow = o.receiveShadow = true; cena.add(o); lum.push(o); caixas.push({ min: [x - .27, 0, z - .27], max: [x + .27, .88, z + .27], mat: 'metal' }); };
  const forma = new T.Shape(); [[-.23, 0], [.23, 0], [.23, .42], [.15, .56], [.08, .56], [.08, .76], [-.08, .76], [-.08, .56], [-.15, .56], [-.23, .42]].forEach(([x, y], i) => i ? forma.lineTo(x, y) : forma.moveTo(x, y));
  const alvo = (x, y, z, giro) => { const g = new T.ExtrudeGeometry(forma, { depth: .008, bevelEnabled: false }), o = new T.Mesh(g, m.papelao); o.position.set(x, y, z); o.rotation.y = giro; o.castShadow = true; cena.add(o); lum.push(o); const s = Math.abs(Math.sin(giro)) > .5; caixas.push({ min: [x - (s ? .02 : .2), y, z - (s ? .2 : .02)], max: [x + (s ? .02 : .2), y + .74, z + (s ? .2 : .02)], mat: 'papelao' }); };
  caixa(-6.68, .95, -2.6, .1, 1.9, 1, m.vermelho);                                  // tatame encostado no corredor
  caixa(-5.6, .5, 5.45, 1.2, 1, .5, m.laranja);
  mesa(-1, 5.2, 1.4, .7); alvo(-1, .77, 5.3, Math.PI); arquivo(.95, -.9); alvo(.95, 1.33, -.95, 0);
  mesa(-5.6, -8.3, .8, .8); alvo(-5.6, .77, -8.4, 0); mesa(-1.4, -4.6, 1.8, .9, m.madeira); arquivo(8.55, -8.4); alvo(8.55, 1.33, -8.4, 0);
  mesa(5, 1.6, 1.6, .8); alvo(5.2, .77, 1.5, 0); caixa(8.1, .5, 5.2, 1, 1, 1, m.madeira); caixa(8.2, 1.3, 5.3, .6, .6, .6, m.madeira);
  arquivo(-3, -15.4); arquivo(-3.5, -15.4); alvo(-3.2, 1.33, -15.4, 0); mesa(5, -12.6, 1.5, .8, m.madeira); alvo(8, .9, -15.6, 0); caixa(8, .45, -15.5, .6, .9, .5, m.laranja);
  for (const [x, z, c] of [[-12.4, 9.5, m.azul], [-13.1, 9.1, m.azul], [-12.9, 9.9, m.aco], [12.6, -9, m.azul], [13.2, -9.4, m.aco], [12, -18.6, m.azul], [-7.9, -14.9, m.azul], [3.2, -8.3, m.aco]]) tambor(x, z, c);
  // estantes de carga nos lados do galpão
  for (const [x, z] of [[13.6, 3], [-13.6, -12]]) { for (const dz of [-1.5, 0, 1.5]) for (const dx of [-.45, .45]) caixa(x + dx, 2, z + dz, .08, 4, .08, m.azul, { colide: false }); for (const y of [.5, 1.8, 3.1]) caixa(x, y, z, 1, .1, 3.2, m.aco, { colide: false }); for (const [dz, y, s] of [[-.8, .95, .8], [.6, .9, .7], [-.4, 2.2, .7], [.9, 2.25, .8], [0, 3.5, .7]]) caixa(x, y, z + dz, .8, s, s * 1.2, m.madeira, { colide: false }); caixas.push({ min: [x - .5, 0, z - 1.6], max: [x + .5, 4, z + 1.6], mat: 'madeira' }); }

  assar(lum);
  // reflexo borrado das claraboias no piso, nas armas e no soldado
  const fundo = new T.Color(0x8d8b87), prova = new T.Scene(); prova.background = fundo; prova.add(cena);
  const pm = new T.PMREMGenerator(renderer), env = pm.fromScene(prova, .02, .1, 60, { position: new T.Vector3(-4, 1.7, 2) }).texture; pm.dispose();
  m.piso.envMap = env; m.piso.envMapIntensity = .55; for (const k of ['cinza', 'azul', 'aco', 'preto']) { m[k].envMap = env; m[k].envMapIntensity = .4; }
  const sol = new T.DirectionalLight(0xf6f8ff, .75); sol.position.set(3, 18, 1); sol.target.position.set(0, 0, -4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -17, right: 17, top: 19, bottom: -19, near: 13, far: 20 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02; sol.shadow.radius = 5; cena.add(sol, sol.target);
  // lâmpadas quentes nos cômodos cobertos
  const lamp = [[5.2, -5.6], [-3.6, -12.4], [-7.8, -12.6]].map(([x, z], i) => { const l = new T.PointLight(0xffb466, 0, 9, 1.5); l.position.set(x, 2.25, z); cena.add(l); const b = new T.Mesh(new T.SphereGeometry(.07, 14, 10), new T.MeshBasicMaterial({ color: 0x000000 })); b.position.set(x, 2.42, z); cena.add(b); return { l, b, i }; });
  let forca = 1;
  return {
    nome: 'galpao', piso: () => 'cimento', lugar: () => 'galpao', g: cena, fundo, caixas: [...caixas], limites: { x0: -15, x1: 15, z0: -21, z1: 13 }, inicio: new T.Vector3(-7.75, 0, 9), pitch: -.03,
    ronda: [[-3, 3.5], [-3.5, -5.5], [5, -5.5], [7, 3.5], [-4, -13], [5.5, -11], [-7.8, -4], [0, -18.5], [-7.8, -11]].map(([x, z]) => new T.Vector3(x, 0, z)),
    env, tick(t) { for (const { l, i } of lamp) l.intensity = forca * (i === 1 && Math.sin(t * 23) * Math.sin(t * 7.1) > .6 ? 1.5 : 7); },
    clima(v) { forca = v ? 1 : .35; clima.uSujo.value = v; clima.uLuz.value.setScalar(v ? .3 : .62); sol.intensity = v ? .22 : .5; m.piso.envMapIntensity = v ? .1 : .5; for (const k of ['cinza', 'azul', 'aco', 'preto']) m[k].envMapIntensity = v ? .1 : .4; lamp.forEach(({ b }) => b.material.color.setRGB(9 * forca, 6 * forca, 3 * forca)); return v ? .32 : .6; }
  };
}

// Luz do céu pelas claraboias + rebatida nas paredes, por vértice
function assar(objs) {
  const N = caixas.length, B = new Float32Array(N * 6); caixas.forEach((c, i) => B.set([...c.min, ...c.max], i * 6));
  const bate = (ox, oy, oz, dx, dy, dz, max) => {           // distância até a caixa mais próxima ou -1
    let r = max; const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    for (let k = 0; k < N * 6; k += 6) {
      let a = (B[k] - ox) * ix, b = (B[k + 3] - ox) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a; if (t1 < 0 || t0 > r) continue;
      a = (B[k + 1] - oy) * iy; b = (B[k + 4] - oy) * iy; if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; } if (t0 > t1) continue;
      a = (B[k + 2] - oz) * iz; b = (B[k + 5] - oz) * iz; if (a < b) { if (a > t0) t0 = a; if (b < t1) t1 = b; } else { if (b > t0) t0 = b; if (a < t1) t1 = a; }
      if (t0 <= t1 && t1 > 0) r = t0 > 0 ? t0 : 0;
    } return r < max ? r : -1;
  };
  const dirs = []; for (let i = 0; i < 20; i++) { const u = (i + .5) / 20, a = i * 2.39996; dirs.push([Math.sqrt(u) * Math.cos(a), Math.sqrt(1 - u), Math.sqrt(u) * Math.sin(a)]); }
  const focos = []; for (const [x, z, w, d] of CLARABOIAS) for (const k of [-.3, 0, .3]) focos.push([x + k * w * .8, TETO - .05, z + k * d]);
  const p = new T.Vector3(), n = new T.Vector3(), t = new T.Vector3(), b = new T.Vector3();
  for (const o of objs) {
    o.updateMatrixWorld(); const P = o.geometry.attributes.position, Q = o.geometry.attributes.normal, L = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(Q, i).transformDirection(o.matrixWorld); p.addScaledVector(n, .03);
      let s = 0; for (const f of focos) { const x = f[0] - p.x, y = f[1] - p.y, z = f[2] - p.z, d2 = x * x + y * y + z * z, d = Math.sqrt(d2), c = (n.x * x + n.y * y + n.z * z) / d; if (c <= 0 || y <= 0 || d > 15) continue; if (bate(p.x, p.y, p.z, x / d, y / d, z / d, d) < 0) s += c * (y / d) * 3.3 / (d2 + 2); }
      t.set(Math.abs(n.y) > .9 ? 1 : 0, Math.abs(n.y) > .9 ? 0 : 1, 0); b.crossVectors(n, t).normalize(); t.crossVectors(b, n);
      let amb = 0; for (const [u, v, w] of dirs) { const x = t.x * u + n.x * v + b.x * w, y = t.y * u + n.y * v + b.y * w, z = t.z * u + n.z * v + b.z * w, h = bate(p.x, p.y, p.z, x, y, z, 7); amb += h < 0 ? 1 : .25 + .55 * Math.min(1, h / 2.6); }
      amb = amb / 20 * .3; const chao = Math.max(0, -n.y) * .05 + (1 - Math.abs(n.y)) * Math.max(0, 1 - p.y / 1.4) * .025;
      L[i * 3] = s + amb + chao * 1.2; L[i * 3 + 1] = s * 1.005 + amb * .985 + chao * .85; L[i * 3 + 2] = s * 1.03 + amb * .96 + chao * .75;
    }
    o.geometry.setAttribute('luz', new T.BufferAttribute(L, 3));
  }
}

// raio contra as caixas; devolve {t, n, mat} ou null
// Paredes em qualquer ângulo: [x0, z0, x1, z1, base, topo, material], com o lado livre em n = (-tz, tx). Uma malha de 2 m diz quais testar.
const PM = 2; let pw = [], pc = new Map(); const chaveP = (i, j) => i * 4096 + j;
function malhaParedes() {
  pw = []; pc = new Map(); for (const [x0, z0, x1, z1, y0, y1, mat] of mapa.paredes || []) {
    const l = Math.hypot(x1 - x0, z1 - z0); if (l < .01) continue; const w = { x: x0, z: z0, tx: (x1 - x0) / l, tz: (z1 - z0) / l, l, y0, y1, mat }; pw.push(w);
    const v = new Set(); for (let s = 0; s <= l + .5; s += .5) { const q = Math.min(s, l), a = Math.floor((x0 + w.tx * q) / PM) + 2048, b = Math.floor((z0 + w.tz * q) / PM) + 2048; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) v.add(chaveP(a + i, b + j)); }
    for (const k of v) pc.has(k) ? pc.get(k).push(w) : pc.set(k, [w]);
  }
}
function raioParede(O, D, max) {
  const h = Math.hypot(D[0], D[2]); if (h < 1e-6) return null; let melhor = null, tm = max, visto = -1;
  for (let t = 0; t <= tm + PM; t += PM * .9 / h) {                       // cada célula guarda também as paredes das vizinhas
    const k = chaveP(Math.floor((O[0] + D[0] * t) / PM) + 2048, Math.floor((O[2] + D[2] * t) / PM) + 2048); if (k === visto) continue; visto = k;
    for (const w of pc.get(k) || []) {
      const den = -D[0] * w.tz + D[2] * w.tx; if (Math.abs(den) < 1e-7) continue; const px = w.x - O[0], pz = w.z - O[2], q = (-px * w.tz + pz * w.tx) / den; if (q < 0 || q >= tm) continue;
      const s = (O[0] + D[0] * q - w.x) * w.tx + (O[2] + D[2] * q - w.z) * w.tz, y = O[1] + D[1] * q; if (s < -.005 || s > w.l + .005 || y < w.y0 || y > w.y1) continue;
      tm = q; const f = den > 0 ? -1 : 1; melhor = { t: q, n: new T.Vector3(-w.tz * f, 0, w.tx * f), mat: w.mat };
    }
  }
  return melhor;
}
// chão em desnível: anda pelo raio e refina onde ele passa para baixo do piso
function raioChao(O, D, max) {
  const f = t => { const x = O[0] + D[0] * t, z = O[2] + D[2] * t; return mapa.dentro(x, z) ? O[1] + D[1] * t - mapa.chao(x, z, -99) : 1; };
  const passo = Math.abs(D[1]) > .5 ? .15 : .3; let a = 0; if (max > 60) max = 60;
  for (let t = passo; ; t += passo) { const b = Math.min(t, max); if (f(b) < 0) { let u = a, v = b; for (let i = 0; i < 7; i++) { const m = (u + v) / 2; f(m) < 0 ? v = m : u = m; } const x = O[0] + D[0] * u, z = O[2] + D[2] * u, e = .2, h = mapa.chao(x, z, 0); return { t: u, n: new T.Vector3(h - mapa.chao(x + e, z, h), e, h - mapa.chao(x, z + e, h)).normalize(), mat: 'chao' }; } a = b; if (b >= max) return null; }
}
// só empurra quem está do lado livre da parede: numa quina em ponta, a parede do outro lado da casa também fica perto, e não pode puxar o corpo para lá
function empurraParedes(p, r, y) {
  for (const w of pc.get(chaveP(Math.floor(p.x / PM) + 2048, Math.floor(p.z / PM) + 2048)) || []) {
    if (w.y0 > y + 1.7) continue; const dx = p.x - w.x, dz = p.z - w.z, s = dx * w.tx + dz * w.tz;
    if (s >= 0 && s <= w.l) { const d = -dx * w.tz + dz * w.tx; if (d < r && (d > -.12 || (d > -.6 && !mapa.dentro(p.x, p.z)))) { p.x -= w.tz * (r - d); p.z += w.tx * (r - d); } }
    else { const q = s < 0 ? 0 : w.l, ex = dx - w.tx * q, ez = dz - w.tz * q, d = Math.hypot(ex, ez); if (d < r && d > 1e-5) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); } }
  }
}
export function raio(o, d, max = 100) {
  let melhor = null, tm = max; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z];
  for (const c of caixas) {
    if (c.mat === 'vazado') continue;
    let a = 0, b = tm, eixo = -1;
    for (let i = 0; i < 3 && a <= b; i++) {
      if (Math.abs(D[i]) < 1e-9) { if (O[i] < c.min[i] || O[i] > c.max[i]) b = -1; continue; }
      let p = (c.min[i] - O[i]) / D[i], q = (c.max[i] - O[i]) / D[i]; if (p > q) [p, q] = [q, p];
      if (p > a) { a = p; eixo = i; } b = Math.min(b, q);
    }
    if (a <= b && eixo >= 0 && a < tm) { tm = a; const n = new T.Vector3(); n.setComponent(eixo, -Math.sign(D[eixo])); melhor = { t: a, n, mat: c.mat }; }
  }
  if (mapa.paredes) { const m = raioParede(O, D, tm); if (m) { tm = m.t; melhor = m; } const c = raioChao(O, D, tm); if (c) melhor = c; }
  return melhor;
}
export function visivel(a, b) { const d = b.clone().sub(a), l = d.length(); return !raio(a, d.divideScalar(l), l); }
// bolas de fumaça no ar { p, r, a }: a bala passa, o olhar não. Soma quanto de cada uma a linha atravessa
export const nuvens = [];
export function enfumacado(a, b) {
  if (!nuvens.length) return false; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1; let s = 0;
  for (const n of nuvens) { const x = n.p.x - a.x, y = n.p.y - a.y, z = n.p.z - a.z, t = (x * dx + y * dy + z * dz) / l, r = n.r * .85, h = r * r - (x * x + y * y + z * z - t * t); if (h <= 0) continue; const m = Math.sqrt(h), c = Math.min(l, t + m) - Math.max(0, t - m); if (c > 0 && (s += c / (2 * r) * n.a) > 1.5) return true; }
  return false;
}
// ver alguém: sem parede e sem fumaça no caminho
export const enxerga = (a, b) => !enfumacado(a, b) && visivel(a, b);

// empurra um círculo (jogador ou inimigo) para fora das caixas
// 'ant' = onde ele estava: se o empurrão levar mais longe do que o passo dado (fresta entre um caixote e a parede), ele só para, em vez de pular
export function colidir(p, r, ant) {
  const passo = ant ? Math.hypot(p.x - ant.x, p.z - ant.z) : 0; empurra(p, r);
  if (ant && Math.hypot(p.x - ant.x, p.z - ant.z) > passo + .015) { const a = ant.clone(); empurra(a, r); if (Math.hypot(a.x - ant.x, a.z - ant.z) < .03) p.copy(a); }
}
function empurra(p, r) {
  const y = p.y = mapa.chao(p.x, p.z, p.y);
  for (let k = 0; k < 3; k++) { if (mapa.paredes) empurraParedes(p, r, y); for (const c of caixas) {
    if (c.mat === 'chao' || c.max[1] < y + .3 || c.min[1] > y + 1.7) continue;
    const x = T.MathUtils.clamp(p.x, c.min[0], c.max[0]), z = T.MathUtils.clamp(p.z, c.min[2], c.max[2]), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-5) { p.x = x + dx / d * r; p.z = z + dz / d * r; }
    else { const s = [[p.x - c.min[0], -1, 0], [c.max[0] - p.x, 1, 0], [p.z - c.min[2], 0, -1], [c.max[2] - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += s[1] * (s[0] + r); p.z += s[2] * (s[0] + r); }
  } }
  p.y = mapa.chao(p.x, p.z, y);
}

// caminho em grade (busca em largura) para o inimigo contornar paredes
let CEL = .5, livre = null, alto, W, H;
function grade() {
  CEL = mapa.cel;
  W = Math.ceil((limites.x1 - limites.x0) / CEL); H = Math.ceil((limites.z1 - limites.z0) / CEL); const FOL = mapa.paredes ? .33 : .42; livre = new Uint8Array(W * H).fill(1); alto = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = limites.x0 + (i + .5) * CEL, z = limites.z0 + (j + .5) * CEL, y = alto[j * W + i] = mapa.chao(x, z, -99);
    if (y < -50 || (mapa.dentro && (!mapa.dentro(x, z) || pertoParede(x, z, .31, y))) || caixas.some(c => c.mat !== 'chao' && c.max[1] > y + .3 && c.min[1] < y + 1.7 && x > c.min[0] - FOL && x < c.max[0] + FOL && z > c.min[2] - FOL && z < c.max[2] + FOL)) livre[j * W + i] = 0;
  }
}
function pertoParede(x, z, r, y) { for (const w of pc.get(chaveP(Math.floor(x / PM) + 2048, Math.floor(z / PM) + 2048)) || []) { if (w.y0 > y + 1.7) continue; const dx = x - w.x, dz = z - w.z, s = Math.max(0, Math.min(w.l, dx * w.tx + dz * w.tz)); if (Math.hypot(dx - w.tx * s, dz - w.tz * s) < r) return true; } return false; }
function celula(p) {
  const I = Math.floor((p.x - limites.x0) / CEL), J = Math.floor((p.z - limites.z0) / CEL); const v = Math.round(1.5 / CEL); let m = -1, md = 1e9;
  for (let j = J - v; j <= J + v; j++) for (let i = I - v; i <= I + v; i++) if (i >= 0 && j >= 0 && i < W && j < H && livre[j * W + i]) { const d = (i - I) ** 2 + (j - J) ** 2 + Math.abs(alto[j * W + i] - p.y) * 20; if (d < md) { md = d; m = j * W + i; } }
  return m;
}
// (x, z) é piso onde cabe alguém, perto da altura y? devolve o ponto no chão
export function pisavel(x, y, z) { if (!livre) grade(); const i = Math.floor((x - limites.x0) / CEL), k = Math.floor((z - limites.z0) / CEL), n = k * W + i; return i >= 0 && k >= 0 && i < W && k < H && livre[n] && Math.abs(alto[n] - y) < 2.5 ? new T.Vector3(x, alto[n], z) : null; }
// lugar perto de 'p' escondido de 'olho', com um vizinho de onde dá para ver o alvo: é ali que o soldado se protege e de onde espia
export function abrigo(p, olho, ocupados = [], max = 0) {
  if (!livre) grade(); const pulo = Math.round(.5 / CEL); max ||= 90 * pulo * pulo; const s = celula(p); if (s < 0) return null; const V = (c, h) => new T.Vector3(limites.x0 + (c % W + .5) * CEL, alto[c] + h, limites.z0 + ((c / W | 0) + .5) * CEL), ve = new Map(), alvo = (c, h) => { const k = c * 2 + (h > 1.2); if (!ve.has(k)) ve.set(k, visivel(olho, V(c, h))); return ve.get(k); };
  const dist = new Map([[s, 0]]), fila = [s];
  for (let q = 0; q < fila.length && q < max; q++) {
    const c = fila[q], i = c % W, j = c / W | 0, viz = []; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, n = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || !livre[n] || Math.abs(alto[n] - alto[c]) > .5) continue; if (pulo === 1) viz.push(n); else { const m = (j + b * pulo) * W + i + a * pulo; if (livre[m] && livre[n + (m - n >> 1)]) viz.push(m); } if (!dist.has(n)) { dist.set(n, dist.get(c) + 1); fila.push(n); } }
    const e = V(c, 0), d = Math.hypot(e.x - olho.x, e.z - olho.z); if (d < 4 || ocupados.some(o => o.distanceToSquared(e) < 1.4)) continue;
    if (!alvo(c, 1.5)) { const n = viz.find(n => alvo(n, 1.5)); if (n !== undefined) return { esconde: e, espia: V(n, 0), baixo: false }; }
    else if (!alvo(c, 1)) return { esconde: e, espia: e.clone(), baixo: true };       // mureta ou caixote: abaixa e levanta no mesmo lugar
  }
  return null;
}
// 'evita' = { p, r }: trata aquele trecho como fechado, para dar a volta por outro caminho
export function caminho(de, ate, evita) {
  if (!livre) grade();
  const s = celula(ate), f = celula(de); if (s < 0 || f < 0) return [];
  const ant = new Int32Array(W * H).fill(-1), fila = [s]; ant[s] = s;   // de trás para frente
  const fora = evita ? n => { const x = limites.x0 + (n % W + .5) * CEL - evita.p.x, z = limites.z0 + ((n / W | 0) + .5) * CEL - evita.p.z; return n !== f && x * x + z * z < evita.r * evita.r; } : null;
  for (let q = 0; q < fila.length && ant[f] < 0; q++) {
    const c = fila[q], i = c % W, j = c / W | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = i + a, y = j + b, n = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || !livre[n] || ant[n] >= 0 || Math.abs(alto[n] - alto[c]) > .5 || fora?.(n)) continue;
      if (a && b && !(livre[j * W + x] && livre[y * W + i])) continue;
      ant[n] = c; fila.push(n);
    }
  }
  if (ant[f] < 0) return [];
  const r = []; for (let c = f; c !== s;) { c = ant[c]; r.push(new T.Vector3(limites.x0 + (c % W + .5) * CEL, alto[c], limites.z0 + ((c / W | 0) + .5) * CEL)); }
  if (CEL < .5) for (let v = 0; v < 2; v++) for (let i = 1; i < r.length - 1; i++) { r[i].x = (r[i - 1].x + r[i].x + r[i + 1].x) / 3; r[i].z = (r[i - 1].z + r[i].z + r[i + 1].z) / 3; }   // amacia o ziguezague da malha fina
  return r;
}
