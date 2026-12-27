// Imagem do oculos: lente, tom, ruido do video analogico e OSD por cima.
import * as T from '../vendor/three.js';
import { nivel } from './config.js';
import { G } from './noite.js';
let alvo, quad, cam, cena; export const U = { term: G.uTerm, pal: { value: 0 }, t: { value: null }, o: { value: null }, uT: { value: 0 }, sinal: { value: 1 }, lente: { value: 1 }, analog: { value: 1 }, flash: { value: 0 }, asp: { value: 1 }, veOsd: { value: 1 }, tam: { value: new T.Vector2() }, ferido: { value: 0 }, noite: G.uNoite, corte: { value: 0 }, motor: { value: 0 }, expo: { value: 1 }, escuro: { value: 0 }, mov: { value: new T.Vector3() } };
export function criar() {
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); cena = new T.Scene(); quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D t,o; uniform float uT,sinal,lente,analog,flash,asp,veOsd,ferido,term,pal,noite,corte,motor,expo,escuro; uniform vec2 tam; uniform vec3 mov;
    float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float onda(float y, float s){ float i = floor(y), f = fract(y); return mix(h(vec2(i,s)), h(vec2(i+1.,s)), f*f*(3.-2.*f)); }
    vec3 aces(vec3 x){ x *= .82; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    // sensor termico: pontos grandes, halo em volta do que queima e a paleta escolhida
    vec3 termica(vec2 w, vec2 u, float tq){ vec2 r = vec2(floor(430.*asp),430.); vec2 g = (floor(w*r)+.5)/r; float y = mix(texture2D(t,g).r, texture2D(t,w).r, .45), a = 0.; for (int i = 0; i < 6; i++) { float f = float(i)*1.0472; vec2 o = vec2(cos(f)/asp, sin(f)); a += min(texture2D(t,w+o*.009).r,1.6) + min(texture2D(t,w+o*.022).r,1.6)*.6; } y = min(y,1.3) + max(0., a/9.6-.5)*.4;
      y = clamp((y-.05)*1.12,0.,1.); y += (h(floor(u*r)+tq*.71)-.5)*.045 + (h(vec2(floor(u.x*r.x),7.))-.5)*.016; y = clamp(y,0.,1.);
      if (pal < .5) return vec3(y)*vec3(.97,1.,1.); if (pal < 1.5) return vec3(1.-y)*vec3(.95,.97,.95); return clamp(vec3(smoothstep(.08,.55,y)*1.05, smoothstep(.42,.92,y), smoothstep(.0,.28,y)*.55*(1.-smoothstep(.38,.62,y)) + smoothstep(.86,1.,y)*.85),0.,1.); }
    const vec3 LU = vec3(.3,.59,.11);
    vec3 tom(vec2 p, float vin){ vec3 c = max(texture2D(t,p).rgb,0.)*vin*expo; return pow(aces(c*(1.+flash*6.)+flash*.8), vec3(1./2.2)); }
    // borrao da exposicao: cresce para as bordas com a velocidade e acompanha o giro; pontos com alfa zero (o proprio drone) ficam nitidos
    vec3 borra(vec3 c, vec2 p, float vin, float r2){ vec2 d = (p-.5)*(.036*mov.x*smoothstep(.14,.95,r2)) + vec2(mov.y,mov.z*asp)*.0065; if (dot(d,d) < 3e-6 || texture2D(t,p).a < .5) return c; float n = 1.; float j = h(gl_FragCoord.xy*.377+fract(uT)*7.)-.5; for (int i = 0; i < 5; i++) { vec2 o = p+d*(float(i)-2.+j)*.5; float a = step(.5,texture2D(t,o).a); c += tom(o,vin)*a; n += a; } return c/n; }
    // sem portadora: o receptor desenha faixas pretas e brancas. As grandes mudam devagar (nada de piscar a tela toda); so os riscos correm
    vec3 faixas(vec2 u, float T){ float g = floor(T*2.2), f = floor(T*12.), li = floor(u.y*288.), y = u.y + .03*sin(g*2.3), b = floor(y*7.+h(vec2(g,2.))*4.), tp = h(vec2(b,g)), k = .03;
      float fina = floor(u.y*150.+h(vec2(f,4.))*9.), a = h(vec2(fina,f)), x0 = h(vec2(fina,f+3.)), x1 = h(vec2(fina,f+7.)), tr = a > .55 ? 1. : step(min(x0,x1),u.x)*step(u.x,max(x0,x1)); float risco = step(tp > .5 ? .38 : tp > .22 ? .66 : .88, h(vec2(fina*1.7,f+1.)))*tr;
      if (tp > .80) { k = .80; vec2 c = vec2(floor(u.x*150.*asp),floor(u.y*150.)); k = mix(k, .04, step(.70,h(c+f))*step(.45,h(vec2(c.y,f)))); } else k = mix(k, .82, risco); k = mix(k, .34, step(.93,h(vec2(floor(y*34.),g+5.)))); k += (h(vec2(floor(u.x*300.),li)+f)-.5)*.05; return vec3(k)*vec3(.97,1.,1.); }
    // Video analogico como chega ao oculos: com sinal bom e limpo, so mole e com contorno; o sinal falha em faixas, a cor puxa
    // para verde e rosa, o contraste some e o letreiro se desfaz junto. No impacto corta de uma vez.
    void main(){ float q = 1.-sinal, tq = mod(floor(uT*25.),997.), li = floor(u.y*288.), cai = step(.0001,corte), an = step(.5,analog); if (an > .5) { q = clamp((q-.15)/.80,0.,1.); if (corte > .05) { gl_FragColor = vec4(faixas(u, corte > 5. ? 3.3 : corte)*(1.-escuro),1.); return; } } q = mix(q, .55, cai);
      vec2 v = u; float faixa = onda(u.y*5.-uT*.9, 3.)*.6+onda(u.y*14.+uT*2.3, floor(uT*5.))*.4, ruim = smoothstep(.62-.62*q, 1.02-.62*q, faixa)*smoothstep(.0,.22,q), rola = 0.;
      if (an > .5) { float r = smoothstep(.12,1.,q); v.x += (h(vec2(li*.013,tq))-.5)*.006*r + (h(vec2(li,tq))-.5)*.022*ruim + step(1.-.30*r, h(vec2(floor(u.y*11.+uT*2.3),tq*.37)))*(h(vec2(floor(u.y*48.),tq))-.5)*.09*r*r + exp(-(1.-u.y)*20.)*.09*r*r*sin(uT*13.+u.y*9.);
        rola = step(.90, h(vec2(floor(uT*2.2),3.)))*smoothstep(.70,.9,q)*fract(uT*2.2); v.y = fract(v.y+rola);
        // sincronismo perdido no impacto: a imagem se parte em faixas inteiras, deslocadas e repetidas, com o pente do entrelacado
        float fx = floor(u.y*6.+h(vec2(tq,5.))*3.); v.y = mix(v.y, fract(v.y*2.3+h(vec2(tq,8.))), cai); v.x = mix(v.x, fract(v.x+(h(vec2(fx,tq))-.5)*.45+(mod(li,2.)-.5)*.02), cai); }
      else if (q > .3) { vec2 b = vec2(28.*asp,28.), g = floor(u*b); if (h(g+floor(uT*7.)) < (q-.3)*.9) { vec2 f = vec2(200.*asp,200.); v = (floor(u*f/6.)*6.+3.)/f; v.x += (h(vec2(g.y,floor(uT*7.)))-.5)*.05*q; } }
      vec2 c = (v-.5)*vec2(asp,1.); float r2 = dot(c,c)/(.25*(asp*asp+1.)); vec2 w = (v-.5)*mix(1., .80+.20*r2, lente)+.5; float vin = mix(1., 1.-.42*r2*r2, lente);
      vec3 k; if (term > .5) { k = termica(w,u,tq); k = mix(k, vec3(1.), flash*.5); }
      else if (an < .5) { vec2 ca = (v-.5)*.0032*lente*r2; k = vec3(tom(w+ca,vin).r, tom(w,vin).g, tom(w-ca,vin).b); k = borra(k,w,vin,r2); k = mix(k, k*k*(3.-2.*k), .22); }
      else { vec2 e = vec2(1./(400.*asp),0.); vec3 a = borra(tom(w,vin),w,vin,r2), b = tom(w-e,vin), d = tom(w+e,vin), f = tom(w-e*4.,vin), g = tom(w+e*3.,vin); float ya = dot(a,LU), yb = dot(b,LU), yd = dot(d,LU), y = ya*.62+(yb+yd)*.19; y += clamp((ya-(yb+yd+dot(f,LU)+dot(g,LU))*.25)*1.25*(1.-.7*smoothstep(.2,1.,r2)*min(1.,mov.x)),-.20,.22);
        y = clamp(y*1.10-.02,0.,1.); y = mix(y, y*y*(3.-2.*y), .22); vec3 cr = (b+d+f+g+a)*.2; float yc = dot(cr,LU); vec2 uv = vec2(cr.b,cr.r)-yc;
        float an2 = (onda(u.y*4.-uT*1.1, floor(uT*6.))-.5)*1.5*smoothstep(.25,.6,q) + (mod(li,2.)-.5)*.10, co = cos(an2), se = sin(an2); uv = vec2(uv.x*co-uv.y*se, uv.x*se+uv.y*co)*(.74-.45*noite)*(1.-.75*smoothstep(.35,.95,q));
        uv += (vec2(h(vec2(floor(u.x*52.),floor(li/3.))+tq), h(vec2(floor(u.x*47.),floor(li/3.)+9.)+tq))-.5)*(.016+.03*noite) + (vec2(h(vec2(floor(u.x*13.+h(vec2(li,tq))*5.),li)+tq), h(vec2(floor(u.x*13.+h(vec2(li,tq))*5.),li+9.)+tq))-.5)*(.05*q+.15*ruim*smoothstep(.1,.6,q)); y = mix(y, .52+(y-.52)*.35, smoothstep(.12,.85,q)*.85); y = mix(y, .50, ruim*.42);
        k = vec3(y)*vec3(.985,1.,.975) + vec3(uv.y, -(.3*uv.y+.11*uv.x)/.59, uv.x); k = k*vec3(.93,.93,.945)+.045; }
      // o letreiro nasce no drone: rasga e some junto com a imagem
      vec4 s = texture2D(o, vec2(v.x,v.y)); k = mix(k, s.rgb/max(s.a,.01), s.a*veOsd*(an > .5 ? .95*(1.-.8*ruim) : 1.));
      if (an > .5) { float x = u.x*330.*asp, n = mix(h(vec2(floor(x),li)+tq), h(vec2(floor(x*.38),li)+tq*1.7), .45)-.5, r = q*q; float y = n*(.034+.085*noite+.10*q+.36*ruim); y += sin((u.x*asp+u.y)*88.-uT*(20.+motor*70.))*.011*(.25+motor);
        float cel = u.x*8.+h(vec2(li,tq))*8., ri = step(1.-(.0003+.020*r+.05*ruim*q), h(vec2(floor(cel)+li*3.1,tq*1.3))), sg = h(vec2(li*1.7,floor(cel)+tq)) > .38 ? .85 : -.7; y += ri*sg*exp(-fract(cel)*(4.5-2.5*q));
        float nv = smoothstep(.70,1.12,q)*(.35+.65*ruim); float ne = mix(h(vec2(floor(x*.8),li)+tq*1.37), h(vec2(floor(x*.24),li)+tq*2.1), .4); ne = clamp((ne-.5)*1.5+.40+.07*sin(u.y*5.+uT*8.),0.,1.);
        k = mix(k+y, vec3(ne)*vec3(.94,.98,1.), nv); k *= 1.-.05*mod(li+tq,2.)*step(500.,tam.y); k *= 1.-smoothstep(.028,.0,abs(fract(u.y+rola)-.0))*step(.001,rola); }
      else k *= 1.-smoothstep(.10,.22,corte);
      k = mix(k, vec3(k.r*1.1+.18,k.g*.5,k.b*.45), ferido*.4*r2); gl_FragColor = vec4(k*(1.-escuro),1.); }` })); cena.add(quad); quad.frustumCulled = false;
}
export function tamanho(rend, w, h, k) { const n = nivel(), d = Math.min(devicePixelRatio || 1, n.dpr); rend.setPixelRatio(d); rend.setSize(w, h, false); const W = Math.max(2, Math.round(w * d * n.escala * k)), A = Math.max(2, Math.round(h * d * n.escala * k)); alvo?.dispose(); alvo = new T.WebGLRenderTarget(W, A, { type: T.HalfFloatType, samples: n.msaa }); U.t.value = alvo.texture; U.asp.value = w / h; U.tam.value.set(w * d, h * d); }
// parado = o drone ja nao existe: fica o ultimo quadro que chegou
export function desenha(rend, c, k, parado) { if (!parado) { rend.setRenderTarget(alvo); rend.render(c, k); } rend.setRenderTarget(null); rend.render(cena, cam); }
