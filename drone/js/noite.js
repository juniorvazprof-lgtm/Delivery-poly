// Noite e camera termica. Um conjunto de valores comum a todos os materiais: nada recompila ao trocar de modo.
import * as T from '../vendor/three.js';
export const DENS = .00088, DIA = new T.Color(.60, .55, .53), ESCURO = new T.Color(.020, .029, .047), NUBLADO = new T.Color(.47, .50, .525), INVERNO = new T.Color(.52, .56, .61);
export const G = { uNeb: { value: DIA.clone() }, uTerm: { value: 0 }, uNoite: { value: 0 }, uFogo: { value: new T.Vector3() }, uFogoI: { value: 0 }, uDens: { value: DENS }, uNub: { value: 0 }, uNev: { value: 0 }, uCob: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 1, 0)) }, uCobT: { value: [0, 1, 2].map(() => new T.Vector4(0, 0, 0, 0)) } };
const DECL = 'uniform vec3 uNeb, uFogo; uniform float uTerm, uNoite, uFogoI, uDens, uNub, uNev;';
// neve: cor, e o que esta debaixo de teto (uCob: x, z, cosseno e seno do predio; uCobT: meia largura, meia profundidade, fim do teto, altura do teto)
export const NEVF = `uniform vec4 uCob[3], uCobT[3]; float ondul(vec2 p){ return sin(p.x*2.9+sin(p.y*2.1)*1.3)*sin(p.y*3.3+sin(p.x*1.7)*1.1); } float aberto(vec3 w){ for (int i = 0; i < 3; i++) { vec2 q = w.xz-uCob[i].xy; float u = q.x*uCob[i].z-q.y*uCob[i].w, v = q.x*uCob[i].w+q.y*uCob[i].z; if (u > -uCobT[i].x-.1 && u < uCobT[i].z-.5+ondul(w.xz)*.35 && abs(v) < uCobT[i].y-.35+ondul(w.zx)*.3 && w.y < uCobT[i].w) return 0.; } return 1.; }`;
// clarao do fogo (so de noite) e temperatura que se perde com a distancia
const FUN = `vec3 fogoL(vec3 p){ vec3 v = uFogo-p; float q = dot(v,v); return vec3(1.,.42,.12)*uFogoI*uNoite/(1.+q*.02+q*q*.00003); } float esfria(float h, float d){ return mix(h,.15,(1.-exp(-d*d*1.1e-6))*.8); }`;
export const FOGV = `${DECL} ${FUN} vec3 neblina(vec3 c, float d){ float f = 1. - exp(-uDens*uDens*d*d); return mix(c, uNeb, f); }`;
// acrescenta a um material do three.js a luz do fogo e a leitura termica; ht = conta em GLSL que devolve a temperatura (0 a 1)
export function calor(m, ht, { prep = '', un = {}, vivo = '', luz = true, chave = '', neve = true } = {}) {
  const ant = m.onBeforeCompile, k = m.type + chave + ht + prep + vivo + luz + neve + ant.toString(), NV = neve ? 'if (uNev > .5) { float ny = inverseTransformDirection(normal, viewMatrix).y, nz = ondul(vWp.xz*1.3)*.5+ondul(vWp.zx*4.7)*.3; float cb = smoothstep(.42,.66,ny+nz*.16)*aberto(vWp); diffuseColor.rgb = mix(diffuseColor.rgb*1.12, vec3(.58,.62,.68)*(1.+.08*nz), cb*.94); }\n' : '';
  m.onBeforeCompile = (s, r) => {
    ant.call(m, s, r); Object.assign(s.uniforms, G, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq;\n#endif\n vWp = (modelMatrix*wq).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; ${DECL} ${neve ? NEVF : ''} ${FUN} ${prep}`).replace('#include <lights_lambert_fragment>', NV + '#include <lights_lambert_fragment>').replace('#include <lights_physical_fragment>', NV + '#include <lights_physical_fragment>')
      .replace('#include <opaque_fragment>', `${luz ? 'if (uFogoI*uNoite > .001) { vec3 df = normalize((viewMatrix*vec4(uFogo-vWp,0.)).xyz); outgoingLight += diffuseColor.rgb*fogoL(vWp)*(.3+.7*max(dot(normal,df),0.)); }' : ''} ${vivo}\n#include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n if (uTerm > .5) { gl_FragColor.rgb = vec3(esfria(${ht}, distance(vWp, cameraPosition))); }`);
  }; m.customProgramCacheKey = () => k; return m;
}
