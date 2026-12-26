"""Fotos de conferencia do Do-yun a partir do .blend salvo por doyun.py. uso: python blender/doyun_foto.py <pasta TMP_DY> [amostras]"""
import bpy, sys, math; from mathutils import Vector
T = sys.argv[1]; spp = int(sys.argv[2]) if len(sys.argv) > 2 else 24; bpy.ops.wm.open_mainfile(filepath=T+'/doyun.blend'); sc = bpy.context.scene
def tex(m, nome, entrada, cor=False, alfa=False, nrm=False, orm=False):
    m = bpy.data.materials[m]; nt = m.node_tree; b = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{T}/{nome}.png'); t.image.colorspace_settings.name = 'sRGB' if cor else 'Non-Color'
    if nrm: n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    elif orm: s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t.outputs[0], s.inputs[0]); nt.links.new(s.outputs[1], b.inputs['Roughness'])
    else: nt.links.new(t.outputs[0], b.inputs['Base Color'])
    if alfa: nt.links.new(t.outputs[1], b.inputs['Alpha'])
for m in ('pele', 'roupa'): tex(m, 'dy_'+m, 0, True); tex(m, f'dy_{m}_n', 0, nrm=True); tex(m, f'dy_{m}_orm', 0, orm=True)
tex('cabelo', 'dy_cabelo', 0, True, True); tex('cabelo', 'dy_cabelo_n', 0, nrm=True); tex('olho', 'dy_olho', 0, True)
b = bpy.data.materials['pele'].node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value = .25; b.inputs['Subsurface Radius'].default_value = (.008, .003, .0015); b.inputs['Subsurface Scale'].default_value = 1
w = sc.world; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.75, .85, 1, 1); bg.inputs[1].default_value = .30
for loc, e, s, c in (((-1.2, -1.6, 2.6), 45, 1.2, (1, .95, .88)), ((1.6, .6, 2.2), 40, .7, (.6, .75, 1)), ((.8, -2, 1.2), 10, 1, (1, .9, .8))):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; l.color = c; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.5))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
sc.render.threads_mode = 'FIXED'; sc.render.threads = 1 if len(sys.argv) > 3 else 4
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; sc.cycles.samples = spp; sc.render.resolution_x = 560; sc.render.resolution_y = 640; sc.view_settings.view_transform = 'AgX'
h = 1.64
for n, loc, al, le in (('rosto', (.06, -1.05, h+.02), (0, 0, h-.03), 90), ('tres', (.75, -.78, h), (0, 0, h-.03), 90), ('corpo', (.9, -4.2, 1.2), (0, 0, .92), 62), ('costas', (-.5, 3.0, 1.4), (0, 0, 1.15), 62)):
    if len(sys.argv) > 3 and n not in sys.argv[3]: continue
    cam.location = loc; cam.rotation_euler = (Vector(al)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = le; sc.render.filepath = f'{T}/f_{n}.png'; bpy.ops.render.render(write_still=True)
