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
for q in ((-18.8,27,2.6,'reboco',2.6,0,1),(-11.6,29.8,2.4,'tijolo',2.7,0,1),(-21,14.5,1.8,'zinco',2.6,1),(-1,19.2,1.9,'celeste',2.7,0,1),(3,6.1,1.6,'zinco',2.6,1),(2,-7.8,2.4,'azul',2.7,0,1),(-17.2,-22,2.8,'verde',2.8,0,1),(18.8,-22,2.8,'rosa',2.7,0,1),(11,-33,2.4,'reboco',2.7),(-11,-33,1.8,'zinco',2.6,1),(24.4,-18.4,2.,'tijolo',2.7,0,1),(-8.2,-20.3,2.2,'terra',2.6,0,1),(6.2,-22.1,1.8,'zinco',2.6,1),(18.4,19,2.4,'verde',2.7,0,1),(12.2,29.9,2.4,'branco',2.8,0,1),(-6.1,-1.15,1.5,'zinco',2.55,1),(7.4,-2.35,2.,'laranja',2.6,0,1),(13.1,-12,1.6,'zinco',2.6,1),(-5.2,16,2.6,'tijolo',2.6,0,1),(-11.2,13.8,2.,'azul',2.6),(5.8,16,2.2,'celeste',2.6,0,1),(14,7,2.4,'amarelo',2.6,0,1)):cobre(*q)
# quadra A
y=AY['quadra'];x0,z0,x1,z1=SALAS['quadra']
for k,(a,h) in enumerate(((x0+2.5,.42),(x0+1.75,.84),(x0+.95,1.26))):caixa(x0,a,y+.42*k,y+h,-11,-6,'concreto','B',None,13)   # arquibancada
COL.append(([x0,y,-11],[x0+2.5,y+1.26,-6],'concreto'))
def risca(x0,z0,x1,z1,y,mt='branco',w=.08):F=Q((x0,z0),(x1,z1));quad(F.p(0,y+.006,w/2),F.p(F.L,y+.006,w/2)-F.p(0,y+.006,w/2),F.p(0,0,-w)-F.p(0,0,0),mt,8)
for q in((-26.2,-12.1,-13.6,-12.1),(-26.2,-1.9,-13.6,-1.9),(-26.2,-12.1,-26.2,-1.9),(-13.6,-12.1,-13.6,-1.9),(-26.2,-7,-13.6,-7)):risca(*q,y)
for k in range(20):a,b=k*np.pi/10,(k+1)*np.pi/10;risca(-20+1.6*np.cos(b),-7+1.6*np.sin(b),-20+1.6*np.cos(a),-7+1.6*np.sin(a),y)
EXTRA={'traves':[(-18.4,-15.6,-12.2,y,1),(-28.6,-26.,-1.75,y,-1)],'tanques':[],'arvores':[]}
CX,CX2,B1,T1,T2,TB,VS,CD,MT,PL,PN='wooden_crate_01','wooden_crate_02','concrete_road_barrier_02','barrel_03','Barrel_01','trashbag','potted_plant_04','plastic_monobloc_chair_01','painted_wooden_table','plastic_crate_02','old_tyre'
for x,e,g in((-18.4,1.9,2),(-17.2,1.8,-6),(-16.1,1.8,5)):mv(CX2,x,-4.5,g,0,e,'madeira')
mv(CX,-17.3,-4.45,12,.82,1.6,'madeira');mv(CX2,-15.9,-10.4,6,0,1.8,'madeira');mv(CX,-15.8,-10.35,-14,.8,1.5,'madeira');mv(B1,-23.4,-7.6,88,0,1,'concreto');mv(T1,-13.5,-1.95,0,0,1,'metal');mv(T2,-14.15,-1.95,40,0,1,'metal');mv('dirty_football',-20.6,-8.6,0,.11,1);enc(-25.6,-12.4,'painted_wooden_bench',.4,1.1,0,'madeira')
[enc(x,z,VS,.35,1.4) for x,z in((-17.8,-1.6),(-28.9,-11.8),(-13.1,-9.))]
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
caixa(19,20.7,y,y+.9,-11,-9.5,'tijolo','B',None,14);COL.append(([19,y,-11],[20.7,y+2.1,-9.5],'concreto'));EXTRA['tanques'].append((19.85,-10.25,y+.9,.66))
caixa(16,18,y,y+1.05,-5.1,-3.6,'tijolo','B',None,14);caixa(15.96,18.04,y+1.05,y+1.1,-5.14,-3.56,'granito','',None,14);COL.append(([16,y,-5.1],[18,y+1.1,-3.6],'concreto'))
PANOS+=[(A(21.6,y+1.95,-11.75),A(23.2,y+1.9,-11.75),4),(A(27.2,y+1.95,-9.4),A(27.2,y+1.95,-3.4),6)];TOPO+=[(21.6,-11.75,y,2.,'m'),(23.2,-11.75,y,1.95,'m'),(27.2,-9.4,y,2.,'m'),(27.2,-3.4,y,2.,'m')]
mv(CX2,24.45,-5.25,5,0,1.8,'madeira');mv(CX,25.3,-5.3,-12,0,1.5,'madeira');mv(CX,24.5,-5.25,22,.8,1.4,'madeira');mv('sofa_02',26.7,-8.2,-90,0,1,'espuma');mv(CD,25.2,-9.2,130);mv(CD,24.6,-7.9,200);mv(PL,25.5,-8.2,10,0,1.1);mv('boombox',25.5,-8.2,200,.28,1);mv(T1,15.,-9.,0,0,1,'metal');mv(VS,14.95,-7.9,0,0,1.4);mv('propane_tank',18.4,-4.4);mv('ladder_sectioned_01',27.1,-10.8,-90,0,1.2);mv(CD,17.2,-6.1,170);mv(MT,22.,-6.7,20,0,.7,'mesa')
# bar da esquina: balcao, toldo de zinco, mesa
y=AY['bar'];caixa(-4,-1.5,y,y+1.02,-5,-3.8,'azulejo','B',None,16);caixa(-4.06,-1.44,y+1.02,y+1.07,-5.06,-3.72,'granito','',None,18);COL.append(([-4,y,-5],[-1.5,y+1.07,-3.8],'madeira'))
caixa(-4.98,-1.2,y+2.42,y+2.46,-5.98,-2.9,'zinco','',None,10);caixa(-1.32,-1.24,y,y+2.42,-3.0,-2.92,'madeira','BC',None,8);caixa(-4.98,-1.2,y+2.34,y+2.42,-3.0,-2.92,'madeira','',None,8);LUZES.append((-2.9,y+2.3,-4.2,26))
mv('CashRegister_01',-2.,-4.4,0,1.07,.8);mv('metal_stool_02',-3.5,-3.3,0,0,1.5);mv('metal_stool_02',-2.4,-3.3,50,0,1.5);mv(MT,3.2,.4,0,0,.9,'mesa');mv(CD,3.1,-.75,0);mv(CD,2.,.5,80);mv(CD,4.3,.9,250);mv('propane_tank',-4.7,-3.2);mv(VS,-4.6,.75,0,0,1.3);mv(PL,4.6,-4.6,8,0,1.1);mv(PL,4.6,-4.6,14,.27,1.1);mv(T1,-4.6,1.5,0,0,1,'metal');mv('television_02',-4.6,-5.6,30,1.75,.7)
# bases: as tres saidas de cada uma ficam livres na largura toda
mv('covered_car',3.7,34.5,90,0,1,'metal');mv(CX2,3.6,29.8,4,0,1.8,'madeira');mv(CX,4.5,29.85,20,0,1.5,'madeira');mv(CX,3.6,29.8,-12,.8,1.5,'madeira');mv(T1,-6.1,34.9,0,0,1,'metal');mv(T2,-6.15,34.25,30,0,1,'metal');mv(CX2,-4.6,29.15,-5,0,1.7,'madeira')
mv(CX2,-5.4,-32.6,6,0,1.8,'madeira');mv(CX,-5.4,-32.6,-9,.8,1.5,'madeira');mv(T1,5.6,-37.5,0,0,1,'metal');mv(T2,4.95,-37.6,30,0,1,'metal');mv(CX2,3.4,-32.6,3,0,1.7,'madeira');mv(B1,-1.6,-37.3,0,0,1,'concreto')
enc(-2.6,35.4,'painted_wooden_bench',.4,1.1,0,'madeira');enc(-4.4,-37.9,'painted_wooden_bench',.4,1.1,0,'madeira');[enc(x,z,n,.42,e) for x,z,n,e in((5.4,28.6,TB,1.2),(-3.4,28.6,VS,1.4),(5.9,-32.1,VS,1.4),(-3.9,-32.1,TB,1.1))]
# recuos: cada um com um assunto, sempre nos cantos fora da passagem
TEMA={(-23.2,6.9):0}
def canto(i,lst):
    a,b,c,d=CL[i];cs=sorted((min(LineString(p).distance(Point(x,z))-w/2 for w,p in VIAS),x,z) for x,z in((a+.42,b+.42),(c-.42,b+.42),(a+.42,d-.42),(c-.42,d-.42)));cs=[q for q in cs if q[0]>.12][::-1]
    for (_,x,z),t in zip(cs,lst):
        for n,h,e,*g in t:mv(n,x,z,g[0] if g else RS.randint(360),h,e)
pn=[(PN,.08,1.1),(PN,.26,1.1),(PN,.44,1.1)];lix=[(TB,0,1.1)];vaso=[(VS,0,1.4)];cx=[(PL,0,1.1,8),(PL,.27,1.1,15)];cad=[(CD,0,1)];pap=[('cardboard_box_01',0,1.4,10)];tb=[('plastic_jerrycan',0,1.2)];bar=[(T1,0,.95)];cim=[('cement_bag',0,1,0),('cement_bag',.18,1,4),('cement_bag',.36,1,-5)]
def acha(x,z):return min(range(5,len(CL)),key=lambda i:abs((CL[i][0]+CL[i][2])/2-x)+abs((CL[i][1]+CL[i][3])/2-z))
for (x,z),l in {(-20,12):[bar,vaso],(21,9):[lix,vaso],(0,16):[cx,vaso],(-10,-2):[pn,tb,cim],(10,-12):[vaso,cx],(-3,-21):[cad,vaso,cx],(15,19):[lix,pn],(-24,7):[vaso,lix,cx],(25,8):[vaso,cad,tb],(-15,27):[pap,lix,pn]}.items():canto(acha(x,z),l)
# trechos largos: alguns volumes encostados, sempre com mais de 1,2 m livres
for g,o,d,L,h0,h1,l,v,w in CORPO:
    e=np.array([-d[1],d[0]])
    if w>=2 and not l:
        s=RS.uniform(.8,2.2);sd=1
        while s<L-.6:
            q=o+d*s+e*sd*(w/2-.05);r=RS.choice([0,1,2,3,4,6,7] if w>2.5 else [1,3,6]);k=[(TB,.4,1.15),(VS,.34,1.4),(CD,.4,1),(PL,.3,1.1),(PN,.42,1.1),(TB,.4,1.),('cement_bag',.3,1.),(T1,.36,1),(CX2,.42,1.4)][r];enc(*q,k[0],k[1],k[2],.08 if k[0]==PN else 0,{T1:'metal',CX2:'madeira'}.get(k[0]));s+=RS.uniform(3.2,5.6);sd=-sd
    elif w>1.3 and not l and L>2 and RS.rand()<.55:q=o+d*RS.uniform(.5,L-.5)+e*(w/2-.02)*RS.choice([-1,1]);k=[(VS,.22,1.1),('plastic_jerrycan',.2,1.1),(TB,.3,.85)][RS.randint(3)];enc(*q,*k)
    if l:                                                                        # corrimao azul de um lado
        a,b=o+e*(w/2-.07),o+d*L+e*(w/2-.07);CORR.append((A(a[0],h0+.92,a[1]),A(b[0],h1+.92,b[1])))
    if NOMES[v]=='atalho':a,b=o+e*(w/2-.03),o+d*L+e*(w/2-.03);CORR.append((A(a[0],h0+.95,a[1]),A(b[0],h1+.95,b[1])))
    if L<1.1:continue
    for k in range(3+int(w>1.3)+int(w>2)):                                       # fios ao longo do beco, em alturas diferentes
        u=RS.uniform(-.45,.45)*w;u2=np.clip(u+RS.uniform(-.4,.4),-.47*w,.47*w);y0,y1=RS.uniform(3.,5.4,2);a,b=o+e*u-d*.4,o+d*(L+.4)+e*u2;FIOS.append((A(a[0],h0+y0,a[1]),A(b[0],h1+y1,b[1]),RS.uniform(.08,.35),float(RS.choice([.008,.011,.016]))))
    for k in range(int(L/2.6)):s=RS.uniform(0,L);y=h0+(h1-h0)*s/L+RS.uniform(3.,4.8);a,b=o+d*s-e*w/2,o+d*(s+RS.uniform(-1,1))+e*w/2;FIOS.append((A(a[0],y,a[1]),A(b[0],y+RS.uniform(-.5,.5),b[1]),.08,.009))
    n={'varal':.95,'escadao':.25,'escadaoB':.3,'quadra':.35,'meio':.3,'defesaB':.35,'conector':.25,'defesaA':.3,'defesaBar':.35,'travessaA':.8,'travessaB':.8}.get(NOMES[v],0)
    for k in range(max(1,int(L/1.7)) if NOMES[v]=='varal' else 1):               # roupa pendurada acima da cabeca
        if RS.rand()<n:
            s=RS.uniform(.4,L-.4);y=h0+(h1-h0)*s/L+RS.uniform(2.75,3.5);sl=e*RS.choice([-1,1])
            if RS.rand()<.5:a,b=o+d*s-e*w*.49,o+d*(s+.2)+e*w*.49
            else:a,b=o+d*max(.1,s-.9)+sl*w*.36,o+d*min(L-.1,s+.9)+sl*w*.36
            PANOS.append((A(a[0],y,a[1]),A(b[0],y+.05,b[1]),int(RS.randint(2,4))))
# postes nos cantos, com gatos ate as casas
for x,z,a,t in((-17.8,13.7,0,1),(-28.7,-1.8,.4,0),(-6.2,28.8,0,1),(4.7,1.7,1.2,0),(5.7,-32.3,0,1),(14.8,-2.3,0,0),(18.8,10.7,.8,1),(-13.3,-12.2,0,0),(27.2,-11.7,.8,0),(-5.2,-19.3,.3,1)):POSTES.append((x,alt(x,z),z,a,t));COL.append(([x-.12,alt(x,z),z-.12],[x+.12,alt(x,z)+7,z+.12],'concreto'))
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
RONDA+=[(-25.2,-4.2),(-25.,-10.2),(-18.6,-9.4),(-14.5,-5.8),(-21.4,-3.4),(-19.4,-11.2),(16.6,-7.8),(22.4,-8.8),(22.4,-4.),(26.2,-3.6),(18.6,-7.),(-3.6,-.9),(3.4,-3.4),(.4,-4.6),(-2.6,1.1),(-4.4,32.8),(4.6,32.),(-4,-34.6),(4,-35.6),(-22,22),(-22,15.6),(21,14),(18,19),(9,11.5),(25,3),(-13,-26.5),(13,-26.5),(3,9.5),(10,-7.5)]
RONDA=[q for q in RONDA if CHAO.buffer(-.4).contains(Point(q))]
rev=lambda q:q[::-1];D0,A0,B0,C0=V(0),V(1),V(2),V(3);lad,qua,es1,es2,ofi,var,con,ace,ata,sai,tA,tB=[V(i) for i in range(4,16)]
deA=rev(D0[:-1])[:-1];deB=rev(A0[:-1])[:-1];pA=[(-23.6,-4.4),(-21,-6.2),(-20.6,-10.2)];pB=[(23,-3.6),(21.6,-7.4),(24.2,-10.4)]
meio=C0[1:-1]+[(-.5,-.4)];bN=[(.9,-3.4)]+rev(B0[:-1])
ROTAS={'ladeira':lad[1:]+qua[1:-2]+pA+deA,'ladeira pelo meio':C0[1:4]+rev(con)[1:]+qua[1:-2]+pA+deA,'bar':meio+bN[:-1],'bar e oficina':meio+rev(ofi)[1:4]+[(-19.4,-7.6),(-20.6,-10.2)]+deA,'bar e varal':meio+var[1:5]+[(17.8,-8.4),(22.6,-9.),(24.2,-10.4)]+deB,'escadao':es1[1:]+es2[1:-1]+pB+deB,'atalho':C0[1:4]+ace[1:]+ata[1:]+sai[1:]+es2[1:-1]+pB+deB,'caixa alta pela quadra':meio+bN[:-3]+[(-3,-21)]+rev(tA)[1:]+deA[1:],'caixa alta pela laje':meio+bN[:-3]+[(-3,-21)]+tB[1:]+deB[3:]}
BASES=[(0,32),(0,-35)]
