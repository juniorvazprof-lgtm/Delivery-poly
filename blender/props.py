"""Objetos "de mao" (tigela, macarrao, ovo...) -> jogo/assets/props.glb
   e as fotos de lamen usadas nas embalagens   -> arte/fotos/*.png
   uso: python blender/props.py [glb|fotos]     (pacote bpy 4.5)"""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, noise
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene

def mat(nome, cor, rough=.5, metal=0, sss=0, trans=0, coat=0):
    m = bpy.data.materials.get(nome)
    if m: return m
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Subsurface Weight'].default_value = sss
    b.inputs['Subsurface Radius'].default_value = (.01, .005, .002)
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['Coat Weight'].default_value = coat
    return m

def objeto(nome, verts, faces, m, uvs=None, suave=True):
    me = bpy.data.meshes.new(nome); me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o)
    me.materials.append(m)
    if uvs:
        l = me.uv_layers.new(name='UVMap')
        for li in me.loops: l.data[li.index].uv = uvs[li.vertex_index]
    me.polygons.foreach_set('use_smooth', [suave]*len(me.polygons)); me.update()
    return o

def torno(nome, perfil, m, seg=48, fn=None):
    """superficie de revolucao; perfil = [(raio, z)...]"""
    v, f, uv = [], [], []
    for i, (r, z) in enumerate(perfil):
        for s in range(seg+1):
            a = 2*math.pi*s/seg
            rr, zz = fn(r, z, a, i) if fn else (r, z)
            v.append((rr*math.cos(a), rr*math.sin(a), zz)); uv.append((s/seg, i/(len(perfil)-1)))
    n = seg+1
    for i in range(len(perfil)-1):
        for s in range(seg): f.append((i*n+s, i*n+s+1, (i+1)*n+s+1, (i+1)*n+s))
    return objeto(nome, v, f, m, uv)

def tubo(pts, r, lados=5):
    v = []
    for i, p in enumerate(pts):
        t = (pts[min(i+1, len(pts)-1)] - pts[max(i-1, 0)]).normalized()
        a = t.cross(Vector((0, 0, 1)));  a = a.normalized() if a.length > 1e-4 else Vector((1, 0, 0))
        b = t.cross(a)
        for k in range(lados):
            g = 2*math.pi*k/lados; v.append(p + a*math.cos(g)*r + b*math.sin(g)*r)
    return v

# ---------- tigela de papel-aluminio (raio 8.8cm) ----------
def tigela():
    ext = [(.0, 0), (.056, 0), (.060, .003), (.070, .024), (.079, .048), (.0835, .060), (.088, .0615), (.0905, .0605), (.0905, .0585)]
    def prega(r, z, a, i):
        k = max(0, min(1, (r-.058)/.02)) * (1 if r < .084 else .35)
        return r + .0011*k*math.sin(a*56), z
    dentro = [(r-.0008, z+.0008) for r, z in ext[:7]]
    return torno('tigela', dentro[::-1][:0] + ext, mat('foil', (.82, .82, .84), .32, 1), 168, prega)

# ---------- macarrao com shape key cru -> cozido ----------
def macarrao(fios=46, n=84):
    VB, VC, F = [], [], []; L = 5; r = .00125
    for s in range(fios):
        rnd = random.Random(100+s)
        cam = s % 4; col = s // 4
        x0 = -.05 + .1*(col+.5)/(fios/4); meia = math.sqrt(max(0, .058**2-x0**2))
        fase = rnd.random()*6
        cru = []
        for i in range(n):
            t = i/(n-1); y = (t*2-1)*meia
            cru.append(Vector((x0+.0042*math.sin(t*46+fase), y+.0022*math.sin(t*92+fase), .004+cam*.0062+.0020*math.cos(t*46+fase))))
        # cozido: lacos soltos que rodam dentro da tigela
        R = .010+.046*math.sqrt(rnd.random()); cx = rnd.uniform(-.014, .014); cy = rnd.uniform(-.014, .014)
        a0 = rnd.random()*6.28; volta = rnd.uniform(3.2, 7.2)*rnd.choice((-1, 1)); el = rnd.uniform(.5, 1)
        ang = rnd.random()*3.14; zb = .006+.0235*(s/fios)
        coz = []
        for i in range(n):
            t = i/(n-1); a = a0+volta*t
            rr = R*(1+.22*math.sin(t*9+fase))+.0022*math.sin(t*38+fase)
            px, py = rr*math.cos(a), rr*math.sin(a)*el
            x = cx+px*math.cos(ang)-py*math.sin(ang); y = cy+px*math.sin(ang)+py*math.cos(ang)
            d = math.hypot(x, y); lim = .0655
            if d > lim: x *= lim/d; y *= lim/d
            z = zb+.0042*math.sin(t*11+fase*2)+.0014*math.sin(t*38+fase)
            coz.append(Vector((x, y, z)))
        b = len(VB); VB += tubo(cru, r, L); VC += tubo(coz, r*1.28, L)
        for i in range(n-1):
            for k in range(L): F.append((b+i*L+k, b+i*L+(k+1) % L, b+(i+1)*L+(k+1) % L, b+(i+1)*L+k))
    o = objeto('macarrao', VB, F, mat('noodle', (.86, .62, .25), .38, 0, .35))
    o.shape_key_add(name='Basis'); k = o.shape_key_add(name='cozido')
    for i, p in enumerate(VC): k.data[i].co = p
    return o

def icos(nome, raio, esc, m, sub=3, ruido=0, freq=30, loc=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=raio)
    for v in bm.verts:
        d = noise.noise(v.co*freq)*ruido; v.co += v.normal*d
        v.co = Vector((v.co.x*esc[0]+loc[0], v.co.y*esc[1]+loc[1], v.co.z*esc[2]+loc[2]))
    me = bpy.data.meshes.new(nome); bm.to_mesh(me); bm.free()
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); me.materials.append(m)
    o = bpy.data.objects.new(nome, me); cena.collection.objects.link(o); return o

def junta(nome, lista):
    bpy.ops.object.select_all(action='DESELECT')
    for o in lista: o.select_set(True)
    bpy.context.view_layer.objects.active = lista[0]
    if len(lista) > 1: bpy.ops.object.join()
    lista[0].name = nome; return lista[0]

def ovo():
    m1 = mat('eggwhite', (.93, .90, .82), .28, 0, .3); m2 = mat('yolk', (.95, .42, .03), .16, 0, .3, coat=.5)
    v, f = [(0, 0, .0035)], []; S = 56; A = 9
    for j in range(1, A+1):
        t = j/A
        for s in range(S):
            a = 2*math.pi*s/S
            R = .031*(1+.20*noise.noise(Vector((math.cos(a)*1.4, math.sin(a)*1.4, 3)))+.06*math.sin(a*7))
            v.append((R*t*math.cos(a), R*t*math.sin(a), .0035*(1-t**3)+.0008*noise.noise(Vector((R*t*math.cos(a)*160, R*t*math.sin(a)*160, 0)))))
    for s in range(S): f.append((0, 1+s, 1+(s+1) % S))
    for j in range(A-1):
        for s in range(S): f.append((1+j*S+s, 1+(j+1)*S+s, 1+(j+1)*S+(s+1) % S, 1+j*S+(s+1) % S))
    return junta('ovo', [objeto('clara', v, f, m1), icos('gema', .0125, (1, 1, .62), m2, 3, 0, loc=(.002, .001, .004))])

def queijo():
    N = 16; v, f = [], []; q = .031
    for lado in (1, 0):
        for i in range(N+1):
            for j in range(N+1):
                x, y = (i/N*2-1)*q, (j/N*2-1)*q; d = math.hypot(x, y)
                v.append((x, y, .0016*lado - 5.5*d*d + .0009*math.sin(x*190)*math.cos(y*150)))
    M = (N+1)**2
    for i in range(N):
        for j in range(N):
            a = i*(N+1)+j; f.append((a, a+N+1, a+N+2, a+1)); f.append((M+a, M+a+1, M+a+N+2, M+a+N+1))
    borda = [i*(N+1) for i in range(N+1)] + [N*(N+1)+j for j in range(1, N+1)] + [i*(N+1)+N for i in range(N-1, -1, -1)] + [j for j in range(N-1, 0, -1)]
    for k, a in enumerate(borda): b = borda[(k+1) % len(borda)]; f.append((a, M+a, M+b, b))
    o = objeto('queijo', v, f, mat('cheese', (.98, .58, .06), .3, 0, .3, coat=.3)); bpy.context.view_layer.objects.active = o
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o

def salsicha():
    ps = []; m = mat('sausage', (.62, .17, .08), .32, 0, .2, coat=.4); mi = mat('sausage_in', (.80, .42, .30), .45, 0, .3)
    for k in range(6):
        rr, h = .0098, .0042
        o = torno('s', [(rr*.86, 0), (rr, .0008), (rr, h-.0008), (rr*.9, h)], m, 24)
        c = torno('c', [(0, h+.0002), (rr*.5, h+.0003), (rr*.91, h)], mi, 24)
        p = junta('s', [o, c]); a = k*1.05; R = .018 if k else 0
        p.location = (R*math.cos(a), R*math.sin(a), .001*k); p.rotation_euler = (random.uniform(-.35, .35), random.uniform(-.35, .35), 0); ps.append(p)
    o = junta('salsicha', ps); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

def cebolinha():
    ps = []; ms = [mat('scallion', (.20, .46, .07), .4), mat('scallion2', (.55, .70, .28), .4), mat('carrot', (.88, .25, .03), .45)]
    for k in range(34):
        rr = random.uniform(.0022, .0038); a = random.random()*6.28; R = .062*math.sqrt(random.random())
        if k % 6 == 5: o = icos('c', .0026, (1.3, .8, .4), ms[2], 1)
        else: o = torno('c', [(rr*.62, 0), (rr, 0), (rr, .0016), (rr*.62, .0016), (rr*.62, 0)], ms[k % 2], 10)
        o.location = (R*math.cos(a), R*math.sin(a), random.uniform(0, .0015)); o.rotation_euler = (random.uniform(-.4, .4), random.uniform(-.4, .4), 0); ps.append(o)
    o = junta('cebolinha', ps); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

def pacote(nome='pacote', w=.125, h=.150, d=.030, matn='pack', serr=True, N=26):
    """embalagem tipo almofada, com solda serrilhada em cima e embaixo e plastico amassado"""
    v, uv, f = [], [], []
    for lado in (1, -1):
        for i in range(N+1):
            for j in range(N+1):
                u, t = i/N, j/N; solda = .07
                te = max(0, min(1, (t-solda)/(1-2*solda)))
                b = (max(0, math.sin(math.pi*te))**.42)*(max(0, math.sin(math.pi*u))**.36)
                am = noise.noise(Vector((u*5, t*5, lado*3)))*.0032*b + noise.noise(Vector((u*13, t*9, lado*5)))*.0013*(b+.15)
                franz = .0012*math.sin(u*44)*max(0, 1-abs(te-.0)*7 if te < .5 else 1-abs(1-te)*7)
                x = (u-.5)*w*(1-.045*b); z = t*h
                v.append((x, -lado*(d/2*b+am*(b > 0)+franz+.0003), z)); uv.append((u if lado > 0 else 1-u, t))
    M = (N+1)**2
    for i in range(N):
        for j in range(N):
            a = i*(N+1)+j; q = (a, a+N+1, a+N+2, a+1); f.append(q); f.append(tuple(M+k for k in q[::-1]))
    return objeto(nome, v, f, mat(matn, (.8, .1, .1), .3), uv)

def sache():
    o = pacote('sache', .058, .072, .007, 'sachet', N=12); return o

def triangulo():
    """samgak kimbap: prisma triangular arredondado, UV frontal"""
    bm = bmesh.new(); w, h, d = .092, .082, .036
    p = [(-w/2, 0), (w/2, 0), (0, h)]
    a = [bm.verts.new((x, -d/2, z)) for x, z in p]; b = [bm.verts.new((x, d/2, z)) for x, z in p]
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(3): bm.faces.new((a[(i+1) % 3], a[i], b[i], b[(i+1) % 3]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.007, segments=4, profile=.5, affect='EDGES')
    me = bpy.data.meshes.new('kimbap'); l = bm.loops.layers.uv.new('UVMap')
    for fc in bm.faces:
        for lp in fc.loops: lp[l].uv = (lp.vert.co.x/w+.5, lp.vert.co.z/h)
        fc.smooth = True
    bm.to_mesh(me); bm.free(); me.materials.append(mat('wrap', (.9, .9, .9), .3))
    o = bpy.data.objects.new('kimbap', me); cena.collection.objects.link(o); return o

def leite():
    c = torno('leite', [(0, 0), (.024, 0), (.027, .002), (.0285, .012), (.031, .028), (.0335, .040), (.031, .050), (.029, .062), (.0275, .074), (.0255, .078)], mat('milkbody', (.97, .84, .42), .35), 40)
    t = torno('tampa', [(.0275, .076), (.0282, .0785), (.0278, .0805), (0, .0808)], mat('milklid', (.10, .42, .22), .35), 40)
    r = torno('rotulo', [(.02865, .012), (.03115, .028), (.0337, .040), (.0312, .050), (.0292, .062)], mat('wrap', (.9, .9, .9), .3), 40)
    return junta('leite', [c, t, r])

def hashi():
    ps = []
    for s in (-1, 1):
        n = 12; v, f = [], []
        for j, (t, w) in enumerate(((0, .0016), (.55, .0028), (1, .0036))):
            for k in range(n):
                a = 2*math.pi*k/n; c, q = math.cos(a), math.sin(a)
                e = (abs(c)**4+abs(q)**4)**-.25 if t > .5 else 1
                v.append((s*(.0045+t*.004)+c*w*e, q*w*e, t*.205))
        for j in range(2):
            for k in range(n): f.append((j*n+k, j*n+(k+1) % n, (j+1)*n+(k+1) % n, (j+1)*n+k))
        f.append(tuple(range(n))[::-1]); f.append(tuple(range(2*n, 3*n)))
        ps.append(objeto('h', v, f, mat('chopstick', (.78, .56, .32), .6)))
    return junta('hashi', ps)

def fio_hashi():
    """porcao de macarrao pendurada no hashi (para a cena de comer)"""
    V, F = [], []; L = 5; n = 30
    for s in range(22):
        rnd = random.Random(s); x = rnd.uniform(-.009, .009); y = rnd.uniform(-.006, .006); c = rnd.uniform(.055, .1); f0 = rnd.random()*6; lado = rnd.choice((-1, 1))
        pts = []
        for i in range(n):
            t = i/(n-1)
            if t < .18: a = t/.18*math.pi/2; pts.append(Vector((x, lado*(-.006*math.cos(a))+y*.3, .005*math.sin(a)-.004+.0)))
            else:
                q = (t-.18)/.82; pts.append(Vector((x*(1-.35*q)+.0022*math.sin(q*9+f0), lado*.006*min(1, q*8)*(1-.5*q)+y*.6*q+.0018*math.cos(q*8+f0), .001-c*q)))
        b = len(V); V += tubo(pts, .0016, L)
        for i in range(n-1):
            for k in range(L): F.append((b+i*L+k, b+i*L+(k+1) % L, b+(i+1)*L+(k+1) % L, b+(i+1)*L+k))
    return objeto('porcao', V, F, mat('noodle', (.86, .62, .25), .38, 0, .35))

todos = dict(tigela=tigela(), macarrao=macarrao(), ovo=ovo(), queijo=queijo(), salsicha=salsicha(), cebolinha=cebolinha(),
             pacote=pacote(), sache=sache(), kimbap=triangulo(), leite=leite(), hashi=hashi(), porcao=fio_hashi())

modo = sys.argv[1] if len(sys.argv) > 1 else 'glb'
if modo == 'glb':
    for o in todos.values():
        if o.name == 'tigela': o.data.materials[0].use_backface_culling = False
    bpy.ops.export_scene.gltf(filepath=f'{RAIZ}/jogo/assets/props.glb', export_format='GLB', export_yup=True, export_morph=True,
        export_morph_normal=True, export_animations=False, export_apply=False)
    print('tris', {k: sum(len(p.vertices)-2 for p in o.data.polygons) for k, o in todos.items()})
else:
    os.makedirs(f'{RAIZ}/arte/fotos', exist_ok=True)
    for o in todos.values(): o.hide_render = True
    T, Mz = todos['tigela'], todos['macarrao']
    # para a foto: tigela de ceramica preta
    cer = torno('ceramica', [(0, .004), (.055, .006), (.078, .030), (.0885, .058), (.0905, .062), (.093, .062), (.0925, .057), (.082, .026), (.06, 0), (0, 0)], mat('ceramica', (.012, .012, .014), .22, coat=1), 96)
    Mz.hide_render = False; Mz.data.shape_keys.key_blocks['cozido'].value = 1; Mz.scale = (1.22, 1.22, 1.35); Mz.location.z = .013
    caldo = torno('caldo', [(0, .0445), (.05, .0445), (.0835, .0448)], mat('caldo', (.5, .05, .01), .06, coat=1), 64)
    Ce = todos['cebolinha']; Ce.hide_render = False; Ce.location.z = .0490; Ce.scale = (1.05,)*3
    cena.render.engine = 'CYCLES'; cena.cycles.samples = 24; cena.cycles.use_denoising = True; cena.cycles.denoiser = 'OPENIMAGEDENOISE'
    cena.render.film_transparent = True; cena.render.resolution_x = 640; cena.render.resolution_y = 480; cena.view_settings.view_transform = 'Standard'; cena.view_settings.exposure = -.75
    w = bpy.data.worlds.new('w'); cena.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
    for loc, e, t in (((-.35, .3, .5), 9, .3), ((.4, -.2, .35), 3.5, .25)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = t; lo = bpy.data.objects.new('l', l); lo.location = loc
        lo.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cena.collection.objects.link(lo)
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); cena.collection.objects.link(cam); cena.camera = cam
    cam.location = (0, -.30, .30); cam.rotation_euler = (Vector((0, -.002, .034))-cam.location).to_track_quat('-Z', 'Y').to_euler(); cd.lens = 66
    b = caldo.data.materials[0].node_tree.nodes['Principled BSDF']; nb = bpy.data.materials['noodle'].node_tree.nodes['Principled BSDF']
    def usar(nome, loc, rot=(0, 0, 0), esc=1.0):
        o = todos[nome]; o.hide_render = False; o.location = loc; o.rotation_euler = rot; o.scale = (esc,)*3
    for i, (cald, mac, extra) in enumerate((((.52, .035, .006), (.90, .55, .18), ['ovo']), ((.62, .20, .05), (.90, .70, .36), ['salsicha']),
                                            ((.80, .30, .06), (.92, .62, .22), ['queijo']), ((.035, .014, .006), (.20, .085, .03), ['ovo']))):
        b.inputs['Base Color'].default_value = (*cald, 1); nb.inputs['Base Color'].default_value = (*mac, 1)
        for n in ('ovo', 'salsicha', 'queijo'): todos[n].hide_render = True
        for n in extra: usar(n, (.018, -.012, .056), (.12, .05, .4), 1.15)
        cena.render.filepath = f'{RAIZ}/arte/fotos/ramen{i}.png'; bpy.ops.render.render(write_still=True)
