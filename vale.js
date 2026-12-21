const T=THREE,S=new T.Scene,C=new T.PerspectiveCamera(65,1,.045,155),R=new T.WebGLRenderer({antialias:true}),V=T.Vector3
document.body.prepend(R.domElement)
const $=id=>document.getElementById(id),add=o=>(S.add(o),o),mesh=(g,m)=>add(new T.Mesh(g,m)),lam=(color,opt={})=>new T.MeshLambertMaterial({color,...opt}),{sin,cos,random,abs,min,max,hypot}=Math
let q=1
// Qualidade automática: sobe ou desce um degrau conforme os quadros por segundo.
// Cada degrau é [nível de detalhe, fração da resolução].
const degraus=[[0,.5],[0,.72],[0,1],[1,1],[2,1]]
const auto={on:true,i:3,teto:4,dts:[],tempo:0,espera:2,bons:0}
function usarDegrau(i){auto.i=i;q=degraus[i][0];auto.dts=[];auto.tempo=0;auto.bons=0;auto.espera=1.5;size()}
function medirQuadro(dt){
 if(!auto.on||!running||book||dt>.5)return
 if(auto.espera>0){auto.espera-=dt;return}
 auto.dts.push(dt);auto.tempo+=dt
 if(auto.tempo<2.5||auto.dts.length<12)return
 // mediana: um engasgo isolado não derruba a qualidade
 const fps=1/auto.dts.sort((a,b)=>a-b)[auto.dts.length>>1]
 auto.dts=[];auto.tempo=0
 if(fps<27&&auto.i>0){auto.teto=auto.i-1;usarDegrau(auto.i-1)} // não volta ao degrau que travou
 else if(fps>54&&auto.i<auto.teto){if(++auto.bons>=3)usarDegrau(auto.i+1)}
 else auto.bons=0
}
function size(){C.aspect=max(innerWidth,innerHeight)/min(innerWidth,innerHeight);C.updateProjectionMatrix();R.setPixelRatio(min(devicePixelRatio,Math.sqrt([490000,970000,1760000][q]*(auto.on?degraus[auto.i][1]:1)/(innerWidth*innerHeight))));R.setSize(max(innerWidth,innerHeight),min(innerWidth,innerHeight))}
onresize=size;size()
S.background=new T.Color(0xc5d7ea);S.fog=new T.FogExp2(0xb9cfe4,.034)
const hemi=add(new T.HemisphereLight(0xc3dfff,0x787a98,1.73))
const sun=add(new T.DirectionalLight(0xffeddd,1.32))
sun.position.set(-16,26,6)
R.shadowMap.enabled=true
R.shadowMap.type=T.PCFShadowMap
R.shadowMap.autoUpdate=false
R.shadowMap.needsUpdate=true
sun.castShadow=true
sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:56})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.027
sun.shadow.bias=-.00045

function light(x,y,z,p){let l=add(new T.PointLight(0xff9236,p,7,1.7));l.position.set(x,y,z);return l}
const cabinStart=S.children.length;let fire=light(0,1.2,-1.9,14)
for(let x of [-2,2])light(x*1.5,2.52,3.76,8)
function texture(draw,n=128){let a=document.createElement('canvas');a.width=a.height=n;draw(a.getContext('2d'),n);return new T.CanvasTexture(a)}
const radial=texture(c=>{let g=c.createRadialGradient(64,64,0,64,64,64);for(let [d,a] of [[0,1],[.22,.54],[.55,.14],[1,0]])g.addColorStop(d,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.fillRect(0,0,128,128)})
function glow(x,y,z,r){let s=add(new T.Sprite(new T.SpriteMaterial({map:radial,color:0xff9236,blending:T.AdditiveBlending,opacity:.52,depthWrite:false})));s.scale.setScalar(r);s.position.set(x,y,z);return s}
for(let x of [-2.13,2.13])glow(x*1.5,2.58,4.93,1.5)
glow(0,3.82,4.95,2.4);let flame=glow(0,.78,-2.55,2.8)
let wood=new T.TextureLoader().load('cedro.jpg');wood.wrapS=wood.wrapT=T.RepeatWrapping
function tex(file){let t=new T.TextureLoader().load(file+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
wood.anisotropy=4
const stone=tex('granito'),cloth=tex('tecido')
let colors={madeira:0xb87950,viga:0x633b29,pedra:0x897f7c,neve:0xe2efff,ferro:0x382c32,manta:0x932e27,pinho:0x123634,agulha:0x1b4041}
let trees=[],seed=43,rand=()=>((seed=seed*16807%2147483647)/2147483647)
function hill(x,z){return min(1,max(0,(hypot(x,z)-8)/8))*(.55*sin(x*.28)*cos(z*.31)+.17*sin(x*1.2+z*.69)+.12*cos(z*1.43)+max(0,hypot(x,z)-26)*.21)}
for(let i=0;i<1900&&trees.length<295;i++){
 let x=rand()*94-47,z=rand()*94-47
 if(hypot(x,z)<10||z>0&&z<21&&abs(x-z*.29)<4||trees.some(([a,b])=>hypot(a-x,b-z)<3.15))continue
 trees.push([x,z,.62+rand()*1.1,rand()*6.28])
}
let batches=[];const dome=luzDeInverno()
for(let [group,parts] of Object.entries(modelos))for(let [n,[pos,ix]] of Object.entries(parts)){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals()
 let m=colors[n]?lam(colors[n],{side:T.DoubleSide}):new T.MeshBasicMaterial({toneMapped:false,color:n=='brasa'?0xa3280a:0xffcf78})
 if(['madeira','viga','pedra','manta'].includes(n)){
 let uv=[],p=g.attributes.position,a=g.attributes.normal
 for(let i=0;i<p.count;i++)uv.push((abs(a.getX(i))>.7?p.getZ(i):p.getX(i))*.43,(abs(a.getY(i))>.7?p.getZ(i):p.getY(i))*.75)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m.map=n=='pedra'?stone:n=='manta'?cloth:wood
 m=new T.MeshStandardMaterial({map:m.map,color:m.color,bumpMap:m.map,bumpScale:n=='pedra'?.026:.009,roughness:.88,side:T.DoubleSide})}
 if(group=='Abrigo'){g.scale(1.5,1,1.5);let obj=mesh(g,m);obj.castShadow=true;obj.receiveShadow=true}
 else {let batch=add(new T.InstancedMesh(g,m,trees.length))
 batches.push(batch);batch.frustumCulled=false}
}
function instances(geo,mat){
 let b=add(new T.InstancedMesh(geo,mat,trees.length))
 b.frustumCulled=false;batches.push(b)
}
let trunk=new T.CylinderGeometry(.038,.192,8.35,12).translate(0,4.12,0)
instances(trunk,lam(0x553c30,{map:wood}))
let pos=[],uv=[],ix=[],shade=[]
for(let j=0;j<124;j++){
 let f=j/124,a=j*2.39996+rand()*.38,r=(.2+1.97*(1-f)**.76)*(.72+.36*rand()),h=1.63+f*6.76+rand()*.31
 let b=rand()*.4-.18,w=r*(.29+.17*rand()),k=j%4
 for(let tilt of [-.76,.76]){
 let start=pos.length/3
 for(let i=0;i<=3;i++){
 let t=i/3,l=r*t,angle=a+t*b,y=h+r*(.13*t-.59*t*t)+f*t*.34
 for(let s of [-1,1]){
 let width=s*w
 pos.push(l*cos(angle)-width*sin(angle),y+width*tilt,l*sin(angle)+width*cos(angle))
 uv.push(((k%2)+.02+.96*(s+1)/2)/2,((k>>1)+.018+.964*t)/2)
 let v=.44+t*.54;shade.push(v,v,v)
 }
 let o=start+i*2
 if(i)ix.push(o-2,o-1,o,o,o-1,o+1)
 }
 }
}
let needles=new T.BufferGeometry()
for(let [key,arr,n] of [['position',pos,3],['color',shade,3],['uv',uv,2]])needles.setAttribute(key,new T.Float32BufferAttribute(arr,n))
needles.setIndex(ix)
let branch=new T.TextureLoader().load('ramo.webp');branch.colorSpace=T.SRGBColorSpace
instances(needles,new T.MeshBasicMaterial({map:branch,side:T.DoubleSide,vertexColors:true,alphaTest:.37,alphaToCoverage:true}))

glazing();let tongues=[]
const blaze=texture(c=>{
 let g=c.createLinearGradient(0,128,0,0)
 g.addColorStop(0,'#ff8c15');g.addColorStop(.28,'#fff5a6');g.addColorStop(.72,'#ff7900ac');g.addColorStop(1,'#fe330000')
 c.fillStyle=g;c.beginPath();c.moveTo(10,128);c.bezierCurveTo(0,68,80,85,43,0);c.bezierCurveTo(126,64,66,53,122,128);c.fill()
})

for(let i=-4;i<=4;i++){
 let o=mesh(new T.PlaneGeometry(.31,1).translate(0,.5,0),new T.MeshBasicMaterial({map:blaze,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 o.position.set(i*.159,.302,-2.65);tongues.push(o)}
for(let i of [-1,1]){
 let o=mesh(new T.CylinderGeometry(.079,.086,1.2,8),lam(0x49221a))
 o.position.set(0,.28,-2.5+i*.065);o.rotation.z=1.57+i*.15}
for(let i=0;i<7;i++){
 let o=mesh(new T.CylinderGeometry(.065,.067,.86,12),lam(0x4c2418,{map:wood}))
 o.position.set(0,.32+i*.026,-2.5+i*.038);o.rotation.z=1.57+.27*sin(i*4);o.rotation.y=i*.41
}
for(let sign of [-1,1]){
 let cushion=mesh(new T.SphereGeometry(1,28,16),lam(0xf3dfbf,{map:cloth}))
 cushion.position.set(3.825*sign,.865,-1.5);cushion.scale.set(.62,.175,.35)
 for(let i=0;i<6;i++){
 let trim=mesh(new T.BoxGeometry(1.29,.014,.034),lam(0xd0a16e))
 trim.position.set(3.825*sign,.723,1.43+i*.052)
 }
}
const foliage=batches.pop(),levels=[foliage]
for(let step of [2,4]){
 let g=new T.BufferGeometry(),indices=[]
 g.attributes={...needles.attributes}
 for(let j=0;j<124;j+=step) indices.push(...ix.slice(j*36,j*36+(step==4?18:36)))
 g.setIndex(indices)
 let b=add(new T.InstancedMesh(g,foliage.material,trees.length));b.frustumCulled=false;levels.push(b)
}
const cabin=S.children.slice(cabinStart).filter(o=>!o.isInstancedMesh&&o!==dome)
const camp=makeCamp()
let ground=new T.PlaneGeometry(120,120,220,220).rotateX(-Math.PI/2),p=ground.attributes.position,cols=[]
for(let i=0;i<p.count;i++){
 let x=p.getX(i),z=p.getZ(i),y=hill(x,z),d=5,shadow=0
 for(let [a,b,k] of trees){
  let dx=x-a,dz=z-b
  if(abs(dx)>10||abs(dz)>6)continue
  d=min(d,Math.sqrt(dx*dx+dz*dz))
  let along=(.936*dx-.351*dz)/k,across=(.351*dx+.936*dz)/k
  if(along>0&&along<6)shadow=max(shadow,.29*sin(along*.5236)*Math.exp(-across*across*.76))
 }
 let edge=max(abs(x)-5.3,abs(z)-4.62)
 if(edge>0&&abs(x)>1)y+=.19*Math.exp(-edge*edge*1.5)*(.8+.2*sin(z*5+x))
 if(hypot(x,z)>6)y+=.052*sin(x*2.5+sin(z))*cos(z*1.7)+.07*Math.exp(-d*d)
 let shade=(.96-.43*Math.exp(-d*d*.34)-.22*Math.exp(-1*max(0,max(abs(x)-3.5,abs(z)-3))**2*.55))*(.97+.03*sin(x*3+z))
 shade*=1-shadow;cols.push(shade*.84,shade*.93,shade);p.setY(i,y)}
ground.setAttribute('color',new T.Float32BufferAttribute(cols,3));ground.computeVertexNormals()
mesh(ground,floresta()).receiveShadow=true
const ridge=new T.PlaneGeometry(1,1,320,21),verts=ridge.attributes.position
for(let i=0;i<verts.count;i++){
 let a=verts.getX(i)*Math.PI*2,t=verts.getY(i)+.5
 let h=21+6*sin(8*a)+4*cos(17*a)+2*sin(41*a)+1.5*cos(79*a)
 let r=39+31*t+3*sin(a*13+t*4)+sin(37*a-t*7)
 verts.setXYZ(i,r*sin(a),t*h-3,r*cos(a))
}
ridge.computeVertexNormals()
mesh(ridge,lam(0xc4d1df,{side:T.DoubleSide}))
const flakes=new T.BufferGeometry(),points=new Float32Array(7000*3)
for(let i=0;i<points.length;i++)points[i]=random()*24-12
flakes.setAttribute('position',new T.BufferAttribute(points,3))
let snow=add(new T.Points(flakes,new T.PointsMaterial({map:radial,size:.165,transparent:true,opacity:.94,depthWrite:false})));snow.frustumCulled=false
let running=false,mode=1,muted=false,ctx,wind,crackle,noise
function burst(vol,hz,len){if(muted||!ctx)return
 let s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;f.frequency.value=hz;g.gain.setValueAtTime(vol,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+len);s.connect(f).connect(g).connect(ctx.destination);s.start(0,random()*2,len)}
let X=4,Z=16,yaw=.335,pitch=.075,keys={},ax=0,az=0,joy,look,lx,ly,walk=0,t=0,weather=1
function reset(){joy=look=null;ax=az=0;keys={};$('knob').style.transform=''}
function play(b){if(!b&&book)bag(false);running=b;reset();$('hud').hidden=!b;$('menu').hidden=b;if(b){landscape();if(!game)ui.clear();try{audio()}catch{ctx=null;muted=true}$('hint').hidden=false;setTimeout(()=>$('hint').hidden=true,4200)}else{save();$('start').hidden=false;$('home').hidden=false;ctx?.suspend();$('start').lastChild.textContent='Continuar'}}
$('start').onclick=()=>play(true);$('pause').onclick=()=>play(false)
$('quality').onclick=()=>{
 if(auto.on){auto.on=false;q=0}else if(q<2)q++;else auto.on=true
 $('quality').lastChild.textContent=auto.on?'Automático':['Leve','Equilibrado','Alto'][q]
 if(auto.on){auto.teto=4;usarDegrau(3)}else size()
}
function climaTexto(){$('clima').lastChild.textContent=['Neve leve','Neve','Nevasca'][mode]}
$('clima').onclick=()=>{mode=(mode+1)%3;climaTexto()}
$('sound').onclick=()=>{muted=!muted;$('sound').querySelector('use').setAttribute('href',muted?'#i-mute':'#i-sound')}
onkeydown=e=>{if(book){if(e.code==="Escape")bag(false);return}if(e.code==="KeyQ"&&running&&game&&!job&&!falling)bag(true);keys[e.code]=1;if(e.code=='KeyE'&&running&&!e.repeat)game?act():$('janela').click();if(e.code=='Escape'&&(running||!$('start').hidden))play(!running)};onkeyup=e=>keys[e.code]=0
onblur=()=>{if(running)play(false)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)play(false)})
const px=e=>innerHeight>innerWidth?e.clientY:e.clientX,py=e=>innerHeight>innerWidth?innerWidth-e.clientX:e.clientY
onpointerdown=e=>{if(book||!running||e.target.closest('button'))return
 if(e.target.closest('#pad')){joy=e.pointerId;onpointermove(e)}else{look=e.pointerId;lx=px(e);ly=py(e)}}
onpointermove=e=>{if(e.pointerId===joy){let r=$('pad').getBoundingClientRect(),x=px(e)-(innerHeight>innerWidth?r.y:r.x)-54,z=py(e)-(innerHeight>innerWidth?innerWidth-r.right:r.y)-54,d=max(36,hypot(x,z));ax=x/d;az=z/d;$('knob').style.transform='translate('+ax*35+'px,'+az*35+'px)'}
 if(e.pointerId===look){if(!job&&!falling){yaw-=(px(e)-lx)*.005;pitch=max(-1.42,min(1.42,pitch-(py(e)-ly)*.005))}lx=px(e);ly=py(e)}}
onpointerup=onpointercancel=e=>{if(e.pointerId===joy){joy=null;ax=az=0;$('knob').style.transform=''}if(e.pointerId===look)look=null}
function valid(Xw,Zw){
 if(game)return hypot(Xw,Zw)<32&&hypot(Xw,Zw-1.8)>.68&&!(game.shelter&&abs(Xw)<1.44&&Zw<.14&&Zw>-3.52&&(abs(Xw)>.83||Zw<-3.02))&&!trees.some(([a,b],i)=>!(game.cut[i]>=3)&&hypot(Xw-a,Zw-b)<.49)
 let x=Xw/1.5,z=Zw/1.5,a=abs(x);return hypot(Xw,Zw)<32&&!(Xw>2.12&&Xw<4.1&&abs(Zw-5.24)<.8)&&!(a<3.8&&(abs(z+3)<.38||abs(z-3)<.39&&a>.48||a>3.15&&abs(z)<3.4||a>1.63&&abs(z)<1.62||a<1.16&&z<-1.51&&z>-3||abs(a-3.22)<.35&&abs(z-3.65)<.36))&&!trees.some(([b,c])=>hypot(Xw-b,Zw-c)<.49)}
let clock=new T.Timer();clock.connect?.(document)
function frame(){
 requestAnimationFrame(frame);clock.update();medirQuadro(clock.getDelta());let dt=min(clock.getDelta(),.05);t+=dt
 // durante uma ação o corpo para, mas o joystick continua seguro e o passo volta sozinho
 const parado=!running||book||job||falling
 let x=parado?0:ax+(keys.KeyD||0)-(keys.KeyA||0),z=parado?0:az+(keys.KeyS||0)-(keys.KeyW||0),k=dt*2.68/max(1,hypot(x,z)),dx=(x*cos(yaw)+z*sin(yaw))*k,dz=(z*cos(yaw)-x*sin(yaw))*k
 if(!valid(X+dx,Z))dx=0;X+=dx;if(!valid(X,Z+dz))dz=0;Z+=dz
 let inside=!game&&abs(X)<5.23&&abs(Z)<4.55,dist=hypot(dx,dz)
 cycle(dt,dist);walk+=dist
 if(Math.floor(walk/.94)!=Math.floor((walk-dist)/.94))stride(inside)
 C.position.set(X+.012*sin(walk*1.67)*cos(yaw),1.61+hill(X,Z)+(inside?.13:0)+.032*sin(walk*3.34)+.009*sin(t*1.6)-crouch*.55,Z-.012*sin(walk*1.67)*sin(yaw));C.rotation.set(pitch+shake*sin(t*63),yaw,.006*sin(walk*1.67)+shake*.4*sin(t*47),'YXZ')
 weather+=(mode-weather)*dt*.65
 let gust=1+.24*sin(t*1.8)+.2*cos(t*.62)
 S.fog.density=.022+.012*weather+.048*max(0,weather-1)*gust
 fire.intensity=12+2*sin(19*t)+random()*2;flame.scale.y=2+random()*.76
 let air=game?0:updateWindows(dt)
 if(ctx){
  lowpass.frequency.setTargetAtTime(inside?510+air*9200:14200,ctx.currentTime,.18)
  wind.setTargetAtTime(muted?0:(inside?.14+.61*air:.76)*gust*(.46+weather*.46),ctx.currentTime,.16)
  crackle.setTargetAtTime(muted?0:game?(game.fuel?.92/(1+.35*hypot(X,Z-1.8)):0):(inside?.98:.095)/(1+.24*hypot(X,Z+2.48)),ctx.currentTime,.21)
 }
 dome.position.copy(C.position);let visible=0,counts=[0,0,0]
 let reach=[26,36,52][q]-max(0,weather-1)*9
 for(let [treeIndex,[a,b,k,r]] of trees.entries()){
 if(game&&game.cut[treeIndex]>=3&&falling?.id!==treeIndex)continue
 let vx=a-X,vz=b-Z,d=hypot(vx,vz)
 if(d>reach||d>6&&-vx*sin(yaw)-vz*cos(yaw)<-4)continue
 let matrix=new T.Matrix4().makeRotationY(r).scale(new V(k,k,k)).setPosition(a,hill(a,b)-.18,b)
 matrix.multiply(new T.Matrix4().makeRotationZ(.064*sin(r*7)))
 fell(treeIndex,matrix)
 for(let batch of batches)batch.setMatrixAt(visible,matrix)
 let level=d<10+q*2?0:d<19+q*4?1:2
 matrix.multiply(new T.Matrix4().makeScale(.94+.165*sin(r*4),1,.94+.12*cos(r*7)))
 levels[level].setMatrixAt(counts[level]++,matrix)
 visible++}
 for(let batch of batches){batch.count=visible;batch.instanceMatrix.needsUpdate=true}
 levels.forEach((o,i)=>{o.count=counts[i];o.instanceMatrix.needsUpdate=true})
 tongues.forEach((o,i)=>o.scale.y=.45+.22*sin(t*9+i)+random()*.19)
 let count=Math.floor((1050+2850*weather)*(q?1:.62));flakes.setDrawRange(0,count)
 for(let i=0;i<count*3;i+=3){
 let a=points[i]+dt*(weather**2*1.22*gust+.44*sin(i+t)),b=points[i+1]-dt*(1.3+i%7*.19+weather*.28),c=points[i+2]+dt*.31*cos(i+t)
 a=X+((a-X+108)%24)-12;c=Z+((c-Z+108)%24)-12
 if(b<hill(a,c)||(game?game.shelter&&abs(a)<1.41&&c<.12&&c>-3.4&&b<2.1:abs(a)<5.85&&abs(c)<5.88&&b<6))b=10+random()*2
 points[i]=a;points[i+1]=b;points[i+2]=c}
 flakes.attributes.position.needsUpdate=true;R.render(S,C)}
ui.build();setup();frame();__bootDone&&__bootDone()
