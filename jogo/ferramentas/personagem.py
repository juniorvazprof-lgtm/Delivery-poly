# Os dois times: Microsoft Rocketbox (MIT) no esqueleto de 17 ossos do jogo.
# Polícia de farda preta (sem brasão nem nome de tropa real) e bandidos com roupa de rua, pano no rosto, colete de carregadores, rádio e corrente.
# uso: python personagem.py <pasta com e/*.glb e tx/*.png> <pasta jogo>
import sys,os,json,struct,numpy as np;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'casa'))
from glb import G
from PIL import Image,ImageFilter
D,JG=sys.argv[1:3];SO=JG+'/ferramentas/soldado.glb';OUT=JG+'/modelos/gente';os.makedirs(OUT,exist_ok=True)
OS=['Hips','Spine','Chest','Neck','Head','UpperArm_L','LowerArm_L','Hand_L','UpperArm_R','LowerArm_R','Hand_R','UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R']
SRC=['Pelvis','Spine','Spine2','Neck','Head','L UpperArm','L Forearm','L Hand','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot']
def para(n):
    n=n.replace('Bip01 ','')
    if n in SRC:return SRC.index(n)
    if n=='Spine1':return 1
    if 'Clavicle' in n:return 2
    if 'Finger' in n:return 7 if n[0]=='L' else 10
    if 'Toe' in n:return 13 if n[0]=='L' else 16
    return 4
def le(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride');z=np.dtype(dt).itemsize*c
    if s and s!=z:return np.stack([np.frombuffer(B,dt,c,o+k*s) for k in range(a['count'])]).reshape(-1,c)
    return np.frombuffer(B,dt,a['count']*c,o).reshape(-1,c)
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def hsv(a):
    m=a.max(2);d=m-a.min(2);r,g,b=a[...,0],a[...,1],a[...,2];h=np.where(m==r,(g-b)/(d+1e-9)%6,np.where(m==g,(b-r)/(d+1e-9)+2,(r-g)/(d+1e-9)+4))*60;return h,d/(m+1e-9),m
def lum(a):return (a@np.array([.3,.59,.11],np.float32))[...,None]
def suave(im,r):return np.asarray(Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
def mpele(a):                                    # onde a textura é pele
    h,s,v=hsv(a);return suave(((s>.26)&(h>4)&(h<42)&(v>.12)).astype(np.float32),2)[...,None]
def ruido(h,w,e,s):
    r=np.random.RandomState(s);o=np.zeros((h,w),np.float32);p=1
    for k in range(4):q=max(2,int(w/e*2**k));o+=p*np.asarray(Image.fromarray(r.rand(max(2,q*h//w),q).astype(np.float32)).resize((w,h),3));p*=.5
    return o/1.875
def preta(a,nome):                               # farda preta: tira a camuflagem e deixa só as dobras
    h,s,v=hsv(a);L=lum(a);p=(mpele(a)*(s>.36)[...,None]) if 'head' in nome or 'sm004' in nome else 0
    base=suave(L[...,0],a.shape[1]/60)[...,None];t=np.array([.088,.092,.098])*(1+2.2*(L-base))+(L-.3)*.05;return a*p+t.clip(.018,.4)*(1-p)
# 3D de cada ponto da textura: deixa pintar por posição no corpo
def posicoes(u,x,t,W,H):
    M=np.full((H,W,3),np.nan,np.float32);q=u*[W,H]
    for f in t:
        a,b,c=q[f];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1).astype(int).clip(0);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int);X,Y=np.meshgrid(np.arange(x0,min(x1,W)),np.arange(y0,min(y1,H)));d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9 or not X.size:continue
        l=((b[1]-c[1])*(X+.5-c[0])+(c[0]-b[0])*(Y+.5-c[1]))/d;m=((c[1]-a[1])*(X+.5-c[0])+(a[0]-c[0])*(Y+.5-c[1]))/d;n=1-l-m;k=(l>-.15)&(m>-.15)&(n>-.15);M[Y[k],X[k]]=l[k][:,None]*x[f[0]]+m[k][:,None]*x[f[1]]+n[k][:,None]*x[f[2]]
    return M
# peça: (origem, partes, caixa no atlas de cada parte, corte de altura, pintura)
B1=(0,0,1024,1024);C1=(1024,0,512,512);E1=(1536,0,512,512);E2=(1024,512,512,512);E3=(1536,512,256,256);E4=(1792,512,256,256);PANO=(1536,768,512,256);TRALHA=(1024,512,512,512)
MIL={'body':B1,'head':C1,'helmet':E1,'equipment':E2,'combat_knife':E3,'pistol':E3,'opacity':E4}
def pele(cor,L0=.62):
    c=np.array(cor,np.float32)/255
    def f(a,p):m=mpele(a);L=lum(a);return a*(1-m)+m*np.clip(c*(L/L0)**1.15*(.55+.45*(a/(L+.02))/np.array([1.25,.93,.75])),0,1)
    return f
def roupa(cor,liso=0,cond=None,forca=1.,tudo=0):
    c=np.array(cor,np.float32)/255
    def f(a,p):
        m=1-mpele(a)*(1-tudo)
        if cond is not None:m=m*suave(cond(p).astype(np.float32),1.5)[...,None]
        L=lum(a);b=suave(L[...,0],a.shape[1]/50)[...,None];k=1+(L-b)*.5 if liso==2 else 1+(L-b)*3.2 if liso else L/max(.05,float(np.mean(L[(m>.5)&np.isfinite(p[...,:1])])));return a*(1-m*forca)+m*forca*np.clip(c*k,0,1)
    return f
def corrente(y0,fundo,larg=.0036):               # cordão dourado em volta do pescoço
    def f(a,p):
        x,y,z=p[...,0],p[...,1],p[...,2];yt=y0-fundo*np.sqrt(np.clip(1-(x/.092)**2,0,1));d=abs(y-yt)+(abs(x)>.09)*9+(z<.0)*9;m=np.nan_to_num(np.clip((larg-d)/.0012,0,1),nan=0)[...,None];elo=(.72+.28*np.sin(np.nan_to_num(x)*1400))[...,None];s=np.nan_to_num(np.clip(1-d/.011,0,1),nan=0)[...,None];return a*(1-s*.35)*(1-m)+m*np.array([.86,.62,.2])*elo
    return f
def barba(cor=(20,15,12)):
    c=np.array(cor)/255
    def f(a,p):y=p[...,1]-J_CAB[1];m=np.nan_to_num(((y<.045)&(y>-.012)&(p[...,2]-J_CAB[2]>.02)),nan=0).astype(np.float32);m=suave(m,7)[...,None]*.5*mpele(a);return a*(1-m)+c*m
    return f
def usada(a,p):r=ruido(*a.shape[:2],160,5)[...,None];return a*(.80+.34*r)
J_CAB=[0,0,0]
MORENO,NEGRO,PARDO=(134,88,60),(88,56,40),(158,108,76)
baixo=lambda y:(lambda p:p[...,1]<y);alto=lambda y:(lambda p:p[...,1]>y)
GENTE={
 'operador':dict(de=[('police-male-02',MIL,None,{})],m158=1),
 'choque':dict(de=[('military-male-01',MIL,None,{k:[preta] for k in MIL})]),
 'batedor':dict(de=[('military-male-04',MIL,None,{k:[preta] for k in MIL})]),
 'boina':dict(de=[('police-male-04',MIL,None,{'body':['limpa',usada],'head':[('boina',)],'equipment':['limpa',usada]})],colete=dict(cor=(23,24,26),bolso=(28,29,31),alto=1)),
 'gorila':dict(de=[('sports-male-01',{'body':B1,'head':C1},('acima',1.03),{'body':[pele(MORENO),corrente(1.50,.13)],'head':[pele(MORENO),corrente(1.50,.13)]}),('male-adult-01',{'body':E2,},('abaixo',1.06),{'body':[pele(MORENO),roupa((36,44,66),0,lambda p:(p[...,1]>.462)&(p[...,1]<=.93),tudo=1),roupa((36,44,66),2,lambda p:(p[...,1]>.93)&(p[...,1]<1.005),tudo=1),roupa((186,184,178),2,lambda p:p[...,1]>=1.005,tudo=1),usada]})],pano=dict(cor=(168,30,26),tipo='camisa'),colete=dict(cor=(74,76,54),bolso=(66,68,48))),
 'capuz':dict(de=[('male-adult-18',{'body':B1,'head':C1},None,{'body':[roupa((62,64,68),0,alto(1.0)),usada],'head':[pele(NEGRO,.26)]})],pano=dict(cor=(26,27,30),tipo='bandana'),colete=dict(cor=(70,62,44),bolso=(60,53,38))),
 'bone':dict(de=[('male-adult-17',{'body':B1,'head':C1},None,{'body':['marca',usada,corrente(1.49,.10)],'head':[pele(PARDO,.42)]})],radio=1),
 'regata':dict(de=[('sports-male-04',{'body':B1,'head':C1},None,{'body':[pele(NEGRO),roupa((206,196,176),1,alto(.93)),roupa((112,26,26),0,lambda p:(p[...,1]<.93)&(p[...,1]>.4)),usada],'head':[pele(NEGRO),roupa((16,13,12),0)]})],pano=dict(cor=(34,58,44),tipo='bandana'),colete=dict(cor=(38,39,42),bolso=(32,33,36)))}
b=open(SO,'rb').read();n=struct.unpack('<I',b[12:16])[0];SJ=json.loads(b[20:20+n]);alvo=np.array([SJ['nodes'][i]['translation'] for i in range(17)])
pai=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
def origem(arq):
    b=open(f'{D}/e/{arq}.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];nos=j['nodes'];sk=j['skins'][0];ib=le(j,B,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);bind=np.linalg.inv(ib)[:,:3,3];nm=[nos[i]['name'] for i in sk['joints']];mp=np.array([para(q) for q in nm]);J0=np.array([bind[nm.index('Bip01 '+q)] for q in SRC])
    # pose do jogo: só braços e pernas mudam de direção
    R=[np.eye(3)]*17;J=J0.copy()
    for i in range(17):
        if pai[i]>=0:J[i]=R[pai[i]]@(J0[i]-J0[pai[i]])+J[pai[i]]
        f={5:6,6:7,8:9,9:10,11:12,12:13,14:15,15:16}.get(i)
        if f:R[i]=rot(J0[f]-J0[i],alvo[f])
        elif i in(7,10):R[i]=R[pai[i]]
    S=[]
    for p in j['meshes'][0]['primitives']:
        mt=j['materials'][p['material']]['name'];A=p['attributes'];v=le(j,B,A['POSITION']).astype(float);no=le(j,B,A['NORMAL']).astype(float);uv=le(j,B,A['TEXCOORD_0']).astype(float);w=np.zeros((len(v),17))
        for s in range(4):
            if f'JOINTS_{s}' in A:
                q=le(j,B,A[f'JOINTS_{s}']);k=le(j,B,A[f'WEIGHTS_{s}']).astype(float)
                for c in range(4):np.add.at(w,(np.arange(len(v)),mp[q[:,c]]),k[:,c])
        w/=w.sum(1,keepdims=True);t=le(j,B,p['indices']).reshape(-1,3).astype(int);mao=w[:,7]+w[:,10];t=t[~(mao[t]>.75).all(1)]                       # as mãos são as do jogo
        x=sum(w[:,i:i+1]*((v-J0[i])@R[i].T+J[i]) for i in range(17));m=sum(w[:,i:i+1]*(no@R[i].T) for i in range(17));m/=np.linalg.norm(m,axis=1,keepdims=True)+1e-9
        S.append([mt,x,m,uv,w,t])
    return S,J
# pano e colete: superfícies feitas por raios a partir do centro, medindo o corpo por baixo
def alcance(x,t,o,d):                            # distância até a face mais longe em cada direção
    a,b,c=x[t[:,0]],x[t[:,1]],x[t[:,2]];e,f=b-a,c-a;r=np.zeros(len(d))
    for i,k in enumerate(d):
        h=np.cross(k,f);q=(e*h).sum(1);q=np.where(abs(q)<1e-12,1e-12,q);s=o-a;u=(s*h).sum(1)/q;g=np.cross(s,e);v=(g@k)/q;l=(f*g).sum(1)/q;ok=(u>-1e-6)&(v>-1e-6)&(u+v<1+1e-6)&(l>0);r[i]=l[ok].max() if ok.any() else 0
    return r
def malha(P,U,usa,W,cx,vira=1,dupla=0):              # grade [linhas, colunas] -> malha com normais
    h,w=P.shape[:2];I=[]
    for a in range(h-1):
        for b in range(w-1):
            if usa[a,b]:q=a*w+b;I+=[(q,q+w,q+1),(q+1,q+w,q+w+1)] if vira>0 else [(q,q+1,q+w),(q+1,q+w+1,q+w)]
    I=np.array(I);p=P.reshape(-1,3)
    if dupla:
        a=malha(P,U,usa,W,cx,1);b=malha(P,U,usa,W,cx,-1);k=len(p);return tuple(np.concatenate([x,y]) for x,y in zip(a[:4],b[:4]))+(np.concatenate([a[4],b[4]+k]),)
    n=np.zeros_like(p);f=np.cross(p[I[:,1]]-p[I[:,0]],p[I[:,2]]-p[I[:,0]])
    for k in range(3):np.add.at(n,I[:,k],f)
    if w>8 and np.linalg.norm(P[:,0]-P[:,-1])<1e-4:
        N=n.reshape(h,w,3);N[:,0]=N[:,-1]=N[:,0]+N[:,-1];n=N.reshape(-1,3)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;u=U.reshape(-1,2);return p,n,np.stack([(cx[0]+4+u[:,0]*(cx[2]-8))/2048,(cx[1]+4+u[:,1]*(cx[3]-8))/1024],1),W.reshape(-1,17),I
def borra(R,k,volta=True):
    for _ in range(k):
        Q=np.concatenate([R[:,-2:-1],R,R[:,1:2]],1) if volta else np.pad(R,((0,0),(1,1)),'edge');R=(Q[:,:-2]+2*Q[:,1:-1]+Q[:,2:])/4;V=np.pad(R,((1,1),(0,0)),'edge');R=(V[:-2]+2*V[1:-1]+V[2:])/4
    return R
def osso(n,*qs):
    w=np.zeros((*n,17))
    for i,k in qs:w[...,i]=k
    return w
def pano(corpo,J,tipo,cor):
    x,t=corpo;o=J[4]+[0,.075,.018];nl,nc=(24,48) if tipo=='camisa' else (12,48)
    el=np.radians(np.linspace(84,-66,nl) if tipo=='camisa' else np.linspace(4,-62,nl));az=np.linspace(-np.pi,np.pi,nc+1);E,A=np.meshgrid(el,az,indexing='ij');d=np.stack([np.cos(E)*np.sin(A),np.sin(E),np.cos(E)*np.cos(A)],2);R=alcance(x,t,o,d.reshape(-1,3)).reshape(E.shape);R[:,-1]=R[:,0];R=R.clip(.07,.17);M=R.copy()
    Q=np.pad(M,((1,1),(0,0)),'edge');Q=np.maximum(np.maximum(Q[:-2],Q[1:-1]),Q[2:]);Q=np.concatenate([Q[:,-2:-1],Q,Q[:,1:2]],1);Q=np.maximum(np.maximum(Q[:,:-2],Q[:,1:-1]),Q[:,2:]) if tipo!='camisa' else M
    R=np.maximum(borra(Q,2),M*.99)+.006;dob=.0028*np.sin(E*19+1.6*np.sin(A*2))+.002*np.sin(A*7+E*9);R+=dob
    baixo_=np.clip((np.degrees(-E)-34)/30,0,1);R+=.016*baixo_*(.6+.4*np.sin(A*5))                          # cai solto sobre o pescoço
    P=o+d*R[...,None];gr=np.degrees(E);ga=np.degrees(abs(A));usa=np.ones((nl-1,nc),bool)
    if tipo=='camisa':                                                                              # fresta dos olhos
        gm=(gr[:-1,:-1]+gr[1:,1:])/2;am=np.degrees(abs((A[:-1,:-1]+A[1:,1:])/2));usa=~((gm<13)&(gm>-5)&(am<52))
    else:usa=~((np.degrees(abs((A[:-1,:-1]+A[1:,1:])/2))>118))
    W=osso(E.shape,(4,1-.55*baixo_),(3,.55*baixo_));U=np.stack([(A+np.pi)/2/np.pi,(E[0,0]-E)/(E[0,0]-E[-1,0])],2);S=[malha(P,U,usa,W,PANO)]
    if tipo=='camisa':                                                                              # as mangas amarradas atrás
        for L in(-1,1):
            h=np.linspace(0,1,7);c=o+np.stack([L*(.022+.03*h),-.01-.17*h,-.112-.02*np.sin(h*3)],1);l=np.array([.016,.024,.026,.03,.034,.036,.03]);g=np.linspace(0,2*np.pi,9);Pm=c[:,None]+np.stack([l[:,None]*np.cos(g),0*g+0*l[:,None],.42*l[:,None]*np.sin(g)],2)*[L,1,1];S.append(malha(Pm,np.stack(np.meshgrid(np.linspace(0,.3,9),h*.6),2),np.ones((6,8),bool),osso(Pm.shape[:2],(4,.7),(3,.3)),PANO,dupla=1))
    c=np.array(cor)/255;H,W_=256,512;X,Y=np.meshgrid(np.linspace(0,1,W_),np.linspace(0,1,H));r=ruido(H,W_,70,3);dobra=.5+.5*np.sin(Y*30+4*np.sin(X*12)+r*9);T=c*(.70+.14*dobra+.5*(r-.5))[...,None]
    if tipo=='bandana' and sum(cor)<120:T+=(((np.sin(X*150)*np.sin(Y*75))>.86)*.16)[...,None]
    fio=(((np.arange(W_)[None]+np.arange(H)[:,None])%3==0)*.05)[...,None];return S,(T*(1-fio)).clip(0,1),PANO
def caixa(c,ex,ey,ez,m,u0,W):                    # bolso: caixa de cantos chanfrados
    P=[];I=[];U=[];N=[]
    a,b,d=m
    def face(o,s,t,uv):
        n=np.cross(s,t);n/=np.linalg.norm(n);k=len(P);P.extend([o-s-t,o+s-t,o+s+t,o-s+t]);N.extend([n]*4);U.extend([(uv[0],uv[3]),(uv[2],uv[3]),(uv[2],uv[1]),(uv[0],uv[1])]);I.extend([(k,k+1,k+2),(k,k+2,k+3)])
    x0,y0,x1,y1=u0;q=.82;face(c+ez*d,ex*a*q,ey*b*q,(x0,y0,x1,y1))
    for s,sx,l,L in((ex,ey,a,b),(-ex,-ey,a,b),(ey,-ex,b,a),(-ey,ex,b,a)):
        k=len(P);r=s*l;t=sx*L;P.extend([c+r-t,c+r+t,c+r*q+t*q+ez*d,c+r*q-t*q+ez*d]);n=np.cross(P[k+1]-P[k],P[k+3]-P[k]);n/=np.linalg.norm(n);N.extend([n]*4);U.extend([(x0,y0),(x0,y1),(x0+.03,y1),(x0+.03,y0)]);I.extend([(k,k+1,k+2),(k,k+2,k+3)])
    P=np.array(P);N=np.array(N);I=np.array(I)
    for k,(a_,b_,c_) in enumerate(I):                                                                # todas as faces para fora
        g=np.cross(P[b_]-P[a_],P[c_]-P[a_]);g/=np.linalg.norm(g)+1e-12
        if g@(P[[a_,b_,c_]].mean(0)-c-ez*d*.4)<0:I[k]=(a_,c_,b_);g=-g
        N[[a_,b_,c_]]=g
    u=np.array(U);cx=TRALHA2[0];return np.array(P),np.array(N),np.stack([(cx[0]+u[:,0]*cx[2])/2048,(cx[1]+u[:,1]*cx[3])/1024],1),np.tile(W,(len(P),1)),np.array(I)
TRALHA2=[E1]
def colete(corpo,J,cor,bolso,alto=0,so_radio=0):
    x,t=corpo;cx=TRALHA2[0];ch=J[2];y0,y1=J[1][1]+.02,J[2][1]+(.17 if alto else .10);nl,nc=9,48;Y=np.linspace(y1,y0,nl);az=np.linspace(-np.pi,np.pi,nc+1);d=np.stack([np.sin(az),0*az,np.cos(az)],1);cava=(.115 if not alto else .16)*np.clip((abs(np.sin(az))-.62)/.30,0,1)**.8;YY=y0+(Y[:,None]-y0)*(1-cava/(y1-y0));R=np.zeros((nl,nc+1));S=[]
    for a in range(nl):
        for b in range(nc):R[a,b]=alcance(x,t,np.array([0,YY[a,b],ch[2]+.01]),d[b:b+1])[0]
    R[:,-1]=R[:,0];R=R.clip(.09,.2);R=np.maximum(borra(R,2),R*.98)+.011;C=np.stack([0*YY,YY,0*YY+ch[2]+.01],2);P=C+d[None]*R[...,None];k=((YY-J[1][1])/(J[2][1]-J[1][1])).clip(0,1);W=np.zeros((nl,nc+1,17));W[...,2]=k;W[...,1]=1-k
    U=np.stack(np.meshgrid(abs(az)/np.pi*.5,np.linspace(0,.5,nl)),2)
    if not so_radio:
        S.append(malha(P,U,np.ones((nl-1,nc),bool),W,cx))
        for a in((0,0+nl),):                                                                         # bordas viradas para dentro
            for e in(0,nl-1):Q=np.stack([P[e],C[e]+d*(R[e]-.016)[:,None]]);Q=Q if e else Q[::-1];S.append(malha(Q,np.stack([U[e],U[e]+[0,.02]]),np.ones((1,nc),bool),np.stack([W[e]]*2),cx,dupla=1))
        for L in(-1,1):                                                                              # alças por cima dos ombros
            xs=np.array([-.026,-.012,.012,.026])*1.15;an=np.radians(np.linspace(24,156,20));o=np.array([L*.085,ch[1]+.03,ch[2]-.005]);G=[]
            r=np.array([alcance(x,t,o+[q,0,0],np.stack([0*an,np.sin(an),np.cos(an)],1)) for q in xs]).T.clip(.05,.24);r=borra(r,2,False);r=np.maximum(r,r.max(1,keepdims=True)-.008)+.010;r[:,[0,3]]-=.008
            G=o+np.stack([np.broadcast_to(xs,r.shape),np.sin(an)[:,None]*r,np.cos(an)[:,None]*r],2);S.append(malha(G,np.stack(np.meshgrid(np.linspace(.0,.12,4),np.linspace(.55,.98,20)),2),np.ones((19,3),bool),osso(r.shape,(2,1.)),cx,dupla=1))
    def poe(ang,y,m,uv,fora=.0):
        a=np.radians(ang);i=np.argmin(abs(Y-y));r=np.interp(a,az,R[i]);ez=np.array([np.sin(a),0,np.cos(a)]);ex=np.array([np.cos(a),0,-np.sin(a)]);c=np.array([0,y,ch[2]+.01])+ez*(r+fora-.006);k=min(1,max(0,(y-J[1][1])/(J[2][1]-J[1][1])));w=np.zeros(17);w[2]=k;w[1]=1-k;S.append(caixa(c,ex,np.array([0,1.,0]),ez,m,uv,w))
    if not so_radio:
        for a in(-39,-13,13,39):poe(a,y0+.10,(.036,.076,.030),(.52,.02,.74,.48))
        for a in(-74,74):poe(a,y0+.09,(.042,.055,.034),(.76,.02,.98,.30),-.010)
        if alto:poe(-24,y1-.075,(.05,.035,.02),(.76,.02,.98,.30));poe(150,y0+.14,(.07,.09,.05),(.76,.02,.98,.30))
    # rádio no ombro, com antena
    o=np.array([.085,ch[1]+.115,0]);z=alcance(x,t,np.array([o[0],o[1],ch[2]]),np.array([[0,0,1.]]))[0]+ch[2]+(.012 if not so_radio else 0);w=osso((1,),(2,1.))[0];e=np.eye(3);S.append(caixa(np.array([o[0],o[1],z-.004]),e[0],e[1],e[2],(.023,.044,.024),(.52,.52,.70,.98),w));S.append(caixa(np.array([o[0]+.016,o[1]+.088,z+.004]),e[0],e[1],e[2],(.0045,.055,.008),(.90,.80,.96,.98),w))
    c=np.array(cor)/255;b=np.array(bolso)/255;H=W_=512;X,Yy=np.meshgrid(np.linspace(0,1,W_),np.linspace(0,1,H));r=ruido(H,W_,60,9);T=np.ones((H,W_,3))*c;fita=(np.abs((Yy*2*7)%1-.5)<.27)&(Yy<.5);T=np.where(fita[...,None],T*1.22,T);cost=(np.abs((X*36)%1-.5)<.05)&fita;T=np.where(cost[...,None],T*.55,T)
    def ret(x0,y0_,x1,y1_,k):T[int(y0_*H):int(y1_*H),int(x0*W_):int(x1*W_)]=k
    ret(.52,.0,.75,.5,b);ret(.76,.0,1,.5,b);ret(.53,.02,.73,.15,b*1.28);ret(.77,.02,.97,.11,b*1.28);ret(.61,.12,.65,.19,(.03,.03,.03));ret(.85,.09,.89,.14,(.03,.03,.03))
    for q in(.022,.146):ret(.53,q,.73,q+.004,b*.45)
    ret(0,.52,.14,1,c*1.12);ret(.012,.52,.016,1,c*.5);ret(.104,.52,.108,1,c*.5);ret(.50,.5,.72,1,(.035,.036,.04));ret(.54,.56,.68,.64,(.10,.13,.10))
    for k in range(6):ret(.55,.72+k*.035,.67,.735+k*.035,(.012,.012,.012))
    ret(.66,.525,.69,.545,(.7,.08,.05));ret(.86,.75,1,1,(.02,.02,.022));T*=(.72+.55*r)[...,None];return S,T.clip(0,1),cx
quais=sys.argv[3:] or list(GENTE)
for nome in quais:
    F=GENTE[nome];atl=Image.new('RGB',(2048,1024));nrm=Image.new('RGB',(1024,512),(128,128,255));P=[];N=[];U=[];Wt=[];I=[];n0=0;J=None;tor=[];cab=[]
    TRALHA2[0]=E1 if len(F['de'])>1 or 'helmet' not in str(F['de'][0][1]) else E1
    for ar,caixas,corte,pint in F['de']:
        S,Jx=origem(ar)
        if J is None:J=Jx.copy();muda=np.zeros(3)
        else:muda=J[0]-Jx[0];J[11:17]=Jx[11:17]+muda
        J_CAB[:]=J[4]
        for mt,x,m,uv,w,t in S:
            parte=mt.split('_',1)[1]
            if parte not in caixas:continue
            x=x+muda;cx=caixas[parte]
            if corte:y=x[:,1];t=t[(y[t]>corte[1]).all(1)] if corte[0]=='acima' else t[(y[t]<corte[1]).all(1)]
            uu=uv%1 if ((uv[t]<-.01)|(uv[t]>1.01)).mean()>0 else uv.clip(0,1);cor=[f for f in sorted(os.listdir(D+'/tx')) if f.startswith(mt+'_color')][0];im=np.asarray(Image.open(f'{D}/tx/{cor}').convert('RGB').resize(cx[2:],3)).astype(np.float32)/255
            pos=None
            for f in pint.get(parte,[]):
                if f is preta:
                    if parte=='body' and ('sm00' in mt):pass
                    im=preta(im,mt);continue
                if pos is None:pos=posicoes(uu,x,t,*cx[2:])
                if f=='limpa':                                                                       # tira letreiros e insígnias claras
                    L=lum(im);g=suave((L[...,0]>.17).astype(np.float32),3)[...,None].clip(0,1)*(1-mpele(im));im=im*(1-np.clip(g*2.5,0,1))+np.array([.062,.062,.066])*np.clip(g*2.5,0,1);im=im*1.15+.01
                elif f=='marca':                                                                     # agasalho: vermelho e preto, sem marca
                    h,s,v=hsv(im);az=((h>195)&(h<250)&(s>.45)).astype(np.float32)[...,None];L=lum(im);im=im*(1-az)+az*np.clip(np.array([.42,.055,.05])*(L/.18),0,1);L=lum(im)[...,0];g=suave(L,9);mk=np.nan_to_num((g<.27)&(L>g+.05)&(pos[...,2]>0)&(pos[...,1]>1.2)&(pos[...,0]>.03),nan=0).astype(np.float32);mk=suave(mk,2.5)[...,None].clip(0,.34)/.34;im=im*(1-mk)+.05*mk
                elif isinstance(f,tuple):                                                            # boina e cordão: pretos
                    h,s,v=hsv(im);y=pos[...,1]-J[4][1];b=np.nan_to_num((y>.06)&((h>330)|(h<11))&(s>.5)&((pos[...,2]-J[4][2]<.05)|(y>.125)),nan=0).astype(np.float32);b=suave(b,3)[...,None].clip(0,1);im=im*(1-b)+b*np.clip(np.array([.055,.057,.062])*(lum(im)/.16),0,.3)
                else:im=f(im,pos)
            if 'm158' in mt:
                a=im;H,W=a.shape[:2]
                if parte=='body':
                    for a0,b0,a1,b1 in((.435,.255,.565,.315),(.395,.42,.48,.475)):r=a[int(b0*H):int(b1*H),int(a0*W):int(a1*W)];r[:]=np.array([.085,.085,.09])+(np.random.RandomState(1).rand(*r.shape[:2],1)-.5)*.02
                if parte!='head':im=np.clip(a*1.35+.012,0,1)
            if 'sm00' in mt and parte=='body':                                                       # bandeira do braço: cobre com o tecido de baixo
                a0,a1,b0,b1=[int(q*cx[2]) for q in((.135,.245,.505,.60) if 'sm004' not in mt else (.14,.225,.49,.585))];dy=int(.10*cx[2]);k=suave(np.pad(np.ones((b1-b0-30,a1-a0-30),np.float32),15),6)[...,None];im[b0:b1,a0:a1]=im[b0:b1,a0:a1]*(1-k)+im[b0+dy:b1+dy,a0:a1]*k
            q,iv=np.unique(t,return_inverse=True);P.append(x[q]);N.append(m[q]);Wt.append(w[q]);U.append(np.stack([(cx[0]+uu[q,0]*cx[2])/2048,(cx[1]+uu[q,1]*cx[3])/1024],1));I.append(iv.reshape(-1,3)+n0);n0+=len(q)
            atl.paste(Image.fromarray((im*255).clip(0,255).astype(np.uint8)),cx[:2]);nf=[f for f in os.listdir(D+'/tx') if f.startswith(mt+'_normal')][0];nrm.paste(Image.open(f'{D}/tx/{nf}').convert('RGB').resize((cx[2]//2,cx[3]//2),3),(cx[0]//2,cx[1]//2))
            br=w[:,5:11].sum(1);(cab if parte=='head' else tor).append((x,t[~(br[t]>.35).any(1)]))
    junta=lambda L:(np.concatenate([a for a,_ in L]),np.concatenate([t+sum(len(a) for a,_ in L[:i]) for i,(_,t) in enumerate(L)]))
    ex=[]
    if 'pano' in F:ex.append(pano(junta(cab),J,F['pano']['tipo'],F['pano']['cor']))
    if 'colete' in F:ex.append(colete(junta(tor+[(x,t[(x[t][:,:,1]<J[3][1]-.0).all(1)]) for x,t in cab]),J,**F['colete']))
    if 'radio' in F:ex.append(colete(junta(tor),J,(30,30,32),(30,30,32),so_radio=1))
    for S,T,cx in ex:
        atl.paste(Image.fromarray((T*255).astype(np.uint8)),cx[:2])
        for p,n,u,w,t in S:P.append(p);N.append(n);U.append(u);Wt.append(w);I.append(t+n0);n0+=len(p)
    p,nn,u,w,i=[np.concatenate(q) for q in(P,N,U,Wt,I)];chao=p[:,1].min();p[:,1]-=chao;J[:,1]-=chao;c=J[0].copy();p[:,[0,2]]-=c[[0,2]];J[:,[0,2]]-=c[[0,2]]
    print(nome,'altura %.2f'%p[:,1].max(),'verts',len(p),'tris',len(i),'quadril %.3f'%J[0,1],'frente z do pe %.2f'%(p[w[:,13]>.5,2].mean()))
    atl.save(f'{D}/out/{nome}-c.png');atl.save(f'{D}/out/{nome}-c.webp',quality=80,method=6);nrm.save(f'{D}/out/{nome}-n.webp',quality=76,method=6)
    g=G(SO);S=g.src;no=json.loads(json.dumps(S['nodes']));h0=alvo[0]
    for k in range(17):no[k]['translation']=(J[k]-(J[pai[k]] if pai[k]>=0 else 0)).tolist()
    jt=S['skins'][0]['joints'];inv=np.tile(np.eye(4,dtype=np.float32),(17,1,1));pos={x:a for a,x in enumerate(jt)}
    for a,x in enumerate(jt):inv[a,3,:3]=-J[x]
    o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True);jj=np.array([pos[x] for x in range(17)])[o].astype(np.uint8);jj[ww<1e-4]=0;w8=np.round(ww*255).astype(int);w8[:,0]+=255-w8.sum(1)
    i8=lambda a:np.concatenate([np.round(a*127).astype(np.int8),np.zeros((len(a),1),np.int8)],1)
    import glb;glb.CT[np.dtype('i1')]=5120
    na=g.ac(i8(nn),'VEC3',34962,norm=True);g.j['bufferViews'][g.j['accessors'][na]['bufferView']]['byteStride']=4
    at={'POSITION':g.ac(p.astype(np.float32),'VEC3',34962,True),'NORMAL':na,'TEXCOORD_0':g.ac(np.round(u*65535).astype(np.uint16),'VEC2',34962,norm=True),'JOINTS_0':g.ac(jj,'VEC4',34962),'WEIGHTS_0':g.ac(w8.astype(np.uint8),'VEC4',34962,norm=True)}
    tc,tn=[g.img(f'{D}/out/{nome}-{s}.webp') for s in 'cn'];g.j['materials']=[{'name':nome,'pbrMetallicRoughness':{'baseColorTexture':{'index':tc},'metallicFactor':0,'roughnessFactor':.82},'normalTexture':{'index':tn}}]
    g.j['meshes']=[{'name':nome,'primitives':[{'attributes':at,'indices':g.ac(i.astype(np.uint16).ravel(),'SCALAR',34963),'material':0}]}]
    g.j['nodes']=no;g.j['skins']=[dict(S['skins'][0],inverseBindMatrices=g.ac(inv.reshape(17,16),'MAT4'))];g.j['scene']=0;g.j['scenes']=S['scenes'];an=[]
    def fl(i):
        a=S['accessors'][i];v=S['bufferViews'][a['bufferView']];return np.frombuffer(g.sb,np.float32,a['count']*3,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
    for a in S['animations']:
        sm=[]
        for c in a['channels']:
            s=a['samplers'][c['sampler']];sm.append(dict(s,input=g.copia(s['input']),output=g.ac(((fl(s['output'])-h0)*(J[0,1]/h0[1])+J[0]).astype(np.float32),'VEC3') if c['target']['path']=='translation' else g.copia(s['output'])))
        an.append({'name':a['name'],'channels':[dict(c,sampler=k) for k,c in enumerate(a['channels'])],'samplers':sm})
    g.j['animations']=an;g.j['extensionsUsed']=g.j['extensionsRequired']=['EXT_texture_webp','KHR_mesh_quantization'];g.j['asset']['extras']={'fonte':'Microsoft Rocketbox (MIT). Animacoes: Infantry Soldier, vinish.dev, CC BY 4.0'}
    g.grava(f'{OUT}/{nome}.glb');print('  ',os.path.getsize(f'{OUT}/{nome}.glb')//1024,'KB')
