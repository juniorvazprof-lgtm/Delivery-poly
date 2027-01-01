# blender -b arquivo.blend -P foto.py -- saida.png vista [argila|arame|cor] larg alt [amostras tamanho]   tamanho: 1 = fuzil de 1 m, .24 = pistola
import bpy,sys,math;from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:];out,v,modo=A[:3];W,H=int(A[3]),int(A[4]);Q=float(A[6]) if len(A)>6 else 1;s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=int(A[5]) if len(A)>5 else 24;s.cycles.use_denoising=False;s.render.resolution_x,s.render.resolution_y=W,H;s.view_settings.view_transform='Standard';s.cycles.max_bounces=3
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.66,.72,1);w.node_tree.nodes['Background'].inputs[1].default_value=.32
def luz(p,e,t):
    l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=t;o=bpy.data.objects.new('l',l);o.location=p;o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(o)
V={'dir':(-1,0,0),'esq':(1,0,0),'tras':(-.34,.86,.42),'perto':(-.8,.45,.4),'pertoe':(.8,.35,.4),'cima':(0,.02,1)}[v];k=1 if V[0]>0 else -1
luz((k*1.1,.5,1.2),15,.5);luz((k*.8,-1.4,.5),7,.4);luz((-k*1,.6,.8),5,.5)
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);s.collection.objects.link(o);s.camera=o;d=Vector(V).normalized();alvo=Vector((0,0,-.025)) if v in('dir','esq','tras') else Vector((0,.06,-.03));alvo=alvo if Q>.5 else Vector((0,0,-.045))
o.location=alvo+d*(3 if v!='tras' else 1.5);o.rotation_euler=d.to_track_quat('Z','Y').to_euler();c.type='ORTHO' if v in('dir','esq','cima') else 'PERSP';c.ortho_scale=1.05;c.lens=36/2/math.tan(math.radians(11 if v!='tras' else 16))*(2.9 if 'perto' in v else 1)
if 'perto' in v:c.lens/=1.35
if modo!='cor':
    m=bpy.data.materials.new('arg');m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.5,.5,.5,1);b.inputs['Roughness'].default_value=.6
    if modo=='arame':
        wf=n.nodes.new('ShaderNodeWireframe');wf.use_pixel_size=True;wf.inputs[0].default_value=.9;mx=n.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=(.55,.57,.6,1);mx.inputs[7].default_value=(.02,.05,.12,1);n.links.new(wf.outputs[0],mx.inputs[0]);n.links.new(mx.outputs[2],b.inputs['Base Color'])
    s.view_layers[0].material_override=m
c.ortho_scale*=Q;c.lens/=Q;s.render.filepath=out;bpy.ops.render.render(write_still=True)
