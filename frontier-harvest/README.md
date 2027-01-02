# Frontier Harvest

Jogo 3D de fazenda e defesa em uma lua deserta, para celular deitado e computador. Three.js + WebGL2, modelos próprios feitos por script no Blender, som sintetizado em tempo real.

## Jogar e compilar

```
npm install
npm run build          # dist/frontier-harvest.html (offline, um arquivo) e dist/static/ (servidor)
npm test               # regras e campanha jogada por bots
npm run test:browser   # Chromium; precisa do Playwright instalado
npm run models         # opcional: refaz assets/models.glb com o Blender 4
```

## Controles

| | Celular | Computador |
|---|---|---|
| Andar | polegar esquerdo | WASD ou setas |
| Ir até um ponto | toque curto no chão | clique (a pé) |
| Ação (um toque, um quadrado) | botão amarelo ou toque no quadrado | E |
| Embarcar ou descer | botão Embarcar | F |
| Mirar e atirar | arrastar à direita | mouse e botão esquerdo |
| Impulso / pulso | botões | Espaço / Q |
| Roda de ferramentas | segurar o botão de baixo, arrastar e soltar (ou tocar e escolher) | V ou botão direito; 1 a 4 e R direto |
| Tarefas | tocar na tarefa no topo | J |
| Menu único (tarefas, contratos, mochila, loja, mercado, fazenda, Ferrugem, habilidades, guia) | Menu | M ou Tab; C contratos, O loja, B mercado, N habilidades, G guia |
| Mapa grande, com atalho para cada lugar | tocar no mapa do canto | L |
| Arma a pé: mirar / trocar | polegar direito / roda | mouse / X ou V |
| Instalar torreta | botão | T |
| Zoom | pinça na metade direita (a pé) | roda |
| Pausa / desempenho | botão / Opções | Esc / F3 |

## Organização

- `src/sim.js`: regras do dia, da lavoura e do combate, sem DOM nem 3D. `src/vida.js`: cotação, campos, habilidades, contratos, galinhas, sono e robô. `src/fora.js`: vida do jogador, ar, veículo, dunas e ninho. `src/guia.js`: textos do guia. `src/nav.js`: grade de navegação e rotas.
- `src/view.js`: render e câmera. `src/main.js`: entrada, laço e salvamento. `src/ui.js`, `src/audio.js`.
- `art/build_models.py`: gera os modelos. `test/`: testes. `node test/economia.js normal 3` joga a campanha sozinho e mostra receita, gastos e danos por dia. `RELATORIO.md`: decisões e medições.
