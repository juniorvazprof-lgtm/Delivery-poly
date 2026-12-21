#!/usr/bin/env python3
"""Gera vendor/recursos.js: texturas, sons e fontes embutidos (data URI).

Só é carregado no plano B do index.html (iframe sandbox sem CORS), onde o
navegador bloqueia esses arquivos. Rode de novo se algum deles mudar.
"""
import base64, json, pathlib, re
raiz = pathlib.Path(__file__).resolve().parent.parent
tipo = {'.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2'}
uri = lambda p: f'data:{tipo[p.suffix]};base64,' + base64.b64encode(p.read_bytes()).decode()
rec = {p.name: uri(p) for p in sorted(raiz.iterdir()) if p.suffix in ('.jpg', '.webp', '.mp3')}
css = (raiz / 'interface.css').read_text()
fontes = ''.join(re.sub(r'url\(["\']?(fontes/[^"\')]+)["\']?\)', lambda m: f'url({uri(raiz / m[1])})', f)
                 for f in re.findall(r'@font-face\s*{[^}]*}', css))
(raiz / 'vendor/recursos.js').write_text(
    '// Gerado por tools/gerar-recursos.py\nwindow.RECURSOS=' + json.dumps(rec)
    + ';\n(function(){var s=document.createElement("style");s.textContent=' + json.dumps(fontes)
    + ';document.head.appendChild(s)})()\n')
print(len(rec), 'arquivos,', fontes.count('data:'), 'fontes')
