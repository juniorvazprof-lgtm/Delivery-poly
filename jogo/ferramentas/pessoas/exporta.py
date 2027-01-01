# Junta malha leve, atlas e animações num .glb igual aos outros personagens: 17 ossos, uma malha, um material.
# uso: python exporta.py <pasta leve> <pasta jogo> [nomes]
import sys,os,json,numpy as np;AQ=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQ);sys.path.append(AQ+'/../casa')
import glb;from glb import G;from PIL import Image,ImageFilter;from gente import GENTE
glb.CT[np.dtype('i1')]=5120;D,JG=sys.argv[1:3];SO=JG+'/ferramentas/soldado.glb';OUT=JG+'/modelos/gente';pai=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
for nome in sys.argv[3:] or GENTE:
    d=np.load(f'{D}/{nome}.npz');v,n,uv,w,J=d['v'].copy(),d['n'],d['uv'],d['w'].copy(),d['j'].copy();lado='policia' if nome in('operador','choque','boina','batedor') else 'bandido'
    # juntas nas mesmas alturas que os movimentos do jogo esperam: quadril sobre as pernas, peito logo abaixo dos ombros, tornozelo acima da sola
    J[0,2]=J[[11,14],2].mean();J[1]=[0,J[0,1]+.12,J[0,2]];J[2]=[0,J[[5,8],1].mean()-.107,J[[5,8],2].mean()+.006];J[[13,16],1]=.10
    for a,b in((6,7),(9,10)):                                                # punho a 77% da junta original: estica o antebraço até ela e acompanha o antebraço
        e=J[b]-J[a];e/=np.linalg.norm(e);w[:,a]+=w[:,b];w[:,b]=0;L=np.linalg.norm(J[b]-J[a]);t=(v-J[a])@e;k=w[:,a]>.5;v=v+e*(np.maximum(0,t)*w[:,a]*(1/.77-1))[:,None];t=(v-J[a])@e;r=v-J[a]-t[:,None]*e;pl=d['pele'] if 'pele' in d.files else np.ones(len(v),bool);m=np.clip((t/L-.80)/.16,0,1);R_=np.linalg.norm(r,axis=1);f=1-m+m*np.minimum(1,np.where(pl,.029,.043)/np.maximum(R_,1e-6));v=np.where(k[:,None]&(t>0)[:,None],J[a]+np.minimum(t,L*1.0)[:,None]*e+r*f[:,None],v)
    for a,b in((5,6),(8,9)):                                                 # com o braço baixo o tecido do ombro sobra: afina em volta do osso
        e=J[b]-J[a];L=np.linalg.norm(e);e/=L;t=(v-J[a])@e;m=w[:,a]*np.clip(t/(.35*L)+.35,0,1)*{'policia':.20}.get(lado,.16 if nome in('capuz','bone') else .04);r=v-J[a]-t[:,None]*e;v=v-r*m[:,None]
    c=J[0].copy();v[:,[0,2]]-=c[[0,2]];J[:,[0,2]]-=c[[0,2]]
    uv=np.stack([uv[:,0],1-uv[:,1]],1);k=np.round(np.concatenate([v*2e4,n*40,uv*16384],1)).astype(np.int64);_,q,iv=np.unique(k,axis=0,return_index=True,return_inverse=True);v,n,uv,w=v[q],n[q],uv[q],w[q];t=iv.ravel().reshape(-1,3);t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    ordem=np.argsort(np.minimum(t.min(1),t.min(1)));t=t[ordem]
    # cor com a sombra de contato, um pouco de nitidez
    im=Image.open(f'{D}/{nome}-c.png').convert('RGB');ao=np.asarray(Image.open(f'{D}/{nome}-o.png').convert('L').resize(im.size,3).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)/255;a=np.asarray(im.filter(ImageFilter.UnsharpMask(1.2,45,2))).astype(np.float32)/255;a=a*(.50+.50*np.clip(ao*1.15,0,1))[...,None]
    Image.fromarray((a.clip(0,1)*255).astype(np.uint8)).save(f'{D}/{nome}-c.webp',quality=80,method=6);Image.open(f'{D}/{nome}-n.png').convert('RGB').resize((1024,512),3).save(f'{D}/{nome}-n.webp',quality=76,method=6)
    g=G(SO);S=g.src;no=json.loads(json.dumps(S['nodes']));h0=np.array(no[0]['translation'])
    for i in range(17):no[i]['translation']=(J[i]-(J[pai[i]] if pai[i]>=0 else 0)).tolist()
    jt=S['skins'][0]['joints'];inv=np.tile(np.eye(4,dtype=np.float32),(17,1,1));pos={x:a_ for a_,x in enumerate(jt)}
    for a_,x in enumerate(jt):inv[a_,3,:3]=-J[x]
    o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True);jj=np.array([pos[x] for x in range(17)])[o].astype(np.uint8);jj[ww<1e-3]=0;ww[ww<1e-3]=0;ww/=ww.sum(1,keepdims=True);w8=np.round(ww*255).astype(int);w8[:,0]+=255-w8.sum(1)
    i8=np.concatenate([np.round(n/np.linalg.norm(n,axis=1,keepdims=True)*127).astype(np.int8),np.zeros((len(n),1),np.int8)],1);na=g.ac(i8,'VEC3',34962,norm=True);g.j['bufferViews'][g.j['accessors'][na]['bufferView']]['byteStride']=4
    at={'POSITION':g.ac(v.astype(np.float32),'VEC3',34962,True),'NORMAL':na,'TEXCOORD_0':g.ac(np.round(uv.clip(0,1)*65535).astype(np.uint16),'VEC2',34962,norm=True),'JOINTS_0':g.ac(jj,'VEC4',34962),'WEIGHTS_0':g.ac(w8.astype(np.uint8),'VEC4',34962,norm=True)}
    tc,tn=[g.img(f'{D}/{nome}-{s}.webp') for s in 'cn'];g.j['materials']=[{'name':nome,'pbrMetallicRoughness':{'baseColorTexture':{'index':tc},'metallicFactor':0,'roughnessFactor':.8},'normalTexture':{'index':tn}}]
    g.j['meshes']=[{'name':nome,'primitives':[{'attributes':at,'indices':g.ac(t.astype(np.uint16).ravel(),'SCALAR',34963),'material':0}]}];g.j['nodes']=no;g.j['skins']=[dict(S['skins'][0],inverseBindMatrices=g.ac(inv.reshape(17,16),'MAT4'))];g.j['scene']=0;g.j['scenes']=S['scenes'];an=[]
    def fl(i):a_=S['accessors'][i];b=S['bufferViews'][a_['bufferView']];return np.frombuffer(g.sb,np.float32,a_['count']*3,b.get('byteOffset',0)+a_.get('byteOffset',0)).reshape(-1,3)
    for a_ in S['animations']:
        sm=[]
        for ch in a_['channels']:s=a_['samplers'][ch['sampler']];sm.append(dict(s,input=g.copia(s['input']),output=g.ac(((fl(s['output'])-h0)*(J[0,1]/h0[1])+J[0]).astype(np.float32),'VEC3') if ch['target']['path']=='translation' else g.copia(s['output'])))
        an.append({'name':a_['name'],'channels':[dict(ch,sampler=i) for i,ch in enumerate(a_['channels'])],'samplers':sm})
    g.j['animations']=an;g.j['extensionsUsed']=g.j['extensionsRequired']=['EXT_texture_webp','KHR_mesh_quantization'];g.j['asset']['extras']={'fonte':'Corpo: MakeHuman (CC0). Roupa e equipamento: feitos para o jogo. Animacoes: Infantry Soldier, vinish.dev, CC BY 4.0'}
    f=f'{OUT}/{nome}.glb';g.grava(f);assert len(v)<65536;print(nome,len(v),'vértices',len(t),'triângulos',os.path.getsize(f)//1024,'KB')
