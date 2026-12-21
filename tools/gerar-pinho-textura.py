#!/usr/bin/env python3
"""Gera pinho.webp (galho com pouca neve | com muita neve) a partir da foto de galho da EZ-Tree.

Uso: gerar-pinho-textura.py caminho/para/ez-tree/src/lib/assets/leaves/pine_color.png
"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageFilter
N = 1024
src = Image.open(sys.argv[1]).convert('RGBA').resize((N, N), Image.LANCZOS)
a = np.asarray(src).astype(float) / 255
rgb, alfa = a[..., :3], a[..., 3]
blur = lambda m, r: np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
lum = rgb @ [.3, .59, .11]
rng = np.random.default_rng(4)
def ruido(n):
    return np.asarray(Image.fromarray((rng.random((n, n)) * 255).astype('uint8')).resize((N, N), Image.BICUBIC)).astype(float) / 255
grao = .5 * ruido(24) + .3 * ruido(70) + .2 * ruido(260)
# agulhas: verde-azulado escuro de inverno, mantendo a luz da foto
verde = np.stack([lum * .74, lum * 1.0, lum * .84], -1) + .03
corpo = blur(alfa, 9)          # onde o galho é denso, a neve assenta
partes = []
for quanto in (.30, .66):
    m = np.clip((corpo * .75 + grao * .75 - (1.12 - quanto * .72)) * 7, 0, 1) * np.clip(blur(alfa, 2) * 1.7 - .25, 0, 1)
    m = blur(m, 1.2)
    luz = np.clip(.80 + .9 * (blur(m, 5) - np.roll(blur(m, 5), (6, 6), (0, 1))) + .10 * grao + .22 * (lum - .3), 0, 1)
    neve = np.stack([luz * .93, luz * .97, luz], -1)
    geada = np.clip(lum * 1.5 - .25, 0, 1)[..., None] * .22 * quanto
    cor = verde * (1 - geada) + geada * np.array([.8, .88, .93])
    cor = cor * (1 - m[..., None]) + neve * m[..., None]
    al = np.maximum(alfa, m * .95)
    # espalha a cor para fora do recorte (evita contorno escuro nos mipmaps)
    fora, peso = cor * al[..., None], al.copy()
    for r in (3, 9, 27, 60):
        p = blur(al, r); c = np.stack([blur(cor[..., k] * al, r) for k in range(3)], -1)
        falta = (peso < .05)[..., None]
        fora = np.where(falta, c, fora); peso = np.where(falta[..., 0], p, peso)
    cor = np.where((al > .05)[..., None], cor, fora / np.maximum(peso, .004)[..., None])
    al[:3] = al[:, :3] = al[:, -3:] = 0
    partes.append(np.dstack([np.clip(cor, 0, 1), al]))
im = Image.fromarray((np.hstack(partes) * 255).astype('uint8'), 'RGBA').resize((1024, 512), Image.LANCZOS)
im.save(pathlib.Path(__file__).resolve().parent.parent / 'pinho.webp', quality=88, exact=True)
