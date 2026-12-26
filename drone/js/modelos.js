// Carrega o GLB (gzip) e troca os materiais pelos do jogo.
import * as T from '../vendor/three.js';
import { tex } from './mundo.js';
export const M = {}, MAT = {};
export async function carregar() {
  let b = await (await fetch('assets/modelos.glb')).arrayBuffer(); const u = new Uint8Array(b); if (u[0] === 0x1f && u[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g = await new T.GLTFLoader().parseAsync(b, ''); for (const n of [...g.scene.children]) { M[n.name] = n; } return M;
}
// a cor vem dos vertices (com a sombra de contato gravada); alfa = onde entra a camuflagem
function pintura(m, extra = '') {
  m.onBeforeCompile = s => { s.uniforms.tP = { value: tex.pintura }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 uq;').replace('#include <begin_vertex>', '#include <begin_vertex>\n uq = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 uq; uniform sampler2D tP;').replace('#include <color_fragment>', `vec3 vc = vColor.rgb; vec3 ds = texture2D(tP, uq).rgb; vec2 cm = texture2D(tP, uq*.42+.13).gb; float lu = max(max(vc.r,vc.g),vc.b); vec3 cb = mix(vc, vec3(.30,.235,.135)*lu*3.2, smoothstep(.535,.55,cm.x)); cb = mix(cb, vec3(.12,.135,.09)*lu*1.9, smoothstep(.565,.58,cm.y)); vc = mix(vc, cb, step(.5,vColor.a)); diffuseColor.rgb = vc*(.35+ds.r*.95); ${extra}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = lu < .03 ? .25 : .95-.35*ds.r;'); if (m.isMeshLambertMaterial) s.fragmentShader = s.fragmentShader.replace(/roughnessFactor = [^;]*;/, ''); }; m.customProgramCacheKey = () => m.type + extra; return m;
}
export function vestir(pbr) {
  const C = pbr ? T.MeshStandardMaterial : T.MeshLambertMaterial; MAT.pint = pintura(new C({ vertexColors: true }), ''); MAT.queimado = pintura(new C({ vertexColors: true }), 'float q = smoothstep(.35,.75,ds.g*.6+ds.b*.4); diffuseColor.rgb = mix(vec3(.012,.011,.010), vec3(.085,.045,.025), q)*(.4+dot(vc,vec3(2.)));');
  for (const n of ['tijolo', 'reboco', 'telha', 'madeira']) { const m = MAT[n] = new T.MeshLambertMaterial({ map: tex[n], vertexColors: true }); m.onBeforeCompile = s => { s.uniforms.tR = { value: tex.ruido }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tR;').replace('#include <map_fragment>', '#include <map_fragment>\n vec3 mr = texture2D(tR, vMapUv*.17).rgb; diffuseColor.rgb *= .62+.72*mr.g+.18*(mr.b-.5);'); }; }
  for (const n of Object.values(M)) n.traverse(o => { if (o.isMesh) { const k = o.userData.mt ||= o.material.name; o.material = MAT[k] || MAT.pint; o.castShadow = o.receiveShadow = true; } });
}
export const novo = n => M[n].clone(true);
export const parte = (o, n) => o.getObjectByName(n) || o.getObjectByName(n.replace('.', ''));
