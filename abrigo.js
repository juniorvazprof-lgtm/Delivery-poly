const windowsList=[]
let nearby,stepBuffer,lowpass
function glazing(){
 const frameMat=lam(0x724528,{map:wood}),glassMat=new T.MeshBasicMaterial({color:0x9ed5ed,transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide})
 function windowAt(x,z,rot,w){
  const group=add(new T.Group());group.position.set(x,1.61,z);group.rotation.y=rot
  function piece(parent,x,y,z,w,h,d,mat=frameMat){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m}
  for(let s of [-1,1]){
   piece(group,s*w/2,0,0,.14,1.57,.51)
   piece(group,0,.69*s,0,w+.24,.14,.54)
  }
  piece(group,0,-.765,0,w+.39,.085,.74)
  piece(group,0,-.682,.314,w+.2,.08,.19,lam(0xe0edff))
  let leaf=new T.Group();group.add(leaf)
  for(let s of [-1,1]){
   let parent=s>0?leaf:group,offset=s*.049
   let pane=piece(parent,s*w/4,0,offset,w/2,1.29,.012,glassMat);pane.userData.glass=true
   for(let side of [-1,1]){
    piece(parent,s*w/4+side*(w/4-.025),0,offset,.052,1.31,.064)
    piece(parent,s*w/4,.618*side,offset,w/2,.054,.07)
   }
  }
  piece(leaf,.094,0,-.017,.037,.23,.05,lam(0xcc9250))
  windowsList.push({x,z,w,leaf,open:false,group})
 }
 for(let s of [-1,1]){
  for(let b of [-1,1])windowAt(s*3.15,b*4.5,b>0?0:Math.PI,2.17)
  windowAt(s*5.19,0,s*Math.PI/2,2.74)
 }
 $('janela').onclick=()=>{if(nearby)nearby.open=!nearby.open}
}
function updateWindows(dt){
 let best=3.48,air=0;nearby=null
 for(let win of windowsList){
  let d=hypot(X-win.x,Z-win.z)
  if(d<best){best=d;nearby=win}
  win.leaf.position.x+=((win.open?-win.w*.5:0)-win.leaf.position.x)*min(1,dt*9)
  air=max(air,-win.leaf.position.x*2/win.w/(1+.24*d))
 }
 $('janela').hidden=!nearby
 if(nearby)$('janela').lastChild.textContent=nearby.open?'Fechar janela':'Abrir janela'
 return air
}
async function clip(name){
 const res=await fetch(window.RECURSOS?.[name+'.mp3']||name+'.mp3')
 if(!res.ok)throw Error(name)
 return ctx.decodeAudioData(await res.arrayBuffer())
}
function audio(){
 if(ctx)return ctx.resume()
 ctx=new AudioContext();ctx.resume()
 noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
 let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=random()*2-1
 lowpass=ctx.createBiquadFilter();lowpass.frequency.value=10000;lowpass.connect(ctx.destination)
 function loop(name,out){
  let g=ctx.createGain();g.gain.value=0;g.connect(out)
  clip(name).then(b=>{
   let src=ctx.createBufferSource();src.buffer=b;src.loop=true;src.connect(g);src.start()
  }).catch(console.warn)
  return g.gain
 }
 wind=loop('wind',lowpass);crackle=loop('fire',ctx.destination)
 clip('steps').then(b=>stepBuffer=b).catch(console.warn)
}
function stride(inside){
 if(!ctx||muted)return
 if(inside||!stepBuffer)return burst(.4,inside?190:930,.32)
 let s=ctx.createBufferSource(),g=ctx.createGain()
 s.buffer=stepBuffer;s.playbackRate.value=.87+random()*.21;g.gain.value=.78
 s.connect(g).connect(ctx.destination);s.start()
}
