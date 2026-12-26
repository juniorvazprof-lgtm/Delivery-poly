"""Gera monitor-cuba.html: a aplicação inteira em um só arquivo, que abre sem servidor."""
import base64, json, pathlib, re
R = pathlib.Path(__file__).parent
le = lambda p: (R / p).read_text('utf-8')
uri = lambda p, m: f'data:{m};base64,' + base64.b64encode((R / p).read_bytes()).decode()
dados = {p.stem: json.loads(p.read_text('utf-8')) for p in (R / 'data').glob('*.json')}
imgs = {p.stem: uri(p.relative_to(R), 'image/webp') for p in (R / 'img').glob('*.webp')}
css = le('vendor/leaflet.css') + le('estilo.css')
css = re.sub(r'url\(img/(\w+)\.webp\)', lambda m: f'url({imgs[m[1]]})', css)
css = css.replace('url(vendor/noto-sans.woff2)', f"url({uri('vendor/noto-sans.woff2', 'font/woff2')})")
css = re.sub(r'url\(images/[^)]+\)', 'none', css)
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
h = le('index.html')
def troca(a, b):
    global h
    assert a in h, a
    h = h.replace(a, b)
troca('<link rel="stylesheet" href="vendor/leaflet.css">\n<link rel="stylesheet" href="estilo.css">', f'<style>{css}</style>')
troca('<script src="vendor/leaflet.js"></script>', f'<script>{le("vendor/leaflet.js")}</script>')
troca('<script src="jogos.js"></script>', f'<script>{le("jogos.js")}</script>')
troca('<script src="app.js"></script>', f'<script>window.__DADOS__={js(dados)};window.__IMG__={js(imgs)}</script><script>{le("app.js")}</script>')
(R / 'monitor-cuba.html').write_text(h, 'utf-8')
print('monitor-cuba.html', round(len(h) / 1024), 'KB')
