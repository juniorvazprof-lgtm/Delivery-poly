# Planta da casa em metros, nos eixos do jogo (x direita, y cima, z para a rua). Gera faces, colisores e pontos.
import numpy as np
A=lambda *a:np.array(a,float)
E=.16; ALT=2.7; PORTA=2.1
CASA=(-7,7,-7,4); LOTE=(-12,12,-11,12)
# comodo: (x0,x1,z0,z1, piso, parede)
COM={'sala':(-7,.5,-1,4,'taco','tinta'),'cozinha':(.5,7,-1,4,'ladrilho','ocre'),'corredor':(-7,7,-2.6,-1,'taco','tinta'),
'quarto1':(-7,-2,-7,-2.6,'tabua','bege'),'banheiro':(-2,.5,-7,-2.6,'xadrez','azulejo'),'quarto2':(.5,4,-7,-2.6,'tabua','azul'),'despejo':(4,7,-7,-2.6,'cimento','branca')}
# abertura: (eixo da parede, posicao fixa, centro, largura, y0, y1)
PORTAS=[('x',4,-1.25,1.2),('z',.5,1.25,1.9),('x',-1,-1.75,1.3),('x',-1,5.25,1.2),('x',-2.6,-3.75,1.2),('x',-2.6,-.75,1.2),('x',-2.6,2.25,1.2),('x',-2.6,5.25,1.2),('z',7,2.25,1.2),('x',-7,5.25,1.2)]
JAN=[('x',4,-4.9,2.0,.9,2.1),('x',4,2.4,1.7,1.0,2.1),('x',4,5.2,1.7,1.0,2.1),('z',-7,1.5,2.0,.9,2.1),('z',-7,-1.8,.8,.9,2.1),('x',-7,-4.6,1.8,.9,2.1),('z',-7,-4.9,1.4,.9,2.1),('x',-7,-.75,.7,1.5,2.1),('x',-7,2.2,1.6,.9,2.1),('z',7,-4.6,.9,1.3,2.1)]
ABE=[(e,f,c,l,0,PORTA) for e,f,c,l in PORTAS]+JAN
TILE={'taco':1.6,'tabua':2.2,'ladrilho':1.6,'xadrez':1.6,'cimento':2.4,'tinta':2.6,'ocre':2.8,'bege':2.4,'azul':2.4,'azulejo':1.3,'branca':2.6,'teto':2.8,'fora':3.2,'muro':3.4,'grama':3.2,'calcada':2.4,'madeira':1.1,'branco':2.0,'telha':1.7,'granito':1.2,'tapete':1.8,'armario':1.6,'metal':1.}
DENS={'grama':13,'calcada':22,'muro':15,'telha':8,'fora':24,'teto':26}
Q=[]      # faces: p0,u,v,material,densidade
COL=[]    # colisores: min,max,tipo
def face(p,u,v,mt,d=None): Q.append((A(*p),A(*u),A(*v),mt,d or DENS.get(mt,52)))
def col(x0,x1,y0,y1,z0,z1,t): COL.append(([x0,y0,z0],[x1,y1,z1],t))
def caixa(x0,x1,y0,y1,z0,z1,mt,sem='',t=None,d=None):
    X,Y,Z=x1-x0,y1-y0,z1-z0
    if 'S' not in sem:face((x0,y0,z1),(X,0,0),(0,Y,0),mt,d)      # sul, +z
    if 'N' not in sem:face((x1,y0,z0),(-X,0,0),(0,Y,0),mt,d)
    if 'L' not in sem:face((x1,y0,z1),(0,0,-Z),(0,Y,0),mt,d)     # leste, +x
    if 'O' not in sem:face((x0,y0,z0),(0,0,Z),(0,Y,0),mt,d)
    if 'C' not in sem:face((x0,y1,z1),(X,0,0),(0,0,-Z),mt,d)
    if 'B' not in sem:face((x0,y0,z0),(X,0,0),(0,0,Z),mt,d)
    if t:col(x0,x1,y0,y1,z0,z1,t)
# lado de parede visto de dentro/fora: eixo, coordenada da face, a..b, sentido da normal, aberturas
def lado(eixo,fixo,a,b,n,mt,parede,H0=0,H1=ALT):
    ab=sorted([(c-l/2,c+l/2,y0,y1) for e,f,c,l,y0,y1 in ABE if e==eixo and f==parede and c-l/2<b and c+l/2>a])
    def f(s,t,y0,y1):
        if t-s<.004 or y1-y0<.004:return
        if eixo=='x':face((s,y0,fixo),(t-s,0,0),(0,y1-y0,0),mt) if n>0 else face((t,y0,fixo),(s-t,0,0),(0,y1-y0,0),mt)
        else:face((fixo,y0,t),(0,0,s-t),(0,y1-y0,0),mt) if n>0 else face((fixo,y0,s),(0,0,t-s),(0,y1-y0,0),mt)
    s=a
    for i,j,y0,y1 in ab: f(s,i,H0,H1);f(i,j,H0,y0);f(i,j,y1,H1);s=j
    f(s,b,H0,H1);return ab
h=E/2
for n,(x0,x1,z0,z1,pi,pa) in COM.items():
    a,b,c,d=x0+h,x1-h,z0+h,z1-h
    face((a,0,d),(b-a,0,0),(0,0,c-d),pi);face((a,ALT,c),(b-a,0,0),(0,0,d-c),'teto')
    for eixo,fx,par,s,t,no in(('x',c,z0,a,b,1),('x',d,z1,a,b,-1),('z',a,x0,c,d,1),('z',b,x1,c,d,-1)):
        ab=lado(eixo,fx,s,t,no,pa,par)
        if n!='banheiro':                                                      # rodape
            k=s;e2=.014
            for i,j,y0,y1 in [q for q in ab if q[2]==0]+[(t,t,0,0)]:
                j0,j1=(i-.07,j+.07) if i!=j else (i,j)
                if j0-k>.02:
                    if eixo=='x':caixa(k,j0,0,.09,min(fx,fx+no*e2),max(fx,fx+no*e2),'branco','B'+('N' if no>0 else 'S')+'LO',d=30)
                    else:caixa(min(fx,fx+no*e2),max(fx,fx+no*e2),0,.09,k,j0,'branco','B'+('O' if no>0 else 'L')+'NS',d=30)
                k=j1
# fora da casa
X0,X1,Z0,Z1=CASA
lado('x',Z1+h,X0-h,X1+h,1,'fora',Z1,H1=2.95);lado('x',Z0-h,X0-h,X1+h,-1,'fora',Z0,H1=2.95);lado('z',X0-h,Z0-h,Z1+h,-1,'fora',X0,H1=2.95);lado('z',X1+h,Z0-h,Z1+h,1,'fora',X1,H1=2.95)
# vaos: batentes, guarnicoes, soleiras, caixilhos
GRADE=[];VIDRO=[]
for eixo,f,c,l,y0,y1 in ABE:
    a,b=c-l/2,c+l/2;porta=y0==0;fo=f in(X0,X1) if eixo=='z' else f in(Z0,Z1);g=lambda s0,s1,y0,y1,w0,w1,mt,sem='',d=None:caixa(s0,s1,y0,y1,f+w0,f+w1,mt,sem,d=d) if eixo=='x' else caixa(f+w0,f+w1,y0,y1,s0,s1,mt,sem.translate(str.maketrans('NSLO','OLSN')),d=d)
    m='madeira' if porta else 'branco';vao=l>1.8 and porta;w=h+.012
    g(a,a+.03,y0,y1,-w,w,m,'BC',40);g(b-.03,b,y0,y1,-w,w,m,'BC',40);g(a,b,y1-.03,y1,-w,w,m,'',40)
    if porta:g(a+.03,b-.03,0,.008,-h,h,'granito' if fo else 'madeira','BLO',40)
    else:g(a-.03,b+.03,y0-.03,y0+.012,-h-.05,h+.03,'granito','',40)
    for lad in(-1,1):                                                          # guarnicao dos dois lados
        q0,q1=(h,h+.016) if lad>0 else(-h-.016,-h);sem='B'+('N' if lad>0 else 'S')
        g(a-.065,a+.004,y0,y1+.065,q0,q1,m,sem,30);g(b-.004,b+.065,y0,y1+.065,q0,q1,m,sem,30);g(a+.004,b-.004,y1-.004,y1+.065,q0,q1,m,sem,30)
    if not porta:
        t=.035;ys=[y0+.012,y1-.03];meio=[c] if l>1 else []
        for s in[a+.03,b-.03-t]+[c-t/2 for _ in meio]:g(s,s+t,*ys,-.02,.02,'branco','BC',34)
        for yy in(ys[0],ys[1]-t):g(a+.03,b-.03,yy,yy+t,-.02,.02,'branco','LO',34)
        VIDRO.append((eixo,f,a+.03,b-.03,ys[0],ys[1]));GRADE.append((eixo,f+(h+.045)*(1 if f>0 else -1),a-.02,b+.02,y0,y1))
# colisores das paredes
def parede(eixo,f,a,b,t='chapa'):
    ab=sorted([(c-l/2,c+l/2,y0,y1) for e,g,c,l,y0,y1 in ABE if e==eixo and g==f and a<c<b]);k=a
    P=lambda s,t_,y0,y1:(col(s,t_,y0,y1,f-h,f+h,t) if eixo=='x' else col(f-h,f+h,y0,y1,s,t_,t)) if t_-s>.01 and y1-y0>.01 else None
    for i,j,y0,y1 in ab:P(k,i,0,ALT);P(i,j,0,y0);P(i,j,y1,ALT);k=j
    P(k,b,0,ALT)
for f in(Z0,Z1):parede('x',f,X0-h,X1+h,'concreto')
for f in(X0,X1):parede('z',f,Z0-h,Z1+h,'concreto')
parede('x',-1,X0,X1);parede('x',-2.6,X0,X1);parede('z',.5,-1,4);parede('z',-2,-7,-2.6);parede('z',.5,-7,-2.6);parede('z',4,-7,-2.6)
col(X0-h,X1+h,ALT,ALT+.2,Z0-h,Z1+h,'chapa')
# folhas de porta abertas, encostadas na parede: eixo, parede, lado, inicio
def folha(eixo,f,lad,s,l=1.14):
    q=(h+.02,h+.06) if lad>0 else(-h-.06,-h-.02);W=(s,s+l);mx=s+(.07 if s>-99 else 0)
    def g(s0,s1,y0,y1,w0,w1,mt):caixa(s0,s1,y0,y1,f+w0,f+w1,mt,'B',d=44) if eixo=='x' else caixa(f+w0,f+w1,y0,y1,s0,s1,mt,'B',d=44)
    g(*W,.01,2.05,*q,'madeira');o=(q[1],q[1]+.008) if lad>0 else(q[0]-.008,q[0])
    for y0,y1 in((.18,.92),(1.08,1.9)):
        for a,b in((s+.13,s+l/2-.05),(s+l/2+.05,s+l-.13)):g(a,b,y0,y1,*o,'madeira')
for a in(('x',-2.6,-1,-5.6),('x',-2.6,-1,2.9,1.0),('x',-1,1,-3.6),('x',4,-1,-3.06)):folha(*a)
# varanda, telhado, quintal, muro
caixa(-3.6,3.8,-.0,.03,Z1+h,6.6,'calcada','BN');col(-3.6,3.8,-.1,.03,Z1+h,6.6,'concreto')
for x in(-3.4,.1,3.6):caixa(x-.11,x+.11,.03,2.62,6.3,6.52,'fora','BC',t='concreto',d=30)
caixa(-3.6,3.8,2.62,2.8,6.28,6.54,'madeira',d=24)
for x in np.arange(-3.2,3.7,.8):caixa(x-.04,x+.04,2.72,2.84,Z1+h,6.8,'madeira','N',d=16)
face((-3.75,2.84,Z1+h),(7.7,0,0),(0,-.0,2.75),'madeira',14);face((-3.75,2.86,6.85),(7.7,0,0),(0,.42,-2.7),'telha')
tz0,tz1,cy,cz=Z0-.65,Z1+.65,4.7,(Z0+Z1)/2;bx0,bx1=X0-.6,X1+.6;by=2.93
face((bx0,by,tz1),(bx1-bx0,0,0),(0,cy-by,cz-tz1),'telha');face((bx1,by,tz0),(bx0-bx1,0,0),(0,cy-by,cz-tz0),'telha')
face((bx0,by-.02,tz0),(bx1-bx0,0,0),(0,0,tz1-tz0),'madeira',12)
caixa(bx0,bx1,by-.14,by,tz1-.02,tz1+.02,'madeira',d=14);caixa(bx0,bx1,by-.14,by,tz0-.02,tz0+.02,'madeira',d=14)
OIT=[(s*(X1+h),2.95,cz) for s in(-1,1)]
TRI=[(A(s*(X1+h),2.93,Z0-h),A(s*(X1+h),2.93,Z1+h),A(s*(X1+h),4.62,cz),s) for s in(-1,1)]
L0,L1,M0,M1=LOTE
g=.0
for x0,x1,z0,z1,mt in((L0,L1,-11,Z0-h,'grama'),(L0,X0-h,Z0-h,Z1+h,'grama'),(X1+h,8.6,Z0-h,Z1+h,'calcada'),(8.6,L1,Z0-h,Z1+h,'grama'),(L0,-3.6,Z1+h,12,'grama'),(-3.6,-2.1,6.6,12,'grama'),(-2.1,-.4,6.6,12,'calcada'),(-.4,3.8,6.6,12,'grama'),(3.8,8.6,Z1+h,12,'calcada'),(8.6,L1,Z1+h,12,'grama')):face((x0,g,z1),(x1-x0,0,0),(0,0,z0-z1),mt)
H=2.3
def muro(x0,x1,z0,z1):caixa(x0,x1,0,H,z0,z1,'muro','BC',t='concreto');caixa(x0-.04,x1+.04,H,H+.07,z0-.04,z1+.04,'calcada',d=12)
muro(L0-.2,L1+.2,M0-.2,M0);muro(L0-.2,L0,M0,M1);muro(L1,L1+.2,M0,M1);muro(L0-.2,-2.3,M1,M1+.2);muro(-.2,4.0,M1,M1+.2);muro(8.5,L1+.2,M1,M1+.2)
col(-2.3,-.2,0,H,M1,M1+.2,'metal');col(4,8.5,0,H,M1,M1+.2,'metal')
for a,b in((-2.3,-.2),(4.,8.5)):                                               # portoes de chapa
    caixa(a,b,.06,2.15,M1+.06,M1+.10,'metal','B',d=20)
    for x in np.arange(a+.12,b-.05,.24):caixa(x-.02,x+.02,.06,2.15,M1+.035,M1+.06,'metal','BS',d=16)
# casas vizinhas, so silhueta
for x0,x1,z0,z1,al in((-22,-14,-9,1,3.4),(14,23,-3,7,3.2),(-6,4,-22,-14,3.6),(6,15,-24,-15,5.6),(-12,-2,17,25,3.2),(3,12,18,26,5.8)):
    caixa(x0,x1,0,al,z0,z1,'fora','BC',d=5);m=(z0+z1)/2;face((x0-.4,al-.1,z1+.4),(x1-x0+.8,0,0),(0,1.6,m-z1-.4),'telha',4);face((x1+.4,al-.1,z0-.4),(x0-x1-.8,0,0),(0,1.6,m-z0+.4),'telha',4);TRI+=[(A(x,al-.1,z0),A(x,al-.1,z1),A(x,al+1.4,m),s) for x,s in((x0,-1),(x1,1))]
face((-40,-.02,40),(80,0,0),(0,0,-80),'calcada',1.5)
# cozinha: bancada em L sob a janela da frente, pia, geladeira, armarios aereos
kz=4-h
caixa(1.35,4.0,.1,.86,kz-.58,kz,'armario','BS',t='madeira');caixa(1.30,4.04,.86,.90,kz-.62,kz,'granito','S',t='concreto');caixa(1.4,3.95,0,.1,kz-.52,kz,'metal','BS',d=16)
for i in range(5):
    x=1.40+i*.52;caixa(x,x+.50,.13,.68,kz-.598,kz-.58,'armario','S',d=40);caixa(x,x+.50,.70,.84,kz-.598,kz-.58,'armario','S',d=40);caixa(x+.17,x+.33,.60,.612,kz-.615,kz-.598,'metal','S',d=20);caixa(x+.17,x+.33,.765,.777,kz-.615,kz-.598,'metal','S',d=20)
gx=6.92;caixa(gx-.70,gx,.04,1.72,.06,.76,'branco','BL',t='metal');caixa(gx-.725,gx-.70,.06,1.14,.075,.745,'branco','L');caixa(gx-.725,gx-.70,1.16,1.71,.075,.745,'branco','L');caixa(gx-.755,gx-.725,.75,1.08,.11,.13,'metal','L',d=20);caixa(gx-.755,gx-.725,1.2,1.5,.11,.13,'metal','L',d=20)
# banheiro: bancada, box de vidro
caixa(-1.92,-1.42,.0,.80,-5.2,-4.1,'armario','BO',t='madeira');caixa(-1.92,-1.38,.80,.84,-5.24,-4.06,'granito','O',t='concreto')
caixa(-1.92,.42,0,.06,-6.0,-5.93,'granito','B',t=None)
# tapetes
face((-5.95,.012,2.75),(2.9,0,0),(0,0,-2.0),'tapete');face((-3.6,.012,-4.2),(1.1,0,0),(0,0,-1.9),'tapete')
# quadro de luz e interruptores
for x,z,ex in((-.45,-1-h-.008,'N'),(3.1,-1-h-.008,'N')):caixa(x,x+.08,1.1,1.22,z,z+.008,'branco','S',d=60)
LUZES=[(-3.4,2.55,1.4),(3.9,2.5,1.3),(0.9,2.62,-1.8),(-4.9,2.62,-4.9),(-.75,2.62,-4.0),(5.5,2.62,-4.8)]
