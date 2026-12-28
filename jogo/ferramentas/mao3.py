import numpy as np,json,os
from PIL import Image
from glb import G
A=np.array
# maos
J=json.load(open('out/mao.json'));g=G();hier={}
B=J['ossos'];pai={}
for b in B:
    if b=='wrist':continue
    s=b.split('-');dd='-'.join(s[:-1]) if False else None
nd=['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']
for b in B:
    if b=='wrist':continue
    base='thumb' if b.startswith('thumb') else '-'.join(b.split('-')[:2]);su=b[len(base)+1:];l=[n for n in nd if f'{base}-{n}' in B];i=l.index(su);pai[b]='wrist' if i==0 else f'{base}-{l[i-1]}'
pp=J['p'];g.j['nodes']=[{'name':b,'translation':(A(pp[b])-(A(pp[pai[b]]) if b!='wrist' else 0)).tolist()} for b in B]
for b in B:
    f=[B.index(k) for k in B if pai.get(k)==b]
    if f:g.j['nodes'][B.index(b)]['children']=f
ib=np.tile(np.eye(4,dtype=np.float32),(25,1,1))
for i,b in enumerate(B):ib[i,3,:3]=-A(pp[b])
MS=[]
for mo in('luva','pele'):
    d=np.load(f'out/mao-{mo}.npz');at={'POSITION':g.ac(d['pos'],'VEC3',34962,True),'NORMAL':g.ac(d['no'],'VEC3',34962),'TEXCOORD_0':g.ac(d['uv'],'VEC2',34962),'JOINTS_0':g.ac(d['sk'],'VEC4',34962),'WEIGHTS_0':g.ac(d['sw'],'VEC4',34962)};MS.append({'name':mo,'primitives':[{'attributes':at,'indices':g.ac(d['idx'],'SCALAR',34963),'material':len(MS)}]})
    for k in'cnr':
        im=Image.open(f'out/mao-{mo}-{k}.png').convert('RGB');im=im.resize((512,512),1) if k=='r' else im;im.save(f'out/mao-{mo}-{k}.webp',quality=86,method=6)
    a_=[g.img(f'out/mao-{mo}-{k}.webp') for k in'cnr'];g.j['materials'].append({'name':mo,'pbrMetallicRoughness':{'baseColorTexture':{'index':a_[0]},'metallicRoughnessTexture':{'index':a_[2]},'metallicFactor':0},'normalTexture':{'index':a_[1]}})
from glb import G as G_
src=G_('hand-right.glb');SJ=src.src
def le(i):
    q=SJ['accessors'][i];v=SJ['bufferViews'][q['bufferView']];dt={5126:'f4',5123:'u2',5121:'u1',5125:'u4'}[q['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[q['type']];o=v.get('byteOffset',0)+q.get('byteOffset',0);st=v.get('byteStride',0);n=q['count'];it=np.dtype(dt).itemsize*c
    if st and st!=it:return np.stack([np.frombuffer(src.sb,dt,c,o+i*st) for i in range(n)])
    return np.frombuffer(src.sb,dt,n*c,o).reshape(n,c)
pr=SJ['meshes'][0]['primitives'][0];P_=pr['attributes'];gp=le(P_['POSITION']);gn=le(P_['NORMAL']);cv=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],1).astype(np.float32)
nomes=[SJ['nodes'][i]['name'] for i in SJ['skins'][0]['joints']];jj=A([B.index(n) for n in nomes]).astype(np.uint8)[le(P_['JOINTS_0'])];w_=le(P_['WEIGHTS_0']).astype(np.float32);w_=w_/w_.sum(1,keepdims=True);ref=np.load('out/mao-pele.npz')['pos'];print('caixa leve',cv(gp).min(0),cv(gp).max(0),'ref',ref.min(0),ref.max(0))
at={'POSITION':g.ac(cv(gp),'VEC3',34962,True),'NORMAL':g.ac(cv(gn),'VEC3',34962),'TEXCOORD_0':g.ac(le(P_['TEXCOORD_0']).astype(np.float32),'VEC2',34962),'JOINTS_0':g.ac(jj,'VEC4',34962),'WEIGHTS_0':g.ac(w_,'VEC4',34962)}
MS.append({'name':'leve','primitives':[{'attributes':at,'indices':g.ac(le(pr['indices']).ravel().astype(np.uint16),'SCALAR',34963),'material':0}]})
g.j['meshes']=MS
g.j['nodes']+=[{'name':'luva','mesh':0,'skin':0},{'name':'pele','mesh':1,'skin':0},{'name':'leve','mesh':2,'skin':0}];g.j['skins']=[{'joints':list(range(25)),'inverseBindMatrices':g.ac(ib.reshape(25,16),'MAT4')}];g.j['scenes']=[{'nodes':[B.index('wrist'),25,26,27]}];g.j['scene']=0;g.j['asset']['copyright']='generic-hand, WebXR Input Profiles, Amazon, MIT; textura e relevo refeitos';g.grava('sold/mao.glb');print('mao',os.path.getsize('sold/mao.glb')//1024,'KB')
