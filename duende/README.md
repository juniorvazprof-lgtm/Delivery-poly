# Pipo, o Duende do Noel

Plataforma 3D de Natal em um arquivo só: abra `index.html` com dois cliques.

- 4 mapas, todos liberados no menu: Vila Nevada, Fábrica de Brinquedos, Floresta da Aurora e Castelo do Krampus.
- Controles: WASD ou setas, Espaço (pulo), J ou X (bengala), K ou C (neve), Esc (pausa). No celular, direcional e três botões.
- Recordes, estrelas e opções ficam no navegador.

## Mexer no jogo

| Quero mudar | Arquivo |
| --- | --- |
| Ilhas, inimigos e enfeites dos mapas | `src/mapas.js` |
| Física, golpes, inimigos e chefes | `src/sim.js` |
| Cores, câmera e animações | `src/cena.js` |
| Músicas e efeitos | `src/som.js` |
| Menu e textos | `src/pagina.html`, `src/main.js`, `src/estilo.css` |
| Modelo do Pipo | `blender/duende.py`, depois `npm run modelos` |

`npm install`, depois `npm run build` gera o `index.html`.

## Testes

- `npm test`: um jogador automático vence os quatro mapas.
- `node testes/presentes.mjs`: todos os presentes são alcançáveis.
- `node testes/navegador.mjs PASTA pc|pe|deitado`: menus, toque e teclado (precisa do Playwright).

Os modelos, menos Pipo, a bengala e o chocolate, vêm do jogo "Noite dos Presentes". As melodias são tradicionais ou de domínio público. Fontes Lilita One e Nunito (licença OFL).
