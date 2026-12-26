"""Recortes das plantas do simulador de drone, a partir de modelos do Poly Haven (CC0).
   uso: python blender/drone_plantas.py <cache> <planta> <vista>   (grava <cache>/pl_<planta>_<vista>.png)"""
import bpy, sys, math, os
from mathutils import Vector
C, nome, vista = sys.argv[1:4]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{C}/{nome}/{nome}.gltf')
O = [o for o in bpy.data.objects if o.type == 'MESH']
print('MALHAS', [(o.name, len(o.data.polygons), [round(v, 2) for v in o.dimensions], [m.name for m in o.data.materials]) for o in O][:12])
if nome not in ('tree_small_02', 'shrub_04'):   # varias plantas lado a lado no mesmo arquivo: fica a maior
    k = max(O, key=lambda o: o.dimensions.z if 'grass' not in nome else len(o.data.polygons)); [bpy.data.objects.remove(o) for o in O if o != k]; O = [k]
bpy.context.view_layer.update(); P = [o.matrix_world @ Vector(c) for o in O for c in o.bound_box]; a = Vector([min(p[i] for p in P) for i in range(3)]); b = Vector([max(p[i] for p in P) for i in range(3)]); m = (a+b)/2; d = b-a
print('CAIXA', nome, [round(v, 3) for v in d])
s = bpy.context.scene; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'
lado = max(d.x, d.y, d.z)*1.02; cam.data.ortho_scale = lado
if vista == 'topo': cam.location = m+Vector((0, 0, 50)); cam.data.clip_end = 200
else: cam.location = Vector((m.x, m.y-50, a.z+lado/2)); cam.rotation_euler = (math.pi/2, 0, 0); cam.data.clip_end = 200
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
sol = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sol.data.energy = 1.6; sol.data.angle = .5; sol.rotation_euler = (.75, .35, 0); s.collection.objects.link(sol)
r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False; s.cycles.transparent_max_bounces = 24; r.film_transparent = True; r.resolution_x = r.resolution_y = 512 if 'grass' in nome or 'shrub' in nome else 1024; r.resolution_percentage = 100
s.view_settings.view_transform = 'Standard'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = f'{C}/pl_{nome}_{vista}.png'; bpy.ops.render.render(write_still=True)
