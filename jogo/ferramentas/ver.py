import bpy,math,sys
from mathutils import Vector
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
def luz(cam,alvo,lente=60,res=(700,700),out='x.png',amostras=24):
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.6,.66,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    l=bpy.data.lights.new('s','SUN'); l.energy=3.2; o=bpy.data.objects.new('s',l); o.rotation_euler=(.8,.25,.6); s.collection.objects.link(o)
    c=bpy.data.cameras.new('c'); c.lens=lente; c.clip_start=.01; k=bpy.data.objects.new('c',c); k.location=cam; k.rotation_euler=(Vector(alvo)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(k); s.camera=k
    s.render.engine='CYCLES'; s.cycles.samples=amostras; s.cycles.use_denoising=False; s.render.resolution_x,s.render.resolution_y=res; s.view_settings.view_transform='Filmic'; s.render.filepath=out; bpy.ops.render.render(write_still=True)
