# Armazem 07 em metros, da planta do projeto v0.2 (72 x 60 m). Planta (X,Y) vira jogo (x=X-36, z=Y-30); o cais fica ao norte (z negativo).
import numpy as np
from math import sin,cos,pi,radians
A=lambda *a:np.array(a,float)
TILE={'piso07':6.,'patio07':6.,'chapa':4.,'faixa':4.,'teto':2.4,'conc':2.6,'muro':3.,'amarelo':1.6,'zebra':1.1,'aco':2.,'tabuas':1.5,'escuro':2.,'porta':2.,'asf':4.}
DENS={'piso07':26,'patio07':17,'chapa':13,'faixa':13,'teto':9,'conc':14,'muro':8,'amarelo':12,'zebra':14,'aco':10,'tabuas':20,'escuro':8,'porta':10,'asf':4}
Q=[];COL=[];TRI=[];UVX={}
def face(p,u,v,mt,d=None,uv=None):
    if uv is not None:UVX[len(Q)]=uv
    Q.append((A(*p),A(*u),A(*v),mt,d or DENS.get(mt,16)))
def col(x0,x1,y0,y1,z0,z1,t):COL.append(([x0,y0,z0],[x1,y1,z1],t))
def caixa(x0,x1,y0,y1,z0,z1,mt,sem='',t=None,d=None,uv=None):
    X,Y,Z=x1-x0,y1-y0,z1-z0
    if 'S' not in sem:face((x0,y0,z1),(X,0,0),(0,Y,0),mt,d,uv)
    if 'N' not in sem:face((x1,y0,z0),(-X,0,0),(0,Y,0),mt,d,uv)
    if 'L' not in sem:face((x1,y0,z1),(0,0,-Z),(0,Y,0),mt,d,uv)
    if 'O' not in sem:face((x0,y0,z0),(0,0,Z),(0,Y,0),mt,d,uv)
    if 'C' not in sem:face((x0,y1,z1),(X,0,0),(0,0,-Z),mt,d,uv)
    if 'B' not in sem:face((x0,y0,z0),(X,0,0),(0,0,Z),mt,d,uv)
    if t:col(x0,x1,y0,y1,z0,z1,t)
ret=lambda a,b,c,d:[(a,c),(b,c),(b,d),(a,d)]
# ---- conteiner com moldura de verdade. porta: lado da porta (N S L O)
HC=2.6
def conteiner(x0,x1,z0,z1,cor,y=0,porta=None,corpo=True,d=17,simples=False):
    mt='cont_'+cor;ex='x' if x1-x0>z1-z0 else 'z';L=max(x1-x0,z1-z0);q=.045;r=L/6.;y0,y1=y,y+HC
    porta=porta or ('L' if ex=='x' else 'S');op={'L':'O','O':'L','N':'S','S':'N'}[porta]
    a0,a1,b0,b1=(x0,x1,z0,z1) if simples else (x0+q,x1-q,z0+q,z1-q)
    lat=ret(0,r,.012,.488);P=ret(.004,.416,.512,.99);F=ret(.424,.836,.512,.99)
    for s in 'NSLO':
        comp=(ex=='x')==(s in 'NS');uv=lat if comp else P if s==porta else F
        caixa(a0,a1,y0+.02,y1-.02,b0,b1,mt,''.join(c for c in 'NSLOCB' if c!=s),d=d,uv=uv)
    lis=ret(.90,.97,.6,.9);face((x0,y1,z1),(x1-x0,0,0),(0,0,z0-z1),mt,4,lis)
    if not simples:
        w=.13;c=lambda *k,sem='':caixa(*k,mt,sem,d=12,uv=lis)
        for i,X in enumerate((x0,x1-w)):
            for k,Z in enumerate((z0,z1-w)):c(X,X+w,y0,y1,Z,Z+w,sem='CB')
        for Y,h in((y0,.15),(y1-.11,.11)):
            for Z in(z0,z1-w):c(x0+w,x1-w,Y,Y+h,Z,Z+w,sem='LO'+('B' if y0==0 and Y==y0 else '')+('C' if Y!=y0 else ''))
            for X in(x0,x1-w):c(X,X+w,Y,Y+h,z0+w,z1-w,sem='NS'+('B' if y0==0 and Y==y0 else '')+('C' if Y!=y0 else ''))
    if corpo:col(x0,x1,y0,y1,z0,z1,'metal')
    return ex
BARRAS=[]                                                                      # varoes de verdade nas portas: lado, posicao, y
# da planta: X0,X1,Y0,Y1, cor, lado da porta, andares. A outra metade e a mesma coisa girada 180 graus
CT=[(6.5,9,0,6,'verde','S',1),(12,24,3,5.5,'verde','O',1),(27,29.5,3,6,'verm','S',1),(42.5,45,3,6,'petro','S',1),(48,60,3,5.5,'azul','L',1),(63,65.5,0,6,'verm','S',1),
(6.5,9,19,25,'petro','N',1),(63,65.5,19,25,'azul','S',1),(27,29.5,10.2,16,'petro','S',1),(42.5,45,10.2,16,'azul','S',1),(34,36.5,14.5,20.5,'azul','N',1),(22,34,19,21.5,'laranja','O',2),(49,55,17.5,20,'verde','O',1),
(39.5,42,20,26,'verm','N',1),(39.5,42,26,32,'petro','S',1),(23,25.5,27,33,'verm','N',1),(16,18.5,24,36,'azul','N',1)]
GIRO={'verde':'verde','verm':'petro','petro':'verm','azul':'azul','laranja':'laranja'};INV={'N':'S','S':'N','L':'O','O':'L'}
PARCOR={(42.5,45,3,6):'verm',(27,29.5,3,6):'petro',(48,60,3,5.5):'azul',(6.5,9,0,6):'verde',(63,65.5,0,6):'verm',(6.5,9,19,25):'petro',(63,65.5,19,25):'azul',(27,29.5,10.2,16):'petro',(42.5,45,10.2,16):'azul',(39.5,42,20,26):'verm',(39.5,42,26,32):'petro',(23,25.5,27,33):'verm'}
CONT=[]
for x0,x1,y0,y1,c,p,n in CT:
    CONT.append((x0-36,x1-36,y0-30,y1-30,c,p,n));k=PARCOR.get((x0,x1,y0,y1),c);k={(42.5,45,3,6):'petro',(27,29.5,3,6):'verm'}.get((x0,x1,y0,y1),k);CONT.append((36-x1,36-x0,30-y1,30-y0,k,INV[p],n))
for x0,x1,z0,z1,c,p,n in CONT:
    for k in range(n):conteiner(x0,x1,z0,z1,c,k*HC,p)
    e=.016;m={'N':z0-e,'S':z1+e,'O':x0-e,'L':x1+e}[p]
    for k in range(n):
        for f in(.13,.37,.63,.87):BARRAS.append((p,m,(x0+(x1-x0)*f) if p in 'NS' else (z0+(z1-z0)*f),k*HC))
# ---- caixotes: 2 x 2 ou 2 x 3 m, baixos o bastante para ver por cima
def caixote(x0,x1,z0,z1,H,y=0):
    b=.14 if y==0 else 0
    if b:
        for k in range(3):a=z0+(z1-z0-.12)*k/2;caixa(x0,x1,0,.09,a,a+.12,'tabuas','BC',d=10)
        caixa(x0,x1,.09,b,z0,z1,'tabuas','B',d=10)
    q=.03;caixa(x0+q,x1-q,y+b,y+H-.02,z0+q,z1-q,'tabuas','B',d=22);w=.11
    for Z,s in((z0,'S'),(z1-q,'N')):
        for a,c in((x0,x0+w),(x1-w,x1)):caixa(a,c,y+b,y+H,Z,Z+q,'ripa',s+'B',d=10)
        for a,c in((y+b,y+b+w),(y+H-w,y+H)):caixa(x0+w,x1-w,a,c,Z,Z+q,'ripa',s+'LO',d=10)
    for X,s in((x0,'L'),(x1-q,'O')):
        for a,c in((z0+q,z0+w),(z1-w,z1-q)):caixa(X,X+q,y+b,y+H,a,c,'ripa',s+'BNS',d=10)
        for a,c in((y+b,y+b+w),(y+H-w,y+H)):caixa(X,X+q,a,c,z0+w,z1-w,'ripa',s+'NS',d=10)
    col(x0,x1,y,y+H,z0,z1,'madeira')
CX=[(7,9,12,15),(63,65,12,15),(31,33,3.5,5.5),(20.5,22.5,29,31),(36,38,24,26)];CAIXOTES=[]
for x0,x1,y0,y1 in CX:
    for g in(0,1):
        a0,a1,b0,b1=(x0-36,x1-36,y0-30,y1-30) if not g else (36-x1,36-x0,30-y1,30-y0);CAIXOTES.append((a0,a1,b0,b1))
        if b1-b0>2.5:
            t=[(a0,a1,b0,b0+1.45,1.22),(a0+.05,a1-.15,b0+1.55,b1,.95)];t=t if not g else [(a0,a1,b1-1.45,b1,1.22),(a0+.15,a1-.05,b0,b1-1.55,.95)]
        else:t=[(a0,a0+1.22,b0,b1-.25,1.18),(a0+1.28,a1,b0+.3,b1,.82)];t=t if not g else [(a1-1.22,a1,b0+.25,b1,1.18),(a0,a1-1.28,b0,b1-.3,.82)]
        for q in t:caixote(*q)
# ---- galpao: paredes de 40 cm, beiral a 7 m, cumeeira a 10,5 m ao longo do eixo x, dez portas
HP,BEI,CUM=4.7,7.,10.5
POX=[(-15,-10),(10,15)];POZ=[(-16,-11),(-3,3),(11,16)]
FX=[(0,1.,'conc'),(1.,2.5,'chapa'),(2.5,3.4,'faixa'),(3.4,BEI,'chapa')]
def parede(eixo,f,n,a,b,portas):                                               # uma face da parede, com os vaos
    def g(s,t,y0,y1,mt):
        if t-s<.01 or y1-y0<.01:return
        if eixo=='x':face((s,y0,f),(t-s,0,0),(0,y1-y0,0),mt) if n>0 else face((t,y0,f),(s-t,0,0),(0,y1-y0,0),mt)
        else:face((f,y0,t),(0,0,s-t),(0,y1-y0,0),mt) if n>0 else face((f,y0,s),(0,0,t-s),(0,y1-y0,0),mt)
    k=a
    for i,j in portas+[(b,b)]:
        for y0,y1,mt in FX:g(k,i,y0,y1,mt)
        if j>i:g(i,j,HP,BEI,'chapa')
        k=j
for s in(-1,1):
    parede('x',s*19.8,-s,-23.8,23.8,POX);parede('x',s*20.2,s,-24.2,24.2,POX);parede('z',s*23.8,-s,-19.8,19.8,POZ);parede('z',s*24.2,s,-20.2,20.2,POZ)
    for x,n in((s*23.8,-s),(s*24.2,s)):TRI.append((A(x,BEI,-20.2),A(x,BEI,20.2),A(x,CUM,0),n,'chapa'))
    k=-24.2
    for i,j in POX+[(24.2,24.2)]:col(k,i,0,BEI,min(s*19.8,s*20.2),max(s*19.8,s*20.2),'metal');k=j
    for i,j in POX:col(i,j,HP,BEI,min(s*19.8,s*20.2),max(s*19.8,s*20.2),'metal')
    k=-20.2
    for i,j in POZ+[(20.2,20.2)]:col(min(s*23.8,s*24.2),max(s*23.8,s*24.2),0,BEI,k,i,'metal');k=j
    for i,j in POZ:col(min(s*23.8,s*24.2),max(s*23.8,s*24.2),HP,BEI,i,j,'metal')
def portal(eixo,c,i,j):                                                        # moldura amarela, pe zebrado, caixa da porta de enrolar por dentro
    g=(lambda s0,s1,y0,y1,w0,w1,mt,sem='':caixa(s0,s1,y0,y1,c+w0,c+w1,mt,sem)) if eixo=='x' else (lambda s0,s1,y0,y1,w0,w1,mt,sem='':caixa(c+w0,c+w1,y0,y1,s0,s1,mt,sem.translate(str.maketrans('NSLO','OLSN'))))
    w=.30;e=.24
    for a,b in((i-.06,i+e-.06),(j-e+.06,j+.06)):g(a,b,0,1.3,-w,w,'zebra','BC');g(a,b,1.3,HP+.06,-w,w,'amarelo','BC')
    g(i-.06,j+.06,HP-.18,HP+.08,-w,w,'amarelo')
    d=-1 if c>0 else 1;g(i,j,HP+.08,HP+.72,*sorted((d*.2,d*.78)),'porta');g(i+.2,j-.2,HP-.55,HP-.18,-.03,.03,'porta','C')
for s in(-20,20):[portal('x',s,i,j) for i,j in POX]
for s in(-24,24):[portal('z',s,i,j) for i,j in POZ]
# cobertura vista por baixo, com seis faixas de telha translucida em cada agua
TX=[-20,-12,-4,4,12,20];LT=1.5;T0,T1=3.4,16.6;yt=lambda z:CUM-(CUM-BEI)*abs(z)/20.2;CLARAB=[]
def agua(x0,x1,z0,z1,s,mt):                                                    # s: lado; virada para baixo
    a,b=s*z0,s*z1;ya,yb=yt(a),yt(b)
    if s>0:face((x0,ya,a),(x1-x0,0,0),(0,yb-ya,b-a),mt)
    else:face((x1,ya,a),(x0-x1,0,0),(0,yb-ya,b-a),mt)
for s in(-1,1):
    k=-24.9
    for c in TX+[None]:
        x=24.9 if c is None else c-LT/2;agua(k,x,0,21,s,'teto')
        if c is None:break
        agua(x,x+LT,0,T0,s,'teto');agua(x,x+LT,T1,21,s,'teto');CLARAB.append((x,x+LT,T0,T1,s));k=x+LT
# ---- letreiros (um palmo a frente da chapa)
def placa(eixo,f,n,c,w,y0,h,uv):
    a=c-w/2
    if eixo=='x':face((a,y0,f),(w,0,0),(0,h,0),'letreiro',14,uv) if n>0 else face((a+w,y0,f),(-w,0,0),(0,h,0),'letreiro',14,uv)
    else:face((f,y0,a+w),(0,0,-w),(0,h,0),'letreiro',14,uv) if n>0 else face((f,y0,a),(0,0,w),(0,h,0),'letreiro',14,uv)
AZ_=ret(.02,.98,.52,.98);SETE=ret(.02,.355,.02,.48)
for s in(-1,1):placa('x',s*20.215,s,0,12.6,3.55,3.1,AZ_);placa('z',s*23.785,-s,-s*7,4.4,3.5,3.0,SETE);placa('z',s*24.215,s,s*7.2,5.2,3.48,3.3,SETE)
# colunas de aco junto as paredes
VIGAS=[-24+8*k for k in range(7)]
for x in VIGAS[1:-1]:
    for s in(-1,1):caixa(x-.13,x+.13,0,BEI,*sorted((s*19.8,s*19.58)),'aco','BC'+('S' if s>0 else 'N'),d=10);caixa(x-.13,x+.13,0,BEI,*sorted((s*20.2,s*20.36)),'aco','BC'+('N' if s>0 else 'S'),d=10)
for s in(-1,1):
    for z in(-19.7,-8,8,19.7):caixa(*sorted((s*23.8,s*23.58)),0,yt(z)-.1,z-.13,z+.13,'aco','BC'+('L' if s>0 else 'O'),d=10)
# ---- pisos e tinta no chao
chao=lambda x0,x1,z0,z1,mt,y=0,d=None:face((x0,y,z1),(x1-x0,0,0),(0,0,z0-z1),mt,d)
chao(-24,24,-20,20,'piso07');chao(-36,36,-30,-20,'patio07');chao(-36,36,20,30,'patio07');chao(-36,-24,-20,20,'patio07');chao(24,36,-20,20,'patio07')
fx=lambda x0,x1,z0,z1:chao(x0,x1,z0,z1,'amarelo',.006,12)
LIN=.11
for x0,x1,z0,z1,*_ in CONT:                                                    # vagas pintadas em volta das cargas de dentro
    if abs(x0)<24 and abs((z0+z1)/2)<19.5 and abs((x0+x1)/2)<22:
        g=.32;a,b,c,d=x0-g,x1+g,max(z0-g,-19.5),min(z1+g,19.5)
        for p,q in((a,b),):
            if c>-19.4:fx(p,q,c-LIN,c)
            if d<19.4:fx(p,q,d,d+LIN)
        fx(a-LIN,a,c,d);fx(b,b+LIN,c,d)
for s in(-1,1):
    for k in range(18):fx(-35.4+4*k,-33.9+4*k,*sorted((s*29.55,s*29.43)))
    fx(-24,24,*sorted((s*21.9,s*22.01)))
for x0,x1,z0,z1 in((-7.,7.,-7.6,-7.49),(-7.,7.,7.49,7.6),(-21.6,-20.6,-5,-4.89),(20.6,21.6,4.89,5),(-9.6,-9.49,-19.6,-15),(-15.4,-15.29,-19.6,-15),(9.49,9.6,15,19.6),(15.29,15.4,15,19.6)):fx(x0,x1,z0,z1)
# ---- bordas: cais ao norte, muros nos outros lados
caixa(-36,36,0,.3,-30.45,-30,'zebra','B',d=10);face((36,-3.,-30.45),(-72,0,0),(0,3.,0),'conc',5);col(-36.2,36.2,0,1.3,-30.5,-30,'vazado')
def muro(x0,x1,z0,z1,H=2.9):caixa(x0,x1,0,H,z0,z1,'muro','BC',t='concreto');caixa(x0-.05,x1+.05,H,H+.09,z0-.05,z1+.05,'conc',d=6)
muro(-36.3,36.3,30,30.25);muro(-36.25,-36,-30.3,30);muro(36,36.25,-30.3,30)
for k in range(13):x=-36+6*k;caixa(x-.14,x+.14,0,3.05,29.84,30,'conc','SB',d=7)
for k in range(11):
    z=-30+6*k
    for s in(-1,1):caixa(*sorted((s*36,s*35.84)),0,3.05,z-.14,z+.14,'conc','B'+('L' if s>0 else 'O'),d=7)
# ---- fora do alcance: patio de conteineres atras dos muros
rs=np.random.RandomState(11);CORES=['verm','azul','verde','laranja','petro']
def pilha(x0,z0,eixo,n,base=None):
    L=rs.choice([6,12]) if base is None else 6
    for k in range(n):c=base if base and rs.rand()<.6 else CORES[rs.randint(5)];conteiner(x0,x0+(12 if eixo=='x' else 2.5),z0,z0+(2.5 if eixo=='x' else 12),c,k*HC,corpo=False,d=5,simples=True)
for k in range(5):pilha(-35.5+14.4*k,33.5,'x',[2,3,1,3,2][k]);pilha(-35.5+14.4*k,37.5,'x',[3,2,3,2,4][k])
for s,cor in((-1,'azul'),(1,'verm')):
    for k in range(4):pilha(s*40-(2.5 if s>0 else 0),-27+14.2*k,'z',[2,3,2,3][k] if s<0 else [3,2,3,2][k],cor);pilha(s*44.5-(2.5 if s>0 else 0),-27+14.2*k,'z',[3,2,4,2][k] if s<0 else [2,4,2,3][k])
chao(-90,-36.25,-30.4,75,'asf',-.01,2);chao(36.25,90,-30.4,75,'asf',-.01,2);chao(-36.25,36.25,30.25,75,'asf',-.01,2)
for s in(-1,1):face((s*90 if s>0 else -36,-3,-30.45),(-54,0,0),(0,3,0),'conc',3)
# ---- luzes: pendentes sob as tesouras e arandelas sobre as portas
PEND=[(x,6.15,z) for x in(-16,0,16) for z in(-12,0,12)]
ARAN=[((i+j)/2,5.85,s*20.62,0,s) for i,j in POX for s in(-1,1)]+[(s*24.62,5.85,(i+j)/2,s,0) for i,j in POZ for s in(-1,1)]
LUZES=[list(p) for p in PEND]+[[a[0],a[1]-.12,a[2]] for a in ARAN]
POSTES=[(-35.4,29.3),(35.4,29.3),(-35.4,-29.2),(35.4,-29.2)]
VIDRO=[];CLARA=[]
# ---- bases, rotas e ronda
BASES=[(-34,0),(34,0)]
P_=lambda l:[(a-36,b-30) for a,b in l]
ROTAS={'cais':P_([(4,30),(10.6,19),(10.6,8),(24,7.9),(36,7.6),(48,7.9),(61.4,8),(61.4,19),(68,30)]),'galpao norte':P_([(4,30),(10.6,18),(14,17),(20,15),(31,17),(31.6,12),(39,15),(39,18),(46.5,18),(52,14),(61,17),(68,30)]),
'triagem':P_([(4,30),(13.5,28.5),(15,23),(27.5,23.4),(35,26.8),(36,30),(37,33.2),(44.5,36.6),(57,37),(58.5,31.5),(68,30)]),'galpao sul':P_([(4,30),(11,43),(20,46),(25.5,42),(33,42.5),(33,48),(40.4,43),(41,48),(47,45),(58,43),(61.4,42),(68,30)]),'patio':P_([(4,30),(10.6,41),(10.6,52),(24,52.1),(36,52.4),(48,52.1),(61.4,52),(61.4,41),(68,30)])}
