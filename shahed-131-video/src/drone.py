"""Modelo visual do Shahed 131 (2,60 m x 2,20 m). Forma externa a partir do desenho
de 5 vistas publicado no Wikimedia Commons (CC BY 4.0). O interior e apenas esquematico."""
import bpy, math, numpy as np
from mathutils import Vector

R = 0.135                       # raio da fuselagem
def P(s, y, z): return (1.3 - s, y, z)      # s = distancia a partir do nariz; nariz em +X

def mesh(name, v, f, mat=None, smooth=35, parent=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(map(float, p)) for p in v], [], f); m.validate()
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    import bmesh
    b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(m); b.free()
    if smooth:
        for p in m.polygons: p.use_smooth = True
        m.set_sharp_from_angle(angle=math.radians(smooth))
    if mat: m.materials.append(mat)
    if parent: o.parent = parent
    return o

def grid(rows):
    n, k = len(rows), len(rows[0])
    return [p for r in rows for p in r], [(i*k+j, i*k+j+1, (i+1)*k+j+1, (i+1)*k+j) for i in range(n-1) for j in range(k-1)]

def lathe(name, prof, mat, parent, squash=1.0, seg=64, smooth=35, center=(0, 0)):
    rows = [[P(s, center[0]+r*math.cos(a), center[1]+r*squash*math.sin(a))
             for a in np.linspace(0, 2*math.pi, seg+1)] for s, r in prof]
    return mesh(name, *grid(rows), mat, smooth, parent)

def fus_r(s):
    if s < .5: return R*math.sqrt(max(0, 1-((.5-s)/.5)**2))**.92
    if s < 2.0: return R
    return R-(R-.108)*((s-2.0)/.34)**1.5

def le(y): y = abs(y); return .72+(max(y, .13)-.13)/.93*1.40
TE = 2.37
def thick(y): return .165*(1-abs(y)/1.06)**1.15+.032
def wz(s, y):
    c = TE-le(y); u = min(1, max(0, (s-le(y))/c))
    n = 5*(.2969*math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)
    return max(n*thick(y), .009*min(1, u*30))

def box(name, s0, s1, w, h, mat, parent, z=0, y=0, bev=.012):
    v = [P(s, y+a*w/2, z+b*h/2) for s in (s0, s1) for a in (-1, 1) for b in (-1, 1)]
    f = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    o = mesh(name, v, f, mat, 0, parent)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    return o

def line(name, pts, mat, parent, r=.0016, cyc=False):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 1
    s = c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u = cyc
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); c.materials.append(mat); o.parent = parent
    return o

def principled(name, col, rough=.5, metal=0, emit=0, bump=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if bump:
        t = n.new('ShaderNodeTexCoord'); z = n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 5
        z.inputs['Detail'].default_value = 8
        r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .35; r.inputs['From Max'].default_value = .7
        r.inputs['To Min'].default_value = rough-.12; r.inputs['To Max'].default_value = rough+.16
        l.new(t.outputs['Object'], z.inputs['Vector']); l.new(z.outputs[0], r.inputs['Value']); l.new(r.outputs[0], b.inputs['Roughness'])
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'
        x.inputs[6].default_value = (*[c*.80 for c in col], 1); x.inputs[7].default_value = (*[min(1, c*1.08) for c in col], 1)
        l.new(z.outputs[0], x.inputs[0]); l.new(x.outputs[2], b.inputs['Base Color'])
    return m

def build(interior=False, shell=None):
    root = bpy.data.objects.new('Shahed131', None); bpy.context.collection.objects.link(root)
    M = dict(shell=shell or principled('Casco', (.50, .52, .51), .46, bump=True),
             dark=principled('Juntas', (.035, .04, .042), .7), metal=principled('Motor', (.09, .095, .1), .38, .85),
             alu=principled('Aluminio', (.55, .55, .54), .35, .9), wood=principled('Madeira', (.36, .17, .06), .35),
             tip=principled('Ponta', (.75, .45, .04), .4))
    sh = M['shell']
    ss = [.5*(1-math.cos(t)) for t in np.linspace(0, math.pi/2, 26)]+list(np.linspace(.55, 2.34, 40))
    lathe('Fuselagem', [(s, fus_r(s)) for s in ss]+[(2.34, 0)], sh, root, 1.06)
    ys = np.linspace(0, 1.06, 30); us = [(1-math.cos(t))/2 for t in np.linspace(0, math.pi, 41)]
    for sg, nm in ((1, 'E'), (-1, 'D')):
        rows = []
        for y in ys:
            L = le(y); c = TE-L
            up = [P(L+u*c, sg*y, wz(L+u*c, y)) for u in us]; dn = [P(L+u*c, sg*y, -wz(L+u*c, y)) for u in us]
            rows.append(up+dn[::-1])
        v, f = grid(rows); k = len(rows[0]); f.append(tuple(range((len(rows)-1)*k, len(rows)*k)))
        mesh('Asa_'+nm, v, f, sh, 40, root)
        a, b = .16, 1.04
        v = [P(2.385, sg*y, z) for y in (a, b) for z in (-.0095, .0095)]+[P(2.50, sg*y, z) for y in (a, b) for z in (-.002, .002)]
        mesh('Elevon_'+nm, v, [(0,1,3,2),(4,6,7,5),(1,5,7,3),(0,2,6,4),(0,4,5,1),(2,3,7,6)], sh, 0, root)
        pr = [(2.08, -.018), (2.55, -.018), (2.56, .25), (2.33, .25), (2.24, .12)]
        v = [P(s, sg*(1.06+d), z) for d in (0, .016) for s, z in pr]; n = len(pr)
        o = mesh('Estabilizador_'+nm, v, [tuple(range(n)), tuple(range(n, 2*n))]+[(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)], sh, 0, root)
        bv = o.modifiers.new('b', 'BEVEL'); bv.width = .004; bv.segments = 2
        # juntas e tampas de inspecao (face inferior)
        for hs in ([(1.42,.22),(1.42,.40),(1.88,.52),(1.88,.22)], [(2.0,.24),(2.0,.60),(2.27,.60),(2.27,.24)],
                   [(2.0,.68),(2.0,.86),(2.27,.86),(2.27,.68)], [(1.70,.64),(1.92,.84),(1.92,.64)]):
            pts = []
            for i in range(len(hs)):
                (s0, y0), (s1, y1) = hs[i], hs[(i+1) % len(hs)]
                pts += [P(s0+(s1-s0)*t, sg*(y0+(y1-y0)*t), -wz(s0+(s1-s0)*t, y0+(y1-y0)*t)) for t in np.linspace(0, 1, 9)[:-1]]
            line('Tampa_'+nm, pts, M['dark'], root, cyc=True)
        line('Junta_'+nm, [P(s, sg*.66, wz(s, .66)) for s in np.linspace(le(.66)+.01, TE, 20)], M['dark'], root)
        for y in (.30, .60, .90): box('Dobradica', 2.33, 2.43, .016, .035, M['dark'], root, y=sg*y, bev=.004)
    for s in (.48, .96, 2.02):
        line('Anel', [P(s, (fus_r(s)+.0003)*math.cos(a), 1.06*(fus_r(s)+.0003)*math.sin(a)) for a in np.linspace(0, 2*math.pi, 65)[:-1]], M['dark'], root)
    lathe('Tubo_Pitot', [(1.36, 0), (1.36, .004), (1.75, .004), (1.75, 0)], M['alu'], root, seg=10, center=(.62, .0))
    # motor (visual)
    lathe('Carter', [(2.33,0),(2.33,.062),(2.50,.062),(2.515,.03),(2.56,.03),(2.56,0)], M['metal'], root)
    for i in range(6): lathe('Aleta', [(2.36+i*.022,.05),(2.36+i*.022,.088),(2.368+i*.022,.088),(2.368+i*.022,.05)], M['alu'], root)
    for y in (-1, 1): box('Cabecote', 2.36, 2.47, .07, .05, M['metal'], root, y=y*.10, bev=.01)
    lathe('Escape', [(2.36,0),(2.36,.02),(2.52,.02),(2.52,.014),(2.45,.014)], M['alu'], root, center=(.06, -.09), seg=24)
    # helice
    hub = bpy.data.objects.new('Helice', None); bpy.context.collection.objects.link(hub); hub.parent = root
    hub.location = P(2.575, 0, 0)
    def prop(r0, r1, mat, nm):
        for sg in (1, -1):
            rows = []
            for r in np.linspace(r0, r1, 18):
                t = r/.33; c = (.030+.042*math.sin(math.pi*min(1, t)**.75))*(1 if t < .93 else math.sqrt(max(.02, 1-((t-.93)/.07)**2)))
                tw = math.radians(62-42*t); th = .016*(1-t)+.005
                ring = []
                for a in np.linspace(0, 2*math.pi, 17):
                    x, h = c/2*math.cos(a), th/2*math.sin(a)
                    ring.append((x*math.cos(tw)-h*math.sin(tw), sg*(x*math.sin(tw)+h*math.cos(tw)), sg*r))
                rows.append(ring)
            v, f = grid(rows); k = 17; f.append(tuple(range(17*k, 18*k)))
            mesh(nm, v, f, mat, 50, hub)
    prop(.0, .285, M['wood'], 'Pa'); prop(.285, .33, M['tip'], 'Pa_ponta')
    c = lathe('Cubo', [(1.3-.02,0),(1.3-.02,.028),(1.3+.02,.028),(1.3+.035,.012),(1.3+.035,0)], M['alu'], hub)
    parts = {}
    if interior:    # blocos esquematicos, sem detalhe de engenharia
        def g(n, c): return principled(n, c, .4, 0, .22)
        parts['ogiva'] = lathe('ESQ_Ogiva', [(.07,0)]+[(s, fus_r(s)*.80) for s in np.linspace(.08,.46,16)]+[(.46,0)], g('Ogiva', (.95,.13,.03)), root)
        parts['nav'] = box('ESQ_Navegacao', .56, .86, .15, .12, g('Nav', (.02,.50,.62)), root)
        parts['tanque'] = lathe('ESQ_Combustivel', [(.98,0),(.98,.09),(1.01,.105),(1.90,.105),(1.93,.09),(1.93,0)], g('Tanque', (.95,.50,.04)), root)
    return root, hub, M, parts
