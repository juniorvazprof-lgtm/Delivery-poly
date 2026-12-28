# Planta da vila em metros (x direita, y cima, z sul). Tres corredores: rua da feira, beco e oficina, ligados por travessas.
import numpy as np
A=lambda *a:np.array(a,float)
E=.16;h=E/2
# comodo: x0,x1,z0,z1, altura, piso, parede
COM={'salao':(-9,-2,-2,8,3.3,'piso','tinta'),'cozinha':(-14,-9,-2,3,3.3,'xadrez','azulejo'),'estoque':(-14,-9,3,8,3.3,'cimento','muro'),
'sala':(-3,2,-17,-8,2.9,'xadrez','tinta'),'quarto1':(-12,-3,-12.4,-8,2.9,'tabua','tinta'),'quarto2':(-12,-7,-17,-12.4,2.9,'tabua','ocre'),'quarto3':(-7,-3,-17,-12.4,2.9,'tabua','tinta'),
'oficina':(12,26,-12,2,4.4,'cimento','muro'),'escritorio':(12,18,2,8,4.4,'cimento','tinta'),'deposito':(18,26,2,8,4.4,'cimento','muro')}
PREDIO={'bar':(-14,-2,-2,8,3.95,'terra'),'casa':(-12,2,-17,-8,3.0,'azul'),'oficina':(12,26,-12,8,4.7,'tijolo')}
# abertura: eixo da parede, posicao, centro, largura, y0, y1, tipo (m porta de madeira, a porta de aco, v vao, j janela com grade, t janela alta)
ABE=[('x',8,-4.3,2.6,0,2.5,'a'),('x',8,-7.4,1.4,1,2.1,'j'),('z',-2,5,2.6,0,2.5,'a'),('z',-2,.3,1.2,0,2.1,'m'),('z',-9,.8,1.1,0,2.1,'m'),('z',-9,5.75,1.1,0,2.1,'m'),('x',3,-12.75,1.1,0,2.1,'m'),('x',-2,-11.2,1.2,0,2.1,'m'),('z',-14,6.2,1.2,0,2.1,'m'),('z',-14,.5,1.2,1.1,2.1,'j'),('x',-2,-5.5,1.8,1,2.1,'j'),
('x',-8,.2,1.2,0,2.1,'m'),('x',-17,-.8,1.2,0,2.1,'m'),('z',2,-12.2,1.2,0,2.1,'m'),('z',-3,-10.2,1.1,0,2.1,'m'),('z',-3,-14.8,1.1,0,2.1,'m'),('z',-7,-13.75,1.1,0,2.1,'m'),('x',-12.4,-9.75,1.1,0,2.1,'m'),('z',-12,-10.25,1.2,0,2.1,'m'),('x',-8,-5.2,1.6,.95,2.1,'j'),('x',-8,-9.4,1.6,.95,2.1,'j'),('z',-12,-15,1.4,.95,2.1,'j'),('x',-17,-9.5,1.6,.95,2.1,'j'),('x',-17,-5,1.4,.95,2.1,'j'),('z',2,-9.7,1.4,.95,2.1,'j'),('z',2,-15.2,1.4,.95,2.1,'j'),
('z',12,-5,3.6,0,3.2,'v'),('x',-12,22.5,3.2,0,3,'v'),('z',26,-3,1.4,0,2.2,'v'),('z',12,5.75,1.1,0,2.1,'m'),('x',2,14.6,1.2,0,2.1,'m'),('x',2,22.5,2.4,0,2.6,'v'),('z',18,5.75,1.1,0,2.1,'m'),('x',8,23.5,2.2,0,2.6,'v'),('z',26,-8.5,2.6,2.4,3.5,'t'),('z',26,.2,2.6,2.4,3.5,'t'),('x',-12,15.5,3,2.2,3.4,'t'),('x',8,15,1.8,.95,2.1,'j'),('z',26,5,2.4,2.4,3.5,'t')]
TILE={'asfalto':4.,'calcada':2.4,'cimento':3.2,'piso':1.6,'xadrez':1.6,'tabua':2.2,'azulejo':1.3,'tinta':2.6,'ocre':2.8,'azul':3.,'terra':3.,'musgo':3.4,'tijolo':2.6,'muro':3.4,'aco':1.8,'ferrugem':1.8,'zinco':2.4,'telha':1.7,'madeira':1.1,'branco':2.,'teto':2.8,'metal':1.,'lona':2.,'lona2':2.,'granito':1.2,'grama':3.2}
DENS={'asfalto':11,'calcada':13,'grama':9,'azul':15,'terra':15,'tijolo':15,'musgo':10,'zinco':8,'telha':5,'teto':14,'lona':9,'lona2':9,'aco':14,'ferrugem':12,'muro':22,'cimento':24}
Q=[];COL=[];TRI=[];GRADE=[];VIDRO=[]
def face(p,u,v,mt,d=None):Q.append((A(*p),A(*u),A(*v),mt,d or DENS.get(mt,30)))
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
def eixo_(eixo,f):                                                              # caixa em coordenadas da parede: s ao longo, w para fora
    tr=str.maketrans('NSLO','OLSN')
    return lambda s0,s1,y0,y1,w0,w1,mt,sem='',d=None:caixa(s0,s1,y0,y1,f+w0,f+w1,mt,sem,d=d) if eixo=='x' else caixa(f+w0,f+w1,y0,y1,s0,s1,mt,sem.translate(tr),d=d)
def lado(eixo,fixo,a,b,n,mt,parede,H1):
    ab=sorted([(c-l/2,c+l/2,y0,y1) for e,f,c,l,y0,y1,_ in ABE if e==eixo and f==parede and a<c<b])
    def f(s,t,y0,y1):
        if t-s<.004 or y1-y0<.004:return
        if eixo=='x':face((s,y0,fixo),(t-s,0,0),(0,y1-y0,0),mt) if n>0 else face((t,y0,fixo),(s-t,0,0),(0,y1-y0,0),mt)
        else:face((fixo,y0,t),(0,0,s-t),(0,y1-y0,0),mt) if n>0 else face((fixo,y0,s),(0,0,t-s),(0,y1-y0,0),mt)
    s=a
    for i,j,y0,y1 in ab:f(s,i,0,H1);f(i,j,0,y0);f(i,j,y1,H1);s=j
    f(s,b,0,H1);return ab
for n,(x0,x1,z0,z1,H,pi,pa) in COM.items():
    a,b,c,d=x0+h,x1-h,z0+h,z1-h;face((a,0,d),(b-a,0,0),(0,0,c-d),pi);face((a,H,c),(b-a,0,0),(0,0,d-c),'zinco' if H>4 else 'teto',14)
    for eixo,fx,par,s,t,no in(('x',c,z0,a,b,1),('x',d,z1,a,b,-1),('z',a,x0,c,d,1),('z',b,x1,c,d,-1)):
        ab=lado(eixo,fx,s,t,no,pa,par,H)
        if n in('salao','sala','quarto1','quarto2','quarto3'):
            k=s;g=eixo_(eixo,fx)
            for i,j in [(q[0]-.07,q[1]+.07) for q in ab if q[2]==0]+[(t,t)]:
                if i-k>.05:g(k,i,0,.1,min(0,no*.014),max(0,no*.014),'madeira','B'+('N' if no>0 else 'S')+'LO',14)
                k=j
for x0,x1,z0,z1,H,mt in PREDIO.values():
    lado('x',z1+h,x0-h,x1+h,1,mt,z1,H);lado('x',z0-h,x0-h,x1+h,-1,mt,z0,H);lado('z',x0-h,z0-h,z1+h,-1,mt,x0,H);lado('z',x1+h,z0-h,z1+h,1,mt,x1,H)
fora=lambda e,f,c:any((e=='x' and f in(z0,z1) and x0<c<x1) or(e=='z' and f in(x0,x1) and z0<c<z1) for x0,x1,z0,z1,_,_ in PREDIO.values())
for eixo,f,c,l,y0,y1,tp in ABE:
    a,b=c-l/2,c+l/2;g=eixo_(eixo,f);fo=fora(eixo,f,c);sg=1 if any((eixo=='x' and f==p[3] and p[0]<c<p[1]) or(eixo=='z' and f==p[1] and p[2]<c<p[3]) for p in PREDIO.values()) else -1
    m={'m':'madeira','j':'branco','a':'metal','v':'metal','t':'metal'}[tp];w=h+.012
    g(a,a+.03,y0,y1,-w,w,m,'BC',22);g(b-.03,b,y0,y1,-w,w,m,'BC',22);g(a,b,y1-.03,y1,-w,w,m,'',22)
    if y0==0:g(a+.03,b-.03,0,.008,-h,h,'granito','BLO',22)
    else:g(a-.03,b+.03,y0-.03,y0+.012,-h-.05,h+.05,'granito','',22)
    if tp in'mj':
        for q0,q1,s in((h,h+.016,'N'),(-h-.016,-h,'S')):g(a-.065,a+.004,y0,y1+.065,q0,q1,m,'B'+s,16);g(b-.004,b+.065,y0,y1+.065,q0,q1,m,'B'+s,16);g(a+.004,b-.004,y1-.004,y1+.065,q0,q1,m,'B'+s,16)
    if tp=='a':g(a-.05,b+.05,y1-.02,y1+.42,*((h,h+.34) if sg>0 else(-h-.34,-h)),'aco','',14);g(a,b,y1-.24,y1-.02,-.015,.015,'aco','C',14)     # caixa da porta de enrolar
    if tp in'jt':
        t=.035;Y=[y0+.012,y1-.03];n=2 if tp=='t' else 1
        for s in[a+.03,b-.03-t]+[a+(b-a)*k/(n+1)-t/2 for k in range(1,n+1)]:g(s,s+t,*Y,-.02,.02,m if tp=='t' else 'branco','BC',18)
        for yy in(Y[0],Y[1]-t):g(a+.03,b-.03,yy,yy+t,-.02,.02,m if tp=='t' else 'branco','LO',18)
        VIDRO.append((eixo,f,a+.03,b-.03,Y[0],Y[1]))
        if fo:GRADE.append((eixo,f+(h+.045)*sg,a-.02,b+.02,y0,y1))
def parede(eixo,f,a,b,H,t):
    k=a;P=lambda s,t_,y0,y1:(col(s,t_,y0,y1,f-h,f+h,t) if eixo=='x' else col(f-h,f+h,y0,y1,s,t_,t)) if t_-s>.01 and y1-y0>.01 else None
    for i,j,y0,y1 in sorted([(c-l/2,c+l/2,y0,y1) for e,g,c,l,y0,y1,_ in ABE if e==eixo and g==f and a<c<b]):P(k,i,0,H);P(i,j,0,y0);P(i,j,y1,H);k=j
    P(k,b,0,H)
for x0,x1,z0,z1,H,_ in PREDIO.values():
    for f in(z0,z1):parede('x',f,x0-h,x1+h,H,'concreto')
    for f in(x0,x1):parede('z',f,z0-h,z1+h,H,'concreto')
    col(x0-h,x1+h,H-.5 if H<3.5 else 3.35 if H<4 else 4.45,H,z0-h,z1+h,'concreto')
parede('z',-9,-2,8,3.3,'chapa');parede('x',3,-14,-9,3.3,'chapa');parede('z',-3,-17,-8,2.9,'chapa');parede('x',-12.4,-12,-3,2.9,'chapa');parede('z',-7,-17,-12.4,2.9,'chapa');parede('x',2,12,26,4.4,'concreto');parede('z',18,2,8,4.4,'concreto')
def folha(eixo,f,lad,s,l=1.04):                                                # porta aberta encostada na parede
    q=(h+.02,h+.06) if lad>0 else(-h-.06,-h-.02);g=eixo_(eixo,f);g(s,s+l,.01,2.05,*q,'madeira','B',22);o=(q[1],q[1]+.008) if lad>0 else(q[0]-.008,q[0])
    for y0,y1 in((.18,.92),(1.08,1.9)):
        for a,b in((s+.12,s+l/2-.05),(s+l/2+.05,s+l-.12)):g(a,b,y0,y1,*o,'madeira','',18)
for a in(('z',-9,-1,1.42),('z',-3,-1,-9.6),('z',-3,1,-14.2),('x',-12.4,1,-11.44),('z',12,1,6.4),('x',-8,-1,.86),('x',-17,1,-1.98-.5),('z',-14,1,3.4+1.1)):folha(*a)
# ---- telhados
x0,x1,z0,z1,H,_=PREDIO['casa'];bx0,bx1,tz0,tz1,cz,cy,by=x0-.55,x1+.55,z0-.6,z1+.6,(z0+z1)/2,4.6,2.98
face((bx0,by,tz1),(bx1-bx0,0,0),(0,cy-by,cz-tz1),'telha');face((bx1,by,tz0),(bx0-bx1,0,0),(0,cy-by,cz-tz0),'telha');face((bx0,by-.02,tz0),(bx1-bx0,0,0),(0,0,tz1-tz0),'madeira',7);caixa(bx0,bx1,by-.14,by,tz1-.02,tz1+.02,'madeira',d=8);caixa(bx0,bx1,by-.14,by,tz0-.02,tz0+.02,'madeira',d=8)
def oitao(x,z0,z1,y,c,mt,s):TRI.append((A(x,y,z0),A(x,y,z1),A(x,c,(z0+z1)/2),s,mt))
for s in(-1,1):oitao((x0-h if s<0 else x1+h),z0-h,z1+h,2.98,4.5,'azul',s)
x0,x1,z0,z1,H,_=PREDIO['oficina'];cz=(z0+z1)/2;face((x0-.4,H,z1+.5),(x1-x0+.8,0,0),(0,1.5,cz-z1-.5),'zinco');face((x1+.4,H,z0-.5),(x0-x1-.8,0,0),(0,1.5,cz-z0+.5),'zinco');face((x0-.4,H-.02,z0-.5),(x1-x0+.8,0,0),(0,0,z1-z0+1),'zinco',4)
for s in(-1,1):oitao((x0-h if s<0 else x1+h),z0-h,z1+h,H,H+1.42,'tijolo',s)
x0,x1,z0,z1,H,_=PREDIO['bar'];caixa(x0-h-.05,x1+h+.05,H,H+.08,z0-h-.05,z1+h+.05,'calcada','B',d=6)
# ---- chao
for x0,x1,z0,z1,mt in((-30,30,9.5,14.5,'asfalto'),(2.5,11,14.5,23,'asfalto'),(2.5,11,-23,9.5,'asfalto'),(-30,2.5,8,9.5,'calcada'),(11,30,8,9.5,'calcada'),(-30,2.5,14.5,15.3,'calcada'),(11,30,14.5,15.3,'calcada'),(1.5,2.5,15.3,23,'calcada'),(11,12,15.3,23,'calcada'),(-30,-22,3,8,'grama'),(-22,-14,-23,8,'calcada'),(-14,2.5,-23,-17,'calcada'),(-14,-12,-17,-8,'calcada'),(-14,2.5,-8,-2,'calcada'),(2,2.5,-17,-8,'calcada'),(-2,2.5,-2,8,'calcada'),(11,12,-23,8,'calcada'),(26,30,-23,8,'calcada'),(12,26,-23,-12,'calcada')):face((x0,0,z1),(x1-x0,0,0),(0,0,z0-z1),mt)
for x0,x1,z0,z1 in((-21.9,-20.6,-15,-8),(-21.9,-20.9,1,7.9),(28.7,29.9,-14,-2),(24.6,29.9,-22.9,-21.4),(-21.9,-16,-22.9,-21.8)):face((x0,.006,z1),(x1-x0,0,0),(0,0,z0-z1),'grama')   # mato nos cantos
for z in np.arange(-20.5,22,3.2):
    if not 8<z<15:face((6.68,.006,z+1.5),(.14,0,0),(0,0,-1.5),'branco',9)
for x in np.arange(3.1,10.6,.9):face((x,.006,9.3),(.5,0,0),(0,0,-2.2),'branco',9)                                                              # faixa de pedestre
# ---- quadras fechadas em volta, com fachadas
def bloco(x0,x1,z0,z1,H,mt,sem='',telha=0):
    caixa(x0,x1,0,H,z0,z1,mt,'BC'+sem,t='concreto')
    if telha:c=(z0+z1)/2;face((x0-.3,H-.05,z1+.4),(x1-x0+.6,0,0),(0,telha,c-z1-.4),'telha');face((x1+.3,H-.05,z0-.4),(x0-x1-.6,0,0),(0,telha,c-z0+.4),'telha');[oitao(x,z0,z1,H,H+telha-.05,mt,s) for x,s in((x0,-1),(x1,1))];caixa(x0-.3,x1+.3,H-.2,H-.05,z0-.42,z1+.42,'madeira',d=4)
    else:caixa(x0-.06,x1+.06,H,H+.1,z0-.06,z1+.06,'calcada','B',d=5)
def fechada(eixo,f,sg,c,l,y0,y1,tp):                                           # porta ou janela que nao abre
    g=eixo_(eixo,f);a,b=c-l/2,c+l/2;w=lambda k0,k1:(min(sg*k0,sg*k1),max(sg*k0,sg*k1));s='N' if sg>0 else 'S'
    if tp in('aco','ferrugem'):g(a,b,y0,y1,*w(0,.02),tp,s+'B',14);g(a-.08,a,y0,y1+.1,*w(0,.06),'metal',s+'B',12);g(b,b+.08,y0,y1+.1,*w(0,.06),'metal',s+'B',12);g(a-.08,b+.08,y1,y1+.36,*w(0,.26),tp,s,12)
    else:
        g(a-.07,a,y0,y1+.07,*w(0,.05),'branco',s+'B',14);g(b,b+.07,y0,y1+.07,*w(0,.05),'branco',s+'B',14);g(a,b,y1,y1+.07,*w(0,.05),'branco',s,14)
        if tp=='porta':g(a,b,y0,y1,*w(0,.03),'madeira',s+'B',20);[g(a+.1,b-.1,p,q,*w(.03,.045),'madeira',s,14) for p,q in((y0+.15,y0+.85),(y0+1.05,y1-.15))]
        else:g(a-.07,b+.07,y0-.05,y0,*w(0,.1),'granito',s,14);[g(p,q,y0,y1,*w(0,.03),'madeira',s,18) for p,q in((a,c-.01),(c+.01,b))];[g(p+.08,q-.08,y,y+.05,*w(.03,.045),'madeira',s,8) for p,q in((a,c),(c,b)) for y in np.arange(y0+.12,y1-.1,.16)]
bloco(-30,-22,-23,-11,3.5,'ocre','ON',1.5);bloco(-30,-22,-11,3,6.2,'tijolo','O')
for z,tp in((-20.6,'porta'),(-18,'j'),(-14.5,'j')):fechada('z',-22,1,z,1.0 if tp=='porta' else 1.4,0 if tp=='porta' else 1,2.1,tp)
fechada('z',-22,1,-8,2.6,0,2.4,'ferrugem');fechada('z',-22,1,-4,1,0,2.1,'porta');fechada('z',-22,1,-1.,1.4,1,2.1,'j')
for z in(-8.5,-5,-1.2):fechada('z',-22,1,z,1.4,3.9,5.1,'j')
fechada('x',3,1,-26,1.6,1,2.1,'j')
bloco(-30,-16,15.3,23,3.4,'terra','SO',1.4);bloco(-16,-6,15.3,23,6.3,'ocre','S');bloco(-6,1.5,15.3,23,3.6,'azul','S')
for x,tp in((-27,'j'),(-24.5,'porta'),(-21.8,'j'),(-3.9,'j'),(-.2,'porta')):fechada('x',15.3,-1,x,1 if tp=='porta' else 1.4,0 if tp=='porta' else 1,2.1,tp)
fechada('x',15.3,-1,-18.4,2.4,0,2.4,'aco');fechada('x',15.3,-1,-13.4,3,0,2.6,'aco');fechada('x',15.3,-1,-9.2,3,0,2.6,'ferrugem')
for x in(-14,-11,-8):fechada('x',15.3,-1,x,1.4,4,5.2,'j')
fechada('z',1.5,1,19.4,2.2,0,2.4,'aco')
bloco(12,21,15.3,23,6.1,'azul','S');bloco(21,30,15.3,23,3.5,'ocre','SL',1.4)
fechada('x',15.3,-1,14.4,2.8,0,2.6,'aco');fechada('x',15.3,-1,18.6,1,0,2.1,'porta')
for x in(14,18.6):fechada('x',15.3,-1,x,1.4,3.9,5.1,'j')
for x,tp in((23,'j'),(25.5,'porta'),(28,'j')):fechada('x',15.3,-1,x,1 if tp=='porta' else 1.4,0 if tp=='porta' else 1,2.1,tp)
fechada('z',12,-1,18,1.4,1,2.1,'j');fechada('z',12,-1,20.8,1,0,2.1,'porta')
# sacada do predio de dois andares
caixa(-15.4,-6.8,3.0,3.14,14.35,15.3,'calcada','S',d=9);col(-15.4,-6.8,3,3.14,14.35,15.3,'concreto')
def muro(x0,x1,z0,z1,H=2.9,mt='musgo'):caixa(x0,x1,0,H,z0,z1,mt,'BC',t='concreto');caixa(x0-.04,x1+.04,H,H+.07,z0-.04,z1+.04,'calcada',d=5)
muro(30,30.2,-23,15.3);muro(-30.2,-30,3,15.3);muro(-22,2.3,-23.2,-23);muro(11.2,30.2,-23.2,-23)
for z,s in((-23.1,1),(23.,-1)):                                                # fim da rua: portao de chapa
    a,b=(2.3,11.2) if s>0 else(1.5,12);caixa(a,b,.04,2.9,z-.03,z+.03,'ferrugem','B',d=12);col(a,b,0,3,z-.1,z+.1,'metal')
    for x in np.arange(a,b+.1,(b-a)/6):caixa(x-.05,x+.05,0,3,*((z+.03,z+.1) if s>0 else(z-.1,z-.03)),'metal','B',d=8)
# ---- cobertura no caminho: conteineres, tapumes, muretas
def conteiner(x0,x1,z0,z1,mt='zinco'):
    caixa(x0,x1,.12,2.6,z0,z1,mt,'',t='metal',d=12);c=lambda *a:caixa(*a,'metal','B',d=7)
    for x in(x0-.02,x1-.1):
        for z in(z0-.02,z1-.1):c(x,x+.12,0,2.64,z,z+.12)
    for y in(.06,2.52):
        for z in(z0-.02,z1-.06):c(x0+.1,x1-.1,y,y+.12,z,z+.08)
        for x in(x0-.02,x1-.06):c(x,x+.08,y,y+.12,z0+.1,z1-.1)
conteiner(2.9,8.9,-15.4,-13);conteiner(14.2,16.6,-21.4,-15.4,'ferrugem');conteiner(19,25,-21.6,-19.2);conteiner(-29.6,-23.6,4.2,6.6,'ferrugem')
def tapume(x0,x1,z0,z1,H=2.2):caixa(x0,x1,0,H,z0,z1,'madeira','B',t='madeira',d=12)
tapume(-14.05,-13.98,10.9,14.4);tapume(15,15.07,8.2,11.6);tapume(-19.5,-14.1,-9.05,-8.98)
for x in(10.9,12.6,14.3):caixa(-13.98,-13.9,0,2.2,x,x+.08,'madeira','BO',d=8)
for x0,x1,z0,z1,H,mt in((-21.9,-18.6,-1.6,-1.4,1.15,'tijolo'),(-17.6,-14.2,2.6,2.8,1.15,'tijolo'),(-18.4,-18.2,-16,-13.4,1.15,'tijolo'),(-6.5,-3.6,-20.2,-20,1.1,'tijolo'),(28,30,2,2.2,1.2,'tijolo'),(26.1,28,-9,-8.8,1.2,'tijolo'),(-9.5,-6.6,-5.2,-5,1.0,'tijolo')):caixa(x0,x1,0,H,z0,z1,mt,'BC',t='concreto',d=18);caixa(x0-.02,x1+.02,H,H+.05,z0-.02,z1+.02,'calcada',d=10)
# ---- toldos
def toldo(x0,x1,z0,z1,y0,y1,mt):                                               # sobe de (z0,y0) ate (z1,y1) ou no eixo x se z0>z1
    face((x0,y0,z1),(x1-x0,0,0),(0,y1-y0,z0-z1),mt);face((x0,y1-.012,z0),(x1-x0,0,0),(0,y0-y1,z1-z0),mt);face((x0,y0-.22,z1),(x1-x0,0,0),(0,.22,0),mt);face((x1,y0-.22,z1-.004),(x0-x1,0,0),(0,.22,0),mt)
toldo(-5.9,-2.7,8.08+.34,10.0,2.55,2.95,'lona')
face((-.0,2.5,6.6),(0,0,-3.2),(-1.58,.45,0),'lona2');face((-1.58,2.94,6.6),(0,0,-3.2),(1.58,-.45,0),'lona2');face((0,2.28,6.6),(0,0,-3.2),(0,.22,0),'lona2');face((-.004,2.28,3.4),(0,0,3.2),(0,.22,0),'lona2')
# ---- barracas da feira
def barraca(x,z,mt,w=2.4,p=1.5):
    for a in(-w/2,w/2-.05):
        for b in(-p/2,p/2-.05):caixa(x+a,x+a+.05,0,2.25,z+b,z+b+.05,'madeira','B',d=6)
    caixa(x-w/2,x+w/2,.78,.83,z-p/2+.1,z+p/2-.1,'madeira','',d=16);caixa(x-w/2+.04,x+w/2-.04,.2,.78,z-p/2+.12,z+p/2-.12,mt,'BC',d=10);col(x-w/2,x+w/2,0,.84,z-p/2+.1,z+p/2-.1,'madeira')
    toldo(x-w/2-.15,x+w/2+.15,z,z+p/2+.25,2.2,2.6,mt);z2=z-p/2-.25;face((x+w/2+.15,2.2,z2),(-w-.3,0,0),(0,.4,z-z2),mt);face((x+w/2+.15,2.588,z),(-w-.3,0,0),(0,-.4,z2-z),mt);face((x+w/2+.15,1.98,z2),(-w-.3,0,0),(0,.22,0),mt);face((x-w/2-.15,1.98,z2+.004),(w+.3,0,0),(0,.22,0),mt)
FEIRA=[(4.1,-1.2,'lona'),(4.1,-4.4,'lona2'),(9.5,-2.6,'lona2'),(9.5,-6.2,'lona'),(4.1,-8.2,'lona'),(9.6,1.6,'lona2')]
for q in FEIRA:barraca(*q)
# ---- balcao do bar, bancada da cozinha, bancadas da oficina
caixa(-7.35,-6.75,0,1.02,-1.0,4.2,'azulejo','BC',t='concreto');caixa(-7.42,-6.65,1.02,1.07,-1.05,4.25,'granito',d=26)
caixa(-13.9,-13.3,0,.86,-1.9,2.7,'branco','BOC',t='madeira');caixa(-13.92,-13.25,.86,.9,-1.92,2.75,'granito','O',d=26)
caixa(-8.9,-8.6,1.2,1.24,1.5,5.0,'madeira','O',d=16);caixa(-8.9,-8.6,1.65,1.69,1.5,5.0,'madeira','O',d=16);caixa(-8.9,-8.6,2.1,2.14,1.5,5.0,'madeira','O',d=16)
caixa(12.1,12.75,.82,.88,-2.6,1.2,'madeira','',t='madeira',d=20);col(12.1,12.75,.1,.82,-2.6,1.2,'vazado')
for z in(-2.5,-.7,1.1):caixa(12.15,12.7,0,.82,z-.04,z+.04,'metal','BC',d=8)
for x in(15.2,22.8):                                                            # colunas e vigas da oficina
    for z in(-9.4,-3.2):caixa(x-.1,x+.1,0,4.3,z-.1,z+.1,'metal','BC',t='metal',d=12)
for z in(-9.4,-3.2):caixa(12.1,25.9,4.12,4.36,z-.08,z+.08,'metal','LO',d=7)
CLARA=[(15.2,-6.4,1.2,3.4),(22.8,-6.4,1.2,3.4),(19,-.6,3.4,1.2)]                  # telha translucida: x,z,largura,profundidade
# elevador de carro: carro coberto em cima do fosso, visto como volume baixo
caixa(17.3,20.7,0,.012,-9.3,-3.9,'metal','B',d=8)
# ---- fora do alcance: silhueta do bairro
for x0,x1,z0,z1,al,mt in((-24,-12,-34,-26,5.8,'azul'),(-9,1,-33,-27,3.4,'terra'),(3,13,-36,-29,6.4,'ocre'),(15,27,-33,-26,3.6,'tijolo'),(33,41,-20,-10,6,'terra'),(33,42,-7,3,3.6,'azul'),(33,43,6,18,6.2,'ocre'),(-43,-34,4,16,6,'azul'),(-4,8,27,36,6.2,'tijolo'),(10,20,28,37,3.6,'terra')):
    caixa(x0,x1,0,al,z0,z1,mt,'BC',d=3);m=(z0+z1)/2;face((x0-.4,al-.1,z1+.4),(x1-x0+.8,0,0),(0,1.6,m-z1-.4),'telha',3);face((x1+.4,al-.1,z0-.4),(x0-x1-.8,0,0),(0,1.6,m-z0+.4),'telha',3);[oitao(x,z0,z1,al-.1,al+1.4,mt,s) for x,s in((x0,-1),(x1,1))]
face((-60,-.03,60),(120,0,0),(0,0,-120),'calcada',1)
LUZES=[(-5.2,2.9,1),(-5.2,2.9,5.4),(-11.5,2.9,.5),(-11.5,2.9,5.6),(-.5,2.6,-12.4),(-7.6,2.6,-10.2),(-9.6,2.6,-14.8),(-5,2.6,-14.8),(15,3.3,5.2),(22,3.3,5),(19,3.5,-9.8)]
