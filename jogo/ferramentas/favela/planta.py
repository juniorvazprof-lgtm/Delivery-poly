# Planta da favela em metros (x direita, y cima, z sul). O morro sobe para o norte: rua (0), largo (2,4), rua de cima e campinho (4,8).
# Tres caminhos ate o alto: viela em zigue-zague (oeste), escadao (meio) e ladeira (leste). Um andar so por ponto do mapa.
import numpy as np
A=lambda *a:np.array(a,float)
E=.16;h=E/2;RS=np.random.RandomState(11)
# chao: x0,x1,z0,z1, altura no inicio, altura no fim, eixo ('' plano, 'x' ou 'z'), material, escada?
PISO=[(-8,8,21,30,0,0,'','calcada',0),(-20,14.5,15,21,0,0,'','asfalto',0),(14.5,20,18,21,0,0,'','asfalto',0),(14.5,20,15,18,.878,0,'z','asfalto',0),
(-8,-6.2,10.2,15,2.4,0,'z','cimento',1),(-14.8,-13,12.6,15,1.2,0,'z','cimento',1),(-14.8,-13,8,12.6,1.2,1.2,'','cimento',0),(8,9.8,9.8,15,2.4,0,'z','cimento',1),(8,14.5,8,9.8,2.4,2.4,'','cimento',0),(6.2,8,-3.8,1,4.8,2.4,'z','cimento',1),
(-2,2,10.2,15,2.4,0,'z','cimento',1),(-8,8,1,10.2,2.4,2.4,'','calcada',0),(2,8,10.2,15,2.4,2.4,'','cimento',0),(-3,1,-3.8,1,4.8,2.4,'z','cimento',1),
(-18,18.3,-7,-3.8,4.8,4.8,'','cimento',0),(-8,-3,-3.8,1,4.8,4.8,'','cimento',0),(-12,-9.8,-11,-7,4.8,4.8,'','cimento',0),(-3,3,-11,-7,4.8,4.8,'','xadrez',0),(9.5,12,-11,-7,4.8,4.8,'','cimento',0),(-14,14,-21,-11,4.8,4.8,'','saibro',0),
(-20,-17.8,14.4,15,0,0,'','cimento',0),(-20,-17.8,12,14.4,1.2,0,'z','cimento',1),(-20,-17.8,8,12,1.2,1.2,'','cimento',0),(-20,-12.4,5.6,8,1.2,1.2,'','cimento',0),(-12.4,-10,5.6,8,1.2,2.4,'x','cimento',1),(-10,-8,5.6,8,2.4,2.4,'','cimento',0),
(-16,-13.8,3.2,5.6,2.4,1.2,'z','cimento',1),(-16,-13.8,1,3.2,2.4,2.4,'','cimento',0),(-16,-13.8,-3.8,1,4.8,2.4,'z','cimento',1),(-13.8,-8,-.6,5.6,2.4,2.4,'','piso',0),
(14.5,18.3,9.8,15,2.4,.878,'z','asfalto',0),(14.5,18.3,4.5,9.8,2.4,2.4,'','asfalto',0),(14.5,18.3,-3.8,4.5,4.8,2.4,'z','asfalto',0),(8,14.5,2,8,2.4,2.4,'','piso',0)]
def chao(x,z):                                                                  # altura do piso; None onde nao se anda
    for x0,x1,z0,z1,a,b,e,_,_ in PISO:
        if x0-1e-6<=x<=x1+1e-6 and z0-1e-6<=z<=z1+1e-6:return a+(b-a)*((x-x0)/(x1-x0) if e=='x' else (z-z0)/(z1-z0) if e=='z' else 0)
# casas macicas: x0,x1,z0,z1, base, andares, materiais de baixo para cima, topo (l laje, t telha, c caixa d'agua)
B_='tijolo';R_='reboco'
CASAS=[(-17.8,-14.8,8,15,0,3,('azul',B_,B_),'l'),(-13,-8,8,15,0,2,('amarelo','amarelo'),'c'),(-6.2,-2,10.2,15,0,3,('rosa','rosa',B_),'l'),(9.8,14.5,9.8,15,0,3,(R_,B_,B_),'c'),
(18.3,24,9.8,15,0,2,('verde',B_),'l'),(18.3,24,2,9.8,-.4,3,(R_,'laranja',B_),'c'),(18.3,24,-11,2,2.05,3,(B_,B_,'azul'),'l'),(-24,-20,8,15,0,3,(B_,R_,B_),'c'),(-24,-20,-.2,8,1.2,2,('rosa',B_),'t'),(-20,-16,-.2,5.6,1.2,3,(B_,'verde',B_),'l'),(-20,-16,-3.8,-.2,2.0,2,(R_,B_),'c'),(-24,-18,-11,-3.8,4.8,2,('laranja',B_),'l'),
(-13.8,-8,-3.8,-.6,2.4,2,(B_,'branco'),'t'),(1,6.2,-3.8,1,2.4,3,('amarelo',B_,B_),'c'),(8,14.5,-3.8,2,2.4,2,('azul',B_),'l'),
(-18,-12,-11,-7,4.8,2,('verde',B_),'c'),(-9.8,-3,-11,-5.8,4.8,2,(B_,B_),'l'),(3,9.5,-11,-5.8,4.8,2,('branco',R_),'c'),(12,18.3,-11,-5.8,4.8,3,('rosa',B_,B_),'l'),
(2.6,5.8,2.8,8,2.4,2,('verde',B_),'c'),(-9,-3.2,-15,-13,4.8,2,('azul',B_),'l'),(-1,5.2,-15,-13,4.8,1,(B_,),'l'),(7.4,12,-15,-13,4.8,2,(R_,'rosa'),'c'),
(-20,-14,-16,-11,4.8,2,(R_,B_),'l'),(-20,-14,-21.5,-16,4.8,1,('amarelo',),'t'),(14,20,-16,-11,4.8,2,(B_,'azul'),'c'),(14,20,-21.5,-16,4.8,1,('laranja',),'l'),
(-16,-8,21,25.6,0,2,(R_,B_),'l'),(-16,-8,25.6,31,0,3,('verde',B_,B_),'c'),(8,16,21,25.6,0,3,('laranja',B_,R_),'c'),(8,16,25.6,31,0,2,('azul',B_),'l'),(-8,0,30,34,0,1,('branco',),'t'),(0,8,30,34,0,1,(B_,),'l'),(-24,-16,21,26,0,2,('amarelo',B_),'t'),(16,24,21,26,0,2,(B_,'rosa'),'l'),(-25,-20,15,21,0,2,(B_,B_),'c'),(20,25,15,21,0,2,('branco',B_),'l')]
ALT=2.75;TILE={'asfalto':4.,'calcada':2.4,'cimento':3.2,'piso':1.6,'xadrez':1.6,'azulejo':1.3,'tinta':2.6,'tijolo':2.4,'reboco':2.6,'concreto':3.4,'azul':2.8,'rosa':2.8,'verde':2.8,'amarelo':2.8,'laranja':2.8,'branco':2.6,'aco':1.8,'ferrugem':1.8,'zinco':2.4,'telha':2.,'madeira':1.1,'teto':2.8,'metal':1.,'lona':2.,'lona2':2.,'granito':1.2,'grama':3.2,'saibro':3.,'placas':1.,'caixilho':2.}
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
SALAS=[(-3,3,-11,-7,4.8,2.9),(-13.8,-8,-.6,5.6,2.4,2.8),(8,14.5,2,8,2.4,2.9)]
TETOS=[*[(c[0],c[1],c[2],c[3],c[4]+ALT*c[5]) for c in CASAS],*[(s[0],s[1],s[2],s[3],s[4]+s[5]) for s in SALAS]]
SOBRE=[(-13.8,-8,-.6,5.6,5.2,1,('laranja',),'c'),(8,14.5,2,8,5.3,1,(B_,),'l')]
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
RESERVA=[('z',14.5,1,8,15),('x',15,1,-8,-2),('x',21,-1,8,16),('z',-8,1,25.6,31),('x',10.2,-1,-8,-2),('z',-20,1,8,15),('x',-5.8,1,-9.8,-3),('x',15,1,-13,-8),('x',21,-1,-16,-8)]   # paredes com mural ou loja feita a mao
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
            if (eixo,round(f,2),n)in[(r[0],r[1],r[2]) for r in RESERVA] and k==0 and any(r[0]==eixo and r[1]==round(f,2) and r[2]==n and r[3]<=(s+t)/2<=r[4] for r in RESERVA):continue
            nb=max(1,int((t1-s1)/1.9));larg=(t1-s1)/nb
            for i in range(nb):
                c=s1+larg*(i+.5);tt=[topo(*P_(c+o)) for o in(-.5,0,.5)];a=max(q for q,_ in tt);w_=all(q for _,q in tt);lp=min(1.3,larg-.5)
                if lp<.6:continue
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
sala(-3,3,-11,-7,4.8,2.9,'tinta','verde',[('S',-1.4,1.2,0,2.1,'m'),('N',1.5,1.2,0,2.1,'m'),('S',1.2,1.4,1,2.1,'j'),('N',-1.2,1.4,1,2.1,'j')])
sala(-13.8,-8,-.6,5.6,2.4,2.8,'tinta','rosa',[('O',2.25,1.1,0,2.1,'m'),('L',2.25,1.1,0,2.1,'m'),('L',4.3,1.3,1,2.1,'j'),('S',-9.,1.3,1,2.1,'j')])
sala(8,14.5,2,8,2.4,2.9,'azulejo','amarelo',[('O',5.2,3.0,0,2.5,'a'),('L',5.75,1.3,0,2.2,'m'),('O',2.95,1,1,2.1,'j')])
caixa(-3.1,3.1,7.7,7.86,-11.1,-6.9,'concreto','',d=5)                              # laje baixa da casa de cima: deixa o morro a vista
# ---- bordas das lajes: muro ate embaixo e mureta em cima
def borda(eixo,f,n,s,t,ya,yb,yt,mt,H=.95,uv=None):                                 # ya..yb: chao de fora nas duas pontas
    y=min(ya,yb);plana(eixo,f,n,s,t,y,yt,mt,None,uv);g=eixo_(eixo,f);w=sorted((0,-n*.13));g(s,t,yt,yt+H,*w,'tijolo','B',14);g(s-.01,t+.01,yt+H,yt+H+.04,w[0]-.02,w[1]+.02,'concreto','',9);w=[f+q for q in w];col(s,t,y,yt+H+.04,*w,'concreto') if eixo=='x' else col(*w,y,yt+H+.04,s,t,'concreto')
borda('x',15,1,2,8,0,0,2.4,'branco');borda('z',2,-1,10.2,14.87,2.4,0,2.4,'reboco')
borda('z',8,1,10.2,14.87,2.4,0,2.4,'reboco');caixa(14.3,14.5,0,1.9,15,17.7,'tijolo','B',t='concreto',d=14);caixa(14.27,14.53,1.9,1.95,14.98,17.73,'concreto',d=8)
borda('x',1,1,-8,-3,2.4,2.4,4.8,'azul');borda('z',-3,1,-3.8,.87,4.8,2.4,4.8,'reboco')
fechada('x',15,1,4.3,2.6,0,2.0,'aco');fechada('x',15,1,6.9,.85,0,2.0,'porta');fechada('x',1,1,-6.6,.85,2.4,4.4,'porta')
# corrimao no meio dos escadoes (so visual fino: nao bloqueia)
CORR=[((-6.26,3.35,10.2),(-6.26,.95,15)),((8.06,3.35,9.8),(8.06,.95,15)),((6.26,5.75,-3.8),(6.26,3.35,1)),((-1.94,3.35,10.2),(-1.94,.95,15)),((-2.94+3.88,5.75,-3.8),(-2.94+3.88,3.35,1)),((-15.93,3.35,3.2),(-15.93,2.15,5.6)),((-15.93,5.75,-3.8),(-15.93,3.35,1)),((-19.93,2.15,12),(-19.93,.95,14.4))]
# ---- murais e letreiros
placa('z',14.5,1,12.4,2.75,4.7,(0,0,1024,384),.012);placa('x',15,1,-4.1,.35,3.4,(0,384,512,320),.012);placa('x',21,-1,12.6,.5,4.2,(0,384,512,320),.012)
placa('x',-5.8,1,-6.4,5.5,5.,(0,0,1024,384),.012);placa('z',8,-1,5.2,5.0,3.0,(512,384,512,128),.06);placa('z',14.5,1,5.75,4.75,1.6,(768,608,256,96),.04);placa('z',-8,1,28.4,2.45,3.4,(512,512,512,96),.06)
placa('x',15,1,-10.5,2.72,3.0,(0,800,384,96),.06);placa('x',21,-1,-12,2.72,3.6,(384,864,640,72),.06);placa('x',15,1,4.3,2.42,2.4,(384,768,384,96),.06);placa('z',-20,1,10,2.9,1.1,(768,704,256,64),.03);placa('x',15,1,-2.6,2.3,.95,(768,768,256,96),.03);placa('x',10.2,-1,-5,2.8,2.6,(0,704,384,96),.05) if 0 else None
fechada('x',15,1,-10.5,3.2,0,2.6,'aco');fechada('x',15,1,-10.5+2.05,.0+.7,1.05,2.05,'j') if 0 else None;fechada('x',21,-1,-13.6,2.7,0,2.55,'ferrugem');fechada('x',21,-1,-10.3,2.7,0,2.55,'aco');fechada('z',-8,1,28.4,2.8,0,2.2,'aco');fechada('z',-8,1,26.4,.85,0,2.05,'porta')
fechada('z',-20,1,13.4-.1,.0+.8,0,2.0,'porta') if 0 else None;placa('z',-20,1,10,1.35,1.6,(0,896,256,128),.01) if 0 else None;placa('x',21,-1,14.9+.1,1.1+.0,.8,(256,896,128,128),.01) if 0 else None
def toldo(eixo,f,n,s,t,y,av,mt):                                                    # aba de lona na frente da porta
    if eixo=='z':face((f+n*av,y-.4,t if n>0 else s),(0,0,(s-t) if n>0 else (t-s)),(-n*av,.4,0),mt);face((f,y-.012,t if n>0 else s),(0,0,(s-t) if n>0 else(t-s)),(n*av,-.4,0),mt);face((f+n*av,y-.62,t if n>0 else s),(0,0,(s-t) if n>0 else (t-s)),(0,.22,0),mt);face((f+n*av-n*.004,y-.62,s if n>0 else t),(0,0,(t-s) if n>0 else (s-t)),(0,.22,0),mt)
    else:face((s if n>0 else t,y-.4,f+n*av),((t-s)*n,0,0),(0,.4,-n*av),mt);face((s if n>0 else t,y-.012,f),((t-s)*n,0,0),(0,-.4,n*av),mt);face((s if n>0 else t,y-.62,f+n*av),((t-s)*n,0,0),(0,.22,0),mt);face((t if n>0 else s,y-.62,f+n*av-n*.004),(-(t-s)*n,0,0),(0,.22,0),mt)
toldo('z',8,-1,3.5,6.9,4.98,1.5,'lona');toldo('x',15,1,-12.3,-8.7,2.72,1.5,'lona2');toldo('x',15,1,2.9,5.7,2.38,1.2,'lona');toldo('z',-8,1,26.8,30,2.42,1.4,'lona2')
def puxado(x0,x1,z0,z1,y,H,mt,ex):                                              # comodo atravessado por cima do beco, com vigas
    caixa(x0,x1,y,y+H,z0,z1,mt,'LO' if ex=='z' else 'NS',t='concreto',d=13);caixa(x0,x1,y-.14,y,z0-.04,z0+.12,'concreto',d=8) if ex=='z' else caixa(x0-.04,x0+.12,y-.14,y,z0,z1,'concreto',d=8)
    if ex=='z':
        for f,n in((z1,1),(z0,-1)):caixa(x0,x1,y+H-.16,y+H,*sorted((f,f+n*.05)),'concreto','',d=5);fechada('x',f,n,(x0+x1)/2,min(1.1,x1-x0-.6),y+.95,y+1.95,'j')
        TOPO.append((x0,x1,z0,z1,y+H,'p'))
    else:
        for f,n in((x1,1),(x0,-1)):caixa(*sorted((f,f+n*.05)),y+H-.16,y+H,z0,z1,'concreto','',d=5);fechada('z',f,n,(z0+z1)/2,min(1.1,z1-z0-.6),y+.95,y+1.95,'j')
puxado(-8,-6.2,10.9,13.4,5.0,2.6,'tijolo','z');puxado(-20,-17.8,8.8,11.4,4.0,2.6,'azul','z');puxado(8,9.8,11.4,13.8,4.7,2.6,'verde','z');puxado(6.2,8,-2.6,-.2,7.5,2.6,'tijolo','z');puxado(-14.8,-13,9.,11.6,4.0,2.6,'reboco','z');puxado(11.2,13.4,8,9.8,5.3,2.6,'tijolo','x')
# ---- quiosque de acai no meio do largo: corta a linha de tiro da escadaria
caixa(-2.2,.4,2.4,4.55,4.9,6.5,'branco','BC',t='madeira');caixa(-2.4,.6,4.55,4.68,4.7,6.7,'zinco','',d=8);placa('x',6.5,1,-.9,2.75,2.1,(512,608,256,160),.012);placa('x',4.9,-1,-.9,2.75,2.1,(512,608,256,160),.012);caixa(.4,.72,3.4,3.46,5.05,6.35,'granito','O',d=14)
def mureta(x0,x1,z0,z1,H=1.05,mt='tijolo'):y=min(chao(x,z) for x in(x0,x1) for z in(z0,z1));yt=max(chao(x,z) for x in(x0,x1) for z in(z0,z1))+H;caixa(x0,x1,y,yt,z0,z1,mt,'BC',t='concreto',d=15);caixa(x0-.02,x1+.02,yt,yt+.05,z0-.02,z1+.02,'concreto',d=8)
for q in((-6.4,-4.2,7.9,8.06),(-5.6,-5.44,2.2,4.0),(16.7,18.3,11,11.16),(14.5,16.1,.4,.56),(-19.0,-17.8,9.4,9.56),(-4.6,-2.2,24.2,24.36),(2.6,5,23.,23.16),(-7,-4.6,-17.6,-17.44),(4.6,7.,-18.6,-18.44)):mureta(*q)
# arquibancada do campinho e muro com alambrado no fundo
for k in range(3):caixa(-14,-13.3+(-.0)-k*.0+.0,4.8,5.2,-20,-13,'concreto','BO',t='concreto',d=10) if k==0 else None
caixa(-14,14,4.8,6.6,-21.2,-21,'reboco','BN',t='concreto');caixa(-14.05,14.05,6.6,6.66,-21.22,-20.98,'concreto',d=5);ALAMB=[(-14,14,-21.1,6.66,8.6)]
for x0,x1,z0,z1 in((-13.2,13.2,-20.4,-20.34),(-13.2,13.2,-15.6,-15.54),(-.05,.05,-20.4,-15.6)):face((x0,4.806,z1),(x1-x0,0,0),(0,0,z0-z1),'branco',6)   # cal do campo
for z in np.arange(-19,20,3.):face((z-.6,.006,18.06),(1.3,0,0),(0,0,-.12),'branco',7)
for x in np.arange(-1.9,1.9,.75):face((x,.006,17.2+3.4),(.42,0,0),(0,0,-2.2),'branco',7)
# ---- barracas na rua
def barraca(x,z,mt,w=2.4,p=1.5):
    y=chao(x,z)
    for a in(-w/2,w/2-.05):
        for b in(-p/2,p/2-.05):caixa(x+a,x+a+.05,y,y+2.25,z+b,z+b+.05,'madeira','B',d=5)
    caixa(x-w/2,x+w/2,y+.78,y+.83,z-p/2+.1,z+p/2-.1,'madeira','',d=14);caixa(x-w/2+.04,x+w/2-.04,y+.2,y+.78,z-p/2+.12,z+p/2-.12,mt,'BC',d=9);col(x-w/2,x+w/2,y,y+.84,z-p/2+.1,z+p/2-.1,'madeira')
    for s in(1,-1):toldo('x',z,s,x-w/2-.15,x+w/2+.15,y+2.62,p/2+.25,mt)
FEIRA=[(-8.6,18.4,'lona'),(6.4,18.2,'lona2'),(10.4,-16.4,'lona2')]
for q in FEIRA:barraca(*q)
# ---- bar e casas por dentro
caixa(12.1,12.7,2.4,3.42,2.3,4.9,'azulejo','BC',t='concreto');caixa(12.03,12.78,3.42,3.47,2.2,4.95,'granito',d=22);[caixa(14.05,14.34,q,q+.04,2.4,4.7,'madeira','L',d=14) for q in(3.6,4.05,4.5)]
caixa(-13.6,-13.0,2.4,3.26,-.4,1.2,'branco','BO',t='madeira');caixa(-13.62,-12.95,3.26,3.3,-.42,1.25,'granito','O',d=22)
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
LUZES=[(0,7.55,-9),(-10.9,5.1,2.6),(10.2,5.2,3.4),(10.2,5.2,6.4),(-18.9,3.78,10.1),(-13.9,3.78,10.3),(-7.1,4.78,12.2),(8.9,4.48,12.6),(7.1,7.28,-1.4),(12.3,5.08,8.9)]
CLARA=[]
RONDA=[(0,27),(-5,23),(5.5,26),(-12,18),(-18.8,17),(12,18.6),(17,19),(-3,17),(3,17),(-18.9,10.5),(-18.6,6.8),(-14.9,6.8),(-13.9,11),(-9,6.8),(-14.9,2.2),(-10.5,2.2),(-9.2,3.2),(-7.1,12.6),(-6,5),(-4.5,9.2),(-3,2.2),(1.6,8.8),(4.2,1.9),(6.9,5.6),(4.2,9.1),(5,11.2),(3.2,13.8),(7.2,13.8),(8.9,12.4),(11.6,8.9),(10.2,5.4),(13.4,6.6),(16.4,6),(15.4,12.5),(17.2,2),(7.1,-1.4),(17,-4.8),(11,-5),(4.4,-4.8),(-1,-5),(-5.5,-2),(-7.2,-.2),(-6.4,-4.8),(-10.8,-5.4),(-15,-5.4),(-10.9,-9),(-1.6,-9),(1.6,-9),(10.8,-9),(1.5,-12),(-5.6,-12),(8.8,-12),(-2.1,-14),(6.3,-14),(-11.5,-13),(13,-13),(-10,-18),(8.,-17),(0,-17.5)]
BASES=[(0,28.4),(0,-18.8)]
# uma lista de pontos por caminho, da base de baixo ate a de cima
ROTAS={'viela':[(-5,23),(-12,18.4),(-18.9,16),(-18.9,10.4),(-18.6,6.8),(-14.9,6.8),(-14.9,2.2),(-14.9,-5.4),(-10.9,-9),(-11.5,-13)],'beco':[(-5,23),(-11.5,17.6),(-13.9,14),(-13.9,9),(-9,6.8),(-10.4,2.25),(-14.9,2.2),(-14.9,-5.4),(-6.4,-4.8),(-1.6,-9),(-5.6,-12)],'escadao':[(3,21.6),(0,16.4),(0,11.5),(-3.4,7),(-2.4,2.6),(-1,-1.5),(-1,-5),(-1.6,-9),(1.5,-12),(-2.1,-14)],'fundos':[(-3,17),(-7.1,14),(-7.1,9.4),(1.6,8.8),(6.9,8.8),(6.9,2),(7.1,-1.4),(10.6,-5),(10.8,-9),(8.8,-12),(6.3,-14)],'ladeira':[(6.5,22),(12,18.8),(17,18.8),(16,12.6),(16.4,6),(17,1),(17,-4.8),(10.8,-5),(10.8,-9),(13,-13)],'bar':[(3,21.6),(8.9,16),(8.9,9),(6.9,5.4),(10.2,5.4),(13.4,5.8),(16.4,5.7),(17,1),(10.8,-5),(10.8,-9),(13,-13)]}
