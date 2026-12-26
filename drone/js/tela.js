// Imagem do oculos: lente, tom, ruido do video analogico e OSD por cima.
import * as T from '../vendor/three.js';
import { nivel } from './config.js';
let alvo, quad, cam, cena; export const U = { t: { value: null }, o: { value: null }, uT: { value: 0 }, sinal: { value: 1 }, lente: { value: 1 }, analog: { value: 1 }, flash: { value: 0 }, asp: { value: 1 }, veOsd: { value: 1 }, tam: { value: new T.Vector2() }, ferido: { value: 0 } };
export function criar() {
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); cena = new T.Scene(); quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D t,o; uniform float uT,sinal,lente,analog,flash,asp,veOsd,ferido; uniform vec2 tam;
    float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    vec3 aces(vec3 x){ x *= .82; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ float q = 1.-sinal, linha = floor(u.y*300.), tq = floor(uT*30.); vec2 v = u; float forte = q*q;
      float rasgo = (h(vec2(linha*.013,tq))-.5)*.006*q + step(.93-.25*q, h(vec2(floor(u.y*14.+uT*3.),tq*.37)))*(h(vec2(floor(u.y*60.),tq))-.5)*.10*forte*step(.12,q); v.x += rasgo; v.y += step(.985, h(vec2(floor(uT*6.),3.)))*forte*.14*step(.45,q);
      vec2 c = (v-.5)*vec2(asp,1.); float r2 = dot(c,c)/(.25*(asp*asp+1.)); vec2 w = (v-.5)*mix(1., .80+.20*r2, lente)+.5;
      vec2 ca = (v-.5)*.0032*lente*r2; vec3 k = vec3(texture2D(t,w+ca).r, texture2D(t,w).g, texture2D(t,w-ca).b);
      if (analog > .5) { vec2 e = vec2(1.1/640.,0.); vec3 b = (texture2D(t,w+e).rgb + texture2D(t,w-e).rgb)*.5; float y = dot(k,vec3(.3,.59,.11)); k = mix(k, b + (y - dot(b,vec3(.3,.59,.11))), .6); }
      k *= mix(1., 1.-.34*r2*r2, lente); k = aces(k*(1.+flash*6.)+flash*.8); k = pow(k, vec3(1./2.2)); float l = dot(k,vec3(.3,.59,.11)); k = mix(k, k*k*(3.-2.*k), .22);
      if (analog > .5) { k = mix(vec3(l), k, .88-.8*smoothstep(.3,.85,q)); k = k*.96+.02; k += (h(u*tam*.37+tq*.71)-.5)*(.045+.12*q); k *= 1.-.035*sin(u.y*tam.y*1.5708); }
      float neve = h(floor(u*vec2(420.*asp,300.))+tq*1.37); float mn = smoothstep(.25,1.05,q)*(.35+.65*h(vec2(floor(u.y*22.),tq))) + step(1.-forte*.35,h(vec2(linha,tq*1.9)))*.6*q; k = mix(k, vec3(neve*.85), clamp(mn,0.,.97)); k = mix(k, vec3(k.r*1.1+.18,k.g*.5,k.b*.45), ferido*.5*r2);
      vec4 s = texture2D(o, vec2(u.x+rasgo*.8,u.y)); k = mix(k, s.rgb/max(s.a,.01), s.a*veOsd*(1.-.7*smoothstep(.75,1.,q))); gl_FragColor = vec4(k,1.); }` })); cena.add(quad); quad.frustumCulled = false;
}
export function tamanho(rend, w, h, k) { const n = nivel(), d = Math.min(devicePixelRatio || 1, n.dpr); rend.setPixelRatio(d); rend.setSize(w, h, false); const W = Math.max(2, Math.round(w * d * n.escala * k)), A = Math.max(2, Math.round(h * d * n.escala * k)); alvo?.dispose(); alvo = new T.WebGLRenderTarget(W, A, { type: T.HalfFloatType, samples: n.msaa }); U.t.value = alvo.texture; U.asp.value = w / h; U.tam.value.set(w * d, h * d); }
export function desenha(rend, c, k) { rend.setRenderTarget(alvo); rend.render(c, k); rend.setRenderTarget(null); rend.render(cena, cam); }
