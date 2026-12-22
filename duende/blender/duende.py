"""Modela o herói (Pipo) e a caneca, reaproveitando as ferramentas de Noite dos Presentes.

Uso: blender -b -P blender/duende.py [-- --previa arquivo.png]
"""
import math, os, random, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
fonte = open(os.path.join(AQUI, "base_noite_dos_presentes.py")).read()
exec(compile(fonte[:fonte.rindex("\nexporta()")], "base", "exec"))
SAIDA = os.path.join(AQUI, "..", "modelos")

VD, VD2, VD3 = "#2f9e4f", "#23803f", "#57c46a"
ROSA, CABELO, BOCHECHA = "#f3b48c", "#e8792b", "#ee8069"
VIVO = "#d8263a"


def duende():
    c = Peca("corpo", (0, 0, .3))
    # túnica com barra em bicos e cinto
    c.caixa(VD, (0, 0, .5), (.38, .28, .3), (.8, .84), ch=.12)
    for k in range(8):
        a = k * math.tau / 8
        c.cone(VD2 if k % 2 else VD3, (math.cos(a) * .155, math.sin(a) * .115, .325), .012, .075, .13, 4)
    c.caixa("#5a3423", (0, 0, .42), (.4, .3, .07), ch=.2)
    c.caixa(OURO, (0, -.152, .42), (.11, .03, .09), ch=.2).caixa("#5a3423", (0, -.166, .42), (.055, .02, .04), ch=0)
    for z in (.52, .6):
        c.bola(OURO, (0, -.135, z), .024)
    # gola em bicos vermelhos
    for k in range(8):
        a = k * math.tau / 8 + .39
        c.cone(VIVO, (math.cos(a) * .15, math.sin(a) * .12, .655), .012, .07, .1, 4)
    c.caixa(VIVO, (0, 0, .69), (.3, .25, .06), ch=.25)
    # cabeça
    c.caixa(ROSA, (0, 0, .87), (.46, .4, .34), (.95, .95), ch=.18)
    c.bola(BOCHECHA, (0, -.215, .845), .043)
    for s in (-1, 1):
        c.cone(ROSA, (s * .31, .01, .9), .085, .006, .24, 5, rot=(0, s * 68, 0))
        c.cone(BOCHECHA, (s * .3, -.035, .895), .045, .004, .15, 4, rot=(0, s * 68, 0))
        c.caixa("#ffffff", (s * .1, -.196, .9), (.105, .03, .125), ch=.3)
        c.caixa("#2b1a20", (s * .092, -.21, .895), (.062, .02, .09), ch=.3)
        c.caixa("#ffffff", (s * .092 + .014, -.222, .92), (.022, .01, .026), ch=0)
        c.caixa(CABELO, (s * .1, -.204, .985), (.11, .03, .028), rot=(0, s * 10, 0), ch=.2)
        c.caixa(BOCHECHA, (s * .172, -.19, .82), (.07, .03, .045), ch=.3)
        c.caixa(CABELO, (s * .215, -.09, .93), (.05, .16, .17), rot=(0, s * -6, 0), ch=.25)
    c.caixa("#8c2f35", (0, -.196, .775), (.15, .02, .045), (1.15, 1), ch=0)
    c.caixa("#ffffff", (0, -.203, .789), (.12, .02, .016), ch=0)
    c.caixa(CABELO, (0, .13, .87), (.44, .16, .26), ch=.2)
    c.caixa(CABELO, (-.07, -.2, 1.02), (.16, .06, .07), rot=(0, 22, 0), ch=.25)
    # gorro verde caído, com barra e guizo
    c.caixa("#fff4ea", (0, 0, 1.065), (.54, .49, .11), ch=.28)
    c.caixa(VD, (0, .01, 1.18), (.45, .41, .17), (.76, .78), ch=.1)
    c.caixa(VIVO, (0, .012, 1.255), (.36, .335, .035), ch=.1)
    c.caixa(VD, (.02, .05, 1.33), (.335, .31, .16), (.68, .7), rot=(-16, 10, 0), ch=.1)
    c.caixa(VD2, (.08, .14, 1.42), (.22, .2, .17), (.66, .7), rot=(-48, 22, 0), ch=.1)
    c.caixa(VD, (.14, .26, 1.41), (.14, .13, .17), (.6, .6), rot=(-105, 14, 0), ch=.1)
    c.bola(OURO, (.17, .355, 1.36), .072)
    c.caixa("#7a4a12", (.17, .4, 1.33), (.07, .06, .018), ch=0)
    ps = [c]
    for s, l in ((-1, "d"), (1, "e")):
        p = Peca("perna_" + l, (s * .1, 0, .33))
        for k in range(5):
            p.cone((VIVO, "#fff4ea")[k % 2], (s * .1, 0, .3 - k * .045), .064, .064, .046, 7)
        p.caixa(VD2, (s * .1, -.04, .05), (.15, .27, .1), (.8, .8), ch=.2)
        p.caixa(VD2, (s * .1, -.19, .075), (.1, .1, .08), (.7, .7), rot=(35, 0, 0), ch=.2)
        p.bola(OURO, (s * .1, -.235, .13), .036)
        p.caixa(VD3, (s * .1, 0, .105), (.16, .16, .035), ch=.2)
        ps.append(p)
        b = Peca("braco_" + l, (s * .19, 0, .63))
        b.caixa(VD, (s * .24, 0, .56), (.13, .15, .2), (.85, .85), rot=(0, s * -14, 0), ch=.15)
        b.caixa("#fff4ea", (s * .265, 0, .465), (.14, .155, .045), rot=(0, s * -14, 0), ch=.2)
        b.caixa(VIVO, (s * .275, -.01, .4), (.125, .14, .12), ch=.25)
        ps.append(b)
    return ps


def doce():
    """A arma: bengala-doce grande, origem no cabo, apontando para cima."""
    p = Peca("doce")
    pts = [(0, 0, -.2 + k * .1) for k in range(9)]
    pts += [(0, -.17 + math.cos(a) * .17, .6 + math.sin(a) * .17) for a in [math.pi * q / 6 for q in range(1, 7)]] + [(0, -.34, .5)]
    for i in range(len(pts) - 1):
        p.tubo(("#fff4ea", VIVO)[i % 2], [pts[i], pts[i + 1]], [.052, .052], 6)
    p.caixa(VD, (0, -.06, .3), (.2, .05, .1), ch=.3).bola(OURO, (0, -.09, .3), .04)
    return [p]


bpy.ops.wm.read_factory_settings(use_empty=True)
mats = [material("base", False), material("brilho", True)]
raizes = {}
for i, f in enumerate((duende, doce, chocolate)):
    random.seed(i + 3)
    r = bpy.data.objects.new("modelo_" + f.__name__, None)
    bpy.context.scene.collection.objects.link(r)
    objs = [p.objeto(mats, r) for p in f()]
    bpy.ops.object.select_all(action="DESELECT")
    for o in [r] + objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(SAIDA, f.__name__ + ".glb"), export_format="GLB", use_selection=True,
                              export_texcoords=False, export_animations=False, export_yup=True)
    for o in objs:
        o.name = f.__name__ + "." + o.name.split(".")[0]
    raizes[f.__name__] = r

if "--previa" in sys.argv:
    cena = bpy.context.scene
    import copy
    raizes["duende"].rotation_euler = (0, 0, math.radians(22))
    raizes["doce"].location, raizes["doce"].rotation_euler = (.75, 0, .3), (0, 0, math.radians(70))
    raizes["chocolate"].location = (-.8, 0, .4)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", 2.3
    cam.location, cam.rotation_euler = (0, -8, 2.2), (math.radians(80), 0, 0)
    cena.collection.objects.link(cam)
    cena.camera = cam
    ilumina(cena)
    cena.cycles.samples = 24
    cena.render.resolution_x = cena.render.resolution_y = 700
    cena.render.filepath = sys.argv[sys.argv.index("--previa") + 1]
    bpy.ops.render.render(write_still=True)
