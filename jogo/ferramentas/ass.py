import bpy,numpy as np
def imagem(n,r,cor=False):
    i=bpy.data.images.new(n,r,r,alpha=False,float_buffer=False); i.colorspace_settings.name='sRGB' if cor else 'Non-Color'; return i
def assar(low,high,img,tipo,ext,amostras=1,passe=None,margem=8):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=amostras; s.cycles.use_denoising=False; s.render.bake.margin=margem
    for m in low.data.materials:
        t=m.node_tree; n=t.nodes.get('alvo') or t.nodes.new('ShaderNodeTexImage'); n.name='alvo'; n.image=img; t.nodes.active=n; n.select=True
    bpy.ops.object.select_all(action='DESELECT')
    for h in high: h.hide_render=False; h.select_set(True)
    low.select_set(True); bpy.context.view_layer.objects.active=low
    k=dict(type=tipo,use_selected_to_active=bool(high),cage_extrusion=ext,max_ray_distance=ext*2.5 if high else 0,margin=margem)
    if passe: k['pass_filter']=passe
    bpy.ops.object.bake(**k)
def px(i): a=np.empty(i.size[0]*i.size[1]*4,np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)
def salvar(a,f,q=90):
    from PIL import Image
def gravar(a,nome,cor=False):
    r=a.shape[0]; i=bpy.data.images.new(nome,r,r,alpha=False); i.colorspace_settings.name='sRGB' if cor else 'Non-Color'
    if a.shape[2]==3: a=np.dstack([a,np.ones((r,r),np.float32)])
    i.pixels.foreach_set(a.astype(np.float32).ravel()); i.filepath_raw=f'out/{nome}.png'; i.file_format='PNG'; i.save()
def material(n,cor=(.5,.5,.5),rug=.6,met=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*cor,1); b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=met; return m
def ruido(p,s=0):
    # ruido de valor 3D vetorizado
    p=p+s*17.13; i=np.floor(p).astype(np.int64); f=p-i; f=f*f*(3-2*f)
    def h(x,y,z): 
        n=(x*374761393+y*668265263+z*2147483647+s*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
    x,y,z=i.T; a=0
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1): a=a+h(x+dx,y+dy,z+dz)*np.where(dx,f[:,0],1-f[:,0])*np.where(dy,f[:,1],1-f[:,1])*np.where(dz,f[:,2],1-f[:,2])
    return a
def fbm(p,o=4,s=0): return sum(ruido(p*2**k,s+k)*.5**(k+1) for k in range(o))/(1-.5**o)
def verts(m,no=False): a=np.empty(len(m.vertices)*3,np.float32); (m.vertex_normals if no else m.vertices).foreach_get('vector' if no else 'co',a); return a.reshape(-1,3).astype(np.float64)
def poe(m,p): m.vertices.foreach_set('co',p.astype(np.float32).ravel()); m.update()
