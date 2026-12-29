# encosta ou tira moveis que fecham a passagem. Usa os tamanhos de out/dados.json (gerado por monta.py com os moveis no lugar original) e escreve ajuste.json
import json,sys,numpy as np,planta as pl
import moveis as mv
P=mv.ORIG;W0=len(pl.COL);D=json.load(open('out/dados.json'))['caixas'];k=W0;tam=[]
for q in P:
    n=(2 if q[6]=='mesa' else 1) if q[6] else 0;tam.append(D[k:k+n]);k+=n
PAR=D[:W0]+D[k:];print('paredes',W0,'moveis',k-W0,'extras',len(D)-k)
x0,z0,W,H=-20,-21,80,102;X=x0+(np.arange(W)+.5)*.5;Z=z0+(np.arange(H)+.5)*.5
G=np.array([[pl.chao(x,z) if pl.chao(x,z) is not None else np.nan for x in X] for z in Z]);L0=~np.isnan(G)
def tampa(cs,f=.42):
    M=np.zeros((H,W),bool)
    for c in cs:
        if c[6]=='chao':continue
        zi=np.where((Z>c[2]-f)&(Z<c[5]+f))[0];xi=np.where((X>c[0]-f)&(X<c[3]+f))[0]
        if len(zi) and len(xi):s=np.ix_(zi,xi);M[s]|=(c[4]>G[s]+.3)&(c[1]<G[s]+1.7)
    return M
def dist(L,a):
    d=np.full((H,W),1e9);d[a]=0;f=[a]
    for j,i in f:
        for p,q in((1,0),(-1,0),(0,1),(0,-1)):
            y,x=j+p,i+q
            if 0<=y<H and 0<=x<W and L[y,x] and d[y,x]>1e8 and abs(G[y,x]-G[j,i])<.4:d[y,x]=d[j,i]+.5;f.append((y,x))
    return d
def perto(L,p):J=np.argwhere(L);return tuple(J[np.hypot(*(J-[(p[1]-z0)/.5-.5,(p[0]-x0)/.5-.5]).T).argmin()])
PT=[pl.BASES[0],pl.BASES[1],(-12.5,3),(-2,8),(-4.5,-7),(16.6,6)];L=L0&~tampa(PAR);print('livre sem moveis',L.sum()/4)
def mede(L):
    r=[]
    for p in PT:r.append(dist(L,perto(L,p)))
    return r
base=mede(L);ILH=(L&(base[0]>1e8)).sum();print('ilhado de saida',ILH)
def ok(M):
    N=L&~M;d=dist(N,perto(N,PT[0]))
    if ((N&(d>1e8)).sum()-ILH)>3:return False
    for i in range(len(PT)):
        d=mede1[i]=dist(N,perto(N,PT[i]))
        for p in range(len(PT)):
            a=base[i][perto(L_,PT[p])];b=d[perto(N,PT[p])]
            if b>a+1.5+ (0 if a<1e8 else 1e9):return False
        # nenhum canto pode ficar com volta muito maior do que antes
        dif=(d-base[i])[N&(base[i]<1e8)]
        if dif.size and dif.max()>5:return False
    return True
mede1=[0]*9;L_=L.copy()
g=[];usa=set()
for i,q in enumerate(P):
    if i in usa or not tam[i]:continue
    m=[j for j,w in enumerate(P) if j not in usa and abs(w[1]-q[1])<.45 and abs(w[2]-q[2])<.45 and q[4]<50 and (j==i or w[4]>.05 or w[6])];usa|=set(m);g.append(m)
g.sort(key=lambda m:-sum((b[3]-b[0])*(b[5]-b[2]) for i in m for b in tam[i]))
off=sorted([(a*.25,b*.25) for a in range(-10,11) for b in range(-10,11)],key=lambda o:np.hypot(*o));R={};postos=[]
bate=lambda b,cs:any(b[0]<c[3]-.03 and b[3]>c[0]+.03 and b[2]<c[5]-.03 and b[5]>c[2]+.03 and b[1]+.1<c[4] and b[4]>c[1] for c in cs if c[6]!='chao')
for m in g:
    bs=[b for i in m for b in tam[i]];feito=None
    for dx,dz in off:
        c=[[b[0]+dx,b[1],b[2]+dz,b[3]+dx,b[4],b[5]+dz,b[6]] for b in bs]
        if dx or dz:
            y0=pl.chao(P[m[0]][1],P[m[0]][2]);cant=[pl.chao(x,z) for b in c for x in(b[0]-.02,b[3]+.02) for z in(b[2]-.02,b[5]+.02)]
            if any(v is None or abs(v-(y0 or 0))>.03 for v in cant) or any(bate(b,PAR+postos) for b in c):continue
        if ok(tampa(postos+c)):feito=(dx,dz);break
    if feito is None:R.update({i:None for i in m});print('tira',P[m[0]][0],P[m[0]][1:3])
    else:
        postos+=c
        if any(feito):R.update({i:feito for i in m});print('move',P[m[0]][0],P[m[0]][1:3],feito)
json.dump(R,open('ajuste.json','w'));N=L&~tampa(postos);d=dist(N,perto(N,PT[0]));print('livre',N.sum()/4,'ilhado',(N&(d>1e8)).sum()/4,'base a base',d[perto(N,PT[1])],'antes',base[0][perto(L,PT[1])])
