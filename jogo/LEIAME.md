# Protótipo bodycam

FPS no navegador em Three.js, sem etapa de build. Precisa de internet (a biblioteca vem de CDN) e de um servidor local:

    cd jogo && python3 -m http.server 8000

Depois abra http://localhost:8000.

| Arquivo | O que faz |
|---|---|
| `js/bodycam.js` | lente, exposição, ruído e cor. `estilos` guarda os dois ajustes: `jogo` e `real` |
| `js/mundo.js` | cenário, luz calculada no carregamento, colisão por material e caminho do inimigo |
| `js/arma.js` | tabela das 12 armas (medidas em metros), braços, mangas, peças móveis e etapas da recarga |
| `js/mao.js` | mãos com 25 ossos e as poses dos dedos |
| `js/inimigo.js` | esquadra: papéis (avança, flanqueia, segura), níveis de dificuldade, postura e zonas de acerto |
| `js/queda.js` | sete mortes animadas, escolhidas pelo lugar do tiro |
| `js/corpo.js` | braços e pernas por geometria e a física que assume no fim da queda |
| `js/som.js` | sons sintetizados |
| `js/main.js` | jogador, câmera, tiro, controles e menu |

Modelos em `modelos/` (fontes em `modelos/LICENCAS.txt`):

- Soldados: adaptados de "Infantry Soldier", vinish.dev, CC BY 4.0. O crédito é obrigatório e está no menu do jogo; não remova.
- Armas: Mega Weapon Pack, 3DAssets.dev, CC0, com retopologia e texturas assadas.
- Mãos: WebXR Input Profiles, MIT; mantenha o aviso em `modelos/LICENCAS.txt`.

Cenário, mangas e sons são gerados por código.

`ferramentas/` tem os scripts do Blender 4.0 que geraram os modelos. Eles usam caminhos relativos à pasta de trabalho e ao pacote original em `../pacote/`. Ordem: `mao.py` (luva e pele), `sol1.py`, `sol2.py`, `sol3.py`, `mao3.py`, `manga.py`, `arma.py <nome>`, `normais.py`.
