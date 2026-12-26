// Carrega a loja feita no Blender, aplica a luz gravada e cuida de reflexos, chuva e vidro.
import * as T from '../vendor/three.js'; import * as PN from './pano.js';
const LUZ = 6 * Math.PI;            // alcance dos lightmaps (ver blender/loja.py)
export const mundo = { cena: new T.Scene(), portas: [], tempo: { value: 0 }, probes: {}, mats: {}, tex: {} };
const { cena, tempo, mats, tex } = mundo;
export const luz = { ceu: { value: new T.Vector3(1, 1, 1) }, lamp: { value: 1 }, noite: { value: 0 }, some: { value: new Array(11).fill(0) }, cesto: { value: new T.Vector3() } }; // terraco: ceu, lampadas, hora e roupas recolhidas
const uRefl = { value: null }, uRes = { value: new T.Vector2() }, uForca = { value: 0 };

export async function textura(nome, max, cor, repetir) {
  const im = new Image(); im.src = `assets/${nome}.webp`; await im.decode();
  let f = im; if (im.width > max) { f = document.createElement('canvas'); f.width = f.height = max; f.getContext('2d').drawImage(im, 0, 0, max, max); }
  const t = new T.Texture(f); t.flipY = false; t.colorSpace = cor ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = max > 1024 ? 8 : 2;
  if (repetir) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / repetir, 1 / repetir); }
  t.needsUpdate = true; return t;
}
export async function bruto(url, prog) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); if (!r.body) return r.arrayBuffer();
  const partes = [], leitor = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await leitor.read(); if (done) break; partes.push(value); prog(n += value.length); }
  const b = new Blob(partes); return partes[0][0] === 31 && partes[0][1] === 139 ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.arrayBuffer();
}

// Material estatico: difuso vem do lightmap (ou da cor de vertice), brilho vem da sonda de ambiente
export function estatico(par, { vc = false, refl = 0, bal = 0, ceu = null, pecas = false } = {}) { // ceu: segunda gravacao, sem as lampadas (textura, ou true na cor de vertice)
  const m = new T.MeshStandardMaterial({ roughness: .5, ...par, vertexColors: vc });
  m.userData = { envBase: par.envMapIntensity ?? 1, normal: par.normalMap || null };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRefl, uRes, uForca, uTempo: tempo, uPocas: { value: tex.pocas } }); if (ceu) Object.assign(s.uniforms, { uCeuL: luz.ceu, uLamp: luz.lamp, uSome: luz.some, uCesto: luz.cesto, lmCeu: { value: ceu } });
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', vc ? '' : '#include <color_fragment>')
      .replace('#include <lights_fragment_maps>', `
        vec3 luzFixa = vec3(0.);
        #ifdef USE_LIGHTMAP
          vec3 lt = texture2D(lightMap, vLightMapUv).rgb; luzFixa = lt*lt*${LUZ.toFixed(4)};${ceu ? ` vec3 lc = texture2D(lmCeu, vLightMapUv).rgb; lc *= lc*${LUZ.toFixed(4)}; luzFixa = lc*uCeuL+max(luzFixa-lc, 0.)*uLamp;` : ''}
        #endif
        ${vc ? `luzFixa = vColor.rgb*${LUZ.toFixed(4)};${ceu ? ` vec3 lc = vCeu*${LUZ.toFixed(4)}; luzFixa = lc*uCeuL+max(luzFixa-lc, 0.)*uLamp;` : ''}` : ''}
        ${pecas ? PN.luzPano : ''}
        irradiance += luzFixa;
        #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
          radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness)*clamp(dot(luzFixa, vec3(.5)), .04, 1.);
        #endif`);
    if (ceu) { s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec3 uCeuL; uniform float uLamp; ${vc ? 'varying vec3 vCeu;' : 'uniform sampler2D lmCeu;'}\nvoid main() {`); if (vc) s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 cor2; varying vec3 vCeu;\nvoid main() { vCeu = cor2.rgb;'); }
    if (bal) s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 sw; uniform float uTempo;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 pm = (modelMatrix*vec4(position,1.)).xyz*.19; float b = sin(uTempo*1.3+pm.z*.7+pm.x*.9)*.6+sin(uTempo*2.9+sw.y*6.283)*.4, r = .55+.45*sin(uTempo*.31+pm.z*.2); transformed.xz += vec2(b*r+.35*r, (b*.6-.2)*r)*sw.x*${bal.toFixed(3)}/length(modelMatrix[0].xyz); }`);
    if (pecas) { s.uniforms.uPanoT = PN.uPano.tex; s.uniforms.uDim = PN.uPano.dim; s.vertexShader = s.vertexShader.replace('void main() {', PN.cabecalho + 'attribute vec2 sw; uniform float uSome[11]; uniform vec3 uCesto;\nvoid main() { vec3 pD_ = vec3(0.);').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + PN.normal).replace('#include <begin_vertex>', `#include <begin_vertex>
      { ${PN.posicao} float q = uSome[int(clamp(floor(sw.y*11.), 0., 10.))]; transformed = mix(transformed, uCesto, q); transformed.y += sin(q*3.1416)*.25; }`); s.fragmentShader = PN.cabFrag + s.fragmentShader; }
    if (refl) {
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vMundo;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vMundo; uniform sampler2D uRefl, uPocas; uniform vec2 uRes; uniform float uForca, uTempo;
        float anel(vec2 p){ vec2 c=floor(p), f=fract(p)-.5; float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5); float t=fract(uTempo*1.1+h); float d=length(f+vec2(h-.5,fract(h*7.)-.5)*.5); return sin((d-t*.45)*55.)*smoothstep(.09,0.,abs(d-t*.45))*(1.-t); }
        void main() {`).replace('#include <opaque_fragment>', refl === 3 ? `
        { float poca = smoothstep(.615,.67, texture2D(uPocas, vMundo.xz*.21+.37).r); vec3 V = normalize(vViewPosition); float F = mix(.02,.06,poca)+mix(.20,.80,poca)*pow(1.-saturate(dot(vec3(viewMatrix*vec4(0.,1.,0.,0.)), V)), 3.2);
          outgoingLight *= mix(1.,.52,poca);
          if (uForca > 0.) outgoingLight += textureLod(uRefl, vec2(gl_FragCoord.x/uRes.x, 1.-gl_FragCoord.y/uRes.y)+normal.xy*mix(.02,.002,poca), mix(4.2,.4,poca)).rgb*F*uForca; }
        #include <opaque_fragment>` : refl === 1 ? `
        if (uForca > 0.) { vec3 V = normalize(vViewPosition); float F = .035+.60*pow(1.-saturate(dot(normal, V)), 4.);
          vec3 r = textureLod(uRefl, vec2(gl_FragCoord.x/uRes.x, 1.-gl_FragCoord.y/uRes.y), 1.0+material.roughness*5.).rgb; outgoingLight = outgoingLight*(1.-F*.6)+r*F*uForca; }
        #include <opaque_fragment>` : `
        { float poca = smoothstep(.46,.60, texture2D(uPocas, vMundo.xz*.13).r); vec3 V = normalize(vViewPosition); float F = mix(.05,.10,poca)+mix(.42,.85,poca)*pow(1.-saturate(dot(vec3(viewMatrix*vec4(0.,1.,0.,0.)), V)), 3.);
          outgoingLight *= mix(1.,.55,poca);
          if (uForca > 0.) { vec2 on = (normal.xy)*mix(.035,.004,poca)+(anel(vMundo.xz*3.)+anel(vMundo.xz*2.3+7.))*.004*poca;
            vec3 r = textureLod(uRefl, vec2(gl_FragCoord.x/uRes.x, 1.-gl_FragCoord.y/uRes.y)+on, mix(3.4,.6,poca)).rgb; outgoingLight += r*F*uForca; } }
        #include <opaque_fragment>`);
    }
  };
  m.customProgramCacheKey = () => `e${+vc}${refl}${bal}${+!!ceu}${+pecas}`;
  return m;
}
const emissivo = (par, f) => { const m = new T.MeshBasicMaterial(par); m.color.multiplyScalar(f); return m; };

const vidro = () => new T.ShaderMaterial({
  uniforms: { dentro: { value: null }, fora: { value: null }, gotas: { value: tex.gotas }, npcT: { value: null }, npcR: { value: new T.Vector2(1, 1) }, npcK: { value: 0 }, tempo }, transparent: true, depthWrite: false, side: T.DoubleSide, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: `varying vec3 w; varying vec3 n; varying vec2 u; void main(){ u=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `uniform samplerCube dentro, fora; uniform sampler2D gotas, npcT; uniform vec2 npcR; uniform float tempo, npcK; varying vec3 w; varying vec3 n; varying vec2 u;
    void main(){ vec3 V=normalize(w-cameraPosition); vec3 N=dot(n,V)>0.?-n:n; float F=.04+.75*pow(1.-abs(dot(N,V)),4.); bool rua=w.z>-.25; bool foraCam=cameraPosition.z>w.z;
      vec3 R=reflect(V,N); vec3 c=(rua&&foraCam?textureCube(fora,vec3(-R.x,R.yz)).rgb:textureCube(dentro,vec3(-R.x,R.yz)).rgb)*F*(rua?1.:.7); float a=F*.5;
      if(rua&&!foraCam&&npcK>0.){ vec4 p=texture2D(npcT, vec2(1.-gl_FragCoord.x/npcR.x, gl_FragCoord.y/npcR.y)); c=mix(c,p.rgb/max(p.a,.001)*npcK,p.a); a=max(a,p.a*.90); }
      if(rua){ vec2 q=w.xy*vec2(.95,-.95); vec3 g=texture2D(gotas,q).rgb; vec3 g2=texture2D(gotas,q*1.7+vec2(.3,-tempo*.012)).rgb; if(g2.b*.8>g.b) g=g2;
        float m=smoothstep(.15,.45,g.b); vec2 d=(g.rg*2.-1.); vec3 D=normalize(vec3(V.x*.5-d.x*1.1, -V.y*.6+d.y*1.1+.10, V.z)); vec3 lu=(foraCam?textureCube(dentro,vec3(-D.x,D.yz)).rgb:textureCube(fora,vec3(-D.x,D.yz)).rgb);
        c=mix(c, lu*.75+vec3(.006), m*.75); a=mix(a,.80,m*.75); }
      gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });

export async function carregar(nivel, prog) {
  const M = nivel.texMax, bytes = {}; const p = n => b => { bytes[n] = b; prog(Object.values(bytes).reduce((a, c) => a + c, 0)); };
  const lista = [['atlasA', 1], ['atlasB', 1], ['atlasC', 1], ['piso', 1, 1.2], ['piso_r', 0, 1.2], ['madeira', 1, 1.83], ['aco_r', 0, .5], ['forro', 1, .6], ['calcada', 1, 1.8], ['calcada_n', 0, 1.8], ['asfalto', 1, 3], ['asfalto_n', 0, 3], ['pocas', 0, 1], ['gotas', 0, 1], ['lm_room', 0], ['lm_fix', 0], ['lm_ext', 0]];
  const [loja, props] = await Promise.all([bruto('assets/loja.glb', p('l')), bruto('assets/props.glb', p('p')), ...lista.map(async ([n, c, r]) => { tex[n] = await textura(n, n.startsWith('lm') ? 2048 : M, c, r); p(n)(180e3); })]);
  for (const n of ['room', 'fix', 'ext']) tex['lm_' + n].channel = 1;
  const an = (n, e) => ({ normalMap: tex[n], normalScale: new T.Vector2(e, e) });
  const def = {
    floor: [{ map: tex.piso, roughnessMap: tex.piso_r, roughness: 1, envMapIntensity: .25 }, { refl: 1 }], wall: [{ color: 0xd9d9d3, roughness: .75 }], ceiling: [{ map: tex.forro, roughness: .95, envMapIntensity: .3 }],
    wmetal: [{ color: 0xd4d7d9, roughness: .38 }], dmetal: [{ color: 0x1b1d20, roughness: .42 }], steel: [{ color: 0xb9bcbf, roughness: .95, roughnessMap: tex.aco_r, metalness: .85 }], foil: [{ color: 0xd6d8da, roughness: .3, metalness: .85, side: T.DoubleSide }],
    wood: [{ map: tex.madeira, roughness: .42 }], black: [{ color: 0x0c0d0f, roughness: .28 }], navy: [{ color: 0x122a70, roughness: .4 }], red: [{ color: 0xb01212, roughness: .38 }], concrete: [{ color: 0x6d6d70, roughness: .9 }],
    cushion: [{ color: 0xb04a18, roughness: .55 }], plastic: [{ color: 0xd8dbdf, roughness: .45 }], fachada: [{ color: 0x35312f, roughness: .85 }], signC: [{ map: tex.atlasC, roughness: .5 }], atlasA: [{ map: tex.atlasA, roughness: .27, envMapIntensity: 1.1 }, { vc: true }], atlasB: [{ map: tex.atlasB, roughness: .24, envMapIntensity: 1.1 }, { vc: true }],
    paver: [{ map: tex.calcada, roughness: .5, ...an('calcada_n', 1) }, { refl: 2 }], asphalt: [{ map: tex.asfalto, roughness: .5, ...an('asfalto_n', .9) }, { refl: 2 }] };
  const emis = { vitrine: emissivo({ color: 0xffd9a0 }, 1.5), poste: emissivo({ color: 0xffe2b8 }, 14), led: emissivo({ color: 0xfff7eb }, 13), ledfrio: emissivo({ color: 0xdbf0ff }, 9), emitC: emissivo({ map: tex.atlasC }, 2.0), fachC: emissivo({ map: tex.atlasC }, .8) };
  mats.vidro = vidro();
  const L = new T.GLTFLoader(); const g = await L.parseAsync(loja, ''), pr = await L.parseAsync(props, '');
  g.scene.updateMatrixWorld(true); const cont = [];
  g.scene.traverse(o => { if (o.isMesh) cont.push(o); });
  for (const o of cont) {
    const n = o.material.name, grupo = (o.parent.name || o.name).match(/room|fix|prod|ext|glass|door_L|door_R/)?.[0] || o.name; const k = grupo + n;
    if (emis[n]) o.material = emis[n]; else if (n === 'vidro') { o.material = mats.vidro; o.renderOrder = 5; }
    else if (grupo.startsWith('door')) o.material = mats[k] ||= new T.MeshStandardMaterial({ color: n === 'steel' ? 0xb9bcbf : 0x1b1d20, roughness: .4, metalness: n === 'steel' ? 1 : 0 });
    else { const [par, op] = def[n] || def.wmetal; o.material = mats[k] ||= estatico({ ...par, lightMap: grupo === 'prod' ? null : tex['lm_' + grupo] }, op); }
    o.userData.grupo = grupo; o.userData.mat = n; o.matrixAutoUpdate = false; o.geometry.computeBoundingSphere();
    if (n === 'floor' || n === 'paver' || n === 'asphalt') (mundo.espelhos ||= []).push(o);
  }
  cena.add(g.scene); for (const [n, x, z] of [['door_L', -2.93, -.10], ['door_R', -2.03, -.14]]) { const d = new T.Group(), f = g.scene.getObjectByName(n); d.name = n; d.add(f); d.position.set(x, 0, z); d.userData.x = x; cena.add(d); d.traverse(o => o.matrixAutoUpdate = true); mundo.portas.push(d); }
  mundo.props = {}; for (const n of ['tigela', 'macarrao', 'ovo', 'queijo', 'salsicha', 'cebolinha', 'pacote', 'sache', 'kimbap', 'leite', 'hashi', 'porcao']) { const o = pr.scene.getObjectByName(n); o.position.set(0, 0, 0); mundo.props[n] = o; }
  cena.background = new T.Color(.0065, .009, .020); chuva(); aplicarPropsMat();
}
function aplicarPropsMat() {
  const cor = { eggwhite: [0xf4efe2, .3], yolk: [0xf08a0c, .16], cheese: [0xffb01c, .32], sausage: [0xa9402a, .32], sausage_in: [0xdc9a80, .45], scallion: [0x5f9a2c, .4], scallion2: [0xb4cc72, .4], carrot: [0xe2641a, .45], noodle: [0xecc274, .36], chopstick: [0xd2a672, .6], foil: [0xe2e4e6, .28], sachet: [0xc8161a, .3], milkbody: [0xfbe9a8, .35], milklid: [0x1d6b38, .35] };
  for (const o of Object.values(mundo.props)) o.traverse(q => { if (!q.isMesh) return; const n = q.material.name, c = cor[n]; const m = new T.MeshStandardMaterial({ color: c?.[0] ?? 0xffffff, roughness: c?.[1] ?? .28, metalness: n === 'foil' ? 1 : 0, side: n === 'foil' ? T.DoubleSide : T.FrontSide }); m.name = n; if (n === 'pack') m.map = tex.atlasA; if (n === 'wrap') m.map = tex.atlasB; q.material = m; q.frustumCulled = false; });
}
// recorta o atlas: retangulo em pixels de um atlas de 2048
export function peca(nome, r) {
  const o = mundo.props[nome].clone(true); o.traverse(q => { if (!q.isMesh) return; q.material = q.material.clone(); if (r && q.material.map) { q.geometry = q.geometry.clone(); const u = q.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (r[0] + 2 + u.getX(i) * (r[2] - 4)) / 2048, (r[1] + 2 + u.getY(i) * (r[3] - 4)) / 2048); } });
  return o;
}

// ---------- sondas de ambiente ----------
export function sondas(rend) {
  const pm = new T.PMREMGenerator(rend); const P = { centro: [.2, 1.5, -1.6], estacao: [3.15, 1.35, -2.4], janela: [.72, 1.35, -.75], rua: [1.2, 1.4, 1.6] };
  mats.vidro.visible = false; const tm = rend.toneMapping; rend.toneMapping = T.NoToneMapping;
  for (const [n, p] of Object.entries(P)) mundo.probes[n] = pm.fromScene(cena, 0, .05, 40, { size: 256, position: new T.Vector3(...p) }).texture;
  const cubo = p => { const rt = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); const c = new T.CubeCamera(.05, 40, rt); c.position.set(...p); c.update(rend, cena); return rt.texture; };
  mats.vidro.uniforms.dentro.value = cubo([1, 1.5, -1.5]); mats.vidro.uniforms.fora.value = cubo([1, 1.6, 1.3]);
  mats.vidro.visible = true; rend.toneMapping = tm; pm.dispose(); for (const k in mats) if (k.startsWith('door')) mats[k].envMap = mundo.probes.centro;
}
export function ambiente(o, n) { o.traverse(q => { if (q.isMesh) { q.material.envMap = mundo.probes[n]; q.material.needsUpdate = true; } }); return o; }

// ---------- reflexo plano em y=0 (piso + rua) ----------
const camR = new T.PerspectiveCamera(), plano = new T.Plane(), pc = new T.Vector4(), q4 = new T.Vector4(); let rt = null, escR = 0;
export function redimReflexo(w, h, e) { escR = e; rt?.dispose(); rt = null; uRes.value.set(w, h); uForca.value = e ? 1 : 0; if (!e) { uRefl.value = null; return; } rt = new T.WebGLRenderTarget(Math.max(64, w * e | 0), Math.max(64, h * e | 0), { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); uRefl.value = rt.texture; }
const espelho = new T.Matrix4().makeScale(1, -1, 1);
const tronco = new T.Frustum(), mt = new T.Matrix4(); // reflexo so quando ha piso na tela
export function renderReflexo(rend, cam, palco = null) {
  if (!rt) return; if (palco) { cam.updateMatrixWorld(); tronco.setFromProjectionMatrix(mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!tronco.intersectsBox(palco.piso)) return; } const cn = palco ? palco.cena : cena, some = palco ? palco.espelhos : [...mundo.espelhos, mundo.chuva]; cam.updateMatrixWorld(); camR.matrixAutoUpdate = false; camR.matrixWorldAutoUpdate = false;
  // camera espelhada (S*C*S) mantem a orientacao das faces; a imagem sai de ponta-cabeca e o shader le com Y invertido
  camR.matrixWorld.copy(espelho).multiply(cam.matrixWorld).multiply(espelho); camR.matrixWorldInverse.copy(camR.matrixWorld).invert(); camR.projectionMatrix.copy(cam.projectionMatrix);
  plano.setComponents(0, 1, 0, -.004).applyMatrix4(camR.matrixWorldInverse); pc.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant);
  const e = camR.projectionMatrix.elements; q4.set((Math.sign(pc.x) + e[8]) / e[0], (Math.sign(pc.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); pc.multiplyScalar(2 / pc.dot(q4)); e[2] = pc.x; e[6] = pc.y; e[10] = pc.z + 1; e[14] = pc.w; camR.projectionMatrixInverse.copy(camR.projectionMatrix).invert();
  for (const o of some) o.visible = false; const v = mats.vidro.visible; mats.vidro.visible = false;
  const tm = rend.toneMapping, a = rend.getRenderTarget(); rend.toneMapping = T.NoToneMapping; rend.setRenderTarget(rt); rend.clear(); rend.render(cn, camR); rend.setRenderTarget(a); rend.toneMapping = tm;
  for (const o of some) o.visible = true; mats.vidro.visible = v;
}

// ---------- chuva ----------
function chuva() {
  const N = 2200, p = new Float32Array(N * 6), a = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = Math.random() * 22 - 11, y = Math.random() * 7, z = .7 + Math.random() ** 1.5 * 9; p.set([x, y, z, x, y, z], i * 6); a[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('a', new T.BufferAttribute(a, 1));
  const m = new T.ShaderMaterial({ uniforms: { tempo }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float a; uniform float tempo; varying float f; void main(){ vec3 p=position; float v=8.+fract(p.x*7.)*2.; p.y=mod(p.y-tempo*v,7.)+a*.24; p.x+=a*.015; vec4 q=viewMatrix*vec4(p,1.); f=(1.-a*.8)*smoothstep(.5,2.,-q.z); gl_Position=projectionMatrix*q; }`, fragmentShader: `varying float f; void main(){ gl_FragColor=vec4(vec3(.55,.65,.85)*f*.16,1.); }` });
  const o = mundo.chuva = new T.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 4; cena.add(o);
}
export function aplicarNivel(n) {
  mundo.chuva.geometry.setDrawRange(0, n.chuva * 2);
  for (const [k, m] of Object.entries(mats)) { if (!m.isMeshStandardMaterial || k.startsWith('door')) continue; const metal = /steel|foil/.test(k); m.envMap = n.env || metal ? mundo.probes[k.startsWith('ext') ? 'rua' : 'centro'] : null; m.envMapIntensity = m.userData.envBase; m.normalMap = n.normais ? m.userData.normal : null; m.needsUpdate = true; }
}
