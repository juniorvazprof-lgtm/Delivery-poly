"""Otimiza um .glb gerado por IA para rodar no celular.

Uso (sem abrir a interface do Blender):
  blender -b -P ia/otimizar_glb.py -- entrada.glb saida.glb [altura=0.9] [max_faces=4000]

Faz: importa, junta as malhas, reduz polígonos (Decimate), apoia os pés em y=0,
centraliza em X/Z, ajusta a altura em unidades do jogo (1 tile = 1) e exporta .glb.
Texturas são reduzidas para no máximo 1024 px.
"""
import sys
import bpy

args = sys.argv[sys.argv.index("--") + 1:]
entrada, saida = args[0], args[1]
altura = float(args[2]) if len(args) > 2 else 0.9
max_faces = int(args[3]) if len(args) > 3 else 4000

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=entrada)

malhas = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not malhas:
    sys.exit("Nenhuma malha no arquivo.")

# aplica transformações e junta tudo num objeto só
bpy.ops.object.select_all(action="DESELECT")
for o in malhas:
    o.select_set(True)
bpy.context.view_layer.objects.active = malhas[0]
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(malhas) > 1:
    bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
for o in [o for o in bpy.context.scene.objects if o.type != "MESH"]:
    bpy.data.objects.remove(o)

faces = len(obj.data.polygons)
if faces > max_faces:
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.ratio = max_faces / faces
    bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()

# Blender é Z-up; o exportador glTF converte para Y-up.
xs = [(obj.matrix_world @ v.co) for v in obj.data.vertices]
minz, maxz = min(v.z for v in xs), max(v.z for v in xs)
cx = (min(v.x for v in xs) + max(v.x for v in xs)) / 2
cy = (min(v.y for v in xs) + max(v.y for v in xs)) / 2
escala = altura / (maxz - minz)
for v in obj.data.vertices:
    v.co.x = (v.co.x - cx) * escala
    v.co.y = (v.co.y - cy) * escala
    v.co.z = (v.co.z - minz) * escala

for img in bpy.data.images:
    w, h = img.size
    if max(w, h) > 1024:
        f = 1024 / max(w, h)
        img.scale(int(w * f), int(h * f))

bpy.ops.export_scene.gltf(filepath=saida, export_format="GLB", use_selection=False)
print(f"OK: {saida}  faces {faces} -> {len(obj.data.polygons)}  altura {altura}")
