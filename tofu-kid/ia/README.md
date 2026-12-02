# Modelos 3D com IA — passo a passo

```
entradas/*.png ──(Colab GPU: Hunyuan3D-2 ou TripoSR)──▶ brutos/*.glb
brutos/*.glb   ──(Blender: otimizar_glb.py)──────────▶ assets/modelos/<nome>.glb ──▶ jogo
```

1. **Imagens de entrada** — `entradas/` já tem tofu, oni, daruma, ninja e lanterna renderizados
   de frente em fundo branco (regere com `render_entradas.html?p=<nome>`). Pode trocar por arte
   sua: 1 personagem, fundo liso, vista 3/4, sem cortar pés.
2. **Gerar no Colab** — abra `gerar_modelos_colab.ipynb` no Google Colab (Arquivo → Fazer upload),
   escolha GPU T4 e rode as células. Baixe o `modelos_gerados.zip`.
3. **Otimizar** — coloque os `.glb` em `brutos/` e rode (o Claude Code pode rodar isso por você):
   ```
   blender -b -P ia/otimizar_glb.py -- ia/brutos/tofu.glb assets/modelos/tofu.glb 0.9 4000
   ```
   Argumentos: entrada, saída, altura em tiles, máximo de faces.
4. **No jogo** — qualquer `assets/modelos/<nome>.glb` substitui o modelo procedural automaticamente
   (`js/models/glb.js`). Nomes: `tofu`, `oni`, `daruma`, `ninja`, `lanterna`, `tora`.
   Sem o arquivo, o modelo procedural continua valendo.
