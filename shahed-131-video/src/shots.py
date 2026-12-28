"""Uso: python shots.py <1|2|3> <pasta_saida> [quadro_inicial quadro_final passo]"""
import bpy, sys, os, math, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import drone, numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
shot, out = int(sys.argv[1]), sys.argv[2]
FR = {1: (0, 35), 2: (36, 73), 3: (74, 119)}[shot]          # 24 qps, 120 quadros = 5 s
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene; s.render.engine = 'CYCLES'; s.render.fps = 24
c = s.cycles; c.samples = int(os.environ.get('SPP', '16')); c.use_denoising = True; c.max_bounces = 4; c.transparent_max_bounces = 12; c.use_adaptive_sampling = True
c.adaptive_threshold = .04; c.caustics_reflective = c.caustics_refractive = False
s.render.use_persistent_data = True
W, H = (int(v) for v in os.environ.get('RES', '1440x810').split('x')); s.render.resolution_x, s.render.resolution_y = W, H
s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('THR', '4'))
wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; WN, WL = wd.node_tree.nodes, wd.node_tree.links; BG = WN['Background']
def look(o, tgt, roll=0):
    q = (Vector(tgt)-o.location).to_track_quat('-Z', 'Y'); e = q.to_matrix().to_4x4()
    from mathutils import Matrix
    o.rotation_euler = (e @ Matrix.Rotation(roll, 4, 'Z')).to_euler()
def area(loc, e, sz, col=(1, 1, 1), tgt=(0, 0, 0)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = sz; l.color = col; o = bpy.data.objects.new('a', l); o.location = loc; look(o, tgt)
    bpy.context.collection.objects.link(o); return o
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); bpy.context.collection.objects.link(cam); s.camera = cam
ease = lambda t: t*t*(3-2*t)
out3 = lambda t: 1-(1-min(1, max(0, t)))**3
lerp = lambda a, b, t: tuple(x+(y-x)*t for x, y in zip(a, b))
anchors = {}                                                # nome -> funcao(quadro)->ponto 3D
N = lambda nt, t, **k: (lambda n: ([setattr(n, a, b) for a, b in k.items()], n)[1])(nt.nodes.new(t))

if shot == 1:
    root, hub, M, _ = drone.build()
    sun_dir = Vector((-.55, .80, .20)).normalized()         # sol baixo atras do drone
    g = N(wd.node_tree, 'ShaderNodeTexCoord'); sep = N(wd.node_tree, 'ShaderNodeSeparateXYZ'); r = N(wd.node_tree, 'ShaderNodeValToRGB')
    WL.new(g.outputs['Generated'], sep.inputs[0]); WL.new(sep.outputs['Z'], r.inputs[0])
    e = r.color_ramp.elements; e[0].position = 0; e[0].color = (.62, .27, .12, 1); e[1].position = .55; e[1].color = (.018, .055, .11, 1)
    for p, cl in ((.05, (.55, .28, .16, 1)), (.14, (.22, .20, .22, 1)), (.28, (.07, .12, .18, 1))): q = e.new(p); q.color = cl
    # brilho em volta do sol
    dp = N(wd.node_tree, 'ShaderNodeVectorMath', operation='DOT_PRODUCT'); dp.inputs[1].default_value = sun_dir
    pw = N(wd.node_tree, 'ShaderNodeMath', operation='POWER', use_clamp=True); pw.inputs[1].default_value = 40
    ad = N(wd.node_tree, 'ShaderNodeMix', data_type='RGBA', blend_type='ADD', clamp_factor=False); ad.inputs[7].default_value = (1.5, .62, .2, 1)
    WL.new(g.outputs['Generated'], dp.inputs[0]); WL.new(dp.outputs['Value'], pw.inputs[0]); WL.new(pw.outputs[0], ad.inputs[0]); WL.new(r.outputs[0], ad.inputs[6]); WL.new(ad.outputs[2], BG.inputs[0])
    sl = bpy.data.lights.new('sun', 'SUN'); sl.energy = 2.6; sl.angle = .03; sl.color = (1, .66, .38); so = bpy.data.objects.new('sun', sl); so.rotation_euler = sun_dir.to_track_quat('Z', 'Y').to_euler(); bpy.context.collection.objects.link(so)
    area((4, -5, 3.5), 330, 4, (.62, .80, 1))
    # mar
    Z = -45; o = drone.mesh('Mar', [(-9000, -9000, Z), (9000, -9000, Z), (9000, 9000, Z), (-9000, 9000, Z)], [(0, 1, 2, 3)], None, 0)
    m = drone.principled('Mar', (.006, .034, .05), .24); o.data.materials.append(m); nt = m.node_tree; L = nt.links
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); mo = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL')
    tc = N(nt, 'ShaderNodeTexCoord'); mp = N(nt, 'ShaderNodeMapping'); L.new(tc.outputs['Object'], mp.inputs[0])
    prev = None
    for sc, d in ((.035, 1.6), (.16, .5), (.6, .13)):
        n = N(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = 3; L.new(mp.outputs[0], n.inputs['Vector'])
        bp = N(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = d*3; L.new(n.outputs[0], bp.inputs['Height'])
        if prev: L.new(prev.outputs[0], bp.inputs['Normal'])
        prev = bp
    L.new(prev.outputs[0], b.inputs['Normal'])
    lp = N(nt, 'ShaderNodeLightPath'); mr = N(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); mr.inputs['From Min'].default_value = 150; mr.inputs['From Max'].default_value = 1900; L.new(lp.outputs['Ray Length'], mr.inputs[0])
    em = N(nt, 'ShaderNodeEmission'); em.inputs[0].default_value = (.60, .28, .14, 1); mx = N(nt, 'ShaderNodeMixShader')
    L.new(mr.outputs[0], mx.inputs[0]); L.new(b.outputs[0], mx.inputs[1]); L.new(em.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], mo.inputs[0])
    s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5
    cd.lens = 42; cd.dof.use_dof = True; cd.dof.focus_object = root; cd.dof.aperture_fstop = .8
    for f in range(FR[0]-1, FR[1]+2):
        t = min(1, max(0, (f-FR[0])/(FR[1]-FR[0]))); k = .75*out3(t)+.25*t
        cam.location = lerp((3.6, -1.7, -.25), (3.0, -3.55, 2.05), k); look(cam, lerp((.50, .1, .12), (-.10, .10, .16), k), .05*(1-k))
        for p in ('location', 'rotation_euler'): cam.keyframe_insert(p, frame=f)
        root.rotation_euler = (math.radians(9+5*math.sin(f/13)), math.radians(-2+1.0*math.sin(f/9)), 0); root.location = (0, 0, .02*math.sin(f/7))
        for p in ('location', 'rotation_euler'): root.keyframe_insert(p, frame=f)
        hub.rotation_euler.x = f*2.35; hub.keyframe_insert('rotation_euler', frame=f)
        mp.inputs['Location'].default_value = (f*1.6, 0, 0); mp.inputs['Location'].keyframe_insert('default_value', frame=f)

if shot == 2:
    sh = bpy.data.materials.new('RaioX'); sh.use_nodes = True; nt = sh.node_tree; L = nt.links
    root, hub, M, parts = drone.build(True, sh)
    b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.42, .45, .45, 1); b.inputs['Roughness'].default_value = .45
    mo = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL')
    lw = N(nt, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .32
    em = N(nt, 'ShaderNodeEmission'); em.inputs[0].default_value = (.38, .72, .80, 1); em.inputs[1].default_value = .9
    tr = N(nt, 'ShaderNodeBsdfTransparent'); x = N(nt, 'ShaderNodeMixShader')
    rg = N(nt, 'ShaderNodeMapRange'); rg.inputs['To Min'].default_value = .02; rg.inputs['To Max'].default_value = .60; p3 = N(nt, 'ShaderNodeMath', operation='POWER'); p3.inputs[1].default_value = 2.6; L.new(lw.outputs['Facing'], p3.inputs[0]); L.new(p3.outputs[0], rg.inputs[0])
    L.new(rg.outputs[0], x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(em.outputs[0], x.inputs[2])
    geo = N(nt, 'ShaderNodeNewGeometry'); sp = N(nt, 'ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sp.inputs[0])
    val = N(nt, 'ShaderNodeValue'); df = N(nt, 'ShaderNodeMath', operation='SUBTRACT'); L.new(sp.outputs['X'], df.inputs[0]); L.new(val.outputs[0], df.inputs[1])
    gt = N(nt, 'ShaderNodeMath', operation='GREATER_THAN'); gt.inputs[1].default_value = 0; L.new(df.outputs[0], gt.inputs[0])
    y = N(nt, 'ShaderNodeMixShader'); L.new(gt.outputs[0], y.inputs[0]); L.new(b.outputs[0], y.inputs[1]); L.new(x.outputs[0], y.inputs[2])
    ab = N(nt, 'ShaderNodeMath', operation='ABSOLUTE'); L.new(df.outputs[0], ab.inputs[0]); lt = N(nt, 'ShaderNodeMath', operation='LESS_THAN'); lt.inputs[1].default_value = .012; L.new(ab.outputs[0], lt.inputs[0])
    e2 = N(nt, 'ShaderNodeEmission'); e2.inputs[0].default_value = (1, .42, .08, 1); e2.inputs[1].default_value = 9
    z = N(nt, 'ShaderNodeMixShader'); L.new(lt.outputs[0], z.inputs[0]); L.new(y.outputs[0], z.inputs[1]); L.new(e2.outputs[0], z.inputs[2]); L.new(z.outputs[0], mo.inputs[0])
    BG.inputs[0].default_value = (.010, .021, .028, 1); BG.inputs[1].default_value = 1
    area((2, 3, 3.2), 240, 2, (1, .72, .5)); area((-2, -3, 3), 130, 3, (.6, .85, 1)); area((3, -4, -2), 40, 3)
    s.render.use_motion_blur = True; s.render.motion_blur_shutter = .4
    cd.lens = 50; hub.rotation_euler.x = .9
    for f in range(FR[0]-1, FR[1]+2):
        t = min(1, max(0, (f-FR[0])/(FR[1]-FR[0]))); k = .7*out3(t)+.3*t
        a = math.radians(-58-30*k); r = 5.35-.15*k
        cam.location = (r*math.cos(a)*.93, r*math.sin(a)*.93, 1.25+.85*k); look(cam, (0, 0, -.02))
        for p in ('location', 'rotation_euler'): cam.keyframe_insert(p, frame=f)
        val.outputs[0].default_value = 1.4-2.95*ease(min(1, t/.52)); val.outputs[0].keyframe_insert('default_value', frame=f)
        hub.rotation_euler.x = f*.35; hub.keyframe_insert('rotation_euler', frame=f)
    for nm, p in dict(ogiva=(1.02, 0, .13), nav=(.59, 0, .13), tanque=(-.15, 0, .13), motor=(-1.13, 0, .07)).items(): anchors[nm] = (lambda f, p=p: Vector(p))

if shot == 3:
    HAV = (23.137, -82.359)
    def proj(lon, lat):                                     # azimutal equidistante em Havana; 1 un = 100 km
        p0, p, dl = math.radians(HAV[0]), math.radians(lat), math.radians(lon-HAV[1])
        cc = min(1, math.sin(p0)*math.sin(p)+math.cos(p0)*math.cos(p)*math.cos(dl)); a = math.acos(cc); k = 1 if a < 1e-9 else a/math.sin(a)
        return 63.71*k*math.cos(p)*math.sin(dl), 63.71*k*(math.cos(p0)*math.sin(p)-math.sin(p0)*math.cos(p)*math.cos(dl))
    RV = []
    def tinted(name, base, tint, rough, amt):
        m = drone.principled(name, base, rough); nt = m.node_tree; L = nt.links; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
        g = N(nt, 'ShaderNodeNewGeometry'); sx = N(nt, 'ShaderNodeSeparateXYZ'); cb = N(nt, 'ShaderNodeCombineXYZ'); ln = N(nt, 'ShaderNodeVectorMath', operation='LENGTH')
        L.new(g.outputs['Position'], sx.inputs[0]); L.new(sx.outputs['X'], cb.inputs[0]); L.new(sx.outputs['Y'], cb.inputs[1]); L.new(cb.outputs[0], ln.inputs[0]); d = ln.outputs['Value']
        v = N(nt, 'ShaderNodeValue'); RV.append(v)
        ins = N(nt, 'ShaderNodeMath', operation='LESS_THAN'); L.new(d, ins.inputs[0]); L.new(v.outputs[0], ins.inputs[1])
        in7 = N(nt, 'ShaderNodeMath', operation='LESS_THAN'); L.new(d, in7.inputs[0]); in7.inputs[1].default_value = 7
        w = N(nt, 'ShaderNodeMapRange'); w.inputs['To Min'].default_value = amt*.5; w.inputs['To Max'].default_value = amt; L.new(in7.outputs[0], w.inputs[0])
        f = N(nt, 'ShaderNodeMath', operation='MULTIPLY'); L.new(ins.outputs[0], f.inputs[0]); L.new(w.outputs[0], f.inputs[1])
        mx = N(nt, 'ShaderNodeMix', data_type='RGBA'); mx.inputs[6].default_value = (*base, 1); mx.inputs[7].default_value = (*tint, 1); L.new(f.outputs[0], mx.inputs[0]); L.new(mx.outputs[2], b.inputs['Base Color'])
        return m
    sea = tinted('Mar', (.010, .040, .055), (.16, .055, .025), .42, .8)
    mats = dict(eua=tinted('EUA', (.36, .37, .33), (.78, .26, .07), .75, .95), cuba=drone.principled('Cuba', (.62, .03, .03), .6, 0, .25), outro=tinted('Outros', (.13, .16, .155), (.30, .15, .08), .8, .7))
    o = drone.mesh('Mar', [(-80, -80, 0), (80, -80, 0), (80, 80, 0), (-80, 80, 0)], [(0, 1, 2, 3)], sea, 0)
    for r in json.load(open(os.path.join(HERE, 'geo.json'))):
        cu = bpy.data.curves.new(r['n'], 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
        h = dict(eua=.10, cuba=.15, outro=.06)[r['k']]; cu.extrude = h/2; cu.offset = -.006 if r['k'] == 'eua' else 0
        for ring in r['r']:
            q = [proj(*p) for p in ring[:-1]]; q = [p for i, p in enumerate(q) if i == 0 or math.dist(p, q[i-1]) > .012]
            if len(q) < 3: continue
            sp = cu.splines.new('POLY'); sp.points.add(len(q)-1); sp.use_cyclic_u = True
            for a, p in zip(sp.points, q): a.co = (*p, 0, 1)
        ob = bpy.data.objects.new(r['n'], cu); ob.location.z = h/2; cu.materials.append(mats[r['k']]); bpy.context.collection.objects.link(ob)
    # aneis: frente (cresce), 700 km (tracejado) e 900 km (cheio)
    glow = drone.principled('Anel', (1, .30, .05), .5, 0, 5)
    def ring(r, w, dash=0):
        v, f = [], []; n = 360
        for i in range(n+1):
            a = 2*math.pi*i/n; v += [((r-w)*math.cos(a), (r-w)*math.sin(a), .17), ((r+w)*math.cos(a), (r+w)*math.sin(a), .17)]
        for i in range(n):
            if not dash or (i//dash) % 2 == 0: f.append((2*i, 2*i+1, 2*i+3, 2*i+2))
        return drone.mesh('Anel', v, f, glow, 0)
    r7, r9 = ring(7, .022, 2), ring(9, .035); fr = ring(1, .012)
    cities = dict(miami=(25.774, -80.194), tampa=(27.951, -82.457), orlando=(28.538, -81.379), jacksonville=(30.332, -81.656), atlanta=(33.749, -84.388), novaorleans=(29.951, -90.071), havana=HAV)
    hot = drone.principled('Cidade', (1, .85, .6), .4, 0, 7); cold = drone.principled('Fora', (.45, .5, .5), .5, 0, .6); pins = []
    for n, (la, lo) in cities.items():
        x, y = proj(lo, la); d = math.hypot(x, y); inside = d < 9
        bpy.ops.mesh.primitive_cylinder_add(radius=.075, depth=1, location=(x, y, 0)); p = bpy.context.object; p.data.materials.append(hot if inside else cold)
        pins.append((p, d, .55 if inside and n != 'havana' else .16)); anchors[n] = (lambda f, x=x, y=y, hh=pins[-1][2]: Vector((x, y, .12+hh)))
    anchors['r700'] = lambda f: Vector((7*math.cos(math.radians(28)), 7*math.sin(math.radians(28)), .13)); anchors['r900'] = lambda f: Vector((9*math.cos(math.radians(28)), 9*math.sin(math.radians(28)), .13))
    BG.inputs[0].default_value = (.05, .075, .09, 1); BG.inputs[1].default_value = .8
    sl = bpy.data.lights.new('sun', 'SUN'); sl.energy = 3.4; sl.angle = .06; sl.color = (1, .92, .82); so = bpy.data.objects.new('sun', sl); so.rotation_euler = (math.radians(48), 0, math.radians(-50)); bpy.context.collection.objects.link(so)
    cd.lens = 40
    for f in range(FR[0]-1, FR[1]+2):
        t = min(1, max(0, (f-FR[0])/(FR[1]-FR[0]))); k = .8*out3(t*1.15)+.2*t
        cam.location = lerp((-1.2, -9.5, 6.5), (.4, -10.2, 18.6), k); look(cam, lerp((0, 1.0, 0), (.4, 3.75, 0), k))
        for p in ('location', 'rotation_euler'): cam.keyframe_insert(p, frame=f)
        Rr = .05+8.95*ease(min(1, max(0, (t-.05)/.50)))
        for v in RV: v.outputs[0].default_value = Rr; v.outputs[0].keyframe_insert('default_value', frame=f)
        fr.scale = (Rr, Rr, 1); fr.keyframe_insert('scale', frame=f)
        for o, r in ((r7, 7), (r9, 9)): o.location.z = 0 if Rr >= r-.01 else -5; o.keyframe_insert('location', frame=f)
        for p, d, hh in pins:
            q = out3((Rr-d+.6)/1.2) if d < 9 else out3((t-.45)/.15); hz = max(.001, hh*q); p.scale.z = hz; p.location.z = .1+hz/2
            p.keyframe_insert('scale', frame=f); p.keyframe_insert('location', frame=f)

a, b, st = (int(v) for v in sys.argv[3:6]) if len(sys.argv) > 5 else (*FR, 1)
os.makedirs(out, exist_ok=True); D = {}
for f in range(FR[0], FR[1]+1):
    s.frame_set(f); D[f] = {n: [round(v, 4) for v in world_to_camera_view(s, cam, fn(f))][:2] for n, fn in anchors.items()}
json.dump(D, open(os.path.join(out, f'anchors{shot}.json'), 'w'))
if os.environ.get('SAVE'): s.frame_set((FR[0]+FR[1])//2); bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE'], compress=True)
for f in range(a, b+1, st):
    s.frame_set(f); s.render.filepath = os.path.join(out, f'{f:04d}.png')
    if os.path.exists(s.render.filepath) and os.environ.get('SKIP'): continue
    bpy.ops.render.render(write_still=True)
