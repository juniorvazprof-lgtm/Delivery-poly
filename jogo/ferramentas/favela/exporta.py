# limpa a luz assada, compacta e grava jogo/modelos/casa
import numpy as np,ctypes as C,json,os,base64,pickle,sys
PL=pickle.load(open('out/planta.pkl','rb'));GH=np.array(PL['GH']);GD=np.array(PL['GD']);VZ=np.array(PL['vz']);b64=lambda a:base64.b64encode(a.tobytes()).decode()
NB,TB=16,10.;bloco=lambda c:(np.clip((c[:,0]+80)//TB,0,NB-1)+NB*np.clip((c[:,2]+80)//TB,0,NB-1)).astype(int)
TRI=[];BLO={}
def ordena(tri,p):                                                             # triangulos agrupados por bloco de 10 m, para desenhar so o que da para ver
    c=p[tri].mean(1);b=bloco(c);o=np.argsort(b,kind='stable');tri,b=tri[o],b[o];TRI.append((p[tri],b));u,i,n=np.unique(b,return_index=True,return_counts=True);return tri,[[int(a),int(x)*3,int(y)*3] for a,x,y in zip(u,i,n)]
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
def claro(a):l=np.maximum(a@np.array([.2126,.7152,.0722],np.float32),1e-4)[...,None];return a*(1.33*l**.50/l)
cod=lambda a:np.sqrt(np.clip(claro(a)/TETO,0,1))
img=(cod(res)*255+np.random.RandomState(1).rand(LM,LM,1)-.5).clip(0,255).round().astype(np.uint8)[::-1];Image.fromarray(img).save(OUT+'luz.webp',quality=90,method=6)
g=G();no=[];g.j['materials']=[];NM=list(D['mat'])
# materiais velhos no lugar dos lisos, sem mexer na luz ja calculada
VELHO={'tijolo':('tijolo_velho',(1.12,1.10,1.08)),'cimento':('cimento_velho',(1.05,1.03,1.0))}
for k_,(a_,c_) in VELHO.items():D['mat'][k_][:2]=[a_,c_]
def dedupe(*a):
    c=np.concatenate([x.reshape(len(x),-1).astype(np.float64) for x in a],1).round(5);_,i,iv=np.unique(c,axis=0,return_index=True,return_inverse=True);return i,iv.ravel()
off=np.r_[0,np.cumsum(mi[:,0])]
# por vertice: distancia ate a beirada de cima da face (de onde a agua escorre) e idade da parede
gasto=np.zeros((len(m['v']),4),np.uint8);gasto[:,3]=255
for f_ in range(len(mi)):
    a=slice(off[f_],off[f_+1]);v_=m['v'][a];n_=m['nf'][a.start];gasto[a,0]=((v_[:,1].max()-v_[:,1])/4*255).clip(0,255)
    k_=np.random.RandomState((int(round(float(n_[0])*20))*7919+int(round(float(n_[2])*20))*104729+int(round(float(v_[0]@n_)*4))*31+int(mi[f_,1])*17)%(2**31));gasto[a,1]=int(k_.beta(1.6,1.5)*255)
for t,n in enumerate(NM):
    ids=[];tri=[]
    for f_ in np.nonzero(mi[:,1]==t)[0]:a=off[f_];tri+=[a+x for q in PL['TRI'][f_] for x in q]
    if not tri:continue
    tri=np.array(tri).reshape(-1,3);tri,BLO[n]=ordena(tri,m['v']);q,iv=np.unique(tri.ravel(),return_inverse=True);iv=iv.ravel();uv=m['uv'][q].copy();uv[:,1]*=-1;l=m['ul'][q].copy();l[:,1]=1-l[:,1]
    at={'POSITION':g.ac(m['v'][q].astype(np.float32),'VEC3',34962,True),'NORMAL':g.ac(np.c_[(m['nf'][q]*127).round(),np.zeros(len(q))].astype(np.int8).view(np.uint8).reshape(-1,4),'VEC4',34962),'TEXCOORD_0':g.ac(uv.astype(np.float32),'VEC2',34962),'TEXCOORD_1':g.ac((l*65535).round().astype(np.uint16),'VEC2',34962,norm=True)}
    at['COLOR_0']=g.ac(gasto[q],'VEC4',34962,norm=True)
    a=g.j['accessors'][at['NORMAL']];a.update(componentType=5120,type='VEC3',normalized=True);g.j['bufferViews'][a['bufferView']]['byteStride']=4
    g.j['meshes'].append({'name':n,'primitives':[{'attributes':at,'indices':g.ac(iv.astype(np.uint16 if len(q)<65536 else np.uint32),'SCALAR',34963)}]});no.append({'name':n,'mesh':len(g.j['meshes'])-1})
# moveis
p,n,u=m['p3'],m['n3'],m['u3'];c=np.load('out/mob.npy');vale=np.repeat(np.isfinite(p.reshape(-1,9)).all(1)&np.isfinite(n.reshape(-1,9)).all(1),3);p,n,u,c=p[vale],n[vale],u[vale],c[vale];
from embreex import rtcore_scene as rs_
from embreex.mesh_construction import TriangleMesh
Tm=p.reshape(-1,3,3).astype(np.float32);Tw=np.concatenate([a for a,_ in TRI]).astype(np.float32);cena=rs_.EmbreeScene();TriangleMesh(cena,np.concatenate([Tm,Tw]));k=np.arange(6000)+.5;ph=np.arccos(1-2*k/6000);th=np.pi*(1+5**.5)*k;DR=np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)].astype(np.float32)
R_=np.random.RandomState(5);jj,ii=np.nonzero(~VZ);viu=np.zeros(len(Tm)+len(Tw),bool)
for q in R_.permutation(len(jj))[:2600]:
    a=R_.uniform(0,6.28);d=DR@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]],np.float32);h=cena.run(np.tile(np.array([-50+(ii[q]+.5)*.25,GH[jj[q],ii[q]]+R_.uniform(1,1.75),-50+(jj[q]+.5)*.25],np.float32),(6000,1)),d);viu[h[h>=0]]=True
ce=Tm.mean(1);ij=np.clip((ce[:,[0,2]]+50)*4,0,399).astype(int);perto=(GD[ij[:,1],ij[:,0]]<1.6)&(np.abs(ce[:,[0,2]])<50).all(1);fica=np.repeat(viu[:len(Tm)]|perto,3);print('moveis',len(Tm),'ficam',fica.sum()//3);p,n,u,c=p[fica],n[fica],u[fica],c[fica]
luz=(cod(c)*255).round();
# cantos dentro de outra peca ficam pretos: media por posicao+normal
ch=np.c_[p.round(3),n.round(1)];_,iv=np.unique(ch,axis=0,return_inverse=True);iv=iv.ravel();s=np.zeros((iv.max()+1,3));ct=np.zeros(iv.max()+1);np.add.at(s,iv,c);np.add.at(ct,iv,1);c=(s/ct[:,None])[iv]
luz=(cod(c)*255).round();i,iv=dedupe(p,(n*30).round(),u,(luz/6).round());uu=u[i].copy();uu[:,1]=1-uu[:,1]
for cel in('',):
    t,BLO['moveis']=ordena(iv.reshape(-1,3),p[i])
    q,ti=np.unique(t,return_inverse=True);k=i[q];ti=ti.ravel()
    at={'POSITION':g.ac(p[k].astype(np.float32),'VEC3',34962,True),'NORMAL':g.ac(np.c_[(n[k]*127).round(),np.zeros(len(k))].astype(np.int8).view(np.uint8).reshape(-1,4),'VEC4',34962),'TEXCOORD_0':g.ac((uu[q].clip(0,1)*65535).round().astype(np.uint16),'VEC2',34962,norm=True),'COLOR_0':g.ac(np.c_[luz[k],np.full(len(k),255)].astype(np.uint8),'VEC4',34962,norm=True)}
    a=g.j['accessors'][at['NORMAL']];a.update(componentType=5120,type='VEC3',normalized=True);g.j['bufferViews'][a['bufferView']]['byteStride']=4
    g.j['meshes'].append({'name':f'moveis{cel}','primitives':[{'attributes':at,'indices':g.ac(ti.astype(np.uint16 if len(k)<65536 else np.uint32),'SCALAR',34963)}]});no.append({'name':f'moveis{cel}','mesh':len(g.j['meshes'])-1})
g.j['nodes']=no;g.j['scenes']=[{'nodes':list(range(len(no)))}];g.j['scene']=0;g.j['samplers']=[];g.grava(OUT+'favela.glb');print('moveis vert',len(i))
Image.open('out/atlas-c.png').save(OUT+'moveis-c.webp',quality=84,method=6)
a=np.asarray(Image.open('out/atlas-n.png'));Image.fromarray(np.dstack([a[...,0],a[...,1],a[...,3]])).resize((1024,1024),3).save(OUT+'moveis-n.webp',quality=86,method=6)
G1={'herringbone_parquet','old_wooden_floor_02','interior_tiles','painted_plaster_wall','yellow_plaster','floor_tiles_06','clay_roof_tiles_02','damaged_plaster','asphalt_02','red_brick_plaster_patch_02','red_plaster_weathered','blue_plaster_weathered'}
G1|={'tijolo_baiano','placas','placas2','tijolo_velho','cimento_velho'}
for n in sorted({x[0] for x in D['mat'].values()}):
    r=1024 if n in G1 else 512
    if os.path.exists(f'{TX}{n}-c.webp') and n!='placas2':continue
    Image.open(f'ph/tex/{n}-d.jpg').convert('RGB').resize((r,r),3).save(f'{TX}{n}-c.webp',quality=80,method=6);Image.open(f'ph/tex/{n}-n.jpg').convert('RGB').resize((1024,1024) if 'velho' in n else (512,512),3).save(f'{TX}{n}-n.webp',quality=80,method=6)
# sondas: quatro alturas acima do piso em cada coluna de 0,5 m; so as colunas perto do piso vao para o arquivo
s=np.load('out/sondas.npz');ny,nz,nx=s['n'];Pp=s['p'];E=np.zeros((len(Pp),6,3),np.float32);E[s['usa']]=s['e'];dentro=~s['usa']
for b in D['caixas']:
    if b[6]!='vazado':dentro|=((Pp>np.array(b[:3])-.04)&(Pp<np.array(b[3:6])+.04)).all(1)
med=E.mean(1);lum=E@[.2126,.7152,.0722];dirr=(lum[:,::2]-lum[:,1::2])/(2*lum.mean(1,keepdims=True)+1e-5);dentro|=med.sum(1)<=1e-5;W=dentro.reshape(ny,nz,nx);ie=edt(W,sampling=(1.,.7,.7),return_distances=False,return_indices=True)
enche=lambda a:a.reshape(ny,nz,nx,-1)[ie[0],ie[1],ie[2]]
A=(cod(enche(med))*255).round().astype(np.uint8);B=((enche(dirr).clip(-1,1)*.5+.5)*255).round().astype(np.uint8);col=GD[1::2,1::2]<=1.1;hs=GH[1::2,1::2]
sonda=dict(min=[-50,-.10,-50],tam=[100,2.8,100],n=[int(nx),int(nz),int(ny)],rel=16,m=b64(np.packbits(col.ravel())),alt=b64((hs/16*255).round().astype(np.uint8)),a=b64(A.transpose(1,2,0,3)[col]),b=b64(B.transpose(1,2,0,3)[col]))
vale=GD<=.8;piso=dict(n=400,passo=.25,min=-50,m=b64(np.packbits(vale.ravel())),d=b64(np.packbits(~VZ.ravel())),h=b64((GH[vale]*1000).round().astype('<u2')))
# ---- o que se ve de cada trecho de 2,5 m do piso: raios em todas as direcoes contra o mapa inteiro
from embreex import rtcore_scene as rs_
from embreex.mesh_construction import TriangleMesh
T_=np.concatenate([a for a,_ in TRI]).astype(np.float32);Bk=np.concatenate([b for _,b in TRI]);cena=rs_.EmbreeScene();TriangleMesh(cena,T_);NR,RV=5000,2.5
k=np.arange(NR)+.5;ph=np.arccos(1-2*k/NR);th=np.pi*(1+5**.5)*k;DR=np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)].astype(np.float32);R_=np.random.RandomState(1);vis={}
jj,ii=np.nonzero(~VZ&(GD<=0));cx,cz=-50+(ii+.5)*.25,-50+(jj+.5)*.25;reg=((cx+50)//RV).astype(int)+40*((cz+50)//RV).astype(int)
for g_ in np.unique(reg):
    w=np.nonzero(reg==g_)[0];w=w[R_.permutation(len(w))[:10]];v=set()
    for n_,q in enumerate(w):
        a=R_.uniform(0,6.28);d=DR@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]],np.float32);o=np.tile(np.array([cx[q],GH[jj[q],ii[q]]+[1.65,1.65,1.1,1.65,.4][n_%5],cz[q]],np.float32),(NR,1));h=cena.run(o,d.astype(np.float32));v|=set(Bk[h[h>=0]].tolist())
    vis[int(g_)]=v
nt=np.bincount(Bk,minlength=NB*NB);cu=[nt[list(v)].sum() for v in vis.values()];print('visto por trecho: media',int(np.mean(cu)),'p95',int(np.percentile(cu,95)),'max',int(max(cu)),'de',int(nt.sum()),'trechos',len(vis))
bits=np.zeros((len(vis),NB*NB),np.uint8)
for i_,v in enumerate(vis.values()):bits[i_,list(v)]=1
# ---- desgaste: camadas que repetem e o mapa de sujeira do chao (R canto encardido, G limo, B poca)
from PIL import ImageDraw
from scipy.ndimage import gaussian_filter as gf,maximum_filter,zoom
Image.open('out/desgaste.png').save(OUT+'desgaste.webp',quality=82,method=6);Image.open('out/detrito.png').save(OUT+'detrito.webp',quality=80,method=6)
MS=2048;pa=Image.new('L',(MS,MS),0);dw=ImageDraw.Draw(pa);q_=lambda v:(v+50)/100*MS
for w_ in D['paredes']:dw.line([q_(w_[0]),q_(w_[1]),q_(w_[2]),q_(w_[3])],fill=255,width=1)
dp=edt(np.asarray(pa)==0)*100/MS;rr_=np.random.RandomState(8)
def ru_(n,k=4):
    s_=0
    for i_ in range(k):s_=s_+zoom(rr_.rand(n*2**i_,n*2**i_),MS/(n*2**i_),order=1 if n*2**i_>=256 else 3)[:MS,:MS]*.55**i_
    return (s_-s_.min())/(s_.max()-s_.min())
gz=zoom(GH,MS/400,order=1);gy_,gx_=np.gradient(gf(gz,8));decl=np.hypot(gx_,gy_)*MS/100;larg=maximum_filter(np.where(dp<4,dp,0)[::4,::4],size=33);larg=zoom(larg,4,order=1)
beco=(1-(larg-.7)/1.6).clip(0,1);r1,r2=ru_(60),ru_(24)
suj=(np.exp(-dp/.20)*(.55+.9*r1)+.45*np.exp(-dp/.7)*r2+.25*beco).clip(0,1);limo=((np.exp(-dp/.16)*1.2+.25*beco)*((r2-.38)*3.2).clip(0,1)*(.35+.65*beco)).clip(0,1)
poca=(((ru_(34)-.60)*14).clip(0,1)*(1-(decl-.02)/.05).clip(0,1)*(dp>.12)*(.35+.65*beco));poca=gf(poca.clip(0,1),1.2)
Image.fromarray((np.dstack([suj,limo,poca])*255).astype(np.uint8)).save(OUT+'sujeira.webp',quality=70,method=6)
json.dump({'desgaste':1,'bases':D['bases'],'ronda':D['ronda'],'rotas':D['rotas'],'caixas':D['caixas'],'paredes':D['paredes'],'luzes':D['luzes'],'mat':{k:[v[0],[round(x,3) for x in v[1]],v[2]] for k,v in D['mat'].items()},'teto':TETO,'sonda':sonda,'terreno':piso,'lances':__import__('lances').L,'blocos':BLO,'vis':{'lado':RV,'n':40,'min':-50,'t':list(vis),'b':b64(np.packbits(bits,axis=1))}},open(OUT+'favela.json','w'),separators=(',',':'),default=float)
import shutil;[shutil.copy(f'../favela/out/horizonte-{q}.webp',OUT) for q in 'ns']
tot=0
for r,_,fs in os.walk(OUT):
    for f_ in fs:tot+=os.path.getsize(r+'/'+f_)
print({f_:os.path.getsize(OUT+f_)//1024 for f_ in os.listdir(OUT)},'total',tot//1024,'KB','mediana luz',np.median(res[mask]))
