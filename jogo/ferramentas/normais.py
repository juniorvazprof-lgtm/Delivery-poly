import sys,json,numpy as np,glob,os
from glb import G
T={5126:'f4',5123:'u2',5125:'u4',5121:'u1'};C={'SCALAR':1,'VEC2':2,'VEC3':3}
os.makedirs('armas2',exist_ok=True)
for f in sorted(glob.glob('armas/*.glb')):
    g=G(f);S=g.src
    def le(i):
        a=S['accessors'][i];v=S['bufferViews'][a['bufferView']];c=C[a['type']];return np.frombuffer(g.sb,T[a['componentType']],a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
    for m in S['meshes']:
        ps=[]
        for p in m['primitives']:
            A=p['attributes'];P=le(A['POSITION']);U=le(A['TEXCOORD_0']);ix=le(p['indices']).ravel().astype(int);_,w=np.unique(np.round(P/2e-6).astype(np.int64),axis=0,return_inverse=True);w=w.ravel()
            t=P[ix].reshape(-1,3,3).astype(float);n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(n,axis=1);n/=np.maximum(ar,1e-14)[:,None]
            ang=np.zeros((len(t),3))
            for k in range(3):
                a=t[:,(k+1)%3]-t[:,k];b=t[:,(k+2)%3]-t[:,k];ang[:,k]=np.arccos(np.clip((a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-14),-1,1))
            cv=w[ix];cf=np.repeat(np.arange(len(t)),3);ca=ang.ravel()*(ar[cf]>1e-13);o=np.argsort(cv,kind='stable');ini=np.r_[0,np.flatnonzero(np.diff(cv[o]))+1,len(o)];N=np.zeros((len(ix),3))
            for a,b in zip(ini[:-1],ini[1:]):
                q=o[a:b];M=n[cf[q]];D=M@M.T>np.cos(.72);N[q]=(D*ca[q][None])@M
            l=np.linalg.norm(N,axis=1);N[l<1e-9]=n[cf[l<1e-9]];N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]
            K=np.concatenate([P[ix],np.round(N,3),U[ix]],1).astype(np.float32);u,first,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
            bom=ar>1e-13;idx=inv.reshape(-1,3)[bom].ravel().astype(np.uint16 if len(u)<65536 else np.uint32)
            ps.append({'attributes':{'POSITION':g.ac(u[:,:3],'VEC3',34962,True),'NORMAL':g.ac((u[:,3:6]/np.linalg.norm(u[:,3:6],axis=1,keepdims=True)).astype(np.float32),'VEC3',34962),'TEXCOORD_0':g.ac(u[:,6:].copy(),'VEC2',34962)},'indices':g.ac(idx,'SCALAR',34963),'material':p.get('material',0)})
        g.j['meshes'].append({'name':m.get('name'),'primitives':ps})
    for i in S['images']:
        v=S['bufferViews'][i['bufferView']];o=v.get('byteOffset',0);g.j['images'].append({'bufferView':g.bv(g.sb[o:o+v['byteLength']]),'mimeType':i['mimeType']})
    for k in('nodes','materials','textures','samplers','scenes','scene','extensionsUsed','extensionsRequired'):
        if k in S:g.j[k]=S[k]
    s='armas2/'+os.path.basename(f);g.grava(s);print(os.path.basename(f),os.path.getsize(s)//1024,'KB',sum(g.j['accessors'][p['indices']]['count'] for m in g.j['meshes'] for p in m['primitives'])//3,[n['name'] for n in S['nodes']])
