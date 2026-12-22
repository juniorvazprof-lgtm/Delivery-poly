# Noite dos Presentes

Protótipo das etapas A, B e C do GDD, com a expansão de chefes: arena de luzes, sete inimigos comuns, quatro elites, quatro chefes (Cervo Sombrio, Pinheiro Corrompido, Rei do Inverno e Krampus), doze poderes, oito passivas, dezoito sinergias e doze evoluções. O primeiro elite derrubado em cada onda deixa um presente.

O projeto do jogo está em `docs/Noite-dos-Presentes-GDD-2.0.pdf`. `node docs/gdd.mjs` refaz o PDF com os números atuais do código (precisa do Playwright); as medições de equilíbrio da página de testes são escritas à mão.

- `npm run serve` abre o jogo em http://localhost:8080. A pasta `jogo/` é estática e pode ir direto para o Netlify.
- `npm test` confere as regras de combate do GDD. `node testes/equilibrio.mjs [partidas] [preset] [filtro]` mede a dificuldade com jogadores automáticos; o filtro roda partes em paralelo.
- `blender -b -P blender/gerar_modelos.py -- --icones` recria os 44 modelos (`jogo/modelos/*.glb`, `jogo/js/modelos-dados.js`, `blender/modelos.blend`) e os ícones. Com `-- --previa`, gera a folha `blender/previa.png`; com `-- --retratos`, o elenco em `docs/retratos/`.

Os números do jogo ficam em `jogo/js/config.js`, com dois equilíbrios: `ajustado` e `gdd`. Fichas, ataques e avisos dos inimigos ficam em `jogo/js/inimigos.js`, e os poderes que agem fora da bola, em `jogo/js/arsenal.js`; a agenda por onda é `especiais`, só no `ajustado`.
`jogo/js/vendor/` traz o Three.js r180 (MIT), com os imports ajustados para caminhos locais.
