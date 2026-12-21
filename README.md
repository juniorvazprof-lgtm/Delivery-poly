# Noite dos Presentes

Protótipo das etapas A, B e C do GDD, com a arena de luzes, seis inimigos comuns e três elites do guia de personagens, Quebra-nozes e o duelo com o Cervo Sombrio: arena, mira automática, ricochete, coleta, esquiva, pausa e seis poderes de três graus com sorteio.

- `npm run serve` abre o jogo em http://localhost:8080. A pasta `jogo/` é estática e pode ir direto para o Netlify.
- `npm test` confere as regras de combate do GDD. `node testes/equilibrio.mjs [partidas] [preset] [filtro]` mede a dificuldade com jogadores automáticos; o filtro roda partes em paralelo.
- `blender -b -P blender/gerar_modelos.py -- --icones` recria os 39 modelos (`jogo/modelos/*.glb`, `jogo/js/modelos-dados.js`, `blender/modelos.blend`) e os ícones. Com `-- --previa`, gera a folha `blender/previa.png`.

Os números do jogo ficam em `jogo/js/config.js`, com dois equilíbrios: `ajustado` e `gdd`. Fichas, ataques e avisos dos inimigos ficam em `jogo/js/inimigos.js`; a agenda por onda é `especiais`, só no `ajustado`.
`jogo/js/vendor/` traz o Three.js r180 (MIT), com os imports ajustados para caminhos locais.
