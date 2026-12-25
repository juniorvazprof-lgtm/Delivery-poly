"""Texturas de superficie repetiveis (piso, madeira, aco, forro, calcada, asfalto, gotas) -> jogo/assets"""
import numpy as np, os, cv2
from PIL import Image
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{RAIZ}/jogo/assets'; rg = np.random.default_rng(5)
def ruido(n, beta=1., ax=1., ay=1., seed=0):
    r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(n)[:, None]*ay*n, np.fft.fftfreq(n)[None]*ax*n); f[0, 0] = 1
    x = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))*f**-beta).real; return (x-x.mean())/x.std()
def salva(n, a, q=90): Image.fromarray(np.clip(a*255, 0, 255).astype('u1')).save(f'{OUT}/{n}.webp', quality=q, method=5)
def normal(h, k): dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*k; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*k; v = np.dstack([-dx, dy, np.ones_like(h)]); return v/np.linalg.norm(v, axis=2, keepdims=True)*.5+.5
N = 1024; Y, X = np.mgrid[:N, :N]
rgb = lambda c, a: np.array(c)[None, None]*a[..., None]
# piso: 2x2 placas vinilicas de 60cm com granulado; canal de rugosidade no alfa nao: arquivo separado
esp = ruido(N, .15, seed=1); a = 1+.018*ruido(N, 1.4, seed=2); c = rgb((.80, .79, .765), a)
for s, k, cor in ((3, 1.9, (.52, .51, .49)), (4, 2.1, (.93, .92, .90)), (5, 2.35, (.40, .37, .33))): m = np.clip((cv2.GaussianBlur(ruido(N, .1, seed=s).astype('f'), (0, 0), 1.0)*3.4-k)*2, 0, 1)[..., None]*.75; c = c*(1-m)+np.array(cor)*m
tom = np.where((X//512+Y//512) % 2, 1.0, .965); j = np.minimum(np.minimum(X % 512, 511-X % 512), np.minimum(Y % 512, 511-Y % 512)); c = c*tom[..., None]*np.where(j < 1.5, .60, 1)[..., None]; salva('piso', c)
risco = np.zeros((N, N), 'f')
for _ in range(90): p = rg.integers(0, N, 2); t = rg.normal(0, 70, 2).astype(int); cv2.line(risco, tuple(int(v) for v in p), tuple(int(v) for v in p+t), float(rg.uniform(.2, .8)), 1, cv2.LINE_AA)
salva('piso_r', np.clip(.30+.055*ruido(N, 1.5, seed=6)+.09*cv2.GaussianBlur(risco, (0, 0), .8)+np.where(j < 2, .35, 0), .1, 1), 85)
# madeira laminada
g = ruido(N, 1.1, ax=.9, ay=.045*1.0, seed=8) if False else ruido(N, 1.15, ax=9, ay=.8, seed=8); f2 = ruido(N, .7, ax=14, ay=.6, seed=9)
v = .5+.5*np.sin(ruido(N, 1.7, ax=7, ay=1.1, seed=10)*5); t = np.clip(.5+.16*g+.12*f2+.22*(v-.5), 0, 1)[..., None]; salva('madeira', np.array([.46, .29, .165])*(1-t)+np.array([.76, .56, .36])*t)
# aco escovado (rugosidade)
salva('aco_r', np.clip(.34+.06*ruido(512, .5, ax=22, ay=.4, seed=11)+.05*ruido(512, 1.6, seed=12), .1, 1), 85)
# forro mineral 60x60 (textura = 1 placa)
Y5, X5 = np.mgrid[:512, :512]; fu = np.clip((cv2.GaussianBlur(ruido(512, .1, seed=13).astype('f'), (0, 0), 1.1)*3.6-1.9)*2, 0, 1); b = np.minimum(np.minimum(X5, 511-X5), np.minimum(Y5, 511-Y5)); q = .90*(1-.35*fu)*(1+.01*ruido(512, 1, seed=14)); q = np.where(b < 9, .97, q); q = np.where((b >= 9) & (b < 12), .55, q); salva('forro', rgb((1, 1, .985), q))
# calcada: blocos 20x10cm intertravados (textura = 80cm)
bw, bh = 256, 128; lin = Y//bh; xx = (X+(lin % 2)*128) % N; bid = lin*4+xx//bw; d = np.minimum(np.minimum(xx % bw, bw-1-xx % bw), np.minimum(Y % bh, bh-1-Y % bh)); tb = rg.uniform(.78, 1.12, 64)[bid]; ver = (rg.random(64) < .35)[bid]; base = np.where(ver[..., None], (.42, .24, .19), (.40, .39, .38))
gr = 1+.10*ruido(N, .4, seed=15)+.08*ruido(N, 1.5, seed=16); junta = np.clip(d/7, 0, 1); salva('calcada', base*(tb*gr*(.35+.65*junta))[..., None]); salva('calcada_n', normal(cv2.GaussianBlur((np.clip(d/12, 0, 1)*3+.10*ruido(N, .5, seed=17)).astype('f'), (0, 0), 1), 2.2), 88)
# asfalto molhado: cor + normal; pocas em mapa grande (r)
r1 = ruido(N, .25, seed=18); salva('asfalto', rgb((.115, .118, .125), 1+.28*r1+.12*ruido(N, 1.6, seed=19))); salva('asfalto_n', normal(cv2.GaussianBlur((r1*.5).astype('f'), (0, 0), 1.1), 1.8), 86); salva('pocas', np.clip(.5+.30*ruido(512, 1.9, seed=20), 0, 1), 85)
# gotas na vidraca: RG normal, B mascara
M = 1024; h = np.zeros((M, M), 'f')
def gota(x, y, r, e=1.):
    R_ = int(r*2+3); ys, xs = np.mgrid[-R_:R_+1, -R_:R_+1]; q = 1-(xs/r)**2-(ys/(r*e))**2; q = np.sqrt(np.clip(q, 0, 1))*r; iy, ix = (ys+int(y)) % M, (xs+int(x)) % M; h[iy, ix] = np.maximum(h[iy, ix], q)
for _ in range(1100): gota(*rg.integers(0, M, 2), rg.uniform(1.3, 3.2))
for _ in range(120): gota(*rg.integers(0, M, 2), rg.uniform(3.5, 9), rg.uniform(1, 1.35))
for _ in range(9):
    x, y = rg.integers(0, M, 2); gota(x, y, 8, 1.5); w = 0.
    for k in range(0, rg.integers(120, 420), 7): w += rg.normal(0, .8); gota(x+w, y-k, max(1.5, 4.2-k*.006)*rg.uniform(.5, 1.1), 1.4)
hb = cv2.GaussianBlur(h, (0, 0), .9); nn = normal(hb, .55); nn[..., 2] = np.clip(hb/1.6, 0, 1); salva('gotas', nn, 92)
for n in 'ABC': Image.open(f'{RAIZ}/arte/atlas{n}.png').convert('RGB').save(f'{OUT}/atlas{n}.webp', quality=88, method=5)
