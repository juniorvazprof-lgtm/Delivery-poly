// Floresta de pinheiros: malhas da EZ-Tree (pinheiros.js), 3 tipos × 3 níveis de detalhe,
// desenhadas por instância. As agulhas recebem luz do sol, da fogueira e da tocha.
const vento={value:0},ventoForca={value:1}
const luzFolhas={vento,ventoForca,ceu:{value:new THREE.Color},solo:{value:new THREE.Color},solCor:{value:new THREE.Color},solDir:{value:new THREE.Vector3},
 fogoCor:{value:[new THREE.Color,new THREE.Color]},fogoPos:{value:[new THREE.Vector3,new THREE.Vector3]},fogoAlcance:{value:[26,12]}}
function iluminarFolhas(){
 const L=luzFolhas,u=k=>L[k].value
 u('ceu').copy(hemi.color).multiplyScalar(hemi.intensity);u('solo').copy(hemi.groundColor).multiplyScalar(hemi.intensity)
 u('solCor').copy(sun.color).multiplyScalar(sun.intensity);u('solDir').copy(sun.position).normalize()
 ;[camp.lamp,kit.tLight].forEach((l,i)=>{
  l.getWorldPosition(u('fogoPos')[i]);u('fogoCor')[i].copy(l.color).multiplyScalar(game?l.intensity:0);u('fogoAlcance')[i]=l.distance
 })
}
function malhaPinheiro(d){
 const b=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer}
 const g=new T.BufferGeometry(),real=(s,k)=>Float32Array.from(new Int16Array(b(s)),v=>v/k)
 g.setAttribute('position',new T.BufferAttribute(real(d.p,3000),3))
 g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b(d.n)),3,true))
 g.setAttribute('uv',new T.BufferAttribute(real(d.u,4096),2))
 const c=new Uint8Array(b(d.c)),rgb=new Uint8Array(c.length*3);c.forEach((v,i)=>rgb.fill(v,i*3,i*3+3))
 g.setAttribute('color',new T.BufferAttribute(rgb,3,true))
 g.setIndex(new T.BufferAttribute(new Uint16Array(b(d.i)),1))
 return g
}
function plantarPinheiros(casca){
 const mapa=new T.TextureLoader().load('pinho.webp',()=>R.shadowMap.needsUpdate=true);mapa.colorSpace=T.SRGBColorSpace
 // luz calculada por vértice: bem mais barata que por pixel com tantas folhas sobrepostas
 const folha=new T.MeshBasicMaterial({map:mapa,side:T.DoubleSide,vertexColors:true,alphaTest:.3,alphaToCoverage:true})
 folha.onBeforeCompile=s=>{
  Object.assign(s.uniforms,luzFolhas)
  s.vertexShader=`uniform float vento,ventoForca;uniform vec3 ceu,solo,solCor,solDir,fogoCor[2],fogoPos[2];uniform float fogoAlcance[2];varying vec3 vLuz;
`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   // a ponta do galho balança; a base fica presa
   float fase=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9+position.y*1.3+position.x;
   float amplo=uv.y*ventoForca*.028;
   transformed+=vec3(sin(vento*1.7+fase),.5*sin(vento*2.6+fase*1.4),cos(vento*1.4+fase))*amplo;
   vec3 nm=normalize(mat3(instanceMatrix)*normal),pm=(instanceMatrix*vec4(transformed,1.)).xyz;
   vec3 luz=mix(solo,ceu,.5+.5*nm.y)+solCor*max(0.,dot(nm,solDir));
   for(int i=0;i<2;i++){
    vec3 l=fogoPos[i]-pm;float d=max(length(l),.4),j=clamp(1.-pow(d/fogoAlcance[i],4.),0.,1.);
    luz+=fogoCor[i]*(.35+.65*max(0.,dot(nm,l/d)))*pow(d,-1.5)*j*j; // a luz atravessa um pouco os galhos
   }
   vLuz=luz*.31831;`)
  s.fragmentShader='varying vec3 vLuz;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=vLuz;')
 }
 const inst=(g,m,n)=>{const o=add(new T.InstancedMesh(g,m,n));o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);return o}
 const quantos=[0,0,0];trees.forEach((_,i)=>quantos[i%3]++)
 const niveis=PINHEIROS.map((tipo,k)=>tipo.map(l=>({lenha:inst(malhaPinheiro(l.lenha),casca,quantos[k]),folhas:inst(malhaPinheiro(l.folhas),folha,quantos[k])})))
 niveis.forEach(n=>n.forEach((o,l)=>o.folhas.renderOrder=l+1)) // de perto para longe: menos pixels repetidos
 // só projetam sombra: entram na cena apenas no quadro em que o mapa de sombra é refeito
 const semCor=new T.MeshBasicMaterial({map:mapa,alphaTest:.36,side:T.DoubleSide,colorWrite:false,depthWrite:false}),semCorT=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
 const sombras=niveis.map(n=>{
  const f=inst(n[1].folhas.geometry,semCor,n[0].folhas.instanceMatrix.count),l=inst(n[1].lenha.geometry,semCorT,n[0].folhas.instanceMatrix.count)
  f.castShadow=l.castShadow=true;f.visible=l.visible=false;return [f,l]
 })
 const matrizes=trees.map(([a,b,k,r])=>new T.Matrix4().makeRotationY(r)
  .scale(new V(k*(.95+.12*sin(r*4)),k,k*(.95+.1*cos(r*7)))).setPosition(a,hill(a,b)-.18,b)
  .multiply(new T.Matrix4().makeRotationZ(.045*sin(r*7))))
 return {niveis,sombras,matrizes,folha,tmp:new T.Matrix4()}
}
const cortada=i=>!!game&&game.cut[i]>=3
function desenharPinheiros(){
 const P=pinheiros,conta=P.niveis.map(()=>[0,0,0])
 const reach=[26,36,52][q]-max(0,weather-1)*9,sy=sin(yaw),cy=cos(yaw)
 vento.value=t;ventoForca.value=.35+weather*.65;iluminarFolhas()
 for(let i=0;i<trees.length;i++){
  if(cortada(i)&&falling?.id!==i)continue
  const [a,b]=trees[i],vx=a-X,vz=b-Z,d=hypot(vx,vz)
  if(d>reach||d>6&&-vx*sy-vz*cy<-4)continue
  let m=P.matrizes[i]
  if(falling?.id===i){m=P.tmp.copy(m);fell(i,m)}
  const k=i%3,l=d<[5,8,13][q]?0:d<[13,18,28][q]?1:2,n=conta[k][l]++
  P.niveis[k][l].folhas.setMatrixAt(n,m);P.niveis[k][l].lenha.setMatrixAt(n,m)
 }
 P.niveis.forEach((tipo,k)=>tipo.forEach((o,l)=>{
  const n=conta[k][l]
  for(const m of [o.folhas,o.lenha]){m.count=n;m.visible=n>0;if(n){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n*16);m.instanceMatrix.needsUpdate=true}}
 }))
 // sombras do sol: refeitas só quando algo muda
 const refazer=R.shadowMap.needsUpdate
 P.sombras.forEach((par,k)=>{
  if(refazer){
   let n=0
   trees.forEach(([a,b],i)=>{if(i%3===k&&!cortada(i)&&hypot(a,b)<46){par[0].setMatrixAt(n,P.matrizes[i]);par[1].setMatrixAt(n++,P.matrizes[i])}})
   for(const m of par){m.count=n;m.instanceMatrix.needsUpdate=true}
  }
  for(const m of par)m.visible=refazer
 })
}
// objetos do acampamento projetam e recebem sombra
function sombrear(raiz){raiz.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.isMeshBasicMaterial)o.castShadow=o.receiveShadow=true});return raiz}
