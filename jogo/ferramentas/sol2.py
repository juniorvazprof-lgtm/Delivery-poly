import sys,time;sys.path.insert(0,'.');from ver import *;from ass import *
T0=time.time();limpa();R=2048;d=np.load('out/sol-denso.npz');v=d['v'].astype(np.float64);reg=d['r'];CLO,COL,CAP,LEN,BOT,BAL,PRE,SOL=range(8)
def novo(n,v,f):
    me=bpy.data.meshes.new(n);me.vertices.add(len(v));me.vertices.foreach_set('co',v.astype(np.float32).ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype=np.int32));me.polygons.foreach_set('use_smooth',[True]*len(f));me.update(calc_edges=True);o=bpy.data.objects.new(n,me);bpy.context.collection.objects.link(o);return o
hi=novo('hi',v,d['f']);N=verts(hi.data,True);P=v*np.array([1,-1,1]);x,f,z=P.T
ss=lambda a,b,q:np.clip((q-a)/(b-a),0,1)**2*(3-2*np.clip((q-a)/(b-a),0,1));g=lambda q,c,w:np.exp(-((q-c)/w)**2)
# dobras: cristas ao longo do membro, inclinadas, mais fortes perto das juntas
h=np.zeros(len(v));lado=np.sign(x)
def dobras(a,b,forca,junta,seed,k=1.):
    d_=b-a;L=np.linalg.norm(d_);d_=d_/L;q=P*np.array([1,1,1.]);q[:,0]=np.abs(q[:,0]);t=(q-a)@d_;e=np.linalg.norm(q-a-np.clip(t,0,L)[:,None]*d_,axis=1);r=q-a-t[:,None]*d_;u=np.cross(d_,[0,1,0]);u/=np.linalg.norm(u);w=np.cross(d_,u);th=np.arctan2(r@w,r@u)
    base=np.stack([t*46*k+np.sin(th*2+seed)*1.1+np.cos(th+seed)*1.5,np.cos(th)*1.3+seed,np.sin(th)*1.3+lado*3],1);c=1-2*np.abs(fbm(base,2,seed)-.5)*2.0;c=np.clip(c,0,1)**2;big=fbm(base*np.array([.35,1,1]),2,seed+9)-.5
    p=ss(.13,.10,e)*ss(-.03,.03,t)*ss(L+.03,L-.03,t);return p*(forca*(c-.4)*junta(t/L)+big*.007)
A=np.array
h+=dobras(A([.184,0,1.43]),A([.38,0,1.198]),.0075,lambda t:.45+.55*np.maximum(g(t,1,.28),g(t,.12,.18)),2);h+=dobras(A([.38,0,1.198]),A([.55,0,.996]),.0070,lambda t:.4+.6*np.maximum(g(t,0,.3),g(t,.95,.2)),5)
h+=dobras(A([.09,0,.95]),A([.099,0,.523]),.0085,lambda t:.35+.65*np.maximum(g(t,1,.24),g(t,.05,.16)),11,.8);h+=dobras(A([.099,0,.523]),A([.103,-.012,.23]),.0085,lambda t:.4+.6*np.maximum(g(t,0,.2),g(t,.92,.28)),15,.9)
tor=(np.abs(x)<.2)&(z>1.03)&(z<1.5);h+=tor*(1-2*np.abs(fbm(np.stack([x*9,f*9,z*38+x*9],1),2,33)-.5)*2-.4)*.004;h*=(reg==CLO)
cost=np.zeros(len(v))                                                                       # costuras e bolso cargo
for s in(-1,1):
    k=(reg==CLO)&(lado==s)&(z>.6)&(z<.86);u=(P[:,2]-.73)/.075;w=(f+.01)/.065;e=np.maximum(np.abs(u),np.abs(w));bol=k*ss(1.0,.93,e)*(np.abs(x)>.13);h+=bol*.0045;aba=k*(np.abs(x)>.13)*ss(.6,.66,u)*ss(1.06,1.0,u)*ss(1.05,.98,np.abs(w));h+=aba*.003;cost+=k*(np.abs(x)>.13)*g(e,.9,.02)
# malha MOLLE no colete, relevo de lona e fivelas
col=reg==COL;fr=np.abs(N[:,1])>.55;fila=(z%.0381)/.0381;vert=(np.abs(x)%.0381)/.0381;placa=col&fr&(z>1.17)&(z<1.44);tira=placa*ss(.18,.24,fila)*ss(.86,.80,fila);h+=tira*.0034-placa*tira*g(vert,.5,.06)*.0034
cint=col&(np.abs(N[:,0])>.6)&(z>1.14)&(z<1.265);tc=cint*ss(.18,.24,fila)*ss(.86,.80,fila);h+=tc*.0032-tc*1.6*g(((f+.5)%.0381)/.0381,.5,.05)*.002
h+=col*(fbm(P*60,3,41)-.5)*.0016
bal=reg==BAL;h+=bal*(.0022*np.sin(z*330+3*fbm(P*9,2,50)+np.sin(x*20))*ss(1.60,1.55,z)+(1-2*np.abs(fbm(P*A([16,16,50]),2,52)-.5)*2-.5)*.002)
cap=reg==CAP;h+=cap*((fbm(P*22,3,61)-.5)*.0028+.0012*g(np.abs(x),.052,.002)*-1)
bot=reg==BOT;laco=bot*(f>.0)*ss(.035,.028,np.abs(x-lado*.105));h+=laco*np.maximum(0,np.sin(z*420+np.abs(x-lado*.105)*60)-.35)*.0034*(z>.075);h+=bot*(1-2*np.abs(fbm(P*A([20,20,45]),2,71)-.5)*2-.5)*.0022;h-=(reg==SOL)*(np.sin(f*330)>.2)*.0028
poe(hi.data,v+N*h[:,None]);print('denso',len(v),round(time.time()-T0))
# retopologia por dizimacao guiada pela malha lisa
def baixa(n,alvo):
    o=novo(n,v+N*(h*.55)[:,None],d['f']);bpy.context.view_layer.objects.active=o;m=o.modifiers.new('d','DECIMATE');m.ratio=alvo/len(d['f']);bpy.ops.object.modifier_apply(modifier='d');return o
lo=baixa('lo',11500);bpy.ops.object.select_all(action='DESELECT');lo.select_set(True);bpy.context.view_layer.objects.active=lo;lo.data.uv_layers.new(name='UVMap')
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.002);bpy.ops.object.mode_set(mode='OBJECT');print('LOW',len(lo.data.polygons),round(time.time()-T0))
a=hi.data.color_attributes.new('c','FLOAT_COLOR','POINT');rgb=np.zeros((len(v),4),np.float32);rgb[:,0]=np.isin(reg,[CLO]);rgb[:,1]=reg/8.;rgb[:,2]=np.clip(h*60+.5,0,1);rgb[:,3]=1;a.data.foreach_set('color',rgb.ravel())
m=material('hi');t=m.node_tree;hi.data.materials.append(m);lo.data.materials.append(material('lo'));em=t.nodes.new('ShaderNodeEmission');out=t.nodes['Material Output'];at=t.nodes.new('ShaderNodeVertexColor');at.layer_name='c'
nm=imagem('n',R);ao=imagem('a',R);ps=bpy.data.images.new('p',R,R,float_buffer=True);ps.colorspace_settings.name='Non-Color';rg=bpy.data.images.new('rg',R,R,float_buffer=True);rg.colorspace_settings.name='Non-Color'
E_=.008;assar(lo,[hi],nm,'NORMAL',E_);print('n',round(time.time()-T0));bpy.context.scene.world=bpy.data.worlds.new('w');bpy.context.scene.world.light_settings.distance=.25;assar(lo,[hi],ao,'AO',E_,14);print('ao',round(time.time()-T0))
t.links.new(em.outputs[0],out.inputs[0]);t.links.new(at.outputs[0],em.inputs[0]);assar(lo,[hi],rg,'EMIT',E_)
ge=t.nodes.new('ShaderNodeNewGeometry');vm=t.nodes.new('ShaderNodeVectorMath');vm.operation='ADD';vm.inputs[1].default_value=(1,1,1);t.links.new(ge.outputs['Position'],vm.inputs[0]);t.links.new(vm.outputs[0],em.inputs[0]);assar(lo,[hi],ps,'EMIT',E_);print('pos',round(time.time()-T0))
me=lo.data;me.calc_loop_triangles();uv=me.uv_layers.active.data;V=verts(me);No=verts(me,True);mp={};I=[];S=[];U=[]
for tr in me.loop_triangles:
    for l in tr.loops:
        i=me.loops[l].vertex_index;q=uv[l].uv;k=(i,round(q[0],5),round(q[1],5))
        if k not in mp:mp[k]=len(S);S.append(i);U.append((q[0],1-q[1]))
        I.append(mp[k])
np.savez('out/sol-leve.npz',pos=V[S],no=No[S],uv=np.array(U,np.float32),idx=np.array(I,np.uint16));np.savez('out/sol-mapas.npz',n=px(nm)[...,:3],a=px(ao)[...,0],p=px(ps)[...,:3]-1,r=px(rg)[...,:3]);print('fim',len(S),round(time.time()-T0))
