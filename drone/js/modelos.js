// Carrega o GLB (gzip) e troca os materiais pelos do jogo.
import * as T from '../vendor/three.js';
import { tex } from './mundo.js';
import { calor } from './noite.js';
export const M = {}, MAT = {};
export async function carregar() {
  let b = await (await fetch('assets/modelos.glb')).arrayBuffer(); const u = new Uint8Array(b); if (u[0] === 0x1f && u[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g = await new T.GLTFLoader().parseAsync(b, ''); for (const n of [...g.scene.children]) { M[n.name] = n; } return M;
}
// a cor vem dos vertices (com a sombra de contato gravada); alfa = onde entra a camuflagem
const NADA = { uP: { value: new T.Vector3() }, uR: { value: 0 }, uMot: { value: new T.Vector4(0, -99, 0, 1) }, uQ: { value: new T.Vector4(0, 0, 0, .29) }, uBr: { value: 0 } };
function pintura(m, extra = '', un = NADA) {
  m.onBeforeCompile = s => { s.uniforms.tP = { value: tex.pintura }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 uq;').replace('#include <begin_vertex>', '#include <begin_vertex>\n uq = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 uq; uniform sampler2D tP;').replace('#include <color_fragment>', `vec3 vc = vColor.rgb; vec3 ds = texture2D(tP, uq).rgb; vec2 cm = texture2D(tP, uq*.42+.13).gb; float lu = max(max(vc.r,vc.g),vc.b); vec3 cb = mix(vc, vec3(.30,.235,.135)*lu*3.2, smoothstep(.535,.55,cm.x)); cb = mix(cb, vec3(.12,.135,.09)*lu*1.9, smoothstep(.565,.58,cm.y)); vc = mix(vc, cb, step(.5,vColor.a)); diffuseColor.rgb = vc*(.35+ds.r*.95); ${extra}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = lu < .03 ? .25 : .95-.35*ds.r;'); if (m.isMeshLambertMaterial) s.fragmentShader = s.fragmentShader.replace(/roughnessFactor = [^;]*;/, ''); }; 
  // temperatura: corpo, motor (uMot), rodas, cano da arma e brasa dos destrocos (uBr)
  return calor(m, 'quente(vWp, lu, ds, inverseTransformDirection(normal, viewMatrix).y)', { un, chave: extra, prep: 'uniform vec3 uP; uniform float uR, uBr; uniform vec4 uMot, uQ; float quente(vec3 w, float lu, vec3 ds, float ny){ vec3 l = w-uP; float c = cos(uR), s = sin(uR); l.xz = vec2(l.x*c-l.z*s, l.x*s+l.z*c); vec3 m = (l-uMot.xyz)/uMot.w; return uQ.w*(.80+.30*ds.r+.12*ny) - .05*step(lu,.03) + uQ.x*exp(-dot(m,m)) + uQ.y*smoothstep(1.05,.65,l.y)*smoothstep(.7,.95,abs(l.x)) + uQ.z*smoothstep(1.4,2.6,-l.z)*step(1.4,l.y) + uBr*(.35+.75*smoothstep(.40,.62,ds.g)); }',
    vivo: extra ? 'outgoingLight += vec3(2.6,.50,.06)*uBr*uBr*smoothstep(.55,.72,ds.g*.7+ds.b*.3);' : '' });
}
let CL = T.MeshLambertMaterial; const Q = 'float q = smoothstep(.35,.75,ds.g*.6+ds.b*.4); diffuseColor.rgb = mix(vec3(.012,.011,.010), vec3(.085,.045,.025), q)*(.4+dot(vc,vec3(2.)));';
// pele de um alvo: material proprio (mesmo programa), para cada veiculo ter a sua temperatura
export function pele() { const un = {}; for (const [k, v] of Object.entries(NADA)) un[k] = { value: v.value.clone ? v.value.clone() : v.value }; const m = pintura(new CL({ vertexColors: true }), '', un), q = pintura(new CL({ vertexColors: true }), Q, un); return { un, m, q }; }
export function vestir(pbr) {
  const C = CL = pbr ? T.MeshStandardMaterial : T.MeshLambertMaterial; MAT.pint = pintura(new C({ vertexColors: true }), ''); MAT.queimado = pintura(new C({ vertexColors: true }), Q);
  for (const n of ['tijolo', 'reboco', 'telha', 'madeira']) { const m = MAT[n] = new T.MeshLambertMaterial({ map: tex[n], vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.tR = { value: tex.ruido }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tR;').replace('#include <map_fragment>', '#include <map_fragment>\n vec3 mr = texture2D(tR, vMapUv*.17).rgb; diffuseColor.rgb *= .62+.72*mr.g+.18*(mr.b-.5);'); }; calor(m, n === 'telha' ? '.17 + .16*diffuseColor.g' : '.30 + .16*diffuseColor.g', { chave: n }); }
  for (const n of Object.values(M)) n.traverse(o => { if (o.isMesh) { const k = o.userData.mt ||= o.material.name; o.material = MAT[k] || MAT.pint; o.castShadow = o.receiveShadow = true; } });
}
// terra revirada: igual ao reboco, mas a neve nao cobre (cratera recem-aberta)
export const terraNova = () => { const m = new T.MeshLambertMaterial({ map: tex.terra, vertexColors: true, color: new T.Color(5.2, 5., 4.8) }); return calor(m, '.42', { neve: false, chave: 'terra' }); };
export const novo = n => M[n].clone(true);
export const parte = (o, n) => o.getObjectByName(n) || o.getObjectByName(n.replace('.', ''));
