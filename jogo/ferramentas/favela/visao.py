# linhas de visao: quanto do mapa se ve de cada ponto e se uma base enxerga a outra
import numpy as np,sys,importlib
def mede(pl):
    C=[a+b for a,b,t in pl.COL if t!='chao'];C=np.array(C,float);P=[]
    for x in np.arange(-19.75,20,1.):
        for z in np.arange(-20.75,30,1.):
            y=pl.chao(x,z)
            if y is None or ((x>C[:,0]-.3)&(x<C[:,3]+.3)&(z>C[:,2]-.3)&(z<C[:,5]+.3)&(C[:,1]<y+1.7)&(C[:,4]>y+.3)).any():continue
            P.append((x,y+1.55,z))
    P=np.array(P);n=len(P);V=np.zeros((n,n),bool)
    for i in range(n):
        d=P-P[i];d[np.abs(d)<1e-6]=1e-6;a=(C[None,:,:3]-P[i])/d[:,None];b=(C[None,:,3:]-P[i])/d[:,None];lo=np.minimum(a,b).max(2);hi=np.maximum(a,b).min(2);V[i]=~((lo<=hi)&(hi>0)&(lo<1)).any(1)
    # degraus do proprio terreno
    D=np.hypot(P[:,None,0]-P[None,:,0],P[:,None,2]-P[None,:,2]);W=V*D;B=[np.hypot(P[:,0]-b[0],P[:,2]-b[1]).argsort()[:25] for b in pl.BASES]
    print(n,'pontos; ve em media %.0f%% do mapa; linha mais longa: mediana %.0f m, 90%% %.0f m, maxima %.0f m; pares acima de 20 m %.1f%%; bases se veem:'%(V.mean()*100,np.median(W.max(1)),np.percentile(W.max(1),90),W.max(),(V&(D>20)).mean()*100),V[np.ix_(B[0],B[1])].any())
    i=np.unravel_index(W.argsort(None)[::-1][:400:80],W.shape);print([(P[a][[0,2]].tolist(),P[b][[0,2]].tolist()) for a,b in zip(*i)])
sys.path.insert(0,sys.argv[1]);mede(importlib.import_module('planta'))
