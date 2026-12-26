"""Ferramentas de modelagem e de luz gravada usadas por terraco.py (mesmas funcoes de loja.py). Eixos: Z para cima, metros."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix
mat = None   # definido por quem importa: mat(nome) -> material
class Grupo:
    def __init__(s, nome): s.nome = nome; s.v = []; s.f = []; s.uv = []; s.m = []; s.mats = []; s.T = Matrix()
    def add(s, v, f, uv, m):
        b = len(s.v); s.v += [tuple(s.T @ Vector(p)) for p in v]; mi = s.mats.index(m) if m in s.mats else (s.mats.append(m) or len(s.mats)-1)
        for fc, u in zip(f, uv): s.f.append([b+i for i in fc]); s.uv.append(u); s.m.append(mi)
    def objeto(s):
        me = bpy.data.meshes.new(s.nome); me.from_pydata(s.v, [], s.f)
        for m in s.mats: me.materials.append(globals()['mat'](m))
        me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', [True]*len(s.f))
        l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', [c for u in s.uv for p in u for c in p])
        me.set_sharp_from_angle(angle=math.radians(50)); me.update()
        o = bpy.data.objects.new(s.nome, me); bpy.context.scene.collection.objects.link(o); return o
BOX_CACHE = {}
def caixa(g, m, c, t, bev=.004, face=None, esc=1.0, uvtudo=None):
    """caixa chanfrada; uv em metros (textura repetida) ou retangulo de atlas em uma face"""
    c, t = Vector(c), Vector(t); bev = min(bev, min(t)*.45); k = (*[round(a, 4) for a in t], bev)
    if k not in BOX_CACHE:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector(a*b for a, b in zip(v.co, t))
        if bev > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES')
        bm.normal_update(); bm.verts.index_update(); BOX_CACHE[k] = ([v.co.copy() for v in bm.verts], [([v.index for v in f.verts], f.normal.copy()) for f in bm.faces]); bm.free()
    vs, fs = BOX_CACHE[k]; uv = []
    for idx, n in fs:
        a = max(range(3), key=lambda i: abs(n[i])); us = []
        for i in idx:
            p = vs[i]
            if uvtudo: us.append(((uvtudo[0]+uvtudo[2])/2, (uvtudo[1]+uvtudo[3])/2))
            else:
                q = p+c; us.append(((q.y, q.z), (q.x, q.z), (q.x, q.y))[a] if esc == 1 else tuple(x*esc for x in ((q.y, q.z), (q.x, q.z), (q.x, q.y))[a]))
        uv.append(us)
    g.add([v+c for v in vs], [f for f, _ in fs], uv, m)
def plano(g, m, o, u, v, r=None, div=1):
    """retangulo: origem o, lados u e v; r = retangulo do atlas (senao uv em metros)"""
    o, u, v = Vector(o), Vector(u), Vector(v); V, F, U = [], [], []; n = div+1
    for i in range(n):
        for j in range(n): V.append(o+u*(i/div)+v*(j/div))
    def q(i, j):
        if r: return (r[0]+(r[2]-r[0])*i/div, r[1]+(r[3]-r[1])*j/div)
        return (u.length*i/div, v.length*j/div)
    for i in range(div):
        for j in range(div): F.append((i*n+j, (i+1)*n+j, (i+1)*n+j+1, i*n+j+1)); U.append((q(i, j), q(i+1, j), q(i+1, j+1), q(i, j+1)))
    g.add(V, F, U, m)
def torno(g, m, perfil, seg, c=(0, 0, 0), r=None, disco=False, giro=0.):
    """revolucao em Z. r = atlas: envolve (u ao redor, v ao longo); disco = projecao de topo"""
    V, F, U = [], [], []; n = len(perfil); c = Vector(c); z0, z1 = perfil[0][1], perfil[-1][1]; rm = max(p[0] for p in perfil)
    for a, z in perfil:
        for s in range(seg): g_ = giro+2*math.pi*s/seg; V.append(c+Vector((a*math.cos(g_), a*math.sin(g_), z)))
    def q(i, s):
        a, z = perfil[i]
        if not r: return (s/seg*2*math.pi*rm, z)
        if disco: g_ = giro+2*math.pi*s/seg; return ((r[0]+r[2])/2+(r[2]-r[0])*.49*a/rm*math.cos(g_), (r[1]+r[3])/2+(r[3]-r[1])*.49*a/rm*math.sin(g_))
        t = 0 if z1 == z0 else (z-z0)/(z1-z0); return (r[0]+(r[2]-r[0])*s/seg, r[1]+(r[3]-r[1])*t)
    for i in range(n-1):
        for s in range(seg):
            t = (s+1) % seg
            if perfil[i][0] < 1e-6: F.append((i*n*0+i*seg+s, (i+1)*seg+t, (i+1)*seg+s)[::-1]); U.append((q(i, s), q(i+1, s+1), q(i+1, s))[::-1]); continue
            if perfil[i+1][0] < 1e-6: F.append((i*seg+s, i*seg+t, (i+1)*seg+s)); U.append((q(i, s), q(i, s+1), q(i+1, s))); continue
            F.append((i*seg+s, i*seg+t, (i+1)*seg+t, (i+1)*seg+s)); U.append((q(i, s), q(i, s+1), q(i+1, s+1), q(i+1, s)))
    g.add(V, F, U, m)
def cano(g, m, a, b, r, seg=10):
    a, b = Vector(a), Vector(b); T = g.T; g.T = T @ Matrix.Translation(a) @ (b-a).to_track_quat('Z', 'Y').to_matrix().to_4x4(); L = (b-a).length
    torno(g, m, [(0, 0), (r, 0), (r, L), (0, L)], seg); g.T = T

def limpar(img, tam):   # reducao de ruido OIDN pelo compositor
    s = bpy.data.scenes.new('dn'); s.use_nodes = True; nt = s.node_tree; nt.nodes.clear(); s.render.resolution_x = s.render.resolution_y = tam; s.render.resolution_percentage = 100
    a = nt.nodes.new('CompositorNodeImage'); a.image = img; d = nt.nodes.new('CompositorNodeDenoise'); d.prefilter = 'NONE'; o = nt.nodes.new('CompositorNodeComposite'); nt.links.new(a.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
    cd = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cd); s.camera = cd; s.render.engine = 'BLENDER_WORKBENCH'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'
    s.render.filepath = f'/tmp/dn_{os.getpid()}.exr'; bpy.ops.render.render(write_still=True, scene='dn'); im = bpy.data.images.load(s.render.filepath); im.colorspace_settings.name = 'Non-Color'
    b = np.empty(tam*tam*4, 'f'); im.pixels.foreach_get(b); bpy.data.scenes.remove(s); os.remove(f'/tmp/dn_{os.getpid()}.exr'); return b.reshape(tam, tam, 4)[::-1, :, :3]
