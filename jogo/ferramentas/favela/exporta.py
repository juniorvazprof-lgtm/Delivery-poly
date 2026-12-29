# limpa a luz assada, compacta e grava jogo/modelos/casa
import numpy as np,ctypes as C,json,os,base64
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
from glb import G
OUT='/home/user/Delivery-poly/jogo/modelos/favela/';TX=OUT+'../casa/t/';os.makedirs(OUT,exist_ok=True);LM=3072;TETO=8.
m=np.load('out/malhas.npz');D=json.load(open('out/dados.json'));lm=np.load('out/lm.npy').astype(np.float32)
ul=m['ul']*LM;mi=m['mi'];mask=np.zeros((LM,LM),bool);k=0
for n,_ in mi:
    a=ul[k:k+n];k+=n;x0,y0=np.floor(a.min(0)+.02).astype(int);x1,y1=np.ceil(a.max(0)-.02).astype(int);mask[y0:max(y1,y0+1),x0:max(x1,x0+1)]=True
vazio=lm.sum(2)<=0;ix=edt(~mask|vazio,return_distances=False,return_indices=True);lm=lm[ix[0],ix[1]]
L=C.CDLL('oidnlib/oidn/lib.linux.x64/libtbb.so.12.5',mode=C.RTLD_GLOBAL) if 0 else None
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
p,n,u=m['p3'],m['n3'],m['u3'];c=np.load('out/mob.npy');vale=np.repeat(np.isfinite(p.reshape(-1,9)).all(1)&np.isfinite(n.reshape(-1,9)).all(1),3);p,n,u,c=p[vale],n[vale],u[vale],c[vale];luz=(cod(c)*255).round();
# cantos dentro de outra peca ficam pretos: media por posicao+normal
ch=np.c_[p.round(3),n.round(1)];_,iv=np.unique(ch,axis=0,return_inverse=True);iv=iv.ravel();s=np.zeros((iv.max()+1,3));ct=np.zeros(iv.max()+1);np.add.at(s,iv,c);np.add.at(ct,iv,1);c=(s/ct[:,None])[iv]
luz=(cod(c)*255).round();i,iv=dedupe(p,(n*30).round(),u,(luz/6).round());uu=u[i].copy();uu[:,1]=1-uu[:,1]
ncel=np.clip(((p.reshape(-1,3,3).mean(1)[:,[0,2]]+[20,22])/[10,13.25]).astype(int),0,3);tri=iv.reshape(-1,3)
for cel in range(16):                                                          # blocos de 15 x 11,5 m: o que esta fora do quadro nao e desenhado
    t=tri[(ncel[:,0]+ncel[:,1]*4)==cel]
    if not len(t):continue
    q,ti=np.unique(t,return_inverse=True);k=i[q];ti=ti.ravel()
    at={'POSITION':g.ac(p[k].astype(np.float32),'VEC3',34962,True),'NORMAL':g.ac(np.c_[(n[k]*127).round(),np.zeros(len(k))].astype(np.int8).view(np.uint8).reshape(-1,4),'VEC4',34962),'TEXCOORD_0':g.ac((uu[q].clip(0,1)*65535).round().astype(np.uint16),'VEC2',34962,norm=True),'COLOR_0':g.ac(np.c_[luz[k],np.full(len(k),255)].astype(np.uint8),'VEC4',34962,norm=True)}
    a=g.j['accessors'][at['NORMAL']];a.update(componentType=5120,type='VEC3',normalized=True);g.j['bufferViews'][a['bufferView']]['byteStride']=4
    g.j['meshes'].append({'name':f'moveis{cel}','primitives':[{'attributes':at,'indices':g.ac(ti.astype(np.uint16 if len(k)<65536 else np.uint32),'SCALAR',34963)}]});no.append({'name':f'moveis{cel}','mesh':len(g.j['meshes'])-1})
g.j['nodes']=no;g.j['scenes']=[{'nodes':list(range(len(no)))}];g.j['scene']=0;g.j['samplers']=[];g.grava(OUT+'favela.glb');print('moveis vert',len(i))
Image.open('out/atlas-c.png').save(OUT+'moveis-c.webp',quality=84,method=6)
a=np.asarray(Image.open('out/atlas-n.png'));Image.fromarray(np.dstack([a[...,0],a[...,1],a[...,3]])).resize((1024,1024),3).save(OUT+'moveis-n.webp',quality=86,method=6)
G1={'herringbone_parquet','old_wooden_floor_02','interior_tiles','painted_plaster_wall','yellow_plaster','floor_tiles_06','clay_roof_tiles_02','damaged_plaster','asphalt_02','red_brick_plaster_patch_02','red_plaster_weathered','blue_plaster_weathered'}
G1|={'tijolo_baiano','placas'}
for n in sorted({x[0] for x in D['mat'].values()}):
    r=1024 if n in G1 else 512
    if os.path.exists(f'{TX}{n}-c.webp'):continue
    Image.open(f'ph/tex/{n}-d.jpg').convert('RGB').resize((r,r),3).save(f'{TX}{n}-c.webp',quality=80,method=6);Image.open(f'ph/tex/{n}-n.jpg').convert('RGB').resize((512,512),3).save(f'{TX}{n}-n.webp',quality=80,method=6)
# sondas: media e direcao; as que caem dentro de parede copiam a vizinha
s=np.load('out/sondas.npz');ny,nz,nx=s['n'];Pp=s['p'];E=np.zeros((len(Pp),6,3),np.float32);E[s['usa']]=s['e'];dentro=~s['usa']
for b in D['caixas']:
    if b[6] not in('vazado','chao'):dentro|=((Pp>np.array(b[:3])-.06)&(Pp<np.array(b[3:6])+.06)).all(1)
med=E.mean(1);lum=E@[.2126,.7152,.0722];dirr=(lum[:,::2]-lum[:,1::2])/(2*lum.mean(1,keepdims=True)+1e-5);dentro|=med.sum(1)<=1e-5
W=dentro.reshape(ny,nz,nx)
def enche(a):
    a=a.reshape(ny,nz,nx,-1).copy()
    i=edt(W,sampling=(1.,.7,.7),return_distances=False,return_indices=True);return a[i[0],i[1],i[2]]
A=(cod(enche(med))*255).round().astype(np.uint8);B=((enche(dirr).clip(-1,1)*.5+.5)*255).round().astype(np.uint8);al=np.full((ny,nz,nx,1),255,np.uint8)
json.dump({'piso':D['piso'],'bases':D['bases'],'ronda':D['ronda'],'rotas':D['rotas'],'caixas':D['caixas'],'vidro':D['vidro'],'clara':D['clara'],'mat':{k:[v[0],[round(x,3) for x in v[1]],v[2]] for k,v in D['mat'].items()},'teto':TETO,'sonda':{'min':[-20.5,-.025,-21.5],'tam':[float(nx)*.5,ny*.75,float(nz)*.5],'n':[int(nx),int(nz),int(ny)],'a':base64.b64encode(np.concatenate([A,al],-1).tobytes()).decode(),'b':base64.b64encode(np.concatenate([B,al],-1).tobytes()).decode()}},open(OUT+'favela.json','w'),separators=(',',':'))
import shutil;[shutil.copy(f'out/horizonte-{q}.webp',OUT) for q in 'ns']
tot=0
for r,_,fs in os.walk(OUT):
    for f_ in fs:tot+=os.path.getsize(r+'/'+f_)
print({f_:os.path.getsize(OUT+f_)//1024 for f_ in os.listdir(OUT)},'total',tot//1024,'KB','mediana luz',np.median(res[mask]))
