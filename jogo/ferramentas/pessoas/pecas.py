# As peças: farda, bermuda, camisa, colete, capacete, boné, bota, chinelo... Medidas em metros.
from roupa import *
import os
class Gente(Corpo):
    def __init__(s,arq,M):
        super().__init__(arq,M['pele']);s.M=M;J=s.j;s.cin=J[0,1]+.055;s.vir=s.v[(abs(s.v[:,0])<.006)&(s.v[:,1]>J[0,1]*.7),1].min();s.P=[];s.olho=s.d['ov'].mean(0);s.cab=s.v[s.w[:,4]>.7];s.larg=abs(J[5,0])
        o=malha('olhos',s.d['ov'],s.d['of'],M['olho'],s.d['ouv'],s.d['ou'],np.eye(17)[4]);s.P+=[s.o,o]
    def duro(s,nome,partes,mat,w=None,junto=True):  # peça rígida: um peso só por parte
        V=[];F=[];W=[];n=0
        for v,f in partes:
            v=np.asarray(v);V.append(v);F+=[[i+n for i in q] for q in f];n+=len(v);q=w if w is not None else s.peso(v.mean(0)[None],12)[0];q=np.asarray(q,float)
            if w is None:q=q.copy();q[5:11]=0;q/=q.sum()
            W.append(np.broadcast_to(q,(len(v),17)))
        o=malha(nome,np.concatenate(V),F,s.M[mat] if isinstance(mat,str) else mat,w=np.concatenate(W));o['rigido']=1;s.P.append(o);return o
    def mole(s,nome,partes,mat):                     # acompanha o corpo
        o=junta(nome,partes,s.M[mat] if isinstance(mat,str) else mat);pesa(o,s.peso(co(o.data)));s.P.append(o);return o
    # ------------------------------------------------ tecidos
    def calca(s,mat,barra,folga=.012,boca=.03,cresce=.06,rig=.2,cos=0,presa=False,nome='calca',joelho=0,colide=()):
        cin=s.cin+cos;yj=s.j[12,1]
        o=pano(s,nome,lambda v,w:((w[:,11:17].sum(1)+w[:,0]>.5)&(v[:,1]>barra-.07))|((w[:,1]>.3)&(v[:,1]<cin+.06)),lambda p:folga+(boca-folga)*min(1,max(0,(s.vir+.06-p[1])/(s.vir+.06-barra)))+joelho*math.exp(-((p[1]-yj-.05)/.09)**2),s.M[mat],[((0,cin,0),(0,1,0),lambda p:1),((0,barra,0),(0,-1,0),lambda p:1)],
            preso=lambda p:np.maximum(np.clip((p[:,1]-cin+.035)/.03,0,1),np.clip((barra+.03-p[:,1])/.02,0,1) if presa else 0),cresce=cresce,rigidez=rig,seed=3,colide=colide)
        s.P.append(o);return o
    def camisa(s,mat,manga=.72,folga=(.010,.024),cauda=.05,cresce=.06,gola=.008,comprida=False,colide=(),nome='camisa',cava=None,rig=.15):
        J=s.j;y0=s.vir+.045;cols=[((0,y0,0),(0,-1,0),lambda p:abs(p.x)<.32)];pc=s.v[(s.w[:,3:5].sum(1)>.4)&(abs(s.v[:,1]-J[3,1]-.065)<.02)];cz=(pc[:,2].max()+pc[:,2].min())/2;rx,rz=abs(pc[:,0]).max(),(pc[:,2].max()-pc[:,2].min())/2;av=gola if cava is not None else 0
        campo=lambda x,y,z:max(1-(x/(rx+gola))**2-((z-cz-av)/(rz+gola+av*.8))**2 if y>J[3,1]-.16 else -1,(y-(J[3,1]+.092-gola*.6-.55*(z-cz)))*8 if abs(x)<.2 else -1)
        for L,a,b,c in((1,5,6,7),(-1,8,9,10)):
            d=J[b]-J[a];lim=lambda p,L=L,a=a:p.x*L>J[5,0]*.95
            if cava is not None:cols.append((J[a]+[-L*cava,.0,0],(L,.12,0),lambda p,L=L:p.x*L>.05 and p.y>J[2,1]-.1))
            elif comprida:d=J[c]-J[b];cols.append((J[c]-d*.03,d,lim))
            else:cols.append((J[a]+d*manga,d,lim))
        H=Perfil([s.v[(s.bracos<.1)&(s.w[:,4]<.1)]],(0,0,J[2,2]),y0-.03,J[5,1]-.10,ny=14,casco=True,lisa=3)
        def solta(q,p,n):                             # o pano cai do peito e das costas, não entra na cintura
            k=(p[:,1]<J[5,1]-.10)&(s.peso(p,3)[:,5:11].sum(1)<.1);a=np.arctan2(q[:,0]-H.c[0],q[:,2]-H.c[2]);r=np.hypot(q[:,0],q[:,2]-H.c[2]);t=H.r(a,q[:,1])+folga[0];t=r+(t-r)*.75;f=np.where(k,np.maximum(1,t/np.maximum(r,.02)),1);q=q.copy();q[:,0]*=f;q[:,2]=(q[:,2]-H.c[2])*f+H.c[2];return q
        pr=lambda p:np.maximum(np.clip((p[:,1]-J[3,1]+.01)/.04,0,1)*(abs(p[:,0])<.11),np.clip((np.abs(p[:,0])-abs(J[7,0])+.03)/.02,0,1) if comprida else 0)
        if cava is not None:pr=lambda p:np.clip((p[:,1]-J[5,1]-.01)/.04,0,1)
        o=pano(s,nome,lambda v,w:(v[:,1]>y0-.05)&(w[:,4]<.5)&(w[:,[12,15]].sum(1)<.1)&(w[:,[7,10]].sum(1)<(.9 if comprida else .05))&((s.bracos<.75)|(cava is None)),lambda p:folga[0]+(folga[1]-folga[0])*min(1,max(0,(J[2,1]+.1-p[1])/.25)),s.M[mat],cols,preso=pr,campo=campo,cresce=cresce,cauda=cauda,extra=solta,rigidez=rig,seed=5)
        ye=co(o.data)[:,1].min()+.02
        for c in colide:p=co(c.data);k=np.clip((p[:,1]-ye)/.02,0,1)*.14;p[:,0]*=1-k;p[:,2]=J[0,2]+(p[:,2]-J[0,2])*(1-k);poe(c.data,p)     # a calça entra por baixo da camisa
        s.P.append(o);return o
    def golinha(s,o,mat,larg=.018,esp=.004,alta=0):   # viés da gola e das cavas
        l=s.laco[o.name];c=l.mean(0);R=[]
        for t,e in((-.4,esp*.3),(0,esp),(.5,esp),(1,esp*.2),(1,-esp*.4),(-.4,-esp*.4)):d=l-c;d[:,1]=0;d/=np.linalg.norm(d,axis=1,keepdims=True);R.append(l+np.array([0,1,0])*(larg*t*(1 if alta else .6))+d*(e-(0 if alta else larg*t*.55)))
        return s.mole('gola',[grade(np.array(R),True)],mat)
    # ------------------------------------------------ pés
    def calcado(s,mat,nome='sapato'):
        o=malha(nome,s.d['sv'],s.d['sf'],s.M[mat],s.d['suv'],s.d['su'],s.d['sw']);o['manter']=1;s.P.append(o);return o
    def cano(s,mat,alto,folga=.011,nome='cano',baixo=.05,cresce=0):
        y0=s.j[13,1]
        o=pano(s,nome,lambda v,w:(w[:,[12,13,15,16]].sum(1)>.5)&(v[:,1]>baixo-.03)&(v[:,1]<alto+.05),folga,s.M[mat],[((0,alto,0),(0,1,0),lambda p:1),((0,baixo,0),(0,-1,0),lambda p:1)],quadros=0,lisa=2,une=.004);s.P.append(o);return o
    def chinelo(s,sola,tira,meia=0):
        for L,k in((1,13),(-1,16)):
            p=s.v[(s.w[:,k]>.5)&(s.v[:,1]<.09)];b=p[p[:,1]<.05];zs=np.linspace(b[:,2].min()-.008,b[:,2].max()+.012,16);A=[];B=[]
            for z in zs:
                q=b[abs(b[:,2]-z)<.02]
                if not len(q):q=b[np.argsort(abs(b[:,2]-z))[:8]]
                A.append(q[:,0].min()-.006);B.append(q[:,0].max()+.006)
            su=lambda a:np.convolve(np.pad(a,1,'edge'),[.25,.5,.25],'valid');A,B=su(np.array(A)),su(np.array(B));m=(A+B)/2
            for i,f in((0,.45),(1,.8),(-1,.5),(-2,.85)):A[i]=m[i]+(A[i]-m[i])*f;B[i]=m[i]+(B[i]-m[i])*f
            R=[]
            for y,e in((-.0005,-.004),(.004,0),(.018,0),(.021,-.005)):R.append(np.array([[a-e,y,z] for a,z in zip(A,zs)]+[[c+e,y,z] for c,z in zip(B[::-1],zs[::-1])]))
            v,f=grade(np.array(R),True);n=len(zs)*2;f+=[[i,i+1,n-2-i,n-1-i] for i in range(n//2-1)][::1]+[[3*n+n-1-i,3*n+n-2-i,3*n+i+1,3*n+i] for i in range(n//2-1)]
            s.duro('sola'+str(L),[(v,f)],sola,np.eye(17)[k])
            z1,z0=b[:,2].max()-.055,b[:,2].max()-.125;G=[]
            for z in np.linspace(z0,z1,7):
                q=p[abs(p[:,2]-z)<.014];cx=q[:,0].mean();a=np.linspace(-np.pi/2,np.pi/2,17);d=np.stack([np.sin(a),np.cos(a)],1);h=q[:,[0,1]]-[cx,.012];r=(h@d.T).max(0);e=np.cos(a[:,None]-a[None]);e[e<.1]=np.nan;r=np.nanmin(r[None]/e,1)+.007+meia;G.append(np.stack([cx+r*d[:,0],.014+r*d[:,1],np.full(17,z)+.012*np.cos(a)],1))
            o=malha('tira'+str(L),*grade(np.array(G)),s.M[tira],w=np.eye(17)[k]);mod(o,'SOLIDIFY',thickness=.006,offset=1);mod(o,'SUBSURF',levels=1,render_levels=1);aplica(o);o['rigido']=1;s.P.append(o)
    # ------------------------------------------------ equipamento
    def tronco(s,roupa,y0=None,y1=None):
        q=pesos(roupa);a=co(roupa.data)[(q[:,5:11].sum(1)<.12)];J=s.j;s.T=Perfil([a],(0,0,J[2,2]+.005),y0 or s.cin-.02,y1 or J[3,1]-.005,ny=22,lisa=4);return s.T
    def colete(s,cor,roupa,fita='fita',bolso=None,pente='polimero',w=.28,h=.33,lados=1,bolsos=3,radio=1,alto=0,virilha=0,ombro=0):
        bolso=bolso or cor;T=s.tronco(roupa);J=s.j;topo=J[3,1]-.055+alto;ym=topo-h/2;c=.055
        pl=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2-c*1.5),(w/2-c,h/2),(-w/2+c,h/2),(-w/2,h/2-c*1.5)];D=.030
        s.duro('placaF',[moldada(T,chapa(pl,D,.009),0,ym,.002,curva=.8)],cor);s.duro('placaT',[moldada(T,chapa(pl,D,.009),T.meia,ym,.002,curva=.8)],cor)
        yb=topo-h+.085;n=40;L=2*T.meia;hb=.145                                       # cinta larga em volta
        R=[T(np.linspace(0,L,n,endpoint=False),y,f) for y,f in((yb-hb/2,.001),(yb-hb/2,.013),(yb,.016),(yb+hb/2,.013),(yb+hb/2,.001))];s.duro('cinta',[grade(np.array(R),True)],cor)
        ff=[]                                                                          # fitas costuradas (passadores)
        for k in range(4):
            y=yb-hb/2+.018+k*.036
            for a,b in((w/2+.005,T.meia-w/2-.005),(T.meia+w/2+.005,L-w/2-.005)):ff.append(moldada(T,bloco(b-a,.024,.0028,.001,passo=.02,seg=1),(a+b)/2,y,.0155))
            ff.append(moldada(T,bloco(w-.03,.024,.0028,.001,passo=.02,seg=1),T.meia,y+.02,D+.001,curva=.8))
        for k in range(2):ff.append(moldada(T,bloco(w-.05,.024,.0028,.001,passo=.02,seg=1),0,topo-.035-k*.036,D+.001,curva=.8))
        s.duro('fitas',ff,fita)
        bp=[];pp=[];tp=[];yp=topo-h+.075
        for i in range(bolsos):
            x=(i-(bolsos-1)/2)*.082;bp.append(moldada(T,chapa(redondo(.076,.135,.008),.036,.007),x,yp,D+.001,curva=.35));tp.append(moldada(T,bloco(.030,.10,.003,.001,seg=1),x,yp+.035,D+.037,curva=.35))
            pp.append(moldada(T,bloco(.060,.07,.022,.004),x,yp+.07,D+.008,curva=.35))
        if bolsos:s.duro('bolsos',bp,bolso);s.duro('pentes',pp,pente);s.duro('abas',tp,fita)
        ex=[moldada(T,chapa(redondo(.15,.085,.01),.024,.007),-.01,topo-.075,D+.002,curva=.6)];ex.append(moldada(T,chapa(redondo(.15,.035,.01),.006,.002),-.01,topo-.05,D+.026,curva=.6))
        ex+=[moldada(T,chapa(redondo(.11,.16,.016),.055,.014),T.meia-w/2-.075,yb+.005,.016,curva=.3),moldada(T,chapa(redondo(.085,.13,.012),.05,.012),w/2+.06,yb,.016,curva=.3),moldada(T,chapa(redondo(.10,.135,.014),.05,.012),-w/2-.07,yb,.016,curva=.3)];s.duro('estojos',ex,bolso)
        xs=.093 if w>.26 else .085                                                      # alças por cima do trapézio
        q=pesos(roupa);a=co(roupa.data)[q[:,6:8].sum(1)+q[:,9:11].sum(1)<.3];al=[];
        for sgn in(1,-1):
            yc=topo-.03;A=Perfil([a[(abs(a[:,0]-sgn*xs)<.05)&(a[:,1]>yc-.03)]],(sgn*xs,yc,J[2,2]),-.045,.045,eixo=(1,0,0),frente=(0,1,0),ny=6,raio=.3);f=T(sgn*xs,topo-.02,.02)-A.c;b=T(T.meia-sgn*xs,topo-.02,.02)-A.c;af,ab=math.atan2(f@A.x,f@A.z),math.atan2(b@A.x,b@A.z);sf,sb=np.interp([af,ab],A.A,A.S);t=np.linspace(0,1,22);S=sf+(sb-sf)*t
            sobe=lambda e:np.maximum(.004+e,0);P=[]
            for yy,e in((-.030,0),(-.030,.010),(0,.013),(.030,.010),(.030,0)):P.append(A(S,yy,.004+e))
            G=np.array(P).transpose(1,0,2).copy()
            for i0,ref in((0,f+A.c),(-1,b+A.c)):
                for k in range(4):i=k if i0==0 else -1-k;q=(1-k/4)**1.5;G[i]+=(ref-G[i].mean(0))*q
            al.append(grade(G,True))
        o=s.mole('alcas',al,cor);s.alcas=al
        if radio:
            x=-w/2-.02;s.duro('radio',[moldada(T,chapa(redondo(.058,.115,.008),.034,.006),x,topo-.13,.018,curva=.1)],bolso);s.duro('radio2',[moldada(T,bloco(.050,.05,.026,.005),x,topo-.055,.022,curva=.1)],'plastico')
            p0=T(x-.012,topo-.03,.035);s.duro('antena',[tubo([p0,p0+[0,.05,0],p0+[-.004,.19,-.01]],[.006,.005,.0035])],'plastico')
            p1=T(-w/2+.05,topo+.0,.035);t=np.linspace(0,1,60);fio=p0+(p1-p0)*t[:,None]+np.stack([0*t,-.09*np.sin(np.pi*t),.03*np.sin(np.pi*t)],1)+.006*np.stack([np.cos(t*90),np.sin(t*90),0*t],1)*(np.sin(np.pi*t)[:,None]);s.duro('fio',[tubo(fio,.0028,6)],'plastico')
        if virilha:s.duro('virilha',[moldada(T,chapa([(-.10,.06),(-.085,-.10),(-.05,-.14),(.05,-.14),(.085,-.10),(.10,.06)],.014,.005),0,topo-h-.035,.012,curva=.6)],cor)
        if ombro:
            for L,a,b in((1,5,6),(-1,8,9)):
                d=J[b]-J[a];d/=np.linalg.norm(d);A=Perfil([co(roupa.data)[pesos(roupa)[:,a]>.4]],J[a],.0,.17,eixo=d,frente=(L*.8,.6,0),ny=8,raio=.14,lisa=2);s.duro('ombreira%d'%L,[moldada(A,chapa([(-.075,-.075),(.075,-.075),(.085,.03),(.055,.07),(-.055,.07),(-.085,.03)],.012,.005),0,.075,.005)],cor,np.eye(17)[a])
    def cinto(s,mat,roupa,fivela='plastico',h=.045,y=None,f=.004):
        y=y or s.cin-.03;a=np.concatenate([co(o.data)[pesos(o)[:,5:11].sum(1)<.3] for o in(roupa if isinstance(roupa,tuple) else (roupa,))]);s.Q=Perfil([a],(0,0,s.j[0,2]),y-.12,y+.05,ny=12,lisa=2);L=2*s.Q.meia;S=np.linspace(0,L,44,endpoint=False)
        s.duro('cinto',[grade(np.array([s.Q(S,y-h/2,f-.004),s.Q(S,y-h/2,f+.003),s.Q(S,y+h/2,f+.003),s.Q(S,y+h/2,f-.004)]),True)],mat,np.eye(17)[0]);s.duro('fivela',[moldada(s.Q,chapa(redondo(.07,h*1.05,.006),.008,.003),0,y,f+.002,curva=.5)],fivela,np.eye(17)[0]);s.yc=y
    def coldre(s,mat,roupa,lado=-1):
        a,b=(11,12) if lado>0 else(14,15);J=s.j;d=J[a]-J[b];d/=np.linalg.norm(d);q=pesos(roupa);A=Perfil([co(roupa.data)[q[:,a]>.6]],J[b],.10,.34,eixo=d,frente=(lado,0,0),ny=12,lisa=2,raio=.16);w=np.eye(17)[a];L=2*A.meia;S=np.linspace(0,L,30,endpoint=False);ti=[]
        for y in(.17,.25):ti.append(grade(np.array([A(S,y-.017,.0),A(S,y-.017,.005),A(S,y+.017,.005),A(S,y+.017,.0)]),True))
        s.duro('tiras',ti,'fita',w);s.duro('coldre',[moldada(A,chapa([(-.05,-.07),(.045,-.07),(.055,.06),(.03,.09),(-.05,.09)],.010,.004),0,.21,.006,curva=.8),moldada(A,chapa([(-.022,-.095),(.022,-.095),(.032,.05),(-.03,.05)],.034,.008),0,.21,.014,curva=.2),moldada(A,bloco(.04,.13,.004,.0015),0,.34,.012,curva=.9)],mat,w)
        s.duro('cabo',[moldada(A,chapa([(-.018,-.01),(.016,-.01),(.022,.05),(.060,.075),(.048,.105),(-.006,.075),(-.02,.06)],.028,.006),0,.265,.017,curva=.1)],'plastico',w)
    def joelheira(s,mat,roupa,casca='plastico'):
        for a,b,c in((11,12,13),(14,15,16)):
            J=s.j;d=J[a]-J[b];d/=np.linalg.norm(d);q=pesos(roupa);p=co(roupa.data);A=Perfil([p[(q[:,a]+q[:,b]>.7)]],J[b],-.10,.13,eixo=d,frente=(0,0,1),ny=10,lisa=3,raio=.13,cheio=True);w=(np.eye(17)[a]*.45+np.eye(17)[b]*.55)
            s.duro('joelho%d'%a,[moldada(A,chapa(redondo(.135,.17,.045),.014,.006),0,.03,.003)],mat,w);o=chapa(redondo(.105,.125,.045),.012,.006);v=o[0];v[:,2]+=.012*np.clip(1-(v[:,0]/.06)**2-(v[:,1]/.07)**2,0,1);s.duro('casca%d'%a,[moldada(A,o,0,.03,.016)],casca,w);S=np.linspace(0,2*A.meia,30,endpoint=False);s.duro('alcaj%d'%a,[grade(np.array([A(S,y-.014,.0),A(S,y-.014,.005),A(S,y+.014,.005),A(S,y+.014,0)]),True) for y in(-.03,.085)],'fita',w)
    # ------------------------------------------------ cabeça
    def capuz(s,mat,folga=.005,olhos=1,baixo=-.02,dobra=0,nome='capuz',lisa=7,abre=(.056,.019)):
        J=s.j;e=s.olho;yb=J[3,1]+baixo;o=pano(s,nome,lambda v,w:(w[:,4]+w[:,3]>.35)&(v[:,1]>yb-.05),folga,s.M[mat],[((0,yb,0),(0,-1,0),lambda p:1)],lisa=lisa,cresce=dobra,quadros=24 if dobra else 0,grosso=0,fino=1,sub=1,une=.006,rigidez=.1,preso=lambda p:np.clip((p[:,1]-e[1]+.0)/.02,0,1))
        if olhos:
            bm=bmesh.new();bm.from_mesh(o.data);de=[f for f in bm.faces if (lambda c:(c.x/abre[0])**2+((c.z-e[1]-.002)/abre[1])**2<1 and -c.y>J[4,2])(f.calc_center_median())];bmesh.ops.delete(bm,geom=de,context='FACES');bm.to_mesh(o.data);bm.free();alisa_borda(o,12)
        mod(o,'SOLIDIFY',thickness=.0025,offset=1);aplica(o);pesa(o,s.peso(co(o.data)));s.P.append(o);return o
    def casco(s):
        c=s.cab[s.cab[:,1]>s.olho[1]-.01];s.hc=np.array([0,s.olho[1]+.015,(c[:,2].min()+c[:,2].max())/2]);orel=abs(s.cab[:,0]).max();t=s.cab[s.cab[:,1]>s.olho[1]+.045];s.hr=np.array([abs(t[:,0]).max(),s.cab[:,1].max()-s.hc[1],(t[:,2].max()-t[:,2].min())/2]);return s.hc,s.hr
    def domo(s,f,borda,n=40,m=14,sup=2.35,inclina=0):  # casca por cima da cabeça; borda(ângulo) = altura da barra
        c,r=s.casco();r=r+f;A=np.linspace(0,2*np.pi,n,endpoint=False);G=[]
        for i in range(m+1):
            t=i/m;L=[]
            for a in A:
                yb=borda(a);y=r[1]*(1-t)**1.0 if 0 else None;fi=t*np.pi/2;yy=r[1]*np.cos(fi);rr=np.sin(fi)**(2/sup*1.0)
                yy=yb+(r[1]-yb)*np.cos(fi)**(2/sup);rr=(1-np.clip((yy/r[1]),0,1)**sup)**(1/sup) if yy>0 else 1.;L.append([np.sin(a)*r[0]*rr,yy+inclina*np.cos(a)*rr*r[2],np.cos(a)*r[2]*rr])
            G.append(L)
        G=np.array(G);G[0]=G[0].mean(0);return G+c,A
    def capacete(s,mat,oculos=0,viseira=0,fone=0):
        w=np.eye(17)[4];e=lambda a:(.030+.0*math.cos(a)) if math.cos(a)>.55 else (-.050 if abs(math.sin(a))>.62 and math.cos(a)>-.55 else -.055)
        es=lambda a:np.mean([e(a+k) for k in np.linspace(-.25,.25,9)]);G,A=s.domo(np.array([.024,.030,.024]),es);c=s.hc;ext=G;inn=c+(G-c)*[.93,.95,.94];n=len(A);R=np.concatenate([ext,ext[-1:]+[0,-.002,0],inn[-1:],inn[-3:-1][::-1]]);v,f=grade(R,True);s.duro('casco',[(v,f)],mat,w)
        b=ext[-1];s.duro('friso',[tubo(b,.0035,6,True)],'borracha',w)
        for L in(1,-1):                                  # trilho lateral e jugular
            i=[k for k,a in enumerate(A) if L*math.sin(a)>.80];q=ext[-4][i]+[L*.003,0,0];s.duro('trilho%d'%L,[tubo(np.array(q),.006,6)],'plastico',w)
            a=[ext[-1][int(k*n/(2*np.pi))%n] for k in((1.05,2.0) if L>0 else(2*np.pi-1.05,2*np.pi-2.0))];qx=np.array([L*.030,s.cab[s.cab[:,2]>s.olho[2]-.02][:,1].min()-.004,s.olho[2]-.028]);m=np.array([L*(s.hr[0]+.012),s.olho[1]-.055,c[2]+.018])
            s.duro('jugular%d'%L,[tubo([a[0]-[L*.006,0,0],m,qx,[0,qx[1]-.004,qx[2]+.014]],.005,6),tubo([a[1]-[L*.006,0,0],m],.005,6)],'fita',w)
        t=ext[-3];k=0;p=ext[len(ext)-5][0];s.duro('suporte',[(bloco(.045,.040,.012,.004)[0]@np.array([[1,0,0],[0,.9,-.43],[0,.43,.9]])+p-[0,0,.004],bloco(.045,.040,.012,.004)[1])],'plastico',w)
        if oculos:s.oculos(alto=oculos==2)
        if viseira:
            th=np.linspace(-1.25,1.25,26);R=[]
            for y,k in((.036,1.06),(.055,1.07),(.075,1.02),(.095,.92),(.112,.76)):R.append([[math.sin(a)*(s.hr[0]+.030)*k,y,math.cos(a)*(s.hr[2]+.034)*k] for a in th])
            o=malha('viseira',*grade(np.array(R)+c),s.M['visor'],w=w);mod(o,'SOLIDIFY',thickness=.004);aplica(o);o['rigido']=1;s.P.append(o)
            s.duro('aro',[tubo(np.array([[math.sin(a)*(s.hr[0]+.036),.040,math.cos(a)*(s.hr[2]+.038)] for a in np.linspace(-1.55,1.55,24)])+c,.006,6)],'plastico',w)
    def oculos(s,alto=False):
        w=np.eye(17)[4];e=s.olho;dy=.074 if alto else .004;q=s.cab;P=Perfil([q[(q[:,1]>e[1]-.05)]],(0,0,s.j[4,2]+.02),e[1]-.05,e[1]+.10,ny=14,lisa=1) if not alto else None
        if alto:c,r=s.casco();P=lambda S,y,f:(lambda a,S,y,f:np.stack([c[0]+np.sin(a)*(r[0]+.020+f),y,c[2]+np.cos(a)*(r[2]+.016+f-np.maximum(0,y-e[1]-.05)*.55)],-1))(*(lambda S,y,f:(S/(r[2]+.02),S,y,f))(*np.broadcast_arrays(S,y,f)))
        t=np.linspace(0,2*np.pi,40,endpoint=False);X=.083*np.sign(np.cos(t))*abs(np.cos(t))**.55;Y=.040*np.sign(np.sin(t))*abs(np.sin(t))**.6;Y=np.where(Y<0,Y*(1-.45*np.exp(-(X/.016)**2)),Y);o=e[1]+dy
        R=[P(X*k,o+Y*k,f) for k,f in((1.0,.0),(1.02,.018),(.97,.027),(.90,.027),(.86,.020))];s.duro('armacao',[grade(np.array(R),True)],'plastico',w);R=[P(X*k,o+Y*k,f) for k,f in((.88,.020),(.5,.023),(.02,.0235))];s.duro('lente',[grade(np.array(R),True)],'lente',w)
        if not alto:
            c,r=s.casco();a=np.linspace(.62,2*np.pi-.62,40);h=np.where(np.cos(a)<0,0,0);R=[np.stack([c[0]+np.sin(a)*(r[0]+.032),0*a+o+.02+k+.03*np.clip(-np.cos(a),0,1)-.0,c[2]+np.cos(a)*(r[2]+.030)],1) for k in(-.014,.014)];
        else:a=np.linspace(.75,2*np.pi-.75,40);R=[np.stack([c[0]+np.sin(a)*(r[0]+.021),0*a+o+k-.03*np.clip(-np.cos(a),0,1)*1,c[2]+np.cos(a)*(r[2]+.021)],1) for k in(-.014,.014)]
        m=malha('elastico',*grade(np.array(R)),s.M['fita'],w=w);mod(m,'SOLIDIFY',thickness=.003,offset=0);aplica(m);m['rigido']=1;s.P.append(m)
    def boina(s,mat):
        w=np.eye(17)[4];c,r=s.casco();n=44;A=np.linspace(0,2*np.pi,n,endpoint=False);yb=lambda a:.038+.008*np.cos(a);G=[];cai=np.stack([0*A-.0,0*A,0*A],1)
        for k,f,y,dx in((0,.006,0,0),(.2,.008,.022,0),(.35,.020,.034,-.004),(.55,.030,.048,-.014),(.75,.012,.064,-.016),(.9,-.03,.070,-.014),(1,-.085,.071,-.010)):
            rx,rz=r[0]+f,r[2]+f;p=np.stack([np.sin(A)*rx+dx,yb(A)+y,np.cos(A)*rz-.004],1);desce=np.clip(-np.sin(A),0,1)**1.5*(.050 if .3<k<.95 else .02 if k>=.95 else 0);p[:,1]-=desce;p[:,0]-=np.clip(-np.sin(A),0,1)*(.018 if .3<k<.9 else 0);p[:,1]+=np.clip(np.cos(A),0,1)**2*np.clip(np.sin(A)*.6+.6,0,1)*(.012 if k>.3 else 0);G.append(p)
        G=np.array(G);v,f=grade(G,True);f.append([(len(G)-1)*n+i for i in range(n)]);v=v+c;o=malha('boina',v,f,s.M[mat],w=w);mod(o,'SUBSURF',levels=2,render_levels=2);aplica(o);p=co(o.data);rs=np.sin(p[:,0]*61+p[:,2]*37)*np.sin(p[:,2]*53-p[:,0]*21);k=np.clip((p[:,1]-c[1]-.06)/.03,0,1);p[:,1]+=rs*k*.004;poe(o.data,p);o['rigido']=1;s.P.append(o)
        s.duro('debrum',[tubo(G[0]+c,.004,6,True)],'couro',w)
    def bone(s,mat,tras=False):
        w=np.eye(17)[4];G,A=s.domo(np.array([.007,.020,.008]),lambda a:.045-.010*(1-math.cos(a))*.5,sup=2.2);c=s.hc;n=len(A);o=malha('bone',*grade(G,True),s.M[mat],w=w);mod(o,'SOLIDIFY',thickness=.002,offset=1);mod(o,'SUBSURF',levels=1,render_levels=1);aplica(o);o['rigido']=1;s.P.append(o)
        sg=-1 if tras else 1;b=[];th=np.linspace(-.95,.95,21)
        for k in np.linspace(0,1,7):b.append(np.stack([np.sin(th)*(s.hr[0]+.008+.004*k),.044-.010*(1-np.cos(th))*.5-.022*k*k-.010*(np.sin(th)**2)*(k>0)*1.6*k,sg*(np.cos(th)*(s.hr[2]+.008)+k*.072*np.cos(th*1.35)**.7)],1)+c)
        o=malha('aba',*grade(np.array(b)),s.M[mat],w=w);mod(o,'SOLIDIFY',thickness=.004,offset=0);mod(o,'SUBSURF',levels=1,render_levels=1);aplica(o);o['rigido']=1;s.P.append(o);s.duro('botao',[(bloco(.012,.012,.004,.002)[0][:,[0,2,1]]+c+[0,s.hr[1]+.019,0],bloco(.012,.012,.004,.002)[1])],mat,w)
    def cabelo(s,mat,alto,mascara,cacho=0,topo=0,seed=0,nome='cabelo'):
        m=mascara;k=[i for i,q in enumerate(s.f) if all(m[a]>.25 for a in q if a>=0) and s.w[s.f[i][0],4]>.5];us=np.unique(s.f[k]);us=us[us>=0];mp=-np.ones(len(s.v),int);mp[us]=np.arange(len(us));o=malha(nome,s.v[us],np.where(s.f[k]>=0,mp[s.f[k]],-1),s.M[mat],s.uv,s.fu[k])
        a=o.data.attributes.new('m','FLOAT','POINT');a.data.foreach_set('value',m[us].astype(float));mod(o,'SUBSURF',levels=4 if cacho else 3,render_levels=4 if cacho else 3,subdivision_type='CATMULL_CLARK');aplica(o);p=co(o.data);n=normais(o.data);t=np.empty(len(p));o.data.attributes['m'].data.foreach_get('value',t);t=np.clip((t-.3)/.5,0,1)
        from mathutils import noise;h=np.clip((p[:,1]-s.olho[1]-.035)/.045,0,1);d=(.0015+alto*(.35+.65*h)+topo*h**1.5)*t
        if cacho:z=np.array([noise.noise(Vector(q*cacho)+Vector((seed,0,0)))+.5*noise.noise(Vector(q*cacho*2.1)) for q in p]);d+=t*h*(alto+topo)*.45*z
        else:z=np.array([noise.noise(Vector(q*260)) for q in p]);d+=t*.0006*z
        poe(o.data,p+n*d[:,None]);pesa(o,np.eye(17)[4]);s.P.append(o);return o
    # ------------------------------------------------ adornos
    def corrente(s,mat,roupa=None,queda=.13,r=.0032,ping=0):
        J=s.j;A=np.linspace(0,2*np.pi,90,endpoint=False);ar=s.arvore([s.o]+([roupa] if roupa else []));P=[];cz=J[3,2]+.008
        def topo(a):x=.080*math.sin(a);z=cz+.055*math.cos(a);h=ar.ray_cast(Vector((x,J[3,1]+.075,z+(.0 if math.cos(a)>0 else -.02))),Vector((0,-1,0)));return np.array(h[0]) if h[0] else np.array([x,J[3,1],z])
        k0=.05;a0=math.acos(k0);yt=topo(a0)[1]
        for a in A:
            c=math.cos(a)
            if c<=k0:P.append(topo(a));continue
            f=(c-k0)/(1-k0);x=.080*math.sin(a);y=yt-(yt-J[3,1]+queda)*f**1.15;h=ar.ray_cast(Vector((x,y,.5)),Vector((0,0,-1)));P.append(np.array(h[0]))
        P=np.array(P);c=P.mean(0)
        for _ in range(4):P=(np.roll(P,1,0)+np.roll(P,-1,0))*.25+P*.5
        P=P+ (P-c)/np.linalg.norm(P-c,axis=1,keepdims=True)*.002;o=s.mole('corrente',[tubo(P,r*(1+.35*np.cos(np.arange(90)*np.pi)),6,True)],mat)
        if ping:b=P[0];v,f=chapa([(-.004,-.03),(.004,-.03),(.004,.0),(.012,.0),(.012,.007),(.004,.007),(.004,.016),(-.004,.016),(-.004,.007),(-.012,.007),(-.012,0),(-.004,0)],.003,.001);s.duro('pingente',[(v+b+[0,-.02,.002],f)],mat)
    def faixa(s,mat,roupa,de,ate,larg=.03,bolsa=None,mb='bolsa',esp=.004):   # alça atravessada no peito, com bolsa
        J=s.j;q=[s.v[(s.bracos<.5)&(s.w[:,4]<.1)]];q+=[co(roupa.data)[pesos(roupa)[:,5:11].sum(1)<.5]] if roupa else [];T=Perfil([a[abs(a[:,0])<s.larg*.9] for a in q],(0,0,J[2,2]),s.cin-.06,J[3,1]-.005,ny=22,lisa=3)
        a=np.array([.088,ate,J[2,2]]);b=np.array([-.13,de,J[2,2]]);u=np.cross(a-b,[0,0,1.]);B_=Perfil(q,(a+b)/2,-.03,.03,eixo=-u if u[1]<0 else u,frente=(0,0,1),ny=5,raio=.6,lisa=3);S=np.linspace(0,2*B_.meia,64,endpoint=False);G=np.array([B_(S,larg/2*k,f) for k,f in((-1,.0),(-1,esp),(1,esp),(1,.0))])
        A_=s.arvore([s.o]+([roupa] if roupa else []));dl=np.zeros((64,3))   # encosta a alça onde ela ficou solta do corpo
        for i in range(64):
            m=G[:,i].mean(0);r=A_.find_nearest(Vector(m))
            if r[0] is not None and r[3]>.010:dl[i]=(np.array(r[0])-m)*(1-.007/r[3])
        for _ in range(3):dl=.5*dl+.25*(np.roll(dl,1,0)+np.roll(dl,-1,0))
        G=G+dl[None];s.mole('faixa',[grade(G,True)],mat)
        if bolsa:x,yb,(w,h,d)=bolsa;s.duro('bolsa',[moldada(T,chapa(redondo(w,h,.025),d,.014),x,yb,esp,curva=.4)],mb);s.duro('ziper',[moldada(T,bloco(w*.8,.008,.003,.001),x,yb+h*.25,esp+d,curva=.4)],'metal')
    def meiape(s,mat):                                # meia no pé inteiro, dedos juntos
        al=s.j[13,1]+.09;o=pano(s,'meia',lambda v,w:(w[:,[12,13,15,16]].sum(1)>.5)&(v[:,1]<al+.05),.006,s.M[mat],[((0,al,0),(0,1,0),lambda p:1)],quadros=0,lisa=9,une=.006);p=co(o.data);p[:,1]=np.maximum(p[:,1],.001);poe(o.data,p);s.P.append(o);return o
    def colete_rua(s,roupa,mat):                       # porta-carregador de peito, com carregador curvo à mostra
        T=s.T;J=s.j;y=J[2,1]-.015;L=2*T.meia;S=np.linspace(0,L,44,endpoint=False);s.duro('cintap',[grade(np.array([T(S,y-.05,.0),T(S,y-.05,.008),T(S,y+.05,.008),T(S,y+.05,.0)]),True)],mat);b=[];p=[];a=[]
        for i in range(4):
            x=(i-1.5)*.078;b.append(moldada(T,chapa(redondo(.072,.15,.008),.034,.007),x,y-.01,.007,curva=.5));a.append(moldada(T,chapa(redondo(.074,.055,.008),.005,.002),x,y+.045,.040,curva=.5))
            if i in(1,2):p.append(moldada(T,chapa([(-.028,-.05),(.028,-.05),(.030,.05),(-.026,.06)],.022,.004),x,y+.085,.012,curva=.3))
        b+=[moldada(T,chapa(redondo(.085,.12,.012),.045,.012),L_*(.078*2+.055),y-.01,.007,curva=.4) for L_ in(1,-1)];s.duro('bolsos',b,mat);s.duro('abas',a,mat);s.duro('pentes',p,'polimero')
        x=-.10;s.duro('radio',[moldada(T,chapa(redondo(.055,.11,.008),.032,.006),x,y+.13,.006,curva=.1)],'plastico');q=T(x-.014,y+.18,.02);s.duro('antena',[tubo([q,q+[0,.05,0],q+[-.003,.15,-.006]],[.006,.005,.0035])],'plastico')
        q=pesos(roupa);c=co(roupa.data)[q[:,6:8].sum(1)+q[:,9:11].sum(1)<.3];al=[]
        for sg in(1,-1):
            yc=y;A=Perfil([c[(abs(c[:,0]-sg*.085)<.045)&(c[:,1]>yc)]],(sg*.085,yc,J[2,2]),-.03,.03,eixo=(1,0,0),frente=(0,1,0),ny=6,raio=.45);S=np.linspace(*np.interp([-1.62,1.62],A.A,A.S),40);al.append(grade(np.array([A(S,k,f) for k,f in((-.016,.0),(-.016,.006),(.016,.006),(.016,.0))]).transpose(1,0,2),True))
        s.mole('alcas',al,'fita')
    def mochila(s,roupa,mat):
        T=s.tronco(roupa);J=s.j;y=J[2,1]+.06;v,f=chapa(redondo(.27,.36,.05,6),.10,.018,passo=.03,seg=3);k=1-.25*(v[:,1]/.18)**2;v[:,2]*=k;s.duro('mochila',[moldada(T,(v,f),T.meia,y,-.006,curva=.6),moldada(T,chapa(redondo(.20,.14,.03),.030,.010),T.meia,y-.08,.085,curva=.6)],mat);s.duro('ziper',[moldada(T,tubo([(.10*math.cos(a),.03+.105*math.sin(a),0) for a in np.linspace(0,math.pi,14)],.003,5),T.meia,y,.092,curva=.6)],'metal')
        q=pesos(roupa);c=co(roupa.data)[q[:,6:8].sum(1)+q[:,9:11].sum(1)<.3];c=np.concatenate([c,s.v[(s.bracos<.5)&(s.w[:,3:5].sum(1)<.3)&(s.v[:,1]>J[2,1])]]);al=[]
        for sg in(1,-1):
            A=Perfil([c[(abs(c[:,0]-sg*.105)<.04)&(c[:,1]>J[2,1]-.02)]],(sg*.105,J[2,1],J[2,2]),-.03,.03,eixo=(1,0,0),frente=(0,1,0),ny=6,raio=.45);S=np.linspace(A.S[0]*.5,A.S[-1]*.5,40);al.append(grade(np.array([A(S,k,f) for k,f in((-.022,.002),(-.022,.016),(.022,.016),(.022,.002))]).transpose(1,0,2),True));fim=al[-1][0].reshape(40,4,3)[[0,-1]].mean(1);fim=fim[fim[:,2].argmax()];sf=np.interp(math.atan2(fim[0]-T.c[0],fim[2]-T.c[2]),T.A,T.S);S=np.linspace(sf,sg*(T.meia-.10),30);yy=np.linspace(fim[1]+.01,y-.14,30);al.append(grade(np.array([T(S,yy+k,f) for k,f in((-.014,.002),(-.014,.012),(.014,.012),(.014,.002))]).transpose(1,0,2),True))
        s.mole('alcas',al,mat)
