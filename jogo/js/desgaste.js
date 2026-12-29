// Desgaste da favela no próprio material: limo que escorre, umidade que sobe do chão, tinta descascada, sujeira, poças e detritos.
// Tudo sai de três texturas que se repetem e da altura do piso, então não pesa em geometria nem em arquivo.
import * as T from 'three';

const CASCA = /^(tinta|azul|rosa|verde|amarelo|laranja|branco|celeste|vermelho|terra|reboco)$/, PISO = /^(cimento|calcada|asfalto|quadra|mosaico|xadrez|piso|saibro)$/;
export const tipo = n => n === 'moveis' ? 3 : PISO.test(n) ? 2 : CASCA.test(n) ? 0 : 1;

// altura do piso em volta de cada ponto, inclusive um pouco para dentro das paredes
export function alturas({ n }, chao, min, passo) {
  const a = new Uint16Array(n * n); let v = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) v[j * n + i] = chao(min + (i + .5) * passo, min + (j + .5) * passo, -99);
  for (let k = 0; k < 6; k++) { const w = v.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const o = j * n + i; if (v[o] > -50) continue; let s = 0, c = 0; for (const d of [1, -1, n, -n]) if (v[o + d] > -50) { s += v[o + d]; c++; } if (c) w[o] = s / c; } v = w; }
  for (let i = 0; i < a.length; i++) a[i] = T.DataUtils.toHalfFloat(v[i] > -50 ? v[i] : -4); const t = new T.DataTexture(a, n, n, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

const TOPO = /* glsl */`
uniform sampler2D uGa,uAl,uSu,uDe,uTj;uniform vec3 uSolD;varying vec3 vPw,vNw;varying vec2 vGa;float molhado=0.,aspero=1.;
float faixa(float a,float b,float x){return smoothstep(a,b,x);}`;
const COR = t => /* glsl */`
vec3 Ng=normalize(vNw);float deit=step(.7,abs(Ng.y));vec2 cx=vPw.xz*.01+.5;
vec2 pw=${t === 3 ? 'vec2(vPw.x+vPw.z,vPw.y)' : 'mix(vec2(dot(vPw.xz,vec2(-Ng.z,Ng.x)),vPw.y),vPw.xz,deit)'};
float alt=max(0.,vPw.y-texture2D(uAl,cx+Ng.xz*.003).r);
vec3 g1=texture2D(uGa,pw*.34).rgb,g2=texture2D(uGa,pw*vec2(.093,.071)+.37).rgb;vec3 cor=diffuseColor.rgb;
` + (t === 2 ? /* glsl */`
vec3 su=texture2D(uSu,cx).rgb;vec4 de=texture2D(uDe,vPw.xz*.41);float pe=1.-deit;
cor*=1.18*mix(.72,1.16,g2.b)*mix(.80,1.10,g1.b);cor=mix(cor,cor*vec3(.52,.47,.41),faixa(.52,.80,g2.g*.6+g1.g*.4)*deit*.75);
float enc=clamp(su.r*1.15+(g2.b-.5)*.5,0.,1.);cor*=mix(vec3(1.),vec3(.50,.45,.39),enc*.85);
float li=faixa(.18,.7,su.g+(g1.b-.5)*.5)*deit;cor=mix(cor,vec3(.055,.068,.030)*(.6+g1.b),li*.72);
float po=faixa(.35,.75,su.b+(g1.b-.5)*.35)*deit,um=faixa(.02,.6,su.b)*deit;cor*=1.-.42*max(um,po);
float dt=de.a*deit*faixa(.04,.42,su.r+(g2.g-.45)*.9)*(1.-po*.75);cor=mix(cor,de.rgb*(1.-.3*um),dt);
cor*=mix(1.,.62+.3*g1.r,pe);cor*=1.-.62*faixa(.72,1.,su.r)*deit;molhado=po;aspero=mix(1.,.10,po);aspero=mix(aspero,aspero*.7,um);
` : t === 3 ? /* glsl */`
float suj=faixa(.30,.85,g1.b*.6+g2.r*.5);cor*=mix(1.,.62,suj);
float ba=(1.-faixa(0.,.55+.5*g2.g,alt))*(.45+.55*g1.b);cor=mix(cor,cor*vec3(.50,.43,.35)+vec3(.016,.012,.008),ba*.75);
` : /* glsl */`
float idade=mix(vGa.y,1.,.45*(1.-faixa(1.5,6.,alt))),topo=vGa.x*4.,parede=1.-deit;
cor*=mix(.80,1.14,g2.b)*mix(.90,1.07,g1.b);
` + (t === 0 ? /* glsl */`
// tinta que soltou: primeiro o reboco, no miolo o tijolo
float ca=g1.g*.42+g2.g*.58,lim=.87-.27*idade-.16*(1.-faixa(.1,1.3,alt)),c1=faixa(lim,lim+.018,ca)*parede,c2=faixa(lim+.085,lim+.105,ca)*parede;
vec2 dx=dFdx(pw),dy=dFdy(pw);float de=dx.x*dy.y-dx.y*dy.x,cy=(dx.x*dFdy(ca)-dy.x*dFdx(ca))/(abs(de)<1e-9?1e-9:de),beira=clamp(cy*.055,-1.,1.)*faixa(lim-.012,lim+.004,ca)*(1.-faixa(lim+.012,lim+.03,ca))*parede;
vec3 reb=vec3(.30,.265,.225)*(.62+.62*g1.b);vec3 tj=texture2D(uTj,pw*.41).rgb;cor=mix(cor,reb,c1);cor=mix(cor,tj*.92,c2);cor*=1.-clamp(-beira,0.,1.)*.55;cor+=cor*clamp(beira,0.,1.)*.35;
float fio=faixa(lim-.05,lim,ca)*(1.-c1)*parede;cor*=1.-.18*fio;
` : '') + /* glsl */`
// água suja que desce da laje e dos peitoris
float esc=faixa(.40,.86,g1.r*.55+g2.r*.55)*(exp(-topo*1.05)*.95+.28)*(.40+.75*idade)*parede;cor=mix(cor,cor*vec3(.27,.27,.25),clamp(esc,0.,.88));
cor=mix(cor,vec3(.045,.043,.038),parede*exp(-topo*7.)*(.3+.5*g1.b)*idade);
// umidade que sobe, respingo de barro e limo no pé da parede
float ub=(1.-faixa(.12,.45+1.15*g2.g*idade,alt+(g1.b-.5)*.3))*parede;cor=mix(cor,cor*vec3(.50,.47,.41),ub*.85);
float br=(1.-faixa(.03,.42,alt+(g1.g-.5)*.32))*parede;cor=mix(cor,vec3(.115,.088,.060)*(.55+g1.b),br*.62);
float lm=faixa(.50,.80,g1.r*.5+g2.b*.55)*(1.-faixa(.1,1.0+idade,alt))*parede;cor=mix(cor,vec3(.060,.074,.036)*(.5+g1.b),lm*.60*idade);
cor*=mix(1.,mix(.22,1.,faixa(.0,.07,alt)),parede);cor*=mix(1.,.70+.3*g1.b,deit);aspero=1.-.12*ub;
`) + 'diffuseColor.rgb=cor;';
// a luz pronta não sabe do relevo: ela é repesada pela inclinação do detalhe em relação ao céu e ao sol
const RELEVO = /* glsl */`
vec3 Nm=inverseTransformDirection(normal,viewMatrix),Ns=normalize(vNw);float qs=smoothstep(.10,.55,dot(lz,vec3(.2126,.7152,.0722))*.25)*step(0.,dot(Ns,uSolD));
vec3 Ld=normalize(mix(vec3(0.,.85,0.)+Ns*.55,uSolD,qs));float rel=(dot(Nm,Ld)*.5+.5)/(dot(Ns,Ld)*.5+.5);lz*=clamp(1.+(rel-1.)*2.1,.35,1.75)*(1.+.75*(1.-smoothstep(0.,1.1,dot(lz,vec3(.2126,.7152,.0722)))));`;

export const sombra = (s, u, t) => {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vPw,vNw;varying vec2 vGa;${t === 3 ? '' : 'attribute vec4 gasto;'}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvPw=position;vNw=normal;vGa=${t === 3 ? 'vec2(0.)' : 'gasto.xy'};`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TOPO).replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n' + COR(t)).replace('radiance*=min(1.,dot(lz,vec3(.16)));', 'radiance*=min(1.,dot(lz,vec3(.16)))' + (t === 2 ? '*(1.+molhado*5.)' : '') + ';').replace('lz=lz*lz*uTeto*3.14159*uForca;', m => m + RELEVO);
  s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*aspero,.05,1.);' + (t === 2 ? '' : ''));
  if (t === 2) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', 'normal=normalize(mix(normal,nonPerturbedNormal,molhado*.94));\n#include <lights_physical_fragment>');
};
