"""Loja 달빛편의점: modelagem, luz global (Cycles) gravada em lightmaps e exportacao GLB.
   uso: python blender/loja.py [amostras] [tamanho_lightmap]      (pacote bpy 4.5)
   Eixos: X = largura, Y = fundo (rua em Y<0), Z = altura. Metros."""
import bpy, bmesh, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix, noise
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAIDA = f'{RAIZ}/jogo/assets'
SPP = int(sys.argv[1]) if len(sys.argv) > 1 else 64; TAM = int(sys.argv[2]) if len(sys.argv) > 2 else 2048
random.seed(3); R = random.Random(3)
bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene

# ---------------------------------------------------------------- materiais (cor media; o visual final e montado no jogo)
CORES = dict(floor=(.62, .62, .60), wall=(.80, .80, .78), ceiling=(.80, .80, .79), wmetal=(.78, .79, .80), dmetal=(.05, .055, .06), steel=(.55, .56, .57),
    wood=(.50, .33, .19), black=(.02, .02, .022), navy=(.02, .045, .19), red=(.55, .03, .03), concrete=(.24, .24, .25), asphalt=(.05, .05, .055), paver=(.19, .17, .16), cushion=(.55, .20, .05), plastic=(.75, .76, .78), fachada=(.09, .08, .08), foil=(.7, .7, .72))
EMIT = dict(led=((1, .97, .92), 13), ledfrio=((.86, .94, 1), 9), vitrine=((1, .80, .52), 1.7), poste=((1, .82, .58), 90))
ATLAS = {n: bpy.data.images.load(f'{RAIZ}/arte/atlas{n}.png') for n in 'ABC'}
def mat(nome):
    m = bpy.data.materials.get(nome)
    if m: return m
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8; b.inputs['Specular IOR Level'].default_value = .2
    if nome in CORES: b.inputs['Base Color'].default_value = (*CORES[nome], 1)
    elif nome in EMIT:
        c, f = EMIT[nome]; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = f
    elif nome == 'vidro': b.inputs['Alpha'].default_value = .15
    else:  # atlasA, atlasB, signC (iluminado) / emitC, fachC (emissivo)
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = ATLAS[nome[-1]]; nt.links.new(t.outputs[0], b.inputs['Base Color'])
        if nome in ('emitC', 'fachC'): nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 4.5 if nome == 'emitC' else .8
    return m

# ---------------------------------------------------------------- construtor: acumula malhas por grupo
class Grupo:
    def __init__(s, nome): s.nome = nome; s.v = []; s.f = []; s.uv = []; s.m = []; s.mats = []; s.T = Matrix()
    def add(s, v, f, uv, m):
        b = len(s.v); s.v += [tuple(s.T @ Vector(p)) for p in v]; mi = s.mats.index(m) if m in s.mats else (s.mats.append(m) or len(s.mats)-1)
        for fc, u in zip(f, uv): s.f.append([b+i for i in fc]); s.uv.append(u); s.m.append(mi)
    def objeto(s):
        me = bpy.data.meshes.new(s.nome); me.from_pydata(s.v, [], s.f)
        for m in s.mats: me.materials.append(mat(m))
        me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', [True]*len(s.f))
        l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', [c for u in s.uv for p in u for c in p])
        me.set_sharp_from_angle(angle=math.radians(50)); me.update()
        o = bpy.data.objects.new(s.nome, me); cena.collection.objects.link(o); return o
room, fix, prod, ext = (Grupo(n) for n in ('room', 'fix', 'prod', 'ext')); vid = Grupo('glass'); portas = [Grupo('door_L'), Grupo('door_R')]

def rect(x, y, w, h, T=2048): e = 1.5; return ((x+e)/T, 1-(y+h-e)/T, (x+w-e)/T, 1-(y+e)/T)
def pa(i): return rect(i % 4*512, i//4*512, 512, 512)
def copo(i): return rect(i % 2*1024, i//2*256, 1024, 256)
def rot(i): return rect(i % 4*512, 1024+i//4*256, 512, 256)
def amostra(i): x, y = i % 16*128, 1792+i//16*128; return rect(x+40, y+40, 48, 48)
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

# ---------------------------------------------------------------- produtos (origem na base, frente = -Y)
def saco(r, w, h, d, N=7):
    V, F, U = [], [], []; sx = R.random()*9
    for lado in (1, -1):
        for i in range(N+1):
            for j in range(N+1):
                u, t = i/N, j/N; te = max(0, min(1, (t-.06)/.88)); b = (max(0, math.sin(math.pi*te))**.45)*(max(0, math.sin(math.pi*u))**.4)
                am = noise.noise(Vector((u*4+sx, t*4, lado*3)))*.10*d*b; V.append(((u-.5)*w*(1-.04*b), -lado*(d/2*b+am+.0004), t*h))
    M = (N+1)**2; q = lambda i, j: (r[0]+(r[2]-r[0])*i/N, r[1]+(r[3]-r[1])*j/N)
    for i in range(N):
        for j in range(N):
            a = i*(N+1)+j; F.append((a, a+N+1, a+N+2, a+1)); U.append((q(i, j), q(i+1, j), q(i+1, j+1), q(i, j+1)))
            F.append((M+a+1, M+a+N+2, M+a+N+1, M+a)); U.append((q(N-i, j+1), q(N-i-1, j+1), q(N-i-1, j), q(N-i, j)))
    prod.add(V, F, U, 'atlasA')
GF = -math.pi*.5-math.pi*.5   # gira o rotulo para a frente
def p_copo(i, grande=False):
    a, b, h = (.056, .071, .075) if grande else (.034, .046, .108); g = -math.pi/2-math.pi/2+R.uniform(-.25, .25)
    torno(prod, 'atlasB', [(a, 0), (b, h)], 20, r=copo(i), giro=g); torno(prod, 'atlasB', [(b, h), (b+.003, h+.001), (b+.003, h+.004), (b-.001, h+.005)], 20, r=amostra(0))
    if i < 4: torno(prod, 'atlasA', [(b-.001, h+.005), (0, h+.0055)], 20, r=pa(12+i), disco=True)
    else: torno(prod, 'atlasB', [(b-.001, h+.005), (0, h+.0055)], 20, r=amostra(2))
def p_garrafa(i, liq, tampa, seg=12):
    g = -math.pi+R.uniform(-.3, .3); w = amostra(liq)
    torno(prod, 'atlasB', [(.026, 0), (.031, .006), (.031, .065)], seg, r=w, giro=g); torno(prod, 'atlasB', [(.0316, .065), (.0316, .140)], seg, r=rot(i), giro=g)
    torno(prod, 'atlasB', [(.031, .140), (.029, .158), (.014, .188), (.0135, .194)], seg, r=w, giro=g); torno(prod, 'atlasB', [(.0155, .194), (.0155, .209), (0, .2095)], seg, r=amostra(tampa), giro=g)
def p_lata(i, seg=14):
    g = -math.pi+R.uniform(-.3, .3); torno(prod, 'atlasB', [(.026, 0), (.0305, .006)], seg, r=amostra(20)); torno(prod, 'atlasB', [(.0305, .006), (.0305, .112)], seg, r=rot(i), giro=g); torno(prod, 'atlasB', [(.0305, .112), (.027, .120), (.0255, .118), (0, .1175)], seg, r=amostra(20))
def p_leite(i, cor, tampa, seg=16):
    g = -math.pi+R.uniform(-.2, .2); torno(prod, 'atlasB', [(.024, 0), (.0275, .004), (.0305, .024)], seg, r=amostra(cor)); torno(prod, 'atlasB', [(.0307, .024), (.0337, .040), (.0300, .058)], seg, r=rot(i), giro=g)
    torno(prod, 'atlasB', [(.0298, .058), (.027, .076), (.0275, .077), (.0275, .080), (0, .0805)], seg, r=amostra(tampa))
def p_kimbap(i):
    r = rot(i); w, h, d = .092, .082, .036; b = .006; V = [(-w/2+b, -d/2, 0), (w/2-b, -d/2, 0), (0, -d/2, h-b), (-w/2, -d/2+b, .002), (w/2, -d/2+b, .002), (0, -d/2+b, h), (-w/2, d/2, .002), (w/2, d/2, .002), (0, d/2, h)]
    F = [(0, 1, 2), (0, 2, 5, 3), (2, 1, 4, 5), (1, 0, 3, 4), (3, 5, 8, 6), (5, 4, 7, 8), (4, 3, 6, 7), (7, 6, 8)]; q = lambda k: (r[0]+(r[2]-r[0])*(.5+V[k][0]/.17), r[1]+(r[3]-r[1])*(V[k][2]/h))
    prod.add(V, F, [[q(k) for k in f] for f in F], 'atlasB')
def p_caixinha(i, w=.10, d=.03, h=.075):
    r = rot(i); caixa(prod, 'atlasB', (0, 0, h/2), (w, d, h), .003, uvtudo=amostra({10: 18, 11: 14}[i])); plano(prod, 'atlasB', (-w/2+.003, -d/2-.0006, .003), (w-.006, 0, 0), (0, 0, h-.006), (r[0], r[1], (r[0]+r[2])/2, r[3]))
def por(M, fn, *a, giro=0., **k):
    T = prod.T; prod.T = T @ Matrix.Translation(M) @ Matrix.Rotation(giro, 4, 'Z'); fn(*a, **k); prod.T = T
def etiqueta(g, x0, x1, y, z, n=0):
    x = x0; k = n
    while x < x1-.02:
        w = min(.26, x1-x); r = rect(k % 8*256, 1408+(k//8 % 2)*64, 256*w/.26, 64); plano(g, 'signC', (x, y, z), (w, 0, 0), (0, 0, .034), r); x += w; k += 1

# ================================================================ SALAO
W, F_, A = 4., 6., 2.8
plano(room, 'floor', (-W, 0, 0), (2*W, 0, 0), (0, F_, 0), div=6); plano(room, 'ceiling', (-W, F_, A), (2*W, 0, 0), (0, -F_, 0), div=4)
plano(room, 'wall', (-W, F_, 0), (2*W, 0, 0), (0, 0, A), div=3); plano(room, 'wall', (-W, 0, 0), (0, F_, 0), (0, 0, A), div=3); plano(room, 'wall', (W, F_, 0), (0, -F_, 0), (0, 0, A), div=3)
for x, y, w, d in ((-W+.008, F_/2, .016, F_), (W-.008, F_/2, .016, F_)): caixa(room, 'dmetal', (x, y, .05), (w, d, .10), .003)
caixa(room, 'navy', (-W+.006, 3, 2.42), (.012, 6, .22), .002); caixa(room, 'navy', (W-.006, 3, 2.42), (.012, 6, .22), .002)
# frente: verga, pilares e caixilhos
caixa(room, 'wall', (0, .06, 2.60), (2*W, .12, .40), .002); caixa(room, 'dmetal', (0, .06, 2.38), (2*W, .13, .06))
for x, w in ((-3.72, .56), (-1.36, .32), (3.92, .16)): caixa(room, 'wall', (x, .06, 1.18), (w, .12, 2.36), .003)
for x in (-3.42, -1.55, -1.17, .5, 2.17, 3.82): caixa(room, 'dmetal', (x, .06, 1.17), (.05, .10, 2.36))
caixa(room, 'dmetal', (1.33, .06, .05), (5.0, .11, .10))
for a, b in ((-1.145, .475), (.525, 2.145), (2.195, 3.795)): plano(vid, 'vidro', (a, .06, .10), (b-a, 0, 0), (0, 0, 2.25), (0, 0, (b-a)/2.25, 1))
# portas de correr (origem no centro de cada folha)
for g, s in zip(portas, (-1, 1)):
    for x in (-.44, .44): caixa(g, 'dmetal', (x, 0, 1.17), (.05, .035, 2.30))
    for z in (.05, 2.29): caixa(g, 'dmetal', (0, 0, z), (.90, .035, .08))
    caixa(g, 'steel', (-.36*s*-1, -.035, 1.1), (.025, .025, .5)); caixa(g, 'steel', (-.36*s*-1, .035, 1.1), (.025, .025, .5))
    plano(g, 'vidro', (-.415, 0, .09), (.83, 0, 0), (0, 0, 2.16), (0, 0, .4, 1))
# teto: paineis LED, ar-condicionado, sensores, camera, sprinklers
LEDS = [(x, y) for x in (-2.4, 0, 2.4) for y in (1.2, 3.15, 5.0)]
for x, y in LEDS:
    caixa(fix, 'wmetal', (x, y, A-.012), (1.24, .34, .024), .004); plano(fix, 'led', (x-.6, y+.15, A-.026), (1.2, 0, 0), (0, -.30, 0), (0, 0, 1, 1))
caixa(fix, 'plastic', (1.2, 4.05, A-.02), (.84, .84, .04), .012); caixa(fix, 'dmetal', (1.2, 4.05, A-.043), (.42, .42, .008), .002)
for a in range(4): c, s = [(1, 0), (0, 1), (-1, 0), (0, -1)][a]; caixa(fix, 'dmetal', (1.2+c*.33, 4.05+s*.33, A-.0425), (.05 if c else .5, .5 if c else .05, .006), .001)
for x, y in ((-3.6, .5), (3.6, 5.6)): torno(fix, 'plastic', [(0, -.09), (.03, -.085), (.052, -.06), (.055, -.03), (.065, 0)], 20, (x, y, A)); torno(fix, 'black', [(0, -.095), (.026, -.088), (.04, -.07)], 16, (x, y, A))
for x, y in ((-1.2, 2.2), (1.2, 2.2), (-1.2, 4.2)): torno(fix, 'plastic', [(0, -.035), (.03, -.032), (.045, -.01), (.05, 0)], 16, (x, y, A))

# ================================================================ GONDOLAS
def gondola(cx, y0, L, nome0, nome1, frente, tras):
    P = .70; H = 1.46; y1 = y0+P; ym = (y0+y1)/2; x0 = cx-L/2
    caixa(fix, 'dmetal', (cx, ym, .05), (L, P-.06, .10)); caixa(fix, 'wmetal', (cx, ym, .80), (L, .03, 1.36), .002)
    for x in (x0-.012, x0+L+.012): caixa(fix, 'wmetal', (x, ym, .72), (.024, P, 1.44), .006)
    caixa(fix, 'wmetal', (cx, ym, H+.01), (L+.05, .10, .02))
    for lado, arr in ((-1, frente), (1, tras)):
        for k, z in enumerate((.12, .46, .80, 1.13)):
            d = .33 if k == 0 else .30; yc = ym+lado*(.015+d/2); caixa(fix, 'wmetal', (cx, yc, z-.012), (L, d, .024), .003)
            ye = ym+lado*(.015+d); T = fix.T
            if lado < 0: etiqueta(fix, x0, x0+L, ye-.002, z-.030, k*3)
            else: fix.T = Matrix.Translation((2*cx, 2*ye+0, 0)) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation((0, 0, 0)); etiqueta(fix, x0, x0+L, ye-.002, z-.030, k*3+4); fix.T = T
            T = prod.T
            if lado > 0: prod.T = Matrix.Translation((2*cx, 2*ym, 0)) @ Matrix.Rotation(math.pi, 4, 'Z')
            arr(k, x0+.03, x0+L-.03, ym-.015-d, d, z+.0015); prod.T = T
    for s, n in ((-1, nome0), (1, nome1)):
        r = rect(1280+n % 2*384, 1088+n//2*96, 384, 96); caixa(fix, 'navy', (cx, ym, H+.11), (.80, .03, .20), .003) if s < 0 else None
        if s < 0: plano(fix, 'signC', (cx-.385, ym-.0165, H+.02), (.77, 0, 0), (0, 0, .185), r)
        else: plano(fix, 'signC', (cx+.385, ym+.0165, H+.02), (-.77, 0, 0), (0, 0, .185), r)
def linha(x0, x1, passo, fn):
    n = int((x1-x0)/passo); s = (x1-x0)/n
    for i in range(n): fn(i, x0+s*(i+.5), n)
def f_ramen(k, x0, x1, y, d, z):
    if k == 3: linha(x0, x1, .135, lambda i, x, n: [por((x, y+.035+r*.05, z), saco, pa(i*4//n), .125, .150, .032, giro=R.uniform(-.04, .04)) for r in range(3 if i % 5 else 2)])
    elif k == 2: linha(x0, x1, .135, lambda i, x, n: [por((x, y+.035+r*.05, z), saco, pa((i*4//n+1) % 4), .125, .150, .032, giro=R.uniform(-.05, .05)) for r in range(3)])
    elif k == 1: linha(x0, x1, .108, lambda i, x, n: [por((x, y+.055+r*.1, z+h*.1145), p_copo, i*8//n) for r in range(2) for h in range(2) if h == 0 or R.random() < .8])
    else: linha(x0, x1, .155, lambda i, x, n: [por((x, y+.08, z+h*.0815), p_copo, (i*8//n+3) % 8, True) for h in range(3) if h < 2 or R.random() < .7])
def f_snack(des):
    def f(k, x0, x1, y, d, z):
        w = .205; linha(x0, x1, w, lambda i, x, n: [por((x, y+.05+r*.075, z), saco, pa(4+(i//2+k*3+des) % 8), .19, .265 if k else .28, .060, giro=R.uniform(-.06, .06)) for r in range(2)])
    return f
def f_misto(k, x0, x1, y, d, z):
    if k in (0, 2): f_snack(5)(k, x0, x1, y, d, z)
    else: linha(x0, x1, .108, lambda i, x, n: [por((x, y+.055+r*.1, z+h*.1145), p_copo, (i*8//n+4) % 8) for r in range(2) for h in range(2) if h == 0 or R.random() < .7])
gondola(-.1, 2.0, 3.0, 0, 1, f_ramen, f_snack(0)); gondola(-.1, 3.62, 3.0, 1, 3, f_snack(2), f_misto)

# ================================================================ GELADEIRAS (parede do fundo)
GX0, NP, PW = -2.6, 5, .74; GX1 = GX0+NP*PW; GY = 5.26; GH = 2.08
caixa(fix, 'dmetal', ((GX0+GX1)/2, 5.63, .06), (GX1-GX0+.06, .70, .12)); caixa(fix, 'wmetal', ((GX0+GX1)/2, 5.63, GH+.05), (GX1-GX0+.06, .74, .10), .006)
caixa(fix, 'wmetal', ((GX0+GX1)/2, 5.97, 1.08), (GX1-GX0, .05, 1.96), .002)
for x in (GX0-.02, GX1+.02): caixa(fix, 'dmetal', (x, 5.63, 1.10), (.04, .74, 2.08), .004)
caixa(fix, 'navy', ((GX0+GX1)/2, 5.26, GH+.21), (GX1-GX0+.06, .05, .22), .005); r = rect(1280, 1184, 384, 96); plano(fix, 'emitC', (-1.15, 5.233, GH+.12), (.72, 0, 0), (0, 0, .18), r)
plano(fix, 'emitC', (-.2, 5.233, GH+.125), (1.02, 0, 0), (0, 0, .17), rect(1280, 1280, 768, 128))
DEF = [lambda i: (p_garrafa, 0, 5, 23), lambda i: (p_garrafa, 1, 10, 6), lambda i: (p_garrafa, 2, 11, 7), lambda i: (p_garrafa, 4, 22, 28), lambda i: (p_lata, 3), lambda i: (p_lata, 5), lambda i: (p_lata, 4), lambda i: (p_leite, 6, 8, 4), lambda i: (p_leite, 7, 9, 3)]
PLANO = [[2, 2, 0, 1, 6], [0, 0, 1, 1, 4], [3, 3, 2, 2, 4], [4, 4, 5, 6, 5], [7, 7, 8, 5, 8]]
for p in range(NP):
    x0 = GX0+p*PW; xm = x0+PW/2
    for x in (x0+.022, x0+PW-.022): caixa(fix, 'dmetal', (x, GY, 1.10), (.044, .045, 1.98))
    for z in (.15, 2.05): caixa(fix, 'dmetal', (xm, GY, z), (PW, .045, .07))
    caixa(fix, 'steel', (x0+(.075 if p % 2 else PW-.075), GY-.045, 1.1), (.022, .022, .55), .006); plano(vid, 'vidro', (x0+.04, GY, .18), (PW-.08, 0, 0), (0, 0, 1.84), (0, 0, .4, 1))
    for x in (x0+.052, x0+PW-.052): caixa(fix, 'ledfrio', (x, GY+.045, 1.10), (.012, .014, 1.80), 0)
    for k, z in enumerate((.16, .52, .88, 1.24, 1.60)):
        caixa(fix, 'wmetal', (xm, 5.64, z-.01), (PW-.03, .56, .014), .002); etiqueta(fix, x0+.06, x0+PW-.06, 5.352, z-.036, p*2+k)
        q = PLANO[p][4-k if k < 5 else 0]; pas = .066 if q < 7 else .072
        for r in range(2): linha(x0+.06, x0+PW-.06, pas, lambda i, x, n: por((x, 5.40+r*.075, z), *DEF[q](i), **({'seg': 8} if r else {})) if (R.random() < .97) else None)
        if q > 3 and q < 7: linha(x0+.06, x0+PW-.06, pas, lambda i, x, n: por((x, 5.40, z+.122), *DEF[q](i)) if R.random() < .75 else None)

# ================================================================ ESTACAO DE LAMEN (parede direita)
CX, CZ = 3.66, .90
caixa(fix, 'wood', (3.67, 2.75, CZ-.02), (.68, 2.94, .04), .006, esc=1); caixa(fix, 'wmetal', (3.70, 2.75, .47), (.60, 2.90, .78), .004); caixa(fix, 'dmetal', (3.73, 2.75, .05), (.54, 2.88, .10))
for i in range(5): caixa(fix, 'wmetal', (3.392, 1.59+i*.58, .47), (.018, .555, .72), .005); caixa(fix, 'steel', (3.375, 1.59+i*.58, .78), (.014, .16, .012), .003)
for y in (2.35, 2.95):
    fix.T = Matrix.Translation((CX, y, CZ)) @ Matrix.Rotation(-math.pi/2, 4, 'Z')
    caixa(fix, 'steel', (0, -.0, .05), (.36, .46, .10), .010); caixa(fix, 'steel', (0, .15, .30), (.34, .16, .42), .008); caixa(fix, 'steel', (0, .035, .50), (.36, .40, .17), .014)
    torno(fix, 'black', [(.112, .1005), (.110, .1035), (0, .1036)], 40, (0, -.08, 0)); torno(fix, 'steel', [(.118, .1002), (.118, .1025), (.113, .1025)], 40, (0, -.08, 0))
    torno(fix, 'steel', [(0, .375), (.010, .375), (.014, .385), (.014, .42)], 16, (0, -.08, 0)); plano(fix, 'emitC', (-.155, -.1665, .425), (.31, 0, 0), (0, 0, .150), rect(384, 896, 512, 256))
    caixa(fix, 'black', (0, -.232, .05), (.28, .006, .05), .002); fix.T = Matrix()
# suporte de tigelas empilhadas
caixa(fix, 'steel', (3.66, 1.68, CZ+.008), (.26, .26, .016), .004)
for i in range(4): a = math.pi/4+i*math.pi/2; cano(fix, 'steel', (3.66+.115*math.cos(a), 1.68+.115*math.sin(a), CZ), (3.66+.115*math.cos(a), 1.68+.115*math.sin(a), CZ+.34), .005, 8)
for i in range(16): torno(fix, 'foil', [(.056, 0), (.079, .046), (.0905, .0605), (.0905, .0585)] if i < 15 else [(0, .002), (.056, .001), (.079, .046), (.088, .0615), (.0905, .0605), (.0905, .0585)], 32, (3.66, 1.68, CZ+.018+i*.0125))

# microondas, porta-hashi e guardanapos
caixa(fix, 'black', (3.70, 3.62, CZ+.15), (.40, .50, .29), .010); caixa(fix, 'dmetal', (3.496, 3.56, CZ+.155), (.006, .34, .22), .004); caixa(fix, 'steel', (3.485, 3.745, CZ+.155), (.016, .016, .20), .004)
torno(fix, 'steel', [(.036, 0), (.036, .12), (.033, .12), (.033, .02), (0, .02)], 24, (3.50, 1.98, CZ))
for i in range(12): a = R.random()*6.28; q = R.uniform(0, .02); cano(fix, 'wood', (3.50+q*math.cos(a), 1.98+q*math.sin(a), CZ+.02), (3.50+q*1.5*math.cos(a), 1.98+q*1.5*math.sin(a), CZ+.21), .003, 6)
caixa(fix, 'red', (3.52, 4.03, CZ+.05), (.14, .12, .10), .010); caixa(fix, 'plastic', (3.52, 4.03, CZ+.103), (.09, .05, .012), .004)
def quadro(o, u, v, r, g=fix, m='signC'):
    o, u, v = map(Vector, (o, u, v)); n = u.cross(v).normalized(); c = o+u/2+v/2; t = [abs(a)+abs(b)+(.03 if not (a or b) else .03) for a, b in zip(u, v)]
    t = [.014 if abs(n[i]) > .9 else t[i] for i in range(3)]; caixa(g, 'dmetal', c-n*.0, t, .003); plano(g, m, o+n*.0085, u, v, r)
quadro((W-.012, 3.02, 1.52), (0, -.50, 0), (0, 0, .667), rect(896, 896, 384, 512)); quadro((W-.012, 2.14, 1.52), (0, -.50, 0), (0, 0, .667), rect(1280, 256, 384, 512), m='emitC'); quadro((W-.012, 3.94, 1.52), (0, -.50, 0), (0, 0, .667), rect(1664, 256, 384, 512))
# lixeiras seletivas
for i in range(4):
    y = 4.52+i*.36; caixa(fix, 'plastic', (3.74, y, .46), (.46, .34, .92), .014); caixa(fix, 'black', (3.506, y, .76), (.006, .20, .10), .002); plano(fix, 'signC', (3.5095, y+.10, .40), (0, -.20, 0), (0, 0, .20), rect(1280+i*192, 896, 192, 192))

# ================================================================ CAIXA AUTOMATICO e refrigerado aberto (parede esquerda)
caixa(fix, 'wood', (-3.67, 2.25, .94), (.68, 1.94, .04), .006); caixa(fix, 'navy', (-3.70, 2.25, .48), (.60, 1.90, .88), .006); caixa(fix, 'dmetal', (-3.73, 2.25, .05), (.54, 1.86, .10)); caixa(fix, 'red', (-3.394, 2.25, .80), (.012, 1.90, .06), .002)
TZ = Matrix.Translation((-3.66, 1.95, .96)) @ Matrix.Rotation(math.pi/2, 4, 'Z'); fix.T = TZ
caixa(fix, 'dmetal', (0, .03, .012), (.26, .22, .024), .006); caixa(fix, 'dmetal', (0, .07, .20), (.05, .04, .38), .006); fix.T = TZ @ Matrix.Translation((0, .03, .40)) @ Matrix.Rotation(-.20, 4, 'X')
caixa(fix, 'black', (0, 0, 0), (.34, .035, .44), .010); plano(fix, 'emitC', (-.153, -.0182, -.204), (.306, 0, 0), (0, 0, .408), rect(0, 896, 384, 512)); fix.T = TZ
caixa(fix, 'black', (.30, -.12, .03), (.09, .17, .06), .012); caixa(fix, 'steel', (-.32, -.10, .008), (.24, .30, .016), .006); caixa(fix, 'black', (-.32, .10, .10), (.16, .08, .20), .012); fix.T = Matrix()
# cafeteira
caixa(fix, 'black', (-3.72, 2.82, 1.17), (.40, .34, .42), .014); caixa(fix, 'steel', (-3.515, 2.82, 1.30), (.012, .28, .10), .004); caixa(fix, 'steel', (-3.50, 2.82, .985), (.14, .24, .05), .006); cano(fix, 'steel', (-3.50, 2.82, 1.17), (-3.50, 2.82, 1.12), .014)
for k in range(2): torno(fix, 'plastic', [(.028, 0), (.040, .10), (.038, .10)], 20, (-3.50, 3.10, .96+k*.0)); torno(fix, 'plastic', [(.040, .10+k*.012), (.042, .112+k*.012), (.038, .112+k*.012)], 20, (-3.50, 3.10, .96))
quadro((-W+.012, 1.52, 1.62), (0, .50, 0), (0, 0, .667), rect(1664, 256, 384, 512)); plano(fix, 'signC', (-W+.013, 2.2, 1.82), (0, 1.20, 0), (0, 0, .20), rect(1280, 1280, 768, 128))
RX = -3.62; RY0, RY1 = 3.62, 5.22; ym = (RY0+RY1)/2; L = RY1-RY0
caixa(fix, 'wmetal', (-3.70, ym, .22), (.60, L, .44), .008); caixa(fix, 'dmetal', (-3.72, ym, .04), (.56, L-.04, .08)); caixa(fix, 'wmetal', (-3.965, ym, 1.05), (.05, L, 1.60), .003); caixa(fix, 'wmetal', (-3.75, ym, 1.86), (.48, L, .06), .006)
for y in (RY0+.012, RY1-.012): caixa(fix, 'wmetal', (-3.72, y, 1.12), (.54, .024, 1.50), .006)
caixa(fix, 'ledfrio', (-3.55, ym, 1.822), (.03, L-.1, .014), 0); caixa(fix, 'navy', (-3.505, ym, 1.965), (.03, L, .16), .004); plano(fix, 'emitC', (-3.489, ym-.32, 1.89), (0, .64, 0), (0, 0, .15), rect(1664, 1184, 384, 96))
caixa(fix, 'red', (-3.394, ym, .36), (.012, L, .05), .002)
for k, (z, d) in enumerate(((.46, .50), (.82, .42), (1.16, .36), (1.48, .32))):
    caixa(fix, 'wmetal', (-3.94+d/2, ym, z-.010), (d, L-.05, .018), .003)
    fix.T = Matrix.Translation((-3.94+d, ym, 0)) @ Matrix.Rotation(math.pi/2, 4, 'Z'); etiqueta(fix, -L/2+.03, L/2-.03, -.002, z-.030, k*3+1); fix.T = Matrix()
    prod.T = Matrix.Translation((-3.94+d, ym, z+.0015)) @ Matrix.Rotation(math.pi/2, 4, 'Z'); a, b = -L/2+.05, L/2-.05
    for r in range(3 if k < 2 else 2):
        if k == 0: linha(a, b, .075, lambda i, x, n: por((x, .045+r*.08, 0), p_leite, *((6, 8, 4) if i < n/2 else (7, 9, 3))))
        elif k == 1: linha(a, b, .112, lambda i, x, n: por((x, .03+r*.05, 0), p_caixinha, 11 if i < n/2 else 10))
        else: linha(a, b, .102, lambda i, x, n: por((x, .03+r*.05, 0), p_kimbap, 8 if (i < n/2) == (k == 2) else 9))
    prod.T = Matrix()

# ================================================================ BALCAO DA JANELA + banquetas
caixa(fix, 'wood', (1.33, .33, 1.02), (4.92, .42, .045), .008)
for x in (-.9, .5, 2.17, 3.6): caixa(fix, 'dmetal', (x, .22, .50), (.04, .16, 1.0)); caixa(fix, 'dmetal', (x, .33, .985), (.04, .36, .025))
STOOL = (-.35, .72, 1.80, 2.95)
for x in STOOL:
    torno(fix, 'steel', [(.19, 0), (.19, .008), (.05, .022), (.024, .04), (.024, .70), (.06, .715)], 28, (x, .86, 0)); torno(fix, 'cushion', [(.150, .715), (.168, .725), (.172, .750), (.160, .772), (.10, .780), (0, .781)], 28, (x, .86, 0))
    for i in range(20): a, b = 2*math.pi*i/20, 2*math.pi*(i+1)/20; cano(fix, 'steel', (x+.14*math.cos(a), .86+.14*math.sin(a), .26), (x+.14*math.cos(b), .86+.14*math.sin(b), .26), .007, 6)
    for a in (0, math.pi): cano(fix, 'steel', (x+.02*math.cos(a), .86, .26), (x+.14*math.cos(a), .86, .26), .006, 6)
caixa(fix, 'black', (.20, .20, 1.10), (.13, .10, .11), .010); caixa(fix, 'plastic', (.20, .20, 1.157), (.08, .04, .012), .003)
caixa(fix, 'dmetal', (-2.49, .72, .008), (1.7, .95, .016), .005)   # tapete da porta
torno(fix, 'black', [(.13, 0), (.15, .52), (.142, .52), (.125, .02), (0, .02)], 24, (-3.72, .42, 0))   # porta guarda-chuva
for i, m in enumerate(('navy', 'red', 'plastic', 'black')): a = i*1.6; cano(fix, m, (-3.72+.06*math.cos(a), .42+.06*math.sin(a), .03), (-3.72+.11*math.cos(a), .42+.11*math.sin(a), .82), .016, 8); cano(fix, 'black', (-3.72+.11*math.cos(a), .42+.11*math.sin(a), .82), (-3.72+.12*math.cos(a), .42+.12*math.sin(a), .92), .009, 8)

# ================================================================ RUA
plano(ext, 'paver', (-16, -2.8, 0), (32, 0, 0), (0, 2.8, 0), div=8); plano(ext, 'asphalt', (-16, -9, -.0), (32, 0, 0), (0, 6.1, 0), div=8); caixa(ext, 'concrete', (0, -2.86, .0), (32, .14, .03), .006); plano(ext, 'paver', (-16, -10.6, 0), (32, 0, 0), (0, 1.6, 0), div=6); caixa(ext, 'concrete', (0, -9.02, .0), (32, .14, .03), .006)
for i in range(9): plano(ext, 'plastic', (-14+i*3.4, -5.98, .003), (1.7, 0, 0), (0, .12, 0))
# fachada da loja
caixa(ext, 'navy', (0, -.10, 2.92), (8.5, .30, .74), .010); plano(ext, 'emitC', (-2.55, -.256, 2.60), (5.1, 0, 0), (0, 0, .64), rect(0, 0, 2048, 256)); caixa(ext, 'concrete', (0, .3, 5.4), (8.6, .5, 4.2), .01)
for s in (-1, 1): caixa(ext, 'concrete', (s*4.12, .2, 1.3), (.24, .5, 2.6), .008); plano(ext, 'fachC', (s*10.2-6, -.01, 0) if s > 0 else (-16.2, -.01, 0), (12, 0, 0), (0, 0, 7), rect(0, 1536, 1024, 512)) if False else None
for s in (-1, 1):
    x = 4.24 if s > 0 else -14.2; plano(ext, 'fachada', (x, -.02, 0), (10, 0, 0), (0, 0, 3.0)); plano(ext, 'fachC', (x, -.02, 3.0), (10, 0, 0), (0, 0, 5), rect(0 if s > 0 else 1024, 1536, 1024, 512))
# predios do outro lado
x = -16.; i = 0; NE = [0, 1, 2, 4, 5, 3, 6, 7]
for w, h in ((5.6, 4), (6.4, 5), (5.2, 3), (6.0, 5), (5.0, 4), (5.2, 5)):
    y = -10.6-(i % 3)*.25; alt = 3.2+h*2.6; t = i % 2; plano(ext, 'fachada', (x+w-.06, y, 0), (-(w-.12), 0, 0), (0, 0, 3.2))
    plano(ext, 'fachC', (x+w-.06, y, 3.2), (-(w-.12), 0, 0), (0, 0, h*2.6), rect(t*1024, 1536+(5-h)*102, 1024, h*102)); caixa(ext, 'fachada', (x+w/2, y-2.02, alt/2), (w-.12, 4, alt), .01)
    plano(ext, 'emitC', (x+w-.5, y+.13, 2.62), (-(w-1), 0, 0), (0, 0, .62), rect(i % 4*512, 768, 512, 128)); caixa(ext, 'dmetal', (x+w/2, y+.06, 2.93), (w-.94, .12, .70), .01)
    plano(ext, 'vitrine' if i % 3 == 0 else 'fachC', (x+w-.7, y+.01, .5), (-(w*.55), 0, 0), (0, 0, 1.9), rect(1024+260, 1536+18, 90, 60)) if i != 0 else None
    caixa(ext, 'dmetal', (x+.9, y+.03, 1.1), (1.0, .06, 2.2), .01)
    for k in range(2):
        n = NE[(i*2+k) % 8]; xs = x+.35+k*(w-.7); zs = 3.5+((i+k) % 3)*.7; hh = 2.6; ww = .81; caixa(ext, 'dmetal', (xs, y+.52, zs+hh/2), (.16, ww+.06, hh+.06), .01)
        a = rect(n*160, 256, 160, 512); plano(ext, 'emitC', (xs+.083, y+.52-ww/2, zs), (0, ww, 0), (0, 0, hh), a); plano(ext, 'emitC', (xs-.083, y+.52+ww/2, zs), (0, -ww, 0), (0, 0, hh), a)
        plano(ext, 'emitC', (xs+(1.2 if k == 0 else -1.2)+.32, y+.08, zs+.4), (-.64, 0, 0), (0, 0, 2.05), rect(NE[(i*2+k+3) % 8]*160, 256, 160, 512)) if (i+k) % 2 else None
    x += w; i += 1
for s in (-1, 1): plano(ext, 'fachC', (s*15.5, -.02 if s > 0 else -11, 0), (0, -11*s, 0), (0, 0, 9), rect(1024, 1536, 1024, 512)) if s > 0 else plano(ext, 'fachC', (-15.5, -11, 0), (0, 11, 0), (0, 0, 9), rect(0, 1536, 1024, 512))
# poste com fios, mesa com guarda-sol e cadeiras de plastico
cano(ext, 'concrete', (5.1, -2.4, 0), (5.1, -2.4, 7.4), .13, 14); caixa(ext, 'dmetal', (5.1, -2.4, 6.6), (1.5, .09, .09)); caixa(ext, 'steel', (5.1, -2.62, 5.6), (.36, .30, .6), .02)
for k in range(5):
    pts = [Vector((-15+j*3.35, -2.4+(k-2)*.02, 6.75+.12*(k % 3)-1.0*(1-((j-3)/3)**2)*.55 if j < 7 else 6.7+.12*(k % 3)-.3*(1-((j-7.5)/1.5)**2))) for j in range(10)]
    for a, b in zip(pts, pts[1:]): cano(ext, 'black', a, b, .012, 4)
cano(ext, 'dmetal', (5.1, -2.4, 5.0), (4.0, -3.4, 5.35), .035, 8); caixa(ext, 'dmetal', (3.95, -3.45, 5.33), (.5, .22, .08), .02); plano(ext, 'poste', (3.75, -3.37, 5.285), (.4, 0, 0), (0, -.16, 0), (0, 0, 1, 1))
MX, MY = 2.5, -1.45
torno(ext, 'plastic', [(0, .70), (.42, .70), (.43, .71), (.43, .725), (0, .73)], 32, (MX, MY, 0)); cano(ext, 'plastic', (MX, MY, 0), (MX, MY, .7), .035); torno(ext, 'concrete', [(.24, 0), (.24, .05), (.05, .09)], 20, (MX, MY, 0)); cano(ext, 'steel', (MX, MY, .7), (MX, MY, 2.25), .018)
torno(ext, 'navy', [(1.12, 1.90), (1.14, 1.98), (.55, 2.16), (.04, 2.27), (0, 2.28)], 8, (MX, MY, 0)); torno(ext, 'navy', [(.03, 2.24), (.55, 2.13), (1.12, 1.95), (1.12, 1.90)], 8, (MX, MY, 0))
for a in (2.6, 5.5):
    ext.T = Matrix.Translation((MX+.75*math.cos(a), MY+.75*math.sin(a)*.8, 0)) @ Matrix.Rotation(a-math.pi/2, 4, 'Z'); caixa(ext, 'red', (0, 0, .43), (.42, .42, .025), .010)
    for sx in (-1, 1):
        for sy in (-1, 1): cano(ext, 'red', (sx*.21, sy*.21, 0), (sx*.18, sy*.18, .43), .017, 8)
        cano(ext, 'red', (sx*.18, .19, .42), (sx*.19, .27, .86), .016, 8); cano(ext, 'red', (sx*.21, -.17, .64), (sx*.21, .23, .66), .017, 8); cano(ext, 'red', (sx*.21, -.17, .43), (sx*.21, -.17, .64), .015, 8)
    for z in (.56, .66, .76, .85): caixa(ext, 'red', (0, .215+(z-.42)*.17, z), (.36, .012, .06), .004)
    ext.T = Matrix()

# ================================================================ objetos, uv de lightmap, luz
obs = {g.nome: g.objeto() for g in (room, fix, prod, ext, vid, *portas)}
for n in ('fix', 'room', 'ext'):
    o = obs[n]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    md = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True; bpy.ops.object.modifier_apply(modifier='wn')
    l = o.data.uv_layers.new(name='LM'); o.data.uv_layers.active = l; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), margin_method='FRACTION', island_margin=.0022 if n != 'fix' else .0016, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
print('TRIS', {n: sum(len(p.vertices)-2 for p in o.data.polygons) for n, o in obs.items()}, flush=True)
obs['door_L'].location = (-2.93, .10, 0); obs['door_R'].location = (-2.03, .14, 0)
for n in ('glass', 'door_L', 'door_R'): obs[n].hide_render = True
w = bpy.data.worlds.new('w'); cena.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .14, .28, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
cena.render.engine = 'CYCLES'; c = cena.cycles; c.samples = SPP; c.max_bounces = 6; c.diffuse_bounces = 5; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.use_adaptive_sampling = False
bk = cena.render.bake; bk.use_pass_direct = bk.use_pass_indirect = True; bk.use_pass_color = False; bk.margin = 4; bk.margin_type = 'EXTEND'

def assar(n, tam):
    o = obs[n]; img = bpy.data.images.new('LM_'+n, tam, tam, float_buffer=True, is_data=True)
    for m in o.data.materials:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; t.name = 'BK'; m.node_tree.nodes.active = t; t.select = True
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE')
    for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['BK'])
    a = np.empty(tam*tam*4, 'f'); img.pixels.foreach_get(a); return a.reshape(tam, tam, 4)[::-1, :, :3], img
def limpar(img, tam):   # reducao de ruido OIDN pelo compositor
    s = bpy.data.scenes.new('dn'); s.use_nodes = True; nt = s.node_tree; nt.nodes.clear(); s.render.resolution_x = s.render.resolution_y = tam; s.render.resolution_percentage = 100
    a = nt.nodes.new('CompositorNodeImage'); a.image = img; d = nt.nodes.new('CompositorNodeDenoise'); d.prefilter = 'NONE'; o = nt.nodes.new('CompositorNodeComposite'); nt.links.new(a.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
    cd = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cd); s.camera = cd; s.render.engine = 'BLENDER_WORKBENCH'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'
    s.render.filepath = f'/tmp/dn_{os.getpid()}.exr'; bpy.ops.render.render(write_still=True, scene='dn'); im = bpy.data.images.load(s.render.filepath); im.colorspace_settings.name = 'Non-Color'
    b = np.empty(tam*tam*4, 'f'); im.pixels.foreach_get(b); bpy.data.scenes.remove(s); os.remove(f'/tmp/dn_{os.getpid()}.exr'); return b.reshape(tam, tam, 4)[::-1, :, :3]
ALC = {'room': 6., 'fix': 6., 'ext': 6.}   # alcance HDR: jogo multiplica por este valor (guardado como raiz quadrada)
from PIL import Image
import time
for n in ('room', 'fix', 'ext'):
    t0 = time.time(); tam = TAM; a, img = assar(n, tam)
    try: b = limpar(img, tam); assert np.isfinite(b).all() and b.mean() > a.mean()*.5
    except Exception as e: print('SEM DENOISE', e); b = a
    v = np.sqrt(np.clip(b/ALC[n], 0, 1))*255+np.random.default_rng(1).uniform(-.5, .5, b.shape); Image.fromarray(np.clip(v+.5, 0, 255).astype('u1')).save(f'{SAIDA}/lm_{n}.webp', quality=93, method=5)
    print('LM', n, 'media', b.mean(), 'p99', np.percentile(b, 99), f'{time.time()-t0:.0f}s', flush=True)
# produtos: luz por vertice
o = obs['prod']; ca = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca; bk.target = 'VERTEX_COLORS'; c.samples = max(64, SPP*2)
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; t0 = time.time(); bpy.ops.object.bake(type='DIFFUSE')
a = np.empty(len(ca.data)*4, 'f'); ca.data.foreach_get('color', a); a = a.reshape(-1, 4); print('VC media', a[:, :3].mean(), 'p99', np.percentile(a[:, :3], 99), f'{time.time()-t0:.0f}s', len(a)); a[:, :3] = np.clip(a[:, :3]/6, 0, 1); a[:, 3] = 1; ca.data.foreach_set('color', a.ravel())
for ob in obs.values():
    ob.hide_render = False
    for m in ob.data.materials:
        nt = m.node_tree
        for nd in [x for x in nt.nodes if x.type == 'TEX_IMAGE']: nt.nodes.remove(nd)
        m.use_backface_culling = True
obs['door_L'].location = obs['door_R'].location = (0, 0, 0)
bpy.ops.export_scene.gltf(filepath=f'{SAIDA}/loja.glb', export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False, export_texcoords=True, export_normals=True)
print('OK', os.path.getsize(f'{SAIDA}/loja.glb'))
