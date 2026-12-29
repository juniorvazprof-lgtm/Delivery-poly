# Alto do Sol: casas, fachadas e objetos em volta do traco exato da planta. Roda fora do Blender e grava out/planta.pkl.
import pickle,numpy as np
from math import atan2,degrees
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union
from shapely import contains_xy,STRtree,constrained_delaunay_triangles
from scipy.ndimage import distance_transform_edt as edt
import traco as tr
from traco import CHAO,PLANO,CORPO,SALAS,ESC,VIAS,ALT as AV,NOMES
RS=np.random.RandomState(11);R2=np.random.RandomState(23);A=lambda *a:np.array(a,float);PE=2.75
TILE={'asfalto':4.,'calcada':2.4,'cimento':3.2,'piso':1.6,'xadrez':1.6,'azulejo':1.3,'tijolo':2.4,'reboco':2.6,'concreto':3.4,'azul':2.8,'celeste':2.8,'rosa':2.8,'verde':2.8,'amarelo':2.8,'laranja':2.8,'vermelho':2.6,'terra':2.6,'branco':2.6,'pedra':2.2,'mosaico':2.,'quadra':3.2,'aco':1.8,'ferrugem':1.8,'zinco':2.4,'telha':2.,'madeira':1.1,'metal':1.,'lona':2.,'lona2':2.,'granito':1.2,'grama':3.2,'placas':1.,'placas2':1.,'caixilho':2.}
DENS={'cimento':15,'calcada':14,'asfalto':12,'mosaico':16,'quadra':12,'xadrez':16,'concreto':9,'aco':14,'ferrugem':12,'zinco':8,'telha':5,'placas':16,'placas2':16,'caixilho':12,'metal':12,'lona':9,'lona2':9,'grama':2}
FACES=[];COL=[];PAREDES=[];GRADE=[];TOPO=[];FIOS=[];CANOS=[];PANOS=[];ROLOS=[];ANTENAS=[];POSTES=[];P=[];LUZES=[];CORR=[];BARR=[]
def poli(p,U,V,n,mt,d=None,uv=None):FACES.append((np.array(p,float),A(*U),A(*V),A(*n),mt,d or DENS.get(mt,13),uv))
def quad(o,u,v,mt,d=None,uv=None):
    o,u,v=map(lambda q:np.array(q,float),(o,u,v));a,b=np.linalg.norm(u),np.linalg.norm(v)
    if a<.003 or b<.003:return
    poli([o,o+u,o+u+v,o+v],u/a,v/b,np.cross(u,v)/(a*b),mt,d,uv)
class Q:                                                                        # parede: s ao longo, y para cima, w para fora
    def __init__(s,a,b,w=0):s.o=np.array(a,float);e=np.array(b,float)-s.o;s.L=np.hypot(*e);s.t=e/s.L;s.n=np.array([-s.t[1],s.t[0]]);s.o=s.o+s.n*w
    def p(s,q,y,w=0):v=s.o+s.t*q+s.n*w;return A(v[0],y,v[1])
    def fora(s,w):r=Q.__new__(Q);r.o=s.o+s.n*w;r.t=s.t;r.n=s.n;r.L=s.L;return r
    def plana(s,w,a,b,y0,y1,mt,d=None,uv=None):quad(s.p(a,y0,w),s.p(b,y0,w)-s.p(a,y0,w),(0,y1-y0,0),mt,d,uv)
    def cx(s,a,b,y0,y1,w0,w1,mt,sem='',d=None):
        if w1-w0<.04:sem+='DE'                                                   # bordas de menos de 4 cm nao aparecem
        if y1-y0<.045:sem+='B'
                                        # F frente T tras D direita E esquerda C cima B baixo
        S=A(s.t[0],0,s.t[1])*(b-a);N=A(s.n[0],0,s.n[1])*(w1-w0);U=A(0,y1-y0,0)
        if 'F' not in sem:quad(s.p(a,y0,w1),S,U,mt,d)
        if 'T' not in sem:quad(s.p(b,y0,w0),-S,U,mt,d)
        if 'D' not in sem:quad(s.p(b,y0,w1),-N,U,mt,d)
        if 'E' not in sem:quad(s.p(a,y0,w0),N,U,mt,d)
        if 'C' not in sem:quad(s.p(a,y1,w1),S,-N,mt,d)
        if 'B' not in sem:quad(s.p(a,y0,w0),S,N,mt,d)
    def placa(s,c,y,w,px,at='placas',esp=.03):
        x,y0,W,H=px;a=w*H/W;s.plana(esp,c-w/2,c+w/2,y,y+a,at,None,(x/1024,1-(y0+H)/1024,(x+W)/1024,1-y0/1024))
        if esp>.02:s.cx(c-w/2,c+w/2,y,y+a,0,esp-.002,'metal','FT',5)
def caixa(x0,x1,y0,y1,z0,z1,mt,sem='',t=None,d=None):
    Q((x0,z0),(x1,z0)).cx(0,x1-x0,y0,y1,0,z1-z0,mt,sem,d)
    if t:COL.append(([x0,y0,z0],[x1,y1,z1],t))
def aneis(g):                                                                    # poligonos sem furo
    for q in getattr(g,'geoms',[g]):
        if q.geom_type=='Polygon' and q.area>.004:
            if q.interiors:yield from aneis(q.difference(LineString([(q.interiors[0].centroid.x,-200),(q.interiors[0].centroid.x,200)]).buffer(1e-5)))
            else:yield q
def tampa(g,h,mt,d=None,f=None):                                                 # poligono deitado; h numero ou funcao(x,z)
    for q in aneis(g):
        c=np.array(q.exterior.coords)[:-1]
        if q.exterior.is_ccw:c=c[::-1]                                           # visto de cima: x para a direita, z para baixo
        y=[h(*k) for k in c] if callable(h) else [h]*len(c);p=np.c_[c[:,0],y,c[:,1]]
        n=A(0,1,0)
        if callable(h):
            a,b,k=[h(*v)-h(0,0) for v in((1,0),(0,1),(0,0))];n=A(-a,1,-b);n/=np.linalg.norm(n)
        U=A(1,0,0)-n*n[0];U/=np.linalg.norm(U);poli(p,U,np.cross(n,U),n,mt,d)
# ---- piso
def tipo_piso(x,z,v=None):
    for k,m in(('quadra','quadra'),('laje','cimento'),('bar','xadrez'),('defesa','calcada'),('ataque','calcada')):
        q=SALAS[k]
        if q[0]-.01<=x<=q[2]+.01 and q[1]-.01<=z<=q[3]+.01:return m
    if v is None:m=min((LineString(p).distance(Point(x,z)),i) for i,(w,p) in enumerate(VIAS));v=m[1]
    return {'ladeira':'calcada','quadra':'calcada','oficina':'mosaico','atalho':'mosaico','saida':'mosaico','defesaBar':'mosaico','travessaA':'calcada','travessaB':'calcada'}.get(NOMES[v],'cimento')
for g,h in PLANO:c=g.representative_point();tampa(g,h,tipo_piso(c.x,c.y))
for g,o,d,L,h0,h1,lance,v,w in CORPO:
    mt=tipo_piso(0,99,v);f=lambda x,z:h0+(h1-h0)*((x-o[0])*d[0]+(z-o[1])*d[1])/L
    if not lance and NOMES[v] not in('acesso','saida'):tampa(g,f if abs(h1-h0)>.01 else h0,mt);continue
    n=max(1,round(abs(h1-h0)/(.1875 if lance else .13)));r=(h1-h0)/n;e=np.array([-d[1],d[0]])*w/2;mt='cimento' if lance else mt
    for k in range(n):
        a,b=o+d*L*k/n,o+d*L*(k+1)/n;y=h0+r*(k+1 if r>0 else k);tampa(Polygon([a-e,b-e,b+e,a+e]),y,mt,16)
        F=Q(a-e,a+e) if r>0 else Q(b+e,b-e);F.plana(0,0,w,min(y,y-abs(r)),y,mt,16)
        F.plana(.003,.02,w-.02,y-.035,y-.005,'branco',10) if lance and k%1==0 and RS.rand()<.35 else None
# ---- alturas em grade (0,25 m), para as casas, os objetos e o jogo
c_=.25;EIXO=np.arange(-50+c_/2,50,c_);GX,GZ=np.meshgrid(EIXO,EIXO);GH=np.full(GX.shape,np.nan)
for g,h in PLANO:GH[contains_xy(g.buffer(.01),GX,GZ)]=h
for g,o,d,L,h0,h1,*_ in CORPO:m=contains_xy(g.buffer(.01),GX,GZ);GH[m]=h0+(h1-h0)*np.clip(((GX[m]-o[0])*d[0]+(GZ[m]-o[1])*d[1])/L,0,1)
vz=np.isnan(GH);D_,ix=edt(vz,return_indices=True);GH=GH[ix[0],ix[1]];GD=D_*c_
def alt(x,z):i=lambda q:int(np.clip((q+50)/c_,0,len(EIXO)-1));return float(GH[i(z),i(x)])
def ter(x,z):                                                                    # terreno das casas: altura do piso mais perto, alisada; fora do mapa segue a encosta
    cx,cz=np.clip(x,-49,49),np.clip(z,-49,49);k=np.hypot(GX[::8,::8]-cx,GZ[::8,::8]-cz)+GD[::8,::8]*.5+.8;w=k**-3.;h=(w*GH[::8,::8]).sum()/w.sum()
    return h+max(0,-48-z)*.42+max(0,abs(x)-49)*np.clip((20-z)/40,0,1)*.32-max(0,z-49)*.12
# ---- lotes: malha torta de casas, menos o piso
lotes=[];N=20;S_=5.6;nos={(i,j):np.array([(i-N/2)*S_+(j%2)*1.4,(j-N/2)*S_])+RS.uniform(-1.05,1.05,2) for i in range(-4,N+5) for j in range(-4,N+5)};LONGE=box(-56,-56,56,56)
for i in range(-4,N+4):
    for j in range(-4,N+4):
        q=Polygon([nos[i,j],nos[i+1,j],nos[i+1,j+1],nos[i,j+1]])
        if q.intersects(CHAO):q=q.difference(CHAO.buffer(1e-6,join_style='mitre'))
        lotes+=[k for k in getattr(q,'geoms',[q]) if k.area>1e-3]
while 1:                                                                         # retalho pequeno se junta ao vizinho
    k=[(q.area,i) for i,q in enumerate(lotes) if q.area<7 or q.buffer(-.45).is_empty]
    ok=False
    for _,i in sorted(k):
        q=lotes[i];b=q.buffer(.02);v=sorted(((b.intersection(o).area,j) for j,o in enumerate(lotes) if j!=i and o.intersects(b)),reverse=True)
        for a,j in v[:3]:
            u=unary_union([q.buffer(.0005,join_style='mitre'),lotes[j].buffer(.0005,join_style='mitre')]).buffer(-.0005,join_style='mitre')
            if a>.008 and u.geom_type=='Polygon' and not u.interiors and u.area<75:lotes[j]=u;del lotes[i];ok=True;break
        if ok:break
    if not ok:break
lotes=[Polygon(q.exterior).simplify(.01) for q in lotes];LAJE=box(*SALAS['laje']);print('casas',len(lotes))
VIAG=[LineString(p).buffer(w/2+.3,cap_style='flat') for w,p in VIAS]
class Casa:pass
CASAS=[]
for q in lotes:
    c=Casa();c.g=q;c.c=q.centroid;c.toca=q.distance(CHAO)<.05;c.longe=not q.intersects(LONGE);I=q.buffer(.12).intersection(CHAO) if c.toca else None
    m=contains_xy(q.buffer(.35),GX,GZ)&~vz if c.toca else None;hs=GH[m] if c.toca and m.any() else np.array([ter(c.c.x,c.c.y)]);c.lo,c.hi=float(hs.min()),float(hs.max())
    laje=q.distance(LAJE)<.05;c.so=False
    if laje:
        fora=contains_xy(q.buffer(.35),GX,GZ)&~vz&~contains_xy(LAJE.buffer(.1),GX,GZ);hs=GH[fora];c.so=not(len(hs) and hs.max()>7);c.lo=float(hs.min()) if len(hs) else 5.
    c.na=int(RS.choice([1,2,2,2,3]));c.y0=c.lo
    while c.y0+PE*c.na<c.hi+2.35:c.na+=1
    if c.so:c.na=max(1,int(np.ceil((8.95-c.y0)/PE)));c.y0=9-RS.uniform(.15,.9)-PE*c.na
    elif q.distance(LAJE)<17 and not c.toca and c.c.x>27:t=9+RS.uniform(-2.4,.4)-.12*max(0,q.distance(LAJE)-3);c.na=1;c.y0=t-PE
    elif c.longe:c.na=int(RS.choice([1,2,2,3]))
    c.top=c.y0+PE*c.na;c.via=-1;CASAS.append(c)
    if c.toca:a=[(I.intersection(v).area,i) for i,v in enumerate(VIAG)];c.via=max(a)[1] if max(a)[0]>0 else -1
    c.sala=next((k for k,s in SALAS.items() if q.distance(box(*s))<.05),None)
arv=STRtree([c.g for c in CASAS])
def topo(x,z):                                                                   # o que existe do lado de fora: (altura, e' piso?)
    if CHAO.contains(Point(x,z)):return alt(x,z),1
    r=arv.query(Point(x,z),predicate='within');return (max(CASAS[k].top for k in r),0) if len(r) else (-9.,0)
# ---- cores: cada via tem a sua, para o jogador saber onde esta (notas das referencias)
T_,B_='reboco','tijolo';COR={'defesaA':['branco','verde',B_,'amarelo',T_],'defesaB':['rosa',B_,T_,'celeste','amarelo'],'defesaBar':[T_,'verde',B_,'azul','branco'],'meio':['amarelo',B_,'laranja',T_,'azul'],'ladeira':[B_,T_,'branco',B_,'amarelo'],'quadra':[T_,B_,'branco','rosa',B_],'escadao':['pedra','verde'],'escadaoB':['pedra','verde'],'oficina':['terra',T_,'terra',B_],'varal':['laranja',B_,'terra','amarelo'],'conector':['azul',B_,T_],'acesso':['celeste',T_,B_],'atalho':['celeste'],'saida':['celeste',T_],'travessaA':['verde','branco',B_],'travessaB':['celeste','rosa',T_]}
for c in CASAS:
    v=NOMES[c.via] if c.via>=0 else None;p=COR.get(v,[B_]*6+[T_,T_,'azul','rosa','verde','amarelo','laranja','branco'])
    if v in('escadao','escadaoB'):                                               # muro de pedra de um lado, casa verde do outro
        l=LineString(VIAS[c.via][1]);s=l.project(c.c);a,b=l.interpolate(max(0,s-.5)),l.interpolate(s+.5);lado=(b.x-a.x)*(c.c.y-a.y)-(b.y-a.y)*(c.c.x-a.x);p=['pedra'] if lado<0 else ['verde','verde',B_]
    c.mt=[]
    for k in range(c.na):
        m=p[RS.randint(len(p))] if k==0 or RS.rand()<.6 else c.mt[-1]
        if k and m in('pedra',):m=RS.choice([B_,B_,T_,'branco'])
        if k==c.na-1 and k>0 and RS.rand()<.45:m=B_
        c.mt.append(str(m))
    if c.sala=='bar':c.mt[0]='azul'
    if c.sala=='quadra' and c.c.x<-29:c.mt=['vermelho']*min(2,c.na)+c.mt[2:]     # a fachada vermelha chama para a quadra quem vem da oficina
    if c.sala=='quadra' and c.c.x>-29 and c.mt[0]==B_:c.mt[0]='branco'
    c.tp='longe' if c.longe else str(RS.choice(['l','l','c','t','t','z']));c.tp='z' if c.so and RS.rand()<.75 else c.tp
# ---- marcos: placas, murais e portas de aco em pontos escolhidos (x, z perto da parede)
MARCOS=[(-25.7,-12.5,'mural',5.),(-16.2,-12.5,'mural2',4.2),(-13,-10.4,'quadraA',2.6),(-2.4,-6,'bar',3.),(5,.75,'sol',1.15),(-5,1.05,'azulejo',1.6),(-10,0,'oficina',2.4),(-12,-1.3,'aco',1.8),(-26,7.4,'setaA',1.),(27.5,-8,'lajeB',2.2),(21.6,7,'setaB',1.1),(8,-12,'varal',1.),(7.6,30.6,'escadao',.95),(-19.4,28.4,'mercado',3.2),(-15,25,'salao',2.6),(1,35.5,'mural',6.),(-4.8,35.5,'moto',2.4),(6.5,34.5,'aco',1.8),(0,-38,'mural2',4.),(-4.4,-38,'gelo',1.6),(4.4,-38,'lan',1.8),(13,19,'acai',1.6),(9.6,33.4,'paz',.8),(-5,14.85,'paz',.8),(-1.6,14,'setaBar',1.2),(-22.5,11.1,'setaA',1.),(19.6,20.4,'ferrugem',2.4),(17.6,-20.6,'aco',2.2),(-17.6,-23.4,'aco2',2.2),(-4.2,-23,'aco',1.6),(9.6,-13.5,'setaB',1.)]
def dec(F,c,l,tipo,y):
    d=lambda *q,**k:F.placa(c,*q,**k)
    if tipo=='mural':d(y+.5,l,(0,0,1024,384),esp=.012)
    elif tipo=='mural2':d(y+.4,l,(0,384,512,320),esp=.012)
    elif tipo in('aco','aco2','ferrugem','moto','mercado','oficina','salao','lan','gelo','acai'):
        fechada(F,c,l-.2,y,y+2.35,'ferrugem' if tipo in('ferrugem','oficina') else 'aco');px={'moto':(512,512,512,96),'mercado':(0,800,384,96),'oficina':(384,864,640,72),'salao':(384,768,384,96),'lan':(0,704,384,96),'gelo':(768,608,256,96),'acai':(512,608,256,160)}.get(tipo)
        if px:d(y+2.42,min(l,l*1.0),px,esp=.03)
    elif tipo=='bar':d(y+2.5,l,(512,384,512,128),esp=.03);fechada(F,c+.7,1.4,y,y+2.3,'aco');fechada(F,c-.8,1.1,y+.95,y+1.95,'j')
    elif tipo=='sol':                                                            # vao de porta com mosaico em volta: marca a esquina do bar sem letreiro
        d(y+.0,l,(0,0,512,1024),'placas2',.012)
    elif tipo=='azulejo':F.plana(.012,c-l/2,c+l/2,y,y+1.3,'azulejo')
    elif tipo=='paz':d(y+2.3,l,(768,704,256,64),esp=.02)
    else:d(y+(1.25 if tipo not in('quadraA','lajeB') else 1.3),l,{'quadraA':(512,0,512,256),'lajeB':(512,256,512,256),'setaA':(512,512,256,128),'setaB':(768,512,256,128),'setaBar':(512,640,256,128),'varal':(768,640,256,128),'escadao':(768,768,256,96)}[tipo],'placas' if tipo=='escadao' else 'placas2',.012)
def fechada(F,c,l,y0,y1,tp,raso=0):                                              # porta ou janela que nao abre
    a,b=c-l/2,c+l/2;g=F.cx;e=.35 if raso else 1
    if tp in('aco','ferrugem'):F.plana(.02,a,b,y0,y1,tp,14);g(a-.07,a,y0,y1+.1,0,.05*e,'metal','TB',8);g(b,b+.07,y0,y1+.1,0,.05*e,'metal','TB',8);g(a-.07,b+.07,y1,y1+.32,0,.24*e,tp,'T',10)
    elif tp=='porta':
        m='metal' if RS.rand()<.45 else 'madeira';F.plana(.02,a,b,y0,y1,m,18);[g(p,q,y0,y1+.06,0,.045,'caixilho','TB',8) for p,q in((a-.06,a),(b,b+.06))];g(a,b,y1,y1+.06,0,.045,'caixilho','T',8)
        for p,q in((y0+.15,y0+.85),(y0+1.05,y1-.15)):g(a+.1,b-.1,p,q,.02,.035,m,'T',9)
    elif tp=='v':                                                                # veneziana de madeira azul
        F.plana(.025,a,b,y0,y1,'lona2',12);n=5
        for k in range(n):g(a+.05,b-.05,y0+.06+k*(y1-y0)/n,y0+.06+(k+.55)*(y1-y0)/n,.025,.05,'lona2','TDEB',6)
        [g(p,q,y0-.04,y1+.04,0,.05,'caixilho','T',8) for p,q in((a-.05,a),(b,b+.05),(c-.02,c+.02))]
    else:
        F.plana(.012,a,b,y0,y1,'metal',10);t=.04;[F.plana(.03,p,p+t,y0+t,y1-t,'caixilho',8) for p in(a,c-t/2,b-t)];[F.plana(.03,a,b,p,p+t,'caixilho',8) for p in(y0,y1-t)];g(a-.05,b+.05,y0-.05,y0,0,.09*e,'concreto','T',8)
        if RS.rand()<.4 and not raso:GRADE.append((F.p(a-.03,0,.09),F.p(b+.03,0,.09),y0-.02,y1+.02))
        elif RS.rand()<.2 and l>.9 and not raso:PANOS.append((F.p(a+.1,y0+.1,.12),F.p(b-.1,y0+.1,.12),2))
# ---- fachadas
def largura(F,s):                                                                # distancia ate a parede da frente
    a=F.p(s,0,.05);b=F.p(s,0,16);l=LineString([(a[0],a[2]),(b[0],b[2])]).intersection(CHAO.exterior if 0 else CHAO.boundary);return 16. if l.is_empty else Point(a[0],a[2]).distance(l)
PORTAS=0
def fachadas(c):
    global PORTAS
    p=np.array(c.g.exterior.coords)[:-1]
    if not c.g.exterior.is_ccw:p=p[::-1]                                         # horario visto de cima -> n para fora
    p=p[::-1]
    for i in range(len(p)):
        a,b=p[i],p[(i+1)%len(p)]
        if np.hypot(*(b-a))<.03:continue
        F=Q(a,b);n_=max(1,int(F.L/.4));am=(np.arange(n_)+.5)*F.L/n_;al=[topo(*F.p(s,0,.16)[[0,2]]) for s in am];ps=[w for _,w in al];piso=sum(ps)>len(ps)*.5
        if piso:
            hp=[h for h,w in al if w];PAREDES.append((*a,*b,round(min(hp)-.5,2),round(c.top+(.0),2),'concreto' if c.mt[0]!='tijolo' else 'tijolo'))
        W=min(largura(F,F.L*q) for q in(.25,.5,.75)) if piso else 9;raso=W<1.6;ma=[(q,l,t) for q,l,t in((lambda s:(s,l,t))(float((np.array([x,z])-a)@F.t)) for x,z,t,l in MARCOS if piso and Point(x,z).distance(LineString([a,b]))<.35) if l/2<=q+.6 and q<=F.L-l/2+.6]
        av=0
        for k in range(c.na):
            yb=c.y0+PE*k;yt=yb+PE;mt=c.mt[k];ult=k==c.na-1;vis=[s for s,(h,_) in zip(am,al) if h<yt-.05]
            if not vis:continue
            lo=min(h for h,_ in al)-.05;lo=max(lo,yb) if k else lo;s0=0 if vis[0]==am[0] else vis[0]-F.L/n_/2;s1=F.L if vis[-1]==am[-1] else vis[-1]+F.L/n_/2
            perto=any(w and h>yb-3.4 for h,w in al);d=DENS.get(mt,13)*(1 if perto else .12 if c.longe else .32);larga=s1-s0
            # andar de cima avanca sobre o beco, como nas fotos
            if k and piso and W>2 and not av and F.L>2 and max(h for h,_ in al)+2.4<yb and RS.rand()<.45:av=RS.uniform(.18,.38);F.cx(0,F.L,yb-.14,yb,0,av+.04,'concreto','T',7)
            G=F.fora(av) if av and k else F;G.plana(0,s0,s1,lo,yt,mt,d)
            if av and k:[quad(F.p(q,yb,av if r else 0),(F.p(q,0,0)-F.p(q,0,av))*(1 if r else -1),(0,PE,0),mt,8) for q,r in((F.L,1),(0,0))]
            if c.toca:G.cx(s0,s1,yt-.17,yt,0,.05 if not raso else .025,'concreto','T',5)
            if mt=='tijolo' and larga>1 and c.toca:
                for q in[s0]+([(s0+s1)/2-.1] if larga>4.5 else [])+[s1-.2]:G.cx(q,q+.2,max(lo,yb),yt-.17,0,.03,'concreto','TCB',5)
            if perto and k==0 and mt not in('pedra','tijolo') and RS.rand()<.6 and piso:       # barrado de outra cor ate 1 m
                h=max(h for h,_ in al)
                if h-min(x for x,_ in al)<.12:G.plana(.006,s0,s1,lo,h+.95,'concreto' if RS.rand()<.5 else 'celeste' if mt=='azul' else 'terra',d)
            nb=max(1,int(larga/1.9));lg=larga/nb
            for j in range(nb):
                q=s0+lg*(j+.5);tt=[al[int(np.clip((q+o)/F.L*n_,0,n_-1))] for o in(-.45,0,.45)];h=max(x for x,_ in tt);w_=all(x for _,x in tt);lp=min(1.25,lg-.45);dif=h-min(x for x,_ in tt)
                if lp<.55 or any(abs(q-m)<l/2+lp/2+.1 for m,l,t in ma) and k<=1 or mt=='pedra':continue
                r=RS.rand()
                if c.longe:
                    if r<.7:G.plana(.02,q-lp/2,q+lp/2,yb+1,yb+2,'metal',2)
                elif w_ and abs(h-yb)<1.0 and h+2.1<yt+.6:
                    if dif<.16 and r<.36:
                        fechada(G,q,.82,h,h+2.05,'porta',raso);PORTAS+=1
                        if dif>.02:G.cx(q-.5,q+.5,h-dif-.05,h+.01,0,.05,'concreto','TB',8)
                    elif dif<.16 and r<.45 and lg>1.8 and h+2.4<yt-.1:fechada(G,q,min(2.,lg-.3),h,h+2.2,'aco' if RS.rand()<.5 else 'ferrugem',raso)
                    elif r<.82 and h+2.15<yt-.1:fechada(G,q,lp,h+1.1,h+2.1,'v' if RS.rand()<.3 else 'j',raso)
                elif h<yb+.2 and r<.78:fechada(G,q,lp,yb+1.0,yb+2.0,'v' if RS.rand()<.22 else 'j',raso and yb<max(x for x,_ in al)+2)
            if k<2:
                for q,l,t in ma:
                    if k==0:h=max(x for (x,w),s in zip(al,am) if w and abs(s-q)<l/2+.3) if any(w and abs(s-q)<l/2+.3 for (x,w),s in zip(al,am)) else lo;dec(F,float(np.clip(q,l/2+.02,max(l/2+.02,F.L-l/2-.02))),min(l,F.L-.04),t,h)
        # canos, caixas de luz, ar-condicionado, toldos de zinco
        if piso and not c.so:
            hm=max(h for h,_ in al)
            for _ in range(int(F.L/2.2)+(RS.rand()<.5)):
                q=RS.uniform(.1,F.L-.1);CANOS.append((F.p(q,alt(*F.p(q,0,.2)[[0,2]])+.05,.05),F.p(q,c.top-.1,.05),RS.choice([.028,.045]),int(RS.randint(3))))
            if RS.rand()<.5 and F.L>1.5:q=hm+RS.uniform(2.35,2.7);CANOS.append((F.p(.1,q,.04),F.p(F.L-.1,q+.03,.04),.02,int(RS.randint(3))))
            if F.L>1.6 and RS.rand()<.55 and c.top>hm+4.2:q=RS.uniform(.6,F.L-.6);n=F.n;v=F.p(q,0,.0+av);P.append(('exterior_aircon_unit',v[0],v[2],degrees(atan2(n[0],n[1])),hm+RS.uniform(3.1,3.7),.85,None))
            if W>1.9 and F.L>1.8 and RS.rand()<.28 and not av and not any(1 for m in ma):q=RS.uniform(.9,F.L-.9);l=min(1.5,F.L-.4);y=hm+2.45;quad(F.p(q-l/2,y,.62),F.p(q+l/2,y,.62)-F.p(q-l/2,y,.62),F.p(q,y+.22,0)-F.p(q,y,.62),'zinco',12);quad(F.p(q-l/2,y+.215,0),F.p(q+l/2,0,0)-F.p(q-l/2,0,0),F.p(q,y,.62)-F.p(q,y+.225,0),'zinco',12)
def telhado(c):
    yt=c.top;g=c.g
    if c.longe or c.tp in('t','z'):
        a=RS.uniform(0,6.28);d=np.array([np.cos(a),np.sin(a)])*(.10 if c.tp!='t' else .16);p=np.array(g.exterior.coords);m=min(p@d);h=lambda x,z:yt+.03+x*d[0]+z*d[1]-m
        mt='telha' if c.tp=='t' else 'zinco';dn=(1 if c.longe else 5)*(2 if c.so else 1);tampa(g.buffer(.16,join_style='mitre') if not c.longe else g,h,mt,dn)
        if not c.longe:
            q=p[:-1] if g.exterior.is_ccw else p[:-1][::-1];q=q[::-1]
            for a_,b_ in zip(q,np.roll(q,-1,0)):
                F=Q(a_,b_)
                if F.L<.05:continue
                y0,y1=h(*a_),h(*b_);k=F.p(0,yt,.0);poli([k,F.p(F.L,yt),F.p(F.L,y1),F.p(0,y0)],(F.t[0],0,F.t[1]),(0,1,0),(F.n[0],0,F.n[1]),c.mt[-1],4)
        if c.longe and RS.rand()<.3:TOPO.append((*np.array(g.centroid.coords[0]),yt+.4,.7,'c'))
        return
    tampa(g,yt,'concreto',5);H=RS.choice([.5,.8,1.05]);m2='tijolo' if RS.rand()<.75 else 'reboco';d=g.buffer(-.13,join_style='mitre')
    if d.geom_type=='Polygon' and not d.is_empty and not c.so and RS.rand()<.85:
        for a_,b_,s in[(q[k],q[(k+1)%len(q)],s) for r,s in((g,1),(d,-1)) for q in[np.array(r.exterior.coords)[:-1]] for k in range(len(q))]:
            cc=(g if s>0 else d).exterior.is_ccw
            if cc==(s>0):F=Q(b_,a_)
            else:F=Q(a_,b_)
            if F.L>.03:F.plana(0,0,F.L,yt,yt+H,m2,6)
        tampa(g.difference(d),yt+H,'concreto',5);c.mur=H
        for x,z in np.array(d.exterior.coords)[:-1][:5]:
            if RS.rand()<.6:TOPO.append((x,z,yt+H,0,'v'))
    m=g.buffer(-1.1)
    if m.is_empty or d.geom_type!='Polygon':return
    q=m.representative_point();TOPO.append((q.x,q.y,yt,.72 if c.tp=='c' else .6,'c')) if RS.rand()<(.9 if c.tp=='c' else .5) else None;v=np.array(d.exterior.coords[0]);ANTENAS.append((v[0],v[1],yt+RS.uniform(.4,.9)))
    if RS.rand()<.5:
        a,b,*_=[np.array(k) for k in m.minimum_rotated_rectangle.exterior.coords]if m.area>2 and m.geom_type=='Polygon' else [None,None]
        if a is not None and np.hypot(*(b-a))>2.4:TOPO.append((*a,yt,1.9,'m'));TOPO.append((*b,yt,1.9,'m'));PANOS.append((A(a[0],yt+1.85,a[1]),A(b[0],yt+1.85,b[1]),5))
for c in CASAS:fachadas(c);telhado(c)
print('portas',PORTAS,'comprimento de parede',round(sum(np.hypot(q[2]-q[0],q[3]-q[1]) for q in PAREDES)),'de',round(CHAO.length))
exec(open('recheio.py').read())
tri=[]
for p,U,V,n,*_ in FACES:
    if len(p)==3:tri.append([(0,1,2)]);continue
    if len(p)==4:tri.append([(0,1,2),(0,2,3)]);continue
    a=np.c_[p@U,p@V];g=constrained_delaunay_triangles(Polygon(a));r=[]
    for t in g.geoms:
        k=[int(np.argmin(((a-q)**2).sum(1))) for q in np.array(t.exterior.coords)[:3]];e=np.cross(p[k[1]]-p[k[0]],p[k[2]]-p[k[0]])@n
        if abs(e)>1e-9:r.append(tuple(k) if e>0 else tuple(k[::-1]))
    tri.append(r)
# ---- o que nunca se ve de lugar nenhum do piso sai do jogo, mas continua fazendo sombra na hora de calcular a luz
from embreex import rtcore_scene as rs_
from embreex.mesh_construction import TriangleMesh
T_=np.array([FACES[i][0][list(t)] for i,q in enumerate(tri) for t in q],np.float32);dono=np.array([i for i,q in enumerate(tri) for t in q]);cena=rs_.EmbreeScene();TriangleMesh(cena,T_)
k=np.arange(6000)+.5;ph=np.arccos(1-2*k/6000);th=np.pi*(1+5**.5)*k;DR=np.c_[np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)].astype(np.float32);jj,ii=np.nonzero(~vz);w=R2.permutation(len(jj))[:2600];viu=np.zeros(len(FACES),bool)
for q in w:
    a=R2.uniform(0,6.28);d=DR@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]],np.float32);h=cena.run(np.tile(np.array([EIXO[ii[q]],GH[jj[q],ii[q]]+R2.uniform(1,1.75),EIXO[jj[q]]],np.float32),(6000,1)),d);viu[dono[h[h>=0]]]=True
def longe_(p):c=p.mean(0);i=lambda q:int(np.clip((q+50)/c_,0,399));return GD[i(c[2]),i(c[0])]>1.2 or abs(c[0])>50 or abs(c[2])>50
guarda=[i for i in range(len(FACES)) if viu[i] or not longe_(FACES[i][0])];g_=set(guarda);SOMBRA=[FACES[i][0][list(t)] for i in range(len(FACES)) if i not in g_ for t in tri[i]];FACES=[FACES[i] for i in guarda];tri=[tri[i] for i in guarda];print('escondidas',len(SOMBRA),'tri')
print('faces',len(FACES),'tri',sum(map(len,tri)),'area util m2',round(sum(np.ptp(p@U)*np.ptp(p@V)*(d/13)**2 for p,U,V,n,m,d,_ in FACES)),'moveis',len(P),'canos',len(CANOS),'fios',len(FIOS))
def limpa(o):
    if isinstance(o,np.ndarray):return o.tolist()
    if isinstance(o,np.generic):return o.item()
    if isinstance(o,(list,tuple)):return [limpa(q) for q in o]
    if isinstance(o,dict):return {k:limpa(v) for k,v in o.items()}
    return o
pickle.dump(limpa(dict(SOMBRA=SOMBRA,FACES=FACES,TRI=tri,COL=COL,PAREDES=PAREDES,GRADE=GRADE,TOPO=TOPO,FIOS=FIOS,CANOS=CANOS,PANOS=PANOS,ROLOS=ROLOS,ANTENAS=ANTENAS,POSTES=POSTES,P=P,LUZES=LUZES,CORR=CORR,BARR=BARR,TILE=TILE,GH=GH,GD=GD,vz=vz,RONDA=RONDA,ROTAS=ROTAS,BASES=BASES,EXTRA=EXTRA)),open('out/planta.pkl','wb'),protocol=4)
