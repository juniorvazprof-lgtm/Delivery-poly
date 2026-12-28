# corpo e equipamento por campo de distancia -> malha densa (metros, eixos do Blender: x esquerda do soldado, -y frente, z cima)
import numpy as np,time
from skimage.measure import marching_cubes
T0=time.time();V=.0034;LO=np.array([-.62,-.30,-.012]);HI=np.array([.62,.36,1.90]);n=((HI-LO)/V).astype(int)+1
ax=[LO[i]+np.arange(n[i])*V for i in range(3)]
# primitivas: (tipo, params, regiao, suavidade)   f = -y (frente positiva)
def mirror(p): return [(-1,p),(1,p)]
PR=[]
def cap(a,b,ra,rb,reg,k=.03,esc=(1,1,1)): PR.append(('c',np.array(a,float),np.array(b,float),ra,rb,reg,k,np.array(esc,float)))
def eli(c,r,reg,k=.03): PR.append(('e',np.array(c,float),np.array(r,float),0,0,reg,k,None))
def cx(c,h,r,reg,k=.004,curva=0,giro=0): PR.append(('b',np.array(c,float),np.array(h,float),r,curva,reg,k,giro))
CLO,COL,CAP,LEN,BOT,BAL,PRE,SOL=range(8)   # tecido, colete, capacete, lente, bota, balaclava, preto, sola
eli((0,.0,1.33),(.180,.124,.205),CLO,.06);eli((0,.005,1.12),(.166,.124,.19),CLO,.06);eli((0,-.012,.97),(.165,.122,.125),CLO,.06)
for s in(-1,1):
    cap((0,-.012,1.485),(s*.165,-.012,1.432),.052,.066,CLO,.05);cap((s*.184,-.016+.016,1.425),(s*.38,0,1.198),.076,.058,CLO,.05);cap((s*.38,0,1.198),(s*.535,0,1.014),.058,.040,CLO,.03)
    cap((s*.088,0,.93),(s*.099,.0,.54),.103,.077,CLO,.04);cap((s*.099,0,.53),(s*.103,-.012,.25),.074,.064,CLO,.03);cap((s*.103,-.012,.27),(s*.103,-.012,.222),.073,.064,CLO,.02)
    cap((s*.103,-.014,.24),(s*.103,-.02,.09),.052,.050,BOT,.012);cap((s*.103,-.035,.062),(s*.112,.135,.045),.046,.040,BOT,.03,(1,1,1));cx((s*.108,.045,.014),(.041,.128,.013),.012,SOL,.004)
    cap((s*.103,-.014,.215),(s*.103,-.014,.232),.058,.058,BOT,.006)
    # joelheira
    eli((s*.100,.047,.525),(.062,.046,.088),PRE,.006);cx((s*.100,.091,.527),(.030,.006,.042),.006,PRE,.006)
    # alca do colete, por cima do ombro
    q=[(s*.088,.128,1.43),(s*.094,.085,1.495),(s*.096,.0,1.527),(s*.094,-.085,1.495),(s*.088,-.13,1.43)]
    for a,b in zip(q,q[1:]):cap(a,b,.0215,.0215,COL,.012)
    # fones, trilho e tira do queixo
    eli((s*.092,-.004,1.685),(.030,.036,.044),PRE,.008);cx((s*.114,-.004,1.752),(.007,.052,.010),.004,PRE,.003);cap((s*.086,.022,1.70),(s*.036,.078,1.592),.007,.007,PRE,.006);cap((s*.036,.078,1.592),(0,.088,1.588),.007,.009,PRE,.006)
cap((0,-.012,1.44),(0,-.004,1.60),.066,.058,BAL,.03);eli((0,.008,1.71),(.080,.099,.112),BAL,.03);eli((0,.038,1.634),(.064,.064,.054),BAL,.05);eli((0,.002,1.542),(.086,.084,.048),BAL,.03);eli((0,.106,1.672),(.013,.018,.022),BAL,.02)
# capacete com aba e corte sobre a orelha
PR.append(('h',np.array([0,-.004,1.748]),np.array([.117,.139,.122]),0,0,CAP,.004,None))
cx((0,.138,1.782),(.021,.007,.026),.004,PRE,.004);cx((0,.040,1.862),(.030,.045,.010),.008,CAP,.012);cx((0,-.146,1.755),(.034,.010,.024),.006,PRE,.004)
# oculos balisticos
cx((0,.108,1.708),(.068,.013,.028),.012,LEN,.004,2.6);cx((0,.100,1.708),(.076,.012,.034),.010,PRE,.003,2.4)
# colete: placas, faixa lateral, porta-carregadores, admin, radio, mochila
cx((0,.128,1.315),(.125,.020,.150),.016,COL,.01,1.5);cx((0,-.128,1.315),(.125,.020,.150),.016,COL,.01,-1.5)
PR.append(('f',np.array([0,0,1.205]),np.array([.176,.128,.062]),.013,0,COL,.01,None));PR.append(('f',np.array([0,-.006,1.005]),np.array([.165,.124,.022]),.008,0,PRE,.004,None))
for x in(-.078,0,.078):
    cx((x,.166,1.215),(.034,.017,.064),.008,COL,.004,1.2);cx((x,.166,1.288),(.027,.010,.026),.005,PRE,.002,1.2);cx((x,.187,1.215),(.012,.003,.062),.002,PRE,.002,1.2)
cx((0,.160,1.408),(.070,.010,.034),.006,COL,.004,1.3);cx((.176,-.02,1.255),(.022,.036,.078),.008,PRE,.004);cap((.176,-.045,1.33),(.172,-.055,1.60),.0065,.0050,PRE,.003);cx((-.178,.02,1.225),(.022,.045,.052),.012,COL,.006)
cx((0,-.180,1.325),(.108,.040,.150),.028,COL,.01);cx((0,-.226,1.27),(.080,.016,.080),.014,COL,.008)
cx((-.188,.0,.905),(.020,.046,.080),.012,PRE,.006);cx((-.196,.005,.985),(.014,.018,.034),.006,PRE,.004);cx((.135,-.120,.925),(.062,.040,.070),.026,COL,.01)
def dist(p,P):
    t=p[0]
    if t=='c':
        a,b=p[1],p[2];d=b-a;h=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-h[...,None]*d,axis=-1)-(p[3]+(p[4]-p[3])*h)
    if t in'eh':
        q=(P-p[1])/p[2];k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/p[2],axis=-1);d=k0*(k0-1)/np.maximum(k1,1e-6)
        if t=='h':
            f=P[...,1];borda=np.where(f>.05,1.742,np.where(f>-.045,1.728,1.690))+np.clip((f-.02)*.0,0,1);ff=np.clip((f+.09)/.17,0,1);borda=1.690+.052*(ff*ff*(3-2*ff));d=np.maximum(d,borda-P[...,2])
        return d
    if t=='b':
        q=P-p[1];
        if p[4]:q=q.copy();q[...,1]=q[...,1]+p[4]*q[...,0]**2
        q=np.abs(q)-(p[2]-p[3]);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-p[3]
    if t=='f':
        q=P-p[1];r=np.sqrt((q[...,0]/p[2][0])**2+(q[...,1]/p[2][1])**2);d=np.abs((r-1)*p[2][1])-p[3];return np.maximum(d,np.abs(q[...,2])-p[2][2])
def caixa(p):
    if p[0]=='c':r=max(p[3],p[4]);return np.minimum(p[1],p[2])-r,np.maximum(p[1],p[2])+r
    if p[0]=='f':h=p[2]+p[3];return p[1]-h,p[1]+h
    h=p[2]+(abs(p[4])*p[2][0]**2 if p[0]=='b' else 0);return p[1]-h,p[1]+h
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
if __name__=='__main__':
    D=np.full(n,.2,np.float32)
    for p in PR:
        a,b=caixa(p);a=a-.07;b=b+.07;lo=np.array([a[0],-b[1],a[2]]);hi=np.array([b[0],-a[1],b[2]]);i0=np.maximum(((lo-LO)/V).astype(int),0);i1=np.minimum(((hi-LO)/V).astype(int)+1,n)
        g=np.stack(np.meshgrid(*[ax[i][i0[i]:i1[i]] for i in range(3)],indexing='ij'),-1).astype(np.float32);g[...,1]*=-1;s=tuple(slice(a,b) for a,b in zip(i0,i1));D[s]=smin(D[s],dist(p,g).astype(np.float32),p[6])
    v,f,no,_=marching_cubes(D,0,spacing=(V,)*3,gradient_direction='ascent');v+=LO;print('densa',len(v),len(f),round(time.time()-T0),'s')
    Pf=v*np.array([1,-1,1]);R=np.zeros(len(v),int);B=np.full(len(v),9.)
    for k,p in enumerate(PR):
        a,b=caixa(p);s=((Pf>a-.03)&(Pf<b+.03)).all(1);d=np.full(len(v),9.);d[s]=dist(p,Pf[s]);m=d<B-1e-4;B[m]=d[m];R[m]=p[5]
    f=f[:,::-1];np.savez('out/sol-denso.npz',v=v.astype(np.float32),f=f.astype(np.int32),r=R.astype(np.int8));print('ok',round(time.time()-T0))
