"""Texturas do simulador de drone: ceu, solo, paredes, plantas e fumaca. Fotos do Poly Haven (CC0).
   uso: python arte/drone_fotos.py <cache>   (antes: blender/drone_plantas.py grava os recortes pl_*.png no cache)"""
import io, json, os, sys, urllib.request
import numpy as np, cv2
from PIL import Image
C = sys.argv[1]; J = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = f'{J}/drone/assets'
def baixa(u, n):
    p = f'{C}/{n}'
    if not os.path.exists(p): d = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'game-asset-fetch/1.0'}), timeout=120).read(); open(p, 'wb').write(d)
    return p
def arq(n): return json.load(open(baixa('https://api.polyhaven.com/files/'+n, n+'.json')))
def foto(n, k='d'): m = {'d': 'Diffuse', 'n': 'nor_gl'}[k]; return np.asarray(Image.open(baixa(arq(n)[m]['1k']['jpg']['url'], f'{n}_{k}.jpg')).convert('RGB'), 'f')/255
def salva(a, n, q=82, t=None):
    a = np.clip(a*255, 0, 255).astype('u1'); i = Image.fromarray(a); i = i.resize((t, t), Image.LANCZOS) if t else i; i.save(f'{OUT}/{n}.webp', quality=q, method=5, alpha_quality=90, exact=True); print(n, os.path.getsize(f'{OUT}/{n}.webp')//1024, 'KB')
def ruido(n, beta, seed): r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None])*n; f[0, 0] = 1; x = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))*f**-beta).real; return (x-x.mean())/x.std()
def plano(a, s=60):   # tira manchas grandes, para a repeticao nao aparecer
    m = a.mean((0, 1)); k = cv2.GaussianBlur(np.tile(a, (3, 3, 1)), (0, 0), s)[a.shape[0]:2*a.shape[0], a.shape[1]:2*a.shape[1]]; return a/np.maximum(k, .02)*m
# ceu: metade de cima, elevacao linear, raiz quadrada
h = cv2.imread(baixa(arq('kloppenheim_06_puresky')['hdri']['4k']['hdr']['url'], 'drceu4k.hdr'), -1)[..., ::-1]; H = h.shape[0]; e = np.percentile(h[:H//2].mean(2), 60); c = cv2.resize(h[:H//2], (2560, 640), interpolation=cv2.INTER_AREA)/e*.42
b = np.sqrt(np.clip(c/4, 0, 1)); b += np.random.default_rng(1).uniform(-.5, .5, b.shape)/255; salva(b, 'ceu', 88)
p = cv2.GaussianBlur(h.sum(2), (0, 0), 3); y, x = np.unravel_index(p[:H//2].argmax(), (H//2, H*2)); print('SOL u', x/(2*H), 'elev', 90-y/H*180, 'horizonte', c[-14:].mean((0, 1)))
# solo
g = plano(foto('leafy_grass')); l = g.mean(2, keepdims=True); m = l.mean(); salva((l/m)**1.25*np.array([.225, .275, .115]) * (1+.25*(g-l)/m), 'grama', 80, 768)
g = plano(foto('withered_grass')); salva(g*np.array([.80, .77, .62])*.80, 'seco', 78, 768)
g = plano(foto('brown_mud_03')); salva(g*np.array([1.05, .98, .88])*.95, 'terra', 78, 768); g = plano(foto('forest_ground_04')); salva(g*np.array([.62, .62, .50]), 'mata', 74, 512)
salva(plano(foto('worn_asphalt'))*np.array([1.25, 1.3, 1.35]), 'asfalto', 76, 512)
# construcoes
for a, n in (('te_tijolo', 'tijolo'), ('te_reboco', 'reboco'), ('te_tabua', 'madeira')): i = np.asarray(Image.open(f'{J}/jogo/assets/{a}.webp').convert('RGB'), 'f')/255; salva(i*(1.25 if n == 'reboco' else 1.1), n, 76, 768 if n == 'tijolo' else 512)
salva(foto('clay_roof_tiles_02')*np.array([.8, .86, .9]), 'telha', 78, 768)
# pintura dos veiculos: R = desgaste e sujeira, G = manchas da camuflagem, B = riscos claros
n = 1024; g = plano(foto('green_metal_rust')).mean(2); g = g/g.mean(); s = .86+.10*ruido(n, 1.5, 5)+.05*ruido(n, .8, 6); e = np.clip(ruido(n, 1.7, 9)*ruido(n, 1.2, 10)*.35, 0, .4); r = np.clip(g*s-e*.6, 0, 1.3)/1.3
cm = np.clip(.5+ruido(n, 2.1, 21)*1.4, 0, 1)*.5+np.clip(.5+ruido(n, 2.1, 33)*9, 0, 1)*.5; salva(np.dstack([r, np.clip(.5+ruido(n, 1.9, 21)*.3, 0, 1), np.clip(.5+ruido(n, 1.9, 35)*.3, 0, 1)]), 'pintura', 88, 768)
n = 256; salva(np.dstack([np.random.default_rng(3).uniform(0, 1, (n, n)), np.clip(.5+ruido(n, 1.5, 2)*.22, 0, 1), np.clip(.5+ruido(n, 1.0, 8)*.22, 0, 1)]), 'ruido', 95)
# plantas num so recorte; a cor vaza para fora da folha para nao dar borda escura
def recorte(f, caixa, t):
    i = np.asarray(Image.open(f'{C}/pl_{f}.png').crop(caixa).resize(t, Image.LANCZOS), 'f')/255; a = i[..., 3:]; rgb = i[..., :3]; w = a.copy(); c = rgb*a; o = rgb*(a > .5)
    for k in (1.5, 4, 12, 40): cb = cv2.GaussianBlur(c, (0, 0), k); wb = cv2.GaussianBlur(w[..., 0], (0, 0), k)[..., None]; v = cb/np.maximum(wb, 1e-4); falta = o.sum(2, keepdims=True) == 0; o = np.where(falta & (wb > 2e-3), v, o)
    o[o.sum(2) == 0] = c.sum((0, 1))/w.sum(); return np.dstack([o, np.clip(a*1.15, 0, 1)])
A = np.zeros((1024, 2048, 4), 'f')
def caixa(n, folga=6): a = np.asarray(Image.open(f'{C}/pl_{n}.png'))[..., 3] > 40; ys, xs = np.where(a); print('CX', n, xs.min(), ys.min(), xs.max(), ys.max(), a.shape); return xs.min(), ys.min(), xs.max(), ys.max()
def poe(n, X, Y, W, H_, quad=False, base=False):
    x0, y0, x1, y1 = caixa(n); S_ = Image.open(f'{C}/pl_{n}.png').size[0]
    if quad: cx, cy, k = (x0+x1)/2, (y0+y1)/2, max(x1-x0, y1-y0)/2+6; cx_ = (cx-k, cy-k, cx+k, cy+k)
    else: cx, k = (x0+x1)/2, (x1-x0)/2+6; cx_ = (cx-k, y0-6, cx+k, y1)
    g = 6; A[Y+g:Y+H_-(0 if base else g), X+g:X+W-g] = recorte(n, tuple(int(v) for v in cx_), (W-2*g, H_-g-(0 if base else g)))
poe('fir_sapling_medium_lado', 0, 0, 512, 1024, base=True); poe('tree_small_02_lado', 512, 0, 640, 1024, base=True); poe('fir_sapling_medium_topo', 1152, 0, 512, 512, True); poe('tree_small_02_topo', 1152, 512, 512, 512, True); poe('grass_medium_01_lado', 1664, 0, 384, 320, base=True); poe('shrub_04_lado', 1664, 320, 384, 320, base=True)
A[..., :3] *= 1.12; A[:320, 1664:, :3] = A[:320, 1664:, :3].mean(2, keepdims=True)*.6*np.array([1.18, 1.3, .52])+A[:320, 1664:, :3]*.4*np.array([1.2, 1.15, .6]); A[:, 512:1152, :3] *= np.array([1.02, .98, .72]); A[512:, 1152:1664, :3] *= np.array([1.02, .98, .72]); salva(A, 'plantas', 84)
# fumaca (2 bolas), fogo e brilho: 4 quadros de 256
n = 256; Y, X = np.mgrid[-1:1:n*1j, -1:1:n*1j]; d = np.hypot(X, Y); P = np.zeros((n, n*4, 4), 'f')
for k in range(3):
    q = ruido(n, 1.75, 40+k); q2 = ruido(n, 1.3, 50+k); a = np.clip((1-d)*1.7+q*.30-.18+q2*.06, 0, 1); a = a*a*(3-2*a)*np.clip((1-d)*6, 0, 1); gx = cv2.GaussianBlur(q+q2*.4, (0, 0), 3); luz = np.clip(.62+.30*(np.roll(gx, 5, 0)-np.roll(gx, -5, 0))*-1.6-.22*Y+.05*q2, .15, 1)
    if k < 2: c = np.dstack([luz]*3)
    else: t = np.clip(a*1.1+q*.12, 0, 1); c = np.dstack([np.clip(t*2.2, 0, 1), np.clip(t*1.7-.42, 0, 1), np.clip(t*1.8-.95, 0, 1)])
    P[:, k*n:(k+1)*n] = np.dstack([c, a])
P[:, 3*n:] = np.dstack([np.ones((n, n, 3)), np.clip(np.exp(-d*d*9)*1.0-.0, 0, 1)*np.clip((1-d)*5, 0, 1)]); salva(P, 'fumaca', 88)
