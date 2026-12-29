# luz da casa em textura, dos moveis por vertice e uma grade de sondas para o que se mexe
AM=int(ARG[1]);S.cycles.samples=AM;S.cycles.seed=3;S.render.bake.use_pass_direct=S.render.bake.use_pass_indirect=True;S.render.bake.use_pass_color=False;PF={'DIRECT','INDIRECT'}
parte=ARG[0]
if parte=='mapa':
    im=bpy.data.images.new('lm',LM,LM,float_buffer=True);im.colorspace_settings.name='Non-Color';im.generated_color=(0,0,0,0)
    for m in casa.data.materials:n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;m.node_tree.nodes.active=n
    casa.data.uv_layers['lm'].active=True;bpy.ops.object.select_all(action='DESELECT');casa.select_set(True);bpy.context.view_layer.objects.active=casa
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=PF,margin=0,use_clear=True);a=np.empty(LM*LM*4,np.float32);im.pixels.foreach_get(a);np.save('out/lm.npy',a.reshape(LM,LM,4)[...,:3])
elif parte=='mob':
    # um vertice por posicao+normal: menos amostras e sem emendas
    c=mob.data.color_attributes.new('luz','FLOAT_COLOR','CORNER');mob.data.color_attributes.active_color=c;bpy.ops.object.select_all(action='DESELECT');mob.select_set(True);bpy.context.view_layer.objects.active=mob
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=PF,target='VERTEX_COLORS');a=np.empty(len(c.data)*4,np.float32);c.data.foreach_get('color',a);np.save('out/mob.npy',a.reshape(-1,4)[:,:3])
else:
    gx,gy,gz=np.arange(-20.25,20.5,.5),.35+.75*np.arange(9),np.arange(-21.25,31,.5);TP=np.stack(np.meshgrid(gy,gz,gx,indexing='ij'),-1)[...,[2,0,1]].reshape(-1,3)
    H0=np.array([[pl.chao(x,z) if pl.chao(x,z) is not None else 99. for x in gx] for z in gz]);h=np.broadcast_to(H0,(len(gy),)+H0.shape).ravel();usa=(TP[:,1]>h+.05)&(TP[:,1]<h+2.4);P=TP[usa];log('sondas',len(P),'de',len(TP));r=.012
    DI=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)];q=[]
    for d in DI:
        d=np.array(d,float);s=np.array([d[1],d[2],d[0]]);t=np.cross(d,s);q.append(np.stack([d*r-s*r-t*r,d*r+s*r-t*r,d*r+s*r+t*r,d*r-s*r+t*r]))
    q=np.concatenate(q);Vp=(P[:,None]+q[None]).reshape(-1,3);m=bpy.data.meshes.new('s');m.from_pydata([tuple(p) for p in B(Vp)],[],np.arange(len(Vp)).reshape(-1,4).tolist());mt=bpy.data.materials.new('b');mt.use_nodes=True;m.materials.append(mt);o=bpy.data.objects.new('s',m);S.collection.objects.link(o)
    c=m.color_attributes.new('luz','FLOAT_COLOR','CORNER');m.color_attributes.active_color=c;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=PF,target='VERTEX_COLORS');a=np.empty(len(c.data)*4,np.float32);c.data.foreach_get('color',a);np.savez('out/sondas.npz',e=a.reshape(len(P),6,4,4)[...,:3].mean(2),p=TP,usa=usa,n=np.array([len(gy),len(gz),len(gx)]))
log('assado',parte)
