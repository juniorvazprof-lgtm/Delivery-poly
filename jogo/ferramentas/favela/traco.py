# Traco do "Alto do Sol" tirado do proprio PDF da planta: 7,2 pt = 1 m, norte para cima. x leste, z sul, origem no centro do quadrado de 100 m.
import re,json,numpy as np
from shapely.geometry import LineString,Polygon,box,Point,MultiPolygon
from shapely.ops import unary_union
t=open('../ref/p.svg').read();t=re.sub(r'<defs>.*?</defs>','',t,flags=re.S);PX=lambda x,y:((x-40)/7.2-50,(870-y)/7.2-50);PG=lambda x,y:((x-40)/7.2-50,(y-150)/7.2-50)
VIAS=[];LANCES={};CLARO=[];ESC=[]
for m in re.finditer(r'<path ([^>]*?)/>',t):
    a=m[1];d=re.search(r' d="([^"]*)"',a)[1];w=re.search(r'stroke-width="([\d.]+)"',a);s=re.search(r'stroke="rgb\(([^"]*)\)"',a);f=re.search(r'fill="rgb\(([^"]*)\)"',a);p=[tuple(map(float,q)) for q in re.findall(r'[ML] (-?[\d.]+) (-?[\d.]+)',d)]
    if w and s and s[1].startswith('94.9'):VIAS.append((float(w[1])/7.2,[PX(*q) for q in p]))
    elif w and s and w[1]=='0.756':LANCES.setdefault(round((p[0][0]+p[1][0])/2,1),[]).append(p[0][1])
    elif f and f[1].startswith('94.9') and len(p)>=4:xs,ys=[q[0] for q in p],[q[1] for q in p];CLARO.append(PG(min(xs),min(ys))+PG(max(xs),max(ys)))
    elif f and f[1].startswith('7.84') and 'C' in d:
        q=[float(v) for v in re.findall(r'-?[\d.]+',d)];xs,ys=q[::2],q[1::2];w_,h_=max(xs)-min(xs),max(ys)-min(ys)
        if w_<25:ESC.append(PG(min(xs),min(ys))+PG(max(xs),max(ys)))
CLARO=[q for q in CLARO if q[1]<50]
# larguras pedidas depois de jogar: direita (escadao, ate a laje B) igual a esquerda (ladeira) e centro com 1,90 m
for i_,w_ in {4:2.8,6:2.8,7:2.8,3:1.9}.items():VIAS[i_]=(w_,VIAS[i_][1])
FL=[]                                                                      # lances: x, z de cima, z de baixo
for x,ys in LANCES.items():
    ys=sorted(ys);g=[ys[0:1]]
    for y in ys[1:]:(g[-1].append(y) if y-g[-1][-1]<3 else g.append([y]))
    for q in g:FL.append((PX(x,0)[0],PX(0,q[-1])[1],PX(0,q[0])[1],len(q)))

R2=lambda v:round(v,3)
# ---- alturas: cada lance sobe 3 m; o que falta e' ladeira distribuida pelos trechos retos
def reparte(p,h0,h1):
    L=np.r_[0,np.cumsum([max(.1,np.hypot(b[0]-a[0],b[1]-a[1])-2) for a,b in zip(p,p[1:])])];return list(h0+(h1-h0)*L/L[-1])
v=[q for _,q in VIAS]
ALT=[reparte(v[0][:6],12,9)+[6,6],[12]*6+[9]*2,[12]*3+[9]*2+[6]*3,[0]*4+[3]*3+[6]*3][0:3]+[[0]*4+[3]*2+[6]*3]+[reparte(v[4],0,3),reparte(v[5],3,6),[0,0,0,0,3,3,6,6,6],[6,6,9,9,9,9,9,9],[6]*6,[6]*4+[9]*4,[3]*6,[3,3.9,4.5,5.1],[5.1,5.1],[5.1,5.1,5.4,5.7,6.]]
NOMES='defesaA defesaB defesaBar meio ladeira quadra escadao escadaoB oficina varal conector acesso atalho saida'.split()
for (w,p),a,n in zip(VIAS,ALT,NOMES):assert len(p)==len(a),(n,len(p),len(a))
SALAS=dict(zip('defesa ataque quadra laje bar'.split(),CLARO[:5]))
def nivel(x,z):                                                            # altura do vertice de via mais perto
    m=(1e9,0)
    for (w,p),a in zip(VIAS,ALT):
        for (px,pz),y in zip(p,a):m=min(m,((px-x)**2+(pz-z)**2,y))
    return m[1]
QUAD=[(box(*q),nivel((q[0]+q[2])/2,(q[1]+q[3])/2)) for q in CLARO];BQ=unary_union([q for q,_ in QUAD])
TIRA=[];CORPO=[]                                                               # corpo: (poligono, origem, direcao, comprimento, h0, h1, lance, via, largura)
VAO={}
for passo in(0,1):
  if passo:
    def rep(i,j,h0,h1):L=np.r_[0,np.cumsum([VAO.get((i,k),0) for k in range(j)])];ALT[i][:j+1]=[float(q) for q in h0+(h1-h0)*L/L[-1]]
    rep(0,5,12,9);rep(4,len(v[4])-1,0,3);rep(5,len(v[5])-1,3,6);T=[VAO.get((11,k),0) for k in range(3)]+[VAO.get((13,k),0) for k in range(4)];L=[3+3*q/sum(T) for q in np.r_[0,np.cumsum(T)]];ALT[11]=L[:4];ALT[12]=[L[3]]*2;ALT[13]=L[3:]
  TIRA=[]
  for i,((w,p),a) in enumerate(zip(VIAS,ALT)):
    TIRA.append(LineString(p).buffer(w/2,cap_style='flat',join_style='mitre',mitre_limit=3))
    for k in range(len(p)-1):
        o,e=np.array(p[k]),np.array(p[k+1]);L=np.hypot(*(e-o));d=(e-o)/L;n=np.array([-d[1],d[0]])
        def folga(j):
            if j in(0,len(p)-1):return .05
            u,v_=np.array(p[j])-p[j-1],np.array(p[j+1])-p[j];g=abs(np.arctan2(u[0]*v_[1]-u[1]*v_[0],u@v_));return w/2*np.tan(g/2)+.04
        ss=np.arange(0,L,.02);liv=np.array([not LineString([o+d*s-n*w/2,o+d*s+n*w/2]).intersects(BQ) for s in ss])&(ss>folga(k))&(ss<L-folga(k+1))
        if not liv.any():continue
        s0,s1=ss[liv][0],ss[liv][-1];VAO[i,k]=s1-s0
        if passo==0:continue
        fl=[f for f in FL if abs(d[0])<.01 and abs(f[0]-o[0])<.2 and min(o[1],e[1])<f[1] and f[2]<max(o[1],e[1])];h0,h1=a[k],a[k+1]
        def corpo(s0,s1,h0,h1,l):
            if s1-s0>.02:CORPO.append((Polygon([o+d*s0-n*w/2,o+d*s1-n*w/2,o+d*s1+n*w/2,o+d*s0+n*w/2]),o+d*s0,d,s1-s0,h0,h1,l,i,w))
        if fl:
            f=fl[0];q=sorted((abs(f[1]-o[1]),abs(f[2]-o[1])));q=(max(q[0],s0),min(q[1],s1));corpo(s0,q[0],h0,h0,0);corpo(*q,h0,h1,1);corpo(q[1],s1,h1,h1,0)
        else:corpo(s0,s1,h0,h1,0)
CHAO=unary_union(TIRA+[q for q,_ in QUAD]).buffer(.004,join_style='mitre').buffer(-.004,join_style='mitre').simplify(.012)
PECAS=[(c[0],)+c[1:] for c in CORPO];resto=CHAO.difference(unary_union([c[0].buffer(1e-4) for c in CORPO]))
PLANO=[(g,nivel(*np.array(g.representative_point().coords[0]))) for g in getattr(resto,'geoms',[resto]) if g.area>.01]
PLANO=[(g,next((h for q,h in QUAD if q.intersection(g).area>.3*g.area or q.intersection(g).area>.5*q.area),nivel(g.centroid.x,g.centroid.y))) for g,_ in PLANO]
def altura(x,z,perto=False):
    P=Point(x,z)
    for g,h in PLANO:
        if g.covers(P):return h
    for c in CORPO:
        if c[0].covers(P):return c[4]+(c[5]-c[4])*np.clip(((np.array([x,z])-c[1])@c[2])/c[3],0,1)
    if CHAO.buffer(.02).covers(P) or perto:                                     # frestas e fora: vale o pedaco mais perto
        m=min([(g.distance(P),h) for g,h in PLANO]+[(c[0].distance(P),c[4]+(c[5]-c[4])*np.clip(((np.array([x,z])-c[1])@c[2])/c[3],0,1)) for c in CORPO]);return m[1]
if __name__=='__main__':
    print('salas',{k:[round(v,1) for v in q] for k,q in SALAS.items()});print('caixas',[tuple(round(v,1) for v in q) for q in ESC])
    print('area',round(CHAO.area),CHAO.geom_type,'furos',len(CHAO.interiors),'parede',round(CHAO.length),'pecas',len(CORPO),len(PLANO))
    for c in CORPO:
        i_=100*abs(c[5]-c[4])/c[3]
        if i_>11 and not c[6]:print('ingreme',NOMES[c[7]],round(i_),c[1].round(1),round(c[3],1))
        if c[6]:print('lance',NOMES[c[7]],round(c[3],2),c[4],c[5])
    # degrau entre pecas vizinhas
    import itertools
    for g,h in PLANO:
        for c in CORPO:
            I=g.buffer(.01).intersection(c[0])
            if I.area>1e-3:
                q=np.array(I.centroid.coords[0]);y=c[4]+(c[5]-c[4])*np.clip(((q-c[1])@c[2])/c[3],0,1)
                if abs(y-h)>.03:print('degrau',NOMES[c[7]],q.round(1),round(h,2),round(y,2))
    # tempos: caminho mais curto pelo eixo das vias
    import heapq;N={}
    for (w,p) in VIAS:
        for a,b in zip(p,p[1:]):a,b=[tuple(np.round(q,0)) for q in(a,b)];l=np.hypot(a[0]-b[0],a[1]-b[1]);N.setdefault(a,[]).append((b,l));N.setdefault(b,[]).append((a,l))
    def dist(a):
        D={a:0};f=[(0,a)]
        while f:
            d,u=heapq.heappop(f)
            for q,l in N[u]:
                if d+l<D.get(q,1e9):D[q]=d+l;heapq.heappush(f,(d+l,q))
        return D
    at,de=dist((1,42)),dist((-2,-42));print({k:(round(at[q]),round(de[q])) for k,q in dict(A=(-34,-14),B=(33,-13),bar=(-1,-2),J1=(-27,13),meio=(-4,18),leste=(28,14),base=(-2,-42)).items()})

    # malha dos bots: celula .25, corpo .31
    from shapely import contains_xy
    c=.25;xs=np.arange(-50+c/2,50,c);X,Z=np.meshgrid(xs,xs);M=contains_xy(CHAO.buffer(-.31),X,Z)
    from scipy.ndimage import label
    l,n=label(M);print('celulas',M.sum(),'partes',n,[int((l==k).sum()) for k in range(1,n+1)][:9])
