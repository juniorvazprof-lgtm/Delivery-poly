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
LUZES = ["#ff3d4f", "#ffd23d", "#3fe07f", "#4aa8ff", "#ff7ad1"]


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
    C, C2, PE, GALHO = "#8e3f4c", "#a85058", "#4a2436", "#efcf9c"
    c = Peca("corpo", (0, 0, .34))
    c.caixa(C, (0, 0, .42), (.24, .18, .16), (1.25, 1.1), ch=.12)
    c.caixa(C, (0, 0, .58), (.36, .22, .2), (1.05, 1), ch=.12)
    c.perfil("#ff9a2e", [(-.08, .56), (0, .6), (.08, .56), (.05, .47), (0, .43), (-.05, .47)], -.13, -.09, brilho=True)
    c.caixa("#2f9a62", (0, -.01, .685), (.36, .3, .09), ch=.25).caixa("#fff1d8", (.1, -.15, .6), (.1, .05, .04), ch=.1)
    c.caixa("#2f9a62", (.1, -.15, .635), (.1, .05, .06), ch=.1).caixa("#2f9a62", (.1, -.15, .555), (.1, .05, .06), ch=.1)
    c.caixa(C2, (0, -.02, .88), (.38, .34, .32), ch=.08)
    for s in (-1, 1):
        c.perfil("#ffe14a", [(s * .03, .86), (s * .15, .92), (s * .145, .84), (s * .06, .815)], -.205, -.185, brilho=True)
        c.cone(C, (s * .24, .02, .86), .06, .005, .14, 4, rot=(0, s * 60, 0))
        galhada(c, GALHO, (s * .12, 0, 1.0), s, 1, [(0, 0, 0), (.06, 0, .12), (.15, 0, .2), (.17, 0, .36)],
                [(1, (-.05, 0, .13)), (2, (.12, 0, .07))], .04)
    c.caixa(PE, (0, -.192, .77), (.18, .01, .025), ch=0)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .09, 0, .36)).caixa(C, (s * .1, 0, .25), (.1, .11, .24), ch=.12)
                  .caixa(PE, (s * .11, -.04, .06), (.15, .24, .12), (.8, .7), ch=.12))
        b = Peca("braco_" + l, (s * .2, 0, .65))
        b.caixa(C, (s * .26, -.01, .57), (.1, .11, .24), rot=(0, s * -25, 0), ch=.12)
        b.caixa(C2, (s * .32, -.07, .4), (.11, .12, .22), rot=(-25, 0, 0), ch=.12)
        for k in (-1, 0, 1):
            b.cone(GALHO, (s * .32 + k * .04, -.14, .27), .028, .004, .13, 4, rot=(155, 0, 0))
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


# ---------------------------------------------------------------- inimigos do guia de campo
def membros(c, cor, bota, xs, z, larg, frente=.05):
    """Par de pernas simples."""
    return [Peca("perna_" + l, (s * xs, 0, z)).caixa(cor, (s * xs, 0, z * .62), (larg, larg * 1.1, z * .8), ch=.12)
            .caixa(bota, (s * xs, -frente, .07), (larg * 1.25, larg * 1.9, .14), (.85, .75), ch=.15) for s, l in ((-1, "d"), (1, "e"))]


def olhos(p, x, y, z, e=1, cor="#ffdf2b"):
    for s in (-1, 1):
        p.perfil(cor, [(s * x * .4, 0), (s * x * 1.7, .06 * e), (s * x * 1.6, -.03 * e), (s * x * .6, -.045 * e)], y - .02, y, (0, 0, z), brilho=True)


def biscoito():
    M, M2, GLACE = "#c4783a", "#a9612b", "#fff0dc"
    c = Peca("corpo", (0, 0, .34))
    c.caixa(M, (0, 0, .5), (.34, .18, .36), (1.12, 1), ch=.16)
    c.cone(M, (0, 0, .92), .27, .27, .2, 10, rot=(90, 0, 0)).cone(M2, (0, .02, .92), .285, .285, .16, 10, rot=(90, 0, 0))
    for s in (-1, 1):
        c.caixa(PRETO, (s * .1, -.11, .95), (.06, .02, .08), ch=0)
        c.caixa(PRETO, (s * .1, -.115, 1.015), (.13, .02, .03), rot=(0, s * -22, 0), ch=0)
    c.caixa(GLACE, (0, -.11, .83), (.16, .02, .03), ch=0)
    for z in (.56, .43):
        c.bola(VERMELHO, (0, -.1, z), .035)
    c.caixa(VERMELHO, (0, 0, .7), (.38, .27, .1), ch=.25)
    ca = Peca("cachecol", (.1, .12, .7))
    ca.caixa(VERMELHO, (.12, .32, .72), (.15, .42, .05), rot=(8, 0, -12), ch=.1).caixa("#8d1826", (.17, .56, .75), (.17, .1, .05), rot=(8, 0, -12), ch=.1)
    ps = [c, ca]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .1, 0, .36)).caixa(M, (s * .11, 0, .19), (.15, .17, .36), ch=.16).caixa(GLACE, (s * .11, 0, .12), (.16, .18, .04), ch=0))
        ps.append(Peca("braco_" + l, (s * .18, 0, .62)).caixa(M, (s * .31, 0, .56), (.3, .15, .14), rot=(0, s * 25, 0), ch=.16)
                  .caixa(GLACE, (s * .37, 0, .53), (.04, .16, .15), rot=(0, s * 25, 0), ch=0))
    return ps


def maldito():
    c = Peca("corpo")
    c.caixa(VERMELHO, (0, 0, .36), (.74, .74, .56), ch=.03)
    c.caixa("#3a0d18", (0, 0, .645), (.64, .64, .02), ch=0)
    for x in (-.25, .25):
        c.caixa(OURO, (x, 0, .36), (.11, .76, .57), ch=0)
    d = Peca("cara")  # some enquanto a caixa finge dormir
    olhos(d, .13, -.375, .42, 2)
    for x in (-.27, -.09, .09, .27):
        d.cone(BRANCO, (x, -.33, .72), .07, .004, .16, 4)
    for x in (-.27, .27):
        for y in (-.27, .27):
            d.caixa(PRETO, (x * 1.15, y * 1.15, .1), (.17, .2, .2), ch=.12)
    t = Peca("tampa", (0, .38, .66))
    t.caixa(VERMELHO, (0, 0, .74), (.84, .84, .16), ch=.1)
    for x in (-.25, .25):
        t.caixa(OURO, (x, 0, .74), (.12, .86, .18), ch=.05)
    for x in (-.3, -.1, .1, .3):
        t.cone(BRANCO, (x, -.35, .61), .004, .07, .15, 4)
    laco(t, .83, 1.05, OURO)
    return [c, d, t]


def artilheiro():
    B = "#e3e0fb"
    c = Peca("corpo")
    c.bola(B, (0, 0, .48), .42, 2, (1, 1, .9)).bola(B, (0, 0, 1.03), .28, 2)
    c.cone("#2f4a94", (0, .02, 1.4), .31, .23, .36, 9).cone("#243a78", (0, .02, 1.23), .34, .34, .05, 9).cone("#8a93b8", (0, .02, 1.33), .305, .29, .04, 9)
    c.cone("#ef8a2a", (0, -.36, 1.02), .05, .004, .28, 5, rot=(90, 0, 0))
    for s in (-1, 1):
        c.caixa(PRETO, (s * .1, -.255, 1.1), (.05, .04, .05), ch=.2).caixa(PRETO, (s * .1, -.26, 1.155), (.13, .04, .03), rot=(0, s * -22, 0), ch=0)
        c.tubo(MADEIRA, [(s * .27, 0, .86), (s * .4, -.16, .74), (s * .26, -.36, .7)], [.05, .05, .04], 5)
        c.caixa(PRETO, (s * .2, -.08, .07), (.22, .32, .14), (.8, .8), ch=.15)
    k = Peca("canhao", (0, -.2, .66))
    k.cone("#3f5fae", (0, -.44, .68), .16, .19, .62, 9, rot=(90, 0, 0)).cone("#8a93b8", (0, -.74, .68), .23, .23, .1, 9, rot=(90, 0, 0))
    k.cone(PRETO, (0, -.795, .68), .15, .15, .02, 9, rot=(90, 0, 0)).cone("#8a93b8", (0, -.2, .68), .2, .2, .07, 9, rot=(90, 0, 0))
    return [c, k]


def corvo():
    P, P2 = "#443c4f", "#2c2634"
    c = Peca("corpo")
    c.caixa(P, (0, .02, 0), (.32, .56, .3), (.8, .85), rot=(-18, 0, 0), ch=.18).caixa(P, (0, -.32, .17), (.26, .28, .26), ch=.18)
    c.cone(OURO, (0, -.55, .13), .1, .01, .3, 4, rot=(100, 0, 0)).cone(OURO, (0, .1, .19), .1, .1, .06, 8)
    olhos(c, .07, -.455, .22, .8)
    for x in (-.12, 0, .12):
        c.caixa(P2, (x, .44, -.12), (.1, .4, .04), rot=(-18, 0, x * -90), ch=.1)
    for s in (-1, 1):
        c.tubo(OURO, [(s * .09, 0, -.12), (s * .1, -.02, -.27), (s * .05, -.09, -.33)], [.03, .03, .015], 4)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        a = Peca("asa_" + l, (s * .14, 0, .08))
        a.caixa(P, (s * .4, -.03, .1), (.52, .2, .09), rot=(0, s * -8, 0), ch=.15).cone(OURO, (s * .63, -.03, .15), .07, .07, .13, 6)
        for k in range(5):
            a.caixa((P2, P)[k % 2], (s * (.3 + k * .15), .19 + k * .015, .1 + k * .025), (.13, .5 - abs(k - 2) * .04, .035), rot=(0, s * -8, s * (-6 - k * 7)), ch=.1)
        ps.append(a)
    b = Peca("carga").bola(VERMELHO, (0, -.03, -.55), .2, 2).cone(OURO, (0, -.03, -.35), .07, .07, .07, 7)
    return ps + [b]


def guardiao():
    c = Peca("corpo", (0, 0, .2))
    for i, (z, r) in enumerate(((.3, .3), (.46, .37), (.62, .38), (.78, .33))):
        c.saia(("#8d5230", "#a0603a")[i % 2], z, r, z + .24, r * .62, 8, .8, i * .4, .07)
    c.caixa(PRETO, (0, -.12, .99), (.46, .36, .17), ch=.1)
    olhos(c, .1, -.31, .99, 1.3)
    c.saia(VERDE, 1.1, .5, 1.62, .1, 6, .9, .3, .06).cone(VERDE, (0, 0, 1.7), .22, .01, .42, 6)
    ps = [c] + membros(c, "#7a4527", VERDE_ESC, .17, .24, .2)
    ps.append(Peca("braco_d", (-.34, 0, .72)).caixa(VERDE_ESC, (-.46, -.05, .6), (.2, .24, .26), rot=(0, 20, 0), ch=.15))
    e = Peca("escudo", (.2, 0, .7))
    e.caixa(VERDE_ESC, (.36, -.2, .66), (.18, .34, .18), ch=.15)
    e.cone(VERDE, (.16, -.46, .66), .44, .44, .1, 10, rot=(90, 0, 0)).cone(VERDE_ESC, (.16, -.52, .66), .34, .34, .04, 10, rot=(90, 0, 0))
    e.perfil(OURO, [(math.sin(k * math.pi / 5) * .22 * (1 if k % 2 == 0 else .45), math.cos(k * math.pi / 5) * .22 * (1 if k % 2 == 0 else .45)) for k in range(10)], -.58, -.53, (.16, 0, .66))
    for k in range(6):
        a = k * math.tau / 6 + .5
        e.bola(VERMELHO, (.16 + math.cos(a) * .39, -.53, .66 + math.sin(a) * .39), .045)
    return ps + [e]


def rato():
    P, P2 = "#8b8696", "#6d6878"
    c = Peca("corpo", (0, 0, .4))
    c.caixa(VERMELHO, (0, 0, .58), (.36, .3, .36), (.85, .85), ch=.12).caixa(PRETO, (0, 0, .47), (.38, .32, .06), ch=.1).caixa(OURO, (0, -.16, .47), (.1, .03, .09), ch=.1)
    for x in (-.09, .09):
        c.caixa(OURO, (x, -.15, .63), (.03, .03, .2), ch=0)
    c.caixa(P, (0, -.04, .93), (.34, .34, .3), ch=.16).caixa(P2, (0, -.27, .88), (.18, .22, .15), (.8, .8), ch=.18).caixa(PRETO, (0, -.385, .91), (.07, .05, .06), ch=.2)
    olhos(c, .08, -.215, 1.0, .9)
    for s in (-1, 1):
        c.cone(P, (s * .21, .02, 1.12), .16, .16, .06, 8, rot=(90, 0, 0)).cone("#e58a96", (s * .21, -.02, 1.12), .1, .1, .04, 8, rot=(90, 0, 0))
    c.caixa(VERMELHO, (0, 0, 1.17), (.24, .24, .19), (1.12, 1.12), ch=.08).caixa(OURO, (0, 0, 1.09), (.27, .27, .04), ch=.1).bola(BRANCO, (0, 0, 1.31), .07)
    c.tubo("#e58a96", [(0, .16, .46), (.06, .34, .36), (.2, .44, .42), (.22, .56, .56)], [.035, .03, .025, .012], 5)
    k = Peca("chave", (0, .16, .64))
    k.cone(OURO, (0, .24, .64), .035, .035, .18, 6, rot=(90, 0, 0))
    for s in (-1, 1):
        pts = [(s * .13 + math.cos(a) * .1, .33, .64 + math.sin(a) * .1) for a in [q * math.tau / 8 for q in range(9)]]
        k.tubo(OURO, pts, [.035] * 9, 5)
    ps = [c, k]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .1, 0, .4)).caixa(BRANCO, (s * .1, 0, .28), (.13, .15, .24), ch=.12).caixa(VERMELHO, (s * .1, -.03, .13), (.15, .25, .11), ch=.15)
                  .caixa("#bfe4ff", (s * .1, -.04, .035), (.04, .36, .07), ch=.1))
    la = Peca("lanca", (-.22, -.02, .68))
    la.caixa(VERMELHO, (-.25, -.08, .64), (.13, .24, .14), ch=.15).caixa(P, (-.25, -.22, .62), (.12, .1, .12), ch=.2)
    for q in range(8):
        la.cone((BRANCO, VERMELHO)[q % 2], (-.25, .16 - q * .13, .62), .042, .042, .131, 6, rot=(90, 0, 0))
    la.cone("#d5d9ea", (-.25, -.95, .62), .09, .004, .28, 4, rot=(90, 0, 0))
    return ps + [la]


# ---------------------------------------------------------------- elites
def golem():
    F, F2, O2 = "#4b4552", "#393340", "#c98a1c"
    c = Peca("corpo", (0, 0, .6))
    c.cone(O2, (0, 0, .62), .74, .7, .14, 8, rot=(0, 0, 22.5)).cone(OURO, (0, 0, 1.12), .66, .42, .88, 8, rot=(0, 0, 22.5)).cone(OURO, (0, 0, 1.65), .44, .28, .2, 8, rot=(0, 0, 22.5))
    c.tubo(O2, [(-.17, 0, 1.7), (-.17, 0, 1.96), (0, 0, 2.06), (.17, 0, 1.96), (.17, 0, 1.7)], [.065] * 5, 6)
    c.caixa("#2a1a10", (0, -.55, .86), (.62, .16, .22), rot=(-15, 0, 0), ch=.05)
    for s in (-1, 1):
        c.caixa("#ffdf2b", (s * .14, -.64, .86), (.13, .04, .13), rot=(-15, 0, 0), ch=0, brilho=True)
        c.caixa(F, (s * .62, 0, 1.4), (.42, .46, .36), rot=(0, s * 18, 0), ch=.14)
    c.caixa(O2, (0, -.5, 1.03), (.78, .2, .07), rot=(-15, 0, 0), ch=.1).bola(O2, (0, 0, .5), .19, 1)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .3, 0, .6)).caixa(F2, (s * .3, 0, .4), (.24, .26, .36), ch=.12).caixa(F, (s * .32, -.05, .13), (.36, .46, .26), (.85, .8), ch=.12))
        ps.append(Peca("braco_" + l, (s * .74, 0, 1.36)).caixa(F2, (s * .84, -.04, 1.08), (.22, .24, .44), rot=(0, s * -10, 0), ch=.12)
                  .caixa(F, (s * .92, -.14, .68), (.48, .52, .5), rot=(8, s * -10, 0), ch=.12))
    return ps


def feiticeira():
    V, V2, CR = "#36406f", "#28305a", "#5fe0f0"
    c = Peca("corpo", (0, 0, .2))
    c.saia(GELO, .16, .5, .5, .3, 8, .75, .2, .08).saia(V2, .24, .47, .8, .2, 8, .85, 0, .06).cone(V, (0, 0, .92), .19, .27, .34, 8)
    c.bola(CR, (0, -.25, 1.0), .07, 1, (1, .5, 1.3), brilho=True)
    c.caixa(PELE, (0, -.02, 1.3), (.32, .3, .32), ch=.1).caixa(NEVE, (0, .06, 1.42), (.42, .36, .22), ch=.18).caixa(NEVE, (0, .2, 1.24), (.4, .14, .5), ch=.18)
    for s in (-1, 1):
        c.caixa(PRETO, (s * .08, -.18, 1.31), (.05, .02, .07), ch=0).caixa(NEVE, (s * .08, -.185, 1.375), (.12, .03, .03), rot=(0, s * -18, 0), ch=0)
        c.bola(NEVE, (s * .3, .16, 1.34), .13, 1).bola(NEVE, (s * .4, .2, 1.18), .1, 1)
        c.caixa(V, (s * .28, 0, 1.03), (.2, .26, .16), rot=(0, s * 20, 0), ch=.15)
    for x, h in ((-.2, .16), (-.1, .24), (0, .36), (.1, .24), (.2, .16)):
        c.cone(CR, (x, -.04, 1.52 + h / 2), .065, .005, h, 4, brilho=abs(x) < .05)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        b = Peca("braco_" + l, (s * .32, 0, 1.02)).caixa("#8fb4ea", (s * .42, -.08, .86), (.16, .2, .32), rot=(-22, s * -18, 0), ch=.14).caixa(PELE, (s * .47, -.17, .7), (.12, .13, .12), ch=.18)
        if s > 0:
            b.cone(MADEIRA_ESC, (.47, -.24, .88), .035, .035, 1.2, 6).caixa(OURO, (.47, -.24, 1.45), (.12, .12, .07), ch=.2)
        ps.append(b)
    ps.append(Peca("cristal", (.47, -.24, 1.6)).cone(CR, (.47, -.24, 1.7), .13, .005, .26, 5, brilho=True).cone(CR, (.47, -.24, 1.52), .005, .13, .12, 5, brilho=True))
    return ps


def bode_yule():
    P, P2 = "#dba23c", "#c0862b"
    c = Peca("corpo", (0, 0, .8))
    for x in (-.15, .15):
        for z in (.82, 1.02):
            c.caixa((P, P2)[(x > 0) ^ (z > 1)], (x, .1, z), (.27, 1.1, .19), ch=.14)
    for y in (-.3, .5):
        c.caixa(VERMELHO, (0, y, .92), (.62, .13, .46), ch=.06)
    c.caixa(VERMELHO, (0, .1, 1.17), (.5, .5, .1), ch=.15).caixa(P, (0, .72, 1.12), (.14, .16, .34), rot=(-28, 0, 0), ch=.15)
    for s in (-1, 1):
        c.caixa(VERMELHO, (s * .2, .12, 1.3), (.36, .2, .13), rot=(0, s * -24, 0), ch=.2)
    h = Peca("cabeca", (0, -.4, 1.05))
    h.caixa(P, (0, -.55, 1.2), (.32, .32, .52), rot=(28, 0, 0), ch=.12).caixa(VERMELHO, (0, -.5, 1.12), (.37, .37, .12), rot=(28, 0, 0), ch=.08)
    h.caixa(P, (0, -.78, 1.42), (.38, .5, .34), (.85, .85), rot=(14, 0, 0), ch=.12).caixa(P2, (0, -1.02, 1.32), (.26, .2, .22), rot=(14, 0, 0), ch=.15).caixa(P2, (0, -.98, 1.13), (.12, .1, .24), (1.2, 1.2), ch=.15)
    olhos(h, .1, -1.035, 1.47, 1.3)
    for s in (-1, 1):
        pts = [(s * .12, -.68, 1.58), (s * .17, -.6, 1.84), (s * .24, -.36, 1.96), (s * .31, -.14, 1.82), (s * .35, -.12, 1.58), (s * .37, -.28, 1.46)]
        for k in range(5):
            h.tubo((P, VERMELHO, P, P2, P)[k], [pts[k], pts[k + 1]], [.1 - k * .012, .09 - k * .012], 6)
        h.caixa(P2, (s * .26, -.62, 1.46), (.2, .1, .1), rot=(0, s * 18, 0), ch=.2)
    ps = [c, h]
    for n, (x, y) in enumerate(((-.19, -.32), (.19, -.32), (-.19, .5), (.19, .5)), 1):
        ps.append(Peca("perna_%d" % n, (x, y, .8)).caixa(P, (x, y, .42), (.2, .2, .74), ch=.12).caixa(VERMELHO, (x, y, .34), (.23, .23, .11), ch=.08).caixa(P2, (x, y - .02, .07), (.23, .25, .14), ch=.12))
    return ps


# ---------------------------------------------------------------- chefes da expansão
def corrompido():
    T, T2, G, G2 = "#7a4a34", "#5d3527", "#2f7a4c", "#235e3e"
    c = Peca("corpo", (0, 0, .7))
    c.cone(T2, (0, 0, .85), .3, .34, .5, 7)
    for k, (z, r0, h) in enumerate(((.95, 1.02, .85), (1.5, .84, .75), (2.0, .6, .8))):
        c.saia((G2, G, G2)[k], z, r0, z + h, .12, 8, .84, k * .4, .1)
    c.caixa("#1c1420", (0, -.55, 1.72), (.86, .3, .27), rot=(-22, 0, 0), ch=.08)
    olhos(c, .2, -.7, 1.72, 2.2)
    estrela(c, (0, 0, 2.98), .34, "#ffd23d")
    for x, y, z, q in ((-.5, -.6, 1.12, 0), (.1, -.86, 1.08, 1), (.6, -.5, 1.15, 0), (-.35, -.45, 2.12, 1), (.36, -.42, 2.1, 0)):
        c.bola((VERMELHO, OURO)[q], (x, y, z), .1, 1)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .26, 0, .75)).caixa(T, (s * .3, 0, .48), (.24, .26, .5), rot=(0, s * -8, 0), ch=.12).caixa(T2, (s * .34, -.08, .13), (.36, .5, .26), (.8, .75), ch=.12))
        b = Peca("braco_" + l, (s * .7, 0, 1.5)).tubo(T, [(s * .6, 0, 1.5), (s * 1.05, -.06, 1.42), (s * 1.3, -.2, 1.0), (s * 1.28, -.36, .78)], [.15, .14, .13, .12], 6)
        b.caixa(T2, (s * 1.28, -.42, .62), (.34, .36, .32), ch=.14)
        for k in (-1, 0, 1):
            b.cone(T, (s * 1.28 + k * .11, -.55, .4), .06, .008, .26, 4, rot=(165, 0, 0))
        b.caixa(PRETO, (s * 1.02, -.12, 1.22), (.02, .02, .22), ch=0).bola(VERMELHO, (s * 1.02, -.12, .98), .17, 2).cone(OURO, (s * 1.02, -.12, 1.15), .06, .06, .06, 6)
        ps.append(b)
    return ps


def rei():
    R1, R2, F = "#b81f2d", "#8d1826", "#8791ab"
    c = Peca("corpo")
    c.caixa(R1, (0, .2, .62), (1.15, 1.7, .5), (1.12, 1.05), ch=.08).caixa(R2, (0, .1, .9), (.95, 1.2, .08), ch=0)
    c.caixa(R1, (0, 1.0, 1.15), (1.15, .2, .85), (1.05, 1), rot=(-12, 0, 0), ch=.1).caixa(R1, (0, -.72, .78), (1.1, .3, .4), ch=.12)
    for s in (-1, 1):
        c.tubo(OURO, [(s * .52, 1.15, .1), (s * .52, -.75, .1), (s * .52, -1.1, .22), (s * .52, -1.22, .5), (s * .52, -1.05, .66)], [.065] * 5, 6)
        c.tubo(OURO, [(s * .63, -.85, .98), (s * .65, -.1, .9), (s * .65, .55, 1.0), (s * .62, 1.0, 1.55), (s * .58, 1.15, 1.68)], [.06] * 5, 6)
        for y in (-.5, .7):
            c.caixa(OURO, (s * .52, y, .25), (.08, .1, .3), ch=0)
    c.caixa(R1, (0, .3, 1.25), (.66, .5, .66), (.85, .9), ch=.12).caixa(BRANCO, (0, .04, 1.25), (.16, .06, .6), ch=.1)
    c.caixa(PELE, (0, .22, 1.78), (.42, .4, .36), ch=.1).caixa(NEVE, (0, .02, 1.6), (.46, .16, .36), (1.1, 1), ch=.2).caixa(NEVE, (0, .36, 1.75), (.5, .2, .42), ch=.18)
    c.caixa(PELE, (0, -.02, 1.76), (.09, .1, .09), ch=.2)
    for s in (-1, 1):
        c.caixa(PRETO, (s * .1, .015, 1.83), (.06, .02, .07), ch=0).caixa(NEVE, (s * .1, .005, 1.9), (.15, .04, .045), rot=(0, s * -16, 0), ch=0)
        c.caixa(NEVE, (s * .36, .28, 1.5), (.3, .44, .18), rot=(0, s * 16, 0), ch=.2)
        c.caixa("#2b3a7a", (s * .4, .02, 1.25), (.2, .5, .2), rot=(18, 0, 0), ch=.14).caixa("#1f2b5c", (s * .36, -.28, 1.12), (.2, .2, .2), ch=.16)
    c.cone(OURO, (0, .24, 2.02), .25, .29, .16, 8)
    for k in range(8):
        a = k * math.tau / 8
        c.cone(OURO, (math.cos(a) * .26, .24 + math.sin(a) * .26, 2.16), .07, .005, .2, 4)
    c.bola("#5fe0f0", (0, -.03, 2.03), .055, 1, brilho=True)
    f = Peca("farois", (0, -.88, .82))
    for s in (-1, 1):
        f.caixa(OURO, (s * .36, -.87, .82), (.3, .1, .27), ch=.1).caixa("#fff27a", (s * .36, -.93, .82), (.21, .05, .18), ch=0, brilho=True)
    la = Peca("lamina", (0, -1.0, .5))
    la.caixa(F, (0, -1.36, .42), (1.75, .1, .66), (.92, 1), rot=(24, 0, 0), ch=.04).caixa("#b9c3da", (0, -1.52, .1), (1.8, .14, .1), rot=(24, 0, 0), ch=0)
    for s in (-1, 1):
        la.caixa("#5d667f", (s * .4, -1.08, .42), (.1, .5, .1), ch=0)
    return [c, f, la]


def krampus():
    P, P2, CH = "#5a2f58", "#452244", "#ecc490"
    c = Peca("corpo", (0, 0, .8))
    c.caixa(P2, (0, 0, .95), (.6, .42, .4), (1.1, 1), ch=.12).caixa(P, (0, -.04, 1.42), (.86, .54, .66), (1.12, 1.05), rot=(10, 0, 0), ch=.14)
    c.caixa("#2a1a10", (0, -.02, 1.1), (.72, .52, .12), ch=.1).caixa(OURO, (0, -.29, 1.1), (.2, .06, .18), ch=.15)
    c.caixa(VERMELHO, (0, -.27, .84), (.28, .05, .46), (1, 1), ch=.05)
    for s in (-1, 1):
        c.caixa(VERMELHO, (s * .27, -.3, 1.46), (.12, .1, .66), rot=(10, s * -8, 0), ch=.08)
    c.caixa(P, (0, -.26, 1.95), (.5, .46, .44), ch=.12).caixa(P2, (0, -.5, 1.82), (.32, .18, .2), ch=.16).caixa("#ee3a48", (0, -.62, 1.63), (.13, .05, .32), rot=(-8, 0, 0), ch=.12)
    olhos(c, .13, -.485, 2.02, 1.8)
    for s in (-1, 1):
        c.cone(P2, (s * .34, -.2, 1.98), .1, .005, .26, 4, rot=(0, s * 70, 0))
        pts = [(s * .16, -.2, 2.12), (s * .24, -.14, 2.4), (s * .42, -.02, 2.52), (s * .56, .1, 2.38), (s * .54, .08, 2.18)]
        for k in range(4):
            c.tubo((CH, "#d3a56c")[k % 2], [pts[k], pts[k + 1]], [.115 - k * .015, .1 - k * .018], 6)
        c.cone(BRANCO, (s * .08, -.58, 1.75), .028, .003, .09, 4, rot=(180, 0, 0))
    ce = Peca("cesto", (0, .3, 1.5))
    ce.caixa(MADEIRA, (0, .58, 1.6), (.66, .5, .78), (1.2, 1.2), ch=.05).caixa("#2a1a10", (0, .58, 2.0), (.64, .48, .02), ch=0)
    for z in (1.42, 1.76, 1.98):
        ce.caixa(MADEIRA_ESC, (0, .58, z), (.72 + (z - 1.42) * .18, .56 + (z - 1.42) * .16, .08), ch=.05)
    ce.caixa(VERMELHO, (-.12, .58, 2.06), (.26, .24, .22), rot=(0, 12, 20), ch=.06).caixa(OURO, (.17, .54, 2.05), (.2, .2, .2), rot=(0, -14, 0), ch=.06)
    ps = [c, ce]
    for s, l in ((-1, "d"), (1, "e")):
        ps.append(Peca("perna_" + l, (s * .24, 0, .85)).caixa(P2, (s * .26, 0, .55), (.28, .32, .5), ch=.14).caixa(P, (s * .28, .05, .26), (.2, .22, .26), ch=.12).caixa(CH, (s * .28, -.03, .08), (.28, .38, .16), (.8, .75), ch=.12))
        b = Peca("braco_" + l, (s * .56, 0, 1.62)).caixa(P, (s * .66, -.04, 1.4), (.28, .3, .46), rot=(0, s * -14, 0), ch=.14).caixa(P2, (s * .76, -.2, 1.05), (.26, .28, .42), rot=(-28, 0, 0), ch=.14)
        for k in (-1, 0, 1):
            b.cone(CH, (s * .78 + k * .08, -.36, .82), .04, .005, .15, 4, rot=(160, 0, 0))
        ps.append(b)
    si = Peca("sino", (.78, -.34, .9))
    for k in range(4):
        si.caixa("#4b4552", (.78, -.34, .82 - k * .1), (.07 if k % 2 else .03, .03 if k % 2 else .07, .11), ch=0)
    si.cone(OURO, (.78, -.34, .34), .2, .08, .28, 8).cone("#c98a1c", (.78, -.34, .19), .23, .2, .06, 8).bola("#c98a1c", (.78, -.34, .14), .06)
    return ps + [si]


# ---------------------------------------------------------------- vila
def poste():
    """Poste baixo do cordão de luzes. Os fios e as lâmpadas nascem no jogo."""
    p = Peca("poste")
    p.caixa(NEVE, (0, 0, .06), (.4, .4, .16), (.7, .7), ch=.3)
    for k in range(7):
        p.cone((BRANCO, VERMELHO)[k % 2], (0, 0, .12 + k * .15), .07, .07, .151, 7)
    p.caixa(MADEIRA_ESC, (0, 0, 1.17), (.2, .2, .08), ch=.15).bola(OURO, (0, 0, 1.28), .1)
    return [p]


def bengala():
    p = Peca("bengala")
    p.caixa(NEVE, (0, 0, .08), (.7, .7, .2), (.7, .7), ch=.3)
    pts = [(0, 0, k * .2) for k in range(9)] + [(.38 - math.cos(a) * .38, 0, 1.6 + math.sin(a) * .38) for a in [math.pi * q / 7 for q in range(1, 8)]] + [(.76, 0, 1.42)]
    for i in range(len(pts) - 1):
        p.tubo((BRANCO, VERMELHO)[i % 2], [pts[i], pts[i + 1]], [.12, .12], 7)
    for s in (-1, 1):
        p.caixa(VERDE, (s * .17, -.12, .95), (.3, .08, .18), rot=(0, s * 22, 0), ch=.2)
    p.caixa(OURO, (0, -.15, .95), (.12, .08, .12), ch=.2)
    return [p]


def pilha():
    p = Peca("pilha")
    def caixa(x, y, z, e, cor, fita, g):
        p.caixa(cor, (x, y, z + e * .4), (e, e, e * .8), rot=(0, 0, g), ch=.04)
        for s in ((.2, 1.03), (1.03, .2)):
            p.caixa(fita, (x, y, z + e * .4), (e * s[0], e * s[1], e * .82), rot=(0, 0, g), ch=0)
        for s in (-1, 1):
            p.caixa(fita, (x + s * e * .16, y, z + e * .9), (e * .34, e * .16, e * .1), rot=(0, s * -28, g), ch=.2)
    caixa(-.42, 0, 0, .8, "#2f7f56", OURO, 8)
    caixa(.45, -.1, 0, .72, VERMELHO, BRANCO, -14)
    caixa(0, .55, 0, .7, "#3a62c4", OURO, 20)
    caixa(0, .05, .62, .56, "#7d3fc0", "#ffd9f2", 30)
    caixa(.1, -.65, 0, .42, OURO, VERMELHO, 12)
    return [p]


def fogueira():
    p = Peca("fogueira")
    for k in range(9):
        a = k * math.tau / 9
        p.bola(PEDRA, (math.cos(a) * .62, math.sin(a) * .62, .1), .17, 1, (1, 1, .8))
    for k in range(4):
        p.cone(MADEIRA, (0, 0, .2), .09, .09, 1.0, 6, rot=(90, 14, k * 45))
    for c, n, r, h in (("#ff6a1f", 7, .34, .85), ("#ffb02e", 6, .23, 1.05), ("#fff0a0", 5, .12, .8)):
        p.saia(c, .22, r, h, .01, n, .7, r * 9, .05)
    n = len(p.m)
    for i in range(n - 0):
        if p.v and p.c[i][0] > .95 and p.c[i][1] > .1:
            p.m[i] = 1
    return [p]


def estrelao():
    p = Peca("estrelao")
    p.caixa(NEVE, (0, 0, .08), (.6, .6, .2), (.7, .7), ch=.3).caixa(MADEIRA_ESC, (0, 0, .7), (.13, .13, 1.3), ch=.1)
    estrela(p, (0, 0, 1.75), .52, "#ffd23d")
    for k in range(5):
        a = k * math.tau / 5
        p.bola(LUZES[k], (math.sin(a) * .56, -.02, 1.75 + math.cos(a) * .56), .07, brilho=True)
    for s in (-1, 1):
        p.caixa(VERMELHO, (s * .13, -.09, 1.18), (.24, .07, .14), rot=(0, s * 20, 0), ch=.2)
    return [p]


def sinos():
    p = Peca("sinos")
    for x in (-.75, .75):
        p.caixa(MADEIRA_ESC, (x, 0, .95), (.16, .16, 1.9), ch=.1).caixa(NEVE, (x, 0, .08), (.46, .46, .2), (.7, .7), ch=.3)
    p.caixa(MADEIRA, (0, 0, 1.92), (1.9, .18, .16), ch=.1).caixa(NEVE, (0, 0, 2.04), (1.8, .22, .1), ch=.3)
    for x, z in ((-.32, 1.35), (.32, 1.35)):
        p.cone(OURO, (x, 0, z), .27, .11, .42, 8).cone("#c98a1c", (x, 0, z - .2), .3, .27, .06, 8).bola("#c98a1c", (x, 0, z - .27), .07).caixa(PRETO, (x, 0, z + .32), (.03, .03, .24), ch=0)
    for k in range(9):
        p.bola(VERDE, (-.8 + k * .2, -.08, 1.9 - math.sin(k * math.pi / 8) * .1), .11)
        p.bola(LUZES[k % 5], (-.8 + k * .2, -.2, 1.86 - math.sin(k * math.pi / 8) * .1), .05, brilho=True)
    for s in (-1, 1):
        p.caixa(VERMELHO, (s * .15, -.18, 1.78), (.28, .08, .18), rot=(0, s * 20, 0), ch=.2)
    return [p]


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
            p.bola(LUZES[(i * 2 + (s > 0)) % 5], (x + s * (m + .08) * (1 - t), y - prof / 2 - .1, z + alt * t - .1), .085, brilho=True)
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
    for k in range(7):  # guirlanda enrolada e laço
        a = k * 1.25
        p.bola(VERDE, (math.cos(a) * .16, math.sin(a) * .16, .75 + k * .2), .1)
        p.bola((VERMELHO, OURO)[k % 2], (math.cos(a + .6) * .2, math.sin(a + .6) * .2, .85 + k * .2), .045)
    for s in (-1, 1):
        p.caixa(VERMELHO, (s * .13, -.17, 2.02), (.24, .07, .15), rot=(0, s * 20, 0), ch=.2)
        p.caixa(VERMELHO, (s * .07, -.17, 1.86), (.08, .05, .24), rot=(0, s * -16, 0), ch=.1)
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


def guia():
    """Poder Estrela-guia. No jogo, gira em volta de Noel."""
    p = Peca("guia")
    estrela(p, (0, 0, 0), .34, "#ffd23d")
    p.tubo("#fff0a0", [(-.38, .06, -.2), (-.3, .06, -.33), (-.12, .06, -.4)], [.012, .03, .012], 4)
    return [p]


def gancho():
    """Poder Bengala: vai e volta girando."""
    p = Peca("gancho")
    pts = [(-.12, 0, -.36 + k * .1) for k in range(5)] + [(.03 - math.cos(a) * .15, 0, .06 + math.sin(a) * .2) for a in [math.pi * q / 6 for q in range(1, 7)]] + [(.18, 0, -.06)]
    for i in range(len(pts) - 1):
        p.tubo((BRANCO, "#e0303f")[i % 2], [pts[i], pts[i + 1]], [.062, .062], 7)
    return [p]


def badalo():
    p = Peca("badalo")
    p.cone(OURO, (0, 0, .03), .25, .1, .36, 9).cone("#c98a1c", (0, 0, -.17), .29, .25, .07, 9).bola("#c98a1c", (0, 0, -.24), .07, 1).bola(OURO, (0, 0, .23), .07, 1)
    for s in (-1, 1):
        p.tubo("#fff0a0", [(s * .33, 0, .16), (s * .38, 0, .02), (s * .35, 0, -.12)], [.012, .025, .012], 4)
        p.caixa("#d62a3a", (s * .1, -.12, .27), (.17, .06, .1), rot=(0, s * 22, 0), ch=.2)
    return [p]


def pisca():
    p = Peca("pisca")
    p.cone("#2f7a4c", (0, 0, .24), .1, .09, .16, 8).bola("#4ad4ff", (0, 0, 0), .2, 2, (1, 1, 1.25), brilho=True)
    p.perfil("#fff27a", [(.05, .17), (-.09, -.03), (0, -.02), (-.05, -.18), (.1, .04), (.01, .03)], -.25, -.21, brilho=True)
    for a in (-60, -20, 200, 240):
        x, z = math.cos(math.radians(a)), math.sin(math.radians(a))
        p.tubo("#fff27a", [(x * .28, 0, z * .3), (x * .39, 0, z * .4)], [.02, .012], 4)
    return [p]


def brasa():
    p = Peca("brasa")
    p.saia("#ff5a1f", -.24, .26, .34, .01, 7, .72, 0, .05).saia("#ffab2e", -.24, .2, .2, .01, 6, .7, .5, .05).saia("#fff0a0", -.24, .12, .06, .01, 5, .7, .2, .03)
    for i in range(len(p.m)):
        p.m[i] = 1
    for k in range(3):
        p.cone(MADEIRA, (0, 0, -.28), .055, .055, .62, 6, rot=(90, 8, k * 60))
    return [p]


def duplo():
    p = Peca("duplo")
    for x, z, y, cor in ((-.13, .06, .1, "#2f7fd6"), (.12, -.07, -.1, "#e0303f")):
        p.bola(cor, (x, y, z), .2, 2).cone(OURO, (x, y, z + .21), .07, .07, .07, 7)
        p.caixa(BRANCO, (x, y, z), (.41, .41, .05), ch=.2)
    return [p]


# passivas: só ícones
def botas():
    p = Peca("botas")
    for x, y in ((-.13, .1), (.12, -.08)):
        p.caixa("#c8283a", (x, y, .04), (.17, .2, .3), ch=.12).caixa("#c8283a", (x + .05, y - .05, -.16), (.28, .24, .16), ch=.16).caixa(BRANCO, (x, y, .2), (.23, .26, .1), ch=.25).caixa(BOTA, (x + .05, y - .05, -.25), (.3, .26, .05), ch=.1)
    for z in (.0, -.12):
        p.tubo("#bfe4ff", [(-.4, -.1, z), (-.26, -.1, z)], [.012, .02], 4)
    return [p]


def casaco():
    p = Peca("casaco")
    p.caixa("#b81f2d", (0, 0, 0), (.4, .22, .5), (.85, .9), ch=.1).caixa(BRANCO, (0, -.02, -.25), (.46, .26, .1), ch=.25).caixa(BRANCO, (0, -.12, .02), (.09, .04, .44), ch=.15).caixa(BRANCO, (0, 0, .27), (.27, .24, .1), ch=.25)
    for s in (-1, 1):
        p.caixa("#b81f2d", (s * .25, 0, .05), (.14, .18, .36), rot=(0, s * -20, 0), ch=.14).caixa(BRANCO, (s * .31, 0, -.13), (.17, .2, .08), rot=(0, s * -20, 0), ch=.25)
    p.caixa(PRETO, (0, -.01, -.08), (.42, .25, .07), ch=.05).caixa(OURO, (0, -.14, -.08), (.12, .04, .1), ch=.1)
    return [p]


def luvas():
    p = Peca("luvas")
    p.caixa("#8a4a2c", (0, 0, .02), (.34, .2, .3), ch=.14).caixa("#8a4a2c", (.21, -.03, .0), (.12, .16, .22), rot=(0, 24, 0), ch=.2).caixa(BRANCO, (0, 0, -.2), (.32, .25, .13), ch=.25)
    for k in range(4):
        p.caixa("#a85c36", (-.125 + k * .083, -.06, .2), (.075, .2, .16), ch=.2)
    estrela(p, (0, -.13, .0), .09, OURO)
    return [p]


def chocolate():
    p = Peca("chocolate")
    p.cone("#2f8f57", (0, 0, -.06), .2, .24, .4, 10).cone("#4a2414", (0, 0, .15), .21, .21, .03, 10).cone(BRANCO, (0, 0, -.06), .235, .24, .08, 10)
    p.tubo("#2f8f57", [(.2, 0, .06), (.36, 0, .04), (.37, 0, -.12), (.19, 0, -.17)], [.035] * 4, 6)
    p.caixa(BRANCO, (-.06, -.05, .2), (.1, .1, .08), rot=(0, 10, 20), ch=.2).caixa("#ffd9e6", (.07, .03, .2), (.09, .09, .08), rot=(0, -10, 50), ch=.2)
    p.tubo("#efe6ea", [(-.04, 0, .28), (.01, 0, .33), (-.03, 0, .39)], [.012, .022, .008], 5)
    return [p]


def cachecol():
    p = Peca("cachecol")
    for k in range(12):
        a, b = k * math.tau / 12, (k + 1) * math.tau / 12
        p.tubo(("#2f8f57", BRANCO)[k % 2], [(math.cos(a) * .24, math.sin(a) * .2, .12), (math.cos(b) * .24, math.sin(b) * .2, .12)], [.095, .095], 7)
    for k in range(5):
        p.caixa(("#2f8f57", BRANCO)[k % 2], (.08 + k * .01, -.24, .0 - k * .08), (.16, .08, .082), ch=.05)
    return [p]


def patins():
    p = Peca("patins")
    p.caixa("#f3eef6", (-.06, 0, .14), (.22, .2, .32), ch=.12).caixa("#f3eef6", (.04, 0, -.05), (.4, .22, .16), ch=.16).caixa("#c8283a", (-.06, 0, .3), (.26, .24, .07), ch=.2)
    p.caixa("#4a6fd0", (.04, 0, -.27), (.52, .035, .07), ch=.1)
    for x in (-.1, .16):
        p.caixa("#8a93b8", (x, 0, -.18), (.05, .06, .13), ch=0)
    for z in (.04, .12, .2):
        p.caixa("#c8283a", (.055, 0, z), (.03, .14, .03), ch=0)
    return [p]


def azevinho():
    p = Peca("azevinho")
    for a in (28, 152, 270):
        x, z = math.cos(math.radians(a)), math.sin(math.radians(a))
        q = [(0, 0), (.06, .1), (.12, .06), (.17, .13), (.24, .06), (.36, 0), (.24, -.06), (.17, -.13), (.12, -.06), (.06, -.1)]
        p.perfil("#2f8f57", [(u * x - v * z, u * z + v * x) for u, v in q], -.02, .03, (0, 0, .02))
    for x, z in ((-.07, .03), (.07, .04), (0, -.07)):
        p.bola("#e0303f", (x, -.08, z), .08, 2)
    return [p]


def luneta():
    p = Peca("luneta")
    r0 = (0, 60, 0)
    for d, r1, r2, h, cor in ((-.24, .08, .08, .1, OURO), (-.1, .085, .085, .24, "#7a3a2a"), (.05, .11, .11, .07, OURO), (.17, .115, .115, .22, "#8a4a2c"), (.29, .15, .15, .07, OURO), (.33, .12, .12, .03, "#8fd8ff")):
        a = math.radians(60)
        p.cone(cor, (math.sin(a) * d, 0, math.cos(a) * d), r1, r2, h, 9, rot=r0)
    return [p]


def gelo():
    """Bloco que envolve o inimigo congelado."""
    p = Peca("gelo")
    p.cone("#bfe4ff", (0, 0, .5), .5, .42, 1.0, 6).cone("#d6efff", (0, 0, 1.15), .42, .08, .32, 6)
    for a, h in ((.4, .7), (2.3, .55), (4.1, .8)):
        p.tubo("#e6f6ff", [(math.cos(a) * .42, math.sin(a) * .42, 0), (math.cos(a) * .62, math.sin(a) * .62, h)], [.16, .01], 5)
    return [p]


PODERES = [geada, estilhacos, eco, mola, pavio, ima, guia, gancho]
ELENCO = [noel, elfo, carvoeiro, biscoito, maldito, artilheiro, rato, guardiao, corvo, quebra_nozes, golem, feiticeira, bode_yule, cervo, corrompido, rei, krampus]
# Só viram ícone: ficam no .blend, mas não pesam no jogo.
SO_ICONE = [badalo, pisca, brasa, duplo, botas, casaco, luvas, chocolate, cachecol, patins, azevinho, luneta]
MODELOS = [noel, elfo, carvoeiro, quebra_nozes, cervo, casa, serraria, capela, arvore, pinheiro, lampiao,
           boneco, treno, bancada, presente, bola, cristal, *PODERES, gelo,
           biscoito, maldito, artilheiro, corvo, guardiao, rato, poste, bengala, pilha, fogueira, estrelao, sinos,
           golem, feiticeira, bode_yule, corrompido, rei, krampus, *SO_ICONE]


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
        so_icone = f in SO_ICONE
        if not so_icone:
            bpy.ops.export_scene.gltf(filepath=alvo, export_format="GLB", use_selection=True, export_texcoords=False,
                                  export_animations=False, export_yup=True)
        tri = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
        if not so_icone:
            dados[f.__name__] = base64.b64encode(open(alvo, "rb").read()).decode()
        print(f"MODELO {f.__name__}: {tri} tris, {nomes}")
        # Afasta e renomeia para o .blend ficar organizado sem mudar o GLB.
        for o in objs:
            o.name = f"{f.__name__}.{o.name.split('.')[0]}"
        raiz.location = ((i % 5) * 7, -(i // 5) * 8, 0)
    with open(os.path.join(RAIZ, "jogo", "js", "modelos-dados.js"), "w") as s:
        s.write("// Gerado por blender/gerar_modelos.py. Não editar à mão.\nexport default {\n")
        s.writelines(f'  {k}: "{v}",\n' for k, v in dados.items())
        s.write("};\n")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, "blender", "modelos.blend"), compress=True)


def previa(quais):
    """Folha de contato em Cycles, para conferir as silhuetas."""
    cena, linhas = bpy.context.scene, -(-len(quais) // 5)
    esc = {"noel": 2, "elfo": 2.4, "carvoeiro": 2.4, "quebra_nozes": 1.5, "cervo": 1.35, "casa": .75, "serraria": .8, "capela": .72,
           "arvore": .72, "pinheiro": 1, "lampiao": 1.3, "boneco": 1.7, "treno": 1.3, "bancada": 1.8, "presente": 2.8,
           "bode": 1.5, "bola": 6, "cristal": 6, "gelo": 2, "biscoito": 2.6, "maldito": 2.6, "artilheiro": 2.1, "corvo": 2, "guardiao": 1.7, "rato": 2.4, "poste": 2.4,
           "bengala": 1.6, "pilha": 1.9, "fogueira": 2.2, "estrelao": 1.5, "sinos": 1.5, "golem": 1.9, "feiticeira": 2, "bode_yule": 2, "corrompido": 1.35, "rei": 1.6, "krampus": 1.55}
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = o.parent.name[7:] not in [f.__name__ for f in quais]
    for i, f in enumerate(quais):
        o = bpy.data.objects["modelo_" + f.__name__]
        c, l = i % 5, i // 5
        o.location = (c * 5, 0, -l * 5)
        o.scale = [esc.get(f.__name__, 5)] * 3
        o.rotation_euler = (math.radians(20), 0, math.radians(25))
        if f.__name__ == "bola" or f in PODERES + SO_ICONE or f is corvo:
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
    for f in PODERES + SO_ICONE:
        o = bpy.data.objects["modelo_" + f.__name__]
        o.rotation_euler = (math.radians(12), 0, math.radians(14))
        for outro in bpy.data.objects:
            if outro.type == "MESH":
                outro.hide_render = outro.parent != o
        cam.location, cam.rotation_euler = o.location + Vector((0, -5, 0 if f is mola else .03)), (math.pi / 2, 0, 0)
        cena.render.filepath = os.path.join(pasta, f.__name__ + ".png")
        bpy.ops.render.render(write_still=True)


def retratos():
    """Elenco em PNG transparente, para o documento de projeto (docs/)."""
    pasta = os.path.join(RAIZ, "docs", "retratos")
    os.makedirs(pasta, exist_ok=True)
    cena = bpy.context.scene
    cam = bpy.data.objects.new("retrato", bpy.data.cameras.new("retrato"))
    cam.data.type = "ORTHO"
    cena.collection.objects.link(cam)
    cena.camera = cam
    ilumina(cena)
    cena.render.film_transparent = True
    cena.render.resolution_x = cena.render.resolution_y = 420
    for f in ELENCO:
        o = bpy.data.objects["modelo_" + f.__name__]
        o.rotation_euler = (0, 0, math.radians(24))
        bpy.context.view_layer.update()
        pts = []
        for m in bpy.data.objects:
            if m.type == "MESH":
                m.hide_render = m.parent != o
                if m.parent == o:
                    pts += [m.matrix_world @ Vector(c) for c in m.bound_box]
        lo, hi = (Vector([q(p[k] for p in pts) for k in range(3)]) for q in (min, max))
        meio = (lo + hi) / 2
        cam.data.ortho_scale = max(hi.x - lo.x, hi.z - lo.z + (hi.y - lo.y) * .25) * 1.04
        cam.location = meio + Vector((0, -12, 3.2))
        cam.rotation_euler = (math.pi / 2 - math.atan2(3.2, 12), 0, 0)
        cena.render.filepath = os.path.join(pasta, f.__name__ + ".png")
        bpy.ops.render.render(write_still=True)


exporta()
if "--retratos" in sys.argv:
    retratos()
if "--icones" in sys.argv:
    icones()
if "--previa" in sys.argv:
    previa([carvoeiro, corrompido, rei, krampus, biscoito, guia, gancho, *SO_ICONE] if "--novos" in sys.argv else MODELOS)
