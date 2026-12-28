import numpy as np,json,struct
from PIL import Image
from glb import G
SO='/home/user/Delivery-poly/jogo/modelos/base/soldado.glb'
for nome in('homem','mulher'):
    d=np.load(f'out/{nome}-l.npz');g=G(SO);S=g.src;no=json.loads(json.dumps(S['nodes']));J=d['j'];pai={c:i for i,x in enumerate(no[:17]) for c in x.get('children',[])};h0=np.array(no[0]['translation'])
    for i in range(17):no[i]['translation']=(J[i]-(J[pai[i]] if i in pai else 0)).tolist()
    sk=S['skins'][0];jt=sk['joints'];inv=np.tile(np.eye(4,dtype=np.float32),(17,1,1))
    for a,i in enumerate(jt):inv[a,3,:3]=-J[i]
    pos={i:a for a,i in enumerate(jt)};W=d['w'];o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True);jj=np.array([pos[i] for i in range(17)])[o].astype(np.uint8);jj[w<1e-4]=0
    for s,q in(('c',86),('n',82)):Image.open(f'out/{nome}-{s}.png').save(f'out/{nome}-{s}.webp',quality=q,method=6)
    Image.open(f'out/{nome}-h.png').save(f'out/{nome}-h.webp',quality=84,method=6)
    at={'POSITION':g.ac(d['p'].astype(np.float32),'VEC3',34962,True),'NORMAL':g.ac(d['n'].astype(np.float32),'VEC3',34962),'TEXCOORD_0':g.ac(d['u'].astype(np.float32),'VEC2',34962),'JOINTS_0':g.ac(jj,'VEC4',34962),'WEIGHTS_0':g.ac(w.astype(np.float32),'VEC4',34962)}
    tc,tn,th=[g.img(f'out/{nome}-{s}.webp') for s in 'cnh'];g.j['materials']=[{'name':'Pessoa','pbrMetallicRoughness':{'baseColorTexture':{'index':tc},'metallicFactor':0,'roughnessFactor':.78},'normalTexture':{'index':tn}},{'name':'Cabelo','pbrMetallicRoughness':{'baseColorTexture':{'index':th},'metallicFactor':0,'roughnessFactor':.7},'alphaMode':'MASK','alphaCutoff':.4,'doubleSided':True},{'name':'Venda','pbrMetallicRoughness':{'baseColorFactor':[.02,.018,.016,1],'metallicFactor':0,'roughnessFactor':1},'doubleSided':True}]
    pr=lambda k:{'attributes':at,'indices':g.ac(d['i'][d['g']==k].astype(np.uint16).ravel(),'SCALAR',34963),'material':k};g.j['meshes']=[{'name':'Pessoa','primitives':[pr(0)]},{'name':'Cabelo','primitives':[pr(1)]},{'name':'Venda','primitives':[pr(2)]}]
    m=[i for i,k in enumerate(no) if 'mesh' in k][0];no[m]={'name':'Pessoa','mesh':0,'skin':0}
    for k,n in((1,'Cabelo'),(2,'Venda')):no.append({'name':n,'mesh':k,'skin':0});S['scenes'][0]['nodes'].append(len(no)-1)
    g.j['nodes']=no;g.j['skins']=[dict(sk,inverseBindMatrices=g.ac(inv.reshape(17,16),'MAT4'))];g.j['scene']=0;g.j['scenes']=S['scenes'];an=[]
    def le(i):
        a=S['accessors'][i];v=S['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(g.sb,np.float32,a['count']*3,o).reshape(-1,3)
    for a in S['animations']:
        sm=[]
        for c in a['channels']:
            s=a['samplers'][c['sampler']]
            if c['target']['path']=='translation':v=(le(s['output'])-h0)*(J[0,1]/h0[1])+J[0];sm.append(dict(s,input=g.copia(s['input']),output=g.ac(v.astype(np.float32),'VEC3')))
            else:sm.append(dict(s,input=g.copia(s['input']),output=g.copia(s['output'])))
        an.append({'name':a['name'],'channels':[dict(c,sampler=i) for i,c in enumerate(a['channels'])],'samplers':sm})
    g.j['animations']=an;g.j['asset']['extras']={'fonte':'Corpo, roupa, cabelo e pele: MakeHuman (CC0). Animacoes: Infantry Soldier, vinish.dev, CC BY 4.0'};g.grava(f'out/refem-{nome}.glb')
    print(nome,len(d['p']),len(d['i']),len(open(f'out/refem-{nome}.glb','rb').read())//1024,'KB',{n['name']:np.round(n['translation'],3).tolist() for n in no[:17] if n['name'][-1]!='R'})
