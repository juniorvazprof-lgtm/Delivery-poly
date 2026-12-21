// Geometria estática compartilhada pela floresta
function floresta(){
 const load=name=>{let t=new T.TextureLoader().load(name);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
 const normal=load('cristais.webp'), bark=load('casca.jpg'),bn=load('cascaN.webp')
 bark.repeat.set(1,4);bn.repeat.copy(bark.repeat)
 const barkMat=new T.MeshStandardMaterial({color:0x766050,map:bark,normalMap:bn,roughness:.94})
 pinheiros=plantarPinheiros(barkMat)
 const neve=new T.MeshStandardMaterial({color:0xdce9f4,normalMap:normal,roughness:.84})
 function spread(g,m,list){
  let o=add(new T.InstancedMesh(g,m,list.length))
  list.forEach((mat,i)=>o.setMatrixAt(i,mat))
  return o
 }
 function place(x,y,z,w,h,d,angle=0){
  return new T.Matrix4().makeRotationY(angle).scale(new V(w,h,d)).setPosition(x,y,z)
 }
 const pedras=[],capas=[],gravetos=[],drifts=[],bases=[],fustes=[]
 function twig(a,b,r,arr=gravetos){
  const v=b.clone().sub(a),m=a.clone().lerp(b,.5)
  arr.push(new T.Matrix4().compose(m,new T.Quaternion().setFromUnitVectors(new V(0,1,0),v.clone().normalize()),new V(r,v.length(),r)))
 }
 for(let [x,z,k,r] of trees){
  const y=hill(x,z)
  bases.push(place(x,y-.12,z,k*.95,k*.33,k*.74,r))
  if(hypot(x,z)>35)continue
  for(let j=0;j<3;j++){
   let a=r+j*2,b=x+cos(a)*1.32,c=z+sin(a)*1.32
   drifts.push(place(b,hill(b,c)-.12,c,.64+rand(),.18+rand()*.21,.4+rand()*.5,a))
  }
  if(rand()<.46){
   const X=x+1.1,Z=z+.57,Y=hill(X,Z)-.06,l=.28+rand()*.74
   pedras.push(place(X,Y,Z,l,.63*l,.83*l,r))
   capas.push(place(X,Y+.34*l,Z,l*.93,.4*l,.8*l,r))
  }
  let base=new V(x-.93,hill(x-.93,z)-.09,z)
  for(let i=0;i<5;i++){
   let end=base.clone().add(new V(rand()-.5,.32+rand()*.68,rand()-.5))
   twig(base,end,.013)
   for(let s of [-1,1])twig(base.clone().lerp(end,.63),end.clone().add(new V(.19*s,rand()*.16-.1,rand()*.22)),.008)
  }
  if(rand()<.27){
   let a=new V(x+.4,y-.32,z+.6),b=a.clone().add(new V(.62,2+rand()*2.5,.36))
   twig(a,b,.102,fustes)
   for(let i=0;i<13;i++){
    let p=a.clone().lerp(b,.22+i*.057),c=p.clone().add(new V(.61*cos(i*2.4),rand()*.5,.61*sin(i*2.4)))
    twig(p,c,.028);twig(c,c.clone().add(new V(.19*cos(i),.28,.16)),.014)
   }
  }
  let p1=new V(x+.66,y+.15,z-.21),p2=new V(x+1.57,hill(x+1.57,z-.66)+.12,z-.66)
  twig(p1,p2,.035)
 }
 const shape=new T.IcosahedronGeometry(1,1),v=shape.attributes.position
 for(let i=0;i<v.count;i++){
  let a=new V().fromBufferAttribute(v,i)
  a.multiplyScalar(1+.086*sin(a.x*5+a.z*2)*cos(a.y*6)+.04*sin(a.z*9))
  v.setXYZ(i,a.x,a.y,a.z)
 }
 shape.computeVertexNormals()
 spread(shape,new T.MeshStandardMaterial({color:0x575960,map:stone,bumpMap:stone,bumpScale:.05}),pedras).castShadow=true
 let soft=new T.SphereGeometry(1,9,6)
 spread(soft,neve,capas.concat(bases,drifts))
 spread(new T.CylinderGeometry(.22,1,1,4,1,true),lam(0x493c32),gravetos)
 spread(new T.CylinderGeometry(.46,1,1,12),barkMat,fustes).castShadow=true
 // Cristais em escala métrica e rugosidade da neve
 let surf=normal.clone();surf.repeat.set(31,31);surf.needsUpdate=true
 return new T.MeshStandardMaterial({color:0xf3faff,vertexColors:true,normalMap:surf,normalScale:new T.Vector2(.54,.54),roughness:.78})
}
function luzDeInverno(){
 R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.93
 let sky=texture((c,n)=>{
 let g=c.createLinearGradient(0,0,0,n)
 for(let [t,col] of [[0,'#425975'],[.32,'#748da9'],[.49,'#c2d4e5'],[.58,'#b9cfe4'],[1,'#b9cfe4']])g.addColorStop(t,col)
 c.fillStyle=g;c.fillRect(0,0,n,n)
 },256)
 sky.colorSpace=T.SRGBColorSpace
 let dome=mesh(new T.SphereGeometry(118,36,24),new T.MeshBasicMaterial({map:sky,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}))
 dome.renderOrder=-10
 return dome
}
