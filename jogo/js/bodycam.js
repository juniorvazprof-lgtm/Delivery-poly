// Lente da bodycam: a cena é desenhada em um alvo HDR e "estragada" aqui.
import * as T from 'three';

// 0 = desligado, 1 = padrão. O menu cria um controle para cada item.
// "jogo" foi calibrado por um gameplay do Bodycam; "real", por uma filmagem de treino.
// clima e guarda não têm controle próprio: 1 = casa escura e arma baixa quando não aponta.
export const estilos = {
  real: { olho: .3, tremor: .5, ruido: .3, exposicao: 1, cor: .7, sujeira: .6, folga: 1, borda: 0, clima: 0, guarda: 0 },
  jogo: { olho: 1, tremor: 1.2, ruido: .5, exposicao: .55, cor: 1, sujeira: 1, folga: 1, borda: 1, clima: 1, guarda: 1 }
};
export const cfg = { ...estilos.jogo };
export const nomes = { olho: 'Olho de peixe', tremor: 'Balanço', ruido: 'Ruído e compressão', exposicao: 'Exposição automática', cor: 'Cor lavada', sujeira: 'Sujeira e reflexo na lente', folga: 'Arma solta da câmera', borda: 'Aro preto' };

// Céu muito claro contra telhado escuro serrilha: a média das amostras acontece antes da exposição.
// Então a cena é gravada comprimida (c / (1 + máx/2)) e a lente desfaz ao ler. toneMappingExposure = 2 liga; os reflexos (PMREM) ficam de fora.
T.ShaderChunk.colorspace_fragment += '\nif(toneMappingExposure>1.5)gl_FragColor.rgb/=1.+.5*max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));';
T.ShaderChunk.common = 'uniform float toneMappingExposure;\n' + T.ShaderChunk.common;
const abrir = 'vec3 ab(vec3 c){c=max(c,0.);return c/(1.-.5*min(max(c.r,max(c.g,c.b)),1.86));}';

const vert = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

const lente = /* glsl */`
varying vec2 v;
uniform sampler2D cena, expo;
uniform vec2 res, giro, solto;
uniform float t, ang, olho, ruido, auto_, cor, dano, perda, sinal, borda, frio, limpo, sujeira, chiado, preto, cega, nevoa;
${abrir}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nq(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// marcas de dedo, pó e riscos finos no vidro; só aparecem quando a luz bate
float marcas(vec2 p){
  float d=smoothstep(.45,.85,nq(p*2.3+7.)*.65+nq(p*vec2(9.,5.)+3.)*.35)*.55;
  vec2 g=p*13.,i=floor(g); float a=h(i+11.),r=h(i+5.);
  d+=step(.8,a)*smoothstep(.16+r*.12,.0,length(fract(g)-.5-(vec2(r,a)-.5)*.5))*.9;
  vec2 q=mat2(.8,.6,-.6,.8)*p; d+=smoothstep(.965,1.,nq(vec2(q.x*70.,q.y*1.6)))*.5; return d;
}
vec3 forte(vec2 p,float l){vec2 k=step(abs(p-.5),vec2(.5));return max(ab(textureLod(cena,p,l).rgb)-1.1,0.)*k.x*k.y;}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
// projeção equidistante (fisheye) a partir da imagem retilínea; os cantos coincidem
vec2 dist(vec2 uv,float k){
  vec2 a=vec2(res.x/res.y,1.),p=(uv*2.-1.)*a/length(a);
  float r=max(length(p),1e-4),q=max(ang*k,.01);
  return p/r*tan(r*q)/tan(q)*length(a)/a*.5+.5;
}
void main(){
  vec2 uv=v; float r=length((v-.5)*vec2(res.x/res.y,1.))*2.;
  // ao levar dano as linhas escorregam por um instante
  float faixa=floor(uv.y*28.); uv.x+=(h(vec2(faixa,floor(t*24.)))-.5)*.06*sinal*step(.6,h(vec2(faixa*3.,floor(t*18.))));
  if(chiado>0.)uv.x+=(h(vec2(floor(uv.y*60.),floor(t*30.)))-.5)*.3*chiado*chiado+(h(vec2(floor(uv.y*7.),floor(t*13.)))-.5)*.12*chiado;
  // o sensor lê a imagem linha por linha: girar rápido entorta as verticais
  uv.x+=giro.x*(uv.y-.5)*1.6*min(olho,1.);
  vec3 c=vec3(0.);
  float ca=.006*olho*r*r;
  for(int i=0;i<9;i++){                       // desfoque de movimento
    vec2 g=giro*(float(i)/8.-.5);
    c.r+=ab(texture2D(cena,dist(uv,olho*(1.-ca))+g).rgb).r;
    c.g+=ab(texture2D(cena,dist(uv,olho)+g).rgb).g;
    c.b+=ab(texture2D(cena,dist(uv,olho*(1.+ca))+g).rgb).b;
  }
  c/=9.;
  vec2 u=dist(uv,olho);
  c=mix(c,ab(textureLod(cena,u,2.).rgb),smoothstep(.7,1.9,r)*.75*min(olho,1.));   // bordas da lente sem foco
  // compressão: a cor tem menos resolução que o brilho
  vec3 bl=ab(textureLod(cena,u,3.).rgb); const vec3 L=vec3(.2126,.7152,.0722);
  float y=dot(c,L); c=mix(c,bl*(y/max(dot(bl,L),1e-3)),.55*ruido*step(1e-3,dot(bl,L)));
  // com muito movimento falta banda: a imagem vira blocos, até o próximo quadro completo
  float mexe=smoothstep(.006,.034,length(giro))*(.45+.55*fract(t*1.4))*min(ruido*1.6,1.)*(1.-limpo);
  if(mexe>.01){vec2 nb=vec2(80.,80.*res.y/res.x),b=(floor(u*nb)+.5)/nb;vec3 q=ab(textureLod(cena,b,2.5).rgb);float det=abs(dot(q,L)-y)/(dot(q,L)+.05);float ql=dot(q,L);c=mix(c,q*(floor(sqrt(ql)*18.+.5)*floor(sqrt(ql)*18.+.5)/324.)/max(ql,1e-3),mexe*(1.-smoothstep(.25,.9,det))*step(.25,h(floor(u*nb)+floor(t*12.))));}
  // nitidez artificial de câmera barata
  c+=(y-dot(ab(textureLod(cena,u,1.5).rgb),L))*.45*min(auto_,1.);
  c=max(c,0.);
  // brilho espalhado pela lente
  c+=(ab(textureLod(cena,u,4.5).rgb)+ab(textureLod(cena,u,6.).rgb))*.035*max(auto_,olho);
  if(sujeira>0.){                             // luz forte acende a sujeira e cria reflexos do outro lado da lente
    vec2 o=1.-u; vec3 luz=forte(u,5.)+forte(u,6.5)*1.4;
    c+=luz*marcas(v*vec2(res.x/res.y,1.))*.16*sujeira;
    c+=(forte(mix(vec2(.5),o,.55),5.)*vec3(.5,.8,1.)*.02+forte(mix(vec2(.5),o,1.25),5.5)*vec3(1.,.6,.35)*.02+forte(mix(vec2(.5),u,-.28),4.)*vec3(.45,1.,.6)*.014)*sujeira;
    c+=(forte(u+vec2(.09,0.),4.)+forte(u-vec2(.09,0.),4.)+(forte(u+vec2(.2,0.),5.)+forte(u-vec2(.2,0.),5.))*.6)*vec3(.55,.75,1.)*.02*sujeira;
  }
  vec4 ex=texture2D(expo,vec2(.5)); float media=ex.a;   // r, b: cor da luz; z: brilho de agora; a: brilho a que a câmera já se acostumou
  vec3 luzm=media*vec3(ex.r,(1.-.2126*ex.r-.0722*ex.g)/.7152,ex.g);
  // dentro da fumaça só sobra um cinza que se mexe devagar
  if(nevoa>0.)c=mix(c,vec3(media)*(.86+.3*nq(v*vec2(3.,2.)+vec2(t*.22,t*.13))),nevoa*.88);
  // balanço de branco automático: corrige só parte da cor da luz, e com atraso
  vec3 wb=clamp(vec3(media)/max(luzm,1e-3),.7,1.5); c*=mix(vec3(1.),wb,.38*min(auto_*1.6,1.));
  // mudou de luz de repente: estoura no claro e cega no escuro até o sensor alcançar. Parado, não muda nada; o escuro tem limite para dar para jogar
  float salto=log(max(ex.z,.01)/max(media,.01)); salto=sign(salto)*max(abs(salto)-.22,0.);
  float expos=pow(clamp(.25/max(media,.02),.3,6.),min(auto_,1.))*exp(clamp(salto*2.4*min(auto_,1.),-.5,1.35)); c*=expos;
  // granada de luz: o sensor satura inteiro e volta do escuro para o claro, com as partes claras por último
  if(cega>0.){vec3 bor=ab(textureLod(cena,u,3.5).rgb)*expos;c=mix(c,bor,min(1.,cega*1.6))*(1.+cega*cega*14.)+cega*cega*cega*9.;}
  c*=1.-.42*olho*smoothstep(.55,2.,r);
  c=aces(c*1.05);
  y=dot(c,L);
  c=mix(c,mix(vec3(y),c,.55)*vec3(1.,1.,.985)*.93+.02,min(cor,1.));
  c*=mix(vec3(1.),mix(vec3(.9,.99,1.14),vec3(1.,1.01,1.03),smoothstep(.1,.9,y)),frio);
  c=pow(c,vec3(1./2.2));
  float n=h(gl_FragCoord.xy+fract(t)*917.)-.5, nb=h(floor(gl_FragCoord.xy/3.)+fract(t*.7)*531.)-.5;
  c+=(n*.075+nb*.045)*ruido*(1.25-y)*(1.-.5*limpo);
  c=mix(c,vec3(y*.7,y*.08,y*.06),dano*smoothstep(.3,1.8,r)*.8);
  // vida perdida tira a cor da imagem
  c=mix(c,vec3(dot(c,L))*(1.-.22*perda*smoothstep(.5,1.9,r)),min(1.,perda*1.15));
  // sinal perdido: chiado de linha em linha até cobrir tudo, e o corte
  if(chiado>0.){
    vec2 q=floor(v*vec2(560.,560.*res.y/res.x)); float s=h(q+vec2(fract(t*1.37)*913.,h(vec2(q.y,floor(t*30.)))*71.)),b=.7+.3*smoothstep(.0,.3,abs(fract(v.y*1.2+t*.8)-.5)),
      l=step(1.-chiado,h(vec2(floor(v.y*46.),floor(t*22.)))*.7+.3*h(vec2(floor(v.y*9.),floor(t*11.))));
    c=mix(c,vec3(s*s*.9+.04)*vec3(.96,1.,1.04)*b,clamp(chiado*chiado*chiado+l*chiado*.9,0.,1.));
  }
  c*=1.-preto;
  // aro preto da lente
  vec2 k=abs((v+solto)*2.-1.); float aro=pow(k.x,2.6)+pow(k.y/1.2,2.6);
  c*=1.-borda*smoothstep(vec3(1.03,1.01,.995),vec3(1.2,1.18,1.165),vec3(aro));     // borda levemente avermelhada
  // a parede de dentro do aro pega a luz forte que entra de lado
  if(borda>0.){vec3 l=max(ab(textureLod(cena,clamp(mix(vec2(.5),u,.93),0.,1.),4.5).rgb)*expos-.75,0.); c+=min(l,1.6)*vec3(1.,.62,.4)*borda*(1.-preto)*(1.-chiado)*smoothstep(.93,1.1,aro)*(1.-smoothstep(1.1,1.34,aro))*.2;}
  gl_FragColor=vec4(c,1.);
}`;

export class Bodycam {
  constructor(renderer) {
    this.r = renderer;
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.e = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType }));   // rgb: cor média, a: brilho médio
    const U = v => ({ value: v });
    this.u = { cena: U(this.rt.texture), expo: U(null), res: U(new T.Vector2(1, 1)), giro: U(new T.Vector2()), solto: U(new T.Vector2()), t: U(0), ang: U(1), olho: U(1), ruido: U(1), auto_: U(1), cor: U(1), dano: U(0), perda: U(0), sinal: U(0), borda: U(1), frio: U(1), limpo: U(0), sujeira: U(1), chiado: U(0), preto: U(0), cega: U(0), nevoa: U(0) };
    this.final = new T.ShaderMaterial({ vertexShader: vert, fragmentShader: lente, uniforms: this.u, depthTest: false });
    this.media = new T.ShaderMaterial({
      vertexShader: vert, depthTest: false, uniforms: { cena: this.u.cena, ant: U(null), sobe: U(1), desce: U(1), agora: U(1), lod: U(8) },
      fragmentShader: `uniform sampler2D cena,ant;uniform float sobe,desce,agora,lod;${abrir}void main(){vec4 s=vec4(0.);
      for(int i=0;i<9;i++){vec2 p=vec2(float(i%3)*.25+.25,float(i/3)*.2+.15);vec3 q=min(ab(textureLod(cena,p,lod).rgb),4.);s+=vec4(q,dot(q,vec3(.2126,.7152,.0722)));}
      s/=9.;float m=max(s.a,1e-3);vec4 a=texture2D(ant,vec2(.5));gl_FragColor=vec4(mix(a.rg,min(s.rb/m,4.),min(1.,desce*.6)),mix(a.b,s.a,agora),exp(mix(log(max(a.a,1e-3)),log(m),min(1.,s.a>a.a?sobe:desce))));}`
    });
    this.tela = new T.Mesh(new T.PlaneGeometry(2, 2), this.final); this.tela.frustumCulled = false;
    this.mola = [0, 0, 0, 0]; this.s = new T.Scene().add(this.tela); this.cam = new T.Camera(); this.primeiro = true;
  }
  tamanho(w, h, escala) {
    this.rt.setSize(Math.round(w * escala), Math.round(h * escala));
    this.media.uniforms.lod.value = Math.max(0, Math.log2(Math.max(w, h) * escala) - 2);
  }
  render(cena, camera, dt, { ligada, giroX, giroY, dano, perda = 0, sinal, limpo = 0, chiado = 0, preto = 0, cega = 0, nevoa = 0, tranco = 0, sobre = null }) {
    const u = this.u, on = ligada ? 1 : 0, r = this.r;
    r.getDrawingBufferSize(u.res.value);
    u.t.value = (u.t.value + dt) % 100;
    u.ang.value = Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * Math.hypot(1, camera.aspect));
    u.olho.value = cfg.olho * on; u.ruido.value = cfg.ruido * on; u.auto_.value = cfg.exposicao * on; u.cor.value = cfg.cor * on; u.borda.value = Math.min(1, cfg.borda) * on;
    u.frio.value = cfg.clima * on; u.limpo.value = limpo; u.chiado.value = chiado; u.preto.value = preto; u.cega.value = cega; u.nevoa.value = nevoa; u.sujeira.value = cfg.sujeira * on; u.dano.value = dano; u.perda.value = perda; u.sinal.value = sinal * on;
    u.giro.value.set(T.MathUtils.clamp(giroX, -.05, .05), T.MathUtils.clamp(giroY, -.05, .05)).multiplyScalar(on * (.8 + cfg.olho * .9));
    // o aro é uma peça encaixada na frente da lente: fica para trás no giro, pula na pancada e volta tremendo
    const m = this.mola, h = Math.min(dt, .04), n = u.solto.value; for (const [i, alvo] of [[0, -giroX * .55], [1, -giroY * .55 + tranco * .11]]) for (let q = 0; q < 2; q++) { m[i] += ((T.MathUtils.clamp(alvo, -.018, .018) - m[i + 2]) * 900 - m[i] * 17) * h / 2; m[i + 2] = T.MathUtils.clamp(m[i + 2] + m[i] * h / 2, -.022, .022); } n.set(m[2], m[3]).multiplyScalar(on * Math.min(1, cfg.tremor));
    r.toneMappingExposure = 2; r.setRenderTarget(this.rt); r.render(cena, camera); r.toneMappingExposure = 1;
    // a câmera demora a se adaptar: escurece rápido, clareia devagar
    const [a, b] = this.e; this.tela.material = this.media;
    this.media.uniforms.ant.value = a.texture; this.media.uniforms.sobe.value = this.primeiro ? 1 : 1 - Math.exp(-dt * 2.6); this.media.uniforms.agora.value = this.primeiro ? 1 : 1 - Math.exp(-dt * 14); this.media.uniforms.desce.value = this.primeiro ? 9 : 1 - Math.exp(-dt * 1.9); this.primeiro = false;
    r.setRenderTarget(b); r.render(this.s, this.cam); this.e.reverse();
    u.expo.value = b.texture; this.tela.material = this.final;
    r.setRenderTarget(null); r.render(this.s, this.cam);
    // o que precisa ser lido vai por cima da lente, na resolução da tela, com a mesma curvatura
    if (sobre) { sobre.ang.value = u.ang.value; sobre.olho.value = u.olho.value; sobre.aspecto.value = u.res.value.x / u.res.value.y; r.autoClear = false; r.clearDepth(); r.render(sobre.cena, camera); r.autoClear = true; }
  }
}
