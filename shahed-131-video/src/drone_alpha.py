"""Drone com fundo transparente, girando de 3/4 para a vista de topo. python drone_alpha.py <saida> <n>"""
import bpy, sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import drone
from mathutils import Vector, Matrix
out, n = sys.argv[1], int(sys.argv[2]); bpy.ops.wm.read_factory_settings(use_empty=True); root, hub, M, _ = drone.build()
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 8; s.cycles.use_denoising = True; s.cycles.max_bounces = 3
s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 640; s.render.use_persistent_data = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .82, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
l = bpy.data.lights.new('a', 'SUN'); l.energy = 3.2; l.angle = .1; o = bpy.data.objects.new('a', l); o.rotation_euler = (math.radians(38), math.radians(-25), 0); bpy.context.collection.objects.link(o)
c = bpy.data.cameras.new('c'); c.lens = 85; cam = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(cam); s.camera = cam
for f in range(n):
    t = min(1, f/(n-9)); k = t*t*(3-2*t); el = math.radians(16+74*k*.9999); az = math.radians(-28-62*k); r = 7.6
    d = Vector((math.cos(el)*math.cos(az), math.cos(el)*math.sin(az), math.sin(el))); cam.location = d*r
    z = d; up = Vector((0, 0, 1)) if k < .97 else Vector((-math.cos(az), -math.sin(az), 0)); x = up.cross(z).normalized(); y = z.cross(x)
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); hub.rotation_euler.x = f*1.13
    s.render.filepath = f'{out}/{f:04d}.png'; bpy.ops.render.render(write_still=True)
