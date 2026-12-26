"""Terraco de um 옥탑방 ao anoitecer: modelagem, cidade, luz global (Cycles) gravada e exportacao.
   uso: python blender/terraco.py <pasta de arte/terraco.mjs> <cache de arte/terraco_fotos.py> [amostras] [lightmap] [foto|jogo]
   Eixos: X = largura, Y = fundo (a cidade fica em Y<0), Z = altura; piso do terraco em Z=0. Metros."""
import bpy, math, random, sys, os, time
import numpy as np
from mathutils import Vector, Matrix, noise
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import base, vizinhos
from base import Grupo, caixa, plano, cano, limpar
def torno(g, m, p, seg, c=(0, 0, 0), r=None, **k):   # amostra de cor: uv unico, para nao vazar para a cor vizinha
    n = len(g.uv); base.torno(g, m, p, seg, c, r, **k)
    if r and r[2]-r[0] < .02: q = ((r[0]+r[2])/2, (r[1]+r[3])/2); g.uv[n:] = [[q]*len(u) for u in g.uv[n:]]
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAIDA = f'{RAIZ}/jogo/assets'
ARTE, CACHE = sys.argv[1], sys.argv[2]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 32; TAM = int(sys.argv[4]) if len(sys.argv) > 4 else 2048; MODO = sys.argv[5] if len(sys.argv) > 5 else 'jogo'
R = random.Random(8); bpy.ops.wm.read_factory_settings(use_empty=True); cena = bpy.context.scene; pi = math.pi; rad = math.radians
GIRO = rad(-78)-(.5-.6045)*2*pi   # leva o sol poente do ceu para a frente do terraco, um pouco a direita
CEU = .42                         # intensidade do ceu (igual em jogo/js/terraco.js)

# ---------------------------------------------------------------- materiais
FOTO = dict(piso=2.6, tijolo=1.0, reboco=1.6, cimento=2.4, tabua=1.5); FOTO |= {'v'+n: FOTO[n] for n in ('piso', 'tijolo', 'reboco', 'cimento')}   # v = vizinhos
EMIT = dict(lamp=((1, .60, .27), 1050), arand=((1, .72, .42), 60), cruz=((1, .06, .05), 6), torre=((.75, .9, 1), 5), poste=((1, .72, .42), 40), brasa=((1, .25, .05), 6))
IMG = {n: bpy.data.images.load(f'{ARTE}/{n}.png') for n in ('atlasT', 'cidade', 'cidade_l', 'viz', 'viz_l')}
def mat(nome):
    m = bpy.data.materials.get(nome)
    if m: return m
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .8; b.inputs['Specular IOR Level'].default_value = .2
    def tex(im, esc=None):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im
        if esc: u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'UVMap'; k = nt.nodes.new('ShaderNodeVectorMath'); k.operation = 'SCALE'; k.inputs[3].default_value = 1/esc; nt.links.new(u.outputs[0], k.inputs[0]); nt.links.new(k.outputs[0], t.inputs[0])
        return t
    if nome in FOTO: nt.links.new(tex(bpy.data.images.load(f'{SAIDA}/te_{nome[nome[0] == "v":]}.webp', check_existing=True), FOTO[nome]).outputs[0], b.inputs['Base Color'])
    elif nome in EMIT: c, f = EMIT[nome]; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = f
    elif nome in ('cidade', 'viz'): nt.links.new(tex(IMG[nome]).outputs[0], b.inputs['Base Color']); nt.links.new(tex(IMG[nome+'_l']).outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.0
    elif nome == 'chaoC': b.inputs['Base Color'].default_value = (.055, .055, .06, 1)
    elif nome == 'mata': b.inputs['Base Color'].default_value = (.035, .055, .035, 1)
    elif nome == 'lexan': b.inputs['Base Color'].default_value = (.25, .55, .42, 1); b.inputs['Alpha'].default_value = .55
    else:   # corF, corB, corM, corC, pano, folha: atlas iluminado; emT: atlas aceso
        t = tex(IMG['atlasT']); nt.links.new(t.outputs[0], b.inputs['Base Color'])
        if nome == 'emT': nt.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 3.2
        if nome == 'folha': b.inputs['Transmission Weight'].default_value = 0
    return m
base.mat = mat
def rect(x, y, w, h, T=2048): e = 1.5; return ((x+e)/T, 1-(y+h-e)/T, (x+w-e)/T, 1-(y+e)/T)
CORES = 'branco preto cinza azul amarelo telha onggi verde terra areia couro creme cafe latao gelo vermelho pele jeans claro musgo galv laranja menta marfim verdeE vinho ardosia rosa marinho palha oliva piche'.split()
def cor(n): return rect(CORES.index(n)*64+20, 1984+20, 24, 24)
def fino(f):   # peca pequena ou fina: luz por vertice (o lightmap borraria)
    def h(g, *a, **k):
        if g is not obj or (f is cx0 and max(a[2]) > .24): return f(g, *a, **k)
        T = vcg.T; vcg.T = obj.T; f(vcg, *a, **k); vcg.T = T
    return h
def cx0(g, n, c, t, bev=.004, m='corF'): caixa(g, m, c, t, bev, uvtudo=cor(n))
def tb(g, n, a, b, r, seg=8, m='corF'):
    a, b = Vector(a), Vector(b); L = (b-a).length
    if L < .05 or g in (cid, tri): k = len(g.uv); cano(g, m, a, b, r, seg); c = cor(n); q = ((c[0]+c[2])/2, (c[1]+c[3])/2); g.uv[k:] = [[q]*len(u) for u in g.uv[k:]]; return
    j = max(1, round(L/.35)); e = min(.03, L*.25); T = g.T; g.T = T @ Matrix.Translation(a) @ (b-a).to_track_quat('Z', 'Y').to_matrix().to_4x4()   # aneis no meio: a ponta escondida nao escurece o tubo todo
    torno(g, m, [(0, 0), (r, 0), (r, e)]+[(r, L*i/j) for i in range(1, j)]+[(r, L-e), (r, L), (0, L)], seg, r=cor(n)); g.T = T
def tn(g, n, perfil, seg, c, m='corF'): torno(g, m, perfil, seg, c, r=cor(n))
tb, tn, cx = fino(tb), fino(tn), fino(cx0)
def curva(g, n, pts, r, seg=6, m='corF'):
    for a, b in zip(pts, pts[1:]): tb(g, n, a, b, r, seg, m)
def cat(a, b, queda, n=12): a, b = Vector(a), Vector(b); return [a.lerp(b, i/n)-Vector((0, 0, queda*4*(i/n)*(1-i/n))) for i in range(n+1)]
class T_:   # transforma tudo o que for criado no bloco
    def __init__(s, M, *gs): s.M = M; s.gs = gs
    def __enter__(s): s.o = [g.T for g in s.gs]; [setattr(g, 'T', g.T @ s.M) for g in s.gs]
    def __exit__(s, *a): [setattr(g, 'T', o) for g, o in zip(s.gs, s.o)]
def TR(x, y, z=0, g=0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(g, 4, 'Z')
room, obj, vcg, fol, pan, cid, tri, luz = (Grupo(n) for n in ('room', 'obj', 'vcg', 'folhas', 'panos', 'cid', 'tri', 'luz')); fol.sw = []; pan.sw = []; pan.id = 0; pan.p2 = []; pan.pecas = []; cid.tt = []; tri.tt = []
# objetos que se mexem no jogo: um grupo cada, em coordenadas proprias; DIN guarda onde ficam.
# some=True: fora da gravacao, senao a sombra fica no chao quando a pessoa pega o objeto (o jogo poe uma sombra propria)
DIN = {}; PIVO = {}
def din(nome, M, some=False): g = Grupo('din_'+nome); DIN[nome] = (g, M.copy(), some); return g

# ================================================================ PISO, MURETA E PREDIO
X0, X1, Y0, Y1, MH = -5.2, 5.2, 0., 8.4, 1.02
plano(room, 'piso', (X0, Y0, 0), (X1-X0, 0, 0), (0, Y1-Y0, 0), div=6)
def mureta(a, b, h=MH, n=(0, 0)):
    a, b = Vector((*a, 0)), Vector((*b, 0)); d = b-a; L = d.length; g = math.atan2(d.y, d.x)
    with T_(TR(a.x, a.y, 0, g), room):
        caixa(room, 'tijolo', (L/2, -.08, h/2-.02), (L, .16, h), .003); caixa(room, 'cimento', (L/2, -.08, h+.015), (L+.05, .24, .07), .012); caixa(room, 'cimento', (L/2, .012, .06), (L, .03, .12), .012)
mureta((X1, Y0), (X0, Y0)) if False else None
for a, b in (((X0, Y0), (X1, Y0)), ((X1, Y0), (X1, 4.5)), ((X1, 5.6), (X1, Y1)), ((X1, Y1), (.4, Y1)), ((X0, 5.4), (X0, Y0))):   # face de dentro a esquerda do sentido a->b
    mureta(a, b)
# corrimao de aco sobre a mureta da frente e da direita
for a, b in (((X0-.08, Y0-.08), (X1+.08, Y0-.08)), ((X1+.08, Y0-.08), (X1+.08, 4.45)), ((X0-.08, 5.3), (X0-.08, Y0-.08))):
    a, b = Vector((*a, 0)), Vector((*b, 0)); n = max(2, round((b-a).length/1.3)); tb(obj, 'galv', a+Vector((0, 0, 1.38)), b+Vector((0, 0, 1.38)), .021, 10, 'corM')
    for i in range(n+1): p = a.lerp(b, i/n); tb(obj, 'galv', p+Vector((0, 0, 1.04)), p+Vector((0, 0, 1.38)), .014, 8, 'corM')
# portao verde da escada
for y in (4.40, 5.70): caixa(room, 'tijolo', (X1+.10, y, 1.08), (.30, .28, 2.2), .004); caixa(room, 'cimento', (X1+.10, y, 2.21), (.38, .36, .07), .012)
for k, y in enumerate((4.56, 5.06)):
    cx(obj, 'verde', (X1+.10, y+.24, 1.0), (.035, .47, 1.85), .006, 'corB')
    for z in (.35, 1.0, 1.65): cx(obj, 'verde', (X1+.077, y+.24, z), (.02, .40, .50), .012, 'corB')
cx(obj, 'galv', (X1+.06, 5.02, 1.02), (.03, .03, .16), .008, 'corM'); cx(obj, 'latao', (X1+.06, 5.12, 1.0), (.03, .05, .07), .008, 'corM')
cx(obj, 'gelo', (X1-.06, 4.40, 1.45), (.02, .14, .20), .006); cx(obj, 'preto', (X1-.075, 4.40, 1.49), (.01, .08, .08), .004)
# corpo do predio abaixo (visto ao se debrucar)
for (o, u) in (((X0-.16, Y0-.16, -12), (X1-X0+.32, 0, 0)), ((X1+.16, Y0-.16, -12), (0, Y1-Y0+.32, 0)), ((X0-.16, Y1+.16, -12), (0, -(Y1-Y0+.32), 0)), ((X1+.16, Y1+.16, -12), (-(X1-X0+.32), 0, 0))): plano(room, 'tijolo', o, u, (0, 0, 11.98), div=3)

# ================================================================ O QUARTINHO
QX0, QX1, QY, QH = X0-.16, .40, 5.40, 2.55
def parede(o, u, h, furos=()):   # parede com aberturas retangulares (s0,s1,z0,z1)
    o, u = Vector(o), Vector(u); L = u.length; e = u/L; xs = sorted({0, L, *[f[0] for f in furos], *[f[1] for f in furos]}); zs = sorted({0, .36, h, *[f[2] for f in furos], *[f[3] for f in furos]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if any(f[0] <= a and b <= f[1] and f[2] <= c and d <= f[3] for f in furos): continue
            k = len(room.uv); plano(room, 'cimento' if d <= .361 else 'reboco', o+e*a+Vector((0, 0, c)), e*(b-a), (0, 0, d-c), div=2); room.uv[k:] = [[(p[0]+a, p[1]+c) for p in q] for q in room.uv[k:]]
JX0, JX1, JZ0, JZ1 = -3.95, -1.75, .92, 2.06; PX0, PX1, PZ = -.78, .10, 2.03
parede((QX0, QY, 0), (QX1-QX0, 0, 0), QH, [(JX0-QX0, JX1-QX0, JZ0, JZ1), (PX0-QX0, PX1-QX0, 0, PZ)]); parede((QX1, QY, 0), (0, Y1+.16-QY, 0), QH, [(1.75, 2.35, 1.55, 2.0)]); parede((QX1, Y1+.16, 0), (QX0-QX1, 0, 0), QH); parede((QX0, Y1+.16, 0), (0, QY-Y1-.16, 0), QH)
for (a, b, c, d) in ((JX0, JX1, JZ0, JZ1),):   # vaos com profundidade
    for o, u, v in (((a, QY, c), (b-a, 0, 0), (0, .14, 0)), ((a, QY+.14, d), (b-a, 0, 0), (0, -.14, 0)), ((a, QY+.14, c), (0, -.14, 0), (0, 0, d-c)), ((b, QY, c), (0, .14, 0), (0, 0, d-c))): plano(room, 'reboco', o, u, v)
for o, u, v in (((PX0, QY+.14, 0), (0, -.14, 0), (0, 0, PZ)), ((PX1, QY, 0), (0, .14, 0), (0, 0, PZ)), ((PX0, QY+.14, PZ), (PX1-PX0, 0, 0), (0, -.14, 0))): plano(room, 'reboco', o, u, v)
caixa(room, 'cimento', ((JX0+JX1)/2, QY-.03, JZ0-.03), (JX1-JX0+.16, .14, .06), .012); caixa(room, 'cimento', ((PX0+PX1)/2, QY-.22, .06), (1.3, .5, .12), .015)
caixa(room, 'cimento', ((QX0+QX1)/2, (QY+Y1+.16)/2, QH+.08), (QX1-QX0+.50, Y1+.16-QY+.55, .16), .02); plano(room, 'piso', (QX0-.2, QY-.22, QH+.163), (QX1-QX0+.4, 0, 0), (0, 3.55, 0), div=3)
# janela: vidro fosco aceso, caixilho e grade
plano(luz, 'emT', (JX0+.04, QY+.10, JZ0+.04), (JX1-JX0-.08, 0, 0), (0, 0, JZ1-JZ0-.08), rect(1024, 1024, 1024, 512)); plano(luz, 'emT', (QX1-.05, QY+1.78, 1.58), (0, .54, 0), (0, 0, .39), rect(1500, 1040, 200, 140))
for x in (JX0+.03, (JX0+JX1)/2-.02, (JX0+JX1)/2+.03, JX1-.03): cx(obj, 'gelo', (x, QY+.075+(.03 if x > -2.9 and x < -2.84 else 0), (JZ0+JZ1)/2), (.055, .035, JZ1-JZ0), .006, 'corB')
for z in (JZ0+.03, JZ1-.03): cx(obj, 'gelo', ((JX0+JX1)/2, QY+.08, z), (JX1-JX0, .06, .055), .006, 'corB')
cx(obj, 'cinza', (-2.93, QY+.045, 1.45), (.02, .02, .12), .005, 'corM')
for i in range(15): x = JX0+.02+i*(JX1-JX0-.04)/14; tb(obj, 'gelo', (x, QY-.05, JZ0+.02), (x, QY-.05, JZ1+.02), .0075, 6, 'corB')
for z in (JZ0+.10, 1.5, JZ1-.06): cx(obj, 'gelo', ((JX0+JX1)/2, QY-.058, z), (JX1-JX0+.06, .010, .028), .002, 'corB')
for y in (QY+1.74, QY+2.36): cx(obj, 'gelo', (QX1+.01, y, 1.775), (.03, .03, .50), .005, 'corB')
for z in (1.54, 2.01): cx(obj, 'gelo', (QX1+.01, QY+2.05, z), (.03, .65, .03), .005, 'corB')
# porta de ferro marfim
cx(obj, 'menta', ((PX0+PX1)/2, QY+.09, PZ/2+.05), (PX1-PX0-.04, .045, PZ-.12), .008, 'corB')
for z, h in ((.62, .75), (1.48, .62)): cx(obj, 'menta', ((PX0+PX1)/2, QY+.066, z), (.62, .02, h), .014, 'corB')
for x in (PX0+.02, PX1-.02): cx(obj, 'marfim', (x, QY+.07, PZ/2+.05), (.05, .08, PZ-.08), .006, 'corB')
cx(obj, 'marfim', ((PX0+PX1)/2, QY+.07, PZ-.02), (PX1-PX0, .08, .05), .006, 'corB'); cx(obj, 'preto', (PX0+.13, QY+.045, 1.12), (.07, .035, .19), .01, 'corB'); cx(obj, 'galv', (PX0+.15, QY+.02, .98), (.13, .02, .025), .008, 'corM')
plano(obj, 'corF', (PX1+.12, QY-.004, 1.52), (.20, 0, 0), (0, 0, .20), rect(1536, 1536, 256, 256)); cx(obj, 'gelo', (PX1+.17, QY-.012, 1.26), (.09, .03, .12), .008); cx(obj, 'preto', (PX1+.17, QY-.03, 1.24), (.035, .012, .035), .008)
# marquise ondulada translucida, com suportes
V, F, U = [], [], []; n = 60
for i in range(n+1):
    x = PX0-.42+i*(PX1-PX0+.84)/n; w = .012*math.sin(i*pi*2/5)
    for j, (y, z) in enumerate(((QY-.02, 2.44), (QY-.45, 2.37), (QY-.88, 2.29))): V.append((x, y, z+w))
for i in range(n):
    for j in range(2): F.append((i*3+j, i*3+j+1, i*3+j+4, i*3+j+3)); U.append([(0, 0)]*4)
luz.add(V, F, U, 'lexan')
for x in (PX0-.36, PX1+.36): tb(obj, 'galv', (x, QY, 2.40), (x, QY-.86, 2.27), .011, 6, 'corM'); tb(obj, 'galv', (x, QY, 2.02), (x, QY-.55, 2.31), .009, 6, 'corM')
tb(obj, 'galv', (PX0-.42, QY-.86, 2.27), (PX1+.42, QY-.86, 2.27), .011, 6, 'corM')
# arandela
cx(obj, 'preto', (PX0-.26, QY-.02, 1.92), (.09, .04, .13), .01); tb(obj, 'preto', (PX0-.26, QY-.03, 1.95), (PX0-.26, QY-.13, 1.99), .009, 6); tn(obj, 'preto', [(.075, -.03), (.03, .03), (.012, .05), (0, .052)], 16, (PX0-.26, QY-.13, 1.96)); tn(luz, 'branco', [(0, -.040), (.022, -.030), (.030, -.010), (.02, .012)], 12, (PX0-.26, QY-.13, 1.955), 'arand')
# medidor, eletrodutos, tubos e fios no muro do quarto
cx(obj, 'gelo', (.17+.02, QY-.05, 1.88), (.17, .10, .24), .012, 'corB'); plano(obj, 'corF', (.125, QY-.102, 1.86), (.13, 0, 0), (0, 0, .11), rect(0, 1920, 64, 64)); tb(obj, 'galv', (.19, QY-.03, 2.0), (.19, QY-.03, 2.55), .012, 8, 'corM'); tb(obj, 'galv', (.19, QY-.03, 1.76), (.19, QY-.03, 1.70), .012, 8, 'corM')
tb(obj, 'claro', (-4.70, QY-.045, 0), (-4.70, QY-.045, 2.55), .038, 12); [cx(obj, 'galv', (-4.70, QY-.02, z), (.11, .05, .02), .004, 'corM') for z in (.5, 1.4, 2.2)]
curva(obj, 'latao', [(QX1+.03, 6.32, .95), (QX1+.03, 6.32, 1.35), (QX1+.03, 5.60, 1.35), (QX1+.03, 5.60, 1.9)], .010, 8, 'corM')
# ar-condicionado externo
with T_(TR(QX1+.36, 7.45, .13), obj):
    cx(obj, 'gelo', (0, 0, .30), (.32, .84, .58), .018, 'corB'); tn(obj, 'preto', [(0, 0), (.21, 0)], 28, (0, 0, 0)) if False else None
    with T_(Matrix.Translation((.166, -.12, .30)) @ Matrix.Rotation(pi/2, 4, 'Y'), obj):
        torno(obj, 'corF', [(.235, 0), (0, .001)], 28, r=cor('piche')); torno(obj, 'corB', [(.245, 0), (.245, .012), (.232, .012), (.232, 0)], 28, r=cor('gelo'))
        for k in range(1, 9): a = k*.027; tb(obj, 'claro', (-math.sqrt(.235**2-(a-.12)**2) if abs(a-.12) < .235 else 0, a-.12, .010), (math.sqrt(.235**2-(a-.12)**2), a-.12, .010), .0025, 4)
        for k in range(5): a = k*pi*2/5; tb(obj, 'ardosia', (0, 0, .004), (.19*math.cos(a), .19*math.sin(a), .004), .022, 5)
        tn(obj, 'gelo', [(.05, .014), (.045, .020), (0, .022)], 14, (0, 0, 0))
    for y in (-.32, .32): cx(obj, 'cinza', (0, y, -.055), (.36, .07, .13), .006)
curva(obj, 'gelo', [(QX1+.36, 7.02, .55), (QX1+.30, 6.96, .6), (QX1+.05, 6.95, .7), (QX1+.04, 6.95, 2.2), (QX1-.02, 6.95, 2.25)], .024, 8)
# botijoes de gas presos por corrente
for k, y in enumerate((6.18, 6.52)):
    c = (QX1+.24, y, 0); torno(obj, 'corM', [(.14, 0), (.15, .02), (.15, .10)], 24, c, r=cor('cinza')); torno(obj, 'corM', [(.152, .10), (.158, .16), (.158, .92), (.14, 1.02), (.08, 1.08), (.03, 1.10), (0, 1.10)], 24, c, r=cor('cinza')); tn(obj, 'cinza', [(.085, 1.07), (.095, 1.20), (.088, 1.20), (.08, 1.08)], 16, c, 'corM'); tn(obj, 'latao', [(.02, 1.10), (.02, 1.16), (.03, 1.17), (0, 1.19)], 10, c, 'corM')
    v = []; f = []; u = []; r = rect(1024, 1536, 256, 256)
    for i in range(9): a = -.75+i*.1875; [v.append((c[0]+.160*math.cos(a), c[1]+.160*math.sin(a), z)) for z in (.50, .76)]
    for i in range(8): f.append((i*2, i*2+2, i*2+3, i*2+1)); u.append([(r[0]+(r[2]-r[0])*(i+q)/8, r[1] if s == 0 else r[3]) for q, s in ((0, 0), (1, 0), (1, 1), (0, 1))])
    obj.add(v, f, u, 'corM')
curva(obj, 'laranja', cat((QX1+.24, 6.18, 1.16), (QX1+.03, 6.32, .95), .10, 8), .008, 6)
curva(obj, 'galv', cat((QX1+.01, 5.98, .70), (QX1+.40, 6.35, .72), -.0, 6)+cat((QX1+.40, 6.35, .72), (QX1+.01, 6.72, .70), 0, 6), .006, 5, 'corM')
# em cima do quarto: caixa d'agua azul, antena, escada
with T_(TR(-3.35, 6.95, QH+.16), obj):
    for x in (-.5, .5):
        for y in (-.5, .5): tb(obj, 'galv', (x, y, 0), (x, y, .40), .03, 8, 'corM')
        tb(obj, 'galv', (x, -.5, .39), (x, .5, .39), .025, 8, 'corM')
    cx(obj, 'galv', (0, 0, .43), (1.35, 1.35, .05), .008, 'corM'); p = [(0, .46), (.74, .46), (.78, .50)]
    for k in range(5): z = .54+k*.24; p += [(.78, z), (.80, z+.03), (.80, z+.07), (.78, z+.10)]
    p += [(.78, 1.78), (.70, 1.92), (.40, 2.02), (.27, 2.04), (.27, 2.10), (.24, 2.13), (0, 2.14)]; tn(obj, 'azul', p, 36, (0, 0, 0), 'corB'); tb(obj, 'claro', (.80, -.3, .55), (1.15, -.55, .55), .025, 8); tb(obj, 'claro', (1.15, -.55, .55), (1.15, -.55, 0), .025, 8)
with T_(TR(-.55, 6.1, QH+.16, 2.5) @ Matrix.Rotation(.0, 4, 'X'), obj):
    tb(obj, 'galv', (0, 0, 0), (0, 0, .75), .02, 8, 'corM')
    with T_(Matrix.Translation((0, -.06, .78)) @ Matrix.Rotation(rad(48), 4, 'X'), obj): tn(obj, 'claro', [(0, 0), (.15, .02), (.27, .07), (.34, .115), (.335, .12), (.265, .078), (.15, .028), (0, .008)], 28, (0, 0, 0), 'corB'); tb(obj, 'galv', (0, -.33, .10), (0, 0, .36), .008, 6, 'corM'); cx(obj, 'gelo', (0, 0, .37), (.05, .05, .08), .008)
for y in (7.85, 8.20): tb(obj, 'galv', (QX1+.20, y, 0), (QX1+.02, y, 3.35), .018, 8, 'corM')
for k in range(10): z = .3+k*.31; x = QX1+.20-.18*z/3.35; tb(obj, 'galv', (x, 7.85, z), (x, 8.20, z), .012, 6, 'corM')

# ================================================================ PYEONGSANG (estrado) E A MESA
with T_(TR(2.05, 2.75, 0, rad(-4)), obj, vcg, luz):
    LX, LY, H = 2.5, 1.9, .42; n = 13
    for i in range(n): caixa(obj, 'tabua', (-LX/2+LX/n*(i+.5), R.uniform(-.006, .006), H-.015+R.uniform(-.0015, .0015)), (LX/n-.007, LY, .03), .004)
    for y in (-LY/2+.05, 0, LY/2-.05): caixa(obj, 'tabua', (0, y, H-.075), (LX-.04, .07, .09), .006)
    for x in (-LX/2+.05, LX/2-.05): caixa(obj, 'tabua', (x, 0, H-.075), (.06, LY-.02, .10), .006)
    for x in (-LX/2+.10, 0, LX/2-.10):
        for y in (-LY/2+.09, LY/2-.09): caixa(obj, 'tabua', (x, y, .165), (.09, .09, .33), .006); caixa(obj, 'cimento', (x, y, .02), (.19, .19, .05), .008)
    # mesinha dobravel com bandeja florida
    c = (-.10, .02, H); torno(vcg, 'corM', [(.36, .245), (.385, .262), (.38, .268), (.355, .252)], 44, c, r=cor('latao')); torno(vcg, 'corM', [(.358, .251), (.32, .2511), (.27, .2512), (.21, .2513), (.12, .2514), (0, .2515)], 44, c, r=rect(6, 1030, 500, 500), disco=True); torno(vcg, 'corM', [(0, .240), (.36, .243)], 44, c, r=cor('latao'))
    for a in range(4): t = pi/4+a*pi/2; tb(obj, 'latao', (c[0]+.27*math.cos(t), c[1]+.27*math.sin(t), H+.242), (c[0]+.30*math.cos(t), c[1]+.30*math.sin(t), H), .009, 8, 'corM')
    M = H+.2525
    # fogareiro portatil com panela dourada
    with T_(TR(-.14, .05, M, .2), obj, vcg, luz):
        cx(obj, 'vinho', (0, 0, .035), (.33, .26, .062), .014, 'corB'); cx(obj, 'piche', (-.03, 0, .068), (.22, .22, .006), .003); cx(obj, 'piche', (.145, -.131, .035), (.034, .012, .034), .008)
        for a in range(4): t = a*pi/2+.4; cx(obj, 'piche', (-.03+.075*math.cos(t), .075*math.sin(t), .080), (.012 if a % 2 else .06, .06 if a % 2 else .012, .022), .003)
        P_ = obj.T @ Matrix.Translation((-.03, 0, .092)); g = din('panela', P_)
        torno(g, 'corM', [(0, 0), (.078, 0), (.088, .008), (.094, .073), (.099, .075), (.099, .079), (.091, .078), (.086, .012), (.076, .006), (0, .006)], 40, r=cor('latao'))
        for s in (-1, 1): curva(g, 'latao', [(s*.094, -.025, .058), (s*.125, -.02, .063), (s*.125, .02, .063), (s*.094, .025, .058)], .005, 6, 'corM')
        torno(din('tampa', P_ @ Matrix.Translation((0, 0, .080))), 'corM', [(.0004, .020), (.06, .012), (.092, -.003), (.098, 0), (.06, .018), (.02, .024), (.012, .026), (.018, .040), (.018, .048), (0, .050)], 40, r=cor('latao'))
    # tigelas, copos, hashis e pote de kimchi
    for x, y in ((-.28, -.14), (.10, -.18)):
        tn(vcg, 'branco', [(.028, 0), (.03, .006), (.055, .035), (.060, .050), (.057, .050), (.05, .034), (.022, .010), (0, .009)], 28, (x, y, M), 'corB')
        for k in (0, .012): tb(vcg, 'galv', (x+.085+k, y-.09, M+.004), (x+.085+k, y+.10, M+.004), .0028, 6, 'corM')
    for x, y in ((.15, .05), (.02, .27), (-.33, .02)): tn(vcg, 'claro' if x > 0 else 'menta', [(.026, 0), (.030, .004), (.034, .075), (.032, .075), (.027, .008), (0, .007)], 22, (x, y, M), 'corB')
    kp = din('kimchi', obj.T @ Matrix.Translation((.20, -.06, M)), True); tn(kp, 'branco', [(.03, 0), (.045, .02), (.048, .028), (.045, .028), (.03, .008), (0, .008)], 24, (0, 0, 0), 'corB')
    for k in range(9): cx(kp, 'vermelho' if k % 3 else 'palha', (R.uniform(-.024, .024), R.uniform(-.024, .024), .02+R.uniform(0, .010)), (.026, .018, .008), .003, 'corB')
    # chaleira de aluminio amarelo
    g = din('chaleira', obj.T @ Matrix.Translation((.45, .45, H)), True); PIVO['mesa'] = obj.T @ Matrix.Translation((-.10, .02, M))
    torno(g, 'corM', [(.05, 0), (.075, .01), (.088, .05), (.078, .10), (.045, .125), (.047, .13), (.02, .142), (.008, .146), (.012, .155), (0, .160)], 32, r=cor('latao')); curva(g, 'latao', [(.07, .02, .05), (.13, .035, .09), (.155, .04, .13)], .012, 8, 'corM'); curva(g, 'latao', [(.07*math.cos(t), .018*math.cos(t), .10+.10*math.sin(t)) for t in [i*pi/8 for i in range(9)]], .005, 6, 'corM')
    # almofadas
    for x, y, g in ((-.72, -.10, .1), (.55, -.42, -.25), (.28, .66, .5)):
        with T_(TR(x, y, H, g), obj):
            N = 10; r = rect(516, 1028, 504, 504); V, F, U = [], [], []
            for i in range(N+1):
                for j in range(N+1): u, v = i/N*2-1, j/N*2-1; b = (max(0, 1-u**6)*max(0, 1-v**6))**.5; V.append((u*.215*(1-.10*v**4*u*u), v*.215*(1-.10*u**4*v*v), .012+.055*b-.018*math.exp(-(u*u+v*v)*14)))
            for i in range(N):
                for j in range(N): a = i*(N+1)+j; F.append((a, a+N+1, a+N+2, a+1)); U.append([(r[0]+(r[2]-r[0])*p/N, r[1]+(r[3]-r[1])*q/N) for p, q in ((i, j), (i+1, j), (i+1, j+1), (i, j+1))])
            obj.add(V, F, U, 'corF'); torno(obj, 'corF', [(.265, .012), (.27, .002)], 4, (0, 0, 0), r=cor('vinho'), giro=pi/4)
    # manta dobrada, livro, espiral contra mosquito
    for k, (c, w) in enumerate((('jeans', .46), ('claro', .45), ('jeans', .44))): cx(obj, c, (.93, .62, H+.03+k*.045), (w, .34, .044), .018)
    cx(obj, 'verdeE', (.80, -.02, H+.012), (.15, .21, .022), .003); cx(obj, 'marfim', (.803, -.02, H+.012), (.146, .20, .016), .001)
    tn(vcg, 'verdeE', [(.055, 0), (.06, .012), (.055, .014), (0, .006)], 20, (-1.05, .72, H), 'corB'); curva(vcg, 'oliva', [(-1.05+(.010+.0032*t)*math.cos(t), .72+(.010+.0032*t)*math.sin(t), H+.026) for t in [i*.45 for i in range(29)]], .003, 5); tn(luz, 'branco', [(0, 0), (.004, .003), (0, .008)], 6, (-1.05+(.010+.0032*12.6)*math.cos(12.6), .72+(.0503)*math.sin(12.6), H+.023), 'brasa')

# ================================================================ JARROS DE BARRO (jangdokdae)
caixa(room, 'cimento', (3.95, 7.62, .11), (2.2, 1.26, .22), .02)
for i in range(11): caixa(room, 'tijolo', (2.95+i*.2, 6.97, .10), (.19, .10, .20), .006)
def onggi(x, y, r, h, tampa=True):
    p = [(r*.62, 0), (r*.66, h*.02), (r*.86, h*.22), (r*.99, h*.48), (r, h*.60), (r*.94, h*.76), (r*.80, h*.90), (r*.74, h*.95), (r*.80, h*.965), (r*.80, h*.99), (r*.70, h)]; c = (x, y, .22)
    torno(vcg, 'corB', p, 36, c, r=cor('onggi'))
    for z in (.70, .73): torno(vcg, 'corB', [(r*.975, h*z), (r*.985, h*(z+.008)), (r*.965, h*(z+.016))], 36, c, r=cor('cafe'))
    if tampa: torno(vcg, 'corB', [(r*.86, h*.985), (r*.88, h*1.0), (r*.84, h*1.02), (r*.45, h*1.055), (r*.16, h*1.07), (r*.15, h*1.10), (r*.19, h*1.115), (0, h*1.12)], 36, c, r=cor('onggi'))
for a in ((3.22, 7.92, .27, .74), (3.86, 7.96, .30, .82), (4.52, 7.93, .28, .70), (3.14, 7.36, .19, .42), (3.58, 7.40, .21, .47), (4.03, 7.34, .17, .36), (4.42, 7.42, .20, .44), (4.80, 7.36, .15, .30)): onggi(*a, tampa=a[0] != 3.58)
tn(vcg, 'palha', [(0, 0), (.13, .004), (.17, .03), (.165, .035), (.12, .010), (0, .008)], 24, (3.86, 7.96, .22+.82*1.12)); [cx(vcg, 'vermelho', (3.86+.10*math.cos(k*2.4)*math.sqrt(k/14), 7.96+.10*math.sin(k*2.4)*math.sqrt(k/14), 1.163+R.uniform(0, .012)), (.012, .060, .010), .004, 'corB') for k in range(14)]

JT = Matrix.Translation((3.58, 7.40, .22)); r, h = .21, .47; Q = random.Random(4)
torno(din('tampaj', JT @ Matrix.Translation((0, 0, h*.985))), 'corB', [(0, h*.02), (r*.80, 0), (r*.86, 0), (r*.88, h*.015), (r*.84, h*.035), (r*.45, h*.07), (r*.16, h*.085), (r*.15, h*.115), (r*.19, h*.13), (0, h*.135)], 36, r=cor('onggi'))
g = din('jarroin', JT, True); torno(g, 'corB', [(r*.70, h), (r*.70, h*.95), (r*.86, h*.76), (0, h*.755)], 30, r=cor('cafe'))
for k in range(46):   # folhas de acelga com pimenta
    a = k*2.4; q = r*.80*math.sqrt(k/46)
    with T_(TR(q*math.cos(a), q*math.sin(a), h*.775+Q.uniform(-.004, .012), Q.uniform(0, 6)) @ Matrix.Rotation(Q.uniform(-.35, .35), 4, 'X'), g): cx(g, ('vermelho', 'telha', 'vermelho', 'palha', 'laranja')[k % 5], (0, 0, 0), (Q.uniform(.05, .085), Q.uniform(.028, .045), .012), .005, 'corB')

# ================================================================ TANQUE, BACIA, VASSOURA, CHINELOS, MOVEIS
curva(obj, 'galv', [(X0+.02, 4.70, .62), (X0+.14, 4.70, .62), (X0+.16, 4.70, .57)], .013, 8, 'corM'); cx(obj, 'azul', (X0+.11, 4.70, .66), (.02, .08, .015), .004, 'corB'); tb(obj, 'galv', (X0+.03, 4.70, 0), (X0+.03, 4.70, .64), .013, 8, 'corM')
tn(obj, 'telha', [(.27, 0), (.29, .02), (.40, .25), (.425, .255), (.425, .27), (.395, .265), (.275, .03), (0, .025)], 40, (X0+.50, 4.72, 0), 'corB'); torno(obj, 'corB', [(.365, .19), (0, .1905)], 40, (X0+.50, 4.72, 0), r=cor('ardosia'))
tn(vcg, 'azul', [(.06, 0), (.075, .09), (.078, .09), (.07, .01), (0, .008)], 20, (X0+.62, 4.62, .195), 'corB'); tb(vcg, 'azul', (X0+.69, 4.60, .27), (X0+.84, 4.52, .30), .010, 8, 'corB')
curva(obj, 'verdeE', [(X0+.16, 4.70, .57), (X0+.12, 4.55, .30), (X0+.16, 4.35, .02)]+[(X0+.42+(.24-.012*k/8)*math.cos(k*pi/8+2.6), 4.02+(.24-.012*k/8)*math.sin(k*pi/8+2.6), .014+.018*(k//16)) for k in range(50)], .011, 7, 'corB')
with T_(Matrix.Translation((.36, 5.22, 0)) @ Matrix.Rotation(rad(11), 4, 'X'), obj):   # vassoura e pa
    tb(obj, 'verde', (0, -.02, .22), (0, -.02, 1.22), .011, 8); tn(obj, 'verde', [(.075, .16), (.05, .21), (.015, .25), (0, .25)], 10, (0, -.02, 0))
    for k in range(60): a = R.uniform(0, 6.28); r = R.uniform(0, 1)**.5; tb(obj, 'verde', (.055*r*math.cos(a), -.02+.022*r*math.sin(a), .20), (.13*r*math.cos(a), -.02+.035*r*math.sin(a), .0+R.uniform(0, .02)), .0022, 3)
plano(obj, 'corF', (PX0+.10, QY-1.02, .006), (.72, 0, 0), (0, .46, 0), rect(128, 1920, 256, 64)); cx(obj, 'musgo', (PX0+.46, QY-.79, .002), (.74, .48, .007), .002)
def chinelo(g, x, y, z, giro, c, listra, s=1):
    with T_(TR(x, y, z, giro) @ Matrix.Scale(s, 4), g):
        cont = [(-.036, -.125), (.036, -.125), (.043, -.06), (.040, 0), (.050, .06), (.046, .11), (.020, .14), (-.015, .142), (-.040, .115), (-.046, .05), (-.036, 0), (-.042, -.06)]; n = len(cont); r = cor(c); q = ((r[0]+r[2])/2, (r[1]+r[3])/2)
        V = [(a, b, 0) for a, b in cont]+[(a, b, .022+.010*(b < -.04)) for a, b in cont]; F = [tuple(range(n, 2*n))]+[(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)]; g.add(V, F, [[q]*len(f) for f in F], 'corB')
        for k in range(6):   # tira arqueada com 3 listras
            y0 = .012+k*.0125; m = 8; V = []; F = []; cc = cor(listra if k % 2 else c); q2 = ((cc[0]+cc[2])/2, (cc[1]+cc[3])/2)
            for i in range(m+1): t = i/m*pi; [V.append((-.049*math.cos(t), yy, .015+.048*math.sin(t)**.7)) for yy in (y0, y0+.0126)]
            for i in range(m): F.append((i*2, i*2+1, i*2+3, i*2+2))
            g.add(V, F, [[q2]*4]*m, 'corB')
chinelo(vcg, PX0+.30, QY-.72, .012, .15, 'marinho', 'branco'); chinelo(vcg, PX0+.41, QY-.70, .012, -.10, 'marinho', 'branco'); chinelo(vcg, 1.15, 1.45, 0, 2.6, 'rosa', 'branco', .92); chinelo(vcg, 1.29, 1.52, 0, 2.2, 'rosa', 'branco', .92)
# banco de vasos sob a janela
for z, d, y in ((.24, .28, 5.05), (.50, .24, 5.24)): caixa(obj, 'tabua', (-2.75, y, z), (2.0, d, .028), .004)
for x in (-3.65, -2.75, -1.85): caixa(obj, 'tabua', (x, 5.05, .115), (.04, .24, .23), .004); caixa(obj, 'tabua', (x, 5.25, .245), (.04, .20, .49), .004)
# cadeiras dobraveis olhando a cidade e caixote
def cadeira(x, y, g, c):
    with T_(TR(x, y, 0, g), obj, vcg):
        for s in (-1, 1): sx = s*.26; tb(obj, 'galv', (sx, -.24, .012), (sx, .20, .40), .011, 8, 'corM'); tb(obj, 'galv', (sx*.94, .24, .012), (sx*.94, -.20, .40), .011, 8, 'corM'); tb(obj, 'galv', (sx, .16, .36), (sx, .34, .88), .011, 8, 'corM'); tb(obj, 'galv', (sx, -.22, .56), (sx, .23, .58), .011, 8, 'corM'); tb(obj, 'galv', (sx, -.20, .40), (sx, -.20, .56), .010, 8, 'corM'); cx(obj, 'preto', (sx, -.02, .59), (.045, .40, .018), .007)
        for y0 in (-.24, .24): tb(obj, 'galv', (-.26, y0, .012), (.26, y0, .012), .010, 8, 'corM')
        N = 10; V, F = [], []; r = cor(c); q = ((r[0]+r[2])/2, (r[1]+r[3])/2); L = [(-.21, .405), (-.10, .385), (.02, .372), (.12, .372), (.18, .40), (.225, .53), (.275, .69), (.335, .875)]
        for (yy, zz) in L:
            for i in range(N+1): u = i/N*2-1; V.append((u*.25, yy+.02*(1-u*u)*(zz > .45), zz-.030*(1-u*u)*(zz < .45)))
        for a in range(len(L)-1):
            for i in range(N): k = a*(N+1)+i; F.append((k, k+1, k+N+2, k+N+1)); F.append((k+N+1, k+N+2, k+1, k)[::1]) if False else None
        obj.add(V, F, [[q]*4]*len(F), 'corF'); obj.add([(a, b, c_-.004) for a, b, c_ in V], [f[::-1] for f in F], [[q]*4]*len(F), 'corF')
cadeira(-1.55, 1.50, .16, 'verdeE'); cadeira(-.35, 1.42, -.14, 'laranja')
with T_(TR(-.95, 1.42, 0, .1), obj, vcg):
    for z in (.03, .13, .23, .325):
        for a in range(4): t = a*pi/2; cx(obj, 'amarelo', (.19*math.cos(t), .19*math.sin(t), z), (.018 if a % 2 == 0 else .40, .40 if a % 2 == 0 else .018, .05), .004, 'corB')
    for x in (-.19, .19):
        for y in (-.19, .19): cx(obj, 'amarelo', (x, y, .175), (.03, .03, .35), .004, 'corB')
    caixa(obj, 'tabua', (0, 0, .362), (.46, .46, .02), .004)
    for x, y, c in ((-.10, .05, 'vinho'), (.11, -.06, 'marfim')):
        vz_ = din('caneca', obj.T @ Matrix.Translation((x, y, .373)), True) if c == 'vinho' else vcg; dz_ = (x, y, .373); T0_ = vz_.T; vz_.T = Matrix.Translation(-Vector(dz_)) if c == 'vinho' else T0_
        tn(vz_, c, [(.034, 0), (.038, .005), (.040, .085), (.037, .085), (.034, .010), (0, .009)], 24, (x, y, .373), 'corB'); torno(vz_, 'corB', [(.036, .066), (0, .0665)], 24, (x, y, .373), r=cor('cafe')); curva(vz_, c, [(x+.038, y, .373+.07), (x+.066, y, .373+.062), (x+.066, y, .373+.032), (x+.038, y, .373+.022)], .005, 6, 'corB'); vz_.T = T0_
# caixas de papelao e engradado junto ao portao
for x, y, z, g, s in ((4.80, 6.10, .17, .1, (.50, .40, .34)), (4.83, 6.12, .45, -.12, (.38, .32, .22))):
    with T_(TR(x, y, z, g), obj): caixa(obj, 'corF', (0, 0, 0), s, .004, uvtudo=rect(1800, 1600, 60, 60)); plano(obj, 'corF', (-s[0]/2-.001, s[1]/2-.02, -s[2]/2+.02), (0, -s[1]+.04, 0), (0, 0, s[2]-.04), rect(1792, 1536, 256, 256))

# ================================================================ VARAL
VX = (-4.35, -3.55); VY0, VY1, VZ = .55, 4.75, 2.06
for y in (VY0, VY1): tb(obj, 'galv', (-3.95, y, 0), (-3.95, y, VZ+.03), .024, 10, 'corM'); tb(obj, 'galv', (VX[0]-.08, y, VZ), (VX[1]+.08, y, VZ), .017, 8, 'corM'); tn(obj, 'cimento' if False else 'cinza', [(.17, 0), (.17, .10), (.03, .12)], 18, (-3.95, y, 0))
for x in VX: curva(obj, 'azul', cat((x, VY0, VZ+.012), (x, VY1, VZ+.012), .05, 14), .0035, 5)
def peca(W, reta):   # malha da fisica do jogo: retangulo de cada roupa e a posicao de cada vertice nele
    x, a, b, c, d = sum(w.x for w in W)/len(W), min(w.y for w in W), max(w.y for w in W), min(w.z for w in W), max(w.z for w in W); pan.pecas += [round(q, 4) for q in (x, d, -b, b-a, d-c, reta)]; pan.p2 += [((b-w.y)/(b-a), (d-w.z)/(d-c)) for w in W]
def linha(y): t = (y-VY0)/(VY1-VY0); return VZ+.012-.05*4*t*(1-t)
def simula(verts, faces, presos, uv, m, massa=.25, quadros=56, dobra=.035):
    me = bpy.data.meshes.new('t'); me.from_pydata(verts, [], faces); o = bpy.data.objects.new('t', me); cena.collection.objects.link(o); g = o.vertex_groups.new(name='p'); g.add(list(presos), 1, 'REPLACE'); md = o.modifiers.new('c', 'CLOTH'); s = md.settings; s.quality = 8; s.mass = massa; s.tension_stiffness = s.compression_stiffness = 12; s.shear_stiffness = 5; s.bending_stiffness = dobra; s.vertex_group_mass = 'p'; md.collision_settings.use_collision = False; s.air_damping = 1.6
    md.point_cache.frame_end = quadros+2
    for f in range(1, quadros+1): cena.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = [v.co.copy() for v in e.vertices]; bpy.data.objects.remove(o); return V
def pendura(x, y0, larg, alt, r, pegs, N=None, m='pano', fora=None, dobra=.0):
    """tecido preso so nos prendedores; fora(u, v) recorta a forma (u, v em 0..1, v = 0 no varal)"""
    n = max(8, round(larg/.042)); k = max(8, round(alt/.042)); V, F, U, ps = [], [], [], []; id_ = {}
    for j in range(k+1):
        for i in range(n+1):
            u, v = i/n, j/k
            if fora: u2 = fora(u, v)
            else: u2 = u
            V.append((x+.010*math.sin(u*9+v*2+y0)*(.3+v), y0+(u2)*larg, linha(y0+u*larg)-v*alt))
    for j in range(k):
        for i in range(n): a = j*(n+1)+i; F.append((a, a+1, a+n+2, a+n+1)); U.append([(r[0]+(r[2]-r[0])*p/n, r[3]-(r[3]-r[1])*q/k) for p, q in ((i, j), (i+1, j), (i+1, j+1), (i, j+1))])
    for p in pegs: ps.append(min(range(n+1), key=lambda i: abs(i/n-p)))
    V2 = []
    for i, p in enumerate(V):   # folga entre prendedores
        V2.append((p[0], y0+larg/2+(p[1]-y0-larg/2)*1.05, p[2]))
    W = simula(V2, F, ps, U, m); peca(W, 0 if fora else 1); pan.add(W, F, U, m); pan.sw += [(min(1, max(0, (VZ-w.z)/1.4))**1.4, 1-(pan.id+.1+.8*((w.y*.37) % 1))/11) for w in W]; pan.id += 1
    for i in ps: w = W[i]; cx(obj, R.choice(['rosa', 'amarelo', 'azul', 'menta']), (w.x, w.y, w.z+.010), (.018, .010, .062), .003, 'corB')
def camiseta(x, y0, r, esc=1.):
    """camiseta presa pelos ombros: corpo e mangas, frente e costas costuradas, gola aberta"""
    larg, alt = .50*esc, .70*esc; n, k = 20, 20; Q = 6; ids = {}; V, F, U = [], [], []; uvs = []
    def ponta(i, j): return i in (0, n) or (j == 0 and abs(i/n-.5) > .10)
    for lado in (0, 1):
        for j in range(k+1):
            v = j/k; w = larg*(1.72 if v < .29 else 1)
            for i in range(n+1):
                u = i/n-.5; y = u*w; fora = max(0, abs(y)-larg/2); chave = (i, j, 0 if ponta(i, j) else lado)
                if chave in ids: continue
                z = linha(y0+larg/2)-.012-v*alt-fora*.62-abs(u)*.05-(.05*esc*max(0, 1-(u/.13)**2) if j == 0 else 0); y -= math.copysign(fora*.18, y)
                ids[chave] = len(V); V.append((x+(0 if ponta(i, j) else (.018 if lado else -.018))+.008*math.sin(u*9+y0*3)*v, y0+larg/2+y, z)); uvs.append((r[0]+(r[2]-r[0])*min(.98, max(.02, .5+u*w/larg*.96)), r[3]-(r[3]-r[1])*(.02+.96*v)))
        for j in range(k):
            for i in range(n):
                f = [ids[(a, b, 0 if ponta(a, b) else lado)] for a, b in ((i, j), (i+1, j), (i+1, j+1), (i, j+1))]
                if len(set(f)) < 3 or (lado and all(ponta(a, b) for a, b in ((i, j), (i+1, j), (i+1, j+1), (i, j+1)))): continue
                f = f if lado == 0 else f[::-1]; F.append(tuple(f)); U.append([uvs[q] for q in f])
    ps = [ids[(i, 0, 0)] for i in (Q, n-Q)]; ps += [ids[(i, 1, l)] for i in (Q, n-Q) for l in (0, 1)]; W = simula(V, F, ps, U, 'pano', .2, 40, .5); peca(W, 0); pan.add(W, F, U, 'pano'); pan.sw += [(min(1, max(0, (VZ-w.z)/1.4))**1.4, 1-(pan.id+.1+.8*((w.y*.37) % 1))/11) for w in W]; pan.id += 1
    for i in (Q, n-Q): w = W[ids[(i, 0, 0)]]; cx(obj, R.choice(['rosa', 'amarelo', 'azul', 'menta']), (w.x, w.y, w.z+.012), (.018, .010, .062), .003, 'corB')
if MODO != 'rapido':
    pendura(VX[0], .85, 1.75, 1.45, rect(0, 0, 1024, 1024), (.02, .25, .5, .75, .98)); pendura(VX[0], 2.80, .55, .95, rect(1024, 0, 512, 512), (.06, .94)); pendura(VX[0], 3.50, .55, .90, rect(1024, 512, 512, 512), (.06, .5, .94))
    camiseta(VX[1], .92, rect(1536, 512, 512, 512)); camiseta(VX[1], 1.82, cor('marfim'), .95); camiseta(VX[1], 2.62, cor('menta'), .82); pendura(VX[1], 3.30, .42, .72, rect(1536, 0, 512, 512), (.08, .92))
    for k in range(4):
        y = 3.86+k*.17; c = cor(['branco', 'branco', 'jeans', 'jeans'][k]); pendura(VX[1], y, .095, .30, c, (.5,), fora=lambda u, v: u if v < .62 else u+(v-.62)*1.6)

# ================================================================ LAMPADAS EM FIO
for (x, y, h) in ((X1-.12, .14, 2.75), (-.95, .14, 2.75)): tb(obj, 'galv', (x, y, 0), (x, y, h), .021, 10, 'corM'); cx(obj, 'cinza', (x, y, .015), (.14, .14, .03), .005, 'corM')
BULBOS = []
for a, b, q, n in (((QX1-.05, QY-.25, 2.52), (X1-.12, .14, 2.72), .38, 9), ((QX1-.05, QY-.25, 2.52), (-.95, .14, 2.72), .30, 7), ((-.95, .14, 2.72), (X1-.12, .14, 2.72), .36, 8), ((X1+.10, 5.70, 2.26), (X1-.12, .14, 2.72), .34, 7)):
    curva(obj, 'piche', cat(a, b, q, 26), .0045, 5)
    for i in range(n): t = (i+.5+R.uniform(-.06, .06))/n; p = Vector(a).lerp(Vector(b), t)-Vector((0, 0, q*4*t*(1-t))); tb(obj, 'piche', p, p-Vector((0, 0, .055)), .012, 8); tn(luz, 'branco', [(.009, -.050), (.022, -.075), (.0265, -.095), (.020, -.118), (0, -.126)], 12, p, 'lamp'); BULBOS += [round(p.x, 3), round(p.z-.09, 3), round(-p.y, 3)]

# cesto de roupa, regador, roupa dobrada
tn(vcg, 'rosa', [(0, 0), (.19, 0), (.20, .01), (.245, .27), (.262, .275), (.262, .295), (.235, .29), (.19, .02), (0, .015)], 32, (-2.95, .75, 0), 'corB'); [tn(vcg, 'vinho', [(.2085+z*.166, z), (.2125+z*.166, z+.008), (.2115+z*.166, z+.016)], 32, (-2.95, .75, 0), 'corB') for z in (.07, .13, .19)]
g = din('regador', TR(-.17, .30, 0, .9), True); tn(g, 'azul', [(0, 0), (.085, 0), (.092, .01), (.085, .17), (.080, .19), (.068, .195), (.066, .185), (.075, .15), (.080, .02), (0, .018)], 28, (0, 0, 0), 'corB'); tb(g, 'azul', (.080, 0, .05), (.265, 0, .235), .012, 10, 'corB')
with T_(Matrix.Translation((.265, 0, .235)) @ Matrix.Rotation(rad(45), 4, 'Y'), g): tn(g, 'azul', [(.012, -.01), (.036, .03), (.036, .036), (0, .040)], 18, (0, 0, 0), 'corB')
curva(g, 'azul', [(-.083, 0, .05), (-.15, 0, .09), (-.165, 0, .16), (-.13, 0, .23), (-.05, 0, .25), (.03, 0, .235), (.066, 0, .19)], .010, 8, 'corB')
cx(din('dobra', Matrix.Translation((-2.95, .75, .05)), True), 'branco', (0, 0, 0), (.17, .24, .042), .016)

# ================================================================ PLANTAS
def folha(base_, d, L, W, tipo, curv=.5, bal=.5, n=3, cz=.18, cup=.25):
    """lamina curvada: base, direcao inicial, comprimento, largura, coluna do atlas (0-3)"""
    p = Vector(base_); d = Vector(d).normalized(); lado = d.cross(Vector((0, 0, 1))); lado = lado.normalized() if lado.length > .05 else Vector((1, 0, 0)); r = rect(tipo*256, 1536, 256, 256); V, U0 = [], []
    for i in range(n+1):
        t = i/n; w = W*.5*(math.sin(pi*min(1, t**.75*.93+.05))**.8 if tipo != 0 else (.25+.9*math.sin(pi*min(1, t*.62+.05)))); nr = lado.cross(d)
        for s in (-1, 0, 1): V.append(tuple(p+lado*s*w+nr*(abs(s)*w*cup+(cz*w*math.sin(t*9+s) if tipo == 0 else 0)))); U0.append((r[0]+(r[2]-r[0])*(.5+s*.48), r[1]+(r[3]-r[1])*(.02+t*.96)))
        d = (d+Vector((0, 0, -curv/n))).normalized(); p = p+d*L/n
    F, U = [], []
    for i in range(n):
        for s in (0, 1): a = i*3+s; q = (a, a+1, a+4, a+3); F.append(q); U.append([U0[k] for k in q])
    fol.add(V, F, U, 'folha'); f = R.random(); fol.sw += [(bal*(.3+.7*(k//3)/n), f) for k in range(len(V))]
def ang(a, e): return (math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e))
def caule(a, b, r, c='verde', bal=0): tb(vcg, c, a, b, r, 5)
def alface(x, y, z, s=1.):
    for k in range(13): a = k*2.4+R.random()*.4; e = .35+1.0*k/13; folha((x+.012*math.cos(a), y+.012*math.sin(a), z), ang(a, e), (.15-.05*k/13)*s, (.13-.04*k/13)*s, 0, 1.1, .12, 4, .35)
def cebolinha(x, y, z):
    for k in range(7): a = R.uniform(0, 6.28); e = R.uniform(1.1, 1.5); p = Vector((x+R.uniform(-.02, .02), y+R.uniform(-.02, .02), z)); d = Vector(ang(a, e)); L = R.uniform(.22, .36); q = p+d*L*.6; tb(vcg, 'menta', p, q, .0055, 5); tb(vcg, 'verde', q, q+(d+Vector((math.cos(a)*.35, math.sin(a)*.35, -.1))).normalized()*L*.5, .0045, 5)
def pimenteira(x, y, z, h=.62):
    tb(obj, 'galv', (x+.03, y, z), (x+.03, y, z+h+.12), .005, 5, 'corM'); caule((x, y, z), (x, y, z+h*.55), .006)
    for k in range(6):
        a = k*2.4+R.random(); b = Vector((x, y, z+h*(.38+.06*k))); d = Vector(ang(a, .75)); f = b+d*h*.42; caule(b, f, .0035)
        for i in range(8): t = .25+.75*i/7; folha(b.lerp(f, t), ang(a+R.uniform(-1.6, 1.6), R.uniform(-.1, .7)), R.uniform(.07, .11), R.uniform(.028, .042), 1, .9, .5, 3)
        for i in range(2): p = b.lerp(f, R.uniform(.4, .95)); L = R.uniform(.05, .08); q = p+Vector((R.uniform(-.012, .012), R.uniform(-.012, .012), -L)); torno(vcg, 'corB', [(.0035, 0), (.0068, -.012), (.0060, -.6*L), (.0025, -.92*L), (0, -L)], 7, p, r=cor('vermelho' if R.random() < .6 else 'verde'))
def perila(x, y, z, h=.42):
    caule((x, y, z), (x, y, z+h), .005, 'oliva')
    for k in range(5):
        for s in range(4): a = s*pi/2+k*.75+R.uniform(-.2, .2); folha((x, y, z+h*(.25+.18*k)), ang(a, .35+.12*k), .13-.015*k, .105-.012*k, 2, .9, .35, 3, cup=.12)
def flores(x, y, z, c, h=.22):
    for k in range(16): folha((x, y, z), ang(k*2.4, R.uniform(.35, 1.2)), R.uniform(.09, .15), R.uniform(.05, .075), 2 if k % 3 else 1, 1., .25, 3)
    for k in range(5):
        a = k*1.3+R.random(); p = Vector((x, y, z)); q = p+Vector(ang(a, 1.15))*h*R.uniform(.9, 1.2); caule(p, q, .0025)
        for i in range(9): d = Vector(ang(i*2.4, R.uniform(-.2, 1.3)))*.026; torno(vcg, 'corF', [(0, 0), (.011, .004), (.014, .009), (.004, .006)], 6, q+d, r=cor(c))
def terra(g, x, y, w, d, z): cx(g, 'terra', (x, y, z), (w, d, .02), .004)
def isopor(x, y, g, w=.58, d=.36, h=.27):   # caixa de isopor com horta
    with T_(TR(x, y, 0, g), obj):
        for s in (-1, 1): cx(obj, 'branco', (s*(w/2-.014), 0, h/2), (.028, d, h), .008); cx(obj, 'branco', (0, s*(d/2-.014), h/2), (w, .028, h), .008)
        terra(obj, 0, 0, w-.05, d-.05, h-.055); plano(obj, 'corF', (w/2-.09, d/2+.001, .03), (-(w-.18), 0, 0), (0, 0, h-.09), rect(1290, 1546, 236, 236))
    return h-.045
def vaso(x, y, z, r, h, c='telha'):
    tn(vcg, c, [(r*.68, 0), (r*.72, .01), (r*.96, h*.80), (r*1.06, h*.80), (r*1.08, h), (r*.96, h), (r*.93, h*.86)], 26, (x, y, z)); torno(vcg, 'corF', [(r*.95, h*.87), (0, h*.89)], 26, (x, y, z), r=cor('terra')); tn(vcg, c, [(r*1.0, 0), (r*1.12, .022), (r*1.08, .022), (r*.98, .006)], 22, (x, y, z)); return z+h*.88
i = 0
for x in (.35, 1.02, 1.69, 2.36, 3.03, 3.70, 4.37):   # horta na mureta da frente
    z = isopor(x, .30, R.uniform(-.03, .03)); k = ('alface', 'pimenta', 'cebola', 'alface', 'perila', 'pimenta', 'cebola')[i]; i += 1
    if k == 'alface': [alface(x+a, .30+b, z) for a in (-.18, 0, .18) for b in (-.08, .08)]
    if k == 'cebola':
        for a in (-.21, -.13, -.05, .04, .13, .21):
            for b in (-.08, .07):
                if x == 1.69 and (a, b) == (.04, .07): fica = vcg; vcg = din('cebola', Matrix.Translation((x+a, .30+b, z))); cebolinha(0, 0, 0); vcg = fica   # o maco que se colhe
                else: cebolinha(x+a, .30+b, z)
    if k == 'pimenta' and x == 1.02:   # tres pimentas maduras para colher
        for n_, (px, dx) in enumerate(((-.15, -.09), (-.15, .06), (.15, .05))):
            q = Vector((x+px+dx, .30+.15, z+.34+.05*n_)); caule((x+px, .30, z+.24), q, .003); g = din(f'pimenta{n_}', Matrix.Translation(q)); tn(g, 'verde', [(.002, .012), (.004, 0), (.0085, -.004)], 8, (0, 0, 0), 'corB'); torno(g, 'corB', [(.0085, -.004), (.0100, -.018), (.0085, -.055), (.0035, -.088), (0, -.095)], 10, r=cor('vermelho'))
    if k == 'pimenta': [pimenteira(x+a, .30, z, .52+R.uniform(0, .14)) for a in (-.15, .15)]
    if k == 'perila': [perila(x+a, .30+b, z, .34+R.uniform(0, .12)) for a, b in ((-.17, .06), (0, -.06), (.17, .05))]
for k, (y, r, h, c) in enumerate(((1.25, .17, .28, 'telha'), (1.75, .13, .22, 'couro'), (2.15, .15, .25, 'telha'), (2.62, .12, .20, 'ardosia'), (3.0, .17, .29, 'vinho'))):   # vasos na direita
    x = X1-.26; z = vaso(x, y, 0, r, h, c); (flores(x, y, z, 'vermelho', .26), pimenteira(x, y, z, .5), flores(x, y, z, 'rosa', .24), perila(x, y, z, .36), pimenteira(x, y, z, .62))[k]
for k, (x, y, z0, r, h, c, f) in enumerate(((-3.50, 5.03, .254, .10, .16, 'telha', 'vermelho'), (-3.14, 5.05, .254, .08, .13, 'marfim', 0), (-2.80, 5.03, .254, .11, .17, 'jeans', 'rosa'), (-2.36, 5.04, .254, .09, .14, 'telha', 'amarelo'), (-1.98, 5.05, .254, .10, .16, 'couro', 0), (-3.42, 5.26, .514, .085, .14, 'couro', 0), (-3.0, 5.27, .514, .085, .14, 'telha', 'laranja'), (-2.5, 5.26, .514, .08, .13, 'ardosia', 0), (-2.08, 5.27, .514, .09, .14, 'telha', 'branco'))):
    z = vaso(x, y, z0, r, h, c)
    if f: flores(x, y, z, f, .17)
    elif k % 2: alface(x, y, z, .9)
    else: perila(x, y, z, .22)
# arvorezinha em bacia grande e trepadeira na mureta esquerda
AX, AY = 4.55, 3.72; z = vaso(AX, AY, 0, .27, .40, 'vinho'); tr = [(AX, AY, z), (AX+.03, AY-.02, z+.35), (AX-.02, AY+.02, z+.72), (AX+.02, AY, z+1.0)]
for (a, b), r in zip(zip(tr, tr[1:]), (.026, .021, .015)): tb(vcg, 'cafe', a, b, r, 8)
for k in range(17):
    a = k*2.4; b = Vector(tr[2]).lerp(Vector(tr[3]), (k % 6)/5) if k > 5 else Vector(tr[1]).lerp(Vector(tr[2]), .5+k/12); f = b+Vector(ang(a, R.uniform(.15, 1.1)))*R.uniform(.34, .56); tb(vcg, 'cafe', b, f, .006, 5)
    for i in range(20): t = .25+.78*R.random(); folha(b.lerp(f, t)+Vector((R.uniform(-.03, .03), R.uniform(-.03, .03), R.uniform(-.02, .03))), ang(R.uniform(0, 6.28), R.uniform(-.4, .8)), R.uniform(.075, .12), R.uniform(.036, .055), 1 if R.random() < .85 else 3, .8, .45, 3)
    if k % 3 == 0: tn(vcg, 'laranja', [(0, -.056), (.022, -.050), (.032, -.030), (.028, -.010), (.010, 0), (0, 0)], 14, f+Vector((0, 0, -.01)), 'corB')
for r_ in range(3):
    p = Vector((X0+.10, 1.05+r_*.95, .28)); vz = vaso(p.x+.10, p.y, 0, .12, .24, 'telha'); p.z = vz; d = Vector((-.10, .1, 1)).normalized()
    for k in range(34):
        n = p+d*.075; n.x = min(max(n.x, X0-.05), X0+.05) if n.z > .5 else n.x-.006; tb(vcg, 'oliva', p, n, .0035, 4); d = (d+Vector((0, R.uniform(-.55, .60)+.12*(r_-1), R.uniform(-.38, .30)-(.9 if n.z > 1.42 else 0)+(.5 if n.z < 1.0 else 0)))).normalized(); p = n
        for _ in range(2): folha(p, ang(R.uniform(-1.4, 1.4), R.uniform(-.5, .7)), R.uniform(.06, .10), R.uniform(.055, .09), 2 if R.random() < .7 else 1, 1.0, .3, 3, cup=.1)
        if k % 8 == 5: torno(vcg, 'corF', [(.004, 0), (.008, .025), (.030, .045), (.033, .046), (.010, .030)], 12, p+Vector((.05, 0, .02)), r=cor('azul' if k % 16 == 5 else 'rosa'))

# ================================================================ A CIDADE
def solo(x, y):
    s = -12+max(-26, min(9, y*.13)); s += 34*math.exp(-(((x+135)/62)**2+((y+95)/70)**2)); return s
def cel(i): return rect(i % 4*512, i//4*512, 512, 512)
ESC = {**{i: (12, 12) for i in range(4)}, 4: (42, 43), 5: (42, 43), 6: (12, 43), 7: (36, 43), 8: (24, 21), 9: (24, 21), 10: (36, 62), 11: (36, 62)}
PONTOS = []   # x, y, z (jogo), tipo (0 rua, 1 aviso vermelho, 2 farol, 3 lanterna)
def parC(o, u, h, c, sub=6.):
    o, u = Vector(o), Vector(u); L = u.length; e = u/L; W, H = ESC[c]; r = cel(c); z = 0; topo = o.z+h
    y = topo
    while y > o.z+.01:
        hh = min(H, y-o.z); x = 0
        while x < L-.01:
            ww = min(W, L-x); div = max(1, min(4, math.ceil(max(ww, hh)/sub))); plano(cid, 'cidade', o+e*x+Vector((0, 0, y-hh-o.z)), e*ww, (0, 0, hh), (r[0], r[3]-(r[3]-r[1])*hh/H, r[0]+(r[2]-r[0])*ww/W, r[3]), div); x += ww
        y -= hh
def predio(x, y, w, d, h, g, c, teto=12, lado=None, perto=0, z0=None):
    """perto: 2 = mureta e tralha no telhado, 1 = tralha simples, 0 = so o volume"""
    global cid
    z = (min(solo(x, y), solo(x+w/2, y), solo(x-w/2, y), solo(x, y+d/2), solo(x, y-d/2))-1 if z0 is None else z0); c2 = c if lado is None else lado; det = perto-9 if perto > 9 else 0
    if det:   # versao detalhada; a antiga vai para um grupo jogado fora, so para gastar os mesmos sorteios (o resto da cidade nao muda)
        real, cid = cid, Grupo('lixo'); predio(x, y, w, d, h, g, c, teto, lado, 2 if (x, y) in PERTO2 else 1, z0); cid = real; VZ_ = vizinhos.vizinho(x, y, w, d, h, g, (c+4*(c == 1 and x > 0)) % 5 if c < 4 else 2, det, z, 'vpiso' if teto == 12 else 'vcimento', 2 if (x, y) == (11.8, -13.8) else None); return VZ_
    with T_(TR(x, y, 0, g), cid):
        P = [(-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)]; m = .8 if perto else 0
        for k in range(4): a, b = P[k], P[(k+1) % 4]; parC((*a, z), (b[0]-a[0], b[1]-a[1], 0), h+m, c if k % 2 == 0 else c2, 6 if perto else 14)
        r = cel(teto); f = min(1, w/14); e_ = .32 if perto else 0; plano(cid, 'cidade', (-w/2+e_, -d/2+e_, z+h), (w-2*e_, 0, 0), (0, d-2*e_, 0), (r[0], r[1], r[0]+(r[2]-r[0])*f, r[1]+(r[3]-r[1])*min(1, d/14)), 4 if perto else 1)
        if perto:
            q = cel(3); q = (q[0]+.002, q[1]+.002, q[0]+.02, q[1]+.006)
            for k in range(4):   # mureta: face interna e topo
                a, b = Vector((*P[k], z+h)), Vector((*P[(k+1) % 4], z+h)); n_ = Vector((-(b-a).y, (b-a).x, 0)).normalized()*.18; plano(cid, 'cidade', b+n_, a-b, (0, 0, m), q); plano(cid, 'cidade', a+Vector((0, 0, m)), b-a, n_, q)
            if w > 7:
                bx, by = R.choice((-1, 1))*(w/2-2.0), R.choice((-1, 1))*(d/2-1.8); r3 = cel(13); s = (3.2, 2.8, 2.4)
                for (o, u) in (((bx-1.6, by-1.4), (3.2, 0)), ((bx+1.6, by-1.4), (0, 2.8)), ((bx+1.6, by+1.4), (-3.2, 0)), ((bx-1.6, by+1.4), (0, -2.8))): plano(cid, 'cidade', (*o, z+h), (*u, 0), (0, 0, 2.4), (r3[0]+.04, r3[1]+.002, r3[0]+.10, r3[1]+.05))
                plano(cid, 'cidade', (bx-1.7, by-1.5, z+h+2.4), (3.4, 0, 0), (0, 3.0, 0), cel(12)); tx, ty = -bx*.8, by*.7; cc = R.choice(('azul', 'azul', 'amarelo')); torno(cid, 'corC', [(.75, .3), (.78, 1.5), (.5, 1.75), (0, 1.8)], 10, (tx, ty, z+h), r=cor(cc))
                if perto > 1:
                    for k in range(4): px = R.uniform(-w/2+.8, w/2-.8); py = R.choice((-1, 1))*(d/2-.6); s = R.uniform(.4, .9); caixa(cid, 'corC', (px, py, z+h+s*.4), (s, .5, s*.8), 0, uvtudo=cor(R.choice(('gelo', 'telha', 'cinza', 'verde', 'onggi'))))
                    if R.random() < .6: yv = -by*.6; [cano(cid, 'corC', (px, yv, z+h), (px, yv, z+h+1.9), .03, 4) for px in (-w*.3, w*.2)]; [plano(cid, 'corC', (-w*.3+.3+k*.75, yv, z+h+.9), (.6, 0, 0), (0, 0, .95), cor(R.choice(('branco', 'rosa', 'jeans', 'marfim')))) for k in range(int(w*.5/.75)-1)]
    return z+h
PERTO2 = {(-11.5, -14.2), (0.2, -14.0), (11.8, -13.8), (-15.2, 2.5), (15.6, 3.0)}; vizinhos.liga(globals())
AV0, AVd = Vector((34, -70)), Vector((.20, -1)).normalized()
def na_avenida(x, y, folga=15): v = Vector((x, y))-AV0; return y < -40 and abs(v.x*AVd.y-v.y*AVd.x) < folga
def livre(x, y): return not (abs(x) < 14 and -9 < y < 20) and not na_avenida(x, y)
# vizinhos imediatos, do outro lado da viela
predio(-11.5, -14.2, 10.5, 9.0, 9.0, .03, 0, 12, perto=11); predio(0.2, -14.0, 10.0, 8.6, 8.2, -.02, 2, 12, perto=11); z = predio(11.8, -13.8, 10.4, 8.4, 6.6, .02, 1, 13, perto=11)
predio(-15.2, 2.5, 9.2, 10.5, 9.6, .02, 3, 12, perto=11); predio(15.6, 3.0, 9.0, 11, 10.2, -.02, 1, 12, perto=11); predio(-13, 15.5, 10, 9, 14.5, 0, 0, 12, perto=11); predio(0, 17.0, 11.5, 8, 12.6, 0, 1, 12, perto=11); predio(13, 16.0, 10, 9, 14.0, 0, 2, 12, perto=11)
# a loja do jogo, na esquina de baixo
gz = solo(11.8, -9.6)-.1; plano(cid, 'viz', (15.95, -9.42, gz+.1), (-8.3, 0, 0), (0, 0, 2.45), rect(0, 1396, 1024, 300), 4); plano(cid, 'viz', (16.1, -8.84, gz+2.62), (-8.6, 0, 0), (0, 0, .84), rect(0, 1312, 1024, 84), 2); caixa(cid, 'vcimento', (11.8, -9.25, gz+3.42), (8.7, .78, .10), 0); caixa(cid, 'vcimento', (11.8, -9.1, gz+.06), (8.8, .9, .16), 0)
plano(cid, 'viz', (2.0, -9.60, solo(2, -9.6)), (-2.6, 0, 0), (0, 0, 1.95*1.25), rect(1024, 1312, 512, 384), 2); vizinhos.viela(solo)
# bairro de casas e vilas
def bairro():
    y = -29.
    while y > -205:
        x = -190.
        while x < 190:
            w, d = R.uniform(8.5, 12), R.uniform(8, 10.5); px, py = x+w/2+R.uniform(0, 2), y+R.uniform(-1.5, 1.5); D = math.hypot(px, py); x += w+R.uniform(1.2, 3.2)+(7 if R.random() < .16 else 0)
            if abs(px) > 34+abs(py)*1.05 or not livre(px, py): continue
            g = .10*math.sin(px*.03+py*.02)+R.uniform(-.05, .05); k = R.random(); s = solo(px, py)
            if k < .13: predio(px, py, w, d*.8, R.uniform(3.2, 6.0), g, R.choice((2, 3)), R.choice((14, 15, 14)), perto=0)
            else:
                h = R.choice((9, 9, 12, 12, 15 if D > 45 else 9)); top = s-1+h
                if D < 75 and top > -2.2: h = max(6, -2.2-s+1)
                predio(px, py, w, d, h, g, R.choice((0, 0, 1, 1, 2, 3)), 12 if R.random() < .72 else 13, perto=10 if D < 58 else 1 if D < 105 else 0)
            if R.random() < .5: PONTOS.extend((round(px+w/2+.8, 1), round(s+5.5, 1), round(-py-d/2, 1), 0))
        y -= R.uniform(11.5, 13)+(6 if R.random() < .25 else 0)
bairro()
for x, y, h in ((-34, 6, 12), (-30, 22, 15), (30, 8, 13), (34, 24, 16), (-22, 34, 17), (2, 34, 16), (24, 36, 17), (-48, 14, 15), (48, 16, 15), (-30, -10, 10), (30.5, -9, 10), (-47, -8, 11), (47, -10, 11)): predio(x, y, 11.5, 10, h, R.uniform(-.08, .08), R.randrange(4), 12, perto=10)
# conjuntos de apartamentos, comercio da avenida e torres ao longe
def bloco(cx_, cy, n, g, h, c):
    for i in range(n): px, py = cx_+math.cos(g)*i*4+math.sin(g)*i*34, cy+math.sin(g)*i*4-math.cos(g)*i*34; predio(px, py, 42, 11.5, h*R.choice((.8, 1, 1, 1.12)), g, c, 13, 6); PONTOS.extend((round(px), round(solo(px, py)+h+3), round(-py), 1)) if i % 2 == 0 else None
for a in ((-95, -238, 4, .15, 43, 4), (-48, -250, 5, .1, 52, 5), (110, -232, 4, -.2, 46, 4), (165, -225, 5, -.25, 43, 5), (-215, -215, 4, .4, 43, 5), (230, -160, 4, -.5, 48, 4), (-20, -430, 5, 0, 70, 4), (60, -470, 4, -.1, 78, 5), (150, -430, 5, -.2, 66, 4), (-120, -450, 4, .2, 60, 5), (260, -380, 5, -.4, 74, 5)): bloco(*a)
for k in range(17):
    t = 18+k*24
    for s in (-1, 1): p = AV0+AVd*t+Vector((-AVd.y, AVd.x))*s*(25+R.uniform(0, 4)); predio(p.x, p.y, 21, 20, R.choice((17, 21, 24, 28, 38)), math.atan2(AVd.y, AVd.x)+pi/2, R.choice((8, 9, 8, 9, 10)), 13)
for k in range(46):
    a = rad(-90+R.uniform(-62, 62)); D = R.uniform(560, 1050); px, py = D*math.cos(a), D*math.sin(a)
    if na_avenida(px, py, 24): continue
    h = R.choice((60, 75, 90, 120, 150, 185)); predio(px, py, R.uniform(26, 40), R.uniform(24, 34), h, a+pi/2, R.choice((10, 11, 4, 5)), 13); PONTOS.extend((round(px), round(solo(px, py)+h+2), round(-py), 1)) if h > 100 else None
# chao, viela, avenida com carros
def malha_chao(raio, n):
    V, F = [], [];
    for i in range(n+1):
        for j in range(n+1): u, v = i/n*2-1, j/n*2-1; x, y = raio*u*abs(u)**.8, raio*v*abs(v)**.8; V.append((x, y, solo(x, y)))
    for i in range(n):
        for j in range(n): a = i*(n+1)+j; F.append((a, a+n+1, a+n+2, a+1))
    cid.add(V, F, [[(0, 0)]*4]*len(F), 'chaoC')
malha_chao(1500, 44)
for t in range(0, 900, 26):
    for s in (-1, 1): p = AV0+AVd*t+Vector((-AVd.y, AVd.x))*s*12.5; PONTOS.extend((round(p.x, 1), round(solo(p.x, p.y)+8, 1), round(-p.y, 1), 0))
for x in range(-70, 71, 14): PONTOS.extend((x, round(solo(x, -8)+5.2, 1), 8.6, 0))
# postes e fios na frente do terraco
for x, y in ((-7.4, -1.7), (7.3, -1.9)):
    s = solo(x, y); tb(cid, 'cinza', (x, y, s), (x, y, -.35), .14, 10, 'corC'); tb(cid, 'galv', (x-.75, y, -.9), (x+.75, y, -.9), .045, 6, 'corC'); tb(cid, 'galv', (x-.75, y, -1.5), (x+.75, y, -1.5), .045, 6, 'corC'); torno(cid, 'corC', [(0, 0), (.24, 0), (.24, .75), (0, .8)], 12, (x+.38, y-.2, -2.9), r=cor('cinza')); caixa(cid, 'corC', (x, y+.15, -3.7), (.4, .25, .6), 0, uvtudo=cor('gelo'))
for k, (dx, z) in enumerate(((-.7, -.86), (-.25, -.86), (.25, -.86), (.7, -.86), (-.6, -1.46), (0, -1.46), (.5, -1.46))): [curva(cid, 'piche', cat(a, b, q, 12), .012, 4, 'corC') for a, b, q in (((-7.4+dx*.2, -1.7+dx*.1, z), (7.3+dx*.2, -1.9+dx*.1, z), .5+.07*k), ((-7.4, -1.7, z), (-36, -4+dx, z-.5), .8), ((7.3, -1.9, z), (36, -5+dx, z-.5), .8))]
curva(obj, 'piche', cat((7.3, -1.9, -.9), (X1+.1, 5.70, 2.24), .35, 14), .007, 5); curva(obj, 'piche', cat((X1+.1, 5.70, 2.24), (.19, QY-.03, 2.56), .22, 14), .007, 5)
# igrejas com cruz vermelha
for x, y in ((-38, -92), (52, -128), (-88, -160), (14, -178), (96, -96)):
    s = solo(x, y); predio(x, y, 9, 13, 13, 0, 3, 13); torno(cid, 'corC', [(1.5, 0), (1.3, 5), (.1, 9.5), (0, 9.5)], 4, (x, y, s+12), r=cor('claro'), giro=pi/4); caixa(luz, 'cruz', (x, y, s+23.2), (.34, .34, 3.4), 0); caixa(luz, 'cruz', (x, y, s+23.8), (2.0, .34, .34), 0)
# morro com a torre e serras ao fundo
def morro(cx_, cy, rx, ry, h, z0, n=30, sem=0., rug=.16):
    V, F = [], []
    for i in range(n+1):
        for j in range(n+1): u, v = i/n*2-1, j/n*2-1; d = math.hypot(u, v); f = max(0, 1-d*d)**1.5; q = 1+rug*2*noise.noise(Vector((u*2.4+sem, v*2.4, 1)))+rug*.6*noise.noise(Vector((u*9+sem, v*9, 2)))+.05*noise.noise(Vector((u*31, v*31, sem))); V.append((cx_+u*rx, cy+v*ry, z0+h*f*q))
    for i in range(n):
        for j in range(n): a = i*(n+1)+j; F.append((a, a+n+1, a+n+2, a+1))
    cid.add(V, F, [[(0, 0)]*4]*len(F), 'mata'); return max(p[2] for p in V)
NX, NY = -355, -560; zt = morro(NX, NY, 340, 260, 112, -40, 54, 3., .07); zt -= 4
tn(cid, 'claro', [(7, 0), (5.2, 3), (4.4, 62), (4.4, 66)], 16, (NX, NY, zt), 'corC'); tn(cid, 'gelo', [(4.5, 62), (13, 70), (14, 72), (14, 78), (12, 82), (12, 86), (7, 90), (5, 92)], 24, (NX, NY, zt), 'corC'); torno(luz, 'torre', [(14.2, 72.5), (14.2, 76.5)], 24, (NX, NY, zt)); torno(luz, 'torre', [(12.2, 82.8), (12.2, 85)], 24, (NX, NY, zt)); torno(luz, 'torre', [(4.8, 20), (4.6, 58)], 12, (NX, NY, zt))
tn(cid, 'laranja', [(2.4, 92), (1.8, 118), (.8, 120), (.5, 146), (0, 147)], 8, (NX, NY, zt), 'corC'); PONTOS += [NX, round(zt+148), -NY, 1]
for k, a in enumerate(range(-200, 25, 14)): D = 2300+R.uniform(-250, 250); morro(D*math.cos(rad(a)), D*math.sin(rad(a)), R.uniform(520, 800), R.uniform(300, 460), R.uniform(150, 265), -60, 26, k*3.7, .15)

# ================================================================ OBJETOS, UV, CEU
def sway(o, g, nome='SW'):
    l = o.data.uv_layers.new(name=nome); n = len(o.data.loops); vi = np.empty(n, 'i'); o.data.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.array(g.sw if nome == 'SW' else g.p2, 'f')[vi].ravel())
GR = [g for g in (room, obj, vcg, fol, pan, cid, tri, luz) if g.v]; obs = {g.nome: g.objeto() for g in GR}
dins = {}
for n, (g, M_, some) in DIN.items(): o = dins[n] = g.objeto(); o.matrix_world = M_; o.hide_render = some
if pan.v: sway(obs['panos'], pan); sway(obs['panos'], pan, 'P2'); obs['panos']['pecas'] = [float(v) for v in pan.pecas]
sway(obs['folhas'], fol); [p.data.set_sharp_from_angle(angle=pi) for p in (obs.get('panos'), obs['folhas']) if p]
print('TRIS', {n: sum(len(p.vertices)-2 for p in o.data.polygons) for n, o in obs.items()}, 'pontos', len(PONTOS)//4, 'bulbos', len(BULBOS)//3, flush=True)
def ativa(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
w = bpy.data.worlds.new('w'); cena.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{CACHE}/ceu.hdr'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, -GIRO); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value = CEU
cena.render.engine = 'CYCLES'; c = cena.cycles; c.samples = SPP; c.max_bounces = 6; c.diffuse_bounces = 4; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.use_adaptive_sampling = False; cena.frame_set(1)
if MODO in ('foto', 'rapido'):
    c.use_denoising = True; cena.render.resolution_x, cena.render.resolution_y = 800, 450; cena.view_settings.view_transform = 'AgX'; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); cena.collection.objects.link(cam); cena.camera = cam; cam.data.lens = 22; cam.data.clip_end = 5000; cam.data.clip_start = .05
    for n, p, a in (('geral', (3.9, 6.6, 1.75), (-1.2, .2, .75)), ('cidade', (-.9, 3.4, 1.62), (-.3, -10, .4)), ('quarto', (1.6, 1.0, 1.6), (-2.1, 6, 1.35)), ('mesa', (.7, 1.6, 1.25), (2.3, 3.1, .5)), ('baixo', (2.5, .10, 1.62), (6, -14, -7))):
        cam.location = p; cam.rotation_euler = (Vector(a)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cena.render.filepath = f'{ARTE}/foto_{n}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print(n, f'{time.time()-t0:.0f}s', flush=True)
    sys.exit()

# ================================================================ LUZ GRAVADA
bk = cena.render.bake; bk.use_pass_direct = bk.use_pass_indirect = True; bk.use_pass_color = False; bk.margin = 14; bk.margin_type = 'EXTEND'; ALC = 6.
for n in ('room', 'obj'):
    o = obs[n]; ativa(o); md = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True; bpy.ops.object.modifier_apply(modifier='wn'); l = o.data.uv_layers.new(name='LM'); o.data.uv_layers.active = l
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=rad(60), margin_method='FRACTION', island_margin=.0016, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
def assar(n, tam):
    o = obs[n]; img = bpy.data.images.new('LM_'+n, tam, tam, float_buffer=True, is_data=True)
    for m in o.data.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; t.name = 'BK'; m.node_tree.nodes.active = t; t.select = True
    ativa(o); bpy.ops.object.bake(type='DIFFUSE')
    for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['BK'])
    a = np.empty(tam*tam*4, 'f'); img.pixels.foreach_get(a); return a.reshape(tam, tam, 4)[::-1, :, :3], img
LMAPA = {}
for n in ('room', 'obj'):
    c.samples = SPP*(3 if n == 'room' else 2) if SPP > 8 else SPP; t0 = time.time(); a, img = assar(n, TAM); b = limpar(img, TAM); LMAPA[n] = b.reshape(TAM, TAM, -1)[:, :, :3].mean(2)
    v = np.sqrt(np.clip(b/ALC, 0, 1))*255+np.random.default_rng(1).uniform(-.5, .5, b.shape); Image.fromarray(np.clip(v+.5, 0, 255).astype('u1')).save(f'{SAIDA}/te_lm_{n}.webp', quality=92, method=5); print('LM', n, 'media', b.mean(), 'p99', np.percentile(b, 99), f'{time.time()-t0:.0f}s', flush=True)
def chanfros(o, mapa):   # o chanfro e fino demais para o lightmap: usa a luz da borda da face vizinha mais clara (a maior pode estar escondida, preta)
    me = o.data; uv = me.uv_layers['LM'].data; dono = {}
    for p in me.polygons:
        for v in p.vertices: dono.setdefault(v, []).append(p.index)
    area = [p.area for p in me.polygons]; novo = {}
    for p in me.polygons:
        viz = {q for v in p.vertices for q in dono[v] if q != p.index and area[q] >= area[p.index]*3}
        lados = [(me.vertices[a].co-me.vertices[b].co).length for a, b in p.edge_keys]
        if not viz or min(lados) > .02: continue
        melhor = (-1, None)
        for g in viz:
          G = me.polygons[g]; pt = [(me.vertices[me.loops[l].vertex_index].co, Vector(uv[l].uv)) for l in G.loop_indices]; c = sum((q[1] for q in pt), Vector((0, 0)))/len(pt)
          r = {}
          for l in p.loop_indices: co = me.vertices[me.loops[l].vertex_index].co; q = min(pt, key=lambda t: (t[0]-co).length_squared)[1]; r[l] = q+(c-q)*.06
          luz_ = min(mapa[min(TAM-1, max(0, int((1-q.y)*TAM))), min(TAM-1, max(0, int(q.x*TAM)))] for q in r.values())
          if luz_ > melhor[0]: melhor = (luz_, r)
        novo.update(melhor[1])
    for l, q in novo.items(): uv[l].uv = q
    print('chanfros', o.name, len(novo))
[chanfros(obs[n], LMAPA[n]) for n in ('room', 'obj')]
def lampadas(on): bpy.data.materials['lamp'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = EMIT['lamp'][1]*on
# segunda gravacao, com as lampadas apagadas: o jogo soma as duas partes para acender, apagar e anoitecer
lampadas(0); bk.margin = 7; c.samples = SPP
for n in ('room', 'obj'):
    t0 = time.time(); a, img = assar(n, TAM//2); b = limpar(img, TAM//2); v = np.sqrt(np.clip(b/ALC, 0, 1))*255+np.random.default_rng(1).uniform(-.5, .5, b.shape); Image.fromarray(np.clip(v+.5, 0, 255).astype('u1')).save(f'{SAIDA}/te_lc_{n}.webp', quality=92, method=5); print('LM ceu', n, 'media', b.mean(), f'{time.time()-t0:.0f}s', flush=True)
bk.target = 'VERTEX_COLORS'
def suaviza(o, v, voltas):   # tira o granulado entre vertices vizinhos com normal parecida
    me = o.data; e = np.empty(len(me.edges)*2, 'i'); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); nn = np.empty(len(me.vertices)*3, 'f'); me.vertices.foreach_get('normal', nn); nn = nn.reshape(-1, 3)
    w = np.clip((nn[e[:, 0]]*nn[e[:, 1]]).sum(1)*2-1, 0, 1)[:, None]
    for i in range(voltas):   # vertice enterrado em outra peca (preto) copia o vizinho
        k = np.where(v.sum(1, keepdims=True) < .02, .02, 1.); s = v*k; p = k*1.; a, b = e[:, 0], e[:, 1]; np.add.at(s, a, v[b]*w*k[b]); np.add.at(s, b, v[a]*w*k[a]); np.add.at(p, a, w*k[b]); np.add.at(p, b, w*k[a]); v = s/p
    return v
for n, amostras, nome, on in [(n, a, nome, on) for nome, on in (('Col', 1), ('Ceu', 0)) for n, a in (('vcg', SPP*3), ('folhas', SPP*2), ('panos', SPP*3), ('cid', SPP), ('tri', SPP)) if on or n not in ('cid', 'tri')]:
    obs['tri'].hide_render = n == 'cid'
    lampadas(on); o = obs[n]; ca = o.data.color_attributes.new(nome, 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca; c.samples = max(96 if n != 'tri' else 64, amostras) if SPP > 8 else SPP; ativa(o); t0 = time.time(); bpy.ops.object.bake(type='DIFFUSE'); a = np.empty(len(ca.data)*4, 'f'); ca.data.foreach_get('color', a); a = a.reshape(-1, 4)
    a[:, :3] = suaviza(o, np.clip(a[:, :3], 0, ALC), {'vcg': 7, 'panos': 10, 'folhas': 1, 'cid': 3, 'tri': 1}[n]); print('VC', nome, n, len(a), 'media', a[:, :3].mean(), 'p99', np.percentile(a[:, :3], 99), f'{time.time()-t0:.0f}s', flush=True); a[:, :3] = a[:, :3]/ALC
    if n in ('cid', 'tri'):
        for i, j, t in (cid if n == 'cid' else tri).tt: a[i:j, :3] *= t   # cor de cada predio
    a[:, :3] = np.clip(a[:, :3], 0, 1); a[:, 3] = 1; ca.data.foreach_set('color', a.ravel())
# postes da viela e janelas, sem o ceu: vai no alfa, para continuar aceso quando anoitece
nt.nodes['Background'].inputs[1].default_value = 0; lampadas(0); LZ = []
for x in range(-70, 71, 14):
    q = bpy.data.lights.new('rua', 'POINT'); q.energy = 170; q.shadow_soft_size = .2; b = bpy.data.objects.new('rua', q); b.location = (x, -8.5, solo(x, -9)+5.2); cena.collection.objects.link(b); LZ.append(b)
for n, g in (('cid', cid), ('tri', tri)):
    o = obs[n]; obs['tri'].hide_render = n == 'cid'; ca = o.data.color_attributes.new('Rua', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = ca; ativa(o); bpy.ops.object.bake(type='DIFFUSE'); a = np.empty(len(ca.data)*4, 'f'); ca.data.foreach_get('color', a); r = suaviza(o, np.clip(a.reshape(-1, 4)[:, :3], 0, ALC), 2).mean(1)/ALC
    for i, j, t in g.tt: r[i:j] *= sum(t)/3
    co = o.data.color_attributes['Col']; a = np.empty(len(co.data)*4, 'f'); co.data.foreach_get('color', a); a = a.reshape(-1, 4); a[:, 3] = np.clip(r, 0, 1); co.data.foreach_set('color', a.ravel()); o.data.color_attributes.remove(o.data.color_attributes['Rua']); print('RUA', r.mean(), r.max(), flush=True)
[bpy.data.objects.remove(b) for b in LZ]; ativa(obs['cid']); obs['tri'].select_set(True); bpy.ops.object.join(); del obs['tri']
for n in ('vcg', 'folhas', 'panos', 'cid'): o = obs[n].data; o.color_attributes.active_color = o.color_attributes['Col']; o.color_attributes.render_color_index = o.color_attributes.find('Col')
for o in [*obs.values(), *dins.values()]:
    o.hide_render = False
    for m in o.data.materials:
        for nd in [x for x in m.node_tree.nodes if x.type == 'TEX_IMAGE']: m.node_tree.nodes.remove(nd)
        m.use_backface_culling = True
obs['cid']['pontos'] = [float(v) for v in PONTOS]; obs['luz']['bulbos'] = [float(v) for v in BULBOS]
for n, M_ in [*((n, d[1]) for n, d in DIN.items()), *PIVO.items()]: p = M_.translation; obs['luz']['piv_'+n] = [round(v, 4) for v in (p.x, p.z, -p.y, M_.to_euler().z)]   # posicao no jogo e giro
for n, q in (('atlasT', 2048), ('cidade', 2048), ('cidade_l', 1024), ('viz', 2048), ('viz_l', 1024)): Image.open(f'{ARTE}/{n}.png').convert('RGB').resize((q, q), Image.LANCZOS).save(f'{SAIDA}/te_{n}.webp', quality=86, method=5)
bpy.ops.export_scene.gltf(filepath=f'{ARTE}/terraco.glb', export_format='GLB', export_yup=True, export_extras=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_active_vertex_color_when_no_material=True, export_animations=False, export_texcoords=True, export_normals=True)
print('OK', os.path.getsize(f'{ARTE}/terraco.glb'), 'GIRO', GIRO)
