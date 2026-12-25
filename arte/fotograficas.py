"""Troca madeira, asfalto e calcada por texturas fotografadas do Poly Haven (CC0). Rode depois de texturas.py.
   oak_veneer_01 (Jenelle van Heerden), asphalt_02 (Rob Tuytel), interlocking_concrete_pavers (Amal Kumar)"""
import io, json, os, urllib.request
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'jogo', 'assets')
def baixa(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'game-asset-fetch/1.0'}), timeout=60).read()
def mapa(n, m): return Image.open(io.BytesIO(baixa(json.loads(baixa('https://api.polyhaven.com/files/' + n))[m]['1k']['jpg']['url']))).convert('RGB')
def salva(im, n, ganho=1., q=88): Image.fromarray(np.clip(np.asarray(im, 'f') * ganho, 0, 255).astype('u1')).save(f'{OUT}/{n}.webp', quality=q, method=5)
salva(mapa('oak_veneer_01', 'Diffuse').rotate(90), 'madeira')                 # veio no sentido do comprimento
salva(mapa('asphalt_02', 'Diffuse'), 'asfalto', .62); salva(mapa('asphalt_02', 'nor_gl'), 'asfalto_n')
salva(mapa('interlocking_concrete_pavers', 'Diffuse'), 'calcada', .95); salva(mapa('interlocking_concrete_pavers', 'nor_gl'), 'calcada_n')
