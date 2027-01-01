// Peças do Armazém 07 que não vêm prontas do Blender: piso molhado, telha translúcida, céu com o porto em volta e a água do cais.
import * as T from 'three';
import { CEU } from './mundo.js';

// Poças: o piso fica liso, escuro e espelha o lugar. Dentro do galpão o reflexo sai da caixa das paredes, então cada lâmpada e telha aparece no ponto certo.
// 'q' = { env, caixa: [min, max], centro } dentro; { env, patio: true } fora. O azul do relevo guarda a aspereza do piso e também sorteia as poças.
export function molhar(s, q) {
  const C = q.caixa; Object.assign(s.uniforms, { uBMin: { value: new T.Vector3(...(C?.[0] || [0, 0, 0])) }, uBMax: { value: new T.Vector3(...(C?.[1] || [0, 0, 0])) }, uBC: { value: new T.Vector3(...(q.centro || [0, 0, 0])) }, uPoca: { value: new T.Vector2(...q.poca) } });
  const reflexo = T.ShaderChunk.envmap_physical_pars_fragment, alvo = 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );'; if (!reflexo.includes(alvo)) console.warn('reflexo do piso: trecho não encontrado');
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMd=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMd;uniform vec3 uBMin,uBMax,uBC;uniform vec2 uPoca;float poca,umido;')
    .replace('#include <envmap_physical_pars_fragment>', reflexo.replace(alvo, alvo + (C ? 'vec3 bA=(uBMax-vMd)/reflectVec,bB=(uBMin-vMd)/reflectVec,bF=max(bA,bB);reflectVec=vMd+reflectVec*min(min(bF.x,bF.y),bF.z)-uBC;' : 'if(abs(vMd.x)-24.>abs(vMd.z)-20.)reflectVec.xz=vMd.x<0.?vec2(-reflectVec.z,reflectVec.x):vec2(reflectVec.z,-reflectVec.x);else if(vMd.z>0.)reflectVec.z*=-1.;')))
    .replace('#include <roughnessmap_fragment>', `float asp=texture2D(normalMap,vNormalMapUv).z,nP=texture2D(normalMap,vMd.xz*.041).z*.62+texture2D(normalMap,vMd.zx*.113+.37).z*.38;
      poca=smoothstep(uPoca.x,uPoca.x+.014,nP);umido=smoothstep(uPoca.x-.05,uPoca.x+.004,nP);float roughnessFactor=mix(mix(roughness*(.55+asp*.7),.30,umido),.05,poca);diffuseColor.rgb*=mix(1.,.40,max(umido*.72,poca));`)
    .replace('#include <normal_fragment_maps>', 'vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));normal=normalize(mix(normalize(tbn*mapN),normalize(vNormal),poca*.93));');
  // o que a poça espelha já traz a luz de onde veio: não escurece com a sombra do chão
  s.fragmentShader = s.fragmentShader.replace('radiance*=min(1.,dot(lz,vec3(.16)))', 'radiance*=mix(min(1.,dot(lz,vec3(.16))),1.35,umido)');
}

// faixa de céu pintada, de -8 a 62 graus, fechada em cima e embaixo
export function panorama(tex, R) {
  const alt = [-70, -8, -4, 0, 4, 10, 20, 32, 46, 62, 90], nx = 48, P = [], U = [], I = [];
  for (const e of alt) for (let i = 0; i <= nx; i++) { const a = i / nx * 2 * Math.PI, h = e * Math.PI / 180; P.push(Math.sin(a) * Math.cos(h) * R, Math.sin(h) * R, -Math.cos(a) * Math.cos(h) * R); U.push(i / nx, 1 - Math.min(.998, Math.max(.002, (e + 8) / 70))); }
  for (let j = 0; j < alt.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, depthWrite: false, fog: false, color: new T.Color(CEU, CEU, CEU) }), o = new T.Mesh(g, m); o.renderOrder = -1; o.frustumCulled = false; return o;
}

// água: onda de quatro senos que espelha a mesma faixa de céu
export function agua(tex, { x0, x1, z0, z1, y }) {
  const m = new T.ShaderMaterial({ uniforms: { ceu: { value: tex }, t: { value: 0 }, k: { value: CEU } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform sampler2D ceu;uniform float t,k;varying vec3 w;
    void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;float p=1./(1.+d*.022);vec2 n=vec2(0.);
    n+=vec2(.8,.6)*cos(dot(w.xz,vec2(.8,.6))*1.9+t*1.5);n+=vec2(-.5,.87)*cos(dot(w.xz,vec2(-.5,.87))*2.7+t*1.9);n+=vec2(.95,-.3)*cos(dot(w.xz,vec2(.95,-.3))*4.9-t*2.6)*.7;n+=vec2(.2,.98)*cos(dot(w.xz,vec2(.2,.98))*8.3+t*3.3+n.x*2.)*.5;
    vec3 N=normalize(vec3(n.x*.055*p,1.,n.y*.085*p)),r=reflect(v,N);r.y=abs(r.y)+.02;float a=atan(r.x,-r.z)/6.28318,e=asin(clamp(r.y,0.,1.))*57.2958,f=.04+.96*pow(1.-max(0.,dot(-v,N)),5.);
    vec3 c=textureLod(ceu,vec2(fract(a),1.-clamp((e+8.)/70.,.13,.99)),0.).rgb;gl_FragColor=vec4(mix(vec3(.028,.042,.045),c,clamp(f*1.15,0.,1.))*k,1.);}` });
  const o = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), m); return o;
}

// telha translúcida: cada faixa acompanha a inclinação do telhado. Faixa: [x0, x1, perto da cumeeira, perto do beiral, lado]
export function telhas(faixas, altura, tex) {
  const P = [], U = [], I = []; for (const [x0, x1, a, b, s] of faixas) { const k = P.length / 3; for (const [x, z, u, v] of [[x0, a, 0, 0], [x1, a, 1, 0], [x1, b, 1, (b - a) / 4], [x0, b, 0, (b - a) / 4]]) { P.push(x, altura(z), z * s); U.push(u, v); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, color: new T.Color(5.2, 4.6, 3.6) }));
}
