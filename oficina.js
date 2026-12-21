let job=null,book=false,drop=-1,kit,feedback='',ttl=0,shake=0,crouch=0,aim=null
const names={wood:'toras',branch:'galhos',fiber:'fibras',rock:'pedras',rope:'corda',tinder:'acendedor',logs:'lenha'}
const singular={wood:'tora',branch:'galho',fiber:'fibra',rock:'pedra',logs:'lenha'}
const qtd=(n,k)=>k+' '+(k===1&&singular[n]||names[n])
const recipes=[
 ['rope','Trançar corda',{fiber:2},'Amarra as varas do abrigo e reforça o machado.',1.4],
 ['tinder','Preparar acendedor',{branch:1,fiber:1},'Fibras secas e lascas para iniciar o fogo.',1.3],
 ['torch','Fazer tocha',{branch:1,fiber:2},'Galho envolto em fibras secas. Ilumina a noite e aquece um pouco. Queima por cerca de 2 h.',1.6],
 ['logs','Rachar tora',{wood:1},'Rende 3 lenhas. Cada uma queima por 3 horas.',1.65],
 ['shelter','Erguer abrigo',{wood:3,branch:2,rope:1},'Protege do vento e permite descansar.',3.8],
 ['pit','Montar fogueira',{rock:4,branch:1},'Forma o anel de pedras. Acenda com lenha e acendedor.',2.5],
 ['sharp','Reforçar machado',{rock:1,rope:1},'Reduz de três para dois golpes por árvore.',2],
 ['mat','Isolar o piso',{branch:3,rope:1},'Reduz pela metade a perda de calor no abrigo.',2.1]
]
const field=()=>hypot(X,Z-1.8)<3.65
function initBag(g){
 if(!g)return
 const old=g.pit===undefined&&!!(g.shelter||g.fuel||g.wood)
 for(let key of Object.keys(names))g[key]??=0
 g.pit??=!!(g.fuel||old);g.torch??=0;g.drops??={};g.gathered??={}
 if(old){g.logs+=g.wood;g.wood=0;g.tinder=1}
}
function formula(r){
 let [key,label,cost,desc,time]=r
 if(key==='shelter'&&!game.level)return [key,'Montar barraca',{},'Use a barraca que trouxe na mochila.',time]
 return r
}
function reason(r){
 let [key,,cost]=formula(r)
 if(!names[key]&&game[key])return 'Pronto'
 if(key==='mat'&&!game.shelter)return 'Erga o abrigo'
 if(key==='torch'&&!(field()&&game.fuel>0))return 'Acenda na fogueira'
 if(['shelter','pit','mat'].includes(key)&&!field())return 'Volte ao acampamento'
 if(key==='shelter'&&abs(X)<1.65&&Z<.38&&Z>-3.7)return 'Saia da área de montagem'
 if(key==='pit'&&hypot(X,Z-1.8)<.88)return 'Afaste-se do centro'
 return Object.entries(cost).some(([n,v])=>game[n]<v)?'Falta material':''
}
function bag(show){
 book=show;reset();fast=false;$('work').hidden=!show
 if(show)ui.book()
}
function begin(type,time,hit,done,item){
 if(job||!running||!game||book||falling)return
 fast=false;job={type,time,hit,done,u:0,item}
}
function craft(i){
 const r=recipes[i]
 if(!r||job||falling||!running||!game||reason(r))return
 let [key,label,cost,,time]=formula(r)
 bag(false)
 if(['shelter','mat','pit'].includes(key)){
 const z=key==='pit'?1.8:-1.6
 aim={yaw:Math.atan2(X,Z-z),pitch:-Math.atan2(key==='pit'?1.45:.72,hypot(X,Z-z))}
 }
 if(key==='logs')aim={yaw,pitch:-.62}
 begin(key,time,null,()=>{
 for(let [n,v] of Object.entries(cost))game[n]-=v
 if(key==='torch'){game.torch=2.2;tell('Tocha acesa');return}
 if(names[key])game[key]+=key==='logs'?3:1
 else{game[key]=true;R.shadowMap.needsUpdate=true}
 tell(label+' · concluído');burst(.23,800,.2)
 })
}
function tell(msg,tempo=2.5){feedback=msg;ttl=tempo}
function act(){
 const g=game;if(!running||!g||job||book||falling)return
 if(fast){fast=false;return}
 if(drop>=0){
 const id=drop
 const [px,pz]=trees[id];aim={yaw:Math.atan2(X-px,Z-pz),pitch:-Math.atan2(1.2,hypot(px-X,pz-Z))}
 begin('pick',1.5,null,()=>{g.drops[id]=false;R.shadowMap.needsUpdate=true;g.wood+=4;g.branch+=5;g.fiber+=5;tell('+4 toras · +5 galhos · +5 fibras')},'wood')
 }else if(focusTree>=0){
 const id=focusTree,[x,z,k]=trees[id],dx=x-X,dz=z-Z,r=hypot(dx,dz)||1
 aim={yaw:Math.atan2(-dx,-dz),pitch:-Math.atan2(.43,r)}
 const alt=(g.cut[id]||0)%2
 begin('chop',1.05,()=>{
 let hits=g.cut[id]=(g.cut[id]||0)+1
 shake=.038;g.energy=max(0,g.energy-1.5);burst(.67,620,.24)
 kit.chips.forEach((o,i)=>{
 o.position.set(x-dx/r*.16,hill(x,z)+1.1,z-dz/r*.16)
 o.userData={age:0,vel:new V(sin(i)*2-dx/r,1+i%4,cos(i)*2-dz/r)}
 })
 if(hits>=(g.sharp?2:3)){
 g.cut[id]=3;R.shadowMap.needsUpdate=true;falling={id,x:dx/r,z:dz/r,u:0};burst(.56,220,1.2)
 }
 },null)
 if(job)job.alt=alt
 }else if(rockId>=0){
 let i=rockId,rp=kit.rocks[i].position;aim={yaw:Math.atan2(X-rp.x,Z-rp.z),pitch:-Math.atan2(1.3,hypot(rp.x-X,rp.z-Z))}
 begin('pick',1.3,null,()=>{g.gathered[i]=true;R.shadowMap.needsUpdate=true;g.rock+=5;tell('+5 pedras')},'rock')
 }else if(field()&&g.pit&&g.logs&&g.fuel<11&&(g.fuel||g.tinder)){
 aim={yaw:Math.atan2(X,Z-1.8),pitch:-Math.atan2(1.3,hypot(X,Z-1.8))}
 const blow=!g.fuel
 begin('light',blow?3.4:1.4,null,()=>{if(!g.fuel){if(!g.tinder)return;g.tinder--}g.logs--;g.fuel+=3;burst(.31,1150,.32)})
 if(job)job.blow=blow
 }else bag(true)
}
function guidePlayer(g,near){
 let best=1e3,tree='',rocks='',closest=1e3,treeAt=null,rockAt=null
 focusTree=drop=rockId=-1;kit.mark.visible=false
 trees.forEach(([a,b],i)=>{
 let dx=a-X,dz=b-Z,r=hypot(dx,dz)
 if(g.drops[i]&&r<3.4)drop=i
 if(g.cut[i]>=3)return
 if(r<best){best=r;treeAt={dx,dz,d:r};tree=bearing(dx,dz)+' '+Math.ceil(r)+' m';focusTree=r<2.32?i:-1}
 })
 kit.rocks.forEach(({position:p},i)=>{
 let r=hypot(p.x-X,p.z-Z)
 if(!g.gathered[i]&&r<closest){closest=r;rockAt={dx:p.x-X,dz:p.z-Z,d:r};rocks=bearing(p.x-X,p.z-Z)+' '+Math.ceil(r)+' m';rockId=r<1.6?i:-1}
 })
 if(focusTree>=0){
 let [a,b,k]=trees[focusTree]
 kit.mark.visible=true;kit.mark.position.set(a,hill(a,b)+1.1,b);kit.mark.scale.setScalar(k*1.16)
 }
 const busy=!!job||!!falling
 $('doit').disabled=busy
 let label=job?.type==='eat'?'Comendo':job?.type==='drink'?'Derretendo neve':job?.type==='chop'?'Golpeando':job?.type==='pick'?'Recolhendo':job?.type==='light'?'Atiçando':recipes.find(r=>r[0]===job?.type)?.[1]
 const fireOk=near&&g.pit&&g.logs&&g.fuel<11&&(g.fuel||g.tinder)
 const golpes=g.sharp?2:3,swing=focusTree>=0?'Golpear '+min(golpes,(g.cut[focusTree]||0)+1)+'/'+golpes:''
 const action=falling?{t:'Árvore caindo…',i:'tree',mode:'busy'}
  :job?{t:label,i:{chop:'axe',pick:'hand',light:'fire',eat:'eat',drink:'melt',torch:'torch',rope:'rope',tinder:'tinder',logs:'logs',shelter:'shelter',pit:'pit',sharp:'sharp',mat:'mat'}[job.type]||'hand',p:job.u,mode:'busy'}
  :fast?{t:'Acordar',i:'wake',mode:'rest'}
  :drop>=0?{t:'Recolher toras',i:'wood'}
  :focusTree>=0?{t:swing,i:'axe'}
  :rockId>=0?{t:'Coletar pedras',i:'rock'}
  :fireOk?{t:g.fuel?'Alimentar fogo':'Acender fogo',i:'fire'}
  :{t:'Caderno',i:'book',mode:'idle'}
 $('make').disabled=busy
 $('eat').disabled=busy||!g.rations
 $('drink').disabled=busy||!near||!g.fuel;$('sleep').disabled=busy||!near||!g.shelter||!g.fuel;$('sleep').hidden=fast
 const pending=Object.keys(g.drops).find(k=>g.drops[k])
 let needRock=!g.pit&&g.rock<4
 let goalMark=needRock?(rockAt&&{...rockAt,icon:'rock'}):(treeAt&&{...treeAt,icon:'tree'})
 if(pending){let [a,b]=trees[pending];goalMark={dx:a-X,dz:b-Z,d:hypot(a-X,b-Z),icon:'wood'}}
 const focus=!job&&!falling&&(drop>=0?{t:'Recolher toras',i:'wood'}:focusTree>=0?{t:swing,i:'axe'}:rockId>=0?{t:'Coletar pedras',i:'rock'}:null)
 // só sugere uma receita se houver material; senão, manda buscar outra árvore
 const pode=key=>Object.entries(formula(recipes.find(r=>r[0]===key))[2]).every(([n,v])=>g[n]>=v)
 const ou=(key,texto)=>pode(key)?texto:'Derrube um pinheiro para ter material'
 const goal=ttl>0?feedback:pending?'Recolha o material da árvore':!g.wood&&!g.logs&&!g.fuel?'Aproxime-se de um pinheiro':needRock?'Colete pedras perto do acampamento':!g.shelter?g.level&&!g.rope?ou('rope','Fabrique corda com fibras'):ou('shelter','Monte o abrigo no caderno'):!g.pit?ou('pit','Monte a fogueira no caderno'):!g.fuel&&!g.tinder?ou('tinder','Prepare um acendedor'):!g.logs&&g.fuel<3?ou('logs','Rache uma tora para obter lenha'):!g.fuel?'Acenda a fogueira':g.water<40?'Derreta neve junto ao fogo':'Esteja aqui às 06h com fogo aceso'
 ui.hud({g,goal,toast:ttl>0,sub:fast?'Descansando · tempo ×11':'',action,focus,
  camp:near&&!fast?null:{dx:-X,dz:1.8-Z,d:hypot(X,Z-1.8),icon:'shelter'},
  aim:goalMark&&goalMark.d>.5?goalMark:null})
}
function bindKit(){
 kit=makeKit();kit.wrap=camp.wrap
 $('upPage').onclick=()=>{$('list').scrollTop-=.8*$('list').clientHeight}
 $('downPage').onclick=()=>{$('list').scrollTop+=.8*$('list').clientHeight}
 $('make').onclick=()=>{if(!job&&!falling)bag(true)}
 $('back').onclick=()=>bag(false)
 ui.bind()
}
