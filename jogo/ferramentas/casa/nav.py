import json,numpy as np,re
D=json.load(open('out/dados.json'));x0,z0,W,H=-12,-11,48,46
L=np.ones((H,W),bool)
for j in range(H):
    for i in range(W):
        x,z=x0+(i+.5)*.5,z0+(j+.5)*.5
        L[j,i]=not any(c[4]>.3 and c[1]<1.7 and c[0]-.42<x<c[3]+.42 and c[2]-.42<z<c[5]+.42 for c in D['caixas'])
s=open('../../js/casa.js').read();P=[(float(a),float(b)) for a,b in re.findall(r"\[(-?[\d.]+), (-?[\d.]+), -?\d+, '",s)];R=[(float(a),float(b)) for a,b in re.findall(r"\[(-?[\d.]+), (-?[\d.]+)\]",s.split('RONDA')[1].split('.map')[0])]
q=lambda p:(int((p[1]-z0)/.5),int((p[0]-x0)/.5));V=np.zeros_like(L);f=[q((-1.25,10.6))];V[f[0]]=1
while f:
    j,i=f.pop()
    for a,b in((1,0),(-1,0),(0,1),(0,-1)):
        n=(j+a,i+b)
        if 0<=n[0]<H and 0<=n[1]<W and L[n] and not V[n]:V[n]=1;f.append(n)
def perto(p):j,i=q(p);return min([np.hypot(a-j,b-i)/2 for a in range(H) for b in range(W) if V[a,b]])
print('refens',[(p,round(perto(p),1)) for p in P]);print('ronda',[(p,round(perto(p),1)) for p in R if perto(p)>0])
G=[''.join('.' if V[j,i] else('o' if L[j,i] else '#') for i in range(W)) for j in range(H)]
for p in P:j,i=q(p);G[j]=G[j][:i]+'R'+G[j][i+1:]
for p in R:j,i=q(p);G[j]=G[j][:i]+('x' if G[j][i]=='#' else '+')+G[j][i+1:]
print('\n'.join(G[6:34]))
