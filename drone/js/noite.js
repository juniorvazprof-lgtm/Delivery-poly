// Noite e camera termica. Um conjunto de valores comum a todos os materiais: nada recompila ao trocar de modo.
import * as T from '../vendor/three.js';
export const DENS = .00088, DIA = new T.Color(.60, .55, .53), ESCURO = new T.Color(.020, .029, .047), NUBLADO = new T.Color(.47, .50, .525);
export const G = { uNeb: { value: DIA.clone() }, uTerm: { value: 0 }, uNoite: { value: 0 }, uFogo: { value: new T.Vector3() }, uFogoI: { value: 0 }, uDens: { value: DENS }, uNub: { value: 0 } };
const DECL = 'uniform vec3 uNeb, uFogo; uniform float uTerm, uNoite, uFogoI, uDens, uNub;';
// clarao do fogo (so de noite) e temperatura que se perde com a distancia
const FUN = `vec3 fogoL(vec3 p){ vec3 v = uFogo-p; float q = dot(v,v); return vec3(1.,.42,.12)*uFogoI*uNoite/(1.+q*.02+q*q*.00003); } float esfria(float h, float d){ return mix(h,.15,(1.-exp(-d*d*1.1e-6))*.8); }`;
export const FOGV = `${DECL} ${FUN} vec3 neblina(vec3 c, float d){ float f = 1. - exp(-uDens*uDens*d*d); return mix(c, uNeb, f); }`;
// acrescenta a um material do three.js a luz do fogo e a leitura termica; ht = conta em GLSL que devolve a temperatura (0 a 1)
export function calor(m, ht, { prep = '', un = {}, vivo = '', luz = true, chave = '' } = {}) {
  const ant = m.onBeforeCompile, k = m.type + chave + ht + prep + vivo + luz + ant.toString();
  m.onBeforeCompile = (s, r) => {
    ant.call(m, s, r); Object.assign(s.uniforms, G, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq;\n#endif\n vWp = (modelMatrix*wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; ${DECL} ${FUN} ${prep}`)
      .replace('#include <opaque_fragment>', `${luz ? 'if (uFogoI*uNoite > .001) { vec3 df = normalize((viewMatrix*vec4(uFogo-vWp,0.)).xyz); outgoingLight += diffuseColor.rgb*fogoL(vWp)*(.3+.7*max(dot(normal,df),0.)); }' : ''} ${vivo}\n#include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n if (uTerm > .5) { gl_FragColor.rgb = vec3(esfria(${ht}, distance(vWp, cameraPosition))); }`);
  }; m.customProgramCacheKey = () => k; return m;
}
