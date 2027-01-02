# Gera todos os modelos do jogo em assets/models.glb
#   blender -b --factory-startup -P art/build_models.py
# Frente dos modelos: -Y no Blender = +Z no jogo. Alfa da cor do vértice = 0 marca superfície luminosa.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAT = bpy.data.materials.new('pintura')

def lin(h):
    h = h.lstrip('#'); o = []
    for i in (0, 2, 4):
        c = int(h[i:i+2], 16)/255
        o.append(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4)
    return o

class Part:
    def __init__(s, name, at=(0, 0, 0), parent=None):
        s.name, s.at, s.parent = name, Vector(at), parent
        s.bm = bmesh.new(); s.col = s.bm.faces.layers.float_color.new('c') if hasattr(s.bm.faces.layers, 'float_color') else None
        s.faces = []  # (pontos no espaço do modelo, cor, suave, alfa)
    def _add(s, bm, m, color, smooth, glow):
        bm.transform(m); bm.normal_update()
        c = lin(color)
        for f in bm.faces:
            s.faces.append(([v.co.copy() for v in f.verts], [v.normal.copy() for v in f.verts], f.normal.copy(), c, smooth, 0. if glow else 1.))
        bm.free(); return s
    def box(s, p, d, color, bevel=.03, rot=(0, 0, 0), top=1, topy=None, glow=False, smooth=False):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        ty = top if topy is None else topy
        for v in bm.verts:
            if v.co.z > 0: v.co.x *= top; v.co.y *= ty
            v.co = Vector((v.co.x*d[0], v.co.y*d[1], v.co.z*d[2]))
        b = min(bevel, min(d)*.3)
        if b > .004: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=1, affect='EDGES', profile=.5)
        return s._add(bm, Matrix.Translation(p) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4(), color, smooth, glow)
    def cyl(s, p, r1, r2, h, color, n=10, rot=(0, 0, 0), smooth=True, glow=False, caps=True):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, segments=n, radius1=r1, radius2=max(r2, .0001), depth=h)
        return s._add(bm, Matrix.Translation(p) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4(), color, smooth, glow)
    def sph(s, p, r, color, u=10, v=7, rot=(0, 0, 0), smooth=True, glow=False):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1)
        r = (r, r, r) if isinstance(r, (int, float)) else r
        return s._add(bm, Matrix.Translation(p) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*r, 1)), color, smooth, glow)
    def ico(s, p, r, color, sub=1, jit=0, smooth=False, glow=False):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        for v in bm.verts: v.co *= 1 + random.uniform(-jit, jit)
        r = (r, r, r) if isinstance(r, (int, float)) else r
        return s._add(bm, Matrix.Translation(p) @ Matrix.Diagonal((*r, 1)), color, smooth, glow)
    def tube(s, a, b, r1, r2, color, n=7, **k):
        a, b = Vector(a), Vector(b); d = b-a
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=max(r2, .0001), depth=d.length)
        return s._add(bm, Matrix.Translation((a+b)/2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), color, k.get('smooth', True), k.get('glow', False))
    def prism(s, pts, y0, y1, color, axis='y', glow=False):
        # polígono (x,z) extrudado em y (ou (y,z) extrudado em x)
        bm = bmesh.new(); mk = (lambda a, z, t: (a, t, z)) if axis == 'y' else (lambda a, z, t: (t, a, z))
        A = [bm.verts.new(mk(a, z, y0)) for a, z in pts]; B = [bm.verts.new(mk(a, z, y1)) for a, z in pts]
        bm.faces.new(A); bm.faces.new(B[::-1])
        for i in range(len(pts)): j = (i+1) % len(pts); bm.faces.new((A[j], A[i], B[i], B[j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return s._add(bm, Matrix(), color, False, glow)
    def quad(s, pts, color):
        bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in pts]); return s._add(bm, Matrix(), color, False, False)
    def split(s, size):
        # subdivide as faces grandes para receber desgaste pintado
        out = []
        for co, no, fn, c, sm, a in s.faces:
            tris = [(co[0], co[i], co[i+1]) for i in range(1, len(co)-1)]
            while tris:
                t = tris.pop(); e = [(t[i]-t[(i+1) % 3]).length for i in range(3)]; k = e.index(max(e))
                if e[k] > size:
                    m = (t[k]+t[(k+1) % 3])/2
                    tris += [(t[k], m, t[(k+2) % 3]), (m, t[(k+1) % 3], t[(k+2) % 3])]
                else: out.append((list(t), [fn]*3, fn, c, sm and False, a))
        s.faces = out; return s
    def wear(s, colors, scale, thr, only=None, zbias=0):
        o = lin(only) if only else None; cs = [lin(c) for c in colors]; out = []
        for co, no, fn, c, sm, a in s.faces:
            if (o is None or c == o) and a:
                m = sum(co, Vector())/len(co); n = noise.fractal(m*scale, 1, 2, 3) + zbias*max(0, 1-m.z)
                if n > thr: c = cs[0]
                elif n > thr-.07 and len(cs) > 1: c = cs[1]
            out.append((co, no, fn, c, sm, a))
        s.faces = out; return s

def finish(parts, ao=.62, dist=1.2, ground=True, rays=28):
    vs, fs = [], []
    for p in parts:
        for f in p.faces: i = len(vs); vs += f[0]; fs.append(tuple(range(i, i+len(f[0]))))
    if ground: i = len(vs); vs += [Vector(v) for v in ((-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0))]; fs.append((i, i+1, i+2, i+3))
    tree = BVHTree.FromPolygons(vs, fs)
    dirs = []
    for i in range(rays):
        z = 1-(i+.5)/rays; r = math.sqrt(1-z*z); t = i*2.39996; dirs.append(Vector((r*math.cos(t), r*math.sin(t), z)))
    obs = {}
    for p in parts:
        V, F, cols, sm, nor = [], [], [], [], []; cache = {}; index = {}
        for co, no, fn, c, smooth, a in p.faces:
            face = []; ctr = sum(co, Vector())/len(co)
            for v, n in zip(co, no):
                nn = n if smooth else fn
                key = (round(v.x, 3), round(v.y, 3), round(v.z, 3), round(nn.x, 1), round(nn.y, 1), round(nn.z, 1))
                if key not in cache:
                    q = nn.to_track_quat('Z', 'Y'); o = v.lerp(ctr, .06)+nn*.012; hit = 0
                    for d in dirs:
                        h = tree.ray_cast(o, q @ d, dist)
                        if h[0] is not None: hit += 1-h[3]/dist*.6
                    cache[key] = 1-ao*min(1, hit/rays*1.25)
                k = cache[key] if a else 1
                full = (key, tuple(c), a)
                if full not in index: index[full] = len(V); V.append(v-p.at); cols.append((c[0]*k, c[1]*k*(.97+.03*k), c[2]*k, a)); nor.append(nn)
                if index[full] not in face: face.append(index[full])
            if len(face) < 3: continue
            F.append(tuple(face)); sm.append(smooth)
        me = bpy.data.meshes.new(p.name); me.from_pydata(V, [], F); me.materials.append(MAT)
        at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(cols): at.data[i].color = c
        me.color_attributes.active_color = at; me.color_attributes.render_color_index = 0
        me.polygons.foreach_set('use_smooth', [True]*len(F)); me.update(); me.normals_split_custom_set_from_vertices(nor)
        ob = bpy.data.objects.new(p.name, me); bpy.context.scene.collection.objects.link(ob)
        if p.parent: ob.parent = obs[p.parent]; ob.location = p.at-next(q.at for q in parts if q.name == p.parent)
        else: ob.location = p.at
        obs[p.name] = ob

SKIN='#f3c6a5'; HAIR='#c4511a'; STRAW='#e0b052'; DENIM='#1f5a55'; DENIM2='#2b6f68'; SHIRT='#efdfbd'; LEATH='#7a4a26'; GLOVE='#e3a02c'
# ------------------------------------------------------------ fazendeiro (1,85 m)
T = Part('farmer'); 
T.box((0, 0, .98), (.46, .3, .3), DENIM, .07, top=.95); T.box((0, 0, 1.26), (.5, .31, .36), SHIRT, .09, top=.85)
T.box((0, -.145, 1.2), (.32, .06, .3), DENIM, .02); T.box((0, -.18, 1.2), (.17, .02, .12), DENIM2, .01)
T.box((0, .15, 1.16), (.34, .05, .22), DENIM, .02)
for x in (-1, 1):
    T.box((x*.13, -.1, 1.4), (.065, .2, .05), DENIM2, .01, rot=(28, 0, 0)); T.box((x*.11, .1, 1.38), (.065, .25, .05), DENIM2, .01, rot=(-35, 0, 0)); T.sph((x*.12, -.185, 1.32), .026, '#f0c040', 6, 4)
T.box((0, 0, .9), (.49, .33, .07), '#5c3a20', .01); T.box((0, -.17, .9), (.09, .02, .07), '#d8c9a0', .005); T.box((-.2, -.16, .88), (.09, .07, .14), '#e9a92a', .01)
H = Part('farmer_head', (0, 0, 1.44), 'farmer')
H.cyl((0, 0, 1.46), .085, .08, .12, SKIN, 8); H.sph((0, 0, 1.64), (.175, .175, .2), SKIN, 12, 9)
H.sph((0, -.035, 1.565), (.165, .165, .125), HAIR, 11, 7); H.sph((0, -.09, 1.615), (.1, .1, .055), SKIN, 8, 5)
H.box((0, -.196, 1.595), (.085, .012, .022), '#fff6e8', .004); H.sph((0, -.19, 1.66), (.032, .045, .036), '#eea98a', 7, 5)
H.sph((0, .05, 1.69), (.188, .165, .15), HAIR, 10, 6)
for x in (-1, 1):
    H.sph((x*.065, -.155, 1.7), (.03, .02, .034), '#ffffff', 7, 5); H.sph((x*.065, -.173, 1.698), (.015, .01, .02), '#2c6b8c', 6, 4)
    H.box((x*.07, -.168, 1.752), (.07, .02, .018), HAIR, .004, rot=(0, x*8, 0)); H.sph((x*.18, 0, 1.65), (.03, .045, .05), SKIN, 6, 5)
    for a, b in ((.075, 1.655), (.1, 1.645), (.09, 1.665)): H.sph((x*a, -.155+.25*(a-.075), b), .007, '#c9764a', 4, 3)
H.cyl((0, 0, 1.775), .4, .37, .03, STRAW, 16); H.cyl((0, 0, 1.755), .36, .4, .02, '#c8963c', 16); H.cyl((0, 0, 1.87), .2, .155, .18, STRAW, 14); H.cyl((0, 0, 1.81), .206, .2, .055, DENIM, 14); H.sph((0, 0, 1.955), (.155, .155, .05), '#ecc069', 12, 5)
def limb(name, parent, x, z): return Part(name, (x, 0, z), parent)
ar = []
for n, x in (('R', -1), ('L', 1)):
    a = limb('farmer_arm'+n, 'farmer', x*.27, 1.36); a.sph((x*.28, 0, 1.34), (.095, .1, .1), SHIRT, 8, 6); a.tube((x*.29, 0, 1.34), (x*.34, 0, 1.13), .09, .085, SHIRT); a.cyl((x*.34, 0, 1.13), .095, .095, .05, '#dcc79c', 8)
    a.tube((x*.34, 0, 1.12), (x*.37, -.03, .9), .062, .055, SKIN); a.cyl((x*.37, -.03, .9), .08, .07, .07, GLOVE, 8); a.box((x*.375, -.04, .8), (.1, .13, .15), GLOVE, .03); a.box((x*.33, -.1, .82), (.04, .05, .09), GLOVE, .015); ar.append(a)
    l = limb('farmer_leg'+n, 'farmer', x*.12, .88); l.tube((x*.12, 0, .9), (x*.13, 0, .5), .125, .105, DENIM, 8); l.tube((x*.13, 0, .5), (x*.13, .01, .2), .1, .105, DENIM, 8); l.box((x*.13, -.09, .5), (.15, .06, .16), LEATH, .025)
    l.cyl((x*.13, .01, .19), .115, .115, .05, DENIM2, 8); l.cyl((x*.13, .01, .13), .09, .09, .14, '#8a5429', 8); l.box((x*.13, -.06, .075), (.18, .34, .12), '#8a5429', .04, top=.85); l.box((x*.13, -.06, .018), (.19, .36, .036), '#3f2817', .008); ar.append(l)
finish([T, H]+ar, dist=.5)
# regador, enxada
W = Part('can'); W.cyl((0, 0, .1), .1, .09, .2, '#e5b02e', 9); W.tube((0, -.08, .06), (0, -.3, .2), .025, .018, '#e5b02e', 6); W.cyl((0, -.32, .215), .02, .05, .05, '#c98f1c', 7, rot=(60, 0, 0)); W.tube((0, .08, .2), (0, .16, .1), .014, .014, '#c98f1c', 5); finish([W], ground=False)
W = Part('hoe'); W.tube((0, 0, 0), (0, 0, 1.15), .022, .022, '#a8713a', 6); W.box((0, -.09, .03), (.2, .2, .03), '#8f9aa0', .006, rot=(25, 0, 0)); finish([W], ground=False)

# ------------------------------------------------------------ Bolt (frente -Y; direita anatômica = -X)
WH='#f6f1ea'; BK='#25222a'
def spots(p, pts):
    for c, r in pts: p.sph(c, r, BK, 7, 5)
B = Part('bolt'); B.sph((0, .02, .42), (.155, .29, .15), WH, 12, 8); B.sph((0, -.15, .43), (.16, .17, .175), WH, 10, 7); B.tube((0, -.2, .5), (0, -.28, .62), .11, .09, WH, 9)
spots(B, [((.11, .1, .47), (.06, .07, .06)), ((-.1, .15, .5), (.07, .06, .05)), ((0, .02, .555), (.06, .07, .025)), ((.14, -.05, .4), (.025, .045, .04)), ((-.13, 0, .4), (.035, .045, .05)), ((.05, .28, .45), (.06, .04, .05))])
B.cyl((0, -.255, .575), .115, .112, .05, '#1f6a64', 10, rot=(35, 0, 0)); B.cyl((0, -.37, .52), .035, .035, .014, '#f0b530', 8, rot=(90, 0, 0))
h = Part('bolt_head', (0, -.27, .62), 'bolt'); h.sph((0, -.3, .72), (.15, .15, .14), WH, 11, 8); h.sph((0, -.43, .675), (.078, .11, .066), WH, 9, 6); h.sph((0, -.535, .7), (.036, .026, .028), BK, 7, 5); h.sph((0, -.45, .622), (.045, .085, .02), '#e8747c', 7, 4); h.sph((-.03, -.25, .84), (.05, .06, .03), BK, 6, 4)
for x in (-1, 1):
    h.sph((x*.062, -.425, .755), (.03, .02, .036), '#3a2114', 7, 5); h.sph((x*.056, -.444, .768), .009, '#ffffff', 4, 3)
    h.sph((x*.155, -.26, .7), (.045, .085, .13), BK, 8, 6, rot=(0, -x*16, 0))
t = Part('bolt_tail', (0, .29, .48), 'bolt'); t.tube((0, .28, .48), (0, .4, .6), .035, .03, WH, 6); t.tube((0, .39, .59), (0, .42, .74), .03, .016, BK, 6)
lg = []
for n, x, y in (('FR', -1, -.17), ('FL', 1, -.17), ('BR', -1, .2), ('BL', 1, .2)):
    l = Part('bolt_leg'+n, (x*.095, y, .38), 'bolt')
    if n == 'FR':
        l.cyl((x*.1, y, .35), .078, .07, .1, '#1f6a64', 8); l.box((x*.1, y, .26), (.1, .1, .11), '#eda820', .02); l.sph((x*.1, y, .195), .04, '#4b4f55', 7, 5); l.tube((x*.1, y, .2), (x*.1, y, .08), .025, .025, '#9aa2a8', 6); l.box((x*.1, y-.02, .045), (.1, .15, .09), '#eda820', .02, top=.8); l.box((x*.1, y-.085, .02), (.09, .03, .035), '#3a3a3f', .006)
    else: l.tube((x*.1, y, .42), (x*.1, y, .07), .07, .046, WH, 8); l.sph((x*.1, y-.025, .045), (.055, .075, .045), WH, 8, 5); l.sph((x*.125, y+.01, .24), (.03, .035, .045), BK, 6, 4)
    lg.append(l)
finish([B, h, t]+lg, dist=.35)

# ------------------------------------------------------------ Ferrugem (4,2 m)
Y='#dc9a1e'; RU='#8a4a1c'; GR='#8b8a72'; DK='#40372f'; CR='#e9dcb8'; ST='#a9b4bc'
def old(p, sz=.3): return p.split(sz).wear([RU, GR], 1.7, .30, Y, .25).wear([RU], 2.1, .34, CR).wear(['#6b3d1f'], 1.5, .3, DK)
hip = Part('mech'); hip.box((0, .05, 1.72), (1.0, .7, .28), DK, .07); hip.cyl((0, 0, 1.92), .36, .36, .2, '#2c2723', 12)
cab = Part('mech_cab', (0, 0, 1.95), 'mech')
cab.box((0, .15, 2.35), (1.5, 1.35, .75), Y, .12, top=.96); cab.box((0, -.72, 2.3), (.95, .75, .8), Y, .14, top=.84)
cab.box((0, -1.1, 2.27), (.68, .06, .62), '#2b2622', .05)
for i in range(7): cab.box((-.27+i*.09, -1.14, 2.27), (.035, .04, .54), '#5a4c3e', 0)
cab.sph((0, -1.17, 2.37), (.028, .015, .06), '#ffd766', 5, 4); cab.box((0, -1.17, 2.2), (.018, .015, .26), '#ffd766', 0)
for i in range(3):
    for x in (-1, 1): cab.sph((x*.05, -1.17, 2.18+i*.08), (.04, .012, .022), '#ffd766', 5, 3, rot=(0, -x*35, 0))
for x in (-1, 1):
    cab.cyl((x*.6, -.78, 2.34), .17, .2, .2, Y, 8, rot=(90, 0, 0), smooth=False); cab.cyl((x*.6, -.9, 2.34), .135, .135, .05, '#ffe9a0', 8, rot=(90, 0, 0), smooth=False, glow=True)
    cab.box((x*.62, -.42, 3.12), (.1, .1, .9), Y, .02, rot=(-6, -x*4, 0)); cab.box((x*.64, .68, 3.12), (.1, .1, .9), Y, .02, rot=(3, -x*4, 0))
    cab.box((x*.65, .13, 3.1), (.03, 1, .78), '#6f93a8', 0, rot=(0, -x*4, 0)); cab.box((x*.88, -.42, 3.1), (.1, .2, .4), DK, .03); cab.tube((x*.66, -.42, 3.2), (x*.88, -.42, 3.2), .025, .025, DK, 5)
    for i in range(4): cab.box((x*.755, .3, 2.2+i*.09), (.02, .4, .035), DK, 0)
cab.box((0, -.44, 3.1), (1.15, .03, .78), '#7da3b8', 0, rot=(-6, 0, 0)); cab.box((.18, -.475, 3.18), (.14, .02, .7), '#a9c8d6', 0, rot=(-6, 24, 0)); cab.box((0, .69, 3.1), (1.2, .04, .8), Y, 0, rot=(3, 0, 0))
cab.box((0, .12, 3.64), (1.62, 1.6, .2), CR, .08, top=.86); cab.cyl((0, -.1, 3.78), .15, .15, .07, DK, 8); cab.cyl((0, -.1, 3.9), .11, .07, .2, '#ffa21f', 8, glow=True, smooth=False)
for x in (-.55, .55): cab.cyl((x, -.45, 3.77), .06, .05, .08, DK, 6)
cab.tube((.78, .5, 2.55), (.9, .5, 2.9), .07, .07, DK, 7); cab.cyl((.9, .5, 3.2), .105, .105, .62, '#57483b', 8); cab.cyl((.9, .5, 3.65), .06, .06, .4, DK, 7); cab.tube((.9, .5, 3.82), (.98, .36, 3.98), .07, .08, DK, 7)
cab.box((-.86, 0, 2.5), (.3, .36, .34), DK, .05); cab.box((.86, 0, 2.55), (.3, .36, .34), DK, .05); cab.box((0, .9, 2.35), (1, .22, .6), DK, .06)
gun = Part('mech_gun', (-1.1, 0, 2.5), 'mech_cab'); gun.box((-1.18, .02, 2.52), (.44, .72, .48), Y, .09); gun.cyl((-1.18, .02, 2.8), .11, .09, .1, DK, 7); gun.cyl((-1.18, -.5, 2.47), .2, .23, .36, DK, 8, rot=(90, 0, 0), smooth=False)
bar = Part('mech_barrel', (-1.18, -.7, 2.47), 'mech_gun'); bar.cyl((-1.18, -.8, 2.47), .2, .2, .2, '#57483b', 8, rot=(90, 0, 0), smooth=False)
for a in range(4): bar.cyl((-1.18+.1*math.cos(a*math.pi/2+.785), -1.02, 2.47+.1*math.sin(a*math.pi/2+.785)), .062, .062, .6, '#4c4a4a', 7, rot=(90, 0, 0)); bar.cyl((-1.18+.1*math.cos(a*math.pi/2+.785), -1.325, 2.47+.1*math.sin(a*math.pi/2+.785)), .042, .042, .012, '#0c0a0a', 6, rot=(90, 0, 0))
sh = Part('mech_shovel', (1.1, 0, 2.55), 'mech_cab'); sh.cyl((1.12, 0, 2.6), .24, .24, .36, Y, 8, rot=(0, 90, 0), smooth=False); sh.box((1.22, -.3, 2.3), (.3, .34, .95), Y, .05, rot=(-48, 0, 0)); sh.tube((1.22, -.5, 2.1), (1.22, -.85, 1.6), .1, .1, ST, 6); sh.box((1.22, -.85, 1.6), (.28, .26, .26), DK, .05)
SC='#9a5526'
sh.prism([(-.85, 1.6), (-.72, 1.0), (-1.15, .82), (-1.65, .86), (-1.62, .96), (-1.15, .94), (-.86, 1.1), (-.95, 1.55)], .78, 1.68, SC, 'x')
for x in (.78, 1.68): sh.prism([(-.85, 1.6), (-.72, 1.0), (-1.15, .82), (-1.65, .88), (-1.1, 1.5)], x-.03, x+.03, SC, 'x')
for i in range(5): sh.box((.86+i*.185, -1.72, .88), (.09, .2, .05), '#6d5a4a', .01)
leg = []
for n, x in (('R', -1), ('L', 1)):
    u = Part('mech_thigh'+n, (x*.55, .05, 1.72), 'mech'); u.cyl((x*.6, .05, 1.7), .27, .27, .34, Y, 8, rot=(0, 90, 0), smooth=False); u.box((x*.6, .02, 1.42), (.34, .4, .5), Y, .07); u.cyl((x*.8, .05, 1.7), .15, .15, .08, DK, 8, rot=(0, 90, 0), smooth=False); u.tube((x*.6, -.05, 1.3), (x*.6, 0, .98), .11, .11, ST, 7)
    k = Part('mech_shin'+n, (x*.6, 0, 1.0), 'mech_thigh'+n); k.cyl((x*.6, 0, 1.0), .2, .2, .42, Y, 8, rot=(0, 90, 0), smooth=False); k.box((x*.6, .04, .72), (.3, .32, .5), DK, .05); k.box((x*.6, -.1, .7), (.22, .16, .4), ST, .03)
    k.box((x*.6, -.05, .28), (.72, .98, .44), Y, .08, top=.58, topy=.55); k.box((x*.6, -.05, .07), (.8, 1.08, .14), '#7a431c', .04); k.box((x*.6, -.5, .25), (.44, .08, .07), DK, .02)
    leg += [u, k]
for p in [hip, cab, gun, sh]+leg: old(p, .3)
# peças que aparecem conforme as melhorias
NEWM='#5f6f7a'; HAZ='#f2b632'; RED='#c8413a'
a1 = Part('mech_armor', (0, 0, 1.95), 'mech_cab')
for x in (-1, 1): a1.box((x*1.18, .02, 3.02), (.7, 1.0, .14), NEWM, .05, rot=(0, x*16, 0)); a1.box((x*1.18, .02, 3.1), (.2, 1.02, .05), HAZ, .01, rot=(0, x*16, 0)); a1.box((x*.52, -1.24, 1.98), (.36, .12, .34), NEWM, .04, rot=(10, 0, 0))
a1.tube((-.72, -1.34, 2.12), (.72, -1.34, 2.12), .05, .05, HAZ, 6); a1.tube((-.72, -1.34, 1.86), (.72, -1.34, 1.86), .05, .05, HAZ, 6)
a2 = Part('mech_armor2', (0, 0, 1.95), 'mech_cab'); a2.box((0, -.74, 3.76), (1.5, .14, .2), NEWM, .03)
for i in range(4): a2.cyl((-.54+i*.36, -.83, 3.76), .08, .08, .04, '#fff3b0', 7, rot=(90, 0, 0), glow=True)
for x in (-1, 1): a2.prism([(-.5, 3.1), (-.95, 3.3), (-.1, 3.55), (.3, 3.14)], x*1.5-.05, x*1.5+.05, RED, 'x')
a2.box((0, -1.3, 2.3), (.9, .08, .16), RED, .03)
ra = Part('mech_rad', (0, 0, 1.95), 'mech_cab')
for x in (-1, 1): ra.box((x*.42, 1.12, 2.75), (.62, .22, 1.0), NEWM, .05); [ra.box((x*.42, 1.25, 2.4+i*.17), (.5, .04, .07), '#59d8ff', 0, glow=True) for i in range(5)]
je = Part('mech_jet', (0, 0, 1.95), 'mech_cab')
for x in (-1, 1): je.tube((x*.4, 1.0, 2.15), (x*.46, 1.5, 1.95), .2, .15, NEWM, 8); je.sph((x*.465, 1.5, 1.95), .12, '#ffa53a', 7, 5, glow=True)
mz = Part('mech_muz', (-1.1, 0, 2.5), 'mech_gun'); mz.cyl((-1.18, .2, 2.98), .3, .3, .5, HAZ, 10, rot=(0, 90, 0)); mz.cyl((-1.18, .2, 2.98), .14, .14, .54, RED, 8, rot=(0, 90, 0), glow=True); mz.cyl((-1.18, -1.36, 2.47), .2, .2, .2, NEWM, 8, rot=(90, 0, 0), smooth=False)
dr = Part('mech_drill', (1.1, 0, 2.55), 'mech_shovel'); dr.box((1.9, -.5, 1.55), (.34, .5, .34), NEWM, .06); dr.tube((1.5, -.45, 1.6), (1.8, -.45, 1.55), .09, .09, DK, 6); dr.tube((1.9, -.75, 1.52), (1.9, -1.7, 1.35), .2, .015, '#c7d0d6', 8, smooth=False); dr.tube((1.9, -.95, 1.485), (1.9, -1.02, 1.47), .21, .19, HAZ, 8, smooth=False); dr.tube((1.9, -1.2, 1.44), (1.9, -1.26, 1.43), .145, .13, HAZ, 8, smooth=False)
finish([hip, cab, gun, bar, sh, a1, a2, ra, je, mz, dr]+leg, dist=.9)

# ------------------------------------------------------------ edifícios (origem no centro, no chão)
def window(p, x, y, z, w=.6, h=.7, side='y', s=-1):
    d = (lambda a, b, c: (a, b, c)) if side == 'y' else (lambda a, b, c: (b, a, c))
    P = lambda o, dx=0, dz=0: (x+dx, y+s*o, z+dz) if side == 'y' else (x+s*o, y+dx, z+dz)
    p.box(P(0), d(w+.18, .1, h+.18), '#8a5b34', .02); p.box(P(.05), d(w, .04, h), '#ffd070', 0, glow=True); p.box(P(.08), d(.05, .03, h), '#8a5b34', 0); p.box(P(.08), d(w, .03, .05), '#8a5b34', 0)
    p.box(P(.1, 0, -h/2-.12), d(w+.26, .16, .07), '#a06d40', .01)
def siding(p, x0, x1, y0, y1, z0, z1, c1, c2, n):
    for i in range(n):
        h = (z1-z0)/n; p.box(((x0+x1)/2, (y0+y1)/2, z0+h*(i+.5)), (x1-x0+.05*0, y1-y0, h-.015), c1 if i % 2 else c2, .025)
def gable_roof(p, hw, y0, y1, ze, zr, color, c2, over=.35, strips=7, t=.12):
    for s in (-1, 1):
        a = Vector((s*(hw+over), 0, ze-over*(zr-ze)/hw)); b = Vector((0, 0, zr)); L = (b-a).length; ang = math.degrees(math.atan2(zr-ze, hw))
        for i in range(strips):
            q = a.lerp(b, (i+.5)/strips); p.box((q.x, (y0+y1)/2, q.z+.06+.02*(i % 2)), (L/strips+.05, y1-y0+over*2, t), color if i % 2 else c2, .02, rot=(0, s*ang+s*3, 0))
    p.box((0, (y0+y1)/2, zr+.13), (.3, y1-y0+over*2+.05, .12), c2, .03)
# casa
c = Part('house'); W1='#f0e3c6'; W2='#e6d6b4'; WD='#8a5b34'; RR='#b8433a'; RR2='#a53a33'
c.box((0, 0, .18), (6.2, 4.6, .36), '#77706a', .05); siding(c, -2.9, 2.9, -1.3, 2.1, .36, 2.9, W1, W2, 9)
for y in (-1.3, 2.1): c.prism([(-2.9, 2.9), (2.9, 2.9), (0, 4.9)], y+.01*(1 if y < 0 else -1), y+(.12 if y < 0 else -.12), W1)
gable_roof(c, 2.9, -1.3, 2.1, 2.9, 4.95, RR, RR2)
for x in (-2.92, 2.92):
    for y in (-1.3, 2.1): c.box((x, y, 1.65), (.2, .2, 2.6), '#c9a878', .03)
c.box((0, -2.1, .27), (6, 1.7, .18), '#a06d40', .03); c.box((0, -3.05, .12), (1.5, .45, .24), '#8f6039', .03)
for x in (-2.8, -1, 1, 2.8): c.box((x, -2.8, 1.4), (.18, .18, 2.2), WD, .03)
for x in (-1.9, 1.9): c.box((x, -2.8, 1.0), (1.7, .08, .1), WD, .02); [c.box((x+d, -2.8, .7), (.07, .07, .6), WD, .01) for d in (-.6, -.3, 0, .3, .6)]
for i in range(4): c.box((0, -1.45-i*.45, 2.82-i*.14), (6.5, .5, .1), RR if i % 2 else RR2, .02, rot=(17, 0, 0))
c.box((0, -1.36, 1.35), (1.05, .12, 1.95), '#7a4a26', .03); c.box((0, -1.42, 1.32), (.85, .08, 1.75), '#2d6f68', .03); c.sph((.3, -1.49, 1.3), .05, '#f0c040', 6, 4)
window(c, -1.9, -1.34, 1.6); window(c, 1.9, -1.34, 1.6); window(c, 0, -1.34, 3.7, .55, .55); window(c, 2.94, .5, 1.7, side='x', s=1); window(c, -2.94, .5, 1.7, side='x', s=-1)
c.box((1.7, 1, 4.6), (.75, .75, 1.7), '#9a5a44', .04); c.box((1.7, 1, 5.5), (.95, .95, .2), '#77706a', .03)
for x in (-1.9, 1.9): c.box((x, -3.1, .25), (1.3, .35, .35), WD, .03); [c.ico((x+d, -3.1, .55), .2, k, 1, .15) for d, k in ((-.45, '#e07ab0'), (-.1, '#5f9a3a'), (.2, '#f0d34a'), (.5, '#e07ab0'))]
finish([c], dist=1.6)
# celeiro
c = Part('barn'); RD='#a52a24'; RD2='#93231f'; WT='#efe4cf'; RF='#3e434c'; RF2='#4a505a'
prof = [(-3.1, 0), (3.1, 0), (3.1, 2.7), (2.2, 4.1), (0, 5.1), (-2.2, 4.1), (-3.1, 2.7)]
c.prism(prof, -2.3, 2.3, RD)
for i in range(16):
    x = -2.9+i*.386; ax = abs(x)+.16; top = (4.1+(5.1-4.1)*(1-ax/2.2) if ax < 2.2 else 2.7+(4.1-2.7)*(3.1-ax)/.9)-.12
    c.box((x, -2.33, top/2), (.33, .07, top), RD if i % 2 else RD2, .015)
for i in range(12):
    for s in (-1, 1): c.box((s*3.12, -2.1+i*.382, 1.35), (.07, .33, 2.7), RD if i % 2 else RD2, .015)
for (a, b) in ((prof[2], prof[3]), (prof[3], prof[4]), (prof[4], prof[5]), (prof[5], prof[6])):
    a, b = Vector((a[0], 0, a[1])), Vector((b[0], 0, b[1])); d = b-a; m = (a+b)/2; ang = -math.degrees(math.atan2(d.z, d.x)); n = Vector((d.z, 0, -d.x)).normalized(); 
    if n.z < 0: n = -n
    for i in range(7): c.box((m.x+n.x*.1, -2.4+i*.8, m.z+n.z*.1), (d.length+.22, .78, .14), RF if i % 2 else RF2, .03, rot=(0, ang, 0))
    c.box((m.x, -2.42, m.z-.02), (d.length+.1, .12, .2), WT, .02, rot=(0, ang, 0))
c.box((0, 0, 5.22), (.4, 5.7, .16), RF, .04)
for x in (-3.05, 3.05): c.box((x, -2.36, 1.35), (.22, .14, 2.7), WT, .02)
c.box((0, -2.4, 1.3), (2.5, .08, 2.5), '#4a2a14', 0)
for x in (-1, 1):
    c.box((x*.62, -2.46, 1.25), (1.2, .1, 2.45), RD, .02)
    for z in (.1, 2.4): c.box((x*.62, -2.54, z), (1.2, .06, .15), WT, .01)
    for d in (-.55, .55): c.box((x*.62+d, -2.54, 1.25), (.13, .06, 2.4), WT, .01)
    c.box((x*.62, -2.53, 1.25), (.13, .05, 2.5), WT, .01, rot=(0, 24, 0)); c.box((x*.62, -2.53, 1.25), (.13, .05, 2.5), WT, .01, rot=(0, -24, 0))
    window(c, x*2.2, -2.38, 1.5, .5, .6); window(c, x*3.16, .4, 1.6, .6, .6, side='x', s=x)
c.box((0, -2.55, 2.62), (3.1, .1, .12), '#33302f', .02); window(c, 0, -2.38, 3.9, .7, .7)
c.box((-3.7, -2.2, .35), (.7, .7, .7), '#b98548', .05); c.box((-3.6, -1.35, .4), (.8, .8, .8), '#a87438', .05); c.box((-3.7, -2.1, .95), (.5, .5, .5), '#c8945a', .04)
finish([c], dist=1.6)
# silo
c = Part('silo')
for i in range(12): c.cyl((0, 0, .45+i*.4), 1.55, 1.55, .36, '#aab4ba' if i % 2 else '#97a2a9', 18); c.cyl((0, 0, .25+i*.4), 1.5, 1.5, .1, '#7f8a91', 18)
c.cyl((0, 0, .12), 1.85, 1.85, .24, '#8b8880', 18); c.cyl((0, 0, 5.5), 1.75, .25, 1.0, '#b8433a', 18, smooth=False); c.cyl((0, 0, 5.0), 1.78, 1.75, .1, '#8f302b', 18); c.cyl((0, 0, 6.1), .28, .2, .3, '#8b9197', 10)
c.box((0, -1.55, 1.1), (.95, .16, 1.15), '#5b636a', .03); c.box((0, -1.64, 1.15), (.1, .03, .6), '#f0b530', .01)
for i in range(3):
    for x in (-1, 1): c.sph((x*.13, -1.65, 1.15+i*.17), (.11, .02, .05), '#f0b530', 6, 4, rot=(0, -x*35, 0))
for x in (-.2, .2): c.tube((1.45+x*.5, -.9+x, .2), (1.45+x*.5, -.9+x, 5), .035, .035, '#5b636a', 5)
for i in range(11): c.tube((1.35, -1.1, .5+i*.4), (1.55, -.7, .5+i*.4), .025, .025, '#5b636a', 4)
c.tube((-1.3, -1, .9), (-1.9, -1.5, .45), .2, .2, '#6b747b', 8)
finish([c], dist=1.4)
# oficina
c = Part('workshop'); G1='#4a4f58'; G2='#575d67'; PN='#d8c8aa'; YL='#eaa81f'
c.box((0, .2, .1), (8, 6, .2), '#5d5b5c', .03)
c.box((0, 2.7, 1.9), (7.4, .4, 3.4), PN, .05)
for s in (-1, 1):
    c.box((s*3.6, .2, 1.5), (.5, 5.4, 2.8), PN, .06); c.box((s*3.75, .2, .45), (.6, 5.6, .7), G1, .08)
    for y in (-2.2, .2, 2.5): c.box((s*3.86, y, 1.6), (.16, .25, 2.7), YL, .03)
    c.box((s*3.9, 1.3, 1.7), (.06, 1.1, .6), G1, .02); [c.box((s*3.94, 1.3, 1.5+i*.13), (.03, 1, .05), '#2c2f35', 0) for i in range(4)]
pr = [(-4, 2.9), (-2.7, 4.1), (2.7, 4.1), (4, 2.9)]
for a, b in zip(pr, pr[1:]):
    a, b = Vector((a[0], 0, a[1])), Vector((b[0], 0, b[1])); d = b-a; m = (a+b)/2; ang = -math.degrees(math.atan2(d.z, d.x))
    for i in range(5): c.box((m.x, -2.2+i*1.2, m.z+.03*(i % 2)), (d.length+.12, 1.16, .24), G1 if i % 2 else G2, .05, rot=(0, ang, 0))
    c.box((m.x, -2.95, m.z-.1), (d.length+.15, .35, .42), YL, .05, rot=(0, ang, 0))
    c.box((m.x*.95, -2.75, m.z-.36), (d.length*.5, .1, .1), '#fff0b0', 0, rot=(0, ang, 0), glow=True)
for s in (-1, 1):
    c.box((s*3.75, -2.95, 1.5), (.55, .35, 3.0), YL, .05); [c.box((s*3.75, -3.14, .35+i*.62), (.52, .03, .2), '#2c2a28', 0, rot=(0, 35*s, 0)) for i in range(4)]
    c.box((s*1.6, .8, 4.4), (1.1, 1.3, .5), G2, .08)
c.box((0, -3.0, 4.35), (1.3, .25, 1.1), '#2f3e46', .08); c.box((0, -3.15, 4.35), (.16, .05, .75), '#e8eef0', .03, rot=(0, 45, 0)); c.box((0, -3.16, 4.35), (.16, .05, .75), '#e8eef0', .03, rot=(0, -45, 0))
c.box((0, 1.4, .24), (6.6, 2.4, .1), '#46444a', 0); c.box((-2.4, 2.2, .9), (1.3, .6, 1.3), '#b8332c', .05); [c.box((-2.4, 1.88, .5+i*.3), (1.1, .04, .22), '#d5493f', .01) for i in range(4)]; c.box((1.9, 2.15, .75), (2.2, .7, .14), '#9a6a3c', .03); [c.box((x, 2.15, .4), (.14, .6, .6), '#7a5230', .02) for x in (1, 2.8)]
[c.box((.9+i*.45, 2.47, 1.9), (.1, .05, .8-.15*(i % 2)), '#a9b4bc', .01) for i in range(5)]
finish([c], dist=1.8)
# gerador
c = Part('generator'); c.cyl((0, 0, .15), 1.6, 1.5, .3, '#5d5f68', 8, smooth=False); c.cyl((0, 0, .5), 1.1, .9, .5, '#474b55', 8, smooth=False); c.cyl((0, 0, .8), .8, .8, .14, YL, 8, smooth=False)
for i in range(4):
    a = i*math.pi/2+.785; x, y = math.cos(a), math.sin(a); c.tube((x*1.1, y*1.1, .3), (x*.8, y*.8, 2.3), .13, .1, '#6b707b', 6); c.tube((x*.8, y*.8, 2.3), (x*.3, y*.3, 2.75), .1, .08, '#6b707b', 6); c.box((x*1.15, y*1.15, .45), (.4, .4, .4), YL, .06)
c.cyl((0, 0, 2.8), .45, .35, .25, '#474b55', 8, smooth=False); c.cyl((0, 0, 1.75), .34, .34, 1.7, '#59e0ff', 8, glow=True, smooth=False)
finish([c], dist=1)
# pilão da redoma
c = Part('pylon'); c.box((0, 0, .3), (1.1, 1.1, .6), '#565b68', .1, top=.85); c.box((0, 0, .95), (.75, .75, .8), '#757b89', .1, top=.8); c.box((0, 0, 1.45), (.9, .9, .25), '#565b68', .07); c.box((0, 0, 1.05), (.45, .82, .4), '#5fdcff', .03, glow=True); c.box((0, 0, 1.05), (.82, .45, .4), '#5fdcff', .03, glow=True); c.box((0, 0, 1.68), (.5, .5, .25), '#5fdcff', .05, glow=True); [c.box((x*.5, y*.5, .2), (.25, .25, .4), YL, .04) for x in (-1, 1) for y in (-1, 1)]
finish([c])
# ------------------------------------------------------------ cenário
c = Part('tree'); c.tube((0, 0, 0), (.05, 0, 1.3), .3, .19, '#7a4c2a', 7); c.tube((.03, 0, 1.1), (.6, -.1, 1.9), .12, .07, '#7a4c2a', 5); c.tube((.03, 0, 1.1), (-.55, .1, 1.95), .12, .07, '#7a4c2a', 5)
for p, r, k in (((0, 0, 2.7), 1.05, '#4f9433'), ((.75, -.1, 2.2), .8, '#468a2e'), ((-.75, .1, 2.25), .8, '#57a038'), ((.1, -.65, 2.2), .8, '#62ab3d'), ((0, .6, 2.3), .8, '#3f7f2a'), ((.1, -.1, 3.3), .7, '#70b944')): c.ico(p, r, k, 2, .07)
for i in range(13): a = i*2.4; z = 1.9+.11*i; r = 1.38-.07*abs(z-2.2)*4; c.sph((math.cos(a)*r, math.sin(a)*r*.95-.05, z), .13, '#d8352a', 6, 5)
finish([c], dist=1, ao=.75)
c = Part('bush'); [c.ico(p, r, k, 1, .1) for p, r, k in (((0, 0, .3), .42, '#4f9433'), ((.35, .05, .25), .3, '#62ab3d'), ((-.33, .05, .24), .3, '#468a2e'))]
for i in range(9): a = i*2.4; c.ico((math.cos(a)*.36, math.sin(a)*.3-.08, .38+.03*(i % 4)), .1, ('#d873c0', '#e9a0d6', '#c45cae')[i % 3], 1)
finish([c], dist=.6)
c = Part('tuft'); 
for i in range(7): a = i*2.4; r = .05+.02*i; x, y = math.cos(a)*r, math.sin(a)*r; w = Vector((-y, x, 0)).normalized()*.035; p = Vector((x, y, 0)); t = Vector((x*2.6, y*2.6, .24+.03*(i % 3))); c.faces.append(([p-w, p+w, t], [Vector((0, 0, 1))]*3, Vector((0, 0, 1)), lin('#7fc043' if i % 2 else '#5fa535'), True, 1.))
finish([c], ground=False, ao=0)
c = Part('flower'); [(c.cyl((x, y, z), .06, 0, .03, '#fffdf2', 6, caps=False), c.cyl((x, y, z+.02), .03, 0, .03, '#f2c02e', 4, caps=False), c.cyl((x, y, z/2), .012, .008, z, '#5fa535', 3, caps=False)) for x, y, z in ((0, 0, .2), (.14, .05, .16), (-.1, .1, .17), (.03, -.13, .15))]; finish([c], ground=False, ao=0)
c = Part('rock'); c.ico((0, 0, .3), (.75, .6, .45), '#8d8fa0', 2, .09); finish([c])
c = Part('crater')
n = 20; prof = [(0, .02), (.55, .03), (.82, .16), (1.0, .34), (1.15, .2), (1.45, .0)]
for i in range(n):
    a0, a1 = i*2*math.pi/n, (i+1)*2*math.pi/n
    for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
        P = lambda r, z, a: Vector((r*math.cos(a), r*math.sin(a), z)); pts = [P(r0, z0, a0), P(r1, z1, a0), P(r1, z1, a1), P(r0, z0, a1)]
        if r0 == 0: pts = pts[1:] if False else [pts[0], pts[1], pts[2]]
        fn = (pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized(); c.faces.append((pts, [fn]*len(pts), fn, lin('#55566a' if r1 < .9 else '#85879c'), False, 1.))
finish([c], ground=False, dist=.8)
# cerca: segmento de 2 m ao longo de X, com mourão na ponta esquerda
c = Part('fence'); c.box((-1, 0, .5), (.24, .24, 1.0), '#8a5b34', .04); c.box((-1, 0, 1.03), (.3, .3, .16), '#8b929c', .03); [c.box((0, 0, z), (1.95, .09, .18), k, .02, rot=(0, r, 0)) for z, k, r in ((.38, '#a8713f', .6), (.76, '#b57d48', -.8))]; finish([c], dist=.5)
c = Part('post'); c.box((0, 0, .55), (.28, .28, 1.1), '#8a5b34', .04); c.box((0, 0, 1.15), (.36, .36, .2), '#eaa81f', .04); finish([c], dist=.5)
# vaca
c = Part('cow'); c.box((0, .1, 1.0), (.72, 1.45, .75), WH, .2, smooth=True); [c.sph(p, r, BK, 8, 6) for p, r in (((.3, .3, 1.1), (.1, .28, .24)), ((-.3, -.15, 1.05), (.1, .25, .22)), ((-.05, .35, 1.34), (.28, .2, .07)), ((.3, -.4, 1.0), (.1, .14, .16)))]
[c.tube((x*.24, y, .75), (x*.24, y, .08), .12, .09, WH, 7) for x in (-1, 1) for y in (-.45, .62)]; [c.cyl((x*.24, y, .06), .11, .1, .12, BK, 7) for x in (-1, 1) for y in (-.45, .62)]
c.sph((0, .5, .62), (.17, .17, .12), '#eda7a7', 7, 5); c.tube((0, .85, 1.2), (0, .98, .6), .03, .025, WH, 5); c.sph((0, .98, .55), (.06, .06, .12), BK, 6, 4)
h = Part('cow_head', (0, -.6, 1.25), 'cow'); h.tube((0, -.5, 1.15), (0, -.8, 1.35), .22, .18, WH, 8); h.box((0, -.95, 1.4), (.38, .42, .42), WH, .1, smooth=True); h.box((0, -1.16, 1.3), (.32, .2, .24), '#f0b3ad', .07, smooth=True); [h.sph((x*.08, -1.27, 1.33), .025, '#7c4540', 5, 4) for x in (-1, 1)]
for x in (-1, 1): h.sph((x*.16, -1.12, 1.5), (.05, .04, .06), '#231712', 6, 5); h.sph((x*.3, -.88, 1.5), (.13, .05, .07), BK, 7, 5); h.tube((x*.13, -.88, 1.6), (x*.2, -.9, 1.75), .04, .015, '#e8dcc0', 5)
finish([c, h], dist=.6)
c = Part('lamp'); c.cyl((0, 0, .9), .06, .05, 1.8, '#3c3f45', 6); c.box((0, 0, 1.95), (.28, .28, .34), '#ffdc80', .02, glow=True); c.box((0, 0, 2.17), (.42, .42, .1), '#3c3f45', .02, top=.5); c.cyl((0, 0, .08), .16, .12, .16, '#3c3f45', 6); finish([c])
c = Part('crate'); c.box((0, 0, .35), (.7, .7, .7), '#b98548', .04); [c.box((0, 0, z), (.76, .76, .1), '#94632f', .02) for z in (.08, .62)]; finish([c])
c = Part('dig'); c.ico((0, 0, .05), (.5, .45, .16), '#8a5a34', 2, .12); [c.ico((math.cos(a)*.45, math.sin(a)*.4, .05), .1, '#a06d40', 1, .1) for a in (0, 1.3, 2.9, 4.4)]; c.box((.1, 0, .2), (.22, .1, .2), '#eaa81f', .02, rot=(20, 30, 10)); finish([c])

# ------------------------------------------------------------ lavoura (célula de 1,25 m)
c = Part('soil'); [c.prism([(-.14+x, .02), (.14+x, .02), (.07+x, .15), (-.07+x, .15)], -.58, .58, '#ffffff') for x in (-.42, -.14, .14, .42)]; c.box((0, 0, .02), (1.2, 1.2, .07), '#dddddd', .02); finish([c], dist=.3, ao=.8)
c = Part('bed')  # moldura de madeira do canteiro 4x4
for s in (-1, 1): c.box((0, s*2.62, .12), (5.4, .16, .28), '#a8713f', .03); c.box((s*2.62, 0, .12), (.16, 5.1, .28), '#9a6538', .03)
for x in (-1, 1):
    for y in (-1, 1): c.box((x*2.62, y*2.62, .2), (.26, .26, .42), '#8b929c', .04)
finish([c], dist=.5)
def leaf(p, a, L, w, z, up, k, base=(0, 0)):
    d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0))*w; b = Vector((*base, z)); m = b+d*L*.55+Vector((0, 0, up)); t = b+d*L+Vector((0, 0, up*.45))
    for pts in ([b, m-s, m+Vector((0, 0, -.02))], [b, m+Vector((0, 0, -.02)), m+s], [m-s, t, m+Vector((0, 0, -.02))], [m+Vector((0, 0, -.02)), t, m+s]):
        fn = (pts[1]-pts[0]).cross(pts[2]-pts[0]).normalized(); fn = fn if fn.z > 0 else -fn; fn = (fn+Vector((0, 0, 1))).normalized(); p.faces.append((pts, [fn]*3, fn, lin(k), True, 1.))
S4 = [(-.3, -.3), (.3, -.28), (-.28, .3), (.3, .3)]
c = Part('sprout'); [[leaf(c, a+x*3, .2, .06, .1, .12, '#8fd04a', (x, y)) for a in (0, 2.1, 4.2)] for x, y in S4]; finish([c], ao=.2)
def wheat(name, h, k, kh, n):
    c = Part(name)
    for i in range(n):
        a = i*2.4; r = .52*math.sqrt((i+.5)/n); x, y = math.cos(a)*r, math.sin(a)*r; lx, ly = random.uniform(-.09, .09), random.uniform(-.09, .09); hh = h*random.uniform(.88, 1.1)
        c.tube((x, y, .08), (x+lx, y+ly, hh), .016, .012, k, 3); leaf(c, a*2, .3, .03, hh*.35, .15, k, (x, y))
        if kh: c.sph((x+lx*1.2, y+ly*1.2, hh+.1), (.055, .055, .16), kh, 5, 4, smooth=False)
    finish([c], ao=.5, dist=.6)
wheat('trigo1', .5, '#9ad04a', None, 16); wheat('trigo2', .95, '#e8be4a', '#ffd34d', 20)
def cab(name, s, kout, kin):
    c = Part(name)
    for x, y in [(0, 0)] if s > .8 else [(0, 0)]:
        for i in range(7): leaf(c, i*.9, .5*s, .2*s, .12, .2*s, kout, (x, y))
        for i in range(6): leaf(c, i*1.05+.4, .36*s, .17*s, .16, .3*s, kin, (x, y))
        c.ico((x, y, .12+.24*s), (.27*s, .27*s, .25*s), '#a6d95e' if s > .8 else '#7fbf45', 2, .05)
    finish([c], ao=.55, dist=.4)
cab('repolho1', .6, '#3f8f3a', '#5bab44'); cab('repolho2', 1.1, '#3f9640', '#74c04c')
def tom(name, h, fr):
    c = Part(name)
    for x, y in ((-.27, -.12), (.27, .12)):
        c.tube((x, y, 0), (x, y, h+.15), .025, .022, '#a8713f', 4)
        for i in range(int(h*9)): z = .2+i*.1; leaf(c, i*2.4+x*5, .34-.1*i/(h*9), .11, z, .06, ('#3f9640', '#57ab45')[i % 2], (x, y))
        for i in range(fr): a = i*2.4+x; c.sph((x+math.cos(a)*.2, y+math.sin(a)*.2, .3+i*.13), .095, '#e23a28', 7, 5); 
    finish([c], ao=.45, dist=.4)
tom('tomate1', .55, 0); tom('tomate2', 1.0, 6)

# ------------------------------------------------------------ insetos (design próprio). |x| grande = pernas, animadas no shader
CH='#eda13f'; CH2='#b8622a'; DKB='#4a2a1e'; BONE='#ecd9a6'
def spear(p, s, y, ky, ty, hz, kz, out, k=CH, r=.06):
    # perna em lança: sobe até um joelho alto e desce em ponta
    a=(s*.18, y, hz); b=(s*out*.62, ky, kz); c=(s*out, ty, 0)
    p.tube(a, b, r, r*.9, k, 5, smooth=False); p.sph(b, r*1.25, DKB, 5, 4, smooth=False); m=tuple(b[i]+(c[i]-b[i])*.45 for i in range(3)); p.tube(b, m, r*1.1, r*.8, CH2, 5, smooth=False); p.tube(m, c, r*.8, .004, BONE, 5, smooth=False)
def scythe(p, s, y, z, L, r=.05, k=CH):
    a=(s*.16, y, z); b=(s*.42, y-.28*L, z+.5*L); c=(s*.26, y-.95*L, z+.12*L); p.tube(a, b, r, r*.9, k, 5, smooth=False); p.sph(b, r*1.2, DKB, 5, 4, smooth=False); p.tube(b, c, r*1.15, .004, BONE, 5, smooth=False)
def jaws(p, y, z, L, w, k=CH2):
    # bico partido: duas lâminas verticais e duas presas laterais
    p.prism([(y, z+.16*L), (y-.55*L, z+.2*L), (y-1.05*L, z-.1*L), (y-.45*L, z+.04*L), (y, z+.02*L)], -w, w, k, 'x'); p.prism([(y, z-.02*L), (y-.45*L, z-.08*L), (y-.9*L, z-.2*L), (y-.4*L, z-.24*L), (y, z-.16*L)], -w*.8, w*.8, DKB, 'x')
    for s in (-1, 1): p.tube((s*w*1.5, y-.1*L, z), (s*w*2.6, y-.55*L, z-.02*L), w*.6, w*.45, k, 5, smooth=False); p.tube((s*w*2.6, y-.55*L, z-.02*L), (s*w*.5, y-1.1*L, z-.08*L), w*.45, .004, BONE, 5, smooth=False)
# guerreiro: aracnídeo alto, quatro lanças e duas foices
c = Part('operario'); c.box((0, .02, .62), (.34, .5, .26), CH, .07, rot=(-8, 0, 0), top=.7); c.sph((0, .38, .72), (.19, .3, .17), CH2, 8, 6, rot=(24, 0, 0), smooth=False)
for i in range(3): c.box((0, .22+i*.14, .84+.03*i), (.3-.05*i, .05, .06), DKB, .01, rot=(20, 0, 0))
c.box((0, -.02, .77), (.14, .42, .05), DKB, .01); c.sph((0, -.3, .62), (.17, .19, .15), CH, 7, 5, smooth=False); jaws(c, -.36, .6, .52, .07)
for s in (-1, 1):
    c.sph((s*.13, -.38, .7), .035, '#ffdf3a', 5, 4, glow=True); spear(c, s, -.08, -.2, -.42, .62, 1.12, .82); spear(c, s, .18, .4, .72, .62, 1.05, .8); scythe(c, s, -.24, .68, .62)
finish([c], dist=.5)
# saltador: esguio, com asas curtas e lâminas longas
c = Part('corredor'); c.box((0, .05, .6), (.2, .6, .18), '#c23d32', .05, rot=(-12, 0, 0), top=.6); c.sph((0, .5, .62), (.12, .36, .11), '#7d2528', 7, 5, rot=(-14, 0, 0), smooth=False); c.sph((0, -.34, .7), (.12, .16, .11), '#dd5a45', 7, 5, smooth=False); jaws(c, -.42, .68, .42, .045, '#7d2528')
for s in (-1, 1):
    c.sph((s*.1, -.42, .76), .035, '#7dfcff', 5, 4, glow=True); c.prism([(-.05, .74), (.4, 1.02), (.95, .86), (.5, .74)], s*.12-.01, s*.12+.01, '#e59a5a', 'x'); spear(c, s, .0, -.1, -.25, .58, .98, .6, '#dd5a45', .042); spear(c, s, .25, .5, .8, .58, 1.1, .62, '#dd5a45', .046); scythe(c, s, -.24, .7, .8, .04, '#dd5a45')
finish([c], dist=.5)
# bombardeiro: abdômen erguido que cospe plasma
c = Part('corrosivo'); c.sph((0, .02, .5), (.34, .4, .26), '#64743a', 8, 6, smooth=False); c.sph((0, .42, .88), (.42, .46, .5), '#86a03c', 9, 7, rot=(-35, 0, 0), smooth=False); c.cyl((0, .2, 1.36), .2, .12, .26, '#3d4528', 7, rot=(30, 0, 0), smooth=False); c.sph((0, .14, 1.48), .12, '#d7ff4a', 7, 5, glow=True)
for a in range(5): c.sph((math.cos(a*.8-1.6+3.14)*.0+(.36 if a % 2 else -.36)*(1-.12*a), .3+a*.12, .8+.1*(a % 3)), .1, '#c6f53c', 6, 4, glow=True)
c.sph((0, -.36, .48), (.18, .2, .16), '#7d9438', 7, 5, smooth=False); jaws(c, -.44, .46, .4, .06, '#3d4528')
for s in (-1, 1):
    c.sph((s*.13, -.44, .56), .035, '#ff7a3c', 5, 4, glow=True)
    for y, t in ((-.2, -.5), (.06, .1), (.3, .72)): spear(c, s, y, y*1.3, t, .5, .82, .88, '#7d9438', .07)
finish([c], dist=.6)
# gigante: besouro-tanque
c = Part('gigante'); SH='#5a3d34'; SH2='#8a5236'; OR='#d0662f'
c.sph((0, 1.4, 1.9), (1.55, 1.75, 1.15), SH, 12, 8, smooth=False)
for i in range(5): c.box((0, .2+i*.58, 3.02-.13*(i-1.6)**2), (2.5-.28*abs(i-1.4), .5, .28), OR if i % 2 else SH2, .1, rot=(-10+i*8, 0, 0), top=.72); [c.tube((s*(.85-.1*abs(i-1.4)), .25+i*.58, 3.0-.13*(i-1.6)**2), (s*(1.1-.1*abs(i-1.4)), .5+i*.58, 3.55-.13*(i-1.6)**2), .13, .01, BONE, 5, smooth=False) for s in (-1, 1)]
c.sph((0, -.4, 1.75), (1.3, 1.0, .95), SH2, 10, 7, smooth=False); c.sph((0, -1.35, 1.5), (.8, .75, .6), SH, 9, 6, smooth=False); [c.box((0, -.55-k*.42, 2.72-k*.2), (2.3-k*.45, .46, .24), (OR, SH2, OR)[k], .09, rot=(20, 0, 0), top=.75) for k in range(3)]; [c.tube((x, -1.5, 2.3), (x*1.25, -2.0, 2.95), .11, .01, BONE, 5, smooth=False) for x in (-.5, 0, .5)]; jaws(c, -1.85, 1.35, 1.5, .24, SH2)
for s in (-1, 1):
    for k in range(3): c.sph((s*(.35+k*.2), -1.95+k*.12, 1.72+k*.1), .09, '#ff5a3c', 6, 4, glow=True)
    for y, t in ((-.6, -1.5), (.6, .7), (1.8, 2.9)): c.tube((s*1.0, y, 1.6), (s*2.1, (y+t)/2, 2.9), .26, .22, SH2, 6, smooth=False); c.sph((s*2.1, (y+t)/2, 2.9), .3, SH, 6, 5, smooth=False); c.tube((s*2.1, (y+t)/2, 2.9), (s*2.55, t*.95, 1.3), .27, .2, OR, 6, smooth=False); c.tube((s*2.55, t*.95, 1.3), (s*2.85, t, 0), .2, .01, BONE, 6, smooth=False)
g = Part('gigante_core', (0, 2.9, 1.9), 'gigante'); g.sph((0, 2.9, 1.9), (.8, .5, .72), '#ff8a2a', 10, 7, glow=True)
finish([c, g], dist=1.6)

# ------------------------------------------------------------ foguetes, comporta, cristais, torreta
CRM='#f0e6cf'; GN='#1f6a64'
c = Part('rocket'); c.cyl((0, 0, 3.6), 1.15, 1.15, 4.0, CRM, 14); c.cyl((0, 0, 6.5), 1.15, .55, 1.8, '#c8413a', 14); c.sph((0, 0, 7.4), (.55, .55, .55), '#c8413a', 12, 6); c.cyl((0, 0, 7.95), .05, .02, .6, '#6b747b', 5)
for z, k in ((1.75, GN), (5.5, GN), (4.9, YL)): c.cyl((0, 0, z), 1.2, 1.2, .3, k, 14)
c.cyl((0, 0, 1.4), .95, 1.15, .5, '#57606a', 14); c.cyl((0, 0, .95), .8, .5, .6, '#3a4048', 12)
c.box((0, -1.1, 3.0), (1.2, .2, 1.9), GN, .05); c.box((0, -1.19, 3.0), (1.0, .08, 1.7), '#2b7d72', .03); c.box((0, -1.24, 3.0), (.05, .03, .9), '#f0c040', .01)
for i in range(4):
    for x in (-1, 1): c.sph((x*.14, -1.25, 2.85+i*.19), (.12, .025, .055), '#f0c040', 6, 4, rot=(0, -x*35, 0))
for x in (-.55, .55): c.cyl((x*1.0, -1.02, 4.45), .17, .17, .1, '#6fc6dc', 8, rot=(90, 0, 0), glow=True)
for i in range(4):
    a = i*math.pi/2+.785; x, y = math.cos(a), math.sin(a); c.tube((x*1.05, y*1.05, 2.2), (x*2.0, y*2.0, .2), .17, .13, '#c8413a', 6); c.tube((x*1.0, y*1.0, 1.4), (x*1.9, y*1.9, .3), .07, .07, '#57606a', 5); c.cyl((x*2.0, y*2.0, .1), .32, .28, .18, '#3a4048', 8)
finish([c], dist=1.2)
c = Part('pad'); c.cyl((0, 0, .06), 3.1, 3.0, .12, '#6a686f', 8, smooth=False); c.cyl((0, 0, .13), 2.5, 2.5, .03, YL, 24, smooth=False); c.cyl((0, 0, .15), 2.25, 2.25, .03, '#55535b', 24, smooth=False); [c.cyl((math.cos(a*.785+.39)*2.8, math.sin(a*.785+.39)*2.8, .2), .1, .08, .16, '#ffb02e', 6, glow=True) for a in range(8)]; finish([c], dist=.5)
# cápsula de entrega quadrada com quatro propulsores de canto
c = Part('pod'); c.box((0, 0, 1.45), (1.9, 1.9, 1.7), '#d9dde0', .1); c.box((0, 0, 1.45), (1.96, 1.96, .34), YL, .03); c.box((0, 0, 2.36), (1.5, 1.5, .18), '#57606a', .05); c.box((0, -.97, 1.45), (1.1, .08, 1.3), GN, .04); c.box((0, -1.02, 1.45), (.07, .05, 1.1), '#f0c040', .01); c.cyl((0, 0, 2.55), .16, .1, .2, '#ff5a36', 7, glow=True)
for x in (-1, 1):
    for y in (-1, 1): c.box((x*1.05, y*1.05, 1.5), (.42, .42, 1.3), '#57606a', .06); c.cyl((x*1.05, y*1.05, .66), .26, .15, .4, '#33383f', 8); c.tube((x*.95, y*.95, .9), (x*1.35, y*1.35, .1), .06, .06, '#8b929c', 5); c.cyl((x*1.38, y*1.38, .05), .2, .17, .1, '#33383f', 7); c.box((x*1.05, y*1.05, 2.0), (.45, .45, .14), '#c8413a', .03)
finish([c], dist=.9)
c = Part('airlock')  # passagem ao longo de X
for s in (-1, 1):
    c.box((0, s*2.9, .5), (2.2, .95, 1.0), '#565b68', .14); c.box((0, s*2.95, 2.2), (1.0, .7, 3.6), '#757b89', .12); c.box((0, s*2.55, 2.0), (.5, .1, 2.8), '#7dffa0', .02, glow=True)
    for x in (-.52, .52): c.box((x, s*2.95, 2.0), (.06, .5, 2.9), YL, .02); [c.box((x*1.07, s*2.95, .95+k*.6), (.03, .48, .2), '#2c2a28', 0, rot=(35, 0, 0)) for k in range(4)]
    c.cyl((0, s*2.95, 4.15), .16, .1, .3, '#ffa21f', 7, glow=True)
c.box((0, 0, 3.95), (.55, 6.4, .42), '#565b68', .1); c.box((0, 0, 4.17), (.2, 5.0, .06), '#7dffa0', .01, glow=True); c.box((0, 0, .03), (3.6, 4.8, .06), '#4a4e58', .01)
for x in (-1.5, 1.5): c.box((x, 0, .07), (.18, 4.6, .03), YL, 0)
for x in (-.9, 0, .9):
    for s in (-1, 1): c.box((x, s*.32, .07), (.14, .8, .03), '#7dffa0', 0, rot=(0, 0, s*40), glow=True)
finish([c], dist=1.3)
c = Part('crystal'); c.ico((0, 0, .12), (.62, .55, .26), '#5c5d74', 2, .12)
for x, y, h, r, tx, ty in ((0, 0, 1.25, .2, .05, 0), (.28, .08, .85, .15, .3, .1), (-.27, .05, .95, .16, -.32, .05), (.05, -.27, .7, .13, .05, -.3), (-.05, .26, .7, .13, -.1, .3)):
    b = Vector((x, y, .1)); t = b+Vector((tx*.8, ty*.8, h*.72)); e = b+Vector((tx*1.05, ty*1.05, h)); c.tube(b, t, r, r*.9, '#35c9ff', 6, smooth=False, glow=True); c.tube(t, e, r*.9, .005, '#a8f2ff', 6, smooth=False, glow=True)
finish([c], dist=.5)
c = Part('turret'); c.cyl((0, 0, .1), .62, .55, .2, '#57606a', 8, smooth=False); [c.tube((math.cos(a)*.25, math.sin(a)*.25, .6), (math.cos(a)*.7, math.sin(a)*.7, .08), .07, .06, YL, 5) for a in (.5, 2.6, 4.7)]; c.cyl((0, 0, .6), .2, .17, .7, '#3a4048', 8); h = Part('turret_head', (0, 0, 1.0), 'turret'); h.box((0, .05, 1.15), (.5, .7, .42), YL, .08); h.box((0, .05, 1.38), (.3, .4, .1), '#3a4048', .03); [h.cyl((x, -.55, 1.15), .06, .06, .6, '#3a4048', 7, rot=(90, 0, 0)) for x in (-.13, .13)]; h.sph((0, -.3, 1.3), .07, '#ff5a36', 6, 4, glow=True); finish([c, h], dist=.5)
# armas a pé e exotraje: cano para a frente (-Y)
W = Part('shotgun'); W.box((0, .1, .0), (.055, .34, .1), '#3b4148', .015); W.cyl((0, -.35, .03), .024, .024, .62, '#57606a', 7, rot=(90, 0, 0)); W.cyl((0, -.28, -.025), .02, .02, .48, '#3b4148', 6, rot=(90, 0, 0)); W.box((0, -.3, -.03), (.07, .2, .07), '#a8632e', .02); W.box((0, .4, -.05), (.05, .32, .11), '#a8632e', .025, rot=(10, 0, 0)); W.box((0, .18, -.1), (.04, .06, .13), '#a8632e', .01, rot=(-15, 0, 0)); [W.cyl((.04, .02+i*.045, .02), .014, .014, .03, '#d8413a', 5, rot=(0, 90, 0)) for i in range(4)]; finish([W], ground=False)
W = Part('laser'); W.box((0, .08, .0), (.09, .46, .13), '#e8ecef', .03); W.box((0, .1, .085), (.05, .3, .05), '#2b7d72', .015); W.cyl((0, -.32, .0), .05, .035, .4, '#3b4148', 8, rot=(90, 0, 0)); [W.cyl((0, -.2-i*.1, .0), .062, .062, .025, '#ff4a6a', 8, rot=(90, 0, 0), glow=True) for i in range(3)]; W.cyl((0, -.54, 0), .03, .045, .06, '#ff8aa0', 7, rot=(90, 0, 0), glow=True); W.box((0, .36, -.02), (.06, .14, .14), '#3b4148', .02); W.box((0, .14, -.12), (.045, .06, .14), '#3b4148', .01, rot=(-15, 0, 0)); finish([W], ground=False)
W = Part('driller'); W.box((0, .1, .0), (.16, .34, .18), '#f2b632', .04); W.cyl((0, -.12, 0), .07, .09, .12, '#57606a', 8, rot=(90, 0, 0)); W.tube((0, -.18, 0), (0, -.66, 0), .075, .008, '#c7d0d6', 7, smooth=False); W.tube((0, -.3, 0), (0, -.34, 0), .075, .068, '#59d8ff', 7, glow=True); W.tube((-.14, .12, .04), (.14, .12, .04), .022, .022, '#3b4148', 5); W.box((0, .3, .0), (.1, .08, .14), '#3b4148', .02); finish([W], ground=False)
W = Part('suit'); W.box((0, .28, 1.2), (.38, .2, .46), '#e8ecef', .06); [W.cyl((x*.1, .41, 1.2), .07, .07, .42, '#ff8a3a', 8) for x in (-1, 1)]; W.box((0, .28, 1.46), (.24, .14, .06), '#59d8ff', .01, glow=True); [W.tube((x*.17, .2, 1.4), (x*.16, -.17, 1.3), .03, .03, '#e8ecef', 5) for x in (-1, 1)]; W.box((0, -.19, 1.16), (.2, .05, .14), '#e8ecef', .02); W.box((0, -.22, 1.16), (.1, .02, .05), '#7dffa0', 0, glow=True); W.cyl((0, 0, 1.43), .2, .23, .07, '#e8ecef', 12); finish([W], ground=False)
W = Part('pick'); W.tube((0, 0, 0), (0, 0, 1.0), .024, .024, '#a8713a', 6); W.tube((0, 0, .98), (0, -.36, .84), .05, .008, '#aab4ba', 5); W.tube((0, 0, .98), (0, .32, .88), .05, .02, '#aab4ba', 5); finish([W], ground=False)

# destroços fora da redoma: satélite e nave caídos, meio enterrados
def cratera(c, r):
    for i in range(9):
        a = i*.698+.2; c.ico((math.cos(a)*r, math.sin(a)*r*.9, .05), (.34+.1*(i % 3), .28, .2+.05*(i % 2)), ('#7a7b92', '#686a82')[i % 2], 1, .16)
    c.cyl((0, 0, .03), r*.98, r*.8, .05, '#3f4054', 12, smooth=False)
c = Part('satelite'); cratera(c, 1.25); R1 = (12, -24, 20)
c.box((0, 0, .72), (.95, .85, 1.15), '#e0a632', .07, rot=R1); c.box((.03, .0, .98), (1.0, .9, .1), '#8b929c', .02, rot=R1); c.box((-.2, 0, .36), (1.0, .9, .1), '#8b929c', .02, rot=R1)
c.tube((.35, 0, .85), (.95, .15, .95), .05, .05, '#57606a', 6); c.box((1.4, .22, 1.02), (1.15, .72, .06), '#2f5fc4', .01, rot=(14, -10, 10)); [c.box((1.0+k*.27, .15+k*.05, 1.0+k*.045), (.035, .74, .08), '#c7d3e6', 0, rot=(14, -10, 10)) for k in range(4)]
c.tube((-.4, -.1, .6), (-.8, -.35, .35), .05, .05, '#57606a', 6); c.box((-1.15, -.6, .24), (.8, .7, .06), '#2f5fc4', .01, rot=(-14, 22, 28)); c.box((-1.15, -.6, .25), (.04, .72, .08), '#c7d3e6', 0, rot=(-14, 22, 28)); c.box((-.75, -1.15, .12), (.45, .36, .05), '#274f9f', .01, rot=(8, 6, 60))
c.tube((.25, .05, 1.3), (.42, -.06, 1.62), .04, .04, '#57606a', 5); c.cyl((.5, -.14, 1.78), .1, .46, .2, '#eef1f3', 12, rot=(24, 32, 0)); c.cyl((.56, -.2, 1.9), .02, .02, .34, '#ff5a36', 5, rot=(24, 32, 0), glow=True); c.cyl((-.05, -.46, .85), .13, .13, .08, '#59d8ff', 8, rot=(90, 0, 0), glow=True)
finish([c], dist=.9)
c = Part('nave'); cratera(c, 2.0); R2 = (0, 78, 24); d = Vector((math.cos(math.radians(24)), math.sin(math.radians(24)), .22)).normalized(); P0 = lambda s, z=0: tuple(Vector((0, 0, .95+z))+d*s)
c.tube(P0(-1.5), P0(.9), .92, .98, '#e6e1d4', 12); c.tube(P0(.9), P0(2.0), .98, .42, '#d8692e', 12); c.tube(P0(2.0), P0(2.35), .42, .1, '#57606a', 10); c.tube(P0(-.55), P0(-.2), 1.01, 1.02, '#2b7d72', 12); c.tube(P0(.55), P0(.75), 1.03, 1.03, '#f2b632', 12)
c.tube(P0(-1.5), P0(-1.95), .8, .62, '#3a4048', 12); c.tube(P0(-1.9), P0(-2.3), .42, .62, '#57606a', 10); c.tube(P0(-2.05), P0(-2.32), .3, .44, '#ff8a3a', 10, glow=True)
c.sph(P0(1.0, .72), (.5, .36, .3), '#7fe0f5', 10, 6, rot=(0, 0, 24), glow=True); c.box(P0(.95, .6), (.95, .78, .2), '#57606a', .05, rot=(0, -12, 24))
n2 = Vector((-d.y, d.x, 0)).normalized()
for s, L, z in ((1, 1.5, .15), (-1, .75, -.2)):
    b = Vector(P0(-.9)); e = b+n2*s*(.8+L)+Vector((-.35, 0, z-.35)); c.tube(b+n2*s*.7, e, .34, .12, '#d8692e', 5, smooth=False); c.tube(tuple(e-d*.45), tuple(e+d*.35), .12, .1, '#57606a', 7)
b = Vector(P0(-1.15, .8)); c.tube(tuple(b), tuple(b+Vector((-.5, -.2, .85))), .28, .1, '#2b7d72', 5, smooth=False)
for s, z in ((.1, .55), (-.15, .1), (-1.0, .35)): q = Vector(P0(s, z))-n2*.82; c.box(tuple(q), (.42, .12, .34), '#2c2a28', .02, rot=(0, -12, 24)); c.box(tuple(q-n2*.05), (.24, .05, .1), '#ffb02e', 0, rot=(20, -12, 24), glow=True)
c.box((1.5, -1.5, .18), (.7, .5, .07), '#e6e1d4', .02, rot=(18, 10, 40)); c.box((-.6, 1.75, .2), (.55, .45, .4), '#6b747b', .04, rot=(8, 14, 30)); c.cyl((-1.7, -1.3, .16), .2, .2, .5, '#57606a', 8, rot=(90, 0, 50))
finish([c], dist=1.1)

# plantas que liberam com o nível: milho, abóbora e as duas alienígenas
def milho(nome, h, n, espiga):
    c = Part(nome)
    for i in range(n):
        x, y = (-.2, .22)[i % 2], (.18, -.2)[i % 2]; c.tube((x, y, 0), (x*.9, y*.9, h), .045, .025, '#6fae3a', 5)
        for k in range(4):
            a = k*1.9+i; z = h*(.25+k*.19); q = (x+math.cos(a)*.34, y+math.sin(a)*.34, z+.1); c.tube((x, y, z), q, .05, .03, '#58a03a', 4, smooth=False); c.tube(q, (q[0]+math.cos(a)*.13, q[1]+math.sin(a)*.13, z-.06), .03, .004, '#6fb845', 4, smooth=False)
        if espiga:
            for s in (1, -1): c.sph((x+s*.1, y-.05, h*(.6+.12*s)), (.085, .085, .2), '#ffd23f', 7, 6, rot=(0, s*18, 0)); c.cyl((x+s*.085, y-.05, h*(.6+.12*s)-.13), .1, .05, .17, '#8ccb55', 6, rot=(0, s*18, 0))
            c.tube((x*.9, y*.9, h), (x*.9, y*.9, h+.2), .02, .05, '#e0c070', 5)
    finish([c])
milho('milho1', .55, 2, 0); milho('milho2', 1.15, 2, 1)
def abobora(nome, r, fruto):
    c = Part(nome)
    for k in range(5):
        a = k*1.257; q = (math.cos(a)*r, math.sin(a)*r, .2); c.tube((0, 0, .08), q, .035, .02, '#4c8f35', 4); c.ico((q[0], q[1], .24), (.19, .19, .05), ('#58a03a', '#4a9038')[k % 2], 1, .1)
    if fruto:
        for k in range(8): a = k*.785; c.sph((math.cos(a)*.13, math.sin(a)*.13-.02, .28), (.19, .19, .25), ('#f08a24', '#e6761a')[k % 2], 7, 6)
        c.tube((0, -.02, .5), (.05, -.04, .68), .05, .03, '#5d8a36', 5)
    finish([c])
abobora('abobora1', .36, 0); abobora('abobora2', .46, 1)
def lumina(nome, h, aberta):
    c = Part(nome)
    for k in range(3):
        a = k*2.09+.4; b = (math.cos(a)*.14, math.sin(a)*.14, 0); q = (math.cos(a)*.26, math.sin(a)*.26, h*(.72+.14*k)); c.tube(b, q, .05, .03, '#3a3f9a', 5)
        if aberta:
            c.ico((q[0], q[1], q[2]+.1), (.13, .13, .17), '#5ff0ff', 1, .05, glow=True)
            for j in range(5): e = j*1.257; c.tube((q[0], q[1], q[2]), (q[0]+math.cos(e)*.2, q[1]+math.sin(e)*.2, q[2]+.06), .06, .005, '#a070ff', 4, smooth=False)
        else: c.ico((q[0], q[1], q[2]+.04), (.08, .08, .12), '#7a66e0', 1)
        c.tube((b[0], b[1], .1), (math.cos(a+.9)*.36, math.sin(a+.9)*.36, .2), .07, .01, '#4b55c0', 4, smooth=False)
    finish([c])
lumina('lumina1', .4, 0); lumina('lumina2', .85, 1)
def voracea(nome, k, aberta):
    c = Part(nome); c.tube((0, .05, 0), (.06, 0, .5*k), .1*k, .07*k, '#7a2f6a', 7); c.tube((.06, 0, .5*k), (0, -.1*k, .8*k), .07*k, .09*k, '#8f3a78', 7)
    for j in range(5): a = j*1.257+.3; c.tube((0, 0, .06), (math.cos(a)*.42*k, math.sin(a)*.42*k, .22*k), .09*k, .01, ('#4f8f4a', '#3f7a52')[j % 2], 4, smooth=False)
    ab = 32 if aberta else 8
    c.sph((0, -.2*k, .86*k), (.25*k, .3*k, .1*k), '#c93b62', 9, 5, rot=(ab*.5, 0, 0)); c.sph((0, -.17*k, 1.0*k), (.25*k, .3*k, .12*k), '#e0557a', 9, 5, rot=(-ab, 0, 0))
    if aberta:
        c.sph((0, -.2*k, .93*k), (.17*k, .2*k, .06*k), '#ffb02e', 8, 5, glow=True)
        for j in range(7): x = (j-3)*.07*k; y = -.2*k-math.sqrt(max(0, (.27*k)**2-x*x)); c.cyl((x, y, .93*k), .025, .002, .11, '#fff4d8', 4)
    finish([c])
voracea('voracea1', .6, 0); voracea('voracea2', 1.0, 1)

# tanque de água: caixa elevada, régua de nível e torneira virada para a lavoura
c = Part('watertank'); [c.tube((x*.85, y*.85, 0), (x*.7, y*.7, 1.25), .09, .08, '#8a5a30', 6) for x in (-1, 1) for y in (-1, 1)]
[c.box((0, y*.8, .62), (1.7, .07, .1), '#a06a3a', .01) for y in (-1, 1)]; c.cyl((0, 0, 1.3), 1.14, 1.14, .14, '#94632f', 14, smooth=False)
c.cyl((0, 0, 2.05), 1.04, 1.1, 1.4, '#4aa3c7', 16); [c.cyl((0, 0, z), 1.13, 1.13, .09, '#d7e2e6', 16) for z in (1.5, 2.08, 2.68)]; c.cyl((0, 0, 2.95), 1.2, .12, .5, '#e8ecee', 16, smooth=False); c.sph((0, 0, 3.22), .12, '#f0a81e', 8, 6)
c.box((0, -1.08, 2.05), (.22, .1, 1.0), '#8ff0ff', .02, glow=True); c.tube((0, -.8, 1.24), (0, -1.25, 1.24), .08, .08, '#57606a', 7); c.tube((0, -1.25, 1.28), (0, -1.25, .98), .09, .07, '#57606a', 7); c.cyl((0, -1.0, 1.4), .14, .14, .05, '#e8402c', 8)
c.cyl((0, -1.25, .22), .42, .5, .44, '#a9b8c2', 12); c.cyl((0, -1.25, .43), .43, .43, .04, '#5cc4ff', 12, glow=True); finish([c], dist=1.1)
# galinheiro
c = Part('coop'); c.box((0, 0, .95), (2.3, 1.7, 1.2), '#d98a3c', .05); [c.box((x, y, .25), (.16, .16, .5), '#7c4a26', .02) for x in (-1, 1) for y in (-.7, .7)]
c.prism([(-1.45, 1.5), (1.45, 1.5), (0, 2.45)], -1.05, 1.05, '#c0392e'); c.box((-.75, 0, 2.02), (1.75, 2.2, .09), '#a62f26', .01, rot=(0, -33, 0)); c.box((.75, 0, 2.02), (1.75, 2.2, .09), '#a62f26', .01, rot=(0, 33, 0))
c.box((0, -.86, .88), (.62, .06, .8), '#3a2413', .01); [c.box((x, -.87, 1.05), (.42, .05, .36), '#ffe08a', .01, glow=True) for x in (-.78, .78)]; c.box((0, -1.45, .28), (.56, 1.3, .07), '#94632f', .01, rot=(-26, 0, 0)); [c.box((0, -1.0-k*.3, .48-k*.15), (.56, .06, .06), '#6b4226', 0, rot=(-26, 0, 0)) for k in range(4)]
c.box((1.5, .1, .5), (.72, 1.2, .42), '#b9793a', .03); c.box((1.5, .1, .73), (.6, 1.06, .06), '#f2d98a', .01); finish([c], dist=1.0)
c = Part('hen'); c.sph((0, .03, .36), (.2, .27, .2), '#fbf3e4', 8, 6); c.tube((0, -.14, .42), (0, -.22, .62), .13, .09, '#fbf3e4', 7); c.sph((0, -.23, .66), .11, '#fbf3e4', 7, 6); c.cyl((0, -.36, .65), .05, .005, .13, '#f0a020', 5, rot=(90, 0, 0)); c.box((0, -.22, .79), (.04, .17, .1), '#e0362a', .01); c.sph((0, -.31, .56), (.03, .03, .06), '#e0362a', 5, 4)
c.tube((0, .2, .42), (0, .42, .62), .14, .05, '#e9dcc4', 6, smooth=False); [c.sph((x*.19, .05, .38), (.05, .18, .12), '#eaddc6', 6, 5) for x in (-1, 1)]; [c.sph((x*.085, -.29, .69), .018, '#1c1410', 4, 3) for x in (-1, 1)]; [c.tube((x*.08, .02, .2), (x*.08, 0, 0), .02, .03, '#f0a020', 4) for x in (-1, 1)]; finish([c])
c = Part('chick'); c.sph((0, .02, .15), (.12, .14, .12), '#ffd84a', 8, 6); c.sph((0, -.08, .28), .095, '#ffe06a', 7, 6); c.cyl((0, -.18, .27), .03, .004, .07, '#f08a20', 5, rot=(90, 0, 0)); [c.sph((x*.06, -.155, .31), .014, '#1c1410', 4, 3) for x in (-1, 1)]; [c.tube((x*.045, 0, .05), (x*.045, 0, 0), .012, .018, '#f08a20', 4) for x in (-1, 1)]; finish([c])
# robô ajudante: barril sobre esteiras, olho de luz, cesto nas costas
c = Part('helper'); [c.box((x*.36, 0, .2), (.22, .86, .36), '#33383f', .09) for x in (-1, 1)]; [c.cyl((x*.48, y, .19), .12, .12, .05, '#8b929c', 9, rot=(0, 90, 0)) for x in (-1, 1) for y in (-.25, .25)]
c.cyl((0, 0, .72), .38, .42, .72, '#2f9e8f', 12); c.cyl((0, 0, .5), .41, .42, .1, '#f4ead2', 12); c.cyl((0, 0, 1.1), .4, .3, .08, '#57606a', 12); c.sph((0, 0, 1.26), (.33, .31, .24), '#f4ead2', 10, 7); c.sph((0, -.25, 1.28), (.16, .1, .12), '#26313a', 8, 6); c.sph((0, -.33, 1.28), .075, '#7dffd0', 8, 6, glow=True)
c.tube((.16, .05, 1.42), (.2, .05, 1.72), .02, .02, '#57606a', 5); c.sph((.2, .05, 1.75), .055, '#ffb02e', 6, 5, glow=True); c.box((0, .5, .8), (.6, .3, .5), '#b98548', .04); c.box((0, .5, 1.06), (.66, .36, .07), '#94632f', .02)
l = Part('helper_arm', (0, 0, .85), 'helper'); [l.tube((x*.42, 0, .88), (x*.52, -.3, .62), .07, .06, '#8b929c', 6) for x in (-1, 1)]; [l.tube((x*.52, -.3, .62), (x*.38, -.62, .56), .06, .05, '#57606a', 6) for x in (-1, 1)]; [l.box((x*.36, -.7, .55), (.14, .2, .1), '#f0a81e', .02) for x in (-1, 1)]
finish([c, l])
c = Part('sign'); c.cyl((0, 0, .5), .06, .05, 1.0, '#7c4a26', 6); c.box((0, -.04, 1.15), (1.15, .09, .66), '#f4ead2', .03); c.box((0, -.02, 1.15), (1.27, .06, .78), '#94632f', .03); c.cyl((0, -.1, 1.15), .2, .2, .05, '#f5b82e', 12, rot=(90, 0, 0)); c.box((0, -.13, 1.15), (.06, .03, .24), '#8a5a10', 0); finish([c])

# veículo de exploração: chassi aberto de quatro rodas, gaiola, cilindros de ar atrás e faróis
c = Part('rover'); c.box((0, .05, .62), (1.25, 2.3, .26), '#e07a2a', .08); c.box((0, -.95, .78), (1.15, .75, .3), '#f0913a', .1, top=.85); c.box((0, 1.0, .82), (1.2, .62, .34), '#b85a1c', .06); c.box((0, 0, .46), (.9, 2.5, .16), '#3a4048', .03)
c.box((0, .3, .86), (.62, .5, .14), '#2f3a42', .04); c.box((0, .56, 1.2), (.62, .12, .62), '#2f3a42', .05); c.box((0, -.52, 1.0), (.9, .16, .24), '#26313a', .04); c.box((0, -.44, 1.04), (.5, .02, .12), '#7dffd0', 0, glow=True); c.tube((0, -.38, .98), (0, -.2, 1.14), .03, .03, '#57606a', 5); c.cyl((0, -.17, 1.16), .17, .17, .04, '#26313a', 10, rot=(60, 0, 0))
for x in (-1, 1):
    c.tube((x*.56, -.55, .8), (x*.5, -.3, 1.95), .045, .045, '#f4ead2', 6); c.tube((x*.5, -.3, 1.95), (x*.5, .7, 1.95), .045, .045, '#f4ead2', 6); c.tube((x*.5, .7, 1.95), (x*.56, .95, .85), .045, .045, '#f4ead2', 6)
    c.cyl((x*.34, -1.34, .8), .13, .13, .08, '#fff2b0', 10, rot=(90, 0, 0), glow=True); c.cyl((x*.27, 1.05, 1.32), .2, .2, .86, '#3fb4d8', 12); c.sph((x*.27, 1.05, 1.76), (.2, .2, .1), '#e8ecef', 10, 5); c.cyl((x*.27, 1.05, 1.3), .21, .21, .07, '#e8ecef', 12); c.box((x*.45, 1.34, .72), (.2, .05, .1), '#ff4a35', .01, glow=True)
    for y in (-.85, .85): c.box((x*.7, y, .6), (.3, .1, .1), '#57606a', .02); c.box((x*.86, y, .99), (.44, .86, .07), '#e07a2a', .03)
c.tube((-.5, -.3, 1.95), (.5, -.3, 1.95), .045, .045, '#f4ead2', 6); c.tube((-.5, .7, 1.95), (.5, .7, 1.95), .045, .045, '#f4ead2', 6); [c.box((x, -.34, 2.05), (.2, .08, .12), '#fff2b0', .02, glow=True) for x in (-.3, 0, .3)]; c.tube((.5, .9, 1.9), (.56, 1.0, 2.9), .015, .01, '#57606a', 4); c.sph((.56, 1.0, 2.92), .05, '#ff5a36', 6, 4, glow=True)
W = []
for n, x, y in (('FL', 1, -.85), ('FR', -1, -.85), ('BL', 1, .85), ('BR', -1, .85)):
    w = Part('rover_w'+n, (x*.88, y, .44), 'rover'); w.cyl((x*.88, y, .44), .44, .44, .36, '#2b2a2e', 14, rot=(0, 90, 0)); w.cyl((x*.88, y, .44), .25, .25, .4, '#c9cfd4', 10, rot=(0, 90, 0))
    for k in range(10): a = k*.628; w.box((x*.88, y+math.cos(a)*.44, .44+math.sin(a)*.44), (.38, .1, .09), '#3c3a40', .01, rot=(math.degrees(a), 0, 0))
    W.append(w)
finish([c]+W, dist=1.0)
# ninho: monte orgânico com bocas acesas, costelas de quitina e casulos
c = Part('nest')
for k, (r, z, s) in enumerate(((2.5, .25, .9), (2.05, .95, .85), (1.5, 1.7, .75), (.9, 2.4, .6))):
    m = 11-k*2
    for j in range(m): a = j*6.283/m+k*.5; c.ico((math.cos(a)*r*.72, math.sin(a)*r*.72, z), (s, s, s*.8), ('#6d3f52', '#5a3348', '#7c4a50')[(j+k) % 3], 1, .18)
c.sph((0, 0, 1.0), (1.7, 1.7, 1.9), '#54304a', 12, 8)
for j, (a, z, r) in enumerate(((-1.57, .75, 1.95), (-.3, .95, 1.85), (1.1, .8, 1.95), (2.5, .9, 1.9), (3.9, 1.1, 1.75), (-1.1, 2.0, 1.2), (1.9, 2.1, 1.15))):
    q = (math.cos(a)*r, math.sin(a)*r, z); f = .5 if z < 1.5 else .32; c.sph(q, (f, f, f*.95), '#2a1626', 10, 7); q2 = (math.cos(a)*(r+.2), math.sin(a)*(r+.2), z); c.sph(q2, (f*.72, f*.72, f*.72), '#ff7a2a', 9, 6, glow=True)
for j in range(7): a = j*.897+.45; c.tube((math.cos(a)*2.5, math.sin(a)*2.5, 0), (math.cos(a)*2.3, math.sin(a)*2.3, 1.5), .2, .15, '#d9b98a', 6); c.tube((math.cos(a)*2.3, math.sin(a)*2.3, 1.5), (math.cos(a)*1.2, math.sin(a)*1.2, 3.1+.3*(j % 2)), .15, .015, '#efd9ae', 6)
for j in range(9): a = j*.698+.2; r = 3.1+.35*(j % 3); c.sph((math.cos(a)*r, math.sin(a)*r, .2), (.26, .26, .34), ('#c6e04a', '#b9d04a')[j % 2], 7, 5, glow=j % 3 == 0)
c.cyl((0, 0, .03), 3.7, 3.3, .06, '#4a2f48', 18, smooth=False); finish([c], dist=1.3)
# cocho das vacas: água de um lado, ração do outro
c = Part('trough'); c.box((0, 0, .3), (3.0, .8, .12), '#8a5a30', .02); [c.box((0, y, .5), (3.0, .09, .44), '#a8713a', .02) for y in (-.37, .37)]; [c.box((x, 0, .5), (.1, .8, .44), '#94632f', .02) for x in (-1.45, 0, 1.45)]; [c.box((x, y, .14), (.14, .14, .3), '#6b4226', .01) for x in (-1.2, 1.2) for y in (-.3, .3)]
g = Part('trough_agua', (0, 0, 0), 'trough'); g.box((.73, 0, .58), (1.34, .66, .06), '#55c4f5', .005, glow=True)
f = Part('trough_racao', (0, 0, 0), 'trough'); [f.ico((-1.25+k*.17, (-.14, .12, -.02)[k % 3], .6), (.17, .2, .13), ('#e6b84a', '#d19a34', '#f0cc66')[k % 3], 1, .15) for k in range(7)]; finish([c, g, f], dist=.8)

n = {o.name: sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects}
print('TRIS', n)
args = dict(filepath=os.path.join(ROOT, 'assets', 'models.glb'), export_format='GLB', export_yup=True, export_texcoords=False, export_animations=False)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
if 'export_vertex_color' in props: args.update(export_vertex_color='ACTIVE', export_all_vertex_colors=False)
elif 'export_colors' in props: args['export_colors'] = True
bpy.ops.export_scene.gltf(**args)
