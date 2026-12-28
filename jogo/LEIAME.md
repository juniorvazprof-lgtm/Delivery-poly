# Protótipo bodycam

FPS no navegador em Three.js, sem etapa de build. Precisa de internet (a biblioteca vem de CDN) e de um servidor local:

    cd jogo && python3 -m http.server 8000

Depois abra http://localhost:8000.

| Arquivo | O que faz |
|---|---|
| `js/bodycam.js` | lente, exposição, ruído e cor. `estilos` guarda os dois ajustes: `jogo` e `real` |
| `js/mundo.js` | cenário, luz calculada no carregamento, colisão por material e caminho do inimigo |
| `js/arma.js` | tabela das 12 armas (medidas em metros), braços, mãos, peças móveis e etapas da recarga |
| `js/inimigo.js` | comportamento, uniforme e postura do soldado (mãos presas à arma) |
| `js/corpo.js` | braços e pernas por geometria e queda por física |
| `js/som.js` | sons sintetizados |
| `js/main.js` | jogador, câmera, tiro, controles e menu |

Modelos em `modelos/` (fontes em `modelos/LICENCAS.txt`):

- Soldados: vinish.dev, CC BY 4.0. O crédito é obrigatório e está no menu do jogo; não remova. Cores, luvas, balaclava e movimentos são modificados por código.
- Armas: Mega Weapon Pack, 3DAssets.dev, CC0.

Cenário, braços, texturas e sons são gerados por código.
