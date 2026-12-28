import sys;sys.path.insert(0,'.');from ver import *;from ass import *
import json
modo=sys.argv[-1];EX=.0032;R=1024;limpa();bpy.ops.import_scene.gltf(filepath='hand-right.glb')
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];o=bpy.data.objects['r_handMeshNode']
J={b.name:np.array(arm.matrix_world@b.head_local) for b in arm.data.bones}
w=o.matrix_world.copy();o.parent=None
for m in list(o.modifiers):o.modifiers.remove(m)
o.data.transform(w);o.matrix_world.identity()
def sub(o,n,nome):
    d=o.copy();d.data=o.data.copy();d.name=nome;bpy.context.collection.objects.link(d);m=d.modifiers.new('s','SUBSURF');m.levels=m.render_levels=n;bpy.context.view_layer.objects.active=d;bpy.ops.object.select_all(action='DESELECT');d.select_set(True);bpy.ops.object.modifier_apply(modifier='s');d.data.polygons.foreach_set('use_smooth',[True]*len(d.data.polygons));return d
hi=sub(o,4,'hi');lo=sub(o,1,'lo');o.hide_render=True
P=verts(hi.data);N=verts(hi.data,True)
D=['index-finger','middle-finger','ring-finger','pinky-finger'];segs=[]
for f,n in enumerate(D):
    q=[J[f'{n}-{k}'] for k in('metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip')]
    for i in range(4): segs.append((f,i,q[i],q[i+1]))
q=[J[k] for k in('thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip')]
for i in range(3): segs.append((4,i+1,q[i],q[i+1]))
best=np.full(len(P),9.);F=np.zeros(len(P),int);S=np.zeros(len(P),int);Tt=np.zeros(len(P));AX=np.zeros((len(P),3));C=np.zeros((len(P),3))
for f,i,a,b in segs:
    d=b-a;L=np.linalg.norm(d);d/=L;t=(P-a)@d;tc=np.clip(t,0 if i else -9,L if i<3 else 9);c=a+d*np.clip(t,0,L)[:,None];e=np.linalg.norm(P-c,axis=1);k=e<best;best[k]=e[k];F[k]=f;S[k]=i;Tt[k]=(t/L)[k];AX[k]=d;C[k]=c[k]
dors=np.where((F==4)[:,None],np.array([.62,.55,.45]),np.array([1.,0,0]));dors=dors-(dors*AX).sum(1)[:,None]*AX;dors/=np.linalg.norm(dors,axis=1)[:,None]
rad=P-C;rl=np.linalg.norm(rad,axis=1)+1e-9;cd=(rad*dors).sum(1)/rl                         # 1 dorso, -1 palma
lat=np.cross(AX,dors);cl=(rad*lat).sum(1)/rl
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
g=lambda x,c,w:np.exp(-((x-c)/w)**2)
dedo=S>=1;h=np.zeros(len(P));cor=np.zeros((len(P),3));rug=np.zeros(len(P))
z=P[:,2];n1=fbm(P*90,4,1);n2=fbm(P*400,3,5)
juntas=[(J[f'{n}-phalanx-{k}'],r) for n in D for k,r in(('intermediate',.011),('distal',.009))]+[(J['thumb-phalanx-distal'],.012),(J['thumb-phalanx-proximal'],.014)]
if modo=='luva':
    h+=.0011+(n1-.5)*.0011                                                                    # tecido solto
    for c,r in juntas:                                                                       # dobras nas juntas
        k=np.linalg.norm(P-c,axis=1);s=((P-c)*AX).sum(1);amp=np.exp(-(k/(r*1.5))**2);h+=amp*np.where(cd>0,.00028*np.sin(s*1500+n1*9),-.0013*g(s,0,.0016)-.0006*g(np.abs(s),.0045,.0012))
    pal=ss(.15,-.25,cd)*1.0;cor[:]=(.030,.031,.034);rug[:]=.88
    # palma de camurca, com borda costurada
    cor=cor*(1-pal[:,None])+pal[:,None]*np.array([.052,.047,.042]);rug=rug*(1-pal)+pal*.75;h+=pal*.0004;h-=.0007*g(cd,-.05,.045)*(dedo|(S==0));
    # placas de borracha nas falanges
    for i,(t0,t1) in{1:(.24,.80),2:(.2,.78)}.items():
        k=(S==i)&(F<4);u=ss(t0-.05,t0+.03,Tt)*ss(t1+.05,t1-.03,Tt)*ss(.52,.68,cd)*k;h+=u*.0019;h-=k*.0005*g(cd,.5,.05)*ss(t0-.1,t0,Tt)*ss(t1+.1,t1,Tt);rib=u*(np.abs(((Tt-t0)/(t1-t0))*3%1-.5)>.43);h-=rib*.0006;cor=cor*(1-u[:,None])+u[:,None]*np.array([.018,.018,.019]);rug=rug*(1-u)+u*.5
    k=(F==4)&(S==2);u=ss(.15,.25,Tt)*ss(.85,.75,Tt)*ss(.5,.68,cd)*k;h+=u*.0016;cor=cor*(1-u[:,None])+u[:,None]*np.array([.018,.018,.019]);rug=rug*(1-u)+u*.5
    # concha rigida sobre os quatro nos
    M=[J[f'{n}-phalanx-proximal'] for n in D];
    for i,m in enumerate(M):
        d=P-m;e=np.sqrt((d[:,1]/.0105)**2+((d[:,2]-.004)/.0155)**2);u=ss(1.05,.86,e)*(N[:,0]>.1);h+=u*(.0034+.0016*np.sqrt(np.clip(1-e**2,0,1)));cor=cor*(1-u[:,None])+u[:,None]*np.array([.022,.022,.024]);rug=rug*(1-u)+u*.38;h-=u*.0009*g(d[:,2],.004,.0011)
    base=ss(-.047,-.039,z)*ss(.012,.004,z)*ss(-.058,-.05,P[:,1])*ss(.03,.022,P[:,1])*(N[:,0]>.2);h+=base*.0009
    # tira de velcro no pulso e costuras do dorso
    v=ss(.041,.043,z)*ss(.066,.064,z);h+=v*.0021;cor=cor*(1-v[:,None])+v[:,None]*np.array([.026,.026,.028]);aba=v*ss(.006,.010,P[:,1])*ss(-.03,-.026,-P[:,1])*(N[:,0]>.1);h+=aba*.0013+aba*(np.sin(z*2400)*np.sin(P[:,1]*2400)>.2)*.0003
    for y in(-.018,.010): u=g(P[:,1]-y-(z-.02)*.12,0,.0011)*(N[:,0]>.35)*ss(.005,.01,z)*ss(.04,.037,z);h-=u*.0007;h+=u*(np.sin(z*2600)>.2)*.0005
    h+=(n2-.5)*.00022+np.sin((P[:,1]+z)*5200)*np.sin((P[:,1]-z)*5200)*.00009*(1-pal)
    sujo=ss(.45,.75,fbm(P*55,4,9));cor=cor*(1+.45*(n1-.5))[:,None]+(sujo*.018)[:,None]*np.array([1,.9,.75]);cor+=np.clip(h-.003,0,1)[:,None]*6
else:
    for c,r in juntas:
        k=np.linalg.norm(P-c,axis=1);s=((P-c)*AX).sum(1);amp=np.exp(-(k/(r*1.25))**2);h+=amp*np.where(cd>0,-.00045*g(np.abs(s+(n1-.5)*.002),.0,.0007)-.0004*g(np.abs(s+(n1-.5)*.002),.0028,.0007)-.0003*g(np.abs(s),.0052,.0007)+.0005,-.0010*g(s,0,.0010)-.0004*g(np.abs(s),.003,.0007))
    for i,n in enumerate(D):                                                                  # nos, tendoes e veias
        m=J[f'{n}-phalanx-proximal'];d=P-m;h+=.0021*np.exp(-(d[:,1]/.0085)**2-((d[:,2]-.002)/.011)**2)*(N[:,0]>0);c=J[f'{n}-metacarpal'];t=np.clip((m[2]-z)/(m[2]-.04),0,1);yy=m[1]*(1-t)+(c[1]*.5-.004)*t;h+=.0010*np.exp(-((P[:,1]-yy)/.0028)**2)*ss(-.03,-.015,z)*ss(.05,.03,z)*(N[:,0]>.2)
    ve=np.abs(fbm(P*np.array([20,60,26]),3,3)-.5);veia=g(ve,0,.035)*ss(.3,.6,fbm(P*30,2,21))*(N[:,0]>.3)*ss(-.03,-.01,z);h+=veia*.00022
    for y0,ex in((.004,.10),(-.012,-.12)): u=g(P[:,1]-y0-(z-.0)*ex*3+np.sin(z*60)*.003,0,.0012)*(N[:,0]<-.4)*ss(-.03,-.02,z)*ss(.045,.03,z);h-=u*.0009
    tu=.40+.55*np.clip(np.abs(cl)-.12,0,1)**2;unh=(S==3)*ss(tu,tu+.05,Tt)*ss(1.10,1.02,Tt)*ss(.60,.68,cd);orla=(S==3)*(g(cd,.6,.045)*ss(tu-.02,tu+.05,Tt)+g(Tt,tu,.035)*(cd>.55))*ss(1.1,1,Tt);h+=unh*.0002-orla*.0007+(S==3)*g(Tt,.27,.07)*(cd>.5)*.0004
    h+=(n2-.5)*.00016+(fbm(P*900,2,11)-.5)*.00012
    cor[:]=(.40,.225,.155);verm=np.zeros(len(P))
    for c,r in juntas: verm+=.55*np.exp(-(np.linalg.norm(P-c,axis=1)/(r*1.1))**2)*(cd>-.2)
    for n in D: verm+=.6*np.exp(-(np.linalg.norm(P-J[f'{n}-phalanx-proximal']-np.array([.012,0,0]),axis=1)/.011)**2)
    verm+=.6*(S==3)*ss(.5,1,Tt)+.35*ss(-.2,-.7,N[:,0]);verm=np.clip(verm,0,1)[:,None]
    cor=cor*(1-verm)+verm*np.array([.42,.165,.115]);cor*=(1+.5*(n1-.5)+.25*(fbm(P*220,3,8)-.5))[:,None];cor=cor*(1-.12*veia[:,None]*np.array([1.2,.6,.2]));cor=cor*(1-unh[:,None])+unh[:,None]*np.array([.50,.29,.22]);cor*=(1-.45*np.clip(orla,0,1))[:,None]
    ponta=.7*(S==3)*ss(1.0,1.04,Tt+.10*np.abs(cl))*ss(.5,.62,cd);cor=cor*(1-ponta[:,None])+ponta[:,None]*np.array([.6,.5,.42]);rug[:]=.52+.2*(n1-.5);rug=rug*(1-unh)+unh*.28
poe(hi.data,P+N*h[:,None])
a=hi.data.color_attributes.new('c','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.hstack([np.clip(cor,0,1),rug[:,None]]).astype(np.float32).ravel())
m=material('hi');t=m.node_tree;at=t.nodes.new('ShaderNodeVertexColor');at.layer_name='c';em=t.nodes.new('ShaderNodeEmission');t.links.new(at.outputs['Color'],em.inputs[0]);out=t.nodes['Material Output'];hi.data.materials.clear();hi.data.materials.append(m)
from mathutils import kdtree
kd=kdtree.KDTree(len(P)//4+1)
for i in range(0,len(P),4):kd.insert(P[i],i)
kd.balance();PL=verts(lo.data);H=np.array([np.mean([h[j] for _,j,_ in kd.find_n(p,14)]) for p in PL]);_,iv=np.unique(np.round(PL,5),axis=0,return_inverse=True);iv=iv.ravel();nl=verts(lo.data,True);nn=np.zeros((iv.max()+1,3));np.add.at(nn,iv,nl);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9;poe(lo.data,PL+nn[iv]*H[:,None])
lo.data.materials.clear();lo.data.materials.append(material('lo'))
nm=imagem('n',R);ao=imagem('a',R);c=imagem('c',R,True);ru=imagem('r',R)
assar(lo,[hi],nm,'NORMAL',EX);assar(lo,[hi],ao,'AO',EX,40)
t.links.new(em.outputs[0],out.inputs[0]);assar(lo,[hi],c,'EMIT',EX);t.links.new(at.outputs['Alpha'],em.inputs[0]);assar(lo,[hi],ru,'EMIT',EX)
A=px(ao)[...,0];A=np.clip(A*1.15,0,1);col=px(c)[...,:3]*(.35+.65*A)[...,None]
gravar(px(nm)[...,:3],f'mao-{modo}-n');gravar(col,f'mao-{modo}-c',True);gravar(np.dstack([A,px(ru)[...,0],np.zeros_like(A)]),f'mao-{modo}-r')
if True:                                                                               # exporta a malha leve e os ossos
    me=lo.data;me.calc_loop_triangles();uv=me.uv_layers.active.data;V=verts(me);No=verts(me,True);mp={};idx=[];pos=[];no=[];uu=[];vi=[]
    for tr in me.loop_triangles:
        for l in tr.loops:
            v=me.loops[l].vertex_index;q=uv[l].uv;k=(v,round(q[0],5),round(q[1],5))
            if k not in mp:mp[k]=len(pos);pos.append(V[v]);no.append(No[v]);uu.append((q[0],1-q[1]));vi.append(v)
            idx.append(mp[k])
    vg=[x.name for x in lo.vertex_groups];ord_=[b.name for b in arm.data.bones];sk=[];sw=[]
    for v in vi:
        g_=sorted([(x.weight,ord_.index(vg[x.group])) for x in me.vertices[v].groups if vg[x.group] in ord_],reverse=True)[:4];s=sum(a for a,_ in g_)or 1;g_+=[(0,0)]*(4-len(g_));sk.append([b for _,b in g_]);sw.append([a/s for a,_ in g_])
    json.dump(dict(ossos=ord_,p={k:v.tolist() for k,v in J.items()}),open('out/mao.json','w'));np.savez(f'out/mao-{modo}.npz',pos=np.array(pos,np.float32),no=np.array(no,np.float32),uv=np.array(uu,np.float32),idx=np.array(idx,np.uint16),sk=np.array(sk,np.uint8),sw=np.array(sw,np.float32));print('TRI',len(idx)//3,'V',len(pos))
# confere a malha leve com as texturas
m2=lo.data.materials[0];t=m2.node_tree;b=t.nodes['Principled BSDF'];ims=[bpy.data.images[f'mao-{modo}-{k}'] for k in'cnr'];x=[t.nodes.new('ShaderNodeTexImage') for _ in ims]
for a_,i in zip(x,ims):a_.image=i
t.links.new(x[0].outputs[0],b.inputs['Base Color']);nn=t.nodes.new('ShaderNodeNormalMap');t.links.new(x[1].outputs[0],nn.inputs['Color']);t.links.new(nn.outputs[0],b.inputs['Normal']);sp=t.nodes.new('ShaderNodeSeparateColor');t.links.new(x[2].outputs[0],sp.inputs[0]);t.links.new(sp.outputs[1],b.inputs['Roughness'])
hi.hide_render=True;luz((.42,.1,-.1),(.02,-.005,-.03),68,(700,700),f'm-{modo}.png',24)
