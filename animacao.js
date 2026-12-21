// Inverno · animações em primeira pessoa (v0.9)
// Modelos: blender_modelar.py (Blender) -> modelos3d.js. Referências de movimento:
//  - Derrubada: cortes alternados a 45° formando um "V"; a mão de baixo fica no
//    calombo do cabo e a de cima desliza do pescoço até encontrá-la no impacto
//    (manual "An Ax to Grind", Serviço Florestal dos EUA; Scouts UK).
//  - Racha: ajoelhado, tora em pé sobre um cepo, machado acima da cabeça, mãos se juntam.
//  - Fogo: ninho de acendedor erguido à altura do rosto, sopro até a fumaça virar chama,
//    depois o ninho é depositado na fogueira.
// Braços, machado e objetos são filhos da câmera (+X direita, +Y cima, -Z frente).
// Cada pose é [x,y,z,rotX,rotY,rotZ].

const ease={io:k=>k*k*(3-2*k),in:k=>k*k*k,out:k=>1-(1-k)**3,lin:k=>k}
const lerpP=(A,B,k)=>A.map((v,i)=>v+(B[i]-v)*k)
function track(keys,u){
 if(u<=keys[0][0])return keys[0][1]
 for(let i=1;i<keys.length;i++)if(u<=keys[i][0]){
  const [u0,a]=keys[i-1],[u1,b,e]=keys[i]
  return lerpP(a,b,ease[e||'io']((u-u0)/max(1e-6,u1-u0)))
 }
 return keys[keys.length-1][1]
}
// valor escalar ao longo de chaves [[u,v,ease]]
function trackN(keys,u){return track(keys.map(([a,v,e])=>[a,[v],e]),u)[0]}
const rep=(u,n)=>u>=1?1:(u*n)%1

// ---- poses do machado (origem = ponto y=0 do cabo) ----
const AX={
 rest:[.27,-.245,-.45,-1.28,.62,.68],
 low:[.40,-.82,-.24,-.10,.30,.55],
 // corte de cima para baixo a 45°
 windHi:[.36,-.07,-.52,.30,.80,-.05],
 hitDown:[.02,-.29,-.68,-1.30,-.30,1.25],
 recDown:[.07,-.30,-.62,-1.18,-.18,1.12],
 // corte de baixo para cima a 45° (fecha o "V")
 windLo:[.38,-.34,-.60,-1.10,1.00,1.45],
 hitUp:[.01,-.22,-.68,-1.55,-.10,.62],
 recUp:[.06,-.22,-.63,-1.40,-.02,.66],
 // racha: acima da cabeça e para baixo
 up:[.10,.03,-.50,1.05,.04,.05],
 down:[.04,-.27,-.64,-1.42,.04,.04],
 tapA:[.18,-.30,-.56,-.85,.12,.48],
 tapB:[.15,-.40,-.60,-1.32,.12,.58]
}
// ---- poses da mão esquerda (quando não está no cabo) ----
const LH={
 hide:[-.30,-.85,-.25,0,0,0],
 torch:[-.30,-.30,-.62,-.18,.08,-.14],
 reach:[-.04,-.28,-.60,-.55,.2,1.45],
 carry:[-.13,-.24,-.50,-.15,.25,1.40],
 mouth:[-.03,-.12,-.31,.25,.1,.45],
 pot:[-.05,-.25,-.52,-.15,0,.05],
 sip:[-.02,-.11,-.33,.7,0,.1],
 work:[-.08,-.21,-.42,-.55,.1,.35],
 fire:[-.05,-.26,-.70,-.85,0,.2],
 hold:[-.19,-.26,-.48,-.30,0,.12],
 nose:[-.045,-.085,-.30,.15,.15,.55],
 nest:[-.04,-.30,-.68,-.70,0,.35]
}
const RH={work:[.08,-.21,-.42,-.55,-.1,-.35],fire:[.10,-.34,-.60,-.7,0,-.2],nose:[.045,-.085,-.30,.15,-.15,-.55],nest:[.05,-.30,-.68,-.70,0,-.35]}
// punho da luva (onde a manga encaixa) por pose da mão
const WRIST={hand_grip:.043,hand_hold:.058,hand_wide:.074}

function makeKit(){
 elbowR=new V(.36,-.66,.14);elbowL=new V(-.36,-.66,.14)
 const meshAt=(parent,g,m,x=0,y=0,z=0)=>{let o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 const put=(parent,o,x=0,y=0,z=0)=>{o.position.set(x,y,z);parent.add(o);return o}
 const group=add(new T.Group())

 // luva modelada no Blender: a geometria troca conforme a pegada
 function makeHand(s){
  const h=new T.Group();C.add(h)
  const glove=put(h,mesh3d('hand_grip',{mirror:s<0}))
  const arm=mesh3d('sleeve',{mirror:s<0});C.add(arm)
  const hand={h,arm,s,glove,pose:'hand_grip'}
  hand.set=p=>{if(hand.pose!==p){hand.pose=p;glove.geometry=s<0?geo3dMirror(p):geo3d(p)}}
  return hand
 }
 const R=makeHand(1),L=makeHand(-1)

 // tocha de casca de bétula (mão esquerda)
 const torch=new T.Group();L.h.add(torch)
 torch.add(mesh3d('torch'))
 const flameMat=()=>new T.MeshBasicMaterial({map:blaze,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 const tFl=[]
 for(let i=0;i<3;i++){const f=meshAt(torch,new T.PlaneGeometry(.11,.28).translate(0,.12,0),flameMat(),0,.36,0);f.rotation.y=i*1.05;tFl.push(f)}
 const tGlow=new T.Sprite(new T.SpriteMaterial({map:radial,color:0xff9a40,blending:T.AdditiveBlending,transparent:true,opacity:.55,depthWrite:false}))
 tGlow.scale.setScalar(.38);tGlow.position.y=.45;torch.add(tGlow)
 const tLight=new T.PointLight(0xff8a38,0,12,1.6);C.add(tLight)
 const tFill=new T.PointLight(0xff9a50,0,1.6,2);tFill.position.set(-.1,-.05,-.35);C.add(tFill)

 // objetos seguros na mão esquerda (eixo do objeto passa pelo punho fechado)
 const held={},grips={}
 const attach=(name,obj,grip)=>{L.h.add(obj);obj.visible=false;held[name]=obj;grips[name]=grip;return obj}
 attach('eat',mesh3d('ration'),'hand_hold')
 attach('drink',put(new T.Group(),mesh3d('pot'),0,-.005,0),'hand_wide')
 attach('wood',(()=>{const o=mesh3d('log_small');o.rotation.z=Math.PI/2;return o})(),'hand_wide')
 attach('rock',put(new T.Group(),mesh3d('rock'),-.008,0,-.012),'hand_hold')
 attach('fiber',(()=>{const o=mesh3d('tinder');o.scale.set(.8,1.6,.8);return o})(),'hand_hold')
 attach('stick',(()=>{const o=mesh3d('log_small');o.scale.set(.42,.32,.32);o.rotation.z=Math.PI/2-.3;return o})(),'hand_grip')
 attach('torchwip',(()=>{const o=mesh3d('torch');return o})(),'hand_grip')
 // ninho de acendedor (fogo): brasa e chama crescem enquanto você sopra
 const nest=new T.Group();attach('tinder',nest,'hand_hold')
 put(nest,mesh3d('tinder'),0,.01,-.02)
 const coal=new T.Sprite(new T.SpriteMaterial({map:radial,color:0xff7a20,blending:T.AdditiveBlending,transparent:true,opacity:0,depthWrite:false}))
 coal.scale.setScalar(.09);put(nest,coal,0,.03,-.02)
 const nestFlame=meshAt(nest,new T.PlaneGeometry(.09,.16).translate(0,.07,0),flameMat(),0,.02,-.02);nestFlame.visible=false
 const nestFlame2=meshAt(nest,new T.PlaneGeometry(.09,.16).translate(0,.07,0),flameMat(),0,.02,-.02);nestFlame2.rotation.y=1.57;nestFlame2.visible=false

 // pilha de toras deixada pela árvore (versão leve)
 const pile=new T.Group()
 for(let i=0;i<4;i++){
  const l=put(pile,mesh3d('log_lod'),0,.12+.2*(i>>1),(i%2)*.23-.11);l.rotation.y=Math.PI/2+i*.08
 }
 let piles=new Map(),rocks=[]
 for(let i=0;i<8;i++){
  let a=(i+.5)*.785,r=4.9,x=r*sin(a),z=r*cos(a)+1.8
  let st=meshAt(group,new T.DodecahedronGeometry(.32),new T.MeshStandardMaterial({color:0x666264,map:stone,roughness:.9}),x,.14,z);st.scale.y=.73;rocks.push(sombrear(st))
 }
 const chips=Array.from({length:22},(_,i)=>meshAt(group,new T.BoxGeometry(.036,.024,.098),i%3?lam(0xdbac70):lam(0xe2eeff)))
 const puffs=Array.from({length:16},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:radial,color:0xf4f9ff,transparent:true,opacity:0,depthWrite:false}));group.add(s);s.userData.age=9;return s})
 const smoke=Array.from({length:10},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:radial,color:0xb9b4ad,transparent:true,opacity:0,depthWrite:false}));group.add(s);s.userData={age:9,v:new V()};return s})
 // cepo + tora em pé para rachar
 const split=new T.Group();group.add(split);split.visible=false
 const block=put(split,mesh3d('block'))
 const round=put(new T.Group(),new T.Group(),0,.34,0);split.add(round)
 const halves=['split_a','split_b'].map((n,i)=>{
  const pivot=put(round,new T.Group(),i?.0:0,0,0)
  const m=mesh3d(n);m.rotation.z=Math.PI/2;m.position.y=.21;pivot.add(m);return pivot
 })
 const bed=meshAt(camp.hut,new T.BoxGeometry(2.1,.1,2.88),lam(0x597050),0,.18,-1.55)
 const ring=meshAt(group,new T.RingGeometry(.67,.71,48),new T.MeshBasicMaterial({color:0xffc977,transparent:true,opacity:.8,side:T.DoubleSide}),0,.04,1.8);ring.rotation.x=-Math.PI/2
 const mark=meshAt(group,new T.TorusGeometry(.17,.024,6,26),lam(0xdeb776));mark.rotation.x=1.57
 const ember=Array.from({length:14},()=>meshAt(group,new T.SphereGeometry(.014,4,4),new T.MeshBasicMaterial({color:0xffb34a})))
 return {split,block,round,halves,R,L,torch,tFl,tGlow,tLight,tFill,held,grips,nest,coal,nestFlame,nestFlame2,group,pile,piles,rocks,chips,puffs,smoke,bed,ring,mark,ember,
  smooth:{ax:AX.rest.slice(),l:LH.hide.slice(),r:AX.rest.slice()},tmp:new V(),tmp2:new V(),tmp3:new V()}
}

function poseTo(o,p){o.position.set(p[0],p[1],p[2]);o.rotation.set(p[3],p[4],p[5],'XYZ')}
function aimArm(hand,elbow,K){
 hand.h.updateMatrix()
 const w=K.tmp.set(hand.s*WRIST[hand.pose],-.075,0).applyMatrix4(hand.h.matrix)
 const d=K.tmp2.copy(w).sub(elbow),len=d.length()
 hand.arm.position.copy(elbow);hand.arm.scale.set(1,len,1)
 hand.arm.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())
}
// coloca a mão num ponto do cabo (y local) do machado
function onHandle(hand,axe,y,K){
 hand.h.position.copy(K.tmp3.set(0,y,0).applyMatrix4(axe.matrix));hand.h.quaternion.copy(axe.quaternion)
}
let elbowR,elbowL
let falling=null,rockId=-1

function effects(dt,dist){
 const g=game,K=kit
 K.group.visible=!!g
 if(!g){K.R.h.visible=K.L.h.visible=K.R.arm.visible=K.L.arm.visible=false;K.tLight.intensity=K.tFill.intensity=0;camp.axe.visible=false;crouch=0;return}
 if(!running||book)dt=0
 ttl-=dt;shake*=Math.exp(-dt*12)
 if(job&&dt){
  let old=job.u;job.u=min(1,old+dt/job.time)
  if(old<.49&&job.u>=.49)job.hit?.()
  if(!['chop','logs','light'].includes(job.type)&&Math.floor(old*4)!==Math.floor(job.u*4))burst(.17,job.type==='pit'?1250:470,.14)
  if(job.type==='logs'&&(old<.46&&job.u>=.46||old<.92&&job.u>=.92)){burst(.6,520,.25);shake=.03}
  if(job.type==='light'&&job.blow&&Math.floor(old*14)!==Math.floor(job.u*14)&&job.u>.22&&job.u<.62)burst(.05,300,.18)
  if(job.u>=1){const finish=job.done;job=null;aim=null;finish?.();save()}
 }
 if(aim&&dt){
  let dy=Math.atan2(sin(aim.yaw-yaw),cos(aim.yaw-yaw));yaw+=dy*min(1,dt*7);pitch+=(aim.pitch-pitch)*min(1,dt*7)
 }
 if(falling){
  pitch+=dt*1.6*(-.02-pitch);falling.u+=dt/2.3
  if(falling.u>=1){
   g.drops[falling.id]=true;const f=falling;falling=null;shake=.07;burst(.9,180,.8);tell('Árvore no chão · recolha as toras');save()
   const [x,z,k]=trees[f.id]
   K.puffs.forEach((p,i)=>{const d=1.5+i*.42*k;p.position.set(x+f.x*d+sin(i*2.3)*.5,hill(x,z)+.3+random()*.4,z+f.z*d+cos(i*2.3)*.5);p.userData={age:0,v:new V(sin(i)*.6,.5+random()*.6,cos(i)*.6)}})
  }
 }
 for(let [id,v] of Object.entries(g.drops)){
  if(!v||K.piles.has(id))continue
  let p=K.pile.clone(),[x,z]=trees[id];p.position.set(x,hill(x,z),z);p.rotation.y=(+id*1.7)%3;K.group.add(p);K.piles.set(id,sombrear(p));R.shadowMap.needsUpdate=true
 }
 K.piles.forEach((p,id)=>p.visible=!!g.drops[id])
 K.rocks.forEach((o,i)=>o.visible=!g.gathered[i])
 K.ring.visible=!g.pit

 const u=job?.u||0,kind=job?.type,hasTorch=g.torch>0
 const leftTask=['pick','eat','drink','light','rope','tinder','torch','pit','mat','shelter','sharp'].includes(kind)
 const crouchT=['pick','light','pit','mat','logs'].includes(kind)?1:kind==='drink'&&u<.7?.55:0
 crouch+=(crouchT-crouch)*min(1,dt*5)

 const step=sin(walk*1.67),bob=abs(cos(walk*1.67)),breath=sin(t*1.7)
 let ax,lp=hasTorch?LH.torch:LH.hide,rp=null,item=null,rPose='hand_grip',slideR=0,slideL=null
 const twoHands=(kind==='chop'||kind==='logs')&&!hasTorch
 if(falling)ax=lerpP(AX.rest,AX.recDown,.3)
 else if(kind==='chop'){
  // cortes alternados formando o "V": ímpar de cima, par de baixo
  const lo=job.alt
  const W=lo?AX.windLo:AX.windHi,H=lo?AX.hitUp:AX.hitDown,Rc=lo?AX.recUp:AX.recDown
  ax=track([[0,AX.rest],[.36,W,'io'],[.49,H,'in'],[.58,Rc,'out'],[1,AX.rest,'io']],u)
  if(twoHands){slideL=-.13;slideR=trackN([[0,0],[.3,.27,'io'],[.36,.27],[.49,-.05,'in'],[.62,-.05],[1,0,'io']],u)}
 }
 else if(kind==='logs'){
  const v=rep(u,2);ax=track([[0,AX.rest],[.55,AX.up,'io'],[.92,AX.down,'in'],[1,AX.down]],v)
  if(twoHands){slideL=-.13;slideR=trackN([[0,0],[.5,.22,'io'],[.6,.22],[.92,-.05,'in'],[1,-.05]],v)}
 }
 else if(['shelter','pit','mat'].includes(kind)){const v=rep(u,5);ax=track([[0,AX.tapA],[.6,AX.tapA],[.8,AX.tapB,'in'],[1,AX.tapA,'out']],v);slideR=.1}
 else if(kind==='sharp')ax=lerpP(AX.rest,[.16,-.34,-.48,-.9,.9,.2],sin(Math.PI*u))
 else if(leftTask)ax=AX.low
 else ax=AX.rest

 if(kind==='pick'){lp=track([[0,LH.hide],[.42,LH.reach,'io'],[.56,LH.reach],[1,LH.carry,'io']],u);item=u>.5?job.item:null}
 else if(kind==='eat'){lp=track([[0,LH.hide],[.28,LH.mouth,'io'],[.85,LH.mouth],[1,LH.hide,'in']],u);if(u>.28&&u<.85)lp=lp.map((v,i)=>i==1?v-.012*abs(sin(u*40)):v);item='eat'}
 else if(kind==='drink'){lp=track([[0,LH.hide],[.18,LH.pot,'io'],[.62,LH.pot],[.8,LH.sip,'io'],[.92,LH.sip],[1,LH.hide,'in']],u);item='drink'}
 else if(kind==='rope'||kind==='tinder'){
  // cordame torcido entre as mãos (torção reversa)
  const w=sin(u*Math.PI*8)*.5*sin(Math.PI*u)
  lp=track([[0,LH.hide],[.15,LH.work],[.85,LH.work],[1,LH.hide]],u).map((v,i)=>v+(i==4?w*.6:i==1?w*.015:0))
  rp=track([[0,AX.low],[.15,RH.work],[.85,RH.work],[1,AX.low]],u).map((v,i)=>v+(i==4?-w*.6:i==1?-w*.015:0))
  item=kind==='rope'?'fiber':'tinder';rPose='hand_hold'
 }
 else if(kind==='torch'){
  // a mão esquerda segura o galho; a direita enrola a casca em volta da ponta
  lp=track([[0,LH.hide],[.12,[-.05,-.30,-.48,-.15,0,-.05]],[.88,[-.05,-.30,-.48,-.15,0,-.05]],[1,LH.hide]],u)
  const w=u*Math.PI*9
  rp=[lp[0]+.05+.035*cos(w),lp[1]+.27,lp[2]+.035*sin(w),-.4,0,-.9+.4*sin(w)]
  if(u<.1||u>.9)rp=lerpP(AX.low,rp,u<.1?u/.1:(1-u)/.1)
  item='torchwip';rPose='hand_hold'
 }
 else if(kind==='light'){
  if(job.blow){
   // ninho à altura do nariz, sopro, chama, depois ao fogo
   const squeeze=u>.22&&u<.62?.006*sin(u*90):0
   lp=track([[0,LH.hide],[.18,LH.nose,'io'],[.64,LH.nose],[.82,LH.nest,'io'],[.9,LH.nest],[1,LH.hide,'in']],u).map((v,i)=>i==0?v-squeeze:v)
   rp=track([[0,AX.low],[.18,RH.nose,'io'],[.64,RH.nose],[.82,RH.nest,'io'],[.9,RH.nest],[1,AX.low,'in']],u).map((v,i)=>i==0?v+squeeze:v)
   rPose='hand_hold';item=u<.9?'tinder':null
   // inclinar a cabeça para soprar
   if(u>.2&&u<.64)K.R.h.userData.lean=(.02*sin(u*60))
  }else{lp=track([[0,LH.hide],[.3,LH.fire,'io'],[.8,LH.fire],[1,LH.hide]],u);item='wood'}
 }
 else if(['pit','shelter','mat'].includes(kind)){lp=track([[0,LH.hide],[.15,LH.hold],[.88,LH.hold],[1,LH.hide]],u);item=kind==='pit'?'rock':kind==='mat'?'fiber':'stick'}
 else if(kind==='sharp'){lp=lerpP(LH.hide,[-.05,-.36,-.50,-.5,0,.6],sin(Math.PI*u));item='rock'}

 // movimento de caminhada e respiração
 const sway=job?0:1
 const S=K.smooth,k=min(1,dt*18)||1
 const axT=ax.slice();axT[0]+=step*.014*sway;axT[1]+=(-bob*.02+breath*.004)*sway;axT[3]+=step*.03*sway
 for(let i=0;i<6;i++)S.ax[i]+=(axT[i]-S.ax[i])*(kind==='chop'||kind==='logs'?1:k)
 const lT=lp.slice();lT[0]-=step*.012*sway;lT[1]+=(-bob*.018+breath*.004)*sway
 for(let i=0;i<6;i++)S.l[i]+=(lT[i]-S.l[i])*k

 const axe=camp.axe;axe.visible=true
 poseTo(axe,S.ax);axe.updateMatrix()
 K.wrap&&(K.wrap.visible=!!g.sharp)
 // mão direita: no cabo (deslizando) ou livre
 if(rp){
  for(let i=0;i<6;i++)S.r[i]+=(rp[i]-S.r[i])*k
  poseTo(K.R.h,S.r);axe.visible=false;K.R.set(rPose)
 }else{onHandle(K.R,axe,slideR,K);for(let i=0;i<6;i++)S.r[i]=S.ax[i];K.R.set('hand_grip')}
 // mão esquerda: no calombo do cabo ao golpear com as duas mãos
 if(twoHands&&slideL!=null){onHandle(K.L,axe,slideL,K);const p=K.L.h.position;S.l=[p.x,p.y,p.z,S.ax[3],S.ax[4],S.ax[5]];K.L.set('hand_grip')}
 else{poseTo(K.L.h,S.l);K.L.set(item?K.grips[item]:'hand_grip')}
 K.R.h.visible=K.R.arm.visible=true
 const lVis=twoHands||hasTorch||!!item||(kind&&leftTask)
 K.L.h.visible=K.L.arm.visible=lVis&&S.l[1]>-.8
 aimArm(K.R,elbowR,K);aimArm(K.L,elbowL,K)
 for(const [n,o] of Object.entries(K.held))o.visible=item===n
 // ninho: brasa cresce com o sopro, chama surge no fim
 if(kind==='light'&&job.blow){
  const glow=u<.22?0:u<.62?(u-.22)/.4:1
  K.coal.material.opacity=.3+.7*glow*(.8+.2*sin(t*30));K.coal.scale.setScalar(.05+.07*glow)
  const lit=u>.56;K.nestFlame.visible=K.nestFlame2.visible=lit
  if(lit){const f=.8+.3*sin(t*25)+.2*random();K.nestFlame.scale.set(1,f*min(1,(u-.56)*8),1);K.nestFlame2.scale.copy(K.nestFlame.scale)}
  if(dt&&u>.24&&u<.66&&random()<dt*14){
   const s=K.smoke.find(s=>s.userData.age>1.6)
   if(s){K.nest.getWorldPosition(s.position);s.position.y+=.05;s.userData={age:0,v:new V((random()-.5)*.1,.35+random()*.2,(random()-.5)*.1)}}
  }
 }else{K.coal.material.opacity=0;K.nestFlame.visible=K.nestFlame2.visible=false}
 // tocha
 const torchInHand=hasTorch&&!leftTask&&!twoHands
 K.torch.visible=torchInHand
 const fl=.85+.15*sin(t*23)+.1*random()
 K.tFl.forEach((f,i)=>{f.scale.set(1,.8+.35*sin(t*(11+i*3)+i)+.15*random(),1)})
 K.tGlow.material.opacity=.45+.15*fl
 if(hasTorch){
  K.L.h.updateMatrix()
  const p=torchInHand?K.tmp.set(0,.37,0).applyMatrix4(K.L.h.matrix):K.tmp.set(-.35,-.2,-.35);p.z-=.9;p.y+=.15
  K.tLight.position.copy(p);K.tLight.intensity=(torchInHand?7.5:5)*fl*min(1,g.torch*3)
  K.tFill.intensity=(torchInHand?.9:.4)*fl
 }else K.tLight.intensity=K.tFill.intensity=0

 K.bed.visible=!!g.mat
 // cepo e tora em pé (racha)
 if(kind==='logs'){
  if(!K.split.visible){
   const o=new T.Object3D();poseTo(o,AX.down);o.scale.setScalar(.86);o.updateMatrix()
   const cam=new T.Object3D();cam.position.set(X,1.61+hill(X,Z)-.55,Z);cam.rotation.set(aim?.pitch??-.62,aim?.yaw??yaw,0,'YXZ');cam.updateMatrix()
   const tip=new V(0,.45,-.14).applyMatrix4(o.matrix).applyMatrix4(cam.matrix),gy=hill(tip.x,tip.z)
   K.split.visible=true;K.split.position.set(tip.x,gy-.02,tip.z);K.split.rotation.y=yaw
   // ajusta a altura do cepo para que o topo da tora fique onde o gume chega
   const bh=max(.12,min(.5,tip.y-gy-.42));K.block.scale.set(1,bh/.34,1);K.round.position.y=bh
  }
  const open=u<.46?0:u<.92?.35:1
  K.halves.forEach((h,i)=>{const s=i?1:-1;h.position.x=s*.04*open;h.rotation.z=-s*1.25*open*open})
 }else K.split.visible=false
 K.ember.forEach((o,i)=>{let f=(t*.64+i/14)%1;o.visible=g.fuel>0;o.position.set(.29*cos(i*5)+f*.32,.4+f*1.2,1.8+.2*sin(i));o.scale.setScalar(1-f)})
 K.chips.forEach(o=>{
  let age=(o.userData.age??2)+dt;o.userData.age=age;o.visible=age<.7
  if(o.visible){o.position.addScaledVector(o.userData.vel,dt);o.userData.vel.y-=9.8*dt;o.rotation.x+=dt*13;o.rotation.z+=dt*7}
 })
 const drift=(p,life,grow,op)=>{
  const d=p.userData;d.age+=dt
  if(d.age>life){p.visible=false;return}
  p.visible=true;p.position.addScaledVector(d.v,dt);d.v.multiplyScalar(1-dt*.8)
  p.scale.setScalar(grow[0]+d.age*grow[1]);p.material.opacity=op*(1-d.age/life)
 }
 K.puffs.forEach(p=>drift(p,2.4,[.6,1.6],.55))
 K.smoke.forEach(p=>drift(p,1.6,[.05,.35],.5))
}

// queda: começa lenta (rangido), acelera e quica ao bater no chão
function fallAngle(u){
 if(u<.82)return 1.52*(u/.82)**2.6
 const b=(u-.82)/.18
 return 1.52-.07*sin(b*Math.PI)*(1-b*.4)
}
function fell(id,matrix){
 if(falling?.id!==id)return
 let {x,z,u}=falling
 let rot=new T.Matrix4().makeRotationAxis(new V(z,0,-x),fallAngle(u))
 let p=new V().setFromMatrixPosition(matrix)
 matrix.setPosition(0,0,0).premultiply(rot).setPosition(p)
}
