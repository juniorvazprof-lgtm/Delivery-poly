# Vale dos Blocos

Teste de construção com blocos, visto na diagonal, feito em three.js. Não precisa compilar: sirva a pasta (`python3 -m http.server`) e abra no navegador.

| Para mexer em | Arquivo |
|---|---|
| Vale, tipos de bloco, água, luz e malha | `jogo/mundo.js` |
| Ajuda da mira (onde o bloco encaixa) | `jogo/mira.js` |
| Linha, parede, piso e telhado de um arrasto | `jogo/formas.js` |
| Câmera, personagem, cubo fantasma, partículas | `jogo/cena.js` |
| Texturas e ícones | `jogo/texturas.js` |
| Dedo, botões, corpo, mochila, salvar | `jogo/principal.js` |

- `npm test` mede quanto a mira perdoa o dedo torto.
- `node testes/navegador.mjs <pasta> deitado|pe|pc [construir|passeio]` joga pelo toque e tira fotos.
