let game=null,focusTree=-1,swing=0,elapsed=0,fast=false
const slot='vale-noite-1'
let memoria=null // cópia usada quando o localStorage está bloqueado (iframe sandbox)
function readSave(){const m=()=>memoria&&JSON.parse(memoria);try{return JSON.parse(localStorage.getItem(slot))??m()}catch{return m()}}
function save(){
 if(!game||game.end)return
 memoria=JSON.stringify({...game,drops:falling?{...game.drops,[falling.id]:true}:game.drops,X,Z,yaw,pitch})
 try{localStorage.setItem(slot,memoria)}catch{$('notice').textContent='Sem armazenamento local'}
}
function fresh(level){return {level,h:14,heat:100,health:100,food:85,water:90,energy:100,rations:[2,1,0][level],wood:0,torch:0,shelter:false,fuel:0,cut:{},X:0,Z:7,yaw:0,pitch:-.13}}
function advance(g,h,near,cover,storm,moving){
 const burn=Math.min(h,g.fuel);g.fuel-=burn
 const torchLit=g.torch>0
 if(torchLit){g.torch=Math.max(0,g.torch-h);if(!g.torch&&typeof tell=='function')tell('A tocha se apagou')}
 const warm=near?burn:0
 const loss=(torchLit&&!near?.85:1)*(cover&&g.mat?.5:1)*((cover?5:16)+storm*(cover?2:6)+g.level*1.2)
 const cap=v=>Math.max(0,Math.min(100,v))
 g.heat=cap(g.heat+warm*15-(h-warm)*loss)
 g.food=cap(g.food-h*(5.6+moving*2));g.water=cap(g.water-h*8)
 g.energy=cap(g.energy+h*(cover&&!moving?9:-3-moving*5))
 g.health=cap(g.health-h*((g.heat<12?34:0)+(!g.food?6:0)+(!g.energy?6:0)+(!g.water?12:0)))
 // corpo aquecido, alimentado e hidratado se recupera; mais rápido no abrigo
 if(g.health>0&&g.heat>50&&g.food>35&&g.water>35&&g.energy>15)g.health=cap(g.health+h*(cover?5:2.5))
 g.h=Math.min(30,g.h+h)
 if(!g.health)g.end='Você não resistiu ao frio e à exaustão'
 else if(g.h>=30)g.end=g.shelter&&g.fuel>.001&&near?'Você sobreviveu à primeira noite!':'Faltou um abrigo com fogo aceso ao amanhecer'
}
// ---- sono: acorda quando algo fica crítico enquanto você dorme ----
const alarmes=[
 ['health',30,'Você acordou fraco: sua saúde está baixa'],
 ['heat',35,'Você acordou com frio'],
 ['fuel',.75,'Você acordou: o fogo está acabando'],
 ['water',25,'Você acordou com sede'],
 ['food',20,'Você acordou com fome']
]
let vigia=[]
function dormir(){
 if(!game||job||falling)return
 // o que já está crítico não impede de dormir; só o que piorar durante o sono acorda
 vigia=alarmes.filter(([k,v])=>game[k]>=v);fast=true
}
function vigiarSono(g){
 if(!fast||g.end)return
 const a=vigia.find(([k,v])=>g[k]<v)
 if(a){fast=false;tell(a[2],5);save()}
}
function makeCamp(){
 const hut=add(new T.Group()),pit=add(new T.Group()),flames=new T.Group(),axe=new T.Group()
 pit.add(flames);S.add(C);C.add(axe)
 function block(parent,geo,mat,x,y,z){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o}
 const timber=lam(0x85502e,{map:wood}),canvas=lam(0xb36d35,{map:cloth,side:T.DoubleSide}),iron=lam(0x697481)
 for(let sign of [-1,1]){
  let side=block(hut,new T.BoxGeometry(2.38,.08,3.5),canvas,sign*.67,.98,-1.6);side.rotation.z=-sign*.97
  for(let z of [-3.26,.06]){
   let pole=block(hut,new T.CylinderGeometry(.048,.063,2.65,9),timber,sign*.66,1.03,z);pole.rotation.z=sign*.59
  }
 }
 block(hut,new T.ConeGeometry(1.55,1.98,3).scale(1,.99,.05),canvas,0,.98,-3.27)
 block(hut,new T.BoxGeometry(2.43,.1,3.3),timber,0,.07,-1.56)
 block(hut,new T.BoxGeometry(1,.19,2.2),lam(0x384d43),0,.19,-1.67)
 pit.position.z=1.8
 for(let i=0;i<12;i++)block(pit,new T.DodecahedronGeometry(.166),lam(0x63605e),.56*sin(i*.524),.09,.56*cos(i*.524))
 for(let i=0;i<5;i++){
 let l=block(pit,new T.CylinderGeometry(.084,.09,.82,9),timber,0,.17+i*.048,0);l.rotation.z=1.57;l.rotation.y=i*1.4
 let f=block(flames,new T.PlaneGeometry(.45,.92).translate(0,.42,0),new T.MeshBasicMaterial({map:blaze,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),.17*sin(i*2),.28,.12*cos(i));f.rotation.y=i*1.25
 }
 const lamp=new T.PointLight(0xff872f,12,8,1.65);lamp.position.y=.86;pit.add(lamp) // fora de flames: ligar/desligar luz recompila os materiais
 // machado modelado no Blender (blender_modelar.py): origem na mão, cabo em +Y, gume para -Z
 for(const n of ['axe_handle','axe_head','axe_wedge'])axe.add(mesh3d(n))
 const wrap=mesh3d('axe_wrap');wrap.visible=false;axe.add(wrap)
 axe.position.set(.27,-.245,-.45);axe.scale.setScalar(.86)
 return {hut,pit,flames,axe,lamp,wrap}
}
function startRun(g){
 game=g;initBag(g);falling=job=aim=null;crouch=shake=ttl=0;bag(false);fast=false;elapsed=0
 if(g){X=g.X;Z=g.Z;yaw=g.yaw;pitch=g.pitch;save()}
 else {X=4;Z=16;yaw=.335;pitch=.075;mode=1;climaTexto()}
 for(let o of cabin)o.visible=!g
 R.shadowMap.needsUpdate=true
 $('janela').hidden=true;$('survival').hidden=!g;$('clima').hidden=!!g
 $('notice').textContent='';$('choose').hidden=true
 play(true)
}
async function landscape(){
 try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen()}catch{}
 try{await screen.orientation.lock('landscape')}catch{}
}
function cycle(dt,dist){
 let g=game
 camp.axe.visible=!!g;camp.pit.visible=!!g;camp.hut.visible=!!g?.shelter
 effects(dt,dist)
 if(!g){
  dome.material.color.setScalar(1);foliage.material.color.setScalar(1);S.fog.color.set(0xb9cfe4);sun.intensity=1.32;hemi.intensity=1.73;return
 }
 let d=hypot(X,Z-1.8),near=d<3.65,cover=near&&g.shelter
 if(dist||!cover||g.fuel<=0)fast=false
 if(running&&!book&&!g.end){
  let delta=dt*(fast?.4:1/28)
  mode=g.h<17?1:g.h<24?2:1
  advance(g,delta,near,cover,mode,dist>.001?1:0)
  vigiarSono(g)
  elapsed+=dt;if(elapsed>3){save();elapsed=0}
 }
 let day=max(.075,min(1,(18.8-g.h)/3.2)) 
 if(g.h>28)day=.075+.39*(g.h-28)
 dome.material.color.setScalar(day);foliage.material.color.setScalar(.1+.9*day) // agulhas não recebem luz: escurecem com o dia
 sun.intensity=1.32*day;hemi.intensity=.21+day*1.52
 S.fog.color.set(0xb9cfe4).multiplyScalar(day)
 camp.flames.visible=g.fuel>0;camp.lamp.intensity=g.fuel>0?13+sin(t*17)*1.4:0
 camp.flames.scale.y=.95+.1*sin(t*12)
 guidePlayer(g,near)
 if(g.end&&running){
  memoria=null;try{localStorage.removeItem(slot)}catch{}
  play(false);menuHome();$('notice').textContent=g.end
 }
}
function bearing(x,z){
 let a=Math.atan2(x,-z)+yaw
 return ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)+16)%8]
}
// 1º toque avisa, 2º toque confirma (confirm() é bloqueado em iframe sandbox)
let armado=null
function desarmar(){
 if(!armado)return
 clearTimeout(armado.timer);armado.em.textContent=armado.texto;armado=null
}
function confirmarNova(b){
 if(!readSave()||armado?.b===b){desarmar();return true}
 desarmar()
 const em=b.querySelector('em')
 armado={b,em,texto:em.textContent,timer:setTimeout(desarmar,4000)}
 em.textContent='Apagar a salva? Toque de novo'
 return false
}
function menuHome(){
 desarmar()
 $('choose').hidden=false;$('start').hidden=true
 $('resume').hidden=!readSave()
 $('notice').textContent=''
}
function setup(){
 bindKit()
 menuHome()
 $('resume').onclick=()=>startRun(readSave())
 $('visit').onclick=()=>startRun(null)
 $('home').onclick=menuHome
 document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{
 if(!confirmarNova(b))return
 startRun(fresh(+b.dataset.level))
 })
 $('doit').onclick=act
 $('eat').onclick=()=>{if(game.rations&&!job)begin("eat",1,null,()=>{game.rations--;game.food=100})}
 $('drink').onclick=()=>{if(!job)begin("drink",1.5,null,()=>{game.water=100})}
 $('sleep').onclick=dormir
 window.addEventListener('pagehide',save)
}
