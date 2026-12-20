const T=THREE,R=new T.WebGLRenderer({antialias:true});R.setSize(innerWidth,innerHeight);document.body.appendChild(R.domElement)
R.outputColorSpace=T.SRGBColorSpace
const S=new T.Scene();S.add(new T.HemisphereLight(0xdde8ff,0x554433,1.6));const d=new T.DirectionalLight(0xffffff,2.2);d.position.set(2,3,2);S.add(d)
const C=new T.PerspectiveCamera(35,innerWidth/innerHeight,.01,20)
const names=(location.hash.slice(1)||'axe_handle,axe_head,axe_wedge,axe_wrap').split(',')
const g=new T.Group();for(const n of names){const m=new T.Mesh(geo3d(n),mat3d(n));g.add(m)};S.add(g)
const box=new T.Box3().setFromObject(g),c=box.getCenter(new T.Vector3()),sz=box.getSize(new T.Vector3()).length()
window.view=(a,e,k=1.3,dy=0)=>{const q=c.clone();q.y+=dy;C.position.set(q.x+sz*k*Math.sin(a)*Math.cos(e),q.y+sz*k*Math.sin(e),q.z+sz*k*Math.cos(a)*Math.cos(e));C.lookAt(q);R.setClearColor(0x8899aa);R.render(S,C)}
view(.9,.2)
