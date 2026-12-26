// O terraco de um 옥탑방 ao anoitecer: ceu, cidade com nevoa, luzes, pano e folhas ao vento.
import * as T from '../vendor/three.js';
import { mundo, textura, bruto, estatico } from './mundo.js';
const { tempo } = mundo, CEU = .42, GIRO = -.70466, TOTAL = 10.4e6; // CEU e GIRO: os mesmos de blender/terraco.py
export const palco = { cena: new T.Scene(), espelhos: [], pronto: false }; const mats = {}, tex = {}; let env = null, luzes = [];
// area livre para andar: [x0, x1, z0, z1] de cada obstaculo
export const area = { x0: -5.2, x1: 5.2, z0: -8.4, z1: -.02, obs: [[-5.4, .4, -8.6, -5.4], [.7, 3.4, -3.8, -1.7], [0, 4.75, -.52, 0], [4.75, 5.2, -3.25, -.95], [4.2, 5.2, -4.05, -3.4], [2.8, 5.2, -8.4, -6.9], [4.5, 5.2, -6.45, -5.8], [-3.8, -1.7, -5.4, -4.9], [.4, 1.0, -7.95, -6.0], [-5.2, -4.25, -5.2, -3.75], [-4.5, -3.4, -4.85, -.5], [-1.9, 0, -1.9, -1.1]] };

const direcaoCeu = `uniform sampler2D ceu; vec3 corCeu(vec3 d, float lod, float piso) { float el = max(asin(clamp(d.y, -1., 1.))/1.5707963, piso), u = fract(.5-(atan(-d.z, d.x)-(${GIRO.toFixed(5)}))/6.2831853); vec3 c = textureLod(ceu, vec2(u, 1.-el), lod).rgb; c *= c*${(8 * CEU * .74).toFixed(3)}; float l = dot(c, vec3(.333)); return c*mix(vec3(1.04,.95,1.05), vec3(1.22,.83,.60), smoothstep(.35, 2.2, l)); }`;
function abobada() {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ceu: { value: tex.ceu } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; ${direcaoCeu} void main(){ gl_FragColor=vec4(corCeu(normalize(d), 0., .004),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); const o = new T.Mesh(new T.SphereGeometry(1, 32, 16), m); o.frustumCulled = false; o.renderOrder = -1; return o;
}
// cidade: luz gravada nos vertices, janelas acesas e nevoa com a cor do horizonte
function cidade(par, acesa) {
  const m = new T.MeshBasicMaterial({ ...par, vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.ceu = { value: tex.ceu }; s.uniforms.acesas = { value: tex.cidade_l };
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vM;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvM = (modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vM; uniform sampler2D acesas; ${direcaoCeu}\nvoid main() {`).replace('#include <opaque_fragment>', `outgoingLight = diffuseColor.rgb*6.; vec3 aV = vM-cameraPosition; float dist = length(aV);
      ${acesa ? 'vec3 lz = texture2D(acesas, vMapUv).rgb; lz *= lz; outgoingLight += lz*vec3(1.25,1.,.78)*1.15;' : ''}
      vec3 nv = corCeu(normalize(aV*vec3(1.,0.,1.)), 4., .03); nv = mix(nv, dot(nv, vec3(.333))*vec3(1.16,.92,.98), .65)*.60; outgoingLight = mix(outgoingLight, nv, 1.-exp(-max(dist-25., 0.)*0.0009));
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'cid' + +!!acesa; return m;
}
function pontos(lista, tam, cor, forca, pisca) { // luzes pontuais com halo
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(lista, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tempo, alt: { value: 900 }, cor: { value: new T.Color(cor).multiplyScalar(forca) } }, vertexShader: `uniform float tempo, alt; varying float k; void main(){ vec4 q=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; float t=${tam.toFixed(2)}*alt*projectionMatrix[1][1]*.5/-q.z; gl_PointSize=clamp(t,2.2,260.); k=min(1.,t/2.2)*exp(q.z*.0006); ${pisca ? 'k*=smoothstep(-.2,.6,sin(tempo*2.2+position.x));' : ''} }`, fragmentShader: `uniform vec3 cor; varying float k; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-r),2.6)+smoothstep(.22,.10,r)*.6; gl_FragColor=vec4(cor*a*k,1.); }` });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; luzes.push(o); return o;
}
function carros() {
  const N = 90, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) p.set([i % 2, Math.random(), .8 + Math.random() * .5], i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { tempo, alt: { value: 900 } }, vertexShader: `uniform float tempo, alt; varying vec3 c; void main(){ float ida=position.x; float t=fract(position.y+tempo*.0135*position.z*(ida>.5?1.:-1.))*820.; vec2 d=normalize(vec2(.20,-1.)); vec2 a=vec2(34.,-70.)+d*t+vec2(-d.y,d.x)*(ida>.5?-1.:1.)*(3.+4.*fract(position.y*7.)); vec4 q=viewMatrix*vec4(a.x,-11.1+max(-26.,a.y*.13),-a.y,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(2.4,1.7*alt*projectionMatrix[1][1]*.5/-q.z); c=(ida>.5?vec3(1.,.05,.03)*.9:vec3(1.,.86,.62)*1.5)*smoothstep(0.,30.,t)*smoothstep(820.,700.,t)*exp(q.z*.0008); }`, fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(c*pow(max(0.,1.-r),1.6),1.); }' });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; luzes.push(o); return o;
}

let indo = null; export const carregar = (rend, nivel, prog) => indo ||= montar(rend, nivel, prog).catch(e => { indo = null; throw e; });
async function montar(rend, nivel, prog) {
  const M = nivel.texMax, bytes = {}, p = n => b => { bytes[n] = b; prog(Math.min(1, Object.values(bytes).reduce((a, c) => a + c, 0) / TOTAL)); };
  const lista = [['ceu', 0, 0, 4096], ['piso', 1, 2.6], ['piso_n', 0, 2.6], ['piso_r', 0, 2.6], ['tijolo', 1, 1], ['tijolo_n', 0, 1], ['reboco', 1, 1.6], ['reboco_n', 0, 1.6], ['cimento', 1, 2.4], ['tabua', 1, 1.5], ['tabua_n', 0, 1.5], ['atlasT', 1, 0], ['cidade', 1, 0], ['cidade_l', 0, 0], ['lm_room', 0, 0, 2048], ['lm_obj', 0, 0, 2048]];
  const [glb] = await Promise.all([bruto('assets/terraco.glb', p('g')), ...lista.map(async ([n, c, r, mx]) => { tex[n] = await textura('te_' + n, mx || M, c, r); p(n)(2.2e5); })]);
  for (const l of [tex.lm_room, tex.lm_obj]) { l.channel = 1; l.generateMipmaps = false; l.minFilter = T.LinearFilter; } // sem mipmap: as ilhas vizinhas vazariam tex.ceu.wrapS = T.RepeatWrapping; tex.cidade.anisotropy = 8;
  const an = (n, e) => ({ normalMap: tex[n], normalScale: new T.Vector2(e, e) }), at = { map: tex.atlasT };
  const def = {
    piso: [{ map: tex.piso, roughnessMap: tex.piso_r, roughness: 1, envMapIntensity: .5, ...an('piso_n', .8) }, { refl: 3 }], tijolo: [{ map: tex.tijolo, roughness: .82, ...an('tijolo_n', 1.1) }], reboco: [{ map: tex.reboco, roughness: .85, ...an('reboco_n', .8) }], cimento: [{ map: tex.cimento, roughness: .88 }], tabua: [{ map: tex.tabua, roughness: .62, ...an('tabua_n', .8) }],
    corF: [{ ...at, roughness: .72 }], corB: [{ ...at, roughness: .28 }], corM: [{ ...at, roughness: .36, metalness: .55 }], pano: [{ ...at, roughness: .9, side: T.DoubleSide, envMapIntensity: .3 }, { bal: .16 }], folha: [{ ...at, roughness: .5, side: T.DoubleSide, envMapIntensity: .6 }, { bal: .035 }] };
  const solido = (cor, f, mais) => { const m = new T.MeshBasicMaterial({ color: cor, ...mais }); m.color.multiplyScalar(f); return m; };
  const emis = { lamp: solido(0xffc27a, 9), arand: solido(0xffc98a, 7), cruz: solido(0xff2a20, 2.6), torre: solido(0x9fd0ff, 1.5), brasa: solido(0xff4a14, 5), emT: solido(0xffffff, 1.55, at), lexan: new T.MeshStandardMaterial({ color: 0x5fae8c, roughness: .25, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false }) };
  const g = await new T.GLTFLoader().parseAsync(glb, ''); g.scene.updateMatrixWorld(true); const cont = []; g.scene.traverse(o => { if (o.isMesh) cont.push(o); }); const dados = {}; g.scene.traverse(o => Object.assign(dados, o.userData));
  for (const o of cont) {
    const n = o.material.name, gr = (o.parent.name || '').match(/^(room|obj|vcg|folhas|panos|cid|luz)/)?.[0] || o.name.match(/^(room|obj|vcg|folhas|panos|cid|luz)/)[0], k = gr + n;
    if (gr === 'cid') o.material = mats[k] ||= n === 'cidade' ? cidade({ map: tex.cidade }, true) : cidade(n === 'corC' ? at : { color: n === 'mata' ? new T.Color(.035, .055, .035) : new T.Color(.055, .055, .06) });
    else if (emis[n]) o.material = mats[k] ||= emis[n];
    else { const [par, op] = def[n], vc = !/room|obj/.test(gr); if (op?.bal) { o.geometry.setAttribute('sw', o.geometry.attributes.uv1); o.geometry.deleteAttribute('uv1'); } o.material = mats[k] ||= estatico({ ...par, lightMap: vc ? null : tex['lm_' + gr] }, { ...op, vc }); }
    o.matrixAutoUpdate = false; if (n === 'piso') palco.espelhos.push(o); if (n === 'lexan') o.renderOrder = 5;
  }
  const c = palco.cena; c.add(abobada(), g.scene); const L = dados.pontos, tipo = t => { const v = []; for (let i = 0; i < L.length; i += 4) if (L[i + 3] === t) v.push(L[i], L[i + 1], L[i + 2]); return v; };
  c.add(pontos(tipo(0), 2.6, 0xffb468, 1.1), pontos(tipo(1), 5, 0xff2010, 1.6, true), pontos(dados.bulbos, .34, 0xffa040, .55), carros());
  const pm = new T.PMREMGenerator(rend), tm = rend.toneMapping; rend.toneMapping = T.NoToneMapping; luzes.forEach(o => o.visible = false); env = pm.fromScene(c, 0, .1, 4000, { size: 256, position: new T.Vector3(.4, 1.3, -4.4) }).texture; luzes.forEach(o => o.visible = true); rend.toneMapping = tm; pm.dispose(); palco.pronto = true;
}
export function aplicarNivel(n) {
  for (const [k, m] of Object.entries(mats)) { if (!m.isMeshStandardMaterial) continue; const u = m.userData; m.envMap = n.env || /corM|lexan/.test(k) ? env : null; if (u.envBase !== undefined) { m.envMapIntensity = u.envBase; m.normalMap = n.normais ? u.normal : null; } m.needsUpdate = true; }
}
const tam = new T.Vector2(); export function atualizar(cam, rend = window.__luar.rend) { rend.getDrawingBufferSize(tam); for (const o of luzes) o.material.uniforms.alt.value = tam.y; }
