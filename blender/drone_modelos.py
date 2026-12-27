"""Modelos do simulador de drone. Tudo ficticio, sem marcas. Frente = +Y do Blender (-Z no jogo).
   uso: python blender/drone_modelos.py <saida.glb> <caixas.json>"""
import bpy, bmesh, sys, math, json, random
from mathutils import Vector, Matrix, Euler
SAIDA, CAIXAS = sys.argv[1:3]; pi = math.pi; R = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene
TEX = {'pint': 2.4, 'tijolo': 2., 'reboco': 3., 'telha': 2.2, 'madeira': 2.}
mats = {n: bpy.data.materials.new(n) for n in TEX}; ORD = list(TEX)
VD, VE, AR, PT, FE, VI, BR, AM, VM, LO = (.115, .135, .07), (.075, .09, .05), (.27, .23, .15), (.018, .018, .02), (.12, .12, .12), (.012, .018, .024), (.62, .61, .57), (.62, .42, .05), (.42, .05, .035), (.2, .2, .13)
class Peca:
    """malha em construcao; camo=1 liga a camuflagem no shader (alfa da cor)"""
    def __init__(s, nome, orig=(0, 0, 0), pai=None, passo=.7, chao=True): s.n, s.o, s.pai, s.passo, s.chao = nome, Vector(orig), pai, passo, chao; s.b = bmesh.new(); s.c = s.b.verts.layers.float_color.new('Base'); s.cx = []; s.T = Matrix()
    def junta(s, t, mat, cor, camo, M=None, bev=0):
        if bev: bmesh.ops.bevel(t, geom=list(t.edges), offset=bev, segments=1, affect='EDGES', clamp_overlap=True)
        t.transform(s.T @ (M or Matrix())); mp = {}
        for v in t.verts: k = s.b.verts.new(v.co-s.o); k[s.c] = (*cor, camo); mp[v] = k
        for f in t.faces:
            try: g = s.b.faces.new([mp[v] for v in f.verts]); g.material_index = ORD.index(mat); g.smooth = f.smooth
            except ValueError: pass
        t.free()
    def cubo(s, c, t, cor=VD, mat='pint', bev=.02, rot=(0, 0, 0), camo=0, col=False):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=t, verts=b.verts); s.junta(b, mat, cor, camo, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4(), min(bev, min(t)*.3))
        if col: s.cx.append([round(v, 2) for v in (*c, *t)])
    def tubo(s, a, b, r, cor=FE, r2=None, n=10, mat='pint', camo=0, bev=0):
        a, b = Vector(a), Vector(b); d = b-a; t = bmesh.new(); bmesh.ops.create_cone(t, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
        for f in t.faces: f.smooth = len(f.verts) == 4 and n > 6
        if bev: bmesh.ops.bevel(t, geom=[e for e in t.edges if any(len(f.verts) > 4 for f in e.link_faces)], offset=bev, segments=1, affect='EDGES')
        s.junta(t, mat, cor, camo, Matrix.Translation((a+b)/2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    def bola(s, c, t, cor=VD, mat='pint', camo=0, seg=10):
        b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=seg*2//3, radius=1); bmesh.ops.scale(b, vec=t, verts=b.verts)
        for f in b.faces: f.smooth = True
        s.junta(b, mat, cor, camo, Matrix.Translation(c))
    def prisma(s, perfil, x0, x1, cor=VD, mat='pint', bev=.03, camo=0, enc=0):
        """perfil (y,z) esticado em x; enc = quanto o topo entra"""
        t = bmesh.new(); zs = [p[1] for p in perfil]; za, zb = min(zs), max(zs); q = lambda z: enc*(z-za)/(zb-za)
        A = [t.verts.new((x0+q(z), y, z)) for y, z in perfil]; B = [t.verts.new((x1-q(z), y, z)) for y, z in perfil]; n = len(perfil); t.faces.new(A); t.faces.new(B[::-1])
        for i in range(n): t.faces.new((A[(i+1) % n], A[i], B[i], B[(i+1) % n]))
        bmesh.ops.recalc_face_normals(t, faces=t.faces); s.junta(t, mat, cor, camo, None, bev)
    def fim(s):
        b = s.b
        for _ in range(5):
            e = [e for e in b.edges if e.calc_length() > s.passo]
            if not e: break
            bmesh.ops.subdivide_edges(b, edges=e, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4]); b.normal_update(); u = b.loops.layers.uv.new('UV')
        for f in b.faces:
            n = f.normal; k = max(range(3), key=lambda i: abs(n[i])+(.12 if i == 2 else 0)); e = TEX[ORD[f.material_index]]
            for l in f.loops: p = l.vert.co+s.o; l[u].uv = {0: (p.y, p.z), 1: (p.x, p.z), 2: (p.x, p.y)}[k][0]/e, {0: (p.y, p.z), 1: (p.x, p.z), 2: (p.x, p.y)}[k][1]/e
        m = bpy.data.meshes.new(s.n); [m.materials.append(mats[k]) for k in ORD]; b.to_mesh(m); b.free(); o = bpy.data.objects.new(s.n, m); cena.collection.objects.link(o); o.location = s.o
        if s.pai: o['pai'] = s.pai
        return o
L = []; COL = {}
def nova(*a, **k): p = Peca(*a, **k); L.append(p); return p
# ---------- veiculos ----------
def roda(p, x, y, r, l, cor=PT):
    s = 1 if x > 0 else -1; p.tubo((x-s*l/2, y, r), (x+s*l/2, y, r), r, cor, n=16, bev=r*.13); p.tubo((x+s*(l/2-.02), y, r), (x+s*(l/2+.02), y, r), r*.56, VE, n=12); p.tubo((x+s*l/2, y, r), (x+s*(l/2+.05), y, r), r*.2, FE, n=8)
def lagarta(p, x, y0, y1, r, l, n):
    for i in range(n): y = y0+(y1-y0)*i/(n-1); p.tubo((x-l/2+.03, y, r), (x+l/2+.02*(1 if x > 0 else -1), y, r), r*.86, VE, n=14, bev=.03); p.tubo((x-l/2-.01, y, r), (x+l/2+.01, y, r), r*.3, FE, n=8)
    c = [(y0-r*1.5, r*1.55), (y0-r*.6, .05), (y1+r*.6, .05), (y1+r*1.6, r*1.6), (y1+r*1.2, r*2.3), (y0-r*1.1, r*2.3)]; P = []
    for i in range(6):
        a, b = Vector(c[i]), Vector(c[(i+1) % 6]); k = max(1, round((b-a).length/.17))
        for j in range(k): q = a.lerp(b, (j+.5)/k); an = math.atan2(b.y-a.y, b.x-a.x); p.cubo((x, q.x, q.y), (l, .15, .055), (.035, .033, .03), rot=(an, 0, 0), bev=0)
def tanque():
    p = nova('tanque'); lagarta(p, -1.42, -2.3, 2.2, .37, .56, 6); lagarta(p, 1.42, -2.3, 2.2, .37, .56, 6)
    p.prisma([(-3.1, .75), (-2.8, .45), (2.55, .45), (3.15, .82), (1.75, 1.32), (-3.05, 1.38)], -1.12, 1.12, camo=1); p.prisma([(-3.1, .92), (2.6, .92), (2.05, 1.27), (-3.1, 1.33)], -1.74, 1.74, camo=1, bev=.025)
    for s in (-1, 1):
        for i in range(6): p.cubo((s*1.76, -2.55+i*.86, .86), (.035, .82, .52), VE if i % 2 else VD, camo=1, bev=.01, rot=(0, R.uniform(-.05, .05), R.uniform(-.02, .02)))
        p.cubo((s*1.38, -1.9, 1.42), (.55, 1.7, .22), camo=1); p.tubo((s*.62, -3.25, .8), (s*.62, -3.12, .8), .09, VM); p.tubo((s*.95, 2.52, 1.02), (s*.95, 2.68, 1.0), .1, BR); p.tubo((s*1.2, -3.2, 1.2), (s*1.2, -3.6, 1.2), .17, LO, bev=.02) if s > 0 else p.tubo((-1.6, -3.3, 1.22), (-.6, -3.3, 1.22), .17, LO, bev=.02)
        for i in range(4):
            for j in range(3): p.cubo((s*(.28+i*.27), 1.95+j*.27, 1.33-j*.098), (.25, .25, .07), AR if (i+j) % 5 == 0 else VD, camo=1, bev=.012, rot=(-.34, 0, 0))
    p.tubo((-.95, 2.75, .72), (.95, 2.75, .72), .035, FE); p.tubo((-1.2, -.5, 1.4), (-1.1, 1.6, 1.33), .03, PT); [p.cubo((0, -2.75+i*.13, 1.41), (1.6, .05, .05), PT, bev=0) for i in range(8)]
    t = nova('tanque.torre', (0, .15, 1.4), 'tanque'); t.prisma([(-1.55, 1.4), (1.15, 1.4), (1.32, 1.62), (.62, 2.06), (-.75, 2.12), (-1.75, 1.95), (-1.8, 1.6)], -1.22, 1.22, camo=1, enc=.36)
    t.prisma([(.85, 1.55), (1.5, 1.62), (1.45, 1.84), (.7, 2.)], -.3, .3, VE, bev=.04); t.tubo((0, 1.35, 1.74), (0, 6.1, 1.8), .085, VD, .07, 14, camo=1); t.tubo((0, 3.5, 1.767), (0, 4.15, 1.776), .13, VE, n=14, bev=.03); t.tubo((0, 6., 1.8), (0, 6.12, 1.8), .09, PT, n=14)
    for s in (-1, 1):
        for i in range(4): t.cubo((s*(.5+i*.2), 1.2-i*.24, 1.74), (.24, .1, .34), AR if i == 2 else VD, camo=1, bev=.012, rot=(-.45, 0, -s*.75))
        for i in range(4): t.tubo((s*1.02, .45-i*.17, 1.86), (s*1.32, .53-i*.17, 2.), .045, VE)
        t.cubo((s*1.1, -.9, 1.72), (.26, 1.15, .36), LO, camo=1)
    t.tubo((.48, -.3, 2.08), (.48, -.3, 2.24), .36, VD, n=16, bev=.03, camo=1); t.tubo((.48, -.3, 2.24), (.48, -.3, 2.29), .27, VE, n=14); t.tubo((-.48, -.2, 2.08), (-.48, -.2, 2.19), .3, VD, n=16, bev=.02, camo=1); t.cubo((-.5, .45, 2.12), (.28, .34, .24), VE); t.cubo((-.5, .63, 2.13), (.2, .02, .14), VI, bev=0)
    t.tubo((.62, .1, 2.4), (.62, 1.35, 2.46), .028, PT); t.cubo((.62, .0, 2.38), (.12, .55, .15), PT); t.cubo((.82, .02, 2.36), (.2, .3, .2), VE); t.tubo((-.85, -1.4, 2.), (-.88, -1.55, 4.1), .012, PT, n=5); t.tubo((.85, -1.45, 2.), (.86, -1.6, 3.4), .012, PT, n=5); t.tubo((-.75, -1.95, 1.75), (.75, -1.95, 1.75), .15, AR, n=10, bev=.02)
def blindado():
    p = nova('blindado'); [roda(p, s*1.22, y, .52, .36) for s in (-1, 1) for y in (-2.35, -1.05, .75, 2.05)]
    p.prisma([(-3.35, .8), (-2.9, .5), (2.7, .5), (3.45, 1.05), (3.1, 1.3), (1.75, 1.95), (-3.2, 2.0), (-3.5, 1.35)], -1.4, 1.4, camo=1, enc=.24, bev=.035)
    for s in (-1, 1):
        for y in (-1.7, 1.4): p.cubo((s*1.36, y, 1.14), (.16, 2.1, .07), VE)
        p.cubo((s*1.34, -.15, 1.35), (.07, .72, .85), VD, camo=1); p.cubo((s*.52, 2.38, 1.7), (.48, .05, .24), VI, bev=.01, rot=(1.13, 0, 0)); p.tubo((s*1.02, 3.17, 1.2), (s*1.02, 3.3, 1.2), .1, BR); p.cubo((s*1.25, -2.6, 1.62), (.2, .9, .34), LO, camo=1); p.cubo((s*1.05, -3.48, 1.12), (.2, .03, .1), VM, bev=0)
        for i in range(3): p.cubo((s*1.285, .8-i*.9, 1.62), (.03, .2, .12), VI, bev=0)
    p.cubo((0, 3.33, 1.08), (1.5, .06, .3), VE, rot=(.6, 0, 0)); p.tubo((-1.1, -1.4, 2.06), (-1.1, .3, 2.06), .07, PT); p.cubo((.5, -2.2, 2.05), (.9, .9, .08), VE); p.cubo((0, -3.5, 1.3), (1.3, .06, 1.1), VE)
    t = nova('blindado.torre', (0, -.2, 2.0), 'blindado'); t.prisma([(-.95, 1.98), (.72, 1.98), (.9, 2.18), (.5, 2.5), (-.75, 2.52)], -.72, .72, camo=1, enc=.18); t.tubo((0, .7, 2.25), (0, 3., 2.32), .045, PT, .038); t.tubo((0, 2.9, 2.317), (0, 3.12, 2.323), .06, PT); t.cubo((.22, .85, 2.28), (.12, .3, .14), VE); t.cubo((-.4, .25, 2.6), (.25, .35, .2), VE); t.cubo((-.4, .44, 2.61), (.18, .02, .12), VI, bev=0); t.tubo((.3, -.35, 2.5), (.3, -.35, 2.58), .27, VE, n=14); [t.tubo((s*.7, .1+i*.15, 2.3), (s*.92, .2+i*.15, 2.42), .04, VE) for s in (-1, 1) for i in range(3)]; t.tubo((-.55, -.7, 2.5), (-.57, -.9, 4.2), .011, PT, n=5)
def chassi(p, tras=(-1.35, -2.65)):
    [roda(p, s*1.03, y, .5, .34) for s in (-1, 1) for y in (2.35, *tras)]; [p.cubo((s*.42, -.2, .82), (.14, 6.4, .2), PT) for s in (-1, 1)]; [p.tubo((-.95, y, .5), (.95, y, .5), .07, PT) for y in (2.35, *tras)]
    p.prisma([(1.15, 1.), (3.25, .82), (3.3, 1.5), (3.12, 1.62), (2.75, 2.62), (1.15, 2.7)], -1.16, 1.16, camo=1, enc=.1, bev=.05); p.cubo((0, 2.98, 2.1), (1.95, .04, .78), VI, bev=.01, rot=(-.36, 0, 0)); p.cubo((0, 3.38, .78), (2.4, .18, .28), VE); p.cubo((0, 3.31, 1.2), (1.3, .05, .42), PT); [p.cubo((0, 3.34, 1.06+i*.09), (1.25, .03, .03), VE, bev=0) for i in range(4)]
    for s in (-1, 1): p.cubo((s*1.13, 2., 2.12), (.04, 1., .62), VI, bev=.01); p.tubo((s*.9, 3.32, 1.2), (s*.9, 3.4, 1.2), .12, BR, n=12); p.cubo((s*1.36, 2.85, 2.05), (.05, .1, .42), PT); p.tubo((s*1.15, 2.8, 2.2), (s*1.36, 2.85, 2.2), .02, PT); p.cubo((s*1.03, 2.35, 1.12), (.4, 1.35, .09), VE); p.tubo((s*.98, .1, .8), (s*.98, .95, .8), .24, VE, n=12, bev=.03)
def caminhao():
    p = nova('caminhao'); chassi(p); p.cubo((0, -1.45, 1.15), (2.4, 4.7, .14), VE); [p.cubo((s*1.19, -1.45, 1.5), (.05, 4.7, .6), VD, camo=1) for s in (-1, 1)]; p.cubo((0, -3.78, 1.5), (2.4, .05, .6), VD, camo=1)
    pf = [(-1.17, 1.78), (-1.17, 2.62), (-.95, 2.95), (-.5, 3.12), (0, 3.17), (.5, 3.12), (.95, 2.95), (1.17, 2.62), (1.17, 1.78)]; t = bmesh.new(); N = 11; G = [[t.verts.new((x, -3.75+4.6*i/(N-1), z-(0 if i % 2 == 0 else .05*(z > 2)))) for x, z in pf] for i in range(N)]
    for i in range(N-1):
        for j in range(8): t.faces.new((G[i][j], G[i+1][j], G[i+1][j+1], G[i][j+1])).smooth = True
    for g in (G[0], G[-1]): t.faces.new(g)
    bmesh.ops.recalc_face_normals(t, faces=t.faces); p.junta(t, 'pint', (.17, .175, .105), 1); p.tubo((.75, 1.02, 1.), (.75, 1.02, 3.1), .06, PT)
def jammer():
    p = nova('interferidor'); chassi(p); p.cubo((0, -1.45, 1.2), (2.4, 4.7, .2), VE); p.cubo((0, -1.2, 2.2), (2.36, 3.9, 1.9), VD, camo=1, bev=.04); [p.cubo((s*1.19, -1.2+i*.62, 2.2), (.03, .05, 1.8), VE, bev=0) for s in (-1, 1) for i in range(-3, 4)]; p.cubo((1.2, -.4, 2.1), (.03, .75, 1.45), VE); p.cubo((-1.2, -2.2, 2.5), (.05, .9, .6), PT)
    p.tubo((0, -2.2, 3.1), (0, -2.2, 5.4), .1, FE); p.tubo((0, -2.2, 5.3), (0, -2.2, 7.4), .065, FE)
    for z, k in ((6.9, 0), (5.9, pi/4)):
        for i in range(4): a = k+i*pi/2; c = Vector((math.cos(a), math.sin(a), 0)); p.cubo(Vector((0, -2.2, z))+c*.38, (.09, .5, .8), BR if z > 6 else LO, rot=(0, 0, a), bev=.02); p.tubo((0, -2.2, z), Vector((0, -2.2, z))+c*.36, .025, FE, n=6)
    for x in (-.9, .9): p.tubo((x, -.2, 3.15), (x, -.2, 5.), .018, PT, n=6); p.tubo((x, .3, 3.15), (x, .3, 4.3), .03, BR, n=6)
    p.cubo((-.6, .2, 3.25), (.7, .8, .22), FE); p.tubo((.6, -1., 3.15), (.6, -1., 3.6), .32, BR, n=14, bev=.08)
def antiaereo():
    p = nova('antiaereo'); lagarta(p, -1.28, -2., 1.9, .34, .45, 6); lagarta(p, 1.28, -2., 1.9, .34, .45, 6); p.prisma([(-2.8, .7), (-2.5, .45), (2.2, .45), (2.95, .85), (2.2, 1.5), (-2.8, 1.5)], -1.02, 1.02, camo=1); p.prisma([(-2.8, .92), (2.45, .92), (2.05, 1.46), (-2.8, 1.5)], -1.5, 1.5, camo=1); [p.tubo((s*1.1, 2.42, 1.2), (s*1.1, 2.58, 1.2), .1, BR) for s in (-1, 1)]; p.cubo((.5, 2.2, 1.47), (.5, .4, .12), VI)
    t = nova('antiaereo.torre', (0, -.3, 1.5), 'antiaereo'); t.prisma([(-1.75, 1.5), (.75, 1.5), (.95, 1.8), (.55, 2.35), (-1.5, 2.4), (-1.85, 2.)], -.95, .95, camo=1, enc=.16)
    for s in (-1, 1):
        t.cubo((s*1.16, .1, 2.02), (.36, 1.2, .46), VE, camo=1, bev=.03)
        for k in (-.09, .09): t.tubo((s*1.16+k, .65, 2.1), (s*1.16+k, 3., 2.62), .032, PT); t.tubo((s*1.16+k, 2.8, 2.576), (s*1.16+k, 3.05, 2.63), .05, PT)
        t.cubo((s*1.16, -.6, 1.95), (.3, .5, .55), LO, camo=1)
    t.tubo((0, .45, 2.3), (0, .72, 2.5), .34, LO, n=18, bev=.05); t.tubo((0, .7, 2.48), (0, .78, 2.54), .28, PT, n=18)
    r = nova('antiaereo.radar', (0, -1.25, 2.4), 'antiaereo.torre', passo=.4); r.tubo((0, -1.25, 2.38), (0, -1.25, 2.85), .07, FE); r.cubo((0, -1.25, 3.1), (1.5, .1, .55), VD, rot=(.15, 0, 0), bev=.03); [r.cubo((-.65+i*.145, -1.18, 3.1), (.05, .06, .5), VE, rot=(.15, 0, 0), bev=0) for i in range(10)]
def asa():
    p = nova('asa', passo=.5, chao=False); C1 = (.33, .34, .33); n = [(1.5, .02), (1.38, .1), (1.05, .17), (.3, .19), (-.9, .16), (-1.35, .1)]
    for (a, r), (b, q) in zip(n, n[1:]): p.tubo((0, b, 0), (0, a, 0), q, C1, r, 14)
    for s in (-1, 1):
        t = bmesh.new(); A = [(s*.1, .35), (s*1.6, .12), (s*1.62, -.22), (s*.1, -.3)]; U = [t.verts.new((x, y, .09+(.02 if y > 0 else 0))) for x, y in A]; D = [t.verts.new((x, y, .05)) for x, y in A]; t.faces.new(U); t.faces.new(D[::-1]); [t.faces.new((U[i], D[i], D[(i+1) % 4], U[(i+1) % 4])) for i in range(4)]; bmesh.ops.recalc_face_normals(t, faces=t.faces); p.junta(t, 'pint', C1, 0, None, .012)
        p.cubo((s*1.61, -.05, .16), (.02, .32, .22), VM, bev=.005); p.cubo((s*.28, -1.22, .2), (.5, .24, .02), C1, rot=(0, -s*.7, 0), bev=.005); p.cubo((s*.9, .03, .125), (.1, .28, .004), VM, bev=0)
    p.tubo((0, .95, -.12), (0, .95, -.26), .09, PT, n=12, bev=.02); h = nova('asa.helice', (0, -1.4, 0), 'asa', chao=False); h.tubo((0, -1.34, 0), (0, -1.45, 0), .05, PT); h.cubo((0, -1.41, 0), (.86, .012, .07), PT, rot=(0, 0, .15), bev=0)
def fpv(nome, bomba):
    p = nova(nome, passo=.08, chao=False); p.passo = .1; K = 1. if not bomba else 1.45; CF = (.022, .022, .025); cb = 0
    P = [(s*.125*K, y*.115*K) for s in (-1, 1) for y in (-1, 1)]; p.cubo((0, 0, 0), (.07*K, .2*K, .006), CF, bev=.001); p.cubo((0, 0, .034), (.06*K, .19*K, .005), CF, bev=.001); [p.tubo((s*.026*K, y, 0), (s*.026*K, y, .034), .003, VM, n=6) for s in (-1, 1) for y in (-.08*K, 0, .08*K)]
    for i, (x, y) in enumerate(P):
        d = Vector((x, y, 0)); p.cubo(d/2, (.018, d.length, .007), CF, bev=.001, rot=(0, 0, math.atan2(y, x)-pi/2)); p.tubo((x, y, .003), (x, y, .012), .0165, FE, n=14); p.tubo((x, y, .012), (x, y, .027), .0165, (.35, .06, .03), n=14, bev=.002); p.tubo((x, y, .027), (x, y, .036), .004, FE, n=8)
        h = nova(f'{nome}.h{i}', (x, y, .031), nome, passo=.1, chao=False); h.tubo((x, y, .028), (x, y, .034), .008, PT, n=8); [h.cubo((x+math.cos(a)*.044*K, y+math.sin(a)*.044*K, .031), (.085*K, .015*K, .0016), (.05, .05, .055), rot=(.25, 0, a), bev=0) for a in (0, 2*pi/3, 4*pi/3)]
    p.cubo((0, 0, .017), (.036, .036, .02), (.02, .09, .04), bev=.001); p.cubo((0, -.012*K, .058), (.046*K, .13*K, .036), (.05, .055, .06), bev=.004); p.cubo((0, -.012*K, .058), (.0475*K, .022, .0375), (.5, .36, .04), bev=.001); p.tubo((.018, -.075*K, .058), (.022, -.11*K, .02), .003, VM, n=6)
    p.cubo((0, .098*K, .022), (.028, .024, .026), PT, bev=.002, rot=(.4, 0, 0)); p.tubo((0, .11*K, .026), (0, .122*K, .031), .009, FE, n=12); p.tubo((0, .121*K, .0305), (0, .123*K, .0315), .007, (.02, .03, .09), n=12); p.tubo((0, -.095*K, .034), (0, -.125*K, .1), .002, PT, n=6); p.tubo((0, -.122*K, .094), (0, -.129*K, .112), .012, PT, n=12, bev=.003); [p.tubo((s*.02, -.1*K, .01), (s*.05, -.15*K, .03), .0015, PT, n=5) for s in (-1, 1)]
    if not bomba: p.tubo((0, -.08, -.034), (0, .07, -.034), .029, (.13, .15, .07), n=16, bev=.003); p.tubo((0, .07, -.034), (0, .125, -.034), .029, (.12, .1, .05), .009, 16); p.tubo((0, .123, -.034), (0, .14, -.034), .006, FE); [p.cubo((0, y, -.018), (.066, .008, .036), BR, bev=.001) for y in (-.045, .03)]
    else: [p.cubo((s*.045, y, -.015), (.02, .05, .03), FE, bev=.002) for s in (-1, 1) for y in (-.05, .05)]
    [p.cubo((s*.045*K, 0, -.045 if bomba else -.02), (.006, .1, .09 if bomba else .035), CF, bev=.001) for s in ((-1, 1) if bomba else ())]
def granada():
    p = nova('granada', passo=.2, chao=False); p.tubo((0, 0, -.06), (0, 0, .06), .035, (.12, .14, .06), n=14, bev=.006); p.tubo((0, 0, -.1), (0, 0, -.06), .014, FE, .032, 14); p.tubo((0, 0, .06), (0, 0, .13), .01, PT); [p.cubo((0, 0, .15), (.07, .003, .05), PT, rot=(0, 0, a), bev=0) for a in (0, pi/2)]
# ---------- construcoes ----------
def parede(p, a, b, h, vaos=(), mat='reboco', cor=(.6, .58, .53), e=.28, z0=0, base=True):
    """de a ate b, com vaos (inicio, largura, z de baixo, altura)"""
    a, b = Vector((*a, 0)), Vector((*b, 0)); d = b-a; C = d.length; d /= C; g = math.atan2(d.y, d.x)
    def seg(u0, u1, za, zb):
        if u1-u0 < .02 or zb-za < .02: return
        c = a+d*(u0+u1)/2; t = (u1-u0, e, zb-za); p.cubo((c.x, c.y, (za+zb)/2), t, cor, mat, 0, (0, 0, g)); q = abs(d.x) > .5; p.cx.append([round(v, 2) for v in (c.x, c.y, (za+zb)/2, t[0] if q else e, e if q else t[0], t[2])])
    u = 0
    for i, l, z, k in sorted(vaos): seg(u, i, z0, h); seg(i, i+l, z0, z); seg(i, i+l, z+k, h); u = i+l
    seg(u, C, z0, h)
    if base: c = a+d*C/2; p.cubo((c.x, c.y, -.55), (C+e+.1, e+.12, 1.7), (.33, .32, .3), 'reboco', .02, (0, 0, g))
    return lambda i, z: a+d*i+Vector((0, 0, z)), g
def janela(p, f, i, l, z, k, cor=BR, vidro=True):
    P, g = f; c = P(i+l/2, z+k/2); rot = (0, 0, g)
    for dx, dz, w, h in ((0, k/2, l+.16, .1), (0, -k/2, l+.24, .1), (-l/2, 0, .09, k), (l/2, 0, .09, k), (0, 0, .06, k), (0, k*.18, l, .05)): q = c+Matrix.Rotation(g, 3, 'Z') @ Vector((dx, 0, dz)); p.cubo(q, (w, .36, h) if abs(dz) == k/2 or abs(dx) == l/2 else (w, .07, h), cor, 'madeira', .01, rot)
    if vidro: p.cubo(c, (l, .02, k), VI, bev=0, rot=rot)
def telhado(p, L_, W, z, alt, mat='telha', cor=(1, 1, 1), beiral=.45, falta=None):
    an = math.atan2(alt, W/2); c = math.hypot(alt, W/2)+beiral
    for s in (-1, 1):
        n = 6; w = (L_+2*beiral)/n
        for i in range(n):
            if falta and (i, s) in falta: continue
            x = -L_/2-beiral+w*(i+.5); y = s*(math.cos(an)*c/2); p.cubo((x, y, z+alt-math.sin(an)*c/2+.06), (w+.002, c, .1), cor, mat, 0, (-s*an, 0, 0))
        k = 7
        for i in range(k): x = -L_/2-beiral+.05+(L_+2*beiral-.1)*i/(k-1); p.cubo((x, s*math.cos(an)*c/2, z+alt-math.sin(an)*c/2-.06), (.1, c-.05, .15), (.2, .15, .1), 'madeira', 0, (-s*an, 0, 0))
    p.cubo((0, 0, z+alt+.08), (L_+2*beiral, .24, .12), tuple(v*.75 for v in cor), mat, .03); p.cx.append([0, 0, round(z+alt*.35, 2), L_+.6, W+.5, round(alt*.7, 2)]) if not falta else None
def frontao(p, x, W, z, alt, mat, cor):
    t = bmesh.new(); A = [t.verts.new((x+k, y, h)) for k in (-.14, .14) for y, h in ((-W/2, z), (W/2, z), (0, z+alt))]; t.faces.new(A[:3]); t.faces.new(A[3:][::-1]); [t.faces.new((A[i], A[(i+1) % 3], A[3+(i+1) % 3], A[3+i])) for i in range(3)]; bmesh.ops.recalc_face_normals(t, faces=t.faces); p.junta(t, mat, cor, 0)
def casa(nome, X, Y, h, alt, mat, cor, tcor, tm='telha', ruina=False):
    p = nova(nome, passo=1.1); q = lambda C, n, l=1.1, z=.95, k=1.25: [(C*(i+1)/(n+1)-l/2, l, z, k) for i in range(n)]; vf = q(X, 3); vf[1] = (X/2-.55, 1.1, 0, 2.15); vt = q(X, 2); vl = q(Y, 1); x, y = X/2, Y/2
    for a, b, v in (((-x, y), (x, y), vf), ((x, -y), (-x, -y), vt), ((x, y), (x, -y), vl), ((-x, -y), (-x, y), vl)):
        hh = h if not (ruina and a[0] == b[0] == x) else h*.55; vv = v if hh == h else []; f = parede(p, a, b, hh, vv, mat, cor)
        for i, l, z, k in vv:
            if z: janela(p, f, i, l, z, k, vidro=not ruina)
            elif not ruina: c = f[0](i+l/2, z+k/2); p.cubo(c, (l, .08, k), (.12, .2, .16), 'madeira', .01, (0, 0, f[1])); p.cubo(c+Vector((0, .3, -k/2-.08)), (1.7, .9, .16), (.4, .39, .37), 'reboco')
    frontao(p, -x, Y, h, alt, mat, cor); ruina or frontao(p, x, Y, h, alt, mat, cor); telhado(p, X, Y, h, alt, tm, tcor, falta={(5, 1), (5, -1), (4, 1), (4, -1), (3, 1), (1, -1)} if ruina else None); p.cubo((0, 0, -.02), (X, Y, .1), (.3, .28, .25), 'reboco', 0)
    if ruina:
        for i in range(26): s = R.uniform(.15, .6); p.cubo((x+R.gauss(.2, 1.1), R.uniform(-y, y), s*.2), (s, s*R.uniform(.5, 1.2), s*.6), cor if i % 3 else (.9, .9, .9), mat if i % 3 else 'telha', .02, (R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(0, 3)))
        p.cubo((x-1.2, .6, 1.2), (.16, 4., .18), (.1, .08, .06), 'madeira', .01, (.7, .2, .5)); p.cubo((0, -.5, h*.5), (.2, Y-.5, h), cor, mat, 0); p.cx.append([0, -.5, h/2, .2, Y-.5, h])
    else: p.cubo((-x*.45, -Y*.18, h+alt*.9), (.6, .6, 1.7), (.8, .8, .8), 'tijolo', .02); p.cubo((-x*.45, -Y*.18, h+alt*.9+.88), (.74, .74, .1), (.4, .39, .37), 'reboco')
def galpao():
    p = nova('galpao', passo=1.4); X, Y, h = 16, 9, 4.6; M = (.5, .46, .4)
    for a, b, v in (((-8, 4.5), (8, 4.5), [(1.2, 1.4, 2.4, .8), (13.4, 1.4, 2.4, .8), (6, 4, 0, 3.9)]), ((8, -4.5), (-8, -4.5), [(2+i*3.4, 1.4, 2.4, .8) for i in range(4)]), ((8, 4.5), (8, -4.5), [(2.5, 4, 0, 3.9)]), ((-8, -4.5), (-8, 4.5), [(2.5, 4, 0, 3.9)])): parede(p, a, b, h, v, 'madeira', M, .2)
    frontao(p, -8, Y, h, 2.2, 'madeira', M); frontao(p, 8, Y, h, 2.2, 'madeira', M); telhado(p, X, Y, h, 2.2, 'pint', (.22, .13, .09), .5)
    [p.cubo((x, y, h/2), (.25, .25, h), (.2, .15, .1), 'madeira', .02, col=True) for x in (-4, 0, 4) for y in (-1.8, 1.8)]; [p.cubo((x, 0, h-.1), (.2, 9, .25), (.2, .15, .1), 'madeira', .02) for x in (-4, 0, 4)]
    for i in range(7): p.tubo((-6.6+(i % 4)*1.3+(i//4)*.65, -2.9, .6+(i//4)*1.05), (-6.6+(i % 4)*1.3+(i//4)*.65, -1.5, .6+(i//4)*1.05), .6, (.5, .4, .2), n=14, mat='reboco')
def ponte():
    p = nova('ponte', passo=1.5); CC = (.42, .41, .39); p.cubo((0, 0, -.35), (8.4, 46, .7), CC, 'reboco', .05, col=True)
    for s in (-1, 1):
        p.cubo((s*3.2, 0, -1.1), (.5, 46, .9), CC, 'reboco', .04); p.cubo((s*4.05, 0, .85), (.1, 46, .1), FE); p.cubo((s*4.05, 0, .5), (.05, 46, .05), FE, bev=0); p.cubo((s*4.05, 0, .12), (.3, 46, .24), CC, 'reboco', .03); [p.cubo((s*4.05, y, .45), (.1, .1, .85), FE) for y in range(-22, 23, 2)]; p.cx.append([s*4.05, 0, .45, .2, 46, .9])
        for y in (-12, 12): p.tubo((s*2.4, y, -11), (s*2.4, y, -1.9), .55, CC, n=14, mat='reboco')
    for y in (-12, 12): p.cubo((0, y, -1.8), (7.4, 1.5, .8), CC, 'reboco', .06); p.cx.append([0, y, -6, 5.9, 1.1, 9])
    for s in (-1, 1): p.cubo((0, s*24, -3), (9, 3, 5.2), CC, 'reboco', .06)
def base():
    p = nova('base', passo=1.); [p.cubo((x, -1, 1.35), (6., 2.44, 2.6), c, bev=.03, col=True) for x, c in ((-5.2, VD), (3.2, (.09, .13, .16)))]
    for x in (-5.2, 3.2): [p.cubo((x-2.9+i*.29, s*1.235-1, 1.35), (.12, .05, 2.4), VE if x < 0 else (.08, .115, .14), bev=.01) for i in range(21) for s in (-1, 1)]
    p.cubo((3.2, .27, 1.25), (.9, .08, 2.05), (.3, .3, .28)); p.cubo((4.8, .27, 1.7), (1.1, .06, .7), VI); [p.tubo((x, 5.2, 0), (x, 5.2, 2.5), .05, FE) for x in (.4, 6)]; p.cubo((3.2, 2.7, 2.56), (6.2, 5.2, .05), (.17, .175, .105), camo=1, rot=(.03, 0, 0), bev=0)
    p.cubo((3.2, 3.2, .8), (2.4, .9, .06), (.35, .27, .18), 'madeira', .01); [p.cubo((3.2+x, 3.2+y, .4), (.07, .07, .8), (.3, .23, .15), 'madeira', 0) for x in (-1.1, 1.1) for y in (-.35, .35)]; [p.cubo((2.5+i*.7, 3.2, .98), (.5, .06, .34), PT, rot=(-.15, 0, 0)) for i in range(3)]; [p.cubo((2.5+i*.7, 3.232, .98), (.45, .01, .29), (.04, .12, .1), rot=(-.15, 0, 0), bev=0) for i in range(3)]
    for i in range(7): p.cubo((-1.6+(i % 3)*.95, .6+(i//3)*.7*(i < 6), .25+(.5 if i == 6 else 0)), (.85, .5, .48), VE if i % 2 else (.3, .23, .13), 'madeira', .02, (0, 0, R.uniform(-.15, .15)))
    p.cubo((0, 9, .5), (1.4, 1.4, .08), (.30, .33, .34), 'madeira', .01); [p.cubo((x, 9+y, .23), (.09, .09, .5), (.3, .23, .15), 'madeira', 0) for x in (-.6, .6) for y in (-.6, .6)]   # mesa de lancamento
    for (x, y, h) in ((-9.5, -1, 13), (7.4, -2.2, 8)): p.tubo((x, y, 0), (x, y, h), .07, FE); [p.tubo((x, y, h*.9), (x+math.cos(a)*h*.35, y+math.sin(a)*h*.35, 0), .012, PT, n=4) for a in (.5, 2.6, 4.7)]; p.cubo((x, y+.2, h-.4), (.35, .1, .7), BR); p.tubo((x, y, h), (x, y, h+1.6), .025, BR, n=6)
def sacos():
    p = nova('sacos', passo=2)
    for k in range(4):
        n = 34
        for i in range(n):
            a = (i+.5*(k % 2))/n*2*pi
            if abs(a-pi*1.5) < .32: continue
            r = 4.6-k*.05; p.cubo((math.cos(a)*r, math.sin(a)*r*1.12, .16+k*.27), (.38, .82, .28), tuple(v*R.uniform(.85, 1.1) for v in (.3, .26, .18)), 'reboco', .1, (R.uniform(-.06, .06), 0, a))
def poste():
    p = nova('poste', passo=2.5); p.tubo((0, 0, -1), (0, 0, 9), .16, (.26, .2, .14), .11, 10, 'madeira'); p.cubo((0, 0, 8.3), (2.6, .14, .16), (.26, .2, .14), 'madeira', .01); [p.tubo((x, 0, 8.38), (x, 0, 8.62), .06, (.5, .55, .5), .035, 8) for x in (-1.15, -.45, .45, 1.15)]; p.tubo((-.9, .02, 8.25), (0, .02, 7.4), .03, FE, n=5)
def portao():
    p = nova('portao', passo=1.2, chao=False); n = 40; r = 2.6
    for i in range(n): a, b = i/n*2*pi, (i+1)/n*2*pi; p.tubo((math.cos(a)*r, 0, math.sin(a)*r), (math.cos(b)*r, 0, math.sin(b)*r), .13, (.75, .12, .02) if i//4 % 2 else (.8, .8, .78), n=8)
def alvo():
    p = nova('alvo', passo=.6); C1 = (.24, .12, .06); p.prisma([(-2.2, .35), (2.1, .35), (2.2, .8), (1.2, .95), (.6, 1.5), (-1.2, 1.52), (-1.9, 1.), (-2.2, .9)], -.88, .88, C1, enc=.14, bev=.05)
    [p.cubo((s*.82, .0, 1.22), (.05, 1.5, .4), PT, bev=.01) for s in (-1, 1)]; p.cubo((0, .96, 1.22), (1.4, .05, .5), PT, rot=(.85, 0, 0)); [p.tubo((s*.78-.1, y, .33), (s*.78+.1, y, .33), .33, PT, n=14, bev=.04) for s in (-1, 1) for y in (-1.35, 1.35)]; p.cubo((0, -.3, 1.58), (1.3, 1.3, .03), (.75, .75, .7), bev=0); p.cubo((0, -.3, 1.6), (.5, .5, .03), VM, bev=0)
def boneco():   # manequim de treino: sem rosto, juntas aparentes, alvo pintado no peito e nas costas
    PL, JU = (.95, .72, .48), (.20, .18, .16); CL, CO, BO = (.30, .31, .19), (.40, .32, .19), (.07, .055, .04); a = dict(passo=.3)
    p = nova('boneco', **a); p.bola((0, 0, .97), (.165, .115, .12), CL, camo=1); p.tubo((0, 0, 1.0), (0, 0, 1.05), .15, BO, .15, 12)
    for s, n in ((1, 'boneco.pd'), (-1, 'boneco.pe')):
        q = nova(n, (s*.09, 0, .93), 'boneco', **a); x = s*.1; q.tubo((x, 0, .95), (x*1.05, .015, .52), .088, CL, .062, 10); q.bola((x*1.05, .015, .5), (.064, .068, .066), JU); q.tubo((x*1.05, .015, .48), (x*1.05, -.01, .2), .062, CL, .05, 10); q.cubo((x*1.05, .055, .5), (.1, .04, .14), BO, bev=.015)
        q.tubo((x*1.05, -.01, .26), (x*1.05, -.01, .06), .056, BO, .058, 10); q.cubo((x*1.05, .055, .045), (.1, .27, .09), BO, bev=.03)
    t = nova('boneco.torre', (0, 0, 1.0), 'boneco', **a); t.tubo((0, 0, 1.0), (0, 0, 1.2), .135, CL, .16, 12, camo=1); t.bola((0, 0, 1.29), (.195, .125, .2), CL, camo=1); t.cubo((0, .105, 1.27), (.3, .07, .36), CO, bev=.025, camo=1); t.cubo((0, -.11, 1.27), (.3, .08, .38), CO, bev=.025, camo=1)
    for y, d in ((.142, 1), (-.152, -1)): [t.tubo((0, y+d*.004*i, 1.32), (0, y+d*.004*(i+1), 1.32), rr, c, n=16) for i, (rr, c) in enumerate(((.105, (.8, .78, .72)), (.072, (.6, .05, .03)), (.036, (.8, .78, .72))))]
    [t.cubo((x, .16, 1.13), (.075, .05, .12), CO, bev=.012) for x in (-.1, 0, .1)]; t.tubo((0, 0, 1.45), (0, 0, 1.55), .05, JU, n=10)
    m = nova('boneco.mira', (0, 0, 1.42), 'boneco.torre', **a); m.bola((0, .015, 1.655), (.078, .098, .122), PL, seg=14); m.bola((0, 0, 1.70), (.118, .137, .105), CO, camo=1, seg=14); m.tubo((0, 0, 1.675), (0, 0, 1.69), .128, CO, .124, 14)
    def braco(o, c, w):
        m.bola(o, (.07, .068, .07), CL, camo=1); m.tubo(o, c, .058, CL, .046, 10, camo=1); m.bola(c, (.048, .048, .048), JU); m.tubo(c, w, .045, CL, .034, 10, camo=1); m.bola(w, (.042, .052, .04), PL)
    braco((.21, 0, 1.42), (.35, .07, 1.2), (.13, .27, 1.375)); braco((-.21, 0, 1.42), (-.21, .3, 1.24), (.08, .62, 1.40))
    m.tubo((.12, .2, 1.45), (.12, 1.08, 1.45), .0145, PT, n=10); m.tubo((.12, .42, 1.418), (.12, .84, 1.418), .017, PT, n=8); m.cubo((.12, .3, 1.44), (.05, .3, .085), (.03, .03, .033), bev=.01); m.cubo((.12, .02, 1.415), (.045, .3, .1), (.03, .03, .033), bev=.015, rot=(.1, 0, 0)); m.cubo((.12, .62, 1.415), (.055, .22, .05), (.05, .05, .045), bev=.012); m.cubo((.12, .22, 1.37), (.035, .05, .11), PT, bev=.008, rot=(-.3, 0, 0)); m.tubo((.085, .4, 1.335), (.155, .4, 1.335), .072, PT, n=14, bev=.01); m.cubo((.12, .3, 1.5), (.02, .1, .03), PT, bev=.005)
# ---------- campo de batalha: predios abertos por granadas (da para entrar voando), mata seca e trincheira ----------
def entulho(p, x, y, sx, sy, n, cor, mat, g=.55):
    for i in range(n): s = R.uniform(.12, g); p.cubo((x+R.gauss(0, sx), y+R.gauss(0, sy), s*.2), (s, s*R.uniform(.5, 1.3), s*R.uniform(.3, .7)), tuple(v*R.uniform(.7, 1.05) for v in cor), mat, .02, (R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(0, 3)))
def dentes(p, a, b, z0, z1, cor, mat, n):   # tijolos soltos na beira do rombo
    for i in range(n): t = R.random(); x, y = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t; p.cubo((x, y, R.uniform(z0, z1)), (R.uniform(.16, .4), R.uniform(.2, .32), R.uniform(.1, .3)), cor, mat, .01, (0, R.uniform(-.2, .2), R.uniform(-.15, .15)))
def predio():
    p = nova('predio', passo=1.2); X, Y, h = 6, 4.5, 3.1; A, B = (.74, .72, .64), (.9, .78, .7)
    for a, b, v in (((-X, Y), (X, Y), [(1., 1.4, .9, 1.4), (4., 3.6, 0, 2.7), (9.4, 1.4, .9, 1.4)]), ((X, -Y), (-X, -Y), [(1.8, 2.4, 0, 2.5), (6., 1.4, .9, 1.4), (8.6, 2.3, .4, 2.3)]), ((X, Y), (X, -Y), [(2.4, 3.8, 0, 2.8)]), ((-X, -Y), (-X, Y), [(1.4, 1.4, .9, 1.4), (5.8, 1.6, .9, 1.5)])): parede(p, a, b, h, v, 'reboco', A)
    parede(p, (-1, -Y), (-1, Y), h, [(3.2, 2.1, 0, 2.5)], 'tijolo', B, .2, base=False); p.cubo((0, 0, -.05), (12, 9, .16), (.27, .25, .22), 'reboco', 0, col=True)
    p.cubo((-2.9, 0, 3.2), (6.2, 9, .22), (.4, .38, .35), 'reboco', .02, col=True); p.cubo((3.1, 3.2, 3.2), (5.8, 2.6, .22), (.4, .38, .35), 'reboco', .02, col=True)
    for a, b, v in (((-X, Y), (2.6, Y), [(1., 1.4, 4.1, 1.3), (4.6, 1.8, 3.9, 1.6)]), ((X, -Y), (-X, -Y), [(0, 3.4, 4.0, 2.2), (5.6, 1.4, 4.1, 1.3), (8.8, 1.4, 4.1, 1.3)]), ((-X, -Y), (-X, Y), [(3.4, 2.4, 4.0, 1.5)])): parede(p, a, b, 6., v, 'reboco', A, z0=3.3, base=False)
    frontao(p, -X, 2*Y, 6., 2.2, 'reboco', A); telhado(p, 12, 9, 6., 2.2, 'telha', (.7, .62, .6), .4, {(2, 1), (3, 1), (3, -1), (4, 1), (4, -1), (5, 1), (5, -1)})
    for a, b, z0, z1 in (((-2, Y), (-1.8, Y), 0, 2.7), ((1.5, Y), (1.8, Y), 0, 2.8), ((-1.9, Y), (1.6, Y), 2.55, 2.75), ((X, 2.2), (X, 2.), 0, 2.8), ((X, -1.8), (X, -1.6), 0, 2.8), ((2.4, Y), (2.75, Y), 3.4, 6.1), ((X, -Y), (2.6, -Y), 3.8, 4.1)): dentes(p, a, b, z0, z1, B, 'tijolo', 12)
    entulho(p, 0, Y+1.1, 1.6, .7, 26, A, 'reboco'); entulho(p, X+.8, .2, .7, 1.5, 24, B, 'tijolo'); entulho(p, 3.4, -.6, 1.3, 1.4, 22, A, 'reboco', .7); [p.tubo((3+i*.5, 1.95, 3.2), (3.1+i*.5+R.uniform(-.2, .2), 1.95-R.uniform(.4, .9), 3.1-R.uniform(.1, .6)), .012, FE, n=4) for i in range(6)]
    p.cubo((2.2, -1.2, 1.5), (.18, 4.4, .2), (.1, .08, .06), 'madeira', .01, (.62, .15, .3)); p.cubo((-4.6, -3.2, .5), (1.9, .9, .9), (.2, .15, .1), 'madeira', .02); p.cubo((-3.2, 2.8, .4), (1.2, .7, .08), (.3, .22, .14), 'madeira', .01, (.3, .1, .4))
def escola():
    p = nova('escola', passo=1.3); X, Y, h = 10, 4, 3.5; A, B = (.60, .66, .62), (.95, .8, .72); jan = lambda k, n: [(1.1+i*3.1, 1.7, .9, 1.7) for i in range(k, n)]
    parede(p, (-X, Y), (X, Y), h, jan(0, 3)+[(10.6, 4.4, 0, 2.9)]+jan(5, 6), 'reboco', A); parede(p, (X, -Y), (-X, -Y), h, [(1., 3.2, 0, 3.5)]+jan(2, 6), 'reboco', A); parede(p, (-X, -Y), (-X, Y), h, [(2.8, 2.4, 0, 2.6)], 'reboco', A); parede(p, (X, Y), (X, -Y), 1.5, [(3, 2.6, 0, 1.5)], 'reboco', A)
    [parede(p, (x, -Y), (x, Y), h-.3, [(i, 2.2, 0, 2.5)], 'tijolo', B, .2, base=False) for x, i in ((-3.4, 1.2), (3.2, 4.3))]; p.cubo((0, 0, -.05), (20, 8, .16), (.30, .28, .25), 'reboco', 0, col=True)
    for i in range(8): x = -9+i*2.4; (i in (5, 7)) or p.cubo((x, 0, h+.1), (.16, 8.4, .24), (.13, .1, .075), 'madeira', .01, (R.uniform(-.02, .02), 0, 0))
    p.cubo((3., -.4, 1.8), (.16, 7.6, .24), (.09, .07, .055), 'madeira', .01, (.42, 0, .1)); p.cubo((-7.6, 1.4, h+.27), (4.6, 5.6, .06), (.3, .16, .1), 'pint', 0, (.03, .02, 0), col=True)
    for a, b, z0, z1 in (((.5, Y), (.8, Y), 0, 2.9), ((4.9, Y), (5.2, Y), 0, 2.9), ((X, Y), (X, -Y), 1.4, 1.75), ((5.6, -Y), (5.9, -Y), 0, 3.5), ((9.1, -Y), (9.4, -Y), 0, 3.5)): dentes(p, a, b, z0, z1, B, 'tijolo', 13)
    entulho(p, 2.8, Y+1, 1.5, .8, 24, A, 'reboco'); entulho(p, 8.3, -Y-.4, 1.2, .9, 24, B, 'tijolo'); entulho(p, 7, .5, 1.6, 1.6, 22, A, 'reboco', .7); [p.cubo((-8.4+(i % 3)*1.5, -1.6+(i//3)*1.7, .62), (.9, .5, .05), (.34, .25, .15), 'madeira', .01, (R.uniform(-.1, .1), 0, R.uniform(-.5, .5))) for i in range(6)]
def seca(nome, H, sem):
    r = random.Random(sem); p = nova(nome, passo=2.); C = (.105, .09, .075); q = Vector((0, 0, -.6)); d = Vector((0, 0, 1)); e = .19
    for i in range(5):
        n = q+d*(H+.6)/5; f = e*(.80 if i < 4 else .35); p.tubo(q, n, e, C, f, 7, 'madeira'); d = (d+Vector((r.uniform(-.13, .13), r.uniform(-.13, .13), 0))).normalized(); q, e = n, f
        if i:
            for k in range(2 if i > 1 else 1): a = r.uniform(0, 6.28); g = Vector((math.cos(a), math.sin(a), r.uniform(.25, .9))).normalized(); l = r.uniform(.5, 1.7)*(1.2-i*.12); m = q+g*l; p.tubo(q, m, e*.55, C, e*.28, 5, 'madeira'); (r.random() < .7) and p.tubo(m, m+(g+Vector((r.uniform(-.6, .6), r.uniform(-.6, .6), r.uniform(-.2, .5)))).normalized()*l*.7, e*.28, C, .01, 4, 'madeira')
    [p.tubo((q.x+x, q.y+y, q.z-.1), (q.x+x*1.4, q.y+y*1.4, q.z+z), .04, (.2, .16, .11), .004, 4, 'madeira') for x, y, z in ((.05, 0, .5), (-.04, .04, .3), (0, -.05, .7))]; p.cx.append([0, 0, H/2, .3, .3, H])
def trincho():   # um lance de 2,4 m: estrado no chao e tabuas nas paredes; z=0 no fundo
    p = nova('trincho', passo=1.4); M = (.24, .185, .125); t = lambda: tuple(v*R.uniform(.7, 1.15) for v in M); [p.cubo((x, 0, .05), (.07, 2.4, .09), t(), 'madeira', 0) for x in (-.27, .27)]; [p.cubo((R.uniform(-.02, .02), -1.08+i*.27, .11), (.78, .15, .035), t(), 'madeira', 0, (0, 0, R.uniform(-.04, .04))) for i in range(9)]
    for s in (-1, 1): [p.cubo((s*(.66+k*.035), R.uniform(-.04, .04), .13+k*.235), (.04, 2.42, .215), t(), 'madeira', 0, (R.uniform(-.008, .008), s*.15, 0)) for k in range(4)]; [p.tubo((s*.60, y, 0), (s*.76, y, 1.2+R.uniform(0, .25)), .045, t(), n=6, mat='madeira') for y in (-.95, .3)]
def abrigo():   # cobertura de toras e terra; z=0 no nivel do campo
    p = nova('abrigo', passo=1.2); [p.tubo((-1.9+R.uniform(-.15, .1), -1.25+i*.25, .16), (1.9+R.uniform(-.1, .15), -1.25+i*.25, .16), .125, tuple(v*R.uniform(.8, 1.1) for v in (.2, .15, .1)), n=8, mat='madeira') for i in range(11)]; p.bola((0, 0, .22), (1.75, 1.35, .42), (.16, .125, .085), 'reboco', seg=16); p.cx.append([0, 0, .32, 3.7, 2.6, .6])
    for s in (-1, 1): [p.cubo((s*(.95+.42*(i//4)), -1.32-.05*(i % 2), .13+.0*i), (.8, .36, .24), (.29, .25, .17), 'reboco', .09, (0, 0, R.uniform(-.2, .2))) for i in range(2)]
    [p.cubo((x, 1.36, .42+R.uniform(-.03, .03)), (.72, .36, .24), (.28*R.uniform(.85, 1.1), .24, .165), 'reboco', .09, (0, 0, R.uniform(-.15, .15))) for x in (-1.3, -.55, .2, .95)]
def cratera():   # borda no raio 1
    p = nova('cratera', passo=9, chao=False); t = bmesh.new(); r = random.Random(4); n = 22; F = [(.0, .04), (.45, .05), (.74, .15), (1., .30), (1.28, .17), (1.75, .02), (2.1, -.12)]; V = []
    for i, (a, z) in enumerate(F): V.append([t.verts.new((math.cos(k/n*2*pi)*a*q, math.sin(k/n*2*pi)*a*q, z*(1+(q-1)*4))) for k in range(n) for q in [1+r.uniform(-.09, .09)*(i > 1)]] if i else [t.verts.new((0, 0, z))])
    for k in range(n): j = (k+1) % n; t.faces.new((V[0][0], V[1][k], V[1][j])); [t.faces.new((V[i][k], V[i+1][k], V[i+1][j], V[i][j])) for i in range(1, len(F)-1)]
    for f in t.faces: f.smooth = True
    p.junta(t, 'reboco', (.17, .13, .09), 0); C = p.c
    for v in p.b.verts: d = math.hypot(v.co.x, v.co.y); k = .42+.58*min(1, d)**2; v[C] = (.17*k, .13*k, .09*k, 0)
tanque(); blindado(); caminhao(); jammer(); antiaereo(); asa(); fpv('vespa', 0); fpv('gaviao', 1); granada()
casa('casa1', 9, 6.6, 3, 2.3, 'tijolo', (1, .95, .9), (1, 1, 1)); casa('casa2', 11, 7, 3.1, 2.5, 'reboco', (.86, .82, .7), (.62, .6, .6)); casa('ruina', 10, 7, 3.1, 2.4, 'tijolo', (.85, .8, .78), (.8, .75, .75), ruina=True); galpao(); ponte(); base(); sacos(); poste(); portao(); alvo(); boneco()
predio(); escola(); seca('seca1', 6.2, 3); seca('seca2', 4.3, 8); trincho(); abrigo(); cratera()
# ---------- luz ambiente gravada nos vertices ----------
O = [p.fim() for p in L]; COL = {p.n: p.cx for p in L if p.cx}; w = bpy.data.worlds.new('w'); cena.world = w; w.light_settings.distance = 2.5
cena.render.engine = 'CYCLES'; cena.cycles.samples = 48; cena.render.bake.target = 'VERTEX_COLORS'; bpy.ops.mesh.primitive_plane_add(size=80); chao = bpy.context.object
for p, o in zip(L, O):
    fam = [q for q in O if q.name.split('.')[0] == o.name.split('.')[0]]; [setattr(q, 'hide_render', q not in fam) for q in O]; chao.hide_render = not p.chao; w.light_settings.distance = .06 if p.n.split('.')[0] in ('vespa', 'gaviao', 'granada') else 2.5
    m = o.data; a = m.color_attributes.new('Cor', 'FLOAT_COLOR', 'POINT'); m.color_attributes.active_color = a; m.color_attributes.render_color_index = m.color_attributes.find('Cor'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
    B = m.color_attributes['Base']; A = m.color_attributes['Cor']; veic = p.n.split('.')[0] in ('tanque', 'blindado', 'caminhao', 'interferidor', 'antiaereo')
    for i, v in enumerate(m.vertices):
        c = B.data[i].color; k = .16+.84*min(1, A.data[i].color[0]*1.1); q = [c[j] for j in range(3)]; z = v.co.z+p.o.z
        if veic: d = max(0, min(1, 1.25-z*.75))*.6; q = [q[j]*(1-d)+(.17, .135, .09)[j]*d for j in range(3)]   # barro embaixo
        A.data[i].color = (*[x*k for x in q], c[3])
    m.color_attributes.remove(B)
bpy.data.objects.remove(chao)
for o in O:
    if 'pai' in o: q = bpy.data.objects[o['pai']]; o.parent = q; o.location = o.location-q.matrix_world.translation if '.' not in q.name else o.location-Vector([p for p in L if p.n == q.name][0].o); del o['pai']
json.dump(COL, open(CAIXAS, 'w'), separators=(',', ':'))
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, export_apply=False, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_tangents=False)
for o in O: print(o.name, len(o.data.polygons), len(o.data.materials))
