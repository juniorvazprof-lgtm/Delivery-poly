// Monta geometrias a partir de modelos3d.js (exportado do Blender por blender_modelar.py).
// Se algo falhar no aparelho, usa uma forma simples para o jogo não travar.
const geoCache3d={}
function fallback3d(name){
 const g=/hand/.test(name)?new THREE.SphereGeometry(.045,10,8):/sleeve/.test(name)?new THREE.CylinderGeometry(.06,.07,1,10).translate(0,.5,0)
  :/log|split|block/.test(name)?new THREE.CylinderGeometry(.1,.1,.5,10):new THREE.BoxGeometry(.05,.05,.05)
 const n=g.attributes.position.count,c=new Uint8Array(n*3).fill(150)
 g.setAttribute('color',new THREE.BufferAttribute(c,3,true));return g
}
function geo3d(name){
 if(geoCache3d[name])return geoCache3d[name]
 let g
 try{
  const m=MODELOS3D[name],b=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer}
  g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b(m.p)),3))
  g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b(m.n)),3,true))
  g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(b(m.c)),3,true))
  g.setIndex(new THREE.BufferAttribute(m.big?new Uint32Array(b(m.i)):new Uint16Array(b(m.i)),1))
  g.computeBoundingSphere()
 }catch(e){console.warn('modelo 3D',name,e);g=fallback3d(name)}
 return geoCache3d[name]=g
}
const matSpec3d={axe_head:{metalness:.3,roughness:.4},axe_handle:{roughness:.62},pot:{metalness:.5,roughness:.4},hand_grip:{roughness:.85},hand_hold:{roughness:.85},hand_wide:{roughness:.85}}
const matCache3d={}
function mat3d(name){
 if(!matCache3d[name])matCache3d[name]=new THREE.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.9,metalness:0},matSpec3d[name]||{}))
 return matCache3d[name]
}
// versão espelhada em X (mão esquerda): inverte X e a ordem dos triângulos
function geo3dMirror(name){
 const k=name+'~m';if(geoCache3d[k])return geoCache3d[k]
 const g=geo3d(name).clone(),p=g.attributes.position.array,n=g.attributes.normal.array
 for(let i=0;i<p.length;i+=3){p[i]=-p[i];n[i]=-n[i]}
 if(g.index){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}}
 return geoCache3d[k]=g
}
function mesh3d(name,opts={}){return new THREE.Mesh(opts.mirror?geo3dMirror(name):geo3d(name),opts.mat||mat3d(name))}
