# Inverno · modelos 3D gerados no Blender (bpy) e exportados para modelos3d.js
# Blender Z-up -> jogo Y-up: (x, y, z)_jogo = (x, z, -y)_blender
# Convenções: gume do machado aponta para +Y (Blender) = -Z do jogo (frente)
import bpy, bmesh, math, random, json, base64, struct, sys, os
from mathutils import Vector, Matrix, noise

OUT = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/home/claude/blender/out'
os.makedirs(OUT, exist_ok=True)
random.seed(7)
TAU = math.tau

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.device = 'CPU'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)

def mesh_from(name, verts, faces):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    return ob

def select_only(ob):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob

def apply_mods(ob):
    select_only(ob)
    for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def subsurf(ob, lv=1):
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = lv; m.render_levels = lv; apply_mods(ob)

def smooth(ob):
    for p in ob.data.polygons: p.use_smooth = True

def join(obs, name):
    select_only(obs[0])
    for o in obs[1:]: o.select_set(True)
    bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = name; return ob

def remesh(ob, voxel, decimate=None, smooth_it=6):
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True
    if smooth_it:
        s = ob.modifiers.new('cs', 'SMOOTH'); s.iterations = smooth_it; s.factor = .5
    if decimate:
        d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = decimate
    apply_mods(ob); smooth(ob)

# -------- cores por vértice (cor base x AO assada) --------
def paint(ob, fn):
    """fn(co: Vector, normal: Vector) -> (r,g,b) em 0..1"""
    me = ob.data
    if 'base' not in me.color_attributes:
        me.color_attributes.new('base', 'FLOAT_COLOR', 'POINT')
    a = me.color_attributes['base']
    for v in me.vertices:
        r, g, b = fn(v.co, v.normal)
        a.data[v.index].color = (r, g, b, 1)

def hexc(h, k=1.0):
    return (((h >> 16) & 255) / 255 * k, ((h >> 8) & 255) / 255 * k, (h & 255) / 255 * k)

def mixc(a, b, t):
    t = max(0, min(1, t)); return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def bake_ao(obs, dist=.05):
    sc = bpy.context.scene
    mat = bpy.data.materials.get('bake') or bpy.data.materials.new('bake')
    for ob in obs:
        if not ob.data.materials: ob.data.materials.append(mat)
        me = ob.data
        if 'ao' not in me.color_attributes: me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    for ob in obs:
        select_only(ob)
        ob.data.color_attributes.active_color = ob.data.color_attributes['ao']
        sc.render.bake.target = 'VERTEX_COLORS'
        sc.world.light_settings.distance = dist
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

# -------- exportação --------
EXPORT = {}
def export(ob, key, ao_strength=1.0, smooth_normals=True):
    """triangula e grava posições/normais/cores no espaço do jogo"""
    dg = bpy.context.evaluated_depsgraph_get()
    eo = ob.evaluated_get(dg); me = eo.to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None
    base = me.color_attributes.get('base'); ao = me.color_attributes.get('ao')
    pos, nor, col, idx = [], [], [], []
    vmap = {}
    for poly in me.polygons:
        tri = []
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            v = me.vertices[vi]
            n = me.corner_normals[li].vector if not smooth_normals else v.normal
            key_v = (vi, round(n.x, 3), round(n.y, 3), round(n.z, 3))
            if key_v not in vmap:
                vmap[key_v] = len(pos) // 3
                co = ob.matrix_world @ v.co
                nn = (ob.matrix_world.to_3x3() @ n).normalized()
                pos += [co.x, co.z, -co.y]; nor += [nn.x, nn.z, -nn.y]
                c = base.data[vi].color if base else (1, 1, 1, 1)
                a = ao.data[vi].color[0] if ao else 1
                a = 1 - (1 - a) * ao_strength
                # cor em sRGB-ish: o jogo usa cores lineares em vertexColors
                col += [max(0, min(255, int((c[i] ** 2.2) * a * 255))) for i in range(3)]
            tri.append(vmap[key_v])
        idx += tri
    eo.to_mesh_clear()
    b64 = lambda fmt, arr: base64.b64encode(struct.pack('<%d%s' % (len(arr), fmt), *arr)).decode()
    EXPORT[key] = {'p': b64('f', pos), 'n': b64('b', [max(-127, min(127, round(x * 127))) for x in nor]), 'c': b64('B', col),
                   'i': b64('H' if len(pos) // 3 < 65536 else 'I', idx), 'big': len(pos) // 3 >= 65536,
                   'v': len(pos) // 3, 't': len(idx) // 3}
    print('export', key, EXPORT[key]['v'], 'verts', EXPORT[key]['t'], 'tris')

# =====================================================================
# MACHADO DE LENHADOR (estilo machado de floresta escandinavo, ~57 cm)
# origem na mão direita no cabo; cabo ao longo de +Z; gume para +Y
# =====================================================================
def axe():
    # --- cabo: anéis elípticos com perfil, barriga e calombo na base ---
    zs = [(-.160, .026, .019), (-.150, .031, .021), (-.128, .029, .020), (-.105, .022, .0155), (-.07, .0195, .0138),
          (0, .0192, .0136), (.12, .0198, .0139), (.25, .0205, .0142), (.36, .0218, .0150), (.42, .0226, .0158),
          (.445, .021, .0165), (.505, .021, .0165), (.512, .018, .0145)]
    # interpolar mais anéis
    rings = []
    for i in range(len(zs) - 1):
        a, b = zs[i], zs[i + 1]
        n = max(1, int((b[0] - a[0]) / .02))
        for k in range(n):
            t = k / n; rings.append(tuple(a[j] + (b[j] - a[j]) * t for j in range(3)))
    rings.append(zs[-1])
    seg = 16; verts = []; faces = []
    for (z, ay, bx) in rings:
        belly = -.010 * math.sin(math.pi * (z + .16) / .66)      # curva suave para trás (lado do talão)
        for s in range(seg):
            th = s / seg * TAU
            verts.append((bx * math.cos(th), belly + ay * math.sin(th), z))
    for r in range(len(rings) - 1):
        for s in range(seg):
            a = r * seg + s; b = r * seg + (s + 1) % seg
            faces.append((a, b, b + seg, a + seg))
    cb = len(verts); verts.append((0, 0, rings[0][0] - .004)); ct = len(verts); verts.append((0, 0, rings[-1][0] + .002))
    for s in range(seg):
        faces.append((cb, (s + 1) % seg, s))
        L = (len(rings) - 1) * seg; faces.append((ct, L + s, L + (s + 1) % seg))
    handle = mesh_from('cabo', verts, faces); smooth(handle)
    def wood(co, n):
        grain = .5 + .5 * math.sin(co.z * 140 + 6 * noise.noise(Vector((co.x * 40, co.y * 40, co.z * 6))))
        c = mixc(hexc(0xa8774a), hexc(0x83582f), grain * .55)
        # pátina escura onde a mão segura e no calombo
        g = math.exp(-((co.z - .0) / .07) ** 2) * .35 + math.exp(-((co.z + .14) / .03) ** 2) * .25
        return mixc(c, hexc(0x4a3220), g)
    paint(handle, wood)

    # --- cabeça: sólido lofted (talão -> olho -> pescoço -> gume abaulado) ---
    zc = .465
    N, M = 30, 11
    def prof(s):  # s: 0 talão (y=-.045) .. 1 gume (y=.155)
        y = -.045 + s * .20
        if y < -.022:   top, bot, w = .030, -.030, .0175          # talão (poll)
        elif y < .022:  top, bot, w = .036, -.036, .0205          # olho
        else:
            k = max(0.0, min(1.0, (y - .022) / .133))
            top = .030 + .024 * k ** 1.7                           # gume se abre para cima
            bot = -.032 - .036 * k ** 1.5                          # e um pouco mais para baixo (barba)
            w = .0185 * (1 - k) ** 1.25 + .0012
        # transição suave do talão para o olho
        return y, top, bot, w
    verts = []; faces = []
    for i in range(N):
        s = i / (N - 1)
        y, top, bot, w = prof(s)
        for j in range(M):
            v = j / (M - 1); z = bot + (top - bot) * v
            yy = y
            if s > .9:   # gume abaulado (convexo)
                mid = (z - (top + bot) / 2) / ((top - bot) / 2)
                yy = y - .012 * mid * mid
            bulge = 1 - .35 * (2 * v - 1) ** 2                      # bochechas convexas
            verts.append((w * bulge, yy, zc + z))
    off = len(verts)
    for i in range(N):
        for j in range(M):
            x, y, z = verts[i * M + j]; verts.append((-x, y, z))
    for i in range(N - 1):
        for j in range(M - 1):
            a = i * M + j; b = a + M
            faces.append((a, b, b + 1, a + 1))
            faces.append((off + a, off + a + 1, off + b + 1, off + b))
    for i in range(N - 1):     # topo e base
        a = i * M + (M - 1); b = (i + 1) * M + (M - 1)
        faces.append((a, b, off + b, off + a))
        a = i * M; b = (i + 1) * M
        faces.append((a, off + a, off + b, b))
    for j in range(M - 1):     # face do talão e fio
        faces.append((j, j + 1, off + j + 1, off + j))
        a = (N - 1) * M + j; faces.append((a, off + a, off + a + 1, a + 1))
    head = mesh_from('cabeca', verts, faces)
    bv = head.modifiers.new('b', 'BEVEL'); bv.width = .0018; bv.segments = 2; bv.limit_method = 'ANGLE'
    apply_mods(head); smooth(head)
    def steel(co, n):
        y = co.y; edge = max(0, min(1, (y - .105) / .035))
        scale = .5 + .5 * noise.noise(Vector((co.x * 60, co.y * 60, co.z * 60)))
        forge = mixc(hexc(0x474b50), hexc(0x62676c), scale)          # carepa de forja
        bright = mixc(hexc(0x8e979e), hexc(0xd7dee3), (y - .13) / .025)
        c = mixc(forge, bright, edge)
        if y < -.03: c = mixc(c, hexc(0x6a6e72), .5)                   # talão batido
        return c
    paint(head, steel)
    # cunha no topo do cabo (madeira mais clara) + amarração de corda de reforço
    wedge = mesh_from('cunha', [(-.0025, -.019, .505), (.0025, -.019, .505), (.0025, .019, .505), (-.0025, .019, .505),
                                (-.0025, -.019, .511), (.0025, -.019, .511), (.0025, .019, .511), (-.0025, .019, .511)],
                      [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    paint(wedge, lambda c, n: hexc(0x5c3c22))
    # corda: hélice tubular
    pts = []
    for k in range(140):
        t = k / 139; th = t * TAU * 7; z = .355 + .05 * t
        pts.append((.0172 * math.cos(th), -.0045 + .0215 * math.sin(th), z))
    cu = bpy.data.curves.new('corda', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0028; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    rope = bpy.data.objects.new('corda', cu); bpy.context.collection.objects.link(rope)
    select_only(rope); bpy.ops.object.convert(target='MESH'); smooth(rope)
    paint(rope, lambda c, n: mixc(hexc(0xb98a52), hexc(0x8a6236), .5 + .5 * math.sin(c.z * 900)))
    bake_ao([handle, head, wedge], .04); bake_ao([rope], .01)
    export(handle, 'axe_handle'); export(head, 'axe_head'); export(wedge, 'axe_wedge'); export(rope, 'axe_wrap', .6)
    return [handle, head, wedge, rope]

# =====================================================================
# LUVAS DE COURO: dedos moldados ao redor de um objeto cilíndrico de raio R
# eixo do objeto = Z (Blender) = Y do jogo; palma no lado +X (mão direita)
# =====================================================================
def capsule(a, b, r, name='seg'):
    a = Vector(a); b = Vector(b); d = b - a; L = d.length
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=r, depth=L, location=(a + b) / 2)
    cy = bpy.context.active_object
    cy.rotation_mode = 'QUATERNION'; cy.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    parts = [cy]
    for p in (a, b):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r, location=p); parts.append(bpy.context.active_object)
    return parts

def glove(R, name, curl=1.0, thumb_mode='wrap'):
    parts = []
    Rr = R + .0115                         # raio do caminho do centro dos dedos
    fingers = [(.026, .0108, (.037, .026, .021)), (.006, .0112, (.040, .028, .023)),
               (-.014, .0108, (.037, .026, .021)), (-.032, .0094, (.029, .021, .018))]
    for (z, r, L) in fingers:
        phi = math.radians(28)
        rr = Rr + (r - .011)
        p = Vector((rr * math.cos(phi), rr * math.sin(phi), z))
        pts = [p]
        for seg_len in L:
            d = 2 * math.asin(min(.99, seg_len / (2 * rr))) * curl
            phi += d; pts.append(Vector((rr * math.cos(phi), rr * math.sin(phi), z - .0015)))
        for a, b in zip(pts, pts[1:]): parts += capsule(a, b, r)
        r *= .93
    # polegar: dá a volta por trás (-Y) e repousa sobre o indicador
    tr = Rr + .002
    phis = [math.radians(-38), math.radians(-88), math.radians(-128), math.radians(-160)]
    zs = [.020, .032, .036, .036]
    if thumb_mode == 'side':
        phis = [math.radians(-30), math.radians(-60), math.radians(-85), math.radians(-105)]
    tp = [Vector((tr * math.cos(f) + (.012 if i == 0 else 0), tr * math.sin(f), z)) for i, (f, z) in enumerate(zip(phis, zs))]
    for a, b in zip(tp, tp[1:]): parts += capsule(a, b, .0122)
    # palma + dorso: casca curva no lado +X, cobrindo phi -45..35
    vs = []; fs = []; nu, nv = 10, 8
    for iu in range(nu):
        f = math.radians(-50 + 85 * iu / (nu - 1))
        for iv in range(nv):
            z = -.048 + .088 * iv / (nv - 1)
            pu = math.sin(math.pi * iu / (nu - 1)) ** .6; pv = math.sin(math.pi * iv / (nv - 1)) ** .6
            for k2, rad in enumerate((R + .004, R + .006 + .02 * pu * pv)):
                vs.append((rad * math.cos(f) + (.004 * pu * pv if k2 else 0), rad * math.sin(f), z))
    def vid(iu, iv, k): return (iu * nv + iv) * 2 + k
    for iu in range(nu - 1):
        for iv in range(nv - 1):
            for k in (0, 1):
                q = (vid(iu, iv, k), vid(iu + 1, iv, k), vid(iu + 1, iv + 1, k), vid(iu, iv + 1, k))
                fs.append(q if k else q[::-1])
    for iu in range(nu - 1):
        for iv in (0, nv - 1):
            fs.append((vid(iu, iv, 0), vid(iu + 1, iv, 0), vid(iu + 1, iv, 1), vid(iu, iv, 1)))
    for iv in range(nv - 1):
        for iu in (0, nu - 1):
            fs.append((vid(iu, iv, 0), vid(iu, iv + 1, 0), vid(iu, iv + 1, 1), vid(iu, iv, 1)))
    palm = mesh_from('palma', vs, fs); parts.append(palm)
    # punho da luva (cano) que desce para o antebraço
    wc = Vector((R + .022, -.004, -.045)); we = Vector((R + .026, .004, -.082))
    parts += capsule(wc, we, .027)
    hand = join(parts, name)
    remesh(hand, .003, decimate=.12, smooth_it=10)
    def leather(co, n):
        k = .5 + .5 * noise.noise(Vector((co.x * 120, co.y * 120, co.z * 120)))
        c = mixc(hexc(0x8a6448), hexc(0x6e4c34), k)
        if co.z < -.07: c = mixc(c, hexc(0x3a2a20), .6)         # cano da luva mais escuro
        return c
    paint(hand, leather)
    bake_ao([hand], .02)
    return hand

def hands():
    out = []
    for R, key in ((.019, 'hand_grip'), (.034, 'hand_hold'), (.05, 'hand_wide')):
        h = glove(R, key); export(h, key); out.append(h)
        h.location.x += len(out) * .14
    return out

# =====================================================================
# MANGA DO CASACO (cotovelo em z=0, punho em z=1) com dobras e punho de lã
# =====================================================================
def sleeve():
    rings = 40; seg = 18; vs = []; fs = []
    for i in range(rings):
        t = i / (rings - 1)
        for s in range(seg):
            th = s / seg * TAU
            r = .072 - .02 * t
            r += .004 * noise.noise(Vector((math.cos(th) * 2, math.sin(th) * 2, t * 9)))   # dobras do tecido
            if t > .86: r = .052 + .0025 * math.cos(th * 9)                                    # punho canelado
            vs.append((r * math.cos(th), r * math.sin(th), t))
    for i in range(rings - 1):
        for s in range(seg):
            a = i * seg + s; b = i * seg + (s + 1) % seg
            fs.append((a, b, b + seg, a + seg))
    ob = mesh_from('manga', vs, fs); smooth(ob)
    def cloth(co, n):
        t = co.z
        if t > .86: return mixc(hexc(0x7a2e27), hexc(0x5c211c), .5 + .5 * math.cos(math.atan2(co.y, co.x) * 9))
        k = .5 + .5 * noise.noise(Vector((co.x * 80, co.y * 80, t * 30)))
        return mixc(hexc(0x2e4a4c), hexc(0x223a3c), k)
    paint(ob, cloth); bake_ao([ob], .03); export(ob, 'sleeve', .7)
    return ob

# =====================================================================
# TOCHA DE CASCA DE BÉTULA (galho rachado + casca enrolada em cone + cordão)
# empunhadura na origem
# =====================================================================
def torch():
    parts = []
    st = mesh_from('galho', *cyl_ring(-.17, .34, .017, .021, 10, wobble=.002))
    smooth(st); paint(st, lambda c, n: mixc(hexc(0x6e5038), hexc(0x4e3826), .5 + .5 * noise.noise(Vector((c.x * 50, c.y * 50, c.z * 30)))))
    # casca de bétula em espiral (fita com espessura)
    vs = []; fs = []; turns = 4.5; steps = 120; width = .035
    for k in range(steps):
        t = k / (steps - 1); th = t * TAU * turns
        r = .026 + .018 * t
        for w in (0, 1):
            z = .25 + t * .12 + w * width * (1 - t * .3)
            rr = r + w * .006
            vs.append((rr * math.cos(th), rr * math.sin(th), z))
    for k in range(steps - 1):
        a = k * 2; fs.append((a, a + 2, a + 3, a + 1))
    bark = mesh_from('casca', vs, fs)
    ss = bark.modifiers.new('ss', 'SUBSURF'); ss.levels = 2; ss.subdivision_type = 'SIMPLE'
    so = bark.modifiers.new('so', 'SOLIDIFY'); so.thickness = .0025; apply_mods(bark); smooth(bark)
    def birch(co, n):
        k = noise.noise(Vector((math.atan2(co.y, co.x) * 6, 0, co.z * 420)))
        c = mixc(hexc(0xf1ece0), hexc(0xd9d1c0), .5 + .5 * noise.noise(co * 150))
        if k > .42: c = hexc(0x2b2622)              # lenticelas escuras
        ch = max(0, min(1, (co.z - .33) / .06))                           # topo chamuscado
        return mixc(c, hexc(0x1d1612), ch)
    paint(bark, birch)
    # resina escura dentro do cone
    rs = mesh_from('resina', *cyl_ring(.27, .40, .022, .034, 12))
    paint(rs, lambda c, n: mixc(hexc(0x3a2412), hexc(0x120b06), (c.z - .3) / .1))
    # cordões
    cords = []
    for z in (.275, .31):
        bpy.ops.mesh.primitive_torus_add(major_radius=.03 + (z - .25) * .15, minor_radius=.0028, location=(0, 0, z), major_segments=24, minor_segments=6)
        o = bpy.context.active_object; paint(o, lambda c, n: hexc(0x9a7444)); cords.append(o)
    allp = [st, bark, rs] + cords
    bake_ao(allp, .02)
    t = join(allp, 'tocha'); export(t, 'torch')
    return t

def cyl_ring(z0, z1, r0, r1, seg, rings=8, wobble=0.0, cap=True):
    vs = []; fs = []
    for i in range(rings):
        t = i / (rings - 1); z = z0 + (z1 - z0) * t; r = r0 + (r1 - r0) * t
        ox = wobble * math.sin(t * 5); oy = wobble * math.cos(t * 4)
        for s in range(seg):
            th = s / seg * TAU; vs.append((ox + r * math.cos(th), oy + r * math.sin(th), z))
    for i in range(rings - 1):
        for s in range(seg):
            a = i * seg + s; b = i * seg + (s + 1) % seg; fs.append((a, b, b + seg, a + seg))
    if cap:
        fs.append(tuple(range(seg))[::-1]); fs.append(tuple(range((rings - 1) * seg, rings * seg)))
    return vs, fs

# =====================================================================
# TORA COM CASCA, METADES RACHADAS, TOCO DE RACHAR
# =====================================================================
def bark_log(name, L, R, seg=22, half=None, rough=.006, sub=True):
    """cilindro ao longo de X (comprimento L), raio R. half=+1/-1 gera meia tora (corte em plano y=0)"""
    rings = 12; vs = []; fs = []
    ths = [s / seg * (math.pi if half else TAU) for s in range(seg + (1 if half else 0))]
    for i in range(rings):
        x = -L / 2 + L * i / (rings - 1)
        for th in ths:
            n = noise.noise(Vector((math.cos(th) * 3, math.sin(th) * 3, x * 4)))
            r = R * (1 + .02 * math.sin(th * 7 + x * 3)) + rough * n
            y, z = r * math.cos(th), r * math.sin(th)
            if half: y, z = r * math.cos(th), r * math.sin(th) * half
            vs.append((x, y, z))
    S = len(ths)
    for i in range(rings - 1):
        for s in range(S - (1 if half else 0)):
            a = i * S + s; b = i * S + (s + 1) % S
            fs.append((a, b, b + S, a + S) if not half or half > 0 else (a, a + S, b + S, b))
    # tampas (topo com anéis)
    capc = []
    for end, i in ((0, 0), (1, rings - 1)):
        c = len(vs); vs.append((-L / 2 + L * end, 0, 0)); capc.append(c)
        for s in range(S - (1 if half else 0)):
            a = i * S + s; b = i * S + (s + 1) % S
            fs.append((c, b, a) if end == 0 else (c, a, b))
    if half:   # face rachada (plano z=0) rugosa
        for i in range(rings - 1):
            a, b = i * S, i * S + S - 1
            fs.append((a, a + S, b + S, b) if half > 0 else (a, b, b + S, a + S))
    ob = mesh_from(name, vs, fs)
    if sub: subsurf(ob, 1)
    smooth(ob)
    if half:   # deslocar a face rachada
        for v in ob.data.vertices:
            if abs(v.co.z) < .004: v.co.z += half * .006 * noise.noise(Vector((v.co.x * 20, v.co.y * 30, 0)))
    def col(co, n):
        rr = math.hypot(co.y, co.z)
        end = abs(abs(co.x) - L / 2) < .006
        split = half and abs(co.z) < .006
        if end or split:
            ring = .5 + .5 * math.sin(rr * 260 + 3 * noise.noise(Vector((co.y * 20, co.z * 20, 0))))
            c = mixc(hexc(0xd9b383), hexc(0xb88a58), ring * .7)
            if rr > R * .88 and not split: c = hexc(0x4b3626)
            return c
        k = .5 + .5 * noise.noise(Vector((co.x * 9, co.y * 40, co.z * 40)))
        c = mixc(hexc(0x5a4434), hexc(0x352619), k)
        if noise.noise(Vector((co.x * 5, co.y * 18, co.z * 18))) > .62: c = mixc(c, hexc(0x6c7a5a), .4)  # líquen
        return c
    paint(ob, col)
    return ob

def wood_objects():
    log = bark_log('tora', 1.05, .11); bake_ao([log], .06); export(log, 'log')
    lod = bark_log('tora_lod', 1.05, .11, seg=10, sub=False); bake_ao([lod], .06); export(lod, 'log_lod')
    small = bark_log('tora_mao', .36, .048, seg=16); bake_ao([small], .03); export(small, 'log_small')
    h1 = bark_log('meia_a', .42, .13, seg=14, half=1, rough=.004); h2 = bark_log('meia_b', .42, .13, seg=14, half=-1, rough=.004)
    for h in (h1, h2): bake_ao([h], .04)
    export(h1, 'split_a'); export(h2, 'split_b')
    # toco de rachar (cepo) com marcas de machado no topo
    stump = bark_log('cepo', .34, .21, seg=24, rough=.01)
    stump.rotation_euler = (0, math.radians(90), 0); select_only(stump); bpy.ops.object.transform_apply(rotation=True)
    for v in stump.data.vertices:
        if v.co.z > .165:
            v.co.z += .004 * math.sin(v.co.x * 60) * math.exp(-(v.co.y * 8) ** 2)
    stump.location.z = .17; select_only(stump); bpy.ops.object.transform_apply(location=True)
    bake_ao([stump], .06); export(stump, 'block')
    return [log, small, h1, h2, stump]

# =====================================================================
# PANELA (billy can) COM ALÇA E NEVE, NINHO DE ACENDEDOR, PEDRA, RAÇÃO
# =====================================================================
def pot():
    vs, fs = cyl_ring(-.05, .05, .058, .062, 24, rings=6, cap=False)
    seg = 24; fs.append(tuple(range(seg))[::-1])
    body = mesh_from('panela', vs, fs)
    so = body.modifiers.new('so', 'SOLIDIFY'); so.thickness = .002; apply_mods(body); smooth(body)
    paint(body, lambda c, n: mixc(hexc(0x9aa3a8), hexc(0x2b2a29), max(0, (-.03 - c.z) / .02)))   # fundo enegrecido de fogo
    pts = [(.062 * math.cos(a), 0, .05 + .055 * math.sin(a)) for a in [i / 20 * math.pi for i in range(21)]]
    cu = bpy.data.curves.new('alca', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0018
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    bail = bpy.data.objects.new('alca', cu); bpy.context.collection.objects.link(bail); select_only(bail); bpy.ops.object.convert(target='MESH')
    paint(bail, lambda c, n: hexc(0x7d868c))
    bpy.ops.mesh.primitive_circle_add(vertices=24, radius=.056, fill_type='NGON', location=(0, 0, .028))
    snow = bpy.context.active_object; subsurf(snow, 2)
    for v in snow.data.vertices: v.co.z += .01 * (1 - (v.co.x ** 2 + v.co.y ** 2) / .0031) + .003 * noise.noise(v.co * 90)
    smooth(snow); paint(snow, lambda c, n: hexc(0xeef4fa))
    allp = [body, bail, snow]; bake_ao(allp, .03)
    p = join(allp, 'panela'); export(p, 'pot')

def tinder():
    strands = []
    for k in range(22):
        pts = []; a0 = random.random() * TAU; r0 = .03 + random.random() * .012
        for i in range(9):
            a = a0 + i * .55; r = r0 + .006 * math.sin(i * 1.7)
            pts.append((r * math.cos(a), r * math.sin(a), .012 * math.sin(i * .9 + k) + (random.random() - .5) * .01))
        cu = bpy.data.curves.new('f', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0016; cu.bevel_resolution = 0
        sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        cu.resolution_u = 3
        o = bpy.data.objects.new('f', cu); bpy.context.collection.objects.link(o); strands.append(o)
    for o in strands: select_only(o); bpy.ops.object.convert(target='MESH')
    nest = join(strands, 'ninho'); smooth(nest)
    paint(nest, lambda c, n: mixc(hexc(0xc9a467), hexc(0x8a6a3c), .5 + .5 * noise.noise(c * 200)))
    bake_ao([nest], .015); export(nest, 'tinder', .8)

def rock():
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=.05)
    r = bpy.context.active_object
    for v in r.data.vertices:
        v.co *= 1 + .22 * noise.noise(v.co * 25) + .06 * noise.noise(v.co * 90)
    r.scale = (1.15, .9, .75); select_only(r); bpy.ops.object.transform_apply(scale=True); smooth(r)
    paint(r, lambda c, n: mixc(hexc(0x6f6c6c), hexc(0x4a4848), .5 + .5 * noise.noise(c * 70)))
    bake_ao([r], .02); export(r, 'rock')
    bpy.ops.mesh.primitive_cube_add(size=1)
    b = bpy.context.active_object; b.scale = (.05, .022, .1); select_only(b); bpy.ops.object.transform_apply(scale=True)
    bv = b.modifiers.new('b', 'BEVEL'); bv.width = .006; bv.segments = 3; apply_mods(b); smooth(b)
    paint(b, lambda c, n: hexc(0x8f2f2a) if abs(c.z) < .022 else mixc(hexc(0xb4874a), hexc(0x9c7038), .5 + .5 * noise.noise(c * 80)))
    bake_ao([b], .02); export(b, 'ration')

# =====================================================================
reset()
built = {'axe': axe()}
reset(); hands()
reset(); sleeve()
reset(); torch()
reset(); wood_objects()
reset(); pot(); tinder(); rock()
with open(os.path.join(OUT, 'modelos3d.json'), 'w') as f: json.dump(EXPORT, f)
print('total', sum(e['t'] for e in EXPORT.values()), 'tris')
