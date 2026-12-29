# fios, canos, roupas, caixas d'agua, antenas, postes, traves, corrimaos e arvores, a partir das listas da planta
log("fios, canos, roupas,",sum(map(len,P3))//3)
def fio(a,b,cai,r=.011,n=5,u=FERRO):
    a,b=np.array(a,float),np.array(b,float);p=[a+(b-a)*k/n-np.array([0,cai*4*(k/n)*(1-k/n),0]) for k in range(n+1)]
    for q,v in zip(p,p[1:]):tubo(q,v,r,u,3)
rs=np.random.RandomState(4);ROUPA=[lisa('r%d'%i,c,.95) for i,c in enumerate(((.90,.88,.84),(.16,.30,.66),(.80,.16,.16),(.96,.74,.22),(.28,.62,.44),(.88,.42,.60),(.20,.62,.72)))];BRANCA=lisa('ant',(.72,.72,.70),.5);PRETA=lisa('preta',(.05,.05,.055),.5);PVC=lisa('pvc',(.56,.34,.20),.6);CINZA=lisa('cz',(.55,.55,.53),.6)
for a,b,c,r in pl.FIOS:fio(a,b,c,r,5 if np.linalg.norm(np.subtract(b,a))>3 else 3,PRETA)
for a,b,r,k in pl.CANOS:
    tubo(a,b,r,(BRANCA,PVC,CINZA)[k],5)
    if abs(a[1]-b[1])>2.5:tubo(np.array(a)+[0,1.4,0],np.array(a)+[0,1.52,0],r*1.35,(BRANCA,PVC,CINZA)[k],5)
def roupa(a,b,n):
    a,b=np.array(a,float),np.array(b,float);L_=np.linalg.norm(b-a);d=(b-a)/L_;fio(a,b,.05*L_/3,.004,4,BRANCA);k=.12
    while k<L_-.3 and n>0:
        w=min(rs.uniform(.35,.8),L_-k-.05);h_=rs.uniform(.4,.95);u=k/L_;s=np.array([-d[2],0,d[0]]);p=a+d*k-[0,.05*L_/3*4*u*(1-u),0];c=ROUPA[rs.randint(7)];m=5;t=rs.uniform(0,6);P_=[];F=[]
        for i in range(m+1):
            o=s*.045*np.sin(i*1.9+t);P_+=[p+d*w*i/m,p+d*w*i/m+o*.7-[0,h_*.55,0],p+d*w*i/m+o*1.3-[0,h_*(1-.05*np.sin(i*1.3+t)),0]]
        for i in range(m):
            for j in(0,1):q=i*3+j;F+=[(q,q+1,q+4),(q,q+4,q+3)]
        malha(P_,F,c);malha(P_,[(x,z,y) for x,y,z in F],c);k+=w+rs.uniform(.05,.3);n-=1
for a,b,n in pl.PANOS:roupa(a,b,n)
def caixadagua(x,z,y,r=.62,pes=1):
    if pes:[bloco(x-r*.8+q,x-r*.8+q+.12,y,y+.5,z-r*.8,z+r*.8,CONC) for q in(0,r*1.6-.12)];y+=.5
    gira([(.80,y,0),(1,y+.95,0),(1.05,y+.95,0),(1.05,y+1.02,0),(.5,y+1.22,0),(.001,y+1.25,0)],x,z,r,r,AZ if rs.rand()<.8 else CINZA,14)
def antena(x,z,y):
    tubo((x,y-.8,z),(x,y+.8,z),.02,FERRO,4);c=np.array([x,y+.95,z]);n=np.array([-.35,.55,-.75]);n/=np.linalg.norm(n);s=np.cross(n,[0,1,0]);s/=np.linalg.norm(s);t=np.cross(s,n);p=[c-n*.08]+[c+.27*(s*cos(j*pi/5)+t*sin(j*pi/5)) for j in range(10)];f=[(0,1+j,1+(j+1)%10) for j in range(10)];malha(p,f,BRANCA);malha(p,[(a,c_,b) for a,b,c_ in f],BRANCA);tubo(c-n*.05,c+n*.22,.008,FERRO,3)
for x,z,y,r,k in pl.TOPO:
    if k=='c':caixadagua(x,z,y,r)
    elif k=='m':tubo((x,y,z),(x,y+r+.05,z),.022,FERRO,4)
    else:[tubo((x+a,y-.1,z+b),(x+a+rs.uniform(-.06,.06),y+rs.uniform(.5,1.),z+b+rs.uniform(-.06,.06)),.008,FERRO,3) for a,b in((-.05,-.05),(.05,.05),(.05,-.05))]
for x,z,y in pl.ANTENAS:antena(x,z,y)
for x,z,y,r in pl.EXTRA['tanques']:caixadagua(x,z,y,r,0)
for x,y,z,a,trafo in pl.POSTES:
    gira([(1.25,y,0),(1.,y+4,0),(.75,y+7.4,0),(.001,y+7.42,0)],x,z,.12,.12,CONC,8);ex,ez=cos(a)*.75,sin(a)*.75;tubo((x-ex,y+7.,z-ez),(x+ex,y+7.,z+ez),.05,CONC,4)
    if trafo:gira([(1,y+5.7,0),(1.05,y+5.8,0),(1.05,y+6.5,0),(.6,y+6.6,0),(.001,y+6.61,0)],x+.36,z,.24,.24,CONC,10)
    for k in range(3):r=.16+.05*k;c=np.array([x+.14,y+4.6+.16*k,z+.05*k]);p=[c+[0,r*cos(j*pi/5),r*sin(j*pi/5)] for j in range(11)];[tubo(q,v,.012,PRETA,3) for q,v in zip(p,p[1:])]
for a,b in pl.CORR:
    a,b=np.array(a),np.array(b);tubo(a,b,.024,AZ,6);n=max(2,int(np.linalg.norm(b-a)/1.1));q=np.array([0,.0,0]);[tubo(a*(1-k/n)+b*k/n,a*(1-k/n)+b*k/n-[0,.9,0],.018,AZ,5) for k in range(n+1)];tubo(a-[0,.42,0],b-[0,.42,0],.014,AZ,4)
for x0,x1,z,y,s in pl.EXTRA['traves']:
    for x in(x0,x1):tubo((x,y,z+s*.7),(x,y+2.,z+s*.7),.045,BRANCA,6);tubo((x,y+2.,z+s*.7),(x,y,z),.02,BRANCA,4);col(x-.05,x+.05,y,y+2,z+s*.7-.05,z+s*.7+.05,'metal')
    tubo((x0,y+2,z+s*.7),(x1,y+2,z+s*.7),.045,BRANCA,6)
# copas: o arbusto do conjunto, varias vezes maior, fincado entre as casas
log("copas: o arbusto do ",sum(map(len,P3))//3)
p0,u0,n0=MOD['shrub_03']
for x,y,z,e in pl.EXTRA['arvores']:
    g=rs.uniform(0,6.28);s=e*rs.uniform(2.6,3.4);R=np.array([[cos(g),0,sin(g)],[0,1,0],[-sin(g),0,cos(g)]]);poe((p0*[s,s*rs.uniform(1.,1.5),s])@R.T+[x,y,z],u0,n0@R.T)
# garrafas do bar, bandeirinhas e pipas
log("garrafas do bar, ban",sum(map(len,P3))//3)
GARRAFA=[(-3.72+.17*k,7.12,-4.32) for k in range(9)]
for x,y,z in GARRAFA:gira([(1,y,0),(1,y+.17,0),(.36,y+.23,0),(.36,y+.29,0),(.001,y+.295,0)],x,z,.036,.036,GARR[rs.randint(3)],6)
bloco(-3.85,-2.1,7.08,7.12,-4.42,-4.22,CINZA)
for (xa,ya,za),(xb,yb,zb) in(((-41.3,10.2,-16.5),(-26.7,10.4,-11.5)),((-41.3,10.3,-10.5),(-26.7,10.2,-17.5)),((-4.2,4.6,40.),(6.2,4.8,43.6)),((-3.8,9.6,-4.2),(1.8,9.7,.2)),((28.2,12.6,-10.),(37.8,12.2,-15.6)),((-6.8,16.4,-40.),(2.8,16.4,-44.)),((-39.3,5.4,26.),(-36.7,5.6,23.)),((-18,4.6,38),(-14,4.8,41))):
    a0,b0=np.array([xa,ya,za]),np.array([xb,yb,zb]);L_=np.linalg.norm(b0-a0);P_=lambda t:a0+(b0-a0)*t-[0,1.9*t*(1-t)*L_/13,0];n=int(L_/.36)
    for k in range(n):
        a,b=P_(k/n),P_((k+1)/n);tubo(a,b,.004,FERRO,3);m=(a+b)/2;w=(b-a)*.36;d=np.array([.0,-.27,.05*sin(k*1.7)]);q=[m-w,m+w,m+w+d,m+d*.68,m-w+d];malha(q+q,[(0,3,1),(1,3,2),(0,4,3),(5,6,8),(6,7,8),(5,8,9)],BAND[k%4])
for x,y,z,c,s in((-20,27,-26,0,.6),(14,31,-34,1,.65),(-44,24,-16,2,.6),(46,27,-22,3,.6),(-6,26,20,0,.6),(40,24,-2,2,.55)):
    p=np.array([x,y,z]);q=[p+[0,s,0],p+[s*.75,0,.1],p-[0,s,0],p-[s*.75,0,-.1]];malha(q,[(0,2,1),(0,3,2)],BAND[c]);malha(q,[(0,1,2),(0,2,3)],BAND[c]);r=[p-[0,s,0]+[.12*sin(k*1.4),-.35*k,.1*k*.3] for k in range(8)];[tubo(a,b,.02,BAND[(c+1)%4],3) for a,b in zip(r,r[1:])]
# lampadas penduradas
log("lampadas penduradas",sum(map(len,P3))//3)
for x,y,z,_ in pl.LUZES:tubo((x,y+.18,z),(x,y+.02,z),.01,FERRO,3)
