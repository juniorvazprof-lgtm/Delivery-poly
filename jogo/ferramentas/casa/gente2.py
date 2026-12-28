import bpy,numpy as np
for nome in('homem','mulher'):
    bpy.ops.wm.read_factory_settings(use_empty=True);d=np.load(f'out/{nome}.npz');out={k:[] for k in 'pnuwig'};n0=0
    for g,r in((0,.46),(1,.6),(2,1)):
        t=d['i'][d['g']==g];q,iv=np.unique(t,return_inverse=True);t=iv.reshape(-1,3);p=d['p'][q];u=d['u'][q];w=d['w'][q]
        # solda por posicao para simplificar sem abrir emendas
        k,si=np.unique(p.round(6),axis=0,return_inverse=True);si=si.ravel();W=np.zeros((len(k),17));W[si]=w;f=si[t];ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);f=f[ok];lu=u[t[ok]]
        me=bpy.data.meshes.new('m');me.from_pydata(k.tolist(),[],f.tolist());me.uv_layers.new(name='uv').data.foreach_set('uv',lu.astype(np.float32).ravel());o=bpy.data.objects.new('m',me);bpy.context.collection.objects.link(o)
        for j in range(17):
            vg=o.vertex_groups.new(name=str(j))
            for i in np.nonzero(W[:,j]>.001)[0]:vg.add([int(i)],float(W[i,j]),'REPLACE')
        if r<1:bpy.context.view_layer.objects.active=o;o.select_set(True);m=o.modifiers.new('d','DECIMATE');m.ratio=r;bpy.ops.object.modifier_apply(modifier='d')
        me=o.data;me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.update();P=np.array([v.co for v in me.vertices]);N=np.array([v.normal for v in me.vertices]);W=np.zeros((len(P),17))
        for v in me.vertices:
            for e in v.groups:W[v.index,e.group]=e.weight
        vi=np.array([l.vertex_index for l in me.loops]);lu=np.array([x.uv for x in me.uv_layers[0].data]).round(5);tri=np.array([list(p.loop_indices) for p in me.polygons]);ch,a,b=np.unique(np.concatenate([vi[:,None],lu],1),axis=0,return_index=True,return_inverse=True);b=b.ravel();s=vi[a]
        out['p'].append(P[s]);out['n'].append(N[s]);out['u'].append(lu[a]);out['w'].append(W[s]);out['i'].append(b[tri]+n0);out['g'].append(np.full(len(tri),g));n0+=len(s);print('@@',nome,g,len(tri))
    np.savez(f'out/{nome}-l.npz',**{k:np.concatenate(v) for k,v in out.items()},j=d['j'])
