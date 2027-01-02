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
| Ferramentas / semente | barra inferior | 1 a 4 / R |
| Menu único (mochila, construir, pedir, Ferrugem, fazenda) | Menu | M ou Tab |
| Arma a pé: mirar / trocar | polegar direito / botões | mouse / X |
| Instalar torreta | botão | T |
| Zoom | pinça na metade direita (a pé) | roda |
| Pausa / desempenho | botão / Opções | Esc / F3 |

## Organização

- `src/sim.js`: todas as regras, sem DOM nem 3D. `src/nav.js`: grade de navegação e rotas.
- `src/view.js`: render e câmera. `src/main.js`: entrada, laço e salvamento. `src/ui.js`, `src/audio.js`.
- `art/build_models.py`: gera os modelos. `test/`: testes. `RELATORIO.md`: decisões e medições.
