# conteudo das areas, coberturas sobre os becos, fios, objetos, pontos de ronda e rotas (executado dentro de planta.py)
BO=CHAO.boundary;CL=tr.CLARO;AY={k:tr.nivel((q[0]+q[2])/2,(q[1]+q[3])/2) for k,q in SALAS.items()}
def mv(n,x,z,g=0,h=0,e=1,c=None):P.append((n,x,z,g,alt(x,z)+h,e,c))
def enc(x,z,n,dist,e=1,h=0,c=None,g=0):                                          # encosta na parede mais perto e vira de frente para o beco
    q=BO.interpolate(BO.project(Point(x,z)));v=np.array([x-q.x,z-q.y]);l=np.hypot(*v)
    if l<1e-6:return
    v/=l;mv(n,q.x+v[0]*dist,q.y+v[1]*dist,degrees(atan2(*v))+g,h,e,c)
def corpo(x,z):P_=Point(x,z);return min(CORPO,key=lambda c:c[0].distance(P_)+(0 if c[3]>.8 else 9))
def cobre(x,z,L=2.4,mt='tijolo',H=2.5,chapa=0,luz=0):                             # comodo (ou chapa) atravessado por cima do beco
    g,o,d,Lc,h0,h1,l,v,w=corpo(x,z);s=float(np.clip((x-o[0])*d[0]+(z-o[1])*d[1],0,Lc));L=min(L,Lc);s=float(np.clip(s,L/2,Lc-L/2));a,b=o+d*(s-L/2),o+d*(s+L/2);y=max(alt(*a),alt(*b))+H
    t=np.array([d[1],-d[0]]);B_=Q(b-t*w/2,b+t*w/2);t=-t;F_=Q(a-t*w/2,a+t*w/2)
    if chapa:
        for F in(B_,):F.cx(-.04,w+.04,y,y+.03,-L,0,'zinco','',10);F.cx(-.04,w+.04,y-.09,y,-.09,0,'madeira','',8);F.cx(-.04,w+.04,y-.09,y,-L,-L+.09,'madeira','',8)
        return
    B_.cx(0,w,y,y+PE,-L,0,mt,'DEC',13)
    for F in(B_,F_):
        F.cx(0,w,y-.16,y,-.14,0.02,'concreto','C',8);PAREDES.append((*F.o,*(F.o+F.t*w),round(y,2),round(y+PE,2),'concreto'))
        if w>1.2:fechada(F,w/2,min(1.1,w-.5),y+.95,y+1.95,'j',1)
    g2=Polygon([a+t*w/2,b+t*w/2,b-t*w/2,a-t*w/2]);tampa(g2,y+PE,'concreto',5)
    if luz:m=(a+b)/2;LUZES.append((m[0],y-.16,m[1],22))
# coberturas: a faixa de sombra avisa que vem uma curva
cobre(-16,-3.4,3,'terra',luz=1);cobre(-23.8,-14,1.8,H=2.6,chapa=1);cobre(-21.6,-11.6,1.6,H=2.55,chapa=1);cobre(12.6,-9,1.6,H=2.7,chapa=1);cobre(16,-12,.1) if 0 else None
cobre(22,-30.6,2.6,'rosa',luz=1);cobre(-19,-36,2.8,'verde',H=2.8,luz=1);cobre(4,-28,.1) if 0 else None;cobre(0,-8,2.6,'azul',H=2.7,luz=1);cobre(-5.,7,2.6,'tijolo',H=2.7,luz=1);cobre(-4.6,29,2.2,'reboco',H=2.6);cobre(-17,16,2.2,'tijolo',luz=1);cobre(33.4,14,2.8,'verde',H=2.6,luz=1);cobre(6,16,1.8,'celeste',H=2.6,luz=1);cobre(38,2,.1) if 0 else None
cobre(-36,9,2.6,'branco',H=2.8,luz=1);cobre(-23,36.5,3.,'tijolo',H=2.9,luz=1);cobre(17.5,35,2.4,'reboco',H=2.7,luz=1);cobre(28,18,1.6,H=2.6,chapa=1);cobre(34,2.6,2.,'tijolo',H=2.6);cobre(-28.4,25,.1) if 0 else None;cobre(-34,24.4,.1) if 0 else None
# quadra A
y=AY['quadra'];x0,z0,x1,z1=SALAS['quadra']
for k,(a,h) in enumerate(((x0+2.,.42),(x0+1.35,.84),(x0+.7,1.26))):caixa(x0,a,y+(0 if k==0 else .42*k),y+h,-18,-12,'concreto','BO'[0],None,13)
COL.append(([x0,y,-18],[x0+2,y+1.26,-12],'concreto'))
def risca(x0,z0,x1,z1,y,mt='branco',w=.08):F=Q((x0,z0),(x1,z1));quad(F.p(0,y+.006,w/2),F.p(F.L,y+.006,w/2)-F.p(0,y+.006,w/2),F.p(0,0,-w)-F.p(0,0,0),mt,8)
for q in((-39,-18.6,-27,-18.6),(-39,-9.4,-27,-9.4),(-39,-18.6,-39,-9.4),(-27,-18.6,-27,-9.4),(-39,-14,-27,-14)):risca(*q,y)
for k in range(20):a,b=k*np.pi/10,(k+1)*np.pi/10;risca(-33+1.6*np.cos(b),-14+1.6*np.sin(b),-33+1.6*np.cos(a),-14+1.6*np.sin(a),y)
EXTRA={'traves':[(-31.6,-28.8,-18.75,y,1),(-39.0,-36.4,-9.25,y,-1)],'tanques':[],'arvores':[]}
CX,CX2,B1,T1,T2,TB,VS,CD,MT,PL,PN='wooden_crate_01','wooden_crate_02','concrete_road_barrier_02','barrel_03','Barrel_01','trashbag','potted_plant_04','plastic_monobloc_chair_01','painted_wooden_table','plastic_crate_02','old_tyre'
for x,e,g in((-29.5,1.9,2),(-28.5,1.8,-6),(-27.55,1.8,5)):mv(CX2,x,-10.35,g,0,e,'madeira')
mv(CX,-28.6,-10.3,12,.82,1.6,'madeira');mv(B1,-36.6,-14.6,88,0,1,'concreto');mv(B1,-30.6,-14.9,84,0,1,'concreto');mv(T1,-27.,-18.4,0,0,1,'metal');mv(T2,-27.1,-17.7,40,0,1,'metal');mv('dirty_football',-34.4,-12.2,0,.11,1);enc(-38,-18.9,'painted_wooden_bench',.4,1.1,0,'madeira')
[enc(x,z,VS,.35,1.4) for x,z in((-31.9,-9.1),(-41.3,-11),(-26.7,-12))]
# laje B: parapeito, caixa d'agua, churrasqueira, varal
y=AY['laje']
for c in CASAS:
    if c.g.distance(LAJE)<.05:
        I=c.g.buffer(.03).intersection(LAJE.boundary)
        for l in getattr(I,'geoms',[I]):
            if l.geom_type!='LineString' or l.length<.1:continue
            q=np.array(l.coords)
            for a,b in zip(q,q[1:]):
                if np.hypot(*(b-a))<.08:continue
                F=Q(a,b);m=F.p(F.L/2,0,.3)
                if not LAJE.contains(Point(m[0],m[2])):F=Q(b,a)
                if c.top<y+.9 and not CHAO.buffer(-.05).contains(Point(*F.p(F.L/2,0,-.3)[[0,2]])):
                    F.cx(0,F.L,c.top-.3,y+.95,-.13,0,'tijolo','B',14);F.cx(0,F.L,y+.95,y+1.0,-.15,.02,'concreto','',9);PAREDES.append((*F.o,*(F.o+F.t*F.L),round(y-.5,2),round(y+1.,2),'tijolo'))
caixa(35,36.4,y,y+.9,-16,-14.6,'tijolo','B',None,14);COL.append(([35,y,-16],[36.4,y+2.1,-14.6],'concreto'));EXTRA['tanques'].append((35.7,-15.3,y+.9,.66))
caixa(29,31,y,y+1.05,-11,-9.5,'tijolo','B',None,14);caixa(28.96,31.04,y+1.05,y+1.1,-11.04,-9.46,'granito','',None,14);COL.append(([29,y,-11],[31,y+1.1,-9.5],'concreto'))
PANOS+=[(A(28.4,y+1.95,-16.7),A(34.4,y+1.9,-16.75),6),(A(37.7,y+1.95,-13.8),A(37.75,y+1.95,-9.6),6)];TOPO+=[(28.4,-16.7,y,2.,'m'),(34.4,-16.75,y,1.95,'m'),(37.7,-13.8,y,2.,'m'),(37.75,-9.6,y,2.,'m')]
mv('sofa_02',36.9,-12.,-90,0,1,'espuma');mv(CD,34.6,-11.,130);mv(CD,33.6,-9.9,200);mv(PL,35.4,-10.4,10,0,1.1);mv('boombox',35.4,-10.4,200,.28,1);mv(CX2,33.2,-13.4,5,0,1.8,'madeira');mv(CX,32.3,-13.5,-12,0,1.5,'madeira');mv(T1,28.5,-14.2,0,0,1,'metal');mv(VS,28.5,-11.9,0,0,1.4);mv('propane_tank',30.,-11.4);mv('ladder_sectioned_01',37.6,-14.4,-90,0,1.2)
# bar da esquina: balcao, toldo de zinco, mesa
y=AY['bar'];caixa(-3.8,-1.8,y,y+1.02,-4,-3,'azulejo','B',None,16);caixa(-3.86,-1.74,y+1.02,y+1.07,-4.06,-2.92,'granito','',None,18);COL.append(([-3.8,y,-4],[-1.8,y+1.07,-3],'madeira'))
caixa(-3.98,-1.5,y+2.42,y+2.46,-4.48,-2.2,'zinco','',None,10);[caixa(x,x+.08,y,y+2.42,-2.3,-2.22,'madeira','BC',None,8) for x in(-1.62,)];caixa(-3.98,-1.5,y+2.34,y+2.42,-2.3,-2.22,'madeira','',None,8);LUZES.append((-2.7,y+2.3,-3.4,26))
mv('CashRegister_01',-2.2,-3.5,0,1.07,.8);mv('metal_stool_02',-3.2,-2.55,0,0,1.5);mv('metal_stool_02',-2.3,-2.6,50,0,1.5);mv(MT,1.35,-.15,0,0,.62,'mesa');mv(CD,1.3,-.95,0);mv(CD,.5,.05,80);mv('small_lpg_tank' if 0 else 'propane_tank',-3.75,-2.5);mv(VS,-3.7,.2,0,0,1.3);mv(PL,1.7,-4.2,8,0,1.1);mv(PL,1.7,-4.2,14,.27,1.1);mv('television_02',-3.6,-4.15,30,1.75,.7)
# bases
mv('covered_car',3.9,44.05,0+90,0,1,'metal');mv(T1,-4.1,44.6,0,0,1,'metal');mv(T2,-4.15,43.95,30,0,1,'metal');mv(CX2,-3.6,39.6,4,0,1.8,'madeira');mv(CX,-3.6,39.6,20,.8,1.5,'madeira');mv(CX2,5.8,39.6,-5,0,1.7,'madeira');mv(CX2,-6.4,-39.6,6,0,1.8,'madeira');mv(CX,-6.4,-39.6,-9,.8,1.5,'madeira');mv(T1,2.6,-44.6,0,0,1,'metal');mv(T2,1.9,-44.6,30,0,1,'metal');mv(CX2,2.4,-39.6,3,0,1.7,'madeira');mv(B1,-3.6,-44.3,0,0,1,'concreto')
enc(-1.5,44.9,'painted_wooden_bench',.4,1.1,0,'madeira');enc(-5.5,-44.8,'painted_wooden_bench',.4,1.1,0,'madeira');[enc(x,z,n,.42,e) for x,z,n,e in((3.6,39.1,TB,1.2),(4.3,39.1,TB,1.),(-2.4,39.1,VS,1.4),(-6.8,-43,TB,1.2),(.8,-39.1,VS,1.4))]
# recuos: cada um com um assunto, sempre nos cantos fora da passagem
TEMA={(-23.2,6.9):0}
def canto(i,lst):
    a,b,c,d=CL[i];cs=sorted((min(LineString(p).distance(Point(x,z))-w/2 for w,p in VIAS),x,z) for x,z in((a+.42,b+.42),(c-.42,b+.42),(a+.42,d-.42),(c-.42,d-.42)));cs=[q for q in cs if q[0]>.12][::-1]
    for (_,x,z),t in zip(cs,lst):
        for n,h,e,*g in t:mv(n,x,z,g[0] if g else RS.randint(360),h,e)
pn=[(PN,.08,1.1),(PN,.26,1.1),(PN,.44,1.1)];lix=[(TB,0,1.1)];vaso=[(VS,0,1.4)];cx=[(PL,0,1.1,8),(PL,.27,1.1,15)];cad=[(CD,0,1)];pap=[('cardboard_box_01',0,1.4,10)];tb=[('plastic_jerrycan',0,1.2)];bar=[(T1,0,.95)];cim=[('cement_bag',0,1,0),('cement_bag',.18,1,4),('cement_bag',.36,1,-5)]
for q,l in(((-29,-14.5),[bar,lix,vaso]),((26.5,-15.5),[lix,vaso]),((-5.5,-19.5),[vaso,cad,cx])):pass
def acha(x,z):return min(range(5,len(CL)),key=lambda i:abs((CL[i][0]+CL[i][2])/2-x)+abs((CL[i][1]+CL[i][3])/2-z))
for (x,z),l in {(-27,13):[bar,pn,lix],(28,14):[lix,vaso,cx],(-4,18):[cx,vaso,lix],(14,13):[lix,tb],(18,13):[vaso,pap],(-22,-8):[pn,tb,bar],(-16,0):[cim,pap,lix],(9,-9):[vaso,cx,cad],(33,21):[vaso,lix],(38,6):[vaso,cad],(23,28):[lix,vaso,pn],(-3,-22):[cad,vaso,cx],(22,-27):[vaso,pap,cad],(-9,16):[cx,cad,lix],(-20,16):[lix,tb]}.items():canto(acha(x,z),l)
# trechos largos: alguns volumes encostados, sempre com mais de 1,2 m livres
for g,o,d,L,h0,h1,l,v,w in CORPO:
    e=np.array([-d[1],d[0]])
    if w>=2 and not l:
        s=RS.uniform(.8,2.2);sd=1
        while s<L-.6:
            q=o+d*s+e*sd*(w/2-.05);r=RS.randint(9 if w>2.5 else 7);k=[(TB,.4,1.15),(VS,.34,1.4),(CD,.4,1),(PL,.3,1.1),(PN,.42,1.1),(TB,.4,1.),('cement_bag',.3,1.),(T1,.36,1),(CX2,.42,1.4)][r];enc(*q,k[0],k[1],k[2],.08 if k[0]==PN else 0,{T1:'metal',CX2:'madeira'}.get(k[0]));s+=RS.uniform(2.4,4.6);sd=-sd
    elif w>1.3 and not l and L>2 and RS.rand()<.55:q=o+d*RS.uniform(.5,L-.5)+e*(w/2-.02)*RS.choice([-1,1]);k=[(VS,.22,1.1),('plastic_jerrycan',.2,1.1),(TB,.3,.85)][RS.randint(3)];enc(*q,*k)
    if l:                                                                        # corrimao azul de um lado
        a,b=o+e*(w/2-.07),o+d*L+e*(w/2-.07);CORR.append((A(a[0],h0+.92,a[1]),A(b[0],h1+.92,b[1])))
    if NOMES[v]=='atalho':a,b=o+e*(w/2-.03),o+d*L+e*(w/2-.03);CORR.append((A(a[0],h0+.95,a[1]),A(b[0],h1+.95,b[1])))
    if L<1.1:continue
    for k in range(3+int(w>1.3)+int(w>2)):                                       # fios ao longo do beco, em alturas diferentes
        u=RS.uniform(-.45,.45)*w;u2=np.clip(u+RS.uniform(-.4,.4),-.47*w,.47*w);y0,y1=RS.uniform(3.,5.4,2);a,b=o+e*u-d*.4,o+d*(L+.4)+e*u2;FIOS.append((A(a[0],h0+y0,a[1]),A(b[0],h1+y1,b[1]),RS.uniform(.08,.35),float(RS.choice([.008,.011,.016]))))
    for k in range(int(L/2.6)):s=RS.uniform(0,L);y=h0+(h1-h0)*s/L+RS.uniform(3.,4.8);a,b=o+d*s-e*w/2,o+d*(s+RS.uniform(-1,1))+e*w/2;FIOS.append((A(a[0],y,a[1]),A(b[0],y+RS.uniform(-.5,.5),b[1]),.08,.009))
    n={'varal':.95,'escadao':.25,'escadaoB':.3,'quadra':.35,'meio':.3,'defesaB':.35,'conector':.25,'defesaA':.3,'defesaBar':.35}.get(NOMES[v],0)
    for k in range(max(1,int(L/1.7)) if NOMES[v]=='varal' else 1):               # roupa pendurada acima da cabeca
        if RS.rand()<n:
            s=RS.uniform(.4,L-.4);y=h0+(h1-h0)*s/L+RS.uniform(2.75,3.5);sl=e*RS.choice([-1,1])
            if RS.rand()<.5:a,b=o+d*s-e*w*.49,o+d*(s+.2)+e*w*.49
            else:a,b=o+d*max(.1,s-.9)+sl*w*.36,o+d*min(L-.1,s+.9)+sl*w*.36
            PANOS.append((A(a[0],y,a[1]),A(b[0],y+.05,b[1]),int(RS.randint(2,4))))
# postes nos cantos, com gatos ate as casas
for x,z,a,t in((-28.8,11.7,0,1),(-41.2,-9.4,.4,0),(6.2,39.3,0,1),(-4.3,-.0,1.2,0),(2.7,-39.3,0,1),(28.3,-9.25,0,0),(29.2,12.7,.8,1),(-26.8,-18.7,0,0),(37.2,-16.7,.8,0)):POSTES.append((x,alt(x,z),z,a,t));COL.append(([x-.12,alt(x,z),z-.12],[x+.12,alt(x,z)+7,z+.12],'concreto'))
for i,(x,y,z,a,t) in enumerate(POSTES):
    k=0
    for _ in range(60):
        g=RS.uniform(0,6.28);l=RS.uniform(2,9);X,Z_=x+l*np.cos(g),z+l*np.sin(g);h,w=topo(X,Z_)
        if not w and h>y+2.5 and k<9:FIOS.append((A(x,y+RS.uniform(5,6.8),z),A(X,h+.1,Z_),RS.uniform(.1,.4),.01));k+=1
# arvores entre as casas, para a encosta ter profundidade vista da laje
for c in CASAS:
    if not c.toca and RS.rand()<(.5 if c.c.distance(LAJE)<30 else .16):EXTRA['arvores'].append((c.c.x+RS.uniform(-1,1),c.top-RS.uniform(.3,1.),c.c.y+RS.uniform(-1,1),RS.uniform(1.3,2.3)))
EXTRA['arvores']=EXTRA['arvores'][:80];print('arvores',len(EXTRA['arvores']),'coberturas',len(LUZES))
# ---- pontos de ronda, rotas (duas por caminho, de baixo para cima) e bases
V=lambda i:[tuple(q) for q in VIAS[i][1]]
RONDA=[];[RONDA.append((float(x),float(z))) for w,p in VIAS for x,z in p if not any(np.hypot(x-a,z-b)<1.2 for a,b in RONDA)]
RONDA+=[(-38,-15),(-38,-10.5),(-29,-17.5),(-29,-12.6),(-34,-17.8),(29.5,-16),(33.5,-16.),(36.6,-10.),(32.5,-10.5),(34,-14.6),(-3.2,-.6),(1.1,-3.4),(-.9,-3.6),(-2.4,41),(4.6,40.6),(-5.6,-42.5),(1.4,-41.5),(9,-6.5),(-38,25),(-36,9),(33.5,14),(28,17.5),(38,10)]
rev=lambda q:q[::-1];D0,A0,B0,C0=V(0),V(1),V(2),V(3);lad,qua,es1,es2,ofi,var,con,ace,ata,sai=[V(i) for i in range(4,14)]
A_=(-34,-14.4);B2=(33,-12.4)
sobeA=lad[1:]+qua[1:-1]+[(-34,-10.6),(-35.2,-14.6),(-34,-17.6)]+rev(D0[:-1])[0:-1];sobeB=es1[1:]+es2[1:-1]+[(31,-12.4),(34.2,-12.6),(31.6,-15.6)]+rev(A0[:-1])[0:-1];meio=C0[1:-1]+[(-1,-.6)]
subB=[(-.2,-3.2)]+rev(B0[:-1])[0:-1]
ROTAS={'ladeira':sobeA,'ladeira pelo meio':C0[1:5]+rev(con)[1:]+qua[1:-1]+[(-34,-10.6),(-31.8,-15.4),(-34,-17.6)]+rev(D0[:-1])[0:-1],'bar':meio+subB,'bar e varal':meio+var[1:-1]+[(31,-12.4),(31.6,-15.6)]+rev(A0[:-1])[0:-1],'escadao':sobeB,'atalho':C0[1:5]+ace[1:]+ata[1:]+sai[1:]+es2[1:-1]+[(31,-12.4),(34.2,-12.6),(31.6,-15.6)]+rev(A0[:-1])[0:-1]}
BASES=[(.6,41.6),(-2,-42)]
