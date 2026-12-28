# Inimigos: Microsoft Rocketbox (MIT) no esqueleto de 17 ossos do jogo.
# uso: python personagem.py <pasta com e/*.glb e tx/*.png> <pasta jogo>
import sys,os,json,struct,numpy as np;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'casa'))
from glb import G
from PIL import Image,ImageFilter
D,JG=sys.argv[1:3];SO=JG+'/ferramentas/soldado.glb';OUT=JG+'/modelos/gente';os.makedirs(OUT,exist_ok=True)
OS=['Hips','Spine','Chest','Neck','Head','UpperArm_L','LowerArm_L','Hand_L','UpperArm_R','LowerArm_R','Hand_R','UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R']
SRC=['Pelvis','Spine','Spine2','Neck','Head','L UpperArm','L Forearm','L Hand','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot']
def para(n):
    n=n.replace('Bip01 ','')
    if n in SRC:return SRC.index(n)
    if n=='Spine1':return 1
    if 'Clavicle' in n:return 2
    if 'Finger' in n:return 7 if n[0]=='L' else 10
    if 'Toe' in n:return 13 if n[0]=='L' else 16
    return 4
# personagem: malha de origem, tinta da farda (sombra, meio, luz)
GENTE={'operador':('police-male-02',None),'veterano':('military-male-01',((38,42,30),(88,90,64),(142,138,106))),'fuzileiro':('military-male-03',((66,52,38),(140,117,86),(196,176,140))),'batedor':('military-male-04',((30,33,36),(74,78,80),(128,130,128)))}
def le(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride');z=np.dtype(dt).itemsize*c
    if s and s!=z:return np.stack([np.frombuffer(B,dt,c,o+k*s) for k in range(a['count'])]).reshape(-1,c)
    return np.frombuffer(B,dt,a['count']*c,o).reshape(-1,c)
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def hsv(a):
    m=a.max(2);d=m-a.min(2);r,g,b=a[...,0],a[...,1],a[...,2];h=np.where(m==r,(g-b)/(d+1e-9)%6,np.where(m==g,(b-r)/(d+1e-9)+2,(r-g)/(d+1e-9)+4))*60;return h,d/(m+1e-9),m
def arruma(nome,im,tinta):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255;H,W=a.shape[:2]
    if '_body_color' in nome and tinta:             # bandeira do braço: cobre com o tecido de baixo
        x0,x1,y0,y1=[int(q*W) for q in((.135,.245,.505,.60) if 'sm004' not in nome else (.14,.225,.49,.585))]
        k=np.asarray(Image.fromarray((np.pad(np.ones((y1-y0-60,x1-x0-60)),30)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))).astype(np.float32)[...,None]/255
        dy=int(.10*W) if 'sm004' not in nome else -int(.0*W);dx=0 if 'sm004' not in nome else 0
        src=a[y0+dy:y1+dy,x0+dx:x1+dx] if dy else a[int(.02*W):int(.02*W)+y1-y0,int(.08*W):int(.08*W)+x1-x0];a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-k)+src*k
    h,s,v=hsv(a)
    if tinta and 'head' not in nome and 'knife' not in nome and 'pistol' not in nome:
        pele=np.clip((s-.36)/.1,0,1)*((h>8)&(h<38));L=a@np.array([.3,.59,.11],np.float32);t=np.stack([np.interp(L,[.0,.22,.45,.75,1],[0,*[q[c]/255 for q in tinta],min(1,tinta[2][c]/255*1.2)]) for c in range(3)],2);escuro=np.clip((.2-L)/.08,0,1)[...,None]*(s<.2)[...,None]
        t=t*(1-escuro)+a*escuro;a=a*pele[...,None]+t*(1-pele[...,None])
    if tinta:p=(np.clip((s-.3)/.1,0,1)*((h>5)&(h<40)))[...,None]*(1. if 'head' in nome else 1.*('body' in nome));L=(a@np.array([.3,.59,.11],np.float32))[...,None];a=a*(1-p)+p*(L+(a-L)*.66)*.93   # pele menos alaranjada
    if 'm158_body_color' in nome:                    # letreiros amarelos
        for x0,y0,x1,y1 in((.435,.255,.565,.315),(.395,.42,.48,.475)):
            r=a[int(y0*H):int(y1*H),int(x0*W):int(x1*W)];r[:]=np.array([.085,.085,.09])+(np.random.RandomState(1).rand(*r.shape[:2],1)-.5)*.02
    if 'm158' in nome and 'head' not in nome:a=np.clip(a*1.35+.012,0,1)
    return Image.fromarray((a*255).clip(0,255).astype(np.uint8))
CAIXA={'body':(0,0,1024,1024),'head':(1024,0,512,512),'helmet':(1536,0,512,512),'equipment':(1024,512,512,512),'combat_knife':(1536,512,256,256),'pistol':(1536,512,256,256),'opacity':(1792,512,256,256)}
b=open(SO,'rb').read();n=struct.unpack('<I',b[12:16])[0];SJ=json.loads(b[20:20+n]);alvo=np.array([SJ['nodes'][i]['translation'] for i in range(17)])
for nome,(arq,tinta) in GENTE.items():
    b=open(f'{D}/e/{arq}.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];nos=j['nodes'];sk=j['skins'][0];ib=le(j,B,sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);bind=np.linalg.inv(ib)[:,:3,3];nm=[nos[i]['name'] for i in sk['joints']];mp=np.array([para(q) for q in nm]);J0=np.array([bind[nm.index('Bip01 '+q)] for q in SRC]);pai=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
    # pose do jogo: só braços e pernas mudam de direção
    R=[np.eye(3)]*17;J=J0.copy()
    for i in range(17):
        if pai[i]>=0:J[i]=R[pai[i]]@(J0[i]-J0[pai[i]])+J[pai[i]]
        f={5:6,6:7,8:9,9:10,11:12,12:13,14:15,15:16}.get(i)
        if f:R[i]=rot(J0[f]-J0[i],alvo[f])
        elif i in(7,10):R[i]=R[pai[i]]
    atl=Image.new('RGB',(2048,1024));nrm=Image.new('RGB',(1024,512),(128,128,255));P=[];N=[];U=[];Wt=[];I=[];n0=0
    for p in j['meshes'][0]['primitives']:
        mt=j['materials'][p['material']]['name'];parte=mt.split('_',1)[1];A=p['attributes'];v=le(j,B,A['POSITION']).astype(float);no=le(j,B,A['NORMAL']).astype(float);uv=le(j,B,A['TEXCOORD_0']).astype(float);w=np.zeros((len(v),17))
        for s in range(4):
            if f'JOINTS_{s}' in A:
                q=le(j,B,A[f'JOINTS_{s}']);k=le(j,B,A[f'WEIGHTS_{s}']).astype(float)
                for c in range(4):np.add.at(w,(np.arange(len(v)),mp[q[:,c]]),k[:,c])
        w/=w.sum(1,keepdims=True);t=le(j,B,p['indices']).reshape(-1,3).astype(int)
        mao=w[:,7]+w[:,10];t=t[~(mao[t]>.75).all(1)]                       # as mãos são as do jogo
        x=sum(w[:,i:i+1]*((v-J0[i])@R[i].T+J[i]) for i in range(17));m=sum(w[:,i:i+1]*(no@R[i].T) for i in range(17));m/=np.linalg.norm(m,axis=1,keepdims=True)+1e-9
        q,iv=np.unique(t,return_inverse=True);cx=CAIXA[parte];uu=uv[q];fora=((uu<-.01)|(uu>1.01)).mean();uu=uu%1 if fora>.0 else uu.clip(0,1)
        if fora:print('  uv fora',parte,round(float(fora),3),uv.min(0),uv.max(0))
        P.append(x[q]);N.append(m[q]);Wt.append(w[q]);U.append(np.stack([(cx[0]+uu[:,0]*cx[2])/2048,(cx[1]+uu[:,1]*cx[3])/1024],1));I.append(iv.reshape(-1,3)+n0);n0+=len(q)
        cor=[f for f in os.listdir(D+'/tx') if f.startswith(mt+'_color')][0];ic=arruma(cor,Image.open(f'{D}/tx/{cor}'),tinta).resize(cx[2:],3);atl.paste(ic,cx[:2]);nrm.paste(Image.open(f'{D}/tx/{mt}_normal.png').convert('RGB').resize((cx[2]//2,cx[3]//2),3),(cx[0]//2,cx[1]//2))
    p,nn,u,w,i=[np.concatenate(q) for q in(P,N,U,Wt,I)];chao=p[:,1].min();p[:,1]-=chao;J[:,1]-=chao;c=J[0].copy();p[:,[0,2]]-=c[[0,2]];J[:,[0,2]]-=c[[0,2]]
    print(nome,'altura %.2f'%p[:,1].max(),'verts',len(p),'tris',len(i),'quadril %.3f'%J[0,1],'frente z do pe %.2f'%(p[w[:,13]>.5,2].mean()))
    atl.save(f'{D}/out/{nome}-c.png');atl.save(f'{D}/out/{nome}-c.webp',quality=84,method=6);nrm.save(f'{D}/out/{nome}-n.webp',quality=82,method=6)
    g=G(SO);S=g.src;no=json.loads(json.dumps(S['nodes']));h0=alvo[0]
    for k in range(17):no[k]['translation']=(J[k]-(J[pai[k]] if pai[k]>=0 else 0)).tolist()
    jt=S['skins'][0]['joints'];inv=np.tile(np.eye(4,dtype=np.float32),(17,1,1));pos={x:a for a,x in enumerate(jt)}
    for a,x in enumerate(jt):inv[a,3,:3]=-J[x]
    o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True);jj=np.array([pos[x] for x in range(17)])[o].astype(np.uint8);jj[ww<1e-4]=0;w8=np.round(ww*255).astype(int);w8[:,0]+=255-w8.sum(1)
    i8=lambda a:np.concatenate([np.round(a*127).astype(np.int8),np.zeros((len(a),1),np.int8)],1)
    import glb;glb.CT[np.dtype('i1')]=5120
    na=g.ac(i8(nn),'VEC3',34962,norm=True);g.j['bufferViews'][g.j['accessors'][na]['bufferView']]['byteStride']=4
    at={'POSITION':g.ac(p.astype(np.float32),'VEC3',34962,True),'NORMAL':na,'TEXCOORD_0':g.ac(np.round(u*65535).astype(np.uint16),'VEC2',34962,norm=True),'JOINTS_0':g.ac(jj,'VEC4',34962),'WEIGHTS_0':g.ac(w8.astype(np.uint8),'VEC4',34962,norm=True)}
    tc,tn=[g.img(f'{D}/out/{nome}-{s}.webp') for s in 'cn'];g.j['materials']=[{'name':nome,'pbrMetallicRoughness':{'baseColorTexture':{'index':tc},'metallicFactor':0,'roughnessFactor':.82},'normalTexture':{'index':tn}}]
    g.j['meshes']=[{'name':nome,'primitives':[{'attributes':at,'indices':g.ac(i.astype(np.uint16).ravel(),'SCALAR',34963),'material':0}]}]
    g.j['nodes']=no;g.j['skins']=[dict(S['skins'][0],inverseBindMatrices=g.ac(inv.reshape(17,16),'MAT4'))];g.j['scene']=0;g.j['scenes']=S['scenes'];an=[]
    def fl(i):
        a=S['accessors'][i];v=S['bufferViews'][a['bufferView']];return np.frombuffer(g.sb,np.float32,a['count']*3,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3)
    for a in S['animations']:
        sm=[]
        for c in a['channels']:
            s=a['samplers'][c['sampler']];sm.append(dict(s,input=g.copia(s['input']),output=g.ac(((fl(s['output'])-h0)*(J[0,1]/h0[1])+J[0]).astype(np.float32),'VEC3') if c['target']['path']=='translation' else g.copia(s['output'])))
        an.append({'name':a['name'],'channels':[dict(c,sampler=k) for k,c in enumerate(a['channels'])],'samplers':sm})
    g.j['animations']=an;g.j['extensionsUsed']=g.j['extensionsRequired']=['EXT_texture_webp','KHR_mesh_quantization'];g.j['asset']['extras']={'fonte':'Microsoft Rocketbox (MIT). Animacoes: Infantry Soldier, vinish.dev, CC BY 4.0'}
    g.grava(f'{OUT}/{nome}.glb');print('  ',os.path.getsize(f'{OUT}/{nome}.glb')//1024,'KB')
