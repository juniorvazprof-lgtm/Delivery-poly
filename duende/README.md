# A Última Luz de Natal / The Last Light of Christmas

Plataforma 3D de Natal para celular e computador. Para jogar com dois cliques, use `jogo-completo.html` (gerado por `npm run build`, com as trilhas dentro). Para hospedar, use `index.html` com a pasta `musica/`.

- 4 mapas, todos liberados no menu: Vila Nevada, Fábrica de Brinquedos, Floresta da Aurora e Castelo do Krampus.
- Controles: WASD ou setas, Espaço (pulo), J ou X (bengala), K ou C (arma especial), Esc (pausa). No celular, direcional e três botões.
- Faísca, o elfo eletricista, é o único protagonista. Bengala, pulo e 4 armas especiais espalhadas pelos mapas.
- Português e inglês.
- Recordes, estrelas e opções ficam no navegador.

## Mexer no jogo

| Quero mudar | Arquivo |
| --- | --- |
| Ilhas, inimigos e enfeites dos mapas | `src/mapas.js` |
| Física, golpes, inimigos e chefes | `src/sim.js` |
| Cores, câmera e animações | `src/cena.js` |
| Músicas e efeitos | `src/som.js`; trilhas dos mapas em `musica/`, preparadas por `tools/musica.py` |
| Nome do jogo, história e textos (PT e EN) | `src/textos.js` |
| Menu | `src/pagina.html`, `src/main.js`, `src/estilo.css` |
| Modelo de Faísca | `blender/faisca/Faisca-v2.blend`; o roteiro `blender/faisca_v2.py` o recria e exporta `modelos/faisca.json`, depois `npm run modelos` |
| Expressões e luzes de Faísca | `src/faisca.js` (poses em `src/cena.js`) |
| Plataformas e máquinas | `src/ilhas.js`, `src/maquinas.js` |
| Modelos das armas especiais | `src/armas.js` |

`npm install`, depois `npm run build` gera o `index.html` e o `jogo-completo.html`.

## Testes

- `npm test`: um jogador automático vence os quatro mapas.
- `node testes/presentes.mjs`: todos os presentes são alcançáveis.
- `node testes/navegador.mjs PASTA pc|pe|deitado`: menus, toque e teclado (precisa do Playwright).

Depois de mudar luz, mapas ou personagens, `node testes/quadros.mjs` refaz as imagens da história e `node testes/fotos.mjs PASTA minis` as miniaturas do menu.

Os modelos, menos Faísca, as plataformas, as máquinas, as armas, a bengala e o chocolate, vêm do jogo "Noite dos Presentes". As trilhas dos quatro mapas foram fornecidas pelo autor do projeto e geradas no Suno; as melodias do menu e dos chefes são tradicionais ou de domínio público. Fontes Lilita One e Nunito (licença OFL).
