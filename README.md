# Noite em Seul (달빛편의점)

Primeiro cenário de um simulador de vida na Coreia: uma loja de conveniência sem atendente, de madrugada, com chuva. O jogador escolhe o lámen, paga no caixa automático, cozinha na máquina e come no balcão da janela.

Roda no navegador (Three.js), no celular e no computador. Todos os nomes e marcas são fictícios.

## Rodar

    cd jogo && python3 -m http.server 8000

Abra `http://localhost:8000`. Não há etapa de build: `jogo/` é a pasta publicada.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `jogo/` | O jogo: página, código (`js/`), modelos e texturas (`assets/`), Three.js r188 (`vendor/`) |
| `blender/loja.py` | Modela a loja e a rua, calcula a luz no Cycles e exporta o GLB e os lightmaps |
| `blender/props.py` | Tigela, macarrão (com amolecimento por shape key), ovo, embalagens e as fotos dos pacotes |
| `blender/compactar.mjs` | Reduz o GLB |
| `arte/` | Rótulos, placas e telas em coreano (`atlas.mjs`) e texturas de superfície (`texturas.py`) |

## Refazer os arquivos

Python 3.11 com `bpy==4.5.18`, `opencv-python-headless` e `pillow`; Node com `three`, `@gltf-transform/{core,functions,extensions}` e as fontes `@fontsource/*` usadas em `arte/atlas.mjs`.

    python blender/props.py fotos && NODE_MODULES=... node arte/atlas.mjs && python arte/texturas.py
    python blender/props.py glb && python blender/loja.py 32 2048
    NODE_MODULES=... node blender/compactar.mjs jogo/assets/loja.glb jogo/assets/loja.glb

`loja.py 8 1024` faz um rascunho em cerca de 2 minutos; a versão final leva bem mais.

## Como fica realista e leve

- **Luz gravada:** o Cycles calcula a luz com rebatimentos e grava em lightmaps (loja, móveis, rua) e na cor dos vértices (produtos). O celular não calcula luz em tempo real.
- **Brilhos:** sondas de ambiente capturadas dentro da própria cena.
- **Reflexos:** um único reflexo plano serve ao piso e à rua molhada, desfocado conforme a rugosidade.
- **Poucos desenhos:** malhas unidas por material e rótulos em três atlas.

| Nível | Resolução | Reflexo plano | Brilho dos letreiros |
|---|---|---|---|
| Baixo | 1x | não | não |
| Médio | até 1,5x | 35% da tela | não |
| Alto | até 2x | 60% da tela | sim |

Abaixo de 38 quadros por segundo por três segundos, a resolução cai sozinha.

## Créditos

Madeira, asfalto e calçada: [Poly Haven](https://polyhaven.com) (CC0), por Jenelle van Heerden, Rob Tuytel e Amal Kumar (`arte/fotograficas.py`, a rodar depois de `texturas.py`). Three.js: licença MIT. Fontes: SIL OFL.
