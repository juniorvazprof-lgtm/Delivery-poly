import bpy, sys, os, math; sys.path.insert(0, os.path.dirname(__file__)); import drone
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
root, hub, M, p = drone.build(); hub.rotation_euler.x = 1.1
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 24; s.cycles.use_denoising = True
s.render.resolution_x, s.render.resolution_y = 960, 540; s.view_settings.view_transform = 'AgX'
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (.16, .19, .21, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
for loc, e, sz in (((3,-3,4), 260, 2), ((-3,3,2), 180, 2), ((0,0,-4), 60, 4)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = sz; o = bpy.data.objects.new('a', l); o.location = loc
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
c = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(cam); s.camera = cam; c.lens = 70
v = {'34frente': (4.6,-3.6,2.0), '34tras': (-4.6,-3.4,2.2), 'topo': (.001,0,6.4), 'baixo': (3,2.6,-4.0)}
for k in (sys.argv[1:] or v):
    cam.location = v[k]; cam.rotation_euler = (-Vector(v[k])).to_track_quat('-Z', 'Y').to_euler()
    s.render.filepath = os.path.join(os.environ['OUT'], k+'.png'); bpy.ops.render.render(write_still=True)
