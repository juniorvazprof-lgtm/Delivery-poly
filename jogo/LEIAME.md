# Protótipo bodycam

FPS no navegador em Three.js, sem etapa de build. Precisa de internet (a biblioteca vem de CDN) e de um servidor local:

    cd jogo && python3 -m http.server 8000

Depois abra http://localhost:8000.

| Arquivo | O que faz |
|---|---|
| `js/bodycam.js` | lente, exposição, ruído e cor. `estilos` guarda os dois ajustes: `jogo` e `real` |
| `js/mundo.js` | cenário, luz calculada no carregamento, colisão por material e caminho do inimigo |
| `js/arma.js` | tabela de armas, braços, mãos, carregador removível e etapas da recarga |
| `js/inimigo.js` | animação e comportamento do soldado |
| `js/som.js` | sons sintetizados |
| `js/main.js` | jogador, câmera, tiro, controles e menu |

Modelo em `modelos/`: `soldier.glb` (Quaternius, inclui as armas), CC0 1.0, obtido do pacote npm `@netforge/asset-library-files` 0.2.0. Cenário, braços, texturas e sons são gerados por código.
