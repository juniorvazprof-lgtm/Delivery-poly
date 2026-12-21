# Noite dos Presentes

Protótipo da etapa A do GDD: Noel, Carvoeiros, mira automática, ricochete, coleta, esquiva e pausa.

- `npm run serve` abre o jogo em http://localhost:8080. A pasta `jogo/` é estática e pode ir direto para o Netlify.
- `npm test` confere as regras de combate do GDD. `node testes/equilibrio.mjs` mede a dificuldade com jogadores automáticos.
- `blender -b -P blender/gerar_modelos.py -- --previa` recria os 19 modelos (`jogo/modelos/*.glb`, `jogo/js/modelos-dados.js`, `blender/modelos.blend`) e a imagem `blender/previa.png`.

Os números do jogo ficam em `jogo/js/config.js`, com dois equilíbrios: `ajustado` e `gdd`.
`jogo/js/vendor/` traz o Three.js r180 (MIT), com os imports ajustados para caminhos locais.
