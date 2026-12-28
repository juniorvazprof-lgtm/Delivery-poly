import sys,time;sys.path.insert(0,'.');from ver import *;from ass import *
nome=sys.argv[-1];R=2048;T0=time.time();limpa()
bpy.ops.import_scene.gltf(filepath=f'../pacote/modelos-3d-armas-soldados/armas/{nome}.glb')
PECAS=['slide','magazine','charge','pump','action','bolt'];ALVO={'pistola-servico':7000,'pistola-compacta':7000}.get(nome,11000)
org={};malhas=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith('Icosphere')]
for o in bpy.data.objects:
    if o.name in PECAS and o.type!='MESH':org[o.name]=o.matrix_world.translation.copy()
def grupo(o):
    p=o
    while p:
        if p.name in PECAS:return p.name
        p=p.parent
    return 'corpo'
G={};
for o in malhas:o['g']=grupo(o)
for o in malhas:
    w=o.matrix_world.copy();o.parent=None;o.data=o.data.copy();o.data.transform(w);o.matrix_world.identity();G.setdefault(o['g'],[]).append(o)
    if o.data.has_custom_normals:
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.mesh.customdata_custom_splitnormals_clear();o.select_set(False)
antes=sum(len(p.vertices)-2 for o in malhas for p in o.data.polygons)
# materiais: cor, rugosidade, metal, e o que aparece quando gasta
PAL={'gunmetal':((.040,.041,.045),.42,.9,(.33,.33,.34),1),'alloyDark':((.050,.051,.055),.5,.85,(.36,.36,.37),1),'steelBright':((.16,.16,.165),.34,1,(.5,.5,.5),.6),'polymerBlack':((.036,.036,.036),.70,0,(.075,.074,.072),.6),'polymerTan':((.235,.175,.105),.72,0,(.33,.26,.17),.5),'rubber':((.022,.022,.022),.9,0,(.05,.05,.05),.4),'walnut':((.115,.048,.020),.5,0,(.24,.135,.07),.7),'brass':((.55,.36,.12),.3,1,(.7,.5,.2),.3),'copper':((.48,.2,.1),.32,1,(.6,.3,.16),.3),'emberGreen':((.1,.9,.3),.4,0,(.1,.9,.3),0),'emberRed':((.42,.03,.02),.45,0,(.5,.1,.07),.3),'paintOlive':((.058,.064,.032),.68,.1,(.30,.30,.30),1),'glass':((.01,.012,.02),.04,.2,(.01,.01,.02),0)}
alv=[]
for m in {s.material for o in malhas for s in o.material_slots}:
    cor,rg,mt,gas,q=PAL[m.name.split('.')[0]];m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
    tc=N('ShaderNodeNewGeometry');bv=N('ShaderNodeBevel');bv.samples=6;bv.inputs['Radius'].default_value=.0011
    dp=N('ShaderNodeVectorMath');dp.operation='DOT_PRODUCT';L(bv.outputs[0],dp.inputs[0]);L(tc.outputs['Normal'],dp.inputs[1])
    quina=N('ShaderNodeMapRange');L(dp.outputs['Value'],quina.inputs[0]);quina.inputs[1].default_value=.997;quina.inputs[2].default_value=.90
    def nz(e,d=4,r=.55):
        n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=e;n.inputs['Detail'].default_value=d;n.inputs['Roughness'].default_value=r;L(tc.outputs['Position'],n.inputs['Vector']);return n.outputs[0]
    def mr(x,a,b,c=0,d=1):
        n=N('ShaderNodeMapRange');L(x,n.inputs[0]);n.inputs[1].default_value=a;n.inputs[2].default_value=b;n.inputs[3].default_value=c;n.inputs[4].default_value=d;return n.outputs[0]
    def ma(op,a,b):
        n=N('ShaderNodeMath');n.operation=op
        for i,x in enumerate((a,b)):
            if isinstance(x,(int,float)):n.inputs[i].default_value=x
            else:L(x,n.inputs[i])
        return n.outputs[0]
    def mx(f,a,b):
        n=N('ShaderNodeMix');n.data_type='RGBA'
        for s,x in((n.inputs[0],f),(n.inputs[6],a),(n.inputs[7],b)):
            if isinstance(x,tuple):s.default_value=(*x,1)
            elif isinstance(x,(int,float)):s.default_value=x
            else:L(x,s)
        return n.outputs[2]
    gx=ma('MULTIPLY',ma('MULTIPLY',quina.outputs[0],mr(nz(95),.42,.60)),q)                    # quina gasta de modo irregular
    sc=N('ShaderNodeVectorMath');sc.operation='MULTIPLY';L(tc.outputs['Position'],sc.inputs[0]);sc.inputs[1].default_value=(900,45,900);rs=N('ShaderNodeTexNoise');rs.inputs['Scale'].default_value=1;rs.inputs['Detail'].default_value=2;L(sc.outputs[0],rs.inputs['Vector'])
    risco=ma('MULTIPLY',ma('MULTIPLY',mr(rs.outputs[0],.70,.74),mr(nz(28),.5,.62)),q*.55)
    f=ma('MAXIMUM',gx,risco);base=mx(mr(nz(60,6),.3,.7),tuple(c*.72 for c in cor),tuple(c*1.25 for c in cor))
    if m.name.startswith('walnut'):
        sv=N('ShaderNodeVectorMath');sv.operation='MULTIPLY';L(tc.outputs['Position'],sv.inputs[0]);sv.inputs[1].default_value=(170,14,170);vn=N('ShaderNodeTexNoise');vn.inputs['Scale'].default_value=1;vn.inputs['Detail'].default_value=5;vn.inputs['Distortion'].default_value=1.2;L(sv.outputs[0],vn.inputs['Vector']);base=mx(mr(vn.outputs[0],.35,.65),(.045,.017,.007),(.19,.085,.036))
    ao=N('ShaderNodeAmbientOcclusion');ao.samples=8;ao.inputs['Distance'].default_value=.012;po=ma('MULTIPLY',mr(ao.outputs['AO'],.75,.25),mr(nz(45),.35,.6))
    corf=mx(ma('MULTIPLY',po,.55),mx(f,base,gas),(.085,.070,.052));cav=mx(mr(ao.outputs['AO'],.1,.9),(.35,.35,.35),(1,1,1));mu=N('ShaderNodeMix');mu.data_type='RGBA';mu.blend_type='MULTIPLY';mu.inputs[0].default_value=1;L(corf,mu.inputs[6]);L(cav,mu.inputs[7])
    rug=ma('ADD',ma('ADD',rg-.09,mr(nz(38,5),.3,.7,0,.2)),ma('SUBTRACT',ma('MULTIPLY',po,.3),ma('MULTIPLY',f,.14)));met=ma('MAXIMUM',ma('MULTIPLY',mt,ma('SUBTRACT',1,ma('MULTIPLY',po,.8))),ma('MULTIPLY',f,mt))
    cr=N('ShaderNodeCombineColor');L(ao.outputs['AO'],cr.inputs[0]);L(rug,cr.inputs[1]);L(met,cr.inputs[2])
    bp=N('ShaderNodeBump');bp.inputs['Strength'].default_value=.35;bp.inputs['Distance'].default_value=.0003;L(bv.outputs[0],bp.inputs['Normal']);gr=nz(1500 if 'poly' in m.name or 'rub' in m.name else 700,2);L(gr,bp.inputs['Height'])
    bs=N('ShaderNodeBsdfDiffuse');L(bp.outputs[0],bs.inputs['Normal']);e1=N('ShaderNodeEmission');L(mu.outputs[2],e1.inputs[0]);e2=N('ShaderNodeEmission');L(cr.outputs[0],e2.inputs[0]);o_=N('ShaderNodeOutputMaterial');alv.append((t,bs,e1,e2,o_))
def liga(i):
    for a in alv:a[0].links.new(a[i].outputs[0],a[4].inputs[0])
# retopologia: junta vertices, dissolve faces planas, dizima com peso por peca
baixos=[]
for g,os_ in G.items():
    ds=[]
    for o in os_:
        d=o.copy();d.data=o.data.copy();bpy.context.collection.objects.link(d);ds.append(d)
    bpy.ops.object.select_all(action='DESELECT')
    for d in ds:d.select_set(True)
    bpy.context.view_layer.objects.active=ds[0]
    if len(ds)>1:bpy.ops.object.join()
    d=bpy.context.view_layer.objects.active;d.name='L_'+g;d.data.materials.clear()
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.00012);bpy.ops.mesh.dissolve_limited(angle_limit=.045);bpy.ops.mesh.quads_convert_to_tris();bpy.ops.object.mode_set(mode='OBJECT');baixos.append(d)
tot=sum(len(d.data.polygons) for d in baixos);razao=min(1,ALVO/tot)
for d in baixos:
    n=len(d.data.polygons);r=1 if n<250 else max(razao,250/n)
    if r<1:
        bpy.context.view_layer.objects.active=d;m=d.modifiers.new('d','DECIMATE');m.ratio=r;m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
    a=d.data.attributes.new('pc','INT','FACE');a.data.foreach_set('value',[baixos.index(d)]*len(d.data.polygons))
bpy.ops.object.select_all(action='DESELECT')
for d in baixos:d.select_set(True)
nm=[d.name[2:] for d in baixos];bpy.context.view_layer.objects.active=baixos[0]
if len(baixos)>1:bpy.ops.object.join()
lo=bpy.context.view_layer.objects.active;me=lo.data
while me.uv_layers:me.uv_layers.remove(me.uv_layers[0])
me.uv_layers.new(name='UVMap');me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.use_auto_smooth=True;me.auto_smooth_angle=.72
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=.80,island_margin=.0025);bpy.ops.object.mode_set(mode='OBJECT')
me.materials.append(material('arma'));print('TRI',nome,antes,'->',len(me.polygons),round(time.time()-T0),'s')
c=imagem('c',R,True);n=imagem('n',R);r=imagem('r',R);H=malhas
liga(2);assar(lo,H,c,'EMIT',.0015,8);liga(3);assar(lo,H,r,'EMIT',.0015,8);liga(1);assar(lo,H,n,'NORMAL',.0015,10)
import os;os.makedirs('armas',exist_ok=True)
for i,k,q in((c,'c',86),(n,'n',84),(r,'r',80)):
    z=768 if k=='r' else 1536;i.scale(z,z)
    i.filepath_raw=f'armas/{nome}-{k}.jpg';i.file_format='JPEG';bpy.context.scene.render.image_settings.quality=q;i.save(quality=q)
# material final
m=me.materials[0];t=m.node_tree;b=t.nodes['Principled BSDF'];t.nodes.remove(t.nodes['alvo']);im=[bpy.data.images.load(os.path.abspath(f'armas/{nome}-{k}.jpg')) for k in'cnr'];x=[]
for k,i in zip('cnr',im):
    i.colorspace_settings.name='sRGB' if k=='c' else 'Non-Color';y=t.nodes.new('ShaderNodeTexImage');y.image=i;x.append(y)
t.links.new(x[0].outputs[0],b.inputs['Base Color']);nn=t.nodes.new('ShaderNodeNormalMap');t.links.new(x[1].outputs[0],nn.inputs['Color']);t.links.new(nn.outputs[0],b.inputs['Normal']);s=t.nodes.new('ShaderNodeSeparateColor');t.links.new(x[2].outputs[0],s.inputs[0]);t.links.new(s.outputs[1],b.inputs['Roughness']);t.links.new(s.outputs[2],b.inputs['Metallic'])
for o in malhas:o.hide_render=True
# separa as pecas moveis de volta, com a origem original
pc=np.empty(len(me.polygons),int);me.attributes['pc'].data.foreach_get('value',pc);sel=[]
for k,g in enumerate(nm):
    d=lo.copy();d.data=me.copy();d.name=g if g!='corpo' else 'corpo';bpy.context.collection.objects.link(d);bpy.context.view_layer.objects.active=d;bpy.ops.object.select_all(action='DESELECT');d.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_mode(type='FACE');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT');d.data.polygons.foreach_set('select',pc!=k);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.delete(type='FACE');bpy.ops.object.mode_set(mode='OBJECT')
    if g in org:
        from mathutils import Matrix
        d.data.transform(Matrix.Translation(-org[g]));d.location=org[g]
    sel.append(d)
for o in bpy.data.objects:
    if o not in sel and o.name in PECAS:o.name='x_'+o.name
for d,g in zip(sel,nm):d.name=g
lo.hide_render=True;bpy.ops.object.select_all(action='DESELECT')
for d in sel:d.select_set(True)
bpy.ops.export_scene.gltf(filepath=f'armas/{nome}.glb',use_selection=True,export_image_format='WEBP',export_image_quality=82,export_animations=False,export_extras=False)
print('PRONTO',nome,os.path.getsize(f'armas/{nome}.glb')//1024,'KB',round(time.time()-T0),'s')
if len(sys.argv)>0:
    w=max(lo.dimensions[1]*1.12,lo.dimensions[2]*1.7);q=lo.dimensions;ce=(0,0,q[2]/2);luz((w*1.45,-w*.45,q[2]/2+w*.3),ce,50,(800,500),f'armas/{nome}.png',20)
