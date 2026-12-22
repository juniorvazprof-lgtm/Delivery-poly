# Faísca v2: parte do arquivo entregue (Faisca-v1.blend), refaz as peças que fugiam da prancha 01 e exporta para o jogo.
# blender -b -Y blender/faisca/Faisca-v1.blend -P blender/faisca_v2.py -- [pasta dos renders]
import bpy, bmesh, json, math, os, sys
from mathutils import Vector as V, Matrix as M
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
sin, cos, pi = math.sin, math.cos, math.pi
arm = bpy.data.objects['Faisca']; O = bpy.data.objects
CORES = {m.name: m.name for m in bpy.data.materials}

def apaga(*pref):
    for o in list(O):
        if o.type == 'MESH' and any(o.name == p or o.name.startswith(p + '.') for p in pref): O.remove(o)
def novo(nome, osso, verts, faces, mats, idx=None):
    me = bpy.data.meshes.new(nome); me.from_pydata([V(v) for v in verts], [], faces)
    for m in ([mats] if isinstance(mats, str) else mats): me.materials.append(bpy.data.materials[m])
    if idx: me.polygons.foreach_set('material_index', idx)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.update()
    o = O.new(nome, me); bpy.data.collections['Faisca'].objects.link(o)
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = osso
    b = arm.data.bones[osso]; o.matrix_parent_inverse = (arm.matrix_world @ b.matrix_local @ M.Translation((0, b.length, 0))).inverted(); o.matrix_basis = M()
    return o
def casco(nome, osso, pts, mat):  # peça entalhada: fecho convexo de poucos pontos
    bm = bmesh.new(); [bm.verts.new(p) for p in pts]; r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[g for g in set(r['geom_interior'] + r['geom_unused']) if isinstance(g, bmesh.types.BMVert)], context='VERTS')
    bm.verts.index_update(); vs = [v.co[:] for v in bm.verts]; fs = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); return novo(nome, osso, vs, fs, mat)
def anel(n, rx, ry, z, giro=0, x=0, y=0): return [(x + sin(giro + k * 2 * pi / n) * rx, y - cos(giro + k * 2 * pi / n) * ry, z) for k in range(n)]
def torno(nome, osso, aneis, mat, f=lambda p: p):  # anéis de mesmo tamanho; giro alternado produz facetas triangulares
    n = len(aneis[0]); vs = [f(p) for a in aneis for p in a]; fs = [list(range(n)), list(range((len(aneis) - 1) * n, len(aneis) * n))]
    for i in range(len(aneis) - 1):
        for k in range(n):
            a, b, c, d = i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k; fs += [[a, b, c], [a, c, d]] if (i + k) % 2 else [[a, b, d], [b, c, d]]
    return novo(nome, osso, vs, fs, mat)
def par(f):
    for s, l in ((-1, 'R'), (1, 'L')): f(s, l)

TILT = math.radians(17)  # o gorro sobe na testa e desce na nuca
def inc(p): y, z = p[1], p[2] - 3.25; return (p[0], y * cos(TILT) + z * sin(TILT) * .6, 3.25 - y * sin(TILT) + z * cos(TILT))

# ---------- gorro, correia e óculos
apaga('Gorro', 'Barra do gorro', 'Dobra', 'Ponta', 'Pompom', 'Correia', 'Aro', 'Lente', 'Ponte')
n = 10; g = pi / n
torno('Correia', 'Cabeca', [anel(n, .70, .69, 3.0), anel(n, .725, .71, 3.03), anel(n, .725, .71, 3.18), anel(n, .70, .69, 3.2)], 'dark', inc)
torno('Barra do gorro', 'Cabeca', [anel(n, .73, .71, 3.17), anel(n, .79, .77, 3.23, g), anel(n, .785, .765, 3.42, g), anel(n, .69, .68, 3.52)], 'snow', inc)
torno('Gorro', 'Cabeca', [anel(n, .69, .68, 3.5), anel(n, .70, .68, 3.64, g), anel(n, .57, .55, 3.86, 0, .03), anel(n, .27, .26, 4.09, g, .1), anel(n, .03, .03, 4.17, 0, .14)], 'red', inc)
def corte(c, eixo, r, n=6, giro=0):
    q = V(eixo).normalized().to_track_quat('Z', 'Y'); return [tuple(V(c) + q @ V((cos(giro + k * 2 * pi / n) * r, sin(giro + k * 2 * pi / n) * r, 0))) for k in range(n)]
casco('Dobra', 'Cabeca', corte((.14, .03, 3.88), (1, 0, .05), .33) + corte((.5, .06, 3.9), (1, 0, -.4), .26, 6, .5) + corte((.74, .08, 3.72), (.6, 0, -1), .19), 'red')
casco('Ponta', 'Cabeca', corte((.70, .08, 3.76), (.6, 0, -1), .19) + corte((.86, .1, 3.42), (.25, 0, -1), .08, 5), 'red')
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.205); bm.verts.index_update(); novo('Pompom', 'Cabeca', [(v.co.x + .89, v.co.y + .1, v.co.z + 3.31) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], 'snow'); bm.free()
def oculos(s, l):
    c = V((s * .305, -.80, 3.39)); q = (M.Rotation(s * .30, 3, 'Z') @ M.Rotation(-.24, 3, 'X'))
    def an(r, y, n=8): return [tuple(c + q @ V((cos(pi / 8 + k * 2 * pi / n) * r, y, sin(pi / 8 + k * 2 * pi / n) * r))) for k in range(n)]
    A = [an(.235, .13), an(.255, .02), an(.235, -.08), an(.165, -.1), an(.155, -.03)]; vs = sum(A, []); fs = [list(range(8))]
    for i in range(4):
        for k in range(8): fs.append([i * 8 + k, i * 8 + (k + 1) % 8, (i + 1) * 8 + (k + 1) % 8, (i + 1) * 8 + k])
    novo('Aro' if s < 0 else 'Aro.001', 'Cabeca', vs, fs, 'gold')
    casco('Lente' if s < 0 else 'Lente.001', 'Cabeca', an(.163, -.035) + an(.09, -.07) + an(.16, 0), 'aqua')
par(oculos); casco('Ponte', 'Cabeca', [(x, y, z) for x in (-.1, .1) for y in (-.84, -.74) for z in (3.35, 3.43)], 'brass')

# ---------- cabelo: poucas mechas grandes e pontudas
apaga('Cabelo • nuca', 'Costeleta', 'Franja lateral', 'Mecha lateral', 'Mecha posterior', 'Nuca', 'Topete')
novo_c = torno('Cabelo • nuca', 'Cabeca', [anel(8, .34, .26, 2.16, pi / 8, 0, .26), anel(8, .5, .42, 2.36, 0, 0, .18), anel(8, .6, .5, 2.56, 0, 0, .14), anel(8, .69, .6, 2.85, pi / 8, 0, .07), anel(8, .69, .64, 3.2, 0, 0, .02), anel(8, .3, .3, 3.4)], 'hair')
# abre o rosto: a nuca não passa da frente das orelhas
for v in novo_c.data.vertices: v.co.y = max(v.co.y, -.12) if v.co.z < 3.1 else v.co.y
casco('Topete', 'Cabeca', [(-.36, -.6, 3.24), (.34, -.6, 3.3), (0, -.5, 3.42), (-.04, -.66, 2.83), (-.1, -.83, 3.12), (.2, -.76, 3.16), (-.3, -.68, 3.08)], 'hair')
casco('Franja lateral', 'Cabeca', [(-.2, -.62, 3.32), (-.66, -.2, 3.3), (-.98, -.38, 3.1), (-.5, -.72, 3.1), (-.6, -.42, 2.92), (-.4, -.66, 2.98)], 'hair')
casco('Franja lateral.001', 'Cabeca', [(.18, -.62, 3.32), (.68, -.2, 3.26), (.92, -.36, 2.98), (.5, -.73, 3.1), (.62, -.4, 2.9), (.36, -.68, 2.98)], 'hair')
casco('Costeleta', 'Cabeca', [(-.36, -.6, 3.1), (-.7, -.1, 3.1), (-.42, -.63, 2.72), (-.6, -.5, 2.95), (-.53, -.42, 2.5), (-.64, -.12, 2.62), (-.68, -.3, 2.86)], 'hair')
casco('Costeleta.001', 'Cabeca', [(.4, -.6, 3.1), (.7, -.1, 3.1), (.48, -.6, 2.78), (.61, -.5, 2.95), (.55, -.4, 2.46), (.64, -.12, 2.62), (.68, -.3, 2.86)], 'hair')
def mecha(nome, raiz, ponta, larg, alt, dorso):  # raiz em losango, dorso saliente, ponta viva
    r, p, d = V(raiz), V(ponta), V(dorso); e = (p - r).normalized(); l = e.cross(d).normalized(); m = r.lerp(p, .42) + d * alt
    casco(nome, 'Cabeca', [r + l * larg, r - l * larg, r + d * alt * .8, r - d * alt, m + l * larg * .85, m - l * larg * .85, r.lerp(p, .4) - d * alt * .5, p], 'hair')
k = 0
for s in (-1, 1):
    for r, p, w, a, d in (((.5, .12, 3.08), (.99, .3, 3.02), .2, .12, (.2, .1, 1)), ((.5, .25, 2.8), (.93, .5, 2.68), .2, .13, (.6, .5, .6)), ((.42, .25, 2.62), (.68, .42, 2.24), .18, .12, (.8, .6, .1))):
        mecha('Mecha lateral' + ('.%03d' % k if k else ''), (s * r[0],) + r[1:], (s * p[0],) + p[1:], w, a, (s * d[0],) + d[1:]); k += 1
for i, (x, xp, zp, yp) in enumerate(((-.42, -.52, 2.3, .56), (-.22, -.28, 2.12, .6), (0, 0, 2.02, .62), (.22, .28, 2.12, .6), (.42, .52, 2.3, .56))):
    mecha('Mecha posterior' + ('.%03d' % i if i else ''), (x, .5, 2.86), (xp, yp, zp), .23, .14, (x * .5, 1, .25))
for i, (x, xp) in enumerate(((-.3, -.36), (.3, .36))): mecha('Mecha coroa' + ('.001' if i else ''), (x, .52, 3.02), (xp, .92, 2.74), .24, .13, (0, .6, 1))

# ---------- rosto
apaga('Olho', 'Brilho', 'Sobrancelha', 'Sorriso', 'Sarda', 'Nariz', 'Orelha', 'Interior')
YF = -.545
def disco(cx, cz, rx, rz, y0, y1, n=10): return [(cx + cos(a) * rx * f, y, cz + sin(a) * rz * f) for y, f in ((y0, 1), (y1, .82)) for a in [k * 2 * pi / n for k in range(n)]]
def fita(nome, pts, esp, mat, y=YF):  # traço curvo e plano sobre o rosto
    vs, fs, m = [], [], len(pts)
    for i, (x, z) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(m - 1, i + 1)]; d = V((b[0] - a[0], 0, b[1] - a[1])).normalized(); q = V((-d.z, 0, d.x)); e = esp * (.55 if i in (0, m - 1) else 1)
        yy = y + x * x * .22; vs += [(x + q.x * e, yy, z + q.z * e), (x - q.x * e, yy, z - q.z * e), (x + q.x * e * .7, yy - .02, z + q.z * e * .7), (x - q.x * e * .7, yy - .02, z - q.z * e * .7)]
    for i in range(m - 1):
        a, b = i * 4, i * 4 + 4; fs += [[a + 2, a + 3, b + 3, b + 2], [a, a + 2, b + 2, b], [a + 3, a + 1, b + 1, b + 3]]
    return novo(nome, 'Cabeca', vs, fs, mat)
def rosto(s, l):
    i = '' if s < 0 else '.001'
    casco('Olho' + i, 'Cabeca', disco(s * .222, 2.625, .07, .15, YF + .03, YF - .022), 'eye')
    casco('Brilho' + i, 'Cabeca', disco(s * .222 - .018, 2.695, .02, .032, YF - .018, YF - .03, 6), 'white')
    # sobrancelha quase reta: curiosa, não brava
    casco('Sobrancelha' + i, 'Cabeca', [(s * x, y, z) for y in (YF + .03, YF - .035) for x, z in ((.11, 2.862), (.12, 2.905), (.24, 2.955), (.345, 2.905), (.24, 2.90))], 'hair')
    fita('Olho feliz' + i, [(s * .222 + x, 2.6 + z) for x, z in ((-.1, -.03), (-.06, .055), (0, .09), (.06, .055), (.1, -.03))], .024, 'eye')
    for k, (x, z) in enumerate(((.33, 2.452), (.40, 2.482))): casco('Sarda' + ('.%03d' % (k + (0 if s < 0 else 2)) if k or s > 0 else ''), 'Cabeca', disco(s * x, z, .02, .02, YF + .06 + (x - .3) * .3, YF + .015 + (x - .3) * .3, 6), 'rose')
    base = [(s * .5, -.2, 2.36), (s * .5, .1, 2.42), (s * .52, -.2, 2.66), (s * .52, .1, 2.7)]; ponta = (s * 1.0, .3, 2.88)
    casco('Orelha' + i, 'Cabeca', base + [(s * .72, -.17, 2.42), (s * .7, .22, 2.5), (s * .74, -.1, 2.78), (s * .62, .26, 2.66), ponta], 'skin')
    casco('Interior' + i, 'Cabeca', [(s * .6, -.2, 2.46), (s * .72, -.19, 2.5), (s * .7, -.155, 2.7), (s * .92, .09, 2.81), (s * .64, -.1, 2.6)], 'ear')
par(rosto)
casco('Nariz', 'Cabeca', [(-.055, YF + .03, 2.5), (.055, YF + .03, 2.5), (0, YF + .03, 2.56), (0, YF - .085, 2.505), (0, YF + .03, 2.45)], 'ear')
fita('Sorriso', [(-.15, 2.40), (-.1, 2.352), (-.04, 2.33), (.04, 2.33), (.1, 2.352), (.15, 2.405)], .015, 'eye')
casco('Boca aberta', 'Cabeca', [(x, y + x * x * .22, z) for y in (YF + .03, YF - .02) for x, z in ((-.13, 2.42), (.13, 2.42), (.1, 2.33), (.04, 2.285), (-.04, 2.285), (-.1, 2.33))], 'eye')
casco('Dentes', 'Cabeca', [(x, y + x * x * .22, z) for y in (YF - .01, YF - .032) for x, z in ((-.1, 2.412), (.1, 2.412), (.085, 2.38), (-.085, 2.38))], 'white')
casco('Boca redonda', 'Cabeca', disco(0, 2.35, .055, .065, YF + .03, YF - .022, 8), 'eye')

# ---------- túnica aberta, gola em pontas, alça contínua
apaga('Tunica', 'Gola', 'Alça', 'Cinto')
tr = [(1.38, .37, .30), (1.62, .36, .29), (1.86, .37, .285), (2.02, .25, .21)]
torno('Tunica', 'Tronco', [anel(10, a, b, z, pi / 10) for z, a, b in tr], 'teal')
vs, fs, N = [], [], 11
for i in range(N):  # saia: fenda na frente, barra em bicos
    for z, rx, ry, ab in ((1.42, .35, .29, .06), (1.26, .43, .355, .2), (1.05 + (.045 if i % 2 else 0), .62, .50, .36)):
        a = ab + (2 * pi - 2 * ab) * i / (N - 1); vs += [(sin(a) * rx, -cos(a) * ry, z), (sin(a) * (rx - .05), -cos(a) * (ry - .05), z + .01)]
for i in range(N - 1):
    a, b = i * 6, i * 6 + 6
    for j in (0, 2): fs += [[a + j, b + j, b + j + 2, a + j + 2], [a + j + 1, a + j + 3, b + j + 3, b + j + 1]]
    fs.append([a + 4, b + 4, b + 5, a + 5])
for a in (0, (N - 1) * 6): fs += [[a, a + 1, a + 3, a + 2], [a + 2, a + 3, a + 5, a + 4]]
novo('Saia', 'Tronco', vs, fs, 'teal')
torno('Cinto', 'Tronco', [anel(10, .40, .335, 1.33, pi / 10), anel(10, .43, .36, 1.345, pi / 10), anel(10, .43, .36, 1.465, pi / 10), anel(10, .40, .335, 1.48, pi / 10)], 'leather')
P = 8
for k in range(P):
    a0, a1 = .16 + (2 * pi - .32) * k / P, .16 + (2 * pi - .32) * (k + 1) / P; am = (a0 + a1) / 2; q = lambda a, r, z: (sin(a) * r, -cos(a) * r * .84, z)
    casco('Gola' + ('.%03d' % k if k else ''), 'Tronco', [q(a0, .2, 2.2), q(a1, .2, 2.2), q(a0, .3, 2.2), q(a1, .3, 2.2), q(a0, .45, 2.03), q(a1, .45, 2.03), q(am, .56, 1.89), q(am, .47, 2.09), q(a0, .3, 2.02), q(a1, .3, 2.02), q(am, .4, 1.92)], 'snow')
def faixa(u):  # volta completa: ombro esquerdo, quadril direito, costas
    t = u * 2 * pi; w = (1 - cos(t)) / 2; x = .30 - .66 * w; z = 2.03 - .53 * w; f = -1 if t < pi else 1
    r = .385 if z < 1.95 else .385 - (z - 1.95) * .9; y = f * math.sqrt(max(0, 1 - (x / max(r, abs(x) + .001)) ** 2)) * (r * .80 + .005); return V((x, y, z))
vs, fs, K = [], [], 20
for i in range(K):
    c = faixa(i / K); d = (faixa((i + 1) / K) - faixa((i - 1) / K)).normalized(); fora = V((c.x * .8, c.y, 0)).normalized(); l = d.cross(fora).normalized()
    for a, b in ((-1, .0), (1, .0), (1, .045), (-1, .045)): vs.append(c + l * a * .055 + fora * b)
for i in range(K):
    a, b = i * 4, (i + 1) % K * 4; fs += [[a + j, a + (j + 1) % 4, b + (j + 1) % 4, b + j] for j in range(4)]
novo('Alça', 'Tronco', vs, fs, 'leather')
for nome, sq, dx, dz in (('red', 'Soquete', -.045, .06), ('gold', 'Soquete.001', -.005, .035), ('blue', 'Soquete.002', .0, .01)):
    for o in (O['Lâmpada ' + nome], O[sq]): o.matrix_world = M.Translation((dx, -.02, dz)) @ o.matrix_world
for o in (O['Fivela'], O['Couro']): o.matrix_world = M.Translation((0, -.035, .02)) @ o.matrix_world

# ---------- mãos e botas mais largas; menos triângulos nas juntas
def simp(nome, r):
    o = O[nome]; m = o.modifiers.new('Menos', 'DECIMATE'); m.ratio = r
for b in ('Cotovelo', 'Joelho'):
    for i in ('', '.001'): simp(b + i, .5)
def cresce(nome, e, osso):
    o = O[nome]; c = arm.data.bones[osso].head_local; o.matrix_world = M.Translation(c) @ M.Diagonal((e, e, e, 1)) @ M.Translation(-c) @ o.matrix_world
for i, l in (('', 'R'), ('.001', 'L')): cresce('Luva' + i, 1.12, 'Mao.' + l); cresce('Polegar' + i, 1.12, 'Mao.' + l); cresce('Punho' + i, 1.08, 'Pulso.' + l)
apaga('Bota', 'Sola')
def bota(s, l):
    i, c = '' if s < 0 else '.001', s * .335
    def e(x, y, z): return (c + x + s * .03 * max(0, -y), y, z)
    up = [e(x, y, z) for x, y, z in [(a * .2, b * .21, .5) for a in (-1, 1) for b in (-1, 1)] + [(a * .24, -.2, .35) for a in (-1, 1)] + [(a * .17, -.47, .27) for a in (-1, 1)] + [(a * .28, -.42, .2) for a in (-1, 1)] + [(a * .2, -.6, .17) for a in (-1, 1)] + [(a * .29, -.4, .05) for a in (-1, 1)] + [(a * .19, -.63, .05) for a in (-1, 1)] + [(a * .28, .2, .05) for a in (-1, 1)] + [(a * .2, .31, .05) for a in (-1, 1)] + [(a * .19, .28, .3) for a in (-1, 1)] + [(a * .26, .16, .26) for a in (-1, 1)]]
    casco('Bota' + i, 'Pe.' + l, up, 'leather')
    casco('Sola' + i, 'Pe.' + l, [e(x, y, z) for z in (0, .06) for x, y in [(a * w, b) for a in (-1, 1) for w, b in ((.3, -.4), (.2, -.645), (.29, .2), (.21, .325))]], 'sole')
par(bota)

# ---------- bengala: listras em espiral de verdade
apaga('Bengala'); R, S, passo, L, RG = .088, 8, .36, 1.98, .225; TOT = L + pi * RG * 1.06
def eixo(u):
    x0, y0, z0 = -.951, -.155, .16
    if u <= L: return V((x0, y0, z0 + u)), V((0, 0, 1))
    a = (u - L) / RG; return V((x0 - RG + cos(a) * RG, y0, z0 + L + sin(a) * RG)), V((-sin(a), 0, cos(a)))
def pt(u, j):
    c, d = eixo(u); lado = V((0, 1, 0)); o = d.cross(lado); a = j / S * 2 * pi; return c + (o * cos(a) + lado * sin(a)) * R
vs, fs, ix, sub = [], [], [], 2; lin = int(TOT / (passo / 2 / sub)) + 2 * sub + 2
for i in range(-2 * sub, lin):
    for j in range(S + 1): vs.append(pt(min(TOT, max(0, i * passo / 2 / sub + j / S * passo)), j))
for i in range(lin + 2 * sub - 1):
    for j in range(S):
        q = [i * (S + 1) + j, i * (S + 1) + j + 1, (i + 1) * (S + 1) + j + 1, (i + 1) * (S + 1) + j]
        u = []; [u.append(k) for k in q if not any((vs[k] - vs[h]).length < 1e-6 for h in u)]
        if len(u) > 2: fs.append(u); ix.append((i // sub) % 2)
for u in (0, TOT): b = len(vs); vs += [pt(u, j) for j in range(S)]; fs.append(list(range(b, b + S))); ix.append(1 if u else 0)
ben = novo('Bengala', 'Bengala', vs, fs, ['red', 'snow'], ix)

# acabamento fosco; brilho só em aro, lente e lâmpada
for m in bpy.data.materials:
    if m.use_nodes and (b := m.node_tree.nodes.get('Principled BSDF')): b.inputs['Roughness'].default_value = .3 if m.name in ('gold', 'aqua', 'blue', 'brass') else .85
for o in O:
    if o.type == 'MESH': [setattr(p, 'use_smooth', False) for p in o.data.polygons]
ESCOND = [o for o in O if o.name.split('.')[0] in ('Olho feliz', 'Boca aberta', 'Dentes', 'Boca redonda')]
for o in ESCOND: o.hide_render = o.hide_viewport = True

# ---------- exporta para o jogo
bpy.context.view_layer.update(); E = .467; dg = bpy.context.evaluated_depsgraph_get()
def lin(h): v = int(h, 16) / 255; return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
HEX = json.load(open(os.path.join(AQUI, 'faisca/paleta.json')))
JUNTAS = {b.name: b.head_local.copy() for b in arm.data.bones}
DEST = {'Raiz': 'corpo', 'Tronco': 'corpo', 'Cabeca': 'cabeca', 'Coxa.R': 'perna_d', 'Coxa.L': 'perna_e', 'Perna.R': 'canela_d', 'Pe.R': 'canela_d', 'Perna.L': 'canela_e', 'Pe.L': 'canela_e', 'Braco.R': 'braco_d', 'Braco.L': 'braco_e', 'Pulso.R': 'ante_d', 'Mao.R': 'ante_d', 'Pulso.L': 'ante_e', 'Mao.L': 'ante_e', 'Bengala': 'bengala'}
PIVO = {'corpo': V((0, 0, 1.36)), 'cabeca': JUNTAS['Cabeca'], 'perna_d': JUNTAS['Coxa.R'], 'perna_e': JUNTAS['Coxa.L'], 'canela_d': JUNTAS['Perna.R'], 'canela_e': JUNTAS['Perna.L'], 'braco_d': JUNTAS['Braco.R'], 'braco_e': JUNTAS['Braco.L'], 'ante_d': JUNTAS['Pulso.R'], 'ante_e': JUNTAS['Pulso.L'], 'bengala': V((-.951, -.155, 1.2)), 'ponta': V((.62, .08, 3.86)),
        'olho_d': V((-.222, YF, 2.625)), 'olho_e': V((.222, YF, 2.625)), 'brilho_d': V((-.222, YF, 2.625)), 'brilho_e': V((.222, YF, 2.625)), 'sobr_d': V((-.23, YF, 2.9)), 'sobr_e': V((.23, YF, 2.9)), 'sorriso': V((0, YF, 2.35)), 'aberta': V((0, YF, 2.35)), 'redonda': V((0, YF, 2.35)), 'feliz': V((0, YF, 2.6)), 'luz_r': V((0, 0, 1.36)), 'luz_g': V((0, 0, 1.36)), 'luz_b': V((0, 0, 1.36))}
SEP = {'Olho': 'olho', 'Brilho': 'brilho', 'Sobrancelha': 'sobr'}
FIXO = {'Ponta': 'ponta', 'Pompom': 'ponta', 'Sorriso': 'sorriso', 'Boca aberta': 'aberta', 'Dentes': 'aberta', 'Boca redonda': 'redonda', 'Olho feliz': 'feliz', 'Lâmpada red': 'luz_r', 'Lâmpada gold': 'luz_g', 'Lâmpada blue': 'luz_b'}
# braços: do A do Blender para "pendurado", que é o zero das animações do jogo
RETO = {}
for l in 'RL': a, b = JUNTAS['Braco.' + l], JUNTAS['Mao.' + l]; RETO[l] = M.Translation(a) @ (b - a).rotation_difference(V((0, 0, -1))).to_matrix().to_4x4() @ M.Translation(-a)
for l, d in (('R', 'ante_d'), ('L', 'ante_e')): PIVO[d] = RETO[l] @ PIVO[d]
partes, tris = {}, 0
for o in ESCOND: o.hide_viewport = False
dg.update()
for o in sorted((o for o in O if o.type == 'MESH' and o.parent == arm), key=lambda o: o.name):
    b, osso = o.name.split('.')[0], o.parent_bone; d = FIXO.get(b) or (SEP[b] + ('_e' if '.' in o.name else '_d') if b in SEP else DEST[osso]); p = PIVO[d]
    mw = o.matrix_world
    if osso.split('.')[0] in ('Braco', 'Pulso', 'Mao'): mw = RETO[osso[-1]] @ mw
    ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); q = partes.setdefault(d, {})
    neg = mw.determinant() < 0
    for t in me.loop_triangles:
        nm = me.materials[t.material_index].name; tipo = 2 if nm in ('gold', 'aqua', 'brass') or d.startswith('luz') else 0; r = q.setdefault(tipo, {'p': [], 'c': []}); h = HEX[nm]; tris += o not in ESCOND
        for v in (reversed(t.vertices) if neg else t.vertices): w = (mw @ me.vertices[v].co - p) * E; r['p'] += [round(w.x, 5), round(w.z, 5), round(-w.y, 5)]; r['c'] += [lin(h[1:3]), lin(h[3:5]), lin(h[5:7])]
    ev.to_mesh_clear()
for o in ESCOND: o.hide_viewport = True
json.dump({'partes': [{'n': n, 't': [round(PIVO[n].x * E, 4), round(PIVO[n].z * E, 4), round(-PIVO[n].y * E, 4)], 'm': [{'b': b, **r} for b, r in q.items()]} for n, q in partes.items()]}, open(os.path.join(RAIZ, 'modelos/faisca.json'), 'w'))
print('TRIANGULOS', tris, 'OBJETOS', sum(o.type == 'MESH' and o.parent == arm for o in O))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(AQUI, 'faisca/Faisca-v2.blend'), compress=True)

# ---------- renders: frente, perfil e costas com o mesmo enquadramento
if '--' in sys.argv:
    pasta = sys.argv[sys.argv.index('--') + 1]; sc = bpy.context.scene; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 560, 760, 100
    cam = sc.camera; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4.75
    sc.render.image_settings.file_format = 'JPEG'
    for nm, a in (('frente', 0), ('perfil', -pi / 2), ('costas', pi), ('tres', -.6)):
        cam.location = V((sin(a) * 13, -cos(a) * 13, 2.15)); cam.rotation_euler = (pi / 2, 0, a); 
        for o in O:
            if o.type == 'LIGHT': o.location = M.Rotation(a, 3, 'Z') @ V({'Area': (-4, -6, 7), 'Area.001': (4, -3, 5), 'Area.002': (2, 3, 6)}[o.name])
        sc.render.filepath = os.path.join(pasta, 'v2_' + nm + '.jpg'); bpy.ops.render.render(write_still=True)
