# limpa a luz assada, compacta e grava jogo/modelos/casa
import numpy as np,ctypes as C,json,os,base64
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
from glb import G
OUT='../../modelos/casa/';os.makedirs(OUT+'t',exist_ok=True);LM=2048;TETO=8.
m=np.load('out/malhas.npz');D=json.load(open('out/dados.json'));lm=np.load('out/lm.npy').astype(np.float32)
ul=m['ul']*LM;mi=m['mi'];mask=np.zeros((LM,LM),bool);k=0
for n,_ in mi:
    a=ul[k:k+n];k+=n;x0,y0=np.floor(a.min(0)+.02).astype(int);x1,y1=np.ceil(a.max(0)-.02).astype(int);mask[y0:max(y1,y0+1),x0:max(x1,x0+1)]=True
vazio=lm.sum(2)<=0;ix=edt(~mask|vazio,return_distances=False,return_indices=True);lm=lm[ix[0],ix[1]]
import glob
for f in glob.glob('oidnlib/oidn/lib.linux.x64/libtbb*'):
    q='oidnlib/oidn/lib.linux.x64/libtbb.so.12'
    if not os.path.exists(q):os.symlink(os.path.abspath(f),q)
C.CDLL(os.path.abspath('oidnlib/oidn/lib.linux.x64/libtbb.so.12'),mode=C.RTLD_GLOBAL);o=C.CDLL(os.path.abspath('oidnlib/oidn/lib.linux.x64/libOpenImageDenoise.so.1.4.3'));P=C.c_void_p
for f in('oidnNewDevice','oidnNewFilter'):getattr(o,f).restype=P
dv=P(o.oidnNewDevice(0));o.oidnCommitDevice(dv);f=P(o.oidnNewFilter(dv,b'RTLightmap'));lm=np.ascontiguousarray(lm);res=np.zeros_like(lm);z=C.c_size_t
for n,a in((b'color',lm),(b'output',res)):o.oidnSetSharedFilterImage(f,n,a.ctypes.data_as(P),3,z(LM),z(LM),z(0),z(0),z(0))
o.oidnCommitFilter(f);o.oidnExecuteFilter(f);e=C.c_char_p();print('oidn',o.oidnGetDeviceError(dv,C.byref(e)),e.value,res.mean(),lm.mean())
res=res[ix[0],ix[1]].clip(0)
np.save('out/lm-limpo.npy',res);# clareia as sombras (a tela do celular tem pouco contraste) sem mudar a cor
def claro(a):l=np.maximum(a@np.array([.2126,.7152,.0722],np.float32),1e-4)[...,None];return a*(1.25*l**.62/l)
cod=lambda a:np.sqrt(np.clip(claro(a)/TETO,0,1))
img=(cod(res)*255+np.random.RandomState(1).rand(LM,LM,1)-.5).clip(0,255).round().astype(np.uint8)[::-1];Image.fromarray(img).save(OUT+'luz.webp',quality=90,method=6)
g=G();no=[];g.j['materials']=[];NM=list(D['mat'])
def dedupe(*a):
    c=np.concatenate([x.reshape(len(x),-1).astype(np.float64) for x in a],1).round(5);_,i,iv=np.unique(c,axis=0,return_index=True,return_inverse=True);return i,iv.ravel()
off=np.r_[0,np.cumsum(mi[:,0])]
for t,n in enumerate(NM):
    ids=[];tri=[]
    for f_ in np.nonzero(mi[:,1]==t)[0]:
        a=off[f_];c=mi[f_,0]
        for q in([0,1,2],[0,2,3])[:c-2]:tri+=[a+x for x in q]
    if not tri:continue
    tri=np.array(tri);q,iv=np.unique(tri,return_inverse=True);uv=m['uv'][q].copy();uv[:,1]*=-1;l=m['ul'][q].copy();l[:,1]=1-l[:,1]
    at={'POSITION':g.ac(m['v'][q].astype(np.float32),'VEC3',34962,True),'NORMAL':g.ac(np.c_[(m['nf'][q]*127).round(),np.zeros(len(q))].astype(np.int8).view(np.uint8).reshape(-1,4),'VEC4',34962),'TEXCOORD_0':g.ac(uv.astype(np.float32),'VEC2',34962),'TEXCOORD_1':g.ac((l*65535).round().astype(np.uint16),'VEC2',34962,norm=True)}
    a=g.j['accessors'][at['NORMAL']];a.update(componentType=5120,type='VEC3',normalized=True);g.j['bufferViews'][a['bufferView']]['byteStride']=4
    g.j['meshes'].append({'name':n,'primitives':[{'attributes':at,'indices':g.ac(iv.astype(np.uint16),'SCALAR',34963)}]});no.append({'name':n,'mesh':len(g.j['meshes'])-1})
# moveis
p,n,u=m['p3'],m['n3'],m['u3'];c=np.load('out/mob.npy');luz=(cod(c)*255).round();
# cantos dentro de outra peca ficam pretos: media por posicao+normal
ch=np.c_[p.round(3),n.round(1)];_,iv=np.unique(ch,axis=0,return_inverse=True);iv=iv.ravel();s=np.zeros((iv.max()+1,3));ct=np.zeros(iv.max()+1);np.add.at(s,iv,c);np.add.at(ct,iv,1);c=(s/ct[:,None])[iv]
luz=(cod(c)*255).round();i,iv=dedupe(p,(n*30).round(),u,(luz/6).round());uu=u[i].copy();uu[:,1]=1-uu[:,1]
at={'POSITION':g.ac(p[i].astype(np.float32),'VEC3',34962,True),'NORMAL':g.ac(np.c_[(n[i]*127).round(),np.zeros(len(i))].astype(np.int8).view(np.uint8).reshape(-1,4),'VEC4',34962),'TEXCOORD_0':g.ac((uu.clip(0,1)*65535).round().astype(np.uint16),'VEC2',34962,norm=True),'COLOR_0':g.ac(np.c_[luz[i],np.full(len(i),255)].astype(np.uint8),'VEC4',34962,norm=True)}
a=g.j['accessors'][at['NORMAL']];a.update(componentType=5120,type='VEC3',normalized=True);g.j['bufferViews'][a['bufferView']]['byteStride']=4
g.j['meshes'].append({'name':'moveis','primitives':[{'attributes':at,'indices':g.ac(iv.astype(np.uint32),'SCALAR',34963)}]});no.append({'name':'moveis','mesh':len(g.j['meshes'])-1})
g.j['nodes']=no;g.j['scenes']=[{'nodes':list(range(len(no)))}];g.j['scene']=0;g.j['samplers']=[];g.grava(OUT+'casa.glb');print('moveis vert',len(i))
Image.open('out/atlas-c.png').save(OUT+'moveis-c.webp',quality=84,method=6)
a=np.asarray(Image.open('out/atlas-n.png'));Image.fromarray(np.dstack([a[...,0],a[...,1],a[...,3]])).resize((1024,1024),3).save(OUT+'moveis-n.webp',quality=86,method=6)
G1={'herringbone_parquet','old_wooden_floor_02','interior_tiles','painted_plaster_wall','yellow_plaster','floor_tiles_06','clay_roof_tiles_02','damaged_plaster'}
for n in sorted({x[0] for x in D['mat'].values()}):
    r=1024 if n in G1 else 512
    Image.open(f'ph/tex/{n}-d.jpg').convert('RGB').resize((r,r),3).save(f'{OUT}t/{n}-c.webp',quality=80,method=6);Image.open(f'ph/tex/{n}-n.jpg').convert('RGB').resize((512,512),3).save(f'{OUT}t/{n}-n.webp',quality=80,method=6)
# sondas: media e direcao; as que caem dentro de parede copiam a vizinha
s=np.load('out/sondas.npz');E=s['e'];ny,nz,nx=s['n'];Pp=s['p'];dentro=np.zeros(len(Pp),bool)
for b in D['caixas']:
    if b[6]!='vazado':dentro|=((Pp>np.array(b[:3])-.06)&(Pp<np.array(b[3:6])+.06)).all(1)
med=E.mean(1);lum=E@[.2126,.7152,.0722];dirr=(lum[:,::2]-lum[:,1::2])/(2*lum.mean(1,keepdims=True)+1e-5);dentro|=med.sum(1)<=1e-5
W=dentro.reshape(ny,nz,nx)
def enche(a):
    a=a.reshape(ny,nz,nx,-1).copy()
    for y in range(ny):i=edt(W[y],return_distances=False,return_indices=True);a[y]=a[y][i[0],i[1]]
    return a
A=(cod(enche(med))*255).round().astype(np.uint8);B=((enche(dirr).clip(-1,1)*.5+.5)*255).round().astype(np.uint8);al=np.full((ny,nz,nx,1),255,np.uint8)
json.dump({'caixas':D['caixas'],'vidro':D['vidro'],'mat':{k:[v[0],[round(x,3) for x in ([1.55,1.08,.88] if k=='azul' else v[1])],v[2]] for k,v in D['mat'].items()},'teto':TETO,'sonda':{'n':[int(nx),int(nz),int(ny)],'a':base64.b64encode(np.concatenate([A,al],-1).tobytes()).decode(),'b':base64.b64encode(np.concatenate([B,al],-1).tobytes()).decode()}},open(OUT+'casa.json','w'),separators=(',',':'))
for n in('homem','mulher'):open(OUT+f'refem-{n}.glb','wb').write(open(f'out/refem-{n}.glb','rb').read())
tot=0
for r,_,fs in os.walk(OUT):
    for f_ in fs:tot+=os.path.getsize(r+'/'+f_)
print({f_:os.path.getsize(OUT+f_)//1024 for f_ in os.listdir(OUT)},'total',tot//1024,'KB','mediana luz',np.median(res[mask]))
