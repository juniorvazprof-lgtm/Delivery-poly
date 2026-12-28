import json,numpy as np;from ronda import *
D=json.load(open('out/dados.json'));x0,z0,W,H=-30,-23,120,92;C=[c for c in D['caixas'] if c[4]>.3 and c[1]<1.7];X=x0+(np.arange(W)+.5)*.5;Z=z0+(np.arange(H)+.5)*.5;L=np.ones((H,W),bool)
for c in C:L[np.ix_((Z>c[2]-.42)&(Z<c[5]+.42),(X>c[0]-.42)&(X<c[3]+.42))]=0
q=lambda p:(int((p[1]-z0)/.5),int((p[0]-x0)/.5));V=np.zeros_like(L);f=[q(INI)];V[f[0]]=1
while f:
    j,i=f.pop()
    for a,b in((1,0),(-1,0),(0,1),(0,-1)):
        n=(j+a,i+b)
        if 0<=n[0]<H and 0<=n[1]<W and L[n] and not V[n]:V[n]=1;f.append(n)
J=np.argwhere(V);print('caixas',len(D['caixas']),'livre',V.sum()/4,'m2 ilhado',(L&~V).sum()/4)
for p in RONDA+[INI]:
    d=np.hypot(*(J-np.array(q(p))).T).min()/2
    if d>0:print('ronda fora',p,round(d,1))
for j in range(H):print(''.join('+' if any(q(p)==(j,i) for p in RONDA) else '.' if V[j,i] else 'o' if L[j,i] else '#' for i in range(W)))
