"""Ceu e superficies do terraco, do Poly Haven (CC0). uso: python arte/terraco_fotos.py <pasta_de_cache>
   Grava jogo/assets/te_*.webp e deixa ceu.hdr no cache (usado por blender/terraco.py)."""
import io, json, os, sys, urllib.request
import numpy as np, cv2
from PIL import Image
C = sys.argv[1]; os.makedirs(C, exist_ok=True); OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'jogo', 'assets')
def baixa(u, n):
    p = f'{C}/{n}'
    if not os.path.exists(p): d = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'game-asset-fetch/1.0'}), timeout=120).read(); open(p, 'wb').write(d)
    return p
def arq(n): return json.load(open(baixa('https://api.polyhaven.com/files/'+n, n+'.json')))
def mapa(n, m, r='1k'): return np.asarray(Image.open(baixa(arq(n)[m][r]['jpg']['url'], f'{n}_{m}_{r}.jpg')).convert('RGB'), 'f')/255
def salva(a, n, q=88): Image.fromarray(np.clip(a*255, 0, 255).astype('u1')).save(f'{OUT}/te_{n}.webp', quality=q, method=5); print(n, os.path.getsize(f'{OUT}/te_{n}.webp')//1024, 'KB')
def ruido(n, beta, seed): r = np.random.default_rng(seed); f = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None])*n; f[0, 0] = 1; x = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n)))*f**-beta).real; return (x-x.mean())/x.std()
# ceu: hemisferio de cima, elevacao linear, raiz quadrada, com granulado contra faixas
p = baixa(arq('belfast_sunset_puresky')['hdri']['4k']['hdr']['url'], 'ceu4k.hdr'); h = cv2.imread(p, cv2.IMREAD_UNCHANGED)[..., ::-1]; pq = cv2.resize(h, (1024, 512), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{C}/ceu.hdr', pq[..., ::-1])
H = h.shape[0]; c = cv2.resize(h[:H//2], (3072, 768), interpolation=cv2.INTER_AREA); b = np.sqrt(np.clip(c/8, 0, 1)); b += np.random.default_rng(1).uniform(-.5, .5, b.shape)/255; salva(b, 'ceu', 93)
lum = pq.sum(2); y, x = np.unravel_index(lum[:255].argmax(), (255, 1024)); print('sol u', x/1024, 'elev', 90-y/512*180)
# piso: tinta verde de impermeabilizacao; menos descascado que a foto, com manchas grandes
d = mapa('painted_concrete', 'Diffuse'); ver = np.array([.105, .30, .195]); lim = d.mean((0, 1)); m = np.clip(.5+.42*ruido(1024, 1.7, 3), 0, 1)[..., None]
det = d.mean(2, keepdims=True)/cv2.GaussianBlur(d.mean(2), (0, 0), 40)[..., None]; limpo = ver*np.clip(det, .55, 1.5); salva(limpo*m+d*np.array([.92, 1., .95])*(1-m), 'piso'); salva(mapa('painted_concrete', 'nor_gl'), 'piso_n')
r = mapa('painted_concrete', 'Rough'); salva(np.clip(r*.75+.02, 0, 1), 'piso_r', 80)
salva(mapa('red_brick_03', 'Diffuse')*np.array([1.12, .92, .86]), 'tijolo'); salva(mapa('red_brick_03', 'nor_gl'), 'tijolo_n')
salva(mapa('white_plaster_02', 'Diffuse')*np.array([1.30, 1.25, 1.16]), 'reboco'); salva(mapa('white_plaster_02', 'nor_gl'), 'reboco_n')
salva(mapa('dirty_concrete', 'Diffuse')*.95, 'cimento'); w = mapa('weathered_planks', 'Diffuse'); salva(np.clip(w*np.array([1.75, 1.55, 1.35]), 0, 1), 'tabua'); salva(mapa('weathered_planks', 'nor_gl'), 'tabua_n')

# tecido: trama fina e amassados (relevo desenhado, nao vem de foto)
n = 512; y, x = np.mgrid[0:n, 0:n]*2*np.pi/n; R_ = np.random.default_rng(4); am = np.zeros((n, n))
q = ruido(n, 2.4, 12)   # pregas compridas, quase verticais, que se torcem devagar; poucos vincos finos por cima
for k in range(9): f = R_.integers(2, 9); am += np.sin(x*f+R_.uniform(0, 6.3)+q*1.5+np.sin(y+R_.uniform(0, 6.3))*1.2)/f*(.6+.4*np.sin(y*R_.integers(1, 3)+R_.uniform(0, 6.3)))
vinco = np.exp(-np.abs(ruido(n, 2.3, 21))*16)*.28
alt = cv2.GaussianBlur(np.tile(am*5.2+vinco*3, (3, 3)), (0, 0), 2.)[n:2*n, n:2*n]+.13*(np.sin(x*96)*np.cos(y*48)+np.sin(y*96)*np.cos(x*48)); gx = (np.roll(alt, -1, 1)-np.roll(alt, 1, 1))/2; gy = (np.roll(alt, -1, 0)-np.roll(alt, 1, 0))/2
N = np.dstack([-gx, gy, np.ones((n, n))]); salva(N/np.linalg.norm(N, axis=2, keepdims=True)*.5+.5, 'pano_n', 90)
