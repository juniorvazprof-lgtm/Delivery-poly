# Base do projeto

O jogo (`jogo/`) tem como inspiração o **Bodycam**, o FPS visto pela câmera corporal. Toda mudança, de qualquer tipo, parte daqui. Na dúvida entre duas soluções, vale a que mais parece uma gravação real de câmera corporal.

## O que isso quer dizer

- **Tudo passa pela câmera.** A tela é a imagem de uma câmera presa a alguém: lente, exposição, tremor, sujeira, sinal. Se a pessoa morre, a câmera cai, o sinal chia, corta e passa para a câmera de um colega vivo (`js/sinal.js`).
- **Nenhuma marca no mundo.** Nada de setas, nomes, contornos ou ícones sobre personagens, objetos ou lugares, nem dos colegas. Reconhece-se cada lado pela roupa, pelo jeito e pela posição.
- **Tela quase vazia.** Só o que a própria câmera gravaria (REC, data, número). Informação de jogo aparece em objeto do mundo, como o caderno. A arma não mostra quantas balas restam: ela para de atirar e a pessoa troca o carregador. Munição, vida e abates ficam escondidos por padrão.
- **Corpo de verdade.** Movimento vem de captura de pessoas reais, com peso, pés no chão e arma levada como se leva uma arma: cruzada no peito ao correr, no ombro ao mirar. Nada de braço esticado, tronco dobrado ou escorregão.
- **Tiro perigoso e curto.** Poucos tiros matam e o lugar do acerto conta. Sem mira na tela, sem marcador de acerto, sem barra de vida.
- **Som de microfone de câmera.** Gravações reais, com o eco do lugar; estouro no tiro, abafado em lugar fechado.
- **Lugar vivido.** Rio, favela e casa com desgaste, sujeira e luz de verdade, sem perder a jogabilidade.

## Limites

- Roda no navegador do celular: cada novidade precisa caber em desenho, processamento e download.
- Sem mira automática. O auxílio de mira existe só como opção do jogador.
- Sem brasões, marcas ou pessoas reais. Os créditos de `jogo/modelos/LICENCAS.txt` e do menu continuam.
- Textos do jogo em português do Brasil, curtos.
- Como o código se organiza: `jogo/LEIAME.md`.
