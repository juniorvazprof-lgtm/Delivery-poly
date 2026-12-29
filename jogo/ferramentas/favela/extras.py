# o que da cara de favela: emaranhado de fios, caixas d'agua, antenas, varais, vergalhoes, pipas, traves e alambrado
def fio(a,b,cai,r=.011,n=6,u=FERRO):
    a,b=np.array(a,float),np.array(b,float);p=[a+(b-a)*k/n-np.array([0,cai*4*(k/n)*(1-k/n),0]) for k in range(n+1)]
    for q,v in zip(p,p[1:]):tubo(q,v,r,u,3)
rs=np.random.RandomState(4);ch=lambda x,z:pl.chao(x,z) or 0;ROUPA=[lisa('r%d'%i,c,.95) for i,c in enumerate(((.90,.88,.84),(.20,.34,.62),(.75,.20,.20),(.95,.75,.30),(.35,.60,.45),(.85,.55,.65)))];BRANCA=lisa('ant',(.72,.72,.70),.5);PRETA=lisa('preta',(.05,.05,.055),.5)
def poste(x,z,a=.0,trafo=0):
    y=ch(x,z);gira([(1.25,y,0),(1.,y+4,0),(.75,y+7.4,0),(.001,y+7.42,0)],x,z,.12,.12,CONC,8);pl.col(x-.12,x+.12,y,y+7,z-.12,z+.12,'concreto');ex,ez=cos(a)*.75,sin(a)*.75;tubo((x-ex,y+7.,z-ez),(x+ex,y+7.,z+ez),.05,CONC,4)
    if trafo:gira([(1,y+5.7,0),(1.05,y+5.8,0),(1.05,y+6.5,0),(.6,y+6.6,0),(.001,y+6.61,0)],x+.36,z,.24,.24,CONC,10)
    for k in range(3):                                                          # rolos de fio pendurados
        r=.16+.05*k;c=np.array([x+.14,y+5.0+.16*k,z+.05*k]);p=[c+[0,r*cos(j*pi/5),r*sin(j*pi/5)] for j in range(11)];[tubo(q,v,.012,PRETA,3) for q,v in zip(p,p[1:])]
    return np.array([x,y,z])
PO=[poste(-2.6,21.3,0),poste(-2.35,15.25,0,1),poste(2.35,9.9+.0,0),poste(1.35,.6,0,1),poste(1.5,-4.1,0),poste(12.5,-11.35,0),poste(-9.6,-11.4,0)];PV=[poste(-17.45,15.3,1.5),poste(-9.85,5.75+2.05,0),poste(-13.6,-4.0,0,1)];PL_=[poste(14.75,15.4,1.5,1),poste(18.05,5.7,0),poste(14.75,-3.6,0)]
def leva_fios(p,q,n=7):
    for k in range(n):o=np.array([rs.uniform(-.65,.65),rs.uniform(4.9,7.05),0]);o2=np.array([rs.uniform(-.65,.65),rs.uniform(4.9,7.05),0]);fio(p+o,q+o2,rs.uniform(.15,.7),rs.choice([.009,.012,.018]),6,PRETA)
for a,b in((0,1),(1,2),(2,3),(3,4),(4,5),(4,6)):leva_fios(PO[a],PO[b],8 if a<4 else 5)
leva_fios(PO[1],PV[0],6);leva_fios(PV[0],PV[1],4);leva_fios(PV[1],PV[2],5);leva_fios(PV[2],PO[4],5);leva_fios(PO[1],PL_[0],6);leva_fios(PL_[0],PL_[1],6);leva_fios(PL_[1],PL_[2],6);leva_fios(PL_[2],PO[4],6);leva_fios(PO[2],PV[1],5)
# gatos: dos postes ate as casas
for p in PO+PV+PL_:
    for k in range(6):
        a=rs.uniform(0,6.28);d=rs.uniform(1.5,6.);x,z=p[0]+d*cos(a),p[2]+d*sin(a);t,w=pl.topo(x,z)
        if not w and p[1]+3<t<14:fio(p+[0,rs.uniform(5,6.6),0],(x,t+.1,z),rs.uniform(.1,.4),.009,5,PRETA)
# lajes: caixa d'agua azul, antena, vergalhao espetado nos cantos, varal
def caixadagua(x,z,y,r=.62):
    [bloco(x-r*.8+q,x-r*.8+q+.12,y,y+.5,z-r*.8,z+r*.8,CONC) for q in(0,r*1.6-.12)];y+=.5;gira([(.80,y,0),(1,y+.95,0),(1.05,y+.95,0),(1.05,y+1.02,0),(.5,y+1.22,0),(.001,y+1.25,0)],x,z,r,r,AZ,12)
def antena(x,z,y):
    tubo((x,y,z),(x,y+.8,z),.02,FERRO,4);c=np.array([x,y+.95,z]);n=np.array([-.35,.55,-.75]);n/=np.linalg.norm(n);s=np.cross(n,[0,1,0]);s/=np.linalg.norm(s);t=np.cross(s,n);p=[c-n*.08]+[c+.24*(s*cos(j*pi/5)+t*sin(j*pi/5)) for j in range(10)];f=[(0,1+j,1+(j+1)%10) for j in range(10)];malha(p,f,BRANCA);malha(p,[(a,c_,b) for a,b,c_ in f],BRANCA);tubo(c-n*.05,c+n*.22,.008,FERRO,3)
def varal(a,b,n):
    a,b=np.array(a,float),np.array(b,float);fio(a,b,.12,.005,6,BRANCA);d=(b-a)/np.linalg.norm(b-a);k=.3
    while k<np.linalg.norm(b-a)-.8:
        w=rs.uniform(.35,.75);h_=rs.uniform(.45,.95);u=k/np.linalg.norm(b-a);p=a+d*k-[0,.12*4*u*(1-u)+.0,0];q=[p,p+d*w,p+d*w-[0,h_,0]+np.array([d[2],0,d[0]])*.05,p-[0,h_*rs.uniform(.93,1),0]+np.array([d[2],0,d[0]])*.08];c=ROUPA[rs.randint(6)];malha(q,[(0,2,1),(0,3,2)],c);malha(q,[(0,1,2),(0,2,3)],c);k+=w+rs.uniform(.05,.25)
for x0,x1,z0,z1,y,tp in pl.TOPO:
    if tp=='longe':
        if rs.rand()<.7:caixadagua((x0+x1)/2,z1-1.,y,.7)
        continue
    if tp=='c':caixadagua(x0+1.3,z0+1.4,y,.72);caixadagua(x0+2.9,z0+1.3,y,.6) if x1-x0>5 and rs.rand()<.5 else None
    elif rs.rand()<.55:caixadagua(x1-1.2,z0+1.2,y,.65)
    for q in range(2):antena(rs.uniform(x0+.5,x1-.5),z1-.3,y+rs.uniform(.3,.7))
    for x in(x0+.12,x1-.12):
        for z in(z0+.12,z1-.12):
            if rs.rand()<.7:[tubo((x+a,y,z+b),(x+a+rs.uniform(-.06,.06),y+rs.uniform(1.2,1.7),z+b+rs.uniform(-.06,.06)),.008,FERRO,3) for a,b in((-.05,-.05),(.05,.05),(.05,-.05))]
    if x1-x0>5 and rs.rand()<.6:tubo((x0+.6,y,z1-1.2),(x0+.6,y+1.9,z1-1.2),.02,FERRO,4);tubo((x1-.6,y,z1-1.2),(x1-.6,y+1.9,z1-1.2),.02,FERRO,4);varal((x0+.6,y+1.85,z1-1.2),(x1-.6,y+1.85,z1-1.2),6)
varal((-7.6,6.75,-3.2),(-3.3,6.75,-3.4),5);tubo((-7.6,4.8,-3.2),(-7.6,6.8,-3.2),.02,FERRO,4);tubo((-3.3,4.8,-3.4),(-3.3,6.8,-3.4),.02,FERRO,4);varal((-20,4.3,12.6),(-17.8,4.4,12.9),3);varal((-14.8,4.2,13.1),(-13,4.3,13.),2);varal((-8,5.6,14.5),(-6.2,5.7,14.4),2);varal((5.8,5.9,3.4),(8,6.,3.2),3);varal((-6,8.4,-11),(-5.6,8.3,-13),3);varal((8,5.2,10.6),(9.8,5.1,10.8),2);varal((-6.6,8.2,-5.8),(-6.4,8.3,-3.8),2);varal((-16,5.9,2.6),(-13.8,6.0,2.4),3);varal((-12,8.3,-8.8),(-9.8,8.2,-9.2),3)
# churrasqueira de tambor na laje
tubo((-4.6,5.55,-1.9),(-3.7,5.55,-1.9),.26,PRETA,10);[tubo((x,4.8,z),(x,5.45,-1.9),.015,FERRO,4) for x in(-4.5,-3.8) for z in(-2.15,-1.65)]
# frutas, garrafas
ph=(1+5**.5)/2;IV=np.array([(-1,ph,0),(1,ph,0),(-1,-ph,0),(1,-ph,0),(0,-1,ph),(0,1,ph),(0,-1,-ph),(0,1,-ph),(ph,0,-1),(ph,0,1),(-ph,0,-1),(-ph,0,1)])/((1+ph*ph)**.5);IF=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
for i,(x,z,_) in enumerate(pl.FEIRA):
    for j,k in enumerate((-.72,-.18,.36,.86)):
        c=FRUTA[(i+j)%4];r=.045 if (i+j)%4!=3 else .055
        for a in range(3):
            for b in range(4):malha(IV*r+[x+k-.11+a*.11+rs.uniform(-.015,.015),ch(x,z)+1.03+rs.uniform(-.01,.035),z+(.1 if i%2 else -.1)-.16+b*.105+rs.uniform(-.015,.015)],IF,c)
for y in(3.64,4.09,4.54):
    for z in np.arange(2.5,4.65,.115):
        if rs.rand()<.86:e=rs.uniform(.85,1.1);gira([(1,0+y,0),(1,y+.17*e,0),(.36,y+.23*e,0),(.36,y+.29*e,0),(.001,y+.295*e,0)],14.2+rs.uniform(-.03,.03),z,.036,.036,GARR[rs.randint(3)],6)
# bandeirinhas no largo e na rua, pipas no ceu
for (xa,ya,za),(xb,yb,zb) in(((-8,6.6,3.4),(2.6,6.2,4.4)),((-8,6.4,8.6),(2.6,6.6,7.4)),((5.8,5.6,7.),(8,5.4,7.6)),((-3.2,7.4,-13.4),(-1,7.2,-13.8)),((-8.,4.8,16.),(2,5.2,20.8)),((8,4.8,16),(-2,5.,20.8))):
    a0,b0=np.array([xa,ya,za]),np.array([xb,yb,zb]);L_=np.linalg.norm(b0-a0);P_=lambda t:a0+(b0-a0)*t-[0,1.9*t*(1-t)*L_/13,0];n=int(L_/.36)
    for k in range(n):
        a,b=P_(k/n),P_((k+1)/n);tubo(a,b,.004,FERRO,3);m=(a+b)/2;w=(b-a)*.36;d=np.array([.0,-.27,.05*sin(k*1.7)]);q=[m-w,m+w,m+w+d,m+d*.68,m-w+d];malha(q+q,[(0,3,1),(1,3,2),(0,4,3),(5,6,8),(6,7,8),(5,8,9)],BAND[k%4])
for x,y,z,c,s in((-7,17,-16,0,.55),(6,21,-20,1,.6),(-14,15,-6,2,.5),(12,18,-12,3,.55),(3,15,-30,0,.6)):
    p=np.array([x,y,z]);q=[p+[0,s,0],p+[s*.75,0,.1],p-[0,s,0],p-[s*.75,0,-.1]];malha(q,[(0,2,1),(0,3,2)],BAND[c]);malha(q,[(0,1,2),(0,2,3)],BAND[c]);r=[p-[0,s,0]+[.12*sin(k*1.4),-.35*k,.1*k*.3] for k in range(8)];[tubo(a,b,.02,BAND[(c+1)%4],3) for a,b in zip(r,r[1:])]
# traves, alambrado e corrimaos
for x,s in((-12.4,1),(12.4,-1)):
    for z in(-19.4,-16.6):tubo((x,4.8,z),(x,6.9,z),.045,BRANCA,6);pl.col(x-.05,x+.05,4.8,6.9,z-.05,z+.05,'metal');tubo((x,6.9,z),(x-s*.7,4.8,z),.02,BRANCA,4)
    tubo((x,6.9,-19.4),(x,6.9,-16.6),.045,BRANCA,6)
for x0,x1,z,y0,y1 in pl.ALAMB:
    for x in np.arange(x0,x1+.1,2.8):tubo((x,y0,z),(x,y1,z),.03,FERRO,5)
    for y in(y0+.05,(y0+y1)/2,y1):tubo((x0,y,z),(x1,y,z),.018,FERRO,4)
    H_=y1-y0
    for x in np.arange(x0,x1-H_*.0,.42):
        b=min(x+H_,x1);a=max(x-H_,x0);[tubo((x,y0,z),(q,y0+abs(q-x),z),.006,FERRO,3) for q in(a,b) if abs(q-x)>.02]
for a,b in pl.CORR:
    tubo(a,b,.026,AZ,6);tubo(np.array(a)-[0,.45,0],np.array(b)-[0,.45,0],.016,AZ,5);n=max(2,int(abs(a[2]-b[2])/1.2));[tubo(np.array(a)*(1-k/n)+np.array(b)*k/n,np.array(a)*(1-k/n)+np.array(b)*k/n-[0,.95,0],.022,AZ,5) for k in range(n+1)]
