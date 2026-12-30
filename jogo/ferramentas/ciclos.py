# Recorta ciclos de passo da captura 100STYLE (Ian Mason, CC BY 4.0; versao SOMA) e passa para o esqueleto dos personagens.
# uso: python ciclos.py <pasta com os .npz> <capuz.glb> <saida.json>
import numpy as np,sys,json,struct,base64
from scipy.spatial.transform import Rotation as R,Slerp
PASTA,GLB,OUT=sys.argv[1:4]
MEUS=['Hips','Spine','Chest','Neck','Head','UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R'];PAI=[-1,0,1,2,3,0,5,6,0,8,9]
DE=['Hips','Spine2','Chest','Neck1','Head','LeftLeg','LeftShin','LeftFoot','RightLeg','RightShin','RightFoot'];N=32
b=open(GLB,'rb').read();n=struct.unpack('<I',b[12:16])[0];G=json.loads(b[20:20+n]);BIN=b[28+n:]
REST=np.array([next(x.get('translation',[0,0,0]) for x in G['nodes'] if x.get('name')==m) for m in MEUS],float)
def acc(i):
    a=G['accessors'][i];v=G['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];t={5126:'<f4',5122:'<i2',5120:'i1'}[a['componentType']];s=np.dtype(t).itemsize*c;st=v.get('byteStride',s);o=v.get('byteOffset',0)+a.get('byteOffset',0)
    r=np.array([np.frombuffer(BIN,t,c,o+k*st) for k in range(a['count'])],float);return r/{'<f4':1,'<i2':32767,'i1':127}[t]
def fk(q,h):                                                                    # q: [n,11,4] locais; h: [n,3] quadril -> posicoes
    n=len(q);M=R.from_quat(q.reshape(-1,4)).as_matrix().reshape(n,11,3,3);g=np.zeros_like(M);p=np.zeros((n,11,3))
    for i in range(11):
        if i==0:g[:,0]=M[:,0];p[:,0]=h
        else:g[:,i]=g[:,PAI[i]]@M[:,i];p[:,i]=p[:,PAI[i]]+g[:,PAI[i]]@REST[i]
    return g,p
def rot(a,b_):                                                                  # menor giro que leva a em b
    a,b_=a/np.linalg.norm(a),b_/np.linalg.norm(b_);v=np.cross(a,b_);s=np.linalg.norm(v);return np.eye(3) if s<1e-8 else R.from_rotvec(v/s*np.arctan2(s,a@b_)).as_matrix()
CACHE={}
def ler(nome):
    if nome in CACHE:return CACHE[nome]
    d=np.load(f'{PASTA}/{nome}.npz',allow_pickle=False);P=d['poses'];n,j,_=P.shape;L=R.from_rotvec(P.reshape(-1,3)).as_matrix().reshape(n,j,3,3);pa=d['joint_parents'];rest=d['rest_joints'];g=np.zeros_like(L);p=np.zeros((n,j,3));nm=[str(x) for x in d['joint_names']]
    for i in range(j):
        if pa[i]<0:g[:,i]=L[:,i];p[:,i]=d['transl']
        else:g[:,i]=g[:,pa[i]]@L[:,i];p[:,i]=p[:,pa[i]]+g[:,pa[i]]@(rest[i]-rest[pa[i]])
    I=[nm.index(x) for x in DE];k=np.linalg.norm(REST[6])+np.linalg.norm(REST[7]);k/=np.linalg.norm(rest[I[6]]-rest[I[5]])+np.linalg.norm(rest[I[7]]-rest[I[6]])
    # giro global de cada osso; coxa e canela compensam a direcao de repouso diferente
    W=np.stack([g[:,i] for i in I],1);A=[np.eye(3)]*11
    for a,f in((5,6),(6,7),(8,9),(9,10)):A[a]=rot(REST[f],rest[I[f]]-rest[I[a]])
    W=np.einsum('nbij,bjk->nbik',W,np.array(A));CACHE[nome]=r=(W,p[:,I]*k,p[:,[nm.index('LeftToeBase'),nm.index('RightToeBase')]]*k,k);return r
liso=lambda x,w:np.apply_along_axis(lambda c:np.convolve(np.pad(c,w//2,'edge'),np.ones(w)/w,'valid'),0,x)
def frente(W):f=W[:,0,:,2]+W[:,2,:,2];f=liso(f,31);return np.arctan2(f[:,0],f[:,2])
def apoio(p,dedo,fps=30):                                                       # pe parado no chao
    c=[]
    for a in(0,1):
        q=np.minimum(p[:,[7,10][a]],9);v=np.linalg.norm(np.gradient(p[:,[7,10][a]],1/fps,axis=0)[:,[0,2]],axis=1);w=np.linalg.norm(np.gradient(dedo[:,a],1/fps,axis=0)[:,[0,2]],axis=1);y=p[:,[7,10][a],1];c.append((np.minimum(v,w)<.55)&(y<np.percentile(y,8)+.09))
    return np.array(c).T
def Ry(a):return R.from_rotvec(np.multiply.outer(a,[0,1.,0])).as_matrix()
def codifica(q,h,ct,dur,vel):
    for t in range(1,len(q)):q[t]*=np.where((q[t]*q[t-1]).sum(-1,keepdims=True)<0,-1,1)
    g,p=fk(q,h);sola=np.minimum(p[:,7,1],p[:,10,1]);h=h.copy();h[:,1]-=np.percentile(sola,6)-.103        # .103: tornozelo com o pe no chao
    e=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
    return {'n':len(q),'dur':round(float(dur),3),'v':round(float(vel),3),'q':e(np.round(q*32767),'<i2'),'h':e(np.round(h*10000),'<i2'),'c':e(np.round(np.clip(ct,0,1)*255),'u1')}
def locais(W):q=[R.from_matrix(W[:,0]).as_quat()]+[R.from_matrix(np.einsum('nji,njk->nik',W[:,PAI[i]],W[:,i])).as_quat() for i in range(1,11)];return np.stack(q,1)
def fecha(q,h):                                                                 # espalha a diferenca entre o fim e o comeco pelo ciclo inteiro
    n=len(q);s=np.linspace(0,1,n)[:,None]
    for i in range(q.shape[1]):
        d=(R.from_quat(q[0,i])*R.from_quat(q[-1,i]).inv()).as_rotvec();q[:,i]=(R.from_rotvec(s*d)*R.from_quat(q[:,i])).as_quat()
    return q[:-1],(h+s*(h[0]-h[-1]))[:-1]
def reamostra(q,h,c,t,T):
    Q=np.stack([Slerp(t,R.from_quat(q[:,i]))(T).as_quat() for i in range(q.shape[1])],1);return Q,np.stack([np.interp(T,t,h[:,i]) for i in range(3)],1),np.stack([np.interp(T,t,c[:,i].astype(float)) for i in range(2)],1)
def ciclo(nome,ang,alvo):                                                       # ang: direcao do passo vista do corpo (0 frente, 90 esquerda do corpo, 180 costas)
    W,p,dedo,k=ler(nome);a=frente(W);v=liso(np.gradient(p[:,0][:,[0,2]],1/30,axis=0),25);loc=np.stack([v[:,0]*np.cos(a)-v[:,1]*np.sin(a),v[:,0]*np.sin(a)+v[:,1]*np.cos(a)],1)
    c=apoio(p,dedo);td=[[i for i in range(3,len(c)-3) if c[i:i+2,s].all() and not c[i-2:i,s].any()] for s in(0,1)];inv=Ry(-a);rel=np.einsum('nij,nbj->nbi',inv,p-np.stack([p[:,0,0],0*a,p[:,0,2]],1)[:,None]);vr=np.gradient(rel,1/30,axis=0);best=None
    for x,i in enumerate(td[0]):
        for j in td[0][x+1:x+3]:
            L=j-i;m=[r for r in td[1] if i+.25*L<r<i+.75*L]
            if not 15<=L<=48 or not m:continue
            d=p[j,0]-p[i,0];V_=np.hypot(d[0],d[2])/L*30;am=np.angle(np.exp(1j*a[i:j]).mean());dir_=np.angle(np.exp(1j*(np.arctan2(d[0],d[2])-am-np.radians(ang))));gira=abs(np.angle(np.exp(1j*(a[j]-a[i]))))
            e=np.linalg.norm(rel[j]-rel[i],axis=1).mean()*8+np.linalg.norm(vr[j]-vr[i],axis=1).mean()*.5+abs(dir_)*2.2+gira*3+abs(V_-alvo)*1.6+np.abs(loc[i:j]-loc[i:j].mean(0)).mean()
            if best is None or e<best[0]:best=(e,i,j,m[0],am,dir_,V_)
    e,i,j,m,am,dr,V_=best;s=slice(i,j+1);giro=Ry(-(am+dr)*np.ones(j-i+1));q=locais(np.concatenate([(giro@W[s,0])[:,None],np.einsum('nij,nbjk->nbik',giro,W[s,1:])],1));h=np.einsum('nij,nj->ni',giro,p[s,0]-[p[i,0,0],0,p[i,0,2]]);u=np.linspace(0,1,j-i+1)[:,None];rx=h[-1,[0,2]].copy();h[:,[0,2]]-=u*rx;h[:,[0,2]]-=h[:-1,[0,2]].mean(0)
    q,h=fecha(q,h);cc=c[i:j].astype(float);n=j-i;q=np.concatenate([q,q[:1]]);h=np.concatenate([h,h[:1]]);cc=np.concatenate([cc,cc[:1]]);T=np.arange(N)/N;f=(m-i)/n;T=np.where(T<.5,T*2*f,f+(T-.5)*2*(1-f))*n
    Q,H,C=reamostra(q,h,cc,np.arange(n+1),T);print(f'{nome:20s} {ang:4d} erro {e:.2f} dur {n/30:.2f}s v {V_:.2f} desvio {np.degrees(dr):.0f} direito em {f:.2f}');return Q,H,C,n/30,V_
def parado(nome):
    W,p,dedo,k=ler(nome);n=len(W);a=frente(W);best=None;f=W[:,:,:,2]
    for i in range(10,n-100,3):
        for j in range(i+95,min(n-5,i+165),3):
            e=np.linalg.norm(p[j]-p[i],axis=1).mean()*10+np.linalg.norm(f[j]-f[i],axis=1).mean()
            if best is None or e<best[0]:best=(e,i,j)
    e,i,j=best;am=np.angle(np.exp(1j*a[i:j]).mean());g=Ry(-am);s=slice(i,j+1);q=locais(np.einsum('ij,nbjk->nbik',g,W[s]));h=(p[s,0]-[p[s,0,0].mean(),0,p[s,0,2].mean()])@g.T;q,h=fecha(q,h);c=np.ones((len(q),2));L=len(q);q=np.concatenate([q,q[:1]]);h=np.concatenate([h,h[:1]]);c=np.ones((L+1,2));Q,H,C=reamostra(q,h,c,np.arange(L+1),np.arange(48)/48*L);print(f'{nome:20s} parado erro {e:.2f} dur {L/30:.1f}s');return Q,H,C,L/30,0
def antiga(nome,vel):                                                           # corrida que ja estava no jogo, com a fase acertada pelo pe esquerdo
    A=next(a for a in G['animations'] if a['name']==nome);T=np.arange(N)/N;dur=max(G['accessors'][s['input']]['max'][0] for s in A['samplers']);Q=np.zeros((N,11,4));Q[...,3]=1;H=np.zeros((N,3))
    for c in A['channels']:
        m=G['nodes'][c['target']['node']]['name']
        if m not in MEUS:continue
        s=A['samplers'][c['sampler']];t,v=acc(s['input'])[:,0],acc(s['output'])
        if c['target']['path']=='rotation':Q[:,MEUS.index(m)]=Slerp(t,R.from_quat(v))(np.clip(T*dur,t[0],t[-1])).as_quat()
        else:H=np.stack([np.interp(T*dur,t,v[:,i]) for i in range(3)],1)
    H[:,[0,2]]=0;g,p=fk(Q,H);pe=p[:,[7,10]];vz=(np.roll(pe[...,2],-1,0)-np.roll(pe[...,2],1,0))/(2*dur/N);y=pe[...,1];c=(vz<-vel*.55)&(y<y.min()+.12);td=next(i for i in range(N) if c[i,0] and not c[i-1,0]);print(nome,'dur',dur,'toque',td/N,'direito',[i/N for i in range(N) if c[i,1] and not c[i-1,1]],'apoio',c.mean(0))
    return np.roll(Q,-td,0),np.roll(H,-td,0),np.roll(c,-td,0).astype(float),dur,vel
def mistura(a,b_,pernas,tronco):                                                # 0 = a, 1 = b
    Q=np.zeros_like(a[0])
    for i in range(11):w=pernas if i==0 or i>4 else tronco;u=b_[0][:,i]*np.sign((a[0][:,i]*b_[0][:,i]).sum(-1,keepdims=True));Q[:,i]=a[0][:,i]*(1-w)+u*w
    Q/=np.linalg.norm(Q,axis=-1,keepdims=True);w=pernas;return Q,a[1]*(1-w)+b_[1]*w,a[2]*(1-w)+b_[2]*w,a[3]*(1-w)+b_[3]*w,a[4]*(1-w)+b_[4]*w
CORRE=antiga('Run',3.0);S={}
#        jeito      parado            andar frente      andar costas e lados  correr frente            peso da perna/tronco  correr costas e lados
JEITOS={'swat':('Swat','Swat',1.05,'Swat',('Swat',1.6),.25,.7,'Swat'),
        'peso':('Heavyset','Heavyset',1.0,'Heavyset',('Heavyset',1.6),.25,.7,'Swat'),
        'ginga':('Strutting','Strutting',.8,'Neutral',('WildArms',1.9),.35,.85,'Rushed'),
        'ombro':('SwingShoulders','SwingShoulders',.95,'Neutral',('SwingShoulders',1.8),.35,.85,'Rushed'),
        'bravo':('Angry','Angry',1.5,'Angry',('Angry',2.7),.5,.85,'Angry')}
feito={}
def c_(*a):
    if a not in feito:feito[a]=ciclo(*a)
    return feito[a]
cl={};ids={}
def poe(k,x):
    if k not in ids:ids[k]=len(ids);cl[k]=codifica(x[0].copy(),x[1],x[2],x[3],x[4])
    return ids[k]
for k,(pa,an,va,la,(co,vc),w1,w2,lr) in JEITOS.items():
    S[k]={'p':poe(pa+'_ID',parado(pa+'_ID')),'a':[poe(an+'_FW',c_(an+'_FW',0,va))]+[poe(f'{la}_{m}_{g}',c_(f'{la}_{m}',g,v)) for m,g,v in(('SW',90,.85),('BW',180,.75),('SW',-90,.85))],
          'c':[poe(co+'_FR',mistura(CORRE,c_(co+'_FR',0,vc),w1,w2))]+[poe(f'{lr}_{m}_{g}',c_(f'{lr}_{m}',g,v)) for m,g,v in(('SR',90,1.6),('BR',180,1.6),('SR',-90,1.6))]}
json.dump({'fonte':'100STYLE, Ian Mason, CC BY 4.0 (ciclos recortados e adaptados); base da corrida: Infantry Soldier, vinish.dev, CC BY 4.0','ossos':MEUS,'jeitos':S,'ciclos':list(cl.values())},open(OUT,'w'),separators=(',',':'))
import os;print(len(cl),'ciclos',os.path.getsize(OUT)//1024,'KB')
