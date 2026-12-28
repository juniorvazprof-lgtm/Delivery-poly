import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from corta import *
C={'fuzil':[('AK-47__C_28P',3)],'carabina':[('AR-15__D_32P',2),('AR-15__D_24P',1)],'pistola':[('Walther__X_31P',2),('Walther__X_39P',1)],'smg':[('Carl__G_31P',3)],'escopeta':[('Mossberg__N_30P',2),('Nova__O_21P',1)],'precisao':[('Mosin__M_26P',2),('Mosin__M_21P',1)],'metralhadora':[('SKS__U_14P',3)]}
R={}
for k,L in C.items():
    R['tiro_'+k]=[]
    for n,q in L:
        x=sf.read(f'tw/{n}.wav',dtype='float32')[0];e=env(x,3);i=0;th=e.max()*.25;o=[]
        while i<len(x):
            j=np.argmax(e[i:]>th)
            if e[i+j]<=th:break
            a=i+j;w=abs(x[a-SR//50 if a>SR//50 else 0:a+SR//50]);b=max(0,a-SR//50)+int(np.argmax(w>w.max()*.15));o.append(b/SR);i=a+int(1.5*SR)
        print(k,n,np.round(o,2),'antes %.0f dB'%(20*np.log10(e[max(0,int(o[0]*SR)-4000):int(o[0]*SR)-600].max()/e.max())))
        R['tiro_'+k]+=[[f'tw/{n}.wav',a,1.4 if k!='precisao' else 1.7] for a in o[:q]]
json.dump(R,open('tiros.json','w'))
