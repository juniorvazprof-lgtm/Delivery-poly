# reféns: corpo, roupa, cabelo e olhos do MakeHuman (CC0) vestidos no esqueleto de 17 ossos dos soldados
import json,zipfile,io,numpy as np,os
from PIL import Image
M='npmd/mhd/package/public/data/';Z=np.load(io.BytesIO(zipfile.ZipFile('mh/makehuman-1.3.2-py3-none-any.whl').read('makehuman/data/targets.npz')),allow_pickle=False);K=set(Z.files)
J=lambda f:json.load(open(M+f))
def faces(d):
    f=d['faces'];i=0;Q=[];T=[];m=[]
    while i<len(f):
        t=f[i];i+=1;n=4 if t&1 else 3;v=f[i:i+n];i+=n;mm=0
        if t&2:mm=f[i];i+=1
        u=f[i:i+n] if t&8 else [0]*n
        if t&8:i+=n
        if t&16:i+=1
        if t&32:i+=n
        if t&64:i+=1
        if t&128:i+=n
        for a in([0,1,2],[0,2,3])[:n-2]:Q.append([v[k] for k in a]);T.append([u[k] for k in a]);m.append(mm)
    return np.array(Q),np.array(T),np.array(m)
base=J('models/human_full_size.json');V0=np.array(base['vertices']).reshape(-1,3);BF,BU,BM=faces(base);BUV=np.array(base['uvs'][0]).reshape(-1,2)
OS=['Hips','Spine','Chest','Neck','Head','UpperArm_L','LowerArm_L','Hand_L','UpperArm_R','LowerArm_R','Hand_R','UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R']
def para(n):
    n=n.replace('____head','');s='_L' if n.endswith('.L') else '_R' if n.endswith('.R') else '';b=n.split('.')[0]
    for p,o in(('upperleg','UpperLeg'),('lowerleg','LowerLeg'),('foot','Foot'),('toe','Foot'),('upperarm','UpperArm'),('lowerarm','LowerArm'),('wrist','Hand'),('finger','Hand'),('metacarpal','Hand')):
        if b.startswith(p):return o+s
    if b in('root','spine05') or b.startswith('pelvis'):return 'Hips'
    if b=='spine04' or b=='spine03':return 'Spine'
    if b.startswith(('spine','clavicle','shoulder','breast')):return 'Chest'
    return 'Neck' if b.startswith('neck') else 'Head'
bn=[b['name'] for b in base['bones']];mapa=np.array([OS.index(para(n)) for n in bn]);bp=np.zeros((len(bn),3))
for i,b in enumerate(base['bones']):bp[i]=np.array(b['pos'])+(bp[b['parent']] if b['parent']>=0 else 0)
def pesos(d):
    w=np.array(d['skinWeights'],float).reshape(-1,4);k=np.array(d['skinIndices']).reshape(-1,4);W=np.zeros((len(w),17))
    for c in range(4):np.add.at(W,(np.arange(len(w)),mapa[k[:,c]]),w[:,c])
    return W/W.sum(1,keepdims=True)
WB=pesos(base);JO={'Hips':'root','Spine':'spine04','Chest':'spine02','Neck':'neck01','Head':'head',**{a+s:b+t for s,t in(('_L','.L'),('_R','.R')) for a,b in(('UpperArm','upperarm01'),('LowerArm','lowerarm01'),('Hand','wrist'),('UpperLeg','upperleg01'),('LowerLeg','lowerleg01'),('Foot','foot'))}}
def alvo(v,n,k=1.):
    a='targets/'+n;assert a+'.index' in K,[x for x in K if n[:22] in x][:5];v[Z[a+'.index']]+=Z[a+'.vector'].astype(float)*1e-3*k
def lerimg(f,t):return np.asarray(Image.open(f).convert('RGBA').resize(t,3)).astype(float)/255
def gente(nome,alvos,roupa,sapato,cabelo,pele,olhos,cor):
    v=V0.copy()
    for a,k in alvos:alvo(v,a,k)
    dv=v-V0;j={o:(lambda p:p+dv[np.argsort(((V0[:13380]-p)**2).sum(1))[:90]].mean(0))(bp[bn.index(n+'____head')]) for o,n in JO.items()}
    P=[];N=[];U=[];W=[];I=[];G=[];des=np.zeros(len(v),bool);n0=0
    def junta(p,f,u,uv,w,caixa,g):
        nonlocal n0
        nn=np.zeros_like(p);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
        for i in range(3):np.add.at(nn,f[:,i],fn)
        nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12;ch,iv=np.unique(np.stack([f.ravel(),u.ravel()],1),axis=0,return_inverse=True);iv=iv.ravel();x,y,s,t=caixa;q=uv[ch[:,1]].clip(0,1)
        P.append(p[ch[:,0]]);N.append(nn[ch[:,0]]);W.append(w[ch[:,0]]);U.append(np.stack([x+q[:,0]*s,y+(1-q[:,1])*t],1));I.append(iv+n0);G.append(np.full(len(f),g));n0+=len(ch)
    def veste(cam,caixa,g,folga=0):
        d=J('proxies/'+cam+'.json');f,u,_=faces(d);ref=np.array(d['ref_vIdxs']);w=np.array(d['weights'],float);of=np.array(d['offsets'],float);p=(v[ref]*w[...,None]).sum(1)+of;dl=d['metadata'].get('deleteVerts')
        if dl:des[:len(dl)]|=np.array(dl,bool)
        junta(p,f,u,np.array(d['uvs'][0]).reshape(-1,2),pesos(d) if len(d.get('skinWeights',[]))==4*len(p) else np.eye(17)[[4]*len(p)],caixa,g);return p
    r=veste('clothes/'+roupa+'/'+roupa,(.5,0,.5,.75),0);s_=veste('clothes/'+sapato+'/'+sapato,(.5,.75,.25,.25),0);h=veste('hair/'+cabelo+'/'+cabelo,(0,0,1,1),1);veste('eyes/Low-Poly/Low-Poly',(.75,.75,.25,.25),0)
    k=(BM==0)&~des[BF].any(1);junta(v,BF[k],BU[k],BUV,WB,(0,0,.5,1),0)
    p=np.concatenate(P);piso=p[:,1].min();esc=.1
    # venda: faixa que acompanha a cabeca e o cabelo na altura dos olhos
    H=np.concatenate([v[:13380][WB[:13380,4]>.6],h]);ol=j['Head'][1]+.0;oy=v[14598:14700,1].mean() if 0 else None
    ey=np.array(J('proxies/eyes/Low-Poly/Low-Poly.json')['ref_vIdxs']);oy=v[ey].mean((0,1))[1];c=H[np.abs(H[:,1]-oy)<.35].mean(0);a=np.arctan2(H[:,0]-c[0],H[:,2]-c[2]);R=np.hypot(H[:,0]-c[0],H[:,2]-c[2]);na=36;p2=[];f2=[]
    for l,y in enumerate((-.24,-.12,.02,.14,.24)):
        rr=[]
        for q in range(na):
            t=q*2*np.pi/na;d=np.abs(np.arctan2(np.sin(a-t),np.cos(a-t)));m=(d<.16)&(np.abs(H[:,1]-oy-y)<.12);rr.append(R[m].max() if m.any() else np.nan)
        rr=np.array(rr);rr=np.where(np.isnan(rr),np.nanmedian(rr),rr);rr=np.max([np.roll(rr,z) for z in(-1,0,1)],0);rr=(np.roll(rr,1)+rr*2+np.roll(rr,-1))/4+.045+(.03 if l in(1,3) else 0)*np.random.RandomState(l).rand(na)
        for q in range(na):t=q*2*np.pi/na;p2.append((c[0]+rr[q]*np.sin(t),oy+y+.05*np.cos(t*1)*-1+.02,c[2]+rr[q]*np.cos(t)))
    for l in range(4):
        for q in range(na):z=(q+1)%na;f2+=[(l*na+q,l*na+z,l*na+na+z),(l*na+q,l*na+na+z,l*na+na+q)]
    b=len(p2);t=np.array(p2[2*na+na//2]);                                 # no e pontas atras
    for q,(dx,dy) in enumerate(((-.12,-.9),(.14,-.7))):
        n1=len(p2);p2+=[tuple(t+[dx*.3-.07,.06,-.06]),tuple(t+[dx*.3+.07,.06,-.06]),tuple(t+[dx-.08,dy*.5,-.17]),tuple(t+[dx+.08,dy*.5,-.17]),tuple(t+[dx*1.5-.09,dy,-.10]),tuple(t+[dx*1.5+.09,dy,-.10])];f2+=[x for a_ in(0,2) for x in((n1+a_,n1+a_+2,n1+a_+1),(n1+a_+1,n1+a_+2,n1+a_+3),(n1+a_,n1+a_+1,n1+a_+2),(n1+a_+1,n1+a_+3,n1+a_+2))]
    p2=np.array(p2);f2=np.array(f2);junta(p2,f2,np.zeros_like(f2),np.array([[.5,.5]]),np.eye(17)[[4]*len(p2)],(.985,.985,.0,.0),2)
    f=lambda q:(q-[0,piso,0])*esc
    # texturas
    at=np.zeros((1024,2048,4));at[...,3]=1;sk=lerimg(M+f'skins/{pele}',(1024,1024));at[:,:1024]=sk;cl=lerimg(M+f'proxies/clothes/{roupa}/textures/{roupa}_diffuse.png',(1024,768));ao=M+f'proxies/clothes/{roupa}/textures/{roupa}_ao.png'
    rgb=cl[...,:3]
    if cor is not None:                                                    # camiseta: tira o logotipo e muda a cor
        azul=(rgb[...,2]>rgb[...,0]*1.25);logo=(rgb[...,0]>rgb[...,2]*1.15);Lm=rgb@[.3,.6,.1];from scipy.ndimage import binary_dilation,gaussian_filter,label
        lb,_=label(binary_dilation(logo,iterations=3));tam=np.bincount(lb.ravel());alvo_=(lb>0)&(tam[lb]>300)&(tam[lb]<60000);yy,xx=np.mgrid[0:768,0:1024];alvo_=((xx/1024-.785)/.09)**2+((yy/768-.235)/.15)**2<1;den=gaussian_filter((~alvo_).astype(float),40);L2=np.where(alvo_,gaussian_filter(Lm*~alvo_,40)/np.maximum(den,1e-3),Lm);camisa=cor[1](np.linspace(0,1,1024)[None],np.linspace(0,1,768)[:,None]);rgb=np.where(camisa[...,None],(L2/max(1e-3,np.median(L2[camisa&(L2>.03)])))[...,None]*np.array(cor[0]),rgb)
    if os.path.exists(ao):rgb=rgb*(.35+.65*lerimg(ao,(1024,768))[...,:1])
    at[:768,1024:,:3]=rgb;at[768:,1024:1536]=lerimg(M+f'proxies/clothes/{sapato}/textures/{sapato}_diffuse.png',(512,256));at[768:,1536:]=lerimg(M+olhos,(512,256));at[1000:,2008:]=[.09,.08,.075,1];at[...,3]=1
    nm=np.zeros((512,1024,3));nm[...]=(.5,.5,1);q=M+f'proxies/clothes/{roupa}/textures/{roupa}_normal.png'
    if os.path.exists(q):nm[:384,512:]=lerimg(q,(512,384))[...,:3]
    S=lambda a,n,**k:Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).save(n,**k);S(at[...,:3],f'out/{nome}-c.png');S(nm,f'out/{nome}-n.png');hf=[x for x in os.listdir(M+f'proxies/hair/{cabelo}/textures') if 'diff' in x][0];Image.open(M+f'proxies/hair/{cabelo}/textures/{hf}').convert('RGBA').resize((512,512),3).save(f'out/{nome}-h.png')
    p=f(np.concatenate(P));print(nome,'altura',p[:,1].max().round(2),'tri',sum(map(len,G)),'juntas',{a:b.round(3).tolist() for a,b in((o,f(j[o])) for o in('Hips','Chest','UpperArm_L','LowerArm_L','Hand_L','LowerLeg_L','Foot_L'))})
    np.savez(f'out/{nome}.npz',p=p,n=np.concatenate(N),u=np.concatenate(U),w=np.concatenate(W),i=np.concatenate(I).reshape(-1,3),g=np.concatenate(G),j=np.array([f(j[o]) for o in OS]))
print([k[8:-6] for k in sorted(K) if k.startswith('targets/macrodetails/') and 'averagemuscle' in k and k.endswith('.index') and 'young' in k][:12]);print(os.listdir(M+'skins/young_caucasian_male/textures'),os.listdir(M+'skins/middleage_caucasian_male/textures'),os.listdir(M+'skins/young_caucasian_female/textures'),[os.path.join(a,x)[len(M):] for a,_,c in os.walk(M+'proxies/eyes') for x in c][:12],os.listdir(M+'proxies/hair/short02/textures'),os.listdir(M+'proxies/hair/ponytail01/textures'))
if __name__=='__main__':
    um='macrodetails/universal-%s-young-averagemuscle-averageweight'
    ol=[os.path.join(a,x)[len(M):] for a,_,c in os.walk(M+'proxies/eyes') for x in c if x.endswith('.png') and 'thumb' not in x];ol=([x for x in ol if 'brown' in x] or ol)[0];im=lambda s:f'{s}/textures/'+sorted(x for x in os.listdir(M+f'skins/{s}/textures') if 'diffuse' in x and 'suit' not in x and '2' not in x)[0]
    gente('homem',[('macrodetails/caucasian-male-young',.5),('macrodetails/caucasian-male-old',.35),('macrodetails/caucasian-male-young',.15),(um%'male',1)],'male_casualsuit05','shoes01','short02',im('middleage_caucasian_male'),ol,None)
    gente('mulher',[('macrodetails/caucasian-female-young',1),(um%'female',1)],'female_casualsuit01','shoes04','ponytail01',im('young_caucasian_female'),ol,((.45,.13,.12),lambda x,y:(y<.43)|((x>.70)&(y>.54))))
