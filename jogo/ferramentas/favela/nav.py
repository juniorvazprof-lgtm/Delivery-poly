# confere: o que da para andar, pontos fora do caminho e rotas
import numpy as np,planta as pl,sys
C=list(pl.COL)
try:
    import json;C=json.load(open('out/dados.json'))['caixas'] if 'd' in sys.argv else [a+b+[t] for a,b,t in C]
except Exception as e:print(e)
x0,z0,W,H=-24,-22,96,106;X=x0+(np.arange(W)+.5)*.5;Z=z0+(np.arange(H)+.5)*.5;G=np.array([[pl.chao(x,z) if pl.chao(x,z) is not None else np.nan for x in X] for z in Z]);L=~np.isnan(G)
for c in C:
    if c[6]=='chao':continue
    m=np.zeros((H,W),bool);m[np.ix_((Z>c[2]-.42)&(Z<c[5]+.42),(X>c[0]-.42)&(X<c[3]+.42))]=1;L&=~(m&(c[4]>G+.3)&(c[1]<G+1.7))
q=lambda p:(int((p[1]-z0)/.5),int((p[0]-x0)/.5));V=np.zeros_like(L);f=[q(pl.BASES[0])];V[f[0]]=1;D={f[0]:0};k=0
while k<len(f):
    j,i=f[k];k+=1
    for a,b in((1,0),(-1,0),(0,1),(0,-1)):
        n=(j+a,i+b)
        if 0<=n[0]<H and 0<=n[1]<W and L[n] and not V[n] and abs(G[n]-G[j,i])<.4:V[n]=1;D[n]=D[j,i]+.5;f.append(n)
J=np.argwhere(V);print('caixas',len(C),'livre',V.sum()/4,'m2 ilhado',(L&~V).sum()/4,'faces',len(pl.Q))
for p in pl.RONDA+pl.BASES+[p for r in pl.ROTAS.values() for p in r]:
    d=np.hypot(*(J-np.array(q(p))).T).min()/2
    if d>.5:print('fora',p,round(d,1))
for j in range(H):print(''.join('+' if any(q(p)==(j,i) for p in pl.RONDA) else '.' if V[j,i] else 'o' if L[j,i] else '#' for i in range(W)))
print('base a base',D.get(q(pl.BASES[1])),'largo de baixo',D.get(q((-6.2,3))))
