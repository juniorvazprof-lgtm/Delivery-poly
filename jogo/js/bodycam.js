// Lente da bodycam: a cena é desenhada em um alvo HDR e "estragada" aqui.
import * as T from 'three';

// 0 = desligado, 1 = padrão. O menu cria um controle para cada item.
// "jogo" foi calibrado por um gameplay do Bodycam; "real", por uma filmagem de treino.
// clima e guarda não têm controle próprio: 1 = casa escura e arma baixa quando não aponta.
export const estilos = {
  real: { olho: .3, tremor: .5, ruido: .3, exposicao: 1, cor: .7, folga: 1, borda: 0, clima: 0, guarda: 0 },
  jogo: { olho: 1, tremor: 1.2, ruido: .5, exposicao: .55, cor: 1, folga: 1, borda: 1, clima: 1, guarda: 1 }
};
export const cfg = { ...estilos.jogo };
export const nomes = { olho: 'Olho de peixe', tremor: 'Balanço', ruido: 'Ruído e compressão', exposicao: 'Exposição automática', cor: 'Cor lavada', folga: 'Arma solta da câmera', borda: 'Aro preto' };

const vert = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

const lente = /* glsl */`
varying vec2 v;
uniform sampler2D cena, expo;
uniform vec2 res, giro;
uniform float t, ang, olho, ruido, auto_, cor, dano, perda, sinal, borda, frio, morte;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
// projeção equidistante (fisheye) a partir da imagem retilínea; os cantos coincidem
vec2 dist(vec2 uv,float k){
  vec2 a=vec2(res.x/res.y,1.),p=(uv*2.-1.)*a/length(a);
  float r=max(length(p),1e-4),q=max(ang*k,.01);
  return p/r*tan(r*q)/tan(q)*length(a)/a*.5+.5;
}
void main(){
  vec2 uv=v; float r=length((v-.5)*vec2(res.x/res.y,1.))*2.;
  if(morte>0.){                               // câmera desconectada: faixas de estática
    float q=floor(t*9.),y0=fract(v.y+h(vec2(q,3.))*.6),b=floor(y0*4.+h(vec2(q,1.))*1.5),f=h(vec2(b,q)),bar=h(vec2(floor(v.x*150.),b+q));
    float g=f>.8?bar*.75:f>.45?.12+bar*.16:.05+h(gl_FragCoord.xy+t)*.05; g*=step(.02,fract(y0*4.)); g+=step(.985,h(vec2(floor(v.x*60.),q+b)))*.3;
    gl_FragColor=vec4(vec3(g),1.); return;
  }
  // ao levar dano a imagem quebra em blocos e as linhas escorregam
  if(sinal>.45){vec2 b=vec2(64.,64.*res.y/res.x); uv=(floor(uv*b)+.5)/b;}
  float faixa=floor(uv.y*28.); uv.x+=(h(vec2(faixa,floor(t*24.)))-.5)*.09*sinal*step(.6,h(vec2(faixa*3.,floor(t*18.))));
  vec3 c=vec3(0.);
  float ca=.006*olho*r*r;
  for(int i=0;i<9;i++){                       // desfoque de movimento
    vec2 g=giro*(float(i)/8.-.5);
    c.r+=texture2D(cena,dist(uv,olho*(1.-ca))+g).r;
    c.g+=texture2D(cena,dist(uv,olho)+g).g;
    c.b+=texture2D(cena,dist(uv,olho*(1.+ca))+g).b;
  }
  c/=9.;
  vec2 u=dist(uv,olho);
  c=mix(c,textureLod(cena,u,2.).rgb,smoothstep(.7,1.9,r)*.75*min(olho,1.));   // bordas da lente sem foco
  // compressão: a cor tem menos resolução que o brilho
  vec3 bl=textureLod(cena,u,3.).rgb; const vec3 L=vec3(.2126,.7152,.0722);
  float y=dot(c,L); c=mix(c,bl*(y/max(dot(bl,L),1e-3)),.55*ruido*step(1e-3,dot(bl,L)));
  // nitidez artificial de câmera barata
  c+=(y-dot(textureLod(cena,u,1.5).rgb,L))*.45*min(auto_,1.);
  c=max(c,0.);
  // brilho espalhado pela lente
  c+=(textureLod(cena,u,4.5).rgb+textureLod(cena,u,6.).rgb)*.035*max(auto_,olho);
  float media=texture2D(expo,vec2(.5)).r;
  c*=pow(clamp(.25/max(media,.02),.3,6.),min(auto_,1.));
  c*=1.-.42*olho*smoothstep(.55,2.,r);
  c=aces(c*1.05);
  y=dot(c,L);
  c=mix(c,mix(vec3(y),c,.55)*vec3(1.,1.,.985)*.93+.02,min(cor,1.));
  c*=mix(vec3(1.),mix(vec3(.9,.99,1.14),vec3(1.,1.01,1.03),smoothstep(.1,.9,y)),frio);
  c=pow(c,vec3(1./2.2));
  float n=h(gl_FragCoord.xy+fract(t)*917.)-.5, nb=h(floor(gl_FragCoord.xy/3.)+fract(t*.7)*531.)-.5;
  c+=(n*.075+nb*.045)*ruido*(1.25-y);
  c=mix(c,vec3(y*.7,y*.08,y*.06),dano*smoothstep(.3,1.8,r)*.8);
  // vida perdida tira a cor da imagem
  c=mix(c,vec3(dot(c,L))*(1.-.22*perda*smoothstep(.5,1.9,r)),min(1.,perda*1.15));
  // aro preto da lente
  vec2 k=abs(v*2.-1.); float aro=pow(k.x,2.6)+pow(k.y/1.2,2.6);
  c*=1.-borda*smoothstep(vec3(1.03,1.01,.995),vec3(1.2,1.18,1.165),vec3(aro));     // borda levemente avermelhada
  gl_FragColor=vec4(c,1.);
}`;

export class Bodycam {
  constructor(renderer) {
    this.r = renderer;
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.e = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType }));
    const U = v => ({ value: v });
    this.u = { cena: U(this.rt.texture), expo: U(null), res: U(new T.Vector2(1, 1)), giro: U(new T.Vector2()), t: U(0), ang: U(1), olho: U(1), ruido: U(1), auto_: U(1), cor: U(1), dano: U(0), perda: U(0), sinal: U(0), borda: U(1), frio: U(1), morte: U(0) };
    this.final = new T.ShaderMaterial({ vertexShader: vert, fragmentShader: lente, uniforms: this.u, depthTest: false });
    this.media = new T.ShaderMaterial({
      vertexShader: vert, depthTest: false, uniforms: { cena: this.u.cena, ant: U(null), k: U(1), lod: U(8) },
      fragmentShader: `uniform sampler2D cena,ant;uniform float k,lod;void main(){float s=0.;
      for(int i=0;i<9;i++){vec2 p=vec2(float(i%3)*.25+.25,float(i/3)*.2+.15);s+=min(dot(textureLod(cena,p,lod).rgb,vec3(.2126,.7152,.0722)),4.);}
      gl_FragColor=vec4(mix(texture2D(ant,vec2(.5)).r,s/9.,k));}`
    });
    this.tela = new T.Mesh(new T.PlaneGeometry(2, 2), this.final); this.tela.frustumCulled = false;
    this.s = new T.Scene().add(this.tela); this.cam = new T.Camera(); this.primeiro = true;
  }
  tamanho(w, h, escala) {
    this.rt.setSize(Math.round(w * escala), Math.round(h * escala));
    this.media.uniforms.lod.value = Math.max(0, Math.log2(Math.max(w, h) * escala) - 2);
  }
  render(cena, camera, dt, { ligada, giroX, giroY, dano, perda = 0, sinal, morte }) {
    const u = this.u, on = ligada ? 1 : 0, r = this.r;
    r.getDrawingBufferSize(u.res.value);
    u.t.value = (u.t.value + dt) % 100;
    u.ang.value = Math.atan(Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * Math.hypot(1, camera.aspect));
    u.olho.value = cfg.olho * on; u.ruido.value = cfg.ruido * on; u.auto_.value = cfg.exposicao * on; u.cor.value = cfg.cor * on; u.borda.value = Math.min(1, cfg.borda) * on;
    u.frio.value = cfg.clima * on; u.morte.value = morte; u.dano.value = dano; u.perda.value = perda; u.sinal.value = sinal * on;
    u.giro.value.set(T.MathUtils.clamp(giroX, -.05, .05), T.MathUtils.clamp(giroY, -.05, .05)).multiplyScalar(on * (.8 + cfg.olho * .9));
    r.setRenderTarget(this.rt); r.render(cena, camera);
    // a câmera demora a se adaptar: escurece rápido, clareia devagar
    const [a, b] = this.e; this.tela.material = this.media;
    this.media.uniforms.ant.value = a.texture; this.media.uniforms.k.value = this.primeiro ? 1 : 1 - Math.exp(-dt * 1.3); this.primeiro = false;
    r.setRenderTarget(b); r.render(this.s, this.cam); this.e.reverse();
    u.expo.value = b.texture; this.tela.material = this.final;
    r.setRenderTarget(null); r.render(this.s, this.cam);
  }
}
