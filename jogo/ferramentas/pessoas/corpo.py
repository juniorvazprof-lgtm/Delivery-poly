# Corpo de cada personagem: malha do MakeHuman (CC0) com peso, músculo, altura e rosto próprios, já na pose de repouso do jogo.
# uso: python corpo.py <pasta com npmd/ e mh/ do MakeHuman> <pasta de saída> [nomes]
import json,zipfile,io,sys,os,struct,numpy as np
from gente import GENTE
AQ=os.path.dirname(os.path.abspath(__file__));MH,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True);M=MH+'/npmd/mhd/package/public/data/'
Z=np.load(io.BytesIO(zipfile.ZipFile(MH+'/mh/makehuman-1.3.2-py3-none-any.whl').read('makehuman/data/targets.npz')),allow_pickle=False)
L=lambda f:json.load(open(M+f))
OS=['Hips','Spine','Chest','Neck','Head','UpperArm_L','LowerArm_L','Hand_L','UpperArm_R','LowerArm_R','Hand_R','UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R'];PAI=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
def faces(d):
    f=d['faces'];i=0;Q=[];T=[]
    while i<len(f):
        t=f[i];i+=1;n=4 if t&1 else 3;v=f[i:i+n];i+=n+(1 if t&2 else 0);u=f[i:i+n] if t&8 else [0]*n
        i+=(n if t&8 else 0)+(1 if t&16 else 0)+(n if t&32 else 0)+(1 if t&64 else 0)+(n if t&128 else 0);Q.append(v+[-1]*(4-n));T.append(u+[-1]*(4-n))
    return np.array(Q),np.array(T)
def para(n):
    n=n.replace('____head','');s='_L' if n.endswith('.L') else '_R' if n.endswith('.R') else '';b=n.split('.')[0]
    for p,o in(('upperleg','UpperLeg'),('lowerleg','LowerLeg'),('foot','Foot'),('toe','Foot'),('upperarm','UpperArm'),('lowerarm','LowerArm'),('wrist','Hand'),('finger','Hand'),('metacarpal','Hand')):
        if b.startswith(p):return o+s
    if b in('root','spine05') or b.startswith('pelvis'):return 'Hips'
    if b in('spine04','spine03'):return 'Spine'
    return 'Chest' if b.startswith(('spine','clavicle','shoulder','breast')) else 'Neck' if b.startswith('neck') else 'Head'
B=L('models/human_full_size.json');V0=np.array(B['vertices']).reshape(-1,3);F,FU=faces(B);UV=np.array(B['uvs'][0]).reshape(-1,2);N=13380;k=(F<N).all(1);F,FU=F[k],FU[k]
bn=[b['name'] for b in B['bones']];bp=np.zeros((len(bn),3))
for i,b in enumerate(B['bones']):bp[i]=np.array(b['pos'])+(bp[b['parent']] if b['parent']>=0 else 0)
w=np.array(B['skinWeights'],float).reshape(-1,4);q=np.array(B['skinIndices']).reshape(-1,4);mp=np.array([OS.index(para(n)) for n in bn]);W=np.zeros((len(w),17))
for c in range(4):np.add.at(W,(np.arange(len(w)),mp[q[:,c]]),w[:,c])
W/=W.sum(1,keepdims=True)
# pesos mais macios nas juntas: cotovelo e ombro dobram sem degrau
_e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]);_e=_e[(_e>=0).all(1)];_g=np.bincount(_e.ravel(),minlength=len(W)).clip(1)[:,None]
for _ in range(14):_s=np.zeros_like(W);np.add.at(_s,_e[:,0],W[_e[:,1]]);np.add.at(_s,_e[:,1],W[_e[:,0]]);W[:N]=(.5*W+.5*_s/_g)[:N]
JO={'Hips':'root','Spine':'spine04','Chest':'spine02','Neck':'neck01','Head':'head',**{a+s:b+t for s,t in(('_L','.L'),('_R','.R')) for a,b in(('UpperArm','upperarm01'),('LowerArm','lowerarm01'),('Hand','wrist'),('UpperLeg','upperleg01'),('LowerLeg','lowerleg01'),('Foot','foot'))}}
b=open(AQ+'/../soldado.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];ALVO=np.array([json.loads(b[20:20+n])['nodes'][i]['translation'] for i in range(17)])
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+a@b)
def alvo(v,a,k):
    for a in([a.replace('*',s) for s in 'lr'] if '/*-' in a else [a]):v[Z['targets/'+a+'.index']]+=Z['targets/'+a+'.vector'].astype(float)*1e-3*k
def faz(nome,c):
    v=V0.copy()
    for r,k in c['raca'].items():alvo(v,f'macrodetails/{r}-male-young',k*(1-c.get('velho',0)));alvo(v,f'macrodetails/{r}-male-old',k*c.get('velho',0))
    m,p=c['musculo'],c['peso'];mix=lambda x:{'min':max(0,1-2*x),'average':1-abs(2*x-1),'max':max(0,2*x-1)}
    for a,x in mix(m).items():
        for d,y in mix(p).items():
            if x*y>0:alvo(v,f'macrodetails/universal-male-young-{a}muscle-{d}weight',x*y)
    for a,k in c['alvos'].items():alvo(v,a,k)
    dv=v-V0;J=np.array([(lambda p:p+dv[np.argsort(((V0[:N]-p)**2).sum(1))[:90]].mean(0))(bp[bn.index(JO[o]+'____head')]) for o in OS]);J[:5,0]=0;J[11:17]=J[11:17]
    R=[np.eye(3)]*17;K=J.copy()                                              # braços e pernas vão para a direção de repouso do jogo
    for i in range(17):
        if PAI[i]>=0:K[i]=R[PAI[i]]@(J[i]-J[PAI[i]])+K[PAI[i]]
        f={5:6,6:7,8:9,9:10,11:12,12:13,14:15,15:16}.get(i)
        if f:R[i]=rot(J[f]-J[i],ALVO[f])
        elif i in(7,10):R[i]=R[PAI[i]]
    ol=L('proxies/eyes/Low-Poly/Low-Poly.json');of,ou=faces(ol);ov=(v[np.array(ol['ref_vIdxs'])]*np.array(ol['weights'],float)[...,None]).sum(1)+np.array(ol['offsets'],float)
    pose=lambda x,w:sum(w[:,i:i+1]*((x-J[i])@R[i].T+K[i]) for i in range(17))
    # calçado do MakeHuman, que se ajusta ao pé
    sl=L(f"proxies/clothes/{c['sapato']}/{c['sapato']}.json");sf,su=faces(sl);r=np.array(sl['ref_vIdxs']);q=np.array(sl['weights'],float);sw=(W[r]*q[...,None]).sum(1);sw/=sw.sum(1,keepdims=True);sv=pose((v[r]*q[...,None]).sum(1)+np.array(sl['offsets'],float),sw)
    x=pose(v[:N],W[:N]);ov=pose(ov,np.eye(17)[[4]*len(ov)]);piso=x[:,1].min();e=c['altura']/(x[:,1].max()-piso);f=lambda a:(a-[K[0,0],piso,K[0,2]])*e
    np.savez(f'{OUT}/{nome}.npz',v=f(x),f=F,fu=FU,uv=UV,w=W[:N],j=f(K),ov=f(ov),of=of,ou=ou,sv=f(sv),sf=sf,su=su,sw=sw,suv=np.array(sl['uvs'][0]).reshape(-1,2),ouv=np.array(ol['uvs'][0]).reshape(-1,2));K=f(K);print(nome,'quadril %.2f ombros %.2f'%(K[0,1],2*K[5,0]),'peito',(lambda q:q.max(0)-q.min(0))(f(x)[W[:N,2]>.95]).round(2))
for nome in sys.argv[3:] or GENTE:faz(nome,GENTE[nome])
