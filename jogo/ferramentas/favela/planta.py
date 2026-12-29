# Planta da favela em metros (x direita, y cima, z sul). O morro sobe para o norte: rua (0), largo e lajes (2,4), rua de cima e campinho (4,8).
# Desenho no esquema classico de CS: bases em cantos opostos, tres caminhos com curvas (viela a oeste, escadao no meio, ladeira a leste),
# duas areas de disputa e passagens por dentro de casas ligando os caminhos. Tudo que nao e piso vira casa.
import numpy as np
A=lambda *a:np.array(a,float)
E=.16;h=E/2;RS=np.random.RandomState(11)
# chao: x0,x1,z0,z1, altura no inicio, altura no fim, eixo ('' plano, 'x' ou 'z'), material, escada?
PISO=[(-18,-9,22,29,0,0,'','calcada',0),
(-18,-16,17,22,0,0,'','cimento',0),(-20,-16,15,17,0,0,'','cimento',0),(-20,-18,12.6,15,1.2,0,'z','cimento',1),(-20,-18,10.2,12.6,1.2,1.2,'','cimento',0),(-20,-12,8,10.2,1.2,1.2,'','cimento',0),(-14,-12,5.6,8,2.4,1.2,'z','cimento',1),
(-18,-11.5,-1,5.6,2.4,2.4,'','cimento',0),(-18,-16,-5.8,-1,4.8,2.4,'z','cimento',1),(-18,-11,-12,-5.8,4.8,4.8,'','cimento',0),(-13,-11,-17,-12,4.8,4.8,'','cimento',0),(-13,0,-19.2,-17,4.8,4.8,'','cimento',0),(-2,0,-17,-14.5,4.8,4.8,'','cimento',0),(-2,8,-14.5,-12.5,4.8,4.8,'','cimento',0),
(-12.5,-10.3,17.2,22,0,0,'','cimento',0),(-12.5,5,13.5,17.2,0,0,'','asfalto',0),(3,5,17.2,19,0,0,'','cimento',0),(-6,-2.5,9.2,13.5,2.4,0,'z','cimento',1),(-2.5,1.5,9.2,13.5,2.4,2.4,'','cimento',0),(-7,3,1.5,9.2,2.4,2.4,'','calcada',0),(-4,-2,-3.3,1.5,4.8,2.4,'z','cimento',1),
(-4,-1,-5.8,-3.3,4.8,4.8,'','cimento',0),(-11,-1,-8,-5.8,4.8,4.8,'','cimento',0),(-1,10.5,-5.5,-3.3,4.8,4.8,'','cimento',0),(8.5,10.5,-11,-5.5,4.8,4.8,'','cimento',0),
(-9,3.5,24.5,28,0,0,'','asfalto',0),(3.5,7,19,28,0,0,'','asfalto',0),(7,18,19,22.5,0,0,'','asfalto',0),(14.5,18,11.5,19,2.4,0,'z','asfalto',0),(8,18,2,11.5,2.4,2.4,'','calcada',0),(16,18,-2.8,2,4.8,2.4,'z','cimento',1),(8,10,-3.3,2,4.8,2.4,'z','cimento',1),(12.5,18,-6,-2.8,4.8,4.8,'','cimento',0),(12.5,14.5,-11,-6,4.8,4.8,'','cimento',0),
(8,18,-20,-11,4.8,4.8,'','saibro',0),
(-11.5,-7,.5,5.6,2.4,2.4,'','piso',0),(3,8,2,7.5,2.4,2.4,'','piso',0),(1,5.5,-12.5,-5.5,4.8,4.8,'','xadrez',0)]
def chao(x,z):                                                                  # altura do piso; None onde nao se anda
    for x0,x1,z0,z1,a,b,e,_,_ in PISO:
        if x0-1e-6<=x<=x1+1e-6 and z0-1e-6<=z<=z1+1e-6:return a+(b-a)*((x-x0)/(x1-x0) if e=='x' else (z-z0)/(z1-z0) if e=='z' else 0)
# casas macicas: x0,x1,z0,z1, base, andares, materiais de baixo para cima, topo (l laje, t telha, c caixa d'agua)
B_='tijolo';R_='reboco'
CASAS=[(11.4,14.2,4.9,8.2,2.4,1,('verde',),'c')]                                 # ilha no meio da area leste
def enche():                                                                    # todo lote sem piso vira casa
    X=sorted({-24.5,-20,20,24.5}|{v for p in PISO for v in p[:2]});Z=sorted({-24,-20,29,33}|{v for p in PISO for v in p[2:4]});rs=np.random.RandomState(8);U=np.zeros((len(Z)-1,len(X)-1),bool)
    for j in range(len(Z)-1):
        for i in range(len(X)-1):x,z=(X[i]+X[i+1])/2,(Z[j]+Z[j+1])/2;U[j,i]=chao(x,z) is not None
    CR=[('azul',B_,B_),(B_,B_,R_),('amarelo',B_,B_),(R_,B_,B_),('rosa','rosa',B_),(B_,'verde',B_),('laranja',B_,B_),('branco',B_,R_),(B_,B_,'azul')];n=0
    while not U.all():
        j,i=np.argwhere(~U)[0];m=(0,);LM=7.6
        for J in range(j+1,len(Z)):
            if U[J-1,i] or Z[J]-Z[j]>LM and J>j+1:break
            for I in range(i+1,len(X)):
                if U[j:J,I-1].any() or X[I]-X[i]>LM and I>i+1:break
                a,b=X[I]-X[i],Z[J]-Z[j];q=a*b*(min(a,b)/max(a,b))**.35
                if q>m[0]:m=(q,J,I)
        _,J,I=m;U[j:J,i:I]=1;x0,x1,z0,z1=X[i],X[I],Z[j],Z[J]
        v=[c for k in np.arange(0,1.001,.1) for c in(chao(x0+(x1-x0)*k,z0-.3),chao(x0+(x1-x0)*k,z1+.3),chao(x0-.3,z0+(z1-z0)*k),chao(x1+.3,z0+(z1-z0)*k)) if c is not None]
        lo,hi=(min(v),max(v)) if v else (4.8 if z1<-3 else 0,)*2;na=rs.choice([2,3]) if hi-lo<1.5 else 3
        cx=(x0+x1)/2
        if x0<-1.5 and x1>-15 and z1<16:na=int(np.ceil((hi-lo+2.5)/ALT-.05))     # corredor de vista do Cristo: casas baixas, sem deixar ver por cima
        if min(x1-x0,z1-z0)<1.3:na=max(1,int(np.ceil((hi-lo+2.4)/ALT-.05)))
        CASAS.append((x0,x1,z0,z1,round(float(lo),2),int(na),CR[n%len(CR)],'lcltlc'[n%6] if min(x1-x0,z1-z0)>2.6 else 'l'));n+=1
ALT=2.75;enche();TILE={'asfalto':4.,'calcada':2.4,'cimento':3.2,'piso':1.6,'xadrez':1.6,'azulejo':1.3,'tinta':2.6,'tijolo':2.4,'reboco':2.6,'concreto':3.4,'azul':2.8,'rosa':2.8,'verde':2.8,'amarelo':2.8,'laranja':2.8,'branco':2.6,'aco':1.8,'ferrugem':1.8,'zinco':2.4,'telha':2.,'madeira':1.1,'teto':2.8,'metal':1.,'lona':2.,'lona2':2.,'granito':1.2,'grama':3.2,'saibro':3.,'placas':1.,'caixilho':2.}
DENS={'asfalto':11,'calcada':12,'cimento':14,'saibro':9,'grama':2,'tijolo':12,'reboco':13,'azul':13,'rosa':13,'verde':13,'amarelo':13,'laranja':13,'branco':13,'concreto':9,'teto':14,'lona':9,'lona2':9,'aco':14,'ferrugem':12,'zinco':8,'telha':5,'placas':16,'caixilho':14}
Q=[];COL=[];TRI=[];GRADE=[];VIDRO=[];TOPO=[]
def face(p,u,v,mt,d=None,uv=None):Q.append((A(*p),A(*u),A(*v),mt,d or DENS.get(mt,22),uv))
def col(x0,x1,y0,y1,z0,z1,t):COL.append(([x0,y0,z0],[x1,y1,z1],t))
def caixa(x0,x1,y0,y1,z0,z1,mt,sem='',t=None,d=None):
    X,Y,Z=x1-x0,y1-y0,z1-z0
    if 'S' not in sem:face((x0,y0,z1),(X,0,0),(0,Y,0),mt,d)
    if 'N' not in sem:face((x1,y0,z0),(-X,0,0),(0,Y,0),mt,d)
    if 'L' not in sem:face((x1,y0,z1),(0,0,-Z),(0,Y,0),mt,d)
    if 'O' not in sem:face((x0,y0,z0),(0,0,Z),(0,Y,0),mt,d)
    if 'C' not in sem:face((x0,y1,z1),(X,0,0),(0,0,-Z),mt,d)
    if 'B' not in sem:face((x0,y0,z0),(X,0,0),(0,0,Z),mt,d)
    if t:col(x0,x1,y0,y1,z0,z1,t)
TR=str.maketrans('NSLO','OLSN')
def eixo_(eixo,f):
    return lambda s0,s1,y0,y1,w0,w1,mt,sem='',d=None:caixa(s0,s1,y0,y1,f+w0,f+w1,mt,sem,d=d) if eixo=='x' else caixa(f+w0,f+w1,y0,y1,s0,s1,mt,sem.translate(TR),d=d)
def plana(eixo,f,n,s,t,y0,y1,mt,d=None,uv=None):                                 # parede vista do lado n (+1 sul/leste)
    if t-s<.004 or y1-y0<.004:return
    if eixo=='x':face((s,y0,f),(t-s,0,0),(0,y1-y0,0),mt,d,uv) if n>0 else face((t,y0,f),(s-t,0,0),(0,y1-y0,0),mt,d,uv)
    else:face((f,y0,t),(0,0,s-t),(0,y1-y0,0),mt,d,uv) if n>0 else face((f,y0,s),(0,0,t-s),(0,y1-y0,0),mt,d,uv)
def placa(eixo,f,n,c,y,w,px,esp=.03):                                           # px: retangulo no atlas de 1024
    x,y0,W,H=px;a=w*H/W;q=f+n*esp;plana(eixo,q,n,c-w/2,c+w/2,y,y+a,'placas',None,(x/1024,1-(y0+H)/1024,(x+W)/1024,1-y0/1024))
    if esp>.02:g=eixo_(eixo,f);g(c-w/2,c+w/2,y,y+a,*sorted((0,n*(esp-.002))),'metal','S' if n>0 else 'N',5)
# ---- chao, degraus e colisao do terreno
for x0,x1,z0,z1,a,b,e,mt,esc in PISO:
    if not e:face((x0,a,z1),(x1-x0,0,0),(0,0,z0-z1),mt);col(x0,x1,a-1.5,a,z0,z1,'chao');continue
    if not esc:
        face((x0,b,z1),(x1-x0,0,0),(0,a-b,z0-z1),mt);n=16
        for k in range(n):q0,q1=z0+(z1-z0)*k/n,z0+(z1-z0)*(k+1)/n;m=a+(b-a)*(k+.5)/n;col(x0,x1,m-1.5,m,q0,q1,'chao')
        continue
    n=round(abs(b-a)/.16);r=abs(b-a)/n
    for k in range(n):                                                          # k conta de baixo para cima
        y=min(a,b)+r*k
        if e=='z':
            p=(z1-z0)/n;z=z1-p*k;face((x0,y,z),(x1-x0,0,0),(0,r,0),mt,16);face((x0,y+r,z),(x1-x0,0,0),(0,0,-p),mt,16);col(x0,x1,y-1.4,y+r,z-p,z,'chao')
        else:
            p=(x1-x0)/n;x=x0+p*k;face((x,y,z0),(0,0,z1-z0),(0,r,0),mt,16);face((x,y+r,z1),(p,0,0),(0,0,z0-z1),mt,16);col(x,x+p,y-1.4,y+r,z0,z1,'chao')
# mapa de alturas do que fica do lado de fora de cada parede
GX,GZ=-26,-24
SALAS=[(1,5.5,-12.5,-5.5,4.8,2.9),(-11.5,-7,.5,5.6,2.4,2.8),(3,8,2,7.5,2.4,2.9)]
TETOS=[*[(c[0],c[1],c[2],c[3],c[4]+ALT*c[5]) for c in CASAS],*[(s[0],s[1],s[2],s[3],s[4]+s[5]) for s in SALAS]]
SOBRE=[(3,8,2,7.5,5.3,1,(B_,),'l'),(1,5.5,-12.5,-5.5,7.7,1,('laranja',),'c')]
TETOS+=[(c[0],c[1],c[2],c[3],c[4]+ALT*c[5]) for c in SOBRE]
def topo(x,z):
    t=[q[4] for q in TETOS if q[0]<x<q[1] and q[2]<z<q[3]]
    if t:return max(t),0
    c=chao(x,z);return (c,1) if c is not None else (-9. if z>31 or abs(x)>24 else (0. if z>8 else 4.8),0)
JAN=0
def fechada(eixo,f,n,c,l,y0,y1,tp):                                              # porta ou janela que nao abre
    global JAN;g=eixo_(eixo,f);a,b=c-l/2,c+l/2;w=lambda k0,k1:(min(n*k0,n*k1),max(n*k0,n*k1));s='N' if n>0 else 'S'
    if tp in('aco','ferrugem'):plana(eixo,f+n*.02,n,a,b,y0,y1,tp,14);g(a-.07,a,y0,y1+.1,*w(0,.05),'metal',s+'B',8);g(b,b+.07,y0,y1+.1,*w(0,.05),'metal',s+'B',8);g(a-.07,b+.07,y1,y1+.32,*w(0,.24),tp,s,10)
    elif tp=='porta':
        m='metal' if RS.rand()<.45 else 'madeira';plana(eixo,f+n*.02,n,a,b,y0,y1,m,18);[g(p,q,y0,y1+.06,*w(0,.045),'caixilho',s+'B',8) for p,q in((a-.06,a),(b,b+.06))];g(a,b,y1,y1+.06,*w(0,.045),'caixilho',s,8)
        for p,q in((y0+.15,y0+.85),(y0+1.05,y1-.15)):g(a+.1,b-.1,p,q,*w(.02,.035),m,s,9)
    else:                                                                       # janela de aluminio com vidro escuro; algumas com grade
        plana(eixo,f+n*.012,n,a,b,y0,y1,'metal',10);t=.04;[plana(eixo,f+n*.03,n,p,p+t,y0+t,y1-t,'caixilho',8) for p in(a,c-t/2,b-t)];[plana(eixo,f+n*.03,n,a,b,p,p+t,'caixilho',8) for p in(y0,y1-t)];g(a-.05,b+.05,y0-.05,y0,*w(0,.09),'concreto',s,8)
        if RS.rand()<.4:GRADE.append((eixo,f+n*.09,a-.03,b+.03,y0-.02,y1+.02))
RESERVA=[]   # trechos de parede com mural ou loja feita a mao: eixo, plano, lado, de, ate
def livre_(eixo,f,n,a,b):return not any(r[0]==eixo and abs(r[1]-f)<.02 and r[2]==n and a<r[4] and b>r[3] for r in RESERVA)
RESERVA+=[('x',13.5,1,-12,-7),('x',17.2,-1,-9.5,-3),('x',24.5,1,-7.5,-2),('z',7,-1,22.8,27.6),('x',19,1,8,13.6),('z',18,-1,4,10),('x',-20,1,9.5,16.5),('z',-18,1,-11.5,-6.5),('x',29,-1,-17,-10),('z',-18,1,.5,5),('x',9.2,-1,1.6,3),('x',-12,1,-17.6,-13.4),('x',28,-1,-6,1),('z',-9,-1,22,24.4)]
def casa(x0,x1,z0,z1,y0,na,mts,tp):
    for k in range(na):
        yb=y0+ALT*k;yt=yb+ALT;mt=mts[k];ult=k==na-1
        for eixo,f,n,s,t in(('x',z1,1,x0,x1),('x',z0,-1,x0,x1),('z',x1,1,z0,z1),('z',x0,-1,z0,z1)):
            P_=lambda q,o=.3:(q,f+n*o) if eixo=='x' else (f+n*o,q)
            am=np.arange(s+.2,t,.4);al=[topo(*P_(q)) for q in am];vis=[q for q,(a,_) in zip(am,al) if a<yt-.05]
            if not vis:continue
            lo=max(min(a for a,_ in al)-.05,yb) if k==0 else yb
            s1=s if vis[0]==am[0] else vis[0]-.2;t1=t if vis[-1]==am[-1] else vis[-1]+.25
            dd=DENS[mt]*(1 if any(w and a>yb-3.2 for a,w in al) else .4);plana(eixo,f,n,s1,t1,min(lo,yb) if k==0 else yb,yt,mt,dd)
            g=eixo_(eixo,f);sm='N' if n>0 else 'S';w=lambda a,b:(min(n*a,n*b),max(n*a,n*b))
            g(s1,t1,yt-.17,yt,*w(0,.05),'concreto',sm,5)                         # cinta da laje e pilares aparentes no tijolo
            if mt=='tijolo' and t1-s1>1:
                for q in[s1]+([(s1+t1)/2-.1] if t1-s1>4.5 else [])+[t1-.2]:g(q,q+.2,yb,yt-.17,*w(0,.03),'concreto',sm+'CB',5)
            nb=max(1,int((t1-s1)/1.9));larg=(t1-s1)/nb
            for i in range(nb):
                c=s1+larg*(i+.5);tt=[topo(*P_(c+o)) for o in(-.5,0,.5)];a=max(q for q,_ in tt);w_=all(q for _,q in tt);lp=min(1.3,larg-.5)
                if lp<.6 or k==0 and not livre_(eixo,f,n,c-lp/2,c+lp/2):continue
                r=RS.rand()
                if w_ and abs(a-yb)<.3 and max(tt)[0]-min(tt)[0]<.05:
                    if r<.34:fechada(eixo,f,n,c,.85,a,a+2.05,'porta')
                    elif r<.46 and larg>1.9:fechada(eixo,f,n,c,min(2.2,larg-.3),a,a+2.3,'aco' if RS.rand()<.5 else 'ferrugem')
                    elif r<.85:fechada(eixo,f,n,c,lp,a+1.05,a+2.05,'j')
                elif a<yb+.2 and r<.8:fechada(eixo,f,n,c,lp,yb+1.0,yb+2.0,'j')
    yt=y0+ALT*na;X=x1-x0;Z=z1-z0
    if tp=='t':
        b=.3;face((x0-b,yt+.02,z1+b),(X+2*b,0,0),(0,.75,-Z-2*b),'telha');face((x0-b,yt,z0-b),(X+2*b,0,0),(0,0,Z+2*b),'madeira',3);caixa(x0-b,x1+b,yt-.08,yt+.04,z1+b-.03,z1+b,'madeira',d=4)
        for x,s in((x0,-1),(x1,1)):TRI.append((A(x,yt,z1),A(x,yt,z0),A(x,yt+.7,z0),-s,mts[-1]))
        face((x1,yt,z0),(-X,0,0),(0,.72,0),mts[-1],4)
    else:
        face((x0,yt,z1),(X,0,0),(0,0,-Z),'concreto',4);H=RS.choice([.5,.8,1.05]);m2='tijolo' if RS.rand()<.75 else 'reboco'
        for eixo,f,s,t in(('x',z1-.12,x0,x1),('x',z0,x0,x1),('z',x1-.12,z0,z1),('z',x0,z0,z1)):
            if RS.rand()<.82:g=eixo_(eixo,f);g(s,t,yt,yt+H,0,.12,m2,'B',5)
        TOPO.append((x0,x1,z0,z1,yt,tp))
for c in CASAS+SOBRE:casa(*c)
for x0,x1,z0,z1,y0,na,_,tp in CASAS:col(x0,x1,-1,y0+ALT*na+(.5 if tp!='t' else .3),z0,z1,'concreto')
for x0,x1,z0,z1,y0,na,_,tp in SOBRE:col(x0,x1,y0-.1,y0+ALT*na+.5,z0,z1,'concreto')
# ---- salas abertas: x0,x1,z0,z1,y,altura,piso ja existe; parede dentro, fora; aberturas (lado, centro, largura, y0, y1, tipo)
def sala(x0,x1,z0,z1,y,H,pa,ext,ab,soleira='granito'):
    face((x0+h,y+H,z0+h),(x1-x0-E,0,0),(0,0,z1-z0-E),'teto',12)
    for ld,eixo,f,n,s,t in(('S','x',z1,1,x0,x1),('N','x',z0,-1,x0,x1),('L','z',x1,1,z0,z1),('O','z',x0,-1,z0,z1)):
        op=sorted([(c-l/2,c+l/2,y+a,y+b,tp) for q,c,l,a,b,tp in ab if q==ld]);k=s;f0=f-n*h                                  # centro da parede para dentro do lote
        def pano(p,q,a,b):
            if q-p<.004 or b-a<.004:return
            plana(eixo,f,n,p,q,a,b,ext);plana(eixo,f-n*E,-n,max(p,s+E),min(q,t-E),a,b,pa,24);w=sorted((f,f-n*E));col(p,q,a,b,w[0],w[1],'concreto') if eixo=='x' else col(w[0],w[1],a,b,p,q,'concreto')
        for i,j,a,b,tp in op:
            pano(k,i,y,y+H);pano(i,j,y,a);pano(i,j,b,y+H);k=j;g=eixo_(eixo,f0);w=h+.012;m={'m':'madeira','j':'caixilho','a':'metal','v':ext}[tp]
            g(i,i+.03,a,b,-w,w,m,'BC',18);g(j-.03,j,a,b,-w,w,m,'BC',18);g(i,j,b-.03,b,-w,w,m,'',18)
            if a>y+.01:g(i-.03,j+.03,a-.03,a+.012,-h-.05,h+.05,'granito','',18)
            if tp=='a':g(i-.05,j+.05,b-.02,b+.34,*sorted((n*h,n*(h+.28))),'aco','',12);g(i,j,b-.24,b-.02,-.015,.015,'aco','C',12)
            if tp=='m':
                for q0,q1,z_ in((h,h+.016,'N'),(-h-.016,-h,'S')):g(i-.065,i+.004,a,b+.065,q0,q1,m,'B'+z_,14);g(j-.004,j+.065,a,b+.065,q0,q1,m,'B'+z_,14);g(i,j,b-.004,b+.065,q0,q1,m,'B'+z_,14)
                l=j-i;s0=j+.06 if j+.06+l<t-.2 else i-.06-l;g(s0,s0+l-.06,y+.01,y+2.05,*sorted((-n*(h+.02),-n*(h+.06))),'madeira','B',18)      # folha aberta encostada por dentro
            if tp=='j':
                Y=[a+.012,b-.03];T=.035
                for q in(i+.03,j-.03-T,(i+j)/2-T/2):g(q,q+T,*Y,-.02,.02,'caixilho','BC',12)
                for q in(Y[0],Y[1]-T):g(i+.03,j-.03,q,q+T,-.02,.02,'caixilho','LO',12)
                VIDRO.append((eixo,f0,i+.03,j-.03,Y[0],Y[1]));GRADE.append((eixo,f+n*.05,i-.02,j+.02,a,b))
        pano(k,t,y,y+H)
    col(x0,x1,y+H,y+H+.2,z0,z1,'concreto')
sala(1,5.5,-12.5,-5.5,4.8,2.9,'tinta','verde',[('S',2.1,1.2,0,2.1,'m'),('N',4.3,1.2,0,2.1,'m'),('S',4.2,1.4,1,2.1,'j'),('N',2.2,1.4,1,2.1,'j')])
sala(-11.5,-7,.5,5.6,2.4,2.8,'tinta','rosa',[('O',1.7,1.2,0,2.1,'m'),('L',4.3,1.2,0,2.1,'m'),('L',2.2,1.3,1,2.1,'j')])
sala(3,8,2,7.5,2.4,2.9,'azulejo','amarelo',[('O',5.7,2.4,0,2.5,'a'),('L',3.4,1.3,0,2.2,'m'),('L',5.9,1.5,1,2.1,'j')])
# ---- bordas das lajes: muro ate embaixo e mureta em cima
def borda(eixo,f,n,s,t,ya,yb,yt,mt,H=.95,uv=None):                                 # ya..yb: chao de fora nas duas pontas
    y=min(ya,yb);plana(eixo,f,n,s,t,y,yt,mt,None,uv);g=eixo_(eixo,f);w=sorted((0,-n*.13));g(s,t,yt,yt+H,*w,'tijolo','B',14);g(s-.01,t+.01,yt+H,yt+H+.04,w[0]-.02,w[1]+.02,'concreto','',9);w=[f+q for q in w];col(s,t,y,yt+H+.04,*w,'concreto') if eixo=='x' else col(*w,y,yt+H+.04,s,t,'concreto')
borda('x',13.5,1,-2.5,1.5,0,0,2.4,'branco');borda('z',-2.5,-1,9.2,13.37,2.4,0,2.4,'reboco')
# corrimao encostado nas escadas (so visual fino: nao bloqueia)
CORR=[((-5.93,3.35,9.2),(-5.93,.95,13.5)),((-19.93,2.15,12.6),(-19.93,.95,15)),((-13.93,3.35,5.6),(-13.93,2.15,8)),((-17.93,5.75,-5.8),(-17.93,3.35,-1)),((-3.93,5.75,-3.3),(-3.93,3.35,1.5)),((17.93,5.75,-2.8),(17.93,3.35,2)),((8.07,5.75,-3.3),(8.07,3.35,2))]
# ---- murais e letreiros
placa('x',13.5,1,-9.6,.35,4.4,(0,384,512,320),.012);placa('x',17.2,-1,-6.2,.4,5.4,(0,0,1024,384),.012);placa('x',24.5,1,-4.8,.4,4.4,(0,384,512,320),.012);placa('z',18,-1,7,2.8,4.8,(0,0,1024,384),.012);placa('x',-20,1,13,5.2,5.6,(0,0,1024,384),.012);placa('z',-18,1,-9,5.1,4.2,(0,384,512,320),.012);placa('x',29,-1,-13.6,.4,5.4,(0,0,1024,384),.012)
placa('z',3,-1,5.7,5.0,2.4,(512,384,512,128),.06);placa('z',7,-1,25.4,2.75,3.2,(512,512,512,96),.06);placa('x',19,1,10.6,2.72,3.0,(0,800,384,96),.06);placa('x',28,-1,-2.6,2.62,3.6,(384,864,640,72),.06);placa('z',-18,1,2.7,4.9,2.0,(768,608,256,96),.04)
placa('x',13.5,1,-6.9,2.3,.95,(768,768,256,96),.03);placa('z',-20,1,12,2.9,1.1,(768,704,256,64),.03)
fechada('x',19,1,10.6,3.0,0,2.6,'aco');fechada('x',28,-1,-4,2.4,0,2.5,'ferrugem');fechada('x',28,-1,-.9,2.4,0,2.5,'aco');fechada('z',7,-1,25.4,2.8,0,2.5,'aco')
def toldo(eixo,f,n,s,t,y,av,mt):                                                    # aba de lona na frente da porta
    if eixo=='z':face((f+n*av,y-.4,t if n>0 else s),(0,0,(s-t) if n>0 else (t-s)),(-n*av,.4,0),mt);face((f,y-.012,t if n>0 else s),(0,0,(s-t) if n>0 else(t-s)),(n*av,-.4,0),mt);face((f+n*av,y-.62,t if n>0 else s),(0,0,(s-t) if n>0 else (t-s)),(0,.22,0),mt);face((f+n*av-n*.004,y-.62,s if n>0 else t),(0,0,(t-s) if n>0 else (s-t)),(0,.22,0),mt)
    else:face((s if n>0 else t,y-.4,f+n*av),((t-s)*n,0,0),(0,.4,-n*av),mt);face((s if n>0 else t,y-.012,f),((t-s)*n,0,0),(0,-.4,n*av),mt);face((s if n>0 else t,y-.62,f+n*av),((t-s)*n,0,0),(0,.22,0),mt);face((t if n>0 else s,y-.62,f+n*av-n*.004),(-(t-s)*n,0,0),(0,.22,0),mt)
toldo('z',3,-1,4.4,7.0,4.98,1.3,'lona');toldo('x',19,1,8.9,12.3,2.72,1.1,'lona2');toldo('x',28,-1,-5.3,.4,2.68,.9,'lona')
def puxado(x0,x1,z0,z1,y,H,mt,ex):                                              # comodo atravessado por cima do beco, com vigas
    caixa(x0,x1,y,y+H,z0,z1,mt,'LO' if ex=='z' else 'NS',t='concreto',d=13);caixa(x0,x1,y-.14,y,z0-.04,z0+.12,'concreto',d=8) if ex=='z' else caixa(x0-.04,x0+.12,y-.14,y,z0,z1,'concreto',d=8)
    if ex=='z':
        for f,n in((z1,1),(z0,-1)):caixa(x0,x1,y+H-.16,y+H,*sorted((f,f+n*.05)),'concreto','',d=5);fechada('x',f,n,(x0+x1)/2,min(1.1,x1-x0-.6),y+.95,y+1.95,'j')
        TOPO.append((x0,x1,z0,z1,y+H,'p'))
    else:
        for f,n in((x1,1),(x0,-1)):caixa(*sorted((f,f+n*.05)),y+H-.16,y+H,z0,z1,'concreto','',d=5);fechada('z',f,n,(z0+z1)/2,min(1.1,z1-z0-.6),y+.95,y+1.95,'j')
puxado(-12.5,-10.3,18.6,21,3.0,2.6,'tijolo','z');puxado(-17.2,-14.8,8,10.2,4.1,2.6,'azul','x');puxado(-20,-18,10.6,12.4,4.0,2.6,'tijolo','z');puxado(-8.2,-5.8,-19.2,-17,7.6,2.6,'reboco','x');puxado(8.5,10.5,-9.4,-7,7.6,2.6,'verde','z');puxado(3,5,17.2,18.9,3.1,2.6,'reboco','z');puxado(12.5,14.5,-9.8,-7.6,7.6,2.6,'tijolo','z')
# ---- quiosque de acai no meio do largo: corta a linha de tiro da escadaria
caixa(-4.9,-2.3,2.4,4.55,4.9,6.5,'branco','BC',t='madeira');caixa(-5.1,-2.1,4.55,4.68,4.7,6.7,'zinco','',d=8);placa('x',6.5,1,-3.6,2.75,2.1,(512,608,256,160),.012);placa('x',4.9,-1,-3.6,2.75,2.1,(512,608,256,160),.012);caixa(-2.3,-1.98,3.4,3.46,5.05,6.35,'granito','O',d=14)
# portao da rua (as "portas do meio"): dois tapumes desencontrados que cortam a linha de tiro
def tapume(x0,x1,z0,z1,H=2.3,mt='zinco'):y=chao((x0+x1)/2,(z0+z1)/2);caixa(x0,x1,y,y+H,z0,z1,mt,'B',t='chapa',d=12)
tapume(-1.2,-1.12,15.0,17.2);tapume(.7,.78,13.5,15.5);tapume(-11,-10.92,-8,-7.0+.2);tapume(6.2,6.28,-4.35,-3.3,2.3);tapume(13.4,18,-10.98,-10.9,2.2,'zinco') if 0 else None
def mureta(x0,x1,z0,z1,H=1.05,mt='tijolo'):y=min(chao(x,z) for x in(x0,x1) for z in(z0,z1));yt=max(chao(x,z) for x in(x0,x1) for z in(z0,z1))+H;caixa(x0,x1,y,yt,z0,z1,mt,'BC',t='concreto',d=15);caixa(x0-.02,x1+.02,yt,yt+.05,z0-.02,z1+.02,'concreto',d=8)
for q in((-4.4,-4.24,24.5,26.3),(.2,.36,26.2,28),(5.4,7,22.6,22.76),(-15.6,-13.2,24.1,24.26),(-16.4,-14.8,3.2,3.36),(-16.2,-13.6,-9,-8.84),(16.3,18,7.4,7.56),(10.2,12.6,-14.2,-14.04),(14.4,16.4,-16.6,-16.44),(14.4,14.56,-4.6,-2.8),(-.2,1.6,3.0,3.16),(1.2,2.8,-5.5+1.35,-4.0)):mureta(*q)
ALAMB=[(8,18,-20.1,8.9,10.6)]
for x0,x1,z0,z1 in((8.3,17.7,-19.7,-19.64),(8.3,17.7,-11.36,-11.3),(8.3,17.7,-15.55,-15.49)):face((x0,4.806,z1),(x1-x0,0,0),(0,0,z0-z1),'branco',6)   # cal do campo
for x in np.arange(-11.5,4.5,3.):face((x-.6,.006,15.4),(1.3,0,0),(0,0,-.1),'branco',7)
for z in np.arange(20,27,3.):face((5.2,.006,z+.6),(.1,0,0),(0,0,-1.3),'branco',7)
# ---- barracas na rua
def barraca(x,z,mt,w=2.4,p=1.5):
    y=chao(x,z)
    for a in(-w/2,w/2-.05):
        for b in(-p/2,p/2-.05):caixa(x+a,x+a+.05,y,y+2.25,z+b,z+b+.05,'madeira','B',d=5)
    caixa(x-w/2,x+w/2,y+.78,y+.83,z-p/2+.1,z+p/2-.1,'madeira','',d=14);caixa(x-w/2+.04,x+w/2-.04,y+.2,y+.78,z-p/2+.12,z+p/2-.12,mt,'BC',d=9);col(x-w/2,x+w/2,y,y+.84,z-p/2+.1,z+p/2-.1,'madeira')
    for s in(1,-1):toldo('x',z,s,x-w/2-.15,x+w/2+.15,y+2.62,p/2+.25,mt)
FEIRA=[(11.6,20.6,'lona'),(9.5,9.6,'lona2'),(1.4,7.6,'lona2')]
for q in FEIRA:barraca(*q)
# ---- bar e casas por dentro
caixa(5.6,6.2,2.4,3.42,3.6,6.2,'azulejo','BC',t='concreto');caixa(5.53,6.28,3.42,3.47,3.5,6.25,'granito',d=22);[caixa(7.55,7.84,q,q+.04,5.2+1.5,7.3,'madeira','L',d=14) for q in(3.6,4.05,4.5)] if 0 else [caixa(3.6,5.4,q,q+.04,7.05,7.34,'madeira','S',d=14) for q in(3.6,4.05,4.5)]
caixa(-11.34,-10.7,2.4,3.26,3.6,5.2,'branco','BO',t='madeira');caixa(-11.34,-10.65,3.26,3.3,3.55,5.25,'granito','O',d=22)
# ---- morro ao redor: encosta com casinhas empilhadas, so para ver
def enc(x,z):                                                                   # altura da encosta fora do mapa
    y=4.8+max(0,-23-z)*.31 if z<-21 else 4.8*np.clip((22-z)/30,0,1)
    return y+max(0,abs(x)-26)*(.34 if x>0 else .20)*np.clip((14-z)/20,0,1)
for i in range(9):
    for j in range(8):
        x0,x1=-72+16*i,-56+16*i;z1,z0=-22-7.5*j,-29.5-7.5*j
        if z0<-84:continue
        a,b=enc((x0+x1)/2,z1),enc((x0+x1)/2,z0);face((x0,a-.3,z1),(16,enc(x1,z1)-enc(x0,z1) if 0 else 0,0),(0,b-a,z0-z1),'grama',1.2)
R2=np.random.RandomState(23);MT=['tijolo']*7+['reboco']*2+['azul','rosa','verde','amarelo','laranja','branco']
def casinha(x,z,yb,w,p,H,frente):
    mt=MT[R2.randint(len(MT))];caixa(x-w/2,x+w/2,yb-1.5,yb+H,z-p/2,z+p/2,mt,'BN' if frente=='S' else 'B',d=1.6)
    n=int(H/2.7)
    for k in range(n):
        for q in np.arange(-w/2+.9,w/2-.6,1.9):
            if R2.rand()<.75:
                y=yb+1+2.7*k
                if frente=='S':plana('x',z+p/2+.02,1,x+q-.45,x+q+.45,y,y+1,'metal',2)
                elif abs(q)<p/2-.5:plana('z',x+(w/2+.02)*(1 if frente=='L' else -1),1 if frente=='L' else -1,z+q-.45,z+q+.45,y,y+1,'metal',2)
    if R2.rand()<.35:TOPO.append((x-w/2,x+w/2,z-p/2,z+p/2,yb+H,'longe'))
for j,z in enumerate((-26,-31,-36.5,-42,-48,-54,-60)):
    x=-46-j*2+R2.uniform(0,3)
    while x<46+j*2:
        w=R2.uniform(4,7.5);H=R2.choice([2.8,5.5,5.5,8.2]) if j<5 else R2.choice([2.8,5.5])
        if abs(x+w/2+3+.06*(-z-26))<(7 if j<4 else 9):H=2.8                        # vao no meio: o Cristo precisa aparecer
        if R2.rand()<.9:casinha(x+w/2,z+R2.uniform(-1,1),enc(x+w/2,z),w,4.4,H,'S')
        x+=w+R2.uniform(.2,1.6)
for s in(1,-1):
    for j,q in enumerate((28.5,34,40,46)):
        z=-20.
        while z<26:
            p=R2.uniform(4,7);casinha(s*(q+R2.uniform(-.6,.6)),z+p/2,enc(s*q,z),4.6,p,R2.choice([5.5,8.2,8.2]),'L' if s<0 else 'O');z+=p+R2.uniform(.2,1.5)
LUZES=[(3.2,7.55,-9),(-9.2,5.1,3),(5.2,5.2,3.4),(4.4,5.2,6.2),(-11.4,2.8,19.8),(-16,3.9,9.1),(-19,3.8,11.5),(-7,7.4,-18.1),(9.5,7.4,-8.2),(4,2.9,18)]
CLARA=[]
RONDA=[(-16.6,23.4),(-12,23.2),(-14.5,27.6),(-10.2,26.4),(-17,19.5),(-17.2,16),(-19,16),(-19,11.4),(-17.2,9.1),(-13,9.1),(-13,6.6),(-12.6,4.6),(-15.2,5),(-17.2,1.6),(-13.4,.2),(-10.4,1.6),(-8.2,4.2),(-17,-3.4),(-17,-7),(-12.4,-7),(-12.2,-10.8),(-16.8,-11),(-12,-14.6),(-12,-18),(-9.5,-18),(-4.5,-18),(-1,-17.8),(-1,-13.6),(2.6,-13.5),(6.6,-13.4),
(-11.4,20),(-11.5,15.6),(-8.6,14.4),(-3.4,14.4),(-.2,14.2),(2.2,16.4),(4,14.6),(4,18),(-4.2,11.4),(-1.4,10.4),(.6,12.4),(-6.2,8.2),(-6.2,3.),(-3.2,3.),(-.8,7.6),(1.8,4.6),(-3,-1),(-2.4,-4.6),(-5,-6.9),(-9.4,-6.9),(1.4,-4.8),(4.8,-3.9),(9.4,-4.6),(9.5,-7.6),(2.1,-6.8),(4.2,-11.2),
(-6.4,26.6),(-2,25.6),(2,25.6),(5.2,26.4),(4.4,21.6),(8.6,20.8),(14.4,21.2),(16.6,20.4),(16.2,15),(16.6,9.6),(12.8,10.6),(9.,6.6),(8.8,2.8),(12.8,3.4),(16.6,5.4),(17,.2),(17,-4.4),(13.4,-5),(13.5,-8.4),(9,-1),(4.2,4.4),(7,2.8),(4.6,6.6),
(9.6,-12.4),(9.4,-17.4),(13,-12.4),(16.6,-13),(12.4,-18.8),(16.8,-18.6)]
BASES=[(-13.5,26.6),(12.6,-18)]
# uma lista de pontos por caminho, da base de baixo ate a de cima
ROTAS={'viela':[(-17,21),(-17.2,16),(-19,11.4),(-13,9.1),(-12.6,4.6),(-17.2,1.2),(-17,-3.4),(-16.8,-7.2),(-12.2,-10.8),(-12,-18),(-1,-17.8),(-1,-13.6),(6.6,-13.4)],
'casa':[(-17,21),(-17.2,16),(-19,11.4),(-13,9.1),(-13.2,.6),(-10.4,1.6),(-8.2,4.2),(-6.2,3),(-3,-1),(-2.4,-4.6),(2.1,-6.8),(4.2,-11.2),(6.6,-13.4)],
'escadao':[(-11.4,20),(-8.6,14.4),(-4.2,11.4),(-6.2,8.2),(-6.2,3),(-3,-1),(-2.4,-4.6),(1.4,-4.6),(9.4,-4.6),(9.5,-7.6),(9.6,-12.4)],
'laje':[(-11.4,20),(-3.4,14.4),(-4.2,11.4),(-1.4,8.4),(1.8,4.8),(4.2,4.4),(7,2.8),(9,3),(9,-1),(9.4,-4.6),(9.5,-7.6),(9.6,-12.4)],
'ladeira':[(-6.4,26.6),(2,25.6),(5.2,26.4),(4.4,21.2),(14.4,21.2),(16.2,15),(16.6,9.6),(16.6,5),(17,.2),(17,-4.4),(13.4,-5),(13.5,-8.4),(13,-12.4)],
'fundos':[(-6.4,26.6),(2,25.6),(4.4,21.2),(4,18),(4,14.6),(-.2,14.3),(-4.2,11.4),(-6.2,8.2),(-6.2,3),(-3,-1),(-5,-6.9),(-12.2,-7),(-12,-18),(-1,-17.8),(-1,-13.6),(6.6,-13.4)]}
