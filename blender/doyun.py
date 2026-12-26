"""Do-yun, o entregador do Episodio 1 -> jogo/assets/doyun.glb + texturas.
   Corpo, esqueleto e expressoes: dados CC0 do MakeHuman/MPFB2 (pacote PyPI "anny", pasta anny/data).
   uso: MH=<.../anny/data> python blender/doyun.py [previa|final]   (pacote bpy 4.5 + numpy)"""
import bpy, bmesh, numpy as np, gzip, json, os, sys, math, random
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); MH = os.environ['MH']; TMP = os.environ.get('TMP_DY', '/tmp/doyun'); os.makedirs(TMP, exist_ok=True)
MODO = sys.argv[1] if len(sys.argv) > 1 else 'previa'; FINAL = MODO == 'final'
random.seed(11); rng = np.random.default_rng(11)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'

# ---------- malha base ----------
V, U, F, G = [], [], [], []; g = ''
for l in open(MH+'/mpfb2/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': U.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f': q = [x.split('/') for x in p[1:]]; F.append(([int(x[0])-1 for x in q], [int(x[1])-1 for x in q])); G.append(g)
V = np.array(V); U = np.array(U); NV = len(V)
def ler(path):
    d = np.zeros((NV, 3))
    for l in (gzip.open(path, 'rt') if path.endswith('.gz') else open(path)):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': d[int(p[0])] = [float(x) for x in p[1:]]
    return d
alvo = lambda n: ler(f'{MH}/mpfb2/targets/{n}.target.gz'); expr = lambda n: ler(f'{MH}/faceunits01/targets/faceunits/{n}.target')
bl = lambda A: np.stack([A[:, 0], -A[:, 2], A[:, 1]], 1)*.1
M = 'macrodetails/'
RECEITA = {M+'asian-male-young': 1, M+'universal-male-young-averagemuscle-averageweight': .5, M+'universal-male-young-averagemuscle-minweight': .5, M+'proportions/male-young-averagemuscle-averageweight-idealproportions': .7, M+'height/male-young-averagemuscle-averageweight-maxheight': .2,
  'head/head-oval': .30, 'head/head-fat-decr': .25, 'chin/chin-width-decr': .30, 'chin/chin-jaw-drop-decr': .15, 'chin/chin-prominent-incr': .10, 'nose/nose-scale-horiz-decr': .30, 'nose/nose-width1-decr': .3, 'nose/nose-width3-decr': .30, 'nose/nose-hump-incr': .20, 'nose/nose-point-up': .15, 'nose/nose-scale-depth-incr': .12,
  'mouth/mouth-upperlip-volume-incr': .25, 'mouth/mouth-lowerlip-volume-incr': .35, 'mouth/mouth-angles-up': .25, 'mouth/mouth-cupidsbow-incr': .3, 'eyebrows/eyebrows-trans-forward': .15, 'neck/neck-scale-horiz-decr': .15,
  **{f'eyes/{s}-eye-{k}': v for s in 'lr' for k, v in (('scale-incr', .35), ('height2-incr', .35), ('height1-incr', .2), ('height3-incr', .25), ('bag-decr', .4), ('corner2-up', .15), ('trans-in', .10))}}
W = V.copy()
for n, k in RECEITA.items(): W += alvo(n)*k
W += expr('eyeWideLeft')*.30+expr('eyeWideRight')*.30
P = bl(W); Z0 = P[:13380, 2].min(); P[:, 2] -= Z0
EXPR = {'pisca': dict(eyeBlinkLeft=1, eyeBlinkRight=1), 'sorri': dict(mouthSmileLeft=.75, mouthSmileRight=.75, cheekSquintLeft=.6, cheekSquintRight=.6, eyeSquintLeft=.35, eyeSquintRight=.35), 'boca': dict(jawOpen=.55, mouthLowerDownLeft=.15, mouthLowerDownRight=.15),
        'bico': dict(mouthPucker=.8, mouthFunnel=.3), 'cenho': dict(browInnerUp=.9), 'mastiga': dict(cheekPuff=.35, jawLeft=.4, mouthPressLeft=.4, mouthPressRight=.4), 'baixo': dict(eyeLookDownLeft=.9, eyeLookDownRight=.9)}
DEL = {k: bl(sum(expr(n)*f for n, f in d.items())) for k, d in EXPR.items()}
olho = {s: P[a:a+72].mean(0) for s, a in (('l', 14598), ('r', 14670))}; ZE = olho['l'][2]; YE = olho['l'][1]; ZT = P[:13380, 2].max(); print('altura', ZT, 'olho', olho)
ZM = ZE-.0762            # linha entre os labios
def labio(X, Y, Z):
    w = np.clip(1-(np.abs(X)/.0238)**2, 0, 1); cima = .0098*w**.75*(1-.16*np.exp(-(X/.0032)**2)); baixo = .0112*w**.62; d = Z-(ZM+.0010*(np.abs(X)/.024)**2)
    return np.where(d > 0, 1-np.clip((d/np.maximum(cima, 1e-5)-.72)/.36, 0, 1), 1-np.clip((-d/np.maximum(baixo, 1e-5)-.70)/.42, 0, 1))*(w > 0)*(Y < YE-.004)
MW = json.load(open(MH+'/mpfb2/rigs/standard/weights.game_engine.json'))['weights']; RIG = json.load(open(MH+'/mpfb2/rigs/standard/rig.game_engine.json'))
cubo = {}
for (f, _), g in zip(F, G):
    if g.startswith('joint'): cubo.setdefault(g, set()).update(f)
def junta(d):
    if d['strategy'] == 'CUBE': return P[list(cubo[d['cube_name']])].mean(0)
    if d['strategy'] in ('MEAN',): return P[d['vertex_indices']].mean(0)
    return P[d['vertex_index']] if 'vertex_index' in d else np.array(d['default_position'])

# ---------- esqueleto ----------
arm = bpy.data.armatures.new('esq'); esq = bpy.data.objects.new('doyun', arm); sc.collection.objects.link(esq); bpy.context.view_layer.objects.active = esq
bpy.ops.object.mode_set(mode='EDIT')
for n, b in RIG.items(): e = arm.edit_bones.new(n); e.head = junta(b['head']); e.tail = junta(b['tail']); e.roll = b['roll']
for n, b in RIG.items():
    if b['parent']: arm.edit_bones[n].parent = arm.edit_bones[b['parent']]
for s in 'lr': e = arm.edit_bones.new('olho_'+s); e.head = olho[s]; e.tail = olho[s]+np.array([0, -.03, 0]); e.parent = arm.edit_bones['head']
bpy.ops.object.mode_set(mode='OBJECT')

def pesos(o, ids):
    pos = {i: k for k, i in enumerate(ids)}
    for n, l in MW.items():
        s = [(pos[i], w) for i, w in l if i in pos and w > .01]
        if s:
            vg = o.vertex_groups.new(name=n)
            for i, w in s: vg.add([i], w, 'REPLACE')
def malha(nome, faces, Q=None, uv=None):
    Q = P if Q is None else Q; ids = sorted({i for f in faces for i in f}); m = {i: k for k, i in enumerate(ids)}; me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(Q[i]) for i in ids], [], [[m[i] for i in f] for f in faces]); me.polygons.foreach_set('use_smooth', [True]*len(faces)); o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o, ids
def aplica(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def prende(o): o.parent = esq; m = o.modifiers.new('esq', 'ARMATURE'); m.object = esq
def mat(nome, cor, r=.5, metal=0, sss=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.010, .004, .002); b.inputs['Subsurface Scale'].default_value = 1
    return m
co = lambda o: np.array([v.co for v in o.data.vertices])

# ---------- pele: cabeca + maos ----------
cor_f = lambda f: P[f].mean(0)
PULSO = {s: junta(RIG['hand_'+s]['head']) for s in 'lr'}; COTO = {s: junta(RIG['lowerarm_'+s]['head']) for s in 'lr'}
def e_mao(c): s = 'l' if c[0] > 0 else 'r'; d = PULSO[s]-COTO[s]; d /= np.linalg.norm(d); return np.dot(c-PULSO[s], d) > -.035 and abs(c[0]) > .3
ZG = junta(RIG['neck_01']['head'])[2]
fc = [f for (f, _), g in zip(F, G) if g == 'body']; cab = [f for f in fc if cor_f(f)[2] > ZG-.03 and abs(cor_f(f)[0]) < .13]; mao = [f for f in fc if e_mao(cor_f(f))]
pele, idp = malha('pele', cab+mao); pesos(pele, idp); uvm = {}
for (f, t), g in zip(F, G):
    if g == 'body': uvm[tuple(f)] = t
BV = BVHTree.FromPolygons([tuple(p) for p in P[:13380]], fc)
EIXO = (0, olho['l'][1]+.095)          # eixo vertical da cabeca (x, y)
Zb = ZG-.045
def uvc(p):
    a = math.atan2(p[0]-EIXO[0], -(p[1]-EIXO[1])); t = a/math.pi; return .5+.5*math.copysign(abs(t)**.80, t), .22+.77*(p[2]-Zb)/(ZT+.005-Zb)
def interno(f):
    c = P[f].mean(0)
    if c[2] < ZE-.098 or c[2] > ZE+.03 or c[1] > YE+.06: return False
    h = BV.ray_cast(Vector((c[0], -1, c[2])), Vector((0, 1, 0)))[0]; lx = abs(c[0])
    return h is not None and c[1]-h.y > (.012 if c[2] > ZE-.02 else .005) and lx < (.045 if c[2] > ZE-.03 else .027)
l = pele.data.uv_layers.new(name='UVMap')
for k, f in enumerate(cab+mao):
    pl = pele.data.polygons[k]
    if k < len(cab) and interno(f): us = [[.5+.004*q, .210] for q in range(len(f))]
    elif k < len(cab):
        us = [list(uvc(P[i])) for i in f]
        if max(u[0] for u in us)-min(u[0] for u in us) > .5: us = [[u[0]+(1 if u[0] < .5 else 0), u[1]] for u in us]
    else: us = [[(U[t][0]-.36)/.41*.98+.01, U[t][1]*1.02] for t in uvm[tuple(f)]]
    for li, u in zip(pl.loop_indices, us): l.data[li].uv = u
pele.data.materials.append(mat('pele', (.8, .8, .8), .5))
pele.shape_key_add(name='Basis')
for k, d in DEL.items():
    s = pele.shape_key_add(name=k)
    for j, i in enumerate(idp): s.data[j].co = P[i]+d[i]

# rasterizador: devolve, por texel, posicao e atributos interpolados
def raster(o, N, attrs, area=1.0):
    me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.active.data; A = attrs.shape[1]; img = np.zeros((N, N, A), np.float32); ok = np.zeros((N, N), bool)
    ordem = sorted(me.loop_triangles, key=lambda t: sum(math.hypot(me.vertices[i].co.x, me.vertices[i].co.y+.03) for i in t.vertices)) if o.name == 'pele' else me.loop_triangles
    for t in ordem:
        q = np.array([uv[i].uv for i in t.loops])*[N, N]; q[:, 1] = N-q[:, 1]
        for dx in (0, -N) if q[:, 0].max() > N else (0,):
            r = q+[dx, 0]; x0, y0 = np.floor(r.min(0)-1.5).astype(int); x1, y1 = np.ceil(r.max(0)+1.5).astype(int); x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, N); y1 = min(y1, N)
            if x1 <= x0 or y1 <= y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1)+.5, np.arange(y0, y1)+.5); a, b, c = r; D = (b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(D) < 1e-9: continue
            l0 = ((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/D; l1 = ((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/D; l2 = 1-l0-l1; e = 1.5*max(np.linalg.norm(b-a), np.linalg.norm(c-a), np.linalg.norm(c-b))/abs(D); mi = np.minimum(np.minimum(l0, l1), l2)
            dentro = mi >= -e; dentro &= (mi >= 0) | ~ok[y0:y1, x0:x1]
            L = np.stack([l0, l1, l2], -1)[dentro]; img[y0:y1, x0:x1][dentro] = L@attrs[list(t.vertices)]; ok[y0:y1, x0:x1] |= dentro
    return img, ok
def ruido(shape, esc, sem=0):
    r = np.random.default_rng(sem); n = r.random((max(2, shape[0]//esc+2), max(2, shape[1]//esc+2))); y = np.linspace(0, n.shape[0]-1.001, shape[0]); x = np.linspace(0, n.shape[1]-1.001, shape[1]); yi = y.astype(int); xi = x.astype(int); fy = (y-yi)[:, None]; fx = (x-xi)[None]; fy = fy*fy*(3-2*fy); fx = fx*fx*(3-2*fx)
    return (n[yi][:, xi]*(1-fy)+n[yi+1][:, xi]*fy)*(1-fx)+(n[yi][:, xi+1]*(1-fy)+n[yi+1][:, xi+1]*fy)*fx
def salvar(nome, A, dados=False):
    A = np.clip(A, 0, 1); h, w = A.shape[:2]; im = bpy.data.images.new(nome, w, h, alpha=A.shape[2] == 4); im.colorspace_settings.name = 'Non-Color' if dados else 'sRGB'; B = np.ones((h, w, 4), np.float32); B[..., :A.shape[2]] = A; im.pixels.foreach_set(B[::-1].ravel()); im.filepath_raw = f'{TMP}/{nome}.png'; im.file_format = 'PNG'; im.save(); return im
def normais(H, f):
    gy, gx = np.gradient(H); n = np.stack([-gx*f, gy*f, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n*.5+.5
sm = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))

def linha_cabelo(phi):       # altura da raiz do cabelo por angulo (0=frente, pi=nuca)
    return ZE+np.interp(np.abs(phi), [0, .45, .85, 1.05, 1.22, 1.36, 1.55, 1.80, 2.02, 2.25, 2.7, 3.15], [.066, .066, .058, .036, -.004, -.010, .034, .030, .012, -.040, -.066, -.068])
def textura_pele():
    N = 2048; A, ok = raster(pele, N, P[idp]); X, Y, Z = [A[..., i] for i in range(3)]; L = labio(X, Y, Z); cabeca = np.zeros((N, N), bool); cabeca[:int(N*.79)] = True
    sr = lambda r, g, b: np.array([r, g, b])/255.; C = np.ones((N, N, 3))*sr(228, 188, 163); var = ruido((N, N), 90, 1)*.5+ruido((N, N), 34, 2)*.3+ruido((N, N), 11, 3)*.2
    mist = lambda c, m: C.__setitem__(slice(None), C*(1-m[..., None])+c*m[..., None])
    gau = lambda c, r: np.exp(-(((X-c[0])**2/r[0]**2+(Y-c[1])**2/r[1]**2+(Z-c[2])**2/r[2]**2)))
    yn = P[(np.abs(P[:, 0]) < .004) & (np.arange(NV) < 13380) & (P[:, 2] > ZE-.05) & (P[:, 2] < ZE-.02)][:, 1].min()
    zn = ZE-.040
    for sx in (-1, 1): mist(sr(222, 146, 126), .42*gau((sx*.038, YE-.012, ZE-.036), (.022, .05, .018))*cabeca); mist(sr(206, 128, 110), .5*gau((sx*.075, YE+.09, ZE-.02), (.012, .035, .035))*cabeca); mist(sr(170, 118, 104), .38*gau((sx*.032, YE-.015, ZE-.013), (.016, .03, .006))*cabeca); mist(sr(196, 140, 122), .35*gau((sx*.031, YE-.01, ZE+.008), (.017, .03, .006))*cabeca)
    mist(sr(218, 140, 120), .42*gau((0, yn, zn), (.016, .03, .013))*cabeca); mist(sr(205, 160, 142), .30*gau((0, YE-.02, ZE-.088), (.035, .06, .020))*cabeca)
    C *= (1+(var[..., None]-.5)*np.array([.05, .09, .10])); mist(sr(192, 172, 160), .16*sm(ZE-.055, ZE-.085, Z)*cabeca*sm(.0, .5, ruido((N, N), 4, 8)))        # barba feita
    lp = L*cabeca; mist(sr(194, 112, 104), lp*.72); mist(sr(120, 54, 52), lp*.60*np.exp(-((Z-ZM)/.0016)**2)); C[int(N*.7825):int(N*.7975), :] = sr(96, 34, 32); ok[int(N*.7825):int(N*.7975), :] = True
    mist(sr(214, 146, 126), .35*sm(.45, .75, ruido((N, N), 60, 5))*~cabeca)
    phi = np.arctan2(X-EIXO[0], -(Y-EIXO[1])); borda = Z-linha_cabelo(phi)+(ruido((N, N), 6, 6)-.5)*.012; dir_ = ruido((N, 1), 1, 7) if False else ruido((N, N), 3, 9); k = sm(-.004, .009, borda)*cabeca
    mist(sr(24, 19, 18), k*(.72+.28*dir_)*.97)
    H = ruido((N, N), 3, 20)*.5+ruido((N, N), 5, 21)*.5; H = H*(1-lp)+lp*(ruido((N, N), 2, 22)*.3+np.sin(X*5200+ruido((N, N), 20, 23)*5)*.35)
    # sobrancelhas: fio a fio
    S = np.zeros((N, N)); r = np.random.default_rng(4)
    for sx in (-1, 1):
        for _ in range(430):
            t = r.random(); x = .0125+t*.043; larg = .0031*(1-t**3*.75)*(.65+.35*min(1, t*5)); arco = ZE+.0195+.0065*math.sin(min(1, t/.72)*math.pi/2)-.010*max(0, t-.66)/.34; z = arco+(r.random()-.5)*2*larg; ang = math.radians(74-t*72+r.normal()*9)+(-.35 if z > arco else .25)*t; c = .0052+r.random()*.0030
            for q in np.linspace(0, 1, 26):
                h = BV.ray_cast(Vector((sx*(x+math.cos(ang)*c*q), -1, z+math.sin(ang)*c*q)), Vector((0, 1, 0)))[0]
                if h: u, v = uvc(h); i, j = int((1-v)*N), int(u*N); w = .50*(1-q*.75); S[i, j] = 1-(1-S[i, j])*(1-w); S[i, j+1] = 1-(1-S[i, j+1])*(1-w*.55); S[i+1, j] = 1-(1-S[i+1, j])*(1-w*.4)
    mist(sr(40, 30, 26), S*.85); S2 = sum(np.roll(S, (a, b), (0, 1)) for a in range(-4, 5, 2) for b in range(-4, 5, 2))/25; mist(sr(70, 50, 42), np.clip(S2*.6, 0, .35))
    R = .47+.10*(var-.5)-.10*gau((0, yn, zn), (.02, .04, .03))*cabeca-.07*sm(ZE+.02, ZE+.05, Z)*cabeca-.14*lp+.0*Z
    # preenche fora das ilhas
    C[~ok] = sr(228, 188, 163); return C, R, normais(H, .85)
CP, RP, NP = textura_pele()

# ---------- olhos, cilios, dentes ----------
RO = .0161
def iris(N=512):
    y, x = np.mgrid[0:N, 0:N]; x = (x+.5)/N*2-1; y = (y+.5)/N*2-1; r = np.hypot(x, y); a = np.arctan2(y, x); C = np.ones((N, N, 3))*np.array([.90, .875, .86]); rr = np.random.default_rng(2)
    C -= (np.clip(r-.55, 0, 1)*.55)[..., None]*np.array([.12, .42, .42])
    for _ in range(26):
        a0 = rr.random()*6.28; k = rr.random()*4; d = np.abs(np.angle(np.exp(1j*(a-a0-.10*np.sin(r*9+k)))))*r; C -= (np.exp(-(d/.0055)**2)*sm(.62, .95, r)*.20)[..., None]*np.array([.1, .9, .9])
    RI = .475; f = sum(np.sin(a*n+rr.random()*6.28+np.sin(r*14+n)*.7)*s for n, s in ((37, .3), (61, .3), (97, .25), (23, .25))); t = r/RI; ir = np.array([.17, .085, .045])*(1+.40*f[..., None])*(.55+.75*sm(.35, .75, t))[..., None]*(1-.72*sm(.80, 1, t))[..., None]
    m = 1-sm(RI-.03, RI+.012, r); C = C*(1-m[..., None])+ir*m[..., None]; p = 1-sm(.185, .21, r); C = C*(1-p[..., None])+.008*p[..., None]; return C**(1/1.0)
olhos = []
for s in 'lr':
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=RO, location=(0, 0, 0), rotation=(math.pi/2, 0, 0)); o = bpy.context.object; bpy.ops.object.transform_apply(rotation=True); o.name = 'olho_'+s
    for v in o.data.vertices:
        r = math.hypot(v.co.x, v.co.z)
        if v.co.y < 0 and r < .0080: v.co.y -= .0009*(1-(r/.0080)**2)
    uvl = o.data.uv_layers.active
    for lp in o.data.loops:
        c = o.data.vertices[lp.vertex_index].co; uvl.data[lp.index].uv = (.5+c.x/RO*.5*(1 if c.y < 0 else .98), .5+c.z/RO*.5)
    # centro ajustado para encostar nas palpebras
    c = olho[s]+np.array([0, .0004, 0]); o.data.transform(Matrix.Translation(Vector(c))); o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons)); vg = o.vertex_groups.new(name='olho_'+s); vg.add(range(len(o.data.vertices)), 1, 'REPLACE'); olhos.append(o)
print('raio olho base', np.linalg.norm(P[14598:14670]-olho['l'], axis=1).max())

# cilios: triangulos finos a partir das tiras de cilios do MakeHuman
ltiras = {}
for (f, t), g in zip(F, G):
    if 'lashes' in g: ltiras.setdefault(g[7:8]+g[-1], []).append(f)
def cilios(Q):
    vs, fs = [], []; r = random.Random(5)
    for k, fl in ltiras.items():
        if np.mean([P[f][:, 2].mean() for f in fl]) < ZE-.001: continue
        for f in fl:
            c = Q[f]; d = [np.min(np.linalg.norm(P[f][i]-olho[k[0]])) for i in range(4)]; o = np.argsort(d); a, b = o[0], o[1]; 
            if (a+2) % 4 == b: b = o[2]
            ta, tb = [(a+(1 if (a-1) % 4 == b else -1)) % 4, (b+(1 if (b-1) % 4 == a else -1)) % 4]
            for q in range(4):
                h = (q+r.random())/4; b0 = c[a]*(1-h)+c[b]*h; to = c[ta]*(1-h)+c[tb]*h; w = (c[b]-c[a]); w = w/(np.linalg.norm(w)+1e-9)*.00034; n = len(vs); p = b0+(to-b0)*(.55+.35*r.random()); vs += [b0-w, b0+w, p]; fs.append((n, n+1, n+2))
    return vs, fs
vs, fs = cilios(P); me = bpy.data.meshes.new('cilios'); me.from_pydata([tuple(v) for v in vs], [], fs); cil = bpy.data.objects.new('cilios', me); sc.collection.objects.link(cil); me.materials.append(mat('cilios', (.01, .008, .007), .6)); cil.vertex_groups.new(name='head').add(range(len(vs)), 1, 'REPLACE'); cil.shape_key_add(name='Basis')
for k, d in DEL.items():
    s = cil.shape_key_add(name=k)
    for v, q in zip(s.data, cilios(P+d)[0]): v.co = q
dentes, idd = malha('dentes', [f for (f, _), g in zip(F, G) if 'teeth' in g or g == 'helper-tongue']); dentes.data.materials.append(mat('dentes', (.78, .74, .66), .25)); dentes.vertex_groups.new(name='head').add(range(len(idd)), 1, 'REPLACE'); dentes.shape_key_add(name='Basis')
dentes.data.materials.append(mat('lingua', (.55, .20, .18), .4))
for pl in dentes.data.polygons: pl.material_index = int(idd[pl.vertices[0]] < 13606)
for k, d in DEL.items():
    s = dentes.shape_key_add(name=k)
    for j, i in enumerate(idd): s.data[j].co = P[i]+d[i]

# ---------- cabelo: mechas molhadas ----------
def cabelo():
    VV, FF, UU = [], [], []; COROA = Vector((.012, EIXO[1]+.052, ZT-.004)); cen = Vector((0, EIXO[1], ZE+.02)); tent = 0; n = {'topo': 0, 'lado': 0}; alvo_n = {'topo': 760, 'lado': 620}; r = random.Random(9)
    while (n['topo'] < alvo_n['topo'] or n['lado'] < alvo_n['lado']) and tent < 60000:
        tent += 1; a = r.uniform(-math.pi, math.pi); u = r.uniform(-.75, 1); d = Vector((math.sin(a)*math.sqrt(1-u*u), -math.cos(a)*math.sqrt(1-u*u), u)); h, nn, _, _ = BV.ray_cast(cen+d*.3, -d)
        if not h or (h-cen).length > .16: continue
        phi = math.atan2(h.x-EIXO[0], -(h.y-EIXO[1])); lin = float(linha_cabelo(phi))
        if h.z < lin+.001: continue
        topo = h.z > ZE+.066+.022*max(0, abs(phi)-1.6); k = 'topo' if topo else 'lado'
        if n[k] >= alvo_n[k]: continue
        # evita a orelha
        if not topo and 1.36 < abs(phi) < 2.0 and h.z < ZE+.022: continue
        n[k] += 1; frente = max(0, math.cos(phi)); L = ((r.uniform(.075, .110) if abs(phi) < 1.0 else r.uniform(.050, .072)) if topo else r.uniform(.018, .036)+.10*max(0, h.z-ZE)*.6); seg = 7 if topo else 3; larg = r.uniform(.0042, .0078) if topo else r.uniform(.0035, .0055)
        p = h.copy(); pts = []; fl = None; onda = r.uniform(-1, 1); alt = r.uniform(.45, 1)*((1 if abs(phi) < 1.0 else .55) if topo else .22); r_solta = r.random()
        for i in range(seg+1):
            t = i/seg; q, qn, _, _ = BV.find_nearest(p)
            if q is None: break
            off = (.0015+.0125*alt*math.sin(min(1, t*1.25+.12)*math.pi*.62) if topo else .0012+.0035*alt*t); 
            pos = q+qn*off; pts.append((pos, qn.copy()))
            rad = (q-COROA); rad -= qn*rad.dot(qn)
            if rad.length < .004: rad = Vector((math.sin(a), -math.cos(a), 0))
            rad.normalize(); baixo = Vector((0, 0, -1)); baixo -= qn*baixo.dot(qn); baixo = baixo.normalized() if baixo.length > .05 else rad
            lado = qn.cross(rad); redem = .28 if topo else .05
            # franja: cai para a frente e abre de leve para os lados
            fr = Vector((0, -1, 0)); fr -= qn*fr.dot(qn); fr = fr.normalized() if fr.length > .05 else rad
            sep = q.x-.018; k2 = (.55 if topo and phi_abs(h) < 1.5 else 0)*(1-t*.5); v = rad*(1-k2)+fr*k2+baixo*(.35+.9*t if topo else .55)+lado*(redem*(1-t)+.22*onda*math.sin(t*4+onda*3)); 
            if topo and q.y < YE+.055 and (k_solta := r_solta) < .86: v += Vector((1 if sep > 0 else -1, 0, .10))*(1.15*math.exp(-abs(sep)/.045)+.35)*(.35+t)
            v -= qn*v.dot(qn); v.normalize(); p = q+v*(L/seg)
            if topo and p.y < YE+.05 and p.z < ZE+.030+.014*abs(onda)-.45*max(0, abs(p.x)-.040): pts.append((p+qn*(off*.8), qn.copy())); break
        if len(pts) < 3: continue
        b = len(VV); m = len(pts); uoff = r.randrange(4)/4
        for i, (c, nr) in enumerate(pts):
            t = i/(m-1); tg = (pts[min(i+1, m-1)][0]-pts[max(i-1, 0)][0]).normalized(); w = tg.cross(nr).normalized()*larg*(.55+.45*min(1, t*4))*(1-.80*t**2.2)*.5
            VV += [c-w-nr*.0008, c+nr*.0009, c+w-nr*.0008]; UU += [(uoff+.005, 1-t), (uoff+.125, 1-t), (uoff+.245, 1-t)]
        for i in range(m-1):
            for j in (0, 1): q = b+i*3+j; FF.append((q, q+1, q+4, q+3))
    print('mechas', n, 'faces', len(FF)); me = bpy.data.meshes.new('cabelo'); me.from_pydata([tuple(v) for v in VV], [], FF); l = me.uv_layers.new(name='UVMap')
    for lp in me.loops: l.data[lp.index].uv = UU[lp.vertex_index]
    me.polygons.foreach_set('use_smooth', [True]*len(FF)); o = bpy.data.objects.new('cabelo', me); sc.collection.objects.link(o); me.materials.append(mat('cabelo', (.012, .010, .010), .32)); o.vertex_groups.new(name='head').add(range(len(VV)), 1, 'REPLACE'); return o
def phi_abs(h): return abs(math.atan2(h.x-EIXO[0], -(h.y-EIXO[1])))
cab_o = cabelo()

# ---------- roupa: molde do corpo + simulacao de tecido ----------
tfs = [f for (f, _), g in zip(F, G) if g == 'helper-tights']; ZC = junta(RIG['thigh_l']['head'])[2]; ZP = P[15328:18002, 2].min(); print('quadril', ZC, 'gola', P[15328:18002, 2].max())
def roupa(nome, sel, folga, fixo, cresce, sub):
    fs = [f for f in tfs if sel(P[f].mean(0))]; o, ids = malha(nome, fs); pesos(o, ids); m = o.modifiers.new('s', 'SUBSURF'); m.levels = sub; aplica(o)
    me = o.data; c = co(o); nn = np.array([v.normal for v in me.vertices]); repouso = c.copy(); fz = np.array([folga(p) for p in c]); at = me.attributes.new('rep', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', repouso.astype(np.float32).ravel())
    nz = np.array([noise.noise(Vector(p)*9)*.35+noise.noise(Vector(p)*23)*.2 for p in c]); c2 = c+nn*(fz*(1+nz))[:, None]; me.vertices.foreach_set('co', c2.ravel()); me.update()
    pin = o.vertex_groups.new(name='pin')
    for i, p in enumerate(repouso):
        w = fixo(p)
        if w > 0: pin.add([i], w, 'REPLACE')
    cl = o.modifiers.new('pano', 'CLOTH'); s = cl.settings; s.quality = 6; s.mass = .25; s.tension_stiffness = 25; s.compression_stiffness = 25; s.shear_stiffness = 8; s.bending_stiffness = .35; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1; s.shrink_min = -cresce; s.air_damping = 3; cl.collision_settings.distance_min = .003; cl.collision_settings.use_self_collision = FINAL; cl.collision_settings.self_distance_min = .002; cl.point_cache.frame_end = 40
    return o
bod, _ = malha('corpo_col', tfs); bod.modifiers.new('s', 'SUBSURF').levels = 1; aplica(bod); bod.modifiers.new('c', 'COLLISION'); bod.collision.thickness_outer = .003
ATB = {s: None for s in 'lr'}
def braco(p):     # 0 no ombro, 1 no pulso; -1 fora do braco
    s = 'l' if p[0] > 0 else 'r'; om = junta(RIG['upperarm_'+s]['head']); pu = PULSO[s]; d = pu-om; t = np.dot(p-om, d)/np.dot(d, d); return t if abs(p[0]) > .17 else -1
_br = {s: (junta(RIG['upperarm_'+s]['head']), PULSO[s]) for s in 'lr'}
def braco(p):
    if abs(p[0]) < .165: return -1.
    a, b = _br['l' if p[0] > 0 else 'r']; d = b-a; return float(np.dot(p-a, d)/np.dot(d, d))
BARRA = ZC+.015
def f_jaq(p):
    t = braco(p)
    if t > .05: return .008+.008*min(1, max(0, (t-.05)/.35))-.006*max(0, (t-.86)/.14) if t < 1.2 else .01
    k = min(1, max(0, (ZG+.02-p[2])/.10)); return .006+.013*k
def pin_jaq(p):
    t = braco(p); return 1. if t > .955 or (t < 0 and (p[2] < BARRA+.030 or p[2] > ZG-.02)) else 0.
jaq = roupa('jaqueta', lambda c: c[2] > BARRA or abs(c[0]) > .30, f_jaq, pin_jaq, .06, 2)
cal = roupa('calca', lambda c: ZP+.055 < c[2] < BARRA+.075 and abs(c[0]) < .30, lambda p: .010+.012*min(1, max(0, (ZC-.05-p[2])/.2)), lambda p: 1. if p[2] > BARRA+.03 or p[2] < ZP+.075 else 0., .06, 2)
cache = f'{TMP}/pano_{int(FINAL)}.npz'
if os.path.exists(cache) and '--resim' not in sys.argv: z = np.load(cache); res = {n: z[n] for n in ('jaqueta', 'calca')}
else:
    for f in range(1, 41): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); res = {o.name: np.array([v.co for v in o.evaluated_get(dg).data.vertices]) for o in (jaq, cal)}; np.savez(cache, **res)
sc.frame_set(1); bpy.data.objects.remove(bod)
altas = []
for o, tris in ((jaq, 8200), (cal, 4200)):
    o.modifiers.clear(); print(o.name, len(o.data.vertices), 'desl', np.abs(res[o.name]-co(o)).max()); o.data.vertices.foreach_set('co', res[o.name].ravel()); o.data.update(); o.vertex_groups.remove(o.vertex_groups['pin'])
    so = o.modifiers.new('c', 'CORRECTIVE_SMOOTH') if False else None; a = o.copy(); a.data = o.data.copy(); a.name = o.name+'_alta'; sc.collection.objects.link(a); a.modifiers.new('s', 'SUBSURF').levels = 1; aplica(a); altas.append(a)
    n = sum(len(p.vertices)-2 for p in o.data.polygons); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris/n; d.use_symmetry = False; aplica(o)
# gola em pe e punhos: pequena espessura
for o in (jaq, cal):
    bm = bmesh.new(); bm.from_mesh(o.data); bd = [e for e in bm.edges if e.is_boundary]; r = bmesh.ops.extrude_edge_only(bm, edges=bd); nv = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bm.normal_update()
    for v in nv: ref = [e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in nv]; v.co = v.co-(ref[0].normal*.006 if ref else Vector()) ; 
    bm.to_mesh(o.data); bm.free()
# tenis
def tenis():
    fs = [f for f in tfs if P[f].mean(0)[2] < ZP+.115]; o, ids = malha('tenis', fs); pesos(o, ids); o.modifiers.new('s', 'SUBSURF').levels = 1; aplica(o); at = o.data.attributes.new('rep', 'FLOAT_VECTOR', 'POINT'); c = co(o); at.data.foreach_set('vector', c.astype(np.float32).ravel())
    for v in o.data.vertices:
        z = v.co.z-ZP; n = v.normal; e = .008 if z < .06 else .010; v.co += Vector((n.x, n.y, max(n.z, 0)))*e; k = max(0, 1-z/.026)
        if k: v.co += Vector((n.x, n.y, 0))*.006*min(1, k*2.5); v.co.z = ZP+max(0, z-.010*k)-.016*min(1, k*1.6)
    return o
ten = tenis(); print('sola', co(ten)[:, 2].min())
bpy.ops.object.select_all(action='DESELECT')
for o in (jaq, cal, ten): o.select_set(True)
bpy.context.view_layer.objects.active = jaq; bpy.ops.object.join(); rou = jaq; rou.name = 'roupa'; rou.data.materials.clear(); rou.data.materials.append(mat('roupa', (.05, .06, .09), .55)); rou.data.polygons.foreach_set('material_index', [0]*len(rou.data.polygons)); rou.data.polygons.foreach_set('use_smooth', [True]*len(rou.data.polygons))
while rou.data.uv_layers: rou.data.uv_layers.remove(rou.data.uv_layers[0])
bm = bmesh.new(); bm.from_mesh(rou.data); la = bm.verts.layers.float_vector['rep']; ids_t = set()
def painel(f):
    c = sum((v[la] for v in f.verts), Vector())/len(f.verts); s = 1 if c.x > 0 else 0
    if c.z < ZP+.058: return 20+s+(4 if f.normal.z < -.75 else 0)
    if c.z > BARRA and abs(c.x) > .165 and braco(np.array(c)) > .02:
        a, b = _br['l' if s else 'r']; t = braco(np.array(c)); return 10+s+(2 if c.y > a[1]*(1-t)+b[1]*t else 0)
    ym = -.030 if c.z > BARRA else -.030; k = 0 if c.y < ym else 1
    return k if c.z > BARRA-.02 and c.z > ZC-.02 else 30+s+2*k
rot = {f: painel(f) for f in bm.faces}
for _ in range(3):
    nv = {}
    for f in bm.faces: viz = [rot[g] for e in f.edges for g in e.link_faces if g is not f]; m = max(set(viz), key=viz.count) if viz else rot[f]; nv[f] = m if viz.count(m) >= 2 and rot[f] not in viz else rot[f]
    rot = nv
for e in bm.edges: e.seam = len(e.link_faces) != 2 or rot[e.link_faces[0]] != rot[e.link_faces[1]]
bm.to_mesh(rou.data); bm.free(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.004, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')

# ---------- assados (normal, oclusao) ----------
def assar(o, tipo, N, nome, altas=None, spp=24):
    im = bpy.data.images.new(nome, N, N); im.colorspace_settings.name = 'Non-Color'; nt = o.data.materials[0].node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t; bpy.ops.object.select_all(action='DESELECT')
    for a in altas or []: a.select_set(True)
    o.select_set(True); bpy.context.view_layer.objects.active = o; sc.cycles.samples = spp; bpy.ops.object.bake(type=tipo, use_selected_to_active=bool(altas), cage_extrusion=.012, max_ray_distance=.03, margin=8, use_clear=True); nt.nodes.remove(t); A = np.empty(N*N*4, np.float32); im.pixels.foreach_get(A); return A.reshape(N, N, 4)[::-1, :, :3].copy()
def ao_pele(N=1024, raios=56, dist=.16):   # oclusao por vertice: evita que o interior da boca e das orbitas suje o rosto
    vs, fs = [], []
    for o in (pele, cab_o, rou):
        b = len(vs); vs += [v.co.copy() for v in o.data.vertices]; fs += [tuple(b+i for i in p.vertices) for p in o.data.polygons]
    bv = BVHTree.FromPolygons(vs, fs); r = np.random.default_rng(1); d = r.normal(size=(raios, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; a = np.zeros((len(pele.data.vertices), 1))
    for i, v in enumerate(pele.data.vertices):
        n = np.array(v.normal); p = v.co+v.normal*.0012; q = d*np.sign(d@n)[:, None]; w = np.abs(d@n); s = 0
        for k in range(raios):
            h = bv.ray_cast(p, Vector(q[k]), dist)[3]; s += w[k]*(1 if h is None else h/dist)
        a[i] = s/w.sum()
    img, ok = raster(pele, N, a); g = img[..., 0]; g[~ok] = 1; return np.clip(.12+.98*g, 0, 1)
NR = 2048; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .22
for a in altas: a.hide_render = True
aoP = ao_pele()
for a in altas: a.hide_render = False
cab_o.hide_render = pele.hide_render = True; nrm = assar(rou, 'NORMAL', NR, 'nr', altas, 4); pele.hide_render = cab_o.hide_render = False
for a in altas: a.hide_render = True
aoR = assar(rou, 'AO', 1024, 'aor', spp=48)[..., 0]
for a in altas: bpy.data.objects.remove(a)

# ---------- pintura da roupa ----------
import PIL.Image as PI
logo = lambda: np.asarray(PI.open(RAIZ+'/arte/doyun_logo.png').convert('L'))/255.
def pinta_roupa():
    rep = np.empty(len(rou.data.vertices)*3, np.float32); rou.data.attributes['rep'].data.foreach_get('vector', rep); rep = rep.reshape(-1, 3); N = NR; A, ok = raster(rou, N, np.concatenate([rep, co(rou)], 1)); X, Y, Z = A[..., 0], A[..., 1], A[..., 2]; sr = lambda r, g, b: np.array([r, g, b])/255.
    a = np.zeros((N, N)); 
    for s, sg in (('l', 1), ('r', -1)): om, pu = _br[s]; d = pu-om; t = ((X-om[0])*d[0]+(Y-om[1])*d[1]+(Z-om[2])*d[2])/np.dot(d, d); a = np.where((X*sg > .165), t, a)
    manga = (np.abs(X) > .165) & (a > .02) & (Z > BARRA); jaqm = (Z > BARRA+.0) & ~manga & ok | manga; ten_ = Z < ZP+.058; tr = ruido((N, N), 2, 31)
    C = np.ones((N, N, 3))*sr(25, 29, 40); R = np.full((N, N), .56); C[jaqm] = sr(27, 35, 54); mostarda = sr(214, 150, 40)
    def pint(m, c, r=None):
        C[m] = c
        if r is not None: R[m] = r
    fx = lambda c, l, v: np.abs(v-c) < l
    pint(jaqm & ~manga & fx(ZG-.111, .010, Z), mostarda); pint(manga & fx(.318, .016, a), mostarda)
    refl = sr(196, 202, 206)
    pint(jaqm & ~manga & fx(ZG-.135, .013, Z), refl, .28); pint(manga & fx(.36, .024, a), refl, .28)
    pint(jaqm & ~manga & (Y < 0) & (np.abs(X) < .0050), sr(14, 15, 18), .35); dente = (np.floor(Z/.0035) % 2 == 0); pint(jaqm & ~manga & (Y < 0) & (np.abs(X) < .0022) & dente, sr(150, 152, 156), .3)
    pint(jaqm & ~manga & (Z < BARRA+.030), sr(18, 20, 28), .75); pint(manga & (a > .945), sr(18, 20, 28), .75)
    L = logo(); lz0, lh, lw = ZG-.150, .185, .300; u = -A[..., 3]/lw+.5; v = (lz0-A[..., 5])/lh; dentro = jaqm & ~manga & (Y > .02) & (u > 0) & (u < 1) & (v > 0) & (v < 1); ui = np.clip((u*1023), 0, 1023).astype(int); vi = np.clip((v*639), 0, 639).astype(int); m = L[vi, ui]*dentro; C[:] = C*(1-m[..., None])+sr(236, 232, 220)*m[..., None]
    # tenis
    pint(ten_ & ok, sr(44, 46, 52), .5); pint(ten_ & (Z < ZP+.020), sr(238, 236, 230), .55); pint(ten_ & (Z < ZP+.004), sr(70, 70, 72), .7)
    # molhado: ombros e bainha mais escuros, com escorridos
    esc = sm(.40, .75, ruido((N, N), 70, 40)*.6+ruido((N, N), 22, 41)*.4); mol = np.clip(sm(ZG-.20, ZG+.02, Z)*.8+sm(ZP+.35, ZP+.08, Z)*.8+esc*.45, 0, 1)*~ten_; C *= (1-.34*mol)[..., None]; R = R-.13*mol; C *= (.94+.12*tr)[..., None]; C[~ok] = sr(28, 33, 48)
    return C, np.clip(R, .12, 1), ok
CR, RR, okR = pinta_roupa()
mic = normais(ruido((NR, NR), 2, 50)*.5+ruido((NR, NR), 3, 51)*.5, .35); nn = nrm*2-1; nn[..., :2] += (mic*2-1)[..., :2]; nn /= np.maximum(1e-6, np.linalg.norm(nn, axis=-1, keepdims=True)); NRM = nn*.5+.5
def fio():
    N = 512; r = np.random.default_rng(3); C = np.zeros((N, N, 4)); x = np.arange(N); st = np.zeros(N)
    for e, k in ((1, .35), (3, .35), (9, .30)): st += k*np.repeat(r.random(N//e+1), e)[:N]
    t = np.linspace(0, 1, N)[:, None]; col = np.array([38, 30, 28])/255.; C[..., :3] = col*(.45+1.0*st)[None, :, None]*(.8+.35*t[..., None]); ponta = np.repeat(r.random(N//5+1), 5)[:N]*.42+.60; u = (x % 128)/128; borda = 1-np.abs(u*2-1); C[..., 3] = ((t < ponta[None]) & (borda[None] > .10*np.repeat(r.random(N//2+1), 2)[:N][None]+.25*np.clip(t-.5, 0, 1))) | (t < .30); H = st[None]*np.ones((N, 1)); return C, normais(H, 2.2)
CF, NF = fio()

# capacete aberto
def capacete():
    R0 = .128; vs, fs = [], []; S, A = 40, 22
    for j in range(A+1):
        th = j/A*2.05
        for i in range(S): ph = 2*math.pi*i/S; k = 1+.05*math.sin(th)*math.cos(ph)*-1; vs.append(Vector((R0*math.sin(th)*math.sin(ph)*.96, R0*1.12*math.sin(th)*-math.cos(ph)*k, R0*math.cos(th)*1.02)))
    for j in range(A):
        for i in range(S):
            q = [j*S+i, j*S+(i+1) % S, (j+1)*S+(i+1) % S, (j+1)*S+i]; c = sum((vs[a] for a in q), Vector())/4; ph = abs(math.atan2(c.x, -c.y))
            if c.z < .038 and ph < 1.18 and c.y < 0: continue
            fs.append(q)
    me = bpy.data.meshes.new('capacete'); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True]*len(fs)); o = bpy.data.objects.new('capacete', me); sc.collection.objects.link(o); me.materials.append(mat('casco', (.72, .42, .04), .22)); me.materials.append(mat('forro_c', (.02, .02, .024), .9)); me.materials.append(mat('viseira', (.02, .025, .03), .06)); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    s = o.modifiers.new('e', 'SOLIDIFY'); s.thickness = .020; s.offset = -1; s.material_offset = 1; s.material_offset_rim = 1; aplica(o); vv, ff = [], []
    for j in range(9):
        th = 1.0+j/8*.52-.30
        for i in range(21): ph = -1.15+2.3*i/20; vv.append((.139*math.sin(th)*math.sin(ph)*.97, -.156*math.sin(th)*math.cos(ph), .139*math.cos(th)))
    for j in range(8):
        for i in range(20): q = j*21+i; ff.append((q, q+21, q+22, q+1))
    m2 = bpy.data.meshes.new('v'); m2.from_pydata(vv, [], ff); m2.materials.append(bpy.data.materials['viseira']); m2.polygons.foreach_set('use_smooth', [True]*len(ff)); v = bpy.data.objects.new('v', m2); sc.collection.objects.link(v); bpy.ops.object.select_all(action='DESELECT'); v.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); return o
cap = capacete()

# ---------- saida ----------
def reduz(A, n): k = A.shape[0]//n; return A.reshape(n, k, n, k, -1).mean((1, 3))
def borra(A, n=2):
    for _ in range(n): A = (A+np.roll(A, 1, 0)+np.roll(A, -1, 0)+np.roll(A, 1, 1)+np.roll(A, -1, 1))/5
    return A
def grava(nome, A, q=88):
    A8 = (np.clip(A, 0, 1)*255+.5).astype(np.uint8); PI.fromarray(A8.squeeze()).save(f'{TMP}/{nome}.png')
    if FINAL: PI.fromarray(A8.squeeze()).save(f'{RAIZ}/jogo/assets/{nome}.webp', quality=q, method=6)
orm = lambda ao, r, n: np.stack([borra(ao) if ao.shape[0] == n else ao, reduz(r, n)[..., 0], np.zeros((n, n))], -1)
grava('dy_pele', reduz(CP, 1024) if False else CP[::1, ::1], 86); grava('dy_pele_n', reduz(NP, 1024), 84); grava('dy_pele_orm', orm(aoP, RP, 1024), 86)
grava('dy_roupa', reduz(CR, 1024), 88); grava('dy_roupa_n', reduz(NRM, 1024), 88); grava('dy_roupa_orm', orm(aoR, RR, 1024), 86); grava('dy_cabelo', CF, 88); grava('dy_cabelo_n', NF, 85); grava('dy_olho', iris(), 90)
for o in olhos: o.data.materials.clear(); o.data.materials.append(bpy.data.materials.get('olho') or mat('olho', (.8, .8, .8), .08))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in olhos]; bpy.context.view_layer.objects.active = olhos[0]; bpy.ops.object.join(); olhos[0].name = 'olhos'
bpy.context.view_layer.update(); PRO = [pele, olhos[0], cil, dentes, cab_o, rou]
for o in PRO: prende(o)
if 'rep' in rou.data.attributes: rou.data.attributes.remove(rou.data.attributes['rep'])
print('tris', {o.name: sum(len(p.vertices)-2 for p in o.data.polygons) for o in PRO+[cap]})
cap.location = (.6, 0, 1); bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/doyun.blend')
if FINAL:
    cap.location = (0, 0, 0); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in PRO+[cap, esq]]
    bpy.ops.export_scene.gltf(filepath=f'{TMP}/doyun.glb', export_format='GLB', use_selection=True, export_yup=True, export_morph=True, export_morph_normal=True, export_skins=True, export_animations=False, export_apply=False, export_influence_nb=4, export_def_bones=False)
