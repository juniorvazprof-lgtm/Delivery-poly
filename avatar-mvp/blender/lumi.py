"""Gera a personagem Lumi (robô mascote) no Blender, em modo headless.

Uso:  blender -b -P lumi.py -- <pasta_saida>
Saída: lumi.blend, lumi.glb (com shape keys mouth_open e blink) e lumi.png (render).
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.getcwd()
os.makedirs(out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

# ---------- Materiais ----------
def mat(name, color, rough=0.4, metal=0.0, emit=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if "Coat Weight" in b.inputs:
        b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m

def srgb(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

M_SHELL = mat("Casco", srgb("#eefaf7"), 0.28, coat=0.6)
M_VISOR = mat("Visor", srgb("#0b2f31"), 0.08, coat=1.0)
M_GLOW = mat("Brilho", srgb("#5ff2df"), 0.3, emit=srgb("#5ff2df"), strength=6)
M_TEAL = mat("Teal", srgb("#19b3a6"), 0.35, coat=0.3)
M_CORAL = mat("Coral", srgb("#ff6b4a"), 0.35, emit=srgb("#ff6b4a"), strength=0.6)
M_CHEEK = mat("Bochecha", srgb("#ff8a70"), 0.5, emit=srgb("#ff6b4a"), strength=1.2)
M_METAL = mat("Metal", srgb("#c9d6d6"), 0.25, metal=1.0)
M_FLOOR = mat("Chao", srgb("#0f5d5e"), 0.6)

# ---------- Utilitários ----------
def smooth(o, sub=2, bevel=None):
    if bevel:
        bv = o.modifiers.new("Bevel", "BEVEL"); bv.width = bevel; bv.segments = 4
    s = o.modifiers.new("Sub", "SUBSURF"); s.levels = sub; s.render_levels = sub
    for p in o.data.polygons: p.use_smooth = True
    return o

def put(o, m, parent=None):
    o.data.materials.append(m)
    if parent: o.parent = parent
    return o

def cube(name, loc, scale, m, parent=None, sub=2, bevel=0.25):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    return put(smooth(o, sub, bevel), m, parent)

def sphere(name, loc, r, m, scale=(1, 1, 1), parent=None, seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.object; o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    for p in o.data.polygons: p.use_smooth = True
    return put(o, m, parent)

def cyl(name, loc, r, depth, m, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=48)
    o = bpy.context.object; o.name = name
    for p in o.data.polygons: p.use_smooth = True
    o.data.shade_smooth() if hasattr(o.data, "shade_smooth") else None
    return put(smooth(o, 1, 0.02), m, parent)

# ---------- Personagem ----------
bpy.ops.object.empty_add(location=(0, 0, 0)); root = bpy.context.object; root.name = "Lumi"

# Cabeça: cubo bem arredondado
head = cube("Cabeca", (0, 0, 2.35), (1.05, 0.85, 0.85), M_SHELL, root, sub=3, bevel=0.55)
# Visor escuro na frente
visor = cube("Visor", (0, -0.62, 2.38), (0.82, 0.3, 0.6), M_VISOR, root, sub=3, bevel=0.4)

# Olhos (com shape key de piscar)
def eye(x):
    e = sphere(f"Olho_{'E' if x < 0 else 'D'}", (x, -0.93, 2.5), 0.16, M_GLOW, (1, 0.35, 1.15), root)
    sk = e.shape_key_add(name="Basis")
    blink = e.shape_key_add(name="blink", from_mix=False)
    for v in blink.data:
        v.co.z = 2.5 + (v.co.z - 2.5) * 0.08
    return e
eye(-0.33); eye(0.33)

# Brilho nos olhos
for x in (-0.27, 0.39):
    sphere("Reflexo", (x, -0.99, 2.57), 0.04, mat("Branco", (1, 1, 1), emit=(1, 1, 1), strength=8), parent=root, seg=16)

# Boca: elipse achatada com shape key mouth_open
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.2, location=(0, -0.93, 2.1), segments=40, ring_count=20)
mouth = bpy.context.object; mouth.name = "Boca"; mouth.scale = (1, 0.3, 0.13)
bpy.ops.object.transform_apply(scale=True)
for p in mouth.data.polygons: p.use_smooth = True
put(mouth, M_GLOW, root)
mouth.shape_key_add(name="Basis")
mo = mouth.shape_key_add(name="mouth_open", from_mix=False)
for v in mo.data:
    dz = v.co.z - 2.1
    v.co.z = 2.1 + dz * 5.0 - (0.04 if dz < 0 else 0)
    v.co.x *= 0.85
# Boca em "O" (vogais o/u): estreita e redonda
mso = mouth.shape_key_add(name="mouth_o", from_mix=False)
for v in mso.data:
    v.co.x *= 0.5
    v.co.z = 2.1 + (v.co.z - 2.1) * 4.0
# Sorriso: cantos sobem, centro desce levemente
msm = mouth.shape_key_add(name="smile", from_mix=False)
for v in msm.data:
    x = v.co.x / 0.2
    v.co.z += 0.07 * x * x - 0.02
    v.co.x *= 1.15

# Nomes legíveis no GLB (mesh = objeto)
for o in bpy.data.objects:
    if o.type == "MESH": o.data.name = o.name

# Bochechas
for x in (-0.6, 0.6):
    sphere("Bochecha", (x, -0.93, 2.15), 0.1, M_CHEEK, (1, 0.3, 0.7), root, seg=24)

# Orelhas / fones laterais
for s in (-1, 1):
    cyl("Orelha", (s * 1.08, 0, 2.35), 0.3, 0.22, M_TEAL, (0, math.pi / 2, 0), root)
    cyl("OrelhaAnel", (s * 1.2, 0, 2.35), 0.17, 0.08, M_CORAL, (0, math.pi / 2, 0), root)

# Antena
cyl("Antena", (0, 0, 3.45), 0.035, 0.45, M_METAL, parent=root)
sphere("AntenaBola", (0, 0, 3.72), 0.13, M_CORAL, parent=root, seg=32)

# Pescoço
cyl("Pescoco", (0, 0, 1.4), 0.25, 0.25, M_METAL, parent=root)

# Corpo: cápsula arredondada levemente afunilada
body = cube("Corpo", (0, 0, 0.85), (0.72, 0.55, 0.62), M_TEAL, root, sub=3, bevel=0.45)
bm = bmesh.new(); bm.from_mesh(body.data)
for v in bm.verts:
    if v.co.z < 0.85: v.co.x *= 0.85; v.co.y *= 0.9
bm.to_mesh(body.data); bm.free()
# Painel e botão no peito
cube("Painel", (0, -0.5, 0.95), (0.38, 0.1, 0.26), M_SHELL, root, sub=2, bevel=0.08)
sphere("Coracao", (0, -0.6, 0.95), 0.1, M_CORAL, (1, 0.5, 1), root, seg=32)

# Braços
for s in (-1, 1):
    sphere("Ombro", (s * 0.66, 0, 1.12), 0.18, M_SHELL, parent=root, seg=32)
    a = cube("Braco", (s * 0.8, 0, 0.88), (0.16, 0.16, 0.42), M_SHELL, root, sub=2, bevel=0.15)
    a.rotation_euler = (0, s * 0.12, 0)
    sphere("Mao", (s * 0.88, 0, 0.42), 0.17, M_TEAL, parent=root, seg=32)

# Base/pés
for s in (-1, 1):
    cube("Pe", (s * 0.35, -0.05, 0.12), (0.24, 0.32, 0.12), M_SHELL, root, sub=2, bevel=0.1)

# ---------- Cena: chão, luzes, câmera ----------
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
floor = bpy.context.object; floor.name = "Chao"; floor.data.materials.append(M_FLOOR)

w = bpy.data.worlds.new("Mundo"); scn.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb("#0a3f40"), 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 0.6

def light(name, loc, energy, size, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    l = bpy.context.object; l.name = name
    l.data.energy = energy; l.data.size = size; l.data.color = color
    d = Vector((0, 0, 1.8)) - l.location
    l.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
light("Key", (-3, -4, 5), 900, 3)
light("Fill", (4, -3, 2.5), 300, 4, srgb("#bff3ec"))
light("Rim", (1.5, 4, 4.5), 700, 2, srgb("#ff9a80"))

bpy.ops.object.camera_add(location=(2.4, -7.6, 2.9))
cam = bpy.context.object; scn.camera = cam
cam.data.lens = 55
cam.rotation_euler = (Vector((0, 0, 1.85)) - cam.location).to_track_quat("-Z", "Y").to_euler()

# ---------- Render ----------
scn.render.engine = "CYCLES"
scn.cycles.device = "CPU"
scn.cycles.samples = 256
scn.cycles.use_denoising = False
scn.render.resolution_x = 1080
scn.render.resolution_y = 1350
scn.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scn.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
scn.view_settings.look = "None"
scn.render.filepath = os.path.join(out, "lumi.png")

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, "lumi.blend"))

# Exporta só a personagem (sem chão, luz e câmera) em GLB
bpy.ops.object.select_all(action="DESELECT")
for o in root.children_recursive: o.select_set(True)
root.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(out, "lumi.glb"), use_selection=True,
                          export_apply=True, export_morph=True, export_format="GLB")

bpy.ops.render.render(write_still=True)
print("OK ->", out)
