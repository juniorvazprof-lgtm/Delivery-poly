"""Gera todos os modelos de Noite dos Presentes.

Uso: blender -b -P blender/gerar_modelos.py [-- --icones | --previa]
Saída: jogo/modelos/*.glb, jogo/js/modelos-dados.js e blender/modelos.blend.

Convenções: 1 unidade = 1 m, Z para cima, frente em -Y (vira +Z no Three.js).
Cada membro é um objeto próprio com origem na articulação. As cores ficam nos
vértices; o material "brilho" marca olhos, janelas e chamas.
"""
import base64, math, os, random, sys
import bmesh, bpy
from mathutils import Euler, Matrix, Vector

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, "jogo", "modelos")

VERMELHO, BRANCO, PRETO = "#b81f2d", "#efe6ea", "#2a2029"
PELE, OURO, BOTA = "#eda67c", "#f2b62c", "#46302a"
VERDE, VERDE_ESC = "#2c6440", "#1d4a3a"
MADEIRA, MADEIRA_ESC, TABUA = "#8a4a2c", "#5b3026", "#7a2c2a"
NEVE, PEDRA, CARVAO = "#cfccf8", "#7d6f8c", "#38323c"
GELO, AZUL, PALHA = "#a9c8ec", "#2b4a96", "#dda84e"
AMBAR = "#ffc54a"


def linear(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


def material(nome, brilho):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    n = m.node_tree
    cor = n.nodes.new("ShaderNodeVertexColor")
    cor.layer_name = "Cor"
    p = n.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = .85
    n.links.new(cor.outputs[0], p.inputs["Base Color"])
    if brilho:
        n.links.new(cor.outputs[0], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 1.5
    return m


class Peca:
    """Uma malha com várias formas simples. Coordenadas no espaço do modelo."""

    def __init__(self, nome, pivo=(0, 0, 0)):
        self.nome, self.pivo = nome, Vector(pivo)
        self.v, self.f, self.c, self.m = [], [], [], []

    def _junta(self, bm, cor, mat=None, brilho=False):
        if mat:
            bm.transform(mat)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.verts.index_update()
        n = len(self.v)
        self.v += [v.co - self.pivo for v in bm.verts]
        base = linear(cor)
        for f in bm.faces:
            k = 1 if brilho else random.uniform(.9, 1.08)
            self.f.append([n + v.index for v in f.verts])
            self.c.append([min(1, x * k) for x in base] + [1])
            self.m.append(int(brilho))
        bm.free()
        return self

    @staticmethod
    def _mat(c, rot):
        return Matrix.Translation(c) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()

    def caixa(self, cor, c, s, topo=(1, 1), rot=(0, 0, 0), ch=.12, brilho=False):
        """Caixa centrada em c. topo afunila a face de cima; ch chanfra as quinas."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = topo if v.co.z > 0 else (1, 1)
            v.co = Vector((v.co.x * s[0] * t[0], v.co.y * s[1] * t[1], v.co.z * s[2]))
        if ch:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(s) * ch, segments=1, affect="EDGES")
        return self._junta(bm, cor, self._mat(c, rot), brilho)

    def cone(self, cor, c, r1, r2, h, n=8, rot=(0, 0, 0), brilho=False):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=max(r2, .001), depth=h)
        return self._junta(bm, cor, self._mat(c, rot), brilho)

    def bola(self, cor, c, r, sub=1, esc=(1, 1, 1), brilho=False):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
        return self._junta(bm, cor, Matrix.Translation(c) @ Matrix.Diagonal((*esc, 1)), brilho)

    def perfil(self, cor, pts, y0, y1, c=(0, 0, 0), rot=(0, 0, 0), brilho=False):
        """Extruda ao longo de Y um polígono (x, z)."""
        bm = bmesh.new()
        a = [bm.verts.new((x, y0, z)) for x, z in pts]
        b = [bm.verts.new((x, y1, z)) for x, z in pts]
        bm.faces.new(a)
        bm.faces.new(b[::-1])
        for i in range(len(pts)):
            j = (i + 1) % len(pts)
            bm.faces.new((a[j], a[i], b[i], b[j]))
        return self._junta(bm, cor, self._mat(c, rot), brilho)

    def tubo(self, cor, pts, raios, n=5):
        pts = [Vector(p) for p in pts]
        bm = bmesh.new()
        aneis = []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            q = d.to_track_quat("Z", "Y")
            aneis.append([bm.verts.new(p + q @ Vector((math.cos(k * math.tau / n) * raios[i],
                                                       math.sin(k * math.tau / n) * raios[i], 0))) for k in range(n)])
        for a, b in zip(aneis, aneis[1:]):
            for k in range(n):
                bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        bm.faces.new(aneis[0][::-1])
        bm.faces.new(aneis[-1])
        return self._junta(bm, cor)

    def saia(self, cor, z0, r0, z1, r1, n=9, dente=.78, giro=0, queda=.12, c=(0, 0)):
        """Camada de pinheiro com barra em dentes."""
        bm = bmesh.new()
        baixo, cima = [], []
        for k in range(n * 2):
            a = giro + k * math.pi / n
            r = r0 * (1 if k % 2 == 0 else dente)
            z = z0 - (queda if k % 2 == 0 else -queda * .4)
            baixo.append(bm.verts.new((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, z)))
            cima.append(bm.verts.new((c[0] + math.cos(a) * r1, c[1] + math.sin(a) * r1, z1)))
        for k in range(n * 2):
            j = (k + 1) % (n * 2)
            bm.faces.new((baixo[k], baixo[j], cima[j], cima[k]))
        bm.faces.new(cima)
        fundo = bm.verts.new((c[0], c[1], z0 + .1))
        for k in range(n * 2):
            bm.faces.new((baixo[(k + 1) % (n * 2)], baixo[k], fundo))
        return self._junta(bm, cor)

    def objeto(self, mats, pai):
        me = bpy.data.meshes.new(self.nome)
        me.from_pydata(self.v, [], self.f)
        for m in mats:
            me.materials.append(m)
        cor = me.color_attributes.new("Cor", "FLOAT_COLOR", "CORNER")
        for p in me.polygons:
            p.use_smooth = False
            p.material_index = self.m[p.index]
            for li in p.loop_indices:
                cor.data[li].color = self.c[p.index]
        me.validate()
        o = bpy.data.objects.new(self.nome, me)
        o.location = self.pivo
        o.parent = pai
        bpy.context.scene.collection.objects.link(o)
        return o


def galhada(p, cor, base, lado, e, principal, pontas, raio):
    """principal: pontos relativos; pontas: (índice, deslocamento)."""
    b = Vector(base)
    pts = [b + Vector((x * lado, y, z)) * e for x, y, z in principal]
    n = len(pts)
    p.tubo(cor, pts, [raio * (1 - .8 * i / (n - 1)) for i in range(n)])
    for i, (x, y, z) in pontas:
        q = pts[i]
        p.tubo(cor, [q, q + Vector((x * lado, y, z)) * e * .6, q + Vector((x * .9 * lado, y, z * 1.25)) * e],
               [raio * .65, raio * .5, raio * .12])


# ---------------------------------------------------------------- personagens
def gorro(p, z, e=1, y=0):
    p.caixa(BRANCO, (0, y, z), (.5 * e, .48 * e, .11 * e), ch=.25)
    p.caixa(VERMELHO, (0, y + .01, z + .13 * e), (.42 * e, .4 * e, .19 * e), (.75, .75))
    p.caixa(VERMELHO, (.07 * e, y + .06 * e, z + .26 * e), (.31 * e, .29 * e, .16 * e), (.6, .6), rot=(-12, 25, 0))
    p.caixa(VERMELHO, (.21 * e, y + .1 * e, z + .25 * e), (.2 * e, .17 * e, .15 * e), (.6, .7), rot=(0, 85, 0))
    p.bola(BRANCO, (.33 * e, y + .1 * e, z + .19 * e), .085 * e)


def noel():
    corpo = Peca("corpo", (0, 0, .36))
    corpo.caixa(BRANCO, (0, 0, .36), (.68, .56, .11), ch=.25)
    corpo.caixa(VERMELHO, (0, 0, .5), (.62, .5, .22), (.92, .94), ch=.08)
    corpo.caixa(PRETO, (0, 0, .63), (.6, .5, .09), ch=.1)
    corpo.caixa(OURO, (0, -.255, .63), (.17, .04, .13), ch=.2)
    corpo.caixa(PRETO, (0, -.275, .63), (.09, .02, .06), ch=0)
    corpo.caixa(VERMELHO, (0, .01, .79), (.6, .48, .26), (.82, .8), ch=.12)
    corpo.caixa(PELE, (0, -.02, 1.02), (.4, .38, .26), ch=.14)
    corpo.caixa(BRANCO, (0, -.19, .95), (.4, .17, .2), (1.05, 1), ch=.2)
    corpo.caixa(BRANCO, (0, -.23, .81), (.25, .13, .2), (1.4, 1.1), ch=.2)
    for s in (-1, 1):
        corpo.caixa(BRANCO, (s * .085, -.275, 1.01), (.17, .07, .07), rot=(0, s * 18, 0), ch=.25)
        corpo.caixa(PRETO, (s * .09, -.215, 1.085), (.045, .02, .055), ch=0)
        corpo.caixa(PRETO, (s * .095, -.222, 1.135), (.13, .03, .035), rot=(0, s * -18, 0), ch=0)
        corpo.caixa(BRANCO, (s * .2, -.04, 1.0), (.05, .2, .2), ch=.2)
    corpo.caixa("#e06a4e", (0, -.24, 1.05), (.08, .09, .07), ch=.25)
    gorro(corpo, 1.19)
    corpo.caixa(VERDE, (0, .35, .74), (.46, .26, .46), (.85, .85), ch=.16)
    corpo.caixa(VERDE_ESC, (0, .37, .97), (.44, .28, .09), ch=.25)
    corpo.caixa(OURO, (0, .49, .76), (.14, .03, .14), ch=.15)
    corpo.caixa(VERDE_ESC, (0, .505, .76), (.07, .02, .07), ch=0)
    partes = [corpo]
    for lado, nome in ((-1, "perna_d"), (1, "perna_e")):
        x = .17 * lado
        partes.append(Peca(nome, (x, 0, .36)).caixa(PRETO, (x, 0, .27), (.2, .22, .2), ch=.08)
                      .caixa(BOTA, (x, -.03, .1), (.25, .34, .2), (.85, .75), ch=.14))
    # Braço esquerdo segura o estilingue à frente; o direito puxa o elástico.
    e = Peca("braco_e", (.3, 0, .84))
    e.caixa(VERMELHO, (.33, -.13, .8), (.18, .34, .18), ch=.15).caixa(BRANCO, (.33, -.31, .8), (.21, .09, .21), ch=.2)
    e.caixa(PELE, (.33, -.4, .8), (.15, .13, .16), ch=.2)
    e.caixa(BRANCO, (.33, -.42, .74), (.055, .055, .2), ch=.1)
    for i in range(5):
        e.caixa(VERMELHO if i % 2 else BRANCO, (.33, -.42, .87 + i * .035), (.058, .058, .036), ch=0)
    for s in (-1, 1):
        for i in range(4):
            e.caixa(VERMELHO if i % 2 else BRANCO, (.33 + s * (.03 + i * .027), -.42, 1.05 + i * .045),
                    (.055, .055, .05), rot=(0, s * 30, 0), ch=0)
        e.caixa(PALHA, (.33 + s * .125, -.42, 1.23), (.075, .075, .06), ch=.2)
    partes.append(e)
    d = Peca("braco_d", (-.3, 0, .84))
    d.caixa(VERMELHO, (-.33, -.1, .8), (.18, .3, .18), ch=.15).caixa(BRANCO, (-.33, -.26, .8), (.21, .09, .21), ch=.2)
    d.caixa(PELE, (-.33, -.34, .8), (.15, .13, .15), ch=.2)
    partes.append(d)
    el = Peca("elastico", (.33, -.42, 1.23))
    for s in (-1, 1):
        el.tubo(PRETO, [(.33 + s * .12, -.42, 1.23), (.33 + s * .02, -.24, 1.2)], [.013, .013], 4)
    el.caixa(MADEIRA, (.33, -.235, 1.2), (.08, .03, .06), ch=.2)
    partes.append(el)
    return partes


def elfo():
    c = Peca("corpo", (0, 0, .3))
    c.caixa(VERMELHO, (0, 0, .34), (.34, .25, .14), ch=.12)
    c.caixa("#24824b", (0, 0, .52), (.36, .26, .26), (.85, .85), ch=.12)
    c.caixa("#a5672f", (0, -.13, .47), (.26, .04, .32), (.8, 1), ch=.1)
    c.caixa("#7d4a22", (0, -.155, .41), (.15, .02, .08), ch=0)
    for s in (-1, 1):
        c.caixa(OURO, (s * .08, -.155, .59), (.035, .02, .035), ch=0)
        c.caixa(PRETO, (s * .085, -.2, .8), (.045, .02, .08), ch=0)
        c.caixa(PRETO, (s * .085, -.205, .86), (.1, .02, .025), rot=(0, s * -12, 0), ch=0)
        c.cone(PELE, (s * .27, 0, .81), .07, .005, .2, 4, rot=(0, s * 75, 0))
    c.caixa(PELE, (0, 0, .79), (.4, .36, .3), ch=.13)
    c.caixa(PELE, (0, -.195, .75), (.05, .05, .05), ch=.2)
    gorro(c, .94, .88)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .1, 0, .3)).caixa(VERMELHO, (s * .1, 0, .25), (.14, .17, .12), ch=.1)
                  .caixa(BOTA, (s * .1, -.03, .1), (.15, .24, .2), (.85, .7), ch=.12))
        ps.append(Peca("braco_" + l, (s * .2, 0, .62)).caixa("#24824b", (s * .24, 0, .55), (.12, .14, .18), ch=.12)
                  .caixa(PELE, (s * .25, 0, .4), (.12, .13, .15), ch=.18))
    return ps


def carvoeiro():
    c = Peca("corpo", (0, 0, .34))
    c.caixa(CARVAO, (0, 0, .42), (.24, .18, .16), (1.25, 1.1), ch=.12)
    c.caixa(CARVAO, (0, 0, .58), (.36, .22, .2), (1.05, 1), ch=.12)
    c.perfil(VERMELHO, [(-.13, .67), (.13, .67), (.1, .46), (.04, .5), (0, .43), (-.05, .5), (-.1, .46)], -.135, -.09)
    c.caixa("#423b47", (0, -.02, .86), (.38, .34, .34), ch=.08)
    for s in (-1, 1):
        c.perfil("#ffdf2b", [(s * .03, .85), (s * .145, .9), (s * .14, .835), (s * .06, .81)], -.205, -.185, brilho=True)
        c.cone(CARVAO, (s * .24, .02, .84), .06, .005, .14, 4, rot=(0, s * 60, 0))
        galhada(c, MADEIRA, (s * .12, 0, 1.0), s, 1, [(0, 0, 0), (.06, 0, .12), (.15, 0, .2), (.17, 0, .36)],
                [(1, (-.05, 0, .13)), (2, (.12, 0, .07))], .036)
    c.caixa(PRETO, (0, -.192, .755), (.18, .01, .02), ch=0)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .09, 0, .36)).caixa(CARVAO, (s * .1, 0, .25), (.1, .11, .24), ch=.12)
                  .caixa(PRETO, (s * .11, -.04, .06), (.15, .24, .12), (.8, .7), ch=.12))
        b = Peca("braco_" + l, (s * .2, 0, .65))
        b.caixa(CARVAO, (s * .26, -.01, .57), (.1, .11, .24), rot=(0, s * -25, 0), ch=.12)
        b.caixa(CARVAO, (s * .32, -.07, .4), (.1, .11, .22), rot=(-25, 0, 0), ch=.12)
        for k in (-1, 0, 1):
            b.cone(PRETO, (s * .32 + k * .04, -.14, .27), .028, .004, .13, 4, rot=(155, 0, 0))
        ps.append(b)
    return ps


def floco(p, c, r, y0, y1, cor="#eef4ff"):
    for a in (0, 60, 120):
        p.perfil(cor, [(-r, -r * .09), (r, -r * .09), (r, r * .09), (-r, r * .09)], y0, y1, c, (0, a, 0))
    for k in range(6):
        a = math.radians(k * 60)
        p.perfil(cor, [(-r * .22, 0), (0, -r * .2), (r * .22, 0), (0, -r * .05)], y0, y1,
                 (c[0] + math.sin(a) * r * .8, c[1], c[2] + math.cos(a) * r * .8), (0, k * 60, 0))


def quebra_nozes():
    c = Peca("corpo", (0, 0, .6))
    c.caixa(GELO, (0, 0, .68), (.86, .62, .24), (.86, .86), ch=.1)
    c.caixa(PRETO, (0, 0, .86), (.8, .58, .13), ch=.1)
    c.caixa(OURO, (0, -.3, .86), (.2, .04, .18), ch=.2)
    c.caixa(PRETO, (0, -.32, .86), (.11, .02, .09), ch=0)
    c.caixa(AZUL, (0, 0, 1.17), (.82, .58, .5), (1.12, 1), ch=.1)
    c.caixa(PELE, (0, -.03, 1.62), (.5, .46, .4), ch=.08)
    c.caixa(BRANCO, (0, -.265, 1.35), (.24, .08, .26), (1.2, 1), ch=.15)
    c.caixa(PRETO, (0, -.265, 1.51), (.26, .03, .09), ch=0)
    for k in range(4):
        c.caixa(BRANCO, (-.09 + k * .06, -.285, 1.51), (.05, .02, .08), ch=0)
    c.caixa("#d8402f", (0, -.3, 1.65), (.09, .13, .11), ch=.2)
    for s in (-1, 1):
        c.caixa(BRANCO, (s * .24, -.05, 1.52), (.07, .36, .3), ch=.15)
        c.caixa(PRETO, (s * .1, -.29, 1.585), (.19, .05, .06), rot=(0, s * 16, 0), ch=.2)
        c.caixa(PRETO, (s * .21, -.29, 1.59), (.05, .05, .09), rot=(0, s * 25, 0), ch=.2)
        c.caixa(PRETO, (s * .12, -.27, 1.71), (.06, .02, .06), ch=0)
        c.caixa(PRETO, (s * .13, -.275, 1.785), (.18, .03, .045), rot=(0, s * -20, 0), ch=0)
        c.caixa(GELO, (s * .56, 0, 1.4), (.42, .56, .34), (.72, .8), rot=(0, s * 14, 0), ch=.12)
        c.caixa(NEVE, (s * .53, 0, 1.58), (.28, .4, .09), rot=(0, s * 14, 0), ch=.25)
    c.caixa(GELO, (0, -.02, 1.86), (.7, .66, .1), ch=.2)
    c.caixa(AZUL, (0, 0, 2.12), (.52, .5, .46), (1.08, 1.08), ch=.05)
    floco(c, (0, 0, 2.12), .16, -.29, -.24)
    c.caixa(NEVE, (0, 0, 2.38), (.58, .56, .12), ch=.3)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .22, 0, .6)).caixa(PRETO, (s * .22, 0, .42), (.27, .3, .38), ch=.1)
                  .caixa(PRETO, (s * .23, -.05, .13), (.34, .48, .26), (.85, .75), ch=.12))
        b = Peca("braco_" + l, (s * .56, 0, 1.3))
        b.caixa(AZUL, (s * .66, -.02, 1.08), (.26, .28, .4), ch=.12)
        b.caixa(GELO, (s * .68, -.06, .84), (.32, .34, .22), ch=.12)
        b.caixa(AZUL, (s * .68, -.08, .66), (.24, .26, .2), ch=.18)
        if s > 0:
            b.caixa(MADEIRA, (.68, -.42, .66), (.09, .8, .09), ch=.15)
            b.caixa("#6f9fd6", (.68, -.86, .66), (.42, .46, .72), ch=.12)
            b.caixa(NEVE, (.68, -.86, 1.04), (.4, .44, .1), ch=.3)
            floco(b, (.68, 0, .66), .17, -1.11, -1.07)
        ps.append(b)
    return ps


def cervo():
    P, P2, RUNA = "#3d3346", "#2a2230", "#e02a30"
    c = Peca("corpo", (0, 0, 1.2))
    c.caixa(P, (0, .75, 1.3), (.78, .9, .8), (.8, .85), ch=.18)
    c.caixa(P, (0, 0, 1.42), (.98, 1.1, 1.0), (.72, .8), ch=.18)
    c.caixa(P2, (0, -.02, 1.93), (.6, .9, .3), (.6, .7), ch=.2)
    c.caixa(P2, (0, 1.25, 1.45), (.16, .24, .3), rot=(35, 0, 0), ch=.2)
    ps = [c]
    losango = [(0, .2), (.15, 0), (0, -.2), (-.15, 0)]
    for s in (-1, 1):
        for y, z, k in ((-.12, 1.45, 1), (.72, 1.38, .85)):
            x = s * (.47 if k == 1 else .385)
            for i in range(4):
                a, b = losango[i], losango[(i + 1) % 4]
                c.tubo(RUNA, [(x, y + a[0] * k, z + a[1] * k), (x, y + b[0] * k, z + b[1] * k)], [.035, .035], 4)
            c.tubo(RUNA, [(x, y, z + .2 * k), (x, y + .09, z + .32 * k)], [.035, .02], 4)
            c.tubo(RUNA, [(x, y, z - .2 * k), (x, y - .09, z - .32 * k)], [.035, .02], 4)
    h = Peca("cabeca", (0, -.5, 1.65))
    h.caixa(P, (0, -.62, 1.62), (.52, .6, .52), (.8, .8), rot=(25, 0, 0), ch=.15)
    h.caixa(P, (0, -.98, 1.55), (.42, .5, .4), (.85, .9), ch=.14)
    h.caixa(P2, (0, -1.26, 1.42), (.3, .4, .26), (.8, .9), rot=(12, 0, 0), ch=.14)
    h.caixa(OURO, (0, -1.45, 1.38), (.26, .12, .2), ch=.2)
    h.caixa(OURO, (0, -1.24, 1.29), (.24, .36, .08), ch=.2)
    for s in (-1, 1):
        h.caixa("#ffd93b", (s * .185, -1.17, 1.6), (.09, .1, .055), rot=(0, s * -20, s * 25), ch=.1, brilho=True)
        h.caixa(P2, (s * .18, -1.14, 1.665), (.15, .18, .05), rot=(0, s * -20, s * 25), ch=.1)
        h.cone(P, (s * .37, -.85, 1.66), .1, .01, .36, 4, rot=(0, s * 70, 0))
        h.cone(OURO, (s * .37, -.88, 1.65), .06, .005, .28, 4, rot=(0, s * 70, 0))
        galhada(h, OURO, (s * .14, -.92, 1.75), s, 1,
                [(0, 0, 0), (.3, 0, .16), (.62, .04, .36), (.72, .04, .72), (.6, 0, 1.12)],
                [(1, (.02, -.12, .34)), (2, (.34, -.05, .2)), (3, (.26, -.04, .24)), (3, (-.2, -.06, .26))], .085)
    ps.append(h)
    for nome, x, y in (("perna_1", -.32, -.3), ("perna_2", .32, -.3), ("perna_3", -.28, .85), ("perna_4", .28, .85)):
        ps.append(Peca(nome, (x, y, 1.2)).caixa(P, (x, y, 1.0), (.3, .4, .6), (1.1, 1.15), ch=.15)
                  .caixa(P2, (x, y - .03, .5), (.2, .24, .56), (1.25, 1.3), ch=.12)
                  .caixa(PRETO, (x, y - .06, .12), (.28, .34, .24), (.75, .7), ch=.1))
    return ps


# ---------------------------------------------------------------- vila
def telhado(p, larg, prof, z, alt, c=(0, 0), esp=.3, cor=NEVE):
    m, (x, y) = larg / 2, c
    p.perfil(MADEIRA_ESC, [(x - m, z), (x, z + alt), (x + m, z), (x + m, z - .12), (x, z + alt - .14), (x - m, z - .12)],
             y - prof / 2 + .06, y + prof / 2 - .06)
    p.perfil(cor, [(x - m - .12, z - .03), (x - m - .1, z + esp * .8), (x - .12, z + alt + esp * 1.15), (x + .12, z + alt + esp * 1.15),
                   (x + m + .1, z + esp * .8), (x + m + .12, z - .03), (x, z + alt - .02)], y - prof / 2, y + prof / 2)
    # Beirada irregular de neve
    for i in range(5):
        t = (i + .5) / 5
        for s in (-1, 1):
            p.caixa(cor, (x + s * (m + .08) * (1 - t), y - prof / 2, z + alt * t + .06), (larg * .12, .16, .24),
                    rot=(0, s * math.degrees(math.atan2(alt, m)), 0), ch=.3)


def janela(p, x, y, z, l=.6, a=.7):
    p.caixa(MADEIRA, (x, y, z), (l + .18, .1, a + .18), ch=.12)
    p.caixa(AMBAR, (x, y - .045, z), (l, .05, a), ch=0, brilho=True)
    p.caixa(MADEIRA, (x, y - .08, z), (.06, .04, a), ch=0).caixa(MADEIRA, (x, y - .08, z), (l, .04, .06), ch=0)
    p.caixa(NEVE, (x, y - .08, z - a / 2 - .06), (l + .2, .16, .08), ch=.3)


def lenha(p, x, y):
    for fila, n in enumerate((3, 2, 1)):
        for i in range(n):
            q = (x + (i - (n - 1) / 2) * .27, y, .14 + fila * .23)
            p.cone(MADEIRA, q, .135, .135, .7, 7, rot=(90, 0, 0))
            p.cone(PALHA, (q[0], q[1] - .355, q[2]), .1, .1, .02, 7, rot=(90, 0, 0))


def casa():
    p = Peca("casa")
    p.caixa(PEDRA, (0, 0, .15), (4.5, 3.9, .3), ch=.2)
    p.perfil(TABUA, [(-2.1, .25), (2.1, .25), (2.1, 2.5), (0, 4.5), (-2.1, 2.5)], -1.75, 1.75)
    for x in (-2.05, 2.05):
        p.caixa(MADEIRA_ESC, (x, -1.72, 1.4), (.24, .24, 2.4), ch=.1)
    for x in (-1.7, -1.2, 1.2, 1.7):
        p.caixa(MADEIRA_ESC, (x, -1.76, 1.4), (.05, .03, 2.2), ch=0)
    p.caixa(MADEIRA_ESC, (0, -1.78, 2.55), (4.1, .12, .14), ch=.1)
    for i in range(-4, 5):
        p.perfil(BRANCO, [(0, .15), (.13, 0), (0, -.15), (-.13, 0)], -1.82, -1.76, (i * .3, 0, 2.86))
    p.caixa(MADEIRA, (0, -1.8, 1.27), (1.25, .12, 2.15), ch=.08)
    p.caixa(MADEIRA_ESC, (0, -1.85, 1.25), (1.0, .08, 2.0), ch=.04)
    p.caixa(OURO, (.36, -1.91, 1.2), (.08, .06, .08), ch=.2)
    for k in range(9):
        a = k * math.tau / 9
        p.bola(VERDE, (math.cos(a) * .27, -1.93, 1.65 + math.sin(a) * .27), .12)
    p.caixa(VERMELHO, (0, -2.02, 1.38), (.26, .07, .14), ch=.25)
    janela(p, -1.4, -1.77, 1.45)
    janela(p, 1.4, -1.77, 1.45)
    janela(p, 0, -1.77, 3.45, .5, .55)
    p.caixa(MADEIRA_ESC, (-1.25, .7, 4.1), (.7, .7, 2.0), ch=.05)
    p.caixa(PEDRA, (-1.25, .7, 5.1), (.86, .86, .22), ch=.15).caixa(NEVE, (-1.25, .7, 5.28), (.84, .84, .2), ch=.3)
    telhado(p, 5.1, 4.5, 2.4, 2.25)
    lenha(p, -1.5, -2.25)
    p.caixa(MADEIRA, (1.7, -2.2, .35), (.8, .6, .7), ch=.06).caixa(NEVE, (1.7, -2.2, .76), (.88, .68, .18), ch=.3)
    return [p]


def capela():
    p = Peca("capela")
    p.caixa(PEDRA, (0, 0, .15), (3.4, 3.7, .3), ch=.2)
    p.perfil(TABUA, [(-1.5, .25), (1.5, .25), (1.5, 2.2), (0, 3.7), (-1.5, 2.2)], -1.6, 1.6)
    for x in (-1.45, 1.45):
        p.caixa(MADEIRA_ESC, (x, -1.58, 1.25), (.22, .22, 2.1), ch=.1)
    arco = [(-.45, 0), (.45, 0), (.45, .95), (.27, 1.32), (0, 1.5), (-.27, 1.32), (-.45, .95)]
    p.perfil(MADEIRA, [(x * 1.32, z * 1.14 - .1) for x, z in arco], -1.7, -1.6, (0, 0, .75))
    p.perfil(AMBAR, arco, -1.73, -1.65, (0, 0, .75), brilho=True)
    p.caixa(MADEIRA, (0, -1.75, 1.45), (.07, .04, 1.45), ch=0).caixa(MADEIRA, (0, -1.75, 1.5), (.9, .04, .07), ch=0)
    for a in (45, -45):
        p.caixa(BRANCO, (0, -1.63, 2.85), (.6, .05, .09), rot=(0, a, 0), ch=0)
    telhado(p, 3.9, 4.0, 2.1, 1.75)
    p.caixa(MADEIRA_ESC, (0, -.3, 3.9), (1.1, 1.1, .7), ch=.06)
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.caixa(MADEIRA_ESC, (sx * .45, -.3 + sy * .45, 4.65), (.18, .18, 1.0), ch=.08)
    p.cone(OURO, (0, -.3, 4.55), .3, .14, .45, 8).bola(OURO, (0, -.3, 4.28), .08)
    telhado(p, 1.6, 1.6, 5.05, .7, (0, -.3), .2)
    p.caixa(MADEIRA_ESC, (0, -.3, 6.15), (.12, .12, .55), ch=.1)
    return [p]


def serraria():
    p = Peca("serraria")
    for x in (-2.4, 2.4):
        for y in (-1.4, 1.4):
            p.caixa(MADEIRA_ESC, (x, y, 1.45), (.32, .32, 2.9), ch=.1).caixa(NEVE, (x, y, .15), (.6, .6, .3), ch=.3)
            p.caixa(MADEIRA, (x * .85, y, 2.45), (.16, .16, 1.0), rot=(0, 42 if x > 0 else -42, 0), ch=.1)
    p.caixa(MADEIRA_ESC, (0, 1.45, 1.2), (4.6, .14, 2.2), ch=.05)
    for z in (.5, 1.0, 1.5, 2.0):
        p.caixa(MADEIRA, (0, 1.36, z), (4.5, .05, .07), ch=0)
    telhado(p, 5.8, 3.9, 2.75, 1.15, esp=.4)
    cx, cz, r = .55, 1.35, 1.12
    for y in (-.35, .35):
        for k in range(10):
            a = k * math.tau / 10
            p.caixa(MADEIRA, (cx + math.cos(a) * r, y, cz + math.sin(a) * r), (.17, .12, .78), rot=(0, -math.degrees(a), 0), ch=.08)
        for a in (0, 36, 72, 108, 144):
            p.caixa(MADEIRA_ESC, (cx, y, cz), (.1, .08, r * 2), rot=(0, a, 0), ch=0)
    for k in range(10):
        a = k * math.tau / 10
        p.caixa(TABUA, (cx + math.cos(a) * (r + .08), 0, cz + math.sin(a) * (r + .08)), (.3, .75, .07), rot=(0, -math.degrees(a), 0), ch=0)
    p.cone(MADEIRA_ESC, (cx, 0, cz), .2, .2, 1.1, 8, rot=(90, 0, 0))
    p.caixa(PALHA, (-1.4, -1.75, .78), (1.9, .75, .16), ch=.1)
    for x in (-2.1, -.7):
        p.caixa(MADEIRA, (x, -1.75, .35), (.18, .6, .7), ch=.1)
    dentes = [(math.cos(k * math.pi / 14) * (.48 if k % 2 else .4), abs(math.sin(k * math.pi / 14)) * (.48 if k % 2 else .4)) for k in range(15)]
    p.perfil("#b9bccb", dentes, -.03, .03, (-1.4, -1.75, .84))
    p.caixa(AMBAR, (-2.4, -1.65, 1.95), (.22, .22, .32), ch=.1, brilho=True)
    p.caixa(PRETO, (-2.4, -1.65, 2.16), (.32, .32, .1), (.4, .4), ch=0).caixa(PRETO, (-2.4, -1.65, 1.77), (.28, .28, .06), ch=0)
    return [p]


def estrela(p, c, r, cor=OURO):
    pts = [(math.sin(k * math.pi / 5) * r * (1 if k % 2 == 0 else .45), math.cos(k * math.pi / 5) * r * (1 if k % 2 == 0 else .45)) for k in range(10)]
    p.perfil(cor, pts, -.1, .1, c, brilho=True)


def arvore():
    p = Peca("arvore")
    p.cone(MADEIRA_ESC, (0, 0, .4), .42, .34, .8, 7)
    for i, (z, r, h) in enumerate(((.95, 2.2, 1.35), (1.85, 1.8, 1.25), (2.7, 1.38, 1.15), (3.5, .95, 1.1), (4.2, .55, 1.0))):
        p.saia(VERDE_ESC, z, r, z + h, r * .22, 9, .8, i * .35, .22)
        for k in range(3):
            a = i * 1.7 + k * 2.1
            p.caixa(NEVE, (math.cos(a) * r * .68, math.sin(a) * r * .68, z + h * .38), (r * .34, r * .3, .12),
                    rot=(math.degrees(math.sin(a)) * -.62, math.degrees(math.cos(a)) * .62, 0), ch=.35)
        if i < 4:
            for k in range(5):
                a = -math.pi / 2 + (k - 2) * .85 + (i % 2) * .4
                q = (math.cos(a) * r * .86, math.sin(a) * r * .86, z + .2)
                p.bola((VERMELHO, OURO)[(k + i) % 3 == 0], q, .2)
                p.caixa(OURO, (q[0], q[1], q[2] + .21), (.09, .09, .08), ch=.1)
    estrela(p, (0, 0, 5.55), .55)
    return [p]


def pinheiro():
    p = Peca("pinheiro")
    p.cone(MADEIRA_ESC, (0, 0, .3), .26, .2, .6, 6)
    for i, (z, r, h) in enumerate(((.65, 1.3, 1.1), (1.35, 1.05, 1.0), (2.05, .76, .95), (2.7, .46, 1.0))):
        p.saia("#22406a", z, r, z + h, r * .18, 7, .74, i * .5, .16)
        p.saia(NEVE, z + h * .3, r * .92, z + h * 1.04, r * .14, 7, .74, i * .5 + .1, .14)
    return [p]


def lampiao():
    p = Peca("lampiao")
    p.caixa(MADEIRA, (0, 0, .2), (.5, .5, .4), ch=.1).caixa(NEVE, (0, 0, .44), (.52, .52, .14), ch=.3)
    p.caixa(MADEIRA, (0, 0, 1.5), (.24, .24, 2.2), ch=.1).caixa(NEVE, (0, 0, 2.66), (.32, .32, .16), ch=.3)
    p.caixa(MADEIRA, (.45, 0, 2.35), (.95, .16, .16), ch=.1)
    p.caixa(MADEIRA, (.27, 0, 2.08), (.12, .12, .6), rot=(0, 45, 0), ch=.1)
    p.caixa(PRETO, (.78, 0, 2.2), (.05, .05, .2), ch=0)
    p.caixa(MADEIRA_ESC, (.78, 0, 2.05), (.48, .48, .18), (.35, .35), ch=0)
    p.caixa(AMBAR, (.78, 0, 1.76), (.3, .3, .42), (1.1, 1.1), ch=0, brilho=True)
    for x in (-1, 1):
        for y in (-1, 1):
            p.caixa(MADEIRA_ESC, (.78 + x * .17, y * .17, 1.76), (.05, .05, .44), ch=0)
    p.caixa(MADEIRA_ESC, (.78, 0, 1.52), (.42, .42, .08), ch=.1)
    return [p]


def cerca():
    p = Peca("cerca")
    for x in (-1, 0, 1):
        p.caixa(MADEIRA_ESC, (x, 0, .5), (.24, .24, 1.0), ch=.1).caixa(NEVE, (x, 0, 1.05), (.3, .3, .16), ch=.3)
    for z in (.4, .76):
        p.caixa(MADEIRA, (0, 0, z), (2.0, .12, .17), ch=.1).caixa(NEVE, (0, 0, z + .1), (1.7, .16, .07), ch=.3)
    return [p]


def boneco():
    p = Peca("boneco")
    B = "#e3e0fb"
    p.bola(B, (0, 0, .42), .52, 2, (1, 1, .85)).bola(B, (0, 0, 1.0), .37, 2).bola(B, (0, 0, 1.45), .27, 2)
    p.cone(PRETO, (0, 0, 1.66), .36, .36, .06, 9).cone(VERMELHO, (0, 0, 1.73), .235, .235, .09, 9).cone(PRETO, (0, 0, 1.9), .23, .26, .28, 9)
    p.cone("#ef8a2a", (0, -.35, 1.44), .055, .005, .28, 5, rot=(90, 0, 0))
    for s in (-1, 1):
        p.caixa(PRETO, (s * .1, -.25, 1.53), (.05, .05, .05), ch=.2)
        p.tubo(MADEIRA, [(s * .3, 0, 1.08), (s * .55, 0, 1.25), (s * .72, 0, 1.42)], [.035, .03, .015], 4)
        p.tubo(MADEIRA, [(s * .55, 0, 1.25), (s * .72, 0, 1.24)], [.025, .012], 4)
    for k in range(5):
        a = (k - 2) * .35
        p.caixa(PRETO, (math.sin(a) * .15, -.245, 1.38 - math.cos(a) * .06 + .02), (.03, .03, .03), ch=0)
    for z, y in ((1.15, -.33), (1.0, -.37), (.85, -.36)):
        p.caixa(PRETO, (0, y, z), (.06, .05, .06), ch=.2)
    return [p]


def treno():
    p = Peca("treno")
    lado = [(-.95, .45), (.75, .45), (1.05, .85), (1.1, 1.5), (.85, 1.5), (.55, 1.0), (-.2, .82), (-.95, 1.0), (-1.1, .75)]
    for s in (-1, 1):
        y = s * .55
        p.perfil(VERMELHO, lado, y - .05, y + .05)
        for a, b in zip(lado[3:8], lado[4:9]):
            p.tubo(OURO, [(a[0], y, a[1]), (b[0], y, b[1])], [.075, .075], 6)
        p.tubo(OURO, [(1.2, y, .14), (-1.1, y, .14), (-1.5, y, .22), (-1.7, y, .48), (-1.55, y, .7), (-1.36, y, .62)], [.075] * 5 + [.05], 6)
        for x in (-.7, .7):
            p.caixa(OURO, (x, y, .3), (.1, .1, .36), ch=.1)
    floco(p, (-.55, 0, .72), .17, -.63, -.59)
    p.caixa(VERMELHO, (-.05, 0, .48), (1.9, 1.1, .1), ch=.1).caixa(VERMELHO, (-1.0, 0, .72), (.1, 1.1, .5), rot=(0, -12, 0), ch=.1)
    p.caixa("#8d1826", (.55, 0, .72), (.55, 1.0, .3), ch=.15).caixa("#8d1826", (.95, 0, 1.1), (.14, 1.0, .75), rot=(0, 10, 0), ch=.15)
    return [p]


def laco(p, z, e, cor):
    for s in (-1, 1):
        p.tubo(cor, [(0, 0, z), (s * .16 * e, 0, z + .16 * e), (s * .34 * e, 0, z + .14 * e), (s * .3 * e, 0, z + .02 * e), (0, 0, z)], [.045 * e] * 5, 4)
    p.caixa(cor, (0, 0, z + .03 * e), (.12 * e, .12 * e, .1 * e), ch=.2)


def presente():
    p = Peca("presente")
    p.caixa(VERMELHO, (0, 0, .28), (.72, .72, .56), ch=.03).caixa(VERMELHO, (0, 0, .6), (.82, .82, .16), ch=.1)
    for s in ((.17, .84), (.84, .17)):
        p.caixa(OURO, (0, 0, .6), (s[0], s[1], .18), ch=.05).caixa(OURO, (0, 0, .28), (min(s[0], .74), min(s[1], .74), .56), ch=0)
    laco(p, .7, 1, OURO)
    return [p]


def bancada():
    p = Peca("bancada")
    p.caixa(MADEIRA, (0, 0, .85), (1.9, .85, .18), ch=.1)
    for i in (-1, 1):
        p.caixa(MADEIRA_ESC, (0, i * .14, .945), (1.85, .015, .01), ch=0)
        for y in (-.3, .3):
            p.caixa(MADEIRA_ESC, (i * .78, y, .4), (.18, .18, .8), rot=(0, i * -8, 0), ch=.1)
    p.caixa(MADEIRA_ESC, (0, 0, .35), (1.5, .12, .12), ch=.1)
    p.caixa("#ddc48a", (.42, 0, 1.15), (.5, .5, .42), ch=.05)
    for s in ((.1, .52), (.52, .1)):
        p.caixa(VERMELHO, (.42, 0, 1.15), (*s, .44), ch=0)
    p.caixa(VERMELHO, (.42, 0, 1.42), (.2, .14, .1), ch=.3)
    p.caixa("#747a90", (-.5, .05, 1.06), (.4, .22, .24), ch=.15).caixa(MADEIRA, (-.28, -.12, .99), (.5, .08, .08), rot=(0, 0, -40), ch=.1)
    return [p]


def bode():
    p = Peca("bode")
    def fita(c, s, rot=(0, 0, 0)):
        p.caixa(VERMELHO, c, s, rot=rot, ch=.08)
    for y in (-.13, 0, .13):
        for z in (.98, 1.14):
            p.caixa(PALHA, (.1, y, z), (1.35, .12, .15), ch=.15)
    for x in (-.4, .1, .6):
        fita((x, 0, 1.06), (.12, .43, .36))
    for x in (-.42, .62):
        for y in (-.14, .14):
            p.caixa(PALHA, (x, y, .47), (.2, .19, .95), ch=.12)
            fita((x, y, .3), (.23, .22, .1))
    p.caixa(PALHA, (-.62, 0, 1.42), (.28, .28, .8), rot=(0, -18, 0), ch=.12)
    fita((-.6, 0, 1.3), (.33, .33, .12), (0, -18, 0))
    p.caixa(PALHA, (-.92, 0, 1.72), (.6, .24, .24), rot=(0, -28, 0), ch=.14)
    fita((-.85, 0, 1.76), (.1, .28, .28), (0, -28, 0))
    for s in (-1, 1):
        p.tubo(PALHA, [(-.66, s * .08, 1.85), (-.5, s * .1, 2.1), (-.2, s * .12, 2.15), (-.02, s * .13, 1.95), (-.1, s * .13, 1.72)], [.075, .075, .07, .06, .035], 6)
        p.tubo(VERMELHO, [(-.4, s * .11, 2.13), (-.28, s * .115, 2.16)], [.085, .085], 6)
    p.caixa(PALHA, (.82, 0, 1.3), (.14, .14, .34), rot=(0, 25, 0), ch=.15)
    return [p]


def bola():
    p = Peca("bola").bola(VERMELHO, (0, 0, 0), .2, 2)
    p.cone(OURO, (0, 0, .21), .075, .075, .07, 7)
    floco(p, (0, 0, 0), .12, -.22, -.17, "#fff4ea")
    return [p]


def cristal():
    p = Peca("cristal")
    p.cone("#37e27a", (0, 0, .32), .17, .001, .28, 4, brilho=True).cone("#17a653", (0, 0, .09), .001, .17, .18, 4, brilho=True)
    return [p]


# ---------------------------------------------------------------- poderes
def aro(p, z=.21, cor=OURO, c=(0, 0)):
    p.cone(cor, (c[0], c[1], z), .075, .075, .07, 7)
    pts = [(c[0] + math.cos(a) * .045, c[1], z + .07 + math.sin(a) * .045) for a in [k * math.pi / 5 for k in range(6)]]
    p.tubo(cor, pts, [.014] * 6, 4)


def espinho(p, cor, d, de, ate, raio):
    d = Vector(d).normalized()
    p.tubo(cor, [d * de, d * ate], [raio, .003], 5)


def geada():
    p = Peca("geada").bola(VERMELHO, (0, 0, 0), .2, 2)
    aro(p)
    for k in range(10):
        a = k * math.tau / 10 + .31
        if abs(math.sin(a) - 1) > .12:
            espinho(p, ("#d6ecff", GELO)[k % 2], (math.cos(a), .15, math.sin(a)), .15, (.37, .31)[k % 2], .075)
    for k in range(5):
        a = k * math.tau / 5
        espinho(p, GELO, (math.cos(a) * .7, 1, math.sin(a) * .7), .15, .31, .06)
    floco(p, (0, 0, 0), .13, -.225, -.18, "#f4faff")
    return [p]


def estilhacos():
    p = Peca("estilhacos").bola("#e99a1f", (0, 0, 0), .2, 2)
    aro(p)
    for t in ([(-.02, .19), (.03, .1), (-.03, .03), (.05, -.04), (0, -.12), (.03, -.19)], [(-.03, .03), (-.11, .05), (-.18, -.01)],
              [(.05, -.04), (.12, 0), (.17, .07)], [(0, -.12), (-.08, -.1), (-.13, -.14)]):
        p.tubo("#4a2413", [(x, -math.sqrt(max(.0009, .042 - x * x - z * z)), z) for x, z in t], [.013] * len(t), 4)
    for x, z, a in ((.27, .06, 20), (.31, -.09, 70), (.22, -.2, 140), (-.27, -.14, 200)):
        p.cone("#ffc94d", (x, -.05, z), .06, .001, .09, 3, rot=(20, a, 0))
    return [p]


def eco():
    p = Peca("eco").bola("#8b3fd0", (0, 0, 0), .2, 2)
    aro(p)
    p.bola("#5f3a94", (-.16, .16, .03), .17, 2)
    aro(p, .21, "#8f6a3a", (-.16, .16))
    for k in range(8):
        espinho(p, "#fff1ff", (math.cos(k * math.pi / 4), 0, math.sin(k * math.pi / 4)), 0, .13 if k % 2 == 0 else .07, .022)
    for i in range(len(p.v)):  # traz a estrela para a frente da bola
        if abs(p.v[i].y) < .03 and p.v[i].length < .135:
            p.v[i] = p.v[i] + Vector((0, -.2, 0))
    return [p]


def mola():
    p = Peca("mola").bola("#1f9b6c", (0, 0, .1), .17, 2)
    aro(p, .28)
    p.cone(BRANCO, (0, 0, .1), .18, .18, .05, 12)
    pts = [(math.cos(k * math.pi / 4) * .12, math.sin(k * math.pi / 4) * .12, -.06 - k * .0095) for k in range(27)]
    p.tubo("#c9cfe4", pts, [.022] * 27, 5)
    p.cone(PRETO, (0, 0, -.33), .15, .15, .035, 9)
    return [p]


def pavio():
    p = Peca("pavio").bola("#3a2f52", (0, 0, 0), .2, 2)
    p.cone(VERMELHO, (0, 0, -.02), .212, .212, .07, 12)
    aro(p)
    p.tubo(PALHA, [(0, 0, .24), (.03, 0, .3), (.09, 0, .33), (.13, 0, .3)], [.02] * 4, 5)
    for k in range(7):
        a = k * math.tau / 7
        p.perfil("#ffd13b" if k % 2 else "#ff7a2a", [(-.02, 0), (.02, 0), (0, .1)], -.02, .02, (.14, 0, .3), (0, math.degrees(a), 0), brilho=True)
    p.bola("#fff3b0", (.14, 0, .3), .04, brilho=True)
    return [p]


def ima():
    p = Peca("ima")
    arco = [(math.cos(a) * .15, 0, .04 + math.sin(a) * .15) for a in [k * math.pi / 8 for k in range(9)]]
    pts = [(.15, 0, -.1)] + arco + [(-.15, 0, -.1)]
    p.tubo(VERMELHO, pts, [.065] * len(pts), 6)
    for x in (-.15, .15):
        p.cone(BRANCO, (x, 0, -.14), .072, .072, .09, 6)
    p.cone("#37e27a", (0, 0, -.13), .07, .001, .13, 4, brilho=True).cone("#17a653", (0, 0, -.235), .001, .07, .08, 4, brilho=True)
    return [p]


def gelo():
    """Bloco que envolve o inimigo congelado."""
    p = Peca("gelo")
    p.cone("#bfe4ff", (0, 0, .5), .5, .42, 1.0, 6).cone("#d6efff", (0, 0, 1.15), .42, .08, .32, 6)
    for a, h in ((.4, .7), (2.3, .55), (4.1, .8)):
        p.tubo("#e6f6ff", [(math.cos(a) * .42, math.sin(a) * .42, 0), (math.cos(a) * .62, math.sin(a) * .62, h)], [.16, .01], 5)
    return [p]


PODERES = [geada, estilhacos, eco, mola, pavio, ima]
MODELOS = [noel, elfo, carvoeiro, quebra_nozes, cervo, casa, serraria, capela, arvore, pinheiro, lampiao, cerca,
           boneco, treno, bancada, presente, bode, bola, cristal, *PODERES, gelo]


def exporta():
    os.makedirs(SAIDA, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = [material("base", False), material("brilho", True)]
    dados = {}
    for i, f in enumerate(MODELOS):
        random.seed(i + 7)
        raiz = bpy.data.objects.new("modelo_" + f.__name__, None)
        bpy.context.scene.collection.objects.link(raiz)
        objs = [p.objeto(mats, raiz) for p in f()]
        bpy.ops.object.select_all(action="DESELECT")
        for o in [raiz] + objs:
            o.select_set(True)
        nomes = [o.name for o in objs]
        alvo = os.path.join(SAIDA, f.__name__ + ".glb")
        bpy.ops.export_scene.gltf(filepath=alvo, export_format="GLB", use_selection=True, export_texcoords=False,
                                  export_animations=False, export_yup=True)
        tri = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
        dados[f.__name__] = base64.b64encode(open(alvo, "rb").read()).decode()
        print(f"MODELO {f.__name__}: {tri} tris, {os.path.getsize(alvo) // 1024} KB, {nomes}")
        # Afasta e renomeia para o .blend ficar organizado sem mudar o GLB.
        for o in objs:
            o.name = f"{f.__name__}.{o.name.split('.')[0]}"
        raiz.location = ((i % 5) * 7, -(i // 5) * 8, 0)
    with open(os.path.join(RAIZ, "jogo", "js", "modelos-dados.js"), "w") as s:
        s.write("// Gerado por blender/gerar_modelos.py. Não editar à mão.\nexport default {\n")
        s.writelines(f'  {k}: "{v}",\n' for k, v in dados.items())
        s.write("};\n")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, "blender", "modelos.blend"), compress=True)


def previa():
    """Folha de contato em Cycles, para conferir as silhuetas."""
    cena, linhas = bpy.context.scene, -(-len(MODELOS) // 5)
    esc = {"noel": 2, "elfo": 2.4, "carvoeiro": 2.4, "quebra_nozes": 1.5, "cervo": 1.35, "casa": .75, "serraria": .8, "capela": .72,
           "arvore": .72, "pinheiro": 1, "lampiao": 1.3, "cerca": 1.6, "boneco": 1.7, "treno": 1.3, "bancada": 1.8, "presente": 2.8,
           "bode": 1.5, "bola": 6, "cristal": 6, "gelo": 2}
    for i, f in enumerate(MODELOS):
        o = bpy.data.objects["modelo_" + f.__name__]
        c, l = i % 5, i // 5
        o.location = (c * 5, 0, -l * 5)
        o.scale = [esc.get(f.__name__, 5)] * 3
        o.rotation_euler = (math.radians(20), 0, math.radians(25))
        if f.__name__ == "bola" or f in PODERES:
            o.location.z += 1.6
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", 26 * max(1, linhas / 5)
    cam.location, cam.rotation_euler = (10, -40, 1.9 - (linhas - 1) * 2.5), (math.pi / 2, 0, 0)
    cena.collection.objects.link(cam)
    cena.camera = cam
    ilumina(cena)
    cena.render.resolution_x, cena.render.resolution_y = 1700, 340 * linhas
    cena.render.filepath = os.path.join(RAIZ, "blender", "previa.png")
    bpy.ops.render.render(write_still=True)


def ilumina(cena):
    sol = bpy.data.objects.new("sol", bpy.data.lights.new("sol", "SUN"))
    sol.data.energy, sol.rotation_euler = 3.2, (math.radians(50), 0, math.radians(-35))
    cena.collection.objects.link(sol)
    cena.world = bpy.data.worlds.new("w")
    cena.world.use_nodes = True
    cena.world.node_tree.nodes["Background"].inputs[0].default_value = (.55, .55, .75, 1)
    cena.world.node_tree.nodes["Background"].inputs[1].default_value = .8
    cena.view_settings.view_transform = "Standard"
    cena.render.engine = "CYCLES"
    cena.cycles.samples, cena.cycles.use_denoising = 48, False


def icones():
    """Um PNG transparente por poder, para as cartas e o painel."""
    pasta = os.path.join(RAIZ, "jogo", "icones")
    os.makedirs(pasta, exist_ok=True)
    cena = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", .82
    cena.collection.objects.link(cam)
    cena.camera = cam
    ilumina(cena)
    cena.render.film_transparent = True
    cena.render.resolution_x = cena.render.resolution_y = 192
    for f in PODERES:
        o = bpy.data.objects["modelo_" + f.__name__]
        o.rotation_euler = (math.radians(12), 0, math.radians(14))
        for outro in bpy.data.objects:
            if outro.type == "MESH":
                outro.hide_render = outro.parent != o
        cam.location, cam.rotation_euler = o.location + Vector((0, -5, 0 if f is mola else .03)), (math.pi / 2, 0, 0)
        cena.render.filepath = os.path.join(pasta, f.__name__ + ".png")
        bpy.ops.render.render(write_still=True)


exporta()
if "--icones" in sys.argv:
    icones()
if "--previa" in sys.argv:
    previa()
