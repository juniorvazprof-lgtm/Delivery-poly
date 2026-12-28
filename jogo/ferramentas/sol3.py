import numpy as np,json,os
from PIL import Image
from glb import G
src=open('ass.py').read();exec(src[src.index('def ruido'):src.index('def verts')])
A=np.array;ss=lambda a,b,q:np.clip((q-a)/(b-a),0,1)**2*(3-2*np.clip((q-a)/(b-a),0,1))
m=np.load('out/sol-mapas.npz');R=1024;c2=lambda a:a.reshape(R,2,R,2,-1).mean((1,3))
p=m['p'][::2,::2].reshape(-1,3).astype(np.float64);r=m['r'][::2,::2];ao=c2(m['a']).ravel();id_=np.rint(r[...,1].ravel()*8).astype(int);h=(r[...,2].ravel()-.5)
q=p*A([1,-1,1]);CLO,COL,CAP,LEN,BOT,BAL,PRE,SOL=range(8)
def camo(p,cs,e=1,dig=False):
    if dig:p=np.floor(p/.011)*.011
    w=p+.05*np.stack([fbm(p*9,2,i)for i in(70,71,72)],1);o=np.tile(A(cs[0]),(len(p),1))
    for i,(c,t,k)in enumerate(zip(cs[1:],(.53,.56,.605),(6.5,8,11))):
        f=fbm(w*A([1,1,1.5])*k*e,3,80+i*7);a=ss(t,t+.012,f)[:,None];o=o*(1-a)+a*A(c)
    return o
n1=fbm(p*14,4,5);n2=fbm(p*70,3,6);n3=fbm(p*A([260,260,260]),2,7)
V={'infantry':([(.150,.135,.075),(.070,.080,.036),(.085,.052,.028),(.018,.017,.013)],(.105,.085,.052),None,(.115,.075,.042)),
'paratrooper':([(.060,.066,.034),(.035,.043,.020),(.078,.062,.036),(.013,.013,.011)],(.045,.050,.028),(.050,.055,.031),(.020,.017,.014)),
'desert':([(.33,.255,.155),(.225,.150,.080),(.39,.32,.215),(.105,.070,.040)],(.24,.175,.10),None,(.20,.13,.07)),
'jungle':([(.052,.080,.026),(.024,.048,.014),(.060,.038,.018),(.011,.014,.008)],(.034,.040,.022),None,(.022,.019,.016)),
'winter':([(.52,.54,.56),(.30,.32,.345),(.60,.62,.64),(.13,.14,.155)],(.36,.375,.385),(.46,.48,.50),(.030,.030,.032)),
'medic':([(.050,.053,.058),(.030,.032,.036),(.078,.080,.085),(.012,.012,.014)],(.030,.031,.034),(.036,.037,.041),(.020,.019,.018))}
os.makedirs('sold',exist_ok=True)
for nome,(cs,col,cap,bota) in V.items():
    c=camo(p,cs,1.25 if nome!='medic' else 1.6,nome in('medic','winter'));o=c.copy()
    f=lambda k,v:o.__setitem__(id_==k,A(v))
    f(COL,col);f(LEN,(.004,.005,.007));f(BOT,bota);f(BAL,(.026,.027,.030) if nome!='winter' else (.16,.165,.17));f(PRE,(.020,.020,.021));f(SOL,(.012,.012,.012))
    if cap:f(CAP,cap)
    # luz e sujeira do tecido: vinco escuro, crista desbotada, poeira nas botas e joelhos, suor no pescoco
    o*=(.74+.5*n1)[:,None]*(.86+.28*n3)[:,None];o*=(1+.55*np.clip(h,-.6,.6)*(id_!=LEN))[:,None];z=q[:,2]
    po=np.clip(ss(.55,0,z)*.55+ss(.50,.72,n2)*.30+.35*np.exp(-((z-.52)/.07)**2)*(q[:,1]>.02),0,.8)*(id_!=LEN);o=o*(1-po[:,None]*.5)+po[:,None]*.5*A([.135,.110,.080]);es=ss(.56,.75,fbm(p*5,3,31))*.35;o*=(1-es)[:,None]
    if nome=='medic':                                                                        # braçadeira do socorrista
        k=(id_==CLO)&(np.abs(np.abs(q[:,0])-.285)<.035)&(z>1.2);o[k]=A([.5,.5,.48])*(.8+.3*n2[k])[:,None]
    o*=.92*(.42+.58*np.clip(ao*1.2,0,1))[:,None];s=np.where(o<.0031308,o*12.92,1.055*np.clip(o,1e-6,1)**(1/2.4)-.055)
    Image.fromarray((np.clip(s,0,1).reshape(R,R,3)[::-1]*255).astype(np.uint8)).save(f'sold/{nome}.webp',quality=84,method=6)
rug=np.select([id_==LEN,id_==PRE,id_==BOT,id_==CAP],[.12,.62,.60,.82],.94)+(n2-.5)*.12
Image.fromarray((np.clip(np.stack([ao,rug,0*ao],1),0,1).reshape(R,R,3)[::-1]*255).astype(np.uint8)).resize((768,768)).save('sold/r.webp',quality=82,method=6)
Image.fromarray((np.clip(m['n'],0,1)[::-1]*255).astype(np.uint8)).resize((1536,1536),3).save('sold/n.webp',quality=86,method=6)
# pesos
d=np.load('out/sol-leve.npz');P=d['pos'].astype(np.float64)*A([1,-1,1]);x,f,z=P.T;B=['Hips','Spine','Chest','Neck','Head','UpperArm_L','LowerArm_L','Hand_L','UpperArm_R','LowerArm_R','Hand_R','UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R'];W=np.zeros((len(P),17));ix=B.index
a=ss(1.00,1.10,z);b=ss(1.14,1.27,z);c=ss(1.50,1.56,z);e=ss(1.585,1.625,z);W[:,0]=1-a;W[:,1]=a*(1-b);W[:,2]=b*(1-c);W[:,3]=c*(1-e);W[:,4]=e
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
D_=np.load('out/sol-denso.npz');rg=D_['r'][cKDTree(D_['v'][::2]).query(d['pos'])[1]*2]
_,iv=np.unique(np.round(d['pos'],5),axis=0,return_inverse=True);iv=iv.ravel();nv=iv.max()+1
seg=lambda Q,a,b:np.linalg.norm(Q-a-np.clip((Q-a)@(b-a)/((b-a)@(b-a)),0,1)[:,None]*(b-a),axis=1)
mole=np.isin(rg,[CLO,BOT,SOL])|((rg==PRE)&(z<.62))
for s,l in((1,'L'),(-1,'R')):
    X=x*s;sh=A([.184,0,1.425]);el=A([.380,0,1.198]);ma=A([.535,0,1.014]);Q=np.stack([X,f,z],1)
    dA=np.minimum(seg(Q,sh+(el-sh)*.10,el)-.060,seg(Q,el,ma)-.045);dT=np.minimum(np.linalg.norm((Q-A([0,0,1.30]))/A([.168,.13,.24]),axis=1)-1,np.linalg.norm((Q-A([0,0,1.05]))/A([.165,.13,.25]),axis=1)-1)*.13
    k=((dA<dT)&(X>.13)&(z>.93)&(rg==CLO)).astype(float);t2=(Q-el)@A([.644,0,-.765]);u=ss(-.04,.04,t2);W*=(1-k)[:,None];W[:,ix('UpperArm_'+l)]+=k*(1-u);W[:,ix('LowerArm_'+l)]+=k*u
    k=ss(.975,.875,z)*(X>0)*mole*(X<.26);j=ss(.565,.480,z);y=ss(.135,.085,z);W*=(1-k)[:,None];W[:,ix('UpperLeg_'+l)]+=k*(1-j);W[:,ix('LowerLeg_'+l)]+=k*j*(1-y);W[:,ix('Foot_'+l)]+=k*j*y
# suaviza pela superficie; equipamento rigido fica preso a um osso so
F_=iv[d['idx'].reshape(-1,3).astype(int)];e=np.concatenate([F_[:,[0,1]],F_[:,[1,2]],F_[:,[2,0]]]);M=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nv,nv)).tocsr();M.data[:]=1;gr=np.asarray(M.sum(1)).ravel()
Wg=np.zeros((nv,17));Wg[iv]=W
for _ in range(7):Wg=.45*Wg+.55*(M@Wg)/gr[:,None]
W=Wg[iv]
for m_,b_ in(((np.isin(rg,[COL,PRE]))&(z>1.10)&(z<1.60),'Chest'),((np.isin(rg,[COL,PRE]))&(z<=1.06)&(z>.70),'Hips'),((np.isin(rg,[CAP,LEN,PRE,BAL]))&(z>1.60)&~((np.abs(x)>.16)),'Head')):
    ant=(np.abs(x)>.16)&(z>1.45)&(rg==PRE);m_=m_|(ant if b_=='Chest' else False);W[m_]=0;W[m_,ix(b_)]=1
o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True);o[w<1e-4]=0
g=G('../pacote/modelos-3d-armas-soldados/soldados/infantry-soldier.glb');S=g.src;nos=S['nodes'];sk=S['skins'][0];orde=[nos[i]['name'] for i in sk['joints']];mapa=A([orde.index(b) for b in B]);j=mapa[o].astype(np.uint8);j[w<1e-4]=0
to=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1).astype(np.float32)
mi=[i for i,k in enumerate(nos) if 'mesh' in k][0];g.j['nodes']=json.loads(json.dumps(nos));g.j['nodes'][mi]['mesh']=0;g.j['nodes'][mi]['name']='Soldado'
at={'POSITION':g.ac(to(d['pos']),'VEC3',34962,True),'NORMAL':g.ac(to(d['no']),'VEC3',34962),'TEXCOORD_0':g.ac(d['uv'],'VEC2',34962),'JOINTS_0':g.ac(j,'VEC4',34962),'WEIGHTS_0':g.ac(w.astype(np.float32),'VEC4',34962)}
g.j['meshes']=[{'name':'Soldado','primitives':[{'attributes':at,'indices':g.ac(d['idx'],'SCALAR',34963),'material':0}]}]
tc=g.img('sold/infantry.webp');tn=g.img('sold/n.webp');tr=g.img('sold/r.webp');g.j['materials']=[{'name':'Farda','pbrMetallicRoughness':{'baseColorTexture':{'index':tc},'metallicRoughnessTexture':{'index':tr},'metallicFactor':0},'normalTexture':{'index':tn},'occlusionTexture':{'index':tr}}]
g.j['skins']=[dict(sk,inverseBindMatrices=g.copia(sk['inverseBindMatrices']))];g.j['scene']=0;g.j['scenes']=S['scenes'];an=[]
for a_ in S['animations']:an.append({'name':a_['name'],'channels':a_['channels'],'samplers':[dict(s_,input=g.copia(s_['input']),output=g.copia(s_['output'])) for s_ in a_['samplers']]})
g.j['animations']=an;g.j['asset']['extras']={'adaptado de':'Infantry Soldier, vinish.dev, CC BY 4.0 (esqueleto e animacoes); malha e texturas refeitas'};g.grava('sold/soldado.glb');print(orde==B,len(P),len(d['idx'])//3,{k:os.path.getsize('sold/'+k)//1024 for k in os.listdir('sold')})
