"""Predios vizinhos vistos de perto do terraco: paredes de foto, janelas fundas, varandas, tubos, telhados com tralha, viela.
   Usado por terraco.py: vizinhos.liga(globals()). Cada parede e feita num sistema local: x ao longo dela, -y para fora, z para cima."""
import math, random
from mathutils import Vector
RV = random.Random(5); G = {}
def liga(g): G.update(g)
def __getattr__(n): raise AttributeError(n)
ESTILO = [('vtijolo', (1.10, .92, .86)), ('vtijolo', (1.75, 1.45, 1.15)), ('vreboco', (.92, .86, .74)), ('vreboco', (1.12, 1.16, 1.14)), ('vtijolo', (2.5, 2.5, 2.35))]
JG = ((0, 2, 4, 6, 7), (1, 3, 5)); JP = ((0, 2, 4, 6), (1, 3, 5, 7))
def jg(i): return G['rect'](i % 4*512, i//4*336, 512, 336)
def jp(i): return G['rect'](i*256, 672, 256, 256)
def sac(i): return G['rect'](i*1024, 928, 1024, 384)
def cv(x, y, w, h): return G['rect'](x, y, w, h)
class tom:   # cor multiplicada na luz gravada de tudo o que for criado no bloco
    def __init__(s, t): s.t = t
    def __enter__(s): s.k = len(G['cid'].v)
    def __exit__(s, *a): G['cid'].tt.append((s.k, len(G['cid'].v), s.t))
def pl(m, o, u, v, r=None, div=1, uv0=None, g='cid'):   # paredes e lajes em cid; o que fica preso nelas em tri, gravado a parte (senao suja a luz da parede)
    c = G[g]; k = len(c.uv); G['plano'](c, m, o, u, v, r, div)
    if uv0: c.uv[k:] = [[(p[0]+uv0[0], p[1]+uv0[1]) for p in q] for q in c.uv[k:]]
def NO(M): return G['T_'](M, G['cid'], G['tri'])
def bx(m, c, t, bev=0, cor=None): G['caixa'](G['tri'], m, c, t, bev, uvtudo=G['cor'](cor) if cor else None)
def tb(c, a, b, r, s=6): G['tb'](G['tri'], c, a, b, r, s, 'corC')
def tn(c, p, s, o): G['torno'](G['tri'], 'corC', p, s, o, r=G['cor'](c))
def visivel(p, n):   # a face olha para algum ponto do terraco?
    return max((x-p.x)*n.x+(y-p.y)*n.y for x in (-6, 6) for y in (-1.4, 9)) > 0
def ar(x, y, z, g=0):   # condensadora: frente em -y
    with NO(G['TR'](x, y, z, g)):
        w, d, h = .82, .30, .60; pl('viz', (-w/2, -d/2, 0), (w, 0, 0), (0, 0, h), cv(0, 1696, 256, 192), g='tri'); pl('viz', (w/2, -d/2, 0), (0, d, 0), (0, 0, h), cv(0, 1888, 128, 160), g='tri'); pl('viz', (-w/2, d/2, 0), (0, -d, 0), (0, 0, h), cv(0, 1888, 128, 160), g='tri'); pl('viz', (w/2, d/2, 0), (-w, 0, 0), (0, 0, h), cv(0, 1888, 256, 160), g='tri'); pl('viz', (-w/2, -d/2, h), (w, 0, 0), (0, d, 0), cv(200, 1720, 6, 20), g='tri')
        for q in (-.3, .3): bx('corC', (q, 0, -.05), (.05, d+.04, .10), 0, 'galv')
def muro(L, H, base, m, t, det, vaos_, pe=2.9):
    """parede no sistema local, de z = base ate H; vaos_(j, z0) devolve os vaos do andar j: (s0, s1, z0, z1, tipo)"""
    zt = H; j = 0
    while zt > base+.01:
        zb = max(base, zt-pe) if zt-pe > base+1.2 else base; V = vaos_(j, zb) if zt-zb > 2.3 else []; F = V if det > 1 else []
        with tom(t):
            zs = sorted({zb, zt, *[f[2] for f in F], *[f[3] for f in F]}); xs = sorted({0, L, *[f[0] for f in F], *[f[1] for f in F]})
            for c, d in zip(zs, zs[1:]):
                a = 0
                for i, b in enumerate(xs[1:]):   # junta os pedacos lisos ate o proximo vao (max 3 m)
                    furo = any(f[0] <= a+1e-4 and b <= f[1]+1e-4 and f[2] <= c+1e-4 and d <= f[3]+1e-4 for f in F); prox = xs[i+2] if i+2 < len(xs) else None
                    if furo: a = b; continue
                    if prox and prox-a < 3.2 and not any(f[0] <= b+1e-4 and prox <= f[1]+1e-4 and f[2] <= c+1e-4 and d <= f[3]+1e-4 for f in F): continue
                    pl(m, (a, 0, c), (b-a, 0, 0), (0, 0, d-c), None, max(1, min(3, math.ceil(max(b-a, d-c)/1.7))) if det > 1 else max(1, min(3, math.ceil(max(b-a, d-c)/3))), (a, c)); a = b
            for s0, s1, z0, z1, k in F:
                if k == 'S': continue
                p = .15
                for o, u, v in (((s0, 0, z0), (0, p, 0), (0, 0, z1-z0)), ((s1, p, z0), (0, -p, 0), (0, 0, z1-z0)), ((s0, p, z1), (s1-s0, 0, 0), (0, -p, 0)), ((s0, 0, z0), (s1-s0, 0, 0), (0, p, 0))): pl(m, o, u, v)
        for s0, s1, z0, z1, k in V:
            w, h = s1-s0, z1-z0; on = RV.random() < .42; q = .14 if det > 1 else -.03
            if k == 'S':
                r = sac(int(on)); d = .55; e = (r[2]-r[0])/6; pl('viz', (s0, -d, z0), (w, 0, 0), (0, 0, h), r)
                for o, u in (((s0, 0, z0), (0, -d, 0)), ((s1, -d, z0), (0, d, 0))): pl('viz', o, u, (0, 0, h), (r[0]+e, r[1], r[0]+e*2, r[3]))
                for z, e2 in ((z0-.09, .10), (z1+.07, .14)): bx('vcimento', ((s0+s1)/2, -d/2-.02, z), (w+e2, d+e2, .16 if e2 < .12 else .13))
                if det > 1: [tb('galv', (s0+.1+i*(w-.2)/2, -.02, z0-.6), (s0+.1+i*(w-.2)/2, -d+.05, z0-.16), .02, 4) for i in range(3)]
            else:
                pl('viz', (s0, q, z0), (w, 0, 0), (0, 0, h), jp(RV.choice(JP[not on])) if k == 'P' else jg(RV.choice(JG[not on])))
                if det > 1: bx('vcimento', ((s0+s1)/2, -.03, z0-.03), (w+.18, .20, .07)); bx('vcimento', ((s0+s1)/2, -.05, z1+.10), (w+.26, .22, .06)) if k == 'G' and j % 2 == 0 else None
                if det > 1 and RV.random() < .42 and s0 > 1: ar(s0-.30, -.24, z0-.72+RV.uniform(-.05, .15)); tb('gelo', (s0-.1, -.10, z0-.2), (s0+.04, -.05, z0+.12), .022, 5)
        if det > 1 or j < 3: bx('vcimento', (L/2, -.02, zb+.02), (L+.10, .12, .16))
        zt = zb; j += 1
def fachada(L, H, base, est, det, terreo=True, tel=1.0):
    m, t = ESTILO[est]; n = max(1, int(L/3.05)); bw = L/n; col = [RV.choice('GGPPSD' if det > 1 else 'GGPD') for _ in range(n)]
    if col.count('S') > 1: col = ['G' if k == 'S' and i != col.index('S') else k for i, k in enumerate(col)]
    def vaos(j, zb):
        if not terreo and zb <= base+.1: return []
        r = []
        for i, k in enumerate(col):
            c = bw*(i+.5)
            if k == 'G': r.append((c-1.08, c+1.08, zb+.95, zb+2.37, 'G'))
            elif k == 'P': r.append((c-.45, c+.45, zb+1.35, zb+2.25, 'P'))
            elif k == 'D': r += [(c-1.15, c-.25, zb+1.30, zb+2.20, 'P'), (c+.35, c+1.25, zb+1.30, zb+2.20, 'P')]
            else: r.append((c-1.38, c+1.38, zb+.45, zb+2.35, 'S'))
        return r
    muro(L, H, base, m, t, det, vaos)
    with tom(t): pl(m, (0, 0, H), (L, 0, 0), (0, 0, tel), None, 2, (0, H))   # platibanda
    if det > 1:
        for s in (.22, L-.22): tb('cinza', (s, -.09, base), (s, -.09, H+.1), .045, 6); [bx('corC', (s, -.05, H-.6-1.45*k), (.13, .10, .04), 0, 'galv') for k in range(5)]
        if n > 1:
            s = bw*RV.randint(1, n-1)+.18; tb('amarelo', (s, -.07, base+.5), (s, -.07, H-.8), .020, 5); k = 0
            while H-1.0-2.9*k > base+1: z = H-1.0-2.9*k; q = RV.choice((-1, 1))*RV.uniform(.5, 1.0); tb('amarelo', (s, -.07, z), (s+q, -.07, z), .014, 5); tb('amarelo', (s+q, -.07, z), (s+q, .02, z-.0), .014, 5); k += 1
            tb('piche', (s-.4, -.04, base+2), (s-.4, -.04, H+.3), .014, 4)
def folhagem(x, y, z, r, cor):
    V, F, c = [], [], G['tri']; a = 8; q = [(0, -.2), (.75, .1), (1, .6), (.7, 1.1), (0, 1.35)]
    for u, h in q:
        for i in range(a): k = r*RV.uniform(.72, 1.25); g = 6.283*(i+RV.uniform(-.3, .3))/a; V.append((x+u*k*math.cos(g), y+u*k*math.sin(g), z+h*r*RV.uniform(.85, 1.2)))
    F = [(j*a+i, j*a+(i+1) % a, (j+1)*a+(i+1) % a, (j+1)*a+i) for j in range(len(q)-1) for i in range(a)]; u = G['cor'](cor); u = ((u[0]+u[2])/2, (u[1]+u[3])/2); c.add(V, F, [[u]*4]*len(F), 'corC')
def telhado(w, d, z, det, piso, est):
    """tudo o que fica em cima da laje, no sistema do predio (centro em 0,0)"""
    m, t = ESTILO[est]; e = .16; W, D = w/2-e, d/2-e
    with tom((.9, 1, .95) if piso == 'vpiso' else (.62, .62, .64)): pl(piso, (-W, -D, z), (2*W, 0, 0), (0, 2*D, 0), None, 6 if det > 1 else 3)
    P = [(-W, -D), (W, -D), (W, D), (-W, D)]
    with tom(tuple(q*.9 for q in t)):
        for k in range(4): a, b = Vector((*P[k], z)), Vector((*P[(k+1) % 4], z)); pl(m, b, a-b, (0, 0, 1.0), None, 3 if det > 1 else 1)
    for (cx, cy, a, b) in ((0, -d/2+e/2, w+.10, .26), (0, d/2-e/2, w+.10, .26), (-w/2+e/2, 0, .26, d-.2), (w/2-e/2, 0, .26, d-.2)): bx('vcimento', (cx, cy, z+1.03), (a, b, .07))
    # casinha da escada
    sx, sy = RV.choice((-1, 1)), RV.choice((-1, 1)); X, Y, a, b, h = sx*(W-1.75), sy*(D-1.6), 3.3, 3.0, 2.5
    for (o, g, L) in (((X-a/2, Y-b/2), 0, a), ((X+a/2, Y-b/2), 90, b), ((X+a/2, Y+b/2), 180, a), ((X-a/2, Y+b/2), 270, b)):
        with NO(G['TR'](o[0], o[1], z, math.radians(g))):
            with tom(t if RV.random() < .5 else (1.0, .98, .92)): pl(m if est > 1 else 'vreboco', (0, 0, 0), (L, 0, 0), (0, 0, h), None, 3 if det > 1 else 1)
            if g in (0, 180): pl('viz', (L*.55, -.025, .02), (.86, 0, 0), (0, 0, 1.95), cv(1536+192*(est % 2), 1312, 192, 384)); pl('viz', (L*.10, -.025, 1.0), (.9, 0, 0), (0, 0, .85), jp(RV.choice((2, 4, 1)))); pl('viz', (L*.5, -.02, 2.12), (1.2, -.0, 0), (0, 0, .12), cv(0, 1888, 256, 60)); pl('viz', (L*.5, -.80, 2.06), (1.2, 0, 0), (0, .80, .22), cv(256, 1696, 352, 200)); pl('viz', (L*.5+1.2, -.80, 2.05), (-1.2, 0, 0), (0, .80, .22), cv(256, 1696, 352, 200))
    bx('vcimento', (X, Y, z+h+.07), (a+.5, b+.5, .15)); pl(piso, (X-a/2-.2, Y-b/2-.2, z+h+.17), (a+.4, 0, 0), (0, b+.4, 0), None, 2)
    # caixa d'agua sobre base
    tx, ty = -sx*(W-1.3), sy*(D-1.2)
    if RV.random() < .62: bx('vcimento', (tx, ty, z+.15), (1.7, 1.7, .30)); G['base'].torno(G['tri'], 'viz', [(.72, z+.3), (.74, z+.7), (.78, z+.75), (.78, z+1.2), (.74, z+1.25), (.74, z+1.75)], 14, (tx, ty, 0), r=(lambda q: (q[2], q[1], q[0], q[3]))(cv(608, 1696, 352, 352))); tn('azul', [(.74, z+1.75), (.45, z+1.98), (.22, z+2.0), (.22, z+2.06), (0, z+2.07)], 14, (tx, ty, 0))
    else: [tb('galv', (tx+i*.5, ty+j*.5, z), (tx+i*.5, ty+j*.5, z+.7), .035, 5) for i in (-1, 1) for j in (-1, 1)]; bx('corC', (tx, ty, z+.72), (1.3, 1.3, .05), 0, 'galv'); tn('amarelo', [(.62, z+.75), (.66, z+1.0), (.62, z+1.05), (.66, z+1.35), (.62, z+1.4), (.64, z+1.8), (.35, z+2.0), (.18, z+2.0), (.18, z+2.07), (0, z+2.08)], 14, (tx, ty, 0))
    tb('galv', (tx, ty-sy*.8, z+.35), (tx, ty-sy*2.6, z+.06), .025, 5); tb('galv', (tx, ty-sy*2.6, z+.06), (X, ty-sy*2.6, z+.06), .025, 5)
    if det < 2: [ar(RV.uniform(-W+1, W-1), -sy*(D-.35), z+.1, RV.choice((0, math.pi))) for _ in range(2)]; folhagem(-sx*(W-.5), 0, z+.3, .4, 'oliva'); return
    # varal com roupa, vasos, antenas, painel, jarros, estrado: cada coisa no seu canto
    vy = -sy*(D-1.5); x0, x1 = -W+1.0, W-1.0
    for x in (x0, x1): tb('galv', (x, vy, z), (x, vy, z+1.95), .025, 6); tb('galv', (x, vy-.3, z+1.9), (x, vy+.3, z+1.9), .016, 5)
    ro = [cv(0, 0, 1024, 1024), cv(1024, 0, 512, 512), cv(1536, 0, 512, 512), cv(1024, 512, 512, 512), G['cor']('branco'), G['cor']('jeans'), G['cor']('rosa'), G['cor']('marinho')]
    for q in (-.27, .27):
        tb('gelo', (x0, vy+q, z+1.91), (x1, vy+q, z+1.91), .006, 4); x = x0+.3+RV.random()
        while x < x1-1.2:
            r = RV.choice(ro); l = RV.uniform(1.1, 1.5) if r is ro[0] else RV.uniform(.45, .75); hh = RV.uniform(.7, 1.0)+(.35 if r is ro[0] else 0); y = vy+q; k = RV.uniform(-.10, .10)
            pl('corC', (x, y+k, z+1.90-hh), (l, 0, 0), (0, -k, hh), r, 3, g='tri'); pl('corC', (x+l, y+k+.004, z+1.90-hh), (-l, 0, 0), (0, -k, hh), r, 3, g='tri'); x += l+RV.uniform(.06, .8)
    for k in range(RV.randint(5, 8)):   # horta de vasos e caixas junto a mureta
        x = -sx*(W-.35); y = -sy*(D-2.6)+sy*k*.52
        if abs(y-ty) < 1.2: break
        if RV.random() < .5: tn(RV.choice(('telha', 'vinho', 'onggi', 'cinza')), [(.13, z), (.19, z+.28), (.20, z+.30), (.17, z+.27), (0, z+.26)], 9, (x, y, 0)); folhagem(x, y, z+.32, RV.uniform(.20, .34), RV.choice(('oliva', 'verde', 'musgo', 'folha' if False else 'verdeE')))
        else: bx('corC', (x, y, z+.14), (.42, .46, .28), .01, 'gelo'); folhagem(x, y, z+.28, RV.uniform(.18, .26), RV.choice(('oliva', 'menta', 'verde')))
    ax, ay = X+sx*1.2, Y-sy*1.1; zz = z+h+.15; tb('galv', (ax, ay, zz), (ax, ay, zz+2.3), .022, 5); tb('galv', (ax-.6, ay, zz+2.1), (ax+.6, ay, zz+2.1), .012, 4); [tb('galv', (ax-.55+.22*i, ay-.34+.03*i, zz+2.1), (ax-.55+.22*i, ay+.34-.03*i, zz+2.1), .008, 4) for i in range(6)]
    with NO(G['TR'](X-sx*1.0, Y+sy*.3, zz+.55, RV.uniform(-.6, .6)) @ G['Matrix'].Rotation(math.radians(58), 4, 'X')): tn('gelo', [(0, 0), (.22, .03), (.40, .11), (.42, .12), (.40, .13), (.22, .05), (0, .02)], 14, (0, 0, 0)); tb('cinza', (0, -.38, .10), (0, 0, .42), .012, 4)
    tb('galv', (X-sx*1.0, Y+sy*.3, zz), (X-sx*1.0, Y+sy*.3, zz+.55), .025, 5)
    k = RV.random(); mx, my = -sx*.4, sy*(D-1.0)
    if k < .4:   # painel solar inclinado
        for i in range(3): o = (mx-1.6+i*1.08, my-.9, z+.35); pl('viz', o, (1.02, 0, 0), (0, 1.45, .75), cv(1568, 1696, 352, 352), g='tri'); pl('corC', (o[0]+1.02, o[1], o[2]-.02), (-1.02, 0, 0), (0, 1.45, .75), G['cor']('cinza'), g='tri')
        [tb('galv', (mx-1.5+i*3, my+j, z), (mx-1.5+i*3, my+j, z+.35+(j+.9)*.5), .025, 4) for i in (0, 1) for j in (-.8, .45)]
    else:
        for i in range(3): r = RV.uniform(.20, .30); tn('onggi', [(r*.6, z), (r, z+r*1.0), (r*.95, z+r*1.7), (r*.7, z+r*2.1), (r*.85, z+r*2.15), (.05, z+r*2.5), (0, z+r*2.5)], 12, (mx-1.0+i*.72, my+.3, 0))
        bx('corC', (mx+1.4, my, z+.32), (1.7, 1.2, .07), .01, 'couro'); [bx('corC', (mx+1.4+i*.7, my+j*.45, z+.14), (.08, .08, .30), 0, 'cafe') for i in (-1, 1) for j in (-1, 1)]; bx('corC', (mx+1.1, my, z+.42), (.45, .45, .12), .03, 'rosa')
    ar(X-sx*2.2, Y+sy*.9, z+.1, math.pi/2); ar(X-sx*2.2, Y-sy*.1, z+.1, math.pi/2)
    for i in range(3): s = RV.uniform(.3, .55); bx('corC', (RV.uniform(-1.5, 1.5), RV.uniform(-1, 1)*.8, z+s*.35), (s, s*.8, s*.7), .01, RV.choice(('creme', 'couro', 'azul', 'cinza', 'vermelho')))
def vizinho(x, y, w, d, h, g, est, det, z0, piso='vpiso', loja=None):
    """predio com fachadas; z0 = chao; o topo da laje fica em z0+h"""
    with NO(G['TR'](x, y, 0, g)):
        P = [(-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)]
        for k in range(4):
            a, b = Vector(P[k]), Vector(P[(k+1) % 4]); L = (b-a).length; e = (b-a)/L; M = G['cid'].T; n = (M.to_3x3() @ Vector((e.y, -e.x, 0))); p = M @ Vector((*((a+b)/2), 0))
            with NO(G['TR'](a.x, a.y, 0, math.atan2(e.y, e.x))):
                if visivel(p, n): fachada(L, z0+h, z0, est, det, loja != k)
                else: pl(ESTILO[est][0], (0, 0, z0), (L, 0, 0), (0, 0, h+1.0))
        telhado(w, d, z0+h, det, piso, est)
    return z0+h
def carro(x, y, z, g, cor):
    with NO(G['TR'](x, y, z, g)):
        bx('corC', (0, 0, .55), (4.2, 1.72, .52), .16, cor); V = [(-1.45, -.80, .78), (1.05, -.80, .78), (1.05, .80, .78), (-1.45, .80, .78), (-1.05, -.62, 1.36), (.35, -.62, 1.36), (.35, .62, 1.36), (-1.05, .62, 1.36)]
        u = [G['cor'](k) for k in ('preto', cor)]; u = [((q[0]+q[2])/2, (q[1]+q[3])/2) for q in u]; F = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]; G['tri'].add(V, F, [[u[i == 4]]*4 for i in range(5)], 'corC'); bx('corC', (-.35, 0, 1.38), (1.36, 1.22, .04), .01, cor)
        for i in (-1.3, 1.3):
            for j in (-.80, .80): tb('preto', (i, j-.1, .32), (i, j+.1, .32), .32, 12); tb('galv', (i, j-.11, .32), (i, j+.11, .32), .17, 8)
        for j in (-.6, .6): bx('corC', (2.09, j, .62), (.06, .34, .14), .02, 'claro'); bx('corC', (-2.09, j, .66), (.06, .34, .14), .02, 'vermelho')
def viela(solo):
    for i in range(14):   # asfalto, sarjeta e faixa
        x = -56+i*8; za, zb = solo(x, -9.2)+.04, solo(x, -.4)+.04
        with tom((.36, .36, .39)): pl('vcimento', (x, -9.2, za), (8, 0, 0), (0, 8.8, zb-za), None, 3, (x, 0))
        for y, w, c in ((-8.7, .12, 'claro'), (-2.2, .10, 'amarelo')): pl('corC', (x, y, solo(x, y)+.06), (8, 0, 0), (0, w, w*.13), G['cor'](c), 3)
    for x, y, g, c in ((-13, -3.3, .02, 'branco'), (-7.6, -3.2, 0, 'cinza'), (5.6, -3.3, math.pi, 'ardosia'), (20, -3.2, .03, 'vinho'), (-24, -3.3, 0, 'preto')): carro(x, y, solo(x, y)+.06, g, c)
    for x in range(-70, 71, 14):   # poste para cada luz da rua
        z = solo(x, -9)+.0; tb('galv', (x, -9.05, z), (x, -9.05, z+5.4), .055, 7); tb('galv', (x, -9.05, z+5.35), (x, -8.6, z+5.42), .035, 5); bx('corC', (x, -8.55, z+5.40), (.22, .42, .09), .02, 'ardosia')
    for x, y in ((3.4, -9.0), (3.8, -8.9), (3.1, -8.95), (-4.6, -9.05), (-4.2, -8.95)): folhagem(x, y, solo(x, y)+.12, .24, RV.choice(('gelo', 'claro', 'rosa')))   # sacos de lixo
