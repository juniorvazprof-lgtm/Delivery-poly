# Protótipo bodycam

FPS no navegador em Three.js, sem etapa de build. Precisa de internet (a biblioteca vem de CDN) e de um servidor local:

    cd jogo && python3 -m http.server 8000

Depois abra http://localhost:8000.

| Arquivo | O que faz |
|---|---|
| `js/bodycam.js` | lente, exposição, ruído e cor (`cfg` tem as intensidades) |
| `js/mundo.js` | cenário, luz, colisão e caminho do inimigo |
| `js/arma.js` | tabela de armas, mãos e encaixe dos modelos |
| `js/inimigo.js` | animação e comportamento do soldado |
| `js/som.js` | sons sintetizados |
| `js/main.js` | jogador, câmera, tiro, controles e menu |

Modelos em `modelos/`: `soldier.glb` (Quaternius, inclui as armas), `sedan.glb` e `van.glb` (Kenney), todos CC0 1.0, obtidos do pacote npm `@netforge/asset-library-files` 0.2.0.
