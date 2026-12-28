# 12 de bomba: "Remington 870 (PBR|GR)", tris.blend, CC BY 4.0, no formato das armas do jogo (+Z cano, metros)
import sys,os,json,struct,io,numpy as np;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'casa'))
from glb import G
from PIL import Image
f,out,tmp=sys.argv[1:4];b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
def le(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];z=np.dtype(dt).itemsize*c;s=v.get('byteStride',z);o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.stack([np.frombuffer(B,dt,c,o+k*s) for k in range(a['count'])])
M={};m0=lambda x:np.array(x.get('matrix',np.eye(4).ravel())).reshape(4,4).T
def anda(i,P):
    x=j['nodes'][i];W=P@m0(x);M[i]=W
    for c in x.get('children',[]):anda(c,W)
anda(2,np.eye(4));C=np.array([[0,0,-1],[0,1,0],[1,0,0.]]);E=.98/400.1;pc={}
for i,x in enumerate(j['nodes']):
    if 'mesh' not in x:continue
    p=j['meshes'][x['mesh']]['primitives'][0];W=M[i];A=p['attributes'];v=(np.c_[le(A['POSITION']),np.ones(j['accessors'][A['POSITION']]['count'])]@W.T)[:,:3]@C.T*E;R=np.linalg.inv(W[:3,:3]).T;q=le(A['NORMAL'])@R.T@C.T;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9
    k='pump' if x['name'].startswith('action_low') else 'cartucho' if '12ge' in x['name'] else 'corpo';pc.setdefault(k,[]).append((v,q,le(A['TEXCOORD_0']),le(p['indices']).reshape(-1,3).astype(int)))
def junta(L):
    o=0;r=[[],[],[],[]]
    for v,q,u,t in L:
        for a,x in zip(r,(v,q,u,t+o)):a.append(x)
        o+=len(v)
    return [np.concatenate(a) for a in r]
P={k:junta(v) for k,v in pc.items()};c=P['corpo'][0];d=np.array([0,-c[:,1].min(),-(c[:,2].min()+c[:,2].max())/2]);g=G();g.j['materials']=[]
print('gatilho',(np.array([-127.6,-12.6,0])+0)*E)
def tex(base,l,alvo,q):
    r=[]
    for nm,k in(('n','normalTexture'),('c','baseColorTexture'),('r','metallicRoughnessTexture')):
        t=(j['materials'][base].get(k) or j['materials'][base]['pbrMetallicRoughness'].get(k))['index'];v=j['bufferViews'][j['images'][j['textures'][t]['source']]['bufferView']];o=v.get('byteOffset',0);im=Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGB').resize((l,l),3);im.save(f'{tmp}/{alvo}-{nm}.webp',quality=q,method=6);r.append(g.img(f'{tmp}/{alvo}-{nm}.webp'))
    g.j['materials'].append({'name':alvo,'normalTexture':{'index':r[0]},'pbrMetallicRoughness':{'baseColorTexture':{'index':r[1]},'metallicRoughnessTexture':{'index':r[2]}}})
tex(0,1024,'arma',86);tex(1,256,'cartucho',84)
for k in('corpo','pump','cartucho'):
    v,q,u,t=P[k];v=v+d;ce=(v.min(0)+v.max(0))/2 if k!='corpo' else np.zeros(3);v=v-ce;print(k,len(t),'min',(v+ce).min(0).round(3),'max',(v+ce).max(0).round(3))
    g.j['meshes'].append({'name':k,'primitives':[{'attributes':{'POSITION':g.ac(v.astype(np.float32),'VEC3',34962,True),'NORMAL':g.ac(q.astype(np.float32),'VEC3',34962),'TEXCOORD_0':g.ac(u.astype(np.float32),'VEC2',34962)},'indices':g.ac(t.astype(np.uint16).ravel(),'SCALAR',34963),'material':1 if k=='cartucho' else 0}]});g.j['nodes'].append({'name':k,'mesh':len(g.j['meshes'])-1,'translation':ce.tolist()})
v=P['corpo'][0]+d
for a in np.arange(-.48,.5,.06):
    s=v[abs(v[:,2]-a)<.03]
    if len(s):print('z %.2f y %.3f..%.3f'%(a,s[:,1].min(),s[:,1].max()))
g.j['scene']=0;g.j['scenes']=[{'nodes':[0,1,2]}];g.j['asset']['extras']={'title':'Remington 870 (PBR|GR)','author':'tris.blend (https://sketchfab.com/tris09)','license':'CC-BY-4.0','source':'https://sketchfab.com/3d-models/remington-870-pbrgr-26e37df4c38c4e8a9da8adeb4b66bff6'};g.grava(out);print(os.path.getsize(out)//1024,'KB')
